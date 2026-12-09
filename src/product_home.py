"""Bilingual product overview prepared for the owner's homepage review."""
from html import escape

from routes import local, route


def render(locale):
    def t(en, es):
        return local(locale, en, es)

    features = (
        ("food", "", t("Track expiration dates", "Revisa las fechas de caducidad"),
         t("See when a saved package date has passed. Set a reminder for the day you want to check the food.",
           "Revisa si ya pasó la fecha del envase. Puedes poner un recordatorio para el día que quieras revisar el alimento.")),
        ("features", "#review-receipt-photo", t("Add food with a scan", "Escanea tus compras"),
         t("Scan a package barcode, or add several groceries at once by reviewing a receipt photo or screenshot.",
           "Escanea el código de barras de un producto o agrega varios a la vez revisando una foto o captura de tu ticket.")),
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
    details = (
        ("library", "", t("Save recipes from links or photos", "Guarda recetas de enlaces o fotos")),
        ("features", "#list-by-aisle", t("Sort your grocery list by aisle", "Ordena tu lista por pasillo")),
    )
    detail_links = "".join(f'<li><a href="{route(key,locale)}{fragment}">{text} <span aria-hidden="true">→</span></a></li>'
                           for key, fragment, text in details)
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
      <section class="overview-width overview-more"><h2>{t("Recipes and shopping lists", "Recetas y listas del súper")}</h2>
        <ul>{detail_links}</ul><a class="overview-text" href="{route("features",locale)}">{t("All app features", "Todas las funciones de la app")} →</a>
      </section>
      <section class="overview-plans" id="household" aria-labelledby="overview-plans-title"><div class="overview-width">
        <h2 id="overview-plans-title">{t("On your own or together", "Para ti o para dos")}</h2>
        <div class="overview-plan-pair">
          <article><h3>{t("Free", "Gratis")}</h3><p>{t("Keep your own pantry, plan dinner and take your grocery list to the store.", "Organiza tu despensa, planea la cena y lleva tu lista al súper.")}</p>
          <a href="{route("free",locale)}">{t("What’s free", "Qué incluye el plan gratis")} →</a></article>
          <article><h3>{t("Household", "Hogar")}</h3><p>{t("Two adults can plan dinners together, share a grocery list and split the shopping.", "Dos adultos pueden planear las cenas juntos, compartir una lista y repartirse las compras.")}</p>
          <a href="{route("household",locale)}">{t("About the annual plan", "Conoce el plan anual")} →</a>
          <small>{t("Planned for the U.S. first.", "El plan anual aún no está disponible en México.")}</small></article>
        </div>
      </div></section></div>'''
