"""Editable, printable trip estimate with a worked example in each currency."""
import kitchen_stories as stories
from decimal import Decimal
from html import escape
import json

from routes import local, route


COPY = {
    "en-US": {
        "title": "Grocery bill calculator for one shopping trip",
        "headline": "How much will this trip cost?",
        "description": "Price one grocery trip with your store prices. See how much of your budget is left and which groceries still need a price.",
        "intro": "Enter your list and shelf prices. Add a spending limit to see how much you have left.",
        "heading": "Your trip estimate", "summaryHeading": "How much is left?", "costHeading": "Estimated cost", "priceHelp": "Use the shelf price per can, pound or other unit. Leave unknown prices blank. Enter 0 for free items. Use 18.50 or 18,50.", "opening":"Opening your estimate…", "example": "Try the taco night example or enter your own prices.",
        "included": "{count} of {total} items in the subtotal", "includedOne": "1 item in the subtotal", "noneIncluded": "No items in the subtotal yet",
        "known": "Total for items with prices", "available": "Left to spend", "over": "Over the limit",
        "reviewPrices": "Enter my missing prices", "reviewQuantity": "Review the missing quantities",
        "beforeIncomplete": "Left before items with missing amounts", "availablePartial": "Left to spend on items without a price", "overPartial": "Over budget on priced items alone",
        "noLimit": "No limit set", "missingOne": "1 item still needs a price",
        "missingMany": "{n} items still need a price", "complete": "Every item has a price and quantity.",
        "incomplete": "Check the quantities for", "noItems": "Add an item to start your estimate.",
        "item": "Item", "qty": "Quantity", "price": "Price each", "line": "Line total",
        "remove": "Remove", "add": "Add an item", "limit": "Spending limit", "currency": "Currency",
        "unpriced": "Unpriced", "invalidQty": "Check quantity",
        "print": "Print estimate", "items": "Shopping list", "entered": "Using your entries.",
        "enterCurrency": "Prices and spending limits are saved separately for USD and MXN. Enter your shelf prices in {code}.",
        "importedSample": "These items came from the sample list. Check the amounts before adding prices.",
        "imported": "Your list is ready. Check what each shelf price covers.",
        "returnReview": "Review prices for my grocery list", "returnSave":"Save these items and open my list", "returnCancel":"Cancel",
        "returnTitle":"Review what goes on your list", "returnSkip":"Check these items", "returnNone":"No personal items are ready to save.",
        "returnChanged":"Your grocery list changed. Review the updated items before saving.", "returnError":"This browser could not save the list.",
        "each":"unit", "excluded":"Excluded from total", "keepExtra":"Add this item to the total a second time", "changedBasis":"The list changed the item or pack size. Your earlier estimate is saved separately and excluded from the total.", "extra":"This saved estimate item also appears on your checklist. It is excluded until you choose to count it separately.",
        "reviewExtra":"Matching items from your earlier estimate are excluded. Review them at the end of the list.",
        "dinnerNeed":"Needed for dinner", "checkoutQty":"Checkout quantity", "packChoice":"Price per shelf pack", "packSize":"Pack size", "optionalSize":"Amount in one pack (if known)", "sizeExample":"e.g., 8 oz", "unknownSize":"Pack size unknown.",
        "sourceQty": "Checklist quantity", "quantityReview": "If the price is per {unit}, confirm below to fill in {qty}. For a different unit, enter the matching quantity.",
        "metricReview": "Choose the unit on the price tag.",
        "confirmUnit": "Use price per {unit}", "unitPrice": "Price per {unit}", "otherUnit": "Use a different price unit",
        "unknownUnit": "Check the size on the price tag. Enter how many of that size you’ll buy.",
        "pendingQty": "Waiting for quantity", "needsQty": "Enter a quantity to include this price.",
        "missingCount": "Enter a quantity before saving this price", "pendingSubtotal": "No items counted yet",
        "units": {"egg":"egg", "tomato":"tomato", "tortilla":"tortilla", "lime":"lime", "can":"can", "bag":"bag", "box":"box", "pack":"pack", "tub":"tub", "piece":"piece", "kg":"kilo", "l":"liter", "g":"gram", "ml":"milliliter"},
        "sampleAmount":"This total includes {amount} of sample items. Only your own items go on the list.",
        "sampleMark":"Example",
        "renamePack":"Is this the same food? The original pack was {pack}.",
        "keepPack":"Keep the amount and price", "differentPack":"New item · clear amount and price",
        "checkName":"Confirm the item name", "undoName":"Use original name",
        "emptyQty": "No quantity entered", "reset": "Reset estimate", "resetConfirm": "Replace this estimate and both currencies’ prices with the original example?",
        "storage": "Your estimate stays in this browser.", "temporary": "Your estimate lasts in this tab. Print a copy to keep it.", "unsaved": "This browser cannot save your estimate. Print a copy to keep it.",
        "priceError": "Not included. Try 18.50 or 18,50 without thousands separators.",
        "earlier":"Earlier items", "partial":"Some amounts are missing", "thisList":"This list only", "combined":"This list plus earlier items",
        "includeEarlier":"Include earlier items", "excludeEarlier":"Use this list only",
        "wholePack": "Use whole packs. Enter a number like 2.",
        "qtyError": "Enter a quantity above 0, with up to 6 decimal places.",
        "fallback": "You can read or print this example. Reload the page with JavaScript enabled to enter your own list.",
        "scope": "Add tax, delivery or a bottle deposit as separate items.",
        "related": "Compare two pack sizes", "listLink": "Edit my grocery list", "home": "Home",
        "periodLink": "Budgeting for several trips? Follow a week of grocery spending on iPhone.",
    },
    "es-MX": {
        "title": "Calculadora de gastos del súper",
        "headline": "¿Cuánto vas a gastar en esta compra?",
        "description": "Calcula el gasto de una ida al súper con los precios de tu tienda. Revisa cuánto te queda del presupuesto y qué productos siguen sin precio.",
        "intro": "Anota tu lista y los precios de tu tienda. Si agregas un presupuesto, verás cuánto te queda.",
        "heading": "Tu cuenta del súper", "summaryHeading": "¿Cuánto te queda?", "costHeading": "Costo estimado", "priceHelp": "Usa el precio por lata, kilo u otra unidad. Deja en blanco los precios que te falten. Si es gratis, escribe 0. Usa 18.50 o 18,50.", "opening":"Abriendo tu cuenta…", "example": "Prueba el ejemplo de los tacos o anota tus propios precios.",
        "included": "{count} de {total} productos en la suma", "includedOne": "1 producto en la suma", "noneIncluded": "Aún no hay productos en la suma",
        "known": "Total de los productos con precio", "available": "Te queda", "over": "Te pasas por",
        "reviewPrices": "Completar los precios que faltan", "reviewQuantity": "Revisar las cantidades pendientes",
        "beforeIncomplete": "Te queda antes de sumar las cantidades pendientes", "availablePartial": "Te queda para los productos sin precio", "overPartial": "Exceso con los precios conocidos",
        "noLimit": "Sin límite indicado", "missingOne": "Falta el precio de 1 producto",
        "missingMany": "Falta el precio de {n} productos", "complete": "Todos los productos tienen precio y cantidad.",
        "incomplete": "Revisa las cantidades de", "noItems": "Agrega un producto para empezar.",
        "item": "Producto", "qty": "Cantidad", "price": "Precio por unidad", "line": "Importe",
        "remove": "Quitar", "add": "Agregar un producto", "limit": "Presupuesto", "currency": "Moneda",
        "unpriced": "Sin precio", "invalidQty": "Revisa la cantidad",
        "print": "Imprimir cuenta", "items": "Lista de compras", "entered": "Cálculo con tus datos.",
        "enterCurrency": "Los precios y presupuestos se guardan por separado en USD y MXN. Ingresa los precios de tu tienda en {code}.",
        "importedSample": "Estos productos son de la lista de ejemplo. Revisa las cantidades antes de anotar precios.",
        "imported": "Aquí está tu lista. Revisa qué incluye cada precio.",
        "returnReview": "Revisar precios para mi lista del súper", "returnSave":"Guardar estos productos y abrir mi lista", "returnCancel":"Cancelar",
        "returnTitle":"Revisa lo que se agrega a tu lista", "returnSkip":"Revisa estos productos", "returnNone":"Aún no hay productos propios para guardar.",
        "returnChanged":"Tu lista cambió. Revisa los productos actualizados antes de guardar.", "returnError":"No se pudo guardar la lista en este navegador.",
        "each":"unidad", "excluded":"Fuera del total", "keepExtra":"Sumar este producto por segunda vez", "changedBasis":"Cambió el producto o el tamaño del paquete en tu lista. Tu cálculo anterior se conserva por separado y queda fuera del total.", "extra":"Este producto de tu cuenta anterior también está en tu lista. Queda fuera del total hasta que decidas contarlo por separado.",
        "reviewExtra":"Se dejaron fuera los productos de tu cuenta anterior que coinciden con tu lista. Revísalos al final.",
        "dinnerNeed":"Cantidad para la cena", "checkoutQty":"Cantidad a comprar", "packChoice":"Precio por paquete", "packSize":"Tamaño del paquete", "optionalSize":"Contenido de un paquete (si lo sabes)", "sizeExample":"p. ej., 250 g", "unknownSize":"Tamaño del paquete sin especificar.",
        "sourceQty": "Cantidad en tu lista", "quantityReview": "Si el precio es por {unit}, confirma para usar {qty}. Si es por otra unidad, anota la cantidad correspondiente.",
        "metricReview": "Elige la unidad que aparece en la etiqueta del precio.",
        "confirmUnit": "Usar precio por {unit}", "unitPrice": "Precio por {unit}", "otherUnit": "Usar otra unidad de precio",
        "unknownUnit": "Revisa qué cantidad incluye el precio. Anota cuántas de esas unidades vas a comprar.",
        "pendingQty": "Falta la cantidad", "needsQty": "Anota la cantidad para sumar este precio.",
        "missingCount": "Falta la cantidad para guardar este precio", "pendingSubtotal": "Aún no se suma ningún producto",
        "units": {"egg":"huevo", "tomato":"jitomate", "tortilla":"tortilla", "lime":"limón", "can":"lata", "bag":"bolsa", "box":"caja", "pack":"paquete", "tub":"bote", "piece":"pieza", "kg":"kilo", "l":"litro", "g":"gramo", "ml":"mililitro"},
        "sampleAmount":"El total incluye {amount} de productos de ejemplo. Solo se guardan tus productos en la lista.",
        "sampleMark":"Ejemplo",
        "renamePack":"¿Es el mismo producto? El paquete original era {pack}.",
        "keepPack":"Conservar cantidad y precio", "differentPack":"Otro producto · borrar cantidad y precio",
        "checkName":"Confirma el nombre del producto", "undoName":"Usar el nombre original",
        "emptyQty": "Sin cantidad", "reset": "Restablecer cuenta", "resetConfirm": "¿Restablecer esta cuenta y los precios en ambas monedas con los datos del ejemplo?",
        "storage": "Tu cuenta se queda en este navegador.", "temporary": "Tu cuenta dura en esta pestaña. Imprime una copia para conservarla.", "unsaved": "Este navegador no puede guardar tu cuenta. Imprime una copia para conservarla.",
        "priceError": "No se incluye. Prueba con 18.50 o 18,50 sin separar los miles.",
        "earlier":"Productos anteriores", "partial":"Faltan cantidades o precios", "thisList":"Solo esta lista", "combined":"Esta lista y los productos anteriores",
        "includeEarlier":"Incluir productos anteriores", "excludeEarlier":"Usar solo esta lista",
        "wholePack": "Indica cuántos paquetes completos vas a comprar. Por ejemplo, 2.",
        "qtyError": "Ingresa una cantidad mayor que 0, con hasta 6 decimales.",
        "fallback": "Puedes leer o imprimir este ejemplo. Para editar tu lista, vuelve a cargar la página con JavaScript activado.",
        "scope": "Agrega los impuestos, el envío o el depósito por envases en renglones aparte.",
        "related": "Comparar dos tamaños de paquete", "listLink": "Editar mi lista del súper", "home": "Inicio",
        "periodLink": "¿Vas a hacer varias compras? Revisa el presupuesto de una semana en el iPhone.",
    },
}

EXAMPLES = {
    "en-US": ("USD", "10.00", [("Beans (can)", "2", "1.25"), ("Tortillas (pack)", "1", "2.40"), ("Limes", "1", "")]),
    "es-MX": ("MXN", "100.00", [("Frijoles (lata)", "2", "18.00"), ("Tortillas (paquete)", "1", "22.00"), ("Limones", "1", "")]),
}


def metadata(locale):
    return COPY[locale]["title"], COPY[locale]["description"]


def edit_row(c, code, index, item="", qty="1", price="", amount=""):
    def field(key, label, value, numeric=False):
        field_id = f'trip-{index}-{key}'
        error_id = field_id + '-error'
        placeholder = f' placeholder="{c["unpriced"]}"' if key == 'price' else ''
        description_ids = error_id + (f' {field_id}-source' if key == 'qty' else ' trip-price-help' if key == 'price' else '')
        return (f'<div class="te-field"><label for="{field_id}">{label}</label>'
                f'<input type="text" id="{field_id}" data-{key}{placeholder} value="{escape(value, quote=True)}" '
                + (f'inputmode="decimal" maxlength="24" aria-describedby="{description_ids}">' if numeric else 'maxlength="160">')
                + (f'<small id="{error_id}" data-error="{key}"></small>' if numeric else '')
                + '</div>')

    return f'''<fieldset data-trip-row><legend>{c["item"]} {index}</legend>
      <div class="te-row-fields">{field("item", c["item"], item)}{field("qty", c["qty"], qty, True)}
      {field("price", '<span data-price-label>' + c["price"] + '</span> (<span data-code>' + code + '</span>)', price, True)}</div>
      <div class="te-source" data-source-controls hidden><span id="trip-{index}-qty-source" data-source-qty></span>
      <button type="button" data-metric-price hidden></button><button type="button" data-price-basis hidden></button><button type="button" data-checkout-pack hidden></button>
      <div class="te-field" data-pack-size-field hidden><label for="trip-{index}-pack-size">{c["optionalSize"]}</label>
      <input type="text" id="trip-{index}-pack-size" data-known-pack-size maxlength="60" placeholder="{c["sizeExample"]}"></div>
      <button type="button" data-proposed-packs hidden></button></div>
      <div class="te-pack-gap" data-pack-name hidden><p id="trip-{index}-rename"></p>
      <button type="button" data-keep-pack>{c["keepPack"]}</button>
      <button type="button" data-different-pack>{c["differentPack"]}</button>
      <button type="button" data-undo-name>{c["undoName"]}</button></div>
      <div class="te-pack-gap" data-pack-gap hidden><p></p><button type="button" data-cover-dinner></button></div>
      <div data-row-review hidden><p>{c["extra"]}</p><button type="button" data-include-separate>{c["keepExtra"]}</button></div>
      <div class="te-row-bottom"><span>{c["line"]} <strong data-line-total>{amount or c["unpriced"]}</strong></span>
      <button data-remove type="button" aria-label="{c["remove"]} {escape(item or c["item"], quote=True)}">{c["remove"]}</button></div>
    </fieldset>'''


def render(locale):
    c = COPY[locale]
    def t(en, es):
        return local(locale, en, es)
    code, cap, rows = EXAMPLES[locale]
    def money(amount):
        return f'{code}\u00a0{amount:,.2f}'
    subtotal = Decimal(0)
    edits, static, missing, priced = [], [], [], []
    for i, (item, qty, price) in enumerate(rows, 1):
        if price:
            cost = Decimal(qty) * Decimal(price)
            subtotal += cost
            amount = money(cost)
            priced.append(f'<li><span>{escape(item)}</span> <b>{qty} × {money(Decimal(price))} = {amount}</b></li>')
        else:
            amount = c["unpriced"]
            missing.append(item)
        edits.append(edit_row(c, code, i, item, qty, price, amount))
        print_price = money(Decimal(price)) if price else c["unpriced"]
        # In the narrow fallback table let currency codes wrap separately from the cents.
        static.append(f'<tr><th scope="row">{item}</th><td>{qty}</td><td>{print_price}</td><td>{amount}</td></tr>'.replace('\u00a0', ' '))
    balance = Decimal(cap) - subtotal
    balance_key = "available" if balance >= 0 else "over"
    balance_label = c[balance_key + "Partial"] if missing else c[balance_key]
    detail = c["complete"]
    # Both subtotal links reserve the localized warning's actual wrapped height
    # while the editor starts, even if the script is slow or unavailable.
    missing_note = '<small data-subtotal-missing hidden></small>'
    if missing:
        message = c["missingOne"] if len(missing) == 1 else c["missingMany"].format(n=len(missing))
        detail = f'{message} ({", ".join(missing)}).'
        missing_note = f'<small data-subtotal-missing>{escape(message)}</small>'
    summary = f'{c["known"]} {money(subtotal)}. {balance_label} {money(abs(balance))}. {detail}'
    options = ''.join(f'<option value="{v}"{" selected" if v == code else ""}>{v}</option>' for v in ("USD", "MXN"))
    sample_rows = {currency: records for currency, _, records in EXAMPLES.values()}
    copy_json = json.dumps({**c, "exampleRows": sample_rows}, ensure_ascii=False).replace('<', '\\u003c')
    return f'''<div class="wrap trip-page">
    {stories.tool_intro(locale, c["headline"], c["intro"], css_class="tool-intro", tool_key="estimate")}
    <section id="trip-estimator" data-locale="{locale}" aria-labelledby="trip-heading">
      <h2 id="trip-heading">{c["heading"]}</h2>
      <div class="te-entry-notes"><p data-trip-pending>{c["opening"]}</p><p data-entry-note>{c["example"]}</p></div>
      <a class="text-link" data-use-checklist hidden>{t("Use my saved grocery list", "Usar mi lista del súper guardada")} <span aria-hidden="true">→</span></a>
      <a class="text-link" data-import-price hidden>{t("Edit prices on my list", "Anotar precios en mi lista")} <span aria-hidden="true">↓</span></a>
      <aside class="te-earlier" data-earlier hidden>
        <div><strong role="status"></strong><details><summary></summary><ul></ul></details></div>
        <button type="button"></button>
      </aside>
      <div class="te-workspace">
        <p class="te-sr" id="trip-announcement" aria-atomic="true"></p>
        <script>
          {{
            const live = document.currentScript.previousElementSibling;
            const estimator = live.closest('section');
            estimator.setAttribute('data-trip-loading', '');
            live.setAttribute('data-trip-status', '');
            live.setAttribute('role', 'status');
            document.addEventListener('DOMContentLoaded', () => estimator.removeAttribute('data-trip-loading'), {{once: true}});
          }}
        </script>
        <noscript><p class="te-sr" role="status" aria-atomic="true" data-trip-status>{escape(summary)}</p></noscript>
        <div class="te-settings" inert><div class="te-field"><label for="trip-limit">{c["limit"]} (<span data-code>{code}</span>)</label>
        <input id="trip-limit" form="trip-items" type="text" inputmode="decimal" value="{cap}" maxlength="24" aria-describedby="trip-limit-error"><small id="trip-limit-error"></small></div>
        <div class="te-field"><label for="trip-currency">{c["currency"]}</label><select id="trip-currency" form="trip-items">{options}</select></div>
        <a class="te-entry-total" href="#trip-summary-heading"><span><span data-cost-label>Subtotal</span> <strong data-entry-subtotal>{money(subtotal)}</strong>{missing_note}<small data-subtotal-example hidden></small></span>
        <span>{local(locale, "Details", "Detalles")}&nbsp;<span aria-hidden="true">↓</span></span></a></div>
      <p data-trip-fallback>{c["fallback"]}</p>
      <div class="te-editor"><form id="trip-items" inert autocomplete="off" novalidate>
        <h3>{c["items"]}</h3><p class="te-scope" id="trip-price-help">{c["priceHelp"]}</p><div data-trip-rows>{''.join(edits)}</div>
        <p class="te-scope">{c["scope"]}</p>
        <div class="te-actions"><button type="button" data-add>{c["add"]}</button>
        <button type="button" data-print-trip>{c["print"]}</button><button type="button" data-trip-reset>{c["reset"]}</button></div>
        <a href="#trip-total" class="te-result-link"><span><span data-cost-label>Subtotal</span> <strong data-editor-subtotal>{money(subtotal)}</strong>{missing_note}<small data-subtotal-example hidden></small></span>
        <span>{local(locale, "Review my total", "Revisar el total")} <span aria-hidden="true">→</span></span></a>
        <a class="te-edit-jump" data-confirm-name hidden>{c["checkName"]}</a>
        <button type="button" data-return-review aria-expanded="false" aria-controls="return-panel" aria-describedby="trip-review-hint" hidden>{c["returnReview"]}</button>
        <p id="trip-review-hint">{t("Your grocery list changes only when you save the items you review here.", "Tu lista del súper solo cambia cuando guardas los productos que revisas aquí.")}</p>
        <section id="return-panel" data-return-panel hidden aria-labelledby="return-title"><h3 id="return-title" tabindex="-1">{c["returnTitle"]}</h3>
        <p data-example-share hidden></p><p data-return-message role="status"></p><ul data-return-lines role="list"></ul><p data-return-skipped></p>
        <div data-return-prices></div>
        <div class="gh-cart" data-return-cart hidden>
          <strong></strong>
          <p>{t("You already recorded a quantity in your cart. Keep the original name and quantity from your list to save just the price.", "Ya anotaste cuánto llevas en el carrito. Conserva el nombre y la cantidad de tu lista para guardar solo el precio.")}</p>
          <a href="{route("list", locale)}#store-mode">{t("Check my cart quantities", "Revisar cuánto llevo en el carrito")} <span aria-hidden="true">→</span></a>
        </div>
        <p data-return-pending></p>
        <button type="button" data-return-save data-list-url="{route("list", locale)}#worksheet">{c["returnSave"]}</button>
        <button type="button" data-return-cancel>{c["returnCancel"]}</button></section>
        <p class="te-scope" data-storage-note>{c["storage"]}</p>
      </form>
      <template data-row-template>{edit_row(c, code, 'new')}</template>
      <div data-trip-static><p>{c["limit"]} <strong data-print-limit>{money(Decimal(cap))}</strong></p>
        <table><caption>{c["items"]}</caption><thead><tr>{''.join('<th scope="col">' + c[k] + '</th>' for k in ('item','qty','price','line'))}</tr></thead>
        <tbody>{''.join(static)}</tbody></table><p class="te-scope">{c["scope"]}</p></div></div>
      <div class="te-result" id="trip-total"{' data-over-budget' if balance < 0 else ''} role="region" aria-labelledby="trip-summary-heading" tabindex="-1"><h3 id="trip-summary-heading" tabindex="-1">{c["summaryHeading"]}</h3><p class="te-limit">{c["limit"]} <strong data-summary-limit>{money(Decimal(cap))}</strong></p>
        <progress class="te-spent" value="{subtotal}" max="{cap}" aria-hidden="true"></progress><dl>
        <div><dt data-cost-label>{c["known"]}</dt><dd data-subtotal>{money(subtotal)}</dd></div>
        <div data-budget-balance><dt><span class="te-warning-mark" aria-hidden="true">!</span><span data-balance-label>{balance_label}</span></dt><dd data-balance>{money(abs(balance))}</dd></div>
      </dl>
        <details class="te-breakdown" data-priced-details><summary data-included>{c["included"].format(count=len(priced), total=len(rows))}</summary>
          <ul data-priced-lines>{"".join(priced)}</ul></details><p data-none-included hidden>{c["noneIncluded"]}</p>
        <p data-missing>{escape(detail)}</p>
        <a class="te-edit-jump" data-first-unresolved inert href="#trip-{len(rows)}-price">{c["reviewPrices"]}</a></div>
      </div>
      <script type="application/json" data-trip-copy>{copy_json}</script><script type="module" src="/assets/trip-estimator.mjs"></script>
    </section>
    <div class="te-links">
    <a class="text-link te-next" data-second-store href="{route("secondstore", locale)}#worked-example"
      data-compare="{local(locale, 'Compare my {amount} estimate with a two-store trip', 'Usar mi cálculo de {amount} para comparar dos tiendas')}"
      data-currency-note="{local(locale, 'See the two-store example in USD (your estimate uses {code})', 'Ver el ejemplo de las dos tiendas en MXN (tu cálculo está en {code})')}"><span>{local(locale, "See the two-store example", "Ver el ejemplo de las dos tiendas")}</span> <span aria-hidden="true">→</span></a>
    <a class="text-link te-next" href="{route("calculator", locale)}">{c["related"]}&nbsp;<span aria-hidden="true">→</span></a>
    </div>
    <section class="gh-step gh-estimate" aria-labelledby="trip-list-title">
      <h2 id="trip-list-title">{t("Ready for the store?", "¿Todo listo para ir al súper?")}</h2>
      <p>{t("Open your list without copying prices. Your estimate stays in this browser.", "Abre tu lista sin copiar precios. Tu cálculo se queda en este navegador.")}</p>
      <div class="gh-links">
        <a data-trip-list href="{route("list", locale)}#worksheet">{c["listLink"]}</a>
        <a data-trip-store href="{route("list", locale)}#store-mode">{t("Open Store mode", "Abrir «En la tienda»")} <span aria-hidden="true">→</span></a>
      </div>
    </section>
    <section class="gh-iphone" aria-labelledby="trip-app-title">
      <p class="gh-kicker">{t("iPhone price comparison", "Comparación de precios en el iPhone")}</p>
      <h2 id="trip-app-title">{t("What would 18 eggs cost?", "¿Cuánto costarían 18 tortillas?")}</h2>
      <p>{t("Two cartons of 12 eggs at $3.50 each come to $7.00. That leaves six eggs for another meal.", "Dos paquetes de 12 tortillas a 42 pesos cada uno suman 84 pesos. Te quedan seis tortillas para otra comida.")}</p>
      {stories.grocery_screen(locale, 'estimate')}
      <a class="text-link te-next" href="{route("period", locale)}">{c["periodLink"]} <span aria-hidden="true">→</span></a>
    </section></div>'''
