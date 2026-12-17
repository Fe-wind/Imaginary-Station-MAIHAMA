"""Start the bundled offline exhibit on a loopback address only."""
from functools import partial
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
import threading
import webbrowser

HOME = Path(__file__).resolve().parent
if __name__ == "__main__":
    handler = partial(SimpleHTTPRequestHandler, directory=str(HOME))
    with ThreadingHTTPServer(("127.0.0.1", 0), handler) as server:
        url = f"http://127.0.0.1:{server.server_port}/"
        print(f"M a i h a m a  |  {url}", flush=True)
        print("Press Ctrl+C to stop.", flush=True)
        threading.Timer(0.2, webbrowser.open, (url,)).start()
        try:
            server.serve_forever()
        except KeyboardInterrupt:
            pass
