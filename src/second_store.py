"""Compare one grocery stop with a split purchase and an extra round trip."""
import json

from routes import local, route


EXAMPLES = {
    "en-US": dict(currency="USD", one="62.00", split="54.00", distance="6", rate="0.50",
                  fees="1.00", minutes="15", hourly="12.00",
                  grocery="8.00", travel="4.00", cash="4.00", time="3.00", net="1.00", allowance="7.00"),
    "es-MX": dict(currency="MXN", one="780.00", split="690.00", distance="8", rate="3.50",
                  fees="12.00", minutes="15", hourly="120.00",
                  grocery="90.00", travel="40.00", cash="50.00", time="30.00", net="20.00", allowance="78.00"),
}


def metadata(locale):
    return (
        local(locale, "Is a second grocery store worth the trip? Free calculator",
              "¿Conviene ir a otra tienda por el súper? Calculadora gratis"),
        local(locale, "Compare one grocery stop with a split between two stores. Enter the extra round-trip miles, driving cost, fees and time to see what you save.",
              "Compara hacer el súper en una tienda con repartir la compra entre dos. Anota los kilómetros extra de ida y vuelta, los gastos y el tiempo para calcular el ahorro."),
    )


def render(locale):
    def t(en, es):
        return local(locale, en, es)

    e = EXAMPLES[locale]
    currency = e["currency"]
    copy = {
        "cashSave": t("The second stop saves {value} in cash.", "La segunda parada te ahorra {value} en gastos."),
        "cashLoss": t("One stop costs {value} less in cash.", "Una sola parada te cuesta {value} menos en gastos."),
        "cashTie": t("Both routes cost the same in cash.", "Las dos opciones cuestan lo mismo en gastos."),
        "adjustedSave": t("Counting your extra time, the split still saves {value}.", "Al contar tu tiempo extra, repartir la compra todavía te ahorra {value}."),
        "adjustedLoss": t("Counting your extra time, one stop comes out {value} ahead.", "Al contar tu tiempo extra, ahorras {value} si haces una sola parada."),
        "adjustedTie": t("Counting your extra time, the two options break even.", "Al contar tu tiempo extra, las dos opciones quedan a la par."),
        "pendingTitle": t("The cash difference is still unknown.", "Todavía falta calcular la diferencia de gastos."),
        "incomplete": t("Finish pricing the same quantities in both plans. A partial basket cannot tell you whether the extra stop pays off.",
                        "Completa los precios de las mismas cantidades en ambos planes. Con una compra incompleta todavía no se sabe si conviene la segunda parada."),
        "pending": t("Check the basket totals and detour fields below. Enter 0 for a known zero.", "Revisa los totales del súper y los datos del desvío. Escribe 0 cuando sepas que el costo o la distancia es cero."),
        "cashOnly": t("This comparison counts your spending. Turn on the time estimate to include the extra minutes.", "Esta comparación toma en cuenta tus gastos. Activa el cálculo del tiempo si quieres incluir los minutos extra."),
        "timePending": t("Your cash comparison is ready. Enter the extra minutes and an hourly value to include time.", "Ya puedes comparar los gastos. Para incluir el tiempo, anota los minutos extra y un valor por hora."),
        "noAllowance": t("Already {value} over before driving", "Ya te pasas por {value} antes de manejar"),
        "timeOff": t("Excluded", "Sin contar"),
        "required": t("Enter a value, or 0 for none.", "Escribe un valor, o 0 si no hay."),
        "invalid": t("Use 0 or more, up to {digits} decimals, without grouping separators.", "Escribe 0 o más, con hasta {digits} decimales y sin separador de miles."),
    }
    config = json.dumps(dict(locale=locale, currency=currency, copy=copy), ensure_ascii=False).replace("<", "\\u003c")

    def field(name, label, hint=""):
        hint_html = f'<p id="ss-{name}-hint" class="ss-hint">{hint}</p>' if hint else ""
        described = (f"ss-{name}-hint " if hint else "") + f"ss-{name}-error"
        return f'''<div class="ss-field"><label for="ss-{name}">{label}</label>{hint_html}
<input id="ss-{name}" name="{name}" inputmode="decimal" type="text" maxlength="24" value="{e[name]}" aria-describedby="{described}">
<small id="ss-{name}-error" class="ss-error"></small></div>'''

    def amount(key):
        return currency + "\u00a0" + e[key]

    def result(key, label):
        return f'<div><dt>{label}</dt><dd data-ss-result="{key}">{amount(key)}</dd></div>'

    def link(key, en, es):
        return f'<a class="text-link" href="{route(key, locale)}">{t(en, es)} <span aria-hidden="true">→</span></a>'

    initial_heading = copy["cashSave"].format(value=amount("cash"))
    initial_note = copy["adjustedSave"].format(value=amount("net"))
    return f'''<article class="ss-page wrap">
<nav class="ss-crumb" aria-label="{t("Breadcrumb", "Ruta de navegación")}"><a href="{route("home", locale)}#guides">{t("Tools and guides", "Herramientas y guías")}</a> <span aria-hidden="true">/</span> {t("Second-store trip calculator", "Calculadora para una segunda tienda")}</nav>
<header class="ss-hero"><h1>{t("Is a second grocery store worth the trip?", "¿Conviene ir a otra tienda por el súper?")}</h1>
<div><p>{t("A few groceries are cheaper across town. Compare the savings on your whole list with what it costs to make the extra stop.", "Algunos productos te salen más baratos en otra tienda. Compara el ahorro en toda tu lista con lo que gastarías de más para llegar.")}</p>
<a class="text-link" data-ss-start href="#second-store-calculator">{t("Compare the two trips", "Compara los dos recorridos")} <span aria-hidden="true">↓</span></a></div></header>

<section id="second-store-calculator" aria-labelledby="ss-calc-title"><div class="ss-topline"><h2 id="ss-calc-title">{t("Your two shopping plans", "Tus dos planes de compra")}</h2>
<span>{t("Free calculator · USD · Miles", "Calculadora gratis · MXN · Kilómetros")}</span></div>
<div class="ss-layout"><section class="ss-result" id="ss-result" aria-labelledby="ss-outcome"><p class="ss-label">{t("Cash comparison", "Comparación de gastos")}</p>
<h3 id="ss-outcome" data-ss-heading>{initial_heading}</h3><p class="ss-verdict-note" data-ss-note>{initial_note}</p>
<dl class="ss-ledger">
{result("grocery", t("Grocery savings before travel", "Ahorro en el súper antes del traslado"))}
{result("travel", t("Extra driving and fees", "Traslado y cargos extra"))}
{result("cash", t("Cash saved by splitting", "Ahorro en gastos al repartir la compra"))}
{result("time", t("Value of extra time", "Valor del tiempo extra"))}
{result("net", t("Savings after counting time", "Ahorro al contar el tiempo"))}</dl>
<div class="ss-allowance"><p>{t("Most you can spend on extra driving", "Lo máximo que puedes gastar en el recorrido extra")}</p><strong data-ss-result="allowance">{amount("allowance")}</strong>
<small>{t("Grocery savings minus extra fees gives your cash break-even point for driving.", "Resta los cargos extra del ahorro en el súper. Ese es tu margen para manejar sin gastar de más.")}</small></div></section>

<div class="ss-entry"><form id="ss-inputs" hidden autocomplete="off" novalidate aria-label="{t("Edit your trip comparison", "Editar la comparación de recorridos")}">
<fieldset><legend>{t("Price the same groceries", "Cotiza los mismos productos")}</legend>
<p class="ss-help">{t("Replace the example with prices for the same items and quantities, including tax on the same basis. Add extra trip expenses in the next section.", "Sustituye los precios del ejemplo por los de los mismos productos y cantidades, con el mismo criterio de impuestos. Anota los gastos extra del recorrido en la siguiente sección.")}</p>
{field("one", t("Whole list at one store (USD)", "Toda la lista en una tienda (MXN)"))}
{field("split", t("Whole list split between both stores (USD)", "Toda la lista repartida entre ambas tiendas (MXN)"), t("Add what you’d buy at the first store to what you’d buy at the second.", "Suma lo que comprarías en la primera tienda y lo que comprarías en la segunda."))}
<label class="ss-check"><input type="checkbox" id="ss-complete" name="complete" checked><span>{t("I have both prices for the same complete list.", "Tengo los dos totales de la misma lista completa.")}</span></label>
</fieldset>
<fieldset><legend>{t("Add the detour", "Agrega el desvío")}</legend>
{field("distance", t("Extra round-trip distance (miles)", "Distancia extra de ida y vuelta (km)"), t("Count only the miles added to your usual route, including the return.", "Cuenta solo los kilómetros que se agregan a tu recorrido habitual, incluido el regreso."))}
<div class="ss-pair">{field("rate",t("Your driving cost per mile (USD)", "Tu costo por kilómetro (MXN)"),t("Use your fuel or charging cost.", "Usa tu gasto en gasolina o recarga eléctrica."))}
{field("fees",t("Extra tolls, parking or fees (USD)", "Casetas, estacionamiento o cargos extra (MXN)"))}</div>
</fieldset>
<fieldset><legend>{t("Value your time", "Dale un valor a tu tiempo")}</legend>
<label class="ss-check"><input type="checkbox" id="ss-count-time" name="countTime" checked><span>{t("Count the value of my extra time", "Contar el valor de mi tiempo extra")}</span></label>
<p class="ss-help">{t("Choose what an hour of your time is worth to you. This amount is separate from the money you spend.", "Tú eliges cuánto vale una hora de tu tiempo. Esta cantidad se calcula aparte de lo que pagas.")}</p>
<fieldset class="ss-time" data-ss-time-fields><legend class="ss-sr">{t("Extra time estimate", "Cálculo del tiempo extra")}</legend>
<div class="ss-pair">{field("minutes",t("Extra minutes for the stop", "Minutos extra por la parada"))}{field("hourly",t("Value per hour (USD)", "Valor por hora (MXN)"))}</div></fieldset></fieldset>
<p class="ss-help">{t("Enter decimals with a point or comma and omit thousands separators. Driving and time each round once to the nearest cent, with half a cent rounded up.", "Puedes usar punto o coma decimal. Escribe las cifras sin separador de miles. El traslado y el tiempo se redondean por separado al centavo más cercano. Medio centavo se redondea hacia arriba.")}</p>
<div class="ss-actions"><a class="button" href="#ss-result">{t("See my result", "Ver mi resultado")}</a><button data-ss-reset type="button">{t("Reset to the example", "Restablecer el ejemplo")}</button></div></form>
<section class="ss-example" id="worked-example" aria-labelledby="ss-example-title"><h3 id="ss-example-title">{t("A six-mile detour for groceries", "Un desvío de ocho kilómetros para el súper")}</h3>
<p>{t("The whole list costs $62 at your usual store. If you buy $34 there and spend $20 at the second store, the same groceries come to $54. That frees up $8 for the detour.", "Toda la lista cuesta $780 en tu tienda habitual. Si compras $430 ahí y gastas $260 en la otra tienda, los mismos productos suman $690. Te quedan $90 de margen para el desvío.")}</p>
<p>{t("Six extra miles at $0.50 per mile cost $3. Parking adds $1. You spend $58 altogether and keep $4 in cash. If the stop adds 15 minutes and you value an hour at $12, that time is worth $3. The split comes out $1 ahead.", "Ocho kilómetros extra a $3.50 por kilómetro cuestan $28. El estacionamiento cuesta $12 más. En total gastas $730 y ahorras $50. Si la parada te toma 15 minutos y valoras tu hora en $120, ese tiempo vale $30. Al contarlo, repartir la compra te ahorra $20.")}</p>
<noscript><p>{t("You can use these steps with your own prices. Enable JavaScript to edit the calculator.", "Puedes seguir estos pasos con tus precios. Activa JavaScript para editar la calculadora.")}</p></noscript></section></div></div>

<p class="ss-sr" role="status" data-ss-status aria-atomic="true"></p>
<script type="application/json" data-ss-config>{config}</script></section>
<nav class="ss-related" aria-label="{t("Related grocery tools", "Herramientas relacionadas para el súper")}">
{link("estimate","Estimate each grocery subtotal","Calcula el subtotal de cada compra")}{link("calculator","Compare whole-pack costs","Compara el costo de los paquetes completos")}{link("pricebook","Find dated prices in your grocery price book","Busca precios anteriores en tu historial del súper")}</nav>
<script type="module" src="/assets/second-store.mjs"></script></article>'''
