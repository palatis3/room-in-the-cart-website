"""The private Free plan and a first grocery trip on iPhone."""
from html import escape

from routes import label, local, route


def free_list_sharing(locale):
    return local(locale,
        "On Free, send a dated copy. Send a new copy if the list changes. Some U.S. Household trips also offer “Choose adult and rows.” The shopper can pick one adult with access to the trip and the items they’ll share. Both can check off those items live. Only the assigned shopper checks out.",
        "Con el plan gratis, manda una copia con fecha. Si la lista cambia, envía otra copia. Algunas compras del plan Hogar de EE. UU. también ofrecen «Elegir la persona y los artículos». Quien lleva la compra elige a otra persona adulta con acceso y los productos que compartirán. Ambas pueden marcarlos en vivo. Solo paga quien tiene la compra a su cargo.")


def metadata(locale):
    return (
        local(locale, "Compare Free and Household iPhone plans", "Compara el plan gratis y el plan Hogar para iPhone"),
        local(locale, "Compare Free and Household for iPhone by App Store country. See what a private list can do and how adults share shopping and meal planning.",
              "Compara el plan gratis y el plan Hogar para iPhone según el país de tu App Store. Consulta qué incluye la lista privada y cómo se comparte una compra."),
    )


def plan_choices(locale, *, household=False):
    """Keep the plan limits, eligibility and sharing rules together at either entry point."""
    def t(en, es):
        return local(locale, en, es)

    anchor = "hh-plans" if household else "free-household"
    sharing = "hh-free-picking" if household else "free-share-list"
    free_target = route("free", locale) + "#free-example" if household else "#free-example"
    oats_target = "#oats-substitute" if household else route("household", locale) + "#oats-substitute"
    restore_help = t("https://help.roominthecart.com/support?lang=en#restore-en",
                     "https://help.roominthecart.com/support?lang=es#restore-es")

    roles = (
        (t("Purchasing adult", "Quien paga"),
         t("Pays Apple once a year. Can use one of the two planning seats or give both to other adults by name.",
           "Paga a Apple una vez al año. Puede ocupar uno de los dos lugares para planear o asignar ambos a otras personas adultas por nombre.")),
        (t("Named planner", "Quien tiene un lugar asignado"),
         t("Can save and repeat a week of dinners. Needs permission to join a shared trip. Seeing its budget takes a separate permission.",
           "Puede guardar y repetir el menú de una semana. Necesita permiso para participar en la compra y otro para ver su presupuesto.")),
        (t("Invited adult", "Persona adulta invitada"),
         t("Can ask for groceries if the trip allows requests and they have permission. They can do this without paying or taking a seat. The shopper decides what to buy.",
           "Puede pedir productos si la compra admite solicitudes y tiene permiso. Puede hacerlo sin pagar ni ocupar un lugar. Quien hace el súper decide qué comprar.")),
    )
    roles_markup = "".join(f"<div><dt>{role}</dt><dd>{permissions}</dd></div>" for role, permissions in roles)
    return f'''<section class="plan-comparison {"hh-compare" if household else "free-change"}" id="{anchor}" aria-labelledby="compare-plans">
<header class="plan-compare-head" id="{anchor}-title"><h2 id="compare-plans">{t("Compare Free and Household", "Compara el plan gratis y el plan Hogar")}</h2>
<div class="plan-storefront"><fieldset class="plan-market"><legend>{t("App Store country", "País de la App Store")}</legend>
<label><input type="radio" name="plan-country" value="us"{t(" checked", "")}> {t("United States", "Estados Unidos")}</label>
<label><input type="radio" name="plan-country" value="mx"{t("", " checked")}> {t("Mexico", "México")}</label></fieldset>
<div class="plan-market-result" role="status" aria-atomic="true">
<p data-country="us"><strong>{t("Household Annual is planned at USD 49.99 per year in the U.S.", "En Estados Unidos, el precio previsto del plan Hogar es de USD 49.99 al año.")}</strong>
{t("Free is also planned for iPhone. No release date yet.", "El plan gratis también está previsto para iPhone. Aún no hay fecha.")}</p>
<p data-country="mx"><strong>{t("At launch, Mexico will have the Free iPhone plan only.", "En México, la app llegará solo con el plan gratis.")}</strong>
{t("Paid subscriptions are unavailable in Mexico. No release date yet.", "En México todavía no se puede contratar el plan Hogar. Aún no hay fecha de lanzamiento.")}</p></div>
<a href="{route("list", locale)}#worksheet">{t("Make a free list in your browser today", "Haz hoy tu lista gratis en la web")} <span aria-hidden="true">→</span></a></div></header>
<section class="plan-choice-row"><p class="plan-choice-label">{t("Private planning", "Planificación privada")}</p>
<h3>{t("Free", "Plan gratis")}</h3>
<p class="plan-limit">{t("Free at launch on iPhone in the U.S. and Mexico. No subscription needed.", "Gratis al lanzamiento para iPhone en México y Estados Unidos. Sin suscripción.")}</p>
<ul><li>{t("Use your private grocery list offline.", "Usa tu lista privada sin conexión.")}</li>
<li>{t("Plan one dinner at a time and save one to repeat.", "Planea una cena a la vez y guarda una para repetirla.")}</li>
<li>{t("Send a dated copy of what’s left to buy. The other person can read it without the app. Later checkoffs stay on your list.", "Manda una copia con fecha de lo que falta comprar. La otra persona puede leerla sin la app. Si después marcas algo, su copia sigue igual.")}</li></ul>
<a href="{free_target}">{t("See a private grocery trip", "Ve una compra con la lista privada")} <span aria-hidden="true">→</span></a></section>
<label class="plan-show-example"><input type="checkbox" aria-controls="plan-us-example plan-us-roles"> {t("Show the U.S. Household example", "Ver el ejemplo del plan Hogar en Estados Unidos")}</label>
<section id="plan-us-example" class="plan-choice-row plan-annual"><p class="plan-choice-label">{t("Shared planning · U.S. only", "Planificación compartida · solo en EE. UU.")}</p>
<h3>{t("Household Annual", "Plan Hogar anual")}</h3>
<p class="plan-limit plan-example-price">{t("Planned U.S. price: USD 49.99 per year.", "Precio previsto en Estados Unidos: USD 49.99 al año.")}</p>
<p>{t("Up to two adults can save a week of dinners. Each seat belongs to one named adult. Apple shows the price before purchase. The plan renews each year until the payer cancels.",
"Hasta dos personas adultas pueden guardar un menú semanal. Cada lugar lleva un nombre. Apple muestra el precio antes de la compra. El plan se renueva cada año hasta que quien paga lo cancele.")}</p>
<p>{t("Some shared trips let two people check off items together online. The assigned shopper picks one other adult with trip access and the items both can mark live. Only the assigned shopper checks out.", "Algunas compras permiten marcar productos entre dos con conexión. Quien lleva la compra elige a otra persona adulta con acceso y los productos que ambas pueden marcar. Solo quien lleva la compra paga en caja.")}</p>
<div class="plan-choice-links"><a href="{route("shared", locale)}#picking">{t("Try the live list with three bags of rice", "Prueba la lista en vivo con tres bolsas de arroz")} <span aria-hidden="true">→</span></a>
<a href="{oats_target}">{t("See a shared request for oats", "Ve cómo se pide avena en una compra compartida")} <span aria-hidden="true">→</span></a></div></section>
<section id="plan-us-roles" class="plan-roles"><h3>{t("Who needs a planning seat?", "¿Quién necesita un lugar para planear?")}</h3><dl>{roles_markup}</dl>
<a href="{restore_help}">{t("Already paid? Get help restoring access", "¿Ya pagaste? Consulta cómo recuperar el acceso")} <span aria-hidden="true">↗</span></a></section>
<details id="{sharing}" data-language-detail><summary>{t("Can two people check off items with Free?", "¿Dos personas pueden marcar productos con el plan gratis?")}</summary>
<p>{free_list_sharing(locale)}</p>
<a href="{route("shared", locale)}#picking">{t("See who can edit a shared trip", "Ver quién puede editar una compra compartida")}</a></details></section>
<script src="/assets/plan-country.js" defer></script>'''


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

    jobs = (
        (t("Save taco night", "Guarda la cena de tacos"),
         t("Choose the night and servings. Add what’s missing, one dinner at a time. Bookmark several ideas and pick one dinner to repeat as a shortcut.",
           "Elige la noche y las porciones. Agrega lo que falte, una cena a la vez. Puedes marcar varias ideas como favoritas y elegir una cena como acceso directo para repetirla."),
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
         t("Yes. In Shop, open your private list, put the aisles in walking order and mark how much you picked. When you can send a message again, share a dated copy of what’s left.",
           "Sí. Abre tu lista privada en Compras, ordena los pasillos como los recorres y marca cuánto llevas. Cuando puedas enviar un mensaje, comparte una copia con fecha de lo que falta."),
         f'<nav class="guide-jumps" aria-label="{t("Offline list help", "Ayuda para usar la lista sin conexión")}">'
         f'<a href="{offline_help}">{t("See all offline tools and alternatives", "Consulta qué funciona sin conexión")}</a>'
         f'{link("shared", t("See what an iPhone list copy contains", "Ve qué incluye una copia enviada desde el iPhone"), "#copy")}</nav>'),
        ("free-confirm-putaway", t("Do picked groceries go straight into the pantry?", "¿Lo que marco en el carrito pasa a la despensa?"),
         t("You decide what goes into the pantry when you unpack. If two cans came home and you used one for lunch, record two received and one put away.",
           "Al desempacar, tú eliges qué pasa a la despensa. Si trajiste dos latas y usaste una para el almuerzo, anota que recibiste dos y guardaste una."),
         link("receipt", t("Follow the receipt into the pantry", "Sigue el recorrido del ticket a la despensa"))),
        ("free-saved-prices", t("Can I check what I paid last time?", "¿Dónde consulto lo que pagué la vez pasada?"),
         t("In History, search for the item and open its saved pack comparison. Enter today’s prices and save a new version. If you want that price on your grocery list, enter it there too.",
           "Busca el producto en Historial y abre la comparación guardada. Anota los precios de hoy y guarda la nueva versión. Si quieres que el precio aparezca en tu lista, anótalo también ahí."),
         link("features", t("Find a saved comparison", "Busca una comparación guardada"), "#saved-comparisons")),
    )
    faq_rows = "".join(f'<details id="{anchor}" data-language-detail><summary>{question}</summary><p>{answer}</p>{action}</details>' for anchor, question, answer, action in faqs)
    job_rows = "".join(f'<div><dt>{name}</dt><dd><p>{description}</p>{action}</dd></div>' for name, description, action in jobs)
    return f'''<article class="free-plan wrap">
<nav class="free-breadcrumb" aria-label="{t("Breadcrumb", "Ruta de navegación")}">{link("home", label("home", locale))}<span aria-hidden="true"> / </span><span aria-current="page">{label("free", locale)}</span></nav>
<div class="free-intro">
<header class="free-heading"><p class="free-kicker">{t("Free plan · iPhone preview", "Plan gratis · Vista previa para iPhone")}</p>
<h1>{t("Plan dinner and shop offline", "Planea la cena y compra sin señal")}</h1>
<p class="free-lead">{t("Plan one dinner at a time on your iPhone. Take your private list to the store and check off groceries without a signal. Send a dated copy of what’s left. It won’t update when you check off more items.", "Planea una cena a la vez en tu iPhone. En el súper, marca lo que llevas en tu lista privada aunque no haya señal. Manda una copia con fecha de lo que falta. Si marcas más productos, la copia sigue igual.")}</p>
<p id="iphone-availability" class="free-release">{t("Free at launch in the U.S. and Mexico. No iPhone release date yet.", "El plan será gratis en México y EE. UU. Aún no hay fecha de lanzamiento para iPhone.")}</p>
<div class="free-now">{list_button}<p>{t("Works today without an account. The list stays in this browser.", "Ya funciona sin cuenta. La lista se guarda en este navegador.")}</p></div>
<nav class="guide-jumps" aria-label="{t("In this guide", "En esta guía")}">
{link("free", t("Compare Free and Household", "Comparar el plan gratis y el plan Hogar"), "#compare-plans")}
{link("free", t("Using the list offline", "Usar la lista sin conexión"), "#free-offline-list")}</nav></header>
<section class="free-example" id="free-example" aria-labelledby="free-example-title">
<p class="free-kicker">{t("On the iPhone list", "En la lista del iPhone")}</p>
<h2 id="free-example-title">{t("Two cans for tacos. One for soup.", "Dos latas para los tacos y una para la sopa.")}</h2>
<p>{t("Only two cans of black beans are on the shelf. Choose <strong>Pick part</strong> and enter two. The can for tomorrow’s soup stays on the list.", "Solo quedan dos latas de frijoles negros en el estante. Toca <strong>Agregar una parte</strong> y anota dos. La lata para la sopa de mañana sigue en la lista.")}</p>
<figure class="free-screen"><a data-zoom href="{screen}.webp" data-zoom-alt="{escape(alt)}">
<img src="{screen}-guide-detail.webp" width="1122" height="{t(335,377)}" alt="{escape(alt)}">
<span>{t("See the full iPhone list", "Ver la lista completa del iPhone")} <span aria-hidden="true">↗</span></span></a>
<figcaption>{t("Two cans are in the cart. The list still calls for one more.", "Hay dos latas en el carrito. La lista indica que falta una.")}</figcaption></figure>
<p>{t("Send Ana a dated copy when you’re back online. If you find the last can and check it off, <strong>Ana’s copy still shows one can.</strong>", "Cuando vuelvas a tener señal, mándale a Ana una copia con fecha. Si luego encuentras la última lata y la marcas, <strong>en la copia de Ana sigue faltando una.</strong>")}</p>
{link("shopping", t("Follow this shopping trip", "Seguir esta compra en el iPhone"), "#aisle-title")}</section>
</div>
<section class="free-tools" id="free-tools" aria-labelledby="free-tools-title"><h2 id="free-tools-title">{t("What you can do with Free", "Qué puedes hacer con el plan gratis")}</h2><dl>{job_rows}</dl></section>
{plan_choices(locale)}
<section class="free-tools free-questions" id="free-questions" aria-labelledby="free-faq-title"><h2 id="free-faq-title">{t("Using Free on iPhone", "Cómo usar el plan gratis en el iPhone")}</h2><div>{faq_rows}</div></section>
</article>'''
