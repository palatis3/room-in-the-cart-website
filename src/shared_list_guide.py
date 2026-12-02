"""A household request, a shared aisle and a dated list copy on iPhone."""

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
    tally = "".join(
        f'<li class="sl-count{"" if picked else " sl-remaining"}"><span aria-hidden="true">{"✓" if picked else "○"}</span>{label}</li>'
        for picked, label in (
            (True, t("Picked", "En el carrito")),
            (True, t("Picked", "En el carrito")),
            (False, t("Still needed", "Pendiente")),
        )
    )
    return f'''<article class="sl-guide wrap">
<nav class="sl-crumb" aria-label="{t("Breadcrumb", "Ruta de navegación")}"><a href="{route("features", locale)}">{t("iPhone app guide", "Guía de la app para iPhone")}</a><span aria-hidden="true"> / </span><span aria-current="page">{t("Shared grocery list", "Lista del súper compartida")}</span></nav>
<header class="sl-hero">
<div class="sl-intro"><h1>{t("Share a grocery list on iPhone", "Comparte la lista del súper en tu iPhone")}</h1>
<p class="sl-lead">{t("Someone at home asks for cereal. Someone at the store offers to get the rice. One needs an answer before you buy. The other needs to know how many bags are already in the cart.", "En casa te piden cereal. En la tienda, otra persona se ofrece a buscar el arroz. La primera quiere saber si vas a comprar el cereal. La segunda necesita saber cuántas bolsas de arroz llevas.")}</p>
<nav class="sl-jumps" aria-label="{t("In this guide", "En esta guía")}"><a href="#request">{t("Review a request", "Revisar una solicitud")}</a><a href="#picking">{t("Split the aisles", "Repartir los pasillos")}</a><a href="#copy">{t("Send a text copy", "Mandar una copia")}</a></nav>
<p class="sl-availability">{t("Requests and live picking are Free features for eligible connected households where the service is enabled.", "Las solicitudes y la lista en tiempo real son funciones gratuitas para hogares conectados que cumplen los requisitos y tienen habilitado el servicio.")}</p></div>
<figure class="sl-proof"><figcaption><span>{t("iPhone · Family requests", "iPhone · Solicitudes de la familia")}</span>
<strong>{t("The cereal puts the trip over budget.", "Con el cereal, la compra rebasa el límite.")}</strong></figcaption>
<a data-zoom href="/assets/screens/{locale}/shared-cereal-review.webp"><img src="/assets/screens/{locale}/shared-cereal-review.webp" width="{review_width}" height="{review_height}" decoding="async" alt="{t('The native checkout preview shows a $40.69 total, $2.69 over a $38 cap after adding $3.49 cereal.', 'En esta compra en dólares estadounidenses, el cereal de 3.49 sube el total de 37.20 a 40.69. La compra rebasa el límite de 38.00 por 2.69 dólares.')}"><span>{t("Enlarge the checkout review", "Ampliar el detalle de la compra")} <span aria-hidden="true">↗</span></span></a>
<p>{t("US example in USD. The shopper sees the new total before deciding whether to add the box.", "En esta compra de ejemplo, la app muestra los precios en dólares estadounidenses. Abajo puedes probar la misma decisión con un presupuesto en pesos mexicanos.")}</p></figure></header>

<section class="sl-case" id="request" aria-labelledby="sl-request-title">
<div class="sl-section-head"><p class="sl-kicker">{t("A request from home", "Una solicitud desde casa")}</p>
<h2 id="sl-request-title">{t("“Can you get a box of cereal?”", "«¿Me traes una caja de cereal?»")}</h2></div>
<div class="sl-case-grid"><ol class="sl-steps">
<li><h3>{t("Send the request to this trip", "Pide el cereal para esta compra")}</h3>
<p>{t("An invited adult with permission to contribute enters one box of cereal, checks the item, quantity and trip, then chooses <strong>Send reviewed request</strong>. Once the household receives it, the requester sees <strong>Received, waiting for review</strong>.", "Una persona adulta invitada con permiso para colaborar pide una caja de cereal, revisa el producto, la cantidad y la compra, y toca <strong>Enviar la solicitud revisada</strong>. Cuando el hogar la recibe, aparece <strong>Recibido, pendiente de revisión</strong>.")}</p></li>
<li><h3>{t("Price the box before adding it", "Revisa el precio antes de agregarla")}</h3>
<p>{t("Only the assigned shopper reviews the request in <strong>Family requests</strong>. With access to this shop’s budget, the shopper can choose <strong>Add packs to this shop</strong>, enter the price for one box and select <strong>Review decision</strong> to see the effect on checkout.", "Solo quien tiene la compra a su cargo revisa el pedido en <strong>Solicitudes de la familia</strong>. Con permiso para ver el presupuesto de esa compra, puede elegir <strong>Agregar paquetes a esta compra</strong>, anotar el precio de una caja y tocar <strong>Revisar decisión</strong> para ver cuánto pagaría en caja.")}</p></li>
</ol>
<div class="sl-budget">
<h3>{t("Would it fit this trip?", "¿Alcanza para el cereal?")}</h3>
<p class="sl-currency">{t("Example checkout estimate · USD", "Estimación de ejemplo · MXN")}</p>
<dl><div><dt>{t("Expected checkout before cereal", "Total previsto sin el cereal")}</dt><dd>{before}</dd></div>
<div><dt>{t("One box of cereal", "Una caja de cereal")}</dt><dd>+{cereal}</dd></div>
<div class="sl-total"><dt>{t("Expected with cereal", "Total previsto con el cereal")}</dt><dd>{after}</dd></div>
<div><dt>{t("Cap for the whole checkout", "Límite para toda la compra")}</dt><dd>{cap}</dd></div></dl>
<p class="sl-over"><strong>{t(f"{over} over the cap", f"{over} por encima del límite")}</strong></p>
<p class="sl-fine">{t("This example holds tax, fees, deposits and discounts constant. The receipt will show the price actually paid.", "En este ejemplo se mantienen los mismos impuestos, cargos, depósitos y descuentos. El ticket mostrará lo que realmente pagaste.")}</p>
</div></div>
<div class="sl-decisions"><div><h3>{t("What should the shopper do?", "¿Qué decide quien hace el súper?")}</h3><p>{t("Open either outcome to see what the requester would hear back.", "Abre cada opción para ver qué respuesta recibiría quien pidió el cereal.")}</p></div>
<div class="sl-choices"><details><summary>{t("Include the cereal today", "Llevar el cereal hoy")}</summary><p>{t(f"The shopper accepts the displayed {over} overage and selects <strong>Apply reviewed decision</strong>. The box joins this shop at an estimated {after} total. The requester sees <strong>Added to the plan</strong>. A purchase can be confirmed separately after the trip.", f"Quien hace el súper acepta los {over} que rebasan el límite y toca <strong>Aplicar la decisión revisada</strong>. La caja entra en la compra, con un total estimado de {after}. Quien pidió el cereal ve <strong>Agregado al plan</strong>. Después del súper se puede confirmar por separado si se compró.")}</p></details>
<details><summary>{t("Save the cereal for next time", "Dejar el cereal para la próxima")}</summary><p>{t(f"The shopper selects <strong>Save for next shop</strong>, reviews that choice and applies it. This trip still comes to an estimated {before}. The requester sees <strong>Saved for next shop</strong>.", f"Quien hace el súper elige <strong>Guardar para la próxima compra</strong>, revisa la decisión y la aplica. El total estimado de hoy sigue en {before}. Quien pidió el cereal ve <strong>Guardado para la próxima compra</strong>.")}</p></details></div></div>
</section>

<section class="sl-case" id="picking" aria-labelledby="sl-picking-title">
<div class="sl-section-head"><p class="sl-kicker">{t("Two adults at the store", "Dos personas en la tienda")}</p>
<h2 id="sl-picking-title">{t("“I’ll get the rice. Can you grab the tortillas?”", "«Yo busco el arroz. ¿Tú vas por las tortillas?»")}</h2></div>
<div class="sl-pick-grid"><div class="sl-pick-copy"><h3>{t("Choose what the other adult sees", "Elige qué puede ver la otra persona")}</h3>
<p>{t("In <strong>Live shared list</strong>, the assigned shopper opens <strong>Choose adult and rows</strong> and picks one eligible adult from the household. For this trip, the shopper shares three bags of rice and one pack of tortillas from their own entries. Items linked to someone’s request, such as the cereal, stay out of this picker.", "En <strong>Lista compartida en tiempo real</strong>, quien tiene la compra a su cargo toca <strong>Elegir la persona y los artículos</strong> y elige a otra persona adulta del hogar con permiso. Para esta compra comparte tres bolsas de arroz y un paquete de tortillas que había anotado por su cuenta. Los productos vinculados a una solicitud, como el cereal, quedan fuera de esta selección.")}</p>
<p>{t(f"The shopper sets <strong>Shared until</strong> to {time} today and chooses <strong>Share selected rows</strong>. Access to these rows ends at that time. The shopper can also choose <strong>End sharing</strong> earlier.", f"Quien hace el súper fija la hora de vencimiento en <strong>Se comparte hasta</strong> para las {time} de hoy y toca <strong>Compartir los artículos seleccionados</strong>. A esa hora termina el acceso a los artículos. También puede tocar <strong>Dejar de compartir</strong> antes.")}</p><figure class="sl-ticket">
<figcaption>{t("Live picking example", "Ejemplo de una lista en tiempo real")}</figcaption>
<div class="sl-ticket-heading"><h2>{t("Bags of rice", "Bolsas de arroz")}</h2><span>{t("3 needed", "Se necesitan 3")}</span></div>
<ol class="sl-tally">{tally}</ol>
<p class="sl-ticket-bottom"><strong>{t("2 of 3 picked", "2 de 3 en el carrito")}</strong><span>{t("1 left to find", "Falta 1 bolsa")}</span></p>
</figure></div>
<div class="sl-aisle"><h3>{t("Count the bags in the cart", "Cuenta las bolsas del carrito")}</h3>
<ol><li>{t("The other adult opens the rice and chooses <strong>Claim this row</strong>. The shopper takes the tortillas.", "La otra persona abre el arroz y elige <strong>Encargarme de este artículo</strong>. Quien hace el súper va por las tortillas.")}</li>
<li>{t("There are two bags on the shelf. The adult sets <strong>Packs to pick</strong> to 2 and taps <strong>Mark picked</strong>. Once confirmed, both see 2 of 3. One bag is still outstanding.", "En el estante hay dos bolsas. En <strong>Paquetes que voy a recoger</strong> pone 2 y toca <strong>Marcar como recogido</strong>. Cuando se confirma el cambio, ambas personas ven 2 de 3. Falta una bolsa.")}</li>
<li>{t("If the shopper spots the third bag, the adult who claimed the rice can choose <strong>Release the remaining pack</strong>. The shopper can then mark the last bag. Both adults can record picks while sharing is active. Only the assigned shopper handles checkout.", "Si quien hace el súper encuentra la tercera bolsa, la persona que se encargó del arroz puede elegir <strong>Dejar libre el paquete restante</strong>. Así, quien lleva la compra puede marcar esa última bolsa. Mientras la lista esté compartida, ambas personas pueden marcar lo que ponen en el carrito. Solo quien tiene la compra a su cargo puede cerrarla.")}</li></ol></div></div>
</section>
<section class="sl-handoff" id="copy" aria-labelledby="sl-copy-title"><div><p class="sl-kicker">{t("A list by message", "Una lista por mensaje")}</p><h2 id="sl-copy-title">{t("Just need someone to make one stop?", "¿Solo necesitas que alguien pase a la tienda?")}</h2></div>
<div><p>{t("On a private iPhone list, select the outstanding items, preview the dated message and choose how to send it. If one bag of rice is left, send just that bag. The recipient can read the text without the app. Later changes stay on your phone, so ask them to let you know what they found.", "En una lista privada del iPhone, selecciona lo que falta, revisa el mensaje con fecha y elige cómo enviarlo. Si falta una bolsa de arroz, manda solo esa bolsa. La otra persona puede leer el mensaje sin la app. Los cambios posteriores se quedan en tu teléfono, así que pídele que te avise qué encontró.")}</p>
{link("shopping", "See how to record a partial shop on iPhone", "Ver cómo anotar una compra incompleta en el iPhone")}</div></section>
<aside class="sl-access" aria-labelledby="sl-access-title"><h2 id="sl-access-title">{t("Who needs a paid plan?", "¿Quién necesita el plan de pago?")}</h2><div><p>{t("An invited contributor can request groceries on Free. Live picking requires the connected service, an eligible adult and the shopper’s permission for those specific rows. Household Annual adds planning tools for up to two named adults. A planning seat alone grants neither access to this shop’s budget nor the shopper’s authority to approve a change or check out.", "Una persona invitada con permiso para colaborar puede pedir productos con el plan gratuito. Para usar la lista en tiempo real, el hogar necesita tener habilitado el servicio y la persona adulta elegida debe tener acceso vigente a esos productos. El plan Hogar anual ofrece herramientas de planificación para hasta dos personas adultas designadas. Ver el presupuesto, aprobar cambios y cerrar la compra requieren permisos aparte.")}</p>
<div class="sl-related">{link("household", "Ask another adult to check what’s in the cupboard", "Pídele a otra persona que revise la alacena", "#cupboard-check")}{link("household", "Compare Free and Household Annual", "Compara el plan gratuito y el plan Hogar anual")}{link("list", "Make a free grocery list on the web", "Haz una lista del súper gratis en la web", "#worksheet")}</div></div></aside>
</article>'''
