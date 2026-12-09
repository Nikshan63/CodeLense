#!/usr/bin/env python3
"""
CodeLens Multi-Display WebSocket & HTTP Server
- Serves the static web app
- Implements native RFC 6455 WebSockets (/ws?room=<id>) for real-time display sync
- Provides /api/health, /api/sync, and /api/run-python (sandboxed subprocess)
"""

from __future__ import annotations

import argparse
import base64
import copy
import hashlib
import json
import mimetypes
import socket
import struct
import subprocess
import sys
import tempfile
import threading
import time
from http import HTTPStatus
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
from urllib.parse import parse_qs, urlparse

ROOT_DIR = Path(__file__).resolve().parent
WS_MAGIC_GUID = "258EAFA5-E914-47DA-95CA-C5AB0DC85B11"

SYNC_LOCK = threading.Lock()
ROOM_STATES: dict[str, dict] = {}
WS_ROOMS: dict[str, set[socket.socket]] = {}
WS_SEND_LOCK = threading.Lock()


def get_lan_ip() -> str:
    """Best-effort LAN IP discovery without external network requests."""
    sock = socket.socket(socket.AF_INET, socket.SOCK_DGRAM)
    try:
        sock.connect(("10.255.255.255", 1))
        return sock.getsockname()[0]
    except OSError:
        return "127.0.0.1"
    finally:
        sock.close()


def ws_encode_frame(text: str, opcode: int = 0x1) -> bytes:
    """Encode an unmasked server-to-client RFC 6455 WebSocket frame."""
    payload = text.encode("utf-8") if isinstance(text, str) else text
    length = len(payload)
    header = bytearray([0x80 | (opcode & 0x0F)])
    if length < 126:
        header.append(length)
    elif length < 65536:
        header.append(126)
        header.extend(struct.pack("!H", length))
    else:
        header.append(127)
        header.extend(struct.pack("!Q", length))
    return bytes(header) + payload


def _recv_exact(conn: socket.socket, n: int) -> bytes | None:
    buf = bytearray()
    while len(buf) < n:
        chunk = conn.recv(n - len(buf))
        if not chunk:
            return None
        buf.extend(chunk)
    return bytes(buf)


def ws_read_frame(conn: socket.socket) -> tuple[int, bytes] | None:
    """Read a single RFC 6455 WebSocket frame from a client socket."""
    head = _recv_exact(conn, 2)
    if head is None:
        return None
    b1, b2 = head[0], head[1]
    opcode = b1 & 0x0F
    masked = bool(b2 & 0x80)
    length = b2 & 0x7F

    if length == 126:
        ext = _recv_exact(conn, 2)
        if ext is None:
            return None
        length = struct.unpack("!H", ext)[0]
    elif length == 127:
        ext = _recv_exact(conn, 8)
        if ext is None:
            return None
        length = struct.unpack("!Q", ext)[0]

    if length > 2_000_000:
        return None

    mask_key = _recv_exact(conn, 4) if masked else b""
    if masked and mask_key is None:
        return None

    payload = _recv_exact(conn, length) if length > 0 else b""
    if payload is None:
        return None

    if masked:
        unmasked = bytes(payload[i] ^ mask_key[i % 4] for i in range(length))
        return opcode, unmasked
    return opcode, payload


def broadcast_ws_room(room: str, message: str, exclude: socket.socket | None = None) -> None:
    """Send a WebSocket text frame to all clients in a room."""
    frame = ws_encode_frame(message, opcode=0x1)
    dead: list[socket.socket] = []
    with SYNC_LOCK:
        targets = list(WS_ROOMS.get(room, set()))

    for client in targets:
        if client is exclude:
            continue
        try:
            with WS_SEND_LOCK:
                client.sendall(frame)
        except OSError:
            dead.append(client)

    if dead:
        with SYNC_LOCK:
            room_set = WS_ROOMS.get(room)
            if room_set:
                for client in dead:
                    room_set.discard(client)


def execute_python_tests(code: str, tests: list[dict]) -> dict:
    """Run user Python function against preset test cases in a fresh subprocess."""
    runner_script = """
import copy
import json
import sys

payload = json.loads(sys.stdin.read())
user_code = payload["code"]
tests = payload["tests"]

ns = {}
try:
    exec(compile(user_code, "<solution>", "exec"), ns)
except Exception as exc:
    print(json.dumps({"results": [
        {"label": tc.get("label", "Test"), "pass": False, "expected": tc.get("expected"), "error": f"{type(exc).__name__}: {exc}"}
        for tc in tests
    ]}))
    sys.exit(0)

results = []
for tc in tests:
    fn_name = tc.get("fnPython")
    expected = tc.get("expected")
    args = copy.deepcopy(tc.get("args", []))
    fn = ns.get(fn_name)
    if fn is None and "Solution" in ns and hasattr(ns["Solution"], fn_name):
        fn = getattr(ns["Solution"](), fn_name)
    if not callable(fn):
        results.append({
            "label": tc.get("label", "Test"),
            "pass": False,
            "expected": expected,
            "error": f"Function '{fn_name}' not found."
        })
        continue
    try:
        actual = fn(*args)
        results.append({
            "label": tc.get("label", "Test"),
            "pass": actual == expected,
            "expected": expected,
            "actual": actual
        })
    except Exception as exc:
        results.append({
            "label": tc.get("label", "Test"),
            "pass": False,
            "expected": expected,
            "error": f"{type(exc).__name__}: {exc}"
        })

print(json.dumps({"results": results}))
""".strip()

    started = time.perf_counter()
    with tempfile.NamedTemporaryFile("w", suffix=".py", delete=True) as tmp:
        tmp.write(runner_script)
        tmp.flush()
        try:
            proc = subprocess.run(
                [sys.executable, tmp.name],
                input=json.dumps({"code": code, "tests": tests}),
                text=True,
                capture_output=True,
                timeout=2.5,
                check=False,
            )
            elapsed_ms = max(1, round((time.perf_counter() - started) * 1000))
            if proc.returncode != 0:
                err_msg = (proc.stderr or "Python execution failed").strip()
                return {
                    "elapsedMs": elapsed_ms,
                    "results": [
                        {"label": tc.get("label", "Test"), "pass": False, "expected": tc.get("expected"), "error": err_msg}
                        for tc in tests
                    ],
                }
            data = json.loads(proc.stdout.strip() or '{"results": []}')
            data["elapsedMs"] = elapsed_ms
            return data
        except subprocess.TimeoutExpired:
            return {
                "elapsedMs": 2500,
                "results": [
                    {
                        "label": tc.get("label", "Test"),
                        "pass": False,
                        "expected": tc.get("expected"),
                        "error": "Time Limit Exceeded (> 2.5s) — check for infinite loops or exponential recursion.",
                    }
                    for tc in tests
                ],
            }


class CodeLensHandler(BaseHTTPRequestHandler):
    server_port: int = 8000
    protocol_version = "HTTP/1.1"

    def log_message(self, format: str, *args) -> None:  # noqa: A002
        return

    def _send_json(self, payload: dict, status: int = HTTPStatus.OK) -> None:
        raw = json.dumps(payload).encode("utf-8")
        self.send_response(status)
        self.send_header("Content-Type", "application/json; charset=utf-8")
        self.send_header("Content-Length", str(len(raw)))
        self.send_header("Cache-Control", "no-store")
        self.end_headers()
        self.wfile.write(raw)

    def _read_json_body(self) -> dict:
        length = int(self.headers.get("Content-Length", "0"))
        if length <= 0 or length > 1_000_000:
            return {}
        raw = self.rfile.read(length)
        return json.loads(raw.decode("utf-8"))

    def _handle_websocket(self, room: str) -> None:
        ws_key = self.headers.get("Sec-WebSocket-Key")
        if not ws_key:
            self.send_error(HTTPStatus.BAD_REQUEST, "Missing Sec-WebSocket-Key")
            return

        accept_val = base64.b64encode(
            hashlib.sha1((ws_key.strip() + WS_MAGIC_GUID).encode("utf-8")).digest()
        ).decode("ascii")

        self.send_response(HTTPStatus.SWITCHING_PROTOCOLS, "Switching Protocols")
        self.send_header("Upgrade", "websocket")
        self.send_header("Connection", "Upgrade")
        self.send_header("Sec-WebSocket-Accept", accept_val)
        self.end_headers()
        self.wfile.flush()

        conn = self.connection
        conn.settimeout(None)
        with SYNC_LOCK:
            WS_ROOMS.setdefault(room, set()).add(conn)
            snapshot = copy.deepcopy(ROOM_STATES.get(room))

        if snapshot and snapshot.get("stamp"):
            try:
                with WS_SEND_LOCK:
                    conn.sendall(ws_encode_frame(json.dumps(snapshot)))
            except OSError:
                pass

        try:
            while True:
                frame = ws_read_frame(conn)
                if frame is None:
                    break
                opcode, payload = frame
                if opcode == 0x8:  # Close
                    try:
                        with WS_SEND_LOCK:
                            conn.sendall(ws_encode_frame(b"", opcode=0x8))
                    except OSError:
                        pass
                    break
                if opcode == 0x9:  # Ping -> Pong
                    with WS_SEND_LOCK:
                        conn.sendall(ws_encode_frame(payload, opcode=0xA))
                    continue
                if opcode == 0x1:  # Text frame
                    text = payload.decode("utf-8", errors="replace")
                    try:
                        data = json.loads(text)
                    except json.JSONDecodeError:
                        continue
                    msg_type = data.get("type")
                    if msg_type == "join":
                        with SYNC_LOCK:
                            snap = copy.deepcopy(ROOM_STATES.get(room))
                        if snap and snap.get("stamp"):
                            with WS_SEND_LOCK:
                                conn.sendall(ws_encode_frame(json.dumps(snap)))
                    elif data.get("stamp"):
                        with SYNC_LOCK:
                            cur = ROOM_STATES.get(room, {})
                            if data.get("stamp", 0) >= cur.get("stamp", 0):
                                ROOM_STATES[room] = data
                        broadcast_ws_room(room, text, exclude=conn)
        except OSError:
            pass
        finally:
            with SYNC_LOCK:
                if room in WS_ROOMS:
                    WS_ROOMS[room].discard(conn)
            self.close_connection = True

    def do_GET(self) -> None:
        parsed = urlparse(self.path)
        req_path = parsed.path
        query = parse_qs(parsed.query)
        room = (query.get("room", ["default"])[0] or "default").strip()

        if req_path == "/ws" and self.headers.get("Upgrade", "").lower() == "websocket":
            self._handle_websocket(room)
            return

        if req_path == "/api/health":
            lan_ip = get_lan_ip()
            self._send_json({
                "ok": True,
                "websocket": True,
                "localUrl": f"http://localhost:{self.server_port}",
                "lanUrl": f"http://{lan_ip}:{self.server_port}",
            })
            return

        if req_path == "/api/sync":
            with SYNC_LOCK:
                snapshot = copy.deepcopy(ROOM_STATES.get(room, {"stamp": 0}))
            self._send_json(snapshot)
            return

        if req_path == "/":
            req_path = "/index.html"

        target = (ROOT_DIR / req_path.lstrip("/")).resolve()
        if not str(target).startswith(str(ROOT_DIR)) or not target.is_file():
            self.send_error(HTTPStatus.NOT_FOUND, "File not found")
            return

        mime_type, _ = mimetypes.guess_type(str(target))
        content = target.read_bytes()
        self.send_response(HTTPStatus.OK)
        ctype = mime_type or "application/octet-stream"
        if ctype.startswith("text/") or ctype in ("application/javascript", "application/json"):
            ctype += "; charset=utf-8"
        self.send_header("Content-Type", ctype)
        self.send_header("Content-Length", str(len(content)))
        self.end_headers()
        self.wfile.write(content)

    def do_POST(self) -> None:
        parsed = urlparse(self.path)
        query = parse_qs(parsed.query)
        room = (query.get("room", ["default"])[0] or "default").strip()

        if parsed.path == "/api/run-python":
            try:
                body = self._read_json_body()
                result = execute_python_tests(body.get("code", ""), body.get("tests", []))
                self._send_json(result)
            except Exception as exc:
                self._send_json({"error": str(exc)}, status=HTTPStatus.BAD_REQUEST)
            return

        if parsed.path == "/api/sync":
            try:
                body = self._read_json_body()
                target_room = (body.get("room") or room).strip() or "default"
                with SYNC_LOCK:
                    cur = ROOM_STATES.get(target_room, {})
                    if body.get("stamp", 0) >= cur.get("stamp", 0):
                        ROOM_STATES[target_room] = body
                broadcast_ws_room(target_room, json.dumps(body))
                self._send_json({"ok": True})
            except Exception as exc:
                self._send_json({"error": str(exc)}, status=HTTPStatus.BAD_REQUEST)
            return

        self.send_error(HTTPStatus.NOT_FOUND, "Unknown endpoint")


def start_server(host: str = "0.0.0.0", port: int = 8000) -> ThreadingHTTPServer:
    for offset in range(10):
        candidate = port + offset
        try:
            CodeLensHandler.server_port = candidate
            httpd = ThreadingHTTPServer((host, candidate), CodeLensHandler)
            return httpd
        except OSError:
            continue
    raise RuntimeError(f"Could not bind any port starting at {port}")


def main() -> None:
    parser = argparse.ArgumentParser(description="Run the CodeLens Multi-Display WebSocket App")
    parser.add_argument("--port", type=int, default=8000, help="Port to listen on (default: 8000)")
    args = parser.parse_args()

    httpd = start_server(port=args.port)
    actual_port = httpd.server_address[1]
    CodeLensHandler.server_port = actual_port
    lan_ip = get_lan_ip()

    print("CodeLens running!")
    print(f"  Local display : http://localhost:{actual_port}")
    print(f"  Second display: http://{lan_ip}:{actual_port}")
    print(f"  WebSocket URL : ws://localhost:{actual_port}/ws")
    print("Press Ctrl+C to stop.")
    try:
        httpd.serve_forever()
    except KeyboardInterrupt:
        print("\nShutting down CodeLens server.")
        httpd.server_close()


if __name__ == "__main__":
    main()
