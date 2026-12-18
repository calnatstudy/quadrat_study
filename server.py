
def _resolve_subfolder_index(raw_path):
    clean = urllib.parse.unquote(raw_path.split("?")[0]).lstrip("/")
    if not clean:
        return None
    if os.path.isdir(clean):
        idx_file = os.path.join(clean, "index.html")
        if os.path.isfile(idx_file):
            return "/" + idx_file.replace("\\", "/")
    return None


import os, urllib.parse
try:
    from PIL import Image, ImageOps
except ImportError:
    Image = None

def _ensure_web_photo(rel_path):
    if not Image or not rel_path.startswith("web_photos/"):
        return
    dst = urllib.parse.unquote(rel_path)
    if os.path.exists(dst):
        return
    src = dst[len("web_photos/"):]
    if not os.path.isfile(src):
        return
    try:
        os.makedirs(os.path.dirname(dst), exist_ok=True)
        with Image.open(src) as im:
            im = ImageOps.exif_transpose(im)
            if im.mode not in ("RGB", "L"):
                im = im.convert("RGB")
            im.thumbnail((1600, 1600), Image.Resampling.LANCZOS)
            if dst.lower().endswith(".png"):
                im.save(dst, optimize=True)
            else:
                im.save(dst, format="JPEG", quality=82, optimize=True)
        print(f"Auto-optimized new photo: {dst}", flush=True)
    except Exception as e:
        print(f"Auto-optimize skipped ({src}): {e}", flush=True)

from http.server import ThreadingHTTPServer
import os
from http.server import HTTPServer, SimpleHTTPRequestHandler
from urllib.parse import unquote

SAVE_TOKEN = os.environ.get("SAVE_TOKEN", "")  # Optional: set SAVE_TOKEN="secret" before starting

class Handler(SimpleHTTPRequestHandler):
    def end_headers(self):
        self.send_header("Cache-Control", "no-store, no-cache, must-revalidate")
        self.send_header("Access-Control-Allow-Origin", "*")
        super().end_headers()

    def translate_path(self, path):
        resolved = super().translate_path(path)
        if os.path.exists(resolved):
            return resolved
        basename = os.path.basename(unquote(path.split("?")[0]))
        if basename:
            for root, _, files in os.walk("."):
                if basename in files:
                    return os.path.abspath(os.path.join(root, basename))
        return resolved

    def do_POST(self):
        if self.path.split("?")[0] == "/save-readme":
            try:
                length = int(self.headers.get("Content-Length", 0))
                body = self.rfile.read(length)
                with open("README.md", "wb") as f:
                    f.write(body)
                print(f"Saved README.md ({len(body)} bytes)", flush=True)
                self.send_response(200)
                self.send_header("Content-Type", "application/json")
                self.end_headers()
                self.wfile.write(b'{"ok":true}')
            except Exception as e:
                self.send_response(500)
                self.end_headers()
                self.wfile.write(str(e).encode())
            return
        if self.path == "/save":
            if SAVE_TOKEN and self.headers.get("X-Save-Token") != SAVE_TOKEN:
                self.send_response(403)
                self.end_headers()
                self.wfile.write(b"Forbidden")
                return
            length = int(self.headers.get("Content-Length", 0))
            body = self.rfile.read(length)
            with open("data.js", "wb") as f:
                f.write(body)
            self.send_response(200)
            self.end_headers()
            self.wfile.write(b"Saved")

print("Running on http://0.0.0 (LAN + External Tunnel Ready)")


import ssl, threading, socket
def _serve_8080(family, addr):
    try:
        ctx = ssl.SSLContext(ssl.PROTOCOL_TLS_SERVER)
        ctx.load_cert_chain("cert.pem", "key.pem")
        class Srv(ThreadingHTTPServer):
            address_family = family
            allow_reuse_address = True
        httpd = Srv(addr, Handler)
        httpd.socket = ctx.wrap_socket(httpd.socket, server_side=True)
        print(f"Serving HTTPS on {addr}", flush=True)
        httpd.serve_forever()
    except Exception as e:
        print(f"8080 bind note ({addr}): {e}", flush=True)

threading.Thread(target=_serve_8080, args=(socket.AF_INET, ("0.0.0.0", 8080)), daemon=True).start()
threading.Thread(target=_serve_8080, args=(socket.AF_INET6, ("::", 8080)), daemon=True).start()
HTTPServer(("0.0.0.0", 8000), Handler).serve_forever()
