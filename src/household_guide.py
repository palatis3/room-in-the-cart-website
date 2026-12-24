"""Household Annual, shared shopping, meal planning and membership."""

from html import escape

from free_plan import milk_example, plan_detail, plan_help, plan_market, plan_scene
from responsive_media import screen_sources
from routes import local, route


def metadata(locale):
    return (
        local(locale, "Household Annual for family meal planning on iPhone", "Plan Hogar anual para el menú familiar semanal"),
        local(locale,
              "Preview Household Annual for two named planners at USD 24.99 a year in the U.S. Compare four dinners, plan around busy nights and set grocery limits.",
              "Planeen cuatro cenas y el gasto del súper en pareja. Hogar anual costará USD 24.99 para dos personas adultas en EE. UU. Aún no se vende en México."),
    )


def oats_request(locale):
    def t(en, es):
        return local(locale, en, es)

    screen = f"/assets/screens/{locale}/oats-substitute"
    preview = plan_detail(
        f"{screen}.webp", f'src="{screen}-detail.webp" width="720" height="480"',
        t("An adult reviews a grocery request and its effect on the shared checkout total.",
          "Una persona adulta revisa una solicitud y cómo afecta el total de la compra compartida."),
        t("Enlarge the request total", "Ampliar el total de la solicitud"), style="se-screen",
    )
    steps = (
        (t("Ana asks for oats from home.", "Ana pide avena desde casa."),
         t("This trip allows requests. Ana has permission to ask, even without a paid seat.",
           "La compra admite solicitudes y Ana tiene permiso para hacerlas, incluso sin un lugar de pago.")),
        (t("The usual bag is sold out.", "Se acabó la de siempre."),
         t("This trip allows substitutions. Ana can skip the oats or choose another bag. She picks plain store-brand oats.",
           "Esta compra permite sustituciones. Ana puede pedir que no compren avena o elegir otra. Elige avena natural de la marca del súper.")),
        (t("Mar decides at the shelf.", "Mar decide en el pasillo."),
         t("Mar can see Ana’s choice. As the assigned shopper, Mar confirms any change to the cart.",
           "Mar puede consultar la respuesta de Ana. Como tiene la compra a su cargo, Mar confirma cualquier cambio en el carrito.")),
    )
    timeline = "".join(f"<li><strong>{title}</strong>{story}</li>" for title, story in steps)
    return f'''<section class="shopper-example se-oats-substitute" id="oats-substitute" aria-labelledby="oats-substitute-title">
<div class="se-copy"><p class="se-plan">{t("Household Annual · U.S. subscription", "Hogar anual · suscripción de EE. UU.")}</p>
<h2 id="oats-substitute-title">{t("Which oats should <em>Mar buy?</em>", "¿Qué avena <em>lleva Mar?</em>")}</h2>
<ol role="list" class="hh-oats-steps">{timeline}</ol>
<a class="text-link" href="#saved-week">{t("Try skipping two dinners", "Prueba quitar dos cenas")} <span aria-hidden="true">↓</span></a></div>
<figure class="hh-oats-proof">
<figcaption><strong>{t("Before accepting a request", "Antes de aceptar una solicitud")}</strong>
{t("Before Mar says yes to a request, she can see how it changes the total at checkout.", "Antes de aceptar una solicitud, Mar puede ver cómo cambiaría el total en caja.")}</figcaption>
{preview}</figure></section>'''


def rice_bag():
    """A 500 g pack. The adjacent live result gives the exact count in text."""
    return '''<svg aria-hidden="true" viewBox="0 0 92 114" fill="none">
<path d="M10 4h72l-3 11q11 40 4 75l1 17H8l1-17Q3 57 13 15Z" fill="#f7d4a7"/>
<path d="M16 9h60l-3 12q9 34 3 67l-6 10H21l-5-9q-5-36 3-69Z" fill="#fff4d9"/>
<path d="M10 4h72l-2 12H12ZM10 93q37 4 72 0l2 14H8Z" fill="currentColor"/>
<path d="M15 10h62m-62 90h62" stroke="white" stroke-opacity=".62" stroke-width="2" stroke-dasharray="2 3"/>
<circle cx="46" cy="55" r="27" fill="currentColor"/>
<path d="M46 74V47" stroke="#fff6df" stroke-width="3" stroke-linecap="round"/>
<path d="M46 49q-8-7 0-15 8 8 0 15Zm-3 10q-12-2-11-13 11 1 11 13Zm6 0q12-2 11-13-11 1-11 13Zm-6 11q-12-2-11-12 11 1 11 12Zm6 0q12-2 11-12-11 1-11 12Z" fill="#fff6df"/>
</svg>'''


def saved_week(locale):
    def t(en, es):
        return local(locale, en, es)

    controls = "".join(
        f'<label><input type="checkbox" id="saved-{day}" value="{day}" aria-controls="saved-week-result">'
        f'<span>{label}</span><small>300 g</small></label>'
        for day, label in (("tuesday", t("Tuesday dinner", "Cena del martes")), ("thursday", t("Thursday dinner", "Cena del jueves")))
    )
    results = (
        ("all", "1,000 g", t("2 bags", "2 bolsas"),
         t("Two 500 g bags cover all three dinners, lunch and the extra rice on the list.",
           "Dos bolsas de 500 g alcanzan para las tres cenas, el almuerzo y el arroz extra de la lista.")),
        ("single", "700 g", t("2 bags", "2 bolsas"),
         t("One 500 g bag would leave you 200 g short. Keep both bags and lunch stays covered.",
           "Con una bolsa de 500 g faltarían 200 g. Conserva las dos para que alcance también para el almuerzo.")),
        ("both", "400 g", t("1 bag", "1 bolsa"),
         t("The 400 g includes 200 g for lunch. Mar can now confirm one 500 g bag and keep 100 g extra.",
           "De los 400 g, 200 g son para el almuerzo. Mar ya puede confirmar una bolsa de 500 g. Sobran 100 g.")),
    )
    outcomes = "".join(
        f'<div class="hh-week-outcome hh-week-{state}"><strong>{amount} · {packs}</strong><p>{explanation}</p></div>'
        for state, amount, packs, explanation in results
    )
    return f'''<section class="hh-week" id="saved-week" aria-labelledby="hh-week-title">
<div class="hh-week-setup"><p class="hh-eyebrow">{t("Try a saved menu · U.S. example", "Prueba un menú guardado · Ejemplo de EE. UU.")}</p>
<h2 id="hh-week-title">{t("Can Mar buy <em>one fewer bag?</em>", "¿Puede Mar comprar <em>una bolsa menos?</em>")}</h2>
<p class="hh-recipe-count">{t("Mar needs a kilo of rice. The store sells 500 g bags. Try taking one dinner off the menu, then both.",
"Mar necesita un kilo de arroz y la tienda vende bolsas de 500 g. Prueba quitar una cena del menú y luego las dos.")}</p>
<div class="hh-keep"><p>{t("These stay on the list", "Esto se queda en la lista")}</p>
<dl><div><dt>{t("Wednesday dinner", "Cena del miércoles")}</dt><dd>100 g</dd></div>
<div><dt>{t("Extra rice already on the list", "Arroz extra de la lista")}</dt><dd>100 g</dd></div>
<div><dt>{t("Set aside for lunch", "Apartado para el almuerzo")}</dt><dd>200 g</dd></div></dl></div></div>
<div class="hh-week-panel"><fieldset><legend>{t("Which dinners will you skip?", "¿Qué cenas vas a quitar?")}</legend>
<div class="hh-week-choices">{controls}</div></fieldset>
<div class="hh-week-result" id="saved-week-result" role="status" aria-atomic="true">
<div class="hh-rice-art" aria-hidden="true">{rice_bag()}{rice_bag()}</div>
<p class="hh-eyebrow">{t("Rice to buy", "Arroz por comprar")}</p>{outcomes}</div></div>
<details class="hh-week-permissions"><summary>{t("Who can change the shared list?", "¿Quién puede cambiar la lista compartida?")}</summary>
<p class="hh-week-role">{t("Open the shared draft online. The shopper and a second planner with meal-planning permission can see which dinners could come off. Both need active Household seats. Protected dinners stay. Only the shopper sees the new pack count and can confirm the change.",
"Abre el borrador compartido con conexión. Quien hace el súper y la otra persona con permiso para planear el menú pueden ver qué cenas se podrían quitar. Ambas necesitan un lugar activo en Hogar. Las cenas protegidas se quedan. Solo quien lleva la compra ve cuántas bolsas comprar y puede confirmar el cambio.")}</p></details></section>'''


def cupboard_check(locale):
    def t(en, es):
        return local(locale, en, es)

    replies = (
        ("enough", t("Enough", "Alcanza"),
         t("There’s a full kilo at home.", "Hay un kilo entero en casa."),
         t("Ana can add the amount she found, 1 kg. That covers both meals. Mark her reply reviewed and decide whether to buy rice. The two bags stay on the list until you change it.",
           "Ana puede anotar que encontró 1 kg. Con eso salen las dos comidas. Marca su respuesta como revisada y decide si quieres comprar arroz. Las dos bolsas siguen en la lista hasta que la cambies.")),
        ("low", t("Running low", "Queda poco"),
         t("You need one more bag.", "Falta una bolsa."),
         t("Ana found 500 g. That leaves 500 g to buy. Open “Review this grocery,” change the bag count from two to one, then review and confirm.",
           "Ana encontró 500 g. Faltan otros 500 g. En «Revisar este artículo» cambia la cantidad de dos bolsas a una. Revisa el cambio y confirma.")),
        ("unknown", t("Can’t check", "No puedo revisar"),
         t("Keep both bags for now.", "Conserva las dos bolsas."),
         t("Ana can’t check the shelf. Leave the two bags on the list and check later. A question with no reply expires after two hours. The amount at home stays unknown.",
           "Ana no puede revisar la alacena. Deja las dos bolsas en la lista y revisa después. Si pasan dos horas sin respuesta, la pregunta vence y sigue sin saberse cuánto hay en casa.")),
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
<div class="hh-cupboard-intro"><p class="hh-eyebrow">{t("From the rice aisle · U.S. example", "En el pasillo del arroz · Ejemplo de EE. UU.")}</p>
<h2 id="hh-cupboard-title">{t("“Ana, how much rice <em>do we have?”</em>", "«Ana, ¿cuánto arroz <em>nos queda?</em>»")}</h2>
<p>{t("You need 1 kg for two meals. Your list has two 500 g bags. Ana is at home and has two hours to check the cupboard.", "Necesitas 1 kg para dos comidas. En la lista hay dos bolsas de 500 g. Ana está en casa y tiene dos horas para revisar la alacena.")}</p>
<p>{t("Only Ana gets the question. You both need an active planning seat and access to this trip.", "Solo Ana recibe la pregunta. Ambas necesitan un lugar activo para planear y acceso a esta compra.")}</p>
<details><summary>{t("How do I ask from the store?", "¿Cómo le pregunto desde el súper?")}</summary>
<p>{t("As the shopper, open <strong>Dinner and cupboard questions</strong>. Choose “Check one ingredient” and tap rice on the shared draft list.",
"Si llevas la compra, abre <strong>Preguntas sobre la cena y la despensa</strong>. Toca «Revisar un ingrediente» y elige el arroz en el borrador de la lista compartida.")}</p></details></div>
<div class="hh-cupboard-choice"><fieldset><legend>{t("Try Ana’s reply", "Prueba una respuesta de Ana")}</legend>
<div class="hh-reply-options">{controls}</div></fieldset>
<div class="hh-reply-results" role="status" aria-atomic="true">{results}</div>
<a class="text-link" href="{route("restock", locale)}">{t("Try my own pantry count", "Calcular con mi despensa")} <span aria-hidden="true">→</span></a></div></section>'''


def dinner_list(locale, stem, alt):
    def t(en, es):
        return local(locale, en, es)

    lunch = plan_detail(
        f"/assets/screens/{locale}/10-reserved-lunch.webp",
        screen_sources(locale, "10-reserved-lunch", "(max-width: 768px) 83vw, 475px", (360, 720)) + t(' width="1206" height="360"', ' width="1136" height="604"'),
        t("Of 500 g of rice at home, 200 g are reserved for lunch.", "De 500 g de arroz en casa, 200 g están apartados para el almuerzo."),
        t("Enlarge the lunch reservation", "Ampliar la reserva del almuerzo"),
        style="hh-held-rice",
        zoom_alt=t("Of 500 g of rice at home, 200 g are reserved for lunch.",
                   "De 500 g de arroz en casa, 200 g están apartados para el almuerzo."),
    )
    subtotal = plan_detail(
        f"/assets/screens/{locale}/{stem}.webp",
        screen_sources(locale, stem + "-home", "(max-width: 768px) 83vw, 475px", (360, 720, 1080)) + t(' width="1240" height="474"', ' width="1240" height="558"'),
        t("Two 500 g packs of rice bring the known subtotal to $4.", "Dos paquetes de arroz de 500 g dan un subtotal conocido de MXN 64."),
        t("Enlarge the dinner list", "Ampliar la lista de cenas"),
        style="hh-subtotal", zoom_alt=alt,
    )
    rice_price = t("USD 2.00", "MXN 32.00")
    two_bags = t("USD 4.00", "MXN 64.00")
    return f'''<section class="hh-proof" id="hh-basket" aria-labelledby="hh-proof-title">
<div><p class="hh-eyebrow">{t("From recipes to groceries", "De las recetas al súper")}</p>
<h2 id="hh-proof-title">{t("Make one grocery list for three dinners", "Haz una sola lista del súper para tres cenas")}</h2>
<p>{t("Pick three saved recipes in a private draft list. Add any lunch portions you want. The app totals the ingredients across all three nights.",
"Elige tres recetas guardadas en el borrador de una lista privada. Agrega las porciones que quieras para el almuerzo. La app suma los ingredientes de las tres cenas.")}</p>
<div class="hh-peppers">
<dl><div><dt>{t("On the list", "En la lista")}</dt><dd>8</dd></div>
<div><dt>{t("For dinner", "Para cenar")}</dt><dd>+ 12</dd></div>
<div><dt>{t("Peppers", "Pimientos")}</dt><dd>= 20</dd></div></dl>
<p>{t("Buy three packs of eight peppers. You’ll have four left over.", "Compra tres paquetes de ocho pimientos. Te sobran cuatro.")}</p></div>
<p>{t("Review the list or swap a dinner before confirming. This preview needs an active U.S. Household seat and access to the trip’s budget.",
"Revisa la lista o cambia una cena antes de confirmar. Para ver el cálculo necesitas un lugar activo en Hogar de EE. UU. y acceso al presupuesto de la compra.")}</p>
<details class="hh-rice-example"><summary>{t("What if I already have rice?", "¿Y si ya tengo arroz en casa?")}</summary>
<div class="hh-ledger">
<h3>{t("Rice for three dinners", "Arroz para tres cenas")}</h3>
<dl><div><dt>{t("Tuesday + Wednesday + Thursday", "Martes + miércoles + jueves")}</dt><dd>300 + 400 + 300 g</dd></div>
<div><dt>{t("In the pantry", "En la despensa")}</dt><dd>500 g</dd></div>
<div><dt>{t("Set aside for lunch", "Apartados para el almuerzo")}</dt><dd>200 g</dd></div>
<div><dt>{t("Available for dinner", "Disponibles para cenar")}</dt><dd>300 g</dd></div></dl>
<p>{t("You still need 700 g. One 500 g bag won’t be enough.", "Todavía necesitas 700 g. Una bolsa de 500 g no alcanza.")}</p>
<p class="hh-tally"><strong>2</strong><span>{t("bags of 500 g to buy", "bolsas de 500 g por comprar")}<small>{t("Rice subtotal", "Subtotal del arroz")} · {two_bags}</small></span></p>
<details class="hh-what-if"><summary>{t("What if we eat out on Thursday?", "¿Y si el jueves cenamos fuera?")}</summary>
<p><strong>{t("Buy one 500 g bag", "Compra una bolsa de 500 g")} · {rice_price}.</strong>
{t("The two dinners need 700 g. Use 300 g from home, leaving 400 g to buy. Lunch keeps its full 200 g.", "Las dos cenas llevan 700 g. Usa 300 g de casa y te faltan 400 g. Los 200 g del almuerzo siguen apartados.")}</p></details>
<p class="hh-small">{t("Example price per bag", "Precio de ejemplo por bolsa")} · {rice_price}. {t("Coffee still needs a price.", "Todavía falta el precio del café.")}</p>
</div></details>
<details class="hh-costs"><summary>{t("What did the saved week cost?", "¿Cuánto costó el menú que guardamos?")}</summary>
<div id="shared-week-costs"><h3>{t("The shopper’s cost history", "El historial de costos de quien hace la compra")}</h3>
<p>{t("A USD 3 bag of rice and two USD 2 cans of beans added up to USD 7. You approved another bag of rice, bringing the subtotal to USD 10. Coffee still needs a price.",
"Una bolsa de arroz de MXN 30 y dos latas de frijoles de MXN 20 cada una sumaban MXN 70. Aprobaste otra bolsa de arroz y el subtotal subió a MXN 100. Todavía falta el precio del café.")}</p>
<p>{t("Check reported charges separately. A posted charge of USD 15 less a posted credit of USD 2 leaves USD 13 charged. The pending USD 4 hold stays out of that amount.",
"Revisa por separado los cargos registrados. Un cargo aplicado de MXN 150, menos un abono aplicado de MXN 20, deja MXN 130 cobrados. Una retención pendiente de MXN 40 queda fuera de ese importe.")}</p>
<p>{t("The shopper needs an active Household seat. A second planner also needs access to the trip’s budget. If the household chose that planner’s store prices and the items and quantities match, that planner can see the subtotal. The shopper’s individual pack prices stay private.",
"Quien hace el súper necesita un lugar activo en Hogar. La otra persona que planea también necesita acceso al presupuesto de la compra. Si el hogar eligió sus precios de tienda y coinciden los productos y las cantidades, puede ver el subtotal. Los precios por paquete de quien hace el súper son privados.")}</p></div></details></div>
<div class="hh-basket-details">
<figure><figcaption><strong>{t("Save a serving for lunch", "Aparta una porción para el almuerzo")}</strong>
{t("In this sample week, keep 200 g of rice for lunch before counting what’s available for dinner.", "En la semana de ejemplo se apartan 200 g de arroz para el almuerzo antes de calcular cuánto queda para cenar.")}</figcaption>{lunch}</figure>
<figure><figcaption><strong>{t("Check the subtotal", "Revisa el subtotal")}</strong>
{t("The subtotal covers two bags of rice. Coffee is still on the list without a price.", "El subtotal incluye dos bolsas de arroz. El café sigue en la lista sin precio.")}</figcaption>{subtotal}</figure>
<p>{t("The estimate leaves out tax and fees. It still counts ingredients you may have at home.",
"El cálculo no incluye impuestos ni cargos. Todavía cuenta los ingredientes que podrías tener en casa.")}</p></div></section>'''


def serving_time(locale):
    def t(en, es):
        return local(locale, en, es)

    schedule = plan_detail(
        f"/assets/screens/{locale}/serve-schedule.webp", screen_sources(locale, "serve-schedule-detail",
            "(max-width: 768px) 83vw, 400px", (360, 720)) + ' width="720" height="660"',
        t("Busy nights includes dinner hours, prep time and a switch to mark a conflict.",
          "Noches ocupadas muestra el horario de la cena, el tiempo de preparación y una opción para marcar un conflicto."),
        t("Enlarge the schedule", "Ampliar el horario"), style="hh-time-screen",
    )
    return f'''<section class="hh-cupboard" id="serve-dinner" aria-labelledby="hh-time-title">
<div class="hh-cupboard-intro"><p class="hh-eyebrow">{t("Household Annual · U.S. subscription", "Hogar anual · suscripción de EE. UU.")}</p>
<h2 id="hh-time-title">{t("One burner. Two dishes. <em>Dinner at six.</em>", "Una hornilla, dos platillos y <em>la cena a las seis.</em>")}</h2>
<p>{t("Choose when to serve dinner. Enter the steps, the time each takes and the appliance it uses. Then check when each dish gets a turn on the burner.",
"Elige a qué hora servir la cena. Anota cada paso, cuánto tarda y qué equipo necesita. Revisa cuándo le toca la hornilla a cada platillo.")}</p>
<ol class="hh-clock" role="list">
<li><time datetime="17:40">5:40</time>{t("Warm the beans.", "Calienta los frijoles.")}</li>
<li><time datetime="17:50">5:50</time>{t("Finish cooking the rice.", "Termina de cocer el arroz.")}</li>
<li><time datetime="18:00">6:00</time>{t("Serve both dishes.", "Sirve los dos platillos.")}</li>
</ol>
<p>{t("An adult with a planning seat can create or edit the schedule and turn on iPhone reminders. A single prep reminder is free in the U.S. and Mexico.",
"Una persona adulta con un lugar en Hogar puede crear o editar el horario y activar avisos en el iPhone. Un solo recordatorio de preparación es gratis en México y EE. UU.")}</p></div>
{schedule}</section>'''


def cooking_questions(locale):
    def t(en, es):
        return local(locale, en, es)

    return f'''<section class="hh-cooking" aria-labelledby="hh-kitchen-title">
<div class="hh-kitchen-intro"><p class="hh-eyebrow">{t("More dinner ideas", "Más ideas para cenar")}</p>
<h2 id="hh-kitchen-title">{t("What if <em>plans change?</em>", "¿Y si cambian <em>los planes?</em>")}</h2>
<a class="text-link" href="{route("batch", locale)}">{t("Plan two cooking days", "Planea dos días de cocina")} <span aria-hidden="true">→</span></a></div>
<div><details><summary>{t("After quesadillas, are tacos or soup cheaper?", "Después de las quesadillas, ¿sale más barato cenar tacos o sopa?")}</summary><div id="hh-dinner-pairings">
<p>{t("Monday’s quesadillas used four of your eight tortillas. Of the four left, keep two for lunch. In Dinners, compare Tuesday’s tacos for two with an approved tortilla soup recipe that uses the same tortillas.",
"Las quesadillas del lunes llevaron cuatro de las ocho tortillas que tenías. De las cuatro que quedan, aparta dos para el almuerzo. En Cenas, compara los tacos del martes para dos con una sopa de tortilla que ya aprobaste y que lleva las mismas tortillas.")}</p>
<dl class="hh-pair"><div><dt>{t("Tacos · USD 4.00", "Tacos · MXN 30.00")}</dt><dd>{t("This is the subtotal for the groceries with prices in the original basket.", "Es el subtotal de los productos con precio en la compra original.")}</dd></div>
<div><dt>{t("Tortilla soup · USD 3.50", "Sopa de tortilla · MXN 25.00")}</dt><dd>{t("Soup takes four tortillas. Buy a four-pack for USD 2 and a carton of broth for USD 1.50.", "La sopa lleva cuatro tortillas. Compra un paquete de cuatro por MXN 15 y un envase de caldo por MXN 10.")}</dd></div></dl>
<p>{t("Soup costs USD 0.50 less on the priced items. Both lists still need a price for beans. To compare your own dinners, you need an active planning seat and access to the trip’s budget. Tuesday stays as planned until you review and confirm a change.",
"La sopa cuesta MXN 5 menos en productos con precio. En las dos listas falta el precio de los frijoles. Para comparar tus cenas necesitas un lugar activo en Hogar y acceso al presupuesto de la compra. El martes sigue igual hasta que revises y confirmes el cambio.")}</p></div></details>
<details><summary>{t("Can I cook twice for the whole week?", "¿Puedo cocinar dos veces para toda la semana?")}</summary>
<p>{t("Open a private draft list. Pick two days to cook and a saved recipe for each. Enter how many dinner and lunch portions you need. After cooking, count what you made to see which meals still need food.",
"Abre el borrador de una compra privada. Elige dos días para cocinar y una receta guardada para cada día. Anota cuántas porciones necesitas para la cena y el almuerzo. Al terminar, cuenta cuántas salieron para ver en qué comidas falta algo.")}</p></details>
<details><summary>{t("Can I send just the changed cooking steps?", "¿Puedo mandar solo los pasos que cambiaron?")}</summary>
<p>{t("Open the directions you sent the cook. Compare them with today’s version, then review and send the correction. You need an active U.S. planning seat and access to this shared trip.",
"Abre las instrucciones que le mandaste a quien cocina. Compáralas con las de hoy y revisa los cambios antes de enviar la corrección. Necesitas un lugar activo en Hogar de EE. UU. y acceso a esa compra.")}</p></details>
<details id="hh-routines-title" data-language-detail><summary>{t("Will Ana be home for dinner?", "¿Ana va a cenar en casa?")}</summary>
<p>{t("On an eligible shared trip, the shopper can ask the other named planner about one dinner. A “Save me a plate” reply tells the shopper which portions to review.",
"En una compra compartida que lo permita, Mar puede preguntarle a Ana por una cena si ambas tienen un lugar para planear y acceso a la compra. Si Ana responde «Guárdame un plato», Mar puede revisar cuántas porciones preparar.")}</p>
<a href="{route("shared", locale)}#request">{t("See how requests work", "Ver cómo funcionan las solicitudes")}</a></details>
<details><summary>{t("What if something is missing from the order?", "¿Qué pasa si falta algo en el pedido?")}</summary>
<p>{t("The shopper can check a backup dinner they already approved against what arrived, the time left and any extra trip. The shopper confirms the switch.",
"Quien hace el súper puede revisar una cena de respaldo que ya había aceptado. Antes de confirmar el cambio, revisa qué llegó, cuánto tiempo queda y si hace falta otra vuelta al súper.")}</p>
<a href="{route("pickup", locale)}#backup-dinner">{t("Compare two backup dinners", "Comparar dos cenas de respaldo")}</a></details>
<details><summary>{t("Which two dinners could use the zucchini first?", "¿En qué dos cenas puedes usar primero las calabacitas?")}</summary><div id="hh-use-soon">
<p>{t("The fridge has 600 g of zucchini to use first tomorrow. Keep 100 g for lunch. With a planning seat and shared pantry access, choose this batch in Household Tonight under Use soon across two dinners.",
"En el refri hay 600 g de calabacitas que conviene usar mañana. Aparta 100 g para el almuerzo. Con un lugar activo en Hogar y acceso a la despensa compartida, elige ese lote en Usar pronto en dos cenas.")}</p>
<p>{t("Suppose you have everything else for two reviewed recipes. Monday’s vegetable skillet uses 200 g and Tuesday’s soup uses 250 g. That leaves 50 g for later, plus the 100 g for lunch.",
"Si ya tienes todo lo demás para dos recetas revisadas, usa 200 g en las verduras salteadas del lunes y 250 g en la sopa del martes. Te quedan 50 g, además de los 100 g del almuerzo.")}</p>
<p>{t("The assigned shopper with planning access can review both dinners, choose separate dates and confirm them in a draft shared trip. Pantry counts change when someone records the cooking.",
"Quien tiene la compra a su cargo y cuenta con ese acceso puede revisar las cenas, elegir un día para cada una y confirmarlas en el borrador de la compra compartida. Las cantidades de la despensa cambian cuando se registra lo que se cocinó.")}</p></div></details>
<details><summary>{t("Who gets the leftover beans on Monday?", "¿Para quién son los frijoles que quedan el lunes?")}</summary><div id="hh-leftovers">
<p>{t("You have three portions of beans left in the fridge. Open the shared order you placed and record the meal you cooked. You need an active seat and permission to record what you cooked.",
"Te quedaron tres porciones de frijoles en el refri. Abre el pedido compartido que ya hiciste y registra la comida que preparaste. Necesitas un lugar activo en Hogar y permiso para registrar lo que cocinaste.")}</p>
<p>{t("Monday’s lunch for Ana’s group needs one portion. Select that meal and group, set aside one portion and save. Two portions are still available.",
"El almuerzo del lunes para el grupo de Ana necesita una porción. Elige esa comida y ese grupo, aparta una porción y guarda el cambio. Todavía quedan dos porciones disponibles.")}</p></div></details></div></section>'''


def household_access(locale):
    """Explain who can plan and shop together. Free hosts the full comparison."""
    def t(en, es):
        return local(locale, en, es)

    free = route("free", locale)
    return f'''<section class="plan-comparison hh-compare" id="hh-plans" aria-labelledby="compare-plans">
{plan_market(locale, household=True)}
<nav class="plan-paths" aria-label="{t("Household questions", "Dudas sobre el plan Hogar")}">
<a href="{free}#compare-plans">{t("See the full plan comparison", "Compara los planes en detalle")} <span aria-hidden="true">→</span></a>
<a href="#cross-border-invite">{t("Joining from Mexico?", "¿Te unes desde México?")}</a>
<a href="#milk-check">{t("Who sees the checkmark?", "¿Quién ve la marca?")}</a>
</nav>
<section class="plan-choice-row" id="plan-private">
<p class="plan-choice-label">{t("Sending a list", "Para mandar una lista")}</p>
<h3>{t("Free", "Plan gratis")}</h3>
<p class="plan-price"><small>{t("U.S. and Mexico", "México y EE. UU.")}</small> {t("No subscription", "Sin suscripción")}</p>
<p class="plan-purpose">{t("Keep a private list on your iPhone. Plan one dinner at a time and check off groceries offline.", "Usa una lista privada en tu iPhone. Planea una cena a la vez y marca productos sin conexión.")}</p>
<p>{t("Send someone a dated copy. If you pick up milk afterward, their copy still shows milk to buy.", "Manda una copia con fecha. Si luego marcas la leche, en la copia sigue pendiente.")}</p>
<p class="plan-terms">{t("Save up to three favorite dinners for your next list. You can also set reminders for food you have at home.", "Guarda hasta tres cenas favoritas para tu próxima lista. También puedes programar avisos para los alimentos que tienes en casa.")}</p>
<div class="plan-choice-links">
<span class="plan-storefront free-now"><a href="{route("list", locale)}#worksheet">{t("Make a free list in your browser", "Haz una lista gratis en la web")} <span aria-hidden="true">→</span></a></span>
<a href="{free}#free-offline-list">{t("Shop without a signal", "Compra sin señal")}</a>
<a href="{free}#free-example">{t("Send just what’s missing", "Manda solo lo que falta")}</a>
<a href="{free}#iphone-guide-heading">{t("See what else is free", "Ve qué más incluye el plan gratis")}</a></div>
</section>
<section id="plan-us-example" class="plan-choice-row plan-annual">
<p class="plan-choice-label">{t("Planning together", "Para planear en equipo")}</p>
<h3>{t("Household Annual", "Plan Hogar anual")}</h3>
<p class="plan-price plan-example-price"><small>{t("Planned U.S. price", "Precio previsto en EE. UU.")}</small> USD 24.99 <span>{t("per year", "al año")}</span></p>
<p class="plan-purpose">{t("Choose up to two adults to plan the week. If you want to plan too, use one of the two spots.", "Elige hasta dos personas adultas para planear el menú. Si tú también quieres planear, ocupa uno de los dos lugares.")}</p>
<p>{t("Both shoppers need internet and access to the trip. When either checks off a shared item, both lists update.", "Las dos personas necesitan internet y acceso a la compra. Cuando una marca un producto compartido, se actualizan las dos listas.")}</p>
<p class="plan-terms">{t("Apple shows the final price. The plan renews yearly until the payer cancels in Apple Subscriptions.", "Apple muestra el precio final. El plan se renueva cada año hasta que quien paga lo cancele en Suscripciones de Apple.")}</p>
<div class="plan-choice-links">
<a href="#hh-subscribe">{t("How to subscribe in the U.S.", "Cómo contratar en EE. UU.")} <span aria-hidden="true">→</span></a>
<a href="#oats-substitute">{t("Follow Ana’s request for oats", "Sigue el pedido de avena de Ana")}</a>
<a href="{route("shared", locale)}#picking">{t("Check off rice together", "Marquen el arroz en equipo")}</a>
<a href="#iphone-guide-heading">{t("Explore the planning tools", "Explora las opciones para planear")}</a></div>
</section>
<section id="plan-us-roles" class="plan-roles" aria-labelledby="plan-steps-title">
<h3 id="plan-steps-title">{t("Who needs a spot on Mar’s plan?", "¿Quién necesita un lugar en el plan de Mar?")}</h3>
<dl>
<div><dt>{t("Purchasing adult", "Quien paga")}</dt>
<dd>{t("Mar can give both spots to other adults. As the assigned shopper, only Mar approves changes and checks out.", "Mar puede dar ambos lugares a otras personas adultas. Como está a cargo de la compra, solo ella aprueba cambios y paga en caja.")}</dd></div>
<div><dt>{t("Named planner", "Quien tiene un lugar asignado")}</dt>
<dd>{t("With a spot, Ana can compare four dinners and save a week with Mar. Joining a trip and seeing its budget require separate permissions.", "Con un lugar, Ana puede comparar cuatro cenas y guardar el menú semanal con Mar. Necesita un permiso para participar en la compra y otro para ver el presupuesto.")}</dd></div>
<div><dt>{t("Invited adult", "Persona adulta invitada")}</dt>
<dd>{t("Just asking for oats? Ana needs permission on a trip that accepts requests. She can keep using Free.", "¿Ana solo quiere pedir avena? Puede usar el plan gratis si la compra admite solicitudes y tiene permiso para hacerlas.")}</dd></div>
</dl></section>
{milk_example(locale)}
{plan_help(locale, household=True)}</section>
<script src="/assets/plan-country.js" defer></script>'''


def membership_help(locale):
    def t(en, es):
        return local(locale, en, es)

    def help_link(topic):
        language = t("en", "es")
        return f"https://help.roominthecart.com/support?lang={language}#{topic}-{language}"

    invitation = plan_detail(
        f"/assets/screens/{locale}/plan-invitation.webp",
        screen_sources(locale, "plan-invitation", "(max-width: 768px) 83vw, 470px")
        + f' width="{t(1206,1320)}" height="{t(860,964)}"',
        t("Household membership includes an option for adults with an invitation.",
          "En Configuración, Hogar reúne las solicitudes del hogar, los permisos y la membresía."),
        t("Enlarge the invitation", "Ampliar la invitación"),
    )
    terms_url = f"/assets/screens/{locale}/household-membership"
    membership = plan_detail(
        f"{terms_url}.webp", f'src="{terms_url}-detail.webp" width="850" height="{t(603,541)}"',
        t("U.S. example. Annual renewal at USD 24.99 with controls to restore purchases and manage the subscription.",
          "Ejemplo de México. No hay suscripciones anuales nuevas. Se puede seguir con el plan gratis o restaurar compras."),
        t("Enlarge the membership screen", "Ampliar la pantalla de membresía"),
    )
    return f'''<section id="hh-invitation" class="hh-join" aria-labelledby="hh-invitation-title">
<div><p class="hh-eyebrow">{t("Joining a U.S. household", "Unirte a un hogar de EE. UU.")}</p>
<h2 id="hh-invitation-title">{t("Got an <em>invitation?</em>", "¿Recibiste una <em>invitación?</em>")}</h2>
<p>{t("Joining is free, even with a Mexico App Store account. On your iPhone, open your own adult account. In Household, enter the full invitation code and check the household name and your role before joining.",
"Unirte es gratis, incluso si usas la App Store de México. Abre tu propia cuenta de adulto en el iPhone. En Hogar, ingresa el código completo de la invitación. Revisa el nombre del hogar y tu función antes de unirte.")}</p>
<p>{t("Keep the code private. If it expires, ask the organizer for a new invitation.",
"Mantén el código en privado. Si vence, pídele otra invitación a quien organiza el hogar.")}</p>
<a href="#hh-seats">{t("Check who needs a planning seat", "Ver quién necesita un lugar para planear")} <span aria-hidden="true">↓</span></a></div>
<div class="hh-invite-proof">{invitation}</div></section>
<section class="hh-questions" id="hh-billing" aria-labelledby="hh-billing-title">
<div class="hh-help-intro"><h2 id="hh-billing-title">{t("Membership and billing", "Membresía y cobros")}</h2>
<p>{t("Two adults can plan for everyone at the table. The person who pays decides who gets those two spots.",
"Dos personas adultas pueden planear para todos los que se sienten a la mesa. Quien paga decide a quién asignar esos dos lugares.")}</p>
<a href="{help_link("household")}">{t("Get membership help", "Consultar la ayuda de la membresía")} <span aria-hidden="true">↗</span></a></div>
<div class="hh-faq">
<h3>{t("Planning and privacy", "Planes y privacidad")}</h3>
<details id="hh-seats" data-language-detail><summary>{t("Who needs a planning seat?", "¿Quién necesita un lugar para planear?")}</summary>
<p>{t("Each seat gives one adult access to planning tools. The payer can use one seat and assign the other, or give both to two other adults. They can transfer or remove seats in Room in the Cart. Apple Family Sharing is off for this plan.",
"Cada lugar da acceso a las herramientas de planificación a una persona adulta. Quien paga puede ocupar un lugar y asignar el otro, o dar ambos a otras dos personas adultas. Puede transferirlos o quitarlos en Room in the Cart. Este plan tiene desactivado Compartir en familia de Apple.")}</p>
<p>{t("With an invitation, an adult in Mexico can join for free. Planning takes one of those two seats. Only the assigned shopper checks out.", "Con una invitación, una persona adulta en México puede unirse gratis. Para planear necesita uno de los dos lugares. Solo la persona a cargo paga en caja.")}</p>
<a href="#hh-invitation">{t("How to accept an invitation", "Cómo aceptar una invitación")}</a></details>
<details><summary>{t("Can we plan for a family of four?", "¿Podemos planear para una familia de cuatro?")}</summary>
<p>{t("Yes. Two adults can plan dinner for four. If you’re cooking ahead, enter four portions for dinner and two more for tomorrow’s lunch.",
"Sí. Dos personas adultas pueden planear la cena para cuatro. Si cocinan con anticipación, indiquen cuatro porciones para la cena y dos más para el almuerzo de mañana.")}</p></details>
<details><summary>{t("Can the other planner see my pantry?", "¿La otra persona puede ver mi despensa?")}</summary>
<p>{t("Your pantry stays private on your iPhone when you join a household or get a seat. You choose which foods to share. You can check who has access to each trip, its groceries and its budget.",
"Tu despensa sigue privada en tu iPhone cuando te unes a un hogar o recibes un lugar. Tú decides qué alimentos compartir. Puedes revisar quién tiene acceso a cada compra, sus productos y su presupuesto.")}</p>
<a href="{route("features", locale)}#permission-help">{t("Find the permissions guide", "Consulta la guía de permisos")}</a></details>
<details><summary>{t("Who can change a shared trip?", "¿Quién puede cambiar una compra compartida?")}</summary>
<p>{t("An adult on Free can ask for groceries when requests are allowed and they have permission. Shopping, seeing a budget and approving changes each require separate access. A second planner with menu access can suggest moving dinner. The assigned shopper reviews and confirms.",
"Una persona adulta con el plan gratis puede pedir productos si la compra admite solicitudes y tiene permiso. Participar en la compra, ver el presupuesto y aprobar cambios requieren permisos distintos. La otra persona con acceso al menú puede proponer mover una cena. Quien lleva la compra revisa y confirma el cambio.")}</p>
<a href="{route("shared", locale)}#request">{t("Follow a grocery request", "Sigue una solicitud del súper")}</a></details>
<details><summary>{t("Can I see a price another shopper saved?", "¿Puedo consultar un precio que guardó otra persona?")}</summary>
<p>{t("On an eligible U.S. shared trip, an adult with permission to view a saved price can check details such as the size of the oat bag. Only the assigned shopper can record a new price. Comparing stores also requires a planning seat and budget access for each trip.",
"En una compra compartida elegible de EE. UU., una persona adulta con permiso para consultar un precio puede revisar datos como el tamaño del paquete de avena. Solo quien lleva la compra puede registrar un precio nuevo. Comparar tiendas también requiere un lugar para planear y acceso al presupuesto de cada compra.")}</p>
<a href="{route("pricebook", locale)}#compare-basket">{t("Compare saved prices", "Compara precios guardados")}</a></details>
<h3>{t("Your Apple subscription", "Tu suscripción de Apple")}</h3>
<details id="hh-subscribe" data-language-detail><summary>{t("How will I subscribe?", "¿Cómo podré suscribirme?")}</summary>
<p>{t("When the app launches, eligible U.S. App Store accounts will find the offer in <strong>Settings → Household membership</strong> on iPhone. Sign in with your adult account and choose your household. Apple shows the annual price and the amount due before you confirm. Only Free is planned for Mexico at launch.",
"Cuando se lance la app, las cuentas elegibles de la App Store de Estados Unidos encontrarán la oferta en <strong>Configuración → Membresía del hogar</strong> en el iPhone. Inicia sesión con tu cuenta de adulto y elige tu hogar. Apple muestra el precio anual y el importe por pagar antes de confirmar. En México solo está previsto el plan gratis al lanzamiento.")}</p></details>
<details id="hh-restore" data-language-detail><summary>{t("How do I renew or restore a purchase?", "¿Cómo renuevo o restauro la compra?")}</summary>
<p>{t("If you paid, sign in with the same adult account and choose the original household. Go to <strong>Settings → Household membership → Restore Purchases</strong>. Use the Apple Account that paid.</p><p>Someone else paid? Ask them to check your planning spot. In Household membership, tap <b>Refresh my planning access</b>. The plan renews yearly until the payer cancels in Apple Subscriptions. If paid access ends, you keep your private Free work and personal exports.",
"Si tú pagaste, entra con la misma cuenta de adulto y elige el hogar original. Ve a <strong>Configuración → Membresía del hogar → Restaurar compras</strong>. Usa la cuenta de Apple con la que pagaste.</p><p>¿Pagó otra persona? Pídele que revise tu lugar para planear. En Membresía del hogar, toca <b>Actualizar mi acceso a la planificación</b>. El plan se renueva cada año hasta que quien paga lo cancele en Suscripciones de Apple. Al terminar el plan, conservas tus datos privados del plan gratis y tus exportaciones personales.")}</p>
<nav class="guide-jumps" aria-label="{t("Purchase help", "Ayuda con la compra")}"><a href="{help_link("restore")}">{t("Restore access to Household", "Recupera el acceso al plan Hogar")}</a><a href="{help_link("renewal")}">{t("Manage or cancel renewal", "Administra o cancela la renovación")}</a></nav></details>
<details class="hh-membership-screen"><summary>{t("See the U.S. membership screen on iPhone", "Ver la pantalla de membresía en México")}</summary>
<figure class="hh-terms-screen">{membership}<figcaption>{t("U.S. preview · Ana and Mar see one yearly price of USD 24.99 for up to two adults. This screenshot can’t start a purchase.",
"Vista previa en México · Ana y Mar pueden seguir usando el plan gratis. La app no les ofrece una nueva suscripción en la App Store de México.")}</figcaption></figure></details>
</div></section>
<nav class="plan-next" aria-label="{t("Free tools and availability", "Herramientas gratis y disponibilidad")}">
<a href="{route("free", locale)}#iphone-availability">{t("Check iPhone availability", "Consultar la disponibilidad para iPhone")}</a>
<a href="{route("meals", locale)}#wm-plan-title">{t("Try the free web planner", "Arma tu menú gratis en la web")} <span aria-hidden="true">→</span></a></nav>'''


def render(locale):
    def t(en, es):
        return local(locale, en, es)

    home = route("home", locale)
    stem = "09-three-dinners"
    alt = t("Two more cooking nights are selected. The example keeps 200 g of rice for lunch and leaves the coffee unpriced.",
            "Hay dos noches más para cocinar. El ejemplo aparta 200 g de arroz para el almuerzo y deja el café sin precio.")
    return f'''<article class="plan-page hh-guide wrap">
<nav class="hh-crumb" aria-label="{t("Breadcrumb", "Ruta de navegación")}"><a href="{home}">{t("Home", "Inicio")}</a> / {t("Household Annual", "Plan Hogar anual")}</nav>
<header class="hh-offer">
<div class="hh-story"><p class="hh-eyebrow">{t("Household Annual · iPhone preview", "Plan Hogar anual · Vista previa para iPhone")}</p>
<h1>{t("Plan a week of dinners together", "Planeen las cenas de la semana")}</h1>
<p>{t("Turn three dinners into one grocery list. Save the menu together and use it again next week.", "Hagan una lista para tres cenas y guarden el menú para otra semana.")}</p></div>
{plan_scene(locale, stem, alt, household=True)}
<aside class="hh-region" aria-label="{t("Household Annual availability", "Disponibilidad del plan Hogar anual")}">
<p class="hh-local-status"><strong>{t("USD 24.99 per year", "USD 24.99 al año")}</strong>
{t("Planned U.S. App Store price. Apple shows the final price. Free is planned for Mexico. You can’t buy Household in the Mexico App Store. No launch date yet.", "Precio previsto en la App Store de Estados Unidos. Apple muestra el precio final. El plan gratis llegará a México. En la App Store de México no puedes contratar Hogar. Aún no hay fecha de lanzamiento.")}</p>
<p class="hh-seat">{t("The payer chooses up to two named adult planners. Apple renews yearly until the payer cancels.", "Quien paga asigna hasta dos lugares, cada uno a nombre de una persona adulta. El plan se renueva cada año hasta que lo cancele.")}</p>
<div class="hh-entry-actions"><a class="button" href="#oats-substitute">{t("See Ana’s oat request", "Ver qué avena pidió Ana")} <span aria-hidden="true">↓</span></a>
<a href="#saved-week">{t("Try a weekly menu", "Probar el menú")}</a>
<a href="#hh-plans">{t("Compare plans", "Ver planes")}</a></div>
<nav class="hh-offer-links" aria-label="{t("Membership help", "Ayuda de la membresía")}"><a href="#hh-seats">{t("Who needs a seat?", "¿Quién ocupa un lugar?")}</a><a href="#hh-restore">{t("Restore a purchase", "Restaurar compra")}</a></nav></aside></header>
{oats_request(locale)}
{saved_week(locale)}
{dinner_list(locale, stem, alt)}
{cupboard_check(locale)}
{serving_time(locale)}
{cooking_questions(locale)}
{household_access(locale)}
{membership_help(locale)}
</article><script src="/assets/household-guide.js" defer></script>'''
