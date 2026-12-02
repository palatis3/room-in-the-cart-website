"""A household request, a shared aisle and a dated list copy on iPhone."""

from responsive_media import screen_sources
from routes import local, route


def metadata(locale):
    return (
        local(locale, "How to share a grocery list on iPhone", "Cómo compartir la lista del súper en iPhone"),
        local(locale,
              "Follow a cereal request from the family inbox to the grocery budget. See how two adults can split the aisles, track partial picks or send a dated list by text.",
              "Sigue una solicitud de cereal hasta el presupuesto del súper. Descubre cómo dos personas pueden repartirse los pasillos, anotar lo que llevan o mandar una lista por mensaje."),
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
    return f'''<article class="sl-guide wrap">
<nav class="sl-crumb" aria-label="{t("Breadcrumb", "Ruta de navegación")}"><a href="{route("features", locale)}">{t("iPhone app guide", "Guía de la app para iPhone")}</a><span aria-hidden="true"> / </span><span aria-current="page">{t("Shared grocery list", "Lista del súper compartida")}</span></nav>
<header class="sl-hero">
<div class="sl-intro"><h1>{t("Share a grocery list without buying the same thing twice", "Repártanse la lista del súper sin llevar lo mismo dos veces")}</h1>
<p class="sl-lead">{t("Two bags of rice are in the cart. Who gets the third? See how to share just the items you choose, answer a request from home or send a dated list by text.", "Ya hay dos bolsas de arroz en el carrito. ¿Quién busca la tercera? También puedes pedir cereal desde casa o mandar la lista por mensaje.")}</p>
<p class="sl-availability">{t("Free in eligible connected households with the service enabled. The assigned shopper chooses one adult and the items they can see and pick. An invited adult with contributor permission can request groceries from home.", "Gratis si tu hogar tiene habilitado el servicio conectado. Quien lleva la compra elige a otra persona adulta y los artículos que puede ver y marcar. Para pedir desde casa hay que ser una persona adulta invitada con permiso para colaborar.")}</p>
<nav class="sl-jumps" aria-label="{t("In this guide", "En esta guía")}"><a href="#picking">{t("Try splitting the grocery list", "Ver quién se encarga de la bolsa que falta")}</a><a href="#request">{t("Review the cereal", "Revisar el cereal")}</a><a href="#copy">{t("Send a text copy", "Mandar una copia")}</a></nav></div><section class="sl-ticket" id="picking" aria-labelledby="sl-ticket-title">
<p class="sl-kicker">{t("Live picking example", "Ejemplo de una lista en tiempo real")}</p>
<h2 id="sl-ticket-title">{t("Three bags on the list", "Tres bolsas en la lista")}</h2>
<fieldset class="sl-choose"><legend>{t("Two are already in the cart. Try the handoff.", "Ya hay dos en el carrito. Prueba el relevo.")}</legend>
<label><input id="sl-last" type="checkbox" aria-controls="sl-bag-result">{t("The shopper picks the last bag after it is released", "La otra persona deja libre la última bolsa y quien lleva la compra la toma")}</label></fieldset>
<div id="sl-bag-result" role="status" aria-atomic="true"><div class="sl-bag-outcome sl-two"><strong>{t("2 of 3 picked", "2 de 3 en el carrito")}</strong>
<p>{t("The other adult claims the rice and marks two bags picked. One bag is still free to find once they release the remaining pack.", "La otra persona se encarga del arroz y marca dos bolsas. Falta una. Puede dejar libre esa última bolsa para que la busque quien tiene la compra a su cargo.")}</p></div>
<div class="sl-bag-outcome sl-last"><strong>{t("3 of 3 picked", "3 de 3 en el carrito")}</strong><p>{t("The adult who claimed the rice releases the remaining pack. The assigned shopper then marks that last bag picked. Both see the full count. Only the assigned shopper handles checkout.", "La persona que tomó el arroz deja libre la bolsa pendiente. Quien tiene la compra a su cargo marca esa última bolsa. Ahora las dos personas ven las tres en el carrito. Solo quien lleva la compra puede cerrarla.")}</p></div></div></section></header>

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
<div class="sl-choices"><details><summary>{t("Include the cereal today", "Llevar el cereal hoy")}</summary><p>{t(f"The shopper accepts the displayed {over} overage and selects <strong>Apply reviewed decision</strong>. The box joins this shop at an estimated {after} total. The requester sees <strong>Added to the plan</strong>. A purchase can be confirmed separately after the trip.", f"Quien hace el súper acepta los {over} que rebasan el límite y toca <strong>Aplicar la decisión revisada</strong>. La caja entra en la compra, con un total estimado de {after}. Quien pidió el cereal ve <strong>Agregado al plan</strong>. Después del súper se puede confirmar por separado si se compró.")}</p></details>
<details><summary>{t("Save the cereal for next time", "Dejar el cereal para la próxima")}</summary><p>{t(f"The shopper selects <strong>Save for next shop</strong>, reviews that choice and applies it. This trip still comes to an estimated {before}. The requester sees <strong>Saved for next shop</strong>.", f"Quien hace el súper elige <strong>Guardar para la próxima compra</strong>, revisa la decisión y la aplica. El total estimado de hoy sigue en {before}. Quien pidió el cereal ve <strong>Guardado para la próxima compra</strong>.")}</p></details></div></div></div>
<div class="sl-request-proof"><ol class="sl-steps">
<li><h3>{t("Send the request to this trip", "Pide el cereal para esta compra")}</h3>
<p>{t("An invited adult with permission to contribute enters one box of cereal, checks the item, quantity and trip, then chooses <strong>Send reviewed request</strong>. Once the household receives it, the requester sees <strong>Received, waiting for review</strong>.", "Una persona adulta invitada con permiso para colaborar pide una caja de cereal, revisa el producto, la cantidad y la compra, y toca <strong>Enviar la solicitud revisada</strong>. Cuando el hogar la recibe, aparece <strong>Recibido, pendiente de revisión</strong>.")}</p></li>
<li><h3>{t("Price the box before adding it", "Revisa el precio antes de agregarla")}</h3>
<p>{t("Only the assigned shopper reviews the request in <strong>Family requests</strong>. With access to this shop’s budget, the shopper can choose <strong>Add packs to this shop</strong>, enter the price for one box and select <strong>Review decision</strong> to see the effect on checkout.", "Solo quien tiene la compra a su cargo revisa el pedido en <strong>Solicitudes de la familia</strong>. Con permiso para ver el presupuesto de esa compra, puede elegir <strong>Agregar paquetes a esta compra</strong>, anotar el precio de una caja y tocar <strong>Revisar decisión</strong> para ver cuánto pagaría en caja.")}</p></li>
</ol>
<figure class="sl-proof"><figcaption><span>{t("iPhone · Family requests", "iPhone · Solicitudes de la familia")}</span>
<strong>{t("The cereal puts the trip over budget.", "Con el cereal, la compra rebasa el límite.")}</strong></figcaption>
<a data-zoom href="/assets/screens/{locale}/shared-cereal-review.webp"><img {screen_sources(locale, "shared-cereal-review", "(max-width: 720px) min(78vw, 368px), 368px")} loading="lazy" width="{review_width}" height="{review_height}" decoding="async" alt="{t('The native checkout preview shows a $40.69 total, $2.69 over a $38 cap after adding $3.49 cereal.', 'En esta compra en dólares estadounidenses, el cereal de 3.49 sube el total de 37.20 a 40.69. La compra rebasa el límite de 38.00 por 2.69 dólares.')}"><span>{t("Enlarge the checkout review", "Ampliar el detalle de la compra")} <span aria-hidden="true">↗</span></span></a>
<p>{t("US example in USD. The shopper sees the new total before deciding whether to add the box.", "En esta compra de ejemplo, la app muestra los precios en dólares estadounidenses. La decisión anterior usa un presupuesto en pesos mexicanos.")}</p></figure></div>
</section>

<section class="sl-handoff" id="copy" aria-labelledby="sl-copy-title"><div><p class="sl-kicker">{t("A list by message", "Una lista por mensaje")}</p><h2 id="sl-copy-title">{t("Just need someone to make one stop?", "¿Solo necesitas que alguien pase a la tienda?")}</h2></div>
<div><p>{t("On a private iPhone list, select the outstanding items, preview the dated message and choose how to send it. If one bag of rice is left, send just that bag. The recipient can read the text without the app. Later changes stay on your phone, so ask them to let you know what they found.", "En una lista privada del iPhone, selecciona lo que falta, revisa el mensaje con fecha y elige cómo enviarlo. Si falta una bolsa de arroz, manda solo esa bolsa. La otra persona puede leer el mensaje sin la app. Los cambios posteriores se quedan en tu teléfono, así que pídele que te avise qué encontró.")}</p>
{link("shopping", "See how to record a partial shop on iPhone", "Ver cómo anotar una compra incompleta en el iPhone")}</div></section>
<aside class="sl-access" aria-labelledby="sl-access-title"><h2 id="sl-access-title">{t("Who needs a paid plan?", "¿Quién necesita el plan de pago?")}</h2><div><p>{t("An invited contributor can request groceries on Free. Live picking requires the connected service, an eligible adult and the shopper’s permission for those specific rows. Household Annual adds planning tools for up to two named adults. A planning seat alone grants neither access to this shop’s budget nor the shopper’s authority to approve a change or check out.", "Una persona invitada con permiso para colaborar puede pedir productos con el plan gratuito. Para usar la lista en tiempo real, el hogar necesita tener habilitado el servicio y la persona adulta elegida debe tener acceso vigente a esos productos. El plan Hogar anual ofrece herramientas de planificación para hasta dos personas adultas designadas. Ver el presupuesto, aprobar cambios y cerrar la compra requieren permisos aparte.")}</p>
<div class="sl-related">{link("household", "Ask another adult to check what’s in the cupboard", "Pídele a otra persona que revise la alacena", "#cupboard-check")}{link("household", "Compare Free and Household Annual", "Compara el plan gratuito y el plan Hogar anual")}{link("list", "Make a free grocery list", "Haz tu lista del súper gratis", "#worksheet")}</div></div></aside>
</article>'''
