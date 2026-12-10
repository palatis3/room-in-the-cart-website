"""How a partial pickup affects actual dinner allocations in the iPhone app."""
import kitchen_stories as stories
from html import escape

from responsive_media import screen_sources
from routes import local, route


def metadata(locale):
    return (
        local(locale, "Missing groceries in a pickup order? Replan dinner", "¿Faltaron productos en tu pedido del súper? Ajusta la cena"),
        local(locale, "Missing groceries from a pickup order? Count what you can use, set lunch aside and add what dinner still needs to your list. See the iPhone example.",
              "¿Llegó incompleto tu pedido del súper? Cuenta lo que sí puedes usar, aparta el almuerzo y agrega a tu lista lo que falta para la cena. Ve el ejemplo en iPhone."),
    )


def competing_offers(locale):
    def t(en, es):
        return local(locale, en, es)

    basket, cap, tortillas, beans = t((36, 42, 4, 3), (290, 340, 38, 26))
    currency = t("USD", "MXN")
    both = basket + tortillas + beans
    cases = (
        ("both", t("Take both replacements", "Llevar los dos sustitutos"), both,
         t(f"{currency} {both - cap} over the cap", f"{currency} {both - cap} por encima del límite"),
         t("Both meals and the two lunch tortillas would be covered. Each offer fits the budget on its own. Together they cost more than you planned for this pickup.",
           "Alcanzaría para las dos cenas y las dos tortillas del almuerzo. Cada sustituto cabe por separado en el presupuesto. Si llevas los dos, te pasas del límite del pedido.")),
        ("tortillas", t("Take only the tortillas", "Llevar solo las tortillas"), basket + tortillas,
         t(f"{currency} {cap - basket - tortillas} below the cap", f"{currency} {cap - basket - tortillas} por debajo del límite"),
         t("The eight-count pack would cover the six tortillas for tacos and the two promised for lunch. The soup would still need one can of beans.",
           "El paquete de ocho alcanza para los tacos y las dos tortillas del almuerzo. Para la sopa todavía faltaría una lata de frijoles.")),
        ("beans", t("Take only the beans", "Llevar solo los frijoles"), basket + beans,
         t(f"{currency} {cap - basket - beans} below the cap", f"{currency} {cap - basket - beans} por debajo del límite"),
         t("The can would cover the soup. You would still need six tortillas for tacos and two for lunch.",
           "La lata alcanzaría para la sopa. Seguirían faltando seis tortillas para los tacos y dos para el almuerzo.")),
    )
    choices = "".join(
        f'<details id="offers-{key}"{" open" if key == "both" else ""}><summary>{label}</summary>'
        f'<p class="pickup-offer-total"><strong>{currency} {total}</strong><span>{margin}</span></p><p>{effect}</p></details>'
        for key, label, total, margin, effect in cases
    )
    return f'''<section class="pickup-offers" id="competing-offers" aria-labelledby="pickup-offers-title">
<div><p class="pickup-kicker">{t("Before pickup · Free on iPhone", "Antes de recoger · Gratis en el iPhone")}</p>
<h2 id="pickup-offers-title">{t("Can you afford both substitutions?", "¿Te alcanza para los dos sustitutos?")}</h2>
<p>{t("On another order, the store offers two swaps. It’s 4:10 p.m. Both are still open. Use the store’s local time.", "En otro pedido, la tienda ofrece dos cambios. Son las 4:10 p. m. y todavía puedes aceptar los dos. Fíjate en la hora local de la tienda.")}</p>
<dl class="guide-facts guide-money"><div><dt>{t("Tortillas · until 4:30 p.m.", "Tortillas · hasta las 4:30 p. m.")}</dt><dd>{t(f"One pack of eight for {currency} {tortillas}. Six go to tacos and two to lunch.", f"Un paquete de ocho por {currency} {tortillas}. Seis van a los tacos y dos al almuerzo.")}</dd></div>
<div><dt>{t("Beans · until 4:45 p.m.", "Frijoles · hasta las 4:45 p. m.")}</dt><dd>{t(f"One can for {currency} {beans}. The whole can goes in the soup.", f"Una lata por {currency} {beans}. La lata entera va en la sopa.")}</dd></div></dl></div>
<div class="pickup-offer-options"><h3>{t("Compare the checkout totals", "Compara cuánto pagarías")}</h3>
<p>{t(f"Both replacements meet their item price limits. Your cap for the whole order is {currency} {cap}. The rest of the order comes to {currency} {basket}, including all fees, taxes, deposits and discounts. The store quotes zero for both unavailable originals and charges only for the replacements you take.",
      f"Los dos sustitutos están dentro del límite que fijaste para cada producto. Tu tope para todo el pedido es de {currency} {cap}. El resto del pedido suma {currency} {basket} con cargos, impuestos, depósitos y descuentos incluidos. La tienda indica que no cobrará los dos productos agotados y solo sumará los sustitutos que aceptes.")}</p>
<div class="pickup-offer-cases">{choices}</div></div>
<div class="pickup-offer-next"><h3>{t("Answer before the store’s cutoff", "Responde antes de que venza la oferta")}</h3>
<p>{t("In your private pickup order, save each price and the meals it covers. Choose up to one open offer per missing item. If the pack, price, deadline or fees change, check again. Include all charges in the final total.",
      "En tu pedido privado, anota el precio de cada oferta y para qué comidas alcanza. Elige como máximo una oferta vigente por producto. Si cambia el precio, el paquete, la hora límite o algún cargo, revisa otra vez. Suma todos los cargos al total.")}</p>
<p>{t("If you check again at 4:35 p.m. and the store has kept its original deadlines, only the bean offer is still open. Reply through the retailer, then record its response on your iPhone. When the bags arrive, count what you received and what you can actually use.",
      "Si vuelves a revisar a las 4:35 p. m. y la tienda mantiene sus plazos, solo sigue vigente la oferta de los frijoles. Responde directamente a la tienda y luego registra su respuesta en el iPhone. Al recibir las bolsas, cuenta cuánto llegó y cuánto puedes usar.")}</p></div></section>'''


def backup_dinner(locale):
    def t(en, es):
        return local(locale, en, es)

    currency = t("USD", "MXN")
    pack, extra, total, cap = t(("2", "0.50", "4.50", "5"), ("20", "5", "45", "50"))
    times = (
        ("early", "5:40", "5:50", "5:56", t("Either dinner can be ready by six. The second dinner still depends on buying the wraps.", "Puedes preparar cualquiera de las dos antes de las seis. La segunda depende de que consigas las tortillas.")),
        ("late", "5:45", "5:55", "6:01", t("Make the three wraps you have. The extra stop would put dinner one minute past six.", "Prepara las tres tortillas que tienes. Si sales a comprar, servirías un minuto después de las seis.")),
    )
    outcomes = "".join(
        f'<details id="backup-{key}" name="backup-start"{" open" if key == "early" else ""}>'
        f'<summary>{t("Start at", "Empezar a las")} {start}</summary><dl>'
        f'<div><dt>{t("Three warm wraps · 10 min", "Tres tortillas calientes · 10 min")}</dt><dd>{usual}</dd></div>'
        f'<div><dt>{t("Dinner with a store stop · 16 min", "Cena con una vuelta a la tienda · 16 min")}</dt><dd>{trip}</dd></div>'
        f'</dl><p>{decision}</p></details>'
        for key, start, usual, trip, decision in times
    )
    alt = t("U.S. iPhone example showing a 10-minute dinner and a 16-minute alternative with two packs and USD 4.50 in extra costs.",
            "La cena con las tortillas que ya tienes toma 10 minutos. La otra toma 16 y requiere comprar dos paquetes. El viaje y la compra suman 45 pesos.")
    return f'''<section class="pickup-backup" id="backup-dinner" aria-labelledby="backup-title">
<div class="pickup-backup-intro"><p class="pickup-kicker">{t("After pickup", "Después de recoger")}</p>
<h2 id="backup-title">{t("Which last-minute dinner can you serve by six?", "¿Qué puedes preparar de último momento para las seis?")}</h2>
<p class="guide-check guide-access"><strong>{t("Try both start times here for free.", "Prueba aquí los dos horarios gratis.")}</strong> {t("Comparing backup recipes on iPhone uses Household.", "Para comparar cenas de repuesto en el iPhone necesitas Hogar.")} {stories.household_launch(locale)}</p>
<p>{t("Five good wraps came home on this shared trip. Two are for lunch. One backup recipe uses the three left in the kitchen. The other needs three more from the store.",
      "En este pedido compartido llegaron cinco tortillas enteras. Dos son para el almuerzo. Una receta de repuesto lleva las tres que quedan. Para la otra tendrías que ir a la tienda por tres más.")}</p></div>
<div class="pickup-starts"><h3>{t("Choose your start time", "Elige a qué hora empiezas")}</h3>{outcomes}
<a class="text-link" href="{route("meals", locale)}#ingredient-dinners">{t("Find a dinner with the ingredients that arrived", "Buscar una cena con los ingredientes que sí llegaron")} →</a></div>
<div class="pickup-backup-cost"><h3>{t("Is the extra trip worth it?", "¿Conviene volver a la tienda?")}</h3>
<p>{t(f"You checked that each pack has two usable wraps. To cover three missing wraps you need two whole packs at {currency} {pack} each. With {currency} {extra} for fees and travel, that’s {currency} {total} against a {currency} {cap} limit. Allow eight minutes to cook and eight for the round trip.",
      f"Ya revisaste que cada paquete trae dos tortillas utilizables. Para completar las tres que faltan necesitas dos paquetes enteros. Cuestan {currency} {pack} cada uno. Con {currency} {extra} por cargos y traslado, gastarías {currency} {total} de tu límite de {currency} {cap}. Calcula ocho minutos para cocinar y ocho para ir y volver.")}</p>
<h3>{t("Compare the two recipes on iPhone", "Compara las dos recetas en el iPhone")}</h3>
<ol class="guide-instructions"><li>{t("As the shopper in charge, use your active Household planner seat to open the shared order you placed.", "Si tienes la compra a tu cargo y un lugar activo a tu nombre en Hogar, abre el pedido compartido que ya hiciste.")}</li>
<li>{t("Open “What came home”, then “Repair a scheduled meal” and “Household fallback recipes”. Pick two recipes you agreed on. Check the food, prep time and when you want to eat.", "Abre «Lo que llegó», luego «Resolver una comida programada» y «Recetas alternativas del hogar». Elige dos recetas que ya aceptaron. Revisa los alimentos, el tiempo de preparación y la hora de servir.")}</li>
<li>{t("For a store stop, check what’s in stock, how much you can use and what you’d spend. Review any repeated dinner, extra trip or food still missing. Count new wraps when they arrive.", "Si vas a la tienda, revisa qué hay, cuánto puedes usar y qué gastarías. Confirma si aceptas repetir cena, hacer otro viaje o dejar algo pendiente. Cuenta las tortillas nuevas cuando lleguen.")}</li></ol></div>
<figure class="pickup-capture pickup-backup-screen"><a data-zoom href="/assets/screens/{locale}/backup-dinner-comparison.webp" aria-label="{t("See the comparison on iPhone", "Ver la comparación en el iPhone")}" data-zoom-alt="{alt}">
<div class="pickup-frame"><img {screen_sources(locale, "backup-dinner-comparison", "(max-width: 720px) 84vw, 360px")} width="1206" height="2622" alt="{alt}" loading="lazy" decoding="async"></div>
{t("See the comparison on iPhone", "Ver la comparación en el iPhone")} <span aria-hidden="true">↗</span></a>
<figcaption>{t("U.S. iPhone example. The extra packs appear as a proposed purchase.", "En el iPhone, los dos paquetes cuestan 40 pesos. Con 5 pesos de traslado y cargos, la compra propuesta suma 45 pesos.")}</figcaption></figure>
<div class="pickup-manual"><strong>{t("Free on iPhone", "Gratis en el iPhone")}</strong><p>{t("For an open private pickup linked to a dinner, enter a replacement meal yourself, check the portions and confirm the change.", "Si tu pedido privado sigue abierto y está vinculado a una cena, escribe el reemplazo, revisa las porciones y confirma el cambio.")}</p></div></section>'''


def render(locale):
    def t(en, es):
        return local(locale, en, es)
    list_url = route("list", locale)
    receipt_url = route("receipt", locale)
    rows = (
        (t("Tuesday’s tacos", "Tacos del martes"), 6, 4, 2),
        (t("Wednesday’s quesadillas", "Quesadillas del miércoles"), 4, 0, 4),
        (t("Lunch set aside", "Almuerzo apartado"), 2, 2, 0),
    )
    allocations = "".join(f'<tr><th scope="row">{name}</th><td>{need}</td><td>{allocated}</td><td><strong>{short}</strong></td></tr>' for name, need, allocated, short in rows)
    stock = (
        ("12", t("Ordered", "Pedidas")), ("8", t("Received", "Recibidas")),
        ("6", t("Can use", "Se pueden usar")), ("2", t("Set aside for lunch", "Apartadas para el almuerzo")),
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

    allocation = stories.evidence(locale, "pickup-allocation-detail-720.webp", "pickup-allocation.webp", (720, 660),
        t("Tuesday’s tacos have four wraps and need two more. Wednesday needs four. Lunch has both its wraps.", "Hay cuatro tortillas para los tacos del martes y faltan dos. Para el miércoles faltan cuatro. El almuerzo ya tiene sus dos tortillas."),
        t("The shopper kept two wraps for lunch. The iPhone breaks the six-wrap shortage down by dinner.", "La persona que recibió la compra dejó dos tortillas para el almuerzo. El iPhone muestra cuántas de las seis que faltan corresponden a cada cena."))
    opening = stories.intro(locale, "pickup",
        t("Six good wraps. How many can you use for dinner?", "Hay seis tortillas enteras. ¿Cuántas quedan para cenar?"),
        t("You ordered 12 wraps, eight arrived, and two were torn. Of the six you can use, two were promised for lunch. That leaves four for dinner.", "Pediste 12 tortillas, llegaron ocho y dos se rompieron. De las seis que sí puedes usar, ya apartaste dos para el almuerzo. Te quedan cuatro para cenar."),
        f'<a class="button" href="#meal-count">{t("Count what’s missing for dinner", "Ver cuántas faltan para la cena")} ↓</a>', allocation)
    return f'''<article class="pickup wrap"><nav class="pickup-crumb" aria-label="{t("Breadcrumb","Ruta de navegación")}"><a href="{route("home",locale)}">{t("Home","Inicio")}</a> / {t("Grocery pickup","Pedido del súper")}</nav>
{opening}
<div class="pickup-ticket"><p class="pickup-kicker">{t("1 pack missing · 4 wraps per pack","Falta 1 paquete · 4 tortillas por paquete")}</p><h2>{t("Wraps","Tortillas")}</h2><dl>{counts}</dl><div class="pickup-answer"><strong>4</strong><span>{t("available for dinner","disponibles para la cena")}</span></div></div>
<section class="pickup-block pickup-allocation" id="meal-count"><div><p class="pickup-kicker">{t("When you unpack", "Al guardar la compra")}</p><h2>{t("Which dinners are short?", "¿Cuántas tortillas faltan para cada comida?")}</h2>
<p>{t("Of the eight wraps that arrived, six can hold a filling. Set two aside for lunch. The other four go to Tuesday’s tacos.", "De las ocho tortillas que llegaron, seis sirven para rellenar. Aparta dos para el almuerzo y usa las otras cuatro para los tacos del martes.")}</p>
<table><caption>{t("Wraps by meal","Tortillas por comida")}</caption><thead><tr><th scope="col">{t("Meal","Comida")}</th><th scope="col">{t("Needs","Necesita")}</th><th scope="col">{t("Has","Tiene")}</th><th scope="col">{t("Short","Faltan")}</th></tr></thead><tbody>{allocations}</tbody></table>
<p class="pickup-shortage">{t("<strong>You still need six wraps.</strong> Two for Tuesday and four for Wednesday. Replacing the missing four-pack leaves you two short. Buy two packs of four or change one dinner.", "<strong>Todavía te faltan seis tortillas.</strong> Dos para el martes y cuatro para el miércoles. Si repones el paquete de cuatro, aún te faltarán dos. Compra dos paquetes de cuatro o cambia una cena.")}</p>
<a class="button" href="{list_url}#worksheet" data-pickup-handoff data-label="{t("Add the 6 missing wraps to my list","Agregar a mi lista las 6 tortillas que faltan")}">{t("Open a grocery list","Abrir una lista del súper")} →</a>
<p>{t("Your browser list keeps one line for these six wraps, even if you add them again.", "En la lista del navegador, las seis tortillas quedan en un solo renglón aunque las vuelvas a agregar.")}</p>
<noscript><p>{t("For a paper list, write down six wraps for the two dinners.", "En una lista en papel, anota seis tortillas para las dos cenas.")}</p></noscript>
<p><a class="text-link" href="{receipt_url}">{t("Check the receipt against what arrived", "Comparar el ticket con lo que llegó")} →</a></p></div>
<div class="pickup-order-evidence">{arrival}
<details><summary>{t("See how many wraps each meal gets on iPhone", "Ver cuántas tortillas le tocan a cada comida en el iPhone")}</summary>{plans}</details></div></section>
<nav class="pickup-branches" aria-label="{t("Other pickup decisions", "Otros casos del pedido")}"><a href="#competing-offers">{t("Compare substitutions before pickup", "Comparar sustitutos antes de recoger el pedido")} ↓</a>
<a href="#backup-dinner">{t("Choose a backup dinner after pickup", "Elegir una cena para las seis después de recogerlo")} ↓</a></nav>
{competing_offers(locale)}
{backup_dinner(locale)}
<section class="pickup-choice"><h2>{t("About the iPhone examples", "Acerca de los ejemplos en el iPhone")}</h2>
<p class="pickup-region">{t("Free is planned for the U.S. and Mexico. Household Annual is planned for the U.S. App Store. New paid subscriptions are unavailable in Mexico.", "El plan gratis está previsto para México y EE. UU. El plan Hogar anual está previsto para la App Store de EE. UU. En México no se ofrecen nuevas suscripciones de pago.")}</p>
<p class="pickup-note"><a href="{route("free",locale)}#iphone-availability">{t("Check iPhone availability","Consultar la disponibilidad para iPhone")}</a>. {t("These are real iPhone screens with sample order and meal records.", "Son pantallas reales del iPhone con un pedido de ejemplo. Los nombres de las comidas en las dos primeras capturas se guardaron en inglés.")}</p>
</section></article>'''
