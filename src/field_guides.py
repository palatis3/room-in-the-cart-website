"""Product pages and printable kitchen worksheets for the two marketing locales."""
from dataclasses import dataclass
from html import escape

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
            "Grocery list for the store",
            "Make a grocery list without an account on iPhone. Keep track of partial quantities across two stores, or print a grocery checklist by aisle.",
            "Grocery list", "Make a grocery list for your next trip",
            "Start with three cans of beans. If the first store has two, your list can remember the last can for the next stop.",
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
            "Lista de compras para el súper",
            "Haz tu lista de compras en iPhone sin crear una cuenta. Anota lo que llevas de cada tienda o imprime una lista por pasillos.",
            "Lista de compras", "Haz tu lista del súper",
            "Necesitas tres latas de frijoles. Si en la primera tienda solo encuentras dos, puedes dejar la tercera pendiente para la siguiente parada.",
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
            "Pantry inventory", "Start your pantry inventory with one shelf",
            "You can count six eggs in a carton. An open bag of oats may be about half full. Both observations belong on a useful pantry list.",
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
            "Inventario de despensa", "Empieza por una repisa de tu despensa",
            "En el cartón puedes contar seis huevos. En una bolsa abierta de avena, quizá quede cerca de la mitad. Ambas cosas te sirven para planear la comida.",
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
            "Meal planner for dinner and leftovers",
            "Plan a dinner with food you have, set aside tomorrow’s lunch and see which ingredients to add to the list in a worked taco-night example.",
            "Meal planner", "Plan dinner and set aside tomorrow’s lunch",
            "Taco night takes eight tortillas. You have eight at home, but two are for tomorrow’s lunch. Dinner starts with six.",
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
            (("Can I plan without a subscription?", "Yes. Free includes manual dinner planning and one reusable dinner. Household adds tools for comparing several dinners and reusing dinner rotations. The annual plan is planned for the US first."),
             ("What if dinner is already cooked?", "Count what is left and set aside the portions you want to keep. If four portions remain and two are for lunch, the next dinner can use two."))),
        "es-MX": Guide(
            "Plan de comidas para la semana",
            "Planea la cena con lo que tienes, aparta comida para mañana y calcula qué agregar a la lista del súper con un ejemplo de tacos para cuatro.",
            "Plan de comidas", "Planea la cena y aparta comida para mañana",
            "Para los tacos necesitas ocho tortillas. Tienes ocho en casa, pero dos son para mañana. Para la cena te quedan seis.",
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
            (("¿Puedo planear la cena gratis?", "Sí. El plan gratuito incluye planeación manual y una cena que puedes volver a usar. Household agrega herramientas para comparar varias cenas y repetir un menú. La suscripción anual está prevista primero para Estados Unidos."),
             ("¿Qué hago con lo que ya cociné?", "Cuenta lo que sobró y aparta las porciones que quieras guardar. Si hay cuatro porciones y apartas dos para mañana, quedan dos para otra cena."))),
    },
    "recipes": {
        "en-US": Guide(
            "Saved recipes and grocery lists",
            "Save a family recipe on iPhone, choose the ingredients you need for dinner and keep the original recipe to use again.",
            "Recipes", "Turn a recipe into a grocery list",
            "Save the tacos you make on weeknights. The recipe keeps every ingredient, and today’s shopping list can hold just the ones you need.",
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
            (("Can I use a recipe link?", "Import a public HTTPS recipe link from the recipe tools. The iPhone reads recipe data provided by that page. If it cannot read the recipe, type or paste it and review the result."),
             ("Can I bring in my Paprika recipes?", "Select your exported .paprikarecipes file in the recipe import tools. Review the drafts before saving. Choose what to buy when you decide which recipe to cook."))),
        "es-MX": Guide(
            "Recetas guardadas y lista de compras",
            "Guarda una receta familiar en iPhone. Revisa sus ingredientes, elige qué necesitas para la cena y conserva la receta completa.",
            "Recetas", "Haz tu lista de compras a partir de una receta",
            "Guarda la receta de los tacos que preparas entre semana. Conserva todos los ingredientes y agrega a la lista del súper solo lo que necesitas hoy.",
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
            (("¿Puedo usar el enlace de una receta?", "En las herramientas de recetas, pega un enlace público que empiece con HTTPS. El iPhone lee los datos de receta que ofrece la página. Si no puede leerlos, escribe o pega la receta y revisa el resultado."),
             ("¿Puedo usar mis recetas de Paprika?", "Elige el archivo .paprikarecipes que exportaste. Revisa los borradores antes de guardarlos. Puedes elegir qué comprar después, cuando decidas qué receta vas a cocinar."))),
    },
    "receipt": {
        "en-US": Guide(
            "Check a grocery receipt before updating your pantry",
            "Compare the receipt with what came home. Correct the quantity, skip fees and store only the food you can actually use.",
            "Receipt to pantry", "Check the bags before you update the pantry",
            "The receipt says two cans. The bag holds one. Save the can you unpacked so tonight’s dinner starts with the right amount.",
            "Check a sample receipt", "A strip of receipt paper beside fresh tomatoes and a paper grocery bag.",
            "Three receipt lines, three decisions",
            "Read each line while unpacking. A food you bought, what arrived and what you can use may be different amounts.",
            ("Receipt line", "In the kitchen", "Save to pantry"),
            (("Beans · 2 cans", "1 can arrived", "1 can"), ("Avocados · 4", "4 arrived · 1 already eaten", "3 avocados"), ("Bag fee", "A shopping charge", "Skip")),
            "Keep the printed line in the receipt record. Review the amount you received and the amount still usable before adding food to the pantry.",
            "Unpack and review one line at a time",
            (("Choose the receipt", "Take a photo or select a screenshot or supported receipt file. You can also type or paste the item lines. Check the store and purchase date."),
             ("Compare it with the bags", "Match abbreviated lines to the food you recognize. Adjust the received and usable amounts. Skip deposits and fees, and leave any uncertain item for later."),
             ("Preview the pantry changes", "Choose where each food will go and check the preview before confirming. If a price per pound is the only price printed, leave the paid line total open until you can verify it.")),
            "History in the iPhone app includes Receipts and drafts, a saved comparison and private price history.",
            "History keeps receipts and drafts together. You can return to a receipt later to review another item.",
            (("What if I missed one item?", "Reopen the receipt and review the missing line. Check possible duplicate matches before saving again, especially when you use a different photo."),
             ("What if dinner now needs more food?", "Check the remaining quantity and any portions already set aside. Add the missing food to your list or choose a dinner that fits what actually arrived."))),
        "es-MX": Guide(
            "Revisa tu ticket antes de actualizar la despensa",
            "Compara el ticket de compra con lo que llegó en las bolsas. Corrige la cantidad, omite los cargos y guarda los alimentos que puedes usar.",
            "Del ticket a la despensa", "Revisa lo que llegó antes de actualizar tu despensa",
            "El ticket dice dos latas. En la bolsa solo viene una. Registra la que recibiste para planear la cena con la cantidad correcta.",
            "Revisar un ticket de ejemplo", "Una tira de papel de ticket junto a jitomates y una bolsa de papel.",
            "Tres renglones del ticket, tres decisiones",
            "Lee cada renglón mientras guardas la compra. Lo que pagaste, lo que llegó y lo que aún puedes usar pueden ser cantidades distintas.",
            ("En el ticket", "En la cocina", "Para la despensa"),
            (("Frijoles · 2 latas", "Llegó 1 lata", "1 lata"), ("Aguacates · 4", "Llegaron 4 · ya te comiste 1", "3 aguacates"), ("Cargo por bolsa", "Un cargo de la tienda", "Omitir")),
            "Conserva el renglón tal como aparece en el ticket. Revisa cuánto recibiste y cuánto queda antes de agregar alimentos a la despensa.",
            "Revisa la compra mientras la guardas",
            (("Elige el ticket", "Toma una foto o selecciona una captura de pantalla o un archivo compatible. También puedes escribir o pegar los renglones. Revisa la tienda y la fecha de compra."),
             ("Compara el ticket con las bolsas", "Relaciona las abreviaturas con los alimentos que reconozcas. Ajusta cuánto llegó y cuánto se puede usar. Omite los depósitos y cargos, y deja pendientes los productos que necesites revisar."),
             ("Revisa antes de guardar", "Elige dónde guardar cada alimento y revisa los cambios antes de confirmar. Si solo aparece un precio por kilo, deja pendiente el total pagado por ese producto hasta comprobarlo.")),
            "En el Historial del iPhone aparecen recibos y borradores, comparaciones guardadas e historial privado de precios.",
            "En Historial puedes volver a tus recibos y borradores para revisar otro producto más tarde.",
            (("¿Qué hago si me faltó un producto?", "Vuelve a abrir el ticket y revisa el renglón que falta. Comprueba las posibles coincidencias antes de guardar otra vez, sobre todo si usas otra foto."),
             ("¿Qué pasa si ya no alcanza para la cena?", "Revisa cuánto queda y qué porciones están apartadas. Agrega lo que falta a tu lista o elige una cena que puedas preparar con lo que llegó."))),
    },
}


MEDIA = {
    "list": ("02-shopping-list", "04-in-store"),
    "pantry": ("guide-budget", "01-pantry"),
    "meals": ("05-dinners", "07-two-dinner-example"),
    "recipes": ("guide-pantry", "05-dinners"),
    "receipt": ("guide-receipt", "06-history"),
}

RELATED = {
    "list": ("pantry", "calculator"),
    "pantry": ("meals", "receipt"),
    "meals": ("recipes", "calculator"),
    "recipes": ("list", "meals"),
    "receipt": ("pantry", "meals"),
}

LINK_LABELS = {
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
<img src="{src}" width="1206" height="2622" {loading} decoding="async" alt="{escape(alt)}">
<span class="fg-expand" aria-hidden="true">⤢</span></a>'''


def hero_art(key, locale, page):
    stem = MEDIA[key][0]
    if stem.startswith("guide-"):
        return f'''<div class="fg-hero-photo"><img src="/assets/{stem}-720.webp"
width="720" height="450" alt="{escape(page.hero_alt)}" decoding="async" fetchpriority="high"></div>'''
    return f'<div class="fg-hero-screen">{screen_link(stem, locale, page.hero_alt, eager=True)}</div>'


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


def worksheet(key, locale):
    if key not in ("list", "pantry"):
        return ""
    t = lambda en, es: local(locale, en, es)
    if key == "list":
        heading = t("Your grocery checklist", "Tu lista del súper")
        text = t("Edit the sample items, add the quantities you need and check off what you have. Print a copy for the store.",
                 "Cambia los productos del ejemplo, anota cuánto necesitas y marca lo que ya tienes. Imprime una copia para llevar al súper.")
        headings = t(("Picked", "Aisle", "Grocery", "Quantity"), ("Listo", "Pasillo", "Producto", "Cantidad"))
        records = t((("Produce", "Limes", "2"), ("Cupboard", "Black beans", "3 cans"), ("Bakery", "Tortillas", "1 pack"), ("Dairy", "Milk", ""), ("", "", ""), ("", "", "")),
                    (("Frutas y verduras", "Limones", "2"), ("Abarrotes", "Frijoles negros", "3 latas"), ("Tortillería", "Tortillas", "1 paquete"), ("Lácteos", "Leche", ""), ("", "", ""), ("", "", "")))
    else:
        heading = t("Your pantry inventory", "Tu inventario de despensa")
        text = t("Start with one shelf. Replace the sample foods and fill in what you can count. Leave an empty row for the next item.",
                 "Empieza por una repisa. Cambia los alimentos del ejemplo y anota lo que puedas contar. Deja un renglón libre para el siguiente producto.")
        headings = t(("Food", "Location", "Quantity left", "Set aside"), ("Alimento", "Lugar", "Cuánto queda", "Apartado"))
        records = t((("Black beans", "Cupboard", "2 cans", ""), ("Tortillas", "Cupboard", "8", "2 for lunch"), ("Eggs", "Fridge", "", ""), ("", "", "", ""), ("", "", "", ""), ("", "", "", "")),
                    (("Frijoles negros", "Alacena", "2 latas", ""), ("Tortillas", "Alacena", "8", "2 para mañana"), ("Huevos", "Refri", "", ""), ("", "", "", ""), ("", "", "", ""), ("", "", "", "")))
    cells = []
    for index, record in enumerate(records, start=1):
        row_label = t(f"row {index}", f"renglón {index}")
        parts = []
        if key == "list":
            parts.append(f'<td class="fg-picked"><input type="checkbox" aria-label="{headings[0]}, {row_label}"></td>')
        for name, value in zip(headings[-len(record):], record):
            parts.append(f'<td><input type="text" value="{escape(value)}" aria-label="{name}, {row_label}" autocomplete="off"></td>')
        cells.append("<tr>" + "".join(parts) + "</tr>")
    columns = "".join(f'<th scope="col">{name}</th>' for name in headings)
    print_label = t("Print checklist", "Imprimir lista") if key == "list" else t("Print pantry sheet", "Imprimir inventario")
    return f'''<section class="fg-worksheet" id="worksheet" aria-labelledby="worksheet-title">
<h2 id="worksheet-title">{heading}</h2><p>{text}</p><table aria-labelledby="worksheet-title">
<thead><tr>{columns}</tr></thead><tbody>{"".join(cells)}</tbody></table>
<div class="fg-print-actions"><button class="button" type="button" data-print-guide>{print_label}</button>
<span>{t("Edits are for this page visit.", "Los cambios duran mientras estés en esta página.")}</span></div>
<noscript><p>{t("Use your browser’s Print command to print this sheet.", "Usa la opción Imprimir de tu navegador para imprimir esta hoja.")}</p></noscript></section>'''


def render(key, locale):
    page = GUIDES[key][locale]
    t = lambda en, es: local(locale, en, es)
    home = route("home", locale)
    action_target = "#worksheet" if key in ("list", "pantry") else "#example"
    steps = "".join(f'<li><h3>{escape(title)}</h3><p>{escape(body)}</p></li>' for title, body in page.steps)
    answers = "".join(f'<details><summary>{escape(question)}</summary><p>{escape(answer)}</p></details>' for question, answer in page.followup)
    related = "".join(
        f'<a class="fg-related-link" href="{route(dest, locale)}">{local(locale, *LINK_LABELS[dest])}<span aria-hidden="true">→</span></a>'
        for dest in RELATED[key]
    )
    help_link = ""
    if key == "receipt":
        lang = t("en", "es")
        help_link = f'''<a class="text-link" href="https://help.roominthecart.com/support?lang={lang}#receipt-draft-{lang}">
{t("Get help with a receipt draft", "Consultar la ayuda para borradores de tickets")}</a>'''
    return f'''<article class="fg fg-{key}"><div class="wrap">
<nav class="fg-breadcrumb" aria-label="{t("Breadcrumb", "Ruta de navegación")}"><a href="{home}#guides">{t("Field guides", "Guías")}</a>
<span aria-hidden="true">/</span><span aria-current="page">{escape(page.topic)}</span></nav>
<header class="fg-hero"><div class="fg-hero-copy"><h1>{escape(page.headline)}</h1>
<p>{escape(page.intro)}</p><a class="button" href="{action_target}">{escape(page.action)} <span aria-hidden="true">↓</span></a></div>
{hero_art(key, locale, page)}</header>
{example_table(page)}
<section class="fg-workflow" aria-labelledby="workflow-title"><div class="fg-workflow-copy">
<h2 id="workflow-title">{escape(page.steps_heading)}</h2><ol>{steps}</ol></div>
<figure class="fg-device"><div class="fg-device-stage">{screen_link(MEDIA[key][1], locale, page.screen_alt)}</div>
<figcaption>{escape(page.screen_caption)}</figcaption></figure></section>
{worksheet(key, locale)}
<section class="fg-faq" aria-labelledby="followup-title"><h2 id="followup-title">{t("Common questions", "Dudas frecuentes")}</h2>
<div>{answers}{help_link}</div></section>
<nav class="fg-related" aria-labelledby="more-guides"><h2 id="more-guides">{t("More kitchen guides", "Más guías para tu cocina")}</h2>{related}</nav>
</div></article>'''
