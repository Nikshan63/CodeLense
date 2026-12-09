import json
import subprocess
import sys
import tempfile
import time
from http.server import BaseHTTPRequestHandler


def run_python_tests(code: str, tests: list[dict]) -> dict:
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
                        "error": "Time Limit Exceeded (> 2.5s).",
                    }
                    for tc in tests
                ],
            }


class handler(BaseHTTPRequestHandler):
    def do_POST(self):
        try:
            length = int(self.headers.get("Content-Length", "0"))
            raw = self.rfile.read(length) if length > 0 else b"{}"
            body = json.loads(raw.decode("utf-8"))
            result = run_python_tests(body.get("code", ""), body.get("tests", []))
            status = 200
        except Exception as exc:
            result = {"error": str(exc)}
            status = 400

        out = json.dumps(result).encode("utf-8")
        self.send_response(status)
        self.send_header("Content-Type", "application/json; charset=utf-8")
        self.send_header("Cache-Control", "no-store")
        self.end_headers()
        self.wfile.write(out)
