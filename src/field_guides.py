"""Product pages and printable kitchen worksheets for the two marketing locales."""
import kitchen_stories as stories
from shopper_examples import example as example_card
from dataclasses import dataclass
from html import escape
import json

from responsive_media import screen_sources
import monthly_pantry
from routes import help_url, local, route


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
            "Free printable grocery list by aisle",
            "Make a free grocery list by aisle. Check off what you find, copy or print only what’s left, then estimate your bill with your own store prices.",
            "Grocery list", ("My grocery list", ""),
            "Add groceries by aisle. Check them off as you shop.",
            "Open my list",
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
            (("Can I start with a list from a message?", "On iPhone, paste the groceries into the list review. When “2 apples” appears twice, decide whether you meant two or four before saving."),
             ("Can I print only what I still need?", "Yes. Check off what you have, then choose Print what’s left. If you found two of three cans, the paper list shows one can. Choose Print all for the full list."),
             ("Will the list show what I spent?", "Choose Estimate cost and enter a price for each item. The estimate includes what’s already in your cart. It flags missing prices and leaves out items you have at home."))),
        "es-MX": Guide(
            "Lista de compras por pasillo para editar e imprimir",
            "Haz tu lista de compras por pasillo. Marca lo que ya llevas, copia o imprime solo lo que te falta y calcula el gasto con los precios de tu tienda.",
            "Lista de compras", ("Mi lista del súper", ""),
            "Organiza tu lista de compras por pasillo y marca lo que llevas.",
            "Abrir mi lista",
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
            (("¿Me sirve una lista que me mandaron por mensaje?", "En el iPhone, pega los productos en la lista para revisarlos. Si aparece «2 manzanas» dos veces, decide si quieres dos o cuatro antes de guardar."),
             ("¿Cómo imprimo mi lista del mandado?", "Marca lo que ya llevas y elige Imprimir pendientes. Si encontraste dos de tres latas, en el papel verás una. Para llevar la lista completa, elige Imprimir todo."),
             ("¿Puedo hacer una lista de compras con precios?", "Elige Calcular gasto y anota el precio de cada producto. El cálculo incluye lo que llevas en el carrito. Te avisa si falta un precio y deja fuera lo que ya tienes en casa."))),
    },
    "pantry": {
        "en-US": Guide(
            "Printable pantry and freezer inventory",
            "Make a pantry or freezer inventory sheet. Choose a shelf or drawer, record food and portions set aside, then print that location or the whole kitchen.",
            "Pantry inventory", ("What’s in my", "pantry?"),
            "Count one shelf. Under Amount left, include the food you’ve saved for later. Put that part under Set aside.",
            "Edit my pantry inventory", "Rolled oats spill from one of two paper bags beside a scoop of flour.",
            "What’s left after breakfast?",
            "Use a count when you know it. If you only know about how much is left, write that instead.",
            ("Food", "What you know", "What to record"),
            (("Eggs", "Used 2 of 6", "4 eggs left"), ("Rolled oats", "The bag looks half full", "About half a bag"), ("Rice", "Used some without measuring", "Used today · amount unknown")),
            "If tomorrow’s recipe needs a cup of oats, measure it before you count on it. Half a bag can mean very different amounts.",
            "Build a pantry list you can keep up with",
            (("Choose a small place to start", "Pick one cupboard shelf, fridge drawer or freezer bin. Record the food, its location and as much of the quantity as you know."),
             ("Update the food you used", "After cooking, open the item in Pantry. Enter the amount used, choose a rough amount left, or record one use. Review the change before confirming it."),
             ("Keep a lunch portion separate", "Write down what you set aside and who it’s for. For example, if you set aside two of your eight tortillas, six are left for dinner.")),
            "Food at home in the iPhone app lists black beans, limes and tortillas in the cupboard.",
            "The location filter helps you check one shelf at a time. Add food manually or review a receipt as you unpack.",
            (("Can I print just my freezer inventory?", "Choose Freezer under Where are you counting? Select Print this location. You can start with a blank sheet or fill in rows first. Untouched examples stay off the printout. Choose All locations to see the whole kitchen again."),
             ("Can I start with a barcode?", "In the iPhone app, scan the package and check the name, size and quantity. You can also add the food by hand. On this worksheet, type the name and amount in a row."),
             ("What should I enter for the package date?", "Record the wording and date printed on the package. If the date is unclear, save the wording and check it later. Keep any personal reminder separate from the package date."))),
        "es-MX": Guide(
            "Inventario de despensa y congelador para imprimir",
            "Haz un inventario de la alacena, el refri o el congelador. Anota cuánto queda y qué apartaste. Imprime un solo lugar o la lista completa.",
            "Inventario de despensa", ("¿Qué tengo en", "la alacena?"),
            "Cuenta lo que hay en una repisa. En «Cuánto queda», incluye lo que guardaste para después. Anota esa parte en «Apartado».",
            "Empezar mi inventario", "Dos bolsas de papel con avena y una cuchara con harina.",
            "¿Qué quedó después del desayuno?",
            "Anota la cantidad si la sabes. Si solo sabes más o menos cuánto queda, escribe eso.",
            ("Alimento", "Lo que sabes", "Qué anotar"),
            (("Huevos", "Usaste 2 de 6", "Quedan 4"), ("Avena", "La bolsa se ve a la mitad", "Queda más o menos media bolsa"), ("Arroz", "Usaste un poco sin medir", "Se usó hoy · cantidad desconocida")),
            "Si mañana necesitas una taza de avena, mídela antes de contar con ella. Media bolsa puede representar cantidades muy distintas.",
            "Lleva un inventario fácil de actualizar",
            (("Elige un espacio pequeño", "Empieza con una repisa de la alacena, un cajón del refri o una sección del congelador. Anota el alimento, el lugar y la cantidad que conozcas."),
             ("Actualiza lo que usaste", "Después de cocinar, abre el alimento en Despensa. Indica cuánto usaste, calcula cuánto queda o registra un uso. Revisa el cambio antes de confirmarlo."),
             ("Aparta lo de mañana", "Anota cuánto apartaste y para qué. Por ejemplo, si tienes ocho tortillas y apartas dos para mañana, te quedan seis para cenar.")),
            "La pantalla Comida en casa muestra frijoles negros, limones y tortillas en la alacena.",
            "El filtro por lugar te ayuda a revisar una repisa a la vez. Puedes añadir alimentos a mano o revisar un ticket mientras guardas la compra.",
            (("¿Cómo imprimo solo el inventario del congelador?", "En «¿Qué lugar vas a revisar?», elige Congelador. Toca Imprimir este lugar. Puedes imprimir la hoja en blanco o llenarla primero. Los ejemplos que no cambies no se imprimen. Elige Todos los lugares para volver a ver la cocina completa."),
             ("¿Puedo empezar con el código de barras?", "En la app para iPhone puedes escanear el código y revisar el nombre, el tamaño y la cantidad. También puedes agregar el alimento a mano. En esta hoja, escribe el nombre y cuánto queda."),
             ("¿Qué fecha anoto?", "Copia la fecha y las palabras que aparecen en el envase. Si la fecha no se entiende, guarda el texto y revísalo después. Anota por separado el día que elijas como recordatorio."))),
    },
    "meals": {
        "en-US": Guide(
            "Weekly meal planner with a grocery list for two",
            "Find dinner ideas with the ingredients you have. Use the free weekly meal planner to adjust portions and make one grocery list for the week.",
            "Meal planner", ("What can I make", "tonight?"),
            "Check what’s missing for one dinner. You can shop for just that meal or add it to your week.",
            "Review the weekly grocery list", "The Dinners screen shows manual dinner entry, a recipe match and a weekly meal plan.",
            "Taco night for four",
            "Allow two tacos per person. Check the shelf and the lunch container before you write the shopping list.",
            ("For dinner", "Available to use", "Still needed"),
            (("8 tortillas", "8 on hand − 2 set aside = 6", "2 tortillas"), ("2 cups cooked beans", "2 cups cooked beans", "None"), ("2 limes", "3 limes", "None")),
            "If a fifth person joins you for two tacos, dinner now needs ten tortillas. Keep lunch set aside and put four tortillas on the list.",
            "Give each dinner a place in the week",
            (("Pick a night and a serving count", "Start with one dinner in the weekly plan. Choose a saved recipe or enter the dinner yourself. Manual planning and up to three reusable dinners are included in Free."),
             ("Check the ingredients against the kitchen", "Use the quantities that are ready for this meal. A cup of dry beans and a cup of cooked beans represent different amounts. Keep the two lunch tortillas set aside."),
             ("Review what you need to buy", "Add the missing ingredients to your chosen shopping list. At the store, compare the cost of the packs large enough to cover the gap.")),
            "The sample dinner comparison shows tacos and tortilla soup with two portions of tortillas set aside for lunch and a missing bean price.",
            "In the app’s separate two-person sample, four tortillas are on hand. Two are reserved for lunch. The bean price remains open when switching from tacos to soup.",
            (("Can I plan without a subscription?", "Yes. In the free iPhone app, you can plan manually, keep up to three reusable dinners and choose meals from a previous week to repeat. Household adds saved dinner rotations and can suggest staples from past shops for you to review. The annual plan is planned for the US first."),
             ("What if dinner is already cooked?", "Count what is left and set aside the portions you want to keep. If four portions remain and two are for lunch, the next dinner can use two."))),
        "es-MX": Guide(
            "Menú semanal para dos con lista de compras",
            "Elige una cena con lo que tienes en casa. Ajusta las porciones del menú semanal y junta lo que te falta en una sola lista de compras.",
            "Plan de comidas", ("¿Qué puedo", "cenar hoy?"),
            "Revisa qué te falta para una cena. Puedes comprar solo para hoy o agregar la cena a tu menú semanal.",
            "Ver mi lista semanal del súper", "La pantalla Cenas permite agregar una cena, comparar recetas con la despensa y abrir el plan semanal.",
            "Tacos para cuatro",
            "Calcula dos tacos por persona. Revisa qué tienes y cuánto apartaste antes de hacer tu lista del súper.",
            ("Para la cena", "Disponible", "Qué falta"),
            (("8 tortillas", "8 en casa − 2 apartadas = 6", "2 tortillas"), ("2 tazas de frijoles cocidos", "2 tazas de frijoles cocidos", "Nada"), ("2 limones", "3 limones", "Nada")),
            "Si se suma otra persona que va a comer dos tacos, necesitas diez tortillas. Conserva las dos de mañana y agrega cuatro a la lista.",
            "Organiza tus cenas de la semana",
            (("Elige una noche y las porciones", "Empieza con una cena. Elige una receta guardada o anota tú lo que vas a preparar. El plan gratuito incluye planeación manual y hasta tres cenas que puedes guardar y volver a usar."),
             ("Revisa los ingredientes", "Cuenta lo que puedes usar para esa comida. Una taza de frijoles secos y una de frijoles cocidos representan cantidades diferentes. Conserva las dos tortillas que apartaste."),
             ("Elige qué vas a comprar", "Agrega lo que falta a la lista de compras que prefieras. En la tienda, compara cuánto pagarías por los paquetes completos que cubren esa cantidad.")),
            "El ejemplo compara tacos y sopa de tortilla, aparta tortillas para dos almuerzos y señala que falta el precio de los frijoles.",
            "En este otro ejemplo para dos personas tienes cuatro tortillas. Aparta dos para mañana. Al cambiar de tacos a sopa, el precio de los frijoles sigue pendiente.",
            (("¿Puedo planear la cena gratis?", "Sí. Con la app gratuita puedes planear a mano, guardar hasta tres cenas reutilizables y elegir comidas de una semana anterior para repetirlas. El plan Hogar permite guardar menús rotativos y revisar sugerencias de productos básicos de compras anteriores. La suscripción anual está prevista primero para Estados Unidos."),
             ("¿Qué hago con lo que ya cociné?", "Cuenta lo que sobró y aparta las porciones que quieras guardar. Si hay cuatro porciones y apartas dos para mañana, quedan dos para otra cena."))),
    },
    "recipes": {
        "en-US": Guide(
            "Scrambled eggs with tomatoes for two",
            "Make scrambled eggs with tomato and oregano for two. Check what is already at home, scale the recipe and make a list of just the missing groceries.",
            "Recipes", ("Scrambled eggs with tomatoes", "for two"),
            "Four eggs and one tomato make dinner for two. Cooking again tomorrow? Check how many more eggs and tomatoes to buy.",
            "Copy the recipe link", "Corn tortillas beside black beans and sliced limes.",
            "A shopping list with just one tomato",
            "Your family’s tomato eggs serve two. Read the whole recipe, then choose what goes on today’s list.",
            ("Recipe ingredient", "At home", "Add to the list"),
            (("4 eggs", "4 in the fridge", "None"), ("1 tomato", "None left", "1 tomato"), ("Oregano to taste", "An open jar", "None")),
            "The grocery list gets one tomato. The saved recipe still has all three ingredients the next time you make it.",
            "Save a recipe worth making again",
            (("Begin with the original", "Type or paste the recipe with its title, servings, ingredients and directions. For tomato eggs, keep “serves two” separate from “four eggs.”"),
             ("Read the draft before saving", "Check the draft against the original. It should say 4 eggs, 1 tomato and oregano to taste. On Free, check which saved dinner you’ll replace."),
             ("Choose the ingredients for this trip", "Open the saved recipe. Pick what you need to buy and choose a list. Check the items, then add them.")),
            "The iPhone Dinners screen offers the dinner library and an option to match saved recipes with pantry food.",
            "Open Dinner library from Dinners to find saved recipes and dinners. Food you have at home can help you decide what to make.",
            (("Can I save a recipe without a photo or link?", "Yes. Type or paste the title, servings, ingredients and method in the recipe tools. Keep the recipe as a draft until you’ve checked each part."),
             ("Can I bring in my Paprika recipes?", "Select your exported .paprikarecipes file in the recipe import tools. Review the drafts before saving. Choose what to buy when you decide which recipe to cook."))),
        "es-MX": Guide(
            "Huevos con jitomate para dos y su lista del súper",
            "Prepara huevos con jitomate y orégano para dos. Revisa qué tienes en el refri, ajusta las porciones y arma la lista del súper con los ingredientes que faltan.",
            "Recetas", ("Huevos con jitomate", "para dos"),
            "Con cuatro huevos y un jitomate cenan dos personas. Si vas a repetir mañana, revisa cuántos huevos y jitomates más necesitas.",
            "Copiar el enlace de la receta", "Tortillas de maíz junto a frijoles negros y limones partidos.",
            "Un solo jitomate en la lista",
            "Los huevos con jitomate de tu recetario rinden dos porciones. Revisa la receta y elige qué hace falta para hoy.",
            ("Ingrediente", "En casa", "Para la lista"),
            (("4 huevos", "4 en el refri", "Nada"), ("1 jitomate", "Ninguno", "1 jitomate"), ("Orégano al gusto", "Un frasco abierto", "Nada")),
            "La lista lleva un jitomate. La receta guardada conserva los tres ingredientes para la próxima vez.",
            "Guarda una receta para repetirla",
            (("Parte de tu receta", "Escribe o pega el título, las porciones, los ingredientes y los pasos. Para los huevos con jitomate, revisa que «para dos personas» y «cuatro huevos» queden en su lugar."),
             ("Revisa el borrador", "Compara el borrador con el original. Debe decir 4 huevos, 1 jitomate y orégano al gusto. Con el plan gratuito, revisa qué cena guardada vas a reemplazar."),
             ("Elige los ingredientes para esta compra", "Abre la receta y marca lo que falta comprar. Elige una lista o ponle nombre a una nueva. Revisa los productos y agrégalos.")),
            "En la pantalla Cenas puedes abrir la biblioteca de cenas o comparar tus recetas con lo que hay en la despensa.",
            "La Biblioteca de cenas reúne tus recetas y cenas guardadas. Revisa lo que tienes en casa para decidir qué preparar.",
            (("¿Puedo guardar una receta sin foto ni enlace?", "Sí. Escribe o pega el título, las porciones, los ingredientes y la preparación en las herramientas de recetas. Puedes dejarla como borrador mientras revisas las cantidades."),
             ("¿Puedo usar mis recetas de Paprika?", "Elige el archivo .paprikarecipes que exportaste. Revisa los borradores antes de guardarlos. Puedes elegir qué comprar después, cuando decidas qué receta vas a cocinar."))),
    },
    "receipt": {
        "en-US": Guide(
            "How to scan a grocery receipt into your pantry",
            "See how to scan a grocery receipt on iPhone. Fix a misread line, skip fees and add only the food you brought home to your pantry.",
            "Receipt to pantry", ("What goes in", "the pantry?"),
            "Two cans on the receipt. One in the bag. With Free on iPhone, keep both on the receipt and confirm just the one you put away.",
            "Review the example receipt", "A strip of receipt paper beside fresh tomatoes and a paper grocery bag.",
            "What did you unpack?",
            "Count what arrived, then subtract anything you ate. Try the amounts here. Your own pantry stays the same.",
            ("Receipt line", "In the kitchen", "Save to pantry"),
            (("Black beans · 2 cans", "1 can arrived", "1 can"), ("Avocados · 4", "4 arrived · 1 already eaten", "3 avocados"), ("Bag fee", "A shopping charge", "Skip")),
            "Keep the printed line in the receipt record. Review the amount you received and the amount still usable before adding food to the pantry.",
            "Save the receipt on your iPhone",
            (("Choose the receipt", "Take a photo or select a screenshot or supported receipt file. You can also type or paste the item lines. Check the store and purchase date."),
             ("Compare it with the bags", "Match each line to something in your bags. Four avocados came home, but you already ate one, so put away three. Skip deposits and fees. If you can’t tell what a line means, leave it for later."),
             ("Preview the pantry changes", "Choose where each food will go and check the preview before confirming. If a price per pound is the only price printed, leave the paid line total open until you can verify it.")),
            "Review the printed grocery lines for black beans and tortillas before saving the receipt.",
            "The receipt lists 2 cans of black beans. Enter 1 for the amount actually received and 1 for the amount usable. Confirming adds 1 can to the cupboard.",
            (("What if the app skipped a line on the receipt?", "Look at the printed receipt first. Reopen the receipt in the app and enter the missing line. Check whether it was already saved before adding it again."),
             ("What if dinner now needs more food?", "Check the remaining quantity and any portions already set aside. Add the missing food to your list or choose a dinner that fits what actually arrived."))),
        "es-MX": Guide(
            "Cómo escanear un ticket del súper en el iPhone",
            "Aprende a escanear un ticket del súper en el iPhone. Corrige lo que se leyó mal, deja fuera los cargos y agrega solo lo que llegó a tu despensa.",
            "Del ticket a la despensa", ("¿Qué guardo en", "la despensa?"),
            "El ticket marca dos latas y solo llegó una. Con el plan gratis para iPhone, conserva las dos en el ticket y confirma solo la que guardaste en la alacena.",
            "Revisar el ticket de ejemplo", "Una tira de papel de ticket junto a jitomates y una bolsa de papel.",
            "¿Qué llegó a casa?",
            "Cuenta lo que llegó y descuenta lo que ya te comiste. Prueba con las cantidades aquí. Tu despensa sigue igual.",
            ("En el ticket", "En la cocina", "Para la despensa"),
            (("Frijoles negros · 2 latas", "Llegó 1 lata", "1 lata"), ("Aguacates · 4", "Llegaron 4 · ya te comiste 1", "3 aguacates"), ("Cargo por bolsa", "Un cargo de la tienda", "Omitir")),
            "Conserva el renglón tal como aparece en el ticket. Revisa cuánto recibiste y cuánto queda antes de agregar alimentos a la despensa.",
            "Guarda el ticket en tu iPhone",
            (("Elige el ticket", "Toma una foto o selecciona una captura de pantalla o un archivo compatible. También puedes escribir o pegar los renglones. Revisa la tienda y la fecha de compra."),
             ("Compara el ticket con las bolsas", "Busca en las bolsas qué alimento corresponde a cada renglón. Si llegaron cuatro aguacates y ya te comiste uno, anota que quedan tres. Omite depósitos y cargos, como el de la bolsa. Si no reconoces un renglón, déjalo para después."),
             ("Revisa antes de guardar", "Elige dónde guardar cada alimento y revisa los cambios antes de confirmar. Si solo aparece un precio por kilo, deja pendiente el total pagado por ese producto hasta comprobarlo.")),
            "Revisa los renglones impresos de frijoles negros y tortillas antes de guardar el ticket.",
            "El ticket marca 2 latas de frijoles negros. Escribe 1 en «Cantidad recibida» y 1 en «Cantidad utilizable». Al confirmar, se agrega 1 lata a la alacena.",
            (("¿La app se saltó un renglón de mi ticket?", "Busca ese renglón en el ticket de la tienda. Abre el recibo en la app y anótalo. Antes de guardar, revisa si ese producto ya estaba registrado."),
             ("¿Qué pasa si ya no alcanza para la cena?", "Revisa cuánto queda y qué porciones están apartadas. Agrega lo que falta a tu lista o elige una cena que puedas preparar con lo que llegó."))),
    },
}


RELATED = {
    "list": ("pantry", "restock", "estimate", "shopping", "shared"),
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
    current = stem.startswith("build15-")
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
    label = local(locale, "Enlarge iPhone screenshot", "Ampliar captura del iPhone")
    return f'''<figure class="ks-evidence fg-device fg-receipt-proof">
<a class="fg-receipt-zoom" data-zoom href="{source}.webp" aria-label="{label}" data-zoom-alt="{escape(page.screen_alt)}">
<span>{label} <span aria-hidden="true">⤢</span></span>
<img src="{source}-detail.webp" width="1110" height="1140" fetchpriority="high" decoding="async" alt="{escape(page.screen_alt)}"></a>
<figcaption>{escape(page.screen_caption)}</figcaption></figure>'''


def example_table(page):
    columns = "".join(f'<th scope="col">{escape(col)}</th>' for col in page.columns)
    rows = "".join(
        f'<tr><th scope="row">{escape(food)}</th>'
        f'<td data-heading="{escape(page.columns[1])}">{escape(known)}</td>'
        f'<td data-heading="{escape(page.columns[2])}">{escape(result)}</td></tr>'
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
        result = ""
        if key == "pantry" and label == fields[-1]:
            dinner = route("meals", locale) + "?from=pantry#ingredient-dinners"
            link = local(locale, "Find dinner with the available amount", "Buscar una cena con lo disponible")
            result = f'<small data-reservation-warning role="status" hidden></small><div class="fg-row-dinner" data-row-dinner hidden><span></span> <a href="{dinner}">{link}</a></div>'
        cells.append(f'''<td><span class="fg-cell-name" aria-hidden="true">{label}</span>
<input type="text" value="{escape(value)}" aria-label="{label}, {row_label}" autocomplete="off"><span class="fg-print-value"></span>{result}</td>''')
    return "<tr>" + "".join(cells) + "</tr>"


def grocery_shortcuts(locale):
    """The sticky header opens the worksheet below the page introduction."""
    def t(en, es):
        return local(locale, en, es)

    def icon(path):
        return (f'<svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" '
                f'stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="{path}"/></svg>')

    month = t("mexico-monthly-pantry", "despensa-mensual")
    calendar = icon("M5 5h14q2 0 2 2v12q0 2-2 2H5q-2 0-2-2V7q0-2 2-2ZM7 3v4m10-4v4M3 10h18m-13 5h2m4 0h2")
    tag = icon("M3 4h10l8 8-9 9-9-9zM8 8h.01")
    paper = icon("M6 8V3h12v5M6 17H3V8h18v9h-3M6 14h12v7H6zM17 11h1")
    return f'''<div class="trip-tools" data-trip-tools role="group" aria-label="{t("Trip shortcuts", "Atajos para esta compra")}" hidden>
<a data-quick-estimate href="{route('estimate',locale)}">{tag}{t("Estimate cost","Calcular gasto")}</a>
<a data-quick-month href="#{month}">{calendar}{t("Plan a month","Plan del mes")}</a>
<button type="button" data-quick-pending>{paper}{t("Print what’s left","Imprimir pendientes")}</button>
</div>'''


def worksheet(key, locale):
    heading, fields, records = WORKSHEETS[key][locale]
    t = lambda en, es: local(locale, en, es)
    rows = "".join(worksheet_row(key, fields, record, n, locale) for n, record in enumerate(records, start=1))
    columns = "".join(f'<th scope="col">{name}</th>' for name in fields)
    empty = worksheet_row(key, fields, tuple("" for _ in records[0]), "__row__", locale)
    print_label = t("Print all", "Imprimir todo") if key == "list" else t("Print inventory", "Imprimir inventario")
    add_label = t("Add a grocery", "Agregar un producto") if key == "list" else t("Add a food", "Agregar un alimento")
    reset_label = t("Use example checklist", "Usar lista de ejemplo") if key == "list" else t("Restore the example foods", "Volver a los alimentos de ejemplo")
    estimate_link = ""
    trip_tools = ""
    trip_pear = ""
    if key == "list":
        trip_pear = '<img class="trip-pear" alt="" width="480" height="480" src="/assets/grocery-pear-check.webp">'
        trip_tools = grocery_shortcuts(locale)
        estimate_link = f'''<div class="fg-estimate-next" hidden data-estimate-next>
<a class="text-link" data-sheet-estimate href="{route("estimate", locale)}">{t("Estimate this shopping list", "Calcular el costo de esta lista")} <span aria-hidden="true">→</span></a>
<p>{t("The estimate includes your cart and what you still need. It skips food marked Have it. For 3 cans, use the shelf price of one can.", "La cuenta incluye lo que llevas y lo que te falta. Omite lo que marcaste en «Ya tengo». Para medio kilo, usa el precio por kilo del estante.")}</p></div>'''
    print_tools = f'''<div class="fg-sheet-print"><button class="fg-print-button" type="button" data-print-guide hidden>{print_label}</button>
<p data-print-fallback>{t("Use your browser’s Print command for a paper copy.", "Usa la opción Imprimir de tu navegador para obtener una copia.")}</p></div>'''
    draft_note = '<p class="fg-draft-note fg-print-actions" data-sheet-status role="status"></p>'
    sample_note = (t("Example checklist", "Lista de ejemplo") if key == "list"
                   else t("Example foods to count", "Alimentos de ejemplo para contar"))
    print_scope = t("“Print what’s left” skips items at home or in your cart.", "«Lo que falta» omite lo que tienes en casa o en el carrito.")
    sample_label = f'<span data-sheet-example>{sample_note}</span>'
    quick_entry = store_panel = group_button = starters = pantry_actions = ""
    reset_button = f'<button hidden class="fg-add-row" type="button" data-reset-sheet>{reset_label}</button>'
    paper_rows = ""
    if key == "pantry":
        estimate_link = f'''<section class="gh-step gh-pantry" aria-labelledby="pantry-list-title">
<img src="/assets/grocery-pear-cart.webp" alt="" width="480" height="480" loading="lazy" decoding="async">
<h3 id="pantry-list-title">{t("What’s missing for this trip?", "¿Qué te falta para esta compra?")}</h3>
<p>{t("Your counts stay in this browser. Open your list to enter what you need by hand, or check how many packs to buy first.", "Tu inventario se queda en este navegador. Abre tu lista para anotar lo que falta o calcula primero cuántos paquetes comprar.")}</p>
<div class="gh-links"><a data-pantry-list href="{route("list", locale)}#worksheet">{t("Open my grocery list", "Abrir mi lista del súper")} <span aria-hidden="true">→</span></a>
<a href="{route("restock", locale)}#restock-checklist">{t("Check pack counts", "Revisar paquetes")}</a></div></section>'''
        places = (("cupboard", t("Cupboard", "Alacena")), ("fridge", t("Fridge", "Refri")), ("freezer", t("Freezer", "Congelador")))
        options = "".join(f'<option value="{place}">{name}</option>' for place, name in places)
        empty_cells = "<td></td>" * len(fields)
        paper_rows = f'<tfoot class="fg-pantry-paper-rows" aria-hidden="true">{"".join(f"<tr>{empty_cells}</tr>" for _ in range(3))}</tfoot>'
        blank_table = f'<table><caption>{t("Blank freezer inventory", "Inventario del congelador en blanco")}</caption><thead><tr>{columns}</tr></thead><tbody>{"".join(f"<tr>{empty_cells}</tr>" for _ in range(8))}</tbody></table>'
        toolbar_start = f'''<div id="freezer-sheet" class="fg-pantry-location">
<div hidden data-pantry-location-controls>
<label for="pantry-place">{t("Where are you counting?", "¿Qué lugar vas a revisar?")}</label>
<span class="fg-place-picker"><select id="pantry-place" aria-describedby="pantry-place-help"><option value="">{t("All locations", "Todos los lugares")}</option>{options}</select><span data-place-label aria-hidden="true"></span></span>
<p id="pantry-place-help">{t("Only rows you edit count and print. For a shelf or drawer, enter its name under Location.", "Solo se cuentan e imprimen las filas que edites. Puedes escribir el nombre de una repisa o un cajón en «Lugar».")}</p>
<div class="fg-pantry-next">
<span>{t("Enter an amount or replace an example to look for dinner ideas.", "Anota una cantidad o cambia un ejemplo para buscar ideas para cenar.")}</span>
<a class="text-link" href="{route("meals", locale)}?from=pantry#ingredient-dinners" data-counted-dinner hidden>{t("Find dinners from all locations", "Buscar cenas con lo de todos los lugares")} →</a>
</div></div>
<noscript><details class="fg-blank-paper"><summary>{t("Open a blank freezer inventory sheet", "Abrir una hoja en blanco para el congelador")}</summary>
<p>{t("Use your browser’s Print command for a paper copy.", "Usa la opción Imprimir del navegador para sacar una copia.")}</p>{blank_table}</details></noscript></div>
<p class="fg-pantry-print-heading" data-pantry-print-heading></p>'''
        # Keep changing counts, actions and save messages below the fields.
        # An edit must never move Reset into the spot where the next field was.
        pantry_actions = f'''<div class="fg-sheet-toolbar fg-pantry-print">
<p data-pantry-location-count role="status"></p>
<p data-freezer-example hidden>{t("The dinner finder can use frozen corn. If you have some, add a row with the ounces left.", "¿Congelaste frijoles cocidos? Para buscar cenas, anota en otra fila los gramos que te quedan sin el caldo.")}</p>
<div data-count-actions>{print_tools}<a class="text-link" href="{route("restock", locale)}">{t("Open a separate restock checklist", "Abrir otra lista para reponer")} →</a></div>
{draft_note}</div>'''
    else:
        hint = t("Start your list above to replace the examples.", "Empieza tu lista arriba para quitar los ejemplos.")
        sample_label = f'<span data-sheet-example>{sample_note}<small class="trip-sample-tip">{hint}</small></span>'
        store_switch = f'''<div class="fg-view-switch" data-list-views role="group" aria-label="{t("Checklist view", "Vista de la lista")}" aria-describedby="fg-have-help" hidden>
<button type="button" data-list-view="edit" aria-pressed="true">{t("Edit list", "Editar lista")}</button>
<button type="button" data-list-view="store" aria-pressed="false">{t("Store mode", "En la tienda")}</button></div>'''
        quick_entry = f'''<form class="fg-quick-grocery fg-print-actions" hidden data-quick-grocery>
<label for="fg-grocery-name">{t("What do you need?", "¿Qué necesitas comprar?")}</label>
<p class="trip-entry-tip">{t("Amount is optional. Try “3 cans” or “½ kg”.", "La cantidad es opcional. Prueba con «3 latas» o «½ kg».")}</p>
<div class="fg-quick-fields"><input id="fg-grocery-name" name="grocery" type="text" autocomplete="off" required enterkeyhint="next" placeholder="{t("E.g. beans", "Ej. frijoles")}" aria-description="{t("Add one item at a time. Enter an amount here or edit it later.", "Agrega un producto a la vez. Puedes anotar la cantidad aquí o después.")}">
<input name="amount" type="text" autocomplete="off" enterkeyhint="done" aria-label="{t("Amount (optional)", "Cantidad (opcional)")}" placeholder="{t("Amount", "Cantidad")}">
<button type="submit">{t("Start my list", "Empezar mi lista")}</button></div>
<button type="button" class="fg-add-row" data-split-entry hidden></button></form>'''
        blank_label = t("Blank list", "Lista en blanco")
        blank_sheet = "".join(worksheet_row(key, fields, ("", "", ""), n, locale) for n in range(1, len(records) + 1))
        starters = f'''<div class="fg-list-starters" hidden data-list-starters>
<p id="fg-list-recovery" hidden data-list-recovery>{t("Open a blank list or example any time. Choose “Restore previous list” to get this list back.", "Si abres una lista en blanco o de ejemplo, elige «Recuperar lista anterior» para volver a esta.")}</p>
{reset_button}
</div>
<noscript><details class="fg-blank-paper"><summary>{t("Open a blank printable grocery list", "Abrir una lista en blanco para imprimir")}</summary>
<p>{t("Use your browser’s Print command to print this blank list.", "Usa la opción Imprimir del navegador para imprimir esta lista en blanco.")}</p>
<table aria-label="{blank_label}"><thead><tr>{columns}</tr></thead><tbody>{blank_sheet}</tbody></table></details></noscript>'''
        reset_button = ""
        pending_print = f'<button class="fg-print-button" type="button" hidden data-print-pending>{t("Print what’s left", "Imprimir lo que falta")}</button>'
        toolbar_start = f'<div class="fg-sheet-toolbar">{store_switch}<button hidden class="fg-add-row" type="button" data-previous-sheet>{t("Restore previous list", "Recuperar lista anterior")}</button><button hidden class="fg-add-row" type="button" data-blank-sheet>{blank_label}</button><div class="fg-list-print-controls">{print_tools}{pending_print}</div></div><p class="fg-print-scope">{print_scope}</p>{draft_note}'
        toolbar_start += f'''<p id="fg-have-help"><strong data-partial-recap hidden></strong>{t("“Have it” means it’s at home. Use Store mode to check off items in your cart.", "«Ya tengo» es para lo que hay en casa. Usa «En la tienda» para marcar lo que llevas.")}</p>'''
        group_button = f'<button hidden class="fg-add-row" type="button" data-group-aisles>{t("Group by aisle", "Agrupar por pasillo")}</button>'
        store_panel = f'''<section id="store-mode" class="fg-store" aria-label="{t("Groceries by aisle", "Productos por pasillo")}" hidden>
<p class="fg-store-instruction">{t("Check an item when you have enough. If you find less, enter how much is in your cart.", "Marca cada producto cuando tengas lo necesario. Si encuentras menos, anota cuánto llevas.")}</p>
<div class="fg-store-summary"><div class="trip-count"><p role="status" data-store-progress></p>
<small data-cart-label hidden></small><progress hidden data-cart-meter value="0" max="1" aria-label="{t("Items fully picked", "Productos completos en el carrito")}"></progress></div>
<small data-picked-pack-hint hidden>{t("To change the number of packs, uncheck the item first.", "Para cambiar la cantidad de paquetes, primero desmarca el producto.")}</small>
<a class="text-link" data-review-packs href="{route('estimate',locale)}" hidden>{t("Review packs", "Revisar paquetes")}</a>
<button type="button" data-store-undo disabled>{t("Undo last pick", "Deshacer último cambio")}</button>
<button type="button" data-show-pending aria-expanded="false" aria-controls="remaining-preview" hidden>{t("Copy what’s left", "Copiar lo que falta")}</button></div>
<div id="remaining-preview" data-pending-preview hidden>
<label for="remaining-text">{t("Preview your message", "Revisa el mensaje")}</label>
<p id="remaining-hint">{t("Only the names and amounts below will be copied. Nothing is sent.", "Solo se copiarán estos productos y cantidades. No se enviará nada.")}</p>
<p id="remaining-size"></p>
<div data-preview-actions><textarea id="remaining-text" rows="4" readonly aria-describedby="remaining-size remaining-hint"></textarea>
<button type="button" class="button" data-copy-pending>{t("Copy text", "Copiar texto")}</button>
<button type="button" class="fg-add-row" data-cancel-pending>{t("Close", "Cerrar")}</button></div>
<p role="status"></p></div>
<div data-store-groups></div>
<template data-pick-template><form class="fg-pick-editor" data-pick-editor>
<label><span data-pick-label></span><input type="number" min="0" required aria-describedby="fg-pick-error"></label>
<p id="fg-pick-error" role="alert"></p>
<button type="submit">{t("Save amount", "Guardar cantidad")}</button>
<button type="button" data-pick-cancel>{t("Cancel", "Cancelar")}</button></form></template></section>'''
    return f'''<section class="fg-worksheet" id="worksheet" data-kind="{key}" data-estimate-url="{route('estimate', locale)}" aria-labelledby="worksheet-title">
<div class="fg-sheet-head"><h2 id="worksheet-title">{heading}</h2>{trip_pear}
{f"<noscript>{sample_label}</noscript>" if key == "pantry" else ""}</div>
{quick_entry}
{toolbar_start}
{trip_tools}
{'<div data-saved-dinner hidden></div>' if key == 'list' else ''}
{store_panel}
{'<p data-unmet-packs></p>' if key == 'list' else ''}
<p class="fg-sheet-loading" role="status">{t("Opening your worksheet…", "Abriendo tu hoja…")}</p>
{sample_label if key == "list" else ""}
<table aria-labelledby="worksheet-title"><thead><tr>{columns}</tr></thead><tbody>{rows}</tbody>{paper_rows}</table>
<template data-sheet-template><table><tbody>{empty}</tbody></table></template><div class="fg-print-actions">
<button hidden class="fg-add-row" type="button" data-add-line>+ {add_label}</button>
{group_button}{reset_button}
</div>
{pantry_actions}
{starters}
{estimate_link}
<p class="fg-storage-help"><a href="{help_url("support",locale).split("#")[0]}#browser-{t("en","es")}">{t("Where is my list saved? How to keep or clear it", "¿Dónde se guarda mi lista? Cómo copiarla o borrarla")}</a></p></section>'''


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
    category = t("Dinner", "Cena")
    description = t("Make dinner for two in one skillet with just four eggs, a tomato and oregano.",
                    "Prepara una cena para dos en un solo sartén con cuatro huevos, un jitomate y orégano.")
    keywords = t("one skillet, three ingredients, cooking for two", "un solo sartén, tres ingredientes, cocina para dos")
    schema = {"@context": "https://schema.org", "@type": "Recipe", "name": name, "recipeYield": servings,
              "image": "https://roominthecart.com" + image,
              "@id": source + "#recipe-card", "inLanguage": locale, "url": source,
              "description": description, "recipeCategory": category, "keywords": keywords,
              "publisher": {"@id": "https://roominthecart.com/#publisher"},
              "recipeIngredient": ingredients,
              "recipeInstructions": [{"@type": "HowToStep", "text": step} for step in directions]}
    items = "".join(f"<li>{item}</li>" for item in ingredients)
    steps = "".join(f"<li>{step}</li>" for step in directions)
    sizes = "(max-width: 55rem) 90vw, (max-width: 86rem) 44vw, 36rem"
    widths = (400, 720, 1040)
    avif = ", ".join(f"/assets/tomato-eggs-{width}.avif {width}w" for width in widths)
    webp = ", ".join(f"/assets/tomato-eggs-{width}.webp {width}w" for width in (560, 720))
    return f'''<div class="fg-recipe-card" id="recipe-card" tabindex="-1"><div class="fg-recipe-heading">
<p class="fg-yield">{category} · {t("Serves 2", "Rinde 2 porciones")}</p><h2>{name}</h2>
<a class="text-link" data-recipe-servings href="{route("scaler", locale)}?recipe=tomato-eggs#card-servings">{t("Adjust servings and see what to buy", "Ajustar porciones y ver qué comprar")}&nbsp;<span aria-hidden="true">→</span></a></div>
<figure class="fg-serving"><picture><source type="image/avif" srcset="{avif}" sizes="{sizes}">
<img class="fg-finished-dish" src="{image}" srcset="{webp}, {image} 1280w" sizes="{sizes}" width="1280" height="853" fetchpriority="high" decoding="async" alt="{t("A bowl of scrambled eggs with tomato on a yellow checkered cloth.", "Un tazón de huevos revueltos con jitomate sobre un mantel de cuadros amarillos.")}"></picture>
<figcaption>{t("Serving illustration · Tomato eggs for two", "Sugerencia de presentación · Huevos con jitomate para dos")}</figcaption></figure>
<div class="cook-directions">
<p data-recipe-description>{description}</p>
<a class="text-link" href="#example">{t("Cooking again tomorrow? Plan both dinners", "¿Repites mañana? Calcula las dos cenas")} ↓</a><h3>{t("Ingredients", "Ingredientes")}</h3><ul>{items}</ul>
<h3>{t("Method", "Preparación")}</h3><ol>{steps}</ol></div>
<p class="fg-recipe-shortage"><strong>{t("Already have 4 eggs and oregano?", "¿Ya tienes 4 huevos y orégano?")}</strong>
<span data-recipe-once>{t("Buy 1 tomato for two servings.", "Compra 1 jitomate para dos porciones.")}</span>
<span data-recipe-twice hidden>{t("For both meals, buy 4 more eggs and 2 tomatoes.", "Para las dos comidas compra 4 huevos más y 2 jitomates.")}</span>
<a href="#example">{t("Plan tomorrow’s servings", "Planear las porciones de mañana")} <span aria-hidden="true">↓</span></a></p>
<div class="fg-recipe-source" id="recipe-source" tabindex="-1"><button hidden class="button" type="button" data-copy-recipe="{source}">{t("Copy the recipe link", "Copiar el enlace de la receta")}</button>
<a class="text-link" data-recipe-address href="{source}">{t("Recipe link", "Enlace de la receta")}</a><noscript>{t("Use the link’s menu to copy its address.", "Usa el menú del enlace para copiar la dirección.")}</noscript><span data-copy-result role="status"></span></div>
<script type="application/ld+json">{json.dumps(schema, ensure_ascii=False)}</script></div>'''


def recipe_example(locale):
    t = lambda en, es: local(locale, en, es)
    return f'''<section class="fg-recipe-example" id="example" aria-labelledby="recipe-example-title">
<div><p class="fg-proof-label">{t("Example shopping list", "Lista del súper de ejemplo")}</p>
<h2 id="recipe-example-title">{t("Making it again tomorrow?", "¿Repites la receta mañana?")}</h2>
<p>{t("You have four eggs and oregano. See how many eggs and tomatoes to buy for one meal or two.", "Tienes cuatro huevos y orégano. Calcula cuántos huevos y jitomates comprar para una o dos comidas.")}</p>
<label hidden data-repeat-recipe><input type="checkbox"> {t("Make it again tomorrow for two", "Repetir mañana para dos")}</label>
<noscript><p>{t("For two meals, buy four more eggs and two tomatoes.", "Para las dos comidas compra cuatro huevos más y dos jitomates.")}</p></noscript></div>
<div class="cook-basket"><dl><div><dt>{t("Recipe total", "Total de la receta")}</dt><dd data-recipe-total>{t("4 eggs and 1 tomato", "4 huevos y 1 jitomate")}</dd></div>
<div><dt>{t("To buy", "Por comprar")}</dt><dd data-recipe-buy aria-live="polite">{t("1 tomato", "1 jitomate")}</dd></div></dl>
<a class="button" data-recipe-plan-servings href="{route('scaler', locale)}?recipe=tomato-eggs#card-servings">{t("Adjust servings", "Ajustar porciones")} <span aria-hidden="true">→</span></a>
<p class="fg-sample-note"><span data-recipe-adjustment>{t("The original recipe serves two. The calculator starts with two servings.", "La receta original rinde dos porciones. La calculadora empieza con dos.")}</span> {t("Your list changes only if you add what’s missing.", "Tu lista solo cambia si agregas lo que falta.")}</p></div></section>'''


def recipe_imports(locale):
    t = lambda en, es: local(locale, en, es)
    heading = t("Two ways to save this recipe", "Dos formas de guardar esta receta")
    methods = t(
        (("Paste a recipe link", "Copy the link to these eggs. In Dinners, choose “Import and use recipes.” Paste the public HTTPS link. If the app can’t read the page, keep the link in a draft and type the missing details."),
         ("Scan a card or photo", "Open the scanner in Dinners. Choose a card from Photos, or allow camera access and take a picture. You can try it with this sample card.")),
        (("Pega el enlace de una receta", "Copia el enlace de esta receta. En Cenas, elige la opción para importar una receta y pega el enlace público que empieza con https://. Si la app no puede leer la página, guarda el enlace en un borrador y anota lo que falte."),
         ("Escanea una tarjeta o una foto", "Abre el escáner en Cenas. Elige la tarjeta en Fotos o permite el acceso a la cámara para tomarle una foto. Puedes probar con esta tarjeta.")))
    source_link = f'<a class="text-link" href="#recipe-source">{t("Go to the recipe link", "Ir al enlace de la receta")} <span aria-hidden="true">↑</span></a>'
    image_link = f'<a class="text-link" href="/assets/recipe-card-{locale}.png">{t("Open the recipe card image", "Abrir la imagen de la receta")}</a>'
    cards = "".join(f"<section><h3>{title}</h3><p>{text}</p>{image_link if i == 1 else source_link}</section>"
                    for i, (title, text) in enumerate(methods))
    return f'<section class="fg-imports" id="recipe-imports"><p class="fg-proof-label">{t("On iPhone when the app launches", "En el iPhone, cuando salga la app")}</p><h2>{heading}</h2><div>{cards}</div></section>'


def receipt_sorting_example(page, locale):
    t = lambda en, es: local(locale, en, es)
    columns = "".join(f'<th scope="col">{escape(col)}</th>' for col in page.columns)
    def options(count, default):
        return "".join(f'<option value="{i}"{" selected" if i == default else ""}>{i}</option>' for i in range(count + 1))

    controls = (
        f'<label>{t("How many cans arrived?", "¿Cuántas latas llegaron?")} <select id="receipt-cans">{options(2, 1)}</select></label>',
        f'<label>{t("How many avocados did you eat?", "¿Cuántos aguacates te comiste?")} <select id="receipt-eaten">{options(4, 1)}</select></label>',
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
<div class="fg-example-intro"><p class="fg-proof-label">{t("Your browser · Sample receipt", "En tu navegador · Ticket de ejemplo")}</p><h2 id="case-heading">{escape(page.example_heading)}</h2>
<p>{escape(page.example_intro)}</p>
<p class="fg-receipt-lunch"><strong>{t("Used a can for lunch?", "¿Usaste una lata para el almuerzo?")}</strong> {t("If two cans arrived and you used one, store just one. In the example below, you keep every can that arrived.", "Si recibiste dos latas y usaste una, guarda solo una. En el ejemplo de abajo guardas todas las latas que recibiste.")}</p>
<p><a class="guide-plan-link" href="{route('free', locale)}#free-confirm-putaway">{t("How to confirm what you put away on iPhone", "Cómo confirmar en el iPhone lo que guardaste")}</a></p></div>
<div class="fg-example-ledger"><table aria-labelledby="case-heading"><thead><tr>{columns}</tr></thead><tbody>{"".join(rows)}</tbody></table>
<p class="fg-takeaway" data-receipt-static>{escape(page.takeaway)}</p>
<div hidden data-receipt-input class="fg-receipt-review"><button type="button" class="button" data-receipt-confirm>{t("Check my pantry amounts", "Revisar cuánto guardar")}</button>
<p id="receipt-result" role="status" tabindex="-1" data-receipt-message></p></div>
<p class="fg-receipt-outcome">{t("Keep only what came home and is still left. This example won’t change your pantry.", "Guarda solo lo que llegó y te queda en casa. Este ejemplo no cambia tu despensa.")}</p>
</div>
<section class="guide-check guide-access" id="receipt-interruption" aria-labelledby="receipt-interruption-title">
<h3 id="receipt-interruption-title">{t("Find a saved receipt or draft on iPhone", "Encuentra un ticket o borrador guardado en el iPhone")}</h3>
<p>{t("On the same iPhone, open <b>History → Receipts and drafts</b>. Pick your receipt. For a draft, you’ll see the last version you saved.", "En el mismo iPhone, abre <b>Historial → Recibos y borradores</b>. Elige tu ticket. Si es un borrador, verás la última versión que guardaste.")}</p>
<ol class="guide-instructions"><li>{t("Before you leave the app or lock your screen, tap <b>Save draft on this iPhone</b> if it appears. If you leave without saving, reopen or rescan the receipt.", "Antes de salir de la app o bloquear la pantalla, toca <b>Guardar borrador en este iPhone</b> si aparece. Si saliste sin guardar, abre o escanea el ticket otra vez.")}</li>
<li>{t("Changed two cans to one? Tap <b>Update saved draft</b> to keep the change.", "¿Cambiaste dos latas por una? Toca <b>Actualizar el borrador guardado</b> para conservar el cambio.")}</li></ol>
</section>
<script type="module" src="/assets/grocery-guide-examples.mjs"></script></section>'''


def receipt_next_trip(locale):
    t = lambda en, es: local(locale, en, es)
    return f'''<section class="fg-imports" id="receipt-next-trip" aria-labelledby="receipt-next-title">
<h2 id="receipt-next-title">{t("Use a saved receipt", "Aprovecha un ticket guardado")}</h2>
<div><section><h3>{t("Split three cans between two meals", "Reparte tres latas entre dos comidas")}</h3>
<p>{t("Say you buy three cans of beans. Your list has two cans for chili and one for soup. On iPhone, split that receipt line between the two meals. The app counts the price once.", "Supón que compras tres latas de frijoles. En tu lista anotaste dos para las enfrijoladas y una para la sopa. En el iPhone puedes repartir las latas de ese renglón entre las dos comidas. El precio se cuenta una sola vez.")}</p></section>
<section><h3>{t("Put beans back on your list", "Vuelve a poner frijoles en tu lista")}</h3>
<p>{t("Open a saved receipt and pick the foods you want again. If beans are already on your list, the app shows you. It copies the names you choose. You decide how much to buy this time.", "Abre un ticket guardado y elige qué quieres volver a comprar. Si ya anotaste frijoles en tu lista, la app te avisa. Solo copia los nombres que elijas. Tú decides cuánto comprar esta vez.")}</p></section></div></section>'''


def grocery_story(key, locale):
    if key not in ("list", "pantry"):
        return ""
    def t(en, es):
        return local(locale, en, es)

    if key == "list":
        headline = t("Your list can start with a text.", "Tu lista puede empezar con un mensaje.")
        detail = t("On iPhone, paste the groceries someone sent you. Check repeated items before you save. You can fill in amounts later.",
                   "En el iPhone, pega la lista que te mandaron. Revisa los productos repetidos antes de guardarla. Puedes agregar las cantidades después.")
        link = route("shared", locale) + "#copy"
        action = t("See how to send a copy on iPhone", "Cómo enviar una copia en el iPhone")
    else:
        headline = t("Count what’s left before you shop.", "Antes de comprar, revisa cuánto queda.")
        detail = t("On iPhone, review a change to your pantry before saving it. If you’re short, add what you need to your list.",
                   "En el iPhone, revisa el cambio antes de guardar la cantidad. Si hace falta algo, agrégalo a tu lista.")
        link = route("food", locale) + "#talk-or-type"
        action = t("Try updating a count", "Prueba cómo cambiar la cantidad")
    return f'''<section class="grocery-story" aria-labelledby="trip-story-title">
<div><p class="trip-kicker">{t("iPhone preview · Free", "Avance para iPhone · Gratis")}</p><h2 id="trip-story-title">{headline}</h2>
<p>{detail}</p><a class="text-link" href="{link}">{action} <span aria-hidden="true">→</span></a></div>
{stories.grocery_screen(locale,key)}</section>'''


def render(key, locale):
    page = GUIDES[key][locale]
    t = lambda en, es: local(locale, en, es)
    home = route("home", locale)
    sheet = ""
    hero_visual = ""
    week_note = ""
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
        week_note = stories.tool_plan_note(locale, "household", t(
            "Your web menu stays in this browser. Moving a dinner here won’t change a shared menu on iPhone.",
            "El menú web se queda en este navegador. Si cambias una cena de día aquí, el menú compartido en el iPhone sigue igual."))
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
            proof = device_figure("build15-pantry", locale,
                                  t("My Pantry asks what you have for dinner. Six eggs and four tortillas are entered.",
                                    "Mi despensa pregunta qué tienes para cenar. Hay seis huevos y cuatro tortillas."),
                                  t("Open the suggested rice bowls to see which ingredients and amounts to check before dinner.",
                                    "Toca las quesadillas para revisar qué ingredientes tienes y cuánto necesitas antes de cocinar."))
            dinner_link = route("meals", locale) + "?from=pantry#ingredient-dinners"
            dinner_label = t("Find dinner with my food", "Buscar una cena con lo que tengo")
            side = f'<div class="fg-inventory-notes"><div class="fg-pantry-result"><h3>{t("What can I use for dinner?", "¿Qué puedo usar para la cena?")}</h3><p>{t("Dinner ideas use all locations and skip food you set aside.", "Para las cenas contamos todos los lugares y descontamos lo que apartaste.")}</p><p data-pantry-for-dinner aria-live="polite"></p><button type="button" data-prep-jump hidden></button><section data-pantry-date-help hidden></section><a class="text-link fg-pantry-dinner" href="{dinner_link}" data-week-menu="{route("meals", locale)}#wm-plan-title"><span data-pantry-dinner-label>{dinner_label}</span> <span aria-hidden="true">→</span></a></div>{example}{proof}</div><script type="module" src="/assets/weekly-menu-pantry.js"></script>'
            example = ""
        else:
            heading = t("Found two cans instead of three?", "¿Encontraste dos latas en vez de tres?")
            caption = t("Record the two you picked up. The last can stays on your list for the next stop.",
                        "Anota las dos que llevas. La lata que falta se queda en tu lista para la siguiente tienda.")
            crop = stories.evidence(locale, "08-beans-partial-guide-detail.webp", "08-beans-partial.webp",
                                    (1122, 377 if locale == "es-MX" else 335), t("Two cans of black beans are in the cart and one can is still needed.", "Hay dos latas de frijoles negros en el carrito y todavía falta una por comprar."), caption)
            list_note = stories.tool_plan_note(locale, "free", t(
                "Your web list stays in this browser. It doesn’t sync with private or shared lists on iPhone.",
                "Tu lista web se queda en este navegador. No se sincroniza con las listas privadas ni compartidas del iPhone."))
            side = f'<aside class="grocery-proof">{grocery_story("list", locale)}{list_note}</aside>'
            example = f'''<div class="trip-split">
<section class="trip-partial" aria-labelledby="grocery-proof-heading"><p class="fg-proof-label">{preview_label}</p>
<h2 id="grocery-proof-heading">{heading}</h2>{crop}</section>{example}</div>'''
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
    if key == "receipt":
        workflow_art = stories.guide_photo("guide-receipt", page.hero_alt)
    else:
        workflow_art = stories.tool_screen(locale, key)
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
            name = t("Adjust servings and see what to buy", "Ajustar porciones y ver qué comprar")
        if key == "meals" and dest == "household":
            href += "#saved-week"
            name = t("See what stays on the list when two dinners change", "Ve qué queda en la lista si cancelas dos cenas")
        if key == "list":
            title, desc = {
                "restock": (t("Restock staples","Repón lo básico"), t("Count what’s at home and on the way.","Cuenta lo que hay en casa y lo que viene en camino.")),
                "shared": (t("Share your list","Comparte tu lista"), t("See a text copy and a live list on iPhone.","Compara una copia por mensaje con la lista en vivo en el iPhone.")),
                "shopping": (t("Shop on iPhone","Compra con el iPhone"), t("Pick up part of an item and keep the rest on your list.","Anota cuánto llevas y deja pendiente lo que falta.")),
                "pantry": (t("Check your pantry","Revisa tu despensa"), t("Count one shelf or the whole kitchen.","Cuenta lo que hay en una repisa o en toda la cocina.")),
                "estimate": (t("Estimate this trip","Calcula tu compra"), t("Add shelf prices to see what fits your budget.","Anota precios y revisa cuánto te queda del presupuesto.")),
            }[dest]
            return (f'<a class="fg-related-link trip-{dest}" href="{href}"><strong>{title}</strong>'
                    f'<span aria-hidden="true">→</span><small>{desc}</small></a>')
        return f'<a class="fg-related-link" href="{href}">{name}<span aria-hidden="true">→</span></a>'

    next_heading = local(locale, *{
        "list": ("For your next grocery trip", "Para tu próxima compra"),
        "pantry": ("Use what you have at home", "Cocina con lo que tienes"),
        "meals": ("Adjust your week", "Ajusta tu menú"),
        "recipes": ("Plan another dinner", "Planea otra cena"),
        "receipt": ("Plan the next shop", "Prepara tu próxima compra"),
    }[key])
    related = "".join(related_link(dest) for dest in RELATED[key] if not (key == "recipes" and dest == "scaler") and not (key == "receipt" and dest == "pantry"))
    help_link = ""
    if key == "list":
        help_link = f'''<details><summary>{t("Can two people use the same list?", "¿Dos personas pueden usar la misma lista?")}</summary>
<p>{t("On iPhone, Free will let you send a dated copy. If you check off milk later, the other person’s copy will still show milk to buy. For live updates, both adults need internet and permission to edit those items on an eligible U.S. Household trip.", "En el iPhone podrás enviar gratis una copia con fecha. Si después marcas la leche, en la copia seguirá pendiente. Para ver los cambios en vivo, ambas personas necesitan internet y permiso para editar esos productos en una compra compartida del plan Hogar de EE. UU.")}</p>
<a class="text-link" href="{route('shared', locale)}#copy">{t("See how sharing works on iPhone", "Ver cómo compartir una lista en el iPhone")} →</a></details>'''
    if key == "list":
        help_link = f'''<details><summary>{t("Where did my list go?", "¿Dónde quedó mi lista?")}</summary>
<p>{t("Open this page in the same browser. If you opened a blank list or an example, choose Restore previous list. If you clear browser data, the list can disappear. You can print a copy to keep.",
       "Abre esta página en el mismo navegador. Si abriste una lista en blanco o un ejemplo, elige Recuperar lista anterior. Si borras los datos del navegador, podrías perder tu lista. Imprime una copia para conservarla.")}</p></details>{help_link}'''
    if key == "receipt":
        lang = t("en", "es")
        help_link = f'''<details id="receipt-missing-delivery"><summary>{t("What if the receipt says two cans and only one arrived?", "¿El ticket dice dos latas y solo llegó una?")}</summary>
<p>{t("Keep the two cans on the receipt. Record one can received and one to put away if you can use it.", "Conserva las dos latas en el ticket. Anota que llegó una y, si está en buen estado, guarda una en la despensa.")}</p>
<a class="text-link" href="{route('pickup', locale)}#meal-count">{t("See what dinner still needs", "Revisa qué falta para la cena")} →</a></details>
<details id="receipt-list" data-language-detail><summary>{t("Can I use a receipt to make my next shopping list?", "¿Me sirve el ticket para hacer la próxima lista del súper?")}</summary>
<p>{t("On iPhone, review the receipt and save the food you brought home. Check what’s still in your pantry before writing your next list. If you bought six eggs and have two left, add four when a recipe needs six.",
       "En el iPhone, revisa el ticket y guarda los alimentos que llegaron a casa. Antes de hacer la lista, revisa tu despensa. Si compraste seis huevos y quedan dos, anota cuatro si tu receta pide seis.")}</p>
<a class="text-link" href="{route('list', locale)}#worksheet">{t("Write a separate list in this browser", "Haz otra lista en este navegador")} →</a></details>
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
        opening = stories.tool_intro(locale, " ".join(page.headline).strip(), page.intro, action,
            css_class="fg-hero" + (" fg-compact" if key != "recipes" else ""), visual=hero_visual, tool_key=key)
    links = f'''<nav class="fg-related" aria-labelledby="more-guides"><h2 id="more-guides">{next_heading}</h2>{related}</nav>'''
    return f'''<article class="fg fg-{key}"><div class="wrap">
{opening}
{sheet}{links if key == "list" else ""}
{example}{recipe_imports(locale) if key == "recipes" else ""}
{grocery_story(key, locale) if key == "pantry" else ""}
<section class="fg-workflow" aria-labelledby="workflow-title"><div class="fg-workflow-copy">
<p class="fg-proof-label">{preview_label}</p><h2 id="workflow-title">{escape(page.steps_heading)}</h2><ol>{steps}</ol>{week_note}</div>
{workflow_art}</section>
{example_card("smaller-dinner", locale) if key == "meals" else example_card("receipt-again", locale) if key == "receipt" else ""}{receipt_next_trip(locale) if key == "receipt" else ""}
<section class="fg-faq" aria-labelledby="followup-title"><h2 id="followup-title">{t("Common questions", "Dudas frecuentes")}</h2>
<div>{answers}{help_link}</div></section>
{links if key != "list" else ""}
{stories.guide_end(locale, key) if key == "receipt" else ""}
</div></article>{'<script type="module" src="/assets/field-guide-tools.js"></script>' if key in ("list", "pantry", "recipes") else ""}'''
