"""Bilingual pantry-to-dinner homepage and its progressively enhanced example."""

from html import escape

from home_feature_slider import feature_slider
from routes import HOUSEHOLD_STOREFRONT_NOTE, label, local, route


COPY = {
    "en-US": {
        "dinners_alt": "The iPhone dinner ideas screen suggests rice bowls with beans and corn.",
        "enlarge_dinners": "Enlarge the iPhone dinner ideas",
        "people": "people",
        "week_title": "Three nights on the calendar",
        "week_headings": ("Night", "Dinner"),
        "nights": (("Dec 2", "Arroz"), ("Dec 3", "Tacos"), ("Dec 4", "Bean soup")),
        "week_result": "One serving of Arroz stays reserved for lunch.",
        "week_reason": "The list already calls for 8 peppers. The dinners add 12. That takes three packs of 8, two more packs than the original list.",
        "hold_link": "See the reserved lunch on iPhone",
        "hold_alt": "The planner setup shows one serving of Arroz reserved for lunch and three saved recipes selected.",
        "example_copy": "The known grocery subtotal is USD 7.20 before taxes, fees, and pantry deductions. Beans still need a price. Enter the prices you see when you plan your own trip.",
        "example_alt": "The real three-dinner result lists Arroz, Tacos, and Bean soup on December 2–4. The known subtotal is USD 7.20. One grocery still needs a price.",
        "example_link": "Enlarge the grocery list for the three dinners",
        "compare_copy": "In the app’s separate sample for two, tortilla soup costs USD 0.50 less than tacos for the priced items. Beans still need a price in both baskets.",
        "compare_alt": "The two-dinner sample shows tacos at a known subtotal of USD 4.00, two four-packs of tortillas, and a missing price for beans.",
        "compare_link": "Enlarge the two-dinner comparison",
        "tools_title": "Free tools for your next <em>grocery trip</em>",
        "tools": (
            ("restock", "What should I restock?", "Check what’s on the shelf, set aside or already on its way before you buy more."),
            ("scaler", "Scale a recipe for dinner and lunch", "Adjust your ingredients for the people eating tonight and the portions you want to save."),
            ("secondstore", "Is a second store worth the trip?", "See how much the lower grocery prices save after the extra travel and time."),
            ("estimate", "Will my list fit my budget?", "Enter your budget and the prices you know. See how much is left for the items without prices."),
            ("calculator", "Which pack costs less at checkout?", "Enter two shelf prices and how much you need. Compare what you’ll pay and what you’ll have left over."),
        ),
        "read_more": "Lists and kitchen guides",
        "app_label": "Room in the Cart for iPhone",
        "free_title": "Free",
        "free": "Plan dinner manually and keep one reusable dinner. Your local grocery list and pack comparisons work offline without an account.",
        "house_plan": "Save a week of dinners and choose which ones to make again. The adult who buys Household manages the annual plan and can give both planning seats to other adults.",
        "free_help": "See what’s included on iPhone",
        "try_week": "Try the free weekly planner",
        "availability": "The app will be free to download in the United States and Mexico at launch. The release date hasn’t been announced.",
        "store_alt": "Download on the App Store",
    },
    "es-MX": {
        "dinners_alt": "La pantalla de ideas para cenar del iPhone sugiere quesadillas de huevo revuelto.",
        "enlarge_dinners": "Ampliar las ideas para cenar en el iPhone",
        "people": "personas",
        "week_title": "Tres noches en el calendario",
        "week_headings": ("Día", "Cena"),
        "nights": (("2 dic", "Arroz"), ("3 dic", "Tacos"), ("4 dic", "Bean soup (sopa de frijoles)")),
        "week_result": "Una porción de Arroz queda apartada para el almuerzo.",
        "week_reason": "La lista ya incluye 8 pimientos y las cenas llevan otros 12. Se necesitan tres paquetes de 8, dos más que para la lista original.",
        "hold_link": "Ver la porción apartada en el iPhone",
        "hold_alt": "En la configuración del plan se ve una porción de Arroz apartada para el almuerzo y tres recetas seleccionadas.",
        "example_copy": "Este ejemplo de Estados Unidos usa dólares. El subtotal conocido es de USD 7.20 antes de impuestos, cargos y ajustes por lo que hay en la despensa. Falta el precio de los frijoles.",
        "example_alt": "El resultado muestra Arroz, Tacos y Bean soup (sopa de frijoles) del 2 al 4 de diciembre. El subtotal conocido es de USD 7.20 y falta el precio de un producto.",
        "example_link": "Ampliar la lista del súper para las tres cenas",
        "compare_copy": "En el ejemplo para dos personas de la app, los productos con precio para la sopa de tortilla cuestan MXN 5.00 menos que los de los tacos. En ambas opciones falta el precio de los frijoles.",
        "compare_alt": "En el ejemplo de dos cenas, el subtotal conocido de los tacos es de MXN 30.00. Se necesitan dos paquetes de cuatro tortillas y falta el precio de los frijoles.",
        "compare_link": "Ampliar la comparación de dos cenas",
        "tools_title": "Herramientas gratis para tu próxima <em>ida al súper</em>",
        "tools": (
            ("restock", "¿Qué falta en la despensa?", "Revisa qué tienes, qué apartaste y qué viene en camino antes de comprar más."),
            ("scaler", "Ajusta las porciones de una receta", "Calcula los ingredientes para la cena de hoy y las porciones que quieres guardar para mañana."),
            ("secondstore", "¿Conviene ir a otra tienda?", "Compara lo que ahorras en la compra con lo que te cuesta dar otra vuelta."),
            ("estimate", "¿Me alcanza para todo lo de la lista?", "Anota tu presupuesto en pesos y los precios que sabes. Ve cuánto te queda para lo que aún no tiene precio."),
            ("calculator", "¿Qué paquete me sale más barato en caja?", "Anota los dos precios y cuánto necesitas. Compara cuánto pagarías y cuánto te sobraría."),
        ),
        "read_more": "Listas y guías de cocina",
        "app_label": "Room in the Cart para iPhone",
        "free_title": "Plan gratuito",
        "free": "Planea la cena a mano y guarda una para volver a usarla. En tu iPhone, la lista del súper y el comparador de paquetes funcionan sin conexión y sin cuenta.",
        "house_plan": "Guarda un menú semanal y elige qué cenas quieres repetir. Quien compra el plan Hogar administra la suscripción anual y puede dar los dos lugares a otras personas adultas.",
        "free_help": "Ver qué incluye el plan gratis para iPhone",
        "try_week": "Prueba el planificador semanal gratuito",
        "availability": "La descarga será gratis en México y Estados Unidos desde el lanzamiento. La fecha aún está por anunciarse.",
        "store_alt": "Descárgala en el App Store",
    },
}


def image_set(stem, widths, extension):
    return ", ".join(f"{stem}-{width}.{extension} {width}w" for width in widths)


def chapter_photo(stem, alt):
    base = f"/assets/{stem}"
    sizes = "auto, (max-width: 750px) 90vw, (min-width: 1432px) 619px, 44vw"
    return f'''<picture>
        <source type="image/avif" srcset="{image_set(base, (400, 700), "avif")}" sizes="{sizes}">
        <img src="{base}-400.webp" srcset="{image_set(base, (400, 700), "webp")}" sizes="{sizes}"
          alt="{alt}" width="400" height="133" loading="lazy" decoding="async">
      </picture>'''


def render(locale, app_store=None):
    """A verified storefront offer may supply a local URL, badge and availability."""
    def t(en, es):
        return local(locale, en, es)

    c = COPY[locale]
    household = route("household", locale)
    screen = f"/assets/screens/{locale}"
    list_url = route("list", locale)
    dinners = f"{screen}/build14-dinners"
    photo = "/assets/taco-table"
    photo_sizes = "(max-width: 720px) 90vw, (min-width: 1423px) 632px, 45vw"
    phone_sizes = "(max-width: 15em) 72vw, (max-width: 720px) clamp(7rem, 29vw, 11rem), clamp(9rem, 15vw, 14rem)"
    week_panel = "".join(f'<tr><th scope="row">{day}</th><td>{meal}</td></tr>' for day, meal in c["nights"])
    week_headings = "".join(f'<th scope="col">{heading}</th>' for heading in c["week_headings"])
    week_panel = f'''<div class="hp-week"><h4 id="hp-week-title">{c["week_title"]}</h4>
    <table aria-labelledby="hp-week-title"><thead><tr>{week_headings}</tr></thead><tbody>{week_panel}</tbody></table>
    <p><strong>{c["week_result"]}</strong> {c["week_reason"]}</p>
    <a href="{screen}/10-reserved-lunch.webp" data-zoom data-zoom-alt="{c["hold_alt"]}">{c["hold_link"]} <span aria-hidden="true">↗</span></a></div>'''
    if locale == "es-MX":
        feature_stem = "07-two-dinner-example"
        feature_title, feature_copy = "¿Tacos o sopa de tortilla?", c["compare_copy"]
        feature_alt, feature_link = c["compare_alt"], c["compare_link"]
        detail = f'''<details class="hp-proof-more"><summary>Ver el ejemplo de tres cenas en Estados Unidos</summary>
        {week_panel}<p>{c["example_copy"]}</p><a href="{screen}/09-three-dinners.webp" data-zoom data-zoom-alt="{c["example_alt"]}">{c["example_link"]} ↗</a></details>'''
    else:
        feature_stem = "09-three-dinners"
        feature_title, feature_copy = "One grocery list for three dinners", c["example_copy"]
        feature_alt, feature_link = c["example_alt"], c["example_link"]
        detail = f'''<details class="hp-proof-more"><summary>Open the menu and compare another dinner</summary>
        {week_panel}<p>{c["compare_copy"]}</p><a href="{screen}/07-two-dinner-example.webp" data-zoom data-zoom-alt="{c["compare_alt"]}">{c["compare_link"]} ↗</a></details>'''
    proof_base = f"{screen}/{feature_stem}-home"
    def arrow(key, text, fragment=""):
        return f'<a href="{route(key, locale)}{fragment}">{text}<span aria-hidden="true"> ↗</span></a>'
    def menu_link(key, en, es, fragment=""):
        return f'<li>{arrow(key,t(en,es),fragment)}</li>'

    diner_label = t("Dinner for {people}", "Cena para {people}")
    choices = "".join(
        f'<label><input type="radio" name="diners" value="{diners}"'
        f'{" checked" if diners == 4 else ""}><span>{diners} {c["people"]}</span></label>'
        for diners in (4, 5)
    )
    tools = "".join(
        f'<li><h3>{arrow(key, title)}</h3><p>{summary}</p></li>'
        for key, title, summary in c["tools"]
    )
    guides = "".join(f'<li>{arrow(key, label(key, locale))}</li>' for key in ("pantry", "list", "meals", "recipes", "receipt", "pickup"))
    kitchen_links = (
        menu_link("food", "Keep track of the food you use", "Lleva la cuenta de lo que usas")
        + menu_link("library", "Cook from a family recipe", "Cocina con una receta familiar")
        + menu_link("batch", "Cook twice for a week of dinners", "Cocina dos días para toda la semana")
        + menu_link("library", "Hand off a cooking step to another adult", "Encarga un paso de cocina a otra persona adulta", "#share-a-step")
    )
    shop_links = (
        menu_link("shopping", "Finish a partly filled grocery list", "Completa una compra que quedó pendiente")
        + menu_link("pricebook", "Compare the same basket at two stores", "Compara la misma compra en dos tiendas")
        + menu_link("period", "Set aside Saturday’s grocery money", "Aparta dinero para el súper del sábado")
        + menu_link("pickup", "Find a backup dinner after pickup", "Elige otra cena si el pedido llega incompleto", "#backup-dinner")
        + menu_link("shared", "See which groceries the other shopper picked", "Revisa qué productos tomó la otra persona")
    )
    steps = (
        ("pantry", t("Pantry", "Despensa")),
        ("dinner", t("Dinner", "Cena")),
        ("missing", t("Missing", "Faltante")),
        ("shop", t("Shop", "Compra")),
    )
    step_links = "".join(
        f'<a href="#taco-{key}" id="taco-tab-{key}">{name}</a>' for key, name in steps
    )

    def step_next(step, title):
        return f'<a class="hp-step-link" href="#taco-{step}">{title} <span aria-hidden="true">→</span></a>'

    def metric(label, value, field=None):
        attribute = f" {field}" if field else ""
        return f"<div><dt>{label}</dt><dd{attribute}>{value}</dd></div>"

    free = route("free", locale)
    availability = escape(app_store["availability"] if app_store else c["availability"])
    store_link = ""
    if app_store:
        url = escape(app_store["url"], quote=True)
        badge = escape(app_store["badge"], quote=True)
        store_link = f'<a class="hp-store-link" href="{url}"><img src="{badge}" alt="{c["store_alt"]}"></a>'

    app_note = t("iPhone app available", "App para iPhone disponible") if app_store else t(
        "iPhone release date pending", "App para iPhone aún sin fecha"
    )
    plans = t("Household", "Plan Hogar")
    offer = t("<strong>Planned U.S. price · USD 49.99 per year</strong> Up to two named adult planners. Apple shows the final price before purchase.",
              "<strong>En México todavía no se puede contratar el plan Hogar.</strong> El precio previsto en Estados Unidos es de USD 49.99 al año para un máximo de dos personas adultas con acceso a su nombre. Apple mostrará el precio antes de la compra.")
    return f'''
<div class="hp">
  <section class="hp-hero" id="tour" aria-labelledby="hp-headline">
    <header class="hp-hero-copy">
      <p class="hp-kicker">{t("Free web tools", "Herramientas web gratis")} · {app_note}</p>
      <h1 id="hp-headline">{t("Dinner starts in<br>your <em>pantry.</em>", "De tu despensa<br>a la <em>mesa.</em>")}</h1>
      <p class="hp-intro">{t("Have beans and tortillas? Find a dinner on this week’s menu and see what’s left to buy.", "¿Tienes tortillas y queso? Busca una cena en el menú de la semana y ve qué te falta comprar.")}</p>
      <nav class="hp-actions" aria-label="{t("Free web tools", "Herramientas web gratis")}">
        <a href="{route("meals", locale)}#ingredient-dinners" class="hp-button">{t("Find dinner with what I have", "Buscar una cena con lo que tengo")} <span aria-hidden="true">→</span></a>
        <div class="hp-shopping-actions">
          <a href="{list_url}#worksheet" class="hp-text-link">{t("Make a grocery list", "Haz tu lista del súper")}</a>
          <a href="{route("calculator", locale)}" class="hp-text-link">{t("Compare two packs", "Compara paquetes")}</a>
        </div>
      </nav>
    </header>
    <figure class="hp-hero-media"><div class="hp-recipe">
      <picture>
        <source media="(max-width: 720px)" type="image/avif" srcset="{image_set(photo + "-mobile", (440, 832, 1120), "avif")}" sizes="{photo_sizes}">
        <source type="image/avif" srcset="{image_set(photo + "-wide", (560, 832, 1280), "avif")}" sizes="{photo_sizes}">
        <source media="(max-width: 720px)" type="image/webp" srcset="{image_set(photo + "-mobile", (440, 832, 1120), "webp")}" sizes="{photo_sizes}">
        <img src="{photo}-800.webp" srcset="{image_set(photo, (480, 800, 1120), "webp")}" sizes="{photo_sizes}"
          width="1280" height="853" fetchpriority="high" alt="{t("Black bean tacos with radishes, cabbage, and lime.", "Tacos de frijoles negros con rábanos, col morada y limón.")}">
      </picture>
      <a class="hp-phone" href="{dinners}-1000.webp" data-zoom data-zoom-alt="{c["dinners_alt"]}" aria-label="{c["enlarge_dinners"]}">
        <img src="{dinners}-360.webp" srcset="{image_set(dinners, (240, 360, 640), "webp")}" sizes="{phone_sizes}"
          width="360" height="782" alt="{c["dinners_alt"]}">
      </a>
    </div><figcaption><span>{t("Dinner ideas on iPhone", "Ideas para cenar en el iPhone")}</span> <a href="#taco-night">{t("Try taco night", "Prueba la cena de tacos")} <span aria-hidden="true">↓</span></a></figcaption></figure>
  </section>

  <section class="hp-demo" id="taco-night" data-dinner-demo aria-labelledby="hp-tour-title"><div class="hp-wrap">
    <header class="hp-demo-intro">
      <p class="hp-kicker">{t("Interactive dinner demo", "Ejemplo interactivo")}</p>
      <h2 id="hp-tour-title">{t("Taco night, step by step.", "Noche de tacos, paso a paso.")}</h2>
      <p>{t("Eight tortillas, two saved for lunch. Will the rest feed four people? Try adding one more guest and check your shopping list.", "Hay ocho tortillas y apartaste dos para mañana. ¿Alcanzan las demás para cuatro? Agrega a una persona y revisa qué cambia en tu lista.")}</p>
    </header>
    <nav class="hp-steps" data-steps aria-label="{t("Taco night steps", "Pasos para la cena de tacos")}">{step_links}</nav>
    <div class="hp-step-panel" id="taco-pantry" data-step-panel aria-labelledby="taco-tab-pantry">
      <div class="hp-counter"><h3>{t("On the pantry shelf", "En tu despensa")}</h3><dl class="hp-counts">
        {metric(t("Corn tortillas", "Tortillas de maíz"), "8")}
        {metric(t("Saved for lunch", "Para el almuerzo"), "2", "data-held")}
        {metric(t("Free for dinner", "Disponibles para cenar"), "6", "data-available")}
      </dl></div>
      <div class="hp-step-copy"><h3>{t("What’s at home?", "¿Qué tienes en casa?")}</h3>
        <p>{t("Check how many tortillas are on hand and how many you can use. In the next step, you can keep two for tomorrow or use them tonight.", "Revisa cuántas tortillas hay y cuántas puedes usar. En el siguiente paso puedes ajustar lo que apartas para el almuerzo.")}</p>
        {step_next("dinner", t("Choose servings", "Elige las porciones"))}
      </div>
    </div>
    <div class="hp-step-panel" id="taco-dinner" data-step-panel aria-labelledby="taco-tab-dinner">
      <div class="hp-counter"><h3>{t("Tonight’s tacos", "Los tacos de hoy")}</h3>
        <dl class="hp-counts"><div><dt><details class="hp-diners"><summary><span data-diner-label data-pattern="{diner_label}">{diner_label.format(people=4)}</span></summary>
          <fieldset class="hp-choices" disabled><legend>{t("Diners · 2 tacos each", "Personas · 2 tacos por persona")}</legend>{choices}</fieldset></details></dt>
          <dd data-demand>8</dd></div>
          {metric(t("Tortillas per person", "Tortillas por persona"), "2")}
        </dl>
        <label class="hp-hold"><input type="checkbox" name="reserve-lunch" checked disabled>
          <span>{t("Save two for lunch", "Aparta dos para el almuerzo")}</span></label>
      </div>
      <div class="hp-step-copy"><h3>{t("Who’s coming?", "¿Cuántos van a cenar?")}</h3>
        <p>{t("Allow two tacos per person. Change the guest count or use the lunch tortillas for dinner.", "Calcula dos tacos por persona. Cambia el número de personas o usa las tortillas del almuerzo para la cena.")}</p>
        {step_next("missing", t("Check what’s missing", "Revisa qué falta"))}
      </div>
    </div>
    <div class="hp-step-panel" id="taco-missing" data-step-panel aria-labelledby="taco-tab-missing">
      <div class="hp-counter"><h3>{t("Corn tortillas", "Tortillas de maíz")}</h3><dl class="hp-counts">
        {metric(t("Needed for dinner", "Para la cena"), "8", "data-demand")}
        {metric(t("Available at home", "Disponibles en casa"), "6", "data-available")}
        {metric(t("Still to buy", "Por comprar"), "2", "data-shortfall")}
      </dl></div>
      <div class="hp-step-copy"><h3>{t("What’s missing?", "¿Qué falta?")}</h3>
        <p>{t("Subtract the tortillas you can use from the number dinner needs. Any you’ve saved for lunch stay off the table.", "Resta las tortillas disponibles en casa de las que necesitas para cenar. Las que apartaste para el almuerzo siguen guardadas.")}</p>
        {step_next("shop", t("See the shopping list", "Ver la lista del súper"))}
      </div>
    </div>
    <div class="hp-step-panel" id="taco-shop" data-step-panel aria-labelledby="taco-tab-shop">
      <div class="hp-counter hp-counter-result">
        <h3>{t("Shopping list", "Lista del súper")}</h3>
        <p class="hp-total" id="hp-needed" role="status" aria-atomic="true"><strong><span data-missing>2</span> tortillas</strong>
          <span>{t("to buy for dinner", "por comprar para la cena")}</span></p>
      </div>
      <div class="hp-step-copy"><h3>{t("Take it to the store.", "Lleva tu lista al súper.")}</h3>
        <p data-shop-summary data-covered="{t("You have enough tortillas for dinner. Open your list for anything else you need.", "Ya tienes suficientes tortillas para la cena. Abre tu lista para anotar lo demás que necesites.")}">{t("Add the missing tortillas to your own grocery list. Open Store mode when you’re ready to check them off.", "Agrega las tortillas que falten a tu propia lista del súper. Cuando vayas de compras, abre «En la tienda» para marcar lo que lleves.")}</p>
        <p class="hp-static" data-demo-fallback>{t("Six tortillas are free for dinner, so write two on your list.", "Quedan seis tortillas para cenar, así que anota dos en tu lista.")}</p>
        <a class="hp-result-link hp-step-link" data-list-link href="{list_url}#worksheet" aria-describedby="hp-needed"
          data-add="{t("Add to your list", "Agrega a tu lista")}" data-open="{t("Open your list", "Abre tu lista")}"><span data-link-text>{t("Open the printable list", "Abre la lista para imprimir")}</span><span aria-hidden="true">→</span></a>
        <a class="hp-shelf-question" href="{route("calculator", locale)}#pack-challenge">{t("Try an egg-pack price challenge", "Prueba el reto de los paquetes de huevo")} <span aria-hidden="true">→</span></a>
      </div>
    </div>
  </div></section>

  <section class="hp-wrap hp-guides" id="guides" aria-labelledby="hp-guides-title"><div class="hp-section-heading"><h2 id="hp-guides-title">{c["tools_title"]}</h2>
    {arrow("calculator",t("Play the shelf-price challenge", "Prueba el reto de los precios"),"#pack-challenge")}</div>
    <div class="hp-resources"><ul class="hp-tools">{tools}</ul>
    <nav class="hp-guide-nav" aria-labelledby="hp-guide-nav-title"><h3 id="hp-guide-nav-title">{c["read_more"]}</h3><ul>{guides}</ul></nav></div>
  </section>

  {feature_slider(locale)}
  <nav class="hp-plan-row" aria-label="{t("Explore the iPhone plans", "Conoce los planes para iPhone")}">
    <a href="{free}"><strong>{t("Free on iPhone", "Plan gratis para iPhone")}</strong><span>{t("Check off groceries offline. Send someone the items you still need.", "Marca lo que llevas aunque no haya señal. Manda por mensaje lo que te falta.")}</span><b aria-hidden="true">→</b></a>
    <a href="{household}"><strong>{t("Household Annual", "Plan Hogar anual")}</strong><span>{t("Reuse a week of dinners with up to two adult planners. Planned U.S. price $49.99/year.", "Guarden un menú para repetirlo entre dos personas adultas. Al lanzamiento, solo en Estados Unidos.")}</span><b aria-hidden="true">→</b></a>
  </nav>
  <p class="hp-share-note"><a href="{free}#free-household">{t("One dinner or a saved week? Compare plans", "¿Una cena o un menú para repetir? Compara los planes")} <span aria-hidden="true">→</span></a></p>
  <section class="hp-house" id="household" aria-labelledby="hp-house-title"><div class="hp-wrap hp-house-grid">
    <div class="hp-house-story"><p class="hp-kicker">{t("Household · Shared meal planning", "Plan Hogar · Comidas en familia")}</p>
      <h2 id="hp-house-title">{t("Two dinners off the calendar. One fewer bag of rice.", "Dos cenas menos. Una bolsa de arroz en vez de dos.")}</h2>
      <p>{t("Take Tuesday and Thursday off a saved menu. Each dinner needed 300 g of rice. How many bags still belong on the list?", "Quita del menú guardado las cenas del martes y del jueves. Cada cena llevaba 300 g de arroz. ¿Cuántas bolsas quedan en la lista?")}</p>
      <dl class="hp-rice"><div><dt>{t("Original list", "Lista original")}</dt><dd>1,000 g</dd></div><div><dt>{t("Without Tuesday dinner", "Sin el martes")}</dt><dd>700 g</dd></div><div><dt>{t("Without Tuesday or Thursday dinner", "Sin el martes ni el jueves")}</dt><dd>400 g</dd></div></dl>
      <p>{t("One 500 g bag now covers Wednesday’s 100 g, the 100 g you added yourself and the 200 g promised for lunch.", "Ahora una bolsa de 500 g alcanza para los 100 g del miércoles, los 100 g que agregaste a mano y los 200 g apartados para el almuerzo.")}</p>
      <p>{t("Before shopping, the adult in charge can review the new bag count and confirm the change in the shared draft. This needs an active Household seat and an internet connection.", "Antes de ir al súper, quien se encarga de la compra puede revisar cuántas bolsas llevar y confirmar el cambio en el borrador. Necesita un lugar activo en el plan Hogar y conexión a internet.")}</p>
      <a class="hp-story-link" href="{household}#saved-week">{t("Try skipping two dinners", "Prueba qué pasa si quitas dos cenas")} <span aria-hidden="true">→</span></a>
      <p class="hp-offer">{offer}</p>
    </div>
    <section class="hp-house-example"><p class="hp-kicker">{t("U.S. Household example on iPhone", "Ejemplo gratuito en pesos mexicanos")}</p><h3>{feature_title}</h3>
      <a class="hp-sample" href="{screen}/{feature_stem}.webp" data-zoom data-zoom-alt="{feature_alt}" aria-label="{feature_link}"><span class="hp-proof-window">
        <img src="{proof_base}-360.webp" srcset="{image_set(proof_base, (360, 720, 1080), "webp")}"
          sizes="auto, (max-width: 750px) min(88vw, 526px), 396px" alt="{feature_alt}" width="360" height="169" loading="lazy" decoding="async"></span>
        <span class="hp-enlarge">{feature_link} <span aria-hidden="true">↗</span></span></a>
      <p>{feature_copy}</p>{detail}
    </section></div>
  </section>

  <section class="hp-native" id="inside-iphone" aria-labelledby="inside-title"><div class="hp-wrap">
    <div class="hp-section-heading"><h2 id="inside-title">{t("From the kitchen to the checkout.", "De la cocina a la caja del súper.")}</h2>
      {arrow("features",t("All iPhone features", "Todas las funciones para iPhone"))}</div>
    <div class="hp-chapters"><article class="hp-chapter">{chapter_photo("chapter-tomato-eggs", t("Scrambled eggs with tomato on a plate.", "Un plato de huevos revueltos con jitomate."))}
      <div><h3>{t("Decide what to cook", "Elige qué cocinar")}</h3><ul>{kitchen_links}</ul></div></article>
      <article class="hp-chapter">{chapter_photo("chapter-grocery-packs", "")}
      <div><h3>{t("Decide what to buy", "Elige qué comprar")}</h3><ul>{shop_links}</ul></div></article></div>
  </div></section>

  <section class="hp-availability" aria-labelledby="hp-app-title"><div class="hp-wrap"><p class="hp-kicker">{c["app_label"]}</p><h2 id="hp-app-title">{t("iPhone availability", "Disponibilidad para iPhone")}</h2>
    <div class="hp-app-grid"><div><h3>{c["free_title"]}</h3><p>{c["free"]}</p><p>{availability}</p>{store_link}
      <a class="hp-text-link" href="{free}">{c["free_help"]}</a></div>
    <div><h3>{plans}</h3><p>{c["house_plan"]}</p><p>{local(locale, *HOUSEHOLD_STOREFRONT_NOTE)}</p>
      {arrow("household",t("See the annual plan", "Consulta el plan anual"))}
      <a class="hp-membership-screen" href="{screen}/household-membership.webp" data-zoom data-zoom-alt="{t("The iPhone membership screen explains the annual Household plan and its two named adult planning seats.", "La pantalla de membresía del iPhone explica el plan Hogar anual y el acceso de dos personas adultas a la planeación.")}">{t("View the iPhone membership screen", "Ver la pantalla de membresía del iPhone")} <span aria-hidden="true">↗</span></a></div></div>
    <a class="hp-button hp-planner-link" href="{route("meals", locale)}#weekly-menu">{c["try_week"]} <span aria-hidden="true">→</span></a>
  </div></section><script src="/assets/home.js" defer></script></div>'''
