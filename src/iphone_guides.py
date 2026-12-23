"""Connect each iPhone walkthrough to a decision on a guide or tool page."""
from html import escape
from feature_library import ACCESS_LABELS, GROUPS
from routes import label, local, route

EXAMPLES = {
    "three-foods": ("Dinner for two in 15 minutes. Make wraps now, or check how much cheese you need for quesadillas.", "Cena para dos en 15 minutos. Prepara tacos ahora o revisa cuánto queso te falta para las quesadillas."),
    "quick-pantry-check": ("Check milk, eggs and rice first. If you see milk but can’t tell how much is left, keep the amount open.", "Revisa primero la leche, los huevos y el arroz. Si ves el envase de leche pero no sabes cuánto queda, deja la cantidad pendiente."),
    "ask-at-home": ("A reply from yesterday might predate breakfast. Check the time before skipping the eggs.", "Si te contestaron ayer, tal vez ya usaron los huevos en el desayuno. Revisa la hora antes de quitarlos de la lista."),
    "product-backup": ("Save the tortillas you like and a second brand. Ask first if only a larger pack is available.", "Guarda tus tortillas preferidas y una segunda marca. Pide que te pregunten si solo queda un paquete más grande."),
    "trim-cart": ("Switching brands can save money. Leaving coffee for next week only moves that expense.", "Cambiar de marca puede ahorrarte dinero. Dejar el café para la próxima semana solo aplaza ese gasto."),
    "compare-store-trips": ("If the second trip saves $4 on groceries but adds $5 in travel, the first store still wins.", "Si la segunda tienda te ahorra 40 pesos pero gastas 50 en el traslado, te conviene la primera."),
    "check-pack-changes": ("Same price, ten tortillas instead of twelve. Check the cost per tortilla before you restock.", "El mismo precio por diez tortillas en vez de doce. Revisa cuánto cuesta cada una antes de volver a comprar."),
    "favorite-dinners": ("Keep a quick breakfast for dinner, a freezer meal and a family favorite within reach.", "Ten a la mano una cena con huevo, un platillo del congelador y una receta favorita de la familia."),
    "recipe-pack-cost": ("Need six tortillas? With two already in your kitchen, a single four-pack is enough.", "¿Necesitas seis tortillas? Si ya tienes dos en casa, basta con un paquete de cuatro."),
    "no-shopping-dinner": ("Leave tomorrow’s lunch alone. Check which dinners still work with the rest of the rice.", "Respeta lo que apartaste para mañana. Revisa qué puedes cenar con el resto del arroz."),
    "compare-four-nights": ("Keep taco night and see how much time and money you have left for the other three dinners.", "Conserva la noche de tacos y revisa cuánto tiempo y dinero queda para las otras tres cenas."),
    "busy-nights": ("Practice ends at seven. Move the slow dinner to Sunday and review what you can prep ahead.", "Si el entrenamiento termina a las siete, pasa la cena que tarda más al domingo y revisa qué puedes adelantar."),
    "leftover-labels": ("Two portions in the freezer, one saved for lunch. Check the label before planning dinner for two.", "Hay dos porciones congeladas y una está apartada para mañana. Revisa la etiqueta antes de planear la cena para dos."),
    "missing-discount": ("Keep the line for the missing coffee coupon handy without showing the rest of your receipt.", "Ten a la mano el renglón del café al que le faltó el descuento sin mostrar el resto del ticket."),
    "repair-this-week": ("The tortillas came up short. See if moving soup to tonight keeps lunch and the rest of the week covered.", "Faltaron tortillas. Revisa si cenar sopa hoy te permite conservar la comida de mañana y las demás cenas."),
    "discard-reminders": ("Threw out half a bag of spinach last time? Look for a smaller bag before you buy again.", "¿Tiraste media bolsa de espinacas la última vez? Busca una más chica antes de volver a comprar."),
    "recurring-shop": ("Bring back milk and eggs from last week, but skip the coffee still in your cupboard.", "Vuelve a agregar la leche y los huevos de la semana pasada y deja fuera el café que todavía tienes."),
    "plan-to-payday": ("Save part of the budget for Friday’s fresh produce before setting today’s limit.", "Aparta dinero para las frutas y verduras del viernes antes de fijar el límite de hoy."),
    "agree-on-dinners": ("One person wants tacos and the other can cook on Wednesday. Settle the night and who cooks before shopping.", "Una persona quiere tacos y la otra puede cocinar el miércoles. Acuerden la noche y quién cocina antes de comprar."),
}

WALKS = {item["id"]: item for group in GROUPS for item in group["items"] if item.get("id") in EXAMPLES}
RELATED = {
    "recipes": ["favorite-dinners", "recipe-pack-cost", "no-shopping-dinner"],
    "calculator": ["check-pack-changes", "recipe-pack-cost"],
    "contact": ["missing-discount", "ask-at-home", "agree-on-dinners"],
    "free": [key for key, item in WALKS.items() if item["access"] != "household"],
    "household": [key for key, item in WALKS.items() if item["access"] == "household" and item["guide"][0] != "household"],
}


PREVIEWS = {
    "device": ("settings", "Settings shows app language, device shortcuts, offline help and contact support.", "Configuración muestra el idioma, los accesos del dispositivo, la ayuda sin conexión y el contacto con soporte."),
    "leftover-labels": ("labels", "In Pantry tools, choose Leftover labels.", "En Herramientas de la despensa, elige Etiquetas de sobras."),
    "three-foods": ("dinners", "Spinach and egg wraps are ready to cook. Quesadillas are one ingredient away.", "Ya puedes preparar tacos de huevo con espinacas. Para las quesadillas te falta un ingrediente."),
    "compare-four-nights": ("four", "Choose four nights to compare dinner plans.", "Elige cuatro noches para comparar planes de cena."),
    "busy-nights": ("calendar", "Set dinner hours and mark time for prep.", "Fija el horario de la cena y aparta tiempo para cocinar."),
    "repair-this-week": ("repair", "Choose the night you can’t cook and review dates to move dinner.", "Elige el día que no puedes cocinar y revisa las fechas para mover la cena."),
}


def preview(key, locale):
    if key not in PREVIEWS:
        return ""
    image, en, es = PREVIEWS[key]
    base = f"/assets/screens/{locale}/build15-{image}"
    alt = escape(local(locale, en, es))
    enlarged = 1000 if image == "dinners" else 900
    action = local(locale, "Enlarge", "Ampliar")
    return (f'<a class="walk-preview" data-zoom data-zoom-alt="{alt}" href="{base}-{enlarged}.webp">'
            f'<img src="{base}-360.webp" srcset="{base}-360.webp 360w, {base}-640.webp 640w" '
            f'sizes="(max-width: 680px) 74vw, 16rem" alt="{alt}" loading="lazy" decoding="async">'
            f'<span>{action} <span aria-hidden="true">↗</span></span></a>')


def render(page, locale):
    def t(en, es):
        return escape(local(locale, en, es))

    parts = []
    if page == "contact":
        parts.append(f'''<article class="iphone-walk illustrated">
<p class="walk-access">{t("iPhone · Settings", "iPhone · Configuración")}</p>
<h3>{t("Need help away from home?", "¿Necesitas ayuda fuera de casa?")}</h3>
<p>{t("Open Settings and choose Search offline help. It works even in a store with no signal.", "Abre Configuración y elige Buscar en la ayuda sin conexión. Funciona incluso si no hay señal en la tienda.")}</p>
<p class="walk-steps">{t("If you still need a hand, choose Contact support when you’re back online. Include the tab name and the last step that worked.", "Si todavía necesitas ayuda, toca Contactar con soporte cuando vuelvas a tener conexión. Indica la pestaña y el último paso que funcionó.")}</p>{preview("device", locale)}</article>''')
    for key, item in WALKS.items():
        if item["guide"][0] != page:
            continue
        parts.append(f'''<article class="iphone-walk{" illustrated" if key in PREVIEWS else ""}" id="{key}-guide" tabindex="-1">
<p class="walk-access">{t(*ACCESS_LABELS[item["access"]])}</p>
<h3>{t(*item["title"])}</h3><p>{t(*EXAMPLES[key])}</p>
<p class="walk-steps">{t(*item["copy"])}</p>{preview(key, locale)}</article>''')
    if page in RELATED:
        links = []
        for key in RELATED[page]:
            item = WALKS[key]
            target = route(item["guide"][0], locale) + item["fragment"]
            access = t(*ACCESS_LABELS[item["access"]])
            hint = escape(label(item["guide"][0], locale)) if page in ("free", "household") and item["access"] != "check_adult" else access
            links.append(f'''<li><a href="{target}"><span>{t(*item["title"])} <span aria-hidden="true">→</span></span>
<small>{hint}</small></a></li>''')
        parts.append(f'<ul class="walk-links">{"".join(links)}</ul>')
    if not parts:
        return ""
    title = {
        "free": ("Ten things to try for free", "Diez ideas para probar gratis"),
        "household": ("Nine ways to plan together", "Nueve formas de planear en familia"),
        "contact": ("Find help by task", "Busca ayuda por tarea"),
    }.get(page, ("How it works on iPhone", "Cómo hacerlo en el iPhone"))
    return f'''<section class="iphone-guide" aria-labelledby="iphone-guide-heading">
<h2 id="iphone-guide-heading">{t(*title)}</h2>{"".join(parts)}</section>'''
