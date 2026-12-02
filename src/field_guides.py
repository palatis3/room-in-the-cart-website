"""Product pages and printable kitchen worksheets for the two marketing locales."""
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
    headline: str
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
            "Grocery checklist by aisle to edit and print",
            "Edit an aisle-by-aisle grocery checklist, mark what you already have and print the list for your trip. See how to keep partial quantities on iPhone.",
            "Grocery list", "Make and print your grocery list",
            "Start with the aisle list below. Change the groceries and quantities for this trip, then mark the things you already have.",
            "Use the aisle checklist",
            "The iPhone shopping list includes eggs and avocados, with a field to enter another grocery.",
            "Two stores. One can left to buy.",
            "You need beans, tortillas and limes for dinner. Here’s the list after the first stop.",
            ("On the list", "In the basket", "Still to buy"),
            (("3 cans of beans", "2 cans", "1 can"), ("1 pack of tortillas", "1 pack", "None"), ("2 limes", "None", "2 limes")),
            "At the second store, look for one can of beans and two limes. A missing price can wait. You can still record what you picked up.",
            "Keep the list accurate in the aisle",
            (("Start with a short list", "Add the groceries and amounts for this trip in Shop. You can make your first private list without creating an account."),
             ("Mark a partial pick", "Open the item’s details when you find only some of what you need. Enter two cans picked. Use the checkmark for the whole amount, or Undo to correct a tap."),
             ("Carry the rest to the next stop", "Choose the next store to review the outstanding items. If someone else is stopping, preview a message with just the groceries you still need. Update your list when they arrive.")),
            "The Shop in store view shows eggs, avocados, plain yogurt and tomatoes still to pick.",
            "In the store, open an item’s details for a partial quantity. Next store carries outstanding items forward.",
            (("Can I start with a list from a message?", "Copy the grocery lines and paste them into the list review. When “2 apples” appears twice, decide whether you meant two or four before saving."),
             ("Will the list show what I spent?", "Priced items contribute to the subtotal. Items without a price stay visible so you can see how much of the trip you’ve accounted for."))),
        "es-MX": Guide(
            "Lista de compras por pasillo para editar e imprimir",
            "Edita e imprime tu lista por pasillos. Calcula una despensa básica para un mes con el número de personas, los días y el consumo de tu casa.",
            "Lista de compras", "Haz e imprime tu lista de compras",
            "Personaliza una lista básica para el súper. Cambia los productos y las cantidades de esta compra y marca lo que ya tienes en casa.",
            "Usar la lista por pasillos",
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
            "Pantry inventory for your kitchen",
            "Start a pantry inventory with one shelf. Count what you can, mark approximate amounts and print a worksheet for your cupboard, fridge or freezer.",
            "Pantry inventory", "What’s in your pantry, fridge and freezer?",
            "Start with one shelf. Record what’s there, how much is left and what you’ve set aside for another meal.",
            "Use the pantry worksheet", "A paper bag of rolled oats sits near a scoop and breakfast fruit.",
            "What’s left after breakfast?",
            "Match the record to what you actually saw when you put the food away.",
            ("Food", "What you know", "What to record"),
            (("Eggs", "Used 2 of 6", "4 eggs left"), ("Rolled oats", "The bag looks half full", "About half a bag"), ("Rice", "Used some without measuring", "Used today · amount unknown")),
            "If tomorrow’s recipe needs a cup of oats, measure it before you count on it. Half a bag can mean very different amounts.",
            "Build a pantry list you can keep up with",
            (("Choose a small place to start", "Pick one cupboard shelf, fridge drawer or freezer bin. Record the food, its location and as much of the quantity as you know."),
             ("Update the food you used", "After cooking, open the item in Pantry. Enter the amount used, choose a rough amount left, or record one use. Review the change before confirming it."),
             ("Keep a lunch portion separate", "When food is set aside, label the amount and who or what it is for. The next time you plan dinner, count only what’s available.")),
            "Food at home in the iPhone app lists black beans, limes and tortillas in the cupboard.",
            "The location filter helps you check one shelf at a time. Add food manually or review a receipt as you unpack.",
            (("Can I start with a barcode?", "Scan a package, then check its name, size and quantity. You can also add an item by hand if a barcode is missing or unfamiliar."),
             ("What should I enter for the package date?", "Record the wording and date printed on the package. If the date is unclear, save the wording and check it later. Keep any personal reminder separate from the package date."))),
        "es-MX": Guide(
            "Inventario de despensa para tu cocina",
            "Empieza el inventario de tu despensa con una repisa. Anota cantidades exactas o aproximadas e imprime una hoja para la alacena, el refri o el congelador.",
            "Inventario de despensa", "¿Qué tienes en la despensa, el refri y el congelador?",
            "Empieza con una repisa. Anota qué tienes, cuánto queda y qué apartaste para otra comida.",
            "Usar la hoja de despensa", "Una bolsa de avena junto a una cuchara para servir y fruta.",
            "¿Qué quedó después del desayuno?",
            "Anota lo que pudiste comprobar al guardar cada alimento.",
            ("Alimento", "Lo que sabes", "Qué anotar"),
            (("Huevos", "Usaste 2 de 6", "Quedan 4"), ("Avena", "La bolsa se ve a la mitad", "Queda media bolsa, aproximadamente"), ("Arroz", "Usaste un poco sin medir", "Se usó hoy · cantidad desconocida")),
            "Si mañana necesitas una taza de avena, mídela antes de contar con ella. Media bolsa puede representar cantidades muy distintas.",
            "Lleva un inventario fácil de actualizar",
            (("Elige un espacio pequeño", "Empieza con una repisa de la alacena, un cajón del refri o una sección del congelador. Anota el alimento, el lugar y la cantidad que conozcas."),
             ("Actualiza lo que usaste", "Después de cocinar, abre el alimento en Despensa. Indica cuánto usaste, calcula cuánto queda o registra un uso. Revisa el cambio antes de confirmarlo."),
             ("Aparta lo de mañana", "Si guardas comida para alguien o para otro día, anota cuánto apartaste y para qué. Al planear la cena, cuenta solo lo que está disponible.")),
            "La pantalla Comida en casa muestra frijoles negros, limones y tortillas en la alacena.",
            "El filtro por lugar te ayuda a revisar una repisa a la vez. Puedes añadir alimentos a mano o revisar un ticket mientras guardas la compra.",
            (("¿Puedo empezar con el código de barras?", "Escanea el paquete y revisa el nombre del producto, su tamaño y la cantidad. También puedes agregarlo a mano si falta el código o la app no lo reconoce."),
             ("¿Qué fecha anoto?", "Copia la fecha y las palabras que aparecen en el envase. Si la fecha no se entiende, guarda el texto y revísalo después. Anota por separado el día que elijas como recordatorio."))),
    },
    "meals": {
        "en-US": Guide(
            "Weekly dinner menu and grocery list",
            "Plan seven dinners with one grocery list, from black bean quesadillas to tomato and white bean pasta. Change servings and set food aside for lunch.",
            "Meal planner", "Plan a week of dinners with one grocery list",
            "Black bean quesadillas on Tuesday, tomato and white bean pasta on Wednesday. Choose dinners for the rest of the week, change the servings and take one list to the store.",
            "See the taco-night plan", "The Dinners screen shows manual dinner entry, a recipe match and a weekly meal plan.",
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
            "Menú semanal con lista de compras",
            "Organiza la comida para toda la semana con siete cenas y una lista del súper. Cambia las porciones de las enfrijoladas o las tostadas de tinga y revisa qué comprar.",
            "Plan de comidas", "Arma tu menú semanal con una lista de compras",
            "Organiza la comida para toda la semana. El lunes hay enfrijoladas y el miércoles, tostadas de tinga. Cambia los platillos o las porciones y lleva una sola lista al súper.",
            "Ver el plan para los tacos", "La pantalla Cenas permite agregar una cena, comparar recetas con la despensa y abrir el plan semanal.",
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
            "Save a recipe, scan a card and make a grocery list",
            "Try a recipe link or review a photo of a recipe card on iPhone. Save the complete recipe and put just the missing ingredients on your grocery list.",
            "Recipes", "Turn a saved recipe into a grocery list",
            "Start with tomato eggs for two. Save all three ingredients in the recipe, then send just the tomato to your grocery list.",
            "See which ingredients to buy", "Corn tortillas beside black beans, cilantro and a cut lime.",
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
            "Guarda recetas desde un enlace o una foto",
            "Usa un enlace o revisa la foto de una receta en iPhone. Guarda los ingredientes y los pasos, y elige qué falta para tu lista de compras.",
            "Recetas", "Convierte una receta guardada en tu lista de compras",
            "Prepara huevos con jitomate para dos. Guarda los tres ingredientes en la receta y agrega solo el jitomate a la lista del súper.",
            "Ver qué ingredientes faltan", "Tortillas de maíz junto a frijoles negros, cilantro y medio limón.",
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
            "Update your pantry from a grocery receipt",
            "Compare the receipt with what came home. Correct the quantity, skip fees and store only the food you can actually use.",
            "Receipt to pantry", "Update your pantry from a grocery receipt",
            "The receipt lists two cans of black beans. You unpack one. Here’s how to keep the printed quantity and add the one can you received to your pantry.",
            "Check a sample receipt", "A strip of receipt paper beside fresh tomatoes and a paper grocery bag.",
            "Three receipt lines, three decisions",
            "Read each line while unpacking. A food you bought, what arrived and what you can use may be different amounts.",
            ("Receipt line", "In the kitchen", "Save to pantry"),
            (("Black beans · 2 cans", "1 can arrived", "1 can"), ("Avocados · 4", "4 arrived · 1 already eaten", "3 avocados"), ("Bag fee", "A shopping charge", "Skip")),
            "Keep the printed line in the receipt record. Review the amount you received and the amount still usable before adding food to the pantry.",
            "Unpack and review one line at a time",
            (("Choose the receipt", "Take a photo or select a screenshot or supported receipt file. You can also type or paste the item lines. Check the store and purchase date."),
             ("Compare it with the bags", "Match abbreviated lines to the food you recognize. Adjust the received and usable amounts. Skip deposits and fees, and leave any uncertain item for later."),
             ("Preview the pantry changes", "Choose where each food will go and check the preview before confirming. If a price per pound is the only price printed, leave the paid line total open until you can verify it.")),
            "iPhone receipt review for black bean cans. Printed quantity 2 units, amount actually received 1, amount usable 1.",
            "The receipt lists 2 cans of black beans. Enter 1 for the amount actually received and 1 for the amount usable. Confirming adds 1 can to the cupboard.",
            (("What if I missed one item?", "Reopen the receipt and review the missing line. Check possible duplicate matches before saving again, especially when you use a different photo."),
             ("What if dinner now needs more food?", "Check the remaining quantity and any portions already set aside. Add the missing food to your list or choose a dinner that fits what actually arrived."))),
        "es-MX": Guide(
            "Actualiza tu despensa con el ticket del súper",
            "Compara el ticket de compra con lo que llegó en las bolsas. Corrige la cantidad, omite los cargos y guarda los alimentos que puedes usar.",
            "Del ticket a la despensa", "Actualiza tu despensa con el ticket del súper",
            "El ticket marca dos latas de frijoles negros, pero en la bolsa solo viene una. Conserva la cantidad impresa y agrega a la despensa la lata que sí recibiste.",
            "Revisar un ticket de ejemplo", "Una tira de papel de ticket junto a jitomates y una bolsa de papel.",
            "Tres renglones del ticket, tres decisiones",
            "Lee cada renglón mientras guardas la compra. Lo que pagaste, lo que llegó y lo que aún puedes usar pueden ser cantidades distintas.",
            ("En el ticket", "En la cocina", "Para la despensa"),
            (("Frijoles negros · 2 latas", "Llegó 1 lata", "1 lata"), ("Aguacates · 4", "Llegaron 4 · ya te comiste 1", "3 aguacates"), ("Cargo por bolsa", "Un cargo de la tienda", "Omitir")),
            "Conserva el renglón tal como aparece en el ticket. Revisa cuánto recibiste y cuánto queda antes de agregar alimentos a la despensa.",
            "Revisa la compra mientras la guardas",
            (("Elige el ticket", "Toma una foto o selecciona una captura de pantalla o un archivo compatible. También puedes escribir o pegar los renglones. Revisa la tienda y la fecha de compra."),
             ("Compara el ticket con las bolsas", "Relaciona las abreviaturas con los alimentos que reconozcas. Ajusta cuánto llegó y cuánto se puede usar. Omite los depósitos y cargos, y deja pendientes los productos que necesites revisar."),
             ("Revisa antes de guardar", "Elige dónde guardar cada alimento y revisa los cambios antes de confirmar. Si solo aparece un precio por kilo, deja pendiente el total pagado por ese producto hasta comprobarlo.")),
            "Detalle del ticket en el iPhone para latas de frijoles negros. Cantidad impresa 2 unidades, cantidad recibida 1 y cantidad utilizable 1.",
            "El ticket marca 2 latas de frijoles negros. Escribe 1 en «Cantidad recibida» y 1 en «Cantidad utilizable». Al confirmar, se agrega 1 lata a la alacena.",
            (("¿Qué hago si me faltó un producto?", "Vuelve a abrir el ticket y revisa el renglón que falta. Comprueba las posibles coincidencias antes de guardar otra vez, sobre todo si usas otra foto."),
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
    "list": ("shared", "shopping", "pantry", "estimate"),
    "pantry": ("food", "meals", "receipt"),
    "meals": ("batch", "household", "scaler", "recipes", "calculator"),
    "recipes": ("library", "scaler", "list", "meals"),
    "receipt": ("food", "pickup", "pantry", "estimate"),
}

LINK_LABELS = {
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
    src = f"/assets/screens/{locale}/{stem}.webp"
    loading = 'fetchpriority="high"' if eager else 'loading="lazy"'
    zoom = "Ampliar la captura" if locale == "es-MX" else "Enlarge screenshot"
    return f'''<a class="fg-screen-link" data-zoom href="{src}" aria-label="{zoom}. {escape(alt)}">
<img {screen_sources(locale, stem, "(max-width: 750px) 14rem, 15rem")} width="1206" height="2622" {loading} decoding="async" alt="{escape(alt)}">
<span class="fg-expand" aria-hidden="true">⤢</span></a>'''


def device_figure(stem, locale, alt, caption, *, eager=False):
    return f'''<figure class="fg-device"><div class="fg-device-stage">{screen_link(stem, locale, alt, eager)}</div>
<figcaption>{escape(caption)}</figcaption></figure>'''


def receipt_figure(page, locale):
    source = f"/assets/screens/{locale}/receipt-line-review"
    label = local(locale, "View the full iPhone screen", "Ver la pantalla completa del iPhone")
    return f'''<figure class="fg-device fg-receipt-proof">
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
            "Aisle-by-aisle grocery checklist", ("Have it", "Grocery", "Quantity", "Aisle"),
            (("Limes", "2", "Produce"), ("Tomatoes", "2", "Produce"), ("Black beans", "3 cans", "Canned food"),
             ("Rice", "1 bag", "Grains"), ("Rolled oats", "1 box", "Cereal"), ("Tortillas", "1 pack", "Bakery"),
             ("Eggs", "6", "Dairy & eggs"), ("Plain yogurt", "1 tub", "Dairy & eggs"), ("", "", ""))),
        "es-MX": (
            "Lista para una despensa básica", ("Ya tengo", "Producto", "Cantidad", "Pasillo"),
            (("Limones", "3", "Frutas y verduras"), ("Jitomates", "2", "Frutas y verduras"), ("Frijoles negros", "3 latas", "Abarrotes"),
             ("Arroz", "1 bolsa", "Abarrotes"), ("Avena", "1 bolsa", "Cereales"), ("Tortillas", "½ kilo", "Tortillería"),
             ("Huevo", "6 piezas", "Huevo y lácteos"), ("Leche", "1 litro", "Lácteos"), ("", "", ""))),
    },
    "pantry": {
        "en-US": (
            "Pantry inventory worksheet", ("Food", "Amount left", "Location", "Set aside"),
            (("Black beans", "2 cans", "Cupboard", ""), ("Tortillas", "8", "Cupboard", "2 for lunch"),
             ("Rolled oats", "About half a bag", "Cupboard", ""), ("Eggs", "", "Fridge", ""),
             ("Frozen peas", "", "Freezer", ""), ("", "", "", ""))),
        "es-MX": (
            "Hoja de inventario de despensa", ("Alimento", "Cuánto queda", "Lugar", "Apartado"),
            (("Frijoles negros", "2 latas", "Alacena", ""), ("Tortillas", "8", "Alacena", "2 para mañana"),
             ("Avena", "Media bolsa aprox.", "Alacena", ""), ("Huevos", "", "Refri", ""),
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
    print_label = t("Print checklist", "Imprimir lista") if key == "list" else t("Print inventory", "Imprimir inventario")
    add_label = t("Add a grocery", "Agregar un producto") if key == "list" else t("Add a food", "Agregar un alimento")
    reset_label = t("Use example checklist", "Usar lista de ejemplo") if key == "list" else t("Reset worksheet", "Restablecer hoja")
    estimate_link = (f'<a hidden class="text-link" data-sheet-estimate href="{route("estimate", locale)}">'
                     + t("Estimate this shopping list", "Calcular el costo de esta lista") + "</a>") if key == "list" else ""
    store_tools = ""
    if key == "list":
        store_tools = f'''<div class="fg-view-switch" data-list-views role="group" aria-label="{t("Checklist view", "Vista de la lista")}" hidden>
<button type="button" data-list-view="edit" aria-pressed="true">{t("Edit list", "Editar lista")}</button>
<button type="button" data-list-view="store" aria-pressed="false">{t("Store mode", "En la tienda")}</button></div>
<section id="store-mode" class="fg-store" aria-label="{t("Groceries by aisle", "Productos por pasillo")}" hidden>
<p class="fg-store-instruction">{t("Check each grocery as it goes into your cart. The estimate includes everything you still need to buy.", "Marca cada producto cuando lo pongas en el carrito. El cálculo incluye todo lo que necesitas comprar.")}</p>
<div class="fg-store-summary"><p role="status" data-store-progress></p>
<button type="button" data-store-undo disabled>{t("Undo last pick", "Deshacer último cambio")}</button></div>
<div data-store-groups></div></section>'''
    return f'''<section class="fg-worksheet" id="worksheet" data-kind="{key}" data-estimate-url="{route('estimate', locale)}" aria-labelledby="worksheet-title">
<div class="fg-sheet-head"><h2 id="worksheet-title">{heading}</h2>
<button class="fg-print-button" type="button" data-print-guide>{print_label}</button></div>
<div class="fg-print-actions fg-draft-note"><span data-sheet-status role="status"></span></div>
{store_tools}
<table aria-labelledby="worksheet-title"><thead><tr>{columns}</tr></thead><tbody>{rows}</tbody></table>
<template data-sheet-template><table><tbody>{empty}</tbody></table></template><div class="fg-print-actions">
<button hidden class="fg-add-row" type="button" data-add-line>+ {add_label}</button>
{estimate_link}
<button hidden class="fg-add-row" type="button" data-reset-sheet>{reset_label}</button>
</div>
<noscript><p>{t("Use your browser’s Print command for a paper copy.", "Usa la opción Imprimir de tu navegador para obtener una copia.")}</p></noscript>
</section>'''


RECIPE = {
    "en-US": ("Tomato eggs", "2 servings", ("4 eggs", "1 tomato", "Oregano to taste"),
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
    return f'''<div class="fg-recipe-card" id="recipe-card"><h2>{name}</h2><p class="fg-yield">{t("Serves 2", "Rinde 2 porciones")}</p>
<figure class="fg-serving"><img class="fg-finished-dish" src="{image}" srcset="/assets/tomato-eggs-560.webp 560w, {image} 1280w" sizes="(max-width: 48rem) 92vw, 34rem" width="1280" height="853" alt="{t("Scrambled eggs with pieces of tomato and oregano.", "Huevos revueltos con trocitos de jitomate y orégano.")}"><figcaption>{t("Serving illustration · Tomato eggs for two", "Sugerencia de presentación · Huevo con jitomate para dos")}</figcaption></figure>
<h3>{t("Ingredients", "Ingredientes")}</h3><ul>{items}</ul>
<h3>{t("Method", "Preparación")}</h3><ol>{steps}</ol>
<div class="fg-recipe-source"><a href="{source}#recipe-card">{t("Recipe link", "Enlace de la receta")}</a>
<button hidden type="button" data-copy-recipe="{source}">{t("Copy link", "Copiar enlace")}</button>
<span data-copy-result role="status"></span></div>
<script type="application/ld+json">{json.dumps(schema, ensure_ascii=False)}</script></div>'''


def recipe_imports(locale):
    t = lambda en, es: local(locale, en, es)
    heading = t("Two ways to save this recipe", "Dos formas de guardar esta receta")
    methods = t(
        (("From a recipe link", "Copy the recipe link above. On iPhone, open Dinners, then Import and use recipes. Choose the link import, paste the public HTTPS address and read the recipe. Check that it serves two and uses four eggs. If another website has no readable recipe data, keep the link as a partial draft and fill in the missing fields."),
         ("From a printed card or photo", "Save the sample image below to Photos, or use your own printed or handwritten card. Open the recipe scanner in Dinners. Allow local photo use and choose the image, or allow camera access to take a photo. Compare the text with the card. If the title reads “Tomato egos,” change it to “Tomato eggs.” Check the servings, ingredients and steps before you confirm. You can type any unclear words yourself.")),
        (("Desde un enlace", "Copia el enlace de la receta de arriba. En el iPhone, abre Cenas y luego las herramientas para importar recetas. Elige la opción de enlace, pega la dirección HTTPS pública y lee la receta. Revisa que rinda dos porciones y lleve cuatro huevos. Si otra página no ofrece datos de receta legibles, conserva el enlace como borrador y completa lo que falte."),
         ("Desde una tarjeta o una foto", "Guarda la imagen de ejemplo en Fotos o usa tu propia receta impresa o escrita a mano. Abre el escáner de recetas en Cenas. Autoriza el uso de la imagen y selecciónala, o permite el acceso a la cámara para tomar una foto. Compara el texto con el original. Corrige el título, las porciones, los ingredientes y los pasos antes de confirmar. Puedes escribir a mano las palabras que no se lean.")))
    image_link = f'<a class="text-link" href="/assets/recipe-card-{locale}.png">{t("Open the recipe card image", "Abrir la imagen de la receta")}</a>'
    cards = "".join(f"<section><h3>{title}</h3><p>{text}</p>{image_link if i == 1 else ''}</section>"
                    for i, (title, text) in enumerate(methods))
    return f'<section class="fg-imports" id="recipe-imports"><h2>{heading}</h2><div>{cards}</div></section>'


def render(key, locale):
    page = GUIDES[key][locale]
    t = lambda en, es: local(locale, en, es)
    home = route("home", locale)
    compact = key in ("list", "pantry", "meals")
    sheet = ""
    hero_visual = ""
    if key == "meals":
        from weekly_menu import render as render_weekly_menu
        sheet = render_weekly_menu(locale)
    elif key in ("list", "pantry"):
        if key == "pantry":
            proof = device_figure("01-pantry", locale, page.screen_alt,
                                  t("This private pantry in the iPhone app contains black beans, limes and eight tortillas.",
                                    "En esta despensa privada del iPhone aparecen frijoles negros, limones y ocho tortillas."))
        else:
            proof = device_figure("08-beans-partial", locale,
                                  t("Black beans on the iPhone list. Two of three cans picked and one can still needed.",
                                    "Frijoles negros en la lista del iPhone. Hay dos de tres latas en el carrito y una lata por comprar."),
                                  t("Only two cans were on the shelf. The iPhone list keeps the third can open for the next stop.",
                                    "Solo había dos latas en el estante. En la lista del iPhone queda una lata pendiente para la siguiente tienda."))
        editable = worksheet(key, locale)
        if key == "pantry":
            dinner_link = route("meals", locale) + "#ingredient-dinners"
            dinner_label = t("Choose three ingredients you have and find a dinner", "Elige tres ingredientes que tengas y busca qué cenar")
            editable = f'<div class="fg-sheet-column">{editable}<a class="text-link fg-pantry-dinner" href="{dinner_link}">{dinner_label} <span aria-hidden="true">→</span></a></div>'
        sheet = f'<div class="fg-tool-grid">{editable}{proof}</div>'
        if key == "list" and locale == "es-MX":
            sheet += monthly_pantry.render()
    elif key == "recipes":
        hero_visual = recipe_card(locale)
    elif key == "receipt":
        hero_visual = receipt_figure(page, locale)
    action_target = "#recipe-imports" if key == "recipes" else "#example"
    action_text = t("Try importing the recipe", "Probar cómo importar la receta") if key == "recipes" else page.action
    action = "" if compact else f'<a class="button" href="{action_target}">{escape(action_text)} <span aria-hidden="true">↓</span></a>'
    if key in ("pantry", "receipt"):
        workflow_art = photo_figure(MEDIA[key][0], page.hero_alt)
    else:
        workflow_art = device_figure(MEDIA[key][1], locale, page.screen_alt, page.screen_caption)
    steps = "".join(f'<li><h3>{escape(title)}</h3><p>{escape(body)}</p></li>' for title, body in page.steps)
    answers = "".join(f'<details><summary>{escape(question)}</summary><p>{escape(answer)}</p></details>' for question, answer in page.followup)
    def related_link(dest):
        href = route(dest, locale)
        name = local(locale, *LINK_LABELS[dest])
        if key == "meals" and dest == "household":
            href += "#saved-week"
            name = t("See what stays on the list when two dinners change", "Ve qué queda en la lista si cancelas dos cenas")
        return f'<a class="fg-related-link" href="{href}">{name}<span aria-hidden="true">→</span></a>'

    related = "".join(related_link(dest) for dest in RELATED[key])
    help_link = ""
    if key == "receipt":
        lang = t("en", "es")
        help_link = f'''<a class="text-link" href="https://help.roominthecart.com/support?lang={lang}#receipt-draft-{lang}">
{t("Get help with a receipt draft", "Consultar la ayuda para borradores de tickets")}</a>'''
    return f'''<article class="fg fg-{key}"><div class="wrap">
<nav class="fg-breadcrumb" aria-label="{t("Breadcrumb", "Ruta de navegación")}"><a href="{home}#guides">{t("Field guides", "Guías")}</a>
<span aria-hidden="true">/</span><span aria-current="page">{escape(page.topic)}</span></nav>
<header class="fg-hero{' fg-compact' if compact else ''}"><div class="fg-hero-copy"><h1>{escape(page.headline)}</h1>
<p>{escape(page.intro)}</p>{'<a class="text-link fg-month-jump" href="#despensa-mensual">Calcular la despensa de un mes ↓</a>' if key == "list" and locale == "es-MX" else ""}{action}</div>{hero_visual}</header>
{sheet}{recipe_imports(locale) if key == "recipes" else ""}
{example_table(page)}
<section class="fg-workflow" aria-labelledby="workflow-title"><div class="fg-workflow-copy">
<h2 id="workflow-title">{escape(page.steps_heading)}</h2><ol>{steps}</ol></div>
{workflow_art}</section>
<section class="fg-faq" aria-labelledby="followup-title"><h2 id="followup-title">{t("Common questions", "Dudas frecuentes")}</h2>
<div>{answers}{help_link}</div></section>
<nav class="fg-related" aria-labelledby="more-guides"><h2 id="more-guides">{t("More kitchen guides", "Más guías para tu cocina")}</h2>{related}</nav>
</div></article>{'<script type="module" src="/assets/field-guide-tools.js"></script>' if key in ("list", "pantry", "recipes") else ""}'''
