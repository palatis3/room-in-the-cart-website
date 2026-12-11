"""Bilingual product overview for the marketing homepage."""
from shopper_examples import home_examples
from html import escape

from shopper_moments import render as shopper_moments
from routes import local, route


def render(locale):
    def t(en, es):
        return local(locale, en, es)

    features = (
        ("food", "pantry", "#package-date", t("Track food dates and get reminders", "Guarda las fechas y recibe recordatorios"),
         t("Save the date on the package. Choose a day for a reminder to check it.",
           "Guarda la fecha del envase y elige cuándo quieres que te recuerden revisarlo.")),
        ("features", "pantry", "#review-receipt-photo", t("Add food with a scan", "Escanea tus compras"),
         t("Scan a barcode or a receipt. Choose which groceries to keep. Leave out the lunch you already ate.",
           "Escanea un código de barras o un ticket. Elige qué guardar en la despensa. Deja fuera lo que ya te comiste.")),
        ("food", "pantry", "#talk-or-type", t("Say what you used", "Di lo que usaste"),
         t("Say or type “I used two eggs.” Check the amount before you save. You can also say “used some.”",
           "Di o escribe «usé dos huevos». Revisa el cambio antes de guardarlo. Si no sabes la cantidad, elige «usé un poco».")),
        ("shopping", "shop", "#pack-title", t("Compare prices in the aisle", "Compara precios en el súper"),
         t("Check the price per pound or ounce. Then see what the whole pack costs.",
           "Compara el precio por kilo o por pieza. Luego mira cuánto cuesta el paquete entero.")),
    )
    cards = "".join(
        f'<li class="capability-{kind}"><h3><a href="{route(key, locale)}{fragment}">{escape(title)} <span aria-hidden="true">→</span></a></h3>'
        f'<p>{escape(copy)}</p></li>' for key, kind, fragment, title, copy in features
    )
    routines = (
        (t("When you’re making dinner", "Cuando preparas la cena"), (
            ("features", "#covered-ingredients", t("Buy only the amount you’re short", "Compra solo la cantidad que falta"),
             t("Dinner needs six ounces of pasta. You have four. Add the missing two ounces to your list.",
               "La receta pide seis huevos. Tienes cuatro. Revisa la cantidad y anota solo los dos que faltan.")),
            ("library", "#recipe-review", t("Keep a family recipe", "Guarda una receta de la familia"),
             t("Start with a photo, a link or a message. Review the ingredients and keep the recipe for next time.",
               "Empieza con una foto, un enlace o un mensaje. Revisa los ingredientes y guarda la receta para la próxima vez.")),
            ("features", "#reserve-food", t("Save a portion for tomorrow", "Aparta una porción para mañana"),
             t("Set aside a cup of rice for lunch and see how much is left for tonight.",
               "Aparta una taza de arroz para la comida de mañana y ve cuánto queda para la cena de hoy.")),
            ("features", "#cooking-timers", t("Set a timer for a recipe step", "Pon un temporizador para un paso"),
             t("Start a timer when the rice goes on. Check it while you keep cooking.",
               "Ponlo cuando empieces a cocer el arroz. Puedes consultarlo mientras sigues cocinando.")),
        )),
        (t("When you’re buying groceries", "Cuando vas al súper"), (
            ("features", "#enter-list", t("Turn a message into a list", "Convierte un mensaje en una lista"),
             t("Paste what someone sent you. Check the items and quantities before adding them.",
               "Pega el mensaje que te mandaron. Revisa los productos y las cantidades antes de agregarlos.")),
            ("features", "#partial-pick", t("Keep track of what’s still missing", "Lleva la cuenta de lo que falta"),
             t("Need twelve eggs but only found six? Mark the six in your cart. The other six stay on your list.",
               "¿Necesitas doce huevos y solo encontraste seis? Marca los que llevas. Los otros seis siguen en tu lista.")),
            ("features", "#picked-subtotal", t("See what’s in your cart so far", "Ve cuánto llevas en el carrito"),
             t("Add prices as you shop. See how much you’ve picked up and which items still need a price.",
               "Anota los precios al comprar. Ve cuánto llevas en el carrito y qué productos siguen sin precio.")),
            ("features", "#repeat-receipt", t("Shop again from a receipt", "Vuelve a comprar lo de un ticket"),
             t("Open a past purchase and choose just the groceries you need again.",
               "Abre una compra anterior y elige solo los productos que necesitas otra vez.")),
        )),
    )
    panels = []
    for heading, items in routines:
        rows = "".join(
            f'<li><a href="{route(key,locale)}{fragment}">{escape(title)} <span aria-hidden="true">→</span></a>'
            f'<p>{escape(copy)}</p></li>' for key, fragment, title, copy in items
        )
        panels.append(f'<section class="routine-panel"><h3>{escape(heading)}</h3><ul>{rows}</ul></section>')
    native = f"/assets/screens/{locale}/build14-pantry"
    shot_alt = t("My Pantry shows cooked beans, rice and corn in the fridge and suggests a rice bowl.",
                 "Mi despensa muestra huevos en el refri, tortillas en la despensa y una idea para preparar quesadillas de huevo revuelto.")
    return f'''<div class="overview">
      <section class="overview-hero" aria-labelledby="hp-headline">
        <picture class="overview-photo"><source type="image/avif" srcset="/assets/skillet-counter-560.avif 560w, /assets/skillet-counter-960.avif 960w, /assets/skillet-counter-1440.avif 1440w" sizes="100vw">
          <img src="/assets/skillet-counter-960.webp" width="1536" height="1024" fetchpriority="high" alt=""></picture>
        <div class="overview-width hero-inner">
          <p class="hero-product">{t("iPhone app preview", "Un vistazo a la app para iPhone")}</p>
          <h1 id="hp-headline">{t("What can I make <em>with what I have?</em>", "¿Qué cocino <em>con lo que tengo?</em>")}</h1>
          <p class="hero-description">{t("Start with your fridge, freezer or pantry. Pick a dinner. Put only what you need on your grocery list.",
          "Empieza con lo que tienes en el refri, el congelador o la despensa. Elige una cena. Anota solo lo que te falta para el súper.")}</p>
          <div class="hero-actions"><a class="dinner-action" href="{route("meals",locale)}#ingredient-dinners">{t("Find dinner ideas online", "Busca ideas para cenar en línea")}</a>
          <a class="overview-action" href="#app-features">{t("See what the app does", "Ver qué hace la app")} <span aria-hidden="true">↓</span></a></div>
          <p class="hero-status">{t("The web tools are free to use today. The iPhone app has no launch date yet.", "Ya puedes usar las herramientas web gratis. La app para iPhone aún no tiene fecha de lanzamiento.")}</p>
        </div>
      </section>
      <section class="overview-width capabilities" id="app-features" aria-labelledby="overview-feature-title">
        <h2 id="overview-feature-title">{t("What you can do on iPhone", "Lo que puedes hacer en el iPhone")}</h2>
        <ul class="overview-cards">{cards}</ul>
      </section>
      <section class="overview-width tonight-example" id="tonight" aria-labelledby="overview-tonight">
        <div class="tonight-copy">
          <h2 id="overview-tonight">{t("Tonight, from your pantry", "Hoy, con lo que ya tienes")}</h2>
          <ol class="stock-story">
            <li><strong>{t("In your fridge", "En casa")}</strong><span>{t("Cooked rice, beans and corn.", "Huevos en el refri y tortillas en la despensa.")}</span></li>
            <li><strong>{t("For dinner", "Para cenar")}</strong><span>{t("The app suggests rice bowls using those ingredients.", "La app sugiere quesadillas de huevo revuelto.")}</span></li>
            <li><strong>{t("On your list", "En tu lista")}</strong><span>{t("Choose a recipe and add only the ingredients you still need.", "Elige una receta y anota solo los ingredientes que te faltan.")}</span></li>
          </ol>
          <a class="overview-text" href="{route("food",locale)}#pantry-dinner">{t("See how pantry dinners work", "Así encuentras una cena con tu despensa")} →</a>
        </div>
        <a class="overview-screen" data-zoom data-zoom-alt="{escape(shot_alt)}" href="{native}-1000.webp">
          <img src="{native}-360.webp" srcset="{native}-360.webp 360w, {native}-640.webp 640w" sizes="(max-width: 680px) 195px, 225px" width="360" height="782" loading="lazy" alt="{escape(shot_alt)}">
          <span>{t("View the iPhone screen", "Ver la pantalla del iPhone")} ↗</span>
        </a>
      </section>
      <section class="overview-plans" id="household" aria-labelledby="overview-plans-title"><div class="overview-width">
        <h2 id="overview-plans-title">{t("Which iPhone plan fits?", "¿Qué plan de iPhone te conviene?")}</h2>
        <div class="overview-plan-pair">
          <article><h3>{t("Free", "Gratis")}</h3><p>{t("Track your food and plan dinner on your own. Send someone a copy of your list. They can read it without the app.", "Lleva la cuenta de tu comida y planea la cena. Si mandas una copia de tu lista, la otra persona puede leerla sin la app.")}</p>
          <a href="{route("free",locale)}">{t("What’s free", "Qué incluye el plan gratis")} →</a></article>
          <article><h3>{t("Household", "Hogar")}</h3><p>{t("Two adults can plan a week of dinners together. When guests come, one can suggest more food. The person shopping reviews what to add.", "Dos personas adultas pueden planear las cenas de la semana. Si llegan invitados, una puede pedir más comida. Quien va al súper revisa qué agregar.")}</p>
          <a href="{route("household",locale)}">{t("About the annual plan", "Conoce el plan anual")} →</a>
          <small>{t("Planned for the U.S. at USD 49.99 a year. Only Free is planned for Mexico at launch.", "En EE. UU. el precio previsto es de USD 49.99 al año. En México solo está previsto el plan gratis al lanzamiento.")}</small></article>
        </div>
      </div></section>
      {home_examples(locale)}
      {shopper_moments(locale)}
      <section class="overview-width overview-more" aria-labelledby="more-ways-title">
        <h2 id="more-ways-title">{t("More ways to use the iPhone app", "Más formas de usar la app para iPhone")}</h2>
        <div class="routine-grid">{"".join(panels)}</div>
        <div class="routine-links"><a class="overview-text" href="{route("features",locale)}#list-by-aisle">{t("Shop your list by aisle", "Recorre tu lista por pasillo")} →</a>
        <a class="overview-text" href="{route("features",locale)}">{t("All app features", "Todas las funciones de la app")} →</a></div>
      </section>
</div>'''
