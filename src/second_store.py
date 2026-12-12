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
        local(locale, "Compare one grocery stop with two. Subtract the extra drive, tolls and parking from the savings, then decide whether to count your time too.",
              "Compara el costo de comprar en una o dos tiendas. Resta gasolina, casetas y estacionamiento del ahorro. Tú decides si también cuentas tu tiempo."),
    )


def render(locale):
    def t(en, es):
        return local(locale, en, es)

    e = EXAMPLES[locale]
    currency = e["currency"]
    copy = {
        "timeMath": t("{minutes} min at {hourly}/hour ≈ {cost}", "{minutes} min a {hourly} por hora ≈ {cost}"),
        "cashSave": t("Two stops save {value} in cash.", "Dos paradas te ahorran {value} en gastos."),
        "cashLoss": t("One stop saves {value} in cash.", "Una sola parada te ahorra {value} en gastos."),
        "cashTie": t("Both routes cost the same in cash.", "Las dos opciones cuestan lo mismo en gastos."),
        "adjustedSave": t("Including time, two stops save {value}.", "Si cuentas tu tiempo, dos paradas te ahorran {value}."),
        "adjustedLoss": t("Including time, one stop saves {value}.", "Si cuentas tu tiempo, una parada te ahorra {value}."),
        "adjustedTie": t("Counting your extra time, the two options break even.", "Al contar tu tiempo extra, las dos opciones quedan a la par."),
        "start": t("Use my prices", "Usar mis precios"),
        "mixedExample": t("Still using sample costs", "Aún hay gastos de ejemplo"),
        "feesMissing": t("Include tolls and parking, or enter 0 for no fees.", "Anota las casetas y el estacionamiento, o escribe 0 si no pagas cargos."),
        "sampleWithWindow": t("Sample costs · Your time limit", "Gastos de ejemplo · Tu tiempo disponible"),
        "myResult": t("Your comparison", "Tu comparación"),
        "example": t("Two-store example", "Ejemplo con dos tiendas"),
        "pendingTitle": t("The cash difference is still unknown.", "Todavía falta calcular la diferencia de gastos."),
        "incomplete": t("Check the box if both trips cover your whole list.",
                        "Marca la casilla si las dos opciones cubren toda tu lista."),
        "chooseTotals": t("Choose where you’d buy these groceries first.", "Primero elige dónde comprarías los productos."),
        "enterTotals": t("Enter a grocery total for each trip.", "Anota el total del súper para cada opción."),
        "confirm": t("Confirm what each trip covers", "Confirma qué incluye cada opción"),
        "drive": t("{distance} miles × {rate} per mile + {fees} in fees", "{distance} km × {rate} por km + {fees} de cargos"),
        "extra": t("Extra food", "Sobrante"),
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

    initial_heading = copy["adjustedSave"].format(value=amount("net"))
    initial_note = copy["cashSave"].format(value=amount("cash"))
    time_math = copy["timeMath"].format(minutes=e["minutes"], hourly=amount("hourly"), cost=amount("time")).replace("≈", "=")

    action = f'<span class="ss-loading" role="status">{t("Opening the calculator…", "Abriendo la calculadora…")}</span><a class="text-link" data-ss-start href="#worked-example"><span>{t("See the two-store example", "Ver el ejemplo de las dos tiendas")}</span> <span aria-hidden="true">↓</span></a>'
    opening = stories.tool_intro(locale,
        t("Is a second grocery stop worth it?", "¿Conviene ir a otra tienda?"),
        t("Price the same list at one store and at two. Count the extra drive and fees.",
          "Compara el costo de la misma lista en una tienda y en dos. Suma la vuelta extra y las casetas para ver qué opción cuesta menos."),
        action, css_class="ss-hero", tool_key="secondstore")
    return f'''<article class="ss-page wrap">
{opening}
<section id="second-store-calculator" aria-labelledby="ss-calc-title"><div class="ss-topline"><h2 id="ss-calc-title">{t("Grocery totals", "Totales del súper")}</h2>
<span><span data-ss-example>{t("Example", "Ejemplo")} · </span>{t("USD · Miles", "MXN · Kilómetros")}</span>
<button type="button" data-ss-own hidden>{copy["start"]}</button></div>
<form class="ss-layout" id="ss-inputs" tabindex="-1" autocomplete="off" novalidate aria-label="{t("Compare your two trips", "Compara tus dos recorridos")}">
<fieldset class="ss-baskets" data-ss-edit hidden><legend class="ss-sr">{t("Grocery totals", "Totales del súper")}</legend>
<p class="ss-from-packs" data-ss-no-packs hidden>{t("The pack prices didn’t carry over. Enter your totals below.", "No se pudieron pasar los precios. Anota tus totales abajo.")}</p>
<fieldset class="ss-transfer" id="compare-packs" data-ss-packs hidden>
<legend>{t("Which pack is at your usual store?", "¿Qué paquete hay en tu tienda habitual?")}</legend>
<label><input type="radio" name="localPack" value="0" id="ss-pack-a">{t("Only A", "Solo A")} <strong data-ss-price></strong></label>
<label><input type="radio" name="localPack" value="1">{t("Only B", "Solo B")} <strong data-ss-price></strong></label>
<p class="ss-from-packs">{t("Before travel, the mix at two stores costs", "Antes del traslado, la combinación de dos tiendas cuesta")} <strong data-ss-mix></strong>.</p>
<p class="ss-from-packs" data-ss-extra hidden></p>
</fieldset>
<fieldset class="ss-transfer" data-ss-estimate hidden>
<legend>{t("Does your estimate cover one store or both?", "¿Tu cálculo es de una tienda o de las dos?")} <strong data-ss-amount></strong></legend>
<label><input type="radio" name="estimateStores" value="one">{t("One store", "Una tienda")}</label>
<label><input type="radio" name="estimateStores" value="split">{t("Both stores", "Las dos tiendas")}</label>
</fieldset>
<div class="ss-pair">{field("one", t("One store (USD)", "Una tienda (MXN)"))}
{field("split", t("Both stores combined (USD)", "Las dos juntas (MXN)"))}</div>
<a class="ss-pack-prices" href="{route('calculator', locale)}#pack-heading">{t("Compare pack prices", "Comparar precios por paquete")} <span aria-hidden="true">→</span></a>
<label class="ss-check"><input type="checkbox" id="ss-complete" name="complete" checked><span>{t("Both trips cover every item and amount on my list.", "Las dos opciones cubren todos los productos y cantidades de mi lista.")} <span data-ss-rounding hidden>{t("A larger pack can leave extra food.", "Si el paquete es más grande, puede sobrar comida.")}</span></span></label>
<p id="ss-confirm-note" class="ss-error" hidden>{copy["incomplete"]}</p>
<p class="ss-temporary">{t("Edits here reset when you reload the page.", "Al recargar la página, se borran tus cambios.")}</p>
</fieldset>
<section class="ss-result" id="ss-result" aria-labelledby="ss-outcome" tabindex="-1"><div class="ss-basket-heading"><p class="ss-label" data-ss-origin>{copy["example"]}</p>
<span class="savings-basket" aria-hidden="true" data-saves="true"></span></div>
<h3 id="ss-outcome" data-ss-heading>{initial_heading}</h3>
<p class="ss-time-math" data-ss-time-math>{time_math}</p>
<p class="ss-verdict-note" data-ss-note>{initial_note}</p>
<p class="ss-trip-math" data-ss-trip-math>{copy["drive"].format(distance=e["distance"], rate=amount("rate"), fees=amount("fees"))}</p><p class="ss-window-result" data-ss-window-result hidden></p>
<a class="ss-fee-jump" data-ss-pack-link hidden href="#ss-pack-a">{t("Choose the pack at your store", "Elige el paquete de tu tienda")} ↑</a>
<a class="ss-fee-jump" data-ss-check-link hidden href="#ss-complete">{copy["confirm"]} ↑</a>
<a class="ss-fee-jump" data-ss-fees-link hidden href="#ss-fees">{t("Enter fees", "Anotar cargos")} ↓</a>
<a class="ss-time-jump" data-ss-edit hidden href="#ss-count-time">{t("Adjust my time", "Ajustar mi tiempo")}&nbsp;↓</a></section>
<div class="ss-entry" data-ss-edit hidden>
<fieldset><legend>{t("Add the detour", "Agrega el desvío")}</legend>
{field("distance", t("Extra miles, round trip", "Kilómetros extra de ida y vuelta (km)"))}
<div class="ss-pair">{field("rate",t("Driving cost per mile (USD)", "Tu costo por kilómetro (MXN)"),t("For example, $3 per gallon ÷ 30 mpg = $0.10 per mile.", "Por ejemplo, $24 por litro ÷ 12 km por litro = $2 por km."))}
{field("fees",t("Tolls, parking and fees (USD)", "Casetas, estacionamiento y cargos (MXN)"),t("No fees? Enter 0.", "Si no hay cargos, escribe 0."))}</div>
<p class="ss-decision" data-ss-decision hidden></p>
</fieldset>
<fieldset><legend>{t("Time for the extra stop", "Tiempo para la segunda parada")}</legend>
<label class="ss-check"><input type="checkbox" id="ss-check-window" name="checkWindow" aria-controls="ss-window-input"><span>{t("Check if I have time for this stop", "Ver si me da tiempo de hacer la parada")}</span></label>
<div class="ss-pair">
<div id="ss-window-input" hidden>{field("available",t("Minutes I can spare", "Minutos que tengo disponibles"))}</div>
<div data-ss-extra-minutes>{field("minutes",t("Extra minutes", "Minutos extra"),t("Include the detour, shopping and checkout.", "Cuenta el desvío, la compra y la fila en caja."))}</div>
</div>
<p class="ss-window-result" data-ss-window-inline hidden></p>
<label class="ss-check"><input type="checkbox" id="ss-count-time" name="countTime" checked><span>{t("Include the value of my time", "Contar el valor de mi tiempo extra")}</span></label>
<div data-ss-time-fields>{field("hourly",t("Value per hour (USD)", "Valor por hora (MXN)"),t("Choose what an hour of your time is worth to you.", "Tú eliges cuánto vale una hora de tu tiempo."))}</div></fieldset>
<div class="ss-actions"><a class="button" href="#ss-result">{t("View comparison", "Ver comparación")}</a><button data-ss-reset type="button">{t("Reset to the example", "Restablecer el ejemplo")}</button></div></div>
<section class="ss-breakdown" aria-labelledby="ss-breakdown-heading"><h3 id="ss-breakdown-heading">{t("How the totals add up", "Cómo se calcula la diferencia")}</h3>
<dl class="ss-route-totals">
{result("oneStop", t("One stop", "Una parada"))}
{result("twoStops", t("Two stops, including the detour", "Dos paradas, con el desvío"))}</dl>
<p class="ss-with-time" data-ss-adjusted-total hidden></p>
<dl class="ss-ledger">
{result("grocery", t("Grocery difference before travel", "Diferencia en el súper antes del traslado"))}
{result("travel", t("Extra driving and fees", "Traslado y cargos extra"))}
{result("cash", t("Cash difference", "Diferencia en gastos"))}
{result("time", t("Value of extra time", "Valor del tiempo extra"))}
{result("net", t("Difference including time", "Diferencia al contar el tiempo"))}</dl>
<div class="ss-allowance"><p>{t("Driving cost to break even", "Límite de gasto en el recorrido extra")}</p><strong data-ss-result="allowance">{amount("allowance")}</strong>
<small>{t("This is what’s left of your grocery savings after fees. If the extra drive costs more, one stop costs less in cash.", "Es el ahorro en el súper después de pagar los cargos extra. Si el traslado cuesta más, gastas menos con una parada.")}</small></div>
<p class="ss-help">{t("Include tax the same way in both totals. Driving and time each round to the nearest cent.", "Cuenta los impuestos igual en ambos totales. El traslado y el tiempo se redondean por separado al centavo más cercano.")}</p></section></form>


<section class="ss-example" id="worked-example" aria-labelledby="ss-example-title"><h3 id="ss-example-title">{t("A six-mile detour for groceries", "Un desvío de ocho kilómetros para el súper")}</h3>
<ol class="ss-example-steps">
<li><strong>{t("Save $8 on groceries", "Ahorras $90 en el súper")}</strong> {t("One store charges $62. Split the list between two stores and pay $34 + $20, or $54.", "En una tienda pagas $780. Si divides la lista, pagas $430 en una y $260 en la otra. Son $690 en total.")}</li>
<li><strong>{t("$4 left after driving", "Te quedan $50 de ahorro")}</strong> {t("Six extra miles at $0.50 per mile cost $3. Add $1 for parking and the trip comes to $58.", "Ocho kilómetros extra a $3.50 por kilómetro cuestan $28. Con $12 de estacionamiento, pagas $730 en total.")}</li>
<li><strong>{t("$1 ahead including time", "Ahorras $20 al contar tu tiempo")}</strong> {t("At $12 an hour, 15 extra minutes are worth $3. That leaves $1 of the original $8 savings.", "Si tu hora vale $120, los 15 minutos extra valen $30. De los $90 de ahorro inicial, te quedan $20.")}</li></ol>
<p>{t("If you have 10 minutes to spare, a 15-minute stop would run 5 minutes over.", "Si tienes 10 minutos disponibles y la parada te toma 15, te faltan 5 minutos.")} <a href="{route("pickup", locale)}#backup-dinner">{t("See the dinner-by-six example", "Ver el ejemplo de la cena a las seis")}</a></p>
<p data-ss-fallback>{t("Use these steps with your own prices. Enable JavaScript to edit the comparison here.", "Puedes seguir los pasos con tus precios. Activa JavaScript para editar aquí la comparación.")}</p></section>

<p class="ss-sr" role="status" data-ss-status aria-atomic="true"></p>
<script type="application/json" data-ss-config>{config}</script></section>
<nav class="ss-related" aria-label="{t("Related grocery tools", "Herramientas relacionadas para el súper")}">
{link("estimate","Estimate the total at each store","Calcula el total de la compra en cada tienda")}{link("calculator","Compare whole-pack costs","Compara el costo de los paquetes completos")}{link("pricebook","Find dated prices in your grocery price book","Busca precios anteriores en tu historial del súper")}</nav>
<script type="module" src="/assets/second-store.mjs"></script></article>'''
