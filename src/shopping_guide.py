"""A private iPhone grocery trip, from the first list to the receipt."""
import kitchen_stories as stories
from shopper_examples import example
from html import escape

from responsive_media import screen_sources
from routes import local, route


def metadata(locale):
    return (
        local(locale, "Grocery shopping on iPhone, from list to receipt", "Cómo usar tu lista del súper en el iPhone"),
        local(locale, "Follow an iPhone grocery list example. Mark two of three cans as picked, compare tortilla packs, and check the shelf price against the receipt.",
              "Ve cómo usar una lista del súper en el iPhone. Anota que llevas dos de tres latas, compara paquetes de tortillas y revisa en el ticket cuánto pagaste."),
    )


def render(locale):
    def t(en, es):
        return local(locale, en, es)

    def link(key, en, es, fragment=""):
        return f'<a class="text-link" href="{route(key, locale)}{fragment}">{escape(t(en, es))} <span aria-hidden="true">→</span></a>'

    partial_alt = t("Three cans of black beans requested, two picked and one still needed.",
                    "Se pidieron tres latas de frijoles negros. Hay dos en el carrito y falta una.")
    asset = f"/assets/screens/{locale}/08-beans-partial"
    steps = (
        (t("Start with the groceries you need", "Empieza con lo que necesitas"),
         t("Make a private list on iPhone without creating an account. Type or paste your groceries. If the same item appears twice, review the quantities before adding it.",
           "Haz una lista privada en el iPhone sin crear una cuenta. Escribe o pega los productos. Si alguno aparece dos veces, revisa las cantidades antes de agregarlo.")),
        (t("Walk the aisles in your order", "Recorre los pasillos a tu manera"),
         t("Set an aisle in each item’s details and arrange the aisles for your store. If you turn on aisle learning, the app can suggest an order after you follow the same sequence on two lists at that store.",
           "Asigna un pasillo a cada producto y acomódalos en el orden de tu recorrido. Si activas la opción para recordar el recorrido, la app puede sugerirte un orden cuando sigas la misma secuencia con dos listas en esa tienda.")),
        (t("Pass along any cans still missing", "Comparte lo que falta comprar"),
         t("If someone else is making the second stop, select what’s still missing and preview a dated message they can read without the app.",
           "Si otra persona va a la segunda tienda, selecciona lo que te falta y revisa el mensaje con la fecha. Podrá leerlo aunque no tenga la app.")),
    )
    walk = "".join(f"<li><h3>{escape(title)}</h3><p>{escape(body)}</p></li>" for title, body in steps)
    aisle_alt = t("The Shop in store screen lists eggs, avocados, plain yogurt and tomatoes still to pick.",
          "La pantalla de compras en tienda muestra huevo, aguacates, yogur natural y jitomates pendientes.")
    aisle = f'''<figure class="fg-device guide-handset">
<a data-zoom href="/assets/screens/{locale}/04-in-store.webp" data-zoom-alt="{escape(aisle_alt)}">
<img {screen_sources(locale, "04-in-store", "(max-width: 400px) 82vw, 316px")} width="1206" height="2622" loading="lazy" decoding="async" alt="{escape(aisle_alt)}">
<span>{t("See the in-store list", "Ver la lista en tienda")} <span aria-hidden="true">↗</span></span></a>
<figcaption>{t("A private iPhone list in store mode. Open an item’s details to record a partial quantity.",
          "Lista privada en el modo de compras en tienda del iPhone. Abre los detalles del producto para anotar una cantidad parcial.")}</figcaption></figure>'''
    rows = (
        (t("10 tortillas", "10 tortillas"), t("$2.25", "$20"), t("2 packs · $4.50", "2 paquetes · $40")),
        (t("16 tortillas", "16 tortillas"), t("$4.00", "$36"), t("1 pack · $4.00", "1 paquete · $36")),
    )
    table = "".join(f'<tr><th scope="row">{size}</th><td>{price}</td><td>{total}</td></tr>' for size, price, total in rows)

    milk_reminder = stories.guide_preview(locale, "trip-priority-detail.webp", "trip-priority.webp", (720, 480),
        t("Milk is still on your list. Review item, keep on list and finish, or keep shopping.", "La leche sigue en la lista. Puedes revisar el artículo, dejarlo en la lista y terminar o seguir comprando."),
        t("The shopper tapped Done with milk unchecked. Keep shopping brings them back to the list.", "La persona intentó terminar sin marcar la leche. Tocar Seguir comprando la regresa a la lista."))
    opening = stories.intro(locale, "shopping",
        t("Did you get the milk you came for?", "¿Ya llevas la leche por la que viniste?"),
        t("Mark milk as the reason for your trip. When you tap Done, your iPhone checks whether you picked it. If the shelf is empty, leave it on your list for the next stop.",
          "Marca la leche como motivo principal de tu compra. Al terminar, el iPhone revisa si ya la llevas. Si no hay en el estante, déjala pendiente para tu siguiente parada."),
        f'<a class="button" href="#shopping-count">{t("Count the cans you found", "Contar las latas que encontraste")} ↓</a>',
        milk_reminder, fragment="trip-priority")
    return f'''<article class="fg fg-shopping"><div class="wrap">
{opening}
<section class="fg-workflow shop-route" id="shop-route"><div class="fg-workflow-copy">
<h2>{t("Make a list you can use in the aisles", "Prepara una lista para recorrer la tienda")}</h2><ol>{walk}</ol></div>{aisle}</section>

{example("pantry-while-typing", locale)}

<section class="fg-hero ks-follow-story"><div class="fg-hero-copy">
<h2 id="shopping-count">{t("How many cans did you find?", "¿Cuántas latas encontraste?")}</h2>
<p>{t("You need three cans of black beans. Choose how many you found to see how many stay on your list.", "Necesitas tres latas de frijoles negros. Elige cuántas encontraste para ver cuántas quedan en tu lista.")}</p>
<div data-shopping-demo><label data-shop-input hidden>{t("Cans I found", "Latas que encontré")} <select id="shopping-cans"><option>0</option><option>1</option><option selected>2</option><option>3</option></select></label>
<dl class="shop-counts" aria-label="{t("Black bean cans", "Latas de frijoles negros")}">
<div><dt>{t("Needed", "Necesitas")}</dt><dd>3</dd></div><div><dt>{t("Picked", "En el carrito")}</dt><dd data-shop-picked>2</dd></div><div><dt>{t("Still to buy", "Por comprar")}</dt><dd data-shop-short>1</dd></div></dl>
<output data-shop-next></output></div><script type="module" src="/assets/grocery-guide-examples.mjs"></script>
<nav class="guide-jumps" aria-label="{t("Shopping examples", "Ejemplos de compra")}">
<a class="button" href="#aisle-title">{t("How to mark the cans on iPhone", "Cómo marcar las latas en el iPhone")} <span aria-hidden="true">↓</span></a>
<a href="#pack-title">{t("Compare tortilla packs", "Comparar paquetes de tortillas")} <span aria-hidden="true">↓</span></a></nav>
<section class="shop-pick" aria-labelledby="aisle-title"><h2 id="aisle-title">{t("Record what you found", "Anota cuántas latas encontraste")}</h2>
<p>{t("Your private list works offline with", "Tu lista privada funciona sin conexión con")} <a class="guide-plan-link" href="{route('free', locale)}#free-example">{t("Free on iPhone", "el plan gratis para iPhone")}</a>.</p>
<p data-shop-instruction>{t("Open Black beans, tap “Pick part” and enter two cans. One can stays on the list for your next stop.", "Abre Frijoles negros, toca «Agregar una parte» y anota las dos latas que llevas. Queda una pendiente para la siguiente tienda.")}</p>
{link("list", "Make my own free grocery list in this browser", "Hacer mi propia lista del súper gratis en el navegador", "#worksheet")}</section></div>
<figure class="shop-native-detail guide-handset"><figcaption>{t("Example · iPhone screenshot · 2 of 3 cans in the cart", "Ejemplo · Captura del iPhone · 2 de 3 latas en el carrito")}</figcaption>
<a data-zoom href="{asset}.webp" data-zoom-alt="{escape(partial_alt)}"><img {screen_sources(locale, "08-beans-partial", "(max-width: 400px) 82vw, 316px")} width="1206" height="2622" loading="lazy" decoding="async" alt="{escape(partial_alt)}">
<span>{t("Open the full iPhone screen", "Ver la pantalla completa del iPhone")} <span aria-hidden="true">↗</span></span></a>
</figure></section>

<section class="fg-example" aria-labelledby="pack-title"><div class="fg-example-intro">
<h2 id="pack-title">{t("Which pack covers 14 tortillas?", "¿Qué paquete alcanza para 14 tortillas?")}</h2>
<p>{t("In the app, enter the amount you need, each pack’s size and its shelf price. In this example, the smaller pack has the lower price per tortilla. To get all 14, you’d have to buy it twice.", "En la app, anota cuántas tortillas necesitas, cuántas trae cada paquete y qué precio marca el estante. En este ejemplo, cada tortilla sale más barata en el paquete chico. Para llevarte al menos 14, tendrías que comprar dos.")}</p>
</div>
<div class="fg-example-ledger"><table aria-label="{t("Example shelf prices in US dollars", "Precios de ejemplo en pesos mexicanos")}"><thead><tr>
<th scope="col">{t("Pack size", "Contenido")}</th><th scope="col">{t("Shelf price (USD)", "Precio (MXN)")}</th><th scope="col">{t("Enough for dinner", "Para completar la cena")}</th></tr></thead>
<tbody>{table}</tbody></table><p class="fg-takeaway">{t("One 16-pack costs 50¢ less at checkout and leaves two tortillas for tomorrow. These are example prices.", "Un paquete de 16 te cuesta cuatro pesos menos en caja y te quedan dos tortillas para mañana. Los precios son de ejemplo.")}</p>
{link("calculator", "Try these two tortilla packs", "Prueba estos dos paquetes de tortillas", "#shopping-tortillas")}</div></section>

<section class="fg-example" aria-labelledby="paid-title"><div class="fg-example-intro"><h2 id="paid-title">{t("What did you actually pay?", "¿Cuánto pagaste al final?")}</h2>
<p>{t("At the register, the discount goes through. Your receipt shows $3.60 for the 16-pack you saw on the shelf for $4.00.", "En caja sí te aplican el descuento. Tu ticket marca 32 pesos por el paquete de 16 que viste a 36 en el estante.")}</p>
{link("receipt", "See how to review a receipt", "Cómo revisar un ticket")}</div>
<div class="guide-check guide-money"><h3>{t("Save the shelf tag and the receipt", "Guarda el precio del estante y el del ticket")}</h3>
<p>{t("Enter the shelf price on the tortillas in your list. Save the dated receipt in Pantry. From your in-store list, choose that receipt and select the tortillas on it. You’ll see the $4.00 shelf price beside the $3.60 you paid.", "Anota en tu lista los 36 pesos que marca el estante para el paquete de tortillas. Guarda el ticket con fecha en Despensa. Desde tu lista en la tienda, abre ese ticket y elige el renglón de las tortillas. Verás los 36 pesos del estante junto a los 32 que pagaste.")}</p>
<h3>{t("Look it up on your next trip", "Consulta el precio la próxima vez")}</h3>
<p>{t("Filter your price history to what you paid. Find the 16-pack and check the store and date. For a new offer, choose “Compare with my last purchase.” Check the pack size and any offer rules before comparing the price per tortilla.", "En tu historial, filtra por lo que ya pagaste. Busca el paquete de 16, la tienda y la fecha. Para una oferta nueva, elige comparar con tu última compra. Revisa el tamaño del paquete y las reglas de la oferta antes de comparar el precio por tortilla.")}</p>
{link("pricebook", "Compare a shelf price with the receipt in your price book", "Compara el precio del estante con el del ticket en tu historial")}</div></section>

<section class="fg-workflow shop-lunch"><div class="fg-workflow-copy"><h2>{t("Reuse your school-lunch list", "Vuelve a usar la lista para el lunch")}</h2>
<p>{t("Save a school-lunch list with bread, fruit and yogurt. Next week, choose just what you need. Put produce first if that’s where you enter the store, then arrange the other aisles in walking order.", "Guarda una lista para el lunch con pan, fruta y yogur. La próxima semana, elige solo lo que te falte. Si entras al súper por frutas y verduras, pon ese pasillo primero y acomoda los demás en el orden en que los recorres.")}</p>
<p>{t("Considering another store? Enter both stores’ prices and fees. Include the drive and the time it takes to see whether the cheaper basket is worth a second stop.", "¿Te conviene ir a otra tienda? Anota los precios y cargos de las dos. Incluye el gasto y el tiempo de traslado para decidir si el ahorro vale otra parada.")}</p>
{link("secondstore", "Check whether the extra stop pays off", "Calcula si te conviene la otra parada")}</div>
{stories.guide_photo("guide-budget", t("Two paper bags, rolled oats and a scoop of flour.", "Dos bolsas de papel, avena y una cuchara con harina."))}</section>
<section class="fg-faq" aria-labelledby="next-title"><h2 id="next-title">{t("Planning another trip", "Para tu próxima compra")}</h2><div>
<details><summary>{t("Can two of us pick up groceries in different aisles?", "¿Podemos ir por los productos en pasillos distintos?")}</summary>
<p>{t("With Free, you can text a dated copy. To see each other’s checkmarks, both adults need a connection and access to a U.S. Household trip that allows live sharing. The assigned shopper chooses which items to share and handles checkout.", "Con el plan gratis puedes mandar una copia con fecha. Para ver lo que marca la otra persona, ambos adultos necesitan conexión y acceso a una compra del plan Hogar de EE. UU. que admita una lista en vivo. Quien está a cargo elige los productos que comparten y paga en caja.")}</p>
{link("shared", "See how two adults pick from the same list", "Ve cómo surten dos personas la misma lista", "#picking")}</details>
<details><summary>{t("Can I compare two stores on iPhone?", "¿Puedo comparar dos tiendas en el iPhone?")}</summary>
<dl class="guide-facts guide-money"><div><dt>{t("Free on iPhone", "Gratis en el iPhone")}</dt><dd>{t("Get a quote from each store. Enter both to compare them.", "Pide un precio a cada tienda y anota los dos para compararlos.")}</dd></div>
<div><dt>{t("Household on iPhone", "Con Hogar en el iPhone")}</dt><dd>{t("See what it costs to split a shared shop, including the extra drive. You need an active adult planner seat and access to that shop’s budget. Place any order with the retailer.", "Calcula cuánto gastarías si repartes una compra entre las dos tiendas. Incluye el traslado. Necesitas un lugar activo como adulto en el plan y permiso para ver ese presupuesto. Haz el pedido directamente con la tienda.")}</dd></div></dl>
{link("secondstore", "Try your two-store totals in the free trip calculator", "Compara tus dos tiendas en la calculadora gratuita")}
{link("household", "Check what dinner adds to the list", "Revisa qué se agrega a la lista para la cena", "#hh-basket")}
</details>
<details><summary>{t("What if I ordered pickup instead?", "¿Y si pedí la compra para recoger?")}</summary>
<p>{t("If a store offers a substitute, save the pack, price and response deadline while you decide. Respond through the retailer. When you unpack, record how much came home and how much you can use for dinner.", "Si la tienda te ofrece un sustituto, guarda los datos del paquete, el precio y la hora límite mientras decides. Responde directamente a la tienda. Al guardar la compra, anota cuánto recibiste y cuánto puedes usar para la cena.")}</p>
{link("pickup", "Compare competing replacements before pickup", "Compara dos sustituciones antes de recoger el pedido", "#competing-offers")}</details>
<details id="pickup-weight"><summary>{t("How many pounds of apples fit my pickup budget?", "¿Cuánta manzana me alcanza para el pedido?")}</summary>
<p>{t("On the free iPhone plan, save the checkout details for your private pickup order. Open <strong>Check price by weight</strong> and choose one item, such as apples.", "En el plan gratuito del iPhone, guarda el desglose de tu pedido privado para recoger. Abre <strong>Revisar el precio por peso</strong> y elige un producto, como las manzanas.")}</p>
<p>{t("Your limit is $48. Everything else in the order, including fees and tax, stays at $38. The store sells apples for $4 per pound and bills in steps of 0.1 lb. You can buy up to 2.5 lb and stay at $48. At 2.6 lb, the order would cost $48.40.", "Tu límite es de 200 pesos. El resto del pedido, con cargos e impuestos, se mantiene en 150 pesos. El kilo de manzana cuesta 125 pesos y la tienda cobra de 50 en 50 g (0.05 kg). Con 400 g (0.4 kg) llegas justo a los 200 pesos. Con 450 g pagarías 206.25 pesos.")}</p>
<p>{t("Check the actual weight and total with the store before deciding how much to order.", "Antes de decidir cuánto pedir, confirma con la tienda el peso y el total que te cobraría.")}</p></details>
{link("free", "Check iPhone availability", "Consultar la disponibilidad para iPhone", "#iphone-availability")}</div></section>
<nav class="fg-related" aria-labelledby="tools-title"><h2 id="tools-title">{t("What will the whole trip cost?", "¿Cuánto costará toda la compra?")}</h2>
{link("estimate", "Estimate the cost of a grocery trip", "Calcula cuánto costará la compra")}</nav>

{stories.guide_end(locale, "shopping")}
</div></article>'''
