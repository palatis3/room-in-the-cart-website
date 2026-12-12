"""A family recipe from a message, through the cooking session, to counted leftovers."""
import kitchen_stories as stories
from html import escape

from routes import local, route


def metadata(locale):
    return (
        local(locale, "Recipe organizer and step-by-step cooking on iPhone",
              "Cómo hacer un recetario familiar en el iPhone"),
        local(locale, "See how to save a family recipe on iPhone with the original notes. Follow the steps for lentil soup and keep the cook’s tip about which pot to use.",
              "Arma tu recetario digital en el iPhone. Guarda la receta de sopa de lentejas que recibiste por mensaje, con las porciones y la nota sobre qué olla usar."),
    )


def _capture(locale, stem, alt, action, caption):
    original = f"/assets/screens/{locale}/{stem}.webp"
    if stem == "05-dinners":
        detail, width, height = "05-dinners-guide-detail", 1126, (604 if locale == "es-MX" else 580)
    else:
        detail, width, height = "batch-reserved-rice", 780, 415
    return f'''<figure class="rg-capture guide-detail"><a data-zoom href="{original}" data-zoom-alt="{escape(alt)}">
<div class="rg-screen rg-screen-{stem}"><img src="/assets/screens/{locale}/{detail}.webp" width="{width}" height="{height}" loading="lazy" decoding="async" alt="{escape(alt)}"></div>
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
<p>{t("At 5:40 p.m., Mar is watching the soup. Luis can give her a hand with the tortillas. With their shared shop selected, Mar opens “Hand off this step” in the recipe. She checks the one line Luis will see and sets the deadline for six.",
      "Son las 5:40 p. m. Mar está al pendiente de la sopa y Luis puede ayudar con las tortillas. Con la compra compartida seleccionada, Mar toca «Encargar este paso» desde la instrucción actual. Revisa la única instrucción que verá Luis y fija las seis como hora límite.")}</p>
<p>{t("Mar and Luis each have an active Household seat in their own name. Both adults have access to the same open shop. Mar is in charge of the shop. She can take the step back if plans change.",
      "Ambos son adultos con un lugar activo a su nombre en Hogar. Los dos tienen acceso a la misma compra abierta y la han seleccionado. Mar está a cargo y puede retirar el encargo.")} {stories.household_launch(locale)}</p></div>
<div class="rg-handoff-card"><div class="rg-handoff-label"><span>{t("Mar to Luis", "De Mar para Luis")}</span><time datetime="17:40">{t("5:40 p.m.", "5:40 p. m.")}</time></div>
<p class="rg-handoff-request">{t("“Warm 6 tortillas.”", "«Calienta 6 tortillas».")}</p>
<p class="rg-handoff-expiry">{t("Request expires at 6 p.m.", "La solicitud vence a las 6 p. m.")}</p>
<h3>{t("What can Luis do?", "¿Qué puede hacer Luis?")}</h3>{replies}</div></section>'''


def render(locale):
    def t(en, es):
        return local(locale, en, es)

    def link(key, en, es):
        return f'<a class="text-link" href="{route(key, locale)}">{t(en, es)} <span aria-hidden="true">→</span></a>'

    schedule = stories.guide_detail(locale, "serve-schedule",
        t("The iPhone assigns one burner to beans from 5:40 to 5:50, then to rice until 6.",
          "El iPhone asigna la misma hornilla a los frijoles de 5:40 a 5:50 y al arroz de 5:50 a 6."),
        t("Another dinner at six, with one burner. Warm the beans first, then finish the rice.",
          "Otra cena para las seis, con una sola hornilla. Calienta primero los frijoles y luego termina el arroz."),
        t("View the one-burner schedule", "Ver el horario con una hornilla"))
    dinner_screen = stories.guide_preview(locale, "05-dinners-guide-detail.webp", "05-dinners.webp", (1126, t(580, 604)),
        t("Dinners has a Dinner library for saved recipes and a This week view for planned meals.", "En Cenas puedes elegir Biblioteca de cenas para buscar tus recetas o Esta semana para ver qué vas a preparar."),
        t("Open Dinner library to find a recipe you saved. Choose This week after you’ve picked a night to cook it.", "Abre Biblioteca de cenas para buscar una receta guardada. Elige Esta semana cuando ya tenga fecha en el menú."))
    reserved_screen = _capture(locale, t("batch-reserved-rice-full", "batch-reserved-rice-zoom"),
        t("The shared planning screen shows one serving of rice set aside for lunch.",
          "El plan de tres noches muestra una porción de Arroz apartada para el almuerzo."),
        t("Enlarge the lunch hold", "Ampliar la reserva para el almuerzo"),
        t("In this separate Household example, one serving of rice is already set aside for lunch when the shopper reviews three recipes.",
          "En este otro ejemplo del plan Hogar, la persona que hace la compra ya apartó una porción de arroz para el almuerzo antes de revisar tres recetas."))

    note_lines = (
        (t("1 cup dry lentils, rinsed", "1 taza de lentejas secas, enjuagadas"), t("Ingredient", "Ingrediente")),
        (t("4 cups broth", "4 tazas de caldo"), t("Ingredient", "Ingrediente")),
        (t("Salt to taste", "Sal al gusto"), t("Unmeasured", "Sin medida")),
        (t("Simmer 25 minutes, then taste.", "Cuece a fuego lento 25 minutos y prueba."), t("Step", "Paso")),
        (t("Use the little blue pot.", "Usa la ollita azul."), t("Note", "Nota")),
    )
    note = "".join(f"<li><span>{line}</span><strong>{kind}</strong></li>" for line, kind in note_lines)
    portions = (
        ("4", t("servings made", "porciones preparadas")),
        ("2", t("eaten on Sunday", "se comieron el domingo")),
        ("1", t("for Monday lunch", "para el almuerzo del lunes")),
        ("1", t("for Tuesday dinner", "para la cena del martes")),
    )
    count = "".join(f"<div><dt>{label}</dt><dd>{number}</dd></div>" for number, label in portions)


    actions = f"""<div class="rg-entry-links"><a class="button" href="#recipe-review">{t("How to save the soup recipe", "Cómo guardar la receta")} ↓</a>
<a class="text-link" href="#recipe-sources">{t("Start with a photo, a link or a file", "Empezar con una foto, un enlace o un archivo")} ↓</a>
<a class="text-link" href="{route("recipes", locale)}#recipe-card">{t("Try a recipe in your browser", "Probar una receta en el navegador")} →</a></div>"""
    opening = stories.intro(locale, "library",
        t("Where’s Elena’s lentil soup recipe?", "¿Dónde quedó la receta de lentejas de Elena?"),
        t("Save Elena’s message in Dinners. On Sunday, search for lentils to find the recipe, its 25-minute simmer and her note about the little blue pot.",
          "Guarda el mensaje de Elena en Cenas. El domingo, busca «lentejas» para encontrar la receta, los 25 minutos de cocción y la nota sobre la ollita azul."),
        actions, dinner_screen)
    return f'''<article class="wrap rg-article">
{opening}
<section id="recipe-review" class="rg-spread"><div><p class="guide-snapshot">{t("iPhone preview · Dinners", "Vista previa en iPhone · Cenas")}</p><h2>{t("Save the ingredients, steps and Elena’s note", "Guarda los ingredientes, los pasos y la nota de Elena")}</h2>
<p>{t("With", "Con")} <a class="guide-plan-link" href="{route('free', locale)}#free-tools">{t("Free on iPhone", "el plan gratis para iPhone")}</a>{t(", bookmark several ideas and choose one dinner to repeat. Let’s save Elena’s soup as that shortcut.", ", marca varias ideas como favoritas y elige una cena para repetir. Guarda la sopa de Elena como acceso directo.")}</p>
<p>{t("The one-dinner limit applies to the repeat shortcut. It doesn’t limit how many ideas you can bookmark.", "El límite de una cena es para el acceso directo que repites. Puedes marcar varias ideas como favoritas.")}</p>
<details class="rg-sorted" open><summary>{t("Elena’s soup, sorted for Sunday dinner", "La receta de Elena, lista para la cena del domingo")}</summary>
<ul>{note}</ul><p>{t("Four servings · Source saved with the recipe", "Cuatro porciones · El mensaje queda guardado con la receta")}</p></details>
<p>{t("In Dinners, choose the option to paste ingredients and steps. Paste Elena’s whole message, then check how the app read it. Keep the lentils and broth as measured ingredients. For the salt, choose “Use without a measured amount.”", "En Cenas, elige la opción de pegar ingredientes y pasos. Pega el mensaje completo de Elena y revisa cómo lo interpretó la app. Guarda las lentejas y el caldo con sus cantidades. Para la sal, elige usarla sin una cantidad medida.")}</p>
<p>{t("Make the simmer instruction a step and the blue-pot reminder a note. You can undo the last line choice. Enter four servings, then review and save. The original message stays with the recipe for the next time someone asks which pot Elena meant.", "Marca la cocción a fuego lento como un paso y guarda lo de la olla como nota. Puedes deshacer la última elección. Indica que rinde cuatro porciones, revisa la receta y guárdala. El mensaje original queda junto a la receta por si alguien pregunta a qué olla se refería Elena.")}</p>
</div><div class="rg-example"><figure class="rg-letter"><figcaption>{t("Sample source · A message from Elena", "Mensaje de ejemplo · De tu tía Elena")}</figcaption>
<p class="rg-letter-title">{t("Sunday lentil soup", "Sopa de lentejas del domingo")}</p>
<blockquote>{t("“Rinse a cup of dry lentils. Four cups of broth, salt to taste. Simmer 25 minutes, then taste. Use the little blue pot.”", "«Enjuaga una taza de lentejas secas. Cuatro tazas de caldo, sal al gusto. Cuece a fuego lento 25 minutos y prueba. Usa la ollita azul».")}</blockquote><p class="rg-yield">{t("Makes four bowls.", "Salen cuatro platos.")}</p></figure>
<div class="rg-revisit"><h3>{t("Find the soup again", "Vuelve a encontrar la sopa")}</h3>
<p>{t("Search <strong>Dinner library</strong> for “lentils” and open <strong>Sunday lentil soup</strong>. Check the note about the little blue pot. Pick Sunday to review groceries for four, or pin the soup to Cook soon.", "En <strong>Biblioteca de cenas</strong>, busca «lentejas». Abre <strong>Sopa de lentejas del domingo</strong> y consulta la nota de la ollita azul. Elige el domingo para revisar los ingredientes para cuatro o marca la sopa para cocinarla pronto.")}</p>
<p>{t("Already have a shortcut for taco night? Review the switch before replacing it with the soup.", "¿Ya tienes un acceso directo para los tacos? Revisa el cambio antes de sustituirlos por la sopa.")}</p></div></div></section>
<section class="rg-scale"><h2>{t("Two more guests?", "¿Vienen dos personas más?")}</h2><div>
<p>{t("Enter the lentils and broth in the browser calculator and change four servings to six. You’ll need 1½ cups of lentils and 6 cups of broth. Keep the salt to taste.", "Anota las lentejas y el caldo en la calculadora del navegador y cambia de cuatro a seis porciones. Necesitarás 1½ tazas de lentejas y 6 tazas de caldo. La sal sigue siendo al gusto.")}</p>
{link("scaler", "Enter your soup in the serving calculator", "Escribe los ingredientes de tu sopa en la calculadora de porciones")}</div></section>

<section class="rg-sources" id="recipe-sources"><h2>{t("Where did you find the recipe?", "¿De dónde viene tu receta?")}</h2>
<details><summary>{t("A photo of a recipe card", "Una foto de una receta")}</summary>
<p>{t("Open recipe review from text or photo. Take a picture or choose a photo, then compare the proposed title, servings and ingredients with the card. Check fractions and units before accepting the recipe. You can reopen the original wording and a saved photo from its source.", "Abre la revisión de recetas a partir de texto o foto. Toma una foto o elige una que ya tengas. Compara el título, las porciones y los ingredientes con el original. Revisa las fracciones y las unidades antes de aceptar. Después puedes volver a consultar el texto original y la foto guardada.")}</p></details>
<details><summary>{t("A website or a link from a friend", "Una página web o un enlace que te mandaron")}</summary>
<p>{t("Paste an HTTPS address or choose a recipe link you shared from your browser in the past seven days. Tap <strong>Read recipe</strong> to contact the site. If the page lacks readable recipe details, keep the link in a draft and fill them in yourself.", "Pega una dirección HTTPS o elige un enlace que hayas compartido desde tu navegador en los últimos siete días. Toca <strong>Leer receta</strong> para consultar la página. Si la app no puede leer los datos, guarda el enlace en un borrador y completa la receta a mano.")}</p></details>
<details><summary>{t("A cookbook you already keep in Paprika", "Un recetario que ya tienes en Paprika")}</summary>
<p>{t("Choose the .paprikarecipes collection you exported. Review the recipes and their categories before saving private copies on this iPhone. You can filter the saved collection by category. Recipe JSON-LD files and saved recipe drafts can also be imported.", "Elige el archivo .paprikarecipes que exportaste. Revisa las recetas y sus categorías antes de guardar copias privadas en este iPhone. Después puedes filtrar el recetario por categoría. También puedes importar archivos de recetas en formato JSON-LD y borradores guardados.")}</p></details>
</section>

<section class="rg-stove"><div><p class="rg-eyebrow">{t("Sunday evening", "El domingo por la tarde")}</p><h2>{t("Cook along with the recipe", "Sigue la receta mientras cocinas")}</h2>
<p>{t("Choose the soup for Sunday and review its groceries. When you’re ready, open the planned dinner to cook. The current instruction sits above its linked ingredients. If a step has no ingredient links, the whole list is there to check.", "Elige la sopa para el domingo y revisa los ingredientes de la compra. Cuando vayas a cocinar, abre la cena planeada. Debajo del paso aparecen los ingredientes que vinculaste. Si el paso todavía no tiene ingredientes vinculados, puedes consultar la lista completa.")}</p>
{link("recipes", "See how to shop for selected ingredients", "Cómo comprar solo los ingredientes que elegiste")}</div>
<ol class="rg-actions"><li><h3>{t("Start the 25-minute timer", "Pon el temporizador de 25 minutos")}</h3><p>{t("Enter the minutes on the simmer step. Open Timers to check what’s running or return to the instruction when the timer finishes.", "Escribe los minutos en el paso de cocción. Abre Temporizadores para ver cuánto falta o regresar a la instrucción cuando termine.")}</p></li>
<li><h3>{t("Hear the instruction", "Escucha la instrucción")}</h3><p>{t("Prepare the step for read-aloud, check the words and tap play. The iPhone uses an installed voice. With VoiceOver on, use VoiceOver to read the step.", "Prepara la lectura en voz alta, revisa el texto y toca reproducir. El iPhone usa una voz instalada. Si tienes VoiceOver activado, úsalo para escuchar el paso.")}</p></li>
<li><h3>{t("Leave a note for next time", "Deja una nota para la próxima vez")}</h3><p>{t("If the lentils needed five more minutes in your pot, add that observation or a private photo to the step. You’ll know why you checked them a second time.", "Si en tu olla las lentejas necesitaron cinco minutos más, anótalo en ese paso o agrega una foto privada. Así recordarás por qué volviste a probarlas.")}</p></li></ol></section>

<section id="serve-time" class="rg-schedule" aria-labelledby="rg-schedule-title"><div>
<p class="rg-eyebrow">{t("Household · Serve-time schedule", "Plan Hogar · Horario de cocina")}</p>
<h2 id="rg-schedule-title">{t("Dinner at six. When should the soup go on?", "Si cenan a las seis, ¿a qué hora pones la sopa?")}</h2>
<p class="guide-check guide-access"><strong>{t("Free example schedule.", "Horario de ejemplo gratis.")}</strong> {t("To save Sunday’s schedule on iPhone, you need an active", "Para guardar el horario del domingo en el iPhone necesitas un lugar activo para planear en")} <a class="guide-plan-link" href="{route('household', locale)}#serve-dinner">{t("Household planning seat", "Hogar")}</a>{t(", planned for the U.S. only.", ", previsto solo para EE. UU.")}</p>
<p>{t("Open Sunday’s dinner in your private plan. To serve at 6 p.m., start at 5:25. Rinsing the lentils and heating the broth takes 10 minutes. The soup then simmers for 25 minutes.", "Abre la cena del domingo en tu menú privado. Para servir a las 6 p. m., empieza a las 5:25. Necesitas 10 minutos para enjuagar las lentejas y calentar el caldo. Después, la sopa se cuece otros 25 minutos.")}</p>
<p>{t("Review the cooking times before saving. If you enter only 30 minutes of available time, the app shows that you need five more. Starting at 5:30? Set the serving time to 6:05 and the available time to 35 minutes, then review the new schedule.", "Revisa el horario antes de guardarlo. Si indicas que solo tienes 30 minutos, la app te avisa que necesitas cinco más. Si vas a empezar a las 5:30, cambia la hora de servir a las 6:05 y el tiempo disponible a 35 minutos. Luego revisa el nuevo horario.")}</p></div>
<div class="rg-timing"><ol class="rg-clock" aria-label="{t("Sunday cooking schedule", "Horario de cocina del domingo")}">
<li><time datetime="17:25">{t("5:25 p.m.", "5:25 p. m.")}</time><span>{t("Rinse the lentils and heat the broth.", "Enjuaga las lentejas y calienta el caldo.")}</span></li>
<li><time datetime="17:35">{t("5:35 p.m.", "5:35 p. m.")}</time><span>{t("Add the lentils and simmer for 25 minutes.", "Agrega las lentejas y cuece a fuego lento durante 25 minutos.")}</span></li>
<li><time datetime="18:00">{t("6 p.m.", "6 p. m.")}</time><span>{t("Taste the soup and serve.", "Prueba la sopa y sirve.")}</span></li></ol>{schedule}</div></section>

{share_step(locale)}

<section class="rg-counted" id="save-leftovers"><p class="rg-eyebrow">{t("After dinner", "Después de cenar")}</p><h2>{t("Pack two bowls for later", "Guarda dos porciones para después")}</h2>
<p>{t("With My Pantry set up, open Record cooking and leftovers from the planned dinner. Choose the ingredients and batches you used. In this example you made four bowls, ate two and counted two more as you packed them.", "Con Mi despensa configurada, abre la opción de registrar la cocción y las sobras desde la cena planeada. Selecciona los ingredientes y los lotes que usaste. En el ejemplo preparaste cuatro porciones, se comieron dos y contaste otras dos al guardarlas.")}</p>
<dl class="rg-portions" aria-label="{t("Sunday soup portions", "Porciones de la sopa del domingo")}">{count}</dl>
<p>{t("Save the two leftover portions and where you put them. Check the counts before saving one for Monday lunch and one for Tuesday dinner. On Tuesday, mark dinner served, move it to another day or free up that portion.", "Anota las dos porciones que sobraron y dónde las guardaste. Revisa la cuenta al apartar una para el almuerzo del lunes y otra para la cena del martes. El martes puedes marcar la cena como servida, cambiarla de día o dejar libre esa porción.")}</p>
{link("food", "Explore pantry counts and reservations", "Ver cantidades y reservas en la despensa")}</section>

<section class="rg-spread"><div><p class="rg-eyebrow">{t("Household meal planning", "Planeación con el plan Hogar")}</p><h2>{t("What can two pots of food cover this week?", "Cuando solo tienes dos días para cocinar.")}</h2>
<p>{t("In a private draft shop, an adult with an active planning seat can pick two days to cook. Choose a recipe you’ve reviewed and accepted for each day. Count the dinners and packed lunches you need. Check how much to cook and what to buy before you confirm the week.", "Si eres adulto y tienes un lugar activo para planear, abre el borrador de tu compra privada. Elige dos días para cocinar y una receta que ya aceptaste para cada día. Cuenta las cenas y los almuerzos. Revisa los ingredientes antes de confirmar.")}</p>
<p><a class="text-link" href="{route("batch", locale)}#portion-calendar">{t("See which lunches and dinners two pots can cover", "Mira para cuántas comidas y cenas alcanzan dos ollas")} <span aria-hidden="true">→</span></a></p>
<p>{t("When you choose three dinners, you can see what you’ve already saved for lunch before you make the grocery list.", "Cuando elijas tres cenas, podrás ver qué comida ya apartaste para el almuerzo antes de hacer la lista del súper.")}</p>
<a class="text-link" href="{route("household", locale)}#saved-week">{t("Reuse a saved week and check what changed", "Reutiliza una semana guardada y revisa qué cambió")} <span aria-hidden="true">→</span></a></div>{reserved_screen}</section>
<footer class="rg-next"><h2>{t("Planning your next pot of soup?", "¿Vas a preparar otra olla de sopa?")}</h2>
<p>{t("Use the free web calculator to work out ingredient amounts for a different number of servings. If you need another carton of broth, check when and where you bought the last one and which pack size that price covered.", "Usa la calculadora web gratis para ajustar los ingredientes si cambias el número de porciones. Si necesitas otra caja de caldo, consulta cuándo y dónde compraste la anterior y de qué tamaño era la caja por la que pagaste ese precio.")}</p>
<a class="text-link" href="{route("pricebook", locale)}#pb-paid">{t("Look up a price you recorded on iPhone", "Consulta un precio que guardaste en tu iPhone")} <span aria-hidden="true">→</span></a>
{link("scaler", "Open the recipe serving calculator", "Abrir la calculadora de porciones")}<a class="text-link" href="{route("free", locale)}#iphone-availability">{t("Check iPhone availability", "Consultar la disponibilidad para iPhone")} <span aria-hidden="true">→</span></a></footer>
{stories.guide_end(locale, "library")}
</article>'''
