"""Three everyday decisions illustrated with native iPhone screenshots."""
from html import escape

from routes import local, route


def render(locale):
    def t(en, es):
        return escape(local(locale, en, es))

    free = t("Free · U.S. and Mexico", "Gratis en México y EE. UU.")
    household = t("Household Annual · U.S. subscription", "Hogar anual · suscripción de EE. UU.")
    moments = (
        ("shelf", free, "cupboard-reference", "food", "#check-the-shelf",
         t("Do we already have rice?", "¿Todavía tenemos arroz?"),
         t("Before you leave, save a photo of the cupboard. At the store, open it and check when it was taken.",
           "Antes de salir, guarda una foto de la alacena. En el súper, ábrela y revisa de qué día es."),
         t("The iPhone shows a dated cupboard photo with jars of rice, lentils and pasta.",
           "El iPhone muestra una foto con fecha de la alacena con frascos de arroz, lentejas y pasta."),
         t("Check your shelf from the store", "Consulta tu alacena desde el súper")),
        ("pickup", free, "pickup-allocation", "pickup", "#meal-count",
         t("Only six tortillas. What about dinner?", "Solo quedan seis tortillas. ¿Y la cena?"),
         t("Two are set aside for lunch. See which dinners can use the other four and where you’re still short.",
           "Ya apartaste dos para el almuerzo. Revisa para qué cena alcanzan las otras cuatro y cuántas te faltan."),
         t("The meal breakdown keeps two tortillas for lunch, assigns four to tacos and shows what each dinner still needs.",
           "El desglose conserva dos tortillas para el almuerzo, asigna cuatro a los tacos e indica cuántas faltan para cada cena."),
         t("See how to adjust dinner", "Ve cómo ajustar la cena")),
        ("timing", household, "serve-schedule", "household", "#serve-dinner",
         t("Dinner at six. When do I start?", "Si cenamos a las seis, ¿a qué hora empiezo?"),
         t("Choose when to eat and enter the cooking steps. If two dishes need the same burner, see when each one gets a turn.",
           "Elige la hora de la cena y anota los pasos. Si dos platillos necesitan la misma hornilla, ve a qué hora le toca a cada uno."),
         t("The serve-time schedule on iPhone shows the cooking order and the start and finish times for each dish.",
           "El horario de la cena en el iPhone muestra en qué orden cocinar y cuándo empezar y terminar cada platillo."),
         t("See how dinner timing works", "Ve cómo organizar los tiempos")),
    )
    cards = []
    for key, plan, stem, page, fragment, title, body, alt, link in moments:
        base = f"/assets/screens/{locale}/{stem}"
        cards.append(f'''<article class="moment moment-{key}">
          <div class="moment-copy"><p class="moment-plan">{plan}</p><h3>{title}</h3><p>{body}</p>
          <a class="overview-text" href="{route(page, locale)}{fragment}">{link} <span aria-hidden="true">→</span></a></div>
          <a class="moment-screen" data-zoom data-zoom-alt="{alt}" href="{base}.webp">
            <img src="{base}-detail-360.webp" srcset="{base}-detail-360.webp 360w, {base}-detail-720.webp 720w" sizes="(max-width: 450px) 82vw, (max-width: 760px) 33vw, 28vw" width="720" height="{local(locale, 497, 510) if key == "pickup" else 660}" loading="lazy" decoding="async" alt="{alt}">
            <span>{t("Enlarge screen", "Ampliar pantalla")} <span aria-hidden="true">↗</span></span>
          </a></article>''')
    return f'''<section class="overview-width shopper-moments" aria-labelledby="shopper-moments-title">
      <h2 id="shopper-moments-title">{t("From the grocery aisle to the dinner table", "Del pasillo del súper a la mesa")}</h2>
      <div class="moments-grid">{"".join(cards)}</div></section>'''
