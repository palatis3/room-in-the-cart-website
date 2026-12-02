"""Publish one immutable namespace for the site's interdependent browser assets."""
from hashlib import sha256
from pathlib import Path
from shutil import copytree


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
        target.write_bytes(data)
    return prefix
