"""Inline native captures use reduced copies. Zoom links point to the original."""

SCREEN_WIDTHS = (320, 560, 720)


def screen_sources(locale, stem, sizes):
    base = f"/assets/screens/{locale}/{stem}"
    candidates = ", ".join(f"{base}-{width}.webp {width}w" for width in SCREEN_WIDTHS)
    return f'src="{base}-{SCREEN_WIDTHS[0]}.webp" srcset="{candidates}" sizes="{sizes}"'
