"""Bilingual product overview for the marketing homepage."""
from shopper_examples import home_examples
from html import escape

from shopper_moments import render as shopper_moments
from routes import local, route


def render(locale):
    def t(en, es):
        return local(locale, en, es)

    features = (
        ("food", "#package-date", t("Track expiration dates", "Revisa las fechas de caducidad"),
         t("See when a saved package date has passed. Set a reminder for the day you want to check the food.",
           "Revisa si ya pasó la fecha del envase. Puedes poner un recordatorio para el día que quieras revisar el alimento.")),
        ("features", "#review-receipt-photo", t("Add food with a scan", "Escanea tus compras"),
         t("Scan a barcode or review a receipt photo. Keep lunch on the receipt and add just the groceries to your pantry.",
           "Escanea un código de barras o revisa la foto de un ticket. Deja en el ticket la comida que ya te comiste y guarda solo lo que llevaste a casa.")),
        ("food", "#talk-or-type", t("Say what you used", "Di lo que usaste"),
         t("Say or type “I used two eggs.” Review the change before saving. You can also record “used some.”",
           "Di o escribe «usé dos huevos». Revisa el cambio antes de guardarlo. Si no sabes la cantidad, elige «usé un poco».")),
        ("shopping", "#pack-title", t("Compare prices in the aisle", "Compara precios en el súper"),
         t("See which pack costs less per unit and how much you’ll actually pay at checkout.",
           "Compara el precio por unidad de dos paquetes y el total que pagarías en caja.")),
    )
    cards = "".join(
        f'<li><h3><a href="{route(key, locale)}{fragment}">{escape(title)} <span aria-hidden="true">↗</span></a></h3>'
        f'<p>{escape(copy)}</p></li>' for key, fragment, title, copy in features
    )
    routines = (
        (t("When you’re making dinner", "Cuando preparas la cena"), (
            ("features", "#covered-ingredients", t("Buy only the amount you’re short", "Compra solo la cantidad que falta"),
             t("If dinner needs six ounces of pasta and you have four, review the match and add the missing two to your list.",
               "Si la receta pide seis huevos y tienes cuatro, revisa la cantidad y anota solo los dos que faltan.")),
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
             t("Enter what the items you picked cost. See their subtotal and which items still need a price.",
               "Anota cuánto cuestan los productos que ya llevas. Revisa el subtotal y cuáles siguen sin precio.")),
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
          <p class="hero-product">{t("Pantry & grocery planning for iPhone", "Tu despensa y tu lista del súper en iPhone")}</p>
          <h1 id="hp-headline">{t("What can I make <em>with what I have?</em>", "¿Qué cocino <em>con lo que tengo?</em>")}</h1>
          <p class="hero-description">{t("Keep track of what’s in your fridge, freezer and pantry. Check food dates, find dinner ideas and add just what’s missing to your list.",
          "Lleva la cuenta de lo que tienes en el refri, el congelador y la despensa. Revisa fechas, encuentra ideas para cenar y anota solo lo que te falta.")}</p>
          <a class="overview-action" href="#app-features">{t("Explore the app", "Conoce la app")} <span aria-hidden="true">↓</span></a>
        </div>
      </section>
      <section class="overview-width capabilities" id="app-features" aria-labelledby="overview-feature-title">
        <h2 id="overview-feature-title">{t("What the app keeps track of", "Lo que puedes llevar al día")}</h2>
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
          <img src="{native}-360.webp" srcset="{native}-360.webp 360w, {native}-640.webp 640w" sizes="(max-width: 680px) 195px, 225px" width="360" height="780" loading="lazy" alt="{escape(shot_alt)}">
          <span>{t("View the iPhone screen", "Ver la pantalla del iPhone")} ↗</span>
        </a>
      </section>
      {home_examples(locale)}
      {shopper_moments(locale)}
      <section class="overview-width overview-more" aria-labelledby="more-ways-title">
        <h2 id="more-ways-title">{t("In the kitchen and at the store", "En la cocina y en el súper")}</h2>
        <div class="routine-grid">{"".join(panels)}</div>
        <div class="routine-links"><a class="overview-text" href="{route("features",locale)}#list-by-aisle">{t("Shop your list by aisle", "Recorre tu lista por pasillo")} →</a>
        <a class="overview-text" href="{route("features",locale)}">{t("All app features", "Todas las funciones de la app")} →</a></div>
      </section>
      <section class="overview-plans" id="household" aria-labelledby="overview-plans-title"><div class="overview-width">
        <h2 id="overview-plans-title">{t("On your own or together", "Para ti o para dos")}</h2>
        <div class="overview-plan-pair">
          <article><h3>{t("Free", "Gratis")}</h3><p>{t("Keep your own pantry and plan dinner. Send someone a copy of your grocery list that they can read without the app.", "Organiza tu despensa y planea la cena. Comparte una copia de tu lista que se puede leer sin tener la app.")}</p>
          <a href="{route("free",locale)}">{t("What’s free", "Qué incluye el plan gratis")} →</a></article>
          <article><h3>{t("Household", "Hogar")}</h3><p>{t("Plan dinners and split the shopping between two adults. Two more guests coming? One adult suggests extra portions and the assigned shopper reviews the grocery changes.", "Dos adultos pueden planear cenas y repartirse las compras. ¿Vienen dos personas más? Uno propone porciones extra y quien hace la compra revisa los cambios en la lista.")}</p>
          <a href="{route("household",locale)}">{t("About the annual plan", "Conoce el plan anual")} →</a>
          <small>{t("Planned for the U.S. App Store. New subscriptions are unavailable in Mexico.", "Previsto para la App Store de EE. UU. En México todavía no se puede contratar.")}</small></article>
        </div>
      </div></section></div>'''
