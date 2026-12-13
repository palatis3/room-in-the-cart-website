"""Publish one immutable namespace for the site's interdependent browser assets."""
import re
from hashlib import sha256
from pathlib import Path
from shutil import copytree


def compact_shell(data, *, css=False):
    """Keep source files readable and trim indentation on the shared shell.

    Keep line boundaries and unversioned source intact. Opt out if a multiline
    literal or block comment could make whitespace or a // line significant.
    """
    if b"\\\n" in data or b"\\\r" in data or (not css and (b"`" in data or b"/*" in data)):
        return data
    if css:
        # Drop standalone explanatory comments only in fingerprinted copies.
        # Keep line numbers and skip ambiguous inline or preserved comments.
        pattern = rb"^[ \t]*/\*(?!!)(?:(?!\*/).)*\*/[ \t]*\r?$"
        def blank(match):
            comment = match.group()
            if b"@license" in comment.lower() or b"@preserve" in comment.lower():
                return comment
            return b"\n" * comment.count(b"\n")
        stripped, count = re.subn(pattern, blank, data, flags=re.M | re.S)
        if count == data.count(b"/*") == data.count(b"*/"):
            data = stripped
    lines = (line.lstrip(b" \t") for line in data.split(b"\n"))
    return b"\n".join(b"" if not css and line.startswith(b"//") else line for line in lines)


def build_assets(source, output, indexing):
    assets = output / "assets"
    copytree(source / "media", assets)
    copytree(source / "assets", assets, dirs_exist_ok=True)
    files = sorted(path.relative_to(assets) for path in assets.rglob("*") if path.is_file())
    if (assets / "v").exists():
        raise ValueError("assets/v is reserved for the generated release namespace")

    # Include the URL transformation and indexing policy. Browsers can cache a
    # fingerprinted response and its robots headers across releases for a year.
    digest = sha256(Path(__file__).read_bytes() + indexing.encode("ascii"))
    for relative in files:
        digest.update(relative.as_posix().encode("utf8") + b"\0")
        digest.update(sha256((assets / relative).read_bytes()).digest())
    version = digest.hexdigest()[:24]
    prefix = f"/assets/v/{version}/"
    for relative in files:
        source_file = assets / relative
        target = assets / "v" / version / relative
        target.parent.mkdir(parents=True, exist_ok=True)
        data = source_file.read_bytes()
        if relative.suffix in {".css", ".js", ".mjs"}:
            data = data.replace(b"/assets/", prefix.encode("ascii"))
        if relative.as_posix() in {"site.js", "kitchen-gallery.js", "site.css", "homepage.css", "product-overview.css"}:
            data = compact_shell(data, css=relative.suffix == ".css")
        target.write_bytes(data)
    return prefix
