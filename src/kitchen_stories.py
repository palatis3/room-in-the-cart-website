"""Editorial openings for the bilingual iPhone guides and browser tools."""
from html import escape
import json
from pathlib import Path

from feature_chapters import CHAPTERS
from responsive_media import screen_sources
from routes import label, local, route


# These are stops in the worked examples. The outer destination is the relevant
# chapter in the directory, whose public anchors are shared across languages.
GUIDE_PATHS = {
    "food": ("pantry", (
        ("spinach-history", "Check what you threw away", "Ver qué se tiró"),
        ("pantry-dinner", "Cook from the pantry", "Cenar con lo que hay"),
        ("freezer-inventory", "Count the freezer", "Revisar el congelador"),
    )),
    "shopping": ("shopping", (
        ("shop-route", "Plan your route", "Ordenar los pasillos"),
        ("pack-title", "Compare packs", "Comparar paquetes"),
        ("paid-title", "Check the receipt", "Revisar el ticket"),
    )),
    "library": ("recipes", (
        ("recipe-sources", "Import a recipe", "Importar una receta"),
        ("serve-time", "Plan when to start", "Calcular a qué hora empezar"),
        ("save-leftovers", "Pack leftovers", "Guardar lo que sobra"),
    )),
    "batch": ("cooking", (
        ("bw-list-title", "Buy the ingredients", "Calcular la compra"),
        ("portion-calendar", "Divide the soup", "Repartir la sopa"),
        ("pollo-deshebrado", "Cook the tinga", "Preparar la tinga"),
    )),
    "pricebook": ("shopping", (
        ("pb-notes", "See the prices", "Ver los precios"),
        ("pb-paid", "Find a past purchase", "Buscar una compra"),
        ("pb-basket-title", "Compare shared prices", "Comparar precios en familia"),
    )),
    "period": ("shopping", (
        ("period-choices-title", "Change Saturday’s plan", "Cambiar el plan del sábado"),
        ("partial-budget", "Check the balance", "Revisar el saldo"),
        ("plan-week", "Start a budget", "Crear un presupuesto"),
    )),
    "shared": ("household", (
        ("copy", "How to text a copy on iPhone", "Cómo mandar una copia desde el iPhone"),
        ("sl-picking-steps", "Split the aisles", "Repartirse los pasillos"),
        ("request", "Review the cereal", "Revisar el cereal"),
    )),
    "pickup": ("pickup", (
        ("unpack-order", "Count the delivery", "Contar lo que llegó"),
        ("competing-offers", "Compare substitutes", "Comparar sustitutos"),
        ("backup-dinner", "Pick a backup dinner", "Cambiar la cena"),
    )),
    "receipt": ("pickup", (
        ("receipt-interruption", "Recover a draft", "Recuperar un borrador"),
        ("workflow-title", "Save the receipt", "Guardar el ticket"),
        ("receipt-again", "Check for duplicates", "Buscar duplicados"),
    )),
}
GUIDES = set(GUIDE_PATHS)
TOOL_FAMILY = {
    "pantry": "stock", "restock": "stock", "list": "stock",
    "meals": "cook", "scaler": "cook", "recipes": "cook",
    "calculator": "costs", "estimate": "costs", "secondstore": "costs",
}
TOOLS = set(TOOL_FAMILY)
PAGES = GUIDES | TOOLS


def evidence(locale, crop, full, size, alt, caption, *, action=None):
    """A legible app detail with the original-language capture one tap away."""
    base = f"/assets/screens/{locale}/"
    width, height = size
    enlarge = action or local(locale, "Enlarge iPhone screen", "Ampliar la pantalla del iPhone")
    return f'''<figure class="ks-evidence"><a data-zoom href="{base}{full}" data-zoom-alt="{escape(alt)}">
<img src="{base}{crop}" width="{width}" height="{height}" alt="{escape(alt)}" decoding="async">
<span>{enlarge} <span aria-hidden="true">↗</span></span></a><figcaption>{escape(caption)}</figcaption></figure>'''


def guide_preview(locale, crop, full, size, alt, caption):
    return evidence(locale, crop, full, size, alt, caption,
                    action=local(locale, "Enlarge screen", "Ampliar captura"))


def guide_photo(stem, alt):
    """Use the original 8:5 framing, including the full 960px variant on dense screens."""
    path = f"/assets/{stem}"
    return f'''<figure class="guide-photo"><img src="{path}-720.webp"
srcset="{path}-480.webp 480w, {path}-720.webp 720w, {path}.webp 960w"
sizes="(max-width: 832px) 90vw, min(43vw, 560px)" width="960" height="600"
loading="lazy" decoding="async" alt="{escape(alt)}"></figure>'''


def guide_detail(locale, stem, alt, caption, action):
    """Localized detail from the same iPhone evidence as the home example."""
    sources = screen_sources(locale, stem + "-detail", "(max-width: 720px) 82vw, min(36vw, 460px)", (360, 720))
    return f'''<figure class="guide-detail"><a data-zoom href="/assets/screens/{locale}/{stem}.webp" data-zoom-alt="{escape(alt)}">
<img {sources} width="720" height="660" loading="lazy" decoding="async" alt="{escape(alt)}">
<span>{escape(action)} <span aria-hidden="true">↗</span></span></a><figcaption>{escape(caption)}</figcaption></figure>'''


def household_launch(locale):
    text = local(locale, "Household is planned for the U.S. only.", "El plan Hogar está previsto solo para EE. UU.")
    return f'<a href="{route("household", locale)}">{text}</a>'


def guide_sections(locale, key):
    sections = GUIDE_PATHS[key][1]
    links = "".join(
        f'<a href="#{target}"><span aria-hidden="true">{number}</span>{local(locale, en, es)}</a>'
        for number, (target, en, es) in enumerate(sections, 1)
    )
    title = local(locale, "In this guide", "En esta guía")
    return f'<nav class="guide-sections" id="guide-sections" aria-label="{title}"><strong>{title}</strong>{links}</nav>'


def guide_end(locale, key):
    group = GUIDE_PATHS[key][0]
    more = local(locale, "More iPhone features", "Más funciones para iPhone")
    chapter = local(locale, *CHAPTERS[group].title)
    return f'''<nav class="guide-end" aria-label="{more}">
<a href="{route("features", locale)}#{group}"><span aria-hidden="true">←</span> {more} · {chapter}</a>
</nav>'''


def intro(locale, key, question, lead, actions, figure, *, access="free", fragment=""):
    access_note = ""
    if access == "shared":
        plan = local(locale,
            "On iPhone, a copy will be free in the U.S. and Mexico at launch. Live lists need an eligible U.S. Household plan, internet and permission for the trip. The planned price is USD 24.99 a year. No launch date yet.",
            "En el iPhone, enviar una copia será gratis en México y EE. UU. En México aún no se pueden contratar planes Hogar. La lista en vivo requiere un plan Hogar de EE. UU., internet y permiso para esa compra. El precio previsto es de USD 24.99 al año. Aún no hay fecha de lanzamiento.")
        availability = local(locale, "Check launch plans", "Consultar el lanzamiento")
        access_note = f'<p class="ks-access sl-availability">{plan} <a href="{route("free",locale)}#iphone-availability">{availability}</a></p>'
    elif access == "free":
        plan = local(locale, "Free · U.S. and Mexico", "Gratis en México y EE. UU.")
        launch = local(locale, "at iPhone launch", "cuando salga la app")
        access_note = f'<p class="ks-access"><a href="{route("free",locale)}#iphone-availability"><span class="se-plan">{plan}</span> · {launch}</a></p>'
    elif key != "pricebook":  # The basket embeds its offer and controls in the opening.
        web = local(locale, "Free example here.", "Ejemplo gratis aquí.")
        app = local(locale, "On iPhone with Household · U.S. only at launch", "En iPhone con Hogar · Al inicio solo en EE. UU.")
        access_note = f'<p class="ks-access">{web} <a href="{route("free",locale)}#compare-plans">{app}</a></p>'
    section_id = f' id="{fragment}" aria-labelledby="{fragment}-title"' if fragment else ""
    heading_id = f' id="{fragment}-title"' if fragment else ""
    return f'''<header class="ks-hero ks-{key}"{section_id}><div class="ks-copy fg-hero-copy">
<nav class="ks-kicker" aria-label="{local(locale, "Breadcrumb", "Ruta de navegación")}">
<a href="{route("features",locale)}"><span aria-hidden="true">←</span> {label("features", locale)}</a>
<span aria-current="page">{escape(label(key, locale))}</span></nav>
<h1{heading_id}>{escape(question)}</h1><p class="ks-lead">{lead}</p>
<div class="ks-actions">{actions}</div>
{access_note}</div>{figure}</header>
{guide_sections(locale, key)}'''


TOOL_CAPTURES = {
    (item["key"], item["locale"]): item
    for item in json.loads(Path(__file__).with_name("webtool-screens.json").read_text(encoding="utf-8"))["captures"]
}


def tool_screen(locale, key):
    return capture_figure(locale, TOOL_CAPTURES[key, locale], "ft-example")


def grocery_screen(locale, key):
    """Real, localized iPhone detail for shopping instructions."""
    source = Path(__file__).with_name("grocery-screens.json")
    captures = json.loads(source.read_text(encoding="utf-8"))["captures"]
    item = next(c for c in captures if c["key"] == key and c["locale"] == locale)
    return capture_figure(locale, item, "grocery-shot")


def capture_figure(locale, capture, css):
    small, large = capture["preview"], capture["large"]
    alt = escape(capture["alt"])
    action = local(locale, "Enlarge iPhone example", "Ampliar ejemplo del iPhone")
    return f'''<figure class="{css}">
<a href="{large['path']}" data-zoom data-zoom-alt="{alt}">
<img src="{small['path']}" width="{small['width']}" height="{small['height']}"
loading="lazy" decoding="async" alt="{alt}">
<span>{action} <span aria-hidden="true">↗</span></span></a>
<figcaption>{escape(capture["caption"])}</figcaption></figure>'''


# The four field guides already show this illustration beside their own steps.
TOOL_FOLLOWUPS = {
    "restock": ("Count one shelf at a time", "Cuenta un estante a la vez"),
    "scaler": ("Planning dinner for a few more?", "¿Vienen más personas a cenar?"),
    "estimate": ("What’s missing from the total?", "¿Qué falta en el total?"),
    "calculator": ("What if you need more eggs?", "¿Y si necesitas más huevos?"),
    "secondstore": ("Include the extra drive", "Incluye la vuelta extra"),
}


def tool_followup(locale, key):
    title = escape(local(locale, *TOOL_FOLLOWUPS[key]))
    preview = local(locale, "iPhone preview", "Avance para iPhone")
    note = local(locale, "The app and browser work separately. Your entries here won’t sync to the app.",
                 "La app y el navegador funcionan por separado. Lo que anotes aquí no se pasa a la app.")
    plans = local(locale, "See iPhone plans", "Ver planes para iPhone")
    return f'''<section class="ft-next wrap" aria-labelledby="ft-next-title"><div>
<p class="ft-label">{preview}</p><h2 id="ft-next-title">{title}</h2><p>{note}</p>
<a class="text-link" href="{route("free",locale)}#compare-plans">{plans} <span aria-hidden="true">→</span></a>
</div>{tool_screen(locale, key)}</section>'''


def tool_intro(locale, heading, lead, actions="", *, tool_key, css_class="", heading_id="", visual=""):
    title_id = f' id="{heading_id}"' if heading_id else ""
    family = TOOL_FAMILY[tool_key]
    pear = "math" if family == "costs" else family
    art = f'<img class="ft-pear" alt="" width="480" height="480" src="/assets/tool-pear-{pear}.webp">'
    if tool_key == "list":
        visual = '<img class="grocery-cart-art" width="480" height="480" src="/assets/grocery-pear-cart.webp" alt="">'
        art = ""
    label = local(locale, "Free browser tools", "Herramientas gratis en el navegador")
    return f'''<header class="ks-workspace-intro {css_class}"><div class="ks-copy fg-hero-copy">{art}
<p class="ks-kicker"><a href="{route("features",locale)}#web-tools"><span aria-hidden="true">←</span> {label}</a></p>
<h1{title_id}>{escape(heading)}</h1><p class="ks-lead">{escape(lead)}</p>{actions}</div>{visual}</header>'''


def pack_intro(locale):
    def t(en, es):
        return local(locale, en, es)

    actions = f'''<nav class="ks-actions" aria-label="{t("Pack comparison", "Comparación de paquetes")}">
<a class="button" data-resume-comparison hidden href="#pack-heading">{t("Continue my comparison", "Continuar mi comparación")}</a>
<a class="button" href="#pack-priceA">{t("Enter prices", "Anotar precios")}</a>
<a href="#egg-cartons">{t("Egg carton example", "Ejemplo con huevos")}</a></nav>'''
    # The result link exposes the full authentic screen; only desktop loads the illustration.
    width, height = (1150, 357) if locale == "es-MX" else (1150, 300)
    art = f'''<div class="ks-pack-art"><a class="ks-pack-sticker" href="#egg-cartons"><span>{t("iPhone preview", "Avance para iPhone")}</span>
<img loading="lazy" src="/assets/screens/{locale}/egg-pack-result.png" width="{width}" height="{height}" alt="{t("A six-pack of eggs costs $2 at checkout. A dozen costs less per egg.", "Seis huevos cuestan 32 pesos en caja. La docena sale más barata por huevo.")}"></a></div>'''
    return tool_intro(locale,
        t("Which pack costs less?", "¿Qué paquete conviene?"),
        t("Unit price and checkout total.", "Precio por unidad y total en caja."),
        actions, css_class="tool-intro ks-pack-intro", visual=art, tool_key="calculator")


def tool_plan_note(locale, plan, note):
    """Explain what stays in the browser beside the related iPhone example."""
    compare = local(locale, "Compare iPhone plans", "Comparar planes para iPhone")
    return f'''<div class="tool-plan-note"><p>{escape(note)}</p>
<a href="{route(plan, locale)}#compare-plans">{compare} <span aria-hidden="true">→</span></a></div>'''


def pack_example(locale):
    def t(en, es):
        return local(locale, en, es)

    rows = [
        (t("Start with what you need", "Anota cuántos necesitas"),
         t("Six eggs cover this shop. You only need one carton of either size.", "Necesitas seis huevos para esta compra. Con cualquiera de los dos cartones te alcanza.")),
        (t("Read the shelf prices", "Revisa los precios del estante"),
         t("Six eggs cost USD 2.40, or 40¢ each. A dozen costs USD 3.60, or 30¢ each.",
           "Seis huevos cuestan MXN 32, unos MXN 5.33 por huevo. La docena cuesta MXN 48, a MXN 4 por huevo.")),
        (t("Compare what you’ll pay today", "Compara lo que pagarás hoy"),
         t("The dozen saves 10¢ per egg. The six-pack costs USD 1.20 less at checkout. If you buy the dozen, you’ll have six eggs for another meal.",
           "En la docena, cada huevo sale unos MXN 1.33 más barato. Con el cartón de seis pagas MXN 16 menos hoy. Si llevas la docena, te quedan seis huevos para otra comida.")),
    ]
    steps = "".join(f"<li><h3>{title}</h3><p>{body}</p></li>" for title, body in rows)
    plans = tool_plan_note(locale, "free", t(
        "Your prices stay in this browser. They won’t appear in History on iPhone.",
        "Los precios que anotes se quedan en este navegador. No se agregan al Historial de la app para iPhone."))
    img = evidence(locale, "egg-pack-result.png", "03-pack-comparison.webp", (1150, t(300, 357)),
        t("A six-pack of eggs costs $2 at checkout. A dozen costs less per egg.", "Seis huevos cuestan 32 pesos en caja. La docena sale más barata por huevo."),
        t("The iPhone comparison shows the whole packs needed for this shop. Example prices in USD.",
          "La comparación en el iPhone muestra los paquetes enteros que necesitas para esta compra. Precios de ejemplo en MXN."))
    return f'''<section class="ks-pack-story" id="egg-cartons" aria-labelledby="egg-cartons-title">
<div><p class="ks-kicker">{t("Shopping guide", "Guía de compras")}</p>
<h2 id="egg-cartons-title">{t("Compare two egg cartons", "Compara dos cartones de huevo")}</h2>
<ol class="ks-steps">{steps}</ol><a class="text-link" href="#pack-priceA">{t("Compare my own packs", "Comparar mis paquetes")} <span aria-hidden="true">↑</span></a></div>
<div>{img}{plans}</div></section>'''
