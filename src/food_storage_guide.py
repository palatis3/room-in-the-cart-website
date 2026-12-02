"""A shopper's guide to the private iPhone Pantry, in English and Mexican Spanish."""
from html import escape

from routes import local, route


def metadata(locale):
    return (
        local(locale, "Fridge, freezer and pantry inventory on iPhone", "Inventario del refrigerador, congelador y despensa en iPhone"),
        local(locale,
              "See where your food is, say what you used, put away groceries from a receipt and save leftover portions in the Room in the Cart iPhone app.",
              "Ubica tus alimentos, dicta lo que usaste, registra las compras con un ticket y aparta las porciones que sobraron con Room in the Cart para iPhone."),
    )


def render(locale):
    def t(en, es):
        return local(locale, en, es)

    def link(key, en, es, fragment=""):
        return f'<a class="text-link" href="{route(key, locale)}{fragment}">{t(en, es)} <span aria-hidden="true">→</span></a>'

    def detail(en_title, es_title, en_text, es_text):
        return f'<details><summary>{t(en_title, es_title)}</summary><p>{t(en_text, es_text)}</p></details>'

    asset = f"/assets/screens/{locale}"
    stock_alt = t("The cupboard inventory shows two units of black beans, three limes and eight tortillas.",
                  "En la alacena hay dos unidades de frijoles negros, tres limones y ocho tortillas.")
    receipt_alt = t("The black beans receipt line shows two printed, one received and one usable.",
                    "El renglón de frijoles negros indica dos unidades impresas en el ticket, una recibida y una aprovechable.")
    use_alt = t("Tortillas in the cupboard. Previously recorded, 8 units. Amount used, 2 units. After this change, 6 units.",
                "Tortillas en la alacena. Registro anterior, 8 unidades. Cantidad utilizada, 2 unidades. Después del cambio, 6 unidades.")
    stock_action = t("Enlarge the iPhone screen", "Ampliar la pantalla del iPhone")
    use_action = t("Open the full iPhone review", "Ver la revisión completa en el iPhone")
    receipt_action = t("Open the full receipt line", "Ver el renglón completo")
    details = [
        detail("When should I check a package?", "¿Cuándo me toca revisar un paquete?",
               "Copy the wording on the label or select it from a photo. If it gives only a month and year, keep it that way. Choose your own day to check the food and turn on daily notifications if you want a reminder.",
               "Copia lo que dice la etiqueta o selecciona el texto de una foto. Si solo trae mes y año, guárdalo tal cual. Elige un día para revisar el alimento y activa las notificaciones diarias si quieres un recordatorio."),
        detail("Can I find a particular drawer?", "¿Puedo buscar en un cajón en particular?",
               "Under Pantry tools, open Named pantry places. Give selected food a storage name like “Garage freezer” and a drawer or bin like “Top basket.” You can search by either name. Shelf photos also lets you keep one dated reference photo for each of the three storage locations.",
               "En Herramientas de la despensa, abre Ubicaciones con nombre. Elige los alimentos y escribe dónde están, por ejemplo «Congelador del garaje» y «Canasta de arriba». Puedes buscar cualquiera de los dos nombres. También puedes guardar una foto de referencia con fecha para cada uno de los tres lugares."),
        detail("Can I start with just one shelf?", "¿Puedo empezar con un solo estante?",
               "Choose Count one shelf, pick a location and mark what’s still there. Recount a batch, skip it or add something you just found. You can leave the count and pick it up later.",
               "Elige Hacer el recuento de un estante, selecciona una ubicación y marca lo que sigue ahí. Puedes volver a contar un alimento, saltártelo o agregar uno que acabas de encontrar. Si interrumpes el recuento, puedes retomarlo después."),
        detail("How do I know what to buy again?", "¿Cómo sé qué hace falta comprar?",
               "Set a minimum for a staple you keep at home. For example, if the last can of beans is promised for dinner, choose to count only what remains available after reservations. Review the amount before adding more to a shopping trip.",
               "Fija un mínimo para un alimento que acostumbras tener en casa. Por ejemplo, si ya apartaste la última lata de frijoles para la cena, elige contar solo lo que queda disponible después de las reservas. Revisa cuánto falta antes de agregarlo a la compra."),
    ]
    return f'''<article class="pickup food-guide wrap">
<nav class="pickup-crumb" aria-label="{t("Breadcrumb", "Ruta de navegación")}"><a href="{route("features",locale)}">{t("iPhone features","Funciones para iPhone")}</a> <span aria-hidden="true">/</span> <span aria-current="page">{t("Food inventory","Inventario de alimentos")}</span></nav>
<header class="pickup-hero food-hero"><div>
<p class="pickup-kicker">{t("My Pantry · Free", "Mi despensa · Gratis")} <span aria-hidden="true">/</span>
<a href="{route('home', locale)}#hp-app-title">{t("iPhone preview", "Avance para iPhone")}</a></p>
<h1>{t("Track what’s in your fridge, freezer and pantry on iPhone", "Lleva el inventario de tu alacena, refri y congelador en el iPhone")}</h1>
<p class="pickup-lead">{t("Eight tortillas are in the cupboard. Record the two you used, set aside two for lunch, and see that four are available for dinner.", "Había ocho tortillas en la alacena. Usaste dos y apartaste otras dos para mañana. Te quedan cuatro para los tacos de hoy.")}</p>
<a class="button" href="#talk-or-type">{t("See how the tortilla count changes", "Sigue la cuenta de las tortillas")} <span aria-hidden="true">↓</span></a></div>
<figure class="pickup-capture food-phone"><a href="{asset}/01-pantry.webp" data-zoom data-zoom-alt="{escape(stock_alt)}" aria-label="{stock_action}">
<div class="pickup-frame food-screen"><img src="{asset}/01-pantry-guide-detail.webp" width="1136" height="720" fetchpriority="high" alt="{escape(stock_alt)}"></div>
<span>{stock_action} <span aria-hidden="true">↗</span></span></a>
<figcaption>{t("Your private cupboard record starts with eight tortillas.", "Tu registro privado empieza con ocho tortillas en la alacena.")}</figcaption></figure></header>

<section class="pickup-block food-voice" id="talk-or-type"><div>
<h2>{t("Use two tortillas and keep lunch covered", "Usa dos tortillas y aparta las del almuerzo")}</h2>
<dl class="food-counts"><div><dt>{t("On hand after cooking", "Quedan en casa")}</dt><dd>6</dd></div>
<div><dt>{t("Set aside for lunch", "Apartadas para mañana")}</dt><dd>2</dd></div>
<div><dt>{t("Available for dinner", "Para cenar hoy")}</dt><dd>4</dd></div></dl>
<p>{t("Tap <strong>Record food I used</strong> and start dictation, or type the same words. You can say “I used two tortillas.” Review the words, choose the matching batch if there’s more than one and confirm the new count.",
        "Toca <strong>Registrar lo que usé</strong> e inicia el dictado, o escribe la misma frase. Puedes decir «Acabo de usar dos tortillas». Revisa el texto, elige el lote correspondiente si hay más de uno y confirma la nueva cantidad.")}</p>
<p>{t("You can also ask “How much rice do I have left?” or describe an estimate like “I have about half a bottle of ketchup left.” Pantry dictation runs on supported iPhones in English and Spanish with microphone and speech permission.",
        "También puedes preguntar «¿Cuánto arroz me queda?» o dar un cálculo aproximado, como «Me queda más de la mitad del frasco de salsa casera». El dictado funciona en inglés y español en los iPhone compatibles, con permiso para usar el micrófono y el reconocimiento de voz.")}</p>
{link("pantry", "Count one shelf with the printable worksheet", "Haz el mismo recuento en papel", "#worksheet")}</div>
<figure class="pickup-capture food-receipt food-use"><a data-zoom href="{asset}/pantry-use-review.webp" data-zoom-alt="{escape(use_alt)}" aria-label="{use_action}">
<div class="pickup-frame"><img src="{asset}/pantry-use-review-detail.webp" width="798" height="836" loading="lazy" decoding="async" alt="{escape(use_alt)}"></div>
<span>{use_action} <span aria-hidden="true">↗</span></span></a>
<figcaption>{t("The iPhone preview shows six tortillas left. You can edit the amount before saving.", "La vista previa muestra que quedarán seis tortillas. Puedes corregir la cantidad antes de guardar.")}</figcaption></figure></section>

<section class="pickup-block food-dinner" id="pantry-dinner"><div><h2>{t("What quick meal can you make from pantry staples?", "¿Qué puedes cenar con lo que hay en la despensa?")}</h2>
<p>{t("Open a batch to find saved meals that use it. If two tortillas are already spoken for, give that reservation a name like “Tomorrow’s lunch.” With six tortillas on hand and two set aside, four are available for dinner.",
        "Abre un lote para buscar comidas guardadas que lleven ese ingrediente. Si ya apartaste dos tortillas, ponle nombre a la reserva, por ejemplo «Almuerzo de mañana». Con seis tortillas en casa y dos apartadas, te quedan cuatro para la cena.")}</p>
<div class="food-supper"><p><strong>{t("Tonight, bean tacos for two.", "Para hoy, tacos de frijol para dos.")}</strong>
{t("Warm the four available tortillas. Mash a cup of cooked beans in a skillet with a spoonful of water. Fill the tortillas and finish with lime. Tomorrow’s two tortillas stay set aside.", "Calienta las cuatro tortillas disponibles. Machaca una taza de frijoles cocidos en el sartén con un chorrito de agua. Rellena las tortillas y sírvelas con limón. Las dos del almuerzo de mañana siguen apartadas.")}</p>
{link("meals", "Find a dinner with three ingredients", "Busca una cena con tres ingredientes", "#ingredient-dinners")}</div>
{link("library", "Find a dinner in your recipe library", "Busca una cena en tu recetario")}</div>
<div><h3>{t("Count leftovers after cooking", "Cuenta lo que sobró después de cocinar")}</h3>
<p>{t("When you record a cooked dinner, enter what you actually used and count the portions you packed away. If you filled three single-serving containers of soup, record three portions, choose the fridge or freezer, then hold one for lunch or plan the others for a dinner.",
        "Al registrar una cena que preparaste, anota lo que usaste y cuenta las porciones que guardaste. Si llenaste tres recipientes con una porción de sopa en cada uno, registra tres porciones y elige refrigerador o congelador. Puedes apartar una para el almuerzo o programar las demás para otra cena.")}</p></div></section>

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
<div>{''.join(details)}</div></section>
<section class="pickup-choice food-next"><h2>{t("Where to start", "Por dónde empezar")}</h2>
<div><h3>{t("On your iPhone", "En tu iPhone")}</h3><p>{t("Start with one food in your private pantry. For groceries that several people manage, the Household guide explains shared pantry access.", "Empieza con un alimento en tu despensa privada. Si varias personas se encargan de la compra, consulta en la guía del plan Hogar quién puede usar la despensa compartida.")}</p>
{link("home", "Check iPhone availability", "Consultar la disponibilidad para iPhone", "#hp-app-title")}<br>{link("household", "See how two planners check the cupboard", "Ve cómo revisar la alacena entre dos", "#cupboard-check")}</div>
<div><h3>{t("On paper", "En papel")}</h3><p>{t("Take a printable inventory sheet to the freezer. There’s space for the food, amount, location and anything you’ve set aside.", "Lleva una hoja de inventario al congelador. Tiene espacio para anotar el alimento, cuánto queda, dónde está y qué porciones apartaste.")}</p>
{link("pantry", "Open the printable pantry worksheet", "Abrir la hoja imprimible de inventario", "#worksheet")}</div></section></article>'''
