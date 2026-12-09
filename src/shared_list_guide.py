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

    screen = stories.evidence(locale, "oats-substitute-detail.webp", "oats-substitute.webp", (720, 480),
        t("A shared request for oats shows that the requester accepted plain store-brand oats as a substitute.", "En la solicitud compartida, la persona que pidió avena aceptó avena natural de la marca del súper como sustituto."),
        t("On an eligible U.S. Household trip, the shopper can see which substitute the requester approved.", "En una compra que cumple los requisitos del plan Hogar de EE. UU., quien compra puede ver qué sustituto aceptó quien lo pidió."))
    actions = f"""<nav class="sl-jumps" aria-label="{t("In this guide", "En esta guía")}"><a href="#copy">{t("How to text a copy on iPhone", "Cómo mandar una copia desde el iPhone")}</a><a href="#picking">{t("Try a live pickup", "Probar la lista en vivo")}</a><a href="#request">{t("Review the cereal", "Revisar el cereal")}</a></nav>"""
    opening = stories.intro(locale, "shared",
        t("Send a copy or shop from one live list?", "¿Mandas una copia o comparten la lista en vivo?"),
        t("Luis has two bags of rice. Mar can read a text asking for the third, even without the app. On an eligible connected trip, Luis can release the last bag for Mar to mark picked. Mar is the shopper in charge of checkout.",
          "Luis ya lleva dos bolsas de arroz. Mar puede leer un mensaje pidiéndole la tercera aunque no tenga la app. Si la compra admite una lista en vivo y hay conexión, Luis puede dejar libre la última bolsa para que Mar la marque. Mar tiene a su cargo el pago."),
        actions, screen, access="shared")
    return f'''<article class="sl-guide wrap">
<nav class="sl-crumb" aria-label="{t("Breadcrumb", "Ruta de navegación")}"><a href="{route("features", locale)}">{t("iPhone app guide", "Guía de la app para iPhone")}</a><span aria-hidden="true"> / </span><span aria-current="page">{t("Shared grocery list", "Lista del súper compartida")}</span></nav>
{opening}
<div class="ks-shared-choices">
<section class="sl-copy" id="copy" aria-labelledby="sl-copy-title">
<p class="sl-kicker">{t("Free on iPhone · Dated copy", "Gratis en iPhone · Copia con fecha")}</p>
<h2 id="sl-copy-title">{t("Send just what’s missing", "Manda solo lo que falta")}</h2>
<blockquote><time datetime="2026-11-08T17:20">{t("Nov 8 · 5:20 p.m.", "8 nov · 5:20 p. m.")}</time>
{t("“Mar, can you grab one bag of rice?”", "«Mar, ¿puedes traer una bolsa de arroz?»")}</blockquote>
<p>{t("Luis selects the missing bag on his private list, previews the dated copy and sends it. Mar can read it without the app. The message stays the same when she picks up the rice, so she texts Luis to let him know.", "Luis selecciona la bolsa pendiente en su lista privada, revisa la copia con fecha y la manda. Mar puede leerla sin la app. El mensaje no cambia cuando recoge el arroz, así que le avisa a Luis.")}</p>
{link("list", "Make my list in this browser", "Hacer mi lista en este navegador", "#worksheet")}</section>
<section class="sl-ticket" id="picking" aria-labelledby="sl-ticket-title">
<p class="sl-kicker">{t("Web example · Live shared list", "Ejemplo en el navegador · Lista en vivo")}</p>
<h2 id="sl-ticket-title">{t("Pick the last bag together", "Marquen la última bolsa")}</h2>
<fieldset class="sl-choose"><legend>{t("Luis marked two of the three bags. Mar can take the last one once he releases it.", "Luis marcó dos de las tres bolsas. Mar puede encargarse de la última cuando él la deje libre.")}</legend>
<label><input id="sl-last" type="checkbox" aria-controls="sl-bag-result">{t("Let Mar pick the last bag", "Encargarle la última bolsa a Mar")}</label></fieldset>
<div id="sl-bag-result" role="status" aria-atomic="true"><div class="sl-bag-outcome sl-two"><strong>{t("2 of 3 picked", "2 de 3 en el carrito")}</strong>
<p>{t("Luis marked the first two bags. He still has the last one on his list.", "Luis marcó las dos primeras bolsas. En su lista todavía queda una por recoger.")}</p></div>
<div class="sl-bag-outcome sl-last"><strong>{t("3 of 3 picked", "3 de 3 en el carrito")}</strong><p>{t("Luis releases the last bag. Mar puts it in the cart and marks it picked. Both see all three bags, and Mar handles checkout.", "Luis deja libre la última bolsa. Mar la pone en el carrito y marca que ya la recogió. Ambos ven las tres bolsas y Mar se encarga de pagar.")}</p></div></div></section></div>

<section class="sl-case" id="sl-picking-steps" aria-labelledby="sl-picking-title">
<div class="sl-section-head"><p class="sl-kicker">{t("Two adults at the store", "Dos personas en la tienda")}</p>
<h2 id="sl-picking-title">{t("“I’ll get the rice. Can you grab the tortillas?”", "«Yo busco el arroz. ¿Tú vas por las tortillas?»")}</h2></div>
<div class="sl-pick-grid"><div class="sl-pick-copy"><h3>{t("Choose what the other adult sees", "Elige qué puede ver la otra persona")}</h3>
<p>{t("In <strong>Live shared list</strong>, the assigned shopper opens <strong>Choose adult and rows</strong> and picks one eligible adult from the household. For this trip, the shopper shares three bags of rice and one pack of tortillas from their own entries. Items linked to someone’s request, such as the cereal, stay out of this picker.", "En <strong>Lista compartida en tiempo real</strong>, quien tiene la compra a su cargo toca <strong>Elegir la persona y los artículos</strong> y elige a otra persona adulta del hogar con permiso. Para esta compra comparte tres bolsas de arroz y un paquete de tortillas que había anotado por su cuenta. Los productos vinculados a una solicitud, como el cereal, quedan fuera de esta selección.")}</p>
<p>{t(f"The shopper sets <strong>Shared until</strong> to {time} today and chooses <strong>Share selected rows</strong>. Access to these rows ends at that time. The shopper can also choose <strong>End sharing</strong> earlier.", f"Quien hace el súper fija la hora de vencimiento en <strong>Se comparte hasta</strong> para las {time} de hoy y toca <strong>Compartir los artículos seleccionados</strong>. A esa hora termina el acceso a los artículos. También puede tocar <strong>Dejar de compartir</strong> antes.")}</p></div>
<div class="sl-aisle"><h3>{t("Count the bags in the cart", "Cuenta las bolsas del carrito")}</h3>
<ol><li>{t("The other adult opens the rice and chooses <strong>Claim this row</strong>. The shopper takes the tortillas.", "La otra persona abre el arroz y elige <strong>Encargarme de este artículo</strong>. Quien hace el súper va por las tortillas.")}</li>
<li>{t("There are two bags on the shelf. The adult sets <strong>Packs to pick</strong> to 2 and taps <strong>Mark picked</strong>. Once confirmed, both see 2 of 3. One bag is still outstanding.", "En el estante hay dos bolsas. En <strong>Paquetes que voy a recoger</strong> pone 2 y toca <strong>Marcar como recogido</strong>. Cuando se confirma el cambio, ambas personas ven 2 de 3. Falta una bolsa.")}</li>
<li>{t("If the shopper spots the third bag, the adult who claimed the rice can choose <strong>Release the remaining pack</strong>. The shopper can then mark the last bag. Both adults can record picks while sharing is active. Only the assigned shopper handles checkout.", "Si quien hace el súper encuentra la tercera bolsa, la persona que se encargó del arroz puede elegir <strong>Dejar libre el paquete restante</strong>. Así, quien lleva la compra puede marcar esa última bolsa. Mientras la lista esté compartida, ambas personas pueden marcar lo que ponen en el carrito. Solo quien tiene la compra a su cargo puede cerrarla.")}</li></ol></div></div>
</section>

<section class="sl-case" id="request" aria-labelledby="sl-request-title">
<div class="sl-section-head"><p class="sl-kicker">{t("A request from home", "Una solicitud desde casa")}</p>
<h2 id="sl-request-title">{t("“Can you get a box of cereal?”", "«¿Me traes una caja de cereal?»")}</h2></div>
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
<div class="sl-choices"><details><summary>{t("Include the cereal today", "Llevar el cereal hoy")}</summary><p>{t(f"Mar accepts the displayed {over} overage and selects <strong>Apply reviewed decision</strong>. The box joins this shop at an estimated {after} total. Luis sees <strong>Added to the plan</strong>. A purchase can be confirmed separately after the trip.", f"Mar acepta los {over} que rebasan el límite y toca <strong>Aplicar la decisión revisada</strong>. La caja entra en la compra, con un total estimado de {after}. Luis ve <strong>Agregado al plan</strong>. Después del súper se puede confirmar por separado si se compró.")}</p></details>
<details><summary>{t("Save the cereal for next time", "Dejar el cereal para la próxima")}</summary><p>{t(f"Mar selects <strong>Save for next shop</strong>, reviews that choice and applies it. This trip still comes to an estimated {before}. Luis sees <strong>Saved for next shop</strong>.", f"Mar elige <strong>Guardar para la próxima compra</strong>, revisa la decisión y la aplica. El total estimado de hoy sigue en {before}. Luis ve <strong>Guardado para la próxima compra</strong>.")}</p></details></div></div></div>
<div class="sl-request-proof"><ol class="sl-steps">
<li><h3>{t("Send the request to this trip", "Pide el cereal para esta compra")}</h3>
<p>{t("Luis has permission to contribute. He enters one box of cereal, checks the item, quantity and trip, then chooses <strong>Send reviewed request</strong>. Once the household receives it, the requester sees <strong>Received, waiting for review</strong>.", "Luis tiene permiso para colaborar. Pide una caja de cereal, revisa el producto, la cantidad y la compra, y toca <strong>Enviar la solicitud revisada</strong>. Cuando el hogar la recibe, aparece <strong>Recibido, pendiente de revisión</strong>.")}</p></li>
<li><h3>{t("Price the box before adding it", "Revisa el precio antes de agregarla")}</h3>
<p>{t("Only the assigned shopper reviews the request in <strong>Family requests</strong>. With access to this shop’s budget, the shopper can choose <strong>Add packs to this shop</strong>, enter the price for one box and select <strong>Review decision</strong> to see the effect on checkout.", "Solo quien tiene la compra a su cargo revisa el pedido en <strong>Solicitudes de la familia</strong>. Con permiso para ver el presupuesto de esa compra, puede elegir <strong>Agregar paquetes a esta compra</strong>, anotar el precio de una caja y tocar <strong>Revisar decisión</strong> para ver cuánto pagaría en caja.")}</p></li>
</ol>
<figure class="sl-proof"><figcaption><span>{t("iPhone · Family requests", "iPhone · Solicitudes de la familia")}</span>
<strong>{t("The cereal puts the trip over budget.", "Con el cereal, la compra rebasa el límite.")}</strong></figcaption>
<a data-zoom href="/assets/screens/{locale}/shared-cereal-review.webp"><img {screen_sources(locale, "shared-cereal-review", "(max-width: 720px) min(78vw, 368px), 368px")} loading="lazy" width="{review_width}" height="{review_height}" decoding="async" alt="{t('The native checkout preview shows a $40.69 total, $2.69 over a $38 cap after adding $3.49 cereal.', 'En esta compra en dólares estadounidenses, el cereal de 3.49 sube el total de 37.20 a 40.69. La compra rebasa el límite de 38.00 por 2.69 dólares.')}"><span>{t("Enlarge the checkout review", "Ampliar el detalle de la compra")} <span aria-hidden="true">↗</span></span></a>
<p>{t("US example in USD. The shopper sees the new total before deciding whether to add the box.", "En esta compra de ejemplo, la app muestra los precios en dólares estadounidenses. La decisión anterior usa un presupuesto en pesos mexicanos.")}</p></figure></div>
</section>

<aside class="sl-access" aria-labelledby="sl-access-title"><h2 id="sl-access-title">{t("Who needs a paid plan?", "¿Quién necesita el plan de pago?")}</h2><div><p>{t("An invited contributor can request groceries on Free. To check off groceries together in real time, your household needs the connected service. The shopper chooses an eligible adult and the specific items they can mark. Household Annual adds planning tools for up to two named adults. To see this shop’s budget, you need separate permission. Only the shopper in charge can approve a change or check out.", "Una persona invitada con permiso para colaborar puede pedir productos con el plan gratuito. Para marcar juntos lo que va en el carrito, el hogar necesita tener habilitado el servicio en línea. Quien hace el súper elige a una persona adulta con acceso y los productos que puede marcar. El plan Hogar anual ofrece herramientas de planificación para hasta dos personas adultas designadas. Para ver el presupuesto necesitas otro permiso. Solo quien tiene la compra a su cargo puede aprobar un cambio o cerrar la compra.")}</p>
<div class="sl-related">{link("household", "Ask another adult to check what’s in the cupboard", "Pídele a otra persona que revise la alacena", "#cupboard-check")}{link("household", "Compare Free and Household Annual", "Compara el plan gratuito y el plan Hogar anual")}{link("shopping", "See how to record a partial shop on iPhone", "Ver cómo anotar una compra incompleta en el iPhone")}</div></div></aside>
</article>'''
