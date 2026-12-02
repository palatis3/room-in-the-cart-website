"""A seven-day Household plan with two cooking sessions and a measured yield."""
from routes import HOUSEHOLD_STOREFRONT_NOTE, local, route


def metadata(locale):
    return (
        local(locale, "Cook once, eat twice: a weekly batch cooking plan on iPhone",
              "Cocina para varios días: tinga y sopa de lentejas en iPhone"),
        local(locale, "Turn one pot of chicken tinga into rice bowls and tostadas. Plan a week of dinners and packed lunches with two cooking sessions and Household on iPhone.",
              "Prepara tinga con pollo deshebrado para cenar con arroz y llevar en tostadas al trabajo. Planea dos días de cocina y cuenta las porciones con el plan Hogar en iPhone."),
    )


def _worksheet(locale):
    def t(en, es):
        return local(locale, en, es)

    days = (
        t("Sunday", "Domingo"), t("Monday", "Lunes"), t("Tuesday", "Martes"),
        t("Wednesday", "Miércoles"), t("Thursday", "Jueves"), t("Friday", "Viernes"), t("Saturday", "Sábado"),
    )
    scenarios = (
        (11, t("11 as planned", "11 planeadas"),
         t("All three Tuesday dinners and both packed lunches fit in Sunday’s eleven portions.",
           "Con las once porciones del domingo alcanzan tres platos para la cena del martes y dos almuerzos para llevar.")),
        (9, t("9 counted", "Salieron 9"),
         t("Tuesday still needs two dinner portions. Both lunches are covered. Keep the lunch containers packed and plan something else for those two plates.",
           "El martes faltan dos porciones para cenar. Los dos almuerzos ya están apartados. Deja listos los recipientes y completa esos dos platos con otra cosa.")),
        (1, t("1 counted", "Salió 1"),
         t("The only portion goes to one Tuesday lunch. You still need one more lunch on Tuesday and three dinner portions on each of Sunday, Monday and Tuesday.",
           "La única porción alcanza para un almuerzo del martes. Todavía falta el otro almuerzo de ese día y tres porciones para cenar cada noche del domingo al martes.")),
    )
    controls = "".join(
        f'<label><input type="radio" name="bw-yield" id="bw-yield-{amount}" value="{amount}"'
        f'{" checked" if amount == 9 else ""}><span>{label}</span></label>'
        for amount, label, _ in scenarios
    )

    def portion_count(covered, needed):
        if not needed:
            return "0"
        return t(f"{covered} of {needed}", f"{covered} de {needed}")

    def table(start, dinners, lunches, yield_count, title, subtitle):
        remaining = yield_count
        packed = []
        rows = []
        for need in lunches:
            available = min(need, remaining)
            packed.append(available)
            remaining -= available
        for i, (dinner, lunch) in enumerate(zip(dinners, lunches)):
            served = min(dinner, remaining)
            remaining -= served
            dinner_class = ' class="bw-gap"' if served < dinner else ""
            lunch_class = ' class="bw-gap"' if packed[i] < lunch else ""
            rows.append(
                f'<tr><th scope="row">{days[start + i]}</th>'
                f'<td{dinner_class}>{portion_count(served, dinner)}</td>'
                f'<td{lunch_class}>{portion_count(packed[i], lunch)}</td></tr>'
            )
        return f'''<div class="bw-table-viewport" role="region" aria-label="{title}" tabindex="0"><table><caption>{title}<small>{subtitle}</small></caption>
<thead><tr><th scope="col">{t("Day", "Día")}</th><th scope="col">{t("Dinner", "Cena")}</th>
<th scope="col">{t("Packed lunch", "Almuerzo")}</th></tr></thead><tbody>{"".join(rows)}</tbody></table></div>'''

    sunday_tables = []
    for amount, _, takeaway in scenarios:
        subtotal = t("11 portions planned", "11 porciones planeadas") if amount == 11 else t(
            f"{amount} portion made" if amount == 1 else f"{amount} portions made",
            "Salió 1 porción" if amount == 1 else f"Salieron {amount} porciones")
        sunday = table(0, (3, 3, 3), (0, 0, 2), amount,
                       t("Sunday’s lentil soup", "Sopa de lentejas del domingo"), subtotal)
        sunday_tables.append(f'<div class="bw-sunday bw-case-{amount}">{sunday}<p class="bw-reading">{takeaway}</p></div>')

    wednesday = table(3, (2, 2, 2, 2), (0, 1, 1, 0), 10,
                      t("Wednesday’s chicken tinga", "Tinga de pollo del miércoles"),
                      t("10 portions planned", "10 porciones planeadas"))
    return f'''<section class="bw-week" id="portion-calendar" aria-labelledby="bw-week-title">
<div class="bw-week-intro"><div><h2 id="bw-week-title">{t("Which meals does each pot cover?", "¿Para qué comidas alcanza cada olla?")}</h2>
<p>{t("Three people eat dinner Sunday through Tuesday. From Wednesday on, there are two at the table. Two people take soup for lunch on Tuesday. One takes tinga on Thursday and again on Friday.",
      "De domingo a martes cenan tres personas. A partir del miércoles cenan dos. El martes, dos personas se llevan sopa para el almuerzo. Una se lleva tinga el jueves y otra porción el viernes.")}</p></div>
<fieldset class="bw-switch"><legend>{t("Try a different yield for Sunday’s pot", "¿Cuánto rindió la sopa del domingo?")}</legend>
<div>{controls}</div></fieldset></div>
<p class="bw-table-key">{t("Read each count as portions covered out of portions needed. Zero means nobody requested a packed lunch that day.",
    "Cada casilla indica cuántas porciones se cubren de las que se necesitan. Un cero significa que ese día nadie pidió almuerzo para llevar.")}</p>
<div class="bw-calendars"><div class="bw-first-pot">{"".join(sunday_tables)}</div>
<div class="bw-second-pot">{wednesday}<p class="bw-reading">{t("Plan for ten portions of tinga. Serve two over rice on Wednesday and pack one for Thursday’s tostadas. Seven remain for the other six dinner portions and Friday’s lunch.",
    "Calcula diez porciones de tinga. Sirve dos con arroz el miércoles y aparta una para las tostadas del jueves. Quedan siete para los otros seis platos de cena y el almuerzo del viernes.")}</p></div></div></section>'''


def render(locale):
    def t(en, es):
        return local(locale, en, es)

    def link(key, en, es, fragment=""):
        return f'<a class="text-link" href="{route(key, locale)}{fragment}">{t(en, es)} <span aria-hidden="true">→</span></a>'

    # The decorative bowls mirror the written counts in this fixed Tuesday example.
    lunch_boxes = '<i class="bw-lunchbox"></i>' * 2
    dinner_bowls = '<i class="bw-bowl"></i>' + '<i class="bw-bowl bw-empty"></i>' * 2
    return f'''<article class="bw-guide wrap">
<nav class="bw-crumb" aria-label="{t("Breadcrumb", "Ruta de navegación")}"><a href="{route("home", locale)}">{t("Home", "Inicio")}</a> / <a href="{route("household", locale)}">{t("Household", "Plan Hogar")}</a> / {t("Batch cooking", "Cocina para varios días")}</nav>
<header class="bw-hero"><div><p class="bw-kicker">{t("Batch cooking · Household for iPhone", "Cocina para varios días · Plan Hogar para iPhone")}</p>
<h1>{t("Cook once, eat twice.", "Una tinga, dos comidas.")}</h1>
<p class="bw-deck">{t("Make chicken tinga on Wednesday. Serve it over rice for two, then pack a portion for tostadas at work on Thursday. Add a pot of lentil soup on Sunday and two cooking days can cover the week.",
    "Con pollo deshebrado prepara tinga el miércoles. Sirve dos porciones con arroz y aparta otra para llevar al trabajo el jueves. Empaca las tostadas por separado. Con una olla de lentejas el domingo, ya tienes dos guisos para repartir en la semana.")}</p>
<a class="text-link" href="#portion-calendar">{t("Try the seven-day portion plan", "Revisa las porciones por día")} <span aria-hidden="true">↓</span></a></div>
<figure class="bw-proof"><figcaption><span>{t("Household on iPhone", "Plan Hogar en el iPhone")}</span>
<strong>{t("Whose lunch is already set aside?", "¿Qué porción ya está apartada?")}</strong></figcaption>
<a data-zoom href="/assets/screens/{locale}/10-reserved-lunch.webp"><img src="/assets/screens/{locale}/batch-reserved-rice.webp" width="780" height="415" decoding="async" alt="{t('The iPhone lunch reservation shows one serving of Arroz held for Almuerzo.', 'En Reservas existentes aparece una porción de Arroz apartada para el almuerzo.')}">
<span>{t("Enlarge the lunch reservation", "Ampliar la reserva del almuerzo")} <span aria-hidden="true">↗</span></span></a>
<p>{t("In this three-dinner plan, one serving of rice is already promised for lunch. Count it before deciding how much more to cook.", "En este plan de tres cenas, una porción de arroz ya tiene destino. Tómala en cuenta al calcular cuánto más vas a cocinar.")}</p></figure></header>

{_worksheet(locale)}

<section class="bw-kitchen" aria-labelledby="bw-kitchen-title"><div><h2 id="bw-kitchen-title">{t("Put the two cooking days on your iPhone.", "Planea los dos días de cocina en tu iPhone.")}</h2>
<p>{t("This walkthrough uses Household Annual. The adult doing the planning needs an active seat assigned to them and access to the private shop while it’s still a draft.",
      "Para seguir estos pasos con el plan Hogar anual, necesitas ser una persona adulta con un lugar activo a tu nombre y tener acceso al borrador de la compra privada.")}</p>
<p>{t(*HOUSEHOLD_STOREFRONT_NOTE)}</p>
{link("household", "See who can use a Household seat", "Consulta quién puede usar un lugar del plan Hogar")}<figure class="bw-tuesday"><figcaption>{t("Tuesday’s share of a nine-portion pot", "Para el martes, si salen nueve porciones")}</figcaption>
<div class="bw-serving"><div class="bw-pictos" aria-hidden="true">{lunch_boxes}</div><p><strong>{t("2 of 2", "2 de 2")}</strong>{t("packed lunches", "almuerzos para llevar")}</p></div>
<div class="bw-serving"><div class="bw-pictos" aria-hidden="true">{dinner_bowls}</div><p><strong>{t("1 of 3", "1 de 3")}</strong>{t("dinner bowls", "platos para la cena")}</p></div>
<p class="bw-tuesday-note">{t("Three bowls on Sunday evening and three on Monday account for the other six portions.", "El domingo se sirven tres platos de sopa en la cena y el lunes otros tres. Ahí están las otras seis porciones.")}</p></figure></div>
<ol class="bw-steps"><li><h3>{t("Choose Sunday and Wednesday.", "Elige domingo y miércoles.")}</h3>
<p>{t("In Dinners, open Dinner rotations and choose Two cooking sessions. Set the week to start on Sunday. Pick the two cook dates and an accepted recipe for each. The example uses saved recipes with reviewed ingredient amounts and no existing serving groups.",
    "En Cenas, abre Rotaciones de cenas y elige Dos sesiones de cocina. Indica que la semana empieza el domingo. Elige las dos fechas y una receta aceptada para cada una. En este ejemplo, las recetas ya tienen las cantidades revisadas y todavía no tienen porciones apartadas por grupo.")}</p>
{link("library", "Review and save a recipe", "Revisa y guarda una receta", "#recipe-review")}</li>
<li><h3>{t("Count dinners and packed lunches separately.", "Cuenta las cenas y los almuerzos por separado.")}</h3>
<p>{t("Enter both counts for each day. Sunday’s soup needs nine dinner portions plus two lunches. Wednesday’s tinga needs eight dinner portions plus two lunches. All those dinner places are open in this example.",
    "Indica las dos cantidades para cada día. La sopa debe rendir nueve porciones para cenar y dos para llevar. La tinga debe rendir ocho porciones para cenar y dos para llevar. En este ejemplo todavía no hay ninguna cena apartada.")}</p>
<p>{t("If you already had one cooked portion reserved for Friday dinner, Wednesday’s target would drop from ten to nine. That container covers one Friday diner. Friday’s lunch still needs its own portion.",
    "Si ya tuvieras una porción de comida preparada y apartada para la cena del viernes, solo necesitarías cocinar nueve porciones el miércoles. Ese recipiente cubre un plato de la cena del viernes. El almuerzo de ese día requiere su propia porción.")}</p></li>
<li><h3>{t("Review the ingredients before adding groceries.", "Revisa las cantidades antes de agregarlas a la compra.")}</h3>
<p>{t("Choose Review portions and groceries. If the saved soup uses 240 g of dry lentils for four servings, the eleven-portion batch calls for 660 g. Check any amounts written into the cooking steps against the new batch size. Confirm to add the two cooking sessions and their ingredient amounts to the draft shop.",
    "Elige Revisar porciones y compras. Si la sopa lleva 240 g de lentejas secas para cuatro porciones, para once necesitas 660 g. Revisa también las cantidades escritas en los pasos de la receta. Al confirmar, agregas los dos días de cocina y sus ingredientes al borrador de la compra.")}</p></li></ol></section>

<section class="bw-after" aria-labelledby="bw-after-title"><div><h2 id="bw-after-title">{t("When you lift the lid on Sunday", "Cuando destapes la olla el domingo")}</h2></div>
<div><p>{t("Count everything the pot made, including tonight’s food. With My Pantry active, open the saved session and choose Review actual cooking and portions. Enter nine servings made. After three bowls at dinner, count and record the six portions left. Set aside two of the six for Tuesday lunch. That leaves four dinner portions for Monday and Tuesday.",
    "Cuenta todo lo que salió de la olla, incluida la cena de hoy. Con Mi despensa activa, abre la sesión guardada y elige Revisar lo que se cocinó y las porciones. Anota que salieron nueve porciones. Después de servir tres platos en la cena, cuenta y registra las seis porciones que quedaron. Aparta dos de esas seis para el almuerzo del martes. Quedan cuatro para las cenas del lunes y martes.")}</p>
<p>{t("The weekly schedule compares the recorded yield and current reservations with the meals you planned. Confirming a plan adds groceries to the list. Recording the cooked leftovers puts actual food in My Pantry. Before serving, check the batch there for its current quantity and which portions are already spoken for.",
    "El menú semanal compara lo que rendió la receta y las porciones ya apartadas con las comidas que planeaste. Al confirmar el menú se agregan ingredientes a la lista del súper. Al registrar las sobras, Mi despensa guarda la cantidad de comida que sí preparaste. Antes de servir, consulta cuánto queda de ese lote y qué porciones tienen dueño.")}</p>
{link("food", "Check cooked portions in My Pantry", "Consulta las porciones preparadas en Mi despensa")}</div></section>
<footer class="bw-next"><div><h2>{t("Sketch your own dinner week.", "Arma tu propio menú semanal.")}</h2>
<p>{t("Choose dinners by day in the free weekly planner in your browser.", "Elige la cena de cada día con el planificador semanal gratuito en tu navegador.")}</p></div>
{link("meals", "Open the free weekly meal planner", "Abrir el planificador semanal gratuito", "#weekly-menu")}</footer></article>'''
