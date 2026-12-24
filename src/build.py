"""Build the bilingual, crawlable marketing pages and calculator."""
import argparse
from html import escape
import json
from pathlib import Path
from shutil import rmtree
import subprocess
import xml.etree.ElementTree as ET

from asset_build import build_assets
import field_guides
import recipe_details
import product_home
import iphone_guides
from native_screens import reserve_native_screens
import feature_library
import food_storage_guide
import free_plan
import household_guide
import kitchen_stories
import recipe_library_guide
import shopping_guide
import batch_week_guide
import price_book
import period_budget
import shared_list_guide
import trip_estimator
import pickup_story
import recipe_scaler
import second_store
import restock
from routes import WEB_TOOLS, LOCALES, ROUTES, help_url, label, local, route

ROOT = Path(__file__).resolve().parents[1]
SRC = ROOT / "src"
DIST = ROOT / "dist"
ORIGIN = "https://roominthecart.com"
BRAND = "Room in the Cart"
OPERATOR = "Venture House Group LLC"
EMAIL = "hello@roominthecart.com"


# Use the dates of material content or workflow changes. The December 23 refresh
# affected the full site. Rebuilds and asset fingerprint changes do not reset dates.
SITE_REFRESH = "2026-12-23"
LAST_EDIT = {
    "features": "2026-12-24", "shared": "2026-12-24", "calculator": "2026-12-24", "free": "2026-12-24",
    "home": "2026-12-24", "household": "2026-12-24", "meals": "2026-12-24",
    "scaler": "2026-12-24", "recipes": recipe_details.PUBLISHED, "list": "2026-12-24",
    "receipt": "2026-12-24", "food": "2026-12-24", "estimate": "2026-12-24",
}

# Pages normally redirects these addresses before it requests HTML. If it
# falls back to static files, only the four help aliases serve Contact here.
# Rebuild the destination using a closed set of choices, never the input URL.
HELP_RECOVERY = r'''<meta name="referrer" content="no-referrer">
<script>
(() => {
  const name = location.pathname.replace(/\/$/, '');
  const documentPath = new Map([
    ['/support', '/support'], ['/es/soporte', '/support'],
    ['/privacy', '/privacy'], ['/es/privacidad', '/privacy'],
  ]).get(name);
  if (!documentPath) return;
  const lang = new URLSearchParams(location.search).get('lang')?.toLowerCase();
  const spanish = name.startsWith('/es/') || lang === 'es' || lang === 'es-mx';
  const suffix = spanish ? '?lang=es#es' : lang === 'en' || lang === 'en-us' ? '?lang=en' : '';
  location.replace('https://help.roominthecart.com' + documentPath + suffix);
})();
</script>'''


NATIVE_PAGES = {
    "features": feature_library,
    "free": free_plan,
    "household": household_guide,
    "food": food_storage_guide,
    "library": recipe_library_guide,
    "shopping": shopping_guide,
    "batch": batch_week_guide,
    "pricebook": price_book,
    "period": period_budget,
    "shared": shared_list_guide,
}


def brand(locale):
    return f'<a class="brand" href="{route("home", locale)}"><img src="/assets/app-icon.png" srcset="/assets/favicon.png 64w, /assets/app-icon.png 180w" sizes="40px" alt="" width="40" height="40"><span>{BRAND}</span></a>'


def navigation_groups(locale, current):
    t = lambda en, es: local(locale, en, es)
    in_plans = current in ("free", "household")
    tool_pages = {key for key, *_ in WEB_TOOLS}
    feature_state = ""
    if current == "features":
        feature_state = ' aria-current="page"'
    elif current in ROUTES and current not in tool_pages | {"home", "free", "household", "contact"}:
        feature_state = ' aria-current="location"'
    shortcuts = []
    for key, fragment, en, es in (entry for entry in WEB_TOOLS if entry[0] in {"meals", "pantry", "calculator", "estimate", "secondstore"}):
        state = ' aria-current="page"' if current == key else ""
        shortcuts.append(f'<a href="{route(key, locale)}{fragment}"{state}>{t(en, es)}</a>')
    shortcuts.append(f'<a href="{route("features", locale)}#web-tools">{t("All free tools", "Todas las herramientas gratis")}</a>')
    tools_state = ' class="in-section"' if current in tool_pages - {"list"} else ""
    plan_state = ' aria-current="location"' if in_plans else ""
    help_state = ' aria-current="location"' if current == "contact" else ""
    return (
        f'<details class="nav-tools"><summary{tools_state}>{t("Free tools", "Herramientas gratis")}</summary>'
        f'<div class="nav-tools-links">{"".join(shortcuts)}</div></details>'
        f'<a href="{route("features", locale)}#iphone-features"{feature_state}>{label("features", locale)}</a>'
        f'<a href="{route("features", locale)}#fl-other-title">{t("Guides", "Guías")}</a>'
        f'<a href="{route("free", locale)}#compare-plans"{plan_state}>{t("Plans", "Planes")}</a>'
        f'<a href="{help_url("support", locale)}"{help_state}>{t("Help", "Ayuda")}</a>'
    )


def header(key, locale, alternate):
    t = lambda en, es: local(locale, en, es)
    destination = route(key or "home", alternate)
    links = navigation_groups(locale, key)
    navigation = t("Main navigation", "Navegación principal")
    switch = t("Español", "English")
    menu = t("Menu", "Menú")
    active = ' aria-current="page"' if key == "list" else ""
    shortcut = f'<a class="list-shortcut" href="{route("list", locale)}#worksheet"{active}>{label("list", locale)}</a>'
    return f'''<div id="page-top" tabindex="-1"></div><a href="#main" class="skip">{t("Skip to content", "Saltar al contenido")}</a>
<a class="floating-top" href="#page-top" aria-label="{t("Back to top", "Volver arriba")}" title="{t("Back to top", "Volver arriba")}"><span aria-hidden="true">↑</span><template><img src="/assets/pear-up.webp" width="168" height="158" alt="↑" aria-hidden="true" decoding="async"></template></a>
<header class="site-header"><div class="wrap header-row"><div class="header-identity">{brand(locale)}</div>
{shortcut}
<nav class="desktop-links" aria-label="{navigation}">{links}</nav>
<a class="switch-lang" href="{destination}" lang="{alternate}" hreflang="{alternate}">{switch}</a>
<details class="site-menu"><summary aria-label="{menu}"><svg aria-hidden="true" width="22" height="22" viewBox="0 0 22 22" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"><path d="M2 5h18M2 11h18M2 17h18"/><path d="M4 4l14 14M4 18L18 4"/></svg><span class="menu-shade" aria-hidden="true"></span></summary>
<nav aria-label="{navigation}">{links}</nav></details></div></header>'''


def footer(locale):
    t = lambda en, es: local(locale, en, es)
    home_url = route("home", locale)
    store_help = help_url("support", locale).replace("#", "#download-")
    return f'''<footer class="site-footer"><div class="wrap"><div class="footer-grid"><div class="footer-identity">{brand(locale)}
<p>{t("Try the free tools in your browser. The iPhone app is in preview.", "Prueba las herramientas gratis en tu navegador. La app para iPhone está en preparación.")}</p></div>
<nav aria-labelledby="footer-explore"><strong id="footer-explore">{t("Free on the web", "Gratis en la web")}</strong>
<a href="{route("list", locale)}#worksheet">{label("list", locale)}</a>
<a href="{route("meals", locale)}?from=tools#ingredient-dinners">{t("Find dinner by ingredient", "Busca qué cenar con lo que tienes")}</a>
<a href="{route("features", locale)}#web-tools">{t("All free tools", "Todas las herramientas gratis")}</a></nav>
<nav aria-labelledby="footer-app"><strong id="footer-app">{t("On iPhone", "En el iPhone")}</strong>
<a href="{route("features", locale)}#iphone-features">{label("features", locale)}</a>
<a href="{home_url}#tonight">{t("See a dinner example", "Ver un ejemplo de cena")}</a>
<a href="{route("free", locale)}#compare-plans">{t("Compare plans", "Compara los planes")}</a>
<a href="{store_help}">{t("When can I download it?", "¿Cuándo podré descargarla?")}</a></nav>
<nav aria-labelledby="footer-support"><strong id="footer-support">{t("Help &amp; privacy", "Ayuda y privacidad")}</strong>
<a href="{help_url("support",locale)}">{t("App support","Soporte de la app")}</a>
<a href="{route("contact",locale)}">{t("Contact us","Contacto")}</a>
<a href="{help_url("privacy",locale)}">{t("Privacy policy","Política de privacidad")}</a></nav></div>
<div class="footer-base"><span>© 2026 {OPERATOR}</span><span class="footer-pear" aria-hidden="true"><img src="/assets/kitchen/pear.webp" width="48" height="54" loading="lazy" decoding="async" alt=""></span></div></div></footer>
<dialog id="screen-dialog" aria-label="{t("App screenshot", "Captura de la app")}">
<div class="screen-toolbar"><button type="button" data-close-zoom>{t("Close", "Cerrar")} <span aria-hidden="true">×</span></button>
<button type="button" data-toggle-zoom aria-controls="screen-viewport" aria-pressed="false">{t("Full size", "Tamaño original")}</button></div>
<div id="screen-viewport" role="region" aria-label="{t("Screenshot details", "Detalles de la captura")}"><p id="screen-note" hidden></p><img alt=""></div></dialog>
<script src="/assets/site.js" defer></script>'''


def social_card(key, locale):
    descriptions = {
        "restock": ("Check how many cans of beans you have and how many are on the way before buying more.", "Antes de comprar más frijoles, revisa cuántas latas tienes en la alacena y cuántas vienen en camino."),
        "pantry": ("Of eight tortillas in the pantry, two are set aside for lunch and six are available for dinner.", "Si apartas dos de tus ocho tortillas para mañana, te quedan seis para la cena."),
        "list": ("Build a grocery list, sort it by aisle and check off each item as it goes into the cart.", "Arma tu lista del súper, ordena los productos por pasillo y marca lo que llevas."),
        "meals": ("The dinner finder suggests black bean quesadillas for two using beans and tortillas.", "El buscador de cenas sugiere enfrijoladas con queso fresco si tienes frijoles y tortillas."),
        "contact": ("The Room in the Cart pear delivers a letter. Email hello@roominthecart.com for help.", "La pera de Room in the Cart entrega una carta. Escribe a hello@roominthecart.com si necesitas ayuda."),
        "secondstore": ("Is saving $8 on groceries worth driving six more miles to a second store?", "¿Conviene recorrer ocho kilómetros más para ahorrar 90 pesos en otra tienda?"),
        "batch": ("A weekly plan for dinners and lunches from two cooking sessions.", "Plan semanal de cenas y almuerzos a partir de dos días de cocina."),
        "pricebook": ("A grocery price book comparing dated observations from two stores.", "Un historial con precios del súper anotados en dos tiendas."),
        "period": ("A weekly grocery budget showing the amount set aside for a later trip.", "Un presupuesto semanal con dinero apartado para otra ida al súper."),
        "shared": ("Two shoppers share a grocery list. They have two bags of rice and still need one more.", "Dos personas comparten una lista del súper. Llevan dos bolsas de arroz y les falta una."),
        "features": ("Pantry and dinner planning in Room in the Cart on iPhone.", "Despensa y cenas en Room in the Cart para iPhone."),
        "free": ("The Free iPhone plan and a shopper choosing what to include in a list copy.", "El plan gratis para iPhone y una copia de la lista con tortillas para compartir."),
        "household": ("A tortilla soup comparison and two pears with a shared grocery bag.", "Comparación de sopa de tortilla y dos peras con una bolsa del súper."),
        "food": ("Food listed by storage location in the iPhone pantry.", "Alimentos guardados por lugar en la despensa del iPhone."),
        "library": ("The iPhone dinner library for saving family recipes.", "El recetario del iPhone para guardar recetas de casa."),
        "shopping": ("If you find two of three cans, mark the two in your cart and leave the third on your iPhone list.", "Si solo encuentras dos de las tres latas, marca las que llevas y deja la tercera en tu lista del iPhone."),
        "scaler": ("The recipe scaler changes four eggs for two servings to six eggs for three.", "La calculadora de porciones ajusta la receta de cuatro huevos para dos personas a seis huevos para tres."),
        "pickup": ("A sample short pickup with six usable wraps, two set aside and four available for dinner.", "Ejemplo de pedido incompleto: seis tortillas utilizables, dos apartadas y cuatro para la cena."),
        "recipes": ("A recipe for two uses four eggs, one tomato and oregano to make scrambled eggs with tomato.", "La receta de huevos con jitomate para dos lleva cuatro huevos, un jitomate y orégano."),
        "receipt": ("A shopper checks the printed line for black beans before saving a receipt on iPhone.", "Revisión del renglón de frijoles negros antes de guardar el ticket en el iPhone."),
        "calculator": ("The pack calculator compares six eggs for $2.40 with a dozen for $3.60.", "La calculadora compara seis huevos por 32 pesos con una docena por 48 pesos."),
        "estimate": ("With $4.90 for beans and tortillas, how much of a $10 grocery budget is left?", "Si los frijoles y las tortillas cuestan 58 pesos, ¿cuánto queda del presupuesto de 100 pesos?"),
    }
    if key in descriptions:
        return f"{ORIGIN}/assets/share-{key}-{locale}.jpg", local(locale, *descriptions[key])
    return f"{ORIGIN}/assets/share-{locale}.jpg", local(locale,
        "“What can I make with what I have?” A plate of egg quesadillas beside a waving pear.",
        "¿Qué cocino con lo que tengo? Un plato de quesadillas de huevo junto a una pera que saluda.")


def metadata(key, locale):
    t = lambda en, es: local(locale, en, es)
    if key in NATIVE_PAGES:
        return NATIVE_PAGES[key].metadata(locale)
    if key == "home":
        return (t("Pantry tracker, dinner ideas and grocery lists", "Despensa, ideas para cenar y lista del súper"),
                t("Find dinner with what you have. Try the free meal planner and grocery list, then preview 15-minute dinners, pantry checks and receipt review on iPhone.",
                  "Encuentra qué cenar con lo que tienes. Prueba el menú y la lista gratis. Conoce las cenas de 15 minutos, la despensa y la revisión de tickets en iPhone."))
    if key == "scaler":
        return recipe_scaler.metadata(locale)
    if key == "pickup":
        return pickup_story.metadata(locale)
    if key == "restock":
        return restock.metadata(locale)
    if key == "secondstore":
        return second_store.metadata(locale)
    if key == "estimate":
        return trip_estimator.metadata(locale)
    if key == "calculator":
        return (t("Grocery unit price calculator for comparing packs", "Calculadora de precio por kilo, litro o pieza"),
                t("Compare prices per ounce, pound or item. See which whole packs cost less at checkout, even when mixing two sizes saves you money.", "Calcula el precio por kilo, litro o pieza. Descubre qué combinación de paquetes cuesta menos en caja y cuánto producto te sobrará."))
    if key == "contact":
        return (t("App support and guide corrections · Room in the Cart", "Ayuda con la app y correcciones · Room in the Cart"),
                t("Contact Room in the Cart about the app, a free web tool or a mistake in a guide. See what to include and which private details to leave out.", "Pide ayuda con la app o una herramienta gratis, o avisa de un error en una guía. Revisa qué datos incluir en tu mensaje y cuáles dejar fuera."))
    return field_guides.metadata(key, locale)


def document(key, locale, body, indexing="prelaunch"):
    t = lambda en, es: local(locale, en, es)
    other = t("es-MX", "en-US")
    if key:
        title, description = metadata(key, locale)
        url = ORIGIN + route(key,locale)
        title = title if BRAND.lower() in title.lower() else title + " · " + BRAND
        is_article = key in field_guides.GUIDES or key == "pickup"
        entity_type = {"contact": "ContactPage", "features": "CollectionPage"}.get(key, "WebPage")
        publisher = {"@id": ORIGIN + "/#publisher"}
        site = {"@id": ORIGIN + "/#website"}
        page = {
            "@type": entity_type, "@id": url + "#page", "url": url, "name": title,
            "description": description, "inLanguage": locale, "isPartOf": site, "publisher": publisher,
        }
        graph = [
            {"@type": "Organization", **publisher, "name": OPERATOR, "email": EMAIL},
            {"@type": "WebSite", **site, "name": BRAND, "url": ORIGIN + "/", "publisher": publisher},
            page,
        ]
        if key == "contact":
            page["mainEntity"] = publisher
        if is_article:
            article_id = {"@id": url + "#article"}
            page["mainEntity"] = article_id
            graph.append({
                "@type": "Article", **article_id, "headline": title, "description": description,
                "inLanguage": locale, "publisher": publisher, "mainEntityOfPage": {"@id": page["@id"]},
            })
        if key == "recipes":
            graph[-1]["mainEntity"] = {"@id": url + "#recipe-card"}
        if key not in ("home","contact"):
            page["breadcrumb"] = {"@id":url+"#breadcrumb"}
            trail = ["home"]
            if key in NATIVE_PAGES and key not in ("features", "free"):
                trail.append("features")
            trail.append(key)
            graph.append({"@type": "BreadcrumbList", "@id": url + "#breadcrumb", "itemListElement": [
                {"@type": "ListItem", "position": position, "name": label(part, locale), "item": ORIGIN + route(part, locale)}
                for position, part in enumerate(trail, start=1)
            ]})
        schema = json.dumps({"@context":"https://schema.org","@graph":graph},ensure_ascii=False).replace("<","\\u003c")
        alternates = "".join(f'<link rel="alternate" hreflang="{l}" href="{ORIGIN}{route(key,l)}">' for l in LOCALES)
        social, social_alt = social_card(key, locale)
        discover = f'''<link rel="canonical" href="{url}">{alternates}<link rel="alternate" hreflang="x-default" href="{ORIGIN}{route(key,"en-US")}">
<meta property="og:url" content="{url}"><meta property="og:type" content="{"article" if is_article else "website"}"><meta property="og:site_name" content="{BRAND}">
<meta property="og:title" content="{escape(title)}"><meta property="og:description" content="{escape(description)}"><meta property="og:locale" content="{locale.replace("-","_")}">
<meta property="og:locale:alternate" content="{other.replace("-","_")}"><meta property="og:image" content="{social}"><meta property="og:image:width" content="1200"><meta property="og:image:height" content="630">
<meta property="og:image:alt" content="{escape(social_alt)}"><meta name="twitter:card" content="summary_large_image"><meta name="twitter:title" content="{escape(title)}"><meta name="twitter:description" content="{escape(description)}"><meta name="twitter:image" content="{social}"><meta name="twitter:image:alt" content="{escape(social_alt)}">
<script type="application/ld+json">{schema}</script>'''
    else:
        title = t("Page not found", "Página no encontrada") + " · " + BRAND
        description = t("Find a grocery planning tool or return to the homepage.",
                        "Busca una herramienta para planear tus compras o vuelve al inicio.")
        discover = ""
    extra = {"home":None, "calculator":"pack-calculator", "estimate":"trip-estimator", "restock":"restock", "secondstore":"second-store", "scaler":"recipe-scaler", "pickup":"pickup-story", "contact":None, None:None}.get(key,"field-guides")
    style = f'<link rel="stylesheet" href="/assets/{extra}.css">' if extra else ""
    if key in NATIVE_PAGES:
        native_styles = {
            "features": (),
            "free": ("free-plan",),
            "household": ("pickup-story", "native-guides", "free-plan", "household-guide"),
            "food": ("pickup-story", "native-guides"),
            "library": ("pickup-story", "native-guides", "recipe-library-guide"),
            "shopping": ("field-guides", "native-guides"),
            "batch": ("batch-week",),
            "pricebook": ("price-book",),
            "period": ("period-budget",),
            "shared": ("shared-list",),
        }
        style = "".join(f'<link rel="stylesheet" href="/assets/{name}.css">' for name in native_styles[key])
    if key in NATIVE_PAGES or key in field_guides.GUIDES or key == "pickup":
        style += '<link rel="stylesheet" href="/assets/guide-editorial.css">'
    if key in {"calculator", "estimate", "restock", "secondstore", "scaler", "meals", "list", "pantry", "recipes"}:
        style += '<link rel="stylesheet" href="/assets/tool-workspace.css">'
    walkthrough = iphone_guides.render(key, locale)
    if walkthrough:
        style += '<link rel="stylesheet" href="/assets/iphone-guide.css">'
        # The shared wrapper keeps the floating pear outside the guide's reading area.
        body += f'<div class="wrap iphone-guide-wrap">{walkthrough}</div>'
    if key != "home":
        style += '<link rel="stylesheet" href="/assets/interior-design.css">'
    if (key in NATIVE_PAGES and key != "features") or key == "pickup":
        style += '<link rel="stylesheet" href="/assets/guide-finish.css">'
    if key != "home":
        style += '<link rel="stylesheet" href="/assets/market-print.css">'
        style += '<link rel="stylesheet" href="/assets/market-interiors.css">'
    style += '<link rel="stylesheet" href="/assets/product-overview.css">'
    if key == "home":
        style += '<link rel="stylesheet" href="/assets/homepage.css">'
    if key == "contact":
        style += '<link rel="stylesheet" href="/assets/contact.css">'
    if key == "features":
        style += '<link rel="stylesheet" href="/assets/feature-library.css">'
    if key in kitchen_stories.PAGES:
        style += '<link rel="stylesheet" href="/assets/kitchen-stories.css">'
    if key == "list":
        style += '<link rel="stylesheet" href="/assets/grocery-list.css">'
    if key in kitchen_stories.GUIDES:
        style += '<link rel="stylesheet" href="/assets/feature-guides.css">'
    elif key in kitchen_stories.TOOLS:
        style += '<link rel="stylesheet" href="/assets/feature-tools.css">'
    elif key in {"free", "household"}:
        if key == "household":
            style += '<link rel="stylesheet" href="/assets/household-studio.css">'
        style += '<link rel="stylesheet" href="/assets/feature-plans.css">'
    tool_attribute = ""
    if key in kitchen_stories.TOOLS:
        family = kitchen_stories.TOOL_FAMILY[key]
        tool_attribute = f' data-tool="{key}" data-family="{family}"'
        style += '<link rel="stylesheet" href="/assets/tool-studio.css">'
        style += f'<link rel="stylesheet" href="/assets/tool-{family}.css">'
    if key == "recipes":
        style += '<link rel="stylesheet" href="/assets/cooking-guide.css">'
    if key in {"list", "shared", "shopping", "pantry", "restock", "estimate"}:
        style += '<link rel="stylesheet" href="/assets/grocery-studio.css">'
        detail = "month" if key == "list" else "guides" if key in {"shopping","shared"} else "handoff"
        style += f'<link rel="stylesheet" href="/assets/grocery-{detail}.css">'
    chapter = next((name for name, pages in (
        ("kitchen", ("food", "pantry", "restock", "receipt")),
        ("dinner", ("batch", "library", "recipes", "meals", "scaler")),
        ("shopping", ("shopping", "list", "pricebook", "calculator", "secondstore", "estimate", "pickup", "period", "shared")),
    ) if key in pages), "brand")
    # Reserve the controls' final layout before deferred modules arrive.
    # With scripts off the normal example renders immediately. On module
    # failure the browser still fires DOMContentLoaded and restores it.
    prepare = ""
    if key in {"features", "restock", "secondstore"}:
        prepare = """<script>
document.documentElement.dataset.openingControls = '';
document.addEventListener('DOMContentLoaded', () => delete document.documentElement.dataset.openingControls, {once:true});
</script>"""
    recovery = HELP_RECOVERY if key == "contact" else ""
    return f'''<!doctype html><html lang="{locale}"><head><meta charset="utf-8">{recovery}
<meta name="viewport" content="width=device-width, initial-scale=1"><meta name="color-scheme" content="only light"><meta name="theme-color" content="#ffffff"><meta name="robots" content="{'index' if key and indexing == 'public' else 'noindex'},follow">
<title>{escape(title)}</title><meta name="description" content="{escape(description)}">{discover}
<link rel="icon" type="image/png" sizes="64x64" href="/assets/favicon.png"><link rel="apple-touch-icon" href="/assets/app-icon.png">
<link rel="preload" href="/assets/fonts/figtree-latin-wght-normal.woff2" as="font" type="font/woff2" crossorigin>
<link rel="stylesheet" href="/assets/site.css">{style}{prepare}</head><body data-chapter="{chapter}"{tool_attribute}>{header(key,locale,other)}
<main id="main" tabindex="-1">{body}</main>{footer(locale)}</body></html>'''


def contact(locale):
    def t(en, es):
        return local(locale, en, es)

    lang = t("en", "es")
    support = help_url("support", locale)
    answers = support.split("#")[0]
    privacy = help_url("privacy", locale).split("#")[0]
    copy_label = t("Copy address", "Copiar dirección")

    def icon(path):
        return (f'<svg aria-hidden="true" viewBox="0 0 24 24" width="22" height="22" fill="none" '
                f'stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">'
                f'<path d="{path}"/></svg>')

    topics = (
        ("receipt-draft", t("Reopen a receipt draft", "Retomar el borrador de un ticket"),
         "M5 3h14v18l-3.5-2-3.5 2-3.5-2L5 21ZM9 8h6m-6 5h4"),
        ("share-list", t("Share a grocery list", "Compartir una lista del súper"),
         "m3 7 2 2 4-4m-6 11 2 2 4-4m3-7h9m-9 9h9"),
        ("recovery", t("Move records to a new iPhone", "Pasar mis datos a otro iPhone"),
         "M7 3a1 1 0 0 1 1-1h8a1 1 0 0 1 1 1v18a1 1 0 0 1-1 1H8a1 1 0 0 1-1-1ZM11 18h2"),
    )
    shortcuts = "".join(
        f'<a class="contact-topic" href="{answers}#{topic}-{lang}"><span>{icon(path)}{name}</span>'
        f'<span aria-hidden="true">→</span></a>'
        for topic, name, path in topics
    )
    return f'''<div class="wrap info-page contact-page">
<a class="back-link" href="{route("home", locale)}"><span aria-hidden="true">←</span> {label("home", locale)}</a>
<header class="contact-intro">
<div class="contact-title"><p class="contact-kicker">{t("Contact us", "Contacto")}</p>
<h1>{t("How can we help?", "¿En qué te ayudamos?")}</h1></div>
<img src="/assets/pear-letter.webp" alt="" width="480" height="480">
<div class="contact-write">
<a class="contact-shortcut" href="{support}">{t("Find an answer in Help", "Buscar una respuesta en Ayuda")} <span aria-hidden="true">→</span></a>
<p class="contact-lead">{t("Email us about the app, a grocery tool or a mistake in a guide.",
"Escríbenos sobre la app, una herramienta del súper o un error en una guía.")}</p>
<p class="contact-safe">{icon("M12 2 4 5v6c0 5 3 8 8 11 5-3 8-6 8-11V5ZM8.5 11.5l2.5 2.5 5-5")}
<span>{t("Please leave out receipts, private notes, passwords, sign-in codes, recovery files and recovery keys.",
"No envíes tickets, notas privadas, contraseñas, códigos de acceso ni archivos o claves de recuperación.")}</span></p>
<div class="contact-actions"><a class="contact-address" href="mailto:{EMAIL}">
{icon("M3 5h18v14H3ZM3 6l9 7 9-7")}<span>{EMAIL.replace("@", "@<wbr>").replace(".", "<wbr>.")}</span></a>
<button type="button" class="contact-copy" hidden title="{copy_label}" aria-label="{copy_label}">
{icon("M9 9h12v12H9ZM15 5V3H3v12h2")}<span>{copy_label}</span></button></div>
<p class="copy-status" role="status" data-copied="{t("Email address copied.", "Dirección de correo copiada.")}"
data-fallback="{t("Select the email address above and choose Copy.", "Selecciona la dirección de correo y elige Copiar.")}"></p>
<p class="contact-recipient">{t("Your email goes to", "Tu correo llega a")} {OPERATOR}.</p>

</div></header>
<div class="contact-body">
<section class="contact-advice" aria-labelledby="contact-advice-title">
<h2 id="contact-advice-title">{t("What to include", "Qué incluir en tu correo")}</h2>
<dl><div><dt>{t("App or website issues", "Problemas con la app o la web")}</dt>
<dd>{t("Tell us what you tapped, what you expected and what appeared. Use made-up items and prices.",
"Cuéntanos qué tocaste, qué esperabas y qué apareció en pantalla. Puedes inventar productos y precios para el ejemplo.")}</dd></div>
<div><dt>{t("Guide corrections", "Correcciones a una guía")}</dt>
<dd>{t("Include the public page link and the words or numbers you’d like us to check.",
"Incluye el enlace de la página pública y las palabras o cifras que quieres que revisemos.")}</dd></div></dl>
</section>
<section class="contact-support" aria-labelledby="contact-support-title">
<div class="contact-support-head"><h2 id="contact-support-title">{t("iPhone help", "Ayuda para iPhone")}</h2>
<a href="{support}">{t("Search all topics", "Buscar en la ayuda")} <span aria-hidden="true">→</span></a></div>
{shortcuts}
<details class="restore-help" id="restore" data-language-detail>
<summary class="contact-topic"><span>{icon("M3 11a9 9 0 1 1 2.6 7.4M3 5v6h6M12 7v5l3 2")}{t("Restore a paid purchase", "Restaurar una compra")}</span></summary>
<p>{t("Already paid? On iPhone, sign in with the adult account, household and Apple Account you used to buy the plan. In Household membership, choose <strong>Restore Purchases</strong>.",
"¿Ya pagaste? En el iPhone, usa la misma cuenta de adulto y la misma cuenta de Apple con las que pagaste. Elige el hogar donde contrataste el plan. En Membresía del hogar, toca <strong>Restaurar compras</strong>.")}</p>
<p>{t("If someone else paid, ask them to check your planning seat. In Household membership, tap <b>Refresh my planning access</b>. An invitation to shop alone doesn’t include a planning seat.",
"Si pagó otra persona, pídele que revise si tienes un lugar para planear. En Membresía del hogar, toca <b>Actualizar mi acceso a la planificación</b>. Una invitación para hacer la compra no te da ese lugar.")}</p>
<a href="https://apps.apple.com/account/subscriptions/">{t("Manage renewal with Apple", "Administrar la renovación con Apple")} <span aria-hidden="true">↗</span></a></details>
<a class="contact-restore-guide" href="{answers}#restore-{lang}">{t("Still missing Household access?", "¿Sigues sin acceso al plan Hogar?")} <span aria-hidden="true">→</span></a>
</section></div>
<section class="contact-policy" aria-labelledby="contact-privacy-title">
<div><h2 id="contact-privacy-title">{t("Privacy requests", "Solicitudes de privacidad")}</h2>
<p>{t("To see or correct your data, check what to include in your first message. Leave out identity documents.",
"Para consultar o corregir tus datos, revisa qué incluir en tu primer mensaje. Omite los documentos de identidad.")}</p></div>
<a href="{privacy}#rights-{lang}">{t("How to make a request", "Cómo enviar una solicitud")} <span aria-hidden="true">→</span></a>
</section></div>
<script src="/assets/contact.js" defer></script>'''


def calculator(locale):
    t = lambda en, es: local(locale, en, es)
    tool = subprocess.run(["node",str(SRC/"pack-calculator.mjs"),locale], cwd=ROOT,check=True,capture_output=True,text=True).stdout
    demo = field_guides.device_figure(
        "build15-packs", locale,
        t("A six-pack of eggs costs $2 at checkout. A dozen costs less per egg.",
          "Seis huevos cuestan 32 pesos en caja. La docena sale más barata por huevo."),
        t("In this saved example, the dozen costs a dollar less. Reopen the comparison in History when the shelf price changes.",
          "Para llevar 24 tortillas, el paquete grande ahorra 4 pesos en este ejemplo. Puedes guardar el resultado en Historial.")
    )
    return f'''<div class="wrap calc-page">
{kitchen_stories.pack_intro(locale)}
{tool}{kitchen_stories.pack_example(locale)}<section class="tool-next"><h2>{t("Plan the rest of your trip", "Prepara el resto de tu compra")}</h2>
<p><a class="text-link" href="{route("estimate",locale)}">{t("Estimate the cost of your whole list","Calcula el costo de toda tu lista")} →</a> <a class="text-link" href="{route("list",locale)}">{t("Make a grocery list","Prepara tu lista del súper")} →</a></p>
<h3>{t("Save a comparison on iPhone", "Guarda una comparación en el iPhone")}</h3>
<div class="calc-native-proof">{demo}</div>
<p><a class="text-link" href="{route("pricebook", locale)}#compare-basket">{t("Compare saved prices from two stores", "Compara precios guardados de dos tiendas")}</a> · <a class="text-link" href="{route("home",locale)}#tonight">{t("Preview the iPhone app", "Conoce la app para iPhone")}</a> · <a class="text-link" href="{route("free",locale)}#iphone-availability">{t("Check iPhone availability", "Consulta la disponibilidad de la app")}</a></p></section></div>'''


def build(indexing="prelaunch"):
    output = DIST if indexing == "prelaunch" else ROOT / "dist-public"
    # Clear generated output so retired routes and assets cannot enter a release ZIP.
    if output.exists():
        rmtree(output)
    asset_prefix = build_assets(SRC, output, indexing)

    def page_assets(markup):
        # Keep search surfaces that are fetched separately at stable, revalidated
        # URLs. Changes to unrelated CSS must not create a new video or thumbnail.
        result = reserve_native_screens(markup).replace("/assets/", asset_prefix)
        for resource in ("favicon.png", "cooking/"):
            result = result.replace(asset_prefix + resource, "/assets/" + resource)
        return result

    namespace = "http://www.sitemaps.org/schemas/sitemap/0.9"
    hreflang = "http://www.w3.org/1999/xhtml"
    ET.register_namespace("",namespace)
    ET.register_namespace("xhtml",hreflang)
    video_ns = "http://www.google.com/schemas/sitemap-video/1.1"
    ET.register_namespace("video", video_ns)
    sitemap = ET.Element(f"{{{namespace}}}urlset")
    for key in ROUTES:
        for locale in LOCALES:
            path = route(key,locale)
            directory = output / path.strip("/")
            directory.mkdir(parents=True,exist_ok=True)
            if key in NATIVE_PAGES:
                body = NATIVE_PAGES[key].render(locale)
            elif key=="home":
                body=product_home.render(locale)
            elif key=="calculator":
                body=calculator(locale)
            elif key=="restock":
                body=restock.render(locale)
            elif key=="secondstore":
                body=second_store.render(locale)
            elif key=="estimate":
                body=trip_estimator.render(locale)
            elif key=="scaler":
                body=recipe_scaler.render(locale)
            elif key=="pickup":
                body=pickup_story.render(locale)
            elif key=="contact":
                body=contact(locale)
            else:
                body=field_guides.render(key,locale)
            if key in kitchen_stories.TOOL_FOLLOWUPS:
                body += kitchen_stories.tool_followup(locale, key)
            (directory/"index.html").write_text(page_assets(document(key,locale,body,indexing)), encoding="utf-8")
            entry = ET.SubElement(sitemap,f"{{{namespace}}}url")
            ET.SubElement(entry,f"{{{namespace}}}loc").text=ORIGIN+path
            ET.SubElement(entry, f"{{{namespace}}}lastmod").text = LAST_EDIT.get(key, SITE_REFRESH)
            for lang in (*LOCALES,"x-default"):
                target=route(key,lang if lang in LOCALES else "en-US")
                ET.SubElement(entry,f"{{{hreflang}}}link",rel="alternate",hreflang=lang,href=ORIGIN+target)
            if key == "recipes":
                # Associate each demonstration with its existing localized recipe.
                movie = recipe_details.video_data(locale)
                video = ET.SubElement(entry, f"{{{video_ns}}}video")
                for tag, value in (
                    ("thumbnail_loc", movie["thumbnailUrl"]), ("title", movie["name"]),
                    ("description", movie["description"]), ("content_loc", movie["contentUrl"]),
                    ("duration", str(recipe_details.DURATION)), ("publication_date", movie["uploadDate"]),
                ):
                    ET.SubElement(video, f"{{{video_ns}}}{tag}").text = value
    # Cloudflare Pages serves the closest 404.html in the requested directory tree.
    for locale in LOCALES:
        t = lambda en, es: local(locale, en, es)
        home_url = route("home", locale)
        body = f'''<div class="wrap info-page missing-page">
<div class="missing-lead">
<img src="/assets/feature-pear-detective.webp" width="180" height="180" alt="">
<div><p>404 · Room in the Cart</p>
<h1>{t("We couldn’t find that page", "Página no encontrada")}</h1>
<p>{t("The link may have changed. You can still find your list in this browser.", "Es posible que el enlace haya cambiado. Puedes volver a tu lista en este navegador.")}</p>
<a class="button" href="{route("list", locale)}#worksheet">{t("Open my grocery list", "Abrir mi lista del súper")} →</a></div></div>
<h2>{t("Where would you like to go?", "¿A dónde quieres ir?")}</h2>
<nav class="missing-next" aria-label="{t("Other destinations", "Otros destinos")}">
<a href="{route("meals", locale)}#weekly-menu">{t("Plan dinners for the week", "Planear las cenas de la semana")}</a>
<a href="{route("calculator", locale)}#pack-calculator">{t("Compare two package prices", "Comparar el precio de dos paquetes")}</a>
<a href="{route("features", locale)}">{t("Browse all tools and guides", "Ver todas las herramientas y guías")}</a>
<a href="{help_url("support",locale)}">{t("Get help", "Buscar ayuda")}</a>
<a href="{home_url}">{t("Go to the home page", "Volver al inicio")}</a></nav>
</div>'''
        target = output / home_url.lstrip("/") / "404.html"
        target.write_text(page_assets(document(None, locale, body)), encoding="utf-8")
    ET.ElementTree(sitemap).write(output/"sitemap.xml",encoding="utf-8",xml_declaration=True)
    robots = "User-agent: *\nAllow: /\n"
    if indexing == "public":
        robots += f"Sitemap: {ORIGIN}/sitemap.xml\n"
    (output/"robots.txt").write_text(robots, encoding="utf-8")


if __name__=="__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--indexing", choices=("prelaunch", "public"), default="prelaunch")
    args = parser.parse_args()
    build(args.indexing)
