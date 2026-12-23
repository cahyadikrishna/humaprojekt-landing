#!/usr/bin/env python3
"""
DevFest Bali 2026 — Stretch Goal API Server
Zero-dependency Python 3 standard-library server for the Session Tracker.

Run from the finished/ folder:
    python3 stretch-api/server.py
Then open http://localhost:8080
"""

from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
import json

ROOT_DIR = Path(__file__).resolve().parent.parent
DATA_FILE = Path(__file__).resolve().parent / "bookmarks.json"
PORT = 8080


def load_state():
    if not DATA_FILE.exists():
        return {"bookmarks": [], "notes": {}}
    try:
        data = json.loads(DATA_FILE.read_text(encoding="utf-8"))
        if isinstance(data, dict):
            return {
                "bookmarks": data.get("bookmarks", []),
                "notes": data.get("notes", {}),
            }
    except (json.JSONDecodeError, OSError):
        pass
    return {"bookmarks": [], "notes": {}}


def save_state(payload):
    clean = {
        "bookmarks": payload.get("bookmarks", []) if isinstance(payload.get("bookmarks"), list) else [],
        "notes": payload.get("notes", {}) if isinstance(payload.get("notes"), dict) else {},
    }
    DATA_FILE.write_text(json.dumps(clean, indent=2), encoding="utf-8")
    return clean


class WorkshopHandler(SimpleHTTPRequestHandler):
    def __init__(self, *args, **kwargs):
        super().__init__(*args, directory=str(ROOT_DIR), **kwargs)

    def _send_json(self, obj, status=200):
        body = json.dumps(obj).encode("utf-8")
        self.send_response(status)
        self.send_header("Content-Type", "application/json; charset=utf-8")
        self.send_header("Content-Length", str(len(body)))
        self.end_headers()
        self.wfile.write(body)

    def do_GET(self):
        if self.path.split("?")[0] == "/api/state":
            self._send_json(load_state())
            return
        super().do_GET()

    def do_POST(self):
        if self.path.split("?")[0] == "/api/state":
            length = int(self.headers.get("Content-Length", "0"))
            raw = self.rfile.read(length) if length > 0 else b"{}"
            try:
                payload = json.loads(raw.decode("utf-8"))
            except json.JSONDecodeError:
                self._send_json({"error": "Invalid JSON"}, status=400)
                return
            saved = save_state(payload)
            self._send_json(saved, status=200)
            return
        self._send_json({"error": "Not found"}, status=404)


if __name__ == "__main__":
    server = ThreadingHTTPServer(("127.0.0.1", PORT), WorkshopHandler)
    print(f"Serving Session Tracker + /api/state at http://127.0.0.1:{PORT}")
    try:
        server.serve_forever()
    except KeyboardInterrupt:
        print("\nServer stopped.")
