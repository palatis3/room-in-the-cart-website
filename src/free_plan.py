"""The private Free plan and a first grocery trip on iPhone."""
from html import escape

from responsive_media import screen_sources
from routes import label, local, route


def free_list_sharing(locale):
    return local(locale,
        "With Free, you can send a dated copy. Checking off an item later won’t change the other person’s copy. In a U.S. household, look for “Choose adult and rows” on a shared trip. If you see it, the assigned shopper can share selected items with one other eligible adult. Both can mark those items live. Only the assigned shopper checks out.",
        "Con el plan gratis puedes mandar una copia con fecha. Si después marcas un producto, la copia de la otra persona sigue igual. En una compra compartida de un hogar de Estados Unidos, busca «Elegir la persona y los artículos». Si aparece, quien tiene la compra a su cargo puede compartir productos con otra persona adulta autorizada. Ambas pueden marcarlos en tiempo real. Solo paga quien tiene la compra a su cargo.")


def metadata(locale):
    return (
        local(locale, "Free grocery list and meal planning on iPhone", "Lista del súper y plan de comidas gratis para iPhone"),
        local(locale, "Use a private grocery list offline, plan dinners from the pantry and compare whole-pack costs on iPhone. See what Free includes in the U.S. and Mexico.",
              "Haz tu lista del súper sin conexión, planea cenas con lo que tienes y compara paquetes en pesos. Consulta qué incluye el plan gratuito para iPhone en México."),
    )


def plan_choices(locale):
    """The two iPhone plan jobs, in the same order on both comparison pages."""
    choices = (
        (local(locale, "Free", "Plan gratis"),
         local(locale, "One dinner at a time", "Una cena a la vez"),
         local(locale, "Plan individual meals, keep one dinner to repeat and shop from a private offline list.",
               "Planea cenas, guarda una para repetir y lleva tu lista privada al súper sin conexión.")),
        (local(locale, "Household Annual", "Plan Hogar anual"),
         local(locale, "A week you can reuse", "Un menú para repetir"),
         local(locale, "Save a week you like. If you skip a dinner next time, review which groceries can come off the list. The person doing the shopping confirms the change.",
               "Guarda un menú que les haya gustado. Si la próxima vez quitan una cena, revisen qué ingredientes sobran en la lista. Quien haga el súper confirma el cambio.")),
    )
    return "".join(f'<div class="plan-choice-row"><p class="plan-choice-label">{plan}</p><h3>{job}</h3><p>{description}</p></div>'
                   for plan, job, description in choices)


def render(locale):
    def t(en, es):
        return local(locale, en, es)

    def link(key, caption, fragment="", style=""):
        return f'<a class="{style}" href="{route(key, locale)}{fragment}">{escape(caption)}</a>'

    alt = t("Black beans on the iPhone list. Two of three cans are picked and one is still needed.",
            "Frijoles negros en la lista del iPhone. Hay dos de tres latas en el carrito y falta una.")
    stem = "08-beans-partial"
    screen = screen_sources(locale, stem, "(max-width: 48rem) 64vw, 18rem")
    list_button = link("list", t("Make a grocery list in my browser", "Hacer mi lista del súper en la web"), "#worksheet", "button")
    availability = link("home", t("Check iPhone availability", "Consultar el lanzamiento para iPhone"), "#hp-app-title")

    jobs = (
        (t("Keep a private list", "Lleva tu lista privada"),
         t("Your first shopping list works offline on iPhone without an account. Enter two shelf prices to see which pack costs less for the amount you need.",
           "Tu primera lista funciona en el iPhone sin conexión ni cuenta. Anota dos precios del estante para ver con qué paquete pagas menos por la cantidad que necesitas."),
         link("calculator", t("Compare two packs in my browser", "Comparar dos paquetes en la web"))),
        (t("Track food at home", "Lleva la cuenta de tu despensa"),
         t("Keep a count for the pantry, fridge or freezer. If you have six tortillas and set aside two for lunch, four are free for dinner.",
           "Anota lo que hay en la alacena, el refri o el congelador. Si tienes seis tortillas y apartas dos para mañana, te quedan cuatro para la cena."),
         link("food", t("See how to set food aside on iPhone", "Ver cómo apartar alimentos en el iPhone"), "#pantry-dinner")),
        (t("Plan meals and save one dinner", "Planea tus comidas y guarda una cena"),
         t("Plan as many individual dinners as you need. Pick the date, adjust servings and add the missing ingredients to the same list one dinner at a time. Bookmark ideas on this phone and choose one dinner as a shortcut to repeat.",
           "Elige las cenas que necesites. Asigna un día y las porciones a cada una y agrega los ingredientes que te faltan a una misma lista, una cena a la vez. Puedes marcar varias ideas como favoritas y elegir una cena para repetirla fácilmente."),
         link("library", t("See how to keep a recipe on iPhone", "Ver cómo guardar una receta en el iPhone"), "#recipe-review")),
    )
    offline_help = t("https://help.roominthecart.com/support?lang=en#offline-en",
                     "https://help.roominthecart.com/support?lang=es#offline-es")
    faqs = (
        ("free-offline-list", t("Can I use my list in a store with no signal?", "¿Puedo usar mi lista si no hay señal en el súper?"),
         t("Yes. Open your private list in Shop, arrange the aisles and mark the quantities you picked. If someone else is shopping, you can send a dated copy of the remaining items when you have a way to send it.",
           "Sí. Abre tu lista privada en Compras, acomoda los pasillos y marca cuánto llevas de cada producto. Si otra persona va al súper, puedes mandarle una copia con fecha de lo que falta cuando tengas cómo enviarla."),
         f'<nav class="guide-jumps" aria-label="{t("Offline list help", "Ayuda para usar la lista sin conexión")}">'
         f'<a href="{offline_help}">{t("See all offline tools and alternatives", "Consulta qué funciona sin conexión")}</a>'
         f'{link("shared", t("See what an iPhone list copy contains", "Ve qué incluye una copia enviada desde el iPhone"), "#copy")}</nav>'),
        ("free-confirm-putaway", t("Do picked groceries go straight into the pantry?", "¿Lo que marco en el carrito pasa a la despensa?"),
         t("When you unpack, enter what arrived and what you still have. If you brought home two cans and used one for lunch, record two received and one for the pantry.",
           "Al guardar la compra, anota lo que llegó y cuánto queda. Si trajiste dos latas y usaste una para la comida, registra dos recibidas y una para la despensa."),
         link("receipt", t("Follow the receipt into the pantry", "Sigue el recorrido del ticket a la despensa"))),
        ("free-saved-prices", t("Can I check what I paid last time?", "¿Dónde consulto lo que pagué la vez pasada?"),
         t("In History, search for a saved pack comparison by item. You can reopen it, enter the prices you see today and save the new version. Enter the chosen price separately on your grocery list.",
           "En Historial, busca el producto en tus comparaciones guardadas. Abre la anterior, anota los precios de hoy y guarda la nueva versión. El precio elegido se anota por separado en tu lista del súper."),
         link("features", t("Find a saved comparison", "Busca una comparación guardada"), "#saved-comparisons")),
    )
    faq_rows = "".join(f'<details id="{anchor}" data-language-detail><summary>{question}</summary><p>{answer}</p>{action}</details>' for anchor, question, answer, action in faqs)
    job_rows = "".join(f'<div><dt>{name}</dt><dd><p>{description}</p>{action}</dd></div>' for name, description, action in jobs)
    return f'''<article class="free-plan wrap">
<nav class="free-breadcrumb" aria-label="{t("Breadcrumb", "Ruta de navegación")}">{link("home", label("home", locale))}<span aria-hidden="true"> / </span><span aria-current="page">{label("free", locale)}</span></nav>
<div class="free-intro">
<header class="free-heading"><p class="free-kicker">{t("Free plan · iPhone preview", "Plan gratis · Avance para iPhone")}</p>
<h1>{t("A <em>private grocery list,</em> free on iPhone", "Tu <em>lista privada</em> del súper, gratis en el iPhone")}</h1>
<p class="free-lead">{t("Only two cans left on the shelf? On iPhone, mark the two you found and keep the third on your list, even in an aisle with no signal.", "¿Buscabas tres latas y solo encontraste dos? En el iPhone puedes marcar las dos que llevas y dejar la tercera pendiente, aunque no haya señal en el súper.")}</p>
<div class="free-now">{list_button}<p>{t("Start a free list here today. You don’t need an account. This list stays in your browser, and the iPhone app has its own list.", "Puedes empezar aquí sin costo y sin cuenta. La lista se guarda en este navegador. La app para iPhone tiene su propia lista.")}</p></div>
<p class="free-release">{t("The free iPhone app is planned for the U.S. and Mexico. Its release date hasn’t been announced.", "En México llegará primero el plan gratis para iPhone. Aún no se ha anunciado la fecha. Puedes usar la lista web desde ahora.")} {availability}</p><nav class="guide-jumps" aria-label="{t("In this guide", "En esta guía")}">
{link("free", t("Compare Free and Household", "Comparar el plan gratis y el plan Hogar"), "#free-household")}
{link("free", t("What Free includes", "Qué incluye el plan gratis"), "#free-tools")}
{link("free", t("Using the list offline", "Usar la lista sin conexión"), "#free-offline-list")}</nav></header>
<figure class="free-screen"><a data-zoom href="/assets/screens/{locale}/{stem}.webp" data-zoom-alt="{escape(alt)}" aria-label="{t("Enlarge the iPhone list", "Ampliar la lista del iPhone")}">
<img {screen} width="1206" height="2622" alt="{escape(alt)}">
<span>{t("Enlarge the iPhone list", "Ampliar la lista del iPhone")} <span aria-hidden="true">↗</span></span></a>
<figcaption>{t("Black beans after the first stop. One can left to buy.", "Frijoles negros después de la primera parada. Falta una lata.")}</figcaption></figure>
<section class="free-example" id="free-example" aria-labelledby="free-example-title"><h2 id="free-example-title">{t("Three cans on the list. Two on the shelf.", "Tres latas en la lista. Dos en el estante.")}</h2>
<p>{t("You need two cans of black beans for tonight’s tostadas and one for tomorrow’s soup. Only two cans are on the shelf.", "Necesitas dos latas de frijoles negros para las tostadas de hoy y una para la sopa de mañana. En el estante solo quedan dos.")}</p>
<p>{t("Open the beans on your iPhone list and choose <strong>Pick part</strong>. Enter two cans. The third can stays on the list for the next store.", "Abre los frijoles en tu lista del iPhone y toca <strong>Agregar una parte</strong>. Anota las dos latas que llevas. La tercera queda en la lista para la siguiente tienda.")}</p>
{link("shopping", t("Follow this iPhone shopping trip", "Seguir el ejemplo de compra en el iPhone"), "#aisle-title")}</section>
</div>
<section class="free-change" id="free-household" aria-labelledby="free-household-title"><h2 id="free-household-title">{t("One dinner or a saved week?", "¿Una cena o un menú para repetir?")}</h2>
<div class="free-comparison">{plan_choices(locale)}
<p class="free-market">{t("Household Annual covers up to two named adult planners in total. The planned U.S. App Store price is USD 49.99 per year. Apple shows the final price before purchase.", "En México todavía no se puede contratar el plan Hogar. El plan de Estados Unidos incluye hasta dos lugares a nombre de personas adultas. Su precio previsto es de USD 49.99 al año.")}</p>
{link("household", t("See what changes when you skip two dinners", "Ver qué cambia al quitar dos cenas del menú de ejemplo de EE. UU."), "#saved-week")}
<details data-language-detail id="free-share-list"><summary>{t("Can I share a list with Free?", "¿Puedo compartir mi lista con el plan gratis?")}</summary>
<p>{free_list_sharing(locale)}</p>
{link("shared", t("See how shared picking works", "Ver cómo funciona la compra compartida"), "#picking")}</details></div></section>
<section class="free-tools" id="free-tools" aria-labelledby="free-tools-title"><h2 id="free-tools-title">{t("What you can do with Free", "Qué puedes hacer con el plan gratis")}</h2><dl>{job_rows}</dl></section>
<section class="free-tools free-questions" id="free-questions" aria-labelledby="free-faq-title"><h2 id="free-faq-title">{t("Using Free on iPhone", "Cómo usar el plan gratis en el iPhone")}</h2><div>{faq_rows}</div></section>
</article>'''
