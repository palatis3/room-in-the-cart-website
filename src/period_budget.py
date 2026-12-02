"""Worked bilingual Household budget period, with one reservation transferred to a shop."""

from responsive_media import screen_sources
from routes import HOUSEHOLD_STOREFRONT_NOTE, local, route


def metadata(locale):
    return (
        local(locale, "A weekly grocery budget for two across several trips", "Presupuesto semanal del súper para dos personas"),
        local(locale, "Work through a $120 weekly grocery budget for two. Reserve money for Saturday, then see what changes when prices rise or a trip gets canceled.",
              "Reparte un presupuesto de ejemplo de 1,600 pesos para dos entre varias compras de la semana. Aparta dinero para el sábado y compara qué pasa si sube la cuenta."),
    )


def render(locale):
    def t(en, es):
        return local(locale, en, es)

    # Independent market examples in whole currency units, with all known charges included.
    limit, paid, upcoming, reserve, actual = (1600, 610, 350, 280, 305) if locale == "es-MX" else (120, 46, 24, 20, 22)
    currency = t("USD", "MXN")
    proof_url = f"/assets/screens/{locale}/period-planning-actions.webp"
    proof_size = t('width="800" height="831"', 'width="1138" height="1138"')

    def money(value):
        return f"{currency} {value:,}"

    left = limit - paid - upcoming - reserve
    updated = limit - paid - upcoming - actual
    released = limit - paid - upcoming
    full = money(limit)
    ledger = [
        (t("Monday · groceries paid", "Lunes · compra pagada"), paid),
        (t("Wednesday · planned grocery trip", "Miércoles · compra prevista"), upcoming),
        (t("Saturday · set aside for produce", "Sábado · apartado para fruta y verdura"), reserve),
    ]
    lines = "".join(f'<div><dt>{name}</dt><dd>{money(amount)}</dd></div>' for name, amount in ledger)
    cases = (
        ("as-planned", t("Keep Saturday’s money set aside", "Dejar el dinero apartado para el sábado"),
         t("Available for another planned purchase", "Disponible para otra compra prevista"), money(left),
         t(f"The Monday shop is paid. Wednesday’s expected total is {money(upcoming)} with all charges entered. Keep {money(reserve)} available for Saturday’s produce run.",
           f"La compra del lunes ya está pagada. Para el miércoles calculas {money(upcoming)} con todos los cargos incluidos. Aparta {money(reserve)} para comprar fruta y verdura el sábado."),
         f"{limit:,} − {paid:,} − {upcoming:,} − {reserve:,} = {left:,}"),
        ("apply", t("Assign the reservation to Saturday’s shop", "Aplicar el apartado a la compra del sábado"),
         t("Remaining at the updated price", "Disponible con el importe actualizado"), money(updated),
         t(f"Saturday’s estimated checkout is now {money(actual)}. When the period owner applies the reservation to that shop, the estimate replaces the separate hold. Saturday counts once, even before the charge posts.",
           f"La compra del sábado ahora se estima en {money(actual)}. Cuando quien creó el periodo aplica el apartado a esa compra, el importe estimado sustituye el apartado. La compra cuenta una sola vez aunque el cargo siga sin aplicarse."),
         f"{limit:,} − {paid:,} − {upcoming:,} − {actual:,} = {updated:,}"),
        ("release", t("Cancel the produce run", "Cancelar la vuelta por fruta y verdura"),
         t("Available after releasing the reservation", "Disponible después de liberar el apartado"), money(released),
         t(f"If you cancel Saturday and release the {money(reserve)}, only Monday and Wednesday count. You could use that room for a later purchase. Moving an expense to next week still leaves that expense ahead.",
           f"Si cancelas la compra del sábado y liberas los {money(reserve)}, solo cuentan el lunes y el miércoles. Ese dinero queda disponible para otra compra. Si la dejas para la próxima semana, todavía tendrás que pagarla."),
         f"{limit:,} − {paid:,} − {upcoming:,} = {released:,}"),
    )
    case_html = "".join(f'''<details id="{anchor}" name="budget-outcome"{' open' if i == 0 else ''}>
<summary>{question}</summary><div class="period-result"><div><span>{label}</span><strong>{answer}</strong></div>
<p>{why}</p><p class="period-equation"><span class="period-unit">{currency}</span> {formula}</p></div></details>'''
                        for i, (anchor, question, label, answer, why, formula) in enumerate(cases))
    if locale == "en-US":
        budget_method = '''<details class="period-method"><summary>How does $120 compare with a US food plan?</summary>
<p>The $120 is this household’s chosen limit. In October 2026, the USDA Thrifty Food Plan came to about $146 a week for one woman and one man aged 20–50 preparing all meals and snacks at home.</p>
<p>USDA lists $58.70 and $73.70 per week and adds 10% for a two-person household. Your household, local prices and meals out can change what you spend.</p>
<a href="https://www.fna.usda.gov/sites/default/files/resource-files/CostofFoodOct2026Thrifty.pdf#page=1">USDA food plan, October 2026 (PDF)</a></details>'''
    else:
        budget_method = '''<details class="period-method"><summary>¿De dónde salen los 1,600 pesos?</summary>
<p>Son el límite que eligieron dos personas para esta semana de ejemplo. Para probar con tus cifras, suma lo pagado, lo previsto y el dinero que apartaste para otra compra. Resta esa suma de tu presupuesto.</p>
<p>Si todavía falta un precio, conserva ese renglón pendiente. Podrás saber cuánto te queda cuando lo anotes.</p></details>'''

    return f'''<article class="period-guide wrap">
<nav class="period-crumb" aria-label="{t("Breadcrumb", "Ruta de navegación")}"><a href="{route('home', locale)}">{t("Home", "Inicio")}</a> / <a href="{route('features', locale)}">{t("iPhone features", "Funciones para iPhone")}</a> / {t("Grocery budget", "Presupuesto del súper")}</nav>
<header class="period-hero"><div><p class="period-label">{t("Household · Grocery spending", "Plan Hogar · Gasto del súper")}</p>
<h1>{t("How much of your weekly grocery budget is still free?", "¿Cuánto dinero te queda libre para el súper de la semana?")}</h1>
<p class="period-lead">{t("You have $120 for the week. After Monday’s $46 shop, Wednesday’s $24 estimate and $20 held for Saturday, $30 is free. See what changes if Saturday costs $22 or you skip the trip.", "De los $1,600 de la semana, ya gastaste $610 y calculas $350 para el miércoles. Tienes $280 apartados para el sábado y otros $360 todavía sin asignar. Si la compra del sábado sale en $305, quedan $335 libres.")}</p>
<a class="button" href="#budget-choices">{t("Change Saturday’s grocery plan", "Comparar las tres opciones del sábado")} ↓</a></div>
</header>

<section id="budget-choices" class="period-split" aria-labelledby="period-choices-title"><div class="period-cases"><h2 id="period-choices-title">{t("What happens on Saturday?", "¿Qué cambia el sábado?")}</h2>
{case_html}{budget_method}</div><div class="period-sheet"><p class="period-label">{t("Sample week for two", "Semana de ejemplo para dos")}</p><h2>{t("The week at a glance", "La semana en números")}</h2>
<p>{t("Grocery budget", "Presupuesto del súper")} <strong>{full}</strong></p>
<dl>{lines}</dl><div class="period-balance"><span>{t("Still unassigned this week", "Sin asignar esta semana")}</span><b>{money(left)}</b></div></div></section>
<section class="period-reading" id="partial-budget"><h2>{t("When can I trust the remaining amount?", "¿Cuándo puedo contar con el saldo disponible?")}</h2>
<div><h3>{t("A price is missing", "Falta un precio")}</h3>
<p>{t(f"Suppose Wednesday’s {money(upcoming)} covers only the priced items. With Saturday still reserved, {money(left)} is the most that could remain. The lower end stays unknown until the missing costs have an upper limit.",
      f"Supón que los {money(upcoming)} del miércoles solo cubren los productos con precio. Con el apartado del sábado, te quedarían como máximo {money(left)}. El mínimo seguirá sin conocerse mientras los costos pendientes no tengan un límite.")}</p></div>
<div><h3>{t("A refund is pending", "Hay un reembolso pendiente")}</h3>
<p>{t("Keep the original posted charge and the expected credit separate. A linked credit reduces the recorded net paid amount when it posts. A temporary payment hold has its own entry.",
      "Lleva por separado el cargo confirmado y el reembolso que esperas. Cuando el reembolso aparece en firme y lo vinculas al cargo, baja el importe neto pagado. Una retención temporal se registra por separado.")}</p></div>
<div><h3>{t("You can see only part of the week", "Solo puedes ver parte de la semana")}</h3>
<p>{t(f"If your access covers only the {money(paid)} receipt, the app can show the permitted subtotal. The full remaining budget is available only when you have the required access to all included shops.",
      f"Si tus permisos solo cubren el ticket de {money(paid)}, la app puede mostrarte ese subtotal. Para ver cuánto queda de todo el presupuesto, necesitas acceso a cada compra incluida.")}</p></div></section>

<section class="period-next"><div><h2>{t("Where this lives on iPhone", "Dónde encontrarlo en el iPhone")}</h2>
<p>{t("In connected History, an eligible adult planner with an active Household seat and the required financial permissions can review a period across shops. To edit a reservation, the period owner needs current shopper authority for every affected trip.",
      "En el Historial conectado, una persona adulta con un lugar activo de planificación en el plan Hogar y los permisos financieros correspondientes puede revisar varias compras del mismo periodo. Para cambiar un apartado, quien creó el periodo debe seguir a cargo de todas las compras afectadas.")}</p>
<p>{t(*HOUSEHOLD_STOREFRONT_NOTE)}</p>
<a class="text-link" href="{route('household', locale)}">{t("Check Household access and availability", "Consultar acceso y disponibilidad del plan Hogar")} →</a></div>
<figure class="period-proof"><figcaption><span>{t("iPhone · Connected History", "iPhone · Historial conectado")}</span>
<strong>{t("Give the week its own spending period.", "Elige qué días cubre el presupuesto.")}</strong></figcaption>
<a data-zoom href="{proof_url}"><img {screen_sources(locale, "period-planning-actions", "(max-width: 700px) min(78vw, 368px), 368px")} {proof_size} loading="lazy" decoding="async" alt="{t('The native History screen offers Refresh saved periods and Plan a new period, and describes planning access.', 'Historial del iPhone con las opciones «Actualizar períodos guardados» y «Planificar un período nuevo».')}"><span>{t("Enlarge the period controls", "Ampliar las opciones del periodo")} <span aria-hidden="true">↗</span></span></a>
<p>{t("With Household, choose “Plan a new period” to start. On Free, you can reopen your own saved plan while you still have access to its source records.", "Con el plan Hogar, toca «Planificar un período nuevo» para empezar. Con el plan gratuito puedes consultar un plan que guardaste mientras conserves acceso a todos sus registros.")}</p></figure>
<div class="period-try"><h2>{t("Planning just one trip?", "¿Vas a hacer una sola compra?")}</h2><p>{t("Enter your own groceries, prices and spending cap in the free browser estimator.", "Anota tus productos, precios y límite de gasto en la calculadora web gratuita.")}</p>
<a class="text-link" href="{route('estimate', locale)}">{t("Estimate my next grocery trip", "Calcula el gasto de tu próxima compra")} →</a></div></section></article>'''
