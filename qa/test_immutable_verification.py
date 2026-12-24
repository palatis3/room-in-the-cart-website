"""Run the release verifier against the built site with controlled edge responses."""
from collections import Counter
from contextlib import redirect_stdout
from hashlib import sha256
from io import StringIO
from http.client import HTTPMessage
import json
from pathlib import Path
import sys
from tempfile import TemporaryDirectory
from threading import Lock
from unittest.mock import patch
from urllib.parse import urlsplit

ROOT = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(ROOT / 'tools'))
import verify_site

DIST = ROOT / 'dist'
PREVIEW = 'https://preview.example'
HELP = 'https://help.roominthecart.com'
legacy = {route['old'].strip('/'): route['path']
          for pair in json.loads((ROOT / 'tests/guide-routes.json').read_text())
          for route in pair.values() if 'old' in route}
help_paths = {'/support': '/support', '/privacy': '/privacy',
              '/es/soporte/': '/support?lang=es#es', '/es/privacidad/': '/privacy?lang=es#es'}
home = verify_site.Markup()
home.feed((DIST / 'index.html').read_text())
style = next(tag['href'] for tag in home.elements['link'] if tag.get('rel') == 'stylesheet')
image = next(tag['content'] for tag in home.elements['meta'] if tag.get('property') == 'og:image')
image = urlsplit(image).path
assert style.startswith('/assets/v/') and image.startswith('/assets/v/')
favicon = '/assets/favicon.png'
video = '/assets/cooking/tomato-eggs-es-MX.mp4'
assert [tag['href'] for tag in home.elements['link'] if tag.get('rel') == 'icon'] == [favicon]
manifest = {name: {'sha256': sha256((DIST / name).read_bytes()).hexdigest()}
            for name in (style[1:], image[1:], favicon[1:], video[1:], 'es/index.html')}


def exercise(folder, faulty):
    requests = Counter()
    lock = Lock()

    def fetch(url):
        assert urlsplit(url).netloc == urlsplit(PREVIEW).netloc
        path = urlsplit(url).path
        query = urlsplit(url).query
        with lock:
            requests[path] += 1
            visit = requests[path]
        headers = HTTPMessage()
        headers['X-Robots-Tag'] = 'noindex,follow'
        headers['Cache-Control'] = 'must-revalidate'
        if faulty and path == '/features/':
            headers['X-Robots-Tag'] = 'index,follow'
        if path in help_paths:
            headers['Location'] = HELP + help_paths[path]
            if faulty and path == '/support':
                headers.replace_header('Location', PREVIEW + '/')
            return 308, url, headers, b''
        if query:
            old = path.strip('/') in legacy
            dest = legacy[path.strip('/')] if old else path.rstrip('/') + '/'
            headers['Location'] = PREVIEW + dest + '?' + query
            return 301 if old else 308, url, headers, b''
        if path.endswith('this-page-does-not-exist-ritc-qa'):
            doc = 'es/404.html' if path.startswith('/es/') else '404.html'
            return 404, url, headers, (DIST / doc).read_bytes()
        if path.startswith('/assets/cooking/'):
            is_movie = path.endswith('.mp4')
            headers['Content-Type'] = 'video/mp4' if is_movie else 'image/jpeg'
            if is_movie and not (faulty and path == video):
                headers['Accept-Ranges'] = 'bytes'
        if path.startswith('/assets/v/'):
            headers.replace_header('Cache-Control', 'public,max-age=31536000,immutable')
        name = path.lstrip('/') + ('index.html' if path.endswith('/') else '')
        data = (DIST / name).read_bytes()
        if faulty and (path == style or (path == '/es/' and visit == 2)):
            data += b'changed after packaging'
        if faulty and path == image and visit == 1:
            del headers['X-Robots-Tag']
        if faulty and path == favicon and visit == 1:
            headers.replace_header('Cache-Control', 'public,max-age=31536000,immutable')
            data = data[:20] + (63).to_bytes(4, 'big') + data[24:]
        if faulty and path == '/':
            data = data.replace(b'rel="icon"', b'rel="broken-icon"')
        if faulty and path == '/es/funciones/':
            data = data.replace(b'</head>', b'<meta name="Googlebot" content="index"></head>')
        return 200, url, headers, data

    inventory = folder / 'manifest.json'
    report = folder / 'report.json'
    config = {name: {'sha256': 'config-only'} for name in ('_headers', '_redirects', '_routes.json', '_worker.js')}
    inventory.write_text(json.dumps({**manifest, **config}))
    argv = ['verify_site', '--manifest', str(inventory), '--output', str(report), '--preview-origin', PREVIEW]
    with patch.object(verify_site, 'fetch', fetch), patch.object(sys, 'argv', argv), redirect_stdout(StringIO()):
        failed = verify_site.main()
    result = json.loads(report.read_text())
    assert failed == faulty, result['issues']
    assert requests[video] == 2
    assert requests[favicon] == 2  # Revalidated files never reuse an immutable digest.
    assert requests[style] == 1 and requests['/es/'] == 2
    if faulty:
        assert requests[image] == 2 and result['reusedImmutableAssets'] == 1
        assert len(result['issues']) == 10, result['issues']
        for label in (video + ' asset response', '/ stable search icon', favicon + ' asset response', favicon + ' asset cache policy',
                      style + ' packaged file', image + ' asset indexing policy',
                      '/es/ packaged file', '/support one-hop redirect',
                      '/features/ indexing response', '/es/funciones/ indexing meta'):
            assert any(label in issue for issue in result['issues']), label
    else:
        assert requests[image] == 1 and result['reusedImmutableAssets'] == 2
        assert result['matchedManifestFiles'] == len(manifest)


with TemporaryDirectory() as temporary:
    exercise(Path(temporary), faulty=False)
    exercise(Path(temporary), faulty=True)
