"""Refresh inline WebP copies after replacing a native capture (requires Pillow)."""
import argparse
from pathlib import Path
import sys

from PIL import Image

sys.path.insert(0, str(Path(__file__).resolve().parents[1] / "src"))
from responsive_media import SCREEN_WIDTHS


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("captures", type=Path, nargs="+", help="original full-size WebP screenshots")
    for path in parser.parse_args().captures:
        with Image.open(path) as original:
            if original.format != "WEBP" or original.width < max(SCREEN_WIDTHS):
                parser.error(f"Expected a full-size WebP capture at {path}")
            image = original.convert("RGB")
        for width in SCREEN_WIDTHS:
            height = round(image.height * width / image.width)
            thumbnail = image.resize((width, height), Image.Resampling.LANCZOS)
            thumbnail.save(path.with_stem(f"{path.stem}-{width}"), format="WEBP", quality=82, method=6)


if __name__ == "__main__":
    main()
