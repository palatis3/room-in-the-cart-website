"""A shopper's guide to the private iPhone Pantry, in English and Mexican Spanish."""
import kitchen_stories as stories
from shopper_examples import example
from html import escape

from responsive_media import screen_sources
from routes import help_url, local, route


def metadata(locale):
    return (
        local(locale, "Fridge, freezer and pantry inventory on iPhone", "Inventario del refrigerador, congelador y despensa en iPhone"),
        local(locale,
              "Preview the iPhone pantry tracker. Check food in the fridge or freezer, set date reminders and see what’s left for dinner after packing lunch.",
              "Ve cómo registrar lo que guardas en la despensa, el refri y el congelador. Programa recordatorios de fechas y consulta cuánto queda para la cena."),
    )


def render(locale):
    def t(en, es):
        return local(locale, en, es)

    def link(key, en, es, fragment=""):
        return f'<a class="text-link" href="{route(key, locale)}{fragment}">{t(en, es)} <span aria-hidden="true">→</span></a>'

    def detail(en_title, es_title, en_text, es_text, fragment=""):
        target = f' id="{fragment}" data-language-detail' if fragment else ""
        return f'<details{target}><summary>{t(en_title, es_title)}</summary><p>{t(en_text, es_text)}</p></details>'

    asset = f"/assets/screens/{locale}"
    stock_alt = t("The cupboard inventory shows two units of black beans, three limes and eight tortillas.",
                  "En la alacena hay dos unidades de frijoles negros, tres limones y ocho tortillas.")
    receipt_alt = t("The black beans receipt line shows two printed, one received and one usable.",
                    "El renglón de frijoles negros indica dos unidades impresas en el ticket, una recibida y una aprovechable.")
    use_alt = t("Tortillas in the cupboard. Previously recorded, 8 units. Amount used, 2 units. After this change, 6 units.",
                "Tortillas en la alacena. Registro anterior, 8 unidades. Cantidad utilizada, 2 unidades. Después del cambio, 6 unidades.")
    fridge_alt = t("My Pantry lists one cup of cooked beans, two cups of cooked rice and a quarter cup of corn in the fridge.",
                   "Mi despensa muestra cuatro huevos en el refrigerador y cuatro tortillas en la despensa.")
    # Lossless WebP from the Build14-Shopper-Audit simulator walkthroughs.
    # A unit is one tub in this example. The pantry list, detail and link show the same batch.
    freezer_alt = t("My Pantry shows three units of lentil soup in the freezer.",
                    "En Mi despensa hay tres unidades de sopa de lentejas en el congelador.")
    freezer_width, freezer_height = (720, 320)
    stock_action = t("Enlarge the iPhone screen", "Ampliar la pantalla del iPhone")
    use_action = t("Open the full iPhone review", "Ver la revisión completa en el iPhone")
    receipt_action = t("Open the full receipt line", "Ver el renglón completo")
    details = [
        detail("When should I check a package?", "¿Cuándo me toca revisar un paquete?",
               "Copy the date from the label or a photo. Keep the month and year if that’s all it shows. FoodKeeper gives a storage estimate. It can’t tell if this food is safe to eat. The last count records when you checked the amount. Pick a separate day to check the package. Turn on daily alerts for a reminder.",
               "Copia la fecha de la etiqueta o de una foto. Si solo trae mes y año, guarda esos datos. FoodKeeper estima cuánto dura un alimento. No puede decirte si el tuyo se puede comer sin riesgo. El último recuento indica cuándo revisaste la cantidad. Elige otro día para revisar el envase. Activa los avisos diarios si quieres un recordatorio.", "package-date"),
        detail("Can I find a particular drawer?", "¿Puedo buscar en un cajón en particular?",
               "Under Pantry tools, open Named pantry places. Give selected food a storage name like “Garage freezer” and a drawer or bin like “Top basket.” You can search by either name. In Shelf photos, you can also keep one dated photo of the cupboard, one of the fridge and one of the freezer.",
               "En Herramientas de la despensa, abre Ubicaciones con nombre. Elige los alimentos y escribe dónde están, por ejemplo «Congelador del garaje» y «Canasta de arriba». Puedes buscar cualquiera de los dos nombres. También puedes guardar una foto de referencia con fecha para cada uno de los tres lugares."),
        detail("Can I start with just one shelf?", "¿Puedo empezar con un solo estante?",
               "Choose Count one shelf, pick a location and mark what’s still there. Recount a batch, skip it or add something you just found. You can leave the count and pick it up later.",
               "Elige Hacer el recuento de un estante, selecciona una ubicación y marca lo que sigue ahí. Puedes volver a contar un alimento, saltártelo o agregar uno que acabas de encontrar. Si interrumpes el recuento, puedes retomarlo después.", "count-one-shelf"),
        detail("How do I know what to buy again?", "¿Cómo sé qué hace falta comprar?",
               "Set a minimum for something you buy often, like canned beans. If you set the last can aside for dinner, you can choose to count only the cans that are still free to use. Check how many you need before adding beans to your list.",
               "Elige cuántas latas de frijoles quieres tener a la mano. Si apartaste la última para la cena, puedes contar solo las latas que te quedan libres. Revisa cuántas te faltan antes de ponerlas en la lista del súper."),
    ]

    shelf_photo = stories.guide_detail(locale, "cupboard-reference",
        t("A cupboard photo dated December 8, 2026 shows jars of rice, lentils and pasta.",
          "La foto de la alacena del 8 de diciembre de 2026 muestra frascos de arroz, lentejas y pasta."),
        t("The rice was on the shelf on December 8. The date helps you decide whether to check again.",
          "El arroz estaba en la alacena el 8 de diciembre. La fecha te ayuda a decidir si conviene volver a revisar."),
        t("See the shelf photo on iPhone", "Ver la foto del estante en el iPhone"))
    fridge_hint = stories.guide_preview(locale, "pantry-while-typing-detail.webp", "pantry-while-typing.webp", (720, 480),
        t("Spinach in the fridge. One unit available, none reserved. Quantity last confirmed December 9.", "Espinacas en el refri. Una unidad disponible, ninguna apartada. Cantidad confirmada el 9 de diciembre."),
        t("Typing spinach brings up the fridge batch and the date you last counted it.", "Al escribir «espinacas», aparece el lote del refri con la fecha de tu último recuento."))
    opening = stories.intro(locale, "food",
        t("What’s left in my kitchen?", "¿Qué me queda en casa?"),
        t("Type spinach on your iPhone list to see the bag you counted in the fridge. Used some since then? Try the tortilla example to see how to update a count.",
          "Escribe «espinacas» en tu lista del iPhone para ver la bolsa que contaste en el refri. ¿Ya usaste una parte? Prueba con las tortillas para ver cómo actualizar la cantidad."),
        f'<a class="button" href="#talk-or-type">{t("Try the tortilla example", "Probar el ejemplo de las tortillas")} ↓</a> '
        f'<a class="text-link" href="{route("pantry", locale)}#worksheet">{t("Edit my pantry inventory", "Editar mi despensa")}</a>', fridge_hint)
    return f'''<article class="pickup food-guide wrap">
{opening}
{example("spinach-history", locale)}
<section class="pickup-block" id="check-the-shelf"><div><h2>{t("Check your shelf from the rice aisle", "Consulta la foto de tu alacena desde el súper")}</h2>
<dl class="guide-facts guide-food"><div><dt>{t("At home", "En casa")}</dt><dd>{t("Open Shelf photos in Pantry tools. Save a cupboard photo and the date you took it.", "En las herramientas de la despensa, abre las fotos de los estantes. Guarda una foto de la alacena y la fecha en que la tomaste.")}</dd></div>
<div><dt>{t("At the store", "En el súper")}</dt><dd>{t("Open the photo from your shopping list’s trip options. If you’ve used the rice since that date, check with someone at home.", "Abre la foto desde las opciones de la lista. Si ya usaste arroz desde esa fecha, pregunta cuánto queda en casa.")}</dd></div></dl>
<p>{t("For a food you buy often, set a minimum. If you want six eggs on hand, decide whether the eggs you saved for lunch count toward those six.", "Para un alimento que compras seguido, fija un mínimo. Si quieres tener seis huevos, decide si los que apartaste para el almuerzo cuentan dentro de esos seis.")}</p>
{link("shopping", "Check what’s at home while making a list", "Consulta qué tienes al hacer la lista", "#pantry-while-typing")}
{link("restock", "See how to set a minimum", "Ve cómo fijar un mínimo", "#restock-iphone")}</div>
{shelf_photo}</section>

<section class="pickup-block food-voice" id="talk-or-type"><div>
<p class="pickup-kicker">{t("New example · Try it here", "Otro ejemplo · Pruébalo aquí")}</p>
<h2>{t("How many tortillas are left for dinner?", "¿Cuántas tortillas quedan para la cena?")}</h2>
<p>{t("You have eight tortillas in the cupboard. Two are for tomorrow’s lunch. Try using two now. How many are free for tonight’s tacos?", "Tienes ocho tortillas en la alacena. Ya apartaste dos para el almuerzo de mañana. Prueba qué pasa si usas otras dos ahora. ¿Cuántas quedan para los tacos de hoy?")}</p>
<div data-food-demo><dl class="food-counts"><div><dt>{t("In the cupboard", "En la alacena")}</dt><dd data-food-total>6</dd></div>
<div><dt>{t("Set aside for lunch", "Apartadas para mañana")}</dt><dd>2</dd></div>
<div><dt>{t("Available for dinner", "Para cenar hoy")}</dt><dd data-food-free>4</dd></div></dl>
<button type="button" class="button" data-food-use hidden>{t("Use two tortillas", "Usar dos tortillas")}</button>
<output data-food-message></output></div>
<script type="module" src="/assets/grocery-guide-examples.mjs"></script>
<div class="food-actions"><a class="text-link" href="#record-food">{t("How to log what you used on iPhone", "Cómo anotar en el iPhone lo que usaste")}&nbsp;↓</a>
{link("pantry", "Open the printable inventory", "Abrir el inventario para imprimir", "#worksheet")}</div></div>
<figure class="pickup-capture food-phone guide-detail"><div class="guide-snapshot">{t("Before · 8 tortillas on iPhone", "Antes · 8 tortillas en el iPhone")}</div><a href="{asset}/01-pantry.webp" data-zoom data-zoom-alt="{escape(stock_alt)}" aria-label="{stock_action}">
<div class="pickup-frame food-screen"><img src="{asset}/01-pantry-guide-detail.webp" width="1136" height="720" loading="lazy" decoding="async" alt="{escape(stock_alt)}"></div>
<span>{stock_action} <span aria-hidden="true">↗</span></span></a>
<figcaption>{t("Your private cupboard record starts with eight tortillas.", "Tu registro privado empieza con ocho tortillas en la alacena.")}</figcaption></figure></section>

<section class="pickup-block food-record" id="record-food"><div>
<p class="pickup-kicker">{t("My Pantry · Free", "Mi despensa · Gratis")} ·
<a href="{route('home', locale)}#tonight">{t("iPhone preview", "Avance para iPhone")}</a></p>
<h2>{t("Say what you used", "Di cuánto usaste")}</h2>
<p>{t("On iPhone, tap <strong>Record food I used</strong>. Say or type “I used two tortillas.” Check the words, choose which tortillas you used and confirm the new count.",
        "En el iPhone, toca <strong>Registrar lo que usé</strong>. Di o escribe «Acabo de usar dos tortillas». Revisa el texto, elige cuáles usaste y confirma cuántas quedan.")}</p>
<p>{t("You can also ask “How much rice do I have left?” or describe an estimate like “I have about half a bottle of ketchup left.” Pantry dictation runs on supported iPhones in English and Spanish with microphone and speech permission.",
        "También puedes preguntar «¿Cuánto arroz me queda?» o dar un cálculo aproximado, como «Me queda más de la mitad del frasco de salsa casera». El dictado funciona en inglés y español en los iPhone compatibles, con permiso para usar el micrófono y el reconocimiento de voz.")}</p>
</div>
<figure class="pickup-capture guide-detail food-receipt food-use"><a data-zoom href="{asset}/pantry-use-review.webp" data-zoom-alt="{escape(use_alt)}" aria-label="{use_action}">
<div class="pickup-frame"><img src="{asset}/pantry-use-review-detail.webp" width="798" height="836" loading="lazy" decoding="async" alt="{escape(use_alt)}"></div>
<span>{use_action} <span aria-hidden="true">↗</span></span></a>
<figcaption>{t("The iPhone preview shows six tortillas left. You can edit the amount before saving.", "La vista previa muestra que quedarán seis tortillas. Puedes corregir la cantidad antes de guardar.")}</figcaption></figure></section>

<section class="pickup-block food-dinner" id="pantry-dinner"><div><h2>{t("What quick meal can you make from pantry staples?", "¿Qué puedes cenar con lo que hay en la despensa?")}</h2>
<p>{t("With", "Con")} <a class="guide-plan-link" href="{route('free', locale)}#free-tools">{t("Free on iPhone", "el plan gratis para iPhone")}</a>{t(", open the batch of eight tortillas in My Pantry to see which recipes use them. Set two aside for “Tomorrow’s lunch.” Six are available. If you use two for a snack, you still have four for dinner.",
        ", abre el lote de ocho tortillas en Mi despensa para ver qué recetas las llevan. Aparta dos para el «Almuerzo de mañana». Te quedan seis disponibles. Si usas dos para una quesadilla, todavía tienes cuatro para cenar.")}</p>
<div class="food-supper"><p><strong>{t("Tonight, bean tacos for two.", "Para hoy, tacos de frijol para dos.")}</strong>
{t("Warm the four available tortillas. Mash a cup of cooked beans in a skillet with a spoonful of water. Fill the tortillas and finish with lime. Tomorrow’s two tortillas stay set aside.", "Calienta las cuatro tortillas disponibles. Machaca una taza de frijoles cocidos en el sartén con un chorrito de agua. Rellena las tortillas y sírvelas con limón. Las dos del almuerzo de mañana siguen apartadas.")}</p>
{link("meals", "Find a dinner with three ingredients", "Busca una cena con tres ingredientes", "#ingredient-dinners")}</div>
{link("library", "Find a dinner in your recipe library", "Busca una cena en tu recetario")}</div>
<figure class="pickup-capture food-fridge guide-handset">
<a data-zoom href="{asset}/build14-pantry-1000.webp" data-zoom-alt="{escape(fridge_alt)}">
<div class="pickup-frame"><img {screen_sources(locale, "build14-pantry", "(max-width: 400px) 82vw, 316px", (360, 640, 1000))} width="1320" height="2868" loading="lazy" decoding="async" alt="{escape(fridge_alt)}"></div>
<span>{t("See the fridge on iPhone", "Ver el refri en el iPhone")} <span aria-hidden="true">↗</span></span></a>
<figcaption>{t("In this fridge, one cup of cooked beans is enough for the tacos. The rice and corn can wait for tomorrow.", "En este otro ejemplo hay cuatro huevos en el refri y cuatro tortillas en la despensa. La app sugiere quesadillas de huevo revuelto.")}</figcaption></figure></section>
<section class="pickup-block food-freezer" id="freezer-inventory" aria-labelledby="freezer-inventory-title"><div><p class="pickup-kicker">{t("My Pantry · Freezer", "Mi despensa · Congelador")}</p>
<h2 id="freezer-inventory-title">{t("Count the freezer one drawer at a time", "Revisa el congelador cajón por cajón")}</h2>
<p>{t("When you record leftovers, enter the ingredients you used. Count the portions you put away and choose Freezer. In Named pantry places, give the freezer and drawer names you can search for later.",
        "Al registrar lo que sobró, anota los ingredientes que usaste. Cuenta las porciones que guardaste y elige Congelador. En Ubicaciones con nombre puedes ponerle nombre al congelador y al cajón para encontrarlos después.")}</p>
<p class="food-drawers"><strong>{t("Lentil soup, top drawer.", "Sopa de lentejas, cajón de arriba.")}</strong> {t("Three tubs hold one serving each. Set one aside for Monday lunch. That leaves two portions for dinner.", "Guardaste tres recipientes con una porción cada uno. Aparta uno para la comida del lunes. Te quedan dos porciones para cenar.")}</p>
{link("pantry", "Count and print just the freezer", "Cuenta e imprime solo lo del congelador", "#freezer-sheet")}</div>
<figure class="pickup-capture food-frozen guide-handset">
<a data-zoom href="{asset}/pantry-freezer.webp" data-zoom-alt="{escape(freezer_alt)}">
<div class="pickup-frame"><img src="{asset}/pantry-freezer-detail.webp" width="{freezer_width}" height="{freezer_height}" loading="lazy" decoding="async" alt="{escape(freezer_alt)}"></div>
<span>{t("See the freezer entry on iPhone", "Ver el registro del congelador en el iPhone")} <span aria-hidden="true">↗</span></span></a>
<figcaption>{t("Three tubs are in the freezer. Each unit here is one tub.", "El congelador tiene tres recipientes de sopa. Aquí cada unidad es un recipiente.")}</figcaption></figure></section>

<section class="pickup-block food-putaway"><div><h2>{t("Count groceries as you unpack", "Cuenta la compra al guardarla")}</h2>
<p>{t("For a new food, tap <strong>Add food</strong>, give it a name and pick cupboard, fridge or freezer. Enter a count if you know it. You can also scan a package barcode and check its name and usable amount.",
        "Para registrar un alimento nuevo, toca <strong>Añadir alimento</strong>, escribe el nombre y elige alacena, refrigerador o congelador. Anota cuánto hay si lo sabes. También puedes escanear el código de barras de un paquete y revisar su nombre y la cantidad aprovechable.")}</p>
<p>{t("For a whole bag, start with a receipt photo, screenshot or PDF. You can also paste the item lines. If two cans appear on the receipt and one came home, keep the printed line and put away the one you received. Choose its location and preview the changes before saving.",
        "Si traes una bolsa entera, empieza con una foto, una captura de pantalla o un PDF del ticket. También puedes pegar los renglones. Si el ticket marca dos latas y solo llegó una, conserva lo que dice el ticket y registra la lata que recibiste. Elige dónde la guardaste y revisa los cambios antes de confirmar.")}</p>
{link("receipt", "Follow a receipt from the bag to the shelf", "Sigue un ticket de la bolsa a la alacena")}</div>
<figure class="pickup-capture guide-detail food-receipt"><a data-zoom href="{asset}/receipt-line-review.webp" data-zoom-alt="{escape(receipt_alt)}" aria-label="{receipt_action}">
<div class="pickup-frame"><img src="{asset}/receipt-line-review-detail.webp" width="1110" height="1140" loading="lazy" decoding="async" alt="{escape(receipt_alt)}"></div>
<span>{receipt_action} <span aria-hidden="true">↗</span></span></a>
<figcaption>{t("A sample black-bean purchase in the iPhone app.", "Una compra de frijoles negros de ejemplo en la app para iPhone.")}</figcaption></figure></section>

<section class="pickup-block food-details"><div><h2>{t("Check dates and count a shelf", "Revisa las fechas y cuenta un estante")}</h2>
<p>{t("A check date for an open jar, a drawer name for frozen peas, or a reminder to look for beans can save you a search next time.",
        "Una fecha para revisar un frasco abierto, el nombre del cajón donde guardas los chícharos o un recordatorio para buscar frijoles te ayudan en la siguiente compra.")}</p></div>
<div>{''.join(details)}
<p><a class="text-link" href="{help_url("support",locale).replace("#", "#food-reminder-")}">{t("Set a reminder to check a food date", "Configura un recordatorio para revisar una fecha")} <span aria-hidden="true">→</span></a></p>
{link("restock", "Try a restock list with your own foods", "Haz tu lista de lo que falta reponer")}</div></section>
<section class="pickup-choice food-next"><h2>{t("Where to start", "Por dónde empezar")}</h2>
<div><h3>{t("On your iPhone", "En tu iPhone")}</h3><p>{t("Your private pantry is free. With Household in the U.S., one planner can ask the other to check the rice at home. You choose which counts to share.", "Tu despensa privada es gratis. Con Hogar en EE. UU., una de las dos personas que planean puede pedirle a la otra que revise cuánto arroz queda en casa. Tú eliges qué cantidades compartes.")}</p>
{link("free", "Check iPhone availability", "Consultar la disponibilidad para iPhone", "#iphone-availability")}<br>{link("household", "See how two planners check the cupboard", "Ve cómo revisar la alacena entre dos", "#cupboard-check")}</div>
<div><h3>{t("On paper", "En papel")}</h3><p>{t("Print a sheet for the freezer. Write down what’s in each drawer, how much is left and what you set aside.", "Lleva una hoja de inventario al congelador. Tiene espacio para anotar el alimento, cuánto queda, dónde está y qué porciones apartaste.")}</p>
{link("pantry", "Open the printable pantry worksheet", "Abrir la hoja imprimible de inventario", "#worksheet")}</div></section>
{stories.guide_end(locale, "food")}
</article>'''
