"""The private Free plan and a first grocery trip on iPhone."""
from html import escape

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


def plan_choices(locale, *, household=False):
    """Keep the plan limits, eligibility and sharing rules together at either entry point."""
    def t(en, es):
        return local(locale, en, es)

    anchor = "hh-plans" if household else "free-household"
    sharing = "hh-free-picking" if household else "free-share-list"
    free_target = route("free", locale) if household else "#free-tools"
    week_target = "#saved-week" if household else route("household", locale) + "#saved-week"
    return f'''<section class="plan-comparison {"hh-compare" if household else "free-change"}" id="{anchor}" aria-labelledby="{anchor}-title">
<h2 id="{anchor}-title">{t("One dinner or <em>a saved week?</em>", "¿Una cena o <em>un menú semanal?</em>")}</h2>
<div class="plan-choice-row">
<p class="plan-choice-label">{t("Free", "Plan gratis")}</p>
<h3>{t("One dinner at a time", "Una cena a la vez")}</h3>
<p>{t("Plan as many dinners as you like. Save one to repeat, shop from your private list offline and send a dated copy. Later checkmarks won’t update that copy.", "Planea todas las cenas que quieras. Guarda una para repetirla, usa tu lista privada sin conexión y manda una copia con fecha. Si marcas algo después, la copia sigue igual.")}</p>
<p class="plan-limit">{t("Planned for iPhone in the U.S. and Mexico. No subscription needed.", "Previsto para iPhone en México y Estados Unidos. Sin suscripción.")}</p>
<a href="{free_target}">{t("Explore Free on iPhone", "Conoce el plan gratis para iPhone")} <span aria-hidden="true">→</span></a></div>
<div class="plan-choice-row plan-annual">
<p class="plan-choice-label">{t("Household Annual", "Plan Hogar anual")}</p>
<h3>{t("A week you can reuse", "Un menú para repetir")}</h3>
<p>{t("Save a week of dinners together. If you skip a night, review what you still need for the other meals. The assigned shopper confirms the list changes.", "Guarden el menú de la semana. Si cancelan una cena, revisen qué hace falta para las demás comidas. Quien está a cargo del súper confirma los cambios en la lista.")}</p>
<p class="plan-limit free-market">{t("The planned U.S. App Store price is USD 49.99 per year for up to two named adult planners. Unavailable in Mexico.", "En México todavía no se puede contratar. En la App Store de Estados Unidos se prevé un precio de USD 49.99 al año para hasta dos personas adultas con acceso a su nombre.")}</p>
<a href="{week_target}">{t("Try skipping two dinners", "Prueba quitar dos cenas del menú")} <span aria-hidden="true">→</span></a></div>
<details id="{sharing}" data-language-detail><summary>{t("Can two people check off items with Free?", "¿Dos personas pueden marcar productos con el plan gratis?")}</summary>
<p>{free_list_sharing(locale)}</p>
<a href="{route("shared", locale)}#picking">{t("See who can edit a shared trip", "Ver quién puede editar una compra compartida")}</a></details></section>'''


def render(locale):
    def t(en, es):
        return local(locale, en, es)

    def link(key, caption, fragment="", style=""):
        return f'<a class="{style}" href="{route(key, locale)}{fragment}">{escape(caption)}</a>'

    alt = t("Black beans on the iPhone list. Two of three cans are picked and one is still needed.",
            "Frijoles negros en la lista del iPhone. Hay dos de tres latas en el carrito y falta una.")
    stem = "08-beans-partial"
    screen = f"/assets/screens/{locale}/{stem}"
    list_button = link("list", t("Make a free list in my browser", "Hacer mi lista gratis en la web"), "#worksheet", "button")
    availability = link("home", t("Check iPhone availability", "Consultar el lanzamiento para iPhone"), "#hp-app-title")

    jobs = (
        (t("Save taco night", "Guarda la cena de tacos"),
         t("Choose the date and servings. Add missing ingredients one dinner at a time. You can bookmark several ideas on your phone and keep one dinner as a shortcut.",
           "Elige el día y las porciones. Agrega lo que falte, una cena a la vez. Puedes marcar varias ideas como favoritas y guardar una cena como acceso directo."),
         link("library", t("Save a recipe on iPhone", "Guardar una receta en el iPhone"), "#recipe-review")),
        (t("Set lunch aside", "Aparta el almuerzo"),
         t("Count what’s in the pantry, fridge or freezer. If you have eight tortillas and save two for lunch, six are available for tacos.",
           "Cuenta lo que hay en la alacena, el refri o el congelador. Si tienes ocho tortillas y apartas dos para el almuerzo, te quedan seis para los tacos."),
         link("food", t("Set food aside on iPhone", "Apartar alimentos en el iPhone"), "#pantry-dinner")),
        (t("Compare packs in the aisle", "Compara paquetes en el súper"),
         t("Enter two shelf prices to see which size costs less for the number of tortillas you need.",
           "Anota dos precios del estante para ver con qué paquete pagas menos por las tortillas que necesitas."),
         link("calculator", t("Compare packs in my browser", "Comparar paquetes en la web"))),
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
<h1>{t("Save taco night. <em>Shop offline.</em>", "Guarda tu cena. <em>Haz el súper sin señal.</em>")}</h1>
<p class="free-lead">{t("Save one dinner to repeat. Shop offline with your private list. Share a dated copy of what’s left to buy. It won’t update when you check things off.", "Guarda una cena para repetirla. Usa tu lista privada sin conexión y manda una copia con fecha de lo que falta. Si marcas más productos, la copia sigue igual.")}</p>
<div class="free-now">{list_button}<p>{t("No account needed. Your browser list stays here, separate from the iPhone app.", "Sin cuenta. Tu lista se queda en este navegador. La app para iPhone tiene su propia lista.")}</p></div>
<p class="free-release">{t("The free iPhone app is planned for the U.S. and Mexico. No release date yet.", "La app gratuita para iPhone llegará a México y Estados Unidos. Aún no hay fecha.")} {availability}</p>
<nav class="guide-jumps" aria-label="{t("In this guide", "En esta guía")}">
{link("free", t("Compare Free and Household", "Comparar el plan gratis y el plan Hogar"), "#free-household")}
{link("free", t("Using the list offline", "Usar la lista sin conexión"), "#free-offline-list")}</nav></header>
<section class="free-example" id="free-example" aria-labelledby="free-example-title">
<p class="free-kicker">{t("On the iPhone list", "En la lista del iPhone")}</p>
<h2 id="free-example-title">{t("Two cans for tacos. One for soup.", "Dos latas para los tacos y una para la sopa.")}</h2>
<p>{t("Only two cans of black beans are on the shelf. Choose <strong>Pick part</strong> and enter two. The can for tomorrow’s soup stays on the list.", "Solo quedan dos latas de frijoles negros en el estante. Toca <strong>Agregar una parte</strong> y anota dos. La lata para la sopa de mañana sigue en la lista.")}</p>
<figure class="free-screen"><a data-zoom href="{screen}.webp" data-zoom-alt="{escape(alt)}">
<img src="{screen}-guide-detail.webp" width="1122" height="{t(335,377)}" alt="{escape(alt)}">
<span>{t("See the full iPhone list", "Ver la lista completa del iPhone")} <span aria-hidden="true">↗</span></span></a></figure>
<p>{t("Send Ana a dated copy when you’re back online. If you find the last can and check it off, <strong>Ana’s copy still shows one can.</strong>", "Cuando vuelvas a tener señal, mándale a Ana una copia con fecha. Si luego encuentras la última lata y la marcas, <strong>en la copia de Ana sigue faltando una.</strong>")}</p>
{link("shopping", t("Follow this shopping trip", "Seguir esta compra en el iPhone"), "#aisle-title")}</section>
</div>
{plan_choices(locale)}
<section class="free-tools" id="free-tools" aria-labelledby="free-tools-title"><h2 id="free-tools-title">{t("What you can do with Free", "Qué puedes hacer con el plan gratis")}</h2><dl>{job_rows}</dl></section>
<section class="free-tools free-questions" id="free-questions" aria-labelledby="free-faq-title"><h2 id="free-faq-title">{t("Using Free on iPhone", "Cómo usar el plan gratis en el iPhone")}</h2><div>{faq_rows}</div></section>
</article>'''
