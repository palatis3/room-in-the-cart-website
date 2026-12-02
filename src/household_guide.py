"""Household Annual, named adult planners, and two native dinner-planning examples."""

from html import escape

from responsive_media import screen_sources
from routes import local, route


def metadata(locale):
    return (
        local(locale, "Household Annual for family meal planning on iPhone", "Plan Hogar anual para planear las comidas en familia"),
        local(locale,
              "Plan dinners and ask another adult to check the cupboard before you buy groceries. See how Free and Household Annual compare on iPhone.",
              "Planea las cenas y pídele a otra persona adulta que revise la despensa antes de comprar. Compara el plan gratuito y el plan Hogar anual para iPhone."),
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
<div class="hh-cupboard-intro"><p class="hh-eyebrow">{t("A cupboard check on iPhone", "Una consulta de despensa en el iPhone")}</p>
<h2 id="hh-cupboard-title">{t("“Are we running low on rice?”", "«¿Nos queda arroz?»")}</h2>
<p>{t("Picture another trip. You’re in the rice aisle and Ana is at home. You need 1 kg for two meals. Your list has two 500 g bags, but Ana can check the cupboard before you buy.", "Imagina otra ida al súper. Estás en el pasillo del arroz y Ana está en casa. Necesitas 1 kg para dos comidas. Llevas dos bolsas de 500 g en la lista, pero Ana puede mirar en la alacena antes de que las compres.")}</p>
<p>{t("In <strong>Dinner and cupboard questions</strong>, the assigned shopper selects “Check one ingredient” and chooses rice from the shared draft list. Only Ana receives the question about the rice. Both adults need active, named Household planning seats and access to this shop. The question expires in two hours.", "En <strong>Preguntas sobre la cena y la despensa</strong>, quien tiene la compra a su cargo elige «Revisar un ingrediente» y selecciona el arroz del borrador de la lista compartida. Solo Ana recibe la pregunta sobre el arroz. Las dos personas necesitan un lugar activo a su nombre en el plan Hogar y acceso a esa compra. La pregunta vence en dos horas.")}</p></div>
<div class="hh-cupboard-choice"><fieldset><legend>{t("Try Ana’s reply", "Prueba una respuesta de Ana")}</legend>
<div class="hh-reply-options">{controls}</div></fieldset>
<div class="hh-reply-results" role="status" aria-atomic="true">{results}</div></div></section>'''


def render(locale):
    def t(en, es):
        return local(locale, en, es)

    home = route("home", locale)
    planner = route("meals", locale) + "#weekly-menu"
    support = t("https://help.roominthecart.com/support#household-en",
                "https://help.roominthecart.com/support?lang=es#household-es")
    stem = "09-three-dinners"
    capture = f"/assets/screens/{locale}/{stem}.webp"
    lunch_capture = f"/assets/screens/{locale}/10-reserved-lunch.webp"
    alt = t("Three dinners, one basket. Arroz, Tacos and Bean soup on December 2–4. Known grocery subtotal USD 7.20. One grocery has no price.",
            "Tres cenas, una cesta. Arroz, Tacos y Bean soup (sopa de frijoles) del 2 al 4 de diciembre. Subtotal conocido de USD 7.20. Falta un precio.")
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
         t("If you recorded which instructions you sent, check the last version for that particular cook. Review what changed before sending a correction.",
           "Si registraste qué instrucciones enviaste, consulta la última versión que le mandaste a esa persona. Revisa los cambios antes de enviarle una corrección.")),
    )
    job_markup = "".join(f"<li><h3>{title}</h3><p>{description}</p></li>" for title, description in jobs)
    cooking_markup = "".join(f"<details><summary>{title}</summary><p>{detail}</p></details>" for title, detail in cooking)
    return f'''<article class="hh-guide wrap">
<nav class="hh-crumb" aria-label="{t("Breadcrumb", "Ruta de navegación")}"><a href="{home}">{t("Home", "Inicio")}</a> / {t("Household Annual", "Plan Hogar anual")}</nav>
<header class="hh-hero"><div>
<p class="hh-eyebrow">{t("Household Annual · iPhone preview", "Plan Hogar anual · Avance para iPhone")}</p>
<h1>{t("Plan this week’s dinners together.", "Planea en familia las cenas de la semana.")}</h1>
<p class="hh-lead">{t("Thursday dinner is at Grandma’s. Can you leave a bag of rice at the store and still keep tomorrow’s lunch? Household helps up to two adults plan the meals and see what those changes mean for the grocery list.", "El jueves cenan en casa de la abuela. ¿Puedes comprar una bolsa menos de arroz y todavía guardar el almuerzo de mañana? Con el plan Hogar, hasta dos personas adultas pueden planear las comidas y ver qué cambia en la lista del súper.")}</p>
<p class="hh-hero-links"><a class="button" href="#hh-plans">{t("Compare Free and Household", "Comparar el plan gratuito y el plan Hogar")} <span aria-hidden="true">↓</span></a>
<a class="text-link" href="#hh-basket">{t("See the iPhone planner", "Ver el planificador en el iPhone")}</a>
<a class="text-link" href="#cupboard-check">{t("Try a cupboard check", "Prueba una consulta de despensa")}</a></p>
<p class="hh-note">{t("Household is planned for the United States first.", "El plan anual está previsto primero para Estados Unidos.")}</p></div>
<div class="hh-ledger">
<p class="hh-eyebrow">{t("Sample week from the app", "Semana de ejemplo de la app")}</p>
<h2>{t("Rice for three dinners", "Arroz para tres cenas")}</h2>
<dl><div><dt>{t("Tuesday + Wednesday + Thursday", "Martes + miércoles + jueves")}</dt><dd>300 + 400 + 300 g</dd></div>
<div><dt>{t("In the pantry", "En la despensa")}</dt><dd>500 g</dd></div>
<div><dt>{t("Set aside for lunch", "Apartados para el almuerzo")}</dt><dd>200 g</dd></div></dl>
<p class="hh-tally"><strong>2</strong><span>{t("bags of 500 g to buy", "bolsas de 500 g por comprar")}<small>{t("Rice subtotal", "Subtotal del arroz")} · {two_bags}</small></span></p>
<details class="hh-what-if"><summary>{t("What if we eat out on Thursday?", "¿Y si el jueves cenamos fuera?")}</summary>
<p><strong>{t("Buy one 500 g bag", "Compra una bolsa de 500 g")} · {rice_price}.</strong>
{t("The two dinners need 700 g. You can use 300 g from home, leaving 400 g to buy. Lunch keeps its full 200 g.", "Las dos cenas llevan 700 g. Puedes usar 300 g de casa, así que te faltan 400 g. Los 200 g del almuerzo siguen apartados.")}</p></details>
<p class="hh-small">{t("Example shelf price per bag", "Precio de ejemplo por bolsa")} · {rice_price}. {t("Coffee on the list still needs a price.", "Todavía falta el precio del café en la lista.")}</p>
</div></header>
{cupboard_check(locale)}
<section class="hh-proof" id="hh-basket" aria-labelledby="hh-proof-title">
<div><p class="hh-eyebrow">{t("Inside the iPhone app", "Dentro de la app para iPhone")}</p>
<h2 id="hh-proof-title">{t("Put three saved dinners in one basket.", "Junta tres cenas en una sola compra.")}</h2>
<p>{t("Start with three open nights and at least three saved recipes that fit your preferences. In your private draft shop, choose the nights, time available and extra lunch portions. Review which ingredients can use the same pack.", "Empieza con tres noches libres y al menos tres recetas guardadas que cumplan tus preferencias. En el borrador de tu compra privada, elige las noches, el tiempo disponible y las porciones extra para el almuerzo. Revisa qué ingredientes pueden salir del mismo paquete.")}</p>
<p>{t("In the US example, the list already needs 8 peppers. The dinners add 12. That means three packs of eight in all. The planner shows a known grocery subtotal of USD 7.20 and flags the missing price for beans.", "En este ejemplo de Estados Unidos, la lista ya pide 8 pimientos. Las cenas llevan otros 12. En total se necesitan tres paquetes de ocho. El subtotal conocido de la compra es de USD 7.20 y el planificador indica que falta el precio de los frijoles.")}</p>
<p>{t("Swap one dinner to try a different combination, or review the proposed additions before you confirm. The grocery estimate comes before tax, fees and pantry deductions.", "Cambia una cena para probar otra combinación o revisa qué se agregará antes de confirmar. La estimación todavía no incluye impuestos ni cargos y se calcula antes de descontar lo que hay en la despensa.")}</p>
<a class="text-link" data-zoom data-zoom-alt="{escape(lunch_alt)}" href="{lunch_capture}">{t("See the serving saved for lunch", "Ver la porción apartada para el almuerzo")} <span aria-hidden="true">↗</span></a></div>
<figure class="hh-capture"><a data-zoom data-zoom-alt="{escape(alt)}" href="{capture}"><span class="hh-screen"><img {screen_sources(locale, stem, "(max-width: 720px) 85vw, 360px")} width="1206" height="2622" loading="lazy" decoding="async" alt="{escape(alt)}"></span>
<span>{t("Enlarge the iPhone screen", "Ampliar la pantalla del iPhone")} <span aria-hidden="true">↗</span></span></a>
<figcaption>{t("US example with sample grocery prices.", "Ejemplo en dólares de Estados Unidos. Las recetas conservan sus nombres guardados.")}</figcaption></figure>
</section>
<section class="hh-routines" aria-labelledby="hh-routines-title"><h2 id="hh-routines-title">{t("When you plan with another adult", "Cuando planeas con otra persona")}</h2><ul>{job_markup}</ul>
<p class="hh-more"><a class="text-link" href="{route("shared", locale)}">{t("Follow a family’s grocery request from the list to the aisle", "Sigue la petición de una familia desde la lista hasta el pasillo")} <span aria-hidden="true">→</span></a>
<a class="text-link" href="{route("pickup", locale)}">{t("Follow a pickup that came home short", "Ver qué hacer cuando el pedido llega incompleto")} <span aria-hidden="true">→</span></a></p></section>
<section class="hh-cooking" aria-labelledby="hh-kitchen-title"><h2 id="hh-kitchen-title">{t("From the plan to the kitchen", "Del menú a la cocina")}</h2><div>
<details id="hh-dinner-pairings" open><summary>{t("Which pair of dinners needs another pack?", "¿Para qué par de cenas hace falta otro paquete?")}</summary>
<p>{t("Keep Monday’s quesadillas for two. On Tuesday, the plan calls for tacos for two. In Dinners, choose Tuesday as the night to compare and find an accepted recipe you haven’t picked for this shop, such as tortilla soup. Review the tortilla matches and the rest of the basket.", "Deja las quesadillas del lunes para dos. Para el martes tenías pensados tacos para dos. En Cenas, elige comparar la cena del martes y busca una receta que ya aceptaste pero que aún no hayas elegido para esta compra, como sopa de tortilla. Revisa que las recetas usen las mismas tortillas y comprueba el resto de la lista.")}</p>
<p>{t("You counted 8 tortillas and promised 2 for lunch, leaving 6 for dinner. Quesadillas (4) and tacos (6) need 10, so buy one four-pack. Quesadillas (4) and soup (2) need just the 6 at home. Both plans keep lunch covered.", "Contaste 8 tortillas y apartaste 2 para el almuerzo. Quedan 6 para cenar. Las quesadillas (4) y los tacos (6) necesitan 10, así que hace falta un paquete de 4. Para las quesadillas (4) y la sopa (2) alcanzan las 6 que tienes. En ambos planes se respeta el almuerzo.")}</p>
<p>{t("Suppose the pack is USD 2 and the milk already on the list is USD 3. You have the other dinner ingredients. The priced items add up to USD 5 with tacos or USD 3 with soup. The coffee on the list still needs a price, so neither figure is a final checkout total.", "Supón que el paquete cuesta MXN 16 y la leche que ya estaba en la lista cuesta MXN 24. Tienes los demás ingredientes para las cenas. Lo que ya tiene precio suma MXN 40 con tacos o MXN 24 con sopa. Todavía falta el precio del café de la lista, así que ambos totales son parciales.")}</p>
<p>{t("An adult with an active Household planning seat and budget access can compare the pairings for their shop. The comparison leaves the plan as it is. Changing Tuesday’s dinner takes a separate review and confirmation.", "Una persona adulta con un lugar activo en el plan Hogar y acceso al presupuesto de la compra puede comparar las combinaciones. Al comparar, el menú sigue como estaba. Si decides cambiar la cena del martes, revisa y confirma ese cambio por separado.")}</p></details>
{cooking_markup}
<details id="hh-use-soon" open><summary>{t("Which two dinners could use the zucchini first?", "¿En qué dos cenas puedes usar primero las calabacitas?")}</summary>
<p>{t("The household fridge has 600 g of zucchini marked to use first tomorrow. With 100 g reserved for lunch, 500 g are available. In Household Tonight, a planner with an active seat and shared pantry access can select that batch under Use soon across two dinners.", "En el refri del hogar hay 600 g de calabacitas con fecha para usarlas primero mañana. Ya apartaron 100 g para el almuerzo, así que quedan 500 g disponibles. Con un lugar activo en el plan Hogar y acceso a la despensa compartida, elige esas calabacitas en la opción Usar pronto en dos cenas.")}</p>
<p>{t("Say two reviewed recipes also have their other ingredients covered. Monday’s vegetable skillet uses 200 g of zucchini, leaving 300 g. Tuesday’s soup uses 250 g more. The preview shows 50 g still available after both dinners, with the lunch portion still set aside.", "Supón que ya revisaron dos recetas y tienen sus demás ingredientes. Las verduras salteadas del lunes llevan 200 g de calabacitas y quedan 300 g. La sopa del martes lleva otros 250 g. La vista previa muestra que después de ambas cenas quedarían 50 g disponibles, además de los 100 g apartados para el almuerzo.")}</p>
<p>{t("The assigned shopper with this planning access can review both dinners, choose separate dates and confirm them in a draft shared shop. Pantry counts change when someone records the cooking.", "Quien tiene la compra a su cargo y cuenta con ese acceso puede revisar las dos cenas, elegir un día distinto para cada una y confirmarlas en el borrador de la compra compartida. Las cantidades de la despensa cambian cuando se registra lo que se cocinó.")}</p></details>
<details id="hh-leftovers" open><summary>{t("Who gets the leftover beans on Monday?", "¿Para quién son los frijoles que quedan el lunes?")}</summary>
<p>{t("Suppose you count three leftover portions of beans and put them in the fridge. When you record cooking for a placed shared shop, an active Household seat and permission to record that meal let you reserve portions for another meal shown in the app.", "Supón que te sobraron tres porciones de frijoles y las guardaste en el refri. Al registrar lo que cocinaste para un pedido compartido que ya se hizo, puedes apartar porciones para otra comida que aparezca en la app si tienes un lugar activo en el plan Hogar y permiso para registrar esa comida.")}</p>
<p>{t("For example, Monday’s lunch is listed for Ana’s group and needs one portion of beans. Select that meal and group, set aside one portion and save. One of the three fridge portions is now reserved for Monday. Two are still unassigned.", "Por ejemplo, el almuerzo del lunes figura a nombre del grupo de Ana y necesita una porción de frijoles. Elige esa comida y ese grupo, aparta una porción y guarda el cambio. De las tres que pusiste en el refri, una ya está destinada al lunes y dos siguen sin asignar.")}</p></details>
<p class="hh-more"><a class="text-link" href="{route("batch", locale)}">{t("See which lunches and dinners two cooking days cover", "Ve para qué almuerzos y cenas alcanza con dos días de cocina")} <span aria-hidden="true">→</span></a></p></div></section>
<section class="hh-plans" id="hh-plans" aria-labelledby="hh-plans-title"><h2 id="hh-plans-title">{t("Choose how you plan.", "Elige cómo planear.")}</h2><div class="hh-plan-grid">
<div class="hh-plan"><h3>{t("Free", "Plan gratuito")}</h3>
<p>{t("On iPhone, make a private list, plan dinners by hand, keep one reusable dinner and compare two store quotes you enter. You can keep and export your own records.", "En el iPhone puedes hacer una lista privada, planear las cenas a mano, guardar una cena para repetir y comparar dos cotizaciones que tú captures. Puedes conservar y exportar tus propios registros.")}</p>
<a class="text-link" href="{planner}">{t("Try the free weekly planner on the web", "Probar el planificador semanal gratuito en la web")} <span aria-hidden="true">→</span></a></div>
<div class="hh-plan hh-paid"><h3>{t("Household Annual", "Plan Hogar anual")}</h3>
<p class="hh-price"><strong>USD 49.99</strong> {t("per year", "al año")}</p>
<p class="hh-price-note">{t("Planned US price. Apple will show the actual price before purchase when the offer is available. A Mexico price has yet to be announced.", "Precio previsto para Estados Unidos. Cuando la suscripción esté disponible, Apple mostrará el precio vigente antes de la compra. Aún no se ha anunciado el precio en México.")}</p>
<p>{t("Use your own saved dinners for rotations, basket comparisons and backup plans. The purchasing adult manages the annual subscription and can assign, transfer or remove up to two named adult planning seats in the household. Both can go to other adults.", "Usa tus propias cenas guardadas para repetir menús, comparar compras y preparar alternativas. La persona adulta que paga administra la suscripción anual y puede asignar, transferir o retirar los dos lugares de planificación del hogar. Puede dar ambos a otras personas adultas.")}</p>
<a class="text-link" href="#hh-billing">{t("Check access and billing", "Consultar acceso y cobros")} <span aria-hidden="true">↓</span></a></div></div>
<figure class="hh-terms-screen"><a href="{terms_url}.webp" data-zoom data-zoom-alt="{escape(terms_alt)}">
<img src="{terms_url}-detail.webp" width="850" height="{t(550,635)}" alt="{escape(terms_alt)}" loading="lazy" decoding="async">
<span>{t("Enlarge the membership screen", "Ampliar la pantalla de membresía")} <span aria-hidden="true">↗</span></span></a>
<figcaption><strong>{t("Before you sign in", "Antes de iniciar sesión")}</strong>
{t("Here’s the membership screen on iPhone. It explains who can use the two seats and which tools you can use for free. The App Store price was unavailable on this device.", "Así se ve la membresía en el iPhone. La pantalla explica quién puede usar los dos lugares y qué herramientas puedes usar gratis. El precio del App Store no estaba disponible en este dispositivo.")}</figcaption></figure></section>
<section class="hh-questions" id="hh-billing" aria-labelledby="hh-billing-title"><h2 id="hh-billing-title">{t("Membership and billing", "Membresía y cobros")}</h2>
<dl><div><dt>{t("Where do I find the offer?", "¿Dónde encuentro la suscripción?")}</dt>
<dd>{t("Household is planned for the United States first. If the offer is available to you, open Settings → Household membership on iPhone. Sign in with an eligible adult account and select your household. Apple shows the annual price for your storefront and the charge due before you confirm.", "El plan Hogar está previsto primero para Estados Unidos. Si está disponible para ti, abre Configuración → Membresía del hogar en el iPhone. Inicia sesión con una cuenta de adulto elegible y selecciona tu hogar. Apple muestra el precio anual para tu región y el importe que pagarás antes de confirmar.")}</dd></div>
<div><dt>{t("Is this Apple Family Sharing?", "¿Funciona con Compartir en familia de Apple?")}</dt>
<dd>{t("Apple Family Sharing is turned off for this subscription. The purchaser assigns planning access by name within Room in the Cart. Each person’s pantry starts private. You choose which groceries to share.", "Compartir en familia de Apple está desactivado para esta suscripción. Quien paga asigna el acceso a cada persona por su nombre en Room in the Cart. Tu despensa empieza como privada. Tú eliges qué alimentos compartes.")}</dd></div>
<div><dt>{t("Can we plan for a family of four?", "¿Podemos planear para una familia de cuatro?")}</dt>
<dd>{t("Yes. Two adults can hold the planning seats and plan dinner for four. For example, in a batch-cooking week, enter four dinner portions and two lunch portions for the next day.", "Sí. Dos personas adultas pueden tener los lugares de planificación y planear la cena para cuatro. Por ejemplo, si van a cocinar para varios días, pueden indicar cuatro porciones para la cena y dos para el almuerzo del día siguiente.")}</dd></div>
<div><dt>{t("Who can change a shared shop?", "¿Quién puede cambiar una compra compartida?")}</dt>
<dd>{t("Where connected family requests are available, an authorized contributor can send a request on Free. Shop access, budget access and shopper approval are separate permissions. With access to the shared meal plan, the second planner can propose moving dinner to another night. The assigned shopper reviews and applies the change.", "Si las solicitudes del hogar están disponibles, quien tiene permiso para colaborar puede hacer una solicitud con el plan gratuito. El acceso a una compra, el permiso para ver su presupuesto y la autorización para aprobar cambios se asignan por separado. Con acceso al menú compartido, la otra persona puede proponer cambiar una cena de día. Quien está a cargo de la compra revisa y aplica el cambio.")}</dd></div>
<div><dt>{t("How do renewal and restore work?", "¿Cómo renuevo o restauro la compra?")}</dt>
<dd>{t("The membership renews each year. The purchaser can manage or cancel renewal in Apple Subscriptions. To restore, open the same household with the purchasing adult account and choose Restore Purchases using the Apple Account that paid. If paid access ends, your private Free work stays available.", "La membresía se renueva cada año. Quien paga puede administrar o cancelar la renovación en Suscripciones de Apple. Para restaurar, abre el mismo hogar con la cuenta de adulto que hizo la compra, usa la misma cuenta de Apple y elige Restaurar compras. Si termina el acceso de pago, conservas tus registros privados del plan gratuito.")}</dd></div></dl>
<p class="hh-more"><a class="text-link" href="{support}">{t("Get membership help", "Consultar la ayuda de la membresía")} <span aria-hidden="true">↗</span></a>
<a class="text-link" href="{home}#hp-app-title">{t("Check iPhone availability", "Consultar la disponibilidad para iPhone")} <span aria-hidden="true">→</span></a></p>
</section></article>'''
