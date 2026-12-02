"""A family recipe from a message, through the cooking session, to counted leftovers."""
from html import escape

from responsive_media import screen_sources
from routes import local, route


def metadata(locale):
    return (
        local(locale, "Recipe organizer and step-by-step cooking on iPhone",
              "Organizador de recetas y cocina paso a paso en iPhone"),
        local(locale, "Take a family soup recipe from a text message to Sunday dinner. Organize your recipes, follow the steps with timers and set aside the leftovers you counted.",
              "Pasa la receta de sopa de un mensaje a la cena del domingo. Organiza tus recetas, sigue los pasos con temporizadores y aparta las porciones que te sobraron."),
    )


def _capture(locale, stem, alt, action, caption):
    original = f"/assets/screens/{locale}/{stem}.webp"
    source = (screen_sources(locale, stem, "(max-width: 700px) 88vw, 400px")
              if stem == "05-dinners" else f'src="{original}"')
    return f'''<figure class="rg-capture"><a data-zoom href="{original}" data-zoom-alt="{escape(alt)}">
<div class="rg-screen rg-screen-{stem}"><img {source} width="1206" height="2622" loading="lazy" decoding="async" alt="{escape(alt)}"></div>
<span>{action} <span aria-hidden="true">↗</span></span></a><figcaption>{caption}</figcaption></figure>'''


def share_step(locale):
    def t(en, es):
        return local(locale, en, es)

    responses = (
        ("accept", t("Accept the step", "Aceptar el paso"),
         t("Luis agrees to warm the tortillas. Mar sees his reply and can finish the soup. Once the tortillas are warm, cooking progress is marked separately in the cooking session.",
           "Luis se encarga de calentar las tortillas. Mar ve la respuesta y puede terminar la sopa. Cuando las tortillas estén calientes, hay que marcar el avance por separado en la sesión de cocina.")),
        ("decline", t("Decline the request", "Rechazar la solicitud"),
         t("Luis can’t leave the table. Mar sees that he declined and can warm the tortillas herself.",
           "Luis está poniendo la mesa y no puede ayudar. Mar ve su respuesta y puede calentar las tortillas ella misma.")),
        ("release", t("Give it back after accepting", "Devolver el paso después de aceptar"),
         t("Luis accepted, then had to take a call. He releases the step before six. Mar can see he’s no longer taking it and can pick it up herself.",
           "Luis ya había aceptado, pero recibe una llamada. Antes de las seis devuelve el paso. Mar ve que Luis ya no se encargará y que ella puede calentar las tortillas.")),
    )
    replies = "".join(
        f'<details id="step-{key}" name="step-reply"{" open" if key == "accept" else ""}>'
        f'<summary>{label}</summary><p>{effect}</p></details>'
        for key, label, effect in responses
    )
    return f'''<section id="share-a-step" class="rg-handoff" aria-labelledby="rg-handoff-title">
<div class="rg-handoff-context"><p class="rg-eyebrow">{t("Household · Cooking together", "Plan Hogar · Cocinar en equipo")}</p>
<h2 id="rg-handoff-title">{t("Who’s warming the tortillas?", "¿Quién calienta las tortillas?")}</h2>
<p>{t("At 5:40 p.m., Mar is watching the soup. Luis can give her a hand with the tortillas. With their shared shop selected, Mar opens “Hand off this step” from the current instruction. She checks the one line Luis will see and sets it to expire at six.",
      "Son las 5:40 p. m. Mar está al pendiente de la sopa y Luis puede ayudar con las tortillas. Con la compra compartida seleccionada, Mar toca «Encargar este paso» desde la instrucción actual. Revisa la única instrucción que verá Luis y fija las seis como hora límite.")}</p>
<p>{t("Both adults have active named Household seats and access to the same open shop. Mar is its assigned shopper. She can withdraw the request if plans change.",
      "Los dos tienen un lugar activo a su nombre en el plan Hogar y acceso a la misma compra abierta. A Mar le asignaron la compra. Si cambian los planes, ella puede retirar la solicitud.")}</p></div>
<div class="rg-handoff-card"><div class="rg-handoff-label"><span>{t("Mar to Luis", "De Mar para Luis")}</span><time datetime="17:40">{t("5:40 p.m.", "5:40 p. m.")}</time></div>
<p class="rg-handoff-request">{t("“Warm 6 tortillas.”", "«Calienta 6 tortillas».")}</p>
<p class="rg-handoff-expiry">{t("Request expires at 6 p.m.", "La solicitud vence a las 6 p. m.")}</p>
<h3>{t("What can Luis do?", "¿Qué puede hacer Luis?")}</h3>{replies}</div></section>'''


def render(locale):
    def t(en, es):
        return local(locale, en, es)

    def link(key, en, es):
        return f'<a class="text-link" href="{route(key, locale)}">{t(en, es)} <span aria-hidden="true">→</span></a>'

    dinner_screen = _capture(locale, "05-dinners",
        t("The Dinners screen has entries for the Dinner library, this week’s meals and matching recipes to My Pantry.",
          "La pantalla de Cenas permite abrir la biblioteca, ver el menú de la semana y buscar recetas con lo que hay en Mi despensa."),
        t("Enlarge the Dinners screen", "Ampliar la pantalla de Cenas"),
        t("Open Dinner library from Dinners to find a saved recipe. Choose This week to see the meals you already planned.",
          "Desde Cenas, abre la biblioteca para buscar una receta guardada. En Esta semana puedes ver las comidas que ya planeaste."))
    reserved_screen = _capture(locale, "10-reserved-lunch",
        t("A three-night plan shows one serving of Arroz held for lunch above the three saved recipes Arroz, Tacos and Bean soup.",
          "El plan de tres noches muestra una porción de Arroz apartada para el almuerzo y tres recetas seleccionadas, Arroz, Tacos y Bean soup."),
        t("Enlarge the lunch hold", "Ampliar la reserva para el almuerzo"),
        t("In this separate Household example, one serving of rice is already set aside for lunch when the shopper reviews three recipes.",
          "En este otro ejemplo del plan Hogar, la persona que hace la compra ya apartó una porción de arroz para el almuerzo antes de revisar tres recetas."))

    note_lines = (
        t("1 cup dry lentils, rinsed", "1 taza de lentejas secas, enjuagadas"),
        t("4 cups broth", "4 tazas de caldo"),
        t("Salt to taste", "Sal al gusto"),
        t("Simmer 25 minutes, then taste.", "Deja hervir a fuego lento 25 minutos y prueba."),
        t("Use the little blue pot.", "Usa la ollita azul."),
    )
    note = "".join(f"<li>{line}</li>" for line in note_lines)
    portions = (
        ("4", t("servings made", "porciones preparadas")),
        ("2", t("eaten on Sunday", "se comieron el domingo")),
        ("1", t("for Monday lunch", "para el almuerzo del lunes")),
        ("1", t("for Tuesday dinner", "para la cena del martes")),
    )
    count = "".join(f"<div><dt>{label}</dt><dd>{number}</dd></div>" for number, label in portions)

    return f'''<article class="wrap rg-article">
<nav aria-label="{t("Breadcrumb", "Ruta de navegación")}" class="rg-crumb"><a href="{route("home", locale)}">{t("Home", "Inicio")}</a> / <a href="{route("features", locale)}">{t("iPhone features", "Funciones para iPhone")}</a> / {t("Recipe organizer", "Recetario")}</nav>
<header class="rg-hero"><div class="rg-intro"><div class="rg-app-line"><p class="rg-eyebrow">{t("Recipe organizer for iPhone", "Organizador de recetas para iPhone")}</p><a href="{route("home", locale)}#hp-app-title">{t("iPhone availability", "Disponibilidad para iPhone")}</a></div>
<h1>{t("Your family recipes, ready for the stove.", "Las recetas de tu familia, listas para cocinar.")}</h1>
<p class="rg-deck">{t("Start your digital recipe book with the lentil soup your aunt sent by text. On Sunday, check how long it should simmer. After dinner, record which portion you packed for Monday’s lunch.", "Tu recetario digital puede empezar con la sopa de lentejas que te mandó tu tía por mensaje. El domingo, consulta cuánto tiempo se cocina. Después de cenar, anota qué porción apartaste para el almuerzo del lunes.")}</p>
<nav class="rg-jumps" aria-label="{t("Recipe tasks", "Opciones del recetario")}">
<a href="#recipe-review">{t("Save your first recipe", "Guardar mi primera receta")} <span aria-hidden="true">↓</span></a>
<a href="#serve-time">{t("Work back from dinner", "Calcular cuándo empezar")} <span aria-hidden="true">↓</span></a>
<a href="#share-a-step">{t("Hand off one cooking step", "Encargar un paso de cocina")} <span aria-hidden="true">↓</span></a></nav></div>
<figure class="rg-letter"><figcaption>{t("From Elena’s message", "Del mensaje de Elena")}</figcaption>
<p class="rg-letter-title">{t("Sunday lentil soup", "Sopa de lentejas del domingo")}</p>
<ul>{note}</ul><p class="rg-yield">{t("Makes four bowls.", "Salen cuatro platos.")}</p></figure></header>

<section id="recipe-review" class="rg-spread"><div><h2>{t("Keep the little blue pot in the recipe.", "La ollita azul también va en la receta.")}</h2>
<p>{t("In Dinners, choose the option to paste ingredients and steps. Paste Elena’s whole message, then check how the app read it. Keep the lentils and broth as measured ingredients. For the salt, choose “Use without a measured amount.”", "En Cenas, elige la opción de pegar ingredientes y pasos. Pega el mensaje completo de Elena y revisa cómo lo interpretó la app. Guarda las lentejas y el caldo con sus cantidades. Para la sal, elige usarla sin una cantidad medida.")}</p>
<p>{t("Make the simmer instruction a step and the blue-pot reminder a note. You can undo the last line choice. Enter four servings, then review and save. The original message stays with the recipe for the next time someone asks which pot Elena meant.", "Marca la cocción a fuego lento como un paso y guarda lo de la olla como nota. Puedes deshacer la última elección. Indica que rinde cuatro porciones, revisa la receta y guárdala. El mensaje original queda junto a la receta por si alguien pregunta a qué olla se refería Elena.")}</p>
<p>{t("Later, search the Dinner library for an ingredient like lentils, or pin the recipe to Cook soon. Free includes one reusable dinner. You can change which dinner fills that spot after a review.", "Después puedes buscar «lentejas» en la biblioteca o marcar la receta para cocinarla pronto. El plan gratuito incluye una cena que puedes volver a usar. Puedes cambiar la cena que ocupa ese lugar después de revisarla.")}</p></div>{dinner_screen}</section>

<section class="rg-sources"><h2>{t("Where did you find the recipe?", "¿De dónde viene tu receta?")}</h2>
<details><summary>{t("A photo of a recipe card", "Una foto de una receta")}</summary>
<p>{t("Open recipe review from text or photo. Take a picture or choose a photo, then compare the proposed title, servings and ingredients with the card. Check fractions and units before accepting the recipe. You can reopen the original wording and a saved photo from its source.", "Abre la revisión de recetas a partir de texto o foto. Toma una foto o elige una que ya tengas. Compara el título, las porciones y los ingredientes con el original. Revisa las fracciones y las unidades antes de aceptar. Después puedes volver a consultar el texto original y la foto guardada.")}</p></details>
<details><summary>{t("A website or a link from a friend", "Una página web o un enlace que te mandaron")}</summary>
<p>{t("Paste an HTTPS address or choose a recipe link you shared from your browser in the past seven days. Tap Read recipe to contact the site. If the page lacks readable recipe details, keep the link in a draft and fill them in yourself.", "Pega una dirección HTTPS o elige un enlace que hayas compartido desde tu navegador en los últimos siete días. Toca Leer receta para consultar la página. Si la app no puede leer los datos, guarda el enlace en un borrador y completa la receta a mano.")}</p></details>
<details><summary>{t("A cookbook you already keep in Paprika", "Un recetario que ya tienes en Paprika")}</summary>
<p>{t("Choose the .paprikarecipes collection you exported. Review the recipes and their categories before saving private copies on this iPhone. You can filter the saved collection by category. Recipe JSON-LD files and saved recipe drafts can also be imported.", "Elige el archivo .paprikarecipes que exportaste. Revisa las recetas y sus categorías antes de guardar copias privadas en este iPhone. Después puedes filtrar el recetario por categoría. También puedes importar archivos de recetas en formato JSON-LD y borradores guardados.")}</p></details>
</section>

<section id="serve-time" class="rg-schedule" aria-labelledby="rg-schedule-title"><div>
<p class="rg-eyebrow">{t("Household · Serve-time schedule", "Plan Hogar · Horario de cocina")}</p>
<h2 id="rg-schedule-title">{t("Dinner at six. When should the soup go on?", "Si cenan a las seis, ¿a qué hora pones la sopa?")}</h2>
<p>{t("Open the prep section of Sunday’s dinner in your private meal plan. With an active Household planning seat, you can set a serving time and work backward. For Elena’s soup, allow 10 minutes to rinse the lentils and heat the broth, then 25 minutes to simmer. Put those steps in order and set the serving time to 6 p.m.", "Abre la sección de preparación de la cena del domingo en tu plan de comidas privado. Con acceso activo de planificación en el plan Hogar puedes fijar la hora de servir y calcular cuándo empezar. Para la sopa de Elena, calcula 10 minutos para enjuagar las lentejas y calentar el caldo, y luego 25 para cocerlas a fuego lento. Pon los pasos en ese orden y elige las seis de la tarde para servir.")}</p>
<p>{t("Review the cooking times before saving. If you enter only 30 minutes of available time, the app shows that you need five more. Starting at 5:30? Set the serving time to 6:05 and the available time to 35 minutes, then review the new schedule.", "Revisa el horario antes de guardarlo. Si indicas que solo tienes 30 minutos, la app te avisa que necesitas cinco más. Si vas a empezar a las 5:30, cambia la hora de servir a las 6:05 y el tiempo disponible a 35 minutos. Luego revisa el nuevo horario.")}</p></div>
<ol class="rg-clock" aria-label="{t("Sunday cooking schedule", "Horario de cocina del domingo")}">
<li><time datetime="17:25">{t("5:25 p.m.", "5:25 p. m.")}</time><span>{t("Rinse the lentils and heat the broth.", "Enjuaga las lentejas y calienta el caldo.")}</span></li>
<li><time datetime="17:35">{t("5:35 p.m.", "5:35 p. m.")}</time><span>{t("Add the lentils and simmer for 25 minutes.", "Agrega las lentejas y cuece a fuego lento durante 25 minutos.")}</span></li>
<li><time datetime="18:00">{t("6 p.m.", "6 p. m.")}</time><span>{t("Taste the soup and serve.", "Prueba la sopa y sirve.")}</span></li></ol></section>

<section class="rg-stove"><div><p class="rg-eyebrow">{t("Sunday evening", "El domingo por la tarde")}</p><h2>{t("Keep your place while the soup simmers.", "Sigue donde te quedaste mientras se cuece la sopa.")}</h2>
<p>{t("Choose the soup for Sunday and review its groceries. When you’re ready, open the planned dinner to cook. The current instruction sits above its linked ingredients. If a step has no ingredient links, the whole list is there to check.", "Elige la sopa para el domingo y revisa los ingredientes de la compra. Cuando vayas a cocinar, abre la cena planeada. Debajo del paso aparecen los ingredientes que vinculaste. Si el paso todavía no tiene ingredientes vinculados, puedes consultar la lista completa.")}</p>
{link("recipes", "See how to shop for selected ingredients", "Cómo comprar solo los ingredientes que elegiste")}</div>
<ol class="rg-actions"><li><h3>{t("Start the 25-minute timer", "Pon el temporizador de 25 minutos")}</h3><p>{t("Enter the minutes on the simmer step. Open Timers to check what’s running or return to the instruction when the timer finishes.", "Escribe los minutos en el paso de cocción. Abre Temporizadores para ver cuánto falta o regresar a la instrucción cuando termine.")}</p></li>
<li><h3>{t("Hear the instruction", "Escucha la instrucción")}</h3><p>{t("Prepare the step for read-aloud, check the words and tap play. The iPhone uses an installed voice. With VoiceOver on, use VoiceOver to read the step.", "Prepara la lectura en voz alta, revisa el texto y toca reproducir. El iPhone usa una voz instalada. Si tienes VoiceOver activado, úsalo para escuchar el paso.")}</p></li>
<li><h3>{t("Leave a note for next time", "Deja una nota para la próxima vez")}</h3><p>{t("If the lentils needed five more minutes in your pot, add that observation or a private photo to the step. You’ll know why you checked them a second time.", "Si en tu olla las lentejas necesitaron cinco minutos más, anótalo en ese paso o agrega una foto privada. Así recordarás por qué volviste a probarlas.")}</p></li></ol></section>

{share_step(locale)}

<section class="rg-counted"><p class="rg-eyebrow">{t("After dinner", "Después de cenar")}</p><h2>{t("Count what’s actually left in the pot.", "Cuenta lo que quedó en la olla.")}</h2>
<p>{t("With My Pantry set up, open Record cooking and leftovers from the planned dinner. Choose the ingredients and batches you used. In this example you made four bowls, ate two and counted two more as you packed them.", "Con Mi despensa configurada, abre la opción de registrar la cocción y las sobras desde la cena planeada. Selecciona los ingredientes y los lotes que usaste. En el ejemplo preparaste cuatro porciones, se comieron dos y contaste otras dos al guardarlas.")}</p>
<dl class="rg-portions" aria-label="{t("Sunday soup portions", "Porciones de la sopa del domingo")}">{count}</dl>
<p>{t("Record two leftover portions and their storage location. Hold one for Monday lunch and plan the other for Tuesday dinner. Check the resulting pantry counts before confirming. When Tuesday comes, you can mark the dinner served, move it to another day or release its portion.", "Registra las dos porciones que sobraron y dónde las guardaste. Aparta una para el almuerzo del lunes y programa la otra para la cena del martes. Revisa las cantidades de la despensa antes de confirmar. El martes puedes marcar la cena como servida, cambiarla de día o liberar la porción.")}</p>
{link("food", "Explore pantry counts and reservations", "Ver cantidades y reservas en la despensa")}</section>

<section class="rg-spread"><div><p class="rg-eyebrow">{t("Household meal planning", "Planeación con el plan Hogar")}</p><h2>{t("When two cooking days have to cover the week.", "Cuando solo tienes dos días para cocinar.")}</h2>
<p>{t("In a private draft shop, an adult with an active planning seat can choose two cooking dates and an accepted recipe for each. Enter the dinner portions and the lunches you’ve promised for each day. Review how much to cook and which groceries that takes before confirming the week.", "En el borrador de una compra privada, una persona adulta con un lugar activo de planificación puede elegir dos fechas para cocinar y una receta aceptada para cada una. Indica cuántas porciones necesitas para cenar y cuántos almuerzos ya prometiste para cada día. Revisa cuánto vas a cocinar y qué necesitas comprar antes de confirmar la semana.")}</p>
<p><a class="text-link" href="{route("batch", locale)}#portion-calendar">{t("See which lunches and dinners two pots can cover", "Mira para cuántas comidas y cenas alcanzan dos ollas")} <span aria-hidden="true">→</span></a></p>
<p>{t("If you're choosing three different dinners instead, the three-night basket shows existing holds alongside the recipes. You can see the lunch you promised before choosing what else to cook.", "Si prefieres elegir tres cenas distintas, la canasta de tres noches muestra las reservas que ya hiciste junto a las recetas. Así puedes ver el almuerzo que apartaste antes de decidir qué más cocinar.")}</p>
<a class="text-link" href="{route("household", locale)}#saved-week">{t("Reuse a saved week and check what changed", "Reutiliza una semana guardada y revisa qué cambió")} <span aria-hidden="true">→</span></a></div>{reserved_screen}</section>
<footer class="rg-next"><h2>{t("Planning your next pot of soup?", "¿Vas a preparar otra olla de sopa?")}</h2>
<p>{t("Use the free web calculator to work out ingredient amounts for a different number of servings. If you need another carton of broth, check when and where you bought the last one and which pack size that price covered.", "Usa la calculadora web gratis para ajustar los ingredientes si cambias el número de porciones. Si necesitas otra caja de caldo, consulta cuándo y dónde compraste la anterior y de qué tamaño era la caja por la que pagaste ese precio.")}</p>
<a class="text-link" href="{route("pricebook", locale)}#pb-paid">{t("Look up a price you recorded on iPhone", "Consulta un precio que guardaste en tu iPhone")} <span aria-hidden="true">→</span></a>
{link("scaler", "Open the recipe serving calculator", "Abrir la calculadora de porciones")}<a class="text-link" href="{route("home", locale)}#hp-app-title">{t("Check iPhone availability", "Consultar la disponibilidad para iPhone")} <span aria-hidden="true">→</span></a></footer></article>'''
