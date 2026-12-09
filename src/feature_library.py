"""Task-based directory for the native iPhone preview and companion web tools."""

import json
from html import escape
from pathlib import Path

from shopper_examples import EXAMPLES
from responsive_media import screen_sources
from routes import label, local, route


ACCESS_LABELS = {
    "free": ("Free in the U.S. and Mexico", "Gratis en México y EE. UU."),
    "pilot": ("Limited U.S. Household pilot", "Prueba limitada de Hogar en EE. UU."),
    "shared_trip": ("U.S. Household · participating shared trips", "Plan Hogar de EE. UU. · compras compartidas con esta opción"),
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

# Each destination has one place in the task index. Keep the canonical names
# searchable even where the link describes the job in everyday language.
KINDS = {
    "web": ("Free web tools", "Herramientas web gratis"),
    "guide": ("iPhone guides", "Guías para iPhone"),
    "plan": ("Plans", "Planes"),
}
TASKS = (
    ("cook", ("Cook", "Cocinar"), (
        ("web", (
            ("pantry", "Print a pantry inventory", "Imprime el inventario de tu despensa"),
            ("meals", "Plan meals with what’s on hand", "Planea comidas con lo que tienes"),
            ("recipes", "Try a recipe and build its list", "Prueba una receta y arma la lista"),
            ("scaler", "Scale a recipe for extra servings", "Ajusta las porciones de una receta"),
        )),
        ("guide", (
            ("food", "Track food by shelf or freezer bin", "Ubica la comida en el refri o el congelador"),
            ("library", "Save and cook a recipe", "Guarda una receta y sigue los pasos"),
            ("batch", "Cook ahead for the week", "Cocina por tandas para la semana"),
        )),
    )),
    ("shop", ("Shop", "Comprar"), (
        ("web", (
            ("list", "Write and print a grocery list", "Haz e imprime la lista del súper"),
            ("restock", "Check what needs restocking", "Revisa qué falta en la despensa"),
            ("calculator", "Compare unit prices and checkout totals", "Compara el precio unitario y el total"),
            ("estimate", "Estimate one grocery trip", "Calcula el gasto de una compra"),
            ("secondstore", "Is a second stop worth it?", "¿Conviene ir a otra tienda?"),
        )),
        ("guide", (
            ("shopping", "Track what’s in the cart", "Revisa qué llevas en el carrito"),
            ("pickup", "See what’s missing from a pickup", "Resuelve un pedido incompleto"),
            ("receipt", "Update the pantry from a receipt", "Actualiza la despensa con el ticket"),
        )),
    )),
    ("plan", ("Plan together", "Planear en familia"), (
        ("guide", (
            ("pricebook", "Look up a saved grocery price", "Consulta un precio guardado"),
            ("period", "Check the weekly budget after a trip", "Revisa el presupuesto de la semana"),
            ("shared", "Send a copy or share a live list", "Envía una copia o comparte la lista en vivo"),
        )),
        ("plan", (
            ("free", "Free · Save a dinner and shop offline", "Gratis · Guarda una cena y compra sin señal"),
            ("household", "Household · Adjust a shared week", "Hogar · Ajusta el menú en familia"),
        )),
    )),
)


def task_index(locale):
    columns = []
    for task, titles, sections in TASKS:
        groups = []
        for kind, rows in sections:
            heading = escape(local(locale, *KINDS[kind]))
            links = "".join(
                f'<li data-keywords="{escape(label(key, locale))}"><a href="{route(key, locale)}" id="task-{key}">'
                f'<span>{escape(local(locale, en, es))}</span> <span aria-hidden="true">→</span></a></li>'
                for key, en, es in rows
            )
            groups.append(f'<div class="fl-kind"><h3>{heading}</h3><ul>{links}</ul></div>')
        columns.append(
            f'<section class="fl-task" id="tasks-{task}" aria-labelledby="tasks-{task}-title">'
            f'<h2 id="tasks-{task}-title">{escape(local(locale, *titles))}</h2>{"".join(groups)}</section>'
        )
    return f'<div class="fl-directory">{"".join(columns)}</div>'


def metadata(locale):
    return (
        local(locale, "Free grocery tools, iPhone guides and plans", "Herramientas gratis para el súper, guías para iPhone y planes"),
        local(locale, "Plan dinner, print a grocery list or compare prices in your browser. Search iPhone features and see what’s included in Free and Household.",
              "Planea la cena, imprime tu lista del súper o compara precios en el navegador. Busca funciones para iPhone y compara el plan gratis con el plan Hogar."),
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


def screen_preview(group_id, locale):
    if group_id not in SCREENS:
        return ""
    stem, labels, descriptions = SCREENS[group_id]
    label = escape(local(locale, *labels))
    alt = escape(local(locale, *descriptions))
    sizes = "(max-width: 680px) min(82vw, 320px), (max-width: 1080px) 28vw, 320px"
    sources = screen_sources(locale, stem, sizes, widths=(360, 640))
    zoom = f"/assets/screens/{locale}/{stem}-1000.webp"
    return f'''<a class="fl-screen fl-screen-{group_id}" data-zoom data-zoom-alt="{alt}" href="{zoom}" aria-label="{label}">
<span class="fl-screen-crop"><img {sources} alt="{alt}" width="1000" height="2172" loading="lazy" decoding="async"></span>
<span class="fl-screen-label">{label} <span aria-hidden="true">↗</span></span></a>'''


def feature_group(group, locale):
    group_id = group["id"]
    cards = []
    for position, item in enumerate(group["items"]):
        if "example" in item:
            stem = item["example"]
            page, _, body, _ = EXAMPLES[stem]
            item = {**item, "id": stem, "copy": body,
                    "access": "shared_trip" if page == "household" else "free",
                    "guide": (page, "See the iPhone example", "Ver el ejemplo en el iPhone"),
                    "fragment": "#" + stem}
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
    back = local(locale, "Back to the directory", "Volver al directorio")
    return f'''<section class="fl-group" id="{group_id}" aria-labelledby="heading-{group_id}" data-topic="{escape(local(locale, *group["nav"]))}">
<div class="fl-group-intro"><span class="fl-location">{escape(local(locale, *group["location"]))}</span><h2 id="heading-{group_id}">{escape(local(locale, *group["title"]))}</h2>
<p>{escape(local(locale, *group["intro"]))}</p>{feature_links(group, locale)}{screen_preview(group_id, locale)}</div>
<div class="fl-group-list">{"".join(cards)}<a class="fl-back" href="#topics">{back} <span aria-hidden="true">↑</span></a></div></section>'''


def render(locale):
    def t(en, es):
        return local(locale, en, es)

    web_label = t(*KINDS["web"])
    topics = [(group["id"], local(locale, *group["nav"])) for group in GROUPS]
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
    return f'''<article class="fl-page wrap">
<nav class="fl-crumb" aria-label="{t("Breadcrumb", "Ruta de navegación")}"><a href="{route("home", locale)}">{t("Home", "Inicio")}</a> <span aria-hidden="true">/</span> {t("Tools and guides", "Herramientas y guías")}</nav>
<header class="fl-intro" id="topics">
<div><h1>{t("Tools and <em>guides</em>", "Herramientas y <em>guías</em>")}</h1>
<p>{t("Try a free browser tool, preview the iPhone app or compare plans.", "Prueba una herramienta web gratis, conoce la app para iPhone o compara planes.")}</p></div>
<form class="fl-search" role="search" aria-labelledby="fl-search-label" hidden>
<label id="fl-search-label" for="fl-search-input">{t("Search tools and features", "Busca herramientas y funciones")}</label>
<div class="fl-search-row"><input id="fl-search-input" type="search" enterkeyhint="search" autocomplete="off" placeholder="{t("Receipt or aisle", "Ticket o pasillo")}">
<button type="button" data-clear disabled>{t("Clear", "Borrar")}</button></div>
<p class="fl-count" role="status" aria-atomic="true"
 data-all="{t("{tasks} tools, guides and plans · {total} iPhone features", "{tasks} herramientas, guías y planes · {total} funciones para iPhone")}"
 data-one="{t("1 result", "1 resultado")}"
 data-some="{t("{n} results", "{n} resultados")}"
 data-none="{t("No matching results. Try a food, a task or a shorter word.", "No se encontraron resultados. Prueba con un alimento, una tarea o una palabra más corta.")}"></p>
<a class="fl-matches" data-matches hidden><span data-result-title></span><span aria-hidden="true">↓</span></a></form>
</header>
<nav class="fl-quick" id="web-tools" aria-labelledby="fl-example-title"><h2 id="fl-example-title"><span id="fl-web-title">{web_label}</span></h2><ul>{example_links}</ul></nav>
<nav class="fl-jumps" aria-label="{t("Browse by task", "Por tarea")}">
<a href="#tasks-cook">{t("Cook", "Cocinar")} ↓</a><a href="#tasks-shop">{t("Shop", "Comprar")} ↓</a>
<a href="#tasks-plan">{t("Plan together", "Planear en familia")} ↓</a><a href="#iphone-features">{t("iPhone features", "Funciones para iPhone")} ↓</a></nav>
{task_index(locale)}
<nav class="fl-topic-nav" id="iphone-features" aria-labelledby="fl-menu-title">
<h2 id="fl-menu-title">{t("iPhone features by topic", "Funciones para iPhone por tema")}</h2><ul>{topic_links}</ul>
<a class="fl-back" href="#web-tools">{web_label} <span aria-hidden="true">↑</span></a></nav>
{"".join(feature_group(group, locale) for group in GROUPS)}
</article>
<script src="/assets/feature-library.js" defer></script>'''
