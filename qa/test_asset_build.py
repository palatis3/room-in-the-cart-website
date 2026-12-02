"""Regression coverage for resource invalidation, dependent URLs and stable links."""
from pathlib import Path
import sys
from tempfile import TemporaryDirectory

sys.path.insert(0, str(Path(__file__).resolve().parents[1] / 'src'))
from asset_build import build_assets

with TemporaryDirectory() as tmp:
    root = Path(tmp)
    source = root / 'src'
    media = source / 'media'
    scripts = source / 'assets'
    media.mkdir(parents=True)
    scripts.mkdir()
    (media / 'photo.webp').write_bytes(b'first')
    (scripts / 'site.css').write_text('a{background:url(/assets/photo.webp)}')
    one = build_assets(source, root / 'one', 'prelaunch')
    two = build_assets(source, root / 'two', 'prelaunch')
    assert one == two
    assert (root / 'one' / one.strip('/') / 'site.css').read_text() == f'a{{background:url({one}photo.webp)}}'
    assert (root / 'one/assets/site.css').read_bytes() == (scripts / 'site.css').read_bytes()

    public = build_assets(source, root / 'site', 'public')
    assert public != one, 'release indexing policy also changes immutable resource headers'
    (media / 'photo.webp').write_bytes(b'next')
    changed = build_assets(source, root / 'three', 'prelaunch')
    assert changed != one
    assert (root / 'three' / changed.strip('/') / 'photo.webp').read_bytes() == b'next'
