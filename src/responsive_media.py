"""Inline native captures use reduced copies. Zoom links point to the original."""

SCREEN_WIDTHS = (320, 560, 720)


def screen_sources(locale, stem, sizes, widths=SCREEN_WIDTHS):
    base = f"/assets/screens/{locale}/{stem}"
    candidates = ", ".join(f"{base}-{width}.webp {width}w" for width in widths)
    return f'src="{base}-{widths[0]}.webp" srcset="{candidates}" sizes="{sizes}"'
