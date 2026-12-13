"""Regression coverage for resource invalidation, dependent URLs and stable links."""
from pathlib import Path
import sys
from tempfile import TemporaryDirectory

sys.path.insert(0, str(Path(__file__).resolve().parents[1] / 'src'))
from asset_build import build_assets, compact_shell

shell = b"// guidance\n  let example = 'https://example.com'; // keep this\n"
assert compact_shell(shell) == b"\nlet example = 'https://example.com'; // keep this\n"
for sensitive in (b"`first\n  // text`", b"'first\\\n  // text'", b"/*\n  // comment */"):
    assert compact_shell(shell + sensitive) == shell + sensitive

assert compact_shell(b"  a {\n    color: red;\n  }", css=True) == b"a {\ncolor: red;\n}"
assert compact_shell(b"  /* note\n     for editors */\n  a { color: red; }", css=True) == b"\n\na { color: red; }"
for value in (b'/* inline */ a {}', b'/*! keep */', b'/* @license keep */', b'/* @preserve */',
              b'a::before { content: "/* */"; }', b'a { content: "start\\\n/* keep */\\\nend"; }'):
    assert compact_shell(value, css=True) == value
with TemporaryDirectory() as tmp:
    root = Path(tmp)
    source = root / 'src'
    media = source / 'media'
    scripts = source / 'assets'
    media.mkdir(parents=True)
    scripts.mkdir()
    (media / 'photo.webp').write_bytes(b'first')
    (scripts / 'site.css').write_text('a{background:url(/assets/photo.webp)}')
    (scripts / 'site.js').write_bytes(shell)
    one = build_assets(source, root / 'one', 'prelaunch')
    assert (root / 'one/assets/site.js').read_bytes() == shell
    assert (root / 'one' / one.strip('/') / 'site.js').read_bytes() == compact_shell(shell)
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
