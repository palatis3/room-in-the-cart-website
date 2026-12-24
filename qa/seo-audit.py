"""Check the canonical page map, crawl directives, page graph and bilingual metadata. No external requests."""
import argparse
from datetime import date, datetime
import sys
from html.parser import HTMLParser
from pathlib import Path
from urllib.parse import urlsplit, unquote
import json
import xml.etree.ElementTree as ET

ROOT = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(ROOT))
from tools.verify_site import Markup as ReleaseMarkup, single_robots_meta
from qa.check_site_links import verify as check_site_links

DIST = ROOT / 'dist'
ORIGIN = 'https://roominthecart.com'
HOME = {'en-US': '/', 'es-MX': '/es/'}
CONTACT = {'en-US': '/contact/', 'es-MX': '/es/contacto/'}
GUIDES = json.loads((ROOT / 'tests/guide-routes.json').read_text())
PAIRS = [HOME, CONTACT, *[{lang: route['path'] for lang, route in guide.items()} for guide in GUIDES]]
ALTERNATES = {path: {'en-US': ORIGIN + pair['en-US'], 'es-MX': ORIGIN + pair['es-MX'],
                     'x-default': ORIGIN + pair['en-US']} for pair in PAIRS for path in pair.values()}
PUBLISHER = 'Venture House Group LLC'
EMAIL = 'hello@roominthecart.com'


class Page(HTMLParser):
    def __init__(self, html):
        super().__init__(convert_charrefs=True)
        self.lang, self.title, self.part = '', '', ''
        self.links, self.anchors, self.images, self.jsonld = [], [], [], []
        self.picture_sources, self.meta_tags, self.videos = [], [], []
        self.identifiers, self.h1, self.meta = [], 0, {}
        self.footer_links, self.footer_text = [], []
        self.main_links, self.main_text = [], []
        self.in_main = self.in_footer = False
        self.feed(html)

    def handle_starttag(self, tag, attrs):
        a = dict(attrs)
        if 'id' in a: self.identifiers.append(a['id'])
        if tag == 'html': self.lang = a['lang']
        if tag == 'link': self.links.append(a)
        if tag == 'footer': self.in_footer = True
        if tag == 'main': self.in_main = True
        if tag == 'a' and 'href' in a:
            self.anchors.append(a['href'])
            if self.in_footer: self.footer_links.append(a['href'])
            if self.in_main: self.main_links.append(a['href'])
        if tag == 'img': self.images.append(a)
        if tag == 'video': self.videos.append(a)
        if tag == 'source' and 'srcset' in a: self.picture_sources.append(a)
        if tag == 'h1': self.h1 += 1
        if tag == 'meta':
            self.meta_tags.append(a)
            self.meta[a.get('name', a.get('property'))] = a.get('content')
        if tag == 'title': self.part = 'title'
        if tag == 'script' and a.get('type') == 'application/ld+json': self.part = 'json'

    def handle_endtag(self, tag):
        if tag in ('title', 'script'): self.part = ''
        if tag == 'footer': self.in_footer = False
        if tag == 'main': self.in_main = False

    def handle_data(self, data):
        if self.part == 'title': self.title += data
        if self.part == 'json': self.jsonld.append(json.loads(data))
        if self.in_main and not self.part: self.main_text.append(data)
        if self.in_footer: self.footer_text.append(data)

    def canonical(self):
        return [a.get('href') for a in self.links if a.get('rel') == 'canonical']

    def alternates(self):
        return {a['hreflang']: a['href'] for a in self.links if a.get('rel') == 'alternate'}


def disk_target(path, output):
    target = output / unquote(path.lstrip('/'))
    return target / 'index.html' if path.endswith('/') else target


def run(indexing="prelaunch"):
    public = indexing == "public"
    output = ROOT / "dist-public" if public else DIST
    pages = {}
    for file in output.rglob('*.html'):
        path = '/' + str(file.relative_to(output)).removesuffix('index.html')
        pages[path] = Page(file.read_text())
    sitemap = ET.parse(output / 'sitemap.xml')
    urls = [elem.text for elem in sitemap.findall('.//{*}loc')]
    assert len(set(urls)) == len(urls) == len(ALTERNATES) == 2 * len(PAIRS)
    video_ns = '{http://www.google.com/schemas/sitemap-video/1.1}'
    sitemap_videos = {}
    for entry in sitemap.findall('{*}url'):
        url = entry.findtext('{*}loc')
        path = urlsplit(url).path
        videos = entry.findall(video_ns + 'video')
        assert len(videos) == int(path in ('/recipes/', '/es/recetas/')), url
        if videos:
            sitemap_videos[path] = videos[0]
        modified = entry.findall('{*}lastmod')
        assert len(modified) == 1 and date.fromisoformat(modified[0].text).isoformat() == modified[0].text, url
        alternates = entry.findall('{http://www.w3.org/1999/xhtml}link')
        assert len(alternates) == 3, url
        assert all(link.get('rel') == 'alternate' for link in alternates), url
        assert {link.get('hreflang'): link.get('href') for link in alternates} == ALTERNATES[urlsplit(url).path], url
    error_pages = {'/404.html', '/es/404.html'}
    assert set(pages) == set(ALTERNATES) | error_pages, 'canonical output paths and localized 404 documents'
    assert set(urls) == {ORIGIN + p for p in pages if p not in error_pages}
    robots = (output / 'robots.txt').read_text().lower()
    assert robots.splitlines() == ['user-agent: *', 'allow: /'] + ([f'sitemap: {ORIGIN}/sitemap.xml'] if public else [])
    result = []
    for path, p in sorted(pages.items()):
        assert p.anchors.count('#page-top') == 1, (path, 'one return-to-top action')
        assert p.h1 == 1 and len(set(p.identifiers)) == len(p.identifiers), path
        assert p.meta.get('color-scheme') == 'only light' and p.meta.get('theme-color') == '#ffffff', path
        assert set(single_robots_meta(p.meta_tags).replace(' ', '').lower().split(',')) == {'index' if public and path not in error_pages else 'noindex', 'follow'}, path
        if path in error_pages:
            home = '/es/' if path.startswith('/es/') else '/'
            assert p.lang == ('es-MX' if home == '/es/' else 'en-US'), path
            directory = '/es/funciones/' if home == '/es/' else '/features/'
            assert {directory, home} <= set(p.main_links), path
            # Exercise the live release verifier on the exact generated 404 too.
            # A footer link must not mask an obsolete recovery action in main.
            html = (output / path.lstrip('/')).read_text()
            dom = ReleaseMarkup()
            dom.feed(html)
            assert dom.has_recovery_links(home), (path, 'live recovery check')
            stale = ReleaseMarkup()
            stale.feed(f'<main><a href="{home}">Home</a><a href="{home}#guides">Tools</a></main>'
                       f'<footer><a href="{directory}">Directory</a></footer>')
            assert not stale.has_recovery_links(home), (path, 'footer hid a broken recovery link')
            assert not p.canonical() and not p.alternates(), path
            continue
        canon = ORIGIN + path
        assert p.lang == ('es-MX' if path.startswith('/es/') else 'en-US'), path
        suffix = '?lang=es#es' if p.lang == 'es-MX' else '?lang=en#en'
        policy_links = {f'https://help.roominthecart.com/{route}{suffix}' for route in ('support', 'privacy')}
        assert {CONTACT[p.lang], *policy_links} <= set(p.footer_links), path
        assert PUBLISHER in ' '.join(p.footer_text), path
        assert p.canonical() == [canon], path
        assert p.meta['og:url'] == canon and p.meta['og:locale'] == p.lang.replace('-','_'), path
        other = 'en_US' if p.lang == 'es-MX' else 'es_MX'
        assert p.meta['og:locale:alternate'] == other, path
        assert p.meta['og:title'] == p.meta['twitter:title'] == p.title, path
        assert p.meta['og:description'] == p.meta['description'] == p.meta['twitter:description'], path
        assert p.title.strip() and p.meta['description'].strip(), path
        # Bing flags long titles. Check the rendered string including the brand.
        assert len(p.title) <= 70, (path, 'long search title', len(p.title), p.title)
        assert p.meta['twitter:card'] == 'summary_large_image', path
        assert p.meta['og:image:alt'].strip() and p.meta['twitter:image:alt'] == p.meta['og:image:alt'], path
        assert p.meta['og:image'].startswith(ORIGIN + '/assets/'), path
        assert p.meta['twitter:image'] == p.meta['og:image'] and disk_target(urlsplit(p.meta['og:image']).path, output).is_file(), path
        alts = p.alternates()
        assert alts == ALTERNATES[path] and sum(a.get('rel') == 'alternate' for a in p.links) == 3, path
        for url in alts.values():
            assert url.startswith(ORIGIN + '/') and pages[urlsplit(url).path].alternates() == alts, (path, url)
        for href in p.anchors:
            u = urlsplit(href)
            if (u.scheme or u.netloc) and (u.scheme, u.netloc) != ('https', 'roominthecart.com'):
                continue
            dest = u.path or path
            assert disk_target(dest, output).is_file(), (path, href)
            if u.fragment: assert u.fragment in pages[dest].identifiers, (path, href)
        assert p.jsonld and all('alt' in img for img in p.images), path
        for asset in p.images + p.picture_sources:
            sources = [asset['src']] if asset.get('src') else []
            sources.extend(candidate.strip().split()[0] for candidate in asset.get('srcset', '').split(',') if candidate.strip())
            for source in sources:
                assert disk_target(source, output).is_file(), (path, source)
        graph = p.jsonld[0]['@graph']
        nodes = {node['@id']: node for node in graph}
        web_page = nodes[canon + '#page']
        assert web_page['@type'] in {'WebPage', 'CollectionPage', 'ContactPage'}, path
        if p.meta['og:type'] == 'article':
            article = nodes[web_page['mainEntity']['@id']]
            assert article['@type'] == 'Article' and article['mainEntityOfPage']['@id'] == web_page['@id'], path
            assert article['inLanguage'] == p.lang and article['headline'] == p.title, path
            assert 'breadcrumb' in web_page and 'breadcrumb' not in article, path
        recipes = [node for node in graph + p.jsonld[1:] if node.get('@type') == 'Recipe']
        assert len(recipes) == int(path in ('/recipes/', '/es/recetas/')), path
        if recipes:
            recipe = recipes[0]
            spanish = p.lang == 'es-MX'
            assert recipe['url'] == canon and recipe['@id'] == canon + '#recipe-card', path
            assert recipe['inLanguage'] == p.lang and recipe['publisher'] == web_page['publisher'], path
            assert recipe['description'] and recipe['description'] in ' '.join(p.main_text), path
            assert recipe['recipeCategory'] == ('Cena' if spanish else 'Dinner'), path
            assert article['mainEntity'] == {'@id': recipe['@id']}, path
            assert recipe['recipeYield'] == 2, path
            assert len(recipe['recipeIngredient']) == 3, path
            instructions = recipe['recipeInstructions']
            assert len(instructions) == 4, path
            for step, slug in zip(instructions, ('prep', 'whisk', 'tomato', 'eggs')):
                anchor = f'step-{slug}'
                assert step['@type'] == 'HowToStep' and step['name'] and step['text'], path
                assert step['name'] in ' '.join(p.main_text) and step['text'] in ' '.join(p.main_text), path
                assert step['url'] == recipe['url'] + '#' + anchor and anchor in p.identifiers, path
                scene = f'/assets/cooking/{anchor}.jpg'
                assert step['image'] == ORIGIN + scene and any(i.get('src') == scene for i in p.images), path
                assert disk_target(scene, output).read_bytes().startswith(bytes.fromhex('FFD8FF')), scene
            assert recipe['keywords'] == ('un solo sartén, tres ingredientes, cocina para dos' if spanish
                                          else 'one skillet, three ingredients, cooking for two'), path
            visible = ' '.join(p.main_text)
            assert recipe['recipeCuisine'] == ('Estilo mediterráneo' if spanish else 'Mediterranean-style'), path
            assert recipe['recipeCuisine'] in visible, path
            assert recipe['author'] == {'@type':'Organization', 'name':'Room in the Cart', 'url':ORIGIN + '/'}, path
            assert recipe['author']['name'] in visible, path
            for key, minutes in [('prepTime', 5), ('cookTime', 10), ('totalTime', 15)]:
                assert recipe[key] == f'PT{minutes}M' and f'{minutes} min' in visible, path
            assert recipe['nutrition'] == {'@type':'NutritionInformation', 'calories':'155 kcal'}, path
            assert ('155 calorías por porción' if spanish else '155 calories per serving') in visible, path
            # Real reader feedback is fetched separately. Never ship example scores.
            assert 'aggregateRating' not in recipe and 'review' not in recipe, path
            assert len(p.videos) == 1 and 'controls' in p.videos[0], path
            movie = recipe['video']
            assert movie['@type'] == 'VideoObject' and movie['inLanguage'] == p.lang, path
            assert movie['name'] == p.videos[0]['aria-label'] and movie['description'] in visible, path
            uploaded = datetime.fromisoformat(movie['uploadDate'])
            assert movie['duration'] == 'PT36S' and uploaded.utcoffset() is not None, path
            metadata = {
                'thumbnail_loc': movie['thumbnailUrl'], 'title': movie['name'],
                'description': movie['description'], 'content_loc': movie['contentUrl'],
                'duration': '36', 'publication_date': movie['uploadDate'],
            }
            assert len(sitemap_videos[path]) == len(metadata), path
            for tag, value in metadata.items():
                assert sitemap_videos[path].findtext(video_ns + tag) == value, (path, tag)
            for field, attr, ext in [('thumbnailUrl','poster','jpg'), ('contentUrl','src','mp4')]:
                link = p.videos[0][attr]
                assert link == f'/assets/cooking/tomato-eggs-{p.lang}.{ext}', path
                assert movie[field] == ORIGIN + link, path
                with disk_target(link, output).open('rb') as asset:
                    header = asset.read(12)
                assert (header[4:8] == b'ftyp' if ext == 'mp4' else header.startswith(bytes.fromhex('FFD8FF'))), link
        if path in CONTACT.values():
            contact = next(node for node in graph if node['@type'] == 'ContactPage')
            publisher = next(node for node in graph if node['@type'] == 'Organization')
            assert contact['url'] == canon and contact['inLanguage'] == p.lang, path
            assert contact['isPartOf']['@id'] == ORIGIN + '/#website', path
            assert contact['mainEntity']['@id'] == contact['publisher']['@id'] == publisher['@id'] == ORIGIN + '/#publisher', path
            assert publisher['name'] == PUBLISHER and publisher['email'] == EMAIL, path
            assert PUBLISHER in ' '.join(p.main_text), path
            # An optional line break in a long address adds no space to the text you copy.
            assert EMAIL in ''.join(p.main_text), path
            lang = 'es' if p.lang == 'es-MX' else 'en'
            contact_actions = {'mailto:' + EMAIL, 'https://help.roominthecart.com/support' + suffix,
                               f'https://help.roominthecart.com/privacy?lang={lang}#rights-{lang}'}
            assert contact_actions <= set(p.main_links), path
            assert alts['en-US'] == ORIGIN + CONTACT['en-US'] and alts['es-MX'] == ORIGIN + CONTACT['es-MX'], path
        elif path in ('/', '/es/'):
            site = next(node for node in graph if node['@type'] == 'WebSite')
            assert site['@id'] == ORIGIN + '/#website' and site['url'] == ORIGIN + '/', path
            assert site['name'] == 'Room in the Cart', path
            assert site['publisher']['@id'] == ORIGIN + '/#publisher', path
        else:
            match = next(node for node in graph if node.get('url') == canon and node.get('inLanguage') == p.lang and 'breadcrumb' in node)
            trail = next(node for node in graph if node['@type'] == 'BreadcrumbList')
            assert match['url'] == canon and match['inLanguage'] == p.lang, path
            assert match['publisher']['@id'] == ORIGIN + '/#publisher' and match['isPartOf']['@id'] == ORIGIN + '/#website', path
            assert trail['itemListElement'][-1]['item'] == canon and match['breadcrumb']['@id'] == trail['@id'], path
        result.append({'route': path, 'language': p.lang, 'title': p.title, 'canonical': canon, 'noindex': not public, 'alternates': alts})
    assert len({p['title'] for p in result}) == len(urls)
    assert len({p.meta['description'] for path,p in pages.items() if path not in error_pages}) == len(urls)
    for lang, home in [('en-US', '/'), ('es-MX', '/es/')]:
        guides = {guide[lang]['path'] for guide in GUIDES}
        # The homepage offers the main jobs. The localized index must expose
        # every remaining task in one more hop, even without JavaScript.
        directory = '/features/' if lang == 'en-US' else '/es/funciones/'
        direct = {urlsplit(link).path for link in pages[home].main_links}
        assert directory in direct, (lang, 'missing task index')
        for feature in ('review-receipt-photo', 'list-by-aisle'):
            assert directory + '#' + feature in pages[home].main_links, (lang, 'missing feature link', feature)
        indexed = {urlsplit(link).path for link in pages[directory].main_links}
        assert guides - {directory} <= indexed, (lang, 'missing index routes', guides - {directory} - indexed)
        for path in guides:
            related = guides.intersection(urlsplit(link).path for link in pages[path].main_links) - {path}
            assert len(related) >= 2, (path, 'related guides in the same language')
    print(json.dumps({'status': 'passed', 'navigation': check_site_links(ALTERNATES, output), 'html_documents': len(pages), 'canonical_documents': len(urls), 'guide_and_tool_pages': len(urls) - 4, 'contact_pages': 2, '404_noindex': True, 'sitemap_advertised': public, 'pages': result}, ensure_ascii=False, indent=2))


if __name__ == '__main__':
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--indexing', choices=('prelaunch', 'public'), default='prelaunch')
    run(parser.parse_args().indexing)
