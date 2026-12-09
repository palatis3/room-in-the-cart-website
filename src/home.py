"""One dinner connects the free browser example and the two iPhone plans."""

from html import escape

from home_feature_slider import feature_slider
from responsive_media import screen_sources
from routes import local, route


def image_set(stem, widths, extension):
    return ", ".join(f"{stem}-{width}.{extension} {width}w" for width in widths)


def dinner(locale):
    def t(en, es):
        return local(locale, en, es)

    diners = "".join(
        f'<label><input type="radio" name="diners" value="{n}"'
        f'{" checked" if n == 4 else ""}><span>{n}</span></label>'
        for n in (4, 5)
    )
    return f'''
    <div class="hp-demo-intro" id="taco-pantry">
      <h2 id="hp-tour-title">{t("Tacos for dinner", "Noche de tacos")}</h2>
      <p>{t("You have 8 tortillas and the filling. Allow 2 tacos per person.",
            "Tienes 8 tortillas y el guisado listo. Calcula 2 tacos por persona.")}</p>
    </div>
    <fieldset class="hp-choices" id="taco-dinner" disabled>
      <legend>{t("How many for dinner?", "¿Cuántos van a cenar?")}</legend>
      <div>{diners}</div>
    </fieldset>
    <label class="hp-hold"><input type="checkbox" name="reserve-lunch" checked disabled>
      {t("Save 2 tortillas for lunch tomorrow", "Apartar 2 tortillas para mañana")}</label>
    <div class="hp-answer" id="taco-missing">
      <div class="hp-basket-row">
      <div id="hp-needed" role="status" aria-atomic="true">
        <strong data-shortfall>{t("You need", "Te faltan")} <span data-missing>2</span> {t("more tortillas.", "tortillas.")}</strong>
        <strong data-enough hidden>{t("You have just enough.", "¡Te alcanza justo!")}</strong>
        <p><span data-demand>8</span> {t("for dinner", "para la cena")} · <span data-available>6</span> {t("available at home", "disponibles")}</p>
      </div>
      <span class="hp-cart" data-pieces="2" aria-hidden="true">
        <span class="hp-pair"></span><span class="hp-pair"></span>
      </span></div>
      <div id="taco-shop"><a class="hp-button" data-list-link href="{route("list", locale)}#worksheet" aria-describedby="hp-needed"
          data-add="{t('Add {n} tortillas to my list', 'Agregar {n} tortillas a mi lista')}"
          data-open="{t('Open my grocery list', 'Abrir mi lista del súper')}"><span data-link-text>{t("Open the printable list", "Abrir la lista para imprimir")}</span><span aria-hidden="true">→</span></a></div>
    </div>
    <p class="hp-caption" data-demo-fallback>{t("Six are available for dinner. Write two on your list.", "Tienes seis para la cena. Anota dos en tu lista.")}</p>
    <p class="hp-caption">{t("Try it free in this browser. Your iPhone list stays separate.", "Pruébalo gratis en este navegador. Tu lista del iPhone va por separado.")}</p>
    '''


def dinner_photo(locale):
    def t(en, es):
        return local(locale, en, es)

    photo = "/assets/taco-table"
    sizes = "(max-width: 740px) 31vw, (min-width: 1300px) 570px, 44vw"
    return f'''<figure class="hp-recipe"><picture>
      <source media="(max-width: 740px)" type="image/avif" srcset="{image_set(photo + "-mobile", (440, 832, 1120), "avif")}" sizes="{sizes}">
      <source type="image/avif" srcset="{image_set(photo + "-wide", (560, 832, 1280), "avif")}" sizes="{sizes}">
      <source media="(max-width: 740px)" type="image/webp" srcset="{image_set(photo + "-mobile", (440, 832, 1120), "webp")}" sizes="{sizes}">
      <img src="{photo}-800.webp" srcset="{image_set(photo, (480, 800, 1120), "webp")}" sizes="{sizes}"
          width="1280" height="853" fetchpriority="high" alt="{t("Black bean tacos with radishes, cabbage and lime.", "Tacos de frijoles negros con rábanos, col morada y limón.")}">
    </picture></figure>'''


def taco_plate(locale):
    def t(en, es):
        return local(locale, en, es)

    steps = (
        (t("Tortillas", "Tortillas"), t("Warm two tortillas for each person.", "Calienta dos tortillas por persona.")),
        (t("Beans", "Frijoles"), t("Spoon warm, cooked black beans onto each tortilla.", "Pon frijoles negros cocidos y calientes en cada tortilla.")),
        (t("Toppings", "Verduras"), t("Add cabbage, radish and cilantro. Finish with lime.", "Agrega col, rábano y cilantro. Exprime un poco de limón encima.")),
    )
    choices = "".join(
        f'<label><input type="radio" name="taco-step" value="{i}"{" checked" if i == 3 else ""}>'
        f'<span><b aria-hidden="true">{i}</b>{name}</span></label>'
        for i, (name, _) in enumerate(steps, 1)
    )
    directions = "".join(f'<li>{step}</li>' for _, step in steps)
    return f'''<section class="hp-wrap taco-card" aria-labelledby="taco-title">
      <div class="taco-copy">
        <p class="hp-kicker">{t("One serving · 2 tacos", "Una porción · 2 tacos")}</p>
        <h2 id="taco-title">{t("Black bean tacos", "Tacos de frijoles negros")}</h2>
        <fieldset><legend>{t("Choose a step to see it on the plate.", "Elige un paso para verlo en el plato.")}</legend>
          <div class="taco-steps">{choices}</div>
        </fieldset>
        <ol aria-live="polite" aria-atomic="true">{directions}</ol>
      </div>
      <div class="taco-plate" data-kitchen-art aria-hidden="true"><span></span><span></span></div>
    </section>'''


def phone_story(locale):
    def t(en, es):
        return local(locale, en, es)

    # Existing localized captures show different meals. Keep their actual contents.
    screen = f"/assets/screens/{locale}"
    alt = t("The dinner finder suggests rice bowls with beans and corn.",
            "La app sugiere quesadillas de huevo revuelto.")
    pantry = t("The iPhone shows six tortillas left after using two of eight.",
               "En el iPhone quedan seis tortillas después de usar dos de las ocho.")
    return f'''<section class="hp-wrap hp-proof" id="inside-iphone" aria-labelledby="inside-title">
      <div><p class="hp-kicker">{t("Inside the iPhone app · Free", "En la app para iPhone · Gratis")}</p>
        <h2 id="inside-title">{t("After dinner, <em>what’s left?</em>", "Después de cenar, <em>¿qué queda?</em>")}</h2>
        <p>{t("Say or type “I used two tortillas.” Check the new count before you save it. Next time you look for dinner, the app starts with what’s left.",
              "Di o escribe «Usé dos tortillas». Revisa cuántas quedan antes de guardar. La próxima vez, busca cenas con lo que aún tienes.")}</p>
        <a class="hp-text-link" href="{route("food",locale)}#talk-or-type">{t("See how to update the pantry", "Ver cómo actualizar la despensa")} →</a>
        <a class="hp-phone" href="{screen}/build14-dinners-1000.webp" data-zoom data-zoom-alt="{alt}">
          <img loading="lazy" src="{screen}/build14-dinners-360.webp" srcset="{image_set(screen + '/build14-dinners', (240,360,640), 'webp')}" sizes="auto, 240px" width="360" height="782" alt="{alt}">
          <span>{t("See dinner ideas on iPhone", "Ver ideas para cenar en el iPhone")} ↗</span>
        </a>
      </div>
      <a class="hp-capture" data-zoom href="{screen}/pantry-use-review-detail.webp" data-zoom-alt="{pantry}">
        <span class="hp-preview-caption">{t("iPhone screenshot", "Captura de la app para iPhone")}</span>
        <img loading="lazy" decoding="async" width="798" height="836" {screen_sources(locale, 'pantry-use-review-detail', 'auto, (max-width: 740px) 80vw, 336px')} alt="{pantry}">
        <span>{t("Enlarge pantry review", "Ampliar la revisión de la despensa")} ↗</span>
      </a>
    </section>'''


def plans(locale, app_store):
    def t(en, es):
        return local(locale, en, es)

    free = route("free", locale)
    household = route("household", locale)
    availability = t("The free iPhone app is coming to the US and Mexico. Release date pending.",
                     "La app gratis para iPhone llegará a México y Estados Unidos. Aún no hay fecha de lanzamiento.")
    store = ""
    if app_store:
        availability = escape(app_store["availability"])
        store = f'<a class="hp-store-link" href="{escape(app_store["url"])}"><img src="{escape(app_store["badge"])}" alt="{t("Download on the App Store","Descárgala en el App Store")}"></a>'
    return f'''<section class="hp-plans" id="household" aria-labelledby="hp-house-title"><div class="hp-wrap">
      <h2 id="hp-house-title">{t("Save a dinner. <em>Or plan the week.</em>", "Guarda una cena. <em>O planea la semana.</em>")}</h2>
      <p id="hp-app-title">{availability}</p>{store}
      <div class="hp-plan-row">
        <article>
          <p class="hp-kicker">{t("Free on iPhone", "Plan gratis para iPhone")}</p>
          <h3>{t("Keep taco night handy.", "Guarda tu noche de tacos.")}</h3>
          <p>{t("Save one dinner to repeat. Use your list offline. You can send a copy, but later edits stay on your phone.",
                "Guarda una cena para repetirla. Usa tu lista sin conexión. Puedes mandar una copia. Los cambios que hagas después solo se ven en tu iPhone.")}</p>
          <strong>{t("No account or subscription needed", "Sin cuenta ni suscripción")}</strong>
          <details id="list-copy" data-language-detail><summary>{t("What does a friend get?", "¿Qué recibe la otra persona?")}</summary>
            <p>{t("A dated copy. If you check off the tortillas later, your friend’s copy stays the same.", "Una copia con fecha. Si después marcas las tortillas, la copia que mandaste sigue igual.")}</p>
          </details>
          <a href="{free}">{t("Explore Free", "Ver el plan gratis")} →</a>
        </article>
        <article>
          <p class="hp-kicker">{t("Household Annual · US only", "Plan Hogar anual · Solo en EE. UU.")}</p>
          <h3>{t("Plan together, then reuse the week.", "Armen un menú para repetirlo.")}</h3>
          <p>{t("Up to two named adults can plan dinners together. When plans change, the shopper checks what to take off the list.",
                "Hasta dos personas adultas registradas pueden planear juntas. Si cambia el menú, quien hace el súper revisa qué quitar de la lista.")}</p>
          <strong>{t("Planned US price · $49.99 a year. Unavailable in Mexico.", "Aún no se puede contratar en México. Precio previsto en EE. UU. de USD 49.99 al año.")}</strong>
          <details id="skip-dinner" data-language-detail><summary>{t("What if Thursday’s tacos are off?", "¿Y si cancelan los tacos del jueves?")}</summary>
            <p data-skip-result data-gap="{t('The shopper can remove the extra {n} tortillas after checking the change.', 'Quien hace el súper puede quitar las {n} tortillas extra tras revisar el cambio.')}"
              data-covered="{t('No extra tortillas were needed, so there’s nothing to remove.', 'No faltaban tortillas. No hay nada que quitar de la lista.')}">{t("The shopper can remove the two extra tortillas after checking the change.", "Quien hace el súper puede quitar las dos tortillas extra tras revisar el cambio.")}</p>
            <p data-keep-lunch>{t("The two saved for lunch stay set aside.", "Las dos de mañana siguen apartadas.")}</p>
            <p>{t("This example leaves your own list alone.", "Este ejemplo no cambia tu lista.")}</p>
          </details>
          <a href="{household}">{t("See how Household works", "Conocer el plan Hogar")} →</a>
        </article>
      </div>
      <p class="hp-share-note"><a href="{free}#free-household">{t("Compare the two plans", "Comparar los dos planes")} →</a></p>
    </div></section>'''


def guides(locale):
    def t(en, es):
        return local(locale, en, es)
    cards = (
        ("restock", t("What should I restock?", "¿Qué falta en la despensa?"),
         t("Allow for food you’ve set aside or already ordered.", "Toma en cuenta lo que apartaste o ya pediste.")),
        ("calculator", t("Which pack costs less?", "¿Qué paquete conviene?"),
         t("Compare the price per unit and the total at checkout.", "Compara el precio por unidad y el total en caja.")),
        ("estimate", t("Will my list fit my budget?", "¿Me alcanza para la lista?"),
         t("See the subtotal and spot items still missing a price.", "Suma lo que ya tiene precio y revisa qué falta.")),
    )
    drawings = {
        "restock": '<path d="M7 28C10 20 17 14 26 8M13 19C9 8 23 4 30 5c-2 11-6 21-17 14Z"/><path d="M9 24C2 22 3 13 4 10c6 2 8 7 5 14Z"/>',
        "calculator": '<path d="m5 14 10-10h13v13L17 28a3 3 0 0 1-4 0l-8-9a3 3 0 0 1 0-5Z"/><circle cx="22" cy="10" r="2"/><path d="m12 21 6-6"/>',
        "estimate": '<path d="M8 4h17v25l-4-3-4 3-4-3-5 3zM12 10h9M12 15h9M16 21h5"/>',
    }
    tools = "".join(f'<li><svg aria-hidden="true" viewBox="0 0 34 34" width="40" height="40" stroke="currentColor" stroke-width="2" fill="none" stroke-linejoin="round" stroke-linecap="round">{drawings[key]}</svg><h3><a href="{route(key,locale)}">{name} <span aria-hidden="true">↗</span></a></h3><p>{copy}</p></li>' for key,name,copy in cards)
    return f'''<section id="guides" class="hp-wrap hp-guides" aria-labelledby="hp-guides-title">
        <p class="hp-kicker">{t("Free browser tools", "Herramientas gratis en el navegador")}</p>
        <h2 id="hp-guides-title">{t("For your next <em>grocery trip.</em>", "Para tu próxima <em>ida al súper.</em>")}</h2>
        <ul class="hp-tools">{tools}</ul>
        <a class="hp-text-link" href="{route("features",locale)}">{t("All tools and iPhone guides", "Todas las herramientas y guías para iPhone")} →</a>
      </section>'''


def render(locale, app_store=None):
    def t(en, es):
        return local(locale, en, es)
    note = t("iPhone app available", "App para iPhone disponible") if app_store else t(
        "iPhone release date pending", "iPhone aún sin fecha")
    return f'''<div class="hp" id="tour">
    <section id="taco-night" class="hp-hero hp-wrap" data-dinner-demo aria-labelledby="hp-headline">
      <div class="hp-hero-copy">
        <p class="hp-kicker">{t("Free example", "Ejemplo gratis")} · {note}</p>
        <h1 id="hp-headline">{t("Dinner starts <em>in your pantry.</em>", "De tu despensa <em>a la mesa.</em>")}</h1>
        {dinner(locale)}
      </div>
      {dinner_photo(locale)}
    </section>
    <div class="hp-wrap hp-more"><a href="{route("meals",locale)}#ingredient-dinners">{t("What can I cook with what I have?", "¿Qué puedo cocinar con lo que tengo?")} →</a></div>
    {taco_plate(locale)}
    {phone_story(locale)}
    {plans(locale, app_store)}
    {guides(locale)}
    {feature_slider(locale)}
    <script src="/assets/home.js" defer></script></div>'''
