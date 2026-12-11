"""Package the public help pages and their assets as a static Vercel build."""
import argparse
from pathlib import Path
from shutil import copyfile

source = Path(__file__).resolve().parent
parser = argparse.ArgumentParser(description=__doc__)
parser.add_argument("output", type=Path, help="New Vercel Build Output directory")
output = parser.parse_args().output
output.mkdir(parents=True, exist_ok=False)

copyfile(source / "config.json", output / "config.json")
for asset in (
    "privacy/index.html", "support/index.html", "404.html", "icon.png", "app-icon.png", "shell.css",
    "fonts/figtree-latin-wght-normal.woff2", "fonts/figtree-OFL.txt",
    "fonts/bitter-latin-800.woff2", "fonts/bitter-OFL.txt",
):
    destination = output / "static" / asset
    destination.parent.mkdir(parents=True, exist_ok=True)
    copyfile(source / "public" / asset, destination)
