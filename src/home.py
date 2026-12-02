"""Bilingual pantry-to-dinner homepage and its progressively enhanced example."""

from html import escape

from responsive_media import screen_sources
from routes import label, local, route


COPY = {
    "en-US": {
        "descriptor": "Food and family meal planning for iPhone",
        "headline": ("From your", "fridge", "to", "the table."),
        "explore": "Try taco night",
        "web_planner": "Free web planner",
        "pantry_alt": "Food at home on iPhone. The cupboard lists black beans, 2 units, limes, 3 units, and tortillas, 8 units.",
        "enlarge_pantry": "Enlarge the pantry screen",
        "tonight": "Tonight’s dinner",
        "dinner": "Black bean tacos",
        "tour_label": "Inside the app",
        "tour_title": ("A taco night", "walkthrough."),
        "tour_intro": "You already have most of dinner. Here’s how a quick cupboard check turns into a shorter shopping list.",
        "steps": (
            ("Check the cupboard", "Black beans, limes, and tortillas are already at home."),
            ("Write the list", "Set aside two tortillas for lunch and list the extras you need for dinner."),
            ("Shop for dinner", "Check off each grocery as it goes in your cart."),
        ),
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
        "sample": "Illustrative shopping list",
        "add_to_list": "Add {count} tortillas to my grocery list",
        "house_label": "Household",
        "house_title": "Plan three dinners together.",
        "house_copy": "With the planned annual subscription, two adults can plan meals together. See how three saved dinners change the packs on the list while keeping a serving for lunch.",
        "week_title": "Three nights on the calendar",
        "week_note": "Saved dinners in this example",
        "week_headings": ("Night", "Dinner"),
        "nights": (("Dec 2", "Arroz"), ("Dec 3", "Tacos"), ("Dec 4", "Bean soup")),
        "week_result": "One serving of Arroz stays reserved for lunch.",
        "week_reason": "The list already calls for 8 peppers. The dinners add 12. That takes three packs of 8, two more packs than the original list.",
        "hold_link": "See the reserved lunch on iPhone",
        "hold_alt": "The planner setup shows one serving of Arroz reserved for lunch and three saved recipes selected.",
        "example_label": "U.S. Household example on iPhone",
        "example_title": "What will the basket cost?",
        "example_copy": "The known grocery subtotal is USD 7.20 before taxes, fees, and pantry deductions. Beans still need a price. Enter the prices you see when you plan your own trip.",
        "example_alt": "The real three-dinner result lists Arroz, Tacos, and Bean soup on December 2–4. The known subtotal is USD 7.20. One grocery still needs a price.",
        "example_link": "Enlarge the three-dinner result",
        "compare_title": "Compare two dinners",
        "compare_copy": "In the app’s separate sample for two, tortilla soup costs USD 0.50 less than tacos for the priced items. Beans still need a price in both baskets.",
        "compare_alt": "The two-dinner sample shows tacos at a known subtotal of USD 4.00, two four-packs of tortillas, and a missing price for beans.",
        "compare_link": "Enlarge the two-dinner comparison",
        "tools_label": "Tools and guides",
        "tools_title": "For your next grocery trip.",
        "tools": (
            ("scaler", "Scale a recipe for dinner and lunch", "Adjust your ingredients for the people eating tonight and the portions you want to save."),
            ("secondstore", "Is a second store worth the trip?", "See how much the lower grocery prices save after the extra travel and time."),
            ("estimate", "Estimate a grocery trip", "Enter the items, quantities, and prices you expect to pay."),
            ("calculator", "Compare two packs", "Use the shelf prices to see the cost of buying enough."),
        ),
        "read_more": "Explore the guides",
        "app_label": "Room in the Cart for iPhone",
        "app_title": "Start with one dinner.",
        "free_title": "Free",
        "free": "Plan dinner manually and keep one reusable dinner. Your local grocery list and pack comparisons work offline without an account.",
        "house_plan": "Plan several dinners and reuse a rotation. The adult who buys Household manages the annual subscription and names up to two adults who can plan meals.",
        "annual_price": "If Household is offered in your region, Apple shows the annual price before you confirm.",
        "free_help": "How free access works",
        "house_help": "Membership and billing",
        "try_week": "Try the free weekly planner",
        "availability": "The free iPhone app is planned for the United States and Mexico. A release date has yet to be announced.",
        "house_availability": "Household is planned for the United States first.",
        "store_alt": "Download on the App Store",
    },
    "es-MX": {
        "descriptor": "Despensa y comidas en familia para iPhone",
        "headline": ("De tu", "refri", "a", "la mesa."),
        "explore": "Prueba los tacos",
        "web_planner": "Planificador web gratis",
        "pantry_alt": "Comida en casa en el iPhone. En la alacena hay frijoles negros, 2 unidades, limones, 3 unidades, y tortillas, 8 unidades.",
        "enlarge_pantry": "Ampliar la captura de la despensa",
        "tonight": "Para cenar",
        "dinner": "Tacos de frijoles negros",
        "tour_label": "Así funciona",
        "tour_title": ("Hoy cenamos", "tacos."),
        "tour_intro": "Ya tienes casi todo para la cena. Revisa la despensa y haz una lista con lo que vas a comprar.",
        "steps": (
            ("Revisa la despensa", "Ya tienes frijoles negros, limones y tortillas en casa."),
            ("Haz tu lista", "Aparta dos tortillas para mañana y anota las que falten para la cena."),
            ("Ve al súper", "Marca cada producto al ponerlo en el carrito."),
        ),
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
        "sample": "Lista del súper de ejemplo",
        "add_to_list": "Agregar {count} tortillas a mi lista del súper",
        "house_label": "Plan Hogar",
        "house_title": "Planea tres cenas a la vez.",
        "house_copy": "La suscripción anual prevista permitirá que dos personas adultas planeen sus comidas juntas. Mira cómo cambian los paquetes de la lista al preparar tres cenas y apartar una porción para el almuerzo.",
        "week_title": "Tres noches en el calendario",
        "week_note": "Cenas guardadas en este ejemplo",
        "week_headings": ("Día", "Cena"),
        "nights": (("2 dic", "Arroz"), ("3 dic", "Tacos"), ("4 dic", "Bean soup (sopa de frijoles)")),
        "week_result": "Una porción de Arroz queda apartada para el almuerzo.",
        "week_reason": "La lista ya incluye 8 pimientos y las cenas llevan otros 12. Se necesitan tres paquetes de 8, dos más que para la lista original.",
        "hold_link": "Ver la porción apartada en el iPhone",
        "hold_alt": "En la configuración del plan se ve una porción de Arroz apartada para el almuerzo y tres recetas seleccionadas.",
        "example_label": "Plan Hogar · Ejemplo de Estados Unidos",
        "example_title": "¿Cuánto costará la compra?",
        "example_copy": "Este ejemplo de Estados Unidos usa dólares. El subtotal conocido es de USD 7.20 antes de impuestos, cargos y ajustes por lo que hay en la despensa. Falta el precio de los frijoles.",
        "example_alt": "El resultado muestra Arroz, Tacos y Bean soup (sopa de frijoles) del 2 al 4 de diciembre. El subtotal conocido es de USD 7.20 y falta el precio de un producto.",
        "example_link": "Ampliar el resultado de las tres cenas",
        "compare_title": "Compara dos cenas",
        "compare_copy": "En el ejemplo para dos personas de la app, los productos con precio para la sopa de tortilla cuestan MXN 5.00 menos que los de los tacos. En ambas opciones falta el precio de los frijoles.",
        "compare_alt": "En el ejemplo de dos cenas, el subtotal conocido de los tacos es de MXN 30.00. Se necesitan dos paquetes de cuatro tortillas y falta el precio de los frijoles.",
        "compare_link": "Ampliar la comparación de dos cenas",
        "tools_label": "Herramientas y guías",
        "tools_title": "Para tu próxima ida al súper.",
        "tools": (
            ("scaler", "Ajusta las porciones de una receta", "Calcula los ingredientes para la cena de hoy y las porciones que quieres guardar para mañana."),
            ("secondstore", "¿Conviene ir a otra tienda?", "Compara lo que ahorras en la compra con lo que te cuesta dar otra vuelta."),
            ("estimate", "Calcula cuánto gastarás en el súper", "Prueba el ejemplo en pesos mexicanos (MXN) y cámbialo con los precios de tu tienda."),
            ("calculator", "Compara dos paquetes", "Compara dos precios en pesos mexicanos (MXN) y calcula cuánto cuesta llevar suficiente."),
        ),
        "read_more": "Consulta las guías",
        "app_label": "Room in the Cart para iPhone",
        "app_title": "Empieza con una cena.",
        "free_title": "Plan gratuito",
        "free": "Planea la cena a mano y guarda una para volver a usarla. En tu iPhone, la lista del súper y el comparador de paquetes funcionan sin conexión y sin cuenta.",
        "house_plan": "Planea varias cenas y vuelve a usar tus menús. La persona adulta que compre el plan Hogar administrará la suscripción anual y podrá asignar el acceso a un máximo de dos personas adultas, cada una por su nombre.",
        "annual_price": "Si el plan se ofrece en tu región, Apple te mostrará el precio anual antes de que confirmes la compra.",
        "free_help": "Cómo funciona el acceso gratuito",
        "house_help": "Membresía y cobros",
        "try_week": "Prueba el planificador semanal gratuito",
        "availability": "El lanzamiento de la app gratuita para iPhone está previsto para México y Estados Unidos. Aún no se ha anunciado la fecha.",
        "house_availability": "El plan Hogar está previsto primero para Estados Unidos.",
        "store_alt": "Descárgala en el App Store",
    },
}

STEP_ICONS = (
    '<path d="M5 3.5h18v21H5zM14 3.5v21M10.5 12v3m7-3v3M7 24.5v1m14-1v1"/>',
    '<path d="M5.5 4.5h17v20h-17zM9 10h2m3 0h5M9 15h2m3 0h5M9 20h2m3 0h5"/>',
    '<path d="m3 4 3 1 3.2 13h13L25 8H7.4m2.7 6h12"/><circle cx="11" cy="23" r="1.3"/><circle cx="21" cy="23" r="1.3"/>',
)


def render(locale, app_store=None):
    """A verified storefront offer may supply the local URL, badge and availability."""
    t = lambda en, es: local(locale, en, es)
    c = COPY[locale]
    lead, middle, last, accent = c["headline"]
    pantry = f"/assets/screens/{locale}/01-pantry.webp"
    result = f"/assets/screens/{locale}/09-three-dinners.webp"
    held_lunch = f"/assets/screens/{locale}/10-reserved-lunch.webp"
    comparison = f"/assets/screens/{locale}/07-two-dinner-example.webp"
    steps = "".join(
        f'<li><svg viewBox="0 0 28 28" aria-hidden="true">{icon}</svg>'
        f'<h3>{title}</h3><p>{detail}</p></li>'
        for icon, (title, detail) in zip(STEP_ICONS, c["steps"])
    )
    tools = "".join(
        f'<li><h3><a href="{route(key, locale)}">{title}<span aria-hidden="true"> ↗</span></a></h3>'
        f'<p>{detail}</p></li>'
        for key, title, detail in c["tools"]
    )
    challenge_label = local(locale, "Play the shelf-price challenge", "Prueba el reto de los precios")
    pickup_link = local(locale, "See how a short pickup changes dinner", "Qué pasa con la cena si el pedido llega incompleto")
    stories = (
        ("batch", t("When two cooking days feed the week", "Cuando cocinas dos días para toda la semana")),
        ("pricebook", t("Compare the same basket at two stores", "Compara la misma compra en dos tiendas")),
        ("period", t("Set aside Saturday’s grocery money", "Aparta dinero para el súper del sábado")),
        ("shared", t("Share the grocery list and see who picked what", "Comparte la lista y revisa quién lleva cada producto")),
    )
    story_links = "".join(f'<li><a href="{route(key, locale)}">{title} <span aria-hidden="true">→</span></a></li>' for key, title in stories)
    guides = "".join(
        f'<a href="{route(key, locale)}">{label(key, locale)} <span aria-hidden="true">→</span></a>'
        for key in ("pantry", "list", "meals", "recipes", "receipt", "pickup")
    )
    week_headings = "".join(f'<th scope="col">{title}</th>' for title in c["week_headings"])
    nights = "".join(
        f'<tr><th scope="row">{night}</th><td>{meal}</td></tr>'
        for night, meal in c["nights"]
    )
    choices = "".join(
        f'<label><input type="radio" name="diners" value="{diners}"'
        f'{" checked" if diners == 4 else ""}><span>{diners} {c["people"]}</span></label>'
        for diners in (4, 5)
    )
    food_link = route("food", locale)
    family_link = route("household", locale)
    if locale == "es-MX":
        lead_copy = f'Revisa tu <a href="{food_link}">despensa y tu refri</a>, guarda recetas y anota lo que falta para la cena. Conoce el <a href="{family_link}">plan Hogar anual</a> para dos personas adultas.'
    else:
        lead_copy = f'Check your <a href="{food_link}">pantry and fridge</a>, save recipes, and list what’s missing for dinner. Explore the <a href="{family_link}">annual Household plan</a> for two adult planners.'
    list_url = route("list", locale)
    membership_url = ("https://help.roominthecart.com/support?lang=es#household-es"
                      if locale == "es-MX" else "https://help.roominthecart.com/support#household-en")
    week_panel = f'''<div class="hp-week">
          <p class="hp-kicker">{c["week_note"]}</p><h3 id="hp-week-title">{c["week_title"]}</h3>
          <table aria-labelledby="hp-week-title"><thead><tr>{week_headings}</tr></thead>
            <tbody>{nights}</tbody></table>
          <p class="hp-week-result"><strong>{c["week_result"]}</strong> {c["week_reason"]}</p>
          <a class="hp-text-link" href="{held_lunch}" data-zoom data-zoom-alt="{c["hold_alt"]}">{c["hold_link"]} <span aria-hidden="true">↗</span></a>
        </div>'''
    if locale == "es-MX":
        feature_stem, feature_url = "07-two-dinner-example", comparison
        feature_label, feature_title = "Ejemplo en pesos mexicanos", "¿Tacos o sopa de tortilla?"
        feature_copy, feature_alt, feature_link = c["compare_copy"], c["compare_alt"], c["compare_link"]
        household_detail = f'''<details class="hp-alternate"><summary>Ver el plan de tres cenas en Estados Unidos</summary>
        {week_panel}<p>{c["example_copy"]}</p><a class="hp-text-link" href="{result}" data-zoom data-zoom-alt="{c["example_alt"]}">{c["example_link"]} ↗</a></details>'''
    else:
        feature_stem, feature_url = "09-three-dinners", result
        feature_label, feature_title = c["example_label"], c["example_title"]
        feature_copy, feature_alt, feature_link = c["example_copy"], c["example_alt"], c["example_link"]
        household_detail = week_panel + f'''<details class="hp-alternate"><summary>{c["compare_title"]}</summary><p>{c["compare_copy"]}</p>
          <a class="hp-text-link" href="{comparison}" data-zoom data-zoom-alt="{c["compare_alt"]}">{c["compare_link"]} <span aria-hidden="true">↗</span></a></details>'''
    availability = escape(app_store["availability"] if app_store else c["availability"])
    store_link = ""
    if app_store:
        url = escape(app_store["url"], quote=True)
        badge = escape(app_store["badge"], quote=True)
        store_link = f'<a class="hp-store-link" href="{url}"><img src="{badge}" alt="{c["store_alt"]}"></a>'

    return f'''
<div class="hp">
  <section class="hp-hero" aria-labelledby="hp-headline">
    <div class="hp-wrap hp-hero-grid">
      <div class="hp-hero-copy">
        <p class="hp-kicker">{c["descriptor"]}</p>
        <h1 id="hp-headline">{lead} <span class="hp-middle">{middle}</span> <span class="hp-last">{last}</span> <em>{accent}</em></h1>
        <p class="hp-lead">{lead_copy}</p>
        <div class="hp-hero-actions"><a class="hp-button" href="#taco-night">{c["explore"]}<span aria-hidden="true">↓</span></a>
        <a class="hp-hero-secondary" href="{route('meals', locale)}#weekly-menu">{c["web_planner"]}</a></div>
      </div>
      <div class="hp-stage">
        <figure class="hp-recipe">
          <picture>
            <source media="(max-width: 750px)" srcset="/assets/guide-pantry-square.webp" width="600" height="600">
            <img src="/assets/guide-pantry-480.webp" srcset="/assets/guide-pantry-480.webp 480w, /assets/guide-pantry-720.webp 720w" sizes="clamp(130px, 18vw, 263px)" alt="" width="480" height="300" fetchpriority="high">
          </picture>
          <figcaption><p class="hp-kicker">{c["tonight"]}</p><p class="hp-dish">{c["dinner"]}</p></figcaption>
        </figure>
        <a class="hp-phone" href="{pantry}" data-zoom data-zoom-alt="{c["pantry_alt"]}" aria-label="{c["enlarge_pantry"]}">
          <img {screen_sources(locale, "01-pantry", "(max-width: 750px) min(74.6vw, 320px), clamp(212px, 20.9vw, 301px)")} alt="{c["pantry_alt"]}" width="1206" height="2622">
        </a>
      </div>
    </div>
  </section>
  <section class="hp-native" id="inside-iphone" aria-labelledby="inside-title"><div class="hp-wrap">
    <div class="hp-native-heading"><h2 id="inside-title">{t("Inside the iPhone app", "Así se usa la app en el iPhone")}</h2>
      <a class="hp-text-link" href="{route("features", locale)}">{t("Browse all iPhone features", "Explorar las funciones para iPhone")} <span aria-hidden="true">→</span></a></div>
    <div class="hp-native-grid">
      <article class="hp-chapter food"><div><p class="hp-kicker">{t("Your private kitchen", "Tu cocina privada")}</p>
        <h3><a href="{food_link}">{t("What’s left in the fridge?", "¿Qué queda en el refri?")}</a></h3>
        <p>{t("Used the last lime? Speak or type what you used, check the amount, and update the food you have at home.", "¿Usaste el último limón? Di o escribe lo que usaste, revisa la cantidad y actualiza lo que tienes en casa.")}</p></div>
        <img src="/assets/guide-pantry-480.webp" width="480" height="300" loading="lazy" alt=""></article>
      <article class="hp-chapter plan"><div><p class="hp-kicker">{t("Paid annual plan", "Suscripción anual")}</p>
        <h3><a href="{family_link}">{t("Who’s planning dinner?", "¿Quién planea la cena?")}</a></h3>
        <p>{t("Give two named adults access to plan several dinners, hold tomorrow’s lunch, and see which groceries the week still needs.", "Elige a dos personas adultas para planear varias cenas, apartar el almuerzo de mañana y ver qué falta comprar para la semana.")}</p></div>
        <img src="/assets/screens/{locale}/household-membership-detail.webp" width="850" height="{635 if locale == 'es-MX' else 550}" loading="lazy" alt=""></article>
      <article class="hp-native-row"><h3><a href="{route("library", locale)}">{t("Cook from your saved recipes", "Cocina con tus recetas guardadas")}</a></h3>
        <p>{t("Turn a family recipe into ingredients and steps you can follow at the stove.", "Convierte una receta familiar en una lista de ingredientes y pasos para cocinar.")}</p></article>
      <article class="hp-native-row"><h3><a href="{route("shopping", locale)}">{t("Take your list into the aisle", "Lleva tu lista al pasillo del súper")}</a></h3>
        <p>{t("Check what’s in the cart and compare the packs you actually see on the shelf.", "Marca lo que llevas en el carrito y compara los paquetes que ves en el anaquel.")}</p></article>
    </div>
    <nav class="hp-walkthroughs" aria-labelledby="hp-walk-title"><h3 id="hp-walk-title">{t("Try these cooking and shopping examples", "Prueba estos ejemplos de cocina y compras")}</h3><ul>{story_links}</ul></nav>
    </div>
  </section>
  <section class="hp-wrap hp-tour" id="tour" aria-labelledby="hp-tour-title">
    <div class="hp-tour-intro">
      <div><p class="hp-kicker">{c["tour_label"]}</p><h2 id="hp-tour-title">{c["tour_title"][0]} <em>{c["tour_title"][1]}</em></h2></div>
      <p>{c["tour_intro"]}</p>
    </div>
    <ol class="hp-steps">{steps}</ol>
    <section class="hp-demo" id="taco-night" data-dinner-demo aria-labelledby="hp-demo-title" data-calculation="{c["calculation"]}">
      <div class="hp-demo-copy">
        <p class="hp-kicker">{c["demo_label"]}</p><h3 id="hp-demo-title">{c["demo_title"]}</h3>
        <p>{c["demo_intro"]}</p>
        <fieldset class="hp-choices" hidden><legend>{c["diners"]}</legend>{choices}</fieldset>
      </div>
      <div class="hp-ledger">
        <p class="hp-kicker">{c["sample"]}</p><h4>{c["ledger"]}</h4>
        <dl>
          <div><dt>{c["tonight_count"]}</dt><dd data-demand>8</dd></div>
          <div><dt>{c["at_home"]}</dt><dd>8</dd></div>
          <div><dt>{c["for_lunch"]}</dt><dd>2</dd></div>
          <div class="hp-total" aria-live="polite" aria-atomic="true"><dt>{c["need"]}</dt><dd data-missing>2</dd></div>
        </dl>
        <p class="hp-arithmetic" data-arithmetic>{c["calculation"].format(diners=4, demand=8)}</p>
        <a class="hp-text-link" data-list-link data-label="{c["add_to_list"]}" href="{list_url}?tortillas=2#worksheet">{c["add_to_list"].format(count=2)}</a>
      </div>
    </section>
    <a class="hp-next-story" href="{route("pickup", locale)}">{pickup_link} <span aria-hidden="true">→</span></a>
  </section>
  <section class="hp-house" id="household" aria-labelledby="hp-house-title">
    <div class="hp-wrap hp-house-grid">
      <div class="hp-house-copy">
        <p class="hp-kicker">{local(locale, c["house_label"], "Menús en el iPhone")}</p><h2 id="hp-house-title">{local(locale, c["house_title"], "Elige la cena con los precios a la vista.")}</h2>
        <p>{local(locale, c["house_copy"], "Compara dos cenas para dos personas con los precios que ya tienes. Puedes ver qué falta por cotizar antes de decidir qué cocinar.")}</p>
        <a class="hp-house-link" href="{family_link}">{t("Compare Free and Household", "Comparar el plan gratuito y el plan Hogar")} <span aria-hidden="true">→</span></a>
        {household_detail}
      </div>
      <div class="hp-house-example">
        <div><p class="hp-kicker">{feature_label}</p><h3>{feature_title}</h3>
          <p>{feature_copy}</p>
        </div>
        <a class="hp-sample" href="{feature_url}" data-zoom data-zoom-alt="{feature_alt}" aria-label="{feature_link}">
          <span class="hp-text-link">{feature_link} <span aria-hidden="true">↗</span></span>
          <img {screen_sources(locale, feature_stem, "(max-width: 750px) min(82vw, 288px), 260px")} alt="{feature_alt}" width="1206" height="2622" loading="lazy" decoding="async">
        </a>
      </div>
    </div>
  </section>
  <section class="hp-wrap hp-guides" id="guides" aria-labelledby="hp-guides-title">
    <p class="hp-kicker">{c["tools_label"]}</p><h2 id="hp-guides-title">{c["tools_title"]}</h2>
    <div class="hp-resources"><div><ul class="hp-tools">{tools}</ul>
      <a class="hp-text-link" href="{route("calculator",locale)}#pack-challenge">{challenge_label} <span aria-hidden="true">→</span></a></div>
      <nav class="hp-guide-nav" aria-labelledby="hp-guide-nav-title"><h3 id="hp-guide-nav-title">{c["read_more"]}</h3>{guides}</nav>
    </div>
  </section>
  <section class="hp-availability" aria-labelledby="hp-app-title"><div class="hp-wrap">
    <p class="hp-kicker">{c["app_label"]}</p><h2 id="hp-app-title">{c["app_title"]}</h2>
    <div class="hp-app-grid">
      <div><h3>{c["free_title"]}</h3><p>{c["free"]}</p><p>{availability}</p>{store_link}
        <a class="hp-text-link" href="{membership_url}">{c["free_help"]}</a></div>
      <div><h3>{c["house_label"]}</h3><p>{c["house_plan"]}</p><p>{c["house_availability"]} {c["annual_price"]}</p>
        <a class="hp-text-link" href="{family_link}">{t("See what the paid plan includes", "Ver qué incluye la suscripción")}</a></div>
    </div>
    <a class="hp-button hp-planner-link" href="{route("meals", locale)}#weekly-menu">{c["try_week"]} <span aria-hidden="true">→</span></a>
  </div></section>
  <script src="/assets/home.js" defer></script>
</div>'''
