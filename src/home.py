"""The two localized homepage bodies for Room in the Cart."""

from html import escape
from json import dumps

from routes import route


COPY = {
    "en-US": {
        "title": "Which pack costs less for dinner?",
        "descriptor": "A grocery list and meal planner for iPhone",
        "intro": "Compare pack prices, use what’s in your pantry, and set aside lunch for tomorrow.",
        "calculator": "Compare my packs",
        "tour_link": "See the iPhone app",
        "photo_alt": "Eggs in grocery cartons on a kitchen worktop.",
        "price_labels": ("Six eggs", "One dozen"),
        "prices": ("2.40", "3.60"),
        "currency": "USD",
        "example_note": "Illustrative shelf prices",
        "demo_title": "Six eggs or twelve?",
        "demo_intro": "The dozen costs less per egg. See what happens to the total when you change how many you need.",
        "quantity_label": "How many eggs do you need?",
        "choices": ("6 eggs", "12 eggs"),
        "demo_scope": "Example for eggs only. Other groceries, fees and taxes are separate.",
        "result_label": "Lower total",
        "results": (
            ("2.40", "Buy one six-pack.", "It covers dinner exactly. A dozen costs USD 3.60 and leaves six eggs."),
            ("3.60", "Buy one dozen.", "It covers dinner exactly. Two six-packs cost USD 4.80."),
        ),
        "proof_title": "At the shelf, on your iPhone.",
        "proof_copy": "Enter the prices you see. Room in the Cart shows how many whole packs cover dinner, what you’ll pay for the item and what you’ll have left. Save the comparison in History for your next trip.",
        "screen_alt": "iPhone comparison for six eggs. One six-pack costs USD 2.40 and leaves no eggs. One dozen costs USD 3.60 and leaves six.",
        "screen_link": "Enlarge the app screen",
        "field_note": "More from the app",
        "story_title": "From the aisle to tomorrow’s lunch.",
        "story_intro": "Give each grocery a place on the list, on the shelf or in a meal.",
        "guides": (
            ("Grocery list", "Shop what’s still on the list.", "Pick up two cans when you need three and carry the missing one into your next stop.", "list"),
            ("Pantry inventory", "Check the cupboard first.", "Count the beans, tortillas and limes you already have before buying more.", "pantry"),
            ("Meal planning", "Leave a portion for tomorrow.", "Plan dinner around what’s on hand and set aside tomorrow’s lunch.", "meals"),
            ("Receipt review", "Check what made it home.", "Review each receipt line, correct the amount and choose what goes into your pantry.", "receipt"),
            ("Recipes", "Keep the dinners you repeat.", "Save a recipe, adjust the servings and add the groceries you still need.", "recipes"),
        ),
        "guide_image_alt": "Groceries and ingredients on a kitchen counter.",
        "history": "In History, reopen a saved pack comparison to see the prices and quantities you entered.",
        "plans_title": "Start with one grocery trip.",
        "free_title": "Free",
        "free_copy": "Make a grocery list, compare pack prices and plan dinner manually. You can keep one reusable dinner. The local list and pack comparison work offline without an account.",
        "house_title": "Household",
        "house_copy": "The planned annual subscription adds multi-dinner planning and reusable dinner rotations for up to two named adults. Household is planned for the United States first.",
        "store_alt": "Download on the App Store",
        "availability": "The free iPhone app is planned for the United States and Mexico. A release date has yet to be announced.",
        "support": "App support",
        "privacy": "Privacy",
        "support_path": "https://help.roominthecart.com/support",
        "privacy_path": "https://help.roominthecart.com/privacy",
        "try_again": "Open the pack calculator",
    },
    "es-MX": {
        "title": "¿Qué paquete te conviene para la cena?",
        "descriptor": "Lista del súper y plan de comidas para iPhone",
        "intro": "Compara paquetes, aprovecha lo que tienes en la despensa y aparta comida para mañana.",
        "calculator": "Comparar mis paquetes",
        "tour_link": "Conoce la app para iPhone",
        "photo_alt": "Huevos en sus cartones sobre una mesa de cocina.",
        "price_labels": ("Seis huevos", "Una docena"),
        "prices": ("32", "48"),
        "currency": "MXN",
        "example_note": "Precios de ejemplo",
        "demo_title": "¿Seis huevos o doce?",
        "demo_intro": "La docena sale más barata por pieza. Cambia la cantidad que necesitas para ver cuánto pagarías.",
        "quantity_label": "¿Cuántos huevos necesitas?",
        "choices": ("6 huevos", "12 huevos"),
        "demo_scope": "El ejemplo solo incluye los huevos. Los demás productos, cargos e impuestos se calculan aparte.",
        "result_label": "Menor costo total",
        "results": (
            ("32", "Compra el paquete de seis.", "Alcanza justo para la cena. La docena cuesta MXN 48 y sobran seis huevos."),
            ("48", "Compra una docena.", "Alcanza justo para la cena. Dos paquetes de seis cuestan MXN 64."),
        ),
        "proof_title": "En el súper, desde tu iPhone.",
        "proof_copy": "Anota los precios que ves. Room in the Cart te dice cuántos paquetes completos necesitas, cuánto pagarías por ese producto y cuánto te sobraría. Guarda la comparación en el historial para la próxima compra.",
        "screen_alt": "Comparación en el iPhone para seis huevos. El paquete de seis cuesta MXN 32 y no sobra ninguno. La docena cuesta MXN 48 y sobran seis.",
        "screen_link": "Ampliar la pantalla de la app",
        "field_note": "Más de la app",
        "story_title": "Del pasillo del súper a la comida de mañana.",
        "story_intro": "Ten a la vista qué te falta comprar, qué hay en la despensa y qué vas a cocinar.",
        "guides": (
            ("Lista del súper", "Compra lo que aún te falta.", "¿Necesitas tres latas y solo quedan dos? Anota las que llevas y deja la otra en la lista.", "list"),
            ("Inventario de despensa", "Primero, revisa la despensa.", "Cuenta los frijoles, las tortillas y los limones que ya tienes antes de comprar más.", "pantry"),
            ("Plan de comidas", "Aparta una porción para mañana.", "Planea la cena con lo que tienes y aparta lo que vas a comer al día siguiente.", "meals"),
            ("Revisión del ticket", "Revisa qué llegó a casa.", "Revisa cada renglón del ticket, corrige la cantidad y elige qué guardar en la despensa.", "receipt"),
            ("Recetas", "Guarda las cenas de siempre.", "Guarda una receta, ajusta las porciones y agrega a tu lista solo lo que te falta.", "recipes"),
        ),
        "guide_image_alt": "Alimentos e ingredientes sobre una mesa de cocina.",
        "history": "En el historial puedes volver a una comparación guardada para consultar las cantidades y los precios que anotaste.",
        "plans_title": "Empieza con una ida al súper.",
        "free_title": "Plan gratuito",
        "free_copy": "Haz tu lista del súper, compara paquetes y planea la cena de forma manual. Puedes guardar una cena para volver a usarla. La lista local y la comparación de paquetes funcionan sin internet y sin cuenta.",
        "house_title": "Household",
        "house_copy": "La suscripción anual permitirá planear varias cenas y volver a usar un menú de cenas entre un máximo de dos adultos registrados. Household está previsto primero en Estados Unidos.",
        "store_alt": "Descárgala en el App Store",
        "availability": "La app gratuita para iPhone está prevista para México y Estados Unidos. La fecha de lanzamiento aún no se ha anunciado.",
        "support": "Soporte de la app",
        "privacy": "Privacidad",
        "support_path": "https://help.roominthecart.com/support?lang=es#es",
        "privacy_path": "https://help.roominthecart.com/privacy?lang=es#es",
        "try_again": "Abrir la calculadora de paquetes",
    },
}


def render(locale, app_store=None):
    """Render the homepage. A verified market offer supplies url, badge and availability."""
    copy = COPY[locale]
    currency = copy["currency"]
    calculator = route("calculator", locale)
    amount, purchase, explanation = copy["results"][0]
    photo_prices = "".join(
        f'<div class="hp-ticket"><dt>{label}</dt><dd><span>{currency}</span> {price}</dd></div>'
        for label, price in zip(copy["price_labels"], copy["prices"])
    )
    choices = "".join(
        f'<label><input type="radio" name="egg-need" value="{index}"'
        f'{" checked" if index == 0 else ""}><span>{label}</span></label>'
        for index, label in enumerate(copy["choices"])
    )
    guides = "".join(
        f'<article class="hp-guide"><p class="hp-kind">{label}</p>'
        f'<h3><a href="{route(page, locale)}">{title}</a></h3><p>{description}</p></article>'
        for label, title, description, page in copy["guides"]
    )
    result_data = escape(dumps(copy["results"], ensure_ascii=False), quote=True)
    screen = f"/assets/screens/{locale}/03-pack-comparison.webp"
    availability = copy["availability"]
    store_link = ""
    if app_store:
        store_url = escape(app_store["url"], quote=True)
        badge = escape(app_store["badge"], quote=True)
        availability = escape(app_store["availability"])
        store_link = (
            f'<a class="hp-store-link" href="{store_url}">'
            f'<img src="{badge}" alt="{copy["store_alt"]}"></a>'
        )
    final_action = store_link or (
        f'<a class="hp-button" href="{calculator}">{copy["try_again"]}'
        '<span aria-hidden="true">↗</span></a>'
    )

    return f'''
<div class="hp">
  <section class="hp-hero hp-wrap" aria-labelledby="hp-headline">
    <div class="hp-hero-copy">
      <p class="hp-descriptor">{copy["descriptor"]}</p>
      <h1 id="hp-headline">{copy["title"]}</h1>
      <p class="hp-lead">{copy["intro"]}</p>
      <div class="hp-actions">
        <a class="hp-button" href="{calculator}">{copy["calculator"]}<span aria-hidden="true">↗</span></a>
        <a class="hp-link" href="#tour">{copy["tour_link"]}<span aria-hidden="true">↓</span></a>
      </div>
    </div>
    <figure class="hp-still-life">
      <img class="hp-eggs" src="/assets/hero-eggs.webp" srcset="/assets/hero-eggs-540.webp 540w, /assets/hero-eggs-960.webp 960w, /assets/hero-eggs.webp 1536w" sizes="(max-width: 768px) calc(100vw - 40px), (max-width: 1440px) 48vw, 650px" alt="{copy["photo_alt"]}" fetchpriority="high" width="1536" height="1024">
      <figcaption class="hp-photo-prices"><p>{copy["example_note"]}</p><dl>{photo_prices}</dl></figcaption>
    </figure>
  </section>

  <section class="hp-demo" aria-labelledby="hp-demo-title" data-egg-demo data-results="{result_data}">
    <div class="hp-wrap hp-demo-grid">
      <div class="hp-demo-input">
        <h2 id="hp-demo-title">{copy["demo_title"]}</h2>
        <p data-demo-hint hidden>{copy["demo_intro"]}</p>
        <fieldset class="hp-choices" hidden><legend>{copy["quantity_label"]}</legend>{choices}</fieldset>
      </div>
      <div class="hp-answer" aria-live="polite" aria-atomic="true">
        <div class="hp-answer-total">
          <p>{copy["result_label"]}</p>
          <strong class="hp-number"><span>{currency}</span> <b data-amount>{amount}</b></strong>
        </div>
        <div class="hp-answer-detail">
          <h3 data-purchase>{purchase}</h3><p data-explanation>{explanation}</p>
        </div>
      </div>
      <p class="hp-example-note">{copy["demo_scope"]}</p>
    </div>
  </section>

  <section class="hp-proof hp-wrap" id="tour" aria-labelledby="hp-proof-title">
    <div class="hp-proof-copy">
      <h2 id="hp-proof-title">{copy["proof_title"]}</h2>
      <p>{copy["proof_copy"]}</p>
      <a class="hp-link" href="{screen}" data-zoom data-zoom-alt="{copy["screen_alt"]}">{copy["screen_link"]}<span aria-hidden="true">↗</span></a>
      {store_link}
    </div>
    <a class="hp-screen" href="{screen}" data-zoom data-zoom-alt="{copy["screen_alt"]}" aria-label="{copy["screen_link"]}">
      <img src="{screen}" alt="{copy["screen_alt"]}" width="1206" height="2622" loading="lazy" decoding="async">
    </a>
  </section>

  <section class="hp-stories" id="guides" aria-labelledby="hp-story-title">
    <div class="hp-wrap">
      <div class="hp-story-intro">
        <div><p class="hp-kind">{copy["field_note"]}</p><h2 id="hp-story-title">{copy["story_title"]}</h2></div>
        <p>{copy["story_intro"]}</p>
      </div>
      <div class="hp-guide-layout">
        <figure class="hp-story-photo"><img src="/assets/guide-pantry-720.webp" srcset="/assets/guide-pantry-480.webp 480w, /assets/guide-pantry-720.webp 720w" sizes="(max-width: 544px) calc(100vw - 40px), 40vw" alt="{copy["guide_image_alt"]}" width="720" height="450" loading="lazy" decoding="async"></figure>
        <div class="hp-guide-list">{guides}</div>
      </div>
      <p class="hp-history">{copy["history"]}</p>
    </div>
  </section>

  <section class="hp-plans hp-wrap" id="household" aria-labelledby="hp-plans-title">
    <h2 id="hp-plans-title">{copy["plans_title"]}</h2>
    <div class="hp-plan-grid">
      <div><h3>{copy["free_title"]}</h3><p>{copy["free_copy"]}</p></div>
      <div><h3>{copy["house_title"]}</h3><p>{copy["house_copy"]}</p></div>
    </div>
    <div class="hp-availability"><p>{availability}</p>{final_action}</div>
    <div class="hp-trust"><a href="{copy["support_path"]}">{copy["support"]}</a><a href="{copy["privacy_path"]}">{copy["privacy"]}</a></div>
  </section>
  <script src="/assets/home.js" defer></script>
</div>'''
