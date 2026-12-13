"""A bilingual grocery price book with dated examples and a whole-pack basket."""
import json
from pathlib import Path

import kitchen_stories as stories
from shopper_examples import example
from html import escape

from responsive_media import screen_sources
from routes import guide_offer, local, route


def metadata(locale):
    return (
        local(locale, "Grocery price book for comparing stores on iPhone",
              "Historial de precios del súper y comparación de tiendas en iPhone"),
        local(locale, "Compare your own receipts in an iPhone grocery price book. See what Free remembers and how Household compares a basket across two stores.",
              "Consulta el historial de precios de tus tickets en el iPhone. Ve qué guarda el plan gratis y cómo comparar dos tiendas con el plan Hogar."),
    )


def render(locale):
    def t(en, es):
        return local(locale, en, es)

    def link(key, en, es, fragment=""):
        return f'<a class="text-link" href="{route(key, locale)}{fragment}">{t(en, es)} <span aria-hidden="true">→</span></a>'

    def money(cents):
        if locale == "es-MX" and cents % 100 == 0:
            return f"${cents // 100}"
        return f"${cents // 100}.{cents % 100:02}"

    # Package amounts are counts in the US example and grams in the Mexican example.
    packs = json.loads(Path(__file__).with_name("price_book_packs.json").read_text())[locale]
    first_size, second_size = packs["sizes"]
    first_price, second_price = packs["cents"]
    first_bean, second_bean = t((150, 130), (1700, 1500))
    first_store, second_store = t(("Park Market", "Elm Market"), ("Mercado del Parque", "Súper del Olmo"))
    first_pack, second_pack = t(("12 tortillas", "10 tortillas"), ("500 g", "400 g"))
    currency = t("USD", "MXN")

    def unit_price(cents, size):
        if locale == "es-MX":
            return f"{money(cents * 1000 // size)} por kilo"
        return f"{cents // size}¢ each"

    def basket_choice(first_packs):
        needed = first_size * first_packs
        second_packs = (needed + second_size - 1) // second_size
        first_tortillas = first_price * first_packs
        second_tortillas = second_price * second_packs
        first_total = first_tortillas + 2 * first_bean
        second_total = second_tortillas + 2 * second_bean
        if first_total == second_total:
            verdict = t(f"Both stores total {money(first_total)} {currency}.", f"En ambas tiendas pagas {money(first_total)} {currency}.")
        else:
            cheaper = first_store if first_total < second_total else second_store
            lowest = money(min(first_total, second_total))
            verdict = t(f"{cheaper} costs less at {lowest} {currency}.", f"Pagas menos en {cheaper} con un subtotal de {lowest} {currency}.")
        difference = money(abs(first_total - second_total))
        amount = t(f"{needed} tortillas", "500 g" if first_packs == 1 else "2 kg")
        summary = t(amount, f"{amount} de tortillas")
        one_pack = t("pack", "paquete")
        many_packs = t("packs", "paquetes")
        first_count = f"{first_packs} {one_pack if first_packs == 1 else many_packs}"
        second_count = f"{second_packs} {many_packs}"
        if first_packs == 1:
            reason = t("At Elm you need two bags of 10 tortillas, so eight would be left over.",
                       "En el Olmo, una bolsa se queda corta por 100 g. Con la segunda te sobran 300 g.")
        else:
            reason = t("At Elm, five bags cover all 48 tortillas with just two extra. Its lower unit price now pays off.",
                       "En el Olmo, cinco bolsas de 400 g suman los dos kilos justos. Ahora sí conviene su precio por kilo.")
        choice = f'''<label><input type="radio" name="pb-quantity" value="{first_packs}" aria-controls="pb-result-{first_packs}"{" checked" if first_packs == 1 else ""}> {summary}</label>'''
        answer = f'''<div id="pb-result-{first_packs}" class="pb-answer"><p class="pb-verdict"><strong>{verdict}</strong> {t(f"You save {difference} on the two priced items.", f"Ahorras {difference} en los dos productos con precios comparables.") if first_total != second_total else ""} {reason} {t("Both totals leave out the yogurt.", "Ninguna de las dos cuentas incluye el yogur.")}</p><table><caption>{t("Cost of tortillas and beans", "Costo de las tortillas y los frijoles")} ({currency})</caption>
<thead><tr><th scope="col">{t("Groceries", "Producto")}</th><th scope="col">{first_store}</th><th scope="col">{second_store}</th></tr></thead>
<tbody><tr><th scope="row">{t("Tortillas", "Tortillas")}</th><td><span class="pb-store-name" data-store="{first_store}" aria-hidden="true"></span><strong>{money(first_tortillas)}</strong><small>{first_count} × {money(first_price)}</small></td>
<td><span class="pb-store-name" data-store="{second_store}" aria-hidden="true"></span><strong>{money(second_tortillas)}</strong><small>{second_count} × {money(second_price)}</small></td></tr>
<tr><th scope="row">{t("Black beans", "Frijoles negros")}</th><td><span class="pb-store-name" data-store="{first_store}" aria-hidden="true"></span><strong>{money(2 * first_bean)}</strong><small>{t("2 cans", "2 latas")} × {money(first_bean)}</small></td>
<td><span class="pb-store-name" data-store="{second_store}" aria-hidden="true"></span><strong>{money(2 * second_bean)}</strong><small>{t("2 cans", "2 latas")} × {money(second_bean)}</small></td></tr></tbody>
<tfoot><tr><th scope="row">Subtotal</th><td><span class="pb-store-name" data-store="{first_store}" aria-hidden="true"></span>{money(first_total)}</td><td><span class="pb-store-name" data-store="{second_store}" aria-hidden="true"></span>{money(second_total)}</td></tr></tfoot></table>
<a class="text-link" data-compare-book-packs href="{route('calculator', locale)}#price-book-{first_packs}">{t("Try a different amount of tortillas", "Prueba con otra cantidad de tortillas")}&nbsp;<span aria-hidden="true">→</span></a>
</div>'''
        preview = f'<p class="pb-preview" data-pb-quantity="{first_packs}"><strong>{verdict}</strong></p>'
        return choice, preview, answer

    alt = t("History on iPhone shows Item prices, Saved comparisons and the latest saved egg comparison.",
            "En Historial aparecen Precios por producto, Comparaciones guardadas y una comparación de tortillas de maíz.")
    screen = f"/assets/screens/{locale}/build14-history-1000.webp"
    enlarge_history = t("Enlarge the iPhone History screen", "Ampliar la pantalla Historial del iPhone")
    public_prices = (
        '<p class="pb-method"><a href="https://qqp.profeco.gob.mx/">Consultar precios de referencia en Profeco</a>. '
        'Los precios que anotas en tu historial conservan su propia fecha y sucursal.</p>'
        if locale == "es-MX" else ""
    )
    choices, previews, answers = zip(basket_choice(1), basket_choice(4))
    offer = guide_offer(locale, "Free on iPhone in the U.S. and Mexico at launch. Save prices for yourself or compare a shared shop with U.S. Household.",
                        "Al salir la app, guarda precios gratis en México y EE. UU. Para comparar compras compartidas necesitas Hogar de EE. UU.")
    picker = f'''<div class="pb-picker">{offer}
<h2 id="pb-work-title">{t("How many tortillas are you buying?", "¿Cuánta tortilla vas a llevar?")}</h2>
<fieldset class="pb-quantities" aria-labelledby="pb-work-title">{"".join(choices)}</fieldset>
<div role="status" aria-atomic="true">{"".join(previews)}</div>
<p class="pb-scope">{t("2 of 3 items · Tortillas and two cans of beans. Yogurt is left out because one price is for members only.", "2 de 3 productos · Tortillas y dos latas de frijoles. No contamos el yogur porque un precio es solo para socios.")}</p><a href="#pb-store-totals">{t("See the calculation", "Ver el cálculo")}</a></div>'''

    history = stories.guide_preview(locale, "item-prices-detail.jpg", "build14-history-1000.webp", (640, 350),
        t("History lists receipts and drafts, item prices and saved comparisons.", "En Historial puedes consultar los recibos, precios por producto y comparaciones guardadas."),
        t("Open Item prices to see whether a saved amount came from the shelf, a quote or a purchase.", "Abre Precios por producto para ver si el importe viene del estante, de una cotización o de una compra."))
    opening = stories.intro(locale, "pricebook",
        t("Which store costs less for tortillas and beans?", "¿Dónde cuestan menos las tortillas y los frijoles?"),
        t("Park sells bags of 12 tortillas. Elm sells bags of 10. Switch between 12 and 48 tortillas. Both totals include two cans of beans.",
          "El Parque vende bolsas de medio kilo y el Olmo de 400 g. Elige entre 500 g y 2 kg de tortillas. Ambos totales incluyen dos latas de frijoles."),
        picker, history, access="exercise")
    return f'''<article class="pb-page wrap">
<section id="compare-basket" aria-labelledby="pb-work-title">{opening}
<div class="pb-section pb-basket"><div class="pb-work" id="pb-store-totals">
{"".join(answers)}
<div class="pb-unmatched"><h3>{t("2 of 3 items matched", "2 de 3 productos comparables")}</h3>
<p>{t("Yogurt is $3.50 at Park, but Elm’s $2.50 is members-only. Both subtotals leave it out until you have comparable prices.", "El yogur cuesta $32 en el Parque, pero el precio de $26 del Olmo es solo para socios. Los dos subtotales lo dejan fuera hasta que tengas precios comparables.")}</p></div>
{link("calculator", "Compare my own package sizes", "Compara tus propios paquetes")}
</div>
<section class="pb-notebook" aria-labelledby="pb-notes"><div class="pb-notebook-head">
<h2 id="pb-notes">{t("Corn tortillas", "Tortillas de maíz")}</h2><span>{currency}</span></div>
<dl><div><dt><span><time datetime="2026-11-01">{t("Nov 1", "1 nov")}</time> · {t("Receipt", "Ticket")}</span>{first_store}</dt><dd><strong>{money(first_price)}</strong><span>{first_pack} · {unit_price(first_price, first_size)}</span></dd></div>
<div><dt><span><time datetime="2026-11-08">{t("Nov 8", "8 nov")}</time> · {t("Shelf tag", "Estante")}</span>{second_store}</dt><dd><strong>{money(second_price)}</strong><span>{second_pack} · {unit_price(second_price, second_size)}</span></dd></div></dl>
<p class="pb-date-note">{t("These are saved examples from November 2026. Check today’s prices with the store.", "Estos precios de ejemplo se anotaron en noviembre de 2026. Confirma los precios de hoy en la tienda.")}</p>{public_prices}
<p><a class="text-link" href="#compare-basket">{t("Compare 12 or 48 tortillas", "Comparar 500 g o 2 kg de tortillas")}</a></p>
<p class="pb-method">{link("contact", "Report a correction to this calculation", "Avisar de un error en este cálculo")}</p></section></div></section>
<section class="pb-private pb-section" aria-labelledby="pb-paid"><div class="pb-instructions">
<h2 id="pb-paid">{t("What did you actually pay?", "¿Cuánto pagaste de verdad?")}</h2>
<p class="pb-label"><a class="guide-plan-link" href="{route('free', locale)}#free-saved-prices">{t("Free at iPhone launch in the U.S. and Mexico", "Gratis cuando salga la app en México y EE. UU.")}</a></p>
<p>{t("In History, open <strong>Item prices</strong>. Add the store, date and pack size. Mark where you saw the price — on the shelf, in a checkout quote or on your receipt.",
       "En Historial, abre <strong>Precios por producto</strong>. Anota la tienda, la fecha y el tamaño del paquete. Indica dónde viste el precio: en el estante, en el total previsto en caja o en tu ticket.")}</p>
<p>{t("On October 30, Park’s shelf tag read $3.75 for 12 corn tortillas. Your November 1 receipt shows $3.60 for that same pack. Turn on <strong>Show paid prices only</strong> to find the $3.60 purchase.",
       "El 30 de octubre, el estante del Mercado del Parque marcaba $19 por 500 g de tortillas de maíz. El ticket del 1 de noviembre dice $18 por esa misma bolsa. Filtra por precios pagados para encontrar la compra de $18.")}</p>
<div class="pb-unit"><h3>{t("Check the smaller bag", "Revisa la bolsa chica")}</h3>
<p>{t("In the pack comparison, choose <strong>Compare with my last purchase</strong>. Check that both bags are the same brand and kind of tortilla, with the same tax and offer terms. Elm’s $2.80 bag has 10 tortillas. That’s 28¢ each, down from the 30¢ each you paid at Park.",
       "En el comparador de paquetes, elige <strong>Comparar con mi última compra</strong>. Revisa que las tortillas sean del mismo tipo y marca, con los mismos impuestos y condiciones de oferta. La bolsa de 400 g del Olmo cuesta $14. El kilo sale en $35, un peso menos de lo que pagaste en el Parque.")}</p></div></div>
<figure class="pb-screen guide-handset"><a data-zoom href="{screen}" data-zoom-alt="{escape(alt)}" aria-label="{enlarge_history}"><div class="pb-screen-view"><img {screen_sources(locale, "build14-history", "(max-width: 400px) 82vw, 316px", (360, 640, 1000))} width="1320" height="2868" alt="{escape(alt)}" loading="lazy" decoding="async"></div>
<span>{enlarge_history} <span aria-hidden="true">↗</span></span></a>
<figcaption>{t("History has a separate entry for the prices you keep on this iPhone.", "Desde Historial puedes abrir los precios que guardas en este iPhone.")}</figcaption></figure></section>

{example("same-pack", locale)}

<section class="pb-section pb-shared" aria-labelledby="pb-basket-title"><div class="pb-instructions">
<p class="pb-label">{t("Household · Shared price history", "Plan Hogar · Historial compartido")}</p>
<h2 id="pb-basket-title">{t("Compare dated shelf prices on iPhone", "Compara en el iPhone los precios que viste en el estante")}</h2>
<p>{t("On an eligible U.S. trip, adults with permission can look up a saved price. Only the assigned shopper can record a new shelf price.",
       "En una compra compartida de EE. UU., las personas adultas con permiso pueden consultar un precio guardado. Solo quien lleva la compra puede anotar un nuevo precio del estante.")}</p>
<p>{t("To compare the tortillas, beans and yogurt across trips, you need an active", "Para comparar las tortillas, los frijoles y el yogur entre compras, necesitas un lugar activo en")} <a class="guide-plan-link" href="{route('household', locale)}#hh-seats">{t("Household planning seat", "el plan Hogar")}</a> {t("and permission to see both budgets. Open <strong>Compare the same basket</strong>.",
       "y permiso para ver ambos presupuestos. Abre <strong>Comparar la misma canasta</strong>.")}</p>
<ol><li>{t("Pick one currency and the two store locations. Here the family checked Park’s shelf on November 7 and Elm’s on November 8. Both visits were in store.",
            "Elige una moneda y las dos sucursales. La familia anotó los precios del estante del Parque el 7 de noviembre y los del Olmo el día 8. En ambos casos visitaron la sucursal.")}</li>
<li>{t("Choose the packs you’d buy at Park. At Elm, select the same corn tortillas and 15 oz cans of beans. Check both dates. Does each offer apply to the number of packs you need?",
      "Elige cuántos paquetes llevarías en el Parque. En el Olmo, selecciona las mismas tortillas de maíz y latas de frijoles de 430 g. Revisa ambas fechas. ¿Las ofertas aplican a la cantidad que necesitas?")}</li></ol>
<details class="pb-filter"><summary>{t("Looking for a particular branch or pickup price?", "¿Buscas una sucursal o un precio de compra para recoger?")}</summary>
<p>{t("Looking for the November 4 pickup quote? Choose Elm Market, Station Road, November 4, retailer app and pickup. Load more prices if you need to. For this basket, clear those filters and use the November 7 and 8 shelf tags.",
       "¿Buscas el precio del pedido del 4 de noviembre? Elige Súper del Olmo, sucursal Estación, 4 de noviembre, app de la tienda y pedido para recoger. Si hace falta, carga más precios. Para esta compra, quita los filtros y usa los precios del estante del 7 y 8 de noviembre.")}</p></details></div>
{stories.guide_photo("guide-pantry", t("Tortillas, black beans and a lime.", "Tortillas, frijoles negros y un limón."))}</section>
<nav class="pb-related" aria-labelledby="pb-next"><h2 id="pb-next">{t("For your next shop", "Para tu próxima compra")}</h2><div>
{link("secondstore", "Would a second stop save you money?", "¿Cuánto ahorrarías con otra parada?")}
{link("period", "See what’s left in the weekly budget", "Cuánto queda para el resto de la semana")}
{link("shopping", "Take your list through the store", "Lleva tu lista al súper")}
{link("household", "Compare Free and Household", "Compara el plan gratuito y el plan Hogar", "#hh-plans")}</div></nav>
{stories.guide_end(locale, "pricebook")}
</article>'''
