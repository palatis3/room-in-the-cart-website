"""A seven-day Household plan with two cooking sessions and a measured yield."""
import kitchen_stories as stories
from routes import guide_offer, local, route


def metadata(locale):
    return (
        local(locale, "Batch cooking for the week on iPhone",
              "Cómo cocinar para toda la semana en dos días"),
        local(locale, "Plan two cooking days for the week. Divide a pot of lentil soup between dinners and packed lunches, then try the chicken tinga example.",
              "Organiza la comida para la semana en dos días de cocina. Reparte la sopa entre cenas y almuerzos para llevar. Después prueba el ejemplo de la tinga."),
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
        sunday_tables.append(f'<div class="bw-sunday bw-case-{amount}"><p class="bw-reading" aria-live="polite"><span>{takeaway}</span><strong>{coverage}</strong></p>{sunday}</div>')

    wednesday = table(3, (2, 2, 2, 2), (0, 1, 1, 0), 10,
                      t("Wednesday’s chicken tinga", "Tinga de pollo del miércoles"),
                      t("10 portions planned", "10 porciones planeadas"))
    return f'''<section class="bw-week" id="portion-calendar" aria-labelledby="bw-week-title">
{guide_offer(locale, "On iPhone, Free covers one dinner at a time. With Household, plan both cooking days at once.", "En el iPhone puedes planear una cena a la vez gratis. Con Hogar, organiza los dos días de cocina a la vez.")}
<div class="bw-week-intro"><fieldset class="bw-switch"><legend id="bw-week-title">{t("How many portions did Sunday’s soup make?", "¿Cuántas porciones salieron de la olla del domingo?")}</legend>
<div>{controls}</div></fieldset>
<p class="bw-table-key">{t("Lunch comes first. Save up to two bowls for Tuesday. See how many dinner plates the rest can fill.", "Primero aparta hasta dos porciones para el almuerzo del martes. Mira para cuántas cenas alcanza el resto.")}</p></div>
<div class="bw-calendars"><div class="bw-first-pot">{"".join(sunday_tables)}</div>
<div class="bw-second-pot">{wednesday}<p class="bw-reading">{t("Plan for ten portions of tinga. Serve two over rice on Wednesday and pack one for Thursday’s tostadas. Seven remain for the other six dinner portions and Friday’s lunch.",
    "Calcula diez porciones de tinga. Sirve dos con arroz el miércoles y aparta una para las tostadas del jueves. Quedan siete para los otros seis platos de cena y el almuerzo del viernes.")}</p><p class="bw-two-ways"><a href="#pollo-deshebrado">{t("Make the chicken tinga", "Prepara la tinga con pollo deshebrado")} ↓</a>
<a href="#sin-microondas">{t("Pack the cold tostadas", "Lleva tostadas al trabajo sin calentarlas")} ↓</a></p></div></div></section>'''


def render(locale):
    def t(en, es):
        return local(locale, en, es)

    def link(key, en, es, fragment=""):
        return f'<a class="text-link" href="{route(key, locale)}{fragment}">{t(en, es)} <span aria-hidden="true">→</span></a>'

    lunch_zoom = t("batch-reserved-rice-full.webp", "batch-reserved-rice-zoom.webp")
    screen = stories.guide_preview(locale, "batch-reserved-rice.webp", lunch_zoom, (780, 415),
        t("The sample week sets aside 200 g of rice for lunch before calculating the grocery list.", "La semana de ejemplo aparta 200 g de arroz para el almuerzo antes de calcular la lista."),
        t("The same rule applies to rice. In this sample week, 200 g are already set aside for lunch.", "Con el arroz pasa lo mismo. En esta semana de ejemplo ya se apartaron 200 g para el almuerzo."))
    # Keep the soup example next to the action. Show the separate rice
    # screenshot alongside its actual task, reserving a serving in the app.
    pot = f"""<figure class="soup-serving">
<img src="/assets/tool-pear-cook.webp" width="144" height="144" alt="">
<figcaption>{t("Sunday’s lentil soup · 9 bowls in this example", "Ejemplo de sopa de lentejas · 9 platos")}</figcaption>
<div><strong>{t("2 for lunch", "2 para el almuerzo")}</strong><span aria-hidden="true">{"<i></i>" * 2}</span></div>
<div><strong>{t("7 for dinner", "7 para la cena")}</strong><span aria-hidden="true">{"<i></i>" * 7}</span></div>
<p>{t("With 9 bowls, Tuesday’s dinner is 2 bowls short.", "Con 9 platos, faltan 2 para la cena del martes.")}</p></figure>"""
    opening = stories.intro(locale, "batch",
        t("Will Sunday’s soup last until Tuesday?", "¿Alcanza la sopa del domingo hasta el martes?"),
        t("Start with nine bowls of soup instead of eleven. Pack Tuesday’s two lunches before dividing the rest. Seven bowls are left for nine dinner plates.",
          "Empieza con nueve porciones en vez de once. Aparta dos para el almuerzo del martes antes de repartir el resto. Quedan siete para servir nueve platos en las cenas."),
        f'<a class="button" href="#portion-calendar">{t("Divide the soup here", "Repartir la sopa aquí")} ↓</a>', pot, access="exercise")
    return f'''<article class="bw-guide wrap">
{opening}

{_worksheet(locale)}

<section class="bw-list" id="prep-shopping" aria-labelledby="bw-list-title" tabindex="-1">
<div><p class="bw-kicker">{t("Meal prep shopping list · Original plan", "Lista del súper para la semana · Plan original")}</p>
<h2 id="bw-list-title">{t("Buy enough lentils for 11 bowls", "Calcula las lentejas para 11 platos")}</h2>
<p>{t("Count both dinners and packed lunches. For nine dinners and two lunches, plan on eleven bowls. Four bowls take 240 g of dry lentils. That’s 60 g per bowl.",
       "Cuenta las cenas y lo que vas a llevar al trabajo. Para nueve porciones de cena y dos de almuerzo necesitas once platos. Cuatro platos llevan 240 g de lentejas secas, o sea 60 g por plato.")}</p>
<p>{t("You have 400 g at home. Write 260 g on the list. If the store sells only 500 g bags, one covers the gap and leaves 240 g for another week.",
       "Ya tienes 400 g en casa. Apunta 260 g en la lista. Si solo venden bolsas de 500 g, con una te alcanza y te sobran 240 g para otra semana.")}</p>
<details id="prep-two"><summary>{t("Cooking for two?", "¿Cocinas para dos?")}</summary>
<p>{t("Two people eating soup twice need four bowls. At 60 g per bowl, use 240 g of your 400 g. You can leave lentils off the list and keep 160 g for next time.",
       "Si dos personas van a comer sopa dos veces, necesitan cuatro platos. A 60 g por plato, usa 240 g de los 400 g que tienes. No hace falta comprar lentejas y te quedan 160 g para la próxima vez.")}</p></details>
{link("list", "Write my grocery list in this browser", "Hacer mi lista del súper en el navegador", "#worksheet")}</div>
<dl class="bw-amounts">
<div><dt>{t("11 bowls × 60 g", "11 platos × 60 g")}</dt><dd>660 g</dd></div>
<div><dt>{t("Already in the cupboard", "Ya tienes en la alacena")}</dt><dd>− 400 g</dd></div>
<div><dt>{t("Dry lentils to buy", "Lentejas secas por comprar")}</dt><dd>260 g</dd></div></dl></section>
<section class="bw-kitchen" aria-labelledby="bw-kitchen-title"><div><h2 id="bw-kitchen-title">{t("Plan both cooking days on iPhone", "Planea los dos días de cocina en tu iPhone")}</h2>
<p>{t("The two planning seats on Household Annual are for adults. Each can plan for the whole table. With an active seat in your name, open a private grocery list you can access while it’s still a draft.",
      "Los dos lugares del plan Hogar anual son para personas adultas. Cada una puede planear para toda la familia. Si tienes un lugar activo a tu nombre, abre una lista privada a la que tengas acceso y que siga en borrador.")}</p>
{link("household", "See who can use a Household seat", "Consulta quién puede usar un lugar del plan Hogar", "#hh-seats")}{screen}</div>
<ol class="bw-steps"><li><h3>{t("Choose Sunday and Wednesday", "Elige domingo y miércoles")}</h3>
<p>{t("In Dinners, open Dinner rotations and choose Two cooking sessions. Set the week to start on Sunday. Pick the two cook dates and an accepted recipe for each. The example uses saved recipes with reviewed ingredient amounts and no existing serving groups.",
    "En Cenas, abre Rotaciones de cenas y elige Dos sesiones de cocina. Indica que la semana empieza el domingo. Elige las dos fechas y una receta aceptada para cada una. En este ejemplo, las recetas ya tienen las cantidades revisadas y todavía no tienen porciones apartadas por grupo.")}</p>
{link("library", "Review and save a recipe", "Revisa y guarda una receta", "#recipe-review")}</li>
<li><h3>{t("Count dinners and packed lunches separately", "Cuenta las cenas y los almuerzos por separado")}</h3>
<p>{t("Enter both counts for each day. Sunday’s soup needs nine dinner portions plus two lunches. Wednesday’s tinga needs eight dinner portions plus two lunches. In this example, there’s no cooked food set aside for any of those dinners.",
    "Indica las dos cantidades para cada día. La sopa debe rendir nueve porciones para cenar y dos para llevar. La tinga debe rendir ocho porciones para cenar y dos para llevar. En este ejemplo todavía no hay ninguna cena apartada.")}</p>
<p>{t("If you already had one cooked portion reserved for Friday dinner, Wednesday’s target would drop from ten to nine. That container covers one Friday diner. Friday’s lunch still needs its own portion.",
    "Si ya tuvieras una porción de comida preparada y apartada para la cena del viernes, solo necesitarías cocinar nueve porciones el miércoles. Ese recipiente cubre un plato de la cena del viernes. El almuerzo de ese día requiere su propia porción.")}</p></li>
<li><h3>{t("Review the ingredients before adding groceries", "Revisa las cantidades antes de agregarlas a la compra")}</h3>
<p>{t("Choose Review portions and groceries. Check that the soup calls for 660 g of lentils and adjust any amounts written into the cooking steps. Confirm to add both cooking sessions and their ingredients to the draft shop.",
    "Elige Revisar porciones y compras. Verifica que la sopa lleve 660 g de lentejas y ajusta las cantidades escritas en los pasos de la receta. Al confirmar, agregas los dos días de cocina y sus ingredientes al borrador de la compra.")}</p></li></ol></section>

<section class="bw-after" aria-labelledby="bw-after-title"><div><h2 id="bw-after-title">{t("Example on iPhone · How to divide nine bowls", "Ejemplo en el iPhone · Cómo repartir nueve platos")}</h2></div>
<div><p>{t("In My Pantry, open the saved cooking session. Choose Review actual cooking and portions. Enter all nine bowls, including tonight’s dinner.", "En Mi despensa, abre la sesión de cocina guardada. Toca Revisar lo que se cocinó y las porciones. Anota los nueve platos, incluidos los de la cena de hoy.")}</p>
<dl class="guide-facts guide-food"><div><dt>{t("Serve tonight", "Sirve hoy")}</dt><dd>{t("3 bowls for Sunday dinner. Count the 6 left in the pot.", "3 platos para la cena del domingo. Cuenta las 6 porciones que quedaron.")}</dd></div>
<div><dt>{t("Pack for Tuesday", "Aparta para el martes")}</dt><dd>{t("2 of those 6 go into lunch boxes.", "Guarda 2 de esas 6 porciones en las loncheras.")}</dd></div>
<div><dt>{t("Plan the next dinners", "Reparte el resto")}</dt><dd>{t("4 bowls remain. Serve 3 on Monday. On Tuesday, 1 bowl feeds one diner. Two people still need dinner.", "Quedan 4 platos. Sirve 3 el lunes. El martes hay 1 plato para una persona. Falta cena para dos.")}</dd></div></dl>
<p>{t("Save the six leftovers you counted in My Pantry. The weekly plan keeps track of the two lunches. Confirming the plan puts the ingredients on your grocery list.", "Guarda en Mi despensa las seis porciones que contaste. El menú toma en cuenta los dos almuerzos apartados. Cuando confirmas el plan, los ingredientes pasan a tu lista del súper.")}</p>
{link("food", "Check cooked portions in My Pantry", "Consulta las porciones preparadas en Mi despensa")}</div></section>
<section class="bw-tinga" id="pollo-deshebrado" aria-labelledby="bw-tinga-title"><div>
<p class="bw-kicker">{t("Wednesday’s cooking session", "La cocina del miércoles")}</p>
<h2 id="bw-tinga-title">{t("One batch of chicken tinga, two ways to serve it", "¿Qué hacer con pollo deshebrado?")}</h2>
<p>{t("For the week’s ten planned portions, start with 1 kg of cooked shredded chicken, 800 g of tomatoes, 2 sliced onions, 1–2 chipotles in adobo and 2 tablespoons of oil. Have cooked rice ready for Wednesday and two corn tostadas for Thursday’s packed lunch.", "Haz tinga para servir con arroz y llevar en tostadas. Para las diez porciones previstas, usa 1 kg de pollo cocido y deshebrado, 800 g de jitomate, 2 cebollas en rebanadas, 1 o 2 chipotles en adobo y 2 cucharadas de aceite. Para servir, ten listo arroz cocido para el miércoles y dos tostadas de maíz para el almuerzo del jueves.")}</p></div>
<div><ol><li><strong>{t("Make the filling.", "Prepara la tinga.")}</strong> {t("Blend the tomatoes and chipotle. Soften the onions in the oil, add the sauce and simmer for about ten minutes. Stir in the cooked chicken. If it was refrigerated, heat the filling to 165°F (74°C) throughout. Count the portions you actually made.", "Licúa los jitomates con el chipotle. Acitrona la cebolla en el aceite, vierte la salsa y cocina a fuego bajo unos diez minutos. Incorpora el pollo cocido. Si estaba refrigerado, calienta la tinga hasta que llegue a 74 °C en todo el guiso. Cuenta cuántas porciones salieron.")}</li>
<li><strong>{t("Two rice bowls for dinner.", "Dos platos de arroz para cenar.")}</strong> {t("Serve two portions of tinga over cooked rice. If the batch made ten, eight remain. Set one aside now for Thursday’s lunch, leaving seven for the other dinners and Friday lunch.", "Sirve dos porciones de tinga sobre arroz. Si salieron diez, quedan ocho. Aparta una para el almuerzo del jueves y las otras siete para las demás cenas y el almuerzo del viernes.")}</li>
<li id="sin-microondas"><strong>{t("Two cold tostadas for one lunch.", "Dos tostadas para una comida sin calentar.")}</strong> {t("Chill the reserved portion in a shallow container. The next morning, pack it cold in an insulated bag with two frozen cold packs and keep it at 40°F (4°C) or below. Carry the two tostadas dry. Spoon half the filling onto each just before lunch.", "Refrigera la porción apartada en un recipiente poco profundo. Por la mañana, guarda la tinga fría en una lonchera térmica con dos paquetes de gel congelados y mantenla a 4 °C o menos. Lleva las dos tostadas secas y reparte la tinga entre ellas justo antes de comer.")}</li></ol>
<p class="bw-source"><a href="{t("https://ask.fsis.usda.gov/article/How-do-I-reheat-leftovers-safely", "https://ask.fsis.usda.gov/article/Como-recaliento-las-sobras-de-manera-inocua")}">{t("USDA guidance on reheating leftovers", "Cómo recalentar las sobras, según el USDA")} ↗</a><a href="{t("https://ask.fsis.usda.gov/article/How-do-you-keep-a-bag-lunch-safe", "https://ask.fsis.usda.gov/article/Como-se-conserva-inocuo-el-almuerzo-en-una-lonchera-o-bolsa")}">{t("USDA guidance on packing a cold lunch", "Guía del USDA para llevar comida fría")} <span aria-hidden="true">↗</span></a></p></div></section>
<footer class="bw-next"><div><h2>{t("Sketch your own dinner week.", "Arma tu propio menú semanal.")}</h2>
<p>{t("Choose dinners by day in the free weekly planner in your browser.", "Elige la cena de cada día con el planificador semanal gratuito en tu navegador.")}</p></div>
{link("meals", "Plan my own dinner week", "Arma tu propio menú semanal", "#weekly-menu")}</footer>
{stories.guide_end(locale, "batch")}
</article>'''
