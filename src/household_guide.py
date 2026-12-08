"""Household Annual, named adult planners, and two native dinner-planning examples."""

from html import escape

from free_plan import plan_choices
from responsive_media import screen_sources
from routes import local, route


def metadata(locale):
    return (
        local(locale, "Household Annual for family meal planning on iPhone", "Plan Hogar anual para planear las comidas en familia"),
        local(locale,
              "Compare Free with Household Annual for iPhone. See the U.S. annual price, what two adults can plan together and who confirms changes to the grocery list.",
              "Con el plan Hogar para iPhone, dos personas adultas pueden volver a usar un menú semanal. Quita dos cenas del ejemplo. En México aún no se puede contratar."),
    )


def cupboard_check(locale):
    def t(en, es):
        return local(locale, en, es)

    replies = (
        ("enough", t("Enough", "Alcanza"),
         t("There’s a full kilo at home.", "Hay un kilo entero en casa."),
         t("Ana replies “Enough.” She can add the amount she found, 1 kg. That covers both meals. You can mark her reply reviewed and decide whether you still want rice for this shop. The reply itself leaves both bags on the list.",
           "Ana responde «Alcanza». Si quiere, puede anotar que encontró 1 kg. Con eso salen las dos comidas. Puedes marcar la respuesta como revisada y decidir si aún quieres comprar arroz. Las dos bolsas siguen en la lista hasta que tú la cambies.")),
        ("low", t("Running low", "Queda poco"),
         t("One 500 g bag would cover the gap.", "Con una bolsa de 500 g completas el kilo."),
         t("Ana replies “Running low” and adds 500 g as the amount on hand. You still need 500 g. Open “Review this grocery,” change the planned bags from two to one, and review and confirm that change.",
           "Ana responde «Queda poco» y anota que hay 500 g en casa. Faltan otros 500 g. En «Revisar este artículo» puedes pasar de dos bolsas a una. Revisa y confirma el cambio para actualizar la lista.")),
        ("unknown", t("Can’t check", "No puedo revisar"),
         t("The amount at home is still unknown.", "Sigue sin saberse cuánto hay en casa."),
         t("Ana can’t check the shelf. You can leave the two bags on the list and check later. If the two hours pass without a reply, the question expires and the amount remains unknown.",
           "Ana no puede revisar la alacena. Puedes dejar las dos bolsas en la lista y comprobar después cuánto queda. Si pasan las dos horas sin respuesta, la pregunta vence y la cantidad sigue sin conocerse.")),
    )
    controls = "".join(
        f'<label><input type="radio" name="cupboard-reply" id="cupboard-{key}" value="{key}" aria-controls="cupboard-result-{key}"'
        f'{" checked" if key == "low" else ""}><span>{label}</span></label>'
        for key, label, _, _ in replies
    )
    results = "".join(
        f'<section class="hh-reply-outcome" id="cupboard-result-{key}"><h3>{heading}</h3><p>{body}</p></section>'
        for key, _, heading, body in replies
    )
    return f'''<section class="hh-cupboard" id="cupboard-check" aria-labelledby="hh-cupboard-title">
<div class="hh-cupboard-intro"><p class="hh-eyebrow">{t("U.S. iPhone example · A cupboard check", "Ejemplo de Estados Unidos · Una consulta de despensa en el iPhone")}</p>
<h2 id="hh-cupboard-title">{t("“Are we running low on rice?”", "«¿Nos queda arroz?»")}</h2>
<p>{t("You’re in the rice aisle and Ana is at home. You need 1 kg for two meals. Your list has two 500 g bags, but Ana can check the cupboard before you buy.", "Estás en el pasillo del arroz y Ana está en casa. Necesitas 1 kg para dos comidas. Llevas dos bolsas de 500 g en la lista, pero Ana puede mirar en la alacena antes de que las compres.")}</p>
<p>{t("In <strong>Dinner and cupboard questions</strong>, the assigned shopper selects “Check one ingredient” and chooses rice from the shared draft list. Only Ana receives the question about the rice. Both adults need active, named Household planning seats and access to this shop. The question expires in two hours.", "En <strong>Preguntas sobre la cena y la despensa</strong>, quien tiene la compra a su cargo elige «Revisar un ingrediente» y selecciona el arroz del borrador de la lista compartida. Solo Ana recibe la pregunta sobre el arroz. Las dos personas necesitan un lugar activo a su nombre en el plan Hogar y acceso a esa compra. La pregunta vence en dos horas.")}</p></div>
<div class="hh-cupboard-choice"><fieldset><legend>{t("Try Ana’s reply", "Prueba una respuesta de Ana")}</legend>
<div class="hh-reply-options">{controls}</div></fieldset>
<div class="hh-reply-results" role="status" aria-atomic="true">{results}</div>
<a class="text-link" href="{route("restock", locale)}">{t("Check what to buy from my own cupboard count", "Calcular qué comprar con lo que conté en mi alacena")} →</a></div></section>'''


def saved_week(locale):
    def t(en, es):
        return local(locale, en, es)

    controls = "".join(
        f'<label><input type="checkbox" id="saved-{day}" value="{day}" aria-controls="saved-week-result">'
        f'<span>{label} <small>300 g</small></span></label>'
        for day, label in (("tuesday", t("Tuesday dinner", "Cena del martes")), ("thursday", t("Thursday dinner", "Cena del jueves")))
    )
    results = (
        ("all", "1,000 g", t("2 bags", "2 bolsas"),
         t("All three dinners are still in the plan. Two 500 g bags cover the full kilo.", "Las tres cenas siguen en el menú. Dos bolsas de 500 g completan el kilo.")),
        ("single", "700 g", t("2 bags", "2 bolsas"),
         t("One dinner drops out of the preview. A single 500 g bag would leave you 200 g short.", "Con una cena menos, todavía faltan 200 g si compras una sola bolsa de 500 g.")),
        ("both", "400 g", t("1 bag", "1 bolsa"),
         t("Wednesday gets 100 g, the separate list item keeps 100 g, and lunch keeps its 200 g. One 500 g bag covers all three.", "Quedan 100 g para el miércoles, 100 g que anotaste por separado y 200 g para el almuerzo. Con una bolsa de 500 g alcanza.")),
    )
    outcomes = "".join(
        f'<div class="hh-week-outcome hh-week-{state}"><strong>{amount} · {packs}</strong><p>{explanation}</p></div>'
        for state, amount, packs, explanation in results
    )
    return f'''<section class="hh-week" id="saved-week" aria-labelledby="hh-week-title">
<h2 id="hh-week-title">{t("Rice to buy", "Arroz por comprar")}</h2>

<p class="hh-recipe-count">{t("Mar needs 1,000 g of rice, sold in 500 g bags. Try skipping one dinner, then both. Each one takes 300 g off her list. When can she buy one fewer bag?", "En este ejemplo de Estados Unidos, Mar necesita un kilo de arroz y las bolsas son de medio kilo. Quita una cena y luego las dos. Cada cena lleva 300 g. ¿Cuándo le alcanza con una sola bolsa?")}</p>
<div class="hh-week-panel"><fieldset><legend>{t("Which dinners will you skip?", "¿Qué cenas vas a quitar?")}</legend>
<div class="hh-week-choices">{controls}</div></fieldset>
<div class="hh-week-result" id="saved-week-result" role="status" aria-atomic="true"><p class="hh-eyebrow">{t("Mar’s shopping list", "Lista del súper de Mar")}</p>{outcomes}</div></div>
<details class="hh-week-permissions"><summary>{t("Who can change the shared list?", "¿Quién puede cambiar la lista compartida?")}</summary><p class="hh-week-role">{t("Go online while the shared shopping list is still a draft. The shopper in charge can preview which dinners can come off the menu. The other adult can look, too, if they have permission to plan meals for this trip. Both adults need an active Household seat to preview changes. Protected dinners stay on the menu. Only the shopper sees the new pack count and can confirm the removals.", "Abre la lista compartida mientras siga en borrador y tengas conexión. Quien hace el súper puede ver qué cenas se pueden quitar. La otra persona también puede verlas si tiene permiso para planear las comidas de esa compra. Para ver los cambios, las dos personas necesitan un lugar activo en el plan Hogar. Las cenas protegidas se quedan en el menú. Solo quien tiene la compra a su cargo ve cuántas bolsas comprar y puede confirmar el cambio.")}</p></details></section>'''



def render(locale):
    def t(en, es):
        return local(locale, en, es)

    home = route("home", locale)
    planner = route("meals", locale) + "#weekly-menu"
    support = t("https://help.roominthecart.com/support?lang=en#household-en",
                "https://help.roominthecart.com/support?lang=es#household-es")
    stem = "09-three-dinners"
    capture = f"/assets/screens/{locale}/{stem}.webp"
    lunch_capture = f"/assets/screens/{locale}/10-reserved-lunch.webp"
    alt = t("Shopping list for three dinners. Arroz, Tacos and Bean soup on December 2–4. Known grocery subtotal USD 7.20. One grocery has no price.",
            "Lista del súper para tres cenas. Arroz, Tacos y Bean soup (sopa de frijoles) del 2 al 4 de diciembre. Subtotal conocido de USD 7.20. Falta un precio.")
    lunch_alt = t("The planner shows three saved recipes selected and one serving of Arroz reserved for lunch.",
                  "El planificador muestra tres recetas seleccionadas y una porción de arroz apartada para el almuerzo.")
    terms_url = f"/assets/screens/{locale}/household-membership"
    terms_alt = t("iPhone membership screen. The payer can assign both seats to other adults. Shop access and budgets are separate. The pantry stays private and the screen lists the Free tools.",
                  "Membresía del hogar en el iPhone. Quien paga puede asignar ambos lugares a otras personas adultas. El acceso a las compras y los presupuestos se administra por separado. La despensa sigue privada. Debajo se muestran las herramientas gratuitas.")
    rice_price = t("USD 2.00", "MXN 32.00")
    two_bags = t("USD 4.00", "MXN 64.00")
    jobs = (
        (t("Save the dinners on repeat", "Guarda las cenas que repiten"),
         t("Keep Monday tacos and Wednesday soup as a rotation. Pick the nights you want this week. If Wednesday is busy, the saved rotation is ready to use again next week.",
           "Guarda los tacos del lunes y la sopa del miércoles como un menú que puedes repetir. Elige qué noches usar esta semana. Si el miércoles tienes otros planes, el menú guardado seguirá listo para la siguiente.")),
        (t("Find out who needs a plate", "Pregunta a quién le guardas un plato"),
         t("On an eligible shared trip, the shopper can ask the other named planner about one dinner or one ingredient. A “Save me a plate” reply tells the shopper which portions to review.",
           "Si ambos tienen acceso a la misma compra, quien hace el súper puede preguntarle a la otra persona por una cena o un ingrediente. Si responde «Guárdame un plato», pueden revisar cuántas porciones preparar.")),
        (t("Recover dinner after pickup", "Resuelve la cena si el pedido llega incompleto"),
         t("If a grocery is missing, the shopper can review a previously accepted backup dinner against what actually came home, the time left and any extra trip. The shopper confirms the change.",
           "Si faltó un producto, quien hizo el pedido puede revisar una cena de respaldo que ya había aceptado. Comprueba qué llegó, cuánto tiempo queda y si hace falta otra vuelta al súper antes de confirmar.")),
    )
    cooking = (
        (t("Cook twice for the week", "Cocina dos veces para toda la semana"),
         t("In your private draft shop, pick two cooking days, choose a saved recipe for each and enter the dinner and lunch portions needed each day. After cooking, record what you actually made to see which meals still need portions.",
           "En el borrador de tu compra privada, elige dos días para cocinar, una receta guardada para cada día y cuántas porciones necesitas a diario para la cena y el almuerzo. Registra cuántas salieron y verás para qué comidas todavía faltan porciones.")),
        (t("Give the cook just the changes", "Avísale a quien cocina qué cambió"),
         t("With an active U.S. planning seat and access to the shared shop, compare the instructions you previously sent to that cook with today’s version. Review the changes before sending a correction.",
           "Con un lugar activo en el plan de Estados Unidos y acceso a esa compra, compara las instrucciones que le mandaste a quien cocina con la versión de hoy. Revisa los cambios antes de enviar una corrección.")),
    )
    job_markup = "".join(f"<li><h3>{title}</h3><p>{description}</p></li>" for title, description in jobs)
    cooking_markup = "".join(f"<details><summary>{title}</summary><p>{detail}</p></details>" for title, detail in cooking)
    availability_url = f"{home}#hp-app-title"
    us_price = ""
    web_entry = ""
    demo_style = "button"
    if locale == "es-MX":
        offer = '<p class="hh-local-status"><strong>En México todavía no se puede contratar el plan Hogar.</strong> El lanzamiento de la app gratuita para iPhone está previsto, con fecha por anunciar.</p>'
        web_entry = f'<a class="button" href="{planner}">Probar el planificador web gratis</a>'
        demo_style = "button hh-demo-link"
        availability_link = f'<a href="{availability_url}">Consulta la disponibilidad para iPhone</a>'
        us_price = '<details class="hh-us-price"><summary>Precio del plan en Estados Unidos</summary><p>USD 49.99 al año en Estados Unidos. Apple mostrará el precio antes de la compra.</p></details>'
    else:
        offer = '<p class="hh-local-status"><strong>Planned U.S. price · USD 49.99 per year.</strong> Apple will show the final price before purchase.</p>'
        availability_link = f'<a href="{availability_url}">Check iPhone availability</a>'
        offer += '<p class="hh-preview-note">The free app is planned for both the U.S. and Mexico. New Household subscriptions are planned only for the U.S. App Store.</p>'
    return f'''<article class="hh-guide wrap">
<nav class="hh-crumb" aria-label="{t("Breadcrumb", "Ruta de navegación")}"><a href="{home}">{t("Home", "Inicio")}</a> / {t("Household Annual", "Plan Hogar anual")}</nav>
<div class="hh-hero">
<header class="hh-offer"><p class="hh-eyebrow">{t("Household Annual for iPhone", "Plan Hogar anual para iPhone")}</p>
<h1>{t("Save this week’s dinners <em>for next time</em>", "Guarden el menú de una semana <em>para repetirlo</em>")}</h1>
<p class="hh-seat">{t("One subscription covers up to two named adult planners. If Tuesday’s dinner is off, check how much rice still belongs on the list. The person doing the shopping confirms the change.", "Una suscripción incluye hasta dos lugares, cada uno a nombre de una persona adulta. Si ya no van a cenar en casa el martes, revisen cuánto arroz les falta comprar. Quien haga el súper confirma el cambio.")}</p>
<div class="hh-region">{offer}{us_price}</div>
<div class="hh-entry-actions">{web_entry}<a class="{demo_style}" href="#saved-week">{t("See how many bags of rice to buy", "Ver cuántas bolsas de arroz comprar")} <span aria-hidden="true">↓</span></a>
<a href="#hh-plans">{t("Compare Free and Household", "Comparar el plan gratis y el plan Hogar")}</a></div>
</header>
{saved_week(locale)}
<div class="hh-market"><nav class="hh-offer-links" aria-label="{t("Plan details", "Detalles del plan")}">{availability_link}<a href="#hh-billing">{t("Seats and billing", "Lugares y cobros")}</a></nav></div></div>
<section class="hh-compare" id="hh-plans" aria-labelledby="hh-plans-title">
<h2 id="hh-plans-title">{t("One dinner or a saved week?", "¿Una cena o un menú para repetir?")}</h2>
{plan_choices(locale)}
<nav class="hh-plan-links" aria-label="{t("Explore the plans", "Explora los planes")}"><a href="{route("free", locale)}">{t("Explore Free on iPhone", "Conoce el plan gratuito para iPhone")}</a><a href="#hh-seats">{t("Who can use the two seats?", "¿Quién puede usar los dos lugares?")}</a></nav>
<details class="hh-picking" id="hh-free-picking" data-language-detail><summary>{t("Can we share a list with Free?", "¿Podemos compartir la lista con el plan gratis?")}</summary>
<p>{t("Send a dated copy for a separate errand. Where shared picking is enabled for a U.S. household, the assigned shopper can also give one other eligible adult items to pick until access expires. The shopper still controls checkout.", "Manda una copia con fecha a quien vaya a hacer una compra por su cuenta. En los hogares de Estados Unidos que tengan habilitada la compra compartida, quien hace el súper también puede asignar productos a otra persona adulta autorizada hasta que venza el permiso. Quien tiene la compra a su cargo sigue controlando el pago.")}</p>
<a href="{route("shared", locale)}#picking">{t("Try the iPhone sharing example", "Prueba el ejemplo de la lista compartida en iPhone")}</a></details>
<a class="hh-web-plan" href="{planner}">{t("Try your own menu in the free web planner", "Arma tu menú en el planificador web gratuito")}</a></section>
<section class="hh-proof" id="hh-basket" aria-labelledby="hh-proof-title">
<div><p class="hh-eyebrow">{t("Inside the iPhone app", "Dentro de la app para iPhone")}</p>
<h2 id="hh-proof-title">{t("Make one grocery list for three dinners", "Haz una sola lista del súper para tres cenas")}</h2>
<p>{t("Pick a saved recipe for each of three open nights. The app adds up each ingredient across the recipes, including extra lunch portions. Review the amounts before adding anything to your list. This feature works in a private grocery list you’re still planning, with an active U.S. Household seat and permission to see the budget.", "Elige una receta guardada para cada una de tres noches libres. La app suma las cantidades de cada ingrediente, incluidas las porciones extra para el almuerzo. Revisa cuánto necesitas antes de agregarlo a tu lista. Esta función requiere una lista privada que sigas preparando, un lugar activo en el plan Hogar de Estados Unidos y permiso para ver el presupuesto.")}</p>
<p>{t("In the US example, the list already needs 8 peppers. The dinners add 12. That means three packs of eight in all. The planner shows a known grocery subtotal of USD 7.20 and flags the missing price for beans.", "En este ejemplo de Estados Unidos, la lista ya pide 8 pimientos. Las cenas llevan otros 12. En total se necesitan tres paquetes de ocho. El subtotal conocido de la compra es de USD 7.20 y el planificador indica que falta el precio de los frijoles.")}</p>
<p>{t("Swap one dinner to try a different combination, or review the proposed additions before you confirm. The grocery estimate comes before tax, fees and pantry deductions.", "Cambia una cena para probar otra combinación o revisa qué se agregará antes de confirmar. La estimación todavía no incluye impuestos ni cargos y se calcula antes de descontar lo que hay en la despensa.")}</p>
<a class="text-link" data-zoom data-zoom-alt="{escape(lunch_alt)}" href="{lunch_capture}">{t("See the serving saved for lunch", "Ver la porción apartada para el almuerzo")} <span aria-hidden="true">↗</span></a>
<details class="hh-rice-example"><summary>{t("Try the rice example with food from home", "Prueba el ejemplo con el arroz que tienes en casa")}</summary>
<div class="hh-ledger">
<h3>{t("Rice for three dinners", "Arroz para tres cenas")}</h3>
<dl><div><dt>{t("Tuesday + Wednesday + Thursday", "Martes + miércoles + jueves")}</dt><dd>300 + 400 + 300 g</dd></div>
<div><dt>{t("In the pantry", "En la despensa")}</dt><dd>500 g</dd></div>
<div><dt>{t("Set aside for lunch", "Apartados para el almuerzo")}</dt><dd>200 g</dd></div></dl>
<p class="hh-tally"><strong>2</strong><span>{t("bags of 500 g to buy", "bolsas de 500 g por comprar")}<small>{t("Rice subtotal", "Subtotal del arroz")} · {two_bags}</small></span></p>
<details class="hh-what-if"><summary>{t("What if we eat out on Thursday?", "¿Y si el jueves cenamos fuera?")}</summary>
<p><strong>{t("Buy one 500 g bag", "Compra una bolsa de 500 g")} · {rice_price}.</strong>
{t("The two dinners need 700 g. You can use 300 g from home, leaving 400 g to buy. Lunch keeps its full 200 g.", "Las dos cenas llevan 700 g. Puedes usar 300 g de casa, así que te faltan 400 g. Los 200 g del almuerzo siguen apartados.")}</p></details>
<p class="hh-small">{t("Example shelf price per bag", "Precio de ejemplo por bolsa")} · {rice_price}. {t("Coffee on the list still needs a price.", "Todavía falta el precio del café en la lista.")}</p>
</div></details></div>
<figure class="hh-capture"><a data-zoom data-zoom-alt="{escape(alt)}" href="{capture}"><span class="hh-screen"><img {screen_sources(locale, stem, "(max-width: 720px) 85vw, 360px")} width="1206" height="2622" loading="lazy" decoding="async" alt="{escape(alt)}"></span>
<span>{t("Enlarge the iPhone screen", "Ampliar la pantalla del iPhone")} <span aria-hidden="true">↗</span></span></a>
<figcaption>{t("US example with sample grocery prices.", "Ejemplo en dólares de Estados Unidos. Las recetas conservan sus nombres guardados.")}</figcaption></figure>
</section>
<nav class="hh-choices" aria-label="{t("Explore Household examples", "Explora los ejemplos del plan Hogar")}">
<a href="#shared-week-costs">{t("Check the week’s costs", "Revisar el costo de la semana")} <span aria-hidden="true">↓</span></a>
<a href="#cupboard-check">{t("Ask what’s in the cupboard", "Preguntar qué hay en la alacena")} <span aria-hidden="true">↓</span></a>
<a href="{route("pickup", locale)}#backup-dinner">{t("Compare two backup dinners after pickup", "Compara dos cenas si faltó algo en el pedido")} <span aria-hidden="true">→</span></a>
<a href="#hh-kitchen-title">{t("Plan portions and leftovers", "Planear porciones y sobrantes")} <span aria-hidden="true">↓</span></a></nav>

<details class="hh-costs"><summary>{t("What did the saved week cost?", "¿Cuánto costó el menú que guardamos?")}</summary>
<div id="shared-week-costs"><h3>{t("The shopper’s cost history", "El historial de costos de quien hace la compra")}</h3>
<p>{t("Say you repeat a saved week. Your original basket had one USD 3 bag of rice, two USD 2 cans of beans and coffee with no price. That’s USD 7 known across two of three grocery lines. In an accepted revision you added a second bag of rice. The same priced groceries now add up to USD 10, a USD 3 increase. The coffee price is still missing.", "Supón que repites un menú guardado. La lista original tenía una bolsa de arroz de MXN 30, dos latas de frijoles de MXN 20 cada una y café sin precio. Conoces el precio de dos de los tres productos y suman MXN 70. En un cambio que aceptaste se agregó otra bolsa de arroz. Esos mismos productos ahora suman MXN 100, un aumento de MXN 30. Todavía falta el precio del café.")}</p>
<p>{t("Check the reported charges separately. A posted charge of USD 15 and a posted credit of USD 2 leave USD 13 charged. A USD 4 hold is pending and stays out of that amount.", "Revisa por separado los cargos registrados. Un cargo aplicado de MXN 150, menos un abono aplicado de MXN 20, deja MXN 130 cobrados. Una retención pendiente de MXN 40 queda fuera de ese importe.")}</p>
<p>{t("In the shared week’s cost history, the assigned shopper needs an active Household seat. The second named planner also needs permission to see this shop’s budget. If the household adopted their store quote and the items and quantities match, they can see its subtotal. The shopper’s individual pack prices stay private.", "Para consultar los costos de esa semana compartida, quien hace la compra necesita un lugar activo en el plan Hogar. La otra persona que planea también necesita permiso para ver el presupuesto de esa compra. Si el hogar eligió su cotización y coinciden los productos y las cantidades, puede ver el subtotal. Los precios por paquete de quien hace la compra son privados.")}</p></div></details>
{cupboard_check(locale)}
<section class="hh-routines" aria-labelledby="hh-routines-title"><h2 id="hh-routines-title">{t("When you plan with another adult", "Cuando planeas con otra persona")}</h2><ul>{job_markup}</ul>
<p class="hh-more"><a class="text-link" href="{route("shared", locale)}">{t("Follow a family’s grocery request from the list to the aisle", "Sigue la petición de una familia desde la lista hasta el pasillo")} <span aria-hidden="true">→</span></a>
<a class="text-link" href="{route("pickup", locale)}">{t("Follow a pickup that came home short", "Ver qué hacer cuando el pedido llega incompleto")} <span aria-hidden="true">→</span></a></p></section>
<section class="hh-cooking" aria-labelledby="hh-kitchen-title"><h2 id="hh-kitchen-title">{t("From the plan to the kitchen", "Del menú a la cocina")}</h2><div>
<details><summary>{t("Which pair of dinners needs another pack?", "¿Para qué par de cenas hace falta otro paquete?")}</summary><div id="hh-dinner-pairings">
<p>{t("Keep Monday’s quesadillas for two. On Tuesday, the plan calls for tacos for two. In Dinners, choose Tuesday as the night to compare and find an accepted recipe you haven’t picked for this shop, such as tortilla soup. Review the tortilla matches and the rest of the basket.", "Deja las quesadillas del lunes para dos. Para el martes tenías pensados tacos para dos. En Cenas, elige comparar la cena del martes y busca una receta que ya aceptaste pero que aún no hayas elegido para esta compra, como sopa de tortilla. Revisa que las recetas usen las mismas tortillas y comprueba el resto de la lista.")}</p>
<p>{t("You counted 8 tortillas and promised 2 for lunch, leaving 6 for dinner. Quesadillas (4) and tacos (6) need 10, so buy one four-pack. Quesadillas (4) and soup (2) need just the 6 at home. Both plans keep lunch covered.", "Contaste 8 tortillas y apartaste 2 para el almuerzo. Quedan 6 para cenar. Las quesadillas (4) y los tacos (6) necesitan 10, así que hace falta un paquete de 4. Para las quesadillas (4) y la sopa (2) alcanzan las 6 que tienes. En ambos planes se respeta el almuerzo.")}</p>
<p>{t("Suppose the pack is USD 2 and the milk already on the list is USD 3. You have the other dinner ingredients. The priced items add up to USD 5 with tacos or USD 3 with soup. The coffee on the list still needs a price, so neither figure is a final checkout total.", "Supón que el paquete cuesta MXN 16 y la leche que ya estaba en la lista cuesta MXN 24. Tienes los demás ingredientes para las cenas. Lo que ya tiene precio suma MXN 40 con tacos o MXN 24 con sopa. Todavía falta el precio del café de la lista, así que ambos totales son parciales.")}</p>
<p>{t("An adult with an active Household planning seat and budget access can compare the pairings for their shop. The comparison leaves the plan as it is. Changing Tuesday’s dinner takes a separate review and confirmation.", "Una persona adulta con un lugar activo en el plan Hogar y acceso al presupuesto de la compra puede comparar las combinaciones. Al comparar, el menú sigue como estaba. Si decides cambiar la cena del martes, revisa y confirma ese cambio por separado.")}</p></div></details>
{cooking_markup}
<details><summary>{t("Which two dinners could use the zucchini first?", "¿En qué dos cenas puedes usar primero las calabacitas?")}</summary><div id="hh-use-soon">
<p>{t("The household fridge has 600 g of zucchini marked to use first tomorrow. With 100 g reserved for lunch, 500 g are available. In Household Tonight, a planner with an active seat and shared pantry access can select that batch under Use soon across two dinners.", "En el refri del hogar hay 600 g de calabacitas con fecha para usarlas primero mañana. Ya apartaron 100 g para el almuerzo, así que quedan 500 g disponibles. Con un lugar activo en el plan Hogar y acceso a la despensa compartida, elige esas calabacitas en la opción Usar pronto en dos cenas.")}</p>
<p>{t("Say two reviewed recipes also have their other ingredients covered. Monday’s vegetable skillet uses 200 g of zucchini, leaving 300 g. Tuesday’s soup uses 250 g more. The preview shows 50 g still available after both dinners, with the lunch portion still set aside.", "Supón que ya revisaron dos recetas y tienen sus demás ingredientes. Las verduras salteadas del lunes llevan 200 g de calabacitas y quedan 300 g. La sopa del martes lleva otros 250 g. La vista previa muestra que después de ambas cenas quedarían 50 g disponibles, además de los 100 g apartados para el almuerzo.")}</p>
<p>{t("The assigned shopper with this planning access can review both dinners, choose separate dates and confirm them in a draft shared shop. Pantry counts change when someone records the cooking.", "Quien tiene la compra a su cargo y cuenta con ese acceso puede revisar las dos cenas, elegir un día distinto para cada una y confirmarlas en el borrador de la compra compartida. Las cantidades de la despensa cambian cuando se registra lo que se cocinó.")}</p></div></details>
<details><summary>{t("Who gets the leftover beans on Monday?", "¿Para quién son los frijoles que quedan el lunes?")}</summary><div id="hh-leftovers">
<p>{t("Suppose you count three leftover portions of beans and put them in the fridge. When you record cooking for a placed shared shop, an active Household seat and permission to record that meal let you reserve portions for another meal shown in the app.", "Supón que te sobraron tres porciones de frijoles y las guardaste en el refri. Al registrar lo que cocinaste para un pedido compartido que ya se hizo, puedes apartar porciones para otra comida que aparezca en la app si tienes un lugar activo en el plan Hogar y permiso para registrar esa comida.")}</p>
<p>{t("For example, Monday’s lunch is listed for Ana’s group and needs one portion of beans. Select that meal and group, set aside one portion and save. One of the three fridge portions is now reserved for Monday. Two are still unassigned.", "Por ejemplo, el almuerzo del lunes figura a nombre del grupo de Ana y necesita una porción de frijoles. Elige esa comida y ese grupo, aparta una porción y guarda el cambio. De las tres que pusiste en el refri, una ya está destinada al lunes y dos siguen sin asignar.")}</p></div></details>
<p class="hh-more"><a class="text-link" href="{route("batch", locale)}">{t("See which lunches and dinners two cooking days cover", "Ve para qué almuerzos y cenas alcanza con dos días de cocina")} <span aria-hidden="true">→</span></a></p></div></section>
<section class="hh-questions" id="hh-billing" aria-labelledby="hh-billing-title"><h2 id="hh-billing-title">{t("Membership and billing", "Membresía y cobros")}</h2>
<div class="hh-faq"><details><summary>{t("Where do I find the offer?", "¿Dónde encuentro la suscripción?")}</summary>
<p>{t("Household is planned for the United States first. If the offer is available to you, open Settings → Household membership on iPhone. Sign in with an eligible adult account and select your household. Apple shows the annual price for your storefront and the charge due before you confirm.", "El plan Hogar está previsto primero para Estados Unidos. Si está disponible para ti, abre Configuración → Membresía del hogar en el iPhone. Inicia sesión con una cuenta de adulto elegible y selecciona tu hogar. Apple muestra el precio anual para tu región y el importe que pagarás antes de confirmar.")}</p></details>
<details><summary>{t("Who can use the two planning seats?", "¿Quién puede usar los dos lugares de planificación?")}</summary>
<p id="hh-seats">{t("The purchaser can assign, transfer or remove the two named seats in Room in the Cart. Both can go to other adults. Apple Family Sharing is turned off for this subscription. Each person’s pantry starts private. You choose which groceries to share.", "Quien paga puede asignar, transferir o retirar los dos lugares en Room in the Cart. Puede dar ambos a otras personas adultas. Compartir en familia de Apple está desactivado para esta suscripción. Tu despensa empieza como privada. Tú eliges qué alimentos compartes.")}</p></details>
<details><summary>{t("Can we plan for a family of four?", "¿Podemos planear para una familia de cuatro?")}</summary>
<p>{t("Yes. Two adults can hold the planning seats and plan dinner for four. For example, in a batch-cooking week, enter four dinner portions and two lunch portions for the next day.", "Sí. Dos personas adultas pueden tener los lugares de planificación y planear la cena para cuatro. Por ejemplo, si van a cocinar para varios días, pueden indicar cuatro porciones para la cena y dos para el almuerzo del día siguiente.")}</p></details>
<details><summary>{t("Does a second planner get my private pantry?", "¿La otra persona puede ver mi despensa privada?")}</summary>
<p>{t("Your pantry starts private. Joining a household or receiving a seat leaves it on your phone. Sharing food with the household is a separate choice. You can check which shop, groceries and budget a person may access.", "Tu despensa empieza como privada. Aunque te unas a un hogar o recibas un lugar, sigue en tu iPhone. Tú decides si compartes alimentos con el hogar. Puedes revisar a qué compra, productos y presupuesto tiene acceso cada persona.")} <a href="{route("features", locale)}#permission-help">{t("Find the permissions guide", "Consulta la guía de permisos")}</a></p></details>
<details><summary>{t("Who can change a shared shop?", "¿Quién puede cambiar una compra compartida?")}</summary>
<p>{t("Where connected family requests are available, an authorized contributor can send a request on Free. Shop access, budget access and shopper approval are separate permissions. With access to the shared meal plan, the second planner can propose moving dinner to another night. The assigned shopper reviews and applies the change.", "Si las solicitudes del hogar están disponibles, quien tiene permiso para colaborar puede hacer una solicitud con el plan gratuito. El acceso a una compra, el permiso para ver su presupuesto y la autorización para aprobar cambios se asignan por separado. Con acceso al menú compartido, la otra persona puede proponer cambiar una cena de día. Quien está a cargo de la compra revisa y aplica el cambio.")}</p></details>
<details><summary>{t("Can I look up a price another shopper recorded?", "¿Puedo consultar un precio que anotó otra persona?")}</summary>
<p>{t("In an eligible U.S. shared shop, an adult with permission to view a saved price can open the record. For example, they can check whether the oats came in a 12 oz pack. Only the assigned shopper can record a new observed price. Comparing a basket across shops also requires a planning seat and budget access for each shop.", "En una compra compartida elegible de Estados Unidos, quien tenga permiso para consultar un precio guardado puede abrir el registro. Por ejemplo, puede comprobar si la avena venía en un paquete de 12 oz. Solo quien está a cargo de la compra puede anotar un precio nuevo. Comparar una canasta entre tiendas requiere un lugar de planificación y permiso para ver el presupuesto de cada compra.")} <a href="{route("pricebook", locale)}#compare-basket">{t("Compare a basket of saved prices", "Compara una canasta con precios guardados")}</a></p></details>
<details><summary>{t("How do renewal and restore work?", "¿Cómo renuevo o restauro la compra?")}</summary>
<p>{t("The plan renews yearly until the payer cancels in Apple Subscriptions. To restore a purchase, the payer opens the original household and chooses Restore Purchases with the Apple Account that paid. Another seated adult can refresh their own planning access. If paid access ends, private Free work and personal exports remain available.", "La suscripción se renueva cada año hasta que quien paga la cancele en Suscripciones de Apple. Para restaurar una compra válida, esa persona abre el hogar original y elige Restaurar compras con la cuenta de Apple que pagó. La otra persona con un lugar asignado puede actualizar su propio acceso. Si termina la suscripción, conservas tus datos privados del plan gratis y puedes exportarlos.")}</p></details></div>
<details class="hh-membership-screen"><summary>{t("See the membership screen on iPhone", "Ver la pantalla de membresía en el iPhone")}</summary><figure class="hh-terms-screen"><a href="{terms_url}.webp" data-zoom data-zoom-alt="{escape(terms_alt)}">
<img src="{terms_url}-detail.webp" width="850" height="{t(550,635)}" alt="{escape(terms_alt)}" loading="lazy" decoding="async">
<span>{t("Enlarge the membership screen", "Ampliar la pantalla de membresía")} <span aria-hidden="true">↗</span></span></a>
<figcaption><strong>{t("Before you sign in", "Antes de iniciar sesión")}</strong>
{t("Here’s the membership screen on iPhone. It explains who can use the two seats and which tools you can use for free. The App Store price was unavailable on this device.", "Así se ve la membresía en el iPhone. La pantalla explica quién puede usar los dos lugares y qué herramientas puedes usar gratis. El precio del App Store no estaba disponible en este dispositivo.")}</figcaption></figure></details>
<p class="hh-more"><a class="text-link" href="{support}">{t("Get membership help", "Consultar la ayuda de la membresía")} <span aria-hidden="true">↗</span></a>
<a class="text-link" href="{home}#hp-app-title">{t("Check iPhone availability", "Consultar la disponibilidad para iPhone")} <span aria-hidden="true">→</span></a></p>
</section></article><script src="/assets/household-guide.js" defer></script>'''
