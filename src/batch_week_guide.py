"""A seven-day Household plan with two cooking sessions and a measured yield."""
import kitchen_stories as stories
from responsive_media import screen_sources
from routes import guide_offer, local, route


def metadata(locale):
    return (
        local(locale, "Batch cooking for the week on iPhone",
              "Cómo cocinar para toda la semana en dos días"),
        local(locale, "Try a two-day meal prep plan for lentil soup and chicken tinga. Change how many portions you made and see which dinners and packed lunches still need food.",
              "Planea dos días de cocina con sopa de lentejas y tinga de pollo. Prueba con distintas porciones y descubre para qué cenas y comidas para llevar te alcanza."),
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
         t("Sunday’s pot feeds three people for dinner on Sunday, Monday and Tuesday. Two portions go into Tuesday’s lunch boxes.",
           "La sopa alcanza para que tres personas cenen el domingo, el lunes y el martes. También salen dos porciones para llevar el martes.")),
        (9, t("9 counted", "Salieron 9"),
         t("Tuesday has one bowl for three diners. Keep the two lunches packed and plan another dish for the two empty plates.",
           "El martes queda un solo plato de sopa para tres personas. Deja apartados los dos almuerzos y prepara otro platillo para las dos personas que faltan.")),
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
        lunches_covered = min(amount, 2)
        dinners_covered = min(amount - lunches_covered, 9)
        coverage = t(f"{dinners_covered} of 9 dinner portions · {lunches_covered} of 2 lunches",
                     f"{dinners_covered} de 9 porciones para cenar · {lunches_covered} de 2 almuerzos")
        sunday_tables.append(f'<div class="bw-sunday bw-case-{amount}"><p class="bw-reading" aria-live="polite"><strong>{coverage}</strong>{takeaway}</p>{sunday}</div>')

    wednesday = table(3, (2, 2, 2, 2), (0, 1, 1, 0), 10,
                      t("Wednesday’s chicken tinga", "Tinga de pollo del miércoles"),
                      t("10 portions planned", "10 porciones planeadas"))
    return f'''<section class="bw-week" id="portion-calendar" aria-labelledby="bw-week-title">
{guide_offer(locale, "On iPhone, planning two cooking days together uses Household.", "En iPhone, planear dos días de cocina a la vez requiere el plan Hogar.")}
<div class="bw-week-intro"><fieldset class="bw-switch"><legend id="bw-week-title">{t("How many portions did Sunday’s soup make?", "¿Cuántas porciones salieron de la olla del domingo?")}</legend>
<div>{controls}</div></fieldset>
<p class="bw-table-key">{t("Fill the two lunch containers first. Then serve three people each night from Sunday through Tuesday.", "Llena primero los dos recipientes para el martes. Luego reparte la sopa entre tres personas cada noche, de domingo a martes.")}</p></div>
<div class="bw-calendars"><div class="bw-first-pot">{"".join(sunday_tables)}</div>
<div class="bw-second-pot">{wednesday}<p class="bw-reading">{t("Plan for ten portions of tinga. Serve two over rice on Wednesday and pack one for Thursday’s tostadas. Seven remain for the other six dinner portions and Friday’s lunch.",
    "Calcula diez porciones de tinga. Sirve dos con arroz el miércoles y aparta una para las tostadas del jueves. Quedan siete para los otros seis platos de cena y el almuerzo del viernes.")}</p><p class="bw-two-ways"><a href="#pollo-deshebrado">{t("Make the chicken tinga", "Prepara la tinga con pollo deshebrado")} ↓</a>
<a href="#sin-microondas">{t("Pack the cold tostadas", "Lleva tostadas al trabajo sin calentarlas")} ↓</a></p></div></div></section>'''


def render(locale):
    def t(en, es):
        return local(locale, en, es)

    def link(key, en, es, fragment=""):
        return f'<a class="text-link" href="{route(key, locale)}{fragment}">{t(en, es)} <span aria-hidden="true">→</span></a>'


    screen = stories.evidence(locale, "batch-reserved-rice-560.webp", "10-reserved-lunch.webp", (560, 298),
        t("Existing holds lists one serving of rice for lunch.", "Reservas existentes muestra una porción de arroz para el almuerzo."),
        t("In this iPhone example, a serving of rice is already set aside for lunch. A dinner can use only the portions that are still free.", "En este ejemplo del iPhone ya hay una porción de arroz apartada para el almuerzo. Solo puedes contar las porciones libres para la cena."))
    opening = stories.intro(locale, "batch",
        t("Will Sunday’s soup cover Tuesday’s lunch?", "¿Alcanza la sopa del domingo para el almuerzo del martes?"),
        t("Your pot made nine bowls instead of eleven. Pack Tuesday’s two lunches before dividing the rest. Seven bowls are left for nine dinner plates. Try changing the count below.",
          "De la olla salieron nueve porciones en vez de once. Aparta dos para el almuerzo del martes antes de repartir el resto. Quedan siete para servir nueve platos en las cenas. Prueba con otra cantidad."),
        f'<a class="button" href="#portion-calendar">{t("Change the soup count", "Cambiar las porciones de sopa")} ↓</a>', screen, access="household")
    return f'''<article class="bw-guide wrap">
<nav class="bw-crumb" aria-label="{t("Breadcrumb", "Ruta de navegación")}"><a href="{route("home", locale)}">{t("Home", "Inicio")}</a> / <a href="{route("household", locale)}">{t("Household", "Plan Hogar")}</a> / {t("Batch cooking", "Cocina para varios días")}</nav>
{opening}

{_worksheet(locale)}

<section class="bw-list" aria-labelledby="bw-list-title">
<div><p class="bw-kicker">{t("Before you shop · Sunday’s soup", "Antes de ir al súper · Sopa del domingo")}</p>
<h2 id="bw-list-title">{t("Buy enough lentils for 11 bowls", "Calcula las lentejas para 11 platos")}</h2></div>
<div><p>{t("Your recipe uses 240 g of dry lentils for four bowls. Aiming for 11 takes 660 g. If you have 400 g in the cupboard, put the other <strong>260 g of dry lentils</strong> on your list.", "Tu receta lleva 240 g de lentejas secas para cuatro platos. Para 11 necesitas 660 g. Si tienes 400 g en la alacena, anota en la lista los <strong>260 g de lentejas secas</strong> que faltan.")}</p>
{link("list", "Write my grocery list in this browser", "Hacer mi lista del súper en el navegador", "#worksheet")}</div></section>
<section class="bw-kitchen" aria-labelledby="bw-kitchen-title"><div><h2 id="bw-kitchen-title">{t("Put the two cooking days on your iPhone.", "Planea los dos días de cocina en tu iPhone.")}</h2>
<p>{t("To plan two cooking days on iPhone, you must be an adult listed as an active planner on Household Annual. Open a private grocery list you can access while it’s still a draft.",
      "Para planear dos días de cocina en el iPhone, necesitas un lugar activo a tu nombre en el plan Hogar anual. Abre una compra privada que tengas permiso de consultar y cuya lista siga en borrador. Esta función es para personas adultas.")}</p>
{link("household", "See who can use a Household seat", "Consulta quién puede usar un lugar del plan Hogar")}<figure class="bw-proof"><figcaption><span>{t("Household on iPhone", "Plan Hogar en el iPhone")}</span>
<strong>{t("Whose lunch is already set aside?", "¿Qué porción ya está apartada?")}</strong></figcaption>
<a data-zoom href="/assets/screens/{locale}/10-reserved-lunch.webp"><img {screen_sources(locale, "batch-reserved-rice", "(max-width: 720px) min(80vw, 380px), 380px")} loading="lazy" width="780" height="415" decoding="async" alt="{t('The iPhone lunch reservation shows one serving of Arroz held for Almuerzo.', 'En Reservas existentes aparece una porción de Arroz apartada para el almuerzo.')}">
<span>{t("See the rice set aside for lunch", "Ver el arroz apartado para el almuerzo")} <span aria-hidden="true">↗</span></span></a>
<p>{t("In this three-dinner plan, one serving of rice is already promised for lunch. Count it before deciding how much more to cook.", "En este plan de tres cenas, una porción de arroz ya tiene destino. Tómala en cuenta al calcular cuánto más vas a cocinar.")}</p></figure></div>
<ol class="bw-steps"><li><h3>{t("Choose Sunday and Wednesday.", "Elige domingo y miércoles.")}</h3>
<p>{t("In Dinners, open Dinner rotations and choose Two cooking sessions. Set the week to start on Sunday. Pick the two cook dates and an accepted recipe for each. The example uses saved recipes with reviewed ingredient amounts and no existing serving groups.",
    "En Cenas, abre Rotaciones de cenas y elige Dos sesiones de cocina. Indica que la semana empieza el domingo. Elige las dos fechas y una receta aceptada para cada una. En este ejemplo, las recetas ya tienen las cantidades revisadas y todavía no tienen porciones apartadas por grupo.")}</p>
{link("library", "Review and save a recipe", "Revisa y guarda una receta", "#recipe-review")}</li>
<li><h3>{t("Count dinners and packed lunches separately.", "Cuenta las cenas y los almuerzos por separado.")}</h3>
<p>{t("Enter both counts for each day. Sunday’s soup needs nine dinner portions plus two lunches. Wednesday’s tinga needs eight dinner portions plus two lunches. In this example, there’s no cooked food set aside for any of those dinners.",
    "Indica las dos cantidades para cada día. La sopa debe rendir nueve porciones para cenar y dos para llevar. La tinga debe rendir ocho porciones para cenar y dos para llevar. En este ejemplo todavía no hay ninguna cena apartada.")}</p>
<p>{t("If you already had one cooked portion reserved for Friday dinner, Wednesday’s target would drop from ten to nine. That container covers one Friday diner. Friday’s lunch still needs its own portion.",
    "Si ya tuvieras una porción de comida preparada y apartada para la cena del viernes, solo necesitarías cocinar nueve porciones el miércoles. Ese recipiente cubre un plato de la cena del viernes. El almuerzo de ese día requiere su propia porción.")}</p></li>
<li><h3>{t("Review the ingredients before adding groceries.", "Revisa las cantidades antes de agregarlas a la compra.")}</h3>
<p>{t("Choose Review portions and groceries. Check that the soup calls for 660 g of lentils and adjust any amounts written into the cooking steps. Confirm to add both cooking sessions and their ingredients to the draft shop.",
    "Elige Revisar porciones y compras. Verifica que la sopa lleve 660 g de lentejas y ajusta las cantidades escritas en los pasos de la receta. Al confirmar, agregas los dos días de cocina y sus ingredientes al borrador de la compra.")}</p></li></ol></section>

<section class="bw-after" aria-labelledby="bw-after-title"><div><h2 id="bw-after-title">{t("When you lift the lid on Sunday", "Cuando destapes la olla el domingo")}</h2></div>
<div><p>{t("Count everything the pot made, including tonight’s food. With My Pantry active, open the saved session and choose Review actual cooking and portions. Enter nine servings made. After three bowls at dinner, count and record the six portions left. Set aside two of the six for Tuesday lunch. That leaves four dinner portions for Monday and Tuesday.",
    "Cuenta todo lo que salió de la olla, incluida la cena de hoy. Con Mi despensa activa, abre la sesión guardada y elige Revisar lo que se cocinó y las porciones. Anota que salieron nueve porciones. Después de servir tres platos en la cena, cuenta y registra las seis porciones que quedaron. Aparta dos de esas seis para el almuerzo del martes. Quedan cuatro para las cenas del lunes y martes.")}</p>
<p>{t("Once you enter how many portions you made, the week’s plan shows which meals still need food. It counts the portions you already set aside for lunch. Confirming a plan adds groceries to the list. When you record leftovers, My Pantry keeps the number of portions you counted. Before serving, check how many are left and which ones you set aside.",
    "Anota cuántas porciones salieron. El menú muestra para qué comidas alcanzan y cuenta las que apartaste para llevar. Cuando confirmas el plan, los ingredientes pasan a la lista del súper. En Mi despensa anotas después lo que sobró. Antes de servir, revisa cuánto queda y qué porciones apartaste.")}</p>
{link("food", "Check cooked portions in My Pantry", "Consulta las porciones preparadas en Mi despensa")}</div></section>
<section class="bw-tinga" id="pollo-deshebrado" aria-labelledby="bw-tinga-title"><div>
<p class="bw-kicker">{t("Wednesday’s cooking session", "La cocina del miércoles")}</p>
<h2 id="bw-tinga-title">{t("One batch of chicken tinga, two ways to serve it", "¿Qué hacer con pollo deshebrado?")}</h2>
<p>{t("For the week’s ten planned portions, start with 1 kg of cooked shredded chicken, 800 g of tomatoes, 2 sliced onions, 1–2 chipotles in adobo and 2 tablespoons of oil. Have cooked rice ready for Wednesday and two corn tostadas for Thursday’s packed lunch.", "Haz tinga para servir con arroz y llevar en tostadas. Para las diez porciones previstas, usa 1 kg de pollo cocido y deshebrado, 800 g de jitomate, 2 cebollas en rebanadas, 1 o 2 chipotles en adobo y 2 cucharadas de aceite. Para servir, ten listo arroz cocido para el miércoles y dos tostadas de maíz para el almuerzo del jueves.")}</p></div>
<div><ol><li><strong>{t("Make the filling.", "Prepara la tinga.")}</strong> {t("Blend the tomatoes and chipotle. Soften the onions in the oil, add the sauce and simmer for about ten minutes. Stir in the cooked chicken. If it was refrigerated, heat the filling to 165°F (74°C) throughout. Count the portions you actually made.", "Licúa los jitomates con el chipotle. Acitrona la cebolla en el aceite, vierte la salsa y cocina a fuego bajo unos diez minutos. Incorpora el pollo cocido. Si estaba refrigerado, calienta la tinga hasta que llegue a 74 °C en todo el guiso. Cuenta cuántas porciones salieron.")}</li>
<li><strong>{t("Two rice bowls for dinner.", "Dos platos de arroz para cenar.")}</strong> {t("Serve two portions of tinga over cooked rice. If the batch made ten, eight remain. Set one aside now for Thursday’s lunch, leaving seven for the other dinners and Friday lunch.", "Sirve dos porciones de tinga sobre arroz. Si salieron diez, quedan ocho. Aparta una para el almuerzo del jueves y las otras siete para las demás cenas y el almuerzo del viernes.")}</li>
<li id="sin-microondas"><strong>{t("Two cold tostadas for one lunch.", "Dos tostadas para una comida sin calentar.")}</strong> {t("Chill the reserved portion in a shallow container. The next morning, pack it cold in an insulated bag with two frozen cold packs and keep it at 40°F (4°C) or below. Carry the two tostadas dry. Spoon half the filling onto each just before lunch.", "Refrigera la porción apartada en un recipiente poco profundo. Por la mañana, guarda la tinga fría en una lonchera térmica con dos paquetes de gel congelados y mantenla a 4 °C o menos. Lleva las dos tostadas secas y reparte la tinga entre ellas justo antes de comer.")}</li></ol>
<p class="bw-source"><a href="https://ask.fsis.usda.gov/article/How-do-I-reheat-leftovers-safely">{t("USDA guidance on reheating leftovers", "Cómo recalentar comida preparada, según el USDA (en inglés)")} ↗</a><a href="{t("https://ask.fsis.usda.gov/article/How-do-you-keep-a-bag-lunch-safe", "https://ask.fsis.usda.gov/article/Como-se-conserva-inocuo-el-almuerzo-en-una-lonchera-o-bolsa")}">{t("USDA guidance on packing a cold lunch", "Guía del USDA para llevar comida fría")} <span aria-hidden="true">↗</span></a></p></div></section>
<footer class="bw-next"><div><h2>{t("Sketch your own dinner week.", "Arma tu propio menú semanal.")}</h2>
<p>{t("Choose dinners by day in the free weekly planner in your browser.", "Elige la cena de cada día con el planificador semanal gratuito en tu navegador.")}</p></div>
{link("meals", "Plan my own dinner week", "Arma tu propio menú semanal", "#weekly-menu")}</footer></article>'''
