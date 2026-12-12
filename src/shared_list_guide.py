"""A household request, a shared aisle and a dated list copy on iPhone."""

import kitchen_stories as stories
from responsive_media import screen_sources
from routes import local, route


def metadata(locale):
    return (
        local(locale, "How to share a grocery list on iPhone", "Cómo compartir la lista del súper en iPhone"),
        local(locale,
              "Learn how to send a grocery list by text for free. See why a copy stays the same and how two adults can share a shopping trip with Household.",
              "Manda gratis una copia de la lista del súper. Descubre por qué esa copia no cambia y cómo dos personas adultas pueden hacer la compra con el plan Hogar."),
    )


def render(locale):
    def t(en, es):
        return local(locale, en, es)

    def link(key, en, es, fragment=""):
        return f'<a class="sl-link" href="{route(key, locale)}{fragment}">{t(en, es)} <span aria-hidden="true">→</span></a>'

    # The two locales use independent example budgets in local currency.
    before, cereal, cap, after, over = t(
        ("$37.20", "$3.49", "$38.00", "$40.69", "$2.69"),
        ("$342", "$49", "$350", "$391", "$41"),
    )
    time = t("6:00 p.m.", "6:00 p. m.")
    review_width, review_height = t((840, 689), (1120, 869))

    oats = stories.guide_preview(locale, "oats-substitute-detail.webp", "oats-substitute.webp", (720, 480),
        t("A shared request for oats shows that the requester accepted plain store-brand oats as a substitute.", "En la solicitud compartida, la persona que pidió avena aceptó avena natural de la marca del súper como sustituto."),
        t("The person who asked for oats approved the store brand.", "Quien pidió avena aceptó la marca del súper."))
    actions = link("list", "Open my list in Store mode", "Abrir mi lista para copiar", "#store-mode")
    actions += f"""<nav class="sl-jumps" aria-label="{t("Live list", "Lista en vivo")}"><a href="#picking">{t("Try the shared-list example", "Probar el ejemplo de la lista")}</a></nav>"""
    art = '<div class="gg-share-art"><img src="/assets/grocery-pear-share.webp" width="480" height="480" alt=""></div>'
    opening = stories.intro(locale, "shared",
        t("Text a copy or shop together?", "¿Mandas una copia o compran juntos?"),
        t("Copy what’s left for free in your browser. In <strong>Store mode</strong>, choose <strong>Copy what’s left</strong>. Check the items, then paste the text into a message. Later checkmarks won’t change the copy.",
          "Copia gratis los pendientes en tu navegador. Elige <strong>En la tienda</strong> y luego <strong>Copiar lo que falta</strong>. Revisa los productos y pega el texto en un mensaje. Si marcas algo después, la copia no cambia."),
        actions, stories.grocery_screen(locale, "shared"), access="shared", fragment="web-copy")
    return f'''<article class="sl-guide gg-guide wrap">
{opening}

<section class="sl-copy" id="copy" tabindex="-1" aria-labelledby="sl-copy-title">
<div class="gg-row gg-copy-how">
<div><p class="sl-kicker"><a class="guide-plan-link" href="{route('free', locale)}#free-offline-list">{t("Free on iPhone", "Gratis en el iPhone")}</a> · {t("Dated copy · iPhone preview", "Copia con fecha · Vista previa para iPhone")}</p>
<h2 id="sl-copy-title">{t("Send only what’s missing", "Manda solo lo que falta")}</h2>
<p>{t("Shop offline and send a copy when you have a signal. The other person can read it without the app.", "Puedes hacer el súper sin señal y enviar una copia cuando recuperes la conexión. La otra persona puede leerla sin la app.")}</p>
<ol class="gg-steps">
<li>{t("In <strong>Shop</strong>, add a grocery. Open <strong>List options (…)</strong> and tap <strong>Preview list copy</strong>.", "En <strong>Compras</strong>, agrega un producto. Abre <strong>Opciones de la lista (…)</strong> y toca <strong>Vista previa de la lista</strong>.")}</li>
<li>{t("Select the groceries you still need. Tap <strong>Preview message</strong> to check the quantities and date.", "Selecciona los productos pendientes que quieras compartir. Toca <strong>Ver el mensaje</strong> para revisar las cantidades y la fecha.")}</li>
<li>{t("Tap <strong>Choose how to send</strong> and pick a recipient. Send a new copy if anything changes.", "Toca <strong>Elegir cómo enviarlo</strong> y elige a quién mandarlo. Si algo cambia, envía otra copia.")}</li>
</ol>
<p>{t("On the web, you can send a copy now. You don’t need the iPhone app.", "En el sitio web ya puedes enviar una copia sin tener la app para iPhone.")}</p>
{link("list", "Make my list in this browser", "Hacer mi lista en este navegador", "#worksheet")}</div>
{art}</div>

<div class="gg-message"><p class="gg-eyebrow">{t("Luis texts Mar", "Luis le escribe a Mar")}</p>
<blockquote><time datetime="2026-11-08T17:20">{t("Nov 8 · 5:20 p.m.", "8 nov · 5:20 p. m.")}</time>
{t("“Mar, can you grab one bag of rice?”", "«Mar, ¿puedes traer una bolsa de arroz?»")}</blockquote>
<p>{t("The message stays the same. Mar texts back “Got it!” and Luis checks off the last bag on his private list.", "El mensaje sigue igual. Mar responde «¡Ya la tengo!» y Luis marca la última bolsa en su lista privada.")}</p></div>
</section>

<section class="sl-ticket gg-row" id="picking" tabindex="-1" aria-labelledby="sl-ticket-title">
<div><p class="sl-kicker"><a class="guide-plan-link" href="{route('household', locale)}#hh-free-picking">{t("Household", "Plan Hogar")}</a> · {t("Live list", "Lista en vivo")}</p>
<h2 id="sl-ticket-title">{t("Who has the last bag?", "¿Quién lleva la última bolsa?")}</h2>
<p>{t("Try it here for free. At launch, live updates on iPhone use a U.S. Household plan. Both adults need internet and permission for the trip.", "Pruébalo aquí gratis. En el iPhone se necesita una suscripción a Hogar de EE. UU. con lista en vivo. Ambos adultos necesitan conexión y permiso para esa compra.")}</p>
<p>{t("Mar shares the rice with Luis. Both can mark what they pick. Only Mar checks out.", "Mar comparte el arroz con Luis. Ambos marcan lo que llevan. Solo Mar paga en caja.")}</p>
<p class="sl-plan-note">{t("An invited adult in Mexico can join without buying a plan. A planning seat is for menus. Mar decides which groceries to share.", "Una persona adulta invitada desde México puede unirse sin pagar. El lugar para planear es para los menús. Mar elige los productos que comparte.")}</p></div>
<div class="gg-try-rice">
<fieldset class="sl-choose"><legend>{t("Luis marked two bags of rice. Mar found the third, so Luis releases it.", "Luis marcó dos bolsas de arroz. Mar encontró la tercera y Luis la dejó libre.")}</legend>
<label><input id="sl-last" type="checkbox" aria-controls="sl-bag-result">{t("Mark the last bag in Mar’s cart", "Marcar la última bolsa en el carrito de Mar")}</label></fieldset>
<div id="sl-bag-result" role="status" aria-atomic="true"><div class="sl-bag-outcome sl-two"><strong>{t("2 of 3 picked", "2 de 3 en el carrito")}</strong>
<p>{t("Both lists show one bag left. Mar can mark it when it’s in the cart.", "En ambas listas falta una bolsa. Mar puede marcarla en cuanto la ponga en el carrito.")}</p></div>
<div class="sl-bag-outcome sl-last"><strong>{t("3 of 3 picked", "3 de 3 en el carrito")}</strong><p>{t("Both lists update. Mar handles checkout. The text Luis sent still shows one bag to buy.", "Las dos listas se actualizan. Mar se encarga de pagar. El mensaje de Luis aún muestra una bolsa pendiente.")}</p></div></div></div>
</section>

<section class="sl-case" id="sl-picking-steps" aria-labelledby="sl-picking-title">
<div class="sl-section-head"><p class="sl-kicker">{t("Two adults in different aisles", "Dos personas en distintos pasillos")}</p>
<h2 id="sl-picking-title">{t("Luis gets the rice. Mar gets the tortillas.", "Luis va por el arroz. Mar, por las tortillas.")}</h2></div>
<ol class="gg-steps gg-aisles"><li><h3>{t("Mar chooses two items", "Mar elige dos productos")}</h3>
<p>{t("In <strong>Live shared list</strong>, Mar taps <strong>Choose adult and rows</strong> and selects Luis, an adult with access to the trip. She shares the rice and tortillas.", "En <strong>Lista compartida en tiempo real</strong>, Mar toca <strong>Elegir la persona y los artículos</strong> y elige a Luis, un adulto con acceso a la compra. Comparte el arroz y las tortillas.")}</p>
<p>{t(f"She sets <strong>Shared until</strong> to {time} and taps <strong>Share selected rows</strong>.", f"En <strong>Se comparte hasta</strong>, pone las {time} y toca <strong>Compartir los artículos seleccionados</strong>.")}</p></li>
<li><h3>{t("Luis takes two bags", "Luis recoge dos bolsas")}</h3>
<p>{t("Luis opens the rice and taps <strong>Claim this row</strong>. He finds two bags. He sets <strong>Packs to pick</strong> to 2 and taps <strong>Mark picked</strong>.", "Luis abre el arroz y toca <strong>Encargarme de este artículo</strong>. Encuentra dos bolsas. En <strong>Paquetes que voy a recoger</strong> pone 2 y toca <strong>Marcar como recogido</strong>.")}</p>
<p>{t("Once confirmed, both see 2 of 3. Mar picks up the tortillas.", "Al confirmarse el cambio, ambos ven 2 de 3. Mar recoge las tortillas.")}</p></li>
<li><h3>{t("Mar spots the third", "Mar encuentra la tercera")}</h3>
<p>{t("Luis taps <strong>Release the remaining pack</strong>. Mar can now mark the last bag and finish the shop.", "Luis toca <strong>Dejar libre el paquete restante</strong>. Ahora Mar puede marcar la última bolsa y terminar la compra.")}</p>
<p>{t(f"Mar can tap <strong>End sharing</strong> before access expires at {time}", f"Mar puede tocar <strong>Dejar de compartir</strong> antes de que venza el acceso a las {time}")}</p></li></ol>
</section>

<section class="sl-case" id="request" aria-labelledby="sl-request-title">
<div class="sl-request-proof"><div>
<div class="sl-section-head"><p class="sl-kicker"><a class="guide-plan-link" href="{route('free', locale)}#cross-border-invite">{t("Free with an invitation", "Gratis con invitación")}</a> · {t("A request from home", "Una solicitud desde casa")}</p>
<h2 id="sl-request-title">{t("“Can you get a box of cereal?”", "«¿Me traes una caja de cereal?»")}</h2></div>
<ol class="sl-steps gg-steps">
<li><h3>{t("Luis asks for cereal", "Luis pide el cereal")}</h3>
<p>{t("Mar’s trip accepts requests. Luis has permission to ask without using a paid planning seat. He checks the item, quantity and trip, then chooses <strong>Send reviewed request</strong>. Once the household receives it, the requester sees <strong>Received, waiting for review</strong>.", "La compra de Mar admite solicitudes. Luis tiene permiso para pedir sin ocupar un lugar de pago. Revisa el producto, la cantidad y la compra, y toca <strong>Enviar la solicitud revisada</strong>. Cuando el hogar la recibe, aparece <strong>Recibido, pendiente de revisión</strong>.")}</p></li>
<li><h3>{t("Mar checks the total", "Mar revisa el total")}</h3>
<p>{t("Mar opens <strong>Family requests</strong>. With access to this trip’s budget, she taps <strong>Add packs to this shop</strong> and enters the price for one box. Then she taps <strong>Review decision</strong> to see the new checkout total.", "Mar abre <strong>Solicitudes de la familia</strong>. Si tiene permiso para ver el presupuesto de esta compra, toca <strong>Agregar paquetes a esta compra</strong> y anota el precio de una caja. Después toca <strong>Revisar decisión</strong> para ver cuánto pagaría en caja.")}</p></li>
</ol></div>
<figure class="sl-proof guide-detail"><figcaption><span>{t("iPhone · Family requests", "iPhone · Solicitudes de la familia")}</span>
<strong>{t("The cereal puts the trip over budget.", "Con el cereal, la compra rebasa el límite.")}</strong></figcaption>
<a data-zoom href="/assets/screens/{locale}/shared-cereal-review.webp"><img {screen_sources(locale, "shared-cereal-review", "(max-width: 720px) 78vw, min(35vw, 460px)")} loading="lazy" width="{review_width}" height="{review_height}" decoding="async" alt="{t('The native checkout preview shows a $40.69 total, $2.69 over a $38 cap after adding $3.49 cereal.', 'En esta compra en dólares estadounidenses, el cereal de 3.49 sube el total de 37.20 a 40.69. La compra rebasa el límite de 38.00 por 2.69 dólares.')}"><span>{t("Enlarge the checkout review", "Ampliar el detalle de la compra")} <span aria-hidden="true">↗</span></span></a>
<p>{t("US example in USD. The shopper sees the new total before deciding whether to add the box.", "En esta compra de ejemplo, la app muestra los precios en dólares estadounidenses. Abajo puedes tomar la misma decisión con un presupuesto en pesos mexicanos.")}</p></figure></div>
<div class="sl-case-grid"><div class="sl-budget">
<h3>{t("Will it fit the budget?", "¿Alcanza para el cereal?")}</h3>
<p class="sl-currency">{t("Example checkout estimate · USD", "Estimación de ejemplo · MXN")}</p>
<dl><div><dt>{t("Expected checkout before cereal", "Total previsto sin el cereal")}</dt><dd>{before}</dd></div>
<div><dt>{t("One box of cereal", "Una caja de cereal")}</dt><dd>+{cereal}</dd></div>
<div class="sl-total"><dt>{t("Expected with cereal", "Total previsto con el cereal")}</dt><dd>{after}</dd></div>
<div><dt>{t("Cap for the whole checkout", "Límite para toda la compra")}</dt><dd>{cap}</dd></div></dl>
<p class="sl-over"><strong>{t(f"{over} over the cap", f"{over} por encima del límite")}</strong></p>
<p class="sl-fine">{t("Tax, fees, deposits and discounts stay the same. Check the receipt for the final amount.", "Los impuestos, cargos, depósitos y descuentos siguen igual. Revisa el total final en el ticket.")}</p>
</div>
<div class="sl-decisions"><div><h3>{t("What should Mar do?", "¿Qué decide Mar?")}</h3><p>{t("Choose an answer to see what Luis hears back.", "Abre una opción para ver qué respuesta recibe Luis.")}</p></div>
<div class="sl-choices"><details><summary>{t("Include the cereal today", "Llevar el cereal hoy")}</summary><p>{t(f"Mar agrees to spend {over} over the limit and taps <strong>Apply reviewed decision</strong>. The new estimate is {after}. Luis sees <strong>Added to the plan</strong>. A purchase can be confirmed separately after the trip.", f"Mar acepta gastar {over} de más y toca <strong>Aplicar la decisión revisada</strong>. El nuevo total previsto es {after}. Luis ve <strong>Agregado al plan</strong>. Después del súper se puede confirmar por separado si se compró.")}</p></details>
<details><summary>{t("Save the cereal for next time", "Dejar el cereal para la próxima")}</summary><p>{t(f"Mar selects <strong>Save for next shop</strong>, reviews that choice and applies it. This trip still comes to an estimated {before}. Luis sees <strong>Saved for next shop</strong>.", f"Mar elige <strong>Guardar para la próxima compra</strong>, revisa la decisión y la aplica. El total estimado de hoy sigue en {before}. Luis ve <strong>Guardado para la próxima compra</strong>.")}</p></details></div></div></div>
</section>

<section class="gg-row gg-oats" aria-labelledby="gg-oats-title">
<div><p class="gg-eyebrow">{t("A backup at the shelf", "Una alternativa en el pasillo")}</p>
<h2 id="gg-oats-title">{t("What if the oats sell out?", "¿Y si se acaba la avena?")}</h2>
<p>{t("On trips that allow substitutes, Ana can tell Mar which oats to get instead. She can ask for the exact pack, approve another brand or ask Mar to skip the item.", "Si la compra admite sustitutos, Ana puede decirle a Mar qué avena llevar. Puede pedir el paquete exacto, aceptar otra marca o pedirle que no lleve avena.")}</p>
{link("household", "See Ana’s three choices", "Ver las tres opciones de Ana", "#oats-substitute")}</div>
{oats}</section>

<aside class="sl-access" aria-labelledby="sl-access-title"><h2 id="sl-access-title">{t("Who needs a paid plan?", "¿Quién necesita el plan de pago?")}</h2><dl class="guide-facts guide-access">
<div><dt>{t("Send a copy", "Mandar una copia")}</dt><dd>{t("With Free, only Luis edits his private list. He can send Mar a fresh copy whenever it changes.", "Con el plan gratis, solo Luis edita su lista privada. Puede mandarle otra copia a Mar cuando algo cambie.")}</dd></div>
<div><dt>{t("Ask for groceries", "Pedir productos")}</dt><dd>{t("Luis can request cereal without a paid seat if the trip allows requests and he has permission.", "Luis puede pedir cereal sin ocupar un lugar de pago si la compra admite solicitudes y tiene permiso.")} <a class="guide-plan-link" href="{route('free', locale)}#cross-border-invite">{t("Joining a U.S. household from Mexico?", "¿Te invitaron desde EE. UU. y estás en México?")}</a></dd></div>
<div><dt>{t("Pick together", "Llenar el carrito")}</dt><dd>{t("On an eligible U.S. Household trip, Mar chooses what Luis can mark. Both need internet. Only Mar can approve requests or check out because she’s the assigned shopper.", "Si la compra del plan Hogar de EE. UU. admite una lista en vivo, Mar elige qué puede marcar Luis. Ambos necesitan conexión. Solo Mar puede aprobar solicitudes o pagar porque está a cargo de la compra.")}</dd></div>
<div><dt>{t("Plan dinners", "Planear las cenas")}</dt><dd><a class="guide-plan-link" href="{route('household', locale)}#hh-seats">{t("Household Annual", "El plan Hogar anual")}</a> {t("is planned for the U.S. only. The payer can name up to two adults to plan dinners. Each needs separate permission to see the trip budget.", "está previsto solo para EE. UU. Quien paga puede asignar hasta dos lugares para planear a personas adultas. Para ver el presupuesto de la compra se necesita otro permiso.")}</dd></div></dl>
<div class="sl-related">{link("household", "Ask another adult to check what’s in the cupboard", "Pídele a otra persona que revise la alacena", "#cupboard-check")}{link("free", "Compare Free and Household Annual", "Compara el plan gratuito y el plan Hogar anual", "#compare-plans")}{link("shopping", "See how to record a partial shop on iPhone", "Ver cómo anotar una compra incompleta en el iPhone")}</div></aside>

<nav class="gg-return" aria-labelledby="gg-return-title"><div>
<h2 id="gg-return-title">{t("Keep shopping in this browser", "Sigue con tu lista en este navegador")}</h2>
<p>{t("Check off what’s already in the cart. Your browser list stays separate from the iPhone examples.", "Marca lo que ya llevas en el carrito. Tu lista del navegador se guarda por separado de los ejemplos del iPhone.")}</p></div>
<a class="button" href="{route('list',locale)}#worksheet">{t("Back to my grocery list", "Volver a mi lista del súper")} <span aria-hidden="true">→</span></a></nav>
{stories.guide_end(locale, "shared")}
</article>'''
