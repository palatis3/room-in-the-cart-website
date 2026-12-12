from hashlib import sha256
from html.parser import HTMLParser
from pathlib import Path
import argparse
import json
import re
import zipfile

hosting = Path(__file__).resolve().parent
parser = argparse.ArgumentParser(description="Package one verified indexing mode for Cloudflare Pages.")
parser.add_argument("name")
parser.add_argument("--indexing", choices=("prelaunch", "public"), default="prelaunch")
parser.add_argument("--indexnow-key-file", type=Path, help="Optional public release proof, kept outside the source tree")
args = parser.parse_args()
public_indexing = args.indexing == "public"
indexnow = ""
if args.indexnow_key_file:
    if not public_indexing:
        parser.error("IndexNow requires the public indexing mode")
    indexnow = args.indexnow_key_file.read_text(encoding="ascii").strip()
    if not re.fullmatch("[a-f0-9]{32}", indexnow):
        parser.error("Use a 32-character lowercase hex IndexNow key")
public = hosting.parent / ("dist-public" if public_indexing else "dist")
name = args.name
archive_path = hosting / f"{name}.zip"

class Robots(HTMLParser):
    def __init__(self):
        super().__init__()
        self.values = []

    def handle_starttag(self, tag, attributes):
        attrs = dict(attributes)
        if tag == "meta" and attrs.get("name", "").lower() == "robots":
            self.values.append({v.strip().lower() for v in attrs.get("content", "").split(",")})

assets = {}
for path in sorted(public.rglob("*")):
    relative = path.relative_to(public)
    if any(part.startswith(".") for part in relative.parts) or path.is_symlink():
        raise ValueError(f"Unexpected hidden path or symlink: {relative}")
    if path.is_file():
        assets[str(relative)] = path
guide_routes = json.loads((hosting.parent / "tests/guide-routes.json").read_text())
page_paths = ["/", "/es/", "/contact/", "/es/contacto/"]
page_paths.extend(route["path"] for pair in guide_routes for route in pair.values())
expected_pages = {path.lstrip("/") + "index.html" for path in page_paths}
error_documents = {"404.html", "es/404.html"}
packaged_pages = {name for name in assets if name.endswith(".html") and name not in error_documents}
if packaged_pages != expected_pages:
    raise ValueError(f"Unexpected page inventory: missing {sorted(expected_pages - packaged_pages)}, extra {sorted(packaged_pages - expected_pages)}")
for needed in ("robots.txt", "sitemap.xml", *sorted(error_documents)):
    if needed not in assets:
        raise ValueError(f"Missing release file: {needed}")
robots_text = (public / "robots.txt").read_text()
announcement = "Sitemap: https://roominthecart.com/sitemap.xml"
if robots_text.splitlines() != ["User-agent: *", "Allow: /"] + ([announcement] if public_indexing else []):
    raise ValueError(f"robots.txt disagrees with {args.indexing} release")
# Keep the current build's resources off the function quota. Old fingerprints
# still need the worker's safe redirect on both release modes.
versions = {name.split("/")[2] for name in assets if name.startswith("assets/v/")}
if len(versions) != 1 or not re.fullmatch("[0-9a-f]{24}", next(iter(versions))):
    raise ValueError("Expected a single release asset fingerprint")
current = f"/assets/v/{versions.pop()}/*"
routes = {"version": 1, "include": ["/*"], "exclude": [current, "/assets/favicon.png"]}
headers = (hosting / "_headers").read_text()
headers += f"\n{current}\n  Cache-Control: public, max-age=31536000, immutable\n"
if public_indexing:
    # Keep noindex for previews, unrecognized paths and error documents even
    # when Pages serves static content. Narrow rules must follow the default.
    for route in [*page_paths, current, "/assets/favicon.png", "/robots.txt", "/sitemap.xml"]:
        headers += f"\nhttps://roominthecart.com{route}\n  ! X-Robots-Tag\n  X-Robots-Tag: index, follow\n"
    if len(page_paths) + 6 > 100:
        raise ValueError("Cloudflare Pages supports at most 100 header rules")

# When Pages serves the static site without the worker, old links must still
# work. An external _redirects rule would also forward private query strings.
redirects = []
for pair in guide_routes:
    for route in pair.values():
        if "old" in route:
            for prefix in (route["old"].rstrip("/"), route["old"]):
                redirects.append(f'{prefix} {route["path"]} 301')
for address in ("/support", "/privacy", "/es/soporte", "/es/privacidad"):
    contact = "/es/contacto/" if address.startswith("/es/") else "/contact/"
    redirects.extend(f"{address}{slash} {contact} 200" for slash in ("", "/"))

config = {
    "_headers": headers.encode(),
    "_routes.json": (json.dumps(routes) + "\n").encode(),
    "_redirects": ("\n".join(redirects) + "\n").encode(),
    "_worker.js": (hosting / "_worker.js").read_bytes(),
}
if assets.keys() & config.keys():
    raise ValueError(f"Conflicting deployment config in dist: {sorted(assets.keys() & config.keys())}")
manifest = {}
with zipfile.ZipFile(archive_path.with_suffix(".partial"), "w", compression=zipfile.ZIP_DEFLATED) as archive:
    for relative in sorted(assets.keys() | config.keys()):
        data = config[relative] if relative in config else assets[relative].read_bytes()
        if relative == "_worker.js" and public_indexing:
            marker = b"const publicIndexing = false;"
            if data.count(marker) != 1:
                raise ValueError("Worker indexing mode marker missing or ambiguous")
            data = data.replace(marker, b"const publicIndexing = true;")
            if indexnow:
                proof = b'const indexNowKey = "";'
                if data.count(proof) != 1:
                    raise ValueError("IndexNow marker missing or ambiguous")
                data = data.replace(proof, f'const indexNowKey = "{indexnow}";'.encode("ascii"))
        if len(data) > 25 * 1024 * 1024:
            raise ValueError(f"Exceeds dashboard asset limit: {relative}")
        if relative.lower().endswith(".html"):
            parser = Robots()
            parser.feed(data.decode("utf-8"))
            expected = "index" if public_indexing and relative not in error_documents else "noindex"
            if parser.values != [{expected, "follow"}]:
                raise ValueError(f"Expected one robots meta with {expected}, follow: {relative}")
        # Fix archive metadata so packaging identical files reproduces the upload.
        member = zipfile.ZipInfo(relative, date_time=(1980, 1, 1, 0, 0, 0))
        member.create_system = 3
        member.external_attr = 0o100644 << 16
        archive.writestr(member, data, compress_type=zipfile.ZIP_DEFLATED)
        manifest[relative] = {"bytes": len(data), "sha256": sha256(data).hexdigest()}
archive_path.with_suffix(".partial").replace(archive_path)
(hosting / f"{name}-manifest.json").write_text(json.dumps(manifest, indent=2) + "\n")
print(f"{args.indexing}: {len(manifest)} files, {archive_path.stat().st_size:,} compressed bytes, SHA-256 {sha256(archive_path.read_bytes()).hexdigest()}")
