"""How a partial pickup affects actual dinner allocations in the iPhone app."""
from html import escape

from responsive_media import screen_sources
from routes import local, route


def metadata(locale):
    return (
        local(locale, "Missing groceries in a pickup order? Replan dinner", "¿Faltaron productos en tu pedido del súper? Ajusta la cena"),
        local(locale, "Follow a partial grocery pickup on iPhone. See how eight wraps received become four available for dinner after you check the order and set lunch aside.",
              "Sigue una compra incompleta en el iPhone. De ocho tortillas que llegaron, descubre por qué solo quedan cuatro para la cena al revisar el pedido y apartar el almuerzo."),
    )


def render(locale):
    def t(en, es):
        return local(locale, en, es)
    list_url = route("list", locale)
    meal_url = route("meals", locale)
    receipt_url = route("receipt", locale)
    rows = (
        (t("Tuesday’s tacos", "Tacos del martes"), 6, 4, 2),
        (t("Wednesday’s quesadillas", "Quesadillas del miércoles"), 4, 0, 4),
        (t("Lunch set aside", "Almuerzo apartado"), 2, 2, 0),
    )
    allocations = "".join(f'<tr><th scope="row">{name}</th><td>{need}</td><td>{allocated}</td><td><strong>{short}</strong></td></tr>' for name, need, allocated, short in rows)
    stock = (
        ("12", t("Ordered", "Pedidas")), ("8", t("Received", "Recibidas")),
        ("6", t("Usable", "Utilizables")), ("2", t("Set aside for lunch", "Apartadas para el almuerzo")),
    )
    counts = "".join(f'<div><dt>{name}</dt><dd>{n}</dd></div>' for n, name in stock)
    def capture(stem, action, alt, caption):
        url = f"/assets/screens/{locale}/{stem}"
        return f'''<figure class="pickup-capture"><a data-zoom href="{url}.webp" aria-label="{escape(action)}" data-zoom-alt="{escape(alt)}">
<div class="pickup-frame {stem}"><img {screen_sources(locale, stem, "(max-width: 680px) 84vw, 390px")} width="1206" height="2622" alt="{escape(alt)}" loading="lazy" decoding="async"></div>
<span>{action} <span aria-hidden="true">↗</span></span></a><figcaption>{caption}</figcaption></figure>'''
    arrival = capture("pickup-arrival", t("Open the iPhone pickup record", "Abrir el registro de la compra en el iPhone"),
        t("The saved Wraps pickup row shows 8 received, partial, and 6 usable.", "El registro guardado de Wraps muestra 8 unidades recibidas, entrega parcial y 6 utilizables."),
        t("The shopper recorded how many wraps arrived and how many could go toward meals.", "La persona que recibió el pedido anotó cuántas tortillas llegaron y cuántas podía usar para las comidas."))
    plans = capture("pickup-allocation", t("Open the iPhone meal breakdown", "Abrir el desglose de comidas en el iPhone"),
        t("Meal repair shows Tuesday tacos allocated 4, still short 2; Wednesday quesadillas allocated 0, still short 4; lunch allocated 2, still short 0.", "La pantalla muestra 4 tortillas asignadas a los tacos, faltan 2. Para las quesadillas faltan 4. El almuerzo tiene sus 2 tortillas."),
        t("The lunch keeps both wraps. The app shows the shortage against each dinner, so the cook can choose what to change.", "Las dos tortillas del almuerzo siguen apartadas. La app muestra cuánto falta para cada cena y quien cocina decide qué cambiar."))
    return f'''<article class="pickup wrap"><nav class="pickup-crumb" aria-label="{t("Breadcrumb","Ruta de navegación")}"><a href="{route("home",locale)}">{t("Home","Inicio")}</a> / {t("Grocery pickup","Pedido del súper")}</nav>
<header class="pickup-hero"><div><p class="pickup-kicker">{t("Inside the iPhone app","Dentro de la app para iPhone")}</p>
<h1>{t("When your grocery pickup comes up short.", "Cuando tu pedido del súper llega incompleto.")}</h1>
<p class="pickup-lead">{t("You ordered 12 wraps. Eight came home. Two are already promised for lunch. How many can you count on for tacos?", "Pediste 12 tortillas. Llegaron ocho y ya apartaste dos para el almuerzo. ¿Cuántas te quedan para los tacos?")}</p>
<a class="text-link" href="#meal-count">{t("Follow the count","Sigue la cuenta")} <span aria-hidden="true">↓</span></a></div>
<div class="pickup-ticket"><p class="pickup-kicker">{t("Example pickup record","Ejemplo de pedido")}</p><h2>{t("Wraps","Tortillas")}</h2><dl>{counts}</dl><div class="pickup-answer"><strong>4</strong><span>{t("available for dinner","disponibles para la cena")}</span></div></div></header>
<section class="pickup-block" id="meal-count"><div><p class="pickup-kicker">{t("At the kitchen counter","Al guardar la compra")}</p><h2>{t("First, count what you can use.", "Primero, cuenta lo que puedes usar.")}</h2>
<p>{t("The order called for 12 wraps. The shopper counted eight in the bag and confirmed that six could be used. The two set aside for lunch come out of those six. That leaves four for dinner.", "El pedido era de 12 tortillas. Al abrir la bolsa, la persona contó ocho y confirmó que podía usar seis. De esas seis, dos ya estaban apartadas para el almuerzo. Quedan cuatro para la cena.")}</p>
<a class="text-link" href="{receipt_url}">{t("See how to correct a receipt quantity","Cómo corregir la cantidad de un ticket")} →</a></div>{arrival}</section>
<section class="pickup-block"><div><p class="pickup-kicker">{t("Back on the meal plan","De vuelta al menú")}</p><h2>{t("Which dinner needs a change?", "¿Qué cena necesita un cambio?")}</h2>
<table><caption>{t("Wraps by meal","Tortillas por comida")}</caption><thead><tr><th scope="col">{t("Meal","Comida")}</th><th scope="col">{t("Needs","Necesita")}</th><th scope="col">{t("Has","Tiene")}</th><th scope="col">{t("Short","Faltan")}</th></tr></thead><tbody>{allocations}</tbody></table>
<p>{t("Tuesday needs two more wraps. Wednesday still needs four. The cook can change one of those dinners or put the missing wraps on the shopping list.", "Al martes le faltan dos tortillas y al miércoles, cuatro. Puedes cambiar una de esas cenas o anotar en la lista las tortillas que faltan.")}</p>
<a class="text-link" href="{list_url}#worksheet" data-pickup-handoff data-label="{t("Add the 6 missing wraps to my list","Agregar a mi lista las 6 tortillas que faltan")}">{t("Open a grocery list","Abrir una lista del súper")} →</a></div>{plans}</section>
<section class="pickup-choice"><h2>{t("Plan a different dinner", "Planea otra cena")}</h2>
<div><h3>{t("Included with Free on iPhone","Incluido en el plan gratuito para iPhone")}</h3><p>{t("For an open private pickup linked to a dinner, enter a replacement meal yourself, review the portions and confirm the change. The purchase record keeps the quantities and charges you checked.", "Si tienes un pedido privado abierto vinculado a una cena, puedes escribir otra comida, revisar las porciones y confirmar el cambio. El registro de compra conserva las cantidades y los cargos que revisaste.")}</p></div>
<div><h3>{t("With Household","Con el plan Hogar")}</h3><p>{t("A shopper with an active adult planning seat can also review a previously accepted dinner as a replacement. They check what is still missing before confirming. Household is planned for the United States first.", "Si haces la compra y tienes un lugar activo de planificación para adultos, también puedes revisar una cena aceptada anteriormente como reemplazo. Antes de confirmar, compruebas lo que todavía falta. Está previsto ofrecer el plan primero en Estados Unidos.")}</p></div>
<p class="pickup-note"><a href="{route("home",locale)}#hp-app-title">{t("Check iPhone availability","Consultar la disponibilidad para iPhone")}</a>. {t("These are real iPhone screens with sample order and meal records.", "Son pantallas reales del iPhone con un pedido de ejemplo. Los nombres de las comidas se guardaron en inglés.")}</p>
<a class="button" href="{meal_url}#weekly-menu">{t("Try the free web meal planner","Prueba el planificador web gratis")} →</a></section></article>'''
