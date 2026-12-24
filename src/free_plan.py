"""The private Free plan and a first grocery trip on iPhone."""
from html import escape

from responsive_media import screen_sources
from routes import label, local, route


def free_list_sharing(locale):
    return local(locale,
        "With Free, if you check off milk after sending the list, the other person still sees milk to buy. Send a new copy to show what changed. On a Household trip, look for “Choose adult and rows” in “Live shared list.” If you see it, pick an adult with access to the trip and the items to share. If either of you checks off the shared milk, both of you see the checkmark. Only the assigned shopper checks out.",
        "Con el plan gratis, si marcas la leche después de enviar la lista, la otra persona todavía la ve como pendiente. Manda otra copia para mostrar el cambio. En una compra del plan Hogar, busca «Elegir la persona y los artículos» en «Lista compartida en tiempo real». Si ves esa opción, elige a una persona adulta con acceso a la compra y los productos que compartirán. Si cualquiera de las dos marca la leche compartida, ambas la verán marcada. Solo paga quien tiene la compra a su cargo.")


def metadata(locale):
    return (
        local(locale, "Compare Free and Household iPhone plans", "Compara el plan gratis y el plan Hogar para iPhone"),
        local(locale, "Preview Free for iPhone in the U.S. and Mexico. Compare private lists with Household Annual, the shared plan intended for the U.S. App Store.",
              "El plan gratis para iPhone está previsto en México y EE. UU. Compara la lista privada con el plan Hogar, que solo se ofrecerá en la App Store de EE. UU."),
    )


def plan_scene(locale, stem, alt, *, household=False):
    """Pair a local iPhone screen with the meal it helps plan."""
    stem = "plan-soup" if household else "plan-list"
    alt = local(locale,
        "Tortilla soup has a known subtotal of $3.50. The price of beans is missing.",
        "La sopa de tortilla tiene un subtotal conocido de MXN 25. Falta el precio de los frijoles."
    ) if household else local(locale, "Only tortillas are selected for the list copy.",
                              "Solo se seleccionaron tortillas para la copia de la lista.")
    photo = "plan-soup" if household else "plan-tortillas"
    sources = ", ".join(f"/assets/{photo}-{w}.avif {w}w" for w in (400, 640, 864))
    pear = "plan-pear-together" if household else "plan-pear-free"
    zoom = local(locale, "Enlarge the dinner comparison", "Ampliar la comparación de cenas") if household else local(
        locale, "Enlarge the selection for the list copy", "Ampliar la selección para la copia")
    return f'''<div class="plan-scene">
<picture><source type="image/avif" srcset="{sources}" sizes="(max-width: 768px) 72vw, (max-width: 1350px) 42vw, 555px">
<img class="plan-meal" src="/assets/{photo}-640.webp" width="640" height="640" fetchpriority="high" alt=""></picture>
<a class="plan-enlarge" href="/assets/screens/{locale}/{stem}.webp" data-zoom data-zoom-alt="{escape(alt)}" aria-label="{zoom}">
<span class="plan-device"><img {screen_sources(locale, stem, "(max-width: 768px) 52vw, 260px")} width="{local(locale,1206,1320)}" height="{local(locale,2622,2868)}" alt="{escape(alt)}"></span>
<span class="plan-magnify" aria-hidden="true">
<svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
<path d="M14 4h6v6M20 4l-7 7M10 20H4v-6m0 6 7-7"/></svg></span></a>
<img class="plan-pear" src="/assets/{pear}.webp" width="{780 if household else 624}" height="520" alt=""></div>'''


def plan_detail(url, source, alt, label, *, style="", zoom_alt=None):
    """A focused preview links directly to the original if the viewer is unavailable."""
    classes = f"plan-inspect {style}".strip()
    return f'''<a class="{classes}" data-zoom href="{url}" data-zoom-alt="{escape(zoom_alt or alt)}">
<span class="plan-snippet"><img {source} loading="lazy" decoding="async" alt="{escape(alt)}"></span>
<span class="plan-zoom-label"><svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round">
<circle cx="10" cy="10" r="7"/><path d="m15 15 6 6M7 10h6M10 7v6"/></svg>{escape(label)}</span></a>'''


def quick_plans(locale):
    def t(en, es):
        return local(locale, en, es)

    together = route("household", locale)
    return f'''<nav class="plan-picks" aria-label="{t('Compare by how you shop', 'Elige según cómo haces el súper')}">
<div class="plan-pick plan-pick-free">
<img src="/assets/plan-pear-free.webp" width="624" height="520" alt="">
<span><small>{t("A private list", "Una lista privada")}</small><strong>{t("Free", "Plan gratis")}</strong>
<b>{t("No subscription", "Sin suscripción")}</b></span>
<span>{t("On iPhone, shop offline and send a copy that stays the same.", "En el iPhone, compra sin señal y manda una copia que no cambia.")}</span>
<span class="plan-storefront free-now"><a class="button plan-pick-cta" href="{route("list",locale)}#worksheet">{t("Try a free web list", "Prueba la lista web gratis")} <span aria-hidden="true">→</span></a></span></div>
<a href="{together}" class="plan-pick plan-pick-paid">
<img src="/assets/plan-pear-together.webp" width="780" height="520" alt="">
<span><small>{t("Up to two adult planners", "Hasta dos adultos para planear")}</small><strong>{t("Household", "Hogar")}</strong>
<b>{t("USD 24.99/year", "USD 24.99 al año")}</b></span>
<span>{t("Plan dinners together. Share checkmarks on rows you choose.", "Planeen las cenas. Compartan lo que marcan en los renglones que elijan.")}</span>
<span class="plan-pick-cta">{t("Explore Household", "Conoce Hogar")} <span aria-hidden="true">→</span></span></a>
<a href="#cross-border-invite" class="plan-invite"><strong>{t("Invited by a U.S. household?", "¿Te invitaron desde EE. UU.?")}</strong>
<span>{t("Adults in Mexico can join. Ask for a planning spot to share a menu.", "Puedes unirte si eres mayor de edad. Pide un lugar para planear el menú.")}&nbsp;<b aria-hidden="true">→</b></span></a>
</nav>
<p class="plan-fine">{t("Apple shows the final price. Renews yearly until canceled.", "Apple muestra el precio final. Hogar se renueva cada año hasta que lo canceles.")}</p>
<nav class="plan-paths" aria-label="{t("Plan questions", "Dudas sobre los planes")}">
<a href="#milk-check">{t("What changes on a shared list?", "¿Qué cambia al compartir?")}</a>
<a class="plan-subscribe-link" href="{together}#hh-subscribe">{t("How to subscribe in the U.S.", "Cómo contratar en EE. UU.")}</a>
<a href="{together}#hh-restore">{t("Restore access", "Restaurar acceso")}</a>
</nav>'''


def milk_example(locale):
    def t(en, es):
        return local(locale, en, es)

    return f'''<section class="plan-milk" id="milk-check" aria-labelledby="milk-heading">
<div><p class="free-kicker">{t("Try a shared list", "Prueba una lista compartida")}</p>
<h3 id="milk-heading">{t("Did someone get the milk?", "¿Ya compraron la leche?")}</h3>
<p>{t("You pick up the milk. What will Ana see on her phone?", "Ya tienes la leche en el carrito. ¿Qué verá Ana en su teléfono?")}</p>
<button type="button" data-check-milk data-off="{t("Check off milk","Marcar la leche")}" data-on="{t("Undo checkmark","Desmarcar la leche")}" aria-pressed="false" aria-controls="milk-outcome" hidden>
<span aria-hidden="true">✓</span>{t("Check off milk", "Marcar la leche")}</button></div>
<div id="milk-outcome" aria-live="polite" aria-atomic="true">
<div><strong>{t("Free · Ana’s copy", "Gratis · Copia de Ana")}</strong>
<span class="milk-row"><i aria-hidden="true"></i><span>{t("Milk", "Leche")}</span></span>
<small>{t("Her copy stays the same. Send a new one to show a change.", "Su copia sigue igual. Envíale otra para mostrar un cambio.")}</small></div>
<div><strong>{t("U.S. Household · Live list", "Hogar de EE. UU. · Lista en vivo")}</strong>
<span class="milk-row"><i aria-hidden="true"></i><span>{t("Milk", "Leche")}</span></span>
<small data-before hidden>{t("Try checking off the milk on your list.", "Prueba marcar la leche en tu lista.")}</small>
<small data-after>{t("You both see the checkmark when this row is shared and you’re online.", "Ambos ven la marca cuando comparten ese producto y tienen conexión.")}</small></div>
</div></section>'''


def copy_story(locale):
    def t(en, es):
        return local(locale, en, es)

    base = f"/assets/screens/{locale}/plan-copy"
    alt = t("A private list copy for tortillas, ready to review before sending.",
            "Copia de la lista con fecha y tortillas. Quien la reciba podrá leerla sin la app.")
    return f'''<section class="plan-copy-example" aria-labelledby="copy-title">
<div><p class="free-kicker">{t("Free · Send a copy", "Gratis · Enviar una copia")}</p>
<h2 id="copy-title">{t("Share just the tortillas.", "Comparte solo las tortillas.")}</h2>
<p>{t("Choose what to send and read the message before you send it. Ana can read it without the app.", "Elige las tortillas. Revisa el mensaje antes de enviarlo. Ana puede leerlo sin la app.")}</p>
<a href="{route("shared", locale)}#copy">{t("Compare a copy with a live list", "Compara la copia con una lista en vivo")} <span aria-hidden="true">→</span></a></div>
<a href="{base}.webp" class="copy-proof" data-zoom data-zoom-alt="{escape(alt)}">
<img {screen_sources(locale, "plan-copy", "(max-width: 700px) 86vw, 390px")} width="{t(1206,1320)}" height="{t(1229,1362)}" alt="{escape(alt)}" loading="lazy">
<span>{t("Enlarge the message", "Ampliar el mensaje")}<span aria-hidden="true">&nbsp;↗</span></span></a></section>'''


def plan_market(locale, *, household=False):
    """Keep the country selector and the optional U.S. preview usable without scripts."""
    def t(en, es):
        return local(locale, en, es)

    anchor = "hh-plans" if household else "free-household"
    heading = (t("Do we need <em>Household?</em>", "¿Nos conviene el <em>plan Hogar?</em>") if household
               else t("Who’s <em>shopping?</em>", "¿Quién planea <em>el súper?</em>"))
    return f'''<header class="plan-compare-head" id="{anchor}-title">
<div class="plan-controls"{'' if household else ' id="iphone-availability"'}>
<h2 id="compare-plans">{heading}</h2>
<fieldset class="plan-market"><legend>{t("App Store country", "País de la App Store")}</legend>
<label><input type="radio" name="plan-country" value="us"{t(" checked", "")}> {t("United States", "Estados Unidos")}</label>
<label><input type="radio" name="plan-country" value="mx"{t("", " checked")}> {t("Mexico", "México")}</label></fieldset>
<div class="plan-market-result" role="status" aria-atomic="true">
<p data-country="us"><strong>{t("Household is planned at USD 24.99 per year in the U.S.", "En EE. UU., Hogar tendrá un precio previsto de USD 24.99 al año.")}</strong>
{t("No release date yet.", "Aún no hay fecha de lanzamiento.")}</p>
<p data-country="mx"><strong>{t("Free is planned for iPhone in Mexico.", "El plan gratis llegará a México.")}</strong>
{t("You can’t buy Household in the Mexico App Store. No release date yet.", "En la App Store de México no puedes contratar Hogar. Aún no hay fecha de lanzamiento.")}</p></div>
</div></header>
<label class="plan-show-example"><input type="checkbox" aria-controls="plan-us-example plan-us-roles" aria-describedby="plan-preview-status"> {t("Show U.S. Household example", "Ver ejemplo de Hogar en EE. UU.")}</label>
<div id="plan-preview-status" role="status" aria-atomic="true">
<span class="plan-preview-hint">{t("U.S. example · USD 24.99 a year. Your store is still Mexico.", "Ejemplo de EE. UU. · USD 24.99 al año. Tu tienda sigue en México.")}</span></div>'''


def plan_help(locale, *, household=False):
    """Keep invitation, checkout and recovery instructions consistent on both plans."""
    def t(en, es):
        return local(locale, en, es)

    sharing = "hh-free-picking" if household else "free-share-list"
    restore_help = t("https://help.roominthecart.com/support?lang=en#restore-en",
                     "https://help.roominthecart.com/support?lang=es#restore-es")

    household_page = route("household", locale) if not household else ""
    return f'''<details id="cross-border-invite" data-language-detail><summary>{t("Can an adult in the Mexico App Store join a U.S. household?", "¿Puedo unirme a un hogar de EE. UU. si mi App Store es la de México?")}</summary>
<p>{t("Yes. Accept the household’s invitation in the app. You can ask for groceries without a paid spot if the trip allows requests and you have permission. To plan dinners together, ask the person who pays for Household to give you one of the two spots.", "Sí. Acepta la invitación al hogar en la app. Puedes pedir productos sin ocupar un lugar de pago si la compra admite solicitudes y tienes permiso. Para planear cenas en equipo, pídele a quien paga el plan Hogar que te asigne uno de los dos lugares.")}</p></details>
<details id="{sharing}" data-language-detail><summary>{t("Can two people check off items with Free?", "¿Dos personas pueden marcar productos con el plan gratis?")}</summary>
<p>{free_list_sharing(locale)}</p>
<a href="{route("shared", locale)}#sl-access-title">{t("See who can edit a shared trip", "Ver quién puede editar una compra compartida")}</a></details>
<nav class="plan-care" aria-label="{t("Subscription help", "Ayuda con la suscripción")}">
<a href="{restore_help}">{t("Restore a purchase", "Restaurar una compra")}</a>
<a href="{household_page}#hh-restore">{t("Manage renewal", "Administrar la renovación")}</a></nav>'''


def plan_choices(locale):
    def t(en, es):
        return local(locale, en, es)

    household_page = route("household", locale)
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
    return f'''<section class="plan-comparison free-change" id="free-household" aria-labelledby="compare-plans">
{plan_market(locale)}
{quick_plans(locale)}
<section class="plan-steps" aria-labelledby="plan-steps-title">
<h3 id="plan-steps-title">{t("Who does what on a shared trip?", "¿Quién hace qué en una compra compartida?")}</h3>
<ul role="list">
<li><b>{t("Plan", "Planear")}</b>{t("Mar pays for Household in the U.S. She gives the two planning spots to herself and Ana, an invited adult in Mexico.", "Mar paga Hogar en EE. UU. Usa un lugar para planear y le da el otro a Ana, una adulta invitada en México.")}</li>
<li><b>{t("Shop", "Comprar")}</b>{t("Mar shares the milk with Ana. Both need internet and access to this trip to mark it. They don’t share their whole pantry.", "Mar comparte el renglón de la leche con Ana. Ambas necesitan internet y permiso para marcarla. Cada despensa sigue siendo privada.")}</li>
<li><b>{t("Decide", "Decidir")}</b>{t("Mar is the assigned shopper. She approves changes and checks out. Seeing the budget takes separate permission.", "Mar está a cargo de la compra. Ella aprueba los cambios y paga en caja. Ver el presupuesto requiere otro permiso.")}</li>
</ul></section>
{milk_example(locale)}
<section class="plan-choice-row" id="plan-private"><header class="plan-card-head"><div><p class="plan-choice-label">{t("Private list", "Lista privada")}</p>
<h3>{t("Free", "Plan gratis")}</h3></div></header>
<p class="plan-price"><small>{t("U.S. and Mexico", "México y EE. UU.")}</small> {t("No subscription", "Sin suscripción")}</p>
<p class="plan-purpose">{t("Use what’s in your pantry and buy just what’s missing.", "Usa lo que tienes en la despensa y compra solo lo que falta.")}</p>
<ul><li>{t("Save package dates and set reminders.", "Guarda las fechas de los envases y programa avisos.")}</li>
<li>{t("Plan one dinner at a time. Keep up to three favorites for your next list.", "Planea una cena a la vez y guarda hasta tres favoritas para tu próxima lista.")}</li>
<li>{t("Check off groceries offline. Send a dated copy. If you check off milk later, their copy still shows milk to buy.", "Marca productos sin conexión y manda una copia con fecha. Si después marcas la leche, en la copia sigue pendiente.")}</li></ul>
<div class="plan-choice-links"><a class="plan-story-link" href="#free-example">{t("See how the list handles a shortage", "Deja en la lista lo que falta")} <span aria-hidden="true">→</span></a>
<a href="#iphone-guide-heading">{t("Explore ten free ideas", "Ver diez ideas gratis")} <span aria-hidden="true">→</span></a>
<a href="#free-offline-list">{t("Shop offline", "Haz el súper sin conexión")} <span aria-hidden="true">→</span></a></div></section>
<section id="plan-us-example" class="plan-choice-row plan-annual"><header class="plan-card-head"><div><p class="plan-choice-label">{t("Two adult planners", "Dos adultos para planear")}</p>
<h3>{t("Household Annual", "Plan Hogar anual")}</h3></div></header>
<p class="plan-price plan-example-price"><small>{t("Planned U.S. price", "Precio previsto en EE. UU.")}</small> USD 24.99 <span>{t("per year", "al año")}</span></p>
<p class="plan-purpose">{t("You can pay for two other adults to plan. If you want to plan too, use one of the two spots.", "Puedes pagar para que otras dos personas adultas planeen. Si tú también quieres planear, ocupa uno de los dos lugares.")}</p>
<ul><li>{t("Compare four nights by cost and prep time. Save a week of dinners and reuse it.", "Comparen cuatro cenas por costo y tiempo de preparación. Guarden el menú semanal para repetirlo.")}</li>
<li>{t("On trips with live sharing, choose an adult and share the milk. When either of you checks it off, both lists update.", "Si la compra admite una lista en vivo, elige a otra persona adulta y comparte la leche. Cuando una la marca, se actualizan las dos listas.")}</li>
<li>{t("Only the assigned shopper checks out.", "Solo quien lleva la compra paga en caja.")}</li></ul>
<p class="plan-terms">{t("Apple shows the final price. Renews yearly until canceled in Apple Subscriptions.", "Apple muestra el precio final. Se renueva cada año hasta que se cancele en Suscripciones de Apple.")}</p>
<div class="plan-choice-links"><a href="{household_page}#hh-subscribe">{t("How a U.S. adult subscribes", "Cómo contratar Hogar en EE. UU.")} <span aria-hidden="true">→</span></a>
<a href="{household_page}#iphone-guide-heading">{t("Explore nine planning tools", "Ver nueve opciones para planear")} <span aria-hidden="true">→</span></a>
<a class="plan-story-link" href="{household_page}#oats-substitute">{t("See Ana’s backup for the oats", "Ve qué avena eligió Ana")} <span aria-hidden="true">→</span></a>
<a href="{route("shared", locale)}#picking">{t("Try a shared grocery list", "Prueba una lista del súper compartida")} <span aria-hidden="true">→</span></a></div></section>
<section id="plan-us-roles" class="plan-roles"><h3>{t("Who needs a planning seat?", "¿Quién necesita un lugar para planear?")}</h3><dl>{roles_markup}</dl>
</section>
{plan_help(locale)}</section>
<script src="/assets/plan-country.js" defer></script>'''


def render(locale):
    def t(en, es):
        return local(locale, en, es)

    def link(key, caption, fragment=""):
        return f'<a href="{route(key, locale)}{fragment}">{escape(caption)}</a>'

    alt = t("Two cans of black beans are in the cart and one can is still needed.",
            "Hay dos latas de frijoles negros en el carrito y todavía falta una por comprar.")
    stem = "08-beans-partial"
    screen = f"/assets/screens/{locale}/{stem}"
    bean_detail = plan_detail(
        f"{screen}.webp", f'src="{screen}-guide-detail.webp" width="1122" height="{t(335,377)}"', alt,
        t("Enlarge the item details", "Ampliar los detalles del producto"),
    )

    jobs = (
        ("feature-pear-dinner", t("Save taco night", "Guarda la cena de tacos"),
         t("Choose the night and servings. Add what’s missing, one dinner at a time. Bookmark several ideas and choose up to three favorites to reuse in Shop.",
           "Elige la noche y las porciones. Agrega lo que falte, una cena a la vez. Guarda varias ideas y elige hasta tres favoritas para reutilizarlas en Compras."),
         link("library", t("Save a recipe on iPhone", "Guardar una receta en el iPhone"), "#recipe-review")),
        ("feature-pear-share", t("Set lunch aside", "Aparta el almuerzo"),
         t("Count what’s in the pantry, fridge or freezer. If you have eight tortillas and save two for lunch, six are available for tacos.",
           "Cuenta lo que hay en la alacena, el refri o el congelador. Si tienes ocho tortillas y apartas dos para el almuerzo, te quedan seis para los tacos."),
         link("food", t("Set food aside on iPhone", "Apartar alimentos en el iPhone"), "#pantry-dinner")),
        ("feature-pear-detective", t("Compare packs in the aisle", "Compara paquetes en el súper"),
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
    job_rows = "".join(
        f'<div><dt><img src="/assets/{image}.webp" width="112" height="112" alt="" loading="lazy">{name}</dt>'
        f'<dd><p>{description}</p>{action}</dd></div>'
        for image, name, description, action in jobs
    )
    return f'''<article class="plan-page free-plan wrap">
<nav class="free-breadcrumb" aria-label="{t("Breadcrumb", "Ruta de navegación")}">{link("home", label("home", locale))}<span aria-hidden="true"> / </span><span aria-current="page">{label("free", locale)}</span></nav>
<header class="free-heading">
<div><p class="free-kicker">{t("iPhone preview · No date yet", "iPhone en preparación · Sin fecha")}</p>
<h1>{t("A grocery list your way.", "Tu lista, a tu manera.")}</h1>
<p class="free-lead">{t("Free lets you keep a private pantry and grocery list in the U.S. or Mexico. U.S. Household adds dinner planning for two adults and live updates on the items you share.", "El plan gratis incluye tu despensa y lista privadas en México y EE. UU. Con Hogar de EE. UU., dos adultos pueden planear cenas y ver cambios en los productos que comparten.")}</p>
<nav class="plan-start" aria-label="{t("Explore the plans", "Conoce los planes")}">
<a href="#compare-plans">{t("Compare plans", "Ver planes")}</a>
<a href="#free-example">{t("See a trip", "Ver una compra")}</a></nav></div>
{plan_scene(locale, stem, alt)}</header>
{plan_choices(locale)}

<section class="free-example" id="free-example" aria-labelledby="free-example-title">
<div><p class="free-kicker">{t("A trip with Free", "Una compra con el plan gratis")}</p>
<h2 id="free-example-title">{t("Two cans for tacos. One for soup.", "Dos latas para los tacos y una para la sopa.")}</h2>
<p>{t("Only two cans of black beans are on the shelf. Choose <strong>Pick part</strong> and enter two. The can for tomorrow’s soup stays on the list.", "Solo quedan dos latas de frijoles negros en el estante. Toca <strong>Agregar una parte</strong> y anota dos. La lata para la sopa de mañana sigue en la lista.")}</p>
<p>{t("Send Ana a dated copy when you’re back online. If you find the last can and check it off, <strong>Ana’s copy still shows one can.</strong>", "Cuando vuelvas a tener señal, mándale a Ana una copia con fecha. Si luego encuentras la última lata y la marcas, <strong>en la copia de Ana sigue faltando una.</strong>")}</p>
{link("shopping", t("Follow this shopping trip", "Seguir esta compra en el iPhone"), "#aisle-title")}</div>
<figure class="free-screen"><div class="bean-count" aria-hidden="true">
<span><b>2</b>{t("in your cart", "en el carrito")}</span><span><b>1</b>{t("still to buy", "por comprar")}</span></div>{bean_detail}
<figcaption>{t("Two cans are in the cart. The list still calls for one more.", "Hay dos latas en el carrito. La lista indica que falta una.")}</figcaption></figure>
</section>
{copy_story(locale)}
<section class="free-tools" id="free-tools" aria-labelledby="free-tools-title"><h2 id="free-tools-title">{t("What you can do with Free", "Qué puedes hacer con el plan gratis")}</h2><dl>{job_rows}</dl></section>
<section class="free-tools free-questions" id="free-questions" aria-labelledby="free-faq-title"><h2 id="free-faq-title">{t("Using Free on iPhone", "Cómo usar el plan gratis en el iPhone")}</h2><div>{faq_rows}</div></section>
<nav class="plan-next" aria-label="{t("Continue exploring", "Sigue explorando")}">
<a href="{route('features', locale)}">{t("Explore all iPhone features", "Explora todas las funciones para iPhone")} <span aria-hidden="true">→</span></a>
<a href="{route('list', locale)}#worksheet">{t("Make a free list in your browser", "Haz tu lista gratis en la web")} <span aria-hidden="true">→</span></a></nav>
</article>'''
