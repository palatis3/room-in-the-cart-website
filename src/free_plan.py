"""The private Free plan and a first grocery trip on iPhone."""
from html import escape

from routes import label, local, route


def free_list_sharing(locale):
    return local(locale,
        "With Free, if you check off milk after sending the list, the other person still sees milk to buy. Send a new copy to show what changed. On a Household trip, look for “Choose adult and rows” in “Live shared list.” If you see it, pick an adult with access to the trip and the items to share. If either of you checks off the shared milk, both of you see the checkmark. Only the assigned shopper checks out.",
        "Con el plan gratis, si marcas la leche después de enviar la lista, la otra persona todavía la ve como pendiente. Manda otra copia para mostrar el cambio. En una compra del plan Hogar, busca «Elegir la persona y los artículos» en «Lista compartida en tiempo real». Si ves esa opción, elige a una persona adulta con acceso a la compra y los productos que compartirán. Si cualquiera de las dos marca la leche compartida, ambas la verán marcada. Solo paga quien tiene la compra a su cargo.")


def metadata(locale):
    return (
        local(locale, "Compare Free and Household iPhone plans", "Compara el plan gratis y el plan Hogar para iPhone"),
        local(locale, "See which iPhone plan fits your kitchen. Compare private pantry and grocery lists with shared dinner planning, annual pricing and availability in the U.S. and Mexico.",
              "Compara la despensa y la lista privada con el menú semanal para dos personas. Consulta el precio anual y qué plan llegará a México y Estados Unidos."),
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
<div class="plan-storefront"{'' if household else ' id="iphone-availability"'}><fieldset class="plan-market"><legend>{t("App Store country", "País de la App Store")}</legend>
<label><input type="radio" name="plan-country" value="us"{t(" checked", "")}> {t("United States", "Estados Unidos")}</label>
<label><input type="radio" name="plan-country" value="mx"{t("", " checked")}> {t("Mexico", "México")}</label></fieldset>
<div class="plan-market-result" role="status" aria-atomic="true">
<p data-country="us"><strong>{t("Household Annual is planned at USD 49.99 per year in the U.S.", "En Estados Unidos, el precio previsto del plan Hogar es de USD 49.99 al año.")}</strong>
{t("Free is also planned for iPhone. No release date yet.", "El plan gratis también está previsto para iPhone. Aún no hay fecha.")}</p>
<p data-country="mx"><strong>{t("Free is planned for iPhone in Mexico.", "El plan gratis llegará a México.")}</strong>
{t("You can’t buy Household in the Mexico App Store. No release date yet.", "En la App Store de México no puedes contratar Hogar. Aún no hay fecha de lanzamiento.")}</p></div>
<details id="cross-border-invite" data-language-detail><summary>{t("Can an adult in the Mexico App Store join a U.S. household?", "¿Puedo unirme a un hogar de EE. UU. si mi App Store es la de México?")}</summary>
<p>{t("Yes. Accept the household’s invitation in the app. You can ask for groceries without a paid spot if the trip allows requests and you have permission. To plan dinners together, ask the person who pays for Household to give you one of the two spots.", "Sí. Acepta la invitación al hogar en la app. Puedes pedir productos sin ocupar un lugar de pago si la compra admite solicitudes y tienes permiso. Para planear cenas en equipo, pídele a quien paga el plan Hogar que te asigne uno de los dos lugares.")}</p></details>
<div class="free-now"><a class="button" href="{route("list", locale)}#worksheet">{t("Try a free list in your browser", "Prueba la lista gratis en la web")} <span aria-hidden="true">→</span></a></div></div></header>
<section class="plan-choice-row"><header class="plan-card-head"><div><p class="plan-choice-label">{t("On your own iPhone", "En tu iPhone")}</p>
<h3>{t("Free", "Plan gratis")}</h3></div><img src="/assets/guide-pantry-square.webp" alt="" width="72" height="72" loading="lazy"></header>
<p class="plan-price">{t("No subscription", "Sin suscripción")}</p>
<p class="plan-purpose">{t("Use what’s in your pantry and buy just what’s missing.", "Usa lo que tienes en la despensa y compra solo lo que falta.")}</p>
<ul><li>{t("Save package dates and choose when to get a reminder.", "Guarda las fechas de los envases y elige cuándo recibir un recordatorio.")}</li>
<li>{t("Plan one dinner at a time. Save a favorite to repeat.", "Planea una cena a la vez y guarda una favorita para repetirla.")}</li>
<li>{t("Check off groceries offline. Send a dated copy. If you mark milk later, their copy still shows milk to buy.", "Marca productos sin conexión y manda una copia con fecha. Si después marcas la leche, en la copia sigue pendiente.")}</li></ul>
<div class="plan-choice-links"><a class="plan-story-link" href="{free_target}">{t("See how to keep a missing item on your list", "Ve cómo dejar en la lista lo que falta")} <span aria-hidden="true">→</span></a>
<a href="{route("free", locale)}#free-offline-list">{t("See how to shop offline", "Ve cómo hacer el súper sin conexión")} <span aria-hidden="true">→</span></a></div></section>
<label class="plan-show-example"><input type="checkbox" aria-controls="plan-us-example plan-us-roles"> {t("Show the U.S. Household example", "Ver el ejemplo del plan Hogar en Estados Unidos")}</label>
<section id="plan-us-example" class="plan-choice-row plan-annual"><header class="plan-card-head"><div><p class="plan-choice-label">{t("U.S. subscription", "Suscripción de EE. UU.")}</p>
<h3>{t("Household Annual", "Plan Hogar anual")}</h3></div><img src="/assets/kitchen/basket.webp" alt="" width="72" height="72" loading="lazy"></header>
<p class="plan-price plan-example-price"><small>{t("Planned U.S. price", "Precio previsto en EE. UU.")}</small> USD 49.99 <span>{t("per year", "al año")}</span></p>
<p class="plan-purpose">{t("You can pay for two other adults to plan. If you want to plan too, use one of the two spots.", "Puedes pagar para que otras dos personas adultas planeen. Si tú también quieres planear, ocupa uno de los dos lugares.")}</p>
<ul><li>{t("Plan a week of dinners together and reuse it next week.", "Planeen las cenas de la semana y guarden el menú para usarlo de nuevo.")}</li>
<li>{t("On trips with live sharing, choose an adult and share the milk. When either of you checks it off, both lists update. Only the assigned shopper checks out.", "Si la compra admite una lista en vivo, elige a otra persona adulta y comparte la leche. Cuando una la marca, se actualizan las dos listas. Solo quien lleva la compra paga en caja.")}</li></ul>
<p class="plan-terms">{t("Apple shows the final price. Renews yearly until canceled in Apple Subscriptions.", "Apple muestra el precio final. Se renueva cada año hasta que se cancele en Suscripciones de Apple.")}</p>
<div class="plan-choice-links"><a class="plan-story-link" href="{oats_target}">{t("See how Ana picks a backup for the oats", "Ve cómo Ana elige otra avena")} <span aria-hidden="true">→</span></a>
<a href="{route("shared", locale)}#picking">{t("Try a shared grocery list", "Prueba una lista del súper compartida")} <span aria-hidden="true">→</span></a></div></section>
<section id="plan-us-roles" class="plan-roles"><h3>{t("Who needs a planning seat?", "¿Quién necesita un lugar para planear?")}</h3><dl>{roles_markup}</dl>
</section>
<details id="{sharing}" data-language-detail><summary>{t("Can two people check off items with Free?", "¿Dos personas pueden marcar productos con el plan gratis?")}</summary>
<p>{free_list_sharing(locale)}</p>
<a href="{route("shared", locale)}#sl-access-title">{t("See who can edit a shared trip", "Ver quién puede editar una compra compartida")}</a></details>
<nav class="plan-care" aria-label="{t("Subscription help", "Ayuda con la suscripción")}">
<a href="{restore_help}">{t("Restore a purchase", "Restaurar una compra")}</a>
<a href="{route("household", locale)}#hh-restore">{t("Manage renewal", "Administrar la renovación")}</a></nav></section>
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
<header class="free-heading">
<div><p class="free-kicker">{t("Plans for iPhone · Preview", "Planes para iPhone · Vista previa")}</p>
<h1>{t("Who’s planning dinner?", "¿Quién planea la cena?")}</h1>
<p class="free-lead">{t("Keep your pantry and list on one iPhone with Free. With Household in the U.S., two adults can plan the week together.", "Con el plan gratis, lleva la despensa y la lista en tu iPhone. Con el plan Hogar en EE. UU., dos adultos pueden planear juntos la semana.")}</p>
<nav class="plan-start" aria-label="{t("Explore the plans", "Conoce los planes")}">
{link("free", t("Compare plans", "Ver planes"), "#compare-plans")}
{link("free", t("See a trip", "Ver una compra"), "#free-example")}</nav></div>
<picture class="plan-table-photo"><source media="(min-width: 48rem)" srcset="/assets/taco-table-wide-560.avif"><img src="/assets/taco-table-mobile-200.avif" width="200" height="200" alt=""></picture></header>
{plan_choices(locale)}
<div class="free-story-grid">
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
<section class="free-tools" id="free-tools" aria-labelledby="free-tools-title"><h2 id="free-tools-title">{t("What you can do with Free", "Qué puedes hacer con el plan gratis")}</h2><dl>{job_rows}</dl></section>
</div>
<section class="free-tools free-questions" id="free-questions" aria-labelledby="free-faq-title"><h2 id="free-faq-title">{t("Using Free on iPhone", "Cómo usar el plan gratis en el iPhone")}</h2><div>{faq_rows}</div></section>
</article>'''
