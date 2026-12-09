import json
import os
import urllib.parse
import urllib.request
from http.server import BaseHTTPRequestHandler
from urllib.parse import parse_qs, urlparse

WARM_ROOMS: dict[str, dict] = {}


def _upstash_get(room: str) -> dict | None:
    base = os.environ.get("UPSTASH_REDIS_REST_URL", "").rstrip("/")
    token = os.environ.get("UPSTASH_REDIS_REST_TOKEN", "")
    if not base or not token:
        return None
    key = urllib.parse.quote(f"codelens:room:{room}", safe="")
    req = urllib.request.Request(
        f"{base}/get/{key}",
        headers={"Authorization": f"Bearer {token}"},
        method="GET",
    )
    with urllib.request.urlopen(req, timeout=2.0) as resp:
        data = json.loads(resp.read().decode("utf-8"))
        if data.get("result"):
            return json.loads(data["result"])
    return {"stamp": 0}


def _upstash_set(room: str, payload: dict) -> bool:
    base = os.environ.get("UPSTASH_REDIS_REST_URL", "").rstrip("/")
    token = os.environ.get("UPSTASH_REDIS_REST_TOKEN", "")
    if not base or not token:
        return False
    key = urllib.parse.quote(f"codelens:room:{room}", safe="")
    req = urllib.request.Request(
        f"{base}/set/{key}?EX=86400",
        data=json.dumps(payload).encode("utf-8"),
        headers={
            "Authorization": f"Bearer {token}",
            "Content-Type": "application/json",
        },
        method="POST",
    )
    with urllib.request.urlopen(req, timeout=2.0):
        return True


class handler(BaseHTTPRequestHandler):
    def do_GET(self):
        parsed = urlparse(self.path)
        query = parse_qs(parsed.query)
        room = (query.get("room", ["default"])[0] or "default").strip()

        snapshot = None
        try:
            snapshot = _upstash_get(room)
        except Exception:
            snapshot = None

        if snapshot is None:
            snapshot = WARM_ROOMS.get(room, {"stamp": 0})

        out = json.dumps(snapshot).encode("utf-8")
        self.send_response(200)
        self.send_header("Content-Type", "application/json; charset=utf-8")
        self.send_header("Cache-Control", "no-store")
        self.end_headers()
        self.wfile.write(out)

    def do_POST(self):
        parsed = urlparse(self.path)
        query = parse_qs(parsed.query)
        room = (query.get("room", ["default"])[0] or "default").strip()

        try:
            length = int(self.headers.get("Content-Length", "0"))
            raw = self.rfile.read(length) if length > 0 else b"{}"
            body = json.loads(raw.decode("utf-8"))
            target_room = (body.get("room") or room).strip() or "default"

            stored_remote = False
            try:
                stored_remote = _upstash_set(target_room, body)
            except Exception:
                stored_remote = False

            if not stored_remote:
                cur = WARM_ROOMS.get(target_room, {})
                if body.get("stamp", 0) >= cur.get("stamp", 0):
                    WARM_ROOMS[target_room] = body

            out = json.dumps({"ok": True, "durable": stored_remote}).encode("utf-8")
            status = 200
        except Exception as exc:
            out = json.dumps({"error": str(exc)}).encode("utf-8")
            status = 400

        self.send_response(status)
        self.send_header("Content-Type", "application/json; charset=utf-8")
        self.send_header("Cache-Control", "no-store")
        self.end_headers()
        self.wfile.write(out)
