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
import home
import feature_library
import food_storage_guide
import household_guide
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
from routes import LOCALES, ROUTES, label, local, route

ROOT = Path(__file__).resolve().parents[1]
SRC = ROOT / "src"
DIST = ROOT / "dist"
ORIGIN = "https://roominthecart.com"
BRAND = "Room in the Cart"
OPERATOR = "Venture House Group LLC"
EMAIL = "hello@roominthecart.com"


NATIVE_PAGES = {
    "features": feature_library,
    "household": household_guide,
    "food": food_storage_guide,
    "library": recipe_library_guide,
    "shopping": shopping_guide,
    "batch": batch_week_guide,
    "pricebook": price_book,
    "period": period_budget,
    "shared": shared_list_guide,
}


def page_link(key, locale, current=None):
    active = ' aria-current="page"' if key == current else ""
    return f'<a href="{route(key, locale)}"{active}>{label(key, locale)}</a>'


def help_url(topic, locale):
    return "https://help.roominthecart.com/" + topic + local(locale, "", "?lang=es#es")


def brand(locale):
    return f'<a class="brand" href="{route("home", locale)}"><img src="/assets/app-icon.png" alt="" width="40" height="40"><span>{BRAND}</span></a>'


def tool_links(locale):
    destinations = (
        ("meals", "#weekly-menu", local(locale, "Weekly meal planner", "Plan de comidas semanal")),
        ("list", "#worksheet", local(locale, "Printable grocery list", "Lista del súper para imprimir")),
        ("pantry", "#worksheet", local(locale, "Printable pantry inventory", "Inventario de despensa para imprimir")),
        ("calculator", "", label("calculator", locale)),
        ("estimate", "", label("estimate", locale)),
        ("secondstore", "", label("secondstore", locale)),
        ("scaler", "", label("scaler", locale)),
    )
    return "".join(f'<a href="{route(key, locale)}{fragment}">{name}</a>' for key, fragment, name in destinations)


def navigation_groups(locale, current, compact=False):
    t = lambda en, es: local(locale, en, es)
    groups = (
        (t("Free tools", "Herramientas gratis"), "tools", tool_links(locale)),
        (t("Plan & cook", "Planear y cocinar"), "kitchen", "".join(
            page_link(k, locale, current) for k in ("food", "library", "batch", "recipes")
        )),
        (t("Shop & track spending", "Compras y gastos"), "shop", "".join(
            page_link(k, locale, current) for k in ("shared", "shopping", "pricebook", "period", "pickup", "receipt")
        )),
    )
    if compact:
        return "".join(
            f'<details class="nav-group" data-group="{group}"><summary>{title}</summary><div>{links}</div></details>'
            for title, group, links in groups
        )
    return "".join(f'<div class="nav-column" data-group="{group}"><strong>{title}</strong>{links}</div>'
                   for title, group, links in groups)


def header(key, locale, alternate):
    t = lambda en, es: local(locale, en, es)
    home_url = route("home", locale)
    destination = route(key, alternate) if key else route("home", alternate)
    tour = f'<a href="{home_url}#tour">{t("How it works", "Cómo funciona")}</a>'
    features = page_link("features", locale, key)
    household = page_link("household", locale, key)
    tools_label = t("Tools and guides", "Herramientas y guías")
    overview = f'<a href="{home_url}#guides">{t("All tools and guides", "Todas las herramientas y guías")}</a>'
    contact = f'<a href="{route("contact", locale)}">{label("contact", locale)}</a>'
    switch = t("Español", "English")
    menu = t("Menu", "Menú")
    return f'''<a href="#main" class="skip">{t("Skip to content", "Saltar al contenido")}</a>
<header class="site-header"><div class="wrap header-row">{brand(locale)}
<nav class="desktop-links" aria-label="{t("Main navigation", "Navegación principal")}">{features}{household}{tour}
<details class="tool-menu"><summary>{tools_label}</summary><div class="tool-menu-links">{navigation_groups(locale, key)}<div class="nav-overview">{overview}</div></div></details></nav>
<div class="header-actions"><a class="switch-lang" href="{destination}" lang="{alternate}" hreflang="{alternate}">{switch}</a>
<details class="site-menu"><summary>{menu}</summary>
<nav aria-label="{menu}">{features}{household}{tour}{navigation_groups(locale, key, compact=True)}{overview}{contact}</nav></details></div></div></header>'''


def footer(locale):
    t = lambda en, es: local(locale, en, es)
    app_links = "".join(page_link(key, locale) for key in ("features", "household", "food", "library", "shopping"))
    guide_links = "".join(f'<a href="{route(k, locale)}">{label(k, locale)}</a>' for k in ("recipes", "receipt", "pickup"))
    return f'''<footer class="site-footer"><div class="wrap"><div class="footer-grid"><div>{brand(locale)}
<p>{t("Grocery lists and meal planning for iPhone.", "Listas del súper y planes de comidas para iPhone.")}</p></div>
<nav aria-label="{t("iPhone app", "App para iPhone")}"><strong>{t("iPhone app", "App para iPhone")}</strong>{app_links}</nav>
<nav aria-label="{t("Free tools", "Herramientas gratis")}"><strong>{t("Free tools", "Herramientas gratis")}</strong>{tool_links(locale)}</nav>
<nav aria-label="{t("Guides", "Guías")}"><strong>{t("Guides", "Guías")}</strong>{guide_links}<a href="{route("home", locale)}#guides">{t("All tools and guides", "Todas las herramientas y guías")}</a></nav>
<nav aria-label="{t("Support and privacy","Soporte y privacidad")}"><strong>{t("Room in the Cart","Room in the Cart")}</strong>
<a href="{route("contact",locale)}">{t("Contact us","Contacto")}</a><a href="{help_url("support",locale)}">{t("App support","Soporte de la app")}</a>
<a href="{help_url("privacy",locale)}">{t("Privacy policy","Política de privacidad")}</a></nav></div>
<div class="footer-base">© 2026 {OPERATOR}</div></div></footer>
<dialog id="screen-dialog" aria-label="{t("App screenshot", "Captura de la app")}">
<div class="screen-toolbar"><button type="button" data-close-zoom>{t("Close", "Cerrar")} <span aria-hidden="true">×</span></button>
<button type="button" data-toggle-zoom aria-controls="screen-viewport" aria-pressed="false">{t("Full size", "Tamaño original")}</button></div>
<div id="screen-viewport" role="region" aria-label="{t("Screenshot details", "Detalles de la captura")}"><img alt=""></div></dialog>
<script src="/assets/site.js" defer></script>'''


def social_card(key, locale):
    descriptions = {
        "secondstore": ("A two-store grocery comparison showing what the extra trip costs in money and time.", "Una comparación de dos tiendas que toma en cuenta el dinero y el tiempo del traslado adicional."),
        "batch": ("A weekly plan for dinners and lunches from two cooking sessions.", "Plan semanal de cenas y almuerzos a partir de dos días de cocina."),
        "pricebook": ("A grocery price book comparing dated observations from two stores.", "Un historial con precios del súper anotados en dos tiendas."),
        "period": ("A weekly grocery budget showing the amount set aside for a later trip.", "Un presupuesto semanal con dinero apartado para otra ida al súper."),
        "shared": ("A family grocery request and the shopper’s decision.", "Una petición para la lista del súper y la decisión de quien hace la compra."),
        "features": ("Pantry and dinner planning in Room in the Cart on iPhone.", "Despensa y cenas en Room in the Cart para iPhone."),
        "household": ("A three-dinner plan with a portion of rice reserved for lunch.", "Plan de tres cenas con una porción de arroz apartada para el almuerzo."),
        "food": ("Food listed by storage location in the iPhone pantry.", "Alimentos guardados por lugar en la despensa del iPhone."),
        "library": ("The iPhone dinner library for saving family recipes.", "El recetario del iPhone para guardar recetas de casa."),
        "shopping": ("A grocery list in Store mode on iPhone.", "Una lista del súper en el modo Tienda del iPhone."),
        "scaler": ("Tomato eggs scaled for dinner and tomorrow’s lunch.", "Huevos con jitomate para la cena y el almuerzo de mañana."),
        "pickup": ("A sample short pickup with six usable wraps, two set aside and four available for dinner.", "Ejemplo de pedido incompleto: seis tortillas utilizables, dos apartadas y cuatro para la cena."),
        "recipes": ("Tomato eggs made with four eggs and one tomato.", "Huevos con jitomate preparados con cuatro huevos y un jitomate."),
        "receipt": ("Receipt review on iPhone showing two cans of black beans on the receipt and one actually received.", "Revisión en el iPhone de dos latas de frijoles negros en el ticket y una lata recibida."),
        "calculator": ("Comparing the unit price and checkout cost of two grocery packs.", "Comparación del precio por unidad y del total de dos paquetes del súper."),
        "estimate": ("A grocery estimate with a known subtotal, a spending limit and an unpriced item.", "Cuenta del súper con subtotal conocido, presupuesto y un producto sin precio."),
    }
    if key in descriptions:
        return f"{ORIGIN}/assets/share-{key}-{locale}.jpg", local(locale, *descriptions[key])
    return f"{ORIGIN}/assets/share-{locale}.jpg", local(locale,
        "Room in the Cart on iPhone, showing the pantry for taco night",
        "Room in the Cart en iPhone, con la despensa para preparar tacos")


def metadata(key, locale):
    t = lambda en, es: local(locale, en, es)
    if key in NATIVE_PAGES:
        return NATIVE_PAGES[key].metadata(locale)
    if key == "home":
        return (t("Grocery list and meal planner for iPhone", "Lista de compras y plan de comidas para iPhone"),
                t("Track your pantry and fridge, save family recipes and shop for what’s missing. Compare the free iPhone app and the annual Household meal plan for two adults.", "Lleva la cuenta de tu despensa y tu refri, guarda recetas familiares y compra lo que falta. Conoce la app gratuita y el plan Hogar anual para dos personas adultas."))
    if key == "scaler":
        return recipe_scaler.metadata(locale)
    if key == "pickup":
        return pickup_story.metadata(locale)
    if key == "secondstore":
        return second_store.metadata(locale)
    if key == "estimate":
        return trip_estimator.metadata(locale)
    if key == "calculator":
        return (t("Grocery unit price and pack calculator", "Calculadora de precio por kilo, litro o pieza"),
                t("Compare price per ounce, pound, kilo or item, then see the whole packs you need, the amount you’ll pay and what will be left.", "Compara el precio por kilo, litro o pieza. Calcula los paquetes que necesitas, cuánto pagarás y cuánto te sobrará."))
    if key == "contact":
        return (t("Contact Room in the Cart","Contacta a Room in the Cart"),
                t("Contact Venture House Group LLC with a question about the iPhone app, a grocery guide or your account.", "Escribe a Venture House Group LLC si tienes dudas sobre la app para iPhone, una guía de compras o tu cuenta."))
    return field_guides.metadata(key, locale)


def document(key, locale, body, indexing="prelaunch"):
    t = lambda en, es: local(locale, en, es)
    other = t("es-MX", "en-US")
    if key:
        title, description = metadata(key, locale)
        url = ORIGIN + route(key,locale)
        title = title if BRAND.lower() in title.lower() else title + " · " + BRAND
        entity_type = {"contact":"ContactPage","home":"WebPage","calculator":"WebPage","estimate":"WebPage","secondstore":"WebPage","scaler":"WebPage"}.get(key,"Article")
        if key in NATIVE_PAGES:
            entity_type = "CollectionPage" if key == "features" else "WebPage"
        graph = [{"@type":"Organization","@id":ORIGIN+"/#publisher","name":OPERATOR,"email":EMAIL},
                 {"@type":"WebSite","@id":ORIGIN+"/#website","name":BRAND,"url":ORIGIN+"/","publisher":{"@id":ORIGIN+"/#publisher"}},
                 {"@type":entity_type,"@id":url+"#page","url":url,"name":title,"description":description,"inLanguage":locale,"isPartOf":{"@id":ORIGIN+"/#website"},"publisher":{"@id":ORIGIN+"/#publisher"}}]
        if key == "contact":
            graph[-1]["mainEntity"] = {"@id":ORIGIN+"/#publisher"}
        if key not in ("home","contact"):
            graph[-1]["breadcrumb"] = {"@id":url+"#breadcrumb"}
            trail = ["home"]
            if key in NATIVE_PAGES and key != "features":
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
<meta property="og:url" content="{url}"><meta property="og:type" content="{"article" if entity_type=="Article" else "website"}"><meta property="og:site_name" content="{BRAND}">
<meta property="og:title" content="{escape(title)}"><meta property="og:description" content="{escape(description)}"><meta property="og:locale" content="{locale.replace("-","_")}">
<meta property="og:locale:alternate" content="{other.replace("-","_")}"><meta property="og:image" content="{social}"><meta property="og:image:width" content="1200"><meta property="og:image:height" content="630">
<meta property="og:image:alt" content="{escape(social_alt)}"><meta name="twitter:card" content="summary_large_image"><meta name="twitter:title" content="{escape(title)}"><meta name="twitter:description" content="{escape(description)}"><meta name="twitter:image" content="{social}"><meta name="twitter:image:alt" content="{escape(social_alt)}">
<script type="application/ld+json">{schema}</script>'''
    else:
        title, description, discover = "Page not found · Room in the Cart", "Find the Room in the Cart website in English or Spanish.", ""
    extra = {"home":"home", "calculator":"pack-calculator", "estimate":"trip-estimator","secondstore":"second-store", "scaler":"recipe-scaler", "pickup":"pickup-story", "contact":None, None:None}.get(key,"field-guides")
    style = f'<link rel="stylesheet" href="/assets/{extra}.css">' if extra else ""
    if key in NATIVE_PAGES:
        native_styles = {
            "features": ("feature-library",),
            "household": ("pickup-story", "native-guides", "household-guide"),
            "food": ("pickup-story", "native-guides"),
            "library": ("pickup-story", "native-guides", "recipe-library-guide"),
            "shopping": ("field-guides", "native-guides"),
            "batch": ("batch-week",),
            "pricebook": ("price-book",),
            "period": ("period-budget",),
            "shared": ("shared-list",),
        }
        style = "".join(f'<link rel="stylesheet" href="/assets/{name}.css">' for name in native_styles[key])
    chapter = next((name for name, pages in (
        ("kitchen", ("food", "pantry", "receipt")),
        ("dinner", ("batch", "library", "recipes", "meals", "scaler")),
        ("shopping", ("shopping", "list", "pricebook", "calculator", "secondstore", "estimate", "pickup", "period", "shared")),
    ) if key in pages), "brand")
    return f'''<!doctype html><html lang="{locale}"><head><meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1"><meta name="theme-color" content="#43263D"><meta name="robots" content="{'index' if key and indexing == 'public' else 'noindex'},follow">
<title>{escape(title)}</title><meta name="description" content="{escape(description)}">{discover}
<link rel="icon" href="/assets/favicon.png"><link rel="apple-touch-icon" href="/assets/app-icon.png">
<link rel="preload" href="/assets/fonts/source-sans-3.woff2" as="font" type="font/woff2" crossorigin>
<link rel="stylesheet" href="/assets/site.css">{style}</head><body data-chapter="{chapter}">{header(key,locale,other)}
<main id="main" tabindex="-1">{body}</main>{footer(locale)}</body></html>'''


def contact(locale):
    t = lambda en, es: local(locale, en, es)
    return f'''<div class="wrap info-page"><a class="back-link" href="{route("home",locale)}">← {label("home",locale)}</a>
<h1>{t("Get in touch.", "Escríbenos.")}</h1><div class="info-grid"><section>
<h2>{t("Contact the publisher","Contacta a la empresa")}</h2><p>{t("Have a question about the app or a correction to a guide? Email Venture House Group LLC, the publisher of Room in the Cart.","¿Tienes una duda sobre la app o encontraste un error en una guía? Escribe a Venture House Group LLC, la empresa que publica Room in the Cart.")}</p><a class="text-link" href="mailto:{EMAIL}">{EMAIL}</a></section>
<section><h2>{t("Help with the app","Ayuda con la app")}</h2><p>{t("Find help with offline shopping lists, receipts, account access and saved records.","Consulta cómo usar las listas sin conexión, revisar tickets, acceder a tu cuenta y recuperar registros.")}</p><a class="text-link" href="{help_url("support",locale)}">{t("Visit app support","Ver el soporte de la app")} →</a></section>
<section><h2>{t("Your privacy","Tu privacidad")}</h2><p>{t("Read how Room in the Cart handles shopping records, account information and optional services.","Consulta cómo Room in the Cart maneja tus registros de compras, la información de tu cuenta y los servicios opcionales.")}</p><a class="text-link" href="{help_url("privacy",locale)}">{t("Read the privacy policy","Leer la política de privacidad")} →</a></section></div></div>'''


def calculator(locale):
    t = lambda en, es: local(locale, en, es)
    tool = subprocess.run(["node",str(SRC/"pack-calculator.mjs"),locale], cwd=ROOT,check=True,capture_output=True,text=True).stdout
    return f'''<div class="wrap calc-page"><a class="back-link" href="{route("home",locale)}">← {label("home",locale)}</a>
<div class="tool-intro"><h1>{t("Unit price calculator for groceries", "Calculadora de precio por kilo, litro o pieza")}</h1>
<p>{t("Compare two shelf prices and find the cost of buying enough.", "Compara dos paquetes y descubre cuánto pagarías por la cantidad que necesitas.")}</p></div>
{tool}<section class="tool-next"><h2>{t("Take the comparison shopping", "Lleva la comparación al súper")}</h2><p>{t("On iPhone, save the comparison to your history. Use it again when a pack size or a shelf price changes.", "En el iPhone puedes guardar la comparación en tu historial. Retómala si cambia el precio o el tamaño del paquete.")}</p>
<p><a class="text-link" href="{route("pricebook", locale)}#compare-basket">{t("Compare a basket using saved store prices", "Compara una compra con los precios guardados de dos tiendas")}</a> · <a class="text-link" href="{route("home",locale)}#tour">{t("Preview the iPhone app", "Conoce la app para iPhone")}</a> · <a class="text-link" href="{route("home",locale)}#hp-app-title">{t("Check iPhone availability", "Consulta la disponibilidad de la app")}</a></p>
<a class="text-link" href="{route("estimate",locale)}">{t("Estimate your whole grocery trip","Calcula el gasto de toda tu compra")} →</a> <a class="text-link" href="{route("list",locale)}">{t("Make a grocery list","Prepara tu lista del súper")} →</a></section></div>'''


def build(indexing="prelaunch"):
    output = DIST if indexing == "prelaunch" else ROOT / "dist-public"
    # Clear generated output so retired routes and assets cannot enter a release ZIP.
    if output.exists():
        rmtree(output)
    asset_prefix = build_assets(SRC, output, indexing)
    namespace = "http://www.sitemaps.org/schemas/sitemap/0.9"
    hreflang = "http://www.w3.org/1999/xhtml"
    ET.register_namespace("",namespace)
    ET.register_namespace("xhtml",hreflang)
    sitemap = ET.Element(f"{{{namespace}}}urlset")
    for key in ROUTES:
        for locale in LOCALES:
            path = route(key,locale)
            directory = output / path.strip("/")
            directory.mkdir(parents=True,exist_ok=True)
            if key in NATIVE_PAGES:
                body = NATIVE_PAGES[key].render(locale)
            elif key=="home":
                body=home.render(locale)
            elif key=="calculator":
                body=calculator(locale)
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
            (directory/"index.html").write_text(document(key,locale,body,indexing).replace("/assets/", asset_prefix), encoding="utf-8")
            entry = ET.SubElement(sitemap,f"{{{namespace}}}url")
            ET.SubElement(entry,f"{{{namespace}}}loc").text=ORIGIN+path
            for lang in (*LOCALES,"x-default"):
                target=route(key,lang if lang in LOCALES else "en-US")
                ET.SubElement(entry,f"{{{hreflang}}}link",rel="alternate",hreflang=lang,href=ORIGIN+target)
    (output/"404.html").write_text(document(None,"en-US",'''<div class="wrap info-page"><h1>Page not found</h1><p>Find Room in the Cart in your language.</p><a class="button" href="/">English home</a> <a class="text-link" lang="es-MX" href="/es/">Inicio en español</a></div>''').replace("/assets/", asset_prefix),encoding="utf-8")
    ET.ElementTree(sitemap).write(output/"sitemap.xml",encoding="utf-8",xml_declaration=True)
    robots = "User-agent: *\nAllow: /\n"
    if indexing == "public":
        robots += f"Sitemap: {ORIGIN}/sitemap.xml\n"
    (output/"robots.txt").write_text(robots, encoding="utf-8")


if __name__=="__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--indexing", choices=("prelaunch", "public"), default="prelaunch")
    build(parser.parse_args().indexing)
