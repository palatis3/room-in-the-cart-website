"""A private iPhone grocery trip, from the first list to the receipt."""
import kitchen_stories as stories
from shopper_examples import example
from html import escape

from responsive_media import screen_sources
from routes import local, route


def metadata(locale):
    return (
        local(locale, "Grocery shopping on iPhone, from list to receipt", "Cómo usar tu lista del súper en el iPhone"),
        local(locale, "See how the iPhone grocery list keeps one missing can on your list after you pick up two. Compare packs and check the price against your receipt.",
              "¿Encontraste dos de tres latas? Mira cómo dejar una pendiente en tu lista del iPhone, comparar paquetes y revisar el precio en el ticket."),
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
        (t("Start a private list", "Crea tu lista privada"),
         t("In Shop, type your groceries or paste a list. If milk turns up twice, review the quantities before adding it. No account needed.",
           "En Compras, escribe los productos o pega una lista. Si la leche aparece dos veces, revisa las cantidades antes de agregarla. No necesitas una cuenta.")),
        (t("Put the aisles in order", "Ordena los pasillos a tu manera"),
         t("If you walk past produce first, open the tomatoes, assign an aisle and put produce at the top. With aisle learning on, the app can suggest your route after two lists follow the same order at this store.",
           "Si pasas primero por las verduras, abre los jitomates, asígnales un pasillo y pon las verduras al principio. Si activas el aprendizaje de pasillos, la app puede sugerirte el recorrido cuando sigas el mismo orden en dos listas de esa tienda.")),
        (t("Keep the main item in sight", "Recuerda a qué venías"),
         t("Make milk the reason for this trip. Tap Done with milk unchecked and you can go back for it or keep it on the list.",
           "Marca la leche como motivo de tu compra. Si terminas sin marcarla, puedes regresar por ella o dejarla en la lista.")),
    )
    walk = "".join(f'<li><h3>{escape(title)}</h3><p>{escape(body)}</p></li>' for title, body in steps)
    aisle_alt = t("The Shop in store screen lists eggs, avocados, plain yogurt and tomatoes still to pick.",
          "La pantalla de compras en tienda muestra huevo, aguacates, yogur natural y jitomates pendientes.")
    aisle = f'''<figure class="fg-device guide-handset">
<a data-zoom href="/assets/screens/{locale}/04-in-store.webp" data-zoom-alt="{escape(aisle_alt)}">
<img {screen_sources(locale, "04-in-store", "(max-width: 400px) 82vw, 316px")} width="1206" height="2622" loading="lazy" decoding="async" alt="{escape(aisle_alt)}">
<span>{t("See the in-store list", "Ver la lista en tienda")} <span aria-hidden="true">↗</span></span></a>
<figcaption>{t("A private iPhone list in store mode. Open an item’s details to record a partial quantity.",
          "Lista privada en el modo de compras en tienda del iPhone. Abre los detalles del producto para anotar una cantidad parcial.")}</figcaption></figure>'''
    # Both offers match the calculator's #shopping-tortillas preset.
    currency, small, large, two_small, difference, discount, paid = t(
        ("USD", "$2.25", "$4.00", "$4.50", "$0.50", "$0.40", "$3.60"),
        ("MXN", "$20", "$36", "$40", "$4", "$4", "$32"),
    )
    milk_reminder = stories.guide_preview(locale, "trip-priority-detail.webp", "trip-priority.webp", (720, 480),
        t("Milk is still on your list. Review item, keep on list and finish, or keep shopping.", "La leche sigue en la lista. Puedes revisar el artículo, dejarlo en la lista y terminar o seguir comprando."),
        t("Milk is still unchecked. Choose Keep shopping to go back for it.", "La leche sigue pendiente. Toca Seguir comprando para volver por ella."))
    opening = stories.intro(locale, "shopping",
        t("Did you remember the milk?", "¿Te acordaste de la leche?"),
        t("Mark the one thing you came for. Your iPhone checks it before you finish. If you only find part of what you need, keep the rest on your list.",
          "Marca el producto por el que viniste. Antes de terminar, el iPhone te recuerda si falta. Si solo encuentras una parte, deja el resto en tu lista."),
        f'<a class="button" href="#shopping-count">{t("Try a second example with cans", "Probar otro ejemplo con latas")} ↓</a>'
        + link("list", "My list in this browser", "Abrir mi lista en el navegador", "#worksheet"),
        milk_reminder, fragment="trip-priority")
    return f'''<article class="fg fg-shopping gg-guide"><div class="wrap">
{opening}
<section class="shop-route gg-row" id="shop-route" aria-labelledby="gg-route-title">
<div><p class="gg-eyebrow">{t("Before you shop", "Antes de ir al súper")}</p>
<h2 id="gg-route-title">{t("Shop aisle by aisle", "Una lista en el orden de tu recorrido")}</h2>
<ol class="gg-steps">{walk}</ol></div>{aisle}</section>

{example("pantry-while-typing", locale)}

<section class="gg-row gg-mark" aria-labelledby="gg-mark-title">
<div><p class="gg-eyebrow">{t("In the aisle", "En el pasillo")}</p>
<h2 id="gg-mark-title">{t("Eggs in the cart. Milk still to go.", "¿Marcaste el jitomate por error?")}</h2>
<p>{t("Check off the eggs when they’re in the cart. They move to Picked items. Milk stays on the list, even if you haven’t entered a price.", "Cuando marques el jitomate, pasará a los productos que ya llevas. Si todavía está en el estante, toca <strong>Deshacer la marca de Jitomate</strong> para dejarlo pendiente.")}</p>
<p>{t("Checked something off too soon? Undo the pick so it’s back with the groceries you still need.", "Puedes marcar los productos aunque todavía no sepas cuánto cuestan.")}</p>
{link("list", "Try store mode with my browser list", "Probar el modo tienda con mi lista web", "#store-mode")}</div>
{stories.grocery_screen(locale, "shopping")}</section>

<section class="gg-row gg-partial" aria-labelledby="shopping-count"><div>
<p class="gg-eyebrow">{t("Try it here · Black beans", "Pruébalo aquí · Frijoles negros")}</p>
<h2 id="shopping-count" tabindex="-1">{t("How many cans did you find?", "¿Cuántas latas encontraste?")}</h2>
<p><strong>{t("Example only. Your list won’t change.", "Es un ejemplo. Tu lista no cambia.")}</strong> {t("Try two cans for tacos and one for soup.", "Prueba con dos latas para tacos y una para sopa.")}</p>
<div data-shopping-demo><label data-shop-input hidden>{t("Cans I found · Example", "Latas que encontré · Ejemplo")} <select id="shopping-cans"><option>0</option><option>1</option><option selected>2</option><option>3</option></select></label>
<dl class="shop-counts" aria-label="{t("Black bean cans", "Latas de frijoles negros")}">
<div><dt>{t("Needed", "Necesitas")}</dt><dd>3</dd></div><div><dt>{t("Picked", "En el carrito")}</dt><dd data-shop-picked>2</dd></div><div><dt>{t("Still to buy", "Por comprar")}</dt><dd data-shop-short>1</dd></div></dl>
<output data-shop-next for="shopping-cans">{t("For the next store: 1 can.", "Para la siguiente tienda: 1 lata.")}</output></div><script type="module" src="/assets/grocery-guide-examples.mjs"></script>
<nav class="guide-jumps" aria-label="{t("Shopping examples", "Ejemplos de compra")}">
{link("list", "Use my own browser list", "Usar mi lista del navegador", "#worksheet")}
<a class="gg-link" href="#aisle-title">{t("How to mark the cans on iPhone", "Cómo marcar las latas en el iPhone")} <span aria-hidden="true">↓</span></a>
<a href="#pack-title">{t("Compare tortilla packs", "Comparar paquetes de tortillas")} <span aria-hidden="true">↓</span></a></nav>
<section class="shop-pick" aria-labelledby="aisle-title"><h2 id="aisle-title" tabindex="-1">{t("Record what you found", "Anota cuántas latas encontraste")}</h2>
<p>{t("Your private list works offline with", "Tu lista privada funciona sin conexión con")} <a class="guide-plan-link" href="{route('free', locale)}#free-example">{t("Free on iPhone", "el plan gratis para iPhone")}</a>.</p>
<p data-shop-instruction>{t("Open Black beans, tap “Pick part” and enter two cans. One can stays on the list for your next stop.", "Abre Frijoles negros, toca «Agregar una parte» y anota las dos latas que llevas. Queda una pendiente para la siguiente tienda.")}</p>
{link("list", "Make my own free grocery list in this browser", "Hacer mi propia lista del súper gratis en el navegador", "#worksheet")}</section></div>
<figure class="shop-native-detail guide-handset"><div class="guide-snapshot">{t("Before · The iPhone example stays at 2 cans", "Antes · El ejemplo del iPhone se queda en 2 latas")}</div><figcaption>{t("Example · iPhone screenshot · 2 of 3 cans in the cart", "Ejemplo · Captura del iPhone · 2 de 3 latas en el carrito")}</figcaption>
<a data-zoom href="{asset}.webp" data-zoom-alt="{escape(partial_alt)}"><img {screen_sources(locale, "08-beans-partial", "(max-width: 400px) 82vw, 316px")} width="1206" height="2622" loading="lazy" decoding="async" alt="{escape(partial_alt)}">
<span>{t("Open the full iPhone screen", "Ver la pantalla completa del iPhone")} <span aria-hidden="true">↗</span></span></a>
</figure></section>

<section class="gg-row gg-packs" aria-labelledby="pack-title"><div>
<p class="gg-eyebrow">{t("Compare whole packs", "Compara paquetes enteros")}</p>
<h2 id="pack-title" tabindex="-1">{t("Which pack covers 14 tortillas?", "¿Qué paquete conviene para 14 tortillas?")}</h2>
<p>{t("The 10-pack costs less per tortilla. But you need 14 for dinner. Pick a size to see what you’d pay for enough whole packs.", "Cada tortilla sale más barata en el paquete de 10. Para cenar necesitas 14. Elige un tamaño para ver cuánto cuesta llevar suficientes paquetes enteros.")}</p>
<p>{t("On iPhone, enter how many you need, the number in each pack and the two shelf prices.", "En el iPhone, anota cuántas necesitas, cuántas trae cada paquete y los dos precios del estante.")}</p>
{link("calculator", "Compare these prices in the calculator", "Comparar estos precios en la calculadora", "#shopping-tortillas")}</div>
<div class="gg-pack-demo"><fieldset><legend>{t("Pick a pack", "Elige un paquete")} · {currency}</legend>
<div class="gg-pack-options">
<label><input type="radio" name="gg-pack" value="10"><span>10 tortillas <strong>{small}</strong></span></label>
<label><input type="radio" name="gg-pack" value="16" checked><span>16 tortillas <strong>{large}</strong></span></label></div></fieldset>
<div class="gg-pack-result" role="status" aria-atomic="true">
<div data-pack-size="10"><p>{t("Two packs of 10", "Dos paquetes de 10")} · 2 × {small}</p><strong>{two_small}</strong>
<p>{t("20 tortillas in all. You’ll have six left.", "Son 20 tortillas. Te sobran seis.")}</p></div>
<div data-pack-size="16"><p>{t("One pack of 16", "Un paquete de 16")} · 1 × {large}</p><strong>{large}</strong>
<p>{t("That covers dinner with two left for tomorrow.", "Alcanza para la cena y te sobran dos para mañana.")}</p></div></div>
<p class="gg-pack-note">{t(f"The 16-pack saves {difference} at these shelf prices.", f"Con estos precios, el paquete de 16 te ahorra {difference}.")}</p>
</div></section>

<section class="gg-row gg-register" aria-labelledby="paid-title">
<div><p class="gg-eyebrow">{t("At checkout", "En caja")}</p>
<h2 id="paid-title" tabindex="-1">{t("What did you actually pay?", "¿Cuánto pagaste al final?")}</h2>
<p>{t("Suppose you choose the 16-pack and get a discount at checkout. Keep the shelf price on your list and save the dated receipt in My Pantry.", "Supón que eliges el paquete de 16 y te aplican un descuento en caja. Conserva el precio del estante en tu lista y guarda el ticket con fecha en Mi despensa.")}</p>
<dl class="gg-price-lines"><div><dt>{t("Shelf price", "Precio del estante")}</dt><dd>{large}</dd></div>
<div><dt>{t("Discount", "Descuento")}</dt><dd>−{discount}</dd></div>
<div><dt>{t("Paid for 16 tortillas", "Pago por 16 tortillas")} · {currency}</dt><dd>{paid}</dd></div></dl>
{link("receipt", "Review a receipt before you put food away", "Revisar el ticket antes de guardar la compra")}</div>
<div><h3>{t("Match the price to the right pack", "Relaciona el precio con el paquete")}</h3>
<p>{t(f"From the in-store list, choose that receipt and select the tortillas. You’ll see the {large} shelf price alongside the {paid} you paid.", f"En tu lista de la tienda, elige ese ticket y selecciona las tortillas. Verás los {large} del estante junto a los {paid} que pagaste.")}</p>
<h3>{t("Next time you’re at the shelf", "Cuando vuelvas a la tienda")}</h3>
<p>{t("In price history, filter by paid prices. Find the 16-pack, check the store and date, then choose <strong>Compare with my last purchase</strong>. Check that today’s deal applies to your pack size.", "En tu historial, filtra por precios pagados. Busca el paquete de 16, revisa la tienda y la fecha y toca <strong>Comparar con mi última compra</strong>. Confirma que la oferta de hoy aplique a ese tamaño.")}</p>
{link("pricebook", "Look up a price you paid", "Consultar un precio que pagaste")}</div></section>

<section class="gg-row shop-lunch" aria-labelledby="gg-lunch-title"><div>
<p class="gg-eyebrow">{t("Next week", "La próxima semana")}</p>
<h2 id="gg-lunch-title">{t("Keep the school-lunch list", "Guarda tu lista para el lunch")}</h2>
<p>{t("Save bread, fruit and yogurt together. Next week, choose only what’s running low. Put fruit first if that’s where you enter the store.", "Guarda juntos el pan, la fruta y el yogur. La próxima semana, elige solo lo que se esté acabando. Si entras por la sección de frutas, ponla al principio.")}</p>
<p>{t("Missing an item? Send a dated copy of just that item to someone making another stop. They can read it without the app.", "¿Te faltó algo? Manda una copia con fecha de ese producto a quien pase por otra tienda. Podrá leerla sin la app.")}</p>
{link("shared", "Send just what’s missing", "Mandar solo lo que falta", "#copy")}</div>
{stories.guide_photo("guide-budget", t("Two paper bags, rolled oats and a scoop of flour.", "Dos bolsas de papel, avena y una cuchara con harina."))}</section>
<section class="fg-faq" aria-labelledby="next-title"><h2 id="next-title">{t("Planning another trip", "Para tu próxima compra")}</h2><div>
<details><summary>{t("Is the second stop worth it?", "¿Me conviene pasar por otra tienda?")}</summary>
<p>{t("Compare what’s left on your list at both stores. Include fees, travel costs and the extra time.", "Compara cuánto cuesta lo que te falta en cada tienda. Incluye los cargos, el traslado y el tiempo extra.")}</p>
{link("secondstore", "Check whether the extra stop pays off", "Calcula si te conviene la otra parada")}</details>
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
<nav class="gg-return" aria-labelledby="tools-title"><div>
<h2 id="tools-title">{t("Ready for your own trip?", "¿Todo listo para ir al súper?")}</h2>
<p>{t("Open your browser list to check off groceries or estimate the total. These examples leave it unchanged.", "Abre tu lista en este navegador para marcar productos o calcular el total. Los ejemplos no cambian tu lista.")}</p></div>
<div><a class="button" href="{route('list', locale)}#worksheet">{t("Back to my grocery list", "Volver a mi lista del súper")} <span aria-hidden="true">→</span></a>
{link("estimate", "Estimate the cost of a grocery trip", "Calcula cuánto costará la compra")}</div></nav>

{stories.guide_end(locale, "shopping")}
</div></article>'''
