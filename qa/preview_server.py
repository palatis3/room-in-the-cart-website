"""Serve a generated site on loopback for concurrent browser checks."""
from functools import partial
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
import os
from pathlib import Path
import sys


class PreviewServer(ThreadingHTTPServer):
    # Each Chromium worker opens multiple asset connections before a page is ready.
    request_queue_size = 128


if __name__ == "__main__":
    root = Path(os.environ.get("PLAYWRIGHT_SITE_ROOT", Path(__file__).resolve().parents[1]))
    handler = partial(SimpleHTTPRequestHandler, directory=root / "dist")
    with PreviewServer(("127.0.0.1", int(sys.argv[1])), handler) as server:
        server.serve_forever()
