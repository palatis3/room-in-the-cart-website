"""Task-based directory for the native iPhone preview and companion web tools."""

import json
from html import escape
from pathlib import Path

from responsive_media import screen_sources
from routes import local, route


ACCESS_LABELS = {
    "payer": ("U.S. Household purchaser", "Quien paga el plan Hogar en EE. UU."),
    "household": ("U.S. Household seat", "Plan Hogar de EE. UU. · lugar asignado"),
    "connected": ("Enabled for this U.S. household shop", "Compra con la función habilitada en EE. UU."),
}

GROUPS = json.loads(Path(__file__).with_name("feature_library_data.json").read_text(encoding="utf-8"))

SCREENS = {
    "pantry": (
        "build14-pantry",
        ("See Pantry on iPhone", "Ver Despensa en el iPhone"),
        ("Pantry suggests a rice bowl and shows cooked rice, beans and corn.", "Mi despensa sugiere quesadillas de huevo y muestra cuatro huevos en el refri y cuatro tortillas en la despensa."),
    ),
    "recipes": (
        "build14-dinners",
        ("Check a dinner idea on iPhone", "Revisa una idea para cenar en el iPhone"),
        ("Rice bowls with beans and corn, a 15-minute dinner for two. The next step is to check ingredients and amounts.",
         "Quesadillas de huevo revuelto para dos en 15 minutos. El siguiente paso es revisar los ingredientes y sus cantidades."),
    ),
    "shopping": (
        "build14-shop",
        ("Open the sample shopping list", "Ver la lista del súper de ejemplo"),
        ("Corn kernels are the only item left to buy for the rice bowls with beans and corn.",
         "En Compras queda un producto por comprar para las quesadillas. Hace falta media taza de queso rallado."),
    ),
}

WEB_TOOLS = (
    ("pantry", "#worksheet", ("Count your pantry", "Haz un inventario de tu despensa"),
     ("Write down the food, quantity and storage location on a printable sheet.", "Anota el alimento, la cantidad y el lugar donde lo guardaste en una hoja para imprimir.")),
    ("restock", "#restock-checklist", ("Check what needs restocking", "Revisa qué falta en la despensa"),
     ("Count what is on the shelf, set aside or already on order before adding food to your list.", "Cuenta lo que tienes en casa, lo que apartaste y lo que ya pediste antes de agregar productos a tu lista.")),
    ("list", "#worksheet", ("Make a grocery list", "Haz la lista del súper"),
     ("Build a printable list for your next trip.", "Prepara una lista para imprimir y llevar a la tienda.")),
    ("meals", "#weekly-menu", ("Plan a week of meals", "Planea el menú semanal"),
     ("Assign meals to days and review the groceries for the week.", "Asigna comidas a los días de la semana y revisa qué hace falta comprar.")),
    ("calculator", "", ("Compare unit prices and pack costs", "Calcula el precio por kilo o por pieza"),
     ("Find out what it costs to buy enough whole packs.", "Calcula cuánto pagarías por los paquetes completos que necesitas.")),
    ("secondstore", "", ("Check the cost of a second stop", "Calcula cuánto cuesta ir a otra tienda"),
     ("Compare grocery savings with the extra distance, fees and time.", "Compara el ahorro en el súper con la distancia, los cargos y el tiempo de la vuelta extra.")),
    ("estimate", "", ("Estimate a grocery trip", "Calcula el gasto del súper"),
     ("Enter the prices you know and check how the trip fits your budget.", "Anota los precios que conoces y revisa si la compra cabe en tu presupuesto.")),
    ("scaler", "", ("Adjust recipe servings", "Ajusta las porciones de una receta"),
     ("Scale ingredients for dinner and the lunch you want to save.", "Calcula los ingredientes para la cena y las porciones que quieres apartar para el almuerzo.")),
)


def metadata(locale):
    return (
        local(locale, "iPhone features for pantry, recipes and grocery shopping", "Funciones para iPhone de despensa, recetas y compras del súper"),
        local(locale, "Find iPhone guides to your pantry, dinner ideas, grocery lists by aisle and saved prices. Compare Free and Household or try a grocery tool in your browser.",
              "Consulta las guías para revisar la despensa, elegir cenas, ordenar tu lista de mandado por pasillo y buscar precios guardados. Prueba las herramientas web gratis."),
    )


def feature_links(group, locale):
    links = [
        (route(key, locale), local(locale, en, es))
        for key, en, es in group["links"]
    ]
    if group["id"] == "household":
        links.append((
            local(locale, "https://help.roominthecart.com/support?lang=en#household-en", "https://help.roominthecart.com/support?lang=es#household-es"),
            local(locale, "Membership and billing support", "Ayuda con la membresía y los cobros"),
        ))
    return "".join(
        f'<a class="fl-guide-link" href="{escape(url)}">{escape(label)} <span aria-hidden="true">→</span></a>'
        for url, label in links
    )


def screen_preview(group_id, locale, featured=False):
    if group_id not in SCREENS:
        return ""
    stem, labels, descriptions = SCREENS[group_id]
    label = escape(local(locale, *labels))
    alt = escape(local(locale, *descriptions))
    sizes = "(max-width: 680px) min(82vw, 320px), (max-width: 1080px) 28vw, 320px"
    sources = screen_sources(locale, stem, sizes, widths=(360, 640))
    zoom = f"/assets/screens/{locale}/{stem}-1000.webp"
    loading = "eager" if featured else "lazy"
    return f'''<a class="fl-screen fl-screen-{group_id}" data-zoom data-zoom-alt="{alt}" href="{zoom}" aria-label="{label}">
<span class="fl-screen-crop"><img {sources} alt="{alt}" width="1000" height="2172" loading="{loading}" decoding="async"></span>
<span class="fl-screen-label">{label} <span aria-hidden="true">↗</span></span></a>'''


def feature_group(group, locale):
    group_id = group["id"]
    cards = []
    for position, item in enumerate(group["items"]):
        card_id = f' id="{item["id"]}"' if "id" in item else ""
        keywords = f' data-keywords="{escape(local(locale, *item["keywords"]))}"' if "keywords" in item else ""
        expanded = ' open' if position == 0 or (group_id in ("pantry", "household") and position == 1) else ''
        access = f'<span class="fl-access">{escape(local(locale, *ACCESS_LABELS[item["access"]]))}</span>' if "access" in item else ""
        guide = ""
        if "guide" in item:
            key, en, es = item["guide"]
            url = route(key, locale) + item.get("fragment", "")
            guide = f'<a class="fl-card-link" href="{escape(url)}">{escape(local(locale, en, es))} <span aria-hidden="true">→</span></a>'
        cards.append(f'''<details class="fl-feature"{card_id}{keywords}{expanded}>
<summary id="feature-{group_id}-{position + 1}"><h3>{escape(local(locale, *item["title"]))}</h3></summary>
<p>{access}{escape(local(locale, *item["copy"]))}</p>{guide}</details>''')
    back = local(locale, "Back to topics", "Volver a los temas")
    return f'''<section class="fl-group" id="{group_id}" aria-labelledby="heading-{group_id}" data-topic="{escape(local(locale, *group["nav"]))}">
<div class="fl-group-intro"><span class="fl-location">{escape(local(locale, *group["location"]))}</span><h2 id="heading-{group_id}">{escape(local(locale, *group["title"]))}</h2>
<p>{escape(local(locale, *group["intro"]))}</p>{feature_links(group, locale)}{screen_preview(group_id, locale) if group_id != "pantry" else ""}</div>
<div class="fl-group-list">{"".join(cards)}<a class="fl-back" href="#topics">{back} <span aria-hidden="true">↑</span></a></div></section>'''


def render(locale):
    def t(en, es):
        return local(locale, en, es)

    web_label = t("Free web tools", "Herramientas web gratis")
    topics = [(group["id"], local(locale, *group["nav"])) for group in GROUPS] + [("web-tools", web_label)]
    topic_links = "".join(
        f'<li><a href="#{section_id}">{escape(label)} <span aria-hidden="true">↓</span></a></li>'
        for section_id, label in topics
    )
    examples = (
        ("meals", "#ingredient-dinners", t("Find dinner by ingredient", "Busca qué cenar por ingrediente")),
        ("list", "#worksheet", t("Make a grocery list", "Haz tu lista del súper")),
        ("calculator", "", t("Compare two packs", "Compara dos paquetes")),
    )
    example_links = "".join(
        f'<li><a href="{route(key, locale)}{fragment}">{label}<span aria-hidden="true">→</span></a></li>'
        for key, fragment, label in examples
    )
    tools = "".join(
        f'<li><a href="{route(key, locale)}{fragment}">{escape(local(locale, *labels))} <span aria-hidden="true">→</span></a>'
        f'<p>{escape(local(locale, *descriptions))}</p></li>'
        for key, fragment, labels, descriptions in WEB_TOOLS
    )
    return f'''<article class="fl-page wrap">
<nav class="fl-crumb" aria-label="{t("Breadcrumb", "Ruta de navegación")}"><a href="{route("home", locale)}">{t("Home", "Inicio")}</a> <span aria-hidden="true">/</span> {t("iPhone features", "Funciones para iPhone")}</nav>
<header class="fl-hero">
<div class="fl-hero-intro"><p class="fl-kicker">{t("iPhone app preview", "Avance de la app para iPhone")}</p>
<h1>{t("What can I do with the <em>iPhone app?</em>", "¿Qué puedo hacer con la <em>app para iPhone?</em>")}</h1>
<p class="fl-lead">{t("Pick a task, like putting groceries away from a receipt. The guide shows the iPhone steps and which plan you need. You can also make a free grocery list here in your browser.", "Elige qué quieres hacer, como registrar con el ticket lo que guardaste en la despensa. Consulta los pasos para iPhone y qué plan necesitas. También puedes hacer tu lista del súper gratis en esta página.")}</p>
<a class="fl-example-jump" href="#topics">{t("Browse iPhone features", "Ver las funciones para iPhone")} <span aria-hidden="true">↓</span></a></div>
<div class="fl-topics" id="topics"><h2 id="fl-menu-title">{t("Find a task", "¿Qué quieres hacer?")}</h2>
<form class="fl-search" role="search" aria-labelledby="fl-search-label" hidden>
<label id="fl-search-label" for="fl-search-input">{t("Search iPhone features", "Buscar funciones para iPhone")}</label>
<div class="fl-search-row"><input id="fl-search-input" type="search" enterkeyhint="search" autocomplete="off" placeholder="{t("Receipt, aisle or fridge", "Ticket, pasillo o refri")}">
<button type="button" data-clear disabled>{t("Clear", "Borrar")}</button></div>
<p class="fl-count" role="status" aria-atomic="true"
 data-all="{t("Showing all {total} features.", "Se muestran las {total} funciones.")}"
 data-one="{t("1 of {total} features matches.", "Coincide 1 de las {total} funciones.")}"
 data-some="{t("{n} of {total} features match.", "Coinciden {n} de las {total} funciones.")}"
 data-none="{t("No matching features. Try a food, a task or a shorter word.", "No se encontraron funciones. Prueba con un alimento, una tarea o una palabra más corta.")}"></p>
<a class="fl-matches" data-matches hidden><span data-result-title></span><span aria-hidden="true">↓</span></a></form>
<nav class="fl-quick" aria-labelledby="fl-example-title"><h3 id="fl-example-title">{t("Use a free web tool", "Usa una herramienta web gratis")}</h3><ul>{example_links}</ul></nav>
<nav class="fl-topic-nav" aria-labelledby="fl-menu-title"><ul>{topic_links}</ul></nav></div>
<div class="fl-pantry-preview">{screen_preview("pantry", locale, featured=True)}</div>
</header>
{"".join(feature_group(group, locale) for group in GROUPS)}
<section class="fl-web" id="web-tools" aria-labelledby="fl-web-title">
<p class="fl-kicker">{web_label}</p><h2 id="fl-web-title">{t("What can I try in my browser?", "¿Qué puedo probar en el navegador?")}</h2>
<p>{t("These tools are available on this website. You can start a list or run a calculation without installing the iPhone app or buying Household.", "Estas herramientas están disponibles aquí mismo. Puedes empezar una lista o hacer un cálculo sin instalar la app para iPhone ni contratar el plan Hogar.")}</p>
<ul>{tools}</ul><a class="fl-back" href="#topics">{t("Back to topics", "Volver a los temas")} <span aria-hidden="true">↑</span></a></section></article>
<script src="/assets/feature-library.js" defer></script>'''
