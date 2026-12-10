"""Product pages and printable kitchen worksheets for the two marketing locales."""
import kitchen_stories as stories
from shopper_examples import example as example_card
from dataclasses import dataclass
from html import escape
import json

from responsive_media import screen_sources
import monthly_pantry
from routes import local, route


@dataclass(frozen=True)
class Guide:
    title: str
    description: str
    topic: str
    headline: tuple[str, str]
    intro: str
    action: str
    hero_alt: str
    example_heading: str
    example_intro: str
    columns: tuple
    rows: tuple
    takeaway: str
    steps_heading: str
    steps: tuple
    screen_alt: str
    screen_caption: str
    followup: tuple


GUIDES = {
    "list": {
        "en-US": Guide(
            "Printable grocery list template by aisle",
            "Start with a blank grocery list or edit the example by aisle. Check off what you have, print what’s left to buy or estimate your grocery bill.",
            "Grocery list", ("Make a grocery list", "by aisle"),
            "Enter a grocery and mark what you already have.",
            "Edit my list",
            "The iPhone shopping list includes eggs and avocados, with a field to enter another grocery.",
            "Two stores. One can left to buy.",
            "You need beans, tortillas and limes for dinner. Here’s the list after the first stop.",
            ("On the list", "In the basket", "Still to buy"),
            (("3 cans of beans", "2 cans", "1 can"), ("1 pack of tortillas", "1 pack", "None"), ("2 limes", "None", "2 limes")),
            "At the second store, look for one can of beans and two limes. A missing price can wait. You can still record what you picked up.",
            "Keep the list accurate in the aisle",
            (("Start with a short list", "Add the groceries and amounts for this trip in Shop. You can make your first private list without creating an account."),
             ("Record how many cans you found", "Open the item’s details when you find only some of what you need. Enter two cans picked. Use the checkmark for the whole amount, or Undo to correct a tap."),
             ("Carry the rest to the next stop", "Choose the next store to see what you still need. If someone else is stopping, preview a message with just the groceries you still need. Update your list when they arrive.")),
            "The Shop in store view shows eggs, avocados, plain yogurt and tomatoes still to pick.",
            "In the store, open an item’s details for a partial quantity. Next store carries outstanding items forward.",
            (("Can I start with a list from a message?", "Copy the grocery lines and paste them into the list review. When “2 apples” appears twice, decide whether you meant two or four before saving."),
             ("Will the list show what I spent?", "Priced items contribute to the subtotal. Items without a price stay visible so you can see how much of the trip you’ve accounted for."))),
        "es-MX": Guide(
            "Lista de compras por pasillo para editar e imprimir",
            "Haz tu lista de mandado por pasillo o calcula la despensa del mes. Descuenta lo que ya tienes en casa y lleva al súper solo lo que falta.",
            "Lista de compras", ("Haz tu lista del súper", "por pasillo"),
            "Anota qué necesitas y marca lo que ya tienes.",
            "Hacer mi lista de mandado",
            "La lista de compras en iPhone muestra huevo y aguacates. Hay un espacio para agregar otro producto.",
            "Dos tiendas y una lata pendiente",
            "Para la cena necesitas frijoles, tortillas y limones. Así queda la lista al salir de la primera tienda.",
            ("En la lista", "En el carrito", "Por comprar"),
            (("3 latas de frijoles", "2 latas", "1 lata"), ("1 paquete de tortillas", "1 paquete", "Nada"), ("2 limones", "Ninguno", "2 limones")),
            "En la segunda tienda busca una lata de frijoles y dos limones. Puedes anotar lo que llevas aunque todavía te falte el precio.",
            "Lleva la cuenta mientras compras",
            (("Empieza con pocos productos", "En Compras, anota los productos y las cantidades que necesitas. Puedes hacer tu primera lista privada sin crear una cuenta."),
             ("Anota la cantidad que encontraste", "Abre los detalles del producto si solo encuentras una parte. Indica que llevas dos latas. Usa la palomita cuando tengas todo y la opción de deshacer si te equivocas."),
             ("Lleva los pendientes a la siguiente tienda", "Elige la próxima tienda para revisar lo que falta. Si va alguien más, prepara un mensaje solo con esos productos. Actualiza tu lista cuando lleguen.")),
            "La vista de compras en tienda muestra huevo, aguacates, yogur natural y jitomates pendientes.",
            "Abre los detalles para anotar una cantidad parcial. Al pasar a la próxima tienda puedes revisar lo que sigue pendiente.",
            (("¿Me sirve una lista que me mandaron por mensaje?", "Copia los renglones y pégalos en la lista para revisarlos. Si aparece «2 manzanas» dos veces, decide si quieres dos o cuatro antes de guardar."),
             ("¿Puedo saber cuánto llevo gastado?", "El subtotal incluye los productos con precio. Los que aún no tienen precio siguen visibles para que sepas qué falta por sumar."))),
    },
    "pantry": {
        "en-US": Guide(
            "Printable pantry and freezer inventory",
            "Make a pantry or freezer inventory sheet. Choose a shelf or drawer, record food and portions set aside, then print that location or the whole kitchen.",
            "Pantry inventory", ("What’s in my", "pantry?"),
            "Count one shelf. Enter all eight tortillas, then set two aside for lunch to see how many you can use tonight.",
            "Edit my pantry inventory", "A paper bag of rolled oats sits near a scoop and breakfast fruit.",
            "What’s left after breakfast?",
            "Match the record to what you actually saw when you put the food away.",
            ("Food", "What you know", "What to record"),
            (("Eggs", "Used 2 of 6", "4 eggs left"), ("Rolled oats", "The bag looks half full", "About half a bag"), ("Rice", "Used some without measuring", "Used today · amount unknown")),
            "If tomorrow’s recipe needs a cup of oats, measure it before you count on it. Half a bag can mean very different amounts.",
            "Build a pantry list you can keep up with",
            (("Choose a small place to start", "Pick one cupboard shelf, fridge drawer or freezer bin. Record the food, its location and as much of the quantity as you know."),
             ("Update the food you used", "After cooking, open the item in Pantry. Enter the amount used, choose a rough amount left, or record one use. Review the change before confirming it."),
             ("Keep a lunch portion separate", "Write down what you set aside and who it’s for. If you save three of your eight tortillas for lunch, five are available for dinner.")),
            "Food at home in the iPhone app lists black beans, limes and tortillas in the cupboard.",
            "The location filter helps you check one shelf at a time. Add food manually or review a receipt as you unpack.",
            (("Can I start with a barcode?", "In the iPhone app, scan the package and check the name, size and quantity. You can also add the food by hand. On this worksheet, type the name and amount in a row."),
             ("What should I enter for the package date?", "Record the wording and date printed on the package. If the date is unclear, save the wording and check it later. Keep any personal reminder separate from the package date."))),
        "es-MX": Guide(
            "Inventario de despensa y congelador para imprimir",
            "Haz un inventario de la alacena, el refri o el congelador. Anota cuánto queda y qué apartaste. Imprime un solo lugar o la lista completa.",
            "Inventario de despensa", ("¿Qué tengo en", "la alacena?"),
            "Empieza con una repisa. Anota las ocho tortillas que tienes y aparta dos para mañana. ¿Cuántas quedan para cenar?",
            "Empezar mi inventario", "Una bolsa de avena junto a una cuchara para servir y fruta.",
            "¿Qué quedó después del desayuno?",
            "Anota lo que pudiste comprobar al guardar cada alimento.",
            ("Alimento", "Lo que sabes", "Qué anotar"),
            (("Huevos", "Usaste 2 de 6", "Quedan 4"), ("Avena", "La bolsa se ve a la mitad", "Queda media bolsa, aproximadamente"), ("Arroz", "Usaste un poco sin medir", "Se usó hoy · cantidad desconocida")),
            "Si mañana necesitas una taza de avena, mídela antes de contar con ella. Media bolsa puede representar cantidades muy distintas.",
            "Lleva un inventario fácil de actualizar",
            (("Elige un espacio pequeño", "Empieza con una repisa de la alacena, un cajón del refri o una sección del congelador. Anota el alimento, el lugar y la cantidad que conozcas."),
             ("Actualiza lo que usaste", "Después de cocinar, abre el alimento en Despensa. Indica cuánto usaste, calcula cuánto queda o registra un uso. Revisa el cambio antes de confirmarlo."),
             ("Aparta lo de mañana", "Anota cuánto apartaste y para qué. Si guardas tres de tus ocho tortillas para mañana, te quedan cinco para la cena de hoy.")),
            "La pantalla Comida en casa muestra frijoles negros, limones y tortillas en la alacena.",
            "El filtro por lugar te ayuda a revisar una repisa a la vez. Puedes añadir alimentos a mano o revisar un ticket mientras guardas la compra.",
            (("¿Puedo empezar con el código de barras?", "En la app para iPhone puedes escanear el código y revisar el nombre, el tamaño y la cantidad. También puedes agregar el alimento a mano. En esta hoja, escribe el nombre y cuánto queda."),
             ("¿Qué fecha anoto?", "Copia la fecha y las palabras que aparecen en el envase. Si la fecha no se entiende, guarda el texto y revísalo después. Anota por separado el día que elijas como recordatorio."))),
    },
    "meals": {
        "en-US": Guide(
            "Weekly meal plan for two with a grocery list",
            "Find a dinner you can make with the ingredients you have. Build a weekly menu, adjust the servings and see what’s missing on one grocery list.",
            "Meal planner", ("What can I make", "tonight?"),
            "Check what’s missing for one dinner. You can shop for just that meal or add it to your week.",
            "Review the weekly grocery list", "The Dinners screen shows manual dinner entry, a recipe match and a weekly meal plan.",
            "Taco night for four",
            "Allow two tacos per person. Check the shelf and the lunch container before you write the shopping list.",
            ("For dinner", "Available to use", "Still needed"),
            (("8 tortillas", "8 on hand − 2 set aside = 6", "2 tortillas"), ("2 cups cooked beans", "2 cups cooked beans", "None"), ("2 limes", "3 limes", "None")),
            "If a fifth person joins you for two tacos, dinner now needs ten tortillas. Keep lunch set aside and put four tortillas on the list.",
            "Give each dinner a place in the week",
            (("Pick a night and a serving count", "Start with one dinner in the weekly plan. Choose a saved recipe or enter the dinner yourself. Manual planning and one reusable dinner are included in Free."),
             ("Check the ingredients against the kitchen", "Use the quantities that are ready for this meal. A cup of dry beans and a cup of cooked beans represent different amounts. Keep the two lunch tortillas set aside."),
             ("Review what you need to buy", "Add the missing ingredients to your chosen shopping list. At the store, compare the cost of the packs large enough to cover the gap.")),
            "The sample dinner comparison shows tacos and tortilla soup with two portions of tortillas set aside for lunch and a missing bean price.",
            "In the app’s separate two-person sample, four tortillas are on hand. Two are reserved for lunch. The bean price remains open when switching from tacos to soup.",
            (("Can I plan without a subscription?", "Yes. In the free iPhone app, you can plan manually, keep one reusable dinner and choose meals from a previous week to repeat. Household adds saved dinner rotations and can suggest staples from past shops for you to review. The annual plan is planned for the US first."),
             ("What if dinner is already cooked?", "Count what is left and set aside the portions you want to keep. If four portions remain and two are for lunch, the next dinner can use two."))),
        "es-MX": Guide(
            "Menú semanal para dos con lista del súper",
            "Busca una cena con lo que tienes en la despensa. Arma tu menú semanal, ajusta las porciones y reúne lo que te falta en una lista del súper.",
            "Plan de comidas", ("¿Qué puedo", "cenar hoy?"),
            "Revisa qué te falta para una cena. Puedes comprar solo para hoy o agregar la cena a tu menú semanal.",
            "Ver mi lista semanal del súper", "La pantalla Cenas permite agregar una cena, comparar recetas con la despensa y abrir el plan semanal.",
            "Tacos para cuatro",
            "Calcula dos tacos por persona. Revisa qué tienes y cuánto apartaste antes de hacer tu lista del súper.",
            ("Para la cena", "Disponible", "Qué falta"),
            (("8 tortillas", "8 en casa − 2 apartadas = 6", "2 tortillas"), ("2 tazas de frijoles cocidos", "2 tazas de frijoles cocidos", "Nada"), ("2 limones", "3 limones", "Nada")),
            "Si se suma otra persona que va a comer dos tacos, necesitas diez tortillas. Conserva las dos de mañana y agrega cuatro a la lista.",
            "Organiza tus cenas de la semana",
            (("Elige una noche y las porciones", "Empieza con una cena. Elige una receta guardada o anota tú lo que vas a preparar. El plan gratuito incluye planeación manual y una cena que puedes guardar y volver a usar."),
             ("Revisa los ingredientes", "Cuenta lo que puedes usar para esa comida. Una taza de frijoles secos y una de frijoles cocidos representan cantidades diferentes. Conserva las dos tortillas que apartaste."),
             ("Elige qué vas a comprar", "Agrega lo que falta a la lista de compras que prefieras. En la tienda, compara cuánto pagarías por los paquetes completos que cubren esa cantidad.")),
            "El ejemplo compara tacos y sopa de tortilla, aparta tortillas para dos almuerzos y señala que falta el precio de los frijoles.",
            "En este otro ejemplo para dos personas tienes cuatro tortillas. Aparta dos para mañana. Al cambiar de tacos a sopa, el precio de los frijoles sigue pendiente.",
            (("¿Puedo planear la cena gratis?", "Sí. Con la app gratuita puedes planear a mano, guardar una cena reutilizable y elegir comidas de una semana anterior para repetirlas. El plan Hogar permite guardar menús rotativos y revisar sugerencias de productos básicos de compras anteriores. La suscripción anual está prevista primero para Estados Unidos."),
             ("¿Qué hago con lo que ya cociné?", "Cuenta lo que sobró y aparta las porciones que quieras guardar. Si hay cuatro porciones y apartas dos para mañana, quedan dos para otra cena."))),
    },
    "recipes": {
        "en-US": Guide(
            "Scrambled eggs with tomatoes for two",
            "Make scrambled eggs with tomato and oregano for two. Check what is already at home, scale the recipe and make a list of just the missing groceries.",
            "Recipes", ("Scrambled eggs with tomatoes", "for two"),
            "Soften a diced tomato in the skillet, then stir in four beaten eggs and a pinch of oregano.",
            "Copy the recipe link", "Corn tortillas beside black beans, cilantro and a cut lime.",
            "A shopping list with just one tomato",
            "Your family’s tomato eggs serve two. Read the whole recipe, then choose what goes on today’s list.",
            ("Recipe ingredient", "At home", "Add to the list"),
            (("4 eggs", "4 in the fridge", "None"), ("1 tomato", "None left", "1 tomato"), ("Oregano to taste", "An open jar", "None")),
            "The grocery list gets one tomato. The saved recipe still has all three ingredients the next time you make it.",
            "Save a recipe worth making again",
            (("Begin with the original", "Type or paste the recipe with its title, servings, ingredients and directions. For tomato eggs, keep “serves two” separate from “four eggs.”"),
             ("Read the draft before saving", "Check quantities, units and cooking steps against the original. Leave “oregano to taste” unmeasured. With Free, review the existing dinner before replacing your one reusable dinner."),
             ("Choose the ingredients for this trip", "Open the saved recipe and select the groceries you need. Choose or name the destination shopping list. Review the selected ingredients together before adding them.")),
            "The iPhone Dinners screen offers the dinner library and an option to match saved recipes with pantry food.",
            "Open Dinner library from Dinners to find saved recipes and dinners. Food you have at home can help you decide what to make.",
            (("Can I save a recipe without a photo or link?", "Yes. Type or paste the title, servings, ingredients and method in the recipe tools. Keep the recipe as a draft until you’ve checked each part."),
             ("Can I bring in my Paprika recipes?", "Select your exported .paprikarecipes file in the recipe import tools. Review the drafts before saving. Choose what to buy when you decide which recipe to cook."))),
        "es-MX": Guide(
            "Huevos con jitomate para dos y su lista del súper",
            "Prepara huevos con jitomate y orégano para dos. Revisa qué tienes en el refri, ajusta las porciones y arma la lista del súper con los ingredientes que faltan.",
            "Recetas", ("Huevos con jitomate", "para dos"),
            "Cocina un jitomate picado en el sartén hasta que se ablande. Añade cuatro huevos batidos y una pizca de orégano.",
            "Copiar el enlace de la receta", "Tortillas de maíz junto a frijoles negros, cilantro y medio limón.",
            "Un solo jitomate en la lista",
            "Los huevos con jitomate de tu recetario rinden dos porciones. Revisa la receta y elige qué hace falta para hoy.",
            ("Ingrediente", "En casa", "Para la lista"),
            (("4 huevos", "4 en el refri", "Nada"), ("1 jitomate", "Ninguno", "1 jitomate"), ("Orégano al gusto", "Un frasco abierto", "Nada")),
            "La lista lleva un jitomate. La receta guardada conserva los tres ingredientes para la próxima vez.",
            "Guarda una receta para repetirla",
            (("Parte de tu receta", "Escribe o pega el título, las porciones, los ingredientes y los pasos. Para los huevos con jitomate, revisa que «para dos personas» y «cuatro huevos» queden en su lugar."),
             ("Revisa el borrador", "Compara cantidades, unidades y pasos con la receta original. Puedes dejar el orégano al gusto. En el plan gratuito, revisa qué cena tienes guardada antes de reemplazarla."),
             ("Elige los ingredientes para esta compra", "Abre la receta y marca lo que necesitas. Elige la lista de compras o ponle nombre a una nueva. Revisa los ingredientes seleccionados antes de agregarlos.")),
            "En la pantalla Cenas puedes abrir la biblioteca de cenas o comparar tus recetas con lo que hay en la despensa.",
            "La Biblioteca de cenas reúne tus recetas y cenas guardadas. Revisa lo que tienes en casa para decidir qué preparar.",
            (("¿Puedo guardar una receta sin foto ni enlace?", "Sí. Escribe o pega el título, las porciones, los ingredientes y la preparación en las herramientas de recetas. Puedes dejarla como borrador mientras revisas las cantidades."),
             ("¿Puedo usar mis recetas de Paprika?", "Elige el archivo .paprikarecipes que exportaste. Revisa los borradores antes de guardarlos. Puedes elegir qué comprar después, cuando decidas qué receta vas a cocinar."))),
    },
    "receipt": {
        "en-US": Guide(
            "How to add groceries to your pantry from a receipt",
            "See how to review a grocery receipt on iPhone. Keep the receipt as printed, count what came home and add only the food you can put away.",
            "Receipt to pantry", ("What goes in", "the pantry?"),
            "Two cans on the receipt. One in the bag. Keep the receipt as printed and put one can in the cupboard. Saving a receipt to your pantry requires the iPhone app.",
            "Review the example receipt", "A strip of receipt paper beside fresh tomatoes and a paper grocery bag.",
            "What did you unpack?",
            "Change the amounts to see what you’d put away. This example won’t update your inventory.",
            ("Receipt line", "In the kitchen", "Save to pantry"),
            (("Black beans · 2 cans", "1 can arrived", "1 can"), ("Avocados · 4", "4 arrived · 1 already eaten", "3 avocados"), ("Bag fee", "A shopping charge", "Skip")),
            "Keep the printed line in the receipt record. Review the amount you received and the amount still usable before adding food to the pantry.",
            "Unpack and review one line at a time",
            (("Choose the receipt", "Take a photo or select a screenshot or supported receipt file. You can also type or paste the item lines. Check the store and purchase date."),
             ("Compare it with the bags", "Match each line to something in your bags. Four avocados came home, but you already ate one, so put away three. Skip deposits and fees. If you can’t tell what a line means, leave it for later."),
             ("Preview the pantry changes", "Choose where each food will go and check the preview before confirming. If a price per pound is the only price printed, leave the paid line total open until you can verify it.")),
            "iPhone receipt review for black bean cans. Printed quantity 2 units, amount actually received 1, amount usable 1.",
            "The receipt lists 2 cans of black beans. Enter 1 for the amount actually received and 1 for the amount usable. Confirming adds 1 can to the cupboard.",
            (("What if the app skipped a line on the receipt?", "Look at the printed receipt first. Reopen the receipt in the app and enter the missing line. Check whether it was already saved before adding it again."),
             ("What if dinner now needs more food?", "Check the remaining quantity and any portions already set aside. Add the missing food to your list or choose a dinner that fits what actually arrived."))),
        "es-MX": Guide(
            "Actualiza tu despensa con el ticket del súper",
            "Ve cómo revisar un ticket del súper en el iPhone. Conserva lo que dice el ticket y anota en tu despensa solo los alimentos que puedes guardar.",
            "Del ticket a la despensa", ("¿Qué guardo en", "la despensa?"),
            "El ticket marca dos latas y llegó una. Conserva las dos en el ticket y anota una en la alacena. Para guardar la compra desde el ticket necesitas la app para iPhone.",
            "Revisar el ticket de ejemplo", "Una tira de papel de ticket junto a jitomates y una bolsa de papel.",
            "¿Qué llegó a casa?",
            "Cambia las cantidades para ver cuánto guardarías. Este ejemplo no modifica tu inventario.",
            ("En el ticket", "En la cocina", "Para la despensa"),
            (("Frijoles negros · 2 latas", "Llegó 1 lata", "1 lata"), ("Aguacates · 4", "Llegaron 4 · ya te comiste 1", "3 aguacates"), ("Cargo por bolsa", "Un cargo de la tienda", "Omitir")),
            "Conserva el renglón tal como aparece en el ticket. Revisa cuánto recibiste y cuánto queda antes de agregar alimentos a la despensa.",
            "Revisa la compra mientras la guardas",
            (("Elige el ticket", "Toma una foto o selecciona una captura de pantalla o un archivo compatible. También puedes escribir o pegar los renglones. Revisa la tienda y la fecha de compra."),
             ("Compara el ticket con las bolsas", "Busca en las bolsas qué alimento corresponde a cada renglón. Si llegaron cuatro aguacates y ya te comiste uno, anota que quedan tres. Omite depósitos y cargos, como el de la bolsa. Si no reconoces un renglón, déjalo para después."),
             ("Revisa antes de guardar", "Elige dónde guardar cada alimento y revisa los cambios antes de confirmar. Si solo aparece un precio por kilo, deja pendiente el total pagado por ese producto hasta comprobarlo.")),
            "Detalle del ticket en el iPhone para latas de frijoles negros. Cantidad impresa 2 unidades, cantidad recibida 1 y cantidad utilizable 1.",
            "El ticket marca 2 latas de frijoles negros. Escribe 1 en «Cantidad recibida» y 1 en «Cantidad utilizable». Al confirmar, se agrega 1 lata a la alacena.",
            (("¿La app se saltó un renglón de mi ticket?", "Busca ese renglón en el ticket de la tienda. Abre el recibo en la app y anótalo. Antes de guardar, revisa si ese producto ya estaba registrado."),
             ("¿Qué pasa si ya no alcanza para la cena?", "Revisa cuánto queda y qué porciones están apartadas. Agrega lo que falta a tu lista o elige una cena que puedas preparar con lo que llegó."))),
    },
}


MEDIA = {
    "list": ("02-shopping-list", "04-in-store"),
    "pantry": ("guide-budget", "01-pantry"),
    "meals": ("05-dinners", "07-two-dinner-example"),
    "recipes": ("guide-pantry", "05-dinners"),
    "receipt": ("guide-receipt", "receipt-line-review"),
}

RELATED = {
    "list": ("restock", "shared", "shopping", "pantry", "estimate"),
    "pantry": ("restock", "food", "meals", "receipt"),
    "meals": ("batch", "household", "scaler", "recipes", "calculator"),
    "recipes": ("library", "scaler", "list", "meals"),
    "receipt": ("food", "pickup", "pantry", "estimate"),
}

LINK_LABELS = {
    "restock": ("Check which pantry staples to buy", "Ver qué básicos faltan en la despensa"),
    "shared": ("Split a grocery list with another shopper", "Repartir la lista del súper entre dos personas"),
    "batch": ("Plan two cooking days and check what the food covers", "Planear dos días de cocina y ver para qué comidas alcanza"),
    "food": ("Track your fridge, pantry and freezer on iPhone", "Llevar el inventario del refri, la despensa y el congelador en el iPhone"),
    "shopping": ("Shop with your list on iPhone", "Llevar tu lista del súper en el iPhone"),
    "household": ("Plan meals with a second adult", "Planear las comidas entre dos personas adultas"),
    "library": ("Organize family recipes on iPhone", "Organizar las recetas de casa en el iPhone"),
    "scaler": ("Scale a recipe and set lunch aside", "Ajustar las porciones y apartar el almuerzo"),
    "pickup": ("Replan dinner after a short pickup", "Ajustar la cena si el pedido llega incompleto"),
    "estimate": ("Estimate the cost of your grocery list", "Calcular el gasto de tu lista del súper"),
    "calculator": ("Compare two grocery packs", "Comparar dos paquetes"),
    "list": ("Make a grocery list", "Hacer una lista de compras"),
    "pantry": ("Count what’s in the pantry", "Revisar lo que hay en la despensa"),
    "meals": ("Plan dinner with what you have", "Planear la cena con lo que tienes"),
    "recipes": ("Use a saved recipe", "Usar una receta guardada"),
    "receipt": ("Check a grocery receipt", "Revisar un ticket de compra"),
}


def metadata(key, locale):
    page = GUIDES[key][locale]
    return f"{page.title} · Room in the Cart", page.description


def screen_link(stem, locale, alt, eager=False):
    current = stem.startswith("build14-")
    src = f"/assets/screens/{locale}/{stem}{'-1000' if current else ''}.webp"
    sizes = "(max-width: 750px) 14rem, 15rem"
    sources = screen_sources(locale, stem, sizes, (360, 640)) if current else screen_sources(locale, stem, sizes)
    width, height = (1320, 2868) if current else (1206, 2622)
    loading = 'fetchpriority="high"' if eager else 'loading="lazy"'
    zoom = "Ampliar la captura" if locale == "es-MX" else "Enlarge screenshot"
    return f'''<a class="fg-screen-link" data-zoom href="{src}" aria-label="{zoom}. {escape(alt)}">
<img {sources} width="{width}" height="{height}" {loading} decoding="async" alt="{escape(alt)}">
<span class="fg-expand" aria-hidden="true">⤢</span></a>'''


def device_figure(stem, locale, alt, caption, *, eager=False):
    return f'''<figure class="fg-device"><div class="fg-device-stage">{screen_link(stem, locale, alt, eager)}</div>
<figcaption>{escape(caption)}</figcaption></figure>'''


def receipt_figure(page, locale):
    source = f"/assets/screens/{locale}/receipt-line-review"
    label = local(locale, "View the full iPhone screen", "Ver la pantalla completa del iPhone")
    preview = local(locale, "iPhone app preview", "Vista previa de la app para iPhone")
    return f'''<figure class="ks-evidence fg-device fg-receipt-proof"><p class="fg-proof-label">{preview}</p>
<a class="fg-receipt-zoom" data-zoom href="{source}.webp" aria-label="{label}" data-zoom-alt="{escape(page.screen_alt)}">
<img src="{source}-detail.webp" width="1110" height="1140" fetchpriority="high" decoding="async" alt="{escape(page.screen_alt)}">
<span>{label} <span aria-hidden="true">⤢</span></span></a>
<figcaption>{escape(page.screen_caption)}</figcaption></figure>'''


def photo_figure(stem, alt):
    return f'''<figure class="fg-hero-photo"><img src="/assets/{stem}-720.webp"
width="720" height="450" alt="{escape(alt)}" loading="lazy" decoding="async"></figure>'''


def example_table(page):
    columns = "".join(f'<th scope="col">{escape(col)}</th>' for col in page.columns)
    rows = "".join(
        f'<tr><th scope="row">{escape(food)}</th><td>{escape(known)}</td><td>{escape(result)}</td></tr>'
        for food, known, result in page.rows
    )
    return f'''<section id="example" class="fg-example" aria-labelledby="case-heading">
<div class="fg-example-intro"><h2 id="case-heading">{escape(page.example_heading)}</h2>
<p>{escape(page.example_intro)}</p></div>
<div class="fg-example-ledger"><table aria-labelledby="case-heading"><thead><tr>{columns}</tr></thead>
<tbody>{rows}</tbody></table><p class="fg-takeaway">{escape(page.takeaway)}</p></div></section>'''


WORKSHEETS = {
    "list": {
        "en-US": (
            "Groceries for this trip", ("Have it", "Grocery", "Quantity", "Aisle"),
            (("Limes", "2", "Produce"), ("Tomatoes", "2", "Produce"), ("Black beans", "3 cans", "Canned food"),
             ("Rice", "1 bag", "Grains"), ("Rolled oats", "1 box", "Cereal"), ("Tortillas", "1 pack", "Bakery"),
             ("Eggs", "6", "Dairy & eggs"), ("Plain yogurt", "1 tub", "Dairy & eggs"), ("", "", ""))),
        "es-MX": (
            "Lista para esta compra", ("Ya tengo", "Producto", "Cantidad", "Pasillo"),
            (("Limones", "3", "Frutas y verduras"), ("Jitomates", "2", "Frutas y verduras"), ("Frijoles negros", "3 latas", "Abarrotes"),
             ("Arroz", "1 bolsa", "Abarrotes"), ("Avena", "1 bolsa", "Cereales"), ("Tortillas", "½ kilo", "Tortillería"),
             ("Huevo", "6 piezas", "Huevo y lácteos"), ("Leche", "1 litro", "Lácteos"), ("", "", ""))),
    },
    "pantry": {
        "en-US": (
            "Count one shelf", ("Food", "Amount left", "Location", "Set aside"),
            (("Tortillas", "", "Cupboard", ""), ("Black beans", "", "Cupboard", ""),
             ("Rolled oats", "", "Cupboard", ""), ("Eggs", "", "Fridge", ""),
             ("Frozen peas", "", "Freezer", ""), ("", "", "", ""))),
        "es-MX": (
            "Cuenta una repisa", ("Alimento", "Cuánto queda", "Lugar", "Apartado"),
            (("Tortillas", "", "Alacena", ""), ("Frijoles negros", "", "Alacena", ""),
             ("Avena", "", "Alacena", ""), ("Huevos", "", "Refri", ""),
             ("Verduras congeladas", "", "Congelador", ""), ("", "", "", ""))),
    },
}


def worksheet_row(key, fields, record, number, locale):
    row_label = local(locale, "row", "renglón") + " " + str(number)
    cells = []
    if key == "list":
        label = fields[0]
        cells.append(f'''<td class="fg-picked"><label><input type="checkbox" aria-label="{label}, {row_label}">
<span class="fg-cell-name" aria-hidden="true">{label}</span></label></td>''')
    for label, value in zip(fields[-len(record):], record):
        cells.append(f'''<td><span class="fg-cell-name" aria-hidden="true">{label}</span>
<input type="text" value="{escape(value)}" aria-label="{label}, {row_label}" autocomplete="off"><span class="fg-print-value"></span></td>''')
    return "<tr>" + "".join(cells) + "</tr>"


def worksheet(key, locale):
    heading, fields, records = WORKSHEETS[key][locale]
    t = lambda en, es: local(locale, en, es)
    rows = "".join(worksheet_row(key, fields, record, n, locale) for n, record in enumerate(records, start=1))
    columns = "".join(f'<th scope="col">{name}</th>' for name in fields)
    empty = worksheet_row(key, fields, tuple("" for _ in records[0]), "__row__", locale)
    print_label = t("Print all", "Imprimir todo") if key == "list" else t("Print inventory", "Imprimir inventario")
    add_label = t("Add a grocery", "Agregar un producto") if key == "list" else t("Add a food", "Agregar un alimento")
    reset_label = t("Use example checklist", "Usar lista de ejemplo") if key == "list" else t("Reset worksheet", "Restablecer hoja")
    estimate_link = ""
    if key == "list":
        estimate_link = f'''<div class="fg-estimate-next" hidden data-estimate-next>
<a class="text-link" data-sheet-estimate href="{route("estimate", locale)}">{t("Estimate this shopping list", "Calcular el costo de esta lista")} <span aria-hidden="true">→</span></a>
<p>{t("For your estimate, we leave out groceries marked Have it and include what’s in your cart. If your list says “3 cans”, choose “Use price per can” when the shelf price is for one can.", "La cuenta deja fuera lo que marcaste en «Ya tengo» e incluye lo que pusiste en el carrito. Si tu lista dice «½ kilo» y el precio es por kilo, elige «Usar precio por kilo».")}</p></div>'''
    print_tools = f'''<div class="fg-sheet-print"><button class="fg-print-button" type="button" data-print-guide hidden>{print_label}</button>
<p data-print-fallback>{t("Use your browser’s Print command for a paper copy.", "Usa la opción Imprimir de tu navegador para obtener una copia.")}</p></div>'''
    draft_note = '<p class="fg-draft-note fg-print-actions" data-sheet-status role="status"></p>'
    sample_note = t("Editable example", "Ejemplo editable")
    print_scope = t("“Print what’s left” skips items at home or in your cart.", "«Lo que falta» omite lo que tienes en casa o en el carrito.")
    store_panel = group_button = starters = ""
    reset_button = f'<button hidden class="fg-add-row" type="button" data-reset-sheet>{reset_label}</button>'
    paper_rows = ""
    if key == "pantry":
        places = (("cupboard", t("Cupboard", "Alacena")), ("fridge", t("Fridge", "Refri")), ("freezer", t("Freezer", "Congelador")))
        options = "".join(f'<option value="{place}">{name}</option>' for place, name in places)
        empty_cells = "<td></td>" * len(fields)
        paper_rows = f'<tfoot class="fg-pantry-paper-rows" aria-hidden="true">{"".join(f"<tr>{empty_cells}</tr>" for _ in range(3))}</tfoot>'
        blank_table = f'<table><caption>{t("Blank freezer inventory", "Inventario del congelador en blanco")}</caption><thead><tr>{columns}</tr></thead><tbody>{"".join(f"<tr>{empty_cells}</tr>" for _ in range(8))}</tbody></table>'
        toolbar_start = f'''<div id="freezer-sheet" class="fg-pantry-location">
<div hidden data-pantry-location-controls>
<label for="pantry-place">{t("Where are you counting?", "¿Qué lugar vas a revisar?")}</label>
<select id="pantry-place"><option value="">{t("All locations", "Todos los lugares")}</option>{options}</select>
<p>{t("For a separate shelf or drawer, type its name under Location.", "Para separar una repisa o un cajón, escribe su nombre en Lugar.")}</p>
<p data-pantry-location-count role="status"></p></div>
<noscript><details class="fg-blank-paper"><summary>{t("Open a blank freezer inventory sheet", "Abrir una hoja en blanco para el congelador")}</summary>
<p>{t("Use your browser’s Print command for a paper copy.", "Usa la opción Imprimir del navegador para sacar una copia.")}</p>{blank_table}</details></noscript></div>
<p class="fg-pantry-print-heading" data-pantry-print-heading></p>'''
        toolbar_start += f'<div class="fg-sheet-toolbar fg-pantry-print"><div data-count-actions>{print_tools}<a class="text-link" href="{route("restock", locale)}">{t("Check what to restock", "Revisar qué falta comprar")} →</a></div>{draft_note}</div>'
    else:
        store_switch = f'''<div class="fg-view-switch" data-list-views role="group" aria-label="{t("Checklist view", "Vista de la lista")}" hidden>
<button type="button" data-list-view="edit" aria-pressed="true">{t("Edit list", "Editar lista")}</button>
<button type="button" data-list-view="store" aria-pressed="false">{t("Store mode", "En la tienda")}</button></div>'''
        blank_label = t("Blank list", "Lista en blanco")
        blank_sheet = "".join(worksheet_row(key, fields, ("", "", ""), n, locale) for n in range(1, len(records) + 1))
        starters = f'''<div class="fg-list-starters" hidden data-list-starters>
<p hidden data-list-recovery>{t("You can restore this list after opening a blank list or an example.", "Puedes recuperar esta lista después de abrir una en blanco o de ejemplo.")}</p>
{reset_button}
</div>
<noscript><details class="fg-blank-paper"><summary>{t("Open a blank printable grocery list", "Abrir una lista en blanco para imprimir")}</summary>
<p>{t("Use your browser’s Print command to print this blank list.", "Usa la opción Imprimir del navegador para imprimir esta lista en blanco.")}</p>
<table aria-label="{blank_label}"><thead><tr>{columns}</tr></thead><tbody>{blank_sheet}</tbody></table></details></noscript>'''
        reset_button = ""
        pending_print = f'<button class="fg-print-button" type="button" hidden data-print-pending>{t("Print what’s left", "Imprimir lo que falta")}</button>'
        toolbar_start = f'<div class="fg-sheet-toolbar">{store_switch}<button hidden class="fg-add-row" type="button" data-previous-sheet>{t("Restore previous list", "Recuperar lista anterior")}</button><button hidden class="fg-add-row" type="button" data-blank-sheet>{blank_label}</button><div class="fg-list-print-controls">{print_tools}{pending_print}</div></div><p class="fg-print-scope">{print_scope}</p>{draft_note}'
        group_button = f'<button hidden class="fg-add-row" type="button" data-group-aisles>{t("Group by aisle", "Agrupar por pasillo")}</button>'
        store_panel = f'''<section id="store-mode" class="fg-store" aria-label="{t("Groceries by aisle", "Productos por pasillo")}" hidden>
<p class="fg-store-instruction">{t("Check an item when you have enough. If you find less, enter how much is in your cart.", "Marca cada producto cuando tengas lo necesario. Si encuentras menos, anota cuánto llevas.")}</p>
<div class="fg-store-summary"><p role="status" data-store-progress></p>
<button type="button" data-store-undo disabled>{t("Undo last pick", "Deshacer último cambio")}</button></div>
<div data-store-groups></div>
<template data-pick-template><form class="fg-pick-editor" data-pick-editor>
<label><span data-pick-label></span><input type="number" min="0" required aria-describedby="fg-pick-error"></label>
<p id="fg-pick-error" role="alert"></p>
<button type="submit">{t("Save amount", "Guardar cantidad")}</button>
<button type="button" data-pick-cancel>{t("Cancel", "Cancelar")}</button></form></template></section>'''
    return f'''<section class="fg-worksheet" id="worksheet" data-kind="{key}" data-estimate-url="{route('estimate', locale)}" aria-labelledby="worksheet-title">
<div class="fg-sheet-head"><h2 id="worksheet-title">{heading}</h2>
<span data-sheet-example>{sample_note}</span></div>
{toolbar_start}
{store_panel}
<p class="fg-sheet-loading" role="status">{t("Opening your worksheet…", "Abriendo tu hoja…")}</p>
<table aria-labelledby="worksheet-title"><thead><tr>{columns}</tr></thead><tbody>{rows}</tbody>{paper_rows}</table>
<template data-sheet-template><table><tbody>{empty}</tbody></table></template><div class="fg-print-actions">
<button hidden class="fg-add-row" type="button" data-add-line>+ {add_label}</button>
{group_button}{reset_button}
</div>
{starters}
{estimate_link}</section>'''


RECIPE = {
    "en-US": ("Scrambled eggs with tomatoes", "2 servings", ("4 eggs", "1 tomato", "Oregano to taste"),
              ("Dice the tomato and beat the eggs.", "Soften the tomato in a nonstick skillet over medium heat. Add a spoonful of water if it sticks.",
               "Pour in the eggs, add oregano and stir until the eggs are set. Divide between two plates.")),
    "es-MX": ("Huevos con jitomate", "2 porciones", ("4 huevos", "1 jitomate", "Orégano al gusto"),
              ("Pica el jitomate y bate los huevos.", "En un sartén antiadherente a fuego medio, cocina el jitomate hasta que se ablande. Si se pega, agrega una cucharada de agua.",
               "Añade los huevos y el orégano. Revuelve hasta que cuajen los huevos y reparte en dos platos.")),
}


def recipe_card(locale):
    t = lambda en, es: local(locale, en, es)
    name, servings, ingredients, directions = RECIPE[locale]
    source = "https://roominthecart.com" + route("recipes", locale)
    image = "/assets/tomato-eggs.webp"
    schema = {"@context": "https://schema.org", "@type": "Recipe", "name": name, "recipeYield": servings,
              "image": "https://roominthecart.com" + image,
              "recipeIngredient": ingredients, "recipeInstructions": directions, "url": source}
    items = "".join(f"<li>{item}</li>" for item in ingredients)
    steps = "".join(f"<li>{step}</li>" for step in directions)
    sizes = "(max-width: 48rem) calc(100vw - 5rem), (max-width: 78rem) calc(46vw - 3rem), 32rem"
    widths = (400, 720, 1040)
    avif = ", ".join(f"/assets/tomato-eggs-{width}.avif {width}w" for width in widths)
    webp = ", ".join(f"/assets/tomato-eggs-{width}.webp {width}w" for width in (560, 720))
    return f'''<div class="fg-recipe-card" id="recipe-card"><div class="fg-recipe-heading"><h2>{name}</h2><p class="fg-yield">{t("Serves 2", "Rinde 2 porciones")}</p></div>
<figure class="fg-serving"><picture><source type="image/avif" srcset="{avif}" sizes="{sizes}">
<img class="fg-finished-dish" src="{image}" srcset="{webp}, {image} 1280w" sizes="{sizes}" width="1280" height="853" fetchpriority="high" decoding="async" alt="{t("Scrambled eggs with pieces of tomato and oregano.", "Huevos revueltos con trocitos de jitomate y orégano.")}"></picture>
<figcaption>{t("Serving illustration · Tomato eggs for two", "Sugerencia de presentación · Huevos con jitomate para dos")}</figcaption></figure>
<h3>{t("Ingredients", "Ingredientes")}</h3><ul>{items}</ul>
<h3>{t("Method", "Preparación")}</h3><ol>{steps}</ol>
<p class="fg-recipe-shortage"><strong>{t("Already have 4 eggs and oregano?", "¿Ya tienes 4 huevos y orégano?")}</strong>
<span data-recipe-once>{t("Buy 1 tomato for two servings.", "Compra 1 jitomate para dos porciones.")}</span>
<span data-recipe-twice hidden>{t("For both meals, buy 4 more eggs and 2 tomatoes.", "Para las dos comidas compra 4 huevos más y 2 jitomates.")}</span></p>
<a class="text-link" data-recipe-servings href="{route("scaler", locale)}?recipe=tomato-eggs#card-servings">{t("Choose my servings and see what to buy", "Elegir mis porciones y ver qué comprar")} <span aria-hidden="true">→</span></a>
<div class="fg-recipe-source"><button hidden class="button" type="button" data-copy-recipe="{source}">{t("Copy the recipe link", "Copiar el enlace de la receta")}</button>
<a class="text-link" data-recipe-address href="{source}">{t("Recipe link", "Enlace de la receta")}</a><noscript>{t("Use the link’s menu to copy its address.", "Usa el menú del enlace para copiar la dirección.")}</noscript><span data-copy-result role="status"></span></div>
<script type="application/ld+json">{json.dumps(schema, ensure_ascii=False)}</script></div>'''


def recipe_example(locale):
    t = lambda en, es: local(locale, en, es)
    return f'''<section class="fg-recipe-example" id="example" aria-labelledby="recipe-example-title">
<p class="fg-proof-label">{t("Example shopping list", "Lista del súper de ejemplo")}</p>
<h2 id="recipe-example-title">{t("What if you make it twice?", "¿Y si lo preparas dos veces?")}</h2>
<p>{t("You have four eggs and oregano at home. You’re out of tomatoes.", "En casa hay cuatro huevos y orégano. Ya no hay jitomates.")}</p>
<label hidden data-repeat-recipe><input type="checkbox"> {t("Make it again tomorrow for two", "Repetir mañana para dos")}</label>
<dl><div><dt>{t("Recipe total", "Total de la receta")}</dt><dd data-recipe-total>{t("4 eggs and 1 tomato", "4 huevos y 1 jitomate")}</dd></div>
<div><dt>{t("To buy", "Por comprar")}</dt><dd data-recipe-buy aria-live="polite">{t("1 tomato", "1 jitomate")}</dd></div></dl>
<noscript><p>{t("For two meals, buy four more eggs and two tomatoes.", "Para las dos comidas compra cuatro huevos más y dos jitomates.")}</p></noscript>
<p class="fg-sample-note">{t("Your saved grocery list stays as it is.", "Tu lista guardada se queda como está.")}</p></section>'''


def recipe_imports(locale):
    t = lambda en, es: local(locale, en, es)
    heading = t("Two ways to save this recipe", "Dos formas de guardar esta receta")
    methods = t(
        (("From a recipe link", "In the iPhone app, open Dinners and choose “Import and use recipes.” Pick the link option and paste the public HTTPS link from this page. Read the recipe and check for two servings and four eggs. If the app can’t read a recipe on another site, save its link in a draft and add the missing details."),
         ("From a printed card or photo", "Save the sample image below to Photos, or use your own printed or handwritten card. Open the recipe scanner in Dinners. Allow local photo use and choose the image, or allow camera access to take a photo. Compare the text with the card. If the title reads “Tomato egos,” change it to “Tomato eggs.” Check the servings, ingredients and steps before you confirm. You can type any unclear words yourself.")),
        (("Desde un enlace", "En la app para iPhone, abre Cenas y busca la opción para importar desde un enlace. Pega el enlace público de esta receta. Debe empezar con https://. Revisa que rinda dos porciones y lleve cuatro huevos. Si la app no puede leer otra receta, guarda el enlace en un borrador y agrega lo que falte."),
         ("Desde una tarjeta o una foto", "Guarda la imagen de ejemplo en Fotos o usa tu propia receta impresa o escrita a mano. Abre el escáner de recetas en Cenas. Autoriza el uso de la imagen y selecciónala, o permite el acceso a la cámara para tomar una foto. Compara el texto con el original. Corrige el título, las porciones, los ingredientes y los pasos antes de confirmar. Puedes escribir a mano las palabras que no se lean.")))
    image_link = f'<a class="text-link" href="/assets/recipe-card-{locale}.png">{t("Open the recipe card image", "Abrir la imagen de la receta")}</a>'
    cards = "".join(f"<section><h3>{title}</h3><p>{text}</p>{image_link if i == 1 else ''}</section>"
                    for i, (title, text) in enumerate(methods))
    return f'<section class="fg-imports" id="recipe-imports"><p class="fg-proof-label">{t("iPhone app preview", "Vista previa de la app para iPhone")}</p><h2>{heading}</h2><div>{cards}</div></section>'


def receipt_sorting_example(page, locale):
    t = lambda en, es: local(locale, en, es)
    columns = "".join(f'<th scope="col">{escape(col)}</th>' for col in page.columns)
    def options(count, default):
        return "".join(f'<option value="{i}"{" selected" if i == default else ""}>{i}</option>' for i in range(count + 1))

    controls = (
        f'<label>{t("Cans received", "Latas que llegaron")} <select id="receipt-cans">{options(2, 1)}</select></label>',
        f'<label>{t("Avocados already eaten", "Aguacates que ya te comiste")} <select id="receipt-eaten">{options(4, 1)}</select></label>',
        f'<label>{t("Where does the fee go?", "¿Dónde anotas el cargo?")} <select id="receipt-fee">'
        f'<option value="">{t("Choose", "Elige")}</option><option value="receipt">{t("Receipt only", "Solo en el ticket")}</option>'
        f'<option value="pantry">{t("Pantry", "En la despensa")}</option></select></label>',
    )
    outputs = (("receipt-cans", "receipt-stored"), ("receipt-eaten", "avocados-stored"), ("receipt-fee", "fee-result"))
    rows = []
    for (name, fact, pantry), control, (field_id, output) in zip(page.rows, controls, outputs):
        rows.append(f'''<tr><th scope="row">{escape(name)}</th>
<td><span data-receipt-static>{escape(fact)}</span><div hidden data-receipt-input>{control}</div></td>
<td><span class="fg-receipt-output-label">{t("For the pantry", "Para la despensa")}</span><output for="{field_id}" data-{output}>{escape(pantry)}</output></td></tr>''')
    rows.append(f'''<tr data-prepared-lunch><th scope="row">{t("Prepared lunch · 1 sandwich", "Comida preparada · 1 sándwich")}</th>
<td>{t("Eaten on the way home", "Te lo comiste de camino a casa")}</td>
<td><span class="fg-receipt-output-label">{t("For the pantry", "Para la despensa")}</span>{t("Nothing left to store", "No queda nada por guardar")}</td></tr>''')
    return f'''<section id="example" class="fg-example" aria-labelledby="case-heading" data-receipt-demo>
<div class="fg-example-intro"><p class="fg-proof-label">{t("Try it here · Example receipt", "Pruébalo aquí · Ticket de ejemplo")}</p><h2 id="case-heading">{escape(page.example_heading)}</h2>
<p>{escape(page.example_intro)}</p></div>
<div class="fg-example-ledger"><table aria-labelledby="case-heading"><thead><tr>{columns}</tr></thead><tbody>{"".join(rows)}</tbody></table>
<p class="fg-takeaway" data-receipt-static>{escape(page.takeaway)}</p>
<div hidden data-receipt-input class="fg-receipt-review"><button type="button" class="button" data-receipt-confirm>{t("Check my pantry amounts", "Revisar cuánto guardar")}</button>
<p role="status" data-receipt-message></p></div>
<p class="fg-receipt-outcome">{t("The bag fee and the sandwich stay on the receipt. Neither adds food to the pantry.", "El cargo por bolsa y el sándwich quedan en el ticket. Ninguno suma alimentos a la despensa.")}</p>
<section id="receipt-interruption" aria-labelledby="receipt-interruption-title">
<h3 id="receipt-interruption-title">{t("Need to lock your iPhone mid-receipt?", "¿Necesitas bloquear el iPhone a la mitad de la revisión?")}</h3>
<p>{t("Before locking the screen or leaving the app, tap <b>Save draft on this iPhone</b> if it appears. Leaving clears an unsaved review. If you come back and have no draft, reopen or rescan the receipt.", "Antes de bloquear la pantalla o salir de la app, toca <b>Guardar borrador en este iPhone</b> si aparece. Al salir se borra la revisión sin guardar. Si vuelves y no tienes un borrador, abre o escanea el ticket otra vez.")}</p>
<p>{t("Say you saved two cans, then corrected the amount to one. Tap <b>Update saved draft</b> to keep that correction. On the same iPhone, open <b>History → Receipts and drafts</b> to resume the last version you saved.", "Supón que guardaste dos latas en el borrador y luego corregiste la cantidad a una. Toca <b>Actualizar el borrador guardado</b> para conservar la corrección. En el mismo iPhone, abre <b>Historial → Recibos y borradores</b> para retomar la última versión que guardaste.")}</p>
</section></div>
<script type="module" src="/assets/grocery-guide-examples.mjs"></script></section>'''


def receipt_next_trip(locale):
    t = lambda en, es: local(locale, en, es)
    return f'''<section class="fg-imports" id="receipt-next-trip" aria-labelledby="receipt-next-title">
<h2 id="receipt-next-title">{t("Use the same receipt on your next trip", "Usa el mismo ticket para tu próxima compra")}</h2>
<div><section><h3>{t("One receipt line, two meals", "Un renglón para dos comidas")}</h3>
<p>{t("Say you buy three cans of beans. Your list has two cans for chili and one for soup. On iPhone, split that receipt line between the two meals. The app counts the price once.", "Supón que compras tres latas de frijoles. En tu lista anotaste dos para las enfrijoladas y una para la sopa. En el iPhone puedes repartir las latas de ese renglón entre las dos comidas. El precio se cuenta una sola vez.")}</p></section>
<section><h3>{t("Buy a favorite again", "Vuelve a comprar algo que te gustó")}</h3>
<p>{t("Open a saved receipt and pick the foods you want again. If beans are already on your list, the app shows you. It copies the names you choose. You decide how much to buy this time.", "Abre un ticket guardado y elige qué quieres volver a comprar. Si ya anotaste frijoles en tu lista, la app te avisa. Solo copia los nombres que elijas. Tú decides cuánto comprar esta vez.")}</p></section></div></section>'''


def render(key, locale):
    page = GUIDES[key][locale]
    t = lambda en, es: local(locale, en, es)
    home = route("home", locale)
    sheet = ""
    hero_visual = ""
    example = example_table(page)
    preview_label = t("iPhone app preview", "Vista previa de la app para iPhone")
    targets = {"list": "#worksheet", "pantry": "#worksheet", "receipt": "#example"}
    action = ""
    if key in targets:
        action_style = "text-link" if key in ("list", "pantry") else "button"
        action = f'<a class="{action_style}" href="{targets[key]}">{escape(page.action)} <span aria-hidden="true">↓</span></a>'
    if key == "meals":
        from weekly_menu import render as render_weekly_menu
        sheet = render_weekly_menu(locale)
        cook_id = t("black-bean-quesadillas", "enfrijoladas")
        cook_label = t("Cook black bean quesadillas", "Preparar enfrijoladas con queso fresco")
        action = f'''<nav class="wm-entry" aria-label="{t("Plan or cook", "Planear o cocinar")}"><a class="text-link" href="#ingredient-dinners">{t("Check my ingredients", "Revisar mis ingredientes")} <span aria-hidden="true">↓</span></a>
<a class="text-link" href="#wm-plan-title">{t("Edit the week", "Editar la semana")} <span aria-hidden="true">↓</span></a>
<a class="text-link" href="#{cook_id}">{cook_label} <span aria-hidden="true">↓</span></a></nav>'''
    elif key in ("list", "pantry"):
        editable = worksheet(key, locale)
        if key == "pantry":
            freezer_label = t("Count just the freezer", "Revisar solo el congelador")
            action = f'<nav class="fg-list-choices" aria-label="{t("Choose where to count", "Elige dónde hacer el inventario")}">{action}<a class="text-link" href="#freezer-sheet">{freezer_label} <span aria-hidden="true">↓</span></a></nav>'
            proof = device_figure("build14-pantry", locale,
                                  t("The iPhone pantry suggests rice bowls with corn above the food on hand.",
                                    "La despensa del iPhone propone quesadillas de huevo revuelto y muestra cuatro huevos y cuatro tortillas."),
                                  t("Open the suggested rice bowls to see which ingredients and amounts to check before dinner.",
                                    "Toca las quesadillas para revisar qué ingredientes tienes y cuánto necesitas antes de cocinar."))
            dinner_link = route("meals", locale) + "?from=pantry#ingredient-dinners"
            dinner_label = t("Find dinner with my food", "Buscar una cena con lo que tengo")
            side = f'<div class="fg-inventory-notes"><div class="fg-pantry-result"><h3>{t("What can I use for dinner?", "¿Qué puedo usar para la cena?")}</h3><p data-pantry-for-dinner aria-live="polite">{t("Set lunch aside first. The dinner finder uses the foods you counted across the kitchen that appear in the weekly menu.", "Aparta primero lo de mañana. El buscador de cenas usa los alimentos que contaste en toda la cocina y que aparecen en el menú semanal.")}</p><a class="text-link fg-pantry-dinner" href="{dinner_link}" data-week-menu="{route("meals", locale)}#weekly-menu"><span data-pantry-dinner-label>{dinner_label}</span> <span aria-hidden="true">→</span></a></div>{example}{proof}</div><script type="module" src="/assets/weekly-menu-pantry.js"></script>'
            example = ""
        else:
            side = device_figure("08-beans-partial", locale,
                                 t("Black beans on the iPhone list. Two of three cans picked and one can still needed.",
                                   "Frijoles negros en la lista del iPhone. Hay dos de tres latas en el carrito y una lata por comprar."),
                                 t("iPhone app preview. Only two cans were on the shelf. The app keeps the third can on the list for the next stop.",
                                   "Vista previa para iPhone. Solo había dos latas en el estante. La tercera queda en la lista para la siguiente tienda."))
        sheet = f'<div class="fg-tool-grid" data-trip-worksheet>{editable}{side}</div>'
        if key == "list":
            month_id = t("mexico-monthly-pantry", "despensa-mensual")
            action = f'<nav class="fg-list-choices" data-monthly-choices aria-label="{t("Choose your list", "Elige tu lista")}">{action}<a class="text-link" data-month-link href="#{month_id}">{t("Monthly pantry plan", "Despensa del mes")} <span aria-hidden="true">↓</span></a></nav>'
            sheet += monthly_pantry.render(locale)
    elif key == "recipes":
        action = f'<a class="button" href="#recipe-card">{t("Open the recipe", "Ver la receta")} <span aria-hidden="true">↓</span></a>'
        sheet = recipe_example(locale)
        hero_visual = recipe_card(locale)
        example = ""
    elif key == "receipt":
        pantry = route("pantry", locale) + "#worksheet"
        next_label = t("Count what you put away", "Anotar lo que guardé en la despensa")
        example = receipt_sorting_example(page, locale)
        sheet = f'{example}<a class="text-link fg-receipt-next" href="{pantry}">{next_label} <span aria-hidden="true">→</span></a>'
        example = ""
    if key in ("pantry", "receipt"):
        workflow_art = photo_figure(MEDIA[key][0], page.hero_alt)
    else:
        workflow_art = device_figure(MEDIA[key][1], locale, page.screen_alt, page.screen_caption)
    steps = "".join(f'<li><h3>{escape(title)}</h3><p>{escape(body)}</p></li>' for title, body in page.steps)
    answers = "".join(f'<details><summary>{escape(question)}</summary><p>{escape(answer)}</p></details>' for question, answer in page.followup)
    def related_link(dest):
        href = route(dest, locale)
        name = local(locale, *LINK_LABELS[dest])
        if key == "pantry" and dest == "meals":
            href += "?from=pantry#ingredient-dinners"
        if key == "recipes" and dest == "meals":
            href += "#ingredient-dinners"
            name = t("Find dinner ideas with ingredients you have", "Buscar recetas con lo que tengo en casa")
        if key == "meals" and dest == "scaler":
            name = t("Scale a recipe and set lunch aside", "Ajustar una receta y apartar la comida de mañana")
        if key == "meals" and dest == "household":
            href += "#saved-week"
            name = t("See what stays on the list when two dinners change", "Ve qué queda en la lista si cancelas dos cenas")
        return f'<a class="fg-related-link" href="{href}">{name}<span aria-hidden="true">→</span></a>'

    next_heading = local(locale, *{
        "list": ("Plan the cost of this trip", "Calcula cuánto vas a gastar"),
        "pantry": ("Use what you have at home", "Cocina con lo que tienes"),
        "meals": ("Adjust your week", "Ajusta tu menú"),
        "recipes": ("Plan another dinner", "Planea otra cena"),
        "receipt": ("Plan the next shop", "Prepara tu próxima compra"),
    }[key])
    related = "".join(related_link(dest) for dest in RELATED[key] if not (key == "recipes" and dest == "scaler") and not (key == "receipt" and dest == "pantry"))
    help_link = ""
    if key == "receipt":
        lang = t("en", "es")
        help_link = f'''<details id="receipt-missing-delivery"><summary>{t("What if the receipt says two cans and only one arrived?", "¿El ticket dice dos latas y solo llegó una?")}</summary>
<p>{t("Keep the two cans on the receipt. Record one can received and one to put away if you can use it.", "Conserva las dos latas en el ticket. Anota que llegó una y, si está en buen estado, guarda una en la despensa.")}</p>
<a class="text-link" href="{route('pickup', locale)}#meal-count">{t("See what dinner still needs", "Revisa qué falta para la cena")} →</a></details>
<details id="receipt-photo-help" data-language-detail><summary>{t("What if the receipt photo is unreadable?", "¿Qué hago si no se alcanza a leer la foto del ticket?")}</summary>
<p>{t("Open Pantry, choose Add a receipt, then type or paste the lines you can verify. Check each amount against the bag before saving.", "En la app, los tickets se llaman recibos. Abre Despensa, elige Añadir un recibo y escribe o pega los renglones que sí puedas comprobar. Revisa cada cantidad con la compra enfrente antes de guardar.")}</p>
<a class="text-link" href="https://help.roominthecart.com/support?lang={lang}#receipt-photo-{lang}">{t("Get help with a receipt photo", "Ayuda para leer la foto del ticket")}</a></details>
<a class="text-link" href="https://help.roominthecart.com/support?lang={lang}#receipt-draft-{lang}">
{t("Get help with a receipt draft", "Consultar la ayuda para borradores de tickets")}</a>'''

    if key == "receipt":
        opening = stories.intro(locale, key,
            t("What actually came home in the grocery bags?", "¿Qué llegó a casa en las bolsas del súper?"),
            escape(page.intro), action, receipt_figure(page, locale))
    else:
        opening = stories.tool_intro(locale, " ".join(page.headline), page.intro, action,
            css_class="fg-hero" + (" fg-compact" if key != "recipes" else ""), visual=hero_visual)
    return f'''<article class="fg fg-{key}"><div class="wrap">
<nav class="fg-breadcrumb" aria-label="{t("Breadcrumb", "Ruta de navegación")}"><a href="{route("features", locale)}">{t("Field guides", "Guías")}</a>
<span aria-hidden="true">/</span><span aria-current="page">{escape(page.topic)}</span></nav>
{opening}
{sheet}{example}{recipe_imports(locale) if key == "recipes" else ""}
<section class="fg-workflow" aria-labelledby="workflow-title"><div class="fg-workflow-copy">
<p class="fg-proof-label">{preview_label}</p><h2 id="workflow-title">{escape(page.steps_heading)}</h2><ol>{steps}</ol></div>
{workflow_art}</section>
{example_card("smaller-dinner", locale) if key == "meals" else example_card("receipt-again", locale) if key == "receipt" else ""}{receipt_next_trip(locale) if key == "receipt" else ""}
<section class="fg-faq" aria-labelledby="followup-title"><h2 id="followup-title">{t("Common questions", "Dudas frecuentes")}</h2>
<div>{answers}{help_link}</div></section>
<nav class="fg-related" aria-labelledby="more-guides"><h2 id="more-guides">{next_heading}</h2>{related}</nav>
</div></article>{'<script type="module" src="/assets/field-guide-tools.js"></script>' if key in ("list", "pantry", "recipes") else ""}'''
