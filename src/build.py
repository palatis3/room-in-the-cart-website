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
import free_plan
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
import restock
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


def page_link(key, locale, current=None):
    active = ' aria-current="page"' if key == current else ""
    return f'<a href="{route(key, locale)}"{active}>{label(key, locale)}</a>'


def help_url(topic, locale):
    return "https://help.roominthecart.com/" + topic + local(locale, "?lang=en#en", "?lang=es#es")


def brand(locale):
    return f'<a class="brand" href="{route("home", locale)}"><img src="/assets/app-icon.png" alt="" width="40" height="40"><span>{BRAND}</span></a>'


def tool_links(locale):
    destinations = (
        ("meals", "#weekly-menu", local(locale, "Weekly meal planner", "Plan de comidas semanal")),
        ("list", "#worksheet", local(locale, "Printable grocery list", "Lista del súper para imprimir")),
        ("pantry", "#worksheet", local(locale, "Printable pantry inventory", "Inventario de despensa para imprimir")),
        ("restock", "", label("restock", locale)),
        ("calculator", "", label("calculator", locale)),
        ("estimate", "", label("estimate", locale)),
        ("secondstore", "", label("secondstore", locale)),
        ("scaler", "", label("scaler", locale)),
    )
    return "".join(f'<a href="{route(key, locale)}{fragment}">{name}</a>' for key, fragment, name in destinations)


def navigation_groups(locale, current, compact=False):
    t = lambda en, es: local(locale, en, es)
    def links(items):
        entries = []
        for key, fragment, name in items:
            active = ' aria-current="page"' if key == current and not fragment else ""
            entries.append(f'<a href="{route(key, locale)}{fragment}"{active}>{name}</a>')
        return "".join(entries)

    groups = (
        (t("Plan a meal", "Planear una comida"), "plan", links((
            ("meals", "#ingredient-dinners", t("What can I cook with what I have?", "¿Qué puedo cocinar con lo que tengo?")),
            ("meals", "#weekly-menu", t("Edit a free weekly menu", "Editar un menú semanal gratis")),
            ("pantry", "#worksheet", t("Print a pantry inventory", "Imprimir un inventario de despensa")),
            ("restock", "", t("Check which staples to buy", "Revisar qué básicos faltan")),
            ("food", "", t("Track food on iPhone", "Llevar el inventario en iPhone")),
            ("library", "", t("Organize recipes on iPhone", "Organizar recetas en iPhone")),
            ("recipes", "", t("Try a recipe-to-list example", "Pasar una receta a la lista")),
            ("scaler", "", t("Adjust recipe servings", "Ajustar las porciones de una receta")),
        ))),
        (t("Shop and compare", "Comprar y comparar"), "shop", links((
            ("list", "#worksheet", t("Edit or print a grocery list", "Editar o imprimir la lista del súper")),
            ("shopping", "", t("Shop with a list on iPhone", "Hacer el súper con el iPhone")),
            ("calculator", "", t("Compare unit prices and pack totals", "Comparar precio por unidad y total en caja")),
            ("estimate", "", t("Estimate one trip with your prices", "Calcular una compra con tus precios")),
            ("secondstore", "", t("Price a second stop", "Calcular si conviene otra parada")),
            ("pricebook", "", t("Compare prices you saved", "Comparar precios que guardaste")),
            ("receipt", "", t("Review a receipt on iPhone", "Revisar un ticket en iPhone")),
            ("features", "#records", t("Find a receipt or a saved price", "Buscar un ticket o un precio guardado")),
        ))),
        (t("Plan together", "Planear en familia"), "share", links((
            ("household", "#saved-week", t("Change a saved dinner plan", "Cambiar un plan de cenas guardado")),
            ("shared", "", t("Share a grocery list on iPhone", "Compartir la lista del súper en iPhone")),
            ("batch", "", t("Plan dinners and packed lunches", "Planear cenas y comida para llevar")),
            ("period", "", t("Budget several trips on iPhone", "Presupuestar varias compras en el iPhone")),
            ("pickup", "#backup-dinner", t("Choose a backup dinner", "Elegir otra cena si falta algo")),
        ))),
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
    tour = f'<a href="{home_url}#taco-night">{t("How it works", "Cómo funciona")}</a>'
    features = page_link("features", locale, key)
    free = page_link("free", locale, key)
    household = page_link("household", locale, key)
    tools_label = t("Tools and guides", "Herramientas y guías")
    overview = f'<a href="{home_url}#guides">{t("All tools and guides", "Todas las herramientas y guías")}</a>'
    contact = f'<a href="{route("contact", locale)}">{label("contact", locale)}</a>'
    switch = t("Español", "English")
    menu = t("Menu", "Menú")
    return f'''<div id="page-top" tabindex="-1"></div><a href="#main" class="skip">{t("Skip to content", "Saltar al contenido")}</a>
<a class="floating-top" href="#page-top" hidden aria-label="{t("Back to top", "Volver arriba")}" title="{t("Back to top", "Volver arriba")}"><span aria-hidden="true">↑</span></a>
<header class="site-header"><div class="wrap header-row"><div class="header-identity">{brand(locale)}</div>
<nav class="desktop-links" aria-label="{t("Main navigation", "Navegación principal")}">{features}{free}{household}{tour}
<details class="tool-menu"><summary>{tools_label}</summary><div class="tool-menu-links">{navigation_groups(locale, key)}<div class="nav-overview">{overview}</div></div></details></nav>
<div class="header-actions"><a class="switch-lang" href="{destination}" lang="{alternate}" hreflang="{alternate}">{switch}</a>
<details class="site-menu"><summary>{menu}</summary>
<nav aria-label="{menu}">{features}{free}{household}{tour}{navigation_groups(locale, key, compact=True)}{overview}{contact}</nav></details></div></div></header>'''


def footer(locale):
    t = lambda en, es: local(locale, en, es)
    app_links = "".join(page_link(key, locale) for key in ("features", "free", "household", "food", "library", "shopping"))
    guide_links = "".join(f'<a href="{route(k, locale)}">{label(k, locale)}</a>' for k in ("recipes", "receipt", "pickup"))
    return f'''<footer class="site-footer"><div class="wrap"><div class="footer-grid"><div>{brand(locale)}
<p>{t("Grocery lists and meal planning for iPhone.", "Listas del súper y planes de comidas para iPhone.")}</p></div>
<nav aria-label="{t("iPhone app", "App para iPhone")}"><strong>{t("iPhone app", "App para iPhone")}</strong>{app_links}</nav>
<nav aria-label="{t("Free tools", "Herramientas gratis")}"><strong>{t("Free tools", "Herramientas gratis")}</strong>{tool_links(locale)}</nav>
<nav aria-label="{t("Guides", "Guías")}"><strong>{t("Guides", "Guías")}</strong>{guide_links}<a href="{route("home", locale)}#guides">{t("All tools and guides", "Todas las herramientas y guías")}</a></nav>
<nav aria-label="{t("Support and privacy","Soporte y privacidad")}"><strong>{t("Room in the Cart","Room in the Cart")}</strong>
<a href="{route("contact",locale)}">{t("Contact us","Contacto")}</a><a href="{help_url("support",locale)}">{t("App support","Soporte de la app")}</a>
<a href="{help_url("privacy",locale)}">{t("Privacy policy","Política de privacidad")}</a></nav></div>
<div class="footer-base"><span>© 2026 {OPERATOR}</span><a href="#page-top">{t("Back to top", "Volver arriba")} <span aria-hidden="true">↑</span></a></div></div></footer>
<dialog id="screen-dialog" aria-label="{t("App screenshot", "Captura de la app")}">
<div class="screen-toolbar"><button type="button" data-close-zoom>{t("Close", "Cerrar")} <span aria-hidden="true">×</span></button>
<button type="button" data-toggle-zoom aria-controls="screen-viewport" aria-pressed="false">{t("Full size", "Tamaño original")}</button></div>
<div id="screen-viewport" role="region" aria-label="{t("Screenshot details", "Detalles de la captura")}"><img alt=""></div></dialog>
<script src="/assets/site.js" defer></script>'''


def social_card(key, locale):
    descriptions = {
        "restock": ("Pantry restock checklist showing 4 cans needed, 3 at home, 1 set aside and 1 on the way. Buy 1 can.", "Lista para reponer la despensa. Necesitas 4 latas, tienes 3 en casa, apartaste 1 y viene 1 en camino. Compra 1 lata."),
        "pantry": ("Printable pantry inventory with 8 tortillas on hand, 2 set aside for lunch and 6 available today.", "Inventario de despensa con 8 tortillas en la alacena, 2 apartadas para mañana y 6 disponibles hoy."),
        "list": ("Grocery checklist by aisle with 2 limes, 2 tomatoes and 3 cans of black beans.", "Lista del súper por pasillo con 3 limones, 2 jitomates y 3 latas de frijoles negros."),
        "meals": ("Weekly meal planner for two servings with sheet-pan chicken and broccoli on Monday and black bean quesadillas on Tuesday.", "Plan de comidas para dos porciones con enfrijoladas con queso fresco el lunes y tostadas de tinga de pollo el miércoles."),
        "contact": ("Room in the Cart contact options for iPhone app support and guide corrections at hello@roominthecart.com.", "Opciones de contacto de Room in the Cart para recibir ayuda con la app o avisar de un error en una guía a hello@roominthecart.com."),
        "secondstore": ("A two-store grocery comparison showing what the extra trip costs in money and time.", "Una comparación de dos tiendas que toma en cuenta el dinero y el tiempo del traslado adicional."),
        "batch": ("A weekly plan for dinners and lunches from two cooking sessions.", "Plan semanal de cenas y almuerzos a partir de dos días de cocina."),
        "pricebook": ("A grocery price book comparing dated observations from two stores.", "Un historial con precios del súper anotados en dos tiendas."),
        "period": ("A weekly grocery budget showing the amount set aside for a later trip.", "Un presupuesto semanal con dinero apartado para otra ida al súper."),
        "shared": ("A family grocery request and the shopper’s decision.", "Una petición para la lista del súper y la decisión de quien hace la compra."),
        "features": ("Pantry and dinner planning in Room in the Cart on iPhone.", "Despensa y cenas en Room in the Cart para iPhone."),
        "free": ("The Free iPhone plan and a private list with two of three black bean cans picked.", "El plan gratis para iPhone y una lista privada con dos de tres latas de frijoles en el carrito."),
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
        "Dinner ideas from Room in the Cart on an iPhone beside a plate of tacos",
        "Ideas para cenar en el iPhone junto a un plato de tacos")


def metadata(key, locale):
    t = lambda en, es: local(locale, en, es)
    if key in NATIVE_PAGES:
        return NATIVE_PAGES[key].metadata(locale)
    if key == "home":
        return (t("Grocery list app and meal planner for iPhone", "Lista de compras y menú semanal en iPhone"),
                t("Plan dinner with the food you have and see what you still need to buy. Try taco night with a free grocery list and explore Room in the Cart for iPhone.", "Planea qué cocinar con lo que tienes. Prueba aquí la cena de tacos, agrega lo que falte a tu lista del súper gratis y conoce la app Room in the Cart para iPhone."))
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
                t("Compare the price per ounce, pound or item, then see which whole packs cost less at checkout for the amount you need and how much you’ll have left.", "Compara el precio por kilo, litro o pieza de dos paquetes. Según cuánto necesites, ve qué combinación cuesta menos en caja y cuánto te sobra."))
    if key == "contact":
        return (t("App support and guide corrections · Room in the Cart", "Ayuda con la app y correcciones · Room in the Cart"),
                t("Get help with Room in the Cart lists, receipts, or your app account. Report an error in a guide or find out how to make a privacy request.", "Encuentra ayuda con tu lista del súper, tus tickets o tu cuenta. Avisa si una guía tiene un error o consulta cómo hacer una solicitud de privacidad."))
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
    extra = {"home":"home", "calculator":"pack-calculator", "estimate":"trip-estimator", "restock":"restock", "secondstore":"second-store", "scaler":"recipe-scaler", "pickup":"pickup-story", "contact":None, None:None}.get(key,"field-guides")
    style = f'<link rel="stylesheet" href="/assets/{extra}.css">' if extra else ""
    if key == "home":
        style += '<link rel="stylesheet" href="/assets/home-features.css">'
    if key in NATIVE_PAGES:
        native_styles = {
            "features": ("feature-library",),
            "free": ("free-plan",),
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
    if key in NATIVE_PAGES or key in field_guides.GUIDES or key == "pickup":
        style += '<link rel="stylesheet" href="/assets/guide-editorial.css">'
    if key in {"calculator", "estimate", "restock", "secondstore", "scaler", "meals", "list", "pantry", "recipes"}:
        style += '<link rel="stylesheet" href="/assets/tool-workspace.css">'
    if key != "home":
        style += '<link rel="stylesheet" href="/assets/interior-design.css">'
    chapter = next((name for name, pages in (
        ("kitchen", ("food", "pantry", "restock", "receipt")),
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
    return f'''<div class="wrap info-page contact-page"><a class="back-link" href="{route("home",locale)}">← {label("home",locale)}</a>
<div class="utility-heading"><h1>{t("Contact Room in the Cart", "Contacto de Room in the Cart")}</h1><img class="market-cart" src="/assets/market-cart.webp" alt="" width="260" height="238"></div>
<div class="info-grid"><section><h2>{t("Help with the iPhone app", "Ayuda con la app para iPhone")}</h2>
<p>{t("Find answers about grocery lists, receipts, account access and Household purchases.", "Resuelve dudas sobre tu lista del súper, un ticket, tu cuenta o una compra del plan Hogar.")}</p>
<a class="button" href="{help_url("support",locale)}">{t("Get help with the app","Consultar la ayuda de la app")}</a></section>
<section><h2>{t("Correct a guide","Corregir una guía")}</h2>
<p>{t("Send us the page link and the words or numbers to correct. The address below opens your email app.", "Envíanos el enlace de la guía y la frase o el cálculo que debemos corregir. La dirección de abajo abre tu correo.")}</p>
<p>{t("This site is published by", "El sitio lo publica")} {OPERATOR}.</p>
<a class="text-link" href="mailto:{EMAIL}">{EMAIL}</a></section></div>
<section class="contact-policy"><h2>{t("Ask about your data", "Pregunta por tus datos")}</h2>
<a class="text-link" href="https://help.roominthecart.com/privacy?lang={t('en','es')}#rights-{t('en','es')}">{t("Find the steps for a privacy request", "Ver cómo hacer una solicitud de privacidad")} →</a></section></div>'''


def calculator(locale):
    t = lambda en, es: local(locale, en, es)
    tool = subprocess.run(["node",str(SRC/"pack-calculator.mjs"),locale], cwd=ROOT,check=True,capture_output=True,text=True).stdout
    demo = field_guides.device_figure(
        "build14-packs", locale,
        t("The egg comparison on iPhone shows two six-packs cost $4.50 and a dozen costs $3.50.",
          "En el iPhone, dos paquetes chicos de tortillas cuestan 36 pesos y el paquete grande cuesta 32."),
        t("In this saved example, the dozen costs a dollar less. Reopen the comparison in History when the shelf price changes.",
          "Para llevar 24 tortillas, el paquete grande ahorra 4 pesos en este ejemplo. Puedes guardar el resultado en Historial.")
    )
    return f'''<div class="wrap calc-page"><a class="back-link" href="{route("home",locale)}">← {label("home",locale)}</a>
<div class="tool-intro"><h1>{t("Which <em>grocery pack</em> should I buy?", "¿Qué <em>paquete</em> me conviene?")}</h1>
<a class="text-link" href="#pack-priceA">{t("Compare my two packs", "Comparar mis dos paquetes")} ↓</a></div>
{tool}<section class="tool-next"><h2>{t("Take the comparison shopping", "Lleva la comparación al súper")}</h2><p>{t("On iPhone, save the comparison to your history. Use it again when a pack size or a shelf price changes.", "En el iPhone puedes guardar la comparación en tu historial. Retómala si cambia el precio o el tamaño del paquete.")}</p>
<div class="calc-native-proof">{demo}</div>
<p><a class="text-link" href="{route("pricebook", locale)}#compare-basket">{t("Compare a basket using saved store prices", "Compara una compra con los precios guardados de dos tiendas")}</a> · <a class="text-link" href="{route("home",locale)}#tour">{t("Preview the iPhone app", "Conoce la app para iPhone")}</a> · <a class="text-link" href="{route("home",locale)}#hp-app-title">{t("Check iPhone availability", "Consulta la disponibilidad de la app")}</a></p>
<a class="text-link" href="{route("estimate",locale)}">{t("Enter your prices to estimate the whole trip","Anota tus precios y calcula el total de la compra")} →</a> <a class="text-link" href="{route("list",locale)}">{t("Make a grocery list","Prepara tu lista del súper")} →</a></section></div>'''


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
            (directory/"index.html").write_text(document(key,locale,body,indexing).replace("/assets/", asset_prefix), encoding="utf-8")
            entry = ET.SubElement(sitemap,f"{{{namespace}}}url")
            ET.SubElement(entry,f"{{{namespace}}}loc").text=ORIGIN+path
            for lang in (*LOCALES,"x-default"):
                target=route(key,lang if lang in LOCALES else "en-US")
                ET.SubElement(entry,f"{{{hreflang}}}link",rel="alternate",hreflang=lang,href=ORIGIN+target)
    # Cloudflare Pages serves the closest 404.html in the requested directory tree.
    for locale in LOCALES:
        t = lambda en, es: local(locale, en, es)
        home_url = route("home", locale)
        body = f'''<div class="wrap info-page missing-page">
<div class="utility-heading"><h1>{t("We couldn’t find that page", "No encontramos esta página")}</h1><img class="market-cart" src="/assets/market-cart.webp" alt="" width="260" height="238"></div>
<p>{t("Looking for your grocery list, a dinner idea or a price calculator? You can find all three in the free tools.", "¿Buscas tu lista del súper, una idea para cenar o una calculadora de precios? Las tres están en las herramientas gratis.")}</p>
<a class="button" href="{home_url}#guides">{t("Browse tools", "Ver herramientas")}</a>
<a class="text-link" href="{home_url}">{t("Go home", "Volver al inicio")}</a>
<p><a href="{help_url("support", locale)}">{t("Get help with the iPhone app", "Consultar la ayuda de la app para iPhone")}</a></p>
</div>'''
        target = output / home_url.lstrip("/") / "404.html"
        target.write_text(document(None, locale, body).replace("/assets/", asset_prefix), encoding="utf-8")
    ET.ElementTree(sitemap).write(output/"sitemap.xml",encoding="utf-8",xml_declaration=True)
    robots = "User-agent: *\nAllow: /\n"
    if indexing == "public":
        robots += f"Sitemap: {ORIGIN}/sitemap.xml\n"
    (output/"robots.txt").write_text(robots, encoding="utf-8")


if __name__=="__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--indexing", choices=("prelaunch", "public"), default="prelaunch")
    build(parser.parse_args().indexing)
