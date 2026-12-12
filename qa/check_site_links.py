"""Verify ordinary, crawlable paths and deep links between the two public hosts."""
from html.parser import HTMLParser
from pathlib import Path
import re
from urllib.parse import parse_qs, unquote, urljoin, urlsplit

WEB = "roominthecart.com"
HELP = "help.roominthecart.com"
ORIGIN = "https://" + WEB
ROOT = Path(__file__).resolve().parents[1]
GENERIC = {"click here", "here", "link", "read more", "more", "learn more",
           "aquí", "haz clic aquí", "ver más", "leer más", "más información"}


class Links(HTMLParser):
    """Capture source links even when an accordion or a mobile menu is closed."""
    def __init__(self, html):
        super().__init__()
        self.links, self.ids, self.context = [], {}, []
        self.anchor = None
        self.search_actions = []
        self.feed(html)

    def handle_starttag(self, tag, attrs):
        a = dict(attrs)
        if tag in ("html", "header", "article", "main", "footer", "nav"):
            self.context.append((tag, a.get("lang")))
        if "id" in a:
            assert a["id"] not in self.ids, ("duplicate id", a["id"])
            self.ids[a["id"]] = self.language()
        if "data-action-url" in a:
            # A Features search can change an ordinary guide link to a tool step.
            # Verify every possible destination even without running that search.
            action = a.get("data-action")
            url = a["data-action-url"]
            assert action and a.get("data-action-title", "").strip(), ("unnamed search action", url)
            assert url.startswith("/") and not url.startswith("//"), ("off-site search action", url)
            self.search_actions.append((action, url))
        if tag == "a" and "href" in a:
            assert self.anchor is None, ("nested link", a["href"])
            self.anchor = (a, [a.get("aria-label", "")], self.language() or a.get("lang"))
        elif self.anchor and tag == "img":
            self.anchor[1].append(a.get("alt", ""))

    def handle_data(self, text):
        if self.anchor:
            self.anchor[1].append(text)

    def handle_endtag(self, tag):
        if tag == "a" and self.anchor:
            attrs, name, language = self.anchor
            text = " ".join(" ".join(name).split())
            self.links.append((attrs, text, language, {t for t, _ in self.context}))
            self.anchor = None
        elif tag in ("html", "header", "article", "main", "footer", "nav"):
            self.context.pop()

    def language(self):
        for _, lang in reversed(self.context):
            if lang:
                return lang.split("-")[0]
        return ""


def verify(paths, output):
    markup = {}
    for path in paths:
        assert re.fullmatch(r"/(?:[a-z0-9]+(?:-[a-z0-9]+)*/)*", path), ("canonical path", path)
        markup[WEB, path] = Links((output / path[1:] / "index.html").read_text())
    for topic in ("support", "privacy"):
        markup[HELP, "/" + topic] = Links((ROOT / "help-site/public" / topic / "index.html").read_text())

    external = set()
    total, deep, captures, search_actions = 0, 0, set(), {}
    for (host, path), page in markup.items():
        if page.search_actions:
            actions = dict(page.search_actions)
            assert len(actions) == len(page.search_actions), ("ambiguous search action", path)
            search_actions[path] = actions.keys()
            for name, url in page.search_actions:
                dest = urlsplit(url)
                target = markup.get((host, dest.path))
                assert target and dest.path.startswith("/es/") == path.startswith("/es/"), (path, name, url)
                if dest.fragment:
                    assert unquote(dest.fragment) in target.ids, ("broken search step", name, url)
        for a, text, lang, regions in page.links:
            href = a["href"]
            total += 1
            assert href and href != "#" and href.strip() == href, (path, "empty target", text)
            assert text and text.strip(" →↗↓↑.").casefold() not in GENERIC, (path, "link needs context", text, href)
            dest = urlsplit(urljoin("https://" + host + path, href))
            if dest.scheme in ("tel", "mailto"):
                assert href in ("mailto:hello@roominthecart.com", "tel:+17162418005"), (path, href)
                continue
            assert dest.scheme == "https" and dest.netloc and not dest.username, (path, "external link", href)
            if dest.netloc not in (WEB, HELP):
                assert not dest.hostname.endswith("." + WEB), ("unexpected host", path, href)
                if a.get("target") == "_blank":
                    assert {"noopener", "noreferrer"} & set(a.get("rel", "").split()), (path, href)
                external.add(dest.geturl())
                continue
            if dest.path.startswith(("/assets/", "/examples/")):
                root = output if dest.netloc == WEB else ROOT / "help-site/public"
                media = (root / unquote(dest.path).lstrip("/")).resolve()
                assert root.resolve() in media.parents and media.is_file(), (path, "missing media", href)
                assert media.suffix in (".png", ".jpeg", ".jpg", ".avif", ".webp"), (path, "media type", href)
                captures.add(media)
                continue
            target = markup.get((dest.netloc, dest.path))
            assert target, (path, "link bypasses canonical route", href)
            if dest.fragment:
                if dest.fragment == "main" and dest.path == path:
                    # Keyboard skip links and the single floating return are intentional.
                    assert set(a.get("class", "").split()) & {"skip", "floating-top"}, (path, "duplicate return", text)
                deep += 1
                assert unquote(dest.fragment) in target.ids, (path, "broken section", href)
            if dest.netloc == HELP:
                lang_arg = parse_qs(dest.query).get("lang", [])
                if dest.query or host != HELP:
                    assert lang_arg in (["en"], ["es"]), (path, "missing Help language", href)
                    if dest.fragment:
                        assert target.ids[dest.fragment] == lang_arg[0], (path, "wrong answer language", href)
                continue
            if host == WEB and 'hreflang' not in a:
                assert dest.path.startswith("/es/") == path.startswith("/es/"), (path, "language jump", href)
            if host == HELP and "article" in regions:
                assert dest.path.startswith("/es/") == (lang == "es"), (path, "wrong return language", href)
    assert search_actions.get("/features/") and search_actions["/features/"] == search_actions.get("/es/funciones/"), (
        "different Features search actions by language", search_actions)
    return {"links": total, "section_links": deep, "external_https_destinations": len(external),
            "search_actions": sum(map(len, search_actions.values())),
            "linked_images": len(captures)}
