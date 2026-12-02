"""Generate a Cloudflare Bulk Redirect CSV for HTTP marketing documents only."""
from csv import writer
import json
from pathlib import Path
import sys

site = 'roominthecart.com'
routes = json.loads((Path(__file__).resolve().parents[1] / 'tests/guide-routes.json').read_text())
pages = {path: path for path in ('/', '/es/', '/contact/', '/es/contacto/')}
for pair in routes:
    for route in pair.values():
        pages[route['path']] = route['path']
        if 'old' in route:
            pages[route['old']] = route['path']

csv = writer(sys.stdout, lineterminator='\n')
for host in (site, 'www.' + site):
    for path, destination in sorted(pages.items()):
        for variant in sorted({path, path.rstrip('/') or '/', path + 'index.html'}):
            csv.writerow([f'http://{host}{variant}', f'https://{site}{destination}',
                          308 if path == destination else 301, 'TRUE', 'FALSE', 'FALSE', 'FALSE'])
