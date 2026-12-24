"""Verify deployed public pages, alternates, real assets and release-specific indexing/cache directives."""
from collections import defaultdict
from concurrent.futures import ThreadPoolExecutor
from datetime import datetime, timezone
from hashlib import sha256
from html.parser import HTMLParser
from urllib.error import HTTPError
from urllib.parse import urljoin, urlsplit, unquote
from urllib.request import HTTPRedirectHandler, Request, build_opener
import argparse
import json
from pathlib import Path
import xml.etree.ElementTree as ET

class Markup(HTMLParser):
    def __init__(self):
        super().__init__(convert_charrefs=True)
        self.elements = defaultdict(list)
        self.title = ''
        self.in_title = False
        self.in_main = False
        self.main_links = set()

    def has_recovery_links(self, home):
        directory = {'/': '/features/', '/es/': '/es/funciones/'}[home]
        return {home, directory} <= self.main_links

    def handle_starttag(self, tag, attrs):
        element = dict(attrs)
        self.elements[tag].append(element)
        if tag == 'main':
            self.in_main = True
        if self.in_main and tag == 'a' and 'href' in element:
            self.main_links.add(element['href'])
        if tag == 'title':
            self.in_title = True

    def handle_endtag(self, tag):
        if tag == 'main':
            self.in_main = False
        if tag == 'title':
            self.in_title = False

    def handle_data(self, data):
        if self.in_title:
            self.title += data

class InspectRedirect(HTTPRedirectHandler):
    def redirect_request(self, *args):
        return None


def robots_header(headers):
    # HTTPMessage.get() returns just the first occurrence. An edge can
    # append a stricter directive in a separate field.
    return ','.join(value for name, value in headers.items() if name.lower() == 'x-robots-tag')


def single_robots_meta(tags):
    # All search engines receive the same policy. Duplicate declarations
    # and crawler-specific overrides could silently deny part of the site.
    names = {'robots', 'googlebot', 'googlebot-image', 'bingbot', 'yandex', 'duckduckbot', 'applebot'}
    rules = [tag for tag in tags if (tag.get('name') or '').lower() in names]
    if len(rules) != 1 or rules[0]['name'].lower() != 'robots':
        return ''
    return rules[0].get('content') or ''


def fetch(url):
    request = Request(url, headers={'User-Agent': 'RITC-Site-Verification/1.0'})
    try:
        response = build_opener(InspectRedirect).open(request, timeout=20)
    except HTTPError as error:
        response = error
    with response:
        return response.status, response.url, response.headers, response.read()

def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--origin', default='https://roominthecart.com')
    parser.add_argument('--preview-origin', help='Request staging while checking production canonical URLs')
    parser.add_argument('--output', type=Path, required=True)
    parser.add_argument('--manifest', type=Path, help='Compare delivered files against the packaged SHA-256 inventory')
    parser.add_argument('--indexing', choices=('prelaunch', 'public'), default='prelaunch')
    parser.add_argument('--require-http-single-hop', action='store_true',
                        help='Fail if the upstream HTTP edge needs more than one redirect')
    args = parser.parse_args()
    indexable = args.indexing == 'public' and not args.preview_origin
    expected_robots = {'index' if indexable else 'noindex', 'follow'}
    def policy_matches(header):
        return {v.strip().lower() for v in header.split(',')} == expected_robots

    origin = args.origin.rstrip('/')
    host = (args.preview_origin or origin).rstrip('/')
    def get(url):
        wire = host + url[len(origin):] if url == origin or url.startswith(origin + '/') else url
        status, final, headers, body = fetch(wire)
        if host != origin and (final == host or final.startswith(host + '/')):
            final = origin + final[len(host):]
        return status, final, headers, body
    checks, failures = {}, []
    def check(ok, label):
        if not ok:
            failures.append(label)
    status, _, headers, xml = get(origin + '/sitemap.xml')
    check(status == 200, 'sitemap status')
    sitemap = ET.fromstring(xml)
    pages = [e.text for e in sitemap.findall('.//{*}loc')]
    check(len(set(pages)) == len(pages), 'unique sitemap URLs')
    pairs = [('/', '/es/'), ('/contact/', '/es/contacto/')]
    guide_routes = json.loads((Path(__file__).resolve().parents[1] / 'tests/guide-routes.json').read_text())
    pairs.extend((guide['en-US']['path'], guide['es-MX']['path']) for guide in guide_routes)
    expected = {origin + path: {'en-US': origin + en, 'es-MX': origin + es, 'x-default': origin + en}
                for en, es in pairs for path in (en, es)}
    check(set(pages) == set(expected), f'sitemap must contain all {len(expected)} expected canonical URLs')
    for entry in sitemap.findall('{*}url'):
        url = entry.findtext('{*}loc')
        links = entry.findall('{http://www.w3.org/1999/xhtml}link')
        mapped = {link.get('hreflang'): link.get('href') for link in links}
        check(len(links) == 3 and all(link.get('rel') == 'alternate' for link in links)
              and mapped == expected.get(url), f'{url} sitemap alternates')
    check(policy_matches(robots_header(headers)), 'sitemap HTTP indexing policy')
    entries, assets, titles, descriptions = {}, set(), [], []
    def route(url):
        return urlsplit(url).path or '/'
    for url in pages:
        if url not in expected:
            # A mismatched sitemap has already failed above. Only request
            # established canonical destinations in the release check.
            continue
        status, final, head, body = get(url)
        html = body.decode('utf8')
        dom = Markup()
        dom.feed(html)
        tags = dom.elements
        metas = {t.get('name',t.get('property','')):t.get('content','') for t in tags['meta']}
        alternates = {t.get('hreflang'):t.get('href') for t in tags['link'] if t.get('hreflang')}
        canonical = [t.get('href') for t in tags['link'] if t.get('rel')=='canonical']
        check(status == 200 and final == url, url+' canonical returns 200 directly')
        check(canonical == [url], url+' canonical tag')
        icons = [link.get('href') for link in tags['link'] if link.get('rel') == 'icon']
        check(icons == ['/assets/favicon.png'], url+' stable search icon')
        check(policy_matches(single_robots_meta(tags['meta'])), url+' indexing meta')
        check(policy_matches(robots_header(head)), url+' indexing response')
        check('must-revalidate' in head.get('Cache-Control',''), url+' HTML revalidates')
        check(len(tags['h1']) == 1 and len(dom.title.strip()) > 0, url+' h1/title')
        check(bool(metas.get('description')), url+' description')
        check(bool(metas.get('og:image')) and metas.get('twitter:image') == metas.get('og:image'),
              url+' matching social images')
        check(bool(metas.get('og:image:alt')) and metas.get('twitter:image:alt') == metas.get('og:image:alt'),
              url+' social image text alternatives')
        check(metas.get('og:title') == metas.get('twitter:title') == dom.title and
              metas.get('og:description') == metas.get('twitter:description') == metas.get('description'),
              url+' social titles and descriptions')
        check(metas.get('og:url') == url, url+' open graph URL')
        check(alternates == expected.get(url) and sum(bool(t.get('hreflang')) for t in tags['link']) == 3,
              url + ' exact locale pair and x-default')
        ids = {a['id'] for elements in tags.values() for a in elements if 'id' in a}
        hrefs = [urljoin(url,t['href']) for t in tags['a'] if t.get('href')]
        for tag, attr in [('img','src'),('source','src'),('script','src'),('link','href'),
                              ('video','src'),('video','poster')]:
            for t in tags[tag]:
                if tag=='link' and t.get('rel') not in ('stylesheet','icon','preload','apple-touch-icon','manifest'):
                    continue
                if t.get(attr):
                    assets.add(urljoin(url,t[attr]))
        for t in tags['img']+tags['source']:
            check(t not in tags['img'] or 'alt' in t, url+' image alternative')
            for s in (t.get('srcset') or '').split(','):
                if s.strip():
                    assets.add(urljoin(url,s.strip().split()[0]))
        if metas.get('og:image'):
            assets.add(urljoin(url,metas['og:image']))
        for t in tags['script']:
            if t.get('src'):
                linked = urlsplit(urljoin(url,t['src'])).hostname
                check(linked == urlsplit(origin).hostname, url+' unexpected external script '+str(linked))
        entries[url]=(ids,hrefs,alternates)
        lang=tags['html'][0].get('lang','')
        spanish = lang.lower().startswith('es')
        check(origin + ('/es/contacto/' if spanish else '/contact/') in hrefs, url+' contact link')
        required_help = ['https://help.roominthecart.com/' + document for document in ('support', 'privacy')]
        for help_url in required_help:
            check(any(link.split('?')[0].rstrip('/') == help_url and
                      ('lang=es' if spanish else 'lang=en') in urlsplit(link).query.split('&')
                      for link in hrefs), url+' localized official link '+help_url)
        check(lang == ('es-MX' if route(url).startswith('/es/') else 'en-US'),url+' html language')
        check(metas.get('og:locale') == lang.replace('-', '_') and
              metas.get('og:locale:alternate') == ('en_US' if spanish else 'es_MX'), url+' social locales')
        checks[url] = {'status':status,'lang':lang,'title':dom.title,'canonical':canonical,'alternate':alternates,'robots':robots_header(head)}
        titles.append(dom.title);descriptions.append(metas.get('description'))
    check(len(set(titles))==len(pages),'unique page titles')
    check(len(set(descriptions))==len(pages),'unique descriptions')
    for url,(_,hrefs,alternates) in entries.items():
        for target in alternates.values():
            check(target in entries and url in entries[target][2].values(),url+' reciprocal alternate '+str(target))
        for href in hrefs:
            part=urlsplit(href)
            if part.hostname != urlsplit(origin).hostname:
                continue
            target=origin+(part.path or '/')
            if part.path.startswith('/assets/'):
                assets.add(target)
            else:
                check(target in entries, url + ' internal link ' + href)
            if part.fragment and target in entries:
                check(unquote(part.fragment) in entries[target][0],url+' fragment '+href)
    local_assets=sorted(a for a in assets if urlsplit(a).hostname==urlsplit(origin).hostname)
    # Scope evidence to this origin, manifest and invocation. Keep only the digest.
    immutable_digests = {}
    def verify_asset(url):
        status, final, head, body = get(url)
        versioned = urlsplit(url).path.startswith('/assets/v/')
        cache = head.get('Cache-Control', '')
        immutable = versioned and 'immutable' in cache and 'max-age=31536000' in cache
        icon = url == origin + '/assets/favicon.png'
        cooking = url.startswith(origin + '/assets/cooking/')
        cache_ok = ('must-revalidate' in cache and 'immutable' not in cache) if icon or cooking else immutable
        robots_ok = policy_matches(robots_header(head))
        ok = status == 200 and final == url and bool(body)
        if icon:
            ok = (ok and body.startswith(b'\x89PNG\r\n\x1a\n') and
                  body[12:16] == b'IHDR' and body[16:24] == (64).to_bytes(4, 'big') * 2)
        if cooking and url.endswith('.mp4'):
            ok = (ok and head.get('Content-Type', '').split(';')[0] == 'video/mp4' and
                  head.get('Accept-Ranges', '').lower() == 'bytes' and body[4:8] == b'ftyp')
        if cooking and url.endswith('.jpg'):
            ok = ok and head.get('Content-Type', '').split(';')[0] == 'image/jpeg' and body[:3] == b'\xff\xd8\xff'
        digest = None
        if args.manifest and ok and final == url and immutable and robots_ok:
            digest = sha256(body).hexdigest()
        return url, ok, robots_ok, cache_ok, digest
    with ThreadPoolExecutor(max_workers=4) as pool:
        for url, ok, robots_ok, cache_ok, digest in pool.map(verify_asset, local_assets):
            check(ok, url + ' asset response')
            check(robots_ok, url + ' asset indexing policy')
            check(cache_ok, url + ' asset cache policy')
            if digest is not None:
                immutable_digests[url] = digest
    status, _, head, body = get(origin + '/robots.txt')
    robots = body.decode('utf8').lower()
    check(status == 200 and policy_matches(robots_header(head)), 'robots.txt status and indexing header')
    check(robots.splitlines() == ['user-agent: *','allow: /'] + ([f'sitemap: {origin}/sitemap.xml'] if indexable else []),
          'robots.txt discovery and sitemap announcement')
    missing_documents = {}
    for filename, home, lang in [('404.html', '/', 'en-US'), ('es/404.html', '/es/', 'es-MX')]:
        status, _, head, body = get(origin + home + 'this-page-does-not-exist-ritc-qa')
        dom = Markup()
        dom.feed(body.decode('utf8'))
        check(status == 404 and 'noindex' in head.get('X-Robots-Tag', '').lower(), filename + ' HTTP 404 and noindex')
        check(any(tag.get('name') == 'robots' and 'noindex' in tag.get('content', '').lower()
                  for tag in dom.elements['meta']), filename + ' HTML noindex')
        check(any(tag.get('lang') == lang for tag in dom.elements['html']), filename + ' language')
        check(dom.has_recovery_links(home), filename + ' recovery links')
        missing_documents[filename] = body
        direct_url = origin + '/' + filename
        direct_status, _, direct_head, direct_body = get(direct_url)
        if direct_status in (301, 302, 307, 308):
            location = urljoin(direct_url, direct_head.get('Location', ''))
            allowed = {origin + '/' + filename.removesuffix('.html'), host + '/' + filename.removesuffix('.html')}
            check(location in allowed, filename + ' direct URL normalization')
            if location in allowed:
                direct_status, _, direct_head, direct_body = get(location)
        check(direct_status in (200, 404) and direct_body == body and 'noindex' in direct_head.get('X-Robots-Tag', '').lower(),
              filename + ' direct URL excluded from indexing')

    def verify_redirect(probe):
        source, destination, expected_status = probe
        status, _, head, _ = fetch(source)
        return (status == expected_status and head.get('Location') == destination
                and 'noindex' in head.get('X-Robots-Tag', '').lower(), source)

    marketing_hosts = [host] if args.preview_origin else [origin, 'https://www.roominthecart.com',
                                                          'https://room-in-the-cart-public.pages.dev']
    probes = []
    for guide in guide_routes:
        for route_info in guide.values():
            if 'old' not in route_info:
                continue
            for hostname in marketing_hosts:
                for variant in (route_info['old'], route_info['old'].rstrip('/')):
                    query = '?source=launch-check'
                    probes.append((hostname + variant + query, host + route_info['path'] + query, 301))
    for en, es in pairs:
        for path in (en, es):
            if path == '/':
                continue
            query = '?source=launch-check'
            probes.append((host + path.rstrip('/') + query, host + path + query, 308))
    for shortcut, destination in [('/support', '/support'), ('/privacy', '/privacy'),
                                  ('/es/soporte/', '/support?lang=es#es'), ('/es/privacidad/', '/privacy?lang=es#es')]:
        probes.append((host + shortcut, 'https://help.roominthecart.com' + destination, 308))
    with ThreadPoolExecutor(max_workers=6) as pool:
        for ok, source in pool.map(verify_redirect, probes):
            check(ok, source + ' one-hop redirect and HTTP noindex')

    http_probes = []
    if not args.preview_origin:
        for source, target in [
            ('http://www.roominthecart.com/recipes/', '/recipes/'),
            ('http://roominthecart.com/recipes', '/recipes/'),
            ('http://roominthecart.com/guides/pantry-inventory/', '/pantry-inventory/'),
        ]:
            query = '?source=launch-check'
            status, _, head, _ = fetch(source + query)
            direct = status in (301, 308) and head.get('Location') == origin + target + query
            http_probes.append({'source':source + query, 'status':status, 'location':head.get('Location'), 'oneHop':direct})
            if args.require_http_single_hop:
                check(direct, source + ' upstream HTTP normalization')
    matched_files = 0
    reused_assets = 0
    if args.manifest:
        manifest = json.loads(args.manifest.read_text())
        files = [(name, data['sha256']) for name, data in manifest.items() if name not in {'_headers', '_worker.js', '_routes.json', '_redirects'}]
        reused_assets = sum(origin + '/' + name in immutable_digests for name, _ in files)
        def verify_file(item):
            name, expected_hash = item
            if name in missing_documents:
                return sha256(missing_documents[name]).hexdigest() == expected_hash, name
            path = '/' + name.removesuffix('index.html') if name.endswith('index.html') else '/' + name
            url = origin + path
            if url in immutable_digests:
                return immutable_digests[url] == expected_hash, path
            status, _, head, data = get(url)
            # The public artifact serves stricter HTML/robots bytes on its preview hostname.
            if args.preview_origin and args.indexing == 'public':
                if name.endswith('index.html'):
                    data = data.replace(b'<meta name="robots" content="noindex,follow">',
                                        b'<meta name="robots" content="index,follow">', 1)
                elif name == 'robots.txt':
                    data += f'Sitemap: {origin}/sitemap.xml\n'.encode()
            cache = head.get('Cache-Control', '')
            cache_ok = ('max-age=31536000' in cache and 'immutable' in cache) if name.startswith('assets/v/') else 'must-revalidate' in cache
            return (status == 200 and sha256(data).hexdigest() == expected_hash and cache_ok
                    and policy_matches(robots_header(head))), path
        with ThreadPoolExecutor(max_workers=6) as pool:
            for ok, path in pool.map(verify_file, files):
                check(ok, path + ' packaged file SHA-256 and indexing policy')
                matched_files += int(ok)
    result={'checkedAt':datetime.now(timezone.utc).isoformat(),'pages':checks,'checkedAssets':len(local_assets),
            'indexingMode':args.indexing, 'upstreamHttpRedirects':http_probes, 'redirectChecks':len(probes),'matchedManifestFiles':matched_files,'reusedImmutableAssets':reused_assets,'issues':failures}
    args.output.write_text(json.dumps(result,indent=2,ensure_ascii=False)+'\n')
    print(len(pages),'pages;',len(local_assets),'assets;',len(failures),'issues')
    for failure in failures:
        print(failure)
    return bool(failures)
if __name__=='__main__':
    raise SystemExit(main())
