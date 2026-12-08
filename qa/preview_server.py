"""Serve a generated site on loopback for concurrent browser checks."""
from functools import partial
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from urllib.parse import urlsplit
import os
from pathlib import Path
import sys


class PreviewServer(ThreadingHTTPServer):
    # Each Chromium worker opens multiple asset connections before a page is ready.
    request_queue_size = 128


class PreviewHandler(SimpleHTTPRequestHandler):
    def send_error(self, code, message=None, explain=None):
        # Pages selects the nearest localized 404 document for a missing route.
        if code != 404 or "text/html" not in self.headers.get("Accept", ""):
            return super().send_error(code, message, explain)
        path = urlsplit(self.path).path
        folder = "es" if path.startswith("/es/") else ""
        document = Path(self.directory) / folder / "404.html"
        if not document.is_file():
            return super().send_error(code, message, explain)
        body = document.read_bytes()
        self.send_response(404)
        self.send_header("Content-Type", "text/html; charset=utf-8")
        self.send_header("Content-Length", str(len(body)))
        self.end_headers()
        if self.command != "HEAD":
            self.wfile.write(body)


if __name__ == "__main__":
    root = Path(os.environ.get("PLAYWRIGHT_SITE_ROOT", Path(__file__).resolve().parents[1]))
    handler = partial(PreviewHandler, directory=root / "dist")
    with PreviewServer(("127.0.0.1", int(sys.argv[1])), handler) as server:
        server.serve_forever()
