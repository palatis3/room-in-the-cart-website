"""A shopper's guide to the private iPhone Pantry, in English and Mexican Spanish."""
import kitchen_stories as stories
from shopper_examples import example
from html import escape

from responsive_media import screen_sources
from routes import local, route


def metadata(locale):
    return (
        local(locale, "Fridge, freezer and pantry inventory on iPhone", "Inventario del refrigerador, congelador y despensa en iPhone"),
        local(locale,
              "Track groceries in your pantry, fridge and freezer on iPhone. Record what you used and what you set aside so you know how much is left for dinner.",
              "Lleva en el iPhone la cuenta de lo que hay en la alacena, el refri y el congelador. Anota lo que usaste y lo que apartaste para saber cuánto queda para cenar."),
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
    # US 71ff7271, us-kitchen/final-retest/37-stock-Baby-peas.png
    # SHA256 acc060e04598394c7cadc876851bc219d68b747306494ff321de5b7dae5a3d79
    # MX ba89929d, mx-everyday/102-final-heading-tree.png
    # SHA256 ddbe6fd1c92a64873bbb88bf9b79b927d7fcdc1f5d2c8947ab683f3a66ca00d4
    freezer_alt = t("The food review shows two cups of baby peas in the freezer, ready to confirm.",
                    "En Mi despensa aparece arroz cocido en el congelador con la cantidad desconocida.")
    freezer_width, freezer_height = t((1206, 2622), (750, 1334))
    stock_action = t("Enlarge the iPhone screen", "Ampliar la pantalla del iPhone")
    use_action = t("Open the full iPhone review", "Ver la revisión completa en el iPhone")
    receipt_action = t("Open the full receipt line", "Ver el renglón completo")
    details = [
        detail("When should I check a package?", "¿Cuándo me toca revisar un paquete?",
               "Copy the wording on the label or select it from a photo. If it gives only a month and year, keep it that way. FoodKeeper gives a storage estimate. It can’t tell whether this particular food is safe to eat. Choose a day to check it and turn on daily notifications if you want a reminder.",
               "Copia lo que dice la etiqueta o selecciona el texto de una foto. Si solo trae mes y año, guárdalo tal cual. FoodKeeper estima cuánto tiempo se conserva un alimento. No puede decirte si el que tienes se puede comer sin riesgo. Elige un día para revisarlo y activa las notificaciones diarias si quieres un recordatorio.", "package-date"),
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

    fridge_hint = stories.evidence(locale, "pantry-while-typing-detail.webp", "pantry-while-typing.webp", (720, 480),
        t("Spinach in the fridge. One unit available, none reserved. Quantity last confirmed December 9.", "Espinacas en el refri. Una unidad disponible, ninguna apartada. Cantidad confirmada el 9 de diciembre."),
        t("Typing spinach brings up the fridge batch and the date you last counted it.", "Al escribir «espinacas», aparece el lote del refri con la fecha de tu último recuento."))
    opening = stories.intro(locale, "food",
        t("Is there already spinach in the fridge?", "¿Todavía hay espinacas en el refri?"),
        t("Before buying another bag, check the batch on your shopping list. On December 9 you counted one in the fridge, with none set aside. Check the bag if you’ve cooked since then.",
          "Antes de comprar otra bolsa, revisa el lote desde tu lista. El 9 de diciembre anotaste una bolsa en el refri y ninguna apartada. Si ya cocinaste con ella, comprueba cuánto queda."),
        link("shopping", "Check stock while making a list", "Revisar existencias al hacer la lista", "#pantry-while-typing"), fridge_hint)
    return f'''<article class="pickup food-guide wrap">
<nav class="pickup-crumb" aria-label="{t("Breadcrumb", "Ruta de navegación")}"><a href="{route("features",locale)}">{t("iPhone features","Funciones para iPhone")}</a> <span aria-hidden="true">/</span> <span aria-current="page">{t("Food inventory","Inventario de alimentos")}</span></nav>
{opening}
<section class="pickup-hero food-hero ks-follow-story"><div>
<p class="pickup-kicker">{t("My Pantry · Free", "Mi despensa · Gratis")} <span aria-hidden="true">/</span>
<a href="{route('home', locale)}#tonight">{t("iPhone preview", "Avance para iPhone")}</a></p>
<h2>{t("How many tortillas are left for dinner?", "¿Cuántas tortillas quedan para la cena?")}</h2>
<p class="pickup-lead">{t("You have eight tortillas in the cupboard. Two are for tomorrow’s lunch. If you use two now, how many can go into tonight’s tacos?", "Tienes ocho tortillas en la alacena. Ya apartaste dos para el almuerzo de mañana. Si usas otras dos ahora, ¿cuántas quedan para los tacos de hoy?")}</p>
<div class="food-actions"><a class="button" href="#talk-or-type">{t("Try the tortilla count", "Contar las tortillas")} <span aria-hidden="true">↓</span></a>
{link("pantry", "Open the printable inventory", "Abrir el inventario para imprimir", "#worksheet")}</div></div>
<figure class="pickup-capture food-phone"><a href="{asset}/01-pantry.webp" data-zoom data-zoom-alt="{escape(stock_alt)}" aria-label="{stock_action}">
<div class="pickup-frame food-screen"><img src="{asset}/01-pantry-guide-detail.webp" width="1136" height="720" fetchpriority="high" alt="{escape(stock_alt)}"></div>
<span>{stock_action} <span aria-hidden="true">↗</span></span></a>
<figcaption>{t("Your private cupboard record starts with eight tortillas.", "Tu registro privado empieza con ocho tortillas en la alacena.")}</figcaption></figure></section>

<section class="pickup-block food-voice" id="talk-or-type"><div>
<h2>{t("Count the tortillas for tonight", "Cuenta las tortillas para hoy")}</h2>
<p>{t("The cupboard count includes the two tortillas you set aside. The dinner count leaves them out.", "La cuenta de la alacena incluye las dos tortillas que apartaste. La de la cena ya las descuenta.")}</p>
<div data-food-demo><dl class="food-counts"><div><dt>{t("In the cupboard", "En la alacena")}</dt><dd data-food-total>6</dd></div>
<div><dt>{t("Set aside for lunch", "Apartadas para mañana")}</dt><dd>2</dd></div>
<div><dt>{t("Available for dinner", "Para cenar hoy")}</dt><dd data-food-free>4</dd></div></dl>
<button type="button" class="button" data-food-use hidden>{t("Use two tortillas", "Usar dos tortillas")}</button>
<output data-food-message></output></div>
<script type="module" src="/assets/grocery-guide-examples.mjs"></script>
<p>{t("Tap <strong>Record food I used</strong> and start dictation, or type the same words. You can say “I used two tortillas.” Review the words, choose the matching batch if there’s more than one and confirm the new count.",
        "Toca <strong>Registrar lo que usé</strong> e inicia el dictado, o escribe la misma frase. Puedes decir «Acabo de usar dos tortillas». Revisa el texto, elige el lote correspondiente si hay más de uno y confirma la nueva cantidad.")}</p>
<p>{t("You can also ask “How much rice do I have left?” or describe an estimate like “I have about half a bottle of ketchup left.” Pantry dictation runs on supported iPhones in English and Spanish with microphone and speech permission.",
        "También puedes preguntar «¿Cuánto arroz me queda?» o dar un cálculo aproximado, como «Me queda más de la mitad del frasco de salsa casera». El dictado funciona en inglés y español en los iPhone compatibles, con permiso para usar el micrófono y el reconocimiento de voz.")}</p>
</div>
<figure class="pickup-capture food-receipt food-use"><a data-zoom href="{asset}/pantry-use-review.webp" data-zoom-alt="{escape(use_alt)}" aria-label="{use_action}">
<div class="pickup-frame"><img src="{asset}/pantry-use-review-detail.webp" width="798" height="836" loading="lazy" decoding="async" alt="{escape(use_alt)}"></div>
<span>{use_action} <span aria-hidden="true">↗</span></span></a>
<figcaption>{t("The iPhone preview shows six tortillas left. You can edit the amount before saving.", "La vista previa muestra que quedarán seis tortillas. Puedes corregir la cantidad antes de guardar.")}</figcaption></figure></section>

<section class="pickup-block food-dinner" id="pantry-dinner"><div><h2>{t("What quick meal can you make from pantry staples?", "¿Qué puedes cenar con lo que hay en la despensa?")}</h2>
<p>{t("Open the batch of tortillas to see which saved meals use them. Name the two you set aside “Tomorrow’s lunch.” All six are still in the cupboard. Four are free for tonight.",
        "Abre el lote de tortillas para ver qué comidas de tu recetario las llevan. A las dos que apartaste puedes ponerles «Almuerzo de mañana». Tienes seis en la alacena y puedes usar cuatro hoy.")}</p>
<div class="food-supper"><p><strong>{t("Tonight, bean tacos for two.", "Para hoy, tacos de frijol para dos.")}</strong>
{t("Warm the four available tortillas. Mash a cup of cooked beans in a skillet with a spoonful of water. Fill the tortillas and finish with lime. Tomorrow’s two tortillas stay set aside.", "Calienta las cuatro tortillas disponibles. Machaca una taza de frijoles cocidos en el sartén con un chorrito de agua. Rellena las tortillas y sírvelas con limón. Las dos del almuerzo de mañana siguen apartadas.")}</p>
{link("meals", "Find a dinner with three ingredients", "Busca una cena con tres ingredientes", "#ingredient-dinners")}</div>
{link("library", "Find a dinner in your recipe library", "Busca una cena en tu recetario")}</div>
<figure class="pickup-capture food-fridge">
<a data-zoom href="{asset}/build14-pantry-1000.webp" data-zoom-alt="{escape(fridge_alt)}">
<div class="pickup-frame"><img {screen_sources(locale, "build14-pantry", "(max-width: 680px) 86vw, 400px", (360, 640, 1000))} width="1320" height="2868" loading="lazy" decoding="async" alt="{escape(fridge_alt)}"></div>
<span>{t("See the fridge on iPhone", "Ver el refri en el iPhone")} <span aria-hidden="true">↗</span></span></a>
<figcaption>{t("In this fridge, one cup of cooked beans is enough for the tacos. The rice and corn can wait for tomorrow.", "En este otro ejemplo hay cuatro huevos en el refri y cuatro tortillas en la despensa. La app sugiere quesadillas de huevo revuelto.")}</figcaption></figure></section>
{example("spinach-history", locale)}
<section class="pickup-block" id="check-the-shelf"><div><p class="pickup-kicker">{t("Free in the U.S. and Mexico", "Gratis en México y EE. UU.")}</p>
<h2>{t("Take your cupboard to the rice aisle", "Lleva tu alacena al pasillo del arroz")}</h2>
<p>{t("At home, open Shelf photos in Pantry tools. Choose the cupboard, save a photo and confirm when you took it. In the store, open that photo from your shopping list’s trip options. The date helps you decide whether you still need to check at home.", "En casa, abre las fotos de la despensa, elige la alacena, guarda una foto y confirma de qué día es. En el súper, abre esa foto desde las opciones de tu compra. La fecha te ayuda a decidir si todavía necesitas preguntar en casa.")}</p>
<p>{t("For groceries you buy often, set a minimum. If you like to keep six eggs, count what’s left, decide whether to include the eggs set aside for lunch, then choose what to put on your list.", "Para los básicos, fija un mínimo. Si te gusta tener seis huevos, revisa cuántos quedan, decide si cuentas los que apartaste para el almuerzo y elige cuántos anotar en tu lista.")}</p>
{link("restock", "See how to set a minimum", "Ve cómo fijar un mínimo", "#restock-iphone")}</div></section>
<section class="pickup-block food-freezer" id="freezer-inventory" aria-labelledby="freezer-inventory-title"><div><p class="pickup-kicker">{t("My Pantry · Freezer", "Mi despensa · Congelador")}</p>
<h2 id="freezer-inventory-title">{t("Count the freezer one drawer at a time", "Revisa el congelador cajón por cajón")}</h2>
<p>{t("When you record leftovers, enter the ingredients you used. Count the portions you put away and choose Freezer. In Named pantry places, give the freezer and drawer names you can search for later.",
        "Al registrar lo que sobró, anota los ingredientes que usaste. Cuenta las porciones que guardaste y elige Congelador. En Ubicaciones con nombre puedes ponerle nombre al congelador y al cajón para encontrarlos después.")}</p>
<p class="food-drawers"><strong>{t("Lentil soup, top drawer.", "Sopa de lentejas, cajón de arriba.")}</strong> {t("Three tubs hold one serving each. Set one aside for Monday lunch. That leaves two portions for dinner.", "Guardaste tres recipientes con una porción cada uno. Aparta uno para la comida del lunes. Te quedan dos porciones para cenar.")}</p>
{link("pantry", "Count and print just the freezer", "Cuenta e imprime solo lo del congelador", "#freezer-sheet")}</div>
<figure class="pickup-capture food-frozen">
<a data-zoom href="{asset}/pantry-freezer.webp" data-zoom-alt="{escape(freezer_alt)}">
<div class="pickup-frame"><img src="{asset}/pantry-freezer.webp" width="{freezer_width}" height="{freezer_height}" loading="lazy" decoding="async" alt="{escape(freezer_alt)}"></div>
<span>{t("See the freezer entry on iPhone", "Ver el registro del congelador en el iPhone")} <span aria-hidden="true">↗</span></span></a>
<figcaption>{t("Check the amount and place before saving. Here, the shopper measured two cups of peas.", "Puedes guardar el arroz aunque todavía no sepas cuánto hay. Revisa la cantidad antes de contar con él para la cena.")}</figcaption></figure></section>

<section class="pickup-block food-putaway"><div><h2>{t("Put groceries away as you unpack.", "Registra la compra al guardarla.")}</h2>
<p>{t("For a new food, tap <strong>Add food</strong>, give it a name and pick cupboard, fridge or freezer. Enter a count if you know it. You can also scan a package barcode and check its name and usable amount.",
        "Para registrar un alimento nuevo, toca <strong>Añadir alimento</strong>, escribe el nombre y elige alacena, refrigerador o congelador. Anota cuánto hay si lo sabes. También puedes escanear el código de barras de un paquete y revisar su nombre y la cantidad aprovechable.")}</p>
<p>{t("For a whole bag, start with a receipt photo, screenshot or PDF. You can also paste the item lines. If two cans appear on the receipt and one came home, keep the printed line and put away the one you received. Choose its location and preview the changes before saving.",
        "Si traes una bolsa entera, empieza con una foto, una captura de pantalla o un PDF del ticket. También puedes pegar los renglones. Si el ticket marca dos latas y solo llegó una, conserva lo que dice el ticket y registra la lata que recibiste. Elige dónde la guardaste y revisa los cambios antes de confirmar.")}</p>
{link("receipt", "Follow a receipt from the bag to the shelf", "Sigue un ticket de la bolsa a la alacena")}</div>
<figure class="pickup-capture food-receipt"><a data-zoom href="{asset}/receipt-line-review.webp" data-zoom-alt="{escape(receipt_alt)}" aria-label="{receipt_action}">
<div class="pickup-frame"><img src="{asset}/receipt-line-review-detail.webp" width="1110" height="1140" loading="lazy" decoding="async" alt="{escape(receipt_alt)}"></div>
<span>{receipt_action} <span aria-hidden="true">↗</span></span></a>
<figcaption>{t("A sample black-bean purchase in the iPhone app.", "Una compra de frijoles negros de ejemplo en la app para iPhone.")}</figcaption></figure></section>

<section class="pickup-block food-details"><div><h2>{t("Keeping track between trips", "Entre una compra y otra")}</h2>
<p>{t("A check date for an open jar, a drawer name for frozen peas, or a reminder to look for beans can save you a search next time.",
        "Una fecha para revisar un frasco abierto, el nombre del cajón donde guardas los chícharos o un recordatorio para buscar frijoles te ayudan en la siguiente compra.")}</p></div>
<div>{''.join(details)}
{link("restock", "Try a restock list with your own foods", "Haz tu lista de lo que falta reponer")}</div></section>
<section class="pickup-choice food-next"><h2>{t("Where to start", "Por dónde empezar")}</h2>
<div><h3>{t("On your iPhone", "En tu iPhone")}</h3><p>{t("Start with one food in your private pantry. For groceries that several people manage, the Household guide explains shared pantry access.", "Empieza con un alimento en tu despensa privada. Si varias personas se encargan de la compra, consulta en la guía del plan Hogar quién puede usar la despensa compartida.")}</p>
{link("free", "Check iPhone availability", "Consultar la disponibilidad para iPhone", "#iphone-availability")}<br>{link("household", "See how two planners check the cupboard", "Ve cómo revisar la alacena entre dos", "#cupboard-check")}</div>
<div><h3>{t("On paper", "En papel")}</h3><p>{t("Take a printable inventory sheet to the freezer. There’s space for the food, amount, location and anything you’ve set aside.", "Lleva una hoja de inventario al congelador. Tiene espacio para anotar el alimento, cuánto queda, dónde está y qué porciones apartaste.")}</p>
{link("pantry", "Open the printable pantry worksheet", "Abrir la hoja imprimible de inventario", "#worksheet")}</div></section></article>'''
