"""Compare one grocery stop with a split purchase and an extra round trip."""
import kitchen_stories as stories
import json

from routes import local, route


EXAMPLES = {
    "en-US": dict(currency="USD", one="62.00", split="54.00", distance="6", rate="0.50",
                  fees="1.00", minutes="15", hourly="12.00",
                  oneStop="62.00", twoStops="58.00", grocery="8.00", travel="4.00", cash="4.00", time="3.00", available="", net="1.00", allowance="7.00"),
    "es-MX": dict(currency="MXN", one="780.00", split="690.00", distance="8", rate="3.50",
                  fees="12.00", minutes="15", hourly="120.00",
                  oneStop="780.00", twoStops="730.00", grocery="90.00", travel="40.00", cash="50.00", time="30.00", available="", net="20.00", allowance="78.00"),
}


def metadata(locale):
    return (
        local(locale, "Is a second grocery stop worth it? Calculator",
              "¿Conviene ir a otra tienda? Calculadora"),
        local(locale, "Would a second grocery store save you money? Compare the same list at one store and at two. Add extra miles, parking and fees. You can count your time too.",
              "¿Conviene ir a otra tienda? Compara lo que pagarías por la misma lista en una tienda o en dos. Cuenta también el traslado, las casetas y el estacionamiento."),
    )


def render(locale):
    def t(en, es):
        return local(locale, en, es)

    e = EXAMPLES[locale]
    currency = e["currency"]
    copy = {
        "timeMath": t("{minutes} min at {hourly}/hour ≈ {cost}", "{minutes} min a {hourly} por hora ≈ {cost}"),
        "cashSave": t("The second stop saves {value} in cash.", "La segunda parada te ahorra {value} en gastos."),
        "cashLoss": t("One stop costs {value} less in cash.", "Una sola parada te cuesta {value} menos en gastos."),
        "cashTie": t("Both routes cost the same in cash.", "Las dos opciones cuestan lo mismo en gastos."),
        "adjustedSave": t("With your time included, two stops save {value}.", "Si cuentas tu tiempo, comprar en dos tiendas te ahorra {value}."),
        "adjustedLoss": t("Counting your extra time, one stop comes out {value} ahead.", "Al contar tu tiempo extra, ahorras {value} si haces una sola parada."),
        "adjustedTie": t("Counting your extra time, the two options break even.", "Al contar tu tiempo extra, las dos opciones quedan a la par."),
        "start": t("Compare my totals", "Comparar mis totales"),
        "sampleWithWindow": t("Sample costs · Your time limit", "Gastos de ejemplo · Tu tiempo disponible"),
        "myResult": t("Your comparison", "Tu comparación"),
        "example": t("Two-store example", "Ejemplo con dos tiendas"),
        "pendingTitle": t("The cash difference is still unknown.", "Todavía falta calcular la diferencia de gastos."),
        "incomplete": t("Check that each total covers the whole list. Use the same amounts for both options.",
                        "Completa los precios de cada opción. Usa las mismas cantidades en los dos totales."),
        "pending": t("Check the grocery totals and the detour costs. Enter 0 for a known zero.", "Revisa los totales del súper y los datos del desvío. Escribe 0 cuando sepas que el costo o la distancia es cero."),
        "cashOnly": t("Turn on the hourly value to see what the extra minutes are worth.", "Activa el valor por hora si quieres calcular cuánto vale ese tiempo."),
        "timePending": t("Your cash comparison is ready. Enter the extra minutes and an hourly value to include time.", "Ya puedes comparar los gastos. Para incluir el tiempo, anota los minutos extra y un valor por hora."),
        "windowPending": t("Enter your available minutes and the extra minutes for the stop to check whether it fits.", "Anota cuántos minutos tienes y cuántos te tomará la parada para ver si te da tiempo."),
        "windowShort": t("You need {gap} min more than you have for this stop.", "Te faltan {gap} min para hacer esta parada."),
        "windowSpare": t("The stop fits with {gap} min to spare.", "Sí te da tiempo para la parada. Te sobran {gap} min."),
        "windowExact": t("The stop uses all your available time.", "La parada ocupa todo el tiempo que tienes."),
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
        return f'<a class="text-link" href="{route(key, locale)}">{t(en, es)}&nbsp;<span aria-hidden="true">→</span></a>'

    initial_heading = copy["cashSave"].format(value=amount("cash"))
    initial_note = copy["adjustedSave"].format(value=amount("net"))
    time_math = copy["timeMath"].format(minutes=e["minutes"], hourly=amount("hourly"), cost=amount("time")).replace("≈", "=")

    action = f'<a class="text-link" data-ss-start href="#worked-example"><span>{t("See the two-store example", "Ver el ejemplo de las dos tiendas")}</span> <span aria-hidden="true">↓</span></a>'
    opening = stories.tool_intro(locale,
        t("Is a second grocery stop worth it?", "¿Conviene ir a otra tienda?"),
        t("Price the same list at one store and at two. Add the extra drive and fees to see which trip costs less.",
          "Compara el costo de la misma lista en una tienda y en dos. Suma la vuelta extra y las casetas para ver qué opción cuesta menos."),
        action, css_class="ss-hero")
    return f'''<article class="ss-page wrap">
<nav class="ss-crumb" aria-label="{t("Breadcrumb", "Ruta de navegación")}"><a href="{route("features", locale)}">{t("iPhone features", "Funciones para iPhone")}</a> <span aria-hidden="true">/</span> {t("Two-store comparison", "Comparación de dos tiendas")}</nav>
{opening}
<section id="second-store-calculator" aria-labelledby="ss-calc-title"><div class="ss-topline"><h2 id="ss-calc-title">{t("Grocery totals", "Totales del súper")}</h2>
<span>{t("USD · Miles", "MXN · Kilómetros")}</span></div>
<form class="ss-layout" id="ss-inputs" tabindex="-1" autocomplete="off" novalidate aria-label="{t("Compare your two trips", "Compara tus dos recorridos")}">
<fieldset class="ss-baskets" data-ss-edit hidden><legend class="ss-sr">{t("Grocery totals", "Totales del súper")}</legend>
<p class="ss-help" data-ss-estimate hidden>{t("We filled in the one-store price from your estimate. Enter the combined price for the same list at both stores, then add the cost of the detour.", "Tomamos el precio en una tienda de tu cálculo. Anota cuánto costaría la misma lista repartida entre las dos tiendas y suma el costo del desvío.")}</p>
<div class="ss-pair">{field("one", t("Whole list at one store (USD)", "Toda la lista en una tienda (MXN)"))}
{field("split", t("Combined grocery total at both stores (USD)", "Total de la compra en las dos tiendas juntas (MXN)"))}</div>
<label class="ss-check"><input type="checkbox" id="ss-complete" name="complete" checked><span>{t("I priced the same items and quantities in both totals.", "Coticé los mismos productos y cantidades en ambos totales.")}</span></label>
</fieldset>
<section class="ss-result" id="ss-result" aria-labelledby="ss-outcome" tabindex="-1"><div class="ss-basket-heading"><p class="ss-label" data-ss-origin>{copy["example"]}</p>
<span class="savings-basket" aria-hidden="true" data-saves="true"></span></div>
<h3 id="ss-outcome" data-ss-heading>{initial_heading}</h3>
<p class="ss-time-math" data-ss-time-math>{time_math}</p>
<p class="ss-verdict-note" data-ss-note>{initial_note}</p><p class="ss-window-result" data-ss-window-result hidden></p>
<a class="ss-time-jump" data-ss-edit hidden href="#ss-count-time">{t("Choose how to count my time", "Elegir cómo contar mi tiempo")}&nbsp;↓</a></section>
<div class="ss-entry" data-ss-edit hidden>
<fieldset><legend>{t("Add the detour", "Agrega el desvío")}</legend>
{field("distance", t("Extra round-trip distance (miles)", "Distancia extra de ida y vuelta (km)"), t("Include the return trip.", "Incluye el regreso."))}
<div class="ss-pair">{field("rate",t("Your driving cost per mile (USD)", "Tu costo por kilómetro (MXN)"),t("For example, $3 per gallon ÷ 30 mpg = $0.10 per mile.", "Por ejemplo, $24 por litro ÷ 12 km por litro = $2 por km."))}
{field("fees",t("Extra tolls, parking or fees (USD)", "Casetas, estacionamiento o cargos extra (MXN)"))}</div>
</fieldset>
<fieldset><legend>{t("Time for the extra stop", "Tiempo para la segunda parada")}</legend>
<label class="ss-check"><input type="checkbox" id="ss-check-window" name="checkWindow" aria-controls="ss-window-input"><span>{t("Check whether the stop fits my time limit", "Ver si me da tiempo de hacer la parada")}</span></label>
<div class="ss-pair">
<div id="ss-window-input" hidden>{field("available",t("Minutes I can spare", "Minutos que tengo disponibles"))}</div>
<div data-ss-extra-minutes>{field("minutes",t("Extra minutes for the stop", "Minutos extra por la parada"),t("Include the detour, shopping and checkout.", "Cuenta el desvío, la compra y la fila en caja."))}</div>
</div>
<p class="ss-window-result" data-ss-window-inline hidden></p>
<label class="ss-check"><input type="checkbox" id="ss-count-time" name="countTime" checked><span>{t("Count the value of my extra time", "Contar el valor de mi tiempo extra")}</span></label>
<div data-ss-time-fields>{field("hourly",t("Value per hour (USD)", "Valor por hora (MXN)"),t("Choose what an hour of your time is worth to you.", "Tú eliges cuánto vale una hora de tu tiempo."))}</div></fieldset>
<div class="ss-actions"><a class="button" href="#ss-result">{t("View comparison", "Ver comparación")}</a><button data-ss-reset type="button">{t("Reset to the example", "Restablecer el ejemplo")}</button></div></div>
<section class="ss-breakdown" aria-labelledby="ss-breakdown-heading"><h3 id="ss-breakdown-heading">{t("How the totals add up", "Cómo se calcula la diferencia")}</h3>
<dl class="ss-route-totals">
{result("oneStop", t("One stop", "Una parada"))}
{result("twoStops", t("Two stops, including the detour", "Dos paradas, con el desvío"))}</dl>
<dl class="ss-ledger">
{result("grocery", t("Grocery difference before travel", "Diferencia en el súper antes del traslado"))}
{result("travel", t("Extra driving and fees", "Traslado y cargos extra"))}
{result("cash", t("Cash difference", "Diferencia en gastos"))}
{result("time", t("Value of extra time", "Valor del tiempo extra"))}
{result("net", t("Difference including time", "Diferencia al contar el tiempo"))}</dl>
<div class="ss-allowance"><p>{t("Most you can spend on extra driving", "Lo máximo que puedes gastar en el recorrido extra")}</p><strong data-ss-result="allowance">{amount("allowance")}</strong>
<small>{t("Subtract parking and other fees from the grocery savings. If the extra drive costs more than what’s left, one stop costs less.", "Resta el estacionamiento y otros cargos del ahorro en el súper. Si manejar cuesta más de lo que queda, conviene una sola parada.")}</small></div>
<p class="ss-help">{t("Include tax the same way in both totals. Driving and time each round to the nearest cent.", "Cuenta los impuestos igual en ambos totales. El traslado y el tiempo se redondean por separado al centavo más cercano.")}</p></section></form>


<section class="ss-example" id="worked-example" aria-labelledby="ss-example-title"><h3 id="ss-example-title">{t("A six-mile detour for groceries", "Un desvío de ocho kilómetros para el súper")}</h3>
<ol class="ss-example-steps">
<li><strong>{t("Groceries.", "Compra.")}</strong> {t("The list costs $62 at one store. Split it between the two stores ($34 + $20) and it costs $54. You save $8 on groceries.", "La lista cuesta $780 en una tienda. Si compras $430 en una y $260 en la otra, gastas $690. Ahorras $90 en el súper.")}</li>
<li><strong>{t("Travel.", "Traslado.")}</strong> {t("Six extra miles at $0.50 a mile cost $3. Add $1 for parking. The two-stop trip costs $58, so you save $4.", "Ocho kilómetros extra a $3.50 por kilómetro cuestan $28. Suma $12 de estacionamiento. En total pagas $730 y ahorras $50.")}</li>
<li><strong>{t("Time.", "Tiempo.")}</strong> {t("At $12 an hour, 15 extra minutes are worth $3. Count that time and two stops save $1.", "Si tu hora vale $120, los 15 minutos extra valen $30. Al contar ese tiempo, comprar en dos tiendas te ahorra $20.")}</li></ol>
<p>{t("If you have 10 minutes to spare, a 15-minute stop would run 5 minutes over.", "Si tienes 10 minutos disponibles y la parada te toma 15, te faltan 5 minutos.")} <a href="{route("pickup", locale)}#backup-dinner">{t("See the dinner-by-six example", "Ver el ejemplo de la cena a las seis")}</a></p>
<p data-ss-fallback>{t("Use these steps with your own prices. Enable JavaScript to edit the comparison here.", "Puedes seguir los pasos con tus precios. Activa JavaScript para editar aquí la comparación.")}</p></section>

<p class="ss-sr" role="status" data-ss-status aria-atomic="true"></p>
<script type="application/json" data-ss-config>{config}</script></section>
<nav class="ss-related" aria-label="{t("Related grocery tools", "Herramientas relacionadas para el súper")}">
{link("estimate","Estimate the total at each store","Calcula el total de la compra en cada tienda")}{link("calculator","Compare whole-pack costs","Compara el costo de los paquetes completos")}{link("pricebook","Find dated prices in your grocery price book","Busca precios anteriores en tu historial del súper")}</nav>
<script type="module" src="/assets/second-store.mjs"></script></article>'''
