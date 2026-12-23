"""Reserve each localized screenshot's actual proportions before it decodes."""

import re
from functools import lru_cache
from pathlib import Path

# Only match the local captures emitted by the Python page templates.
_SCREEN = re.compile(r'<img\b[^>]*?\ssrc="/assets/screens/((?:en-US|es-MX)/[a-z0-9.-]+)"[^>]*>')
_DIMENSION = re.compile(r'\s(?:width|height)="[0-9]+"')


@lru_cache(maxsize=None)
def dimensions(name):
    with (Path(__file__).parent / "media" / "screens" / name).open("rb") as image:
        header = image.read(32)
    if header[:4] == b'\x89PNG':
        return int.from_bytes(header[16:20], "big"), int.from_bytes(header[20:24], "big")
    if header[8:12] == b"WEBP":
        if header[12:16] == b"VP8 ":
            return tuple(int.from_bytes(header[i:i+2], "little") & 16383 for i in (26, 28))
        if header[12:16] == b"VP8X":
            return tuple(int.from_bytes(header[i:i+3], "little") + 1 for i in (24, 27))
        if header[12:16] == b"VP8L":
            bits = int.from_bytes(header[21:25], "little")
            return 1 + (bits & 16383), 1 + ((bits >> 14) & 16383)
    # JPEG fallback dimensions are specified by the price-book template.
    return None


def reserve_native_screens(markup):
    def sized(match):
        dims = dimensions(match.group(1))
        if dims is None:
            return match.group()
        width, height = dims
        tag = _DIMENSION.sub("", match.group()[:-1])
        return f'{tag} width="{width}" height="{height}">'
    return _SCREEN.sub(sized, markup)
