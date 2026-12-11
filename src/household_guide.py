"""Household Annual, named adult planners, and two native dinner-planning examples."""

from html import escape

from free_plan import plan_choices, plan_detail, plan_scene
from responsive_media import screen_sources
from routes import local, route


def metadata(locale):
    return (
        local(locale, "Household Annual for family meal planning on iPhone", "Plan Hogar anual para planear las comidas en familia"),
        local(locale,
              "Choose a backup when a grocery is sold out, plan meals together and compare Free with Household Annual. Check the planned U.S. price, adult roles and Mexico availability.",
              "Ve cómo pedir otra avena si se acaba la de siempre, quién puede planear y quién paga. Consulta el precio previsto en Estados Unidos y la disponibilidad en México."),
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
<div class="hh-cupboard-intro"><p class="hh-eyebrow">{t("A cupboard check · U.S. example", "Consulta la despensa · Ejemplo de EE. UU.")}</p>
<h2 id="hh-cupboard-title">{t("“Are we running low on rice?”", "«¿Nos queda arroz?»")}</h2>
<p>{t("You’re in the rice aisle and Ana is at home. You need 1 kg for two meals. Your list has two 500 g bags, but Ana can check the cupboard before you buy.", "Estás en el pasillo del arroz y Ana está en casa. Necesitas 1 kg para dos comidas. Llevas dos bolsas de 500 g en la lista, pero Ana puede mirar en la alacena antes de que las compres.")}</p>
<p>{t("Open <strong>Dinner and cupboard questions</strong>. As the shopper, choose “Check one ingredient” and tap rice on the shared draft list. Only Ana gets the question. Each of you needs an active planning seat in your name and access to this trip. Ana has two hours to reply.", "Abre <strong>Preguntas sobre la cena y la despensa</strong>. Si llevas la compra, toca «Revisar un ingrediente» y elige el arroz de la lista compartida en borrador. Solo Ana recibe la pregunta. Ambas necesitan un lugar activo a su nombre en Hogar y acceso a esa compra. Ana tiene dos horas para responder.")}</p></div>
<div class="hh-cupboard-choice"><fieldset><legend>{t("Try Ana’s reply", "Prueba una respuesta de Ana")}</legend>
<div class="hh-reply-options">{controls}</div></fieldset>
<div class="hh-reply-results" role="status" aria-atomic="true">{results}</div>
<a class="text-link" href="{route("restock", locale)}">{t("Try my own pantry count", "Calcular con mi despensa")} →</a></div></section>'''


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
         t("One 500 g bag would leave you 200 g short. Lunch still has its 200 g.", "Con una cena menos, todavía faltan 200 g si compras una sola bolsa de 500 g.")),
        ("both", "400 g", t("1 bag", "1 bolsa"),
         t("One bag covers Wednesday, the extra 100 g and all 200 g for lunch. Mar can now confirm the change from two bags to one.", "Una bolsa alcanza para el miércoles, los 100 g extra y los 200 g del almuerzo. Mar ya puede confirmar el cambio de dos bolsas a una.")),
    )
    outcomes = "".join(
        f'<div class="hh-week-outcome hh-week-{state}"><strong>{amount} · {packs}</strong><p>{explanation}</p></div>'
        for state, amount, packs, explanation in results
    )
    return f'''<section class="hh-week" id="saved-week" aria-labelledby="hh-week-title">
<div class="hh-week-setup"><p class="hh-eyebrow">{t("Try a saved week · U.S. example", "Prueba un menú guardado · Ejemplo de EE. UU.")}</p>
<h2 id="hh-week-title">{t("When can Mar buy <em>one fewer bag?</em>", "¿Cuándo puede Mar comprar <em>una bolsa menos?</em>")}</h2>
<p class="hh-recipe-count">{t("Mar needs 1,000 g of rice. The store sells 500 g bags. Tuesday and Thursday each need 300 g. Try skipping one dinner, then both.", "Mar necesita un kilo de arroz. La tienda vende bolsas de 500 g. Las cenas del martes y del jueves llevan 300 g cada una. Prueba quitar primero una y luego las dos.")}</p>
<p>{t("Keep 100 g for Wednesday, 100 g already on the list and 200 g for lunch.", "Conserva 100 g para el miércoles, 100 g que ya estaban en la lista y 200 g para el almuerzo.")}</p></div>
<div class="hh-week-panel"><fieldset><legend>{t("Which dinners will you skip?", "¿Qué cenas vas a quitar?")}</legend>
<div class="hh-week-choices">{controls}</div></fieldset>
<div class="hh-week-result" id="saved-week-result" role="status" aria-atomic="true"><p class="hh-eyebrow">{t("Mar’s preview · Rice to buy", "Vista previa de Mar · Arroz por comprar")}</p>{outcomes}</div></div>
<details class="hh-week-permissions"><summary>{t("Who can change the shared list?", "¿Quién puede cambiar la lista compartida?")}</summary><p class="hh-week-role">{t("Open the shared list online while it’s still a draft. The shopper can see which dinners could come off. So can the other planner if they have permission to plan meals for this trip. Both need active Household seats. Protected dinners stay. Only the shopper sees the new pack count and can confirm the change.", "Abre la lista compartida con conexión mientras siga en borrador. Quien hace el súper puede ver qué cenas se podrían quitar. La otra persona también puede verlas si tiene permiso para planear las comidas de esa compra. Ambas necesitan un lugar activo en Hogar. Las cenas protegidas se quedan. Solo quien lleva la compra ve cuántas bolsas comprar y puede confirmar el cambio.")}</p></details></section>'''



def render(locale):
    def t(en, es):
        return local(locale, en, es)

    home = route("home", locale)
    planner = route("meals", locale) + "#weekly-menu"
    support = t("https://help.roominthecart.com/support?lang=en#household-en",
                "https://help.roominthecart.com/support?lang=es#household-es")
    restore_help = t("https://help.roominthecart.com/support?lang=en#restore-en",
                     "https://help.roominthecart.com/support?lang=es#restore-es")
    renewal_help = t("https://help.roominthecart.com/support?lang=en#renewal-en",
                     "https://help.roominthecart.com/support?lang=es#renewal-es")
    stem = "09-three-dinners"
    capture = f"/assets/screens/{locale}/{stem}.webp"
    lunch_capture = f"/assets/screens/{locale}/10-reserved-lunch.webp"
    alt = t("Shopping list for three dinners. Arroz (rice), Tacos and Bean soup on December 2–4. Known grocery subtotal USD 7.20. One grocery has no price.",
            "Lista del súper para tres cenas. Arroz, Tacos y Bean soup (sopa de frijoles) del 2 al 4 de diciembre. Subtotal conocido de USD 7.20. Falta un precio.")
    lunch_alt = t("Three recipes are selected. Under Existing holds, one serving of Arroz (rice) is reserved for Almuerzo (lunch).",
                  "El planificador muestra tres recetas seleccionadas y una porción de arroz apartada para el almuerzo.")
    terms_url = f"/assets/screens/{locale}/household-membership"
    terms_alt = t("iPhone membership screen. The payer can assign both seats to other adults. Shop access and budgets are separate. The pantry stays private and the screen lists the Free tools.",
                  "Membresía del hogar en el iPhone. Quien paga puede asignar ambos lugares a otras personas adultas. El acceso a las compras y los presupuestos se administra por separado. La despensa sigue privada. Debajo se muestran las herramientas gratuitas.")
    time_screen = f"/assets/screens/{locale}/serve-schedule"
    time_alt = t("Warm the beans from 5:40 to 5:50 p.m. Finish the rice on the same burner from 5:50 to 6 p.m.",
                 "Calienta los frijoles de 5:40 a 5:50 p. m. Termina de cocer el arroz en la misma hornilla de 5:50 a 6 p. m.")
    rice_price = t("USD 2.00", "MXN 32.00")
    two_bags = t("USD 4.00", "MXN 64.00")
    cooking = (
        (t("Cook twice for the week", "Cocina dos veces para toda la semana"),
         t("Open a private shopping list that’s still a draft. Pick two days to cook and a saved recipe for each day. Enter how many dinner and lunch portions you need. After cooking, count what you made to see which meals still need food.",
           "Abre el borrador de una compra privada. Elige dos días para cocinar y una receta guardada para cada día. Anota cuántas porciones necesitas para la cena y el almuerzo. Al terminar, cuenta cuántas salieron para ver en qué comidas falta algo.")),
        (t("Give the cook just the changes", "Avísale a quien cocina qué cambió"),
         t("Open the directions you sent the cook. Compare them with today’s version, then review and send the correction. You need an active U.S. planning seat and access to this shared trip.",
           "Abre las instrucciones que le mandaste a quien cocina. Compáralas con las de hoy y revisa los cambios antes de enviar la corrección. Necesitas un lugar activo en Hogar de EE. UU. y acceso a esa compra.")),
    )
    cooking_markup = "".join(f"<details><summary>{title}</summary><p>{detail}</p></details>" for title, detail in cooking)
    oat_screen = f"/assets/screens/{locale}/oats-substitute"
    oat_alt = t("The iPhone shows Ana’s choice of plain store-brand oats and confirms the household received it.",
                "El iPhone muestra que Ana acepta avena natural de la marca del súper y que el hogar recibió su respuesta.")
    oats = plan_detail(
        f"{oat_screen}.webp", f'src="{oat_screen}-detail.webp" width="720" height="480"',
        oat_alt, t("Enlarge Ana’s request", "Ampliar la solicitud de Ana"), style="se-screen",
    )
    lunch = plan_detail(
        lunch_capture, screen_sources(locale, "10-reserved-lunch",
            "(max-width: 768px) 83vw, 475px", (360, 720)) + ' width="1206" height="2622"',
        t("One serving of rice is set aside for lunch.", "Una porción de arroz apartada para el almuerzo."),
        t("Enlarge the lunch reservation", "Ampliar la reserva del almuerzo"),
        style="hh-held-rice", zoom_alt=lunch_alt,
    )
    subtotal = plan_detail(
        capture, screen_sources(locale, stem, "(max-width: 768px) 83vw, 475px") + ' width="1206" height="2622"',
        t("Known grocery subtotal USD 7.20. One price is missing.", "Subtotal de USD 7.20. Falta un precio."),
        t("Enlarge the dinner list", "Ampliar la lista de cenas"),
        style="hh-subtotal", zoom_alt=alt,
    )
    schedule = plan_detail(
        f"{time_screen}.webp", screen_sources(locale, "serve-schedule-detail",
            "(max-width: 768px) 83vw, 400px", (360, 720)) + ' width="720" height="660"',
        time_alt, t("Enlarge the schedule", "Ampliar el horario"), style="hh-time-screen",
    )
    membership = plan_detail(
        f"{terms_url}.webp", f'src="{terms_url}-detail.webp" width="850" height="{t(550,635)}"',
        terms_alt, t("Enlarge the membership screen", "Ampliar la pantalla de membresía"),
    )
    return f'''<article class="plan-page hh-guide wrap">
<nav class="hh-crumb" aria-label="{t("Breadcrumb", "Ruta de navegación")}"><a href="{home}">{t("Home", "Inicio")}</a> / {t("Household Annual", "Plan Hogar anual")}</nav>
<header class="hh-offer">
<div class="hh-story"><p class="hh-eyebrow">{t("Household Annual · iPhone preview", "Plan Hogar anual · Vista previa para iPhone")}</p>
<h1>{t("Plan a week of dinners together", "Planeen las cenas de la semana")}</h1>
<p>{t("Turn three dinners into one grocery list. Save the menu together and use it again next week.", "Armen una sola lista del súper para tres cenas. Guarden el menú para repetirlo la próxima semana.")}</p></div>
{plan_scene(locale, stem, alt, household=True)}
<aside class="hh-region" aria-label="{t("Household Annual availability", "Disponibilidad del plan Hogar anual")}">
<p class="hh-local-status"><strong>{t("USD 49.99 per year", "USD 49.99 al año")}</strong>
{t("Planned U.S. App Store price. Apple shows the final price. Free is planned for Mexico. You can’t buy Household in the Mexico App Store. No launch date yet.", "Precio previsto en la App Store de Estados Unidos. Apple muestra el precio final. El plan gratis llegará a México. En la App Store de México no puedes contratar Hogar. Aún no hay fecha de lanzamiento.")}</p>
<p class="hh-seat">{t("The payer chooses up to two named adult planners. Apple renews yearly until the payer cancels.", "Quien paga asigna hasta dos lugares, cada uno a nombre de una persona adulta. El plan se renueva cada año hasta que lo cancele.")}</p>
<div class="hh-entry-actions"><a class="button" href="#oats-substitute">{t("Follow Ana’s request", "Ver qué pidió Ana")} <span aria-hidden="true">↓</span></a>
<a href="#hh-plans">{t("Compare plans", "Compara los planes")}</a></div>
<nav class="hh-offer-links" aria-label="{t("Membership help", "Ayuda de la membresía")}"><a href="#hh-seats">{t("Who needs a seat?", "¿Quién ocupa un lugar?")}</a><a href="#hh-restore">{t("Restore a purchase", "Restaurar compra")}</a></nav></aside></header>
<section class="shopper-example se-oats-substitute" id="oats-substitute" aria-labelledby="oats-substitute-title">
<div class="se-copy"><p class="se-plan">{t("Household Annual · U.S. subscription", "Hogar anual · suscripción de EE. UU.")}</p>
<h2 id="oats-substitute-title">{t("Which oats should Mar buy?", "¿Qué avena debe comprar Mar?")}</h2>
<ol class="hh-oats-steps">
<li><strong>{t("Ana asks for oats.", "Ana pide avena.")}</strong> {t("Mar is shopping. This trip allows requests, so Ana can ask from home with permission, even without a paid seat.", "Mar está en el súper. La compra admite solicitudes y Ana tiene permiso para pedir productos desde casa, incluso sin un lugar de pago.")}</li>
<li><strong>{t("She names a backup.", "Elige un sustituto.")}</strong> {t("The usual oats are sold out. This trip allows substitutes, so Ana picks plain store-brand oats. She could also skip them.", "Se acabó la avena de siempre. Como la compra admite sustituciones, Ana elige avena natural de la marca del súper. También puede pedir que no compren avena.")}</li>
<li><strong>{t("Mar decides in the aisle.", "Mar decide en el pasillo.")}</strong> {t("Mar can read Ana’s choice before buying. As the assigned shopper, Mar confirms any change to the cart.", "Mar puede leer la respuesta antes de elegir la avena. Como tiene la compra a su cargo, Mar confirma cualquier cambio en el carrito.")}</li></ol>
<a class="text-link" href="#saved-week">{t("Try skipping two dinners", "Prueba quitar dos cenas del menú")} <span aria-hidden="true">↓</span></a></div>
<figure class="hh-oats-proof">{oats}
<figcaption>{t("The household received Ana’s choice of store-brand oats. It’s still unclear whether Mar has read it.", "El hogar recibió la respuesta de Ana. Acepta avena natural de marca propia. Aún no se sabe si Mar leyó el mensaje.")}</figcaption></figure></section>
{saved_week(locale)}
<section class="hh-proof" id="hh-basket" aria-labelledby="hh-proof-title">
<div><p class="hh-eyebrow">{t("Inside the iPhone app", "Dentro de la app para iPhone")}</p>
<h2 id="hh-proof-title">{t("Make one grocery list for three dinners", "Haz una sola lista del súper para tres cenas")}</h2>
<p>{t("Choose a saved recipe for each of three nights. The app adds up the ingredients for dinner and any extra lunch portions. Use a private list you’re still planning. You need an active U.S. Household seat and access to its budget.", "Elige una receta guardada para cada una de tres noches. La app suma lo que necesitas para la cena y las porciones extra del almuerzo. Usa una lista privada que sigas preparando. Necesitas un lugar activo en Hogar de EE. UU. y permiso para ver el presupuesto.")}</p>
<p>{t("Here the list already has 8 peppers. Dinner needs 12 more. To buy 20 peppers, you need three packs of eight. The groceries with prices add up to USD 7.20. Beans still need a price.", "Ya hay 8 pimientos en la lista. Las cenas llevan otros 12. Para comprar 20 necesitas tres paquetes de ocho. Lo que tiene precio suma USD 7.20. Todavía falta el precio de los frijoles.")}</p>
<p>{t("Try another dinner, or check what would go on your list before you confirm. The estimate leaves out tax and fees. It also counts ingredients you may already have at home.", "Prueba otra cena o revisa qué se agregará a la lista antes de confirmar. La estimación no incluye impuestos ni cargos. Todavía cuenta los ingredientes que podrías tener en casa.")}</p>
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
<div class="hh-basket-details">
<figure>{lunch}
<figcaption>{t("The menu shows “Arroz” for rice and “Almuerzo” for lunch. One serving is set aside.", "En «Reservas existentes» puedes ver la porción de arroz que apartaste para el almuerzo.")}</figcaption></figure>
<figure>{subtotal}
<figcaption>{t("The U.S. subtotal covers only the groceries with prices. Open the dinner list to see all three saved recipes.", "El subtotal está en dólares de EE. UU. En la lista de cenas, «Bean soup» es el nombre guardado de la sopa de frijoles.")}</figcaption></figure>
</div>
</section>
<details class="hh-costs"><summary>{t("What did the saved week cost?", "¿Cuánto costó el menú que guardamos?")}</summary>
<div id="shared-week-costs"><h3>{t("The shopper’s cost history", "El historial de costos de quien hace la compra")}</h3>
<p>{t("The original week had a USD 3 bag of rice, two USD 2 cans of beans and coffee without a price. Rice and beans added up to USD 7. You approved a second bag of rice, so those items now cost USD 10, up USD 3. Coffee still needs a price.", "La semana original incluía una bolsa de arroz de MXN 30, dos latas de frijoles de MXN 20 cada una y café sin precio. El arroz y los frijoles sumaban MXN 70. Aprobaste otra bolsa de arroz. Ahora esos productos suman MXN 100, un aumento de MXN 30. Todavía falta el precio del café.")}</p>
<p>{t("Check the reported charges separately. A posted charge of USD 15 and a posted credit of USD 2 leave USD 13 charged. A USD 4 hold is pending and stays out of that amount.", "Revisa por separado los cargos registrados. Un cargo aplicado de MXN 150, menos un abono aplicado de MXN 20, deja MXN 130 cobrados. Una retención pendiente de MXN 40 queda fuera de ese importe.")}</p>
<p>{t("The shopper needs an active Household seat to see the week’s costs. The second planner also needs access to this trip’s budget. If the household chose that planner’s store prices, they can see the subtotal when the items and quantities match. The shopper’s individual pack prices stay private.", "Quien hace el súper necesita un lugar activo en Hogar para ver el costo de la semana. La otra persona que planea también necesita permiso para ver el presupuesto de esa compra. Si el hogar eligió sus precios de tienda y coinciden los productos y las cantidades, puede ver el subtotal. Los precios por paquete de quien hace el súper son privados.")}</p></div></details>
{cupboard_check(locale)}
<section class="hh-cupboard" id="serve-dinner" aria-labelledby="hh-time-title"><div class="hh-cupboard-intro"><p class="hh-eyebrow">{t("Household Annual · U.S. subscription", "Hogar anual · suscripción de EE. UU.")}</p>
<h2 id="hh-time-title">{t("One burner. Two dishes. Dinner at six.", "Una hornilla, dos platillos y la cena a las seis.")}</h2>
<p>{t("Warm the beans at 5:40. At 5:50, switch to the rice. Both dishes are ready at six.", "Calienta los frijoles a las 5:40. A las 5:50, pon el arroz en la misma hornilla. Los dos platillos están listos a las seis.")}</p>
<p>{t("Choose a date and serving time, then enter each step, how long it takes and which appliance it uses. Review the schedule before saving and turn on reminders on your iPhone if you like.", "Elige el día y la hora de la cena. Anota cada paso, cuánto tarda y qué equipo necesita. Revisa el horario antes de guardarlo. Si quieres, activa los avisos en tu iPhone.")}</p>
<p>{t("An adult with a Household seat can create or edit this schedule. Setting a single prep reminder is free in both the U.S. and Mexico.", "Una persona adulta con un lugar en el plan Hogar puede crear o editar este horario. Programar un recordatorio de preparación es gratis tanto en México como en EE. UU.")}</p></div>
{schedule}</section>
<section class="hh-cooking" aria-labelledby="hh-kitchen-title"><h2 id="hh-kitchen-title">{t("Choose, cook and save dinners", "Elige las cenas, cocina y guarda lo que sobre")}</h2><div>
<details><summary>{t("Which pair of dinners needs another pack?", "¿Para qué par de cenas hace falta otro paquete?")}</summary><div id="hh-dinner-pairings">
<p>{t("Monday is quesadillas for two. Tuesday is tacos for two. In Dinners, compare Tuesday with tortilla soup, a recipe you’ve approved but haven’t picked for this trip. Check that the tortillas match, then review the rest of the list.", "El lunes hay quesadillas para dos y el martes, tacos para dos. En Cenas, compara la cena del martes con la sopa de tortilla. Es una receta que ya aceptaste y todavía no elegiste para esta compra. Revisa si usan las mismas tortillas y qué más hace falta.")}</p>
<p>{t("You counted 8 tortillas and promised 2 for lunch, leaving 6 for dinner. Quesadillas (4) and tacos (6) need 10, so buy one four-pack. Quesadillas (4) and soup (2) need just the 6 at home. Both plans keep lunch covered.", "Contaste 8 tortillas y apartaste 2 para el almuerzo. Quedan 6 para cenar. Las quesadillas (4) y los tacos (6) necesitan 10, así que hace falta un paquete de 4. Para las quesadillas (4) y la sopa (2) alcanzan las 6 que tienes. En ambos planes se respeta el almuerzo.")}</p>
<p>{t("Suppose the pack is USD 2 and the milk already on the list is USD 3. You have the other dinner ingredients. The priced items add up to USD 5 with tacos or USD 3 with soup. The coffee on the list still needs a price, so neither figure is a final checkout total.", "Supón que el paquete cuesta MXN 16 y la leche que ya estaba en la lista cuesta MXN 24. Tienes los demás ingredientes para las cenas. Lo que ya tiene precio suma MXN 40 con tacos o MXN 24 con sopa. Todavía falta el precio del café de la lista, así que ambos totales son parciales.")}</p>
<p>{t("To compare the dinners, an adult needs an active planning seat and access to this trip’s budget. Tuesday stays as planned until you review and confirm a change.", "Para comparar las cenas, una persona adulta necesita un lugar activo en Hogar y acceso al presupuesto de esa compra. La cena del martes sigue como estaba hasta que revises y confirmes el cambio.")}</p></div></details>
{cooking_markup}
<details id="hh-routines-title" data-language-detail><summary>{t("Will Ana be home for dinner?", "¿Ana va a cenar en casa?")}</summary><p>{t("On an eligible shared trip, the shopper can ask the other named planner about one dinner. A “Save me a plate” reply tells the shopper which portions to review.", "Si ambas tienen acceso a la compra, Mar puede preguntarle a Ana por una cena. Si Ana responde «Guárdame un plato», Mar puede revisar cuántas porciones preparar.")} <a href="{route('shared', locale)}">{t("See how requests work", "Ver cómo funcionan las solicitudes")}</a></p></details>
<details><summary>{t("What if something is missing from the order?", "¿Qué pasa si falta algo en el pedido?")}</summary><p>{t("The shopper can check a backup dinner they already approved against what arrived, the time left and any extra trip. The shopper confirms the switch.", "Quien hace el súper puede revisar una cena de respaldo que ya había aceptado. Antes de confirmar el cambio, revisa qué llegó, cuánto tiempo queda y si hace falta otra vuelta al súper.")} <a href="{route('pickup', locale)}#backup-dinner">{t("Compare two backup dinners", "Comparar dos cenas de respaldo")}</a></p></details>
<details><summary>{t("Which two dinners could use the zucchini first?", "¿En qué dos cenas puedes usar primero las calabacitas?")}</summary><div id="hh-use-soon">
<p>{t("The fridge has 600 g of zucchini to use first tomorrow. Keep 100 g for lunch. That leaves 500 g for dinner. In Household Tonight, choose this batch under Use soon across two dinners. You need an active planning seat and access to the shared pantry.", "En el refri hay 600 g de calabacitas que conviene usar mañana. Aparta 100 g para el almuerzo. Quedan 500 g para cenar. Elige ese lote en Usar pronto en dos cenas. Necesitas un lugar activo para planear y acceso a la despensa compartida.")}</p>
<p>{t("Say two reviewed recipes also have their other ingredients covered. Monday’s vegetable skillet uses 200 g of zucchini, leaving 300 g. Tuesday’s soup uses 250 g more. The preview shows 50 g still available after both dinners, with the lunch portion still set aside.", "Supón que ya revisaron dos recetas y tienen sus demás ingredientes. Las verduras salteadas del lunes llevan 200 g de calabacitas y quedan 300 g. La sopa del martes lleva otros 250 g. La vista previa muestra que después de ambas cenas quedarían 50 g disponibles, además de los 100 g apartados para el almuerzo.")}</p>
<p>{t("The assigned shopper with this planning access can review both dinners, choose separate dates and confirm them in a draft shared shop. Pantry counts change when someone records the cooking.", "Quien tiene la compra a su cargo y cuenta con ese acceso puede revisar las dos cenas, elegir un día distinto para cada una y confirmarlas en el borrador de la compra compartida. Las cantidades de la despensa cambian cuando se registra lo que se cocinó.")}</p></div></details>
<details><summary>{t("Who gets the leftover beans on Monday?", "¿Para quién son los frijoles que quedan el lunes?")}</summary><div id="hh-leftovers">
<p>{t("You put three leftover portions of beans in the fridge. Open the shared order you placed and record the meal you cooked. You can set leftovers aside for another meal in the app if you have an active seat and permission to record what you cooked.", "Guardaste tres porciones de frijoles en el refri. Abre el pedido compartido que ya hiciste y registra la comida que preparaste. Puedes apartar sobrantes para otra comida que aparezca en la app si tienes un lugar activo y permiso para registrar lo que cocinaste.")}</p>
<p>{t("For example, Monday’s lunch is listed for Ana’s group and needs one portion of beans. Select that meal and group, set aside one portion and save. One of the three fridge portions is now reserved for Monday. Two are still unassigned.", "Por ejemplo, el almuerzo del lunes figura a nombre del grupo de Ana y necesita una porción de frijoles. Elige esa comida y ese grupo, aparta una porción y guarda el cambio. De las tres que pusiste en el refri, una ya está destinada al lunes y dos siguen sin asignar.")}</p></div></details>
<p class="hh-more"><a class="text-link" href="{route("batch", locale)}">{t("See which lunches and dinners two cooking days cover", "Ve para qué almuerzos y cenas alcanza con dos días de cocina")} <span aria-hidden="true">→</span></a></p></div></section>
{plan_choices(locale, household=True)}
<section class="hh-questions" id="hh-billing" aria-labelledby="hh-billing-title"><h2 id="hh-billing-title">{t("Membership and billing", "Membresía y cobros")}</h2>
<div class="hh-faq"><details><summary>{t("Where do I find the offer?", "¿Dónde encuentro la suscripción?")}</summary>
<p>{t("If your U.S. App Store account is eligible, open Settings → Household membership on iPhone. Sign in with your adult account and select your household. Apple shows the annual price and the amount due before you confirm. In Mexico, only Free is planned at launch.", "Si tu cuenta de la App Store de Estados Unidos cumple los requisitos, abre Configuración → Membresía del hogar en el iPhone. Inicia sesión con tu cuenta de adulto y elige tu hogar. Apple muestra el precio anual y el importe por pagar antes de confirmar. En México solo está previsto el plan gratis al lanzamiento.")}</p></details>
<details><summary>{t("Who can use the two planning seats?", "¿Quién puede usar los dos lugares de planificación?")}</summary>
<p id="hh-seats">{t("Each seat gives one adult access to planning tools. In Room in the Cart, the payer can give, transfer or remove two named seats. Both can go to other adults. Apple Family Sharing is off for this plan. Each person chooses what to share from their private pantry.", "Cada lugar da acceso a las herramientas de planificación a una persona adulta. Quien paga puede asignar, cambiar o quitar los dos lugares en Room in the Cart. Puede dar ambos a otras personas adultas. Este plan tiene desactivado Compartir en familia de Apple. Cada persona elige qué comparte de su despensa privada.")}</p></details>
<details><summary>{t("Can we plan for a family of four?", "¿Podemos planear para una familia de cuatro?")}</summary>
<p>{t("Yes. Two adults can hold the planning seats and plan dinner for four. For example, in a batch-cooking week, enter four dinner portions and two lunch portions for the next day.", "Sí. Dos personas adultas pueden tener los lugares de planificación y planear la cena para cuatro. Por ejemplo, si van a cocinar para varios días, pueden indicar cuatro porciones para la cena y dos para el almuerzo del día siguiente.")}</p></details>
<details><summary>{t("Does a second planner get my private pantry?", "¿La otra persona puede ver mi despensa privada?")}</summary>
<p>{t("Your pantry starts private. Joining a household or receiving a seat leaves it on your phone. Sharing food with the household is a separate choice. You can check which shop, groceries and budget a person may access.", "Tu despensa empieza como privada. Aunque te unas a un hogar o recibas un lugar, sigue en tu iPhone. Tú decides si compartes alimentos con el hogar. Puedes revisar a qué compra, productos y presupuesto tiene acceso cada persona.")} <a href="{route("features", locale)}#permission-help">{t("Find the permissions guide", "Consulta la guía de permisos")}</a></p></details>
<details><summary>{t("Who can change a shared shop?", "¿Quién puede cambiar una compra compartida?")}</summary>
<p>{t("An adult on Free can request groceries if the trip allows it and they have permission. Each person needs separate access to shop, see the budget or approve changes. The second planner can suggest moving dinner if they have access to the menu. The assigned shopper reviews and confirms the change.", "Una persona adulta con el plan gratis puede pedir productos si la compra admite solicitudes y tiene permiso. Participar en la compra, ver el presupuesto y aprobar cambios requieren permisos distintos. Si la otra persona que planea tiene acceso al menú, puede proponer mover una cena. Quien lleva la compra revisa y confirma el cambio.")}</p></details>
<details><summary>{t("Can I look up a price another shopper recorded?", "¿Puedo consultar un precio que anotó otra persona?")}</summary>
<p>{t("In an eligible U.S. shared shop, an adult with permission to view a saved price can open the record. For example, they can check whether the oats came in a 12 oz pack. Only the assigned shopper can record a new observed price. Comparing a basket across shops also requires a planning seat and budget access for each shop.", "En una compra compartida elegible de Estados Unidos, quien tenga permiso para consultar un precio guardado puede abrir el registro. Por ejemplo, puede comprobar si la avena venía en un paquete de 12 oz. Solo quien está a cargo de la compra puede anotar un precio nuevo. Comparar una canasta entre tiendas requiere un lugar de planificación y permiso para ver el presupuesto de cada compra.")} <a href="{route("pricebook", locale)}#compare-basket">{t("Compare a basket of saved prices", "Compara una canasta con precios guardados")}</a></p></details>
<details id="hh-restore" data-language-detail><summary>{t("How do renewal and restore work?", "¿Cómo renuevo o restauro la compra?")}</summary>
<p>{t("The plan renews each year until the payer cancels in Apple Subscriptions. To restore it, the payer opens the original household with the Apple Account that paid and chooses Restore Purchases. Another seated adult can refresh their own planning access. When paid access ends, you keep your private Free work and personal exports.", "El plan se renueva cada año hasta que quien paga lo cancele en Suscripciones de Apple. Para restaurarlo, esa persona abre el hogar original con la cuenta de Apple que pagó y elige Restaurar compras. La otra persona con un lugar puede actualizar su propio acceso. Al terminar el plan, conservas tus datos privados del plan gratis y puedes exportarlos.")}</p>
<nav class="guide-jumps" aria-label="{t("Purchase help", "Ayuda con la compra")}"><a href="{restore_help}">{t("Restore access to Household", "Recupera el acceso al plan Hogar")}</a><a href="{renewal_help}">{t("Manage or cancel renewal", "Administra o cancela la renovación")}</a></nav></details></div>
<details class="hh-membership-screen"><summary>{t("See the membership screen on iPhone", "Ver la pantalla de membresía en el iPhone")}</summary><figure class="hh-terms-screen">{membership}
<figcaption><strong>{t("Before you sign in", "Antes de iniciar sesión")}</strong>
{t("Here’s the membership screen on iPhone. It explains who can use the two seats and which tools you can use for free. The App Store price was unavailable on this device.", "Así se ve la membresía en el iPhone. La pantalla explica quién puede usar los dos lugares y qué herramientas puedes usar gratis. El precio de la App Store no estaba disponible en este dispositivo.")}</figcaption></figure></details>
</section>
<nav class="plan-next" aria-label="{t("Membership help and free tools", "Ayuda del plan y herramientas gratis")}">
<a href="{support}">{t("Get membership help", "Consultar la ayuda de la membresía")} <span aria-hidden="true">↗</span></a>
<a href="{route("free", locale)}#iphone-availability">{t("Check iPhone availability", "Consultar la disponibilidad para iPhone")}</a>
<a href="{planner}">{t("Try the free web planner", "Probar el planificador web gratis")} <span aria-hidden="true">→</span></a></nav>
</article><script src="/assets/household-guide.js" defer></script>'''
