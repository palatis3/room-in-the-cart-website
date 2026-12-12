"""Worked bilingual Household budget period, with one reservation transferred to a shop."""

import kitchen_stories as stories
from responsive_media import screen_sources
from routes import guide_offer, local, route


def metadata(locale):
    return (
        local(locale, "A weekly grocery budget for two across several trips", "Presupuesto semanal del súper para dos personas"),
        local(locale, "Try a $120 weekly grocery budget for two. See what you have left if you keep Saturday’s $20 aside, expect to spend $22, or cancel the trip.",
              "Prueba un presupuesto semanal del súper de 1,600 pesos para dos. Ve cuánto queda si apartas 280 pesos para el sábado, calculas 305 o cancelas la compra."),
    )


def render(locale):
    def t(en, es):
        return local(locale, en, es)

    # Independent market examples in whole currency units, with all known charges included.
    limit, paid, upcoming, reserve, actual = (1600, 610, 350, 280, 305) if locale == "es-MX" else (120, 46, 24, 20, 22)
    currency = t("USD", "MXN")
    proof_url = f"/assets/screens/{locale}/period-planning-screen.jpg"
    proof_size = 'width="976" height="1120"'

    def money(value):
        return f"{currency} {value:,}"

    after_monday = limit - paid
    left = after_monday - upcoming - reserve
    updated = limit - paid - upcoming - actual
    released = limit - paid - upcoming
    larger_trip = t(55, 700)
    shortfall = larger_trip - released
    full = money(limit)
    ledger = [
        (t("Monday · groceries paid", "Lunes · compra pagada"), paid),
        (t("Left after Monday", "Disponible después del lunes"), after_monday),
        (t("Wednesday · planned grocery trip", "Miércoles · compra prevista"), upcoming),
    ]
    lines = "".join(f'<div><dt>{name}</dt><dd>{money(amount)}</dd></div>' for name, amount in ledger)
    cases = (
        ("as-planned", t("Keep Saturday’s money set aside", "Dejar el dinero apartado para el sábado"),
         t("Left for other groceries", "Queda para otras compras"), money(left),
         t(f"You paid for Monday’s groceries. You expect to spend ${upcoming} on Wednesday, including all charges. Keep ${reserve} for fruit and vegetables on Saturday.",
           f"La compra del lunes ya está pagada. Para el miércoles calculas {money(upcoming)} con todos los cargos incluidos. Aparta {money(reserve)} para comprar fruta y verdura el sábado."),
         f"{limit:,} − {paid:,} − {upcoming:,} − {reserve:,} = {left:,}"),
        ("apply", t("Use the money you set aside for Saturday", "Usar el dinero apartado para la compra del sábado"),
         t("Left at Saturday’s new price", "Queda con el nuevo total del sábado"), money(updated),
         t(f"The person who set up the week can make this change if they’re still the shopper in charge of every trip it affects. Use Saturday’s new estimate of ${actual} in place of the ${reserve} you set aside. That leaves ${updated} for other groceries. Saturday counts once, even before you pay.",
           f"Quien armó el presupuesto puede hacer el cambio si sigue a cargo de todas las compras que abarca. Para el sábado, cuenta los {actual} pesos que ahora calculas gastar en lugar de los {reserve} que apartaste. Quedan {updated} pesos para otras compras. El sábado cuenta una sola vez, aunque aún no lo hayas pagado."),
         f"{limit:,} − {paid:,} − {upcoming:,} − {actual:,} = {updated:,}"),
        ("release", t("Cancel the produce run", "Cancelar la vuelta por fruta y verdura"),
         t("Left if you cancel Saturday’s trip", "Queda si cancelas la compra del sábado"), money(released),
         t(f"If you cancel the trip, you can spend the ${reserve} on something else. Only Monday and Wednesday count this week. If you move the trip to next week, you’ll still need money for it then.",
           f"Si cancelas la compra del sábado y liberas los {money(reserve)}, solo cuentan el lunes y el miércoles. Ese dinero queda disponible para otra compra. Si la dejas para la próxima semana, todavía tendrás que pagarla."),
         f"{limit:,} − {paid:,} − {upcoming:,} = {released:,}"),
        ("over-budget", t(f"Raise Saturday’s estimate to {money(larger_trip)}", f"Subir la compra del sábado a {money(larger_trip)}"),
         t("Over the weekly budget", "Por encima del presupuesto semanal"), money(shortfall),
         t(f"After Monday and Wednesday, you can spend {money(released)}. Cut {money(shortfall)} from Saturday’s groceries to stay within the week’s limit.",
           f"Después del lunes y el miércoles quedan {money(released)}. Quita {money(shortfall)} de la compra del sábado para respetar el límite semanal."),
         f"{limit:,} − {paid:,} − {upcoming:,} − {larger_trip:,} = −{shortfall:,}"),
    )
    case_html = "".join(f'''<details id="{anchor}" data-language-detail name="budget-outcome"{' open' if i == 0 else ''}>
<summary>{question}</summary><div class="period-result"><div><span>{label}</span><strong>{answer}</strong></div>
<p>{why}</p><p class="period-equation"><span class="period-unit">{currency}</span> {formula}</p></div></details>'''
                        for i, (anchor, question, label, answer, why, formula) in enumerate(cases))
    ledger_states = (
        ("as-planned", t("Set aside for Saturday", "Apartado para el sábado"), reserve, left),
        ("apply", t("Saturday’s new estimate", "Nuevo total del sábado"), actual, updated),
        ("release", t("Saturday’s canceled trip", "Compra del sábado cancelada"), 0, released),
        ("over-budget", t("Saturday’s higher estimate", "Total más alto del sábado"), larger_trip, -shortfall),
    )
    ledger_outcomes = []
    for key, saturday_label, saturday_amount, balance in ledger_states:
        balance_label = t("Left for other groceries", "Disponible para otras compras") if balance >= 0 else t("Over the weekly budget", "Por encima del presupuesto semanal")
        ledger_outcomes.append(f'<div class="period-state state-{key}"><dl><div><dt>{saturday_label}</dt><dd>{money(saturday_amount)}</dd></div></dl><div class="period-balance"><span>{balance_label}</span><b>{money(abs(balance))}</b></div></div>')
    if locale == "en-US":
        budget_method = '''<details class="period-method" id="budget-for-two"><summary>How does $120 compare with a US food plan?</summary>
<p>The $120 is this household’s chosen limit. In October 2026, the USDA Thrifty Food Plan came to about $146 a week for one woman and one man aged 20–50 preparing all meals and snacks at home.</p>
<p>USDA lists $58.70 and $73.70 per week and adds 10% for a two-person household. Your household, local prices and meals out can change what you spend.</p>
<a href="https://www.fna.usda.gov/sites/default/files/resource-files/CostofFoodOct2026Thrifty.pdf#page=1">USDA food plan, October 2026 (PDF)</a></details>'''
    else:
        budget_method = '''<details class="period-method" id="budget-for-two"><summary>¿De dónde salen los 1,600 pesos?</summary>
<p>Son el límite que eligieron dos personas para esta semana de ejemplo. Para probar con tus cifras, suma lo pagado, lo previsto y el dinero que apartaste para otra compra. Resta esa suma de tu presupuesto.</p>
<p>Si todavía falta un precio, conserva ese renglón pendiente. Podrás saber cuánto te queda cuando lo anotes.</p></details>'''


    screen = f'''<figure class="ks-evidence period-proof">
<a data-zoom href="{proof_url}"><img {screen_sources(locale, "period-planning-actions", "(max-width: 832px) min(78vw, 488px), min(34vw, 452px)")} {proof_size} decoding="async"
alt="{t('History offers Refresh saved periods and Plan a new period, and describes planning access.', 'Historial del iPhone con las opciones «Actualizar períodos guardados» y «Planificar un período nuevo».')}">
<span>{t("Enlarge screen", "Ampliar captura")} <span aria-hidden="true">↗</span></span></a>
<figcaption>{t("In History, open “Period budgets.” Tap “Plan a new period” to set dates for the week.", "En Historial, abre «Presupuestos por período». Toca «Planificar un período nuevo» para elegir las fechas de la semana.")}</figcaption></figure>'''
    actions = f"""<div class="period-actions"><a class="button" href="#budget-choices">{t("Try the Saturday shop", "Probar la compra del sábado")} ↓</a>
<a class="text-link" href="{route("estimate", locale)}">{t("Estimate one trip here", "Calcular una sola compra aquí")} →</a></div>"""
    opening = stories.intro(locale, "period",
        t("What’s left for this week’s groceries?", "¿Cuánto queda para el súper esta semana?"),
        t(f"Your limit is {full}. You spent {money(paid)} on Monday and expect to spend {money(upcoming)} on Wednesday. What if Saturday’s groceries cost more than the {money(reserve)} you set aside?",
          f"Tu límite es de {full}. Gastaste {money(paid)} el lunes y calculas {money(upcoming)} para el miércoles. ¿Qué pasa si el sábado gastas más de los {money(reserve)} que apartaste?"),
        actions, screen, access="exercise")
    return f'''<article class="period-guide wrap">
{opening}

<section id="budget-choices" class="period-split" aria-labelledby="period-choices-title">{guide_offer(locale, "On iPhone, starting a shared budget for several trips uses Household.", "En iPhone, crear un presupuesto compartido para varias compras requiere el plan Hogar.")}
<div class="period-sheet"><h2>{t("The week at a glance", "La semana en números")}</h2>
<p class="period-before"><span>{t("Left after Monday and Wednesday", "Después del lunes y miércoles")}</span> <strong>{money(released)}</strong></p>
{"".join(ledger_outcomes)}
<nav class="period-jumps" aria-label="{t('Try another Saturday total', 'Probar otro total del sábado')}">
<a href="#over-budget">{t(f"What if I spend {money(larger_trip)}?", f"¿Y si gasto {money(larger_trip)}?")}</a>
<a href="#release">{t("What if I skip the trip?", "¿Y si no voy al súper?")}</a></nav>
<h3>{t("Earlier in the week", "Al inicio de la semana")}</h3>
<p>{t("Grocery budget", "Presupuesto del súper")} <strong>{full}</strong></p><dl>{lines}</dl></div>
<div class="period-cases"><h2 id="period-choices-title">{t("What happens on Saturday?", "¿Qué cambia el sábado?")}</h2>
{case_html}{budget_method}</div></section>
<section class="period-reading" id="partial-budget"><h2>{t("When is the balance still an estimate?", "¿Cuándo falta confirmar cuánto queda?")}</h2>
<div class="guide-check guide-money"><h3>{t("A price is missing", "Falta un precio")}</h3>
<p class="period-assumption">{t(f"Separate example · Back to the original {money(reserve)} for Saturday.", f"Otro ejemplo · Volvemos a los {money(reserve)} del plan original para el sábado.")}</p>
<p>{t(f"What if Wednesday’s ${upcoming} covers only the items with prices? With Saturday’s money set aside, you have at most ${left} left. Check the missing prices before spending that balance.",
      f"¿Y si los {upcoming} pesos del miércoles solo cubren los productos con precio? Si guardas el dinero del sábado, te quedan como máximo {left} pesos. Para saber cuánto puedes gastar con confianza, calcula cuánto podrían costar como máximo los productos pendientes.")}</p></div>
<div class="guide-check guide-money"><h3>{t("A refund is pending", "Hay un reembolso pendiente")}</h3>
<p>{t("Keep the charge until the refund arrives. Link the refund to that charge so the total goes down once. If your bank shows a temporary hold, list it separately. Check the final charge against what you paid.",
      "Conserva el cargo hasta que llegue el reembolso. Vincúlalos para que el dinero devuelto se descuente una sola vez. Si tu banco muestra una retención temporal, anótala aparte. Revisa el cobro final para saber cuánto pagaste.")}</p></div>
<div class="guide-check guide-access"><h3>{t("You can see only part of the week", "Solo puedes ver parte de la semana")}</h3>
<p>{t(f"If you can see only Monday’s ${paid} receipt, the app can show you that amount. To see what’s left for the whole week, you need permission to see the costs of every trip in the plan.",
      f"Si tus permisos solo cubren el ticket de {money(paid)}, la app puede mostrarte ese subtotal. Para ver cuánto queda de todo el presupuesto, necesitas acceso a cada compra incluida.")}</p></div></section>

<section class="period-next" id="plan-week"><div><h2>{t("How to plan a week on iPhone", "Dónde encontrarlo en el iPhone")}</h2>
<p>{t("Connect to the internet and open History. Pick the first and last days of your budget. Only the person who started the week can move money between trips they still manage.",
      "Conéctate a internet y abre Historial. Elige el primer y el último día del presupuesto. Solo quien armó el presupuesto puede mover dinero entre las compras que aún tiene a su cargo.")}</p>
<a class="text-link" href="{route('household', locale)}">{t("Check Household access and availability", "Consultar acceso y disponibilidad del plan Hogar")} →</a></div>
<dl class="guide-facts guide-access">
<div><dt>{t("Start a new week", "Crear una semana")}</dt><dd>{t("With Household, choose “Plan a new period.” You need an active adult planner seat and permission to see each trip’s costs.", "Con Hogar, elige «Planificar un período nuevo». Debes ser mayor de edad, tener un lugar activo para planear y contar con permiso para ver los gastos de cada compra.")}</dd></div>
<div><dt>{t("Open a saved plan", "Abrir un presupuesto")}</dt><dd>{t("On Free, you can reopen a plan you saved as long as you can still view the purchases and other records it uses.", "Con el plan gratuito puedes volver a abrir un presupuesto que guardaste mientras tengas permiso para ver las compras y los demás registros que incluye.")}</dd></div>
</dl>
<div class="period-try"><h2>{t("Planning just one trip?", "¿Vas a hacer una sola compra?")}</h2><p>{t("Enter your own groceries, prices and spending cap in the free browser estimator.", "Anota tus productos, precios y límite de gasto en la calculadora web gratuita.")}</p>
<a class="text-link" href="{route('estimate', locale)}">{t("Estimate my next grocery trip", "Calcula el gasto de tu próxima compra")} →</a></div></section>
{stories.guide_end(locale, "period")}
</article>'''
