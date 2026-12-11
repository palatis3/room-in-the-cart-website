"""A household request, a shared aisle and a dated list copy on iPhone."""

import kitchen_stories as stories
from responsive_media import screen_sources
from routes import local, route


def metadata(locale):
    return (
        local(locale, "How to share a grocery list on iPhone", "Cómo compartir la lista del súper en iPhone"),
        local(locale,
              "Try sharing a grocery list in a web example. See who picks the last bag of rice, who can add cereal, and how to text a copy that shows the date.",
              "Prueba una lista del súper compartida. Ve quién recoge la última bolsa de arroz, quién decide si llevan cereal y cómo mandar una copia por mensaje."),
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
    time = t("6:00 pm", "6:00 p. m.")
    review_width, review_height = t((840, 689), (1120, 869))

    screen = stories.guide_preview(locale, "oats-substitute-detail.webp", "oats-substitute.webp", (720, 480),
        t("A shared request for oats shows that the requester accepted plain store-brand oats as a substitute.", "En la solicitud compartida, la persona que pidió avena aceptó avena natural de la marca del súper como sustituto."),
        t("A live trip also helps with substitutions. Here the person who asked for oats approved the store brand.", "En una compra compartida también puedes ver las sustituciones. Aquí, quien pidió la avena aceptó la marca del súper."))
    actions = f"""<nav class="sl-jumps" aria-label="{t("Live list", "Lista en vivo")}"><a href="#picking">{t("Try the shared-list example", "Probar el ejemplo de la lista")}</a></nav>"""
    opening = stories.intro(locale, "shared",
        t("Text a copy or shop together?", "¿Mandas una copia o comparten la lista?"),
        t("Luis has two bags of rice in the cart and needs a third. He can text Mar what’s missing for free. On a live Household list, both see when the last bag is in the cart.",
          "Luis lleva dos bolsas de arroz y le falta una. Puede mandarle a Mar una copia gratis con lo que falta. En la lista en vivo del plan Hogar, los dos ven cuándo ya están las tres."),
        actions, screen, access="shared")
    return f'''<article class="sl-guide wrap">
{opening}
<div class="ks-shared-choices">
<section class="sl-copy" id="copy" aria-labelledby="sl-copy-title">
<p class="sl-kicker"><a class="guide-plan-link" href="{route('free', locale)}#free-offline-list">{t("Free on iPhone", "Gratis en el iPhone")}</a> · {t("Dated copy", "Copia con fecha")}</p>
<h2 id="sl-copy-title">{t("Text Mar what’s missing", "Mándale a Mar lo que falta")}</h2>
<p>{t("Luis marks two bags on his private list, even without a signal. When he’s back online, he selects the one he still needs, checks the copy and sends it.", "Luis marca dos bolsas en su lista privada, aunque no tenga señal. Cuando recupera la conexión, selecciona la que le falta, revisa la copia y la manda.")}</p>
<blockquote><time datetime="2026-11-08T17:20">{t("Nov 8 · 5:20 p.m.", "8 nov · 5:20 p. m.")}</time>
{t("“Mar, can you grab one bag of rice?”", "«Mar, ¿puedes traer una bolsa de arroz?»")}</blockquote>
<p>{t("Mar reads it without the app. The message won’t update, so she texts back “Got it!” and Luis checks off the last bag.", "Mar lo lee sin la app. Como el mensaje no se actualiza, le contesta «¡Ya la tengo!» y Luis marca la última bolsa.")}</p>
{link("list", "Make my list in this browser", "Hacer mi lista en este navegador", "#worksheet")}</section>
<section class="sl-ticket" id="picking" aria-labelledby="sl-ticket-title">
<p class="sl-kicker"><a class="guide-plan-link" href="{route('household', locale)}#hh-free-picking">{t("Household", "Plan Hogar")}</a> · {t("Live list", "Lista en vivo")}</p>
<h2 id="sl-ticket-title">{t("Check off the rice together", "Marquen el arroz entre los dos")}</h2>
<p>{t("Try it here for free. On iPhone, live updates need an eligible U.S. Household plan, internet and permission for this trip.", "Pruébalo aquí gratis. En el iPhone se necesita un plan Hogar de EE. UU. con acceso a la lista en vivo, conexión y permiso para esta compra.")}</p>
<fieldset class="sl-choose"><legend>{t("Luis marked two bags of rice. Mar found the third, so Luis releases it.", "Luis marcó dos bolsas de arroz. Mar encontró la tercera y Luis la dejó libre.")}</legend>
<label><input id="sl-last" type="checkbox" aria-controls="sl-bag-result">{t("Let Mar pick the last bag", "Encargarle la última bolsa a Mar")}</label></fieldset>
<div id="sl-bag-result" role="status" aria-atomic="true"><div class="sl-bag-outcome sl-two"><strong>{t("2 of 3 picked", "2 de 3 en el carrito")}</strong>
<p>{t("Both lists show one bag left. Mar can mark it as soon as it’s in the cart.", "En ambas listas falta una bolsa. Mar puede marcarla en cuanto la ponga en el carrito.")}</p></div>
<div class="sl-bag-outcome sl-last"><strong>{t("3 of 3 picked", "3 de 3 en el carrito")}</strong><p>{t("Both lists update when Mar marks the bag. Mar handles checkout. A texted copy would still show one bag to buy.", "Cuando Mar marca la bolsa, las dos listas se actualizan. Mar se encarga de pagar. Una copia por mensaje todavía mostraría una bolsa pendiente.")}</p></div></div></section></div>

<section class="sl-case" id="sl-picking-steps" aria-labelledby="sl-picking-title">
<div class="sl-section-head"><p class="sl-kicker">{t("Two adults at the store", "Dos personas en la tienda")}</p>
<h2 id="sl-picking-title">{t("“I’ll get the rice. Can you grab the tortillas?”", "«Yo busco el arroz. ¿Tú vas por las tortillas?»")}</h2></div>
<div class="sl-pick-grid"><div class="sl-pick-copy"><h3>{t("Choose what the other adult sees", "Elige qué puede ver la otra persona")}</h3>
<p>{t("Mar opens <strong>Live shared list</strong>, taps <strong>Choose adult and rows</strong> and picks Luis, an adult in her household with access. She shares the three bags of rice and one pack of tortillas she put on the list. Family requests, like the cereal below, are handled separately.", "Mar abre <strong>Lista compartida en tiempo real</strong>, toca <strong>Elegir la persona y los artículos</strong> y selecciona a Luis, un adulto de su hogar con acceso. Comparte las tres bolsas de arroz y el paquete de tortillas que ella anotó. Las solicitudes de la familia, como la del cereal, se revisan aparte.")}</p>
<p>{t(f"The shopper sets <strong>Shared until</strong> to {time} today and chooses <strong>Share selected rows</strong>. Access to these rows ends at that time. The shopper can also choose <strong>End sharing</strong> earlier.", f"Quien hace el súper fija la hora de vencimiento en <strong>Se comparte hasta</strong> para las {time} de hoy y toca <strong>Compartir los artículos seleccionados</strong>. A esa hora termina el acceso a los artículos. También puede tocar <strong>Dejar de compartir</strong> antes.")}</p></div>
<div class="sl-aisle"><h3>{t("Count the bags in the cart", "Cuenta las bolsas del carrito")}</h3>
<ol><li>{t("The other adult opens the rice and chooses <strong>Claim this row</strong>. The shopper takes the tortillas.", "La otra persona abre el arroz y elige <strong>Encargarme de este artículo</strong>. Quien hace el súper va por las tortillas.")}</li>
<li>{t("There are two bags on the shelf. The adult sets <strong>Packs to pick</strong> to 2 and taps <strong>Mark picked</strong>. Once confirmed, both see 2 of 3. One bag is still outstanding.", "En el estante hay dos bolsas. En <strong>Paquetes que voy a recoger</strong> pone 2 y toca <strong>Marcar como recogido</strong>. Cuando se confirma el cambio, ambas personas ven 2 de 3. Falta una bolsa.")}</li>
<li>{t("If the shopper spots the third bag, the adult who claimed the rice can choose <strong>Release the remaining pack</strong>. The shopper can then mark the last bag. Both adults can record picks while sharing is active. Only the assigned shopper handles checkout.", "Si quien hace el súper encuentra la tercera bolsa, la persona que se encargó del arroz puede elegir <strong>Dejar libre el paquete restante</strong>. Así, quien lleva la compra puede marcar esa última bolsa. Mientras la lista esté compartida, ambas personas pueden marcar lo que ponen en el carrito. Solo quien tiene la compra a su cargo puede cerrarla.")}</li></ol></div></div>
</section>

<section class="sl-case" id="request" aria-labelledby="sl-request-title">
<div class="sl-section-head"><p class="sl-kicker"><a class="guide-plan-link" href="{route('free', locale)}#cross-border-invite">{t("Free with an invitation", "Gratis con invitación")}</a> · {t("A request from home", "Una solicitud desde casa")}</p>
<h2 id="sl-request-title">{t("“Can you get a box of cereal?”", "«¿Me traes una caja de cereal?»")}</h2></div>
<div class="sl-request-proof"><ol class="sl-steps">
<li><h3>{t("Send the request to this trip", "Pide el cereal para esta compra")}</h3>
<p>{t("Mar’s trip accepts requests. Luis has permission to ask without taking a planning seat. He checks the item, quantity and trip, then chooses <strong>Send reviewed request</strong>. Once the household receives it, the requester sees <strong>Received, waiting for review</strong>.", "La compra de Mar admite solicitudes. Luis tiene permiso para pedir sin ocupar un lugar para planear. Revisa el producto, la cantidad y la compra, y toca <strong>Enviar la solicitud revisada</strong>. Cuando el hogar la recibe, aparece <strong>Recibido, pendiente de revisión</strong>.")}</p></li>
<li><h3>{t("Price the box before adding it", "Revisa el precio antes de agregarla")}</h3>
<p>{t("Mar opens <strong>Family requests</strong>. With access to this trip’s budget, she taps <strong>Add packs to this shop</strong> and enters the price for one box. Then she taps <strong>Review decision</strong> to see the new checkout total.", "Mar abre <strong>Solicitudes de la familia</strong>. Si tiene permiso para ver el presupuesto de esta compra, toca <strong>Agregar paquetes a esta compra</strong> y anota el precio de una caja. Después toca <strong>Revisar decisión</strong> para ver cuánto pagaría en caja.")}</p></li>
</ol>
<figure class="sl-proof guide-detail"><figcaption><span>{t("iPhone · Family requests", "iPhone · Solicitudes de la familia")}</span>
<strong>{t("The cereal puts the trip over budget.", "Con el cereal, la compra rebasa el límite.")}</strong></figcaption>
<a data-zoom href="/assets/screens/{locale}/shared-cereal-review.webp"><img {screen_sources(locale, "shared-cereal-review", "(max-width: 720px) 78vw, min(35vw, 460px)")} loading="lazy" width="{review_width}" height="{review_height}" decoding="async" alt="{t('The native checkout preview shows a $40.69 total, $2.69 over a $38 cap after adding $3.49 cereal.', 'En esta compra en dólares estadounidenses, el cereal de 3.49 sube el total de 37.20 a 40.69. La compra rebasa el límite de 38.00 por 2.69 dólares.')}"><span>{t("Enlarge the checkout review", "Ampliar el detalle de la compra")} <span aria-hidden="true">↗</span></span></a>
<p>{t("US example in USD. The shopper sees the new total before deciding whether to add the box.", "En esta compra de ejemplo, la app muestra los precios en dólares estadounidenses. Abajo puedes tomar la misma decisión con un presupuesto en pesos mexicanos.")}</p></figure></div>
<div class="sl-case-grid"><div class="sl-budget">
<h3>{t("Would it fit this trip?", "¿Alcanza para el cereal?")}</h3>
<p class="sl-currency">{t("Example checkout estimate · USD", "Estimación de ejemplo · MXN")}</p>
<dl><div><dt>{t("Expected checkout before cereal", "Total previsto sin el cereal")}</dt><dd>{before}</dd></div>
<div><dt>{t("One box of cereal", "Una caja de cereal")}</dt><dd>+{cereal}</dd></div>
<div class="sl-total"><dt>{t("Expected with cereal", "Total previsto con el cereal")}</dt><dd>{after}</dd></div>
<div><dt>{t("Cap for the whole checkout", "Límite para toda la compra")}</dt><dd>{cap}</dd></div></dl>
<p class="sl-over"><strong>{t(f"{over} over the cap", f"{over} por encima del límite")}</strong></p>
<p class="sl-fine">{t("This example holds tax, fees, deposits and discounts constant. The receipt will show the price actually paid.", "En este ejemplo se mantienen los mismos impuestos, cargos, depósitos y descuentos. El ticket mostrará lo que realmente pagaste.")}</p>
</div>
<div class="sl-decisions"><div><h3>{t("What should the shopper do?", "¿Qué decide quien hace el súper?")}</h3><p>{t("Open either outcome to see what the requester would hear back.", "Abre cada opción para ver qué respuesta recibiría quien pidió el cereal.")}</p></div>
<div class="sl-choices"><details><summary>{t("Include the cereal today", "Llevar el cereal hoy")}</summary><p>{t(f"Mar agrees to spend {over} over the limit and taps <strong>Apply reviewed decision</strong>. The new estimate is {after}. Luis sees <strong>Added to the plan</strong>. A purchase can be confirmed separately after the trip.", f"Mar acepta gastar {over} de más y toca <strong>Aplicar la decisión revisada</strong>. El nuevo total previsto es {after}. Luis ve <strong>Agregado al plan</strong>. Después del súper se puede confirmar por separado si se compró.")}</p></details>
<details><summary>{t("Save the cereal for next time", "Dejar el cereal para la próxima")}</summary><p>{t(f"Mar selects <strong>Save for next shop</strong>, reviews that choice and applies it. This trip still comes to an estimated {before}. Luis sees <strong>Saved for next shop</strong>.", f"Mar elige <strong>Guardar para la próxima compra</strong>, revisa la decisión y la aplica. El total estimado de hoy sigue en {before}. Luis ve <strong>Guardado para la próxima compra</strong>.")}</p></details></div></div></div>
</section>

<aside class="sl-access" aria-labelledby="sl-access-title"><h2 id="sl-access-title">{t("Who needs a paid plan?", "¿Quién necesita el plan de pago?")}</h2><div><dl class="guide-facts guide-access">
<div><dt>{t("Send a copy", "Mandar una copia")}</dt><dd>{t("With Free, only Luis edits his private list. He can send Mar a fresh copy whenever it changes.", "Con el plan gratis, solo Luis edita su lista privada. Puede mandarle otra copia a Mar cuando algo cambie.")}</dd></div>
<div><dt>{t("Ask for groceries", "Pedir productos")}</dt><dd>{t("Luis can request cereal without a paid seat if the trip allows requests and he has permission.", "Luis puede pedir cereal sin ocupar un lugar de pago si la compra admite solicitudes y tiene permiso.")} <a class="guide-plan-link" href="{route('free', locale)}#cross-border-invite">{t("Joining a U.S. household from Mexico?", "¿Te invitaron desde EE. UU. y estás en México?")}</a></dd></div>
<div><dt>{t("Pick together", "Llenar el carrito")}</dt><dd>{t("On an eligible U.S. Household trip, Mar chooses what Luis can mark. Both need internet. Only Mar can approve requests or check out because she’s the assigned shopper.", "Si la compra del plan Hogar de EE. UU. admite una lista en vivo, Mar elige qué puede marcar Luis. Ambos necesitan conexión. Solo Mar puede aprobar solicitudes o pagar porque está a cargo de la compra.")}</dd></div>
<div><dt>{t("Plan dinners", "Planear las cenas")}</dt><dd><a class="guide-plan-link" href="{route('household', locale)}#hh-seats">{t("Household Annual", "El plan Hogar anual")}</a> {t("is planned for the U.S. only. The payer can name up to two adults to plan dinners. Each needs separate permission to see the trip budget.", "está previsto solo para EE. UU. Quien paga puede asignar hasta dos lugares para planear a personas adultas. Para ver el presupuesto de la compra se necesita otro permiso.")}</dd></div></dl>
<div class="sl-related">{link("household", "Ask another adult to check what’s in the cupboard", "Pídele a otra persona que revise la alacena", "#cupboard-check")}{link("free", "Compare Free and Household Annual", "Compara el plan gratuito y el plan Hogar anual", "#compare-plans")}{link("shopping", "See how to record a partial shop on iPhone", "Ver cómo anotar una compra incompleta en el iPhone")}</div></div></aside>

{stories.guide_end(locale, "shared")}
</article>'''
