"""Package the public help pages and their assets as a static Vercel build."""
import argparse
import json
import re
from pathlib import Path
from shutil import copyfile

source = Path(__file__).resolve().parent
parser = argparse.ArgumentParser(description=__doc__)
parser.add_argument("output", type=Path, help="New Vercel Build Output directory")
output = parser.parse_args().output
output.mkdir(parents=True, exist_ok=False)

copyfile(source / "config.json", output / "config.json")
# Only publish the reviewed image inventory. Keep source capture details out of the site.
shots = json.loads((source.parent / "qa" / "help-captures.json").read_text())["captures"]
images = [name for shot in shots for name in shot["assetsSHA256"]]
if not all(re.fullmatch(r"[a-z-]+-(?:en|es)-[0-9]+[.]webp", name) for name in images):
    raise ValueError("Unexpected Help image name")

for asset in (
    "share-help.jpg", "pear-up.webp", "pear-help.webp", "pear-letter.webp", *("examples/" + name for name in images),
    "privacy/index.html", "support/index.html", "404.html", "icon.png", "app-icon.png", "shell.css",
    "fonts/figtree-latin-wght-normal.woff2", "fonts/figtree-OFL.txt",
    "fonts/bitter-latin-800.woff2", "fonts/bitter-OFL.txt",
):
    destination = output / "static" / asset
    destination.parent.mkdir(parents=True, exist_ok=True)
    copyfile(source / "public" / asset, destination)
