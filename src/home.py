"""Bilingual pantry-to-dinner homepage and its progressively enhanced example."""

from html import escape

from responsive_media import SCREEN_WIDTHS
from routes import HOUSEHOLD_STOREFRONT_NOTE, label, local, route


COPY = {
    "en-US": {
        "pantry_alt": "Food at home on iPhone. The cupboard lists black beans, 2 units, limes, 3 units, and tortillas, 8 units.",
        "enlarge_pantry": "Enlarge the pantry screen",
        "demo_label": "Try the dinner example",
        "demo_title": "Are there enough tortillas?",
        "demo_intro": "Allow two tortillas per person. You have eight at home, but two are set aside for tomorrow’s lunch.",
        "diners": "People at dinner",
        "people": "people",
        "ledger": "Tortillas for taco night",
        "tonight_count": "Needed for dinner",
        "at_home": "Already at home",
        "for_lunch": "Set aside for lunch",
        "need": "Tortillas to buy",
        "calculation": "{diners} people need {demand} tortillas. You can use 6 of the 8 at home for dinner.",
        "add_to_list": "Add {count} tortillas to my grocery list",
        "week_title": "Three nights on the calendar",
        "week_headings": ("Night", "Dinner"),
        "nights": (("Dec 2", "Arroz"), ("Dec 3", "Tacos"), ("Dec 4", "Bean soup")),
        "week_result": "One serving of Arroz stays reserved for lunch.",
        "week_reason": "The list already calls for 8 peppers. The dinners add 12. That takes three packs of 8, two more packs than the original list.",
        "hold_link": "See the reserved lunch on iPhone",
        "hold_alt": "The planner setup shows one serving of Arroz reserved for lunch and three saved recipes selected.",
        "example_copy": "The known grocery subtotal is USD 7.20 before taxes, fees, and pantry deductions. Beans still need a price. Enter the prices you see when you plan your own trip.",
        "example_alt": "The real three-dinner result lists Arroz, Tacos, and Bean soup on December 2–4. The known subtotal is USD 7.20. One grocery still needs a price.",
        "example_link": "Enlarge the three-dinner result",
        "compare_copy": "In the app’s separate sample for two, tortilla soup costs USD 0.50 less than tacos for the priced items. Beans still need a price in both baskets.",
        "compare_alt": "The two-dinner sample shows tacos at a known subtotal of USD 4.00, two four-packs of tortillas, and a missing price for beans.",
        "compare_link": "Enlarge the two-dinner comparison",
        "tools_title": "For your next grocery trip.",
        "tools": (
            ("scaler", "Scale a recipe for dinner and lunch", "Adjust your ingredients for the people eating tonight and the portions you want to save."),
            ("secondstore", "Is a second store worth the trip?", "See how much the lower grocery prices save after the extra travel and time."),
            ("estimate", "Estimate a grocery trip", "Enter the items, quantities, and prices you expect to pay."),
            ("calculator", "Compare two packs", "Use the shelf prices to see the cost of buying enough."),
        ),
        "read_more": "Explore the guides",
        "app_label": "Room in the Cart for iPhone",
        "free_title": "Free",
        "free": "Plan dinner manually and keep one reusable dinner. Your local grocery list and pack comparisons work offline without an account.",
        "house_plan": "Plan several dinners and reuse a rotation. The adult who buys Household manages the annual subscription and names up to two adults who can plan meals.",
        "free_help": "How free access works",
        "try_week": "Try the free weekly planner",
        "availability": "The free iPhone app is planned for the United States and Mexico. A release date has yet to be announced.",
        "store_alt": "Download on the App Store",
    },
    "es-MX": {
        "pantry_alt": "Comida en casa en el iPhone. En la alacena hay frijoles negros, 2 unidades, limones, 3 unidades, y tortillas, 8 unidades.",
        "enlarge_pantry": "Ampliar la captura de la despensa",
        "demo_label": "Prueba el ejemplo",
        "demo_title": "¿Alcanzan las tortillas?",
        "demo_intro": "Calcula dos tortillas por persona. Hay ocho en casa y apartaste dos para el almuerzo de mañana.",
        "diners": "¿Cuántas personas van a cenar?",
        "people": "personas",
        "ledger": "Tortillas para la cena",
        "tonight_count": "Se necesitan para cenar",
        "at_home": "Ya hay en casa",
        "for_lunch": "Apartadas para el almuerzo",
        "need": "Tortillas por comprar",
        "calculation": "Para {diners} personas necesitas {demand} tortillas. De las 8 que hay en casa, puedes usar 6 para la cena.",
        "add_to_list": "Agregar {count} tortillas a mi lista del súper",
        "week_title": "Tres noches en el calendario",
        "week_headings": ("Día", "Cena"),
        "nights": (("2 dic", "Arroz"), ("3 dic", "Tacos"), ("4 dic", "Bean soup (sopa de frijoles)")),
        "week_result": "Una porción de Arroz queda apartada para el almuerzo.",
        "week_reason": "La lista ya incluye 8 pimientos y las cenas llevan otros 12. Se necesitan tres paquetes de 8, dos más que para la lista original.",
        "hold_link": "Ver la porción apartada en el iPhone",
        "hold_alt": "En la configuración del plan se ve una porción de Arroz apartada para el almuerzo y tres recetas seleccionadas.",
        "example_copy": "Este ejemplo de Estados Unidos usa dólares. El subtotal conocido es de USD 7.20 antes de impuestos, cargos y ajustes por lo que hay en la despensa. Falta el precio de los frijoles.",
        "example_alt": "El resultado muestra Arroz, Tacos y Bean soup (sopa de frijoles) del 2 al 4 de diciembre. El subtotal conocido es de USD 7.20 y falta el precio de un producto.",
        "example_link": "Ampliar el resultado de las tres cenas",
        "compare_copy": "En el ejemplo para dos personas de la app, los productos con precio para la sopa de tortilla cuestan MXN 5.00 menos que los de los tacos. En ambas opciones falta el precio de los frijoles.",
        "compare_alt": "En el ejemplo de dos cenas, el subtotal conocido de los tacos es de MXN 30.00. Se necesitan dos paquetes de cuatro tortillas y falta el precio de los frijoles.",
        "compare_link": "Ampliar la comparación de dos cenas",
        "tools_title": "Para tu próxima ida al súper.",
        "tools": (
            ("scaler", "Ajusta las porciones de una receta", "Calcula los ingredientes para la cena de hoy y las porciones que quieres guardar para mañana."),
            ("secondstore", "¿Conviene ir a otra tienda?", "Compara lo que ahorras en la compra con lo que te cuesta dar otra vuelta."),
            ("estimate", "Calcula cuánto gastarás en el súper", "Prueba el ejemplo en pesos mexicanos (MXN) y cámbialo con los precios de tu tienda."),
            ("calculator", "Compara dos paquetes", "Compara dos precios en pesos mexicanos (MXN) y calcula cuánto cuesta llevar suficiente."),
        ),
        "read_more": "Consulta las guías",
        "app_label": "Room in the Cart para iPhone",
        "free_title": "Plan gratuito",
        "free": "Planea la cena a mano y guarda una para volver a usarla. En tu iPhone, la lista del súper y el comparador de paquetes funcionan sin conexión y sin cuenta.",
        "house_plan": "Planea varias cenas y vuelve a usar tus menús. La persona adulta que compre el plan Hogar administrará la suscripción anual y podrá asignar el acceso a un máximo de dos personas adultas, cada una por su nombre.",
        "free_help": "Cómo funciona el acceso gratuito",
        "try_week": "Prueba el planificador semanal gratuito",
        "availability": "El lanzamiento de la app gratuita para iPhone está previsto para México y Estados Unidos. Aún no se ha anunciado la fecha.",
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
    food = route("food", locale)
    household = route("household", locale)
    pantry = f"/assets/screens/{locale}/01-pantry.webp"
    screen = f"/assets/screens/{locale}"
    list_url = route("list", locale)
    mobile_photo = "/assets/taco-table-mobile"
    wide_photo = "/assets/taco-table-wide"
    wide_sizes = "(min-width: 1696px) 933px, (max-width: 1020px) 52.5vw, 55vw"
    # Match the CSS frame minus its padding and border, including with larger default text.
    pantry_sizes = (
        "(max-width: 750px) calc(clamp(7.125rem, 31vw, 11.5rem) - .5rem - 4px), "
        "(max-width: 1020px) calc(clamp(7.7rem, 14.5vw, 9.2rem) - .5rem - 4px), "
        "calc(clamp(8.9rem, 13.8vw, 13.9rem) - .5rem - 4px)"
    )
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
        feature_title, feature_copy = "Three dinners in one basket", c["example_copy"]
        feature_alt, feature_link = c["example_alt"], c["example_link"]
        detail = f'''<details class="hp-proof-more"><summary>Open the menu and compare another dinner</summary>
        {week_panel}<p>{c["compare_copy"]}</p><a href="{screen}/07-two-dinner-example.webp" data-zoom data-zoom-alt="{c["compare_alt"]}">{c["compare_link"]} ↗</a></details>'''
    proof_base = f"{screen}/{feature_stem}-home"
    def arrow(key, text, fragment=""):
        return f'<a href="{route(key, locale)}{fragment}">{text}<span aria-hidden="true"> ↗</span></a>'
    def menu_link(key, en, es, fragment=""):
        return f'<li>{arrow(key,t(en,es),fragment)}</li>'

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
        + menu_link("shared", "See which groceries the other shopper picked", "Revisa qué productos tomó la otra persona")
    )
    membership_help = ("https://help.roominthecart.com/support?lang=es#household-es"
                       if locale == "es-MX" else "https://help.roominthecart.com/support#household-en")
    availability = escape(app_store["availability"] if app_store else c["availability"])
    store_link = ""
    if app_store:
        url = escape(app_store["url"], quote=True)
        badge = escape(app_store["badge"], quote=True)
        store_link = f'<a class="hp-store-link" href="{url}"><img src="{badge}" alt="{c["store_alt"]}"></a>'

    plans = t("Household", "Plan Hogar")
    primary, secondary = (("Eight tortillas.", "Dinner for four?") if locale == "en-US" else ("Ocho tortillas.", "¿Alcanzan?"))
    lead = t(f'Open your <a href="{food}">pantry</a>. Save two tortillas for tomorrow’s lunch. At two tacos per person, you only need to buy two more for tonight.',
             f'Hoy cenan cuatro. Aparta dos tortillas de tu <a href="{food}">despensa</a> para el almuerzo de mañana. Para servir dos tacos por persona, solo necesitas comprar dos tortillas más.')
    pantry_caption = t("Black bean tacos", "Tacos de frijoles negros")
    plan_money = t("USD 49.99 per year", "USD 49.99 al año")
    return f'''
<div class="hp">
  <section class="hp-hero" aria-labelledby="hp-headline"><div class="hp-hero-grid">
    <div class="hp-hero-copy"><p class="hp-kicker">{t("Pantry and meal planning for iPhone", "Despensa y plan de comidas para iPhone")}</p>
      <h1 id="hp-headline">{primary} <em>{secondary}</em></h1><p class="hp-lead">{lead}</p>
      <div class="hp-hero-actions"><a class="hp-button" href="#taco-night">{t("Try taco night", "Prueba los tacos")} <span aria-hidden="true">↓</span></a>
        <a class="hp-hero-secondary" href="{household}">{t("Explore Household", "Ver el plan Hogar")} <span aria-hidden="true">↗</span></a></div>
    </div>
    <div class="hp-stage"><figure class="hp-recipe"><picture>
      <source media="(max-width: 750px)" type="image/avif" srcset="{image_set(mobile_photo, (440, 832, 1120), "avif")}" sizes="100vw" width="440" height="330">
      <source media="(max-width: 750px)" srcset="{image_set(mobile_photo, (440, 832, 1120), "webp")}" sizes="100vw" width="440" height="330">
      <source type="image/avif" srcset="{image_set(wide_photo, (560, 832, 1280), "avif")}" sizes="{wide_sizes}">
      <img src="/assets/taco-table-800.webp" srcset="{image_set("/assets/taco-table", (480, 800, 1120), "webp")}"
        sizes="{wide_sizes}" width="800" height="533" fetchpriority="high"
        alt="{t("Black bean tacos topped with shredded cabbage, radish and cilantro, with a cut lime on the plate.", "Tacos de frijoles negros con col morada, rábano y cilantro, acompañados de limón.")}">
      </picture><figcaption>{pantry_caption}</figcaption></figure>
      <a class="hp-phone" href="{pantry}" data-zoom data-zoom-alt="{c["pantry_alt"]}" aria-label="{c["enlarge_pantry"]}">
      <img src="{screen}/01-pantry-320.webp" srcset="{image_set(f'{screen}/01-pantry', (160, *SCREEN_WIDTHS), 'webp')}" sizes="{pantry_sizes}" alt="{c["pantry_alt"]}" width="1206" height="2622"></a>
    </div></div>
  </section>
  <nav class="hp-shortcuts" aria-label="{t("Free web tools", "Herramientas web gratuitas")}"><div class="hp-wrap">
    <strong>{t("Free web tools", "Herramientas web gratis")}</strong>
    {arrow("meals",t("Plan the week", "Planea la semana"),"#weekly-menu")}
    {arrow("estimate",t("Estimate a grocery trip", "Calcula tu compra"))}
    {arrow("calculator",t("Compare two packs", "Compara dos paquetes"))}
  </div></nav>

  <section class="hp-house" id="household" aria-labelledby="hp-house-title"><div class="hp-wrap hp-house-grid">
    <div class="hp-house-story"><p class="hp-kicker">{t("Household · Shared meal planning", "Plan Hogar · Comidas en familia")}</p>
      <h2 id="hp-house-title">{t("Two dinners off the calendar. One fewer bag of rice.", "Dos cenas menos. Una bolsa de arroz en vez de dos.")}</h2>
      <p>{t("Tuesday and Thursday change. Each dinner needed 300 g of rice. If you’re the assigned shopper on a connected draft shop, you can review the two cancellations and the new pack count before confirming.", "Cambian los planes del martes y del jueves. Cada cena llevaba 300 g de arroz. Si tienes a tu cargo la compra compartida y sigue en borrador, conéctate para revisar las dos cancelaciones y cuántas bolsas quedan por comprar antes de confirmar.")}</p>
      <dl class="hp-rice"><div><dt>{t("Original list", "Lista original")}</dt><dd>1,000 g</dd></div><div><dt>{t("After Tuesday", "Sin el martes")}</dt><dd>700 g</dd></div><div><dt>{t("After Thursday", "Sin el jueves")}</dt><dd>400 g</dd></div></dl>
      <p>{t("One 500 g bag now covers Wednesday’s 100 g, the 100 g you added yourself and the 200 g promised for lunch.", "Ahora una bolsa de 500 g alcanza para los 100 g del miércoles, los 100 g que agregaste a mano y los 200 g apartados para el almuerzo.")}</p>
      <a class="hp-story-link" href="{household}#saved-week">{t("See how to change a saved week", "Mira cómo ajustar una semana guardada")} <span aria-hidden="true">→</span></a>
      <p class="hp-offer"><strong>{t("Planned U.S. price", "Precio previsto en EE. UU.")} · {plan_money}</strong>
      {t("Up to two named adult planners. U.S. first. Apple shows the final price before purchase.", "Hasta dos personas adultas con acceso a la planeación. Primero en EE. UU. En México aún no se puede contratar. Apple mostrará el precio vigente antes de la compra.")}</p>
    </div>
    <aside class="hp-house-example"><p class="hp-kicker">{t("U.S. Household example on iPhone", "Ejemplo gratuito en pesos mexicanos")}</p><h3>{feature_title}</h3>
      <a class="hp-sample" href="{screen}/{feature_stem}.webp" data-zoom data-zoom-alt="{feature_alt}" aria-label="{feature_link}"><span class="hp-proof-window">
        <img src="{proof_base}-360.webp" srcset="{image_set(proof_base, (360, 720, 1080), "webp")}"
          sizes="auto, (max-width: 750px) min(88vw, 526px), 396px" alt="{feature_alt}" width="360" height="169" loading="lazy" decoding="async"></span>
        <span class="hp-enlarge">{feature_link} <span aria-hidden="true">↗</span></span></a>
      <p>{feature_copy}</p>{detail}
    </aside></div>
  </section>

  <section class="hp-wrap hp-tour" id="tour" aria-labelledby="hp-tour-title"><section class="hp-demo" id="taco-night" data-dinner-demo data-calculation="{c["calculation"]}">
    <div class="hp-demo-copy"><p class="hp-kicker">{c["demo_label"]}</p><h2 id="hp-tour-title">{c["demo_title"]}</h2><p>{c["demo_intro"]}</p>
      <fieldset class="hp-choices" hidden><legend>{c["diners"]}</legend>{choices}</fieldset></div>
    <div class="hp-ledger"><h3>{c["ledger"]}</h3><dl>
      <div><dt>{c["tonight_count"]}</dt><dd data-demand>8</dd></div><div><dt>{c["at_home"]}</dt><dd>8</dd></div>
      <div><dt>{c["for_lunch"]}</dt><dd>2</dd></div>
      <div class="hp-total" aria-live="polite" aria-atomic="true"><dt>{c["need"]}</dt><dd data-missing>2</dd></div></dl>
      <p class="hp-arithmetic" data-arithmetic>{c["calculation"].format(diners=4, demand=8)}</p>
      <a class="hp-text-link" data-list-link data-label="{c["add_to_list"]}" href="{list_url}?tortillas=2#worksheet">{c["add_to_list"].format(count=2)}</a></div>
  </section><a class="hp-next-story" href="{route("pickup", locale)}#backup-dinner">{t("Find a backup dinner when the pickup comes up short", "Busca otra cena si el pedido llega incompleto")} <span aria-hidden="true">↗</span></a></section>

  <section class="hp-native" id="inside-iphone" aria-labelledby="inside-title"><div class="hp-wrap">
    <div class="hp-section-heading"><h2 id="inside-title">{t("From the kitchen to the checkout.", "De la cocina a la caja del súper.")}</h2>
      {arrow("features",t("All iPhone features", "Todas las funciones para iPhone"))}</div>
    <div class="hp-chapters"><article class="hp-chapter">{chapter_photo("chapter-tomato-eggs", t("Scrambled eggs with tomato on a plate.", "Un plato de huevos revueltos con jitomate."))}
      <div><h3>{t("Decide what to cook", "Elige qué cocinar")}</h3><ul>{kitchen_links}</ul></div></article>
      <article class="hp-chapter">{chapter_photo("chapter-grocery-packs", "")}
      <div><h3>{t("Decide what to buy", "Elige qué comprar")}</h3><ul>{shop_links}</ul></div></article></div>
  </div></section>

  <section class="hp-wrap hp-guides" id="guides" aria-labelledby="hp-guides-title"><div class="hp-section-heading"><h2 id="hp-guides-title">{c["tools_title"]}</h2>
    {arrow("calculator",t("Play the shelf-price challenge", "Prueba el reto de los precios"),"#pack-challenge")}</div>
    <div class="hp-resources"><ul class="hp-tools">{tools}</ul>
    <nav class="hp-guide-nav" aria-labelledby="hp-guide-nav-title"><h3 id="hp-guide-nav-title">{c["read_more"]}</h3><ul>{guides}</ul></nav></div>
  </section>

  <section class="hp-availability" aria-labelledby="hp-app-title"><div class="hp-wrap"><p class="hp-kicker">{c["app_label"]}</p><h2 id="hp-app-title">{t("iPhone availability", "Disponibilidad para iPhone")}</h2>
    <div class="hp-app-grid"><div><h3>{c["free_title"]}</h3><p>{c["free"]}</p><p>{availability}</p>{store_link}
      <a class="hp-text-link" href="{membership_help}">{c["free_help"]}</a></div>
    <div><h3>{plans}</h3><p>{c["house_plan"]}</p><p>{local(locale, *HOUSEHOLD_STOREFRONT_NOTE)}</p>
      {arrow("household",t("See the annual plan", "Consulta el plan anual"))}
      <a class="hp-membership-screen" href="{screen}/household-membership.webp" data-zoom data-zoom-alt="{t("The iPhone membership screen explains the annual Household plan and its two named adult planning seats.", "La pantalla de membresía del iPhone explica el plan Hogar anual y el acceso de dos personas adultas a la planeación.")}">{t("View the iPhone membership screen", "Ver la pantalla de membresía del iPhone")} <span aria-hidden="true">↗</span></a></div></div>
    <a class="hp-button hp-planner-link" href="{route("meals", locale)}#weekly-menu">{c["try_week"]} <span aria-hidden="true">→</span></a>
  </div></section><script src="/assets/home.js" defer></script></div>'''
