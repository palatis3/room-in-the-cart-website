"""Home for the iPhone preview and the tools shoppers can use today."""
from html import escape

from home_gallery import render as home_gallery
from routes import local, route
from shopper_examples import home_examples
from shopper_moments import render as shopper_moments


def hero(locale):
    def t(en, es):
        return local(locale, en, es)

    dish = "egg-quesadillas"
    dish_alt = t("Egg quesadillas with cilantro, lime and radishes.",
                 "Quesadillas de huevo con cilantro, limón y rábanos.")
    alt = t("Spinach and egg wraps for two in 15 minutes. Quesadillas need just half a cup of shredded cheese.",
            "Tacos de huevo con espinacas para dos en 15 minutos. Para las quesadillas solo falta media taza de queso rallado.")
    screen = f"/assets/screens/{locale}/build15-dinners"
    sources = ", ".join(f"/assets/{dish}-{width}.avif {width}w" for width in (480, 800, 1200))
    return f'''<section class="overview-hero overview-width" aria-labelledby="hp-headline">
      <div class="hero-intro">
        <p class="context-label"><span class="leaf" aria-hidden="true"></span>{t("Free in your browser · No account needed", "Gratis en tu navegador · Sin cuenta")}</p>
        <h1 id="hp-headline">{t("What can I make <em><span>with</span> what I have?</em>", "¿Qué cocino <em>con lo que tengo?</em>")}</h1>
        <p class="hero-description">{t("Turn the food in your fridge into dinner ideas. Add only what’s missing to your grocery list.", "Encuentra ideas para cenar con lo que ya tienes. Agrega a tu lista del súper solo lo que te falta.")}</p>
        <div class="hero-actions">
          <a class="dinner-action" href="{route('meals', locale)}#ingredient-dinners">{t("Find dinner by ingredient", "Buscar cenas por ingrediente")} <span aria-hidden="true">→</span></a>
          <a class="overview-action" href="#app-features">{t("See what the app does", "Ver qué hace la app")} <span aria-hidden="true">↓</span></a>
        </div>
        <p class="hero-status"><span>{t("iPhone app in preview · no launch date yet.", "App para iPhone en preparación, aún sin fecha de lanzamiento.")}</span></p>
      </div>
      <div class="hero-scene">
        <picture class="overview-photo">
          <source type="image/avif" media="(max-width: 460px)" srcset="/assets/{dish}-480.avif 1x, /assets/{dish}-680.avif 2x">
          <source type="image/avif" srcset="{sources}" sizes="(max-width: 760px) min(90vw, 520px), (max-width: 1340px) 46vw, 610px">
          <img src="/assets/{dish}-800.webp" width="800" height="800" fetchpriority="high" alt="{escape(dish_alt)}">
        </picture>
        <a class="hero-phone" aria-label="{t('Enlarge the iPhone dinner ideas', 'Ampliar las ideas para cenar en el iPhone')}" href="{screen}-1000.webp" data-zoom data-zoom-alt="{escape(alt)}">
          <picture class="phone-window">
            <source media="(max-width: 460px)" srcset="{screen}-240.webp 1x, {screen}-360.webp 2x">
            <img src="{screen}-360.webp" srcset="{screen}-240.webp 240w, {screen}-360.webp 360w, {screen}-640.webp 640w" sizes="(max-width: 760px) min(36vw, 205px), min(21vw, 275px)" width="360" height="782" alt="{escape(alt)}">
          </picture>
          <span class="expand-icon" aria-hidden="true">
            <svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
              <path d="M14 4h6v6M20 4l-7 7M10 20H4v-6m0 6 7-7"/>
            </svg>
          </span>
        </a>
        <span class="phone-caption">{t("iPhone preview", "Vista previa en iPhone")}</span>
        <img class="kitchen-chef" src="/assets/pear-hello.webp" width="184" height="207" alt="">
      </div>
    </section>'''


def shortcuts(locale):
    def t(en, es):
        return local(locale, en, es)

    # Illustrate each decision with a native detail or an object from the kitchen.
    features = (
        ("food", "pantry", "#package-date", "pear-date.webp", 300, 225, "",
         t("Set a reminder to check food", "Pon un recordatorio para revisar un alimento"),
         t("Save the date on the package. Pick a day to check it and turn on daily alerts.",
           "Guarda la fecha del envase, elige cuándo revisarlo y activa los avisos diarios.")),
        ("features", "receipt", "#review-receipt-photo", f"screens/{locale}/receipt-line-review-detail.webp", 1110, 1140,
         t("Review the printed grocery lines for black beans and tortillas before saving the receipt.",
           "Revisa los renglones impresos de frijoles negros y tortillas antes de guardar el ticket."),
         t("Scan a grocery receipt", "Escanea un ticket del súper"),
         t("The receipt says two cans. Only one came home. Change it before you save.",
           "El ticket dice dos latas, pero solo llegó una. Corrige la cantidad antes de guardar.")),
        ("food", "voice", "#talk-or-type", f"screens/{locale}/pantry-use-review-detail-320.webp", 320, 335,
         t("After using two of eight, there are 6 tortillas left in the cupboard. Review before confirming.",
           "Al usar dos tortillas, quedan 6 de las 8. Revisa el cambio antes de confirmar."),
         t("Say what you used", "Di lo que usaste"),
         t("“I used two tortillas.” See the new count before you save it. Typing works too.",
           "«Usé dos tortillas». Revisa cuántas quedan antes de guardar. También puedes escribirlo.")),
        ("shopping", "shop", "#pack-title", "pear-packs.webp", 300, 225, "",
         t("Compare prices in the aisle", "Compara precios en el súper"),
         t("A bigger bag may cost less per ounce. See what you’ll pay for the whole bag, too.",
           "La bolsa grande puede salir más barata por kilo. Mira también cuánto pagarías por la bolsa entera.")),
    )
    def detail(image, width, height, alt):
        # Browsers may prefetch the entire row of cards on a short mobile viewport.
        stem = image.removesuffix(".webp").removesuffix("-320")
        return (
            f'<picture><source type="image/avif" srcset="/assets/{stem}-card.avif 1x, /assets/{stem}-card-2x.avif 2x">'
            f'<img src="/assets/{image}" alt="{escape(alt)}" width="{width}" height="{height}" loading="lazy"></picture>'
        )

    cards = "".join(
        f'<li class="capability-{kind}"><div><h3><a href="{route(key, locale)}{fragment}">{escape(title)} <span aria-hidden="true">→</span></a></h3>'
        f'<p>{escape(copy)}</p></div>{detail(image, width, height, alt)}</li>'
        for key, kind, fragment, image, width, height, alt, title, copy in features
    )
    return f'''<section class="overview-width capabilities" id="app-features" aria-labelledby="overview-feature-title">
      <p class="context-label">{t("iPhone preview · Free in the U.S. and Mexico", "Vista previa para iPhone · Gratis en México y EE. UU.")}</p>
      <h2 id="overview-feature-title">{t("Keep tabs on your groceries.", "Ten tu despensa al día.")}</h2>
      <a class="overview-directory" href="{route("features",locale)}">{t("Browse all iPhone features", "Ver todas las funciones de la app")} <span aria-hidden="true">→</span></a>
      <ul class="overview-cards">{cards}</ul>
    </section>'''


def dinner(locale):
    def t(en, es):
        return local(locale, en, es)

    native = f"/assets/screens/{locale}/build15-pantry"
    shot_alt = t("My Pantry asks what you have for dinner. Six eggs and four tortillas are entered.",
                 "Mi despensa pregunta qué tienes para cenar. Hay seis huevos y cuatro tortillas.")
    recipe = f"/assets/screens/{locale}/build15-recipe"
    recipe_alt = t("Spinach and egg wraps for two in 15 minutes. Quesadillas need just half a cup of shredded cheese.",
                   "Tacos de huevo con espinacas para dos en 15 minutos. Para las quesadillas solo falta media taza de queso rallado.")
    return f'''<section class="overview-width tonight-example" id="tonight" aria-labelledby="overview-tonight">
      <div class="tonight-copy">
        <p class="context-label">{t("Inside the iPhone app", "En la app para iPhone")}</p>
        <h2 id="overview-tonight">{t("Dinner is closer than you think.", "La cena ya está casi lista.")}</h2>
        <ol class="stock-story">
          <li><strong>{t("Check the fridge", "Revisa el refri")}</strong><span>{t("Start with three foods. Enter six eggs, four tortillas and the spinach you can use.", "Empieza con tres alimentos. Anota seis huevos, cuatro tortillas y las espinacas que puedes usar.")}</span></li>
          <li><strong>{t("Pick a dinner", "Elige una cena")}</strong><span>{t("With a stovetop, you can make spinach and egg wraps for two in 15 minutes.", "Si tienes estufa, puedes hacer tacos de huevo con espinacas para dos en 15 minutos.")}</span></li>
          <li><strong>{t("Fill the gaps", "Completa tu lista")}</strong><span>{t("Prefer quesadillas? Review the missing ½ cup of shredded cheese before adding it to your list.", "¿Prefieres quesadillas? Solo te falta ½ taza de queso rallado. Revisa la cantidad antes de agregarla a la lista.")}</span></li>
        </ol>
        <a class="overview-text" href="{route("food",locale)}#pantry-dinner">{t("See how pantry dinners work", "Así encuentras una cena con tu despensa")} →</a>
      </div>
      <div class="dinner-screens">
        <a class="overview-screen" data-zoom data-zoom-alt="{escape(shot_alt)}" href="{native}-1000.webp">
          <img src="{native}-360.webp" srcset="{native}-240.webp 240w, {native}-360.webp 360w, {native}-640.webp 640w" sizes="(max-width: 740px) min(90vw, 12.2rem), 14rem" width="360" height="782" loading="lazy" alt="{escape(shot_alt)}">
          <span>{t("Enlarge pantry", "Ampliar despensa")} ↗</span>
        </a>
        <a class="recipe-screen" data-zoom data-zoom-alt="{escape(recipe_alt)}" href="{recipe}-1000.webp">
          <img src="{recipe}-360.webp" srcset="{recipe}-360.webp 360w, {recipe}-640.webp 640w" sizes="(max-width: 740px) 40vw, 14rem" width="360" height="782" loading="lazy" alt="{escape(recipe_alt)}">
          <span>{t("Enlarge dinner ideas", "Ampliar ideas para cenar")} ↗</span>
        </a>
      </div>
    </section>'''


def plans(locale):
    def t(en, es):
        return local(locale, en, es)

    return f'''<section class="overview-plans" id="household" aria-labelledby="overview-plans-title"><div class="overview-width">
      <p class="context-label">{t("iPhone plans at launch", "Planes para iPhone al lanzamiento")}</p>
      <h2 id="overview-plans-title">{t("Who’s making the list?", "¿Quién hace la lista del súper?")}</h2>
      <div class="overview-plan-pair">
        <article><h3>{t("Free", "Gratis")}</h3>
          <strong>{t("U.S. and Mexico", "México y EE. UU.")}</strong>
          <p>{t("Find a 15-minute dinner, save three favorites and send a copy of your list to anyone, even without the app.", "Encuentra una cena de 15 minutos, guarda tres favoritas y manda una copia de la lista a quien quieras, aunque no tenga la app.")}</p>
          <a href="{route("free",locale)}">{t("What’s free", "Qué incluye el plan gratis")} →</a></article>
        <article><h3>{t("Household", "Hogar")}</h3>
          <strong>{t("Planned for the U.S. at USD 24.99 a year. Only Free is planned for Mexico at launch.", "En EE. UU. el precio previsto es de USD 24.99 al año. En México solo está previsto el plan gratis al lanzamiento.")}</strong>
          <p>{t("Up to two named adults can plan four dinners around busy nights, compare store trips and budget through payday.", "Hasta dos personas adultas designadas pueden acomodar cuatro cenas en la semana, comparar tiendas y planear gastos hasta la quincena.")}</p>
          <a href="{route("household",locale)}">{t("About the annual plan", "Conoce el plan anual")} →</a></article>
      </div>
      <div class="routine-links"><a class="overview-text" href="{route("period",locale)}#budget-choices">{t("Try a weekly grocery budget", "Prueba un presupuesto semanal del súper")} <span aria-hidden="true">→</span></a></div>
    </div></section>'''


def more(locale):
    def t(en, es):
        return local(locale, en, es)

    routines = (
        (t("When you’re making dinner", "Cuando preparas la cena"), (
            ("features", "#covered-ingredients", t("Add just the amount you need", "Anota solo la cantidad que falta"),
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
    return f'''<section class="overview-width overview-more" aria-labelledby="more-ways-title">
        <h2 id="more-ways-title">{t("More ways to use the iPhone app", "Más formas de usar la app para iPhone")}</h2>
        <div class="routine-grid">{"".join(panels)}</div>
        <div class="routine-links"><a class="overview-text" href="{route("features",locale)}#list-by-aisle">{t("Shop your list by aisle", "Recorre tu lista por pasillo")} →</a>
        <a class="overview-text" href="{route("features",locale)}">{t("All app features", "Todas las funciones de la app")} →</a></div>
      </section>'''


def render(locale):
    page = f'''<div class="overview">
      {hero(locale)}
      {home_gallery(locale)}
      {shortcuts(locale)}
      {dinner(locale)}
      {home_examples(locale)}
      {shopper_moments(locale)}
      {plans(locale)}
      {more(locale)}
      <section class="last-call overview-width" aria-labelledby="remember-title">
        <div><h2 id="remember-title">{local(locale,"What’s the one thing you can’t forget?", "¿Qué no se te puede olvidar en el súper?")}</h2>
        <p>{local(locale,"Make a free grocery list right here in your browser.", "Haz tu lista del súper gratis en el navegador.")}</p></div>
        <a class="dinner-action" href="{route('list', locale)}#worksheet">{local(locale,"Start my list", "Crear mi lista")} <span aria-hidden="true">→</span></a>
      </section>
    </div>'''
    # Save transfer space on the homepage without joining inline words.
    return "\n".join(line.lstrip(" ") for line in page.split("\n"))
