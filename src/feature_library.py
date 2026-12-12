"""Task-based directory for the native iPhone preview and companion web tools."""

import json
import re
import unicodedata
from html import escape
from pathlib import Path

from feature_chapters import CHAPTERS, SECTIONS
from shopper_examples import EXAMPLES, zoom_note
from responsive_media import screen_sources
from routes import WEB_TOOLS, help_url, label, local, route


ACCESS_LABELS = {
    "free": ("Free in the U.S. and Mexico", "Gratis en México y EE. UU."),
    "private": ("Private on one iPhone · U.S. and Mexico at launch", "Uso privado en un iPhone · México y EE. UU. desde el lanzamiento"),
    "private_and_shared": ("Private use and U.S. Household options", "Uso privado y opciones del plan Hogar de EE. UU."),
    "pilot": ("Limited U.S. Household pilot", "Prueba limitada de Hogar en EE. UU."),
    "shared_trip": ("U.S. Household · participating shared trips", "Plan Hogar de EE. UU. · compras compartidas con esta opción"),
    "payer": ("U.S. Household purchaser", "Quien paga el plan Hogar en EE. UU."),
    "household": ("U.S. Household planning seat", "Lugar para planear en Hogar de EE. UU."),
    "connected": ("Participating U.S. household trips", "Compras de hogares de EE. UU. con esta opción"),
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
    "settings": (
        "build14-packs",
        ("See a price in U.S. dollars", "Ver un precio en pesos mexicanos"),
        ("The iPhone compares eggs in U.S. dollars. A dozen costs $3.50 in this example.",
         "El iPhone compara tortillas en pesos mexicanos. El paquete grande cuesta 32 pesos en este ejemplo."),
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
            ("pantry", "Edit my pantry inventory", "Editar mi despensa"),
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
    ("plan", ("Budget and sharing", "Presupuesto y compras compartidas"), (
        ("guide", (
            ("pricebook", "Look up a saved grocery price", "Consulta un precio guardado"),
            ("period", "Check the weekly budget after a trip", "Revisa el presupuesto de la semana"),
            ("shared", "Send a copy or share a live list", "Envía una copia o comparte la lista en vivo"),
        )),
        ("plan", (
            ("free", "Free · Save a dinner and shop offline", "Gratis · Guarda una cena y compra sin señal"),
            ("household", "U.S. Household · Plan a week together", "Hogar en EE. UU. · Planeen el menú semanal"),
        )),
    )),
)


TOOL_SHELVES = (
    ("pear", "stock", ("Pantry & list", "Despensa y lista"), ("Pantry", "Despensa"), (
        ("pantry", "See what’s left after setting food aside.", "Aparta comida y ve cuánto te queda."),
        ("restock", "Count the packs you still need to buy.", "Calcula cuántos paquetes te faltan."),
        ("list", "Shop by aisle and check things off.", "Ordena tu lista de compras por pasillo."),
    )),
    ("plum", "cook", ("What to cook", "Qué cocinar"), ("Cooking", "Cocina"), (
        ("meals", "Use what you have. See what’s missing.", "Elige lo que tienes y ve qué te falta."),
        ("scaler", "Turn a recipe for two into dinner for four.", "Pasa de dos porciones a cuatro."),
        ("recipes", "Cook dinner with just three ingredients.", "Prepara la cena con tres ingredientes."),
    )),
    ("apricot", "math", ("Grocery costs", "Gastos del súper"), ("Costs", "Gastos"), (
        ("calculator", "Check the unit price and the total at checkout.", "Compara el precio por unidad y el total en caja."),
        ("estimate", "See what’s left in your grocery budget.", "Revisa cuánto te queda del presupuesto."),
        ("secondstore", "Count the extra time and travel costs.", "Incluye el tiempo y el costo del traslado."),
    )),
)


def tool_directory(locale):
    destinations = {key: (route(key, locale) + fragment, local(locale, en, es))
                    for key, fragment, en, es in WEB_TOOLS}
    groups, shortcuts = [], []
    for tone, pear, names, short, tools in TOOL_SHELVES:
        rows = []
        for key, en, es in tools:
            href, title = destinations[key]
            description = escape(local(locale, en, es))
            rows.append(
                f'<li><a href="{href}" aria-describedby="tool-hint-{key}">{escape(title)} '
                f'<span aria-hidden="true">→</span></a><p id="tool-hint-{key}">{description}</p></li>'
            )
        shortcuts.append(f'<a href="#tools-{pear}">{local(locale, *short)} <span aria-hidden="true">↓</span></a>')
        groups.append(
            f'<section class="fl-tool-shelf fl-{tone}"><h3 id="tools-{pear}" tabindex="-1">'
            f'{escape(local(locale, *names))}<img alt="" width="480" height="480" loading="lazy" '
            f'src="/assets/tool-pear-{pear}.webp"></h3><ul>{"".join(rows)}</ul></section>'
        )
    title = local(locale, *KINDS["web"])
    intro = local(locale, "Pick a task. All nine tools work in your browser without an account.",
                  "Elige una tarea. Las nueve herramientas funcionan en tu navegador sin crear una cuenta.")
    return (f'<div class="fl-tool-directory" id="fl-example-title">'
            f'<h2 id="web-tools" tabindex="-1"><span id="fl-web-title">{title}</span></h2>'
            f'<p>{intro}</p><div class="fl-tool-skips">{"".join(shortcuts)}</div>'
            f'<nav class="fl-quick fl-tool-shelves" aria-labelledby="web-tools">{"".join(groups)}</nav></div>')


def search_words(*fields):
    # Both localized pages use the same compact vocabulary and stable row IDs.
    text = unicodedata.normalize("NFKD", " ".join(word for field in fields for word in field).casefold())
    words = re.findall(r"[^\W_]+", "".join(char for char in text if not unicodedata.combining(char)))
    return escape(" ".join(sorted(set(words))))


# When a search resolves a specific job, the directory can link straight to it.
# The unfiltered index keeps its canonical destinations.
SEARCH_ACTIONS = {
    "batch": ("prep", "batch", "#prep-shopping", "Build a meal prep shopping list · Worked example", "Arma una lista del súper para la semana · Ejemplo"),
    "period": ("weeklyBudget", "period", "#budget-choices", "See what’s left for groceries this week · Example", "Revisa cuánto queda para el súper esta semana · Ejemplo"),
    "receipt": ("receipt", "receipt", "#example", "Keep a delivery fee on the receipt and out of the pantry", "Deja el costo del envío en el ticket sin agregarlo a tu despensa"),
    "scaler": ("scale", "scaler", "#card-servings", "Scale a recipe · Free web tool", "Ajusta las porciones · Herramienta web gratis"),
    "recipes": ("sample", "recipes", "#recipe-card", "Make tomato eggs for two · Free recipe", "Prepara huevos con jitomate para dos · Receta gratis"),
    "pickup": ("shortage", "pickup", "#unpack-order", "Check a short order · Try the example", "Revisa un pedido incompleto · Prueba el ejemplo"),
    "restock": ("restock", "restock", "#restock-checklist", "Make a pantry restock list · Free web tool", "Calcula qué reponer en la despensa · Herramienta web gratis"),
    "estimate": ("estimate", "estimate", "#trip-estimator", "Estimate one grocery trip · Free web tool", "Calcula el gasto de una compra · Herramienta web gratis"),
    "shopping": ("offline", "shopping", "#aisle-title", "Shop offline with a private iPhone list", "Usa tu lista privada en el iPhone sin internet"),
    "list": ("print", "list", "#worksheet", "Write, save or print a grocery list · Free web tool", "Haz, guarda o imprime tu lista del súper · Herramienta web gratis"),
    "secondstore": ("stores", "secondstore", "", "Compare one stop with two · Free web tool", "Compara una tienda con dos · Herramienta web gratis"),
    "pantry": ("inventory", "pantry", "#worksheet", "Edit my pantry inventory · Free web tool", "Editar mi despensa · Herramienta web gratis"),
    "meals": ("dinner", "meals", "#ingredient-dinners", "Find dinner by ingredient · Free web tool", "Busca qué cenar por ingrediente · Herramienta web gratis"),
    "calculator": ("packs", "calculator", "", "Compare unit prices and checkout costs · Free web tool", "Compara el precio por unidad y el total · Herramienta web gratis"),
    "free": ("plans", "free", "#compare-plans", "Compare Free and Household plans", "Compara el plan gratis y el plan Hogar"),
    "pricebook": ("priceHistory", "pricebook", "#pb-paid", "Find a past price in your receipt history", "Busca lo que pagaste en tu historial de tickets"),
    "household": ("restore", "household", "#hh-restore", "Restore a Household purchase", "Restaura una compra del plan Hogar"),
    "shared": ("shared", "shared", "#web-copy", "Copy what’s left for free or see a live U.S. Household list", "Copia gratis lo que falta o ve la lista en vivo de Hogar de EE. UU."),
}


def search_action(key, locale):
    if key not in SEARCH_ACTIONS:
        return ""
    action, page, fragment, en, es = SEARCH_ACTIONS[key]
    browser = ""
    if key == "list":
        lang = local(locale, "en", "es")
        text = local(locale, "Find or move a browser list", "Busca o pasa tu lista del navegador")
        browser = f' data-browser-help="https://help.roominthecart.com/support?lang={lang}#browser-{lang}" data-browser-title="{text}" data-record-help="https://help.roominthecart.com/support?lang={lang}#recovery-{lang}"'
    return (f'{browser} data-action="{action}" data-action-url="{route(page, locale)}{fragment}"'
            f' data-action-title="{escape(local(locale, en, es))}"')


def task_index(locale):
    columns = []
    for task, titles, sections in TASKS:
        groups = []
        for kind, rows in sections:
            heading = escape(local(locale, *KINDS[kind]))
            links = "".join(
                f'<li{search_action(key, locale)} data-index="{search_words(titles, KINDS[kind], (en, es), (label(key, "en-US"), label(key, "es-MX")))}"><a href="{route(key, locale)}" id="task-{key}">'
                f'<span>{escape(local(locale, en, es))}</span> <span aria-hidden="true">→</span></a></li>'
                for key, en, es in rows
            )
            groups.append(f'<div class="fl-kind"><h3>{heading}</h3><ul>{links}</ul></div>')
        columns.append(
            f'<section class="fl-task" id="tasks-{task}" aria-labelledby="tasks-{task}-title">'
            f'<h2 id="tasks-{task}-title" tabindex="-1">{escape(local(locale, *titles))}</h2>{"".join(groups)}</section>'
        )
    return f'<div class="fl-directory">{"".join(columns)}</div>'


def metadata(locale):
    return (
        local(locale, "iPhone features and free grocery tools", "Funciones para iPhone y herramientas gratis para el súper"),
        local(locale, "Find an iPhone feature or a free web tool. Search for a task, from scanning a grocery receipt to planning dinner, and see which plan includes it.",
              "Busca lo que quieres hacer, desde escanear un ticket hasta planear la cena. Ve qué puedes probar gratis aquí y qué incluye cada plan para iPhone."),
    )


def feature_links(group, locale):
    links = [
        (route(key, locale), local(locale, en, es))
        for key, en, es in group["links"]
    ]
    if group["id"] == "recipes":
        links.append((route("library", locale) + "#recipe-review",
                      local(locale, "See how to save a family recipe", "Ve cómo guardar una receta de familia")))
    if group["id"] == "records":
        links.append((
            route("receipt", locale) + "#receipt-interruption",
            local(locale, "Find yesterday’s receipt or draft on iPhone",
                  "Encuentra el ticket o borrador de ayer en el iPhone"),
        ))
    if group["id"] == "shopping":
        links.append((
            route("shared", locale) + "#request",
            local(locale, "Ask someone to pick up groceries · U.S. Household",
                  "Pide que te compren algo · Hogar en EE. UU."),
        ))
    if group["id"] == "household":
        links.append((
            local(locale, "https://help.roominthecart.com/support?lang=en#household-en", "https://help.roominthecart.com/support?lang=es#household-es"),
            local(locale, "Membership and billing support", "Ayuda con la membresía y los cobros"),
        ))
    return "".join(
        f'<a class="fl-guide-link" href="{escape(url)}">{escape(label)}&nbsp;<span aria-hidden="true">→</span></a>'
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
<span class="fl-screen-label">{label}&nbsp;<span aria-hidden="true">↗</span></span></a>'''


# Some catalog rows describe a private action and others span both plans. Only
# use an entitlement label when the underlying feature or example specifies it.
GROUP_GUIDES = {
    "pantry": ("food", "See the iPhone pantry guide", "Ver la guía de despensa para iPhone"),
    "shopping": ("shopping", "See the iPhone shopping guide", "Ver la guía de compras para iPhone"),
    "recipes": ("library", "Open the iPhone recipe guide", "Ver la guía del recetario para iPhone"),
    "cooking": ("library", "Follow a recipe on iPhone", "Sigue una receta en el iPhone"),
    "pickup": ("pickup", "Review a pickup order", "Revisa un pedido del súper"),
    "household": ("household", "See how Household planning works", "Ve cómo se planea con el plan Hogar"),
}

# Deep links for features with an illustrated step or a dedicated Help topic.
ACTION_GUIDES = {
    "printed-package-date": ("food", "#package-date", "Check a package date on iPhone", "Revisa una fecha del envase en el iPhone"),
    "check-a-food-date": ("food", "#package-date", "See the package and reminder example", "Consulta el ejemplo de la fecha y el recordatorio"),
    "talk-or-type": ("food", "#talk-or-type", "Review the tortillas you used", "Revisa las tortillas que usaste"),
    "finish-receipt-draft": ("help", "receipt-draft", "Resume a receipt draft", "Retoma un ticket pendiente"),
    "recover-records": ("help", "recovery", "Recover records on another iPhone", "Recupera tus registros en otro iPhone"),
    "lost-device": ("help", "recovery", "See how recovery works", "Consulta cómo recuperar tus registros"),
    "plan-privately": ("free", "", "Explore the Free plan", "Conoce el plan gratis"),
    "assign-planners": ("household", "#hh-seats", "See who can use a planning seat", "Consulta quién puede ocupar un lugar"),
}


def action_link(item, group_id, locale):
    if "guide" in item:
        key, en, es = item["guide"]
        fragment = item.get("fragment", "")
    elif item["id"] in ACTION_GUIDES:
        key, fragment, en, es = ACTION_GUIDES[item["id"]]
    else:
        key, en, es = GROUP_GUIDES.get(group_id, ("help", "Open iPhone Help", "Abrir la ayuda para iPhone"))
        fragment = ""
    if key == "help":
        lang = local(locale, "en", "es")
        anchor = f"{fragment}-{lang}" if fragment else lang
        url = f"https://help.roominthecart.com/support?lang={lang}#{anchor}"
    else:
        url = route(key, locale) + fragment
    return f'<a class="fl-card-link" href="{escape(url)}">{escape(local(locale, en, es))} <span aria-hidden="true">→</span></a>'


# Only load chapter art when visitors reach the example. Factual detail
# comes from the original localized iPhone screen inside the zoom link.
CHAPTER_ART = {
    "pantry": "guide-pantry-480.webp",
    "recipes": ("feature-rice-480.avif", "feature-quesadilla.avif"),
    "shopping": "feature-groceries.avif",
    "cooking": "feature-tacos-480.avif",
    "pickup": "guide-receipt-480.webp",
    "records": "feature-spinach.avif",
}


def still(group_id, locale, markup):
    art = CHAPTER_ART.get(group_id)
    if not art:
        return markup
    if isinstance(art, tuple):
        art = local(locale, *art)
    return (f'<div class="fl-still"><img class="fl-scene" src="/assets/{art}" alt="" '
            f'loading="lazy" decoding="async">{markup}</div>')


def missing_ingredient(locale):
    def t(en, es):
        return escape(local(locale, en, es))

    base = f"/assets/screens/{locale}/shopping-"
    title = t("From dinner to your list", "De la cena a tu lista")
    intro = t("For these rice bowls, you only need corn. Check the amount before you add it.",
              "Solo te falta el queso para las quesadillas. Revisa la cantidad antes de agregarlo.")
    steps = (
        ("review", t("Check ¼ cup of corn", "Revisa la ½ taza de queso"),
         t("Grocery review for two rice bowls. Only ¼ cup of corn is selected.",
           "Revisar compras para dos porciones de quesadillas. Solo se seleccionó ½ taza de queso rallado.")),
        ("confirm", t("See what you added", "Ve lo que agregaste"),
         t("The shopping list now has ¼ cup of corn. You can undo this change.",
           "Se agregó ½ taza de queso rallado a la lista. Puedes deshacer el cambio.")),
    )
    links = []
    for stem, label, alt in steps:
        image = base + stem
        zoom = t("Enlarge", "Ampliar")
        links.append(f'''<a href="{image}-1000.webp" data-zoom data-zoom-alt="{alt}" aria-label="{label} · {zoom}">
<img src="{image}-360.webp" srcset="{image}-360.webp 360w, {image}-720.webp 720w" sizes="(max-width: 410px) 33vw, 160px" width="360" height="{local(locale, 782, 783)}" loading="lazy" decoding="async" alt="{alt}">
<span>{label}&nbsp;<span aria-hidden="true">↗</span></span></a>''')
    return f'''<figure class="fl-review-pair"><figcaption><strong>{title}</strong>{intro}</figcaption>
<div>{"".join(links)}</div></figure>'''


def feature_group(group, locale):
    group_id = group["id"]
    cards = {}
    for position, item in enumerate(group["items"]):
        if "example" in item:
            stem = item["example"]
            page, _, body, _ = EXAMPLES[stem]
            item = {**item, "id": stem, "copy": body,
                    "access": "shared_trip" if page == "household" else "free",
                    "guide": (page, "See the iPhone example", "Ver el ejemplo en el iPhone"),
                    "fragment": "#" + stem}
        access = ACCESS_LABELS[item.get("access", "private")]
        keywords = item.get("keywords", [])
        vocabulary = search_words(group["nav"], item["title"], item["copy"], keywords, access, item.get("guide", [])[1:])
        expanded = ' open' if position == 0 or (group_id in ("pantry", "household") and position == 1) else ''
        # Show restricted or mixed access on the closed row. Keep private task
        # lists compact and show their scope with the description when opened.
        restricted = item.get("access", "private") not in ("private", "free")
        scope = f'<span class="fl-access">{escape(local(locale, *access))}</span>'
        summary_scope = scope if restricted else ""
        body_scope = "" if restricted else scope
        cards[item["id"]] = f'''<details class="fl-feature" id="{item["id"]}" data-index="{vocabulary}" data-keywords="{search_words(keywords)}"{expanded}>
<summary id="feature-{group_id}-{position + 1}"><h3>{escape(local(locale, *item["title"]))}</h3>{summary_scope}</summary>
<p>{escape(local(locale, *item["copy"]))}{body_scope}</p>
{action_link(item, group_id, locale)}</details>'''
    shelves = []
    placed = []
    for en, es, members in SECTIONS[group_id]:
        ids = members.split()
        placed.extend(ids)
        list_example = screen_preview("shopping", locale) if group_id == "shopping" and "enter-list" in ids else ""
        if group_id == "recipes" and "covered-ingredients" in ids:
            list_example = missing_ingredient(locale)
        shelves.append(f'''<div class="fl-division" role="group" aria-label="{escape(local(locale, en, es))}">
<p class="fl-division-title">{escape(local(locale, en, es))}</p>{"".join(cards[key] for key in ids)}{list_example}</div>''')
    if sorted(placed) != sorted(cards):
        raise ValueError(f"Check directory assignments for {group_id}")
    back = local(locale, "Browse other topics", "Ver otros temas")
    top_link = local(locale, "All topics", "Todos los temas")
    # Give each topic one illustrated outcome before its task list.
    example = chapter_example(group_id, locale) or still(group_id, locale, screen_preview(group_id, locale))
    return f'''<section class="fl-group fl-{CHAPTERS[group_id].tone}" id="{group_id}" tabindex="-1" aria-labelledby="heading-{group_id}">
<div class="fl-group-intro"><a class="fl-back fl-chapter-top" data-topic-reset href="#fl-featured-title"><span aria-hidden="true">←</span> {top_link}</a><span class="fl-location"><span aria-hidden="true">{list(CHAPTERS).index(group_id)+1:02} / </span>{escape(local(locale, *group["location"]))}<span> · {len(cards)} {local(locale, "tasks", "tareas")}</span></span><h2 id="heading-{group_id}" tabindex="-1">{escape(local(locale, *group["title"]))}</h2>
<p>{escape(local(locale, *group["intro"]))}</p>{example}{feature_links(group, locale)}</div>
<div class="fl-group-list">{"".join(shelves)}<a class="fl-back" data-topic-reset href="#fl-featured-title">{back} <span aria-hidden="true">↑</span></a></div></section>'''


# Pair the specific outcome with its actual localized iPhone capture.
EXAMPLE_SCREENS = {
    "shopping": ("08-beans-partial", "08-beans-partial-guide-detail", 1122, (335, 377),
                 ("Two in the cart. One still to find.", "Dos en el carrito. Falta una."),
                 ("Two of three cans of black beans are picked. One stays on the list.", "Ya llevas dos de las tres latas de frijoles negros. Una sigue en la lista.")),
    "cooking": ("pantry-use-review", "pantry-use-review-detail-560", 560, (587, 587),
                ("Dinner’s done. What did you use?", "Ya cenaste. ¿Qué usaste?"),
                ("Review the amount of food used before changing the pantry count.", "Revisa la cantidad que usaste antes de cambiar lo que queda en la despensa.")),
    "pickup": ("receipt-line-review", "receipt-line-review-detail", 1110, (1140, 1140),
               ("Only put away what came home.", "Guarda solo lo que llegó."),
               ("The iPhone shows a receipt line for review before it goes into the pantry.", "El iPhone muestra un renglón del ticket para revisarlo antes de agregar comida a la despensa.")),
    "records": ("spinach-history", "spinach-history-detail", 720, (480, 480),
                ("What happened to the spinach?", "¿Qué pasó con las espinacas?"),
                ("The saved record shows when spinach was discarded and how much.", "El registro muestra cuándo se desecharon las espinacas y qué cantidad.")),
    "household": ("oats-substitute", "oats-substitute-detail", 720, (480, 480),
                  ("Out of oats? Check the backup.", "¿Se acabó la avena? Revisa la alternativa."),
                  ("An adult approves a named substitute on a participating U.S. Household trip.", "Una persona adulta acepta un sustituto específico en una compra compartida del plan Hogar de EE. UU. que admite esta opción.")),
}


def chapter_example(group_id, locale):
    if group_id not in EXAMPLE_SCREENS:
        return ""
    original, crop, width, heights, title, meaning = EXAMPLE_SCREENS[group_id]
    base = f"/assets/screens/{locale}/"
    caption = escape(local(locale, *meaning))
    zoom = local(locale, "Enlarge iPhone screen", "Ampliar pantalla del iPhone")
    shot = f'''<a href="{base}{original}.webp" data-zoom{zoom_note(original, locale)} data-zoom-alt="{caption}" aria-label="{zoom} · {escape(local(locale, *title))}">
<img src="{base}{crop}.webp" width="{width}" height="{local(locale, *heights)}" loading="lazy" decoding="async" alt="{caption}">
<span aria-hidden="true">↗</span></a>'''
    return (f'<figure class="fl-case"><figcaption><strong>{escape(local(locale, *title))}</strong> {caption}</figcaption>'
            f'{still(group_id, locale, shot)}</figure>')


# Every scene is a separate example from the localized iPhone build. Keep the
# rendered first example useful and zoomable without the interactive switcher.
def showcase(locale):
    def t(en, es):
        return escape(local(locale, en, es))

    base = f"/assets/screens/{locale}/"
    examples = (
        ("detective", "01-pantry", "320", "", "food", "#count-one-shelf",
         t("Count a shelf", "Contar una repisa"),
         t("The cupboard has two units of black beans, three limes and eight tortillas.",
           "En la alacena hay dos unidades de frijoles negros, tres limones y ocho tortillas.")),
        ("dinner", "build14-dinners", "360", "-1000", "food", "#pantry-dinner",
         t("Find a dinner", "Elegir la cena"), t(*SCREENS["recipes"][2])),
        ("shop", "08-beans-partial", "320", "", "shopping", "#shopping-count",
         t("Track what’s left", "Ver qué falta"),
         t("Two cans of black beans are in the cart. You still need one more.",
           "Ya llevas dos latas de frijoles negros. Falta una.")),
    )
    scenes = []
    for i, (pear, image, width, suffix, route_key, anchor, label_text, description) in enumerate(examples):
        initial = i == 0
        wide = "640" if width == "360" else "560"
        zoom = t("Enlarge the iPhone screen", "Ampliar la pantalla del iPhone")
        dest = route(route_key, locale) + anchor
        visibility = "" if initial else " hidden"
        loading = 'fetchpriority="high"' if initial else 'loading="lazy"'
        scenes.append(f'''<div data-sample="{pear}"{visibility}>
<div class="fl-art">
<a class="fl-phone{' fl-proof' if initial else ''}" href="{base}{image}{suffix}.webp" data-zoom data-zoom-alt="{description}" aria-label="{zoom} · {label_text}">
<img src="{base}{image}-{width}.webp" srcset="{base}{image}-{width}.webp {width}w, {base}{image}-{wide}.webp {wide}w" sizes="(max-width: 600px) 32vw, 192px" width="{width}" height="{round(int(width)*2.175)}" alt="{description}" {loading}>
<span aria-hidden="true">↗</span></a>
<img class="fl-pear-friend" src="/assets/feature-pear-{pear}.webp" width="520" height="520" alt="" {loading}>
</div><a class="fl-lesson" href="{dest}">{label_text} <span aria-hidden="true">→</span></a></div>''')
    return f'''<figure class="fl-evidence" aria-label="{t('Examples on iPhone', 'Ejemplos en el iPhone')}">
<div class="fl-samples" aria-live="polite" aria-atomic="true">{"".join(scenes)}</div>
<figcaption class="fl-steps" hidden>
<button type="button" aria-label="{t('Previous example', 'Ejemplo anterior')}" data-step="-1">←</button>
<span aria-hidden="true"><b>1</b> / {len(examples)}</span>
<button type="button" aria-label="{t('Next example', 'Siguiente ejemplo')}" data-step="1">→</button>
</figcaption></figure>'''



def render(locale):
    def t(en, es):
        return local(locale, en, es)

    groups = {group["id"]: group for group in GROUPS}
    if groups.keys() != CHAPTERS.keys():
        raise ValueError("Every iPhone chapter needs a place in the topic index")
    # The no-query count also reserves the right number of lines while search starts.
    all_label = t("{total} iPhone tasks · {tasks} tools, guides and plans",
                  "{total} tareas para iPhone · {tasks} herramientas, guías y planes")
    counts = all_label.format(total=sum(len(group['items']) for group in GROUPS),
                              tasks=sum(len(rows) for _, _, sections in TASKS for _, rows in sections))
    def topic_link(key, chapter):
        title = t(*chapter.title)
        group = groups[key]
        location = t(*group["location"])
        hint = t(*chapter.hint)
        if location != title:
            hint = f"{location}. {hint}"
        # Keep the name identical to the visible title and count for voice
        # access. The iPhone destination and hint are extra context.
        return (
            f'<li class="fl-{chapter.tone}"><a href="#{key}" data-topic-filter="{key}" '
            f'aria-describedby="fl-topic-hint-{key}">'
            f'<img src="/assets/{chapter.image}" alt="" width="72" height="72" loading="lazy" decoding="async">'
            f'<strong>{escape(title)}</strong> '
            f'<span class="fl-topic-count">{len(group["items"])} {t("tasks", "tareas")}</span></a>'
            f'<span id="fl-topic-hint-{key}" hidden>{escape(hint)}</span></li>'
        )

    topic_links = "".join(topic_link(key, chapter) for key, chapter in CHAPTERS.items())
    plan_summary = t("Free is for one iPhone in the U.S. or Mexico. Household is planned at <b>USD 49.99 a year</b>, sold only in the U.S. App Store. An invited adult in Mexico can use one of the two planning spots.",
                     "El plan gratis es para un iPhone en México o EE. UU. El precio previsto de Hogar es de <b>USD 49.99 al año</b>. Al lanzamiento, la compra solo está disponible en EE. UU. Un adulto invitado en México puede ocupar uno de los dos lugares para planear.")
    return f'''<article class="fl-page wrap">
<nav class="fl-crumb" aria-label="{t("Breadcrumb", "Ruta de navegación")}"><a href="{route("home", locale)}">{t("Home", "Inicio")}</a> <span aria-hidden="true">/</span> <span aria-current="page">{t("Features", "Funciones")}</span></nav>
<header class="fl-hero" id="topics">
<div class="fl-copy"><p class="fl-directory-kicker">{t("iPhone features · Preview", "Funciones para iPhone · Vista previa")}</p>
<h1 id="iphone-features" tabindex="-1">{t("What’s next on <em>your list?</em>", "¿Qué sigue en <em>tu lista?</em>")}</h1>
<p class="fl-deck">{t("Plan a meal, check a price or see what’s left in your fridge.", "Planea la cena, compara precios o revisa qué queda en el refri.")}</p></div>

<p class="fl-search-wait" role="status">{t("Opening search…", "Abriendo la búsqueda…")}</p>
<form class="fl-search" role="search" aria-labelledby="fl-search-label" hidden>
<label id="fl-search-label" for="fl-search-input">{t("Search tools and features", "Buscar herramientas y funciones")}</label>
<div class="fl-search-row"><input id="fl-search-input" type="search" enterkeyhint="search" autocomplete="off" placeholder="{t("Try dates or sharing", "Prueba fechas o compartir")}">
<button type="submit" aria-label="{t("Go to search results", "Ir a los resultados")}"><span aria-hidden="true">→</span></button></div>
<button type="button" class="fl-scope" data-search-scope aria-pressed="false" hidden data-only="{t("Search only", "Buscar solo en")}" data-remove="{t("Remove filter", "Quitar filtro")}"></button>
<div class="fl-feedback">
<p class="fl-count" role="status" aria-atomic="true"
 data-all="{all_label}"
 data-one="{t("1 result", "1 resultado")}" data-some="{t("{n} results", "{n} resultados")}"
 data-none="{t("No matching results. Try fewer words or choose a link below.", "No se encontraron resultados. Prueba con menos palabras o elige un enlace.")}">{counts}</p>
<button type="button" data-clear disabled>{t("Clear", "Borrar")}</button></div>
<div class="fl-empty-links" data-no-results-links hidden>
<a href="#web-tools">{t("Browse free tools", "Ver herramientas gratis")}</a>
<a href="{route("free",locale)}#compare-plans">{t("Compare plans", "Comparar planes")}</a>
<a href="{route("meals", locale)}#ingredient-dinners">{t("Find dinner by ingredient", "Busca qué cenar por ingrediente")}</a>
<a href="{help_url("support", locale)}">{t("Search iPhone Help", "Busca en Ayuda para iPhone")}</a></div>
<p class="fl-plan-answer" data-plan-answer hidden>{plan_summary}</p>
<div class="fl-result-links"><a class="fl-matches" data-matches hidden><span data-result-title></span> <span aria-hidden="true">↓</span></a>
<a class="fl-matches" data-web-match hidden>{t("Try the free web tool", "Probar la herramienta web gratis")} <span aria-hidden="true">→</span></a>
<a class="fl-matches" data-iphone-match hidden data-record-title="{t("Move records to another iPhone", "Pasa tus registros a otro iPhone")}"><span>{t("See how it works on iPhone", "Ver cómo funciona en el iPhone")}</span> <span aria-hidden="true">↓</span></a></div></form>
<nav class="fl-shortcuts" aria-label="{t("Feature shortcuts", "Accesos rápidos a funciones")}">
<div class="fl-start-actions"><a href="#recipes">{t("Dinner ideas", "Cenas")}</a><a href="#shopping">{t("Grocery list", "Lista del súper")}</a><a href="#review-receipt-photo">{t("Receipts", "Tickets")}</a></div>
<div class="fl-start-links"><a href="#fl-featured-title">{t("All 8 topics", "Los 8 temas")} <span aria-hidden="true">↓</span></a>
<a href="#web-tools">{t("Free web tools", "Herramientas gratis")} <span aria-hidden="true">↓</span></a></div></nav>
{showcase(locale)}

</header>
<nav class="fl-topic-nav" aria-labelledby="fl-featured-title">
<div class="fl-index-heading"><h2 id="fl-featured-title" tabindex="-1"><span id="fl-menu-title">{t("Browse by task", "Elige una tarea")}</span></h2>
<a class="fl-topic-search" hidden href="#fl-search-input"><img src="/assets/feature-pear-detective.webp" width="52" height="52" alt="">{t("Search", "Buscar")}</a></div>
<ul><li class="fl-all"><a href="#fl-featured-title" data-topic-filter="">{t("All topics", "Todos los temas")}</a></li>{topic_links}</ul>
<div class="fl-access-guide"><p>{plan_summary}</p>
<a href="{route("free", locale)}#compare-plans">{t("Compare plans", "Comparar planes")} <span aria-hidden="true">→</span></a></div>
</nav>
{"".join(feature_group(groups[key], locale) for key in CHAPTERS)}
<section class="fl-other" aria-labelledby="fl-other-title">{tool_directory(locale)}
<h2 id="fl-other-title" tabindex="-1">{t("Tools and iPhone guides by task", "Herramientas y guías para iPhone por tarea")}</h2>
<nav class="fl-jumps" aria-label="{t("Browse tools and guides by task", "Herramientas y guías por tarea")}">
<a href="#tasks-cook">{t("Cook", "Cocinar")} ↓</a><a href="#tasks-shop">{t("Shop", "Comprar")} ↓</a>
<a href="#tasks-plan">{t("Budget and sharing", "Presupuesto y compras compartidas")} ↓</a><a href="#fl-featured-title">{t("iPhone features", "Funciones para iPhone")} ↓</a></nav>
{task_index(locale)}</section>
</article>
<script type="module" src="/assets/feature-library.js"></script>'''
