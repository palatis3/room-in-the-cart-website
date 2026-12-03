"""The private Free plan and a first grocery trip on iPhone."""
from html import escape

from responsive_media import screen_sources
from routes import label, local, route


def metadata(locale):
    return (
        local(locale, "What’s included in the Free iPhone plan", "Qué incluye el plan gratis para iPhone"),
        local(locale, "Make a private grocery list, track food at home and save one dinner to repeat. See how a partial pick works on iPhone or try the free browser list.",
              "Haz una lista privada, lleva la cuenta de tu despensa y guarda una cena para repetir. Ve cómo anotar una compra parcial en el iPhone o prueba la lista gratis en la web."),
    )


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
         t("Choose dinners by hand. If you make bean tostadas often, keep them as your one dinner to use again. You can choose a different dinner for that spot later.",
           "Tú eliges qué preparar. Si haces tostadas de frijol seguido, guárdalas como tu cena para repetir. Después puedes elegir otra cena para ese lugar."),
         link("library", t("See how to keep a recipe on iPhone", "Ver cómo guardar una receta en el iPhone"), "#recipe-review")),
    )
    job_rows = "".join(f'<div><dt>{name}</dt><dd><p>{description}</p>{action}</dd></div>' for name, description, action in jobs)
    return f'''<article class="free-plan wrap">
<nav class="free-breadcrumb" aria-label="{t("Breadcrumb", "Ruta de navegación")}">{link("home", label("home", locale))}<span aria-hidden="true"> / </span><span aria-current="page">{label("free", locale)}</span></nav>
<div class="free-intro">
<header class="free-heading"><p class="free-kicker">{t("Free plan · iPhone preview", "Plan gratis · Avance para iPhone")}</p>
<h1>{t("Make your first grocery list with Free", "Haz tu primera lista del súper con el plan gratis")}</h1>
<p class="free-lead">{t("Keep a private grocery list, track the food at home and save one dinner to make again. Your first iPhone list works without an account.", "Lleva una lista privada, anota qué tienes en casa y guarda una cena para repetir. Puedes hacer tu primera lista en el iPhone sin crear una cuenta.")}</p>
<div class="free-now">{list_button}<p>{t("This free list stays in your browser. The iPhone app has its own list.", "Esta lista gratis se guarda en el navegador. La app del iPhone lleva su propia lista.")}</p></div>
<p class="free-release">{t("The free iPhone app is planned for the U.S. and Mexico. A release date has yet to be announced.", "La app gratuita para iPhone está prevista para México y Estados Unidos. Aún no se anuncia la fecha de lanzamiento.")} {availability}</p></header>
<figure class="free-screen"><a data-zoom href="/assets/screens/{locale}/{stem}.webp" data-zoom-alt="{escape(alt)}" aria-label="{t("Enlarge the iPhone list", "Ampliar la lista del iPhone")}">
<img {screen} width="1206" height="2622" alt="{escape(alt)}">
<span>{t("Enlarge the iPhone list", "Ampliar la lista del iPhone")} <span aria-hidden="true">↗</span></span></a>
<figcaption>{t("Black beans after the first stop. One can left to buy.", "Frijoles negros después de la primera parada. Falta una lata.")}</figcaption></figure>
<section class="free-example" id="free-example" aria-labelledby="free-example-title"><h2 id="free-example-title">{t("Three cans on the list. Two on the shelf.", "Tres latas en la lista. Dos en el estante.")}</h2>
<p>{t("You need two cans of black beans for tonight’s tostadas and one for tomorrow’s soup. Only two cans are on the shelf.", "Necesitas dos latas de frijoles negros para las tostadas de hoy y una para la sopa de mañana. En el estante solo quedan dos.")}</p>
<p>{t("Open the beans on your iPhone list and choose <strong>Pick part</strong>. Enter two cans. The third can stays on the list for the next store.", "Abre los frijoles en tu lista del iPhone y toca <strong>Agregar una parte</strong>. Anota las dos latas que llevas. La tercera queda en la lista para la siguiente tienda.")}</p>
{link("shopping", t("Follow this iPhone shopping trip", "Seguir el ejemplo de compra en el iPhone"), "#aisle-title")}</section>
</div>
<section class="free-tools" id="free-tools" aria-labelledby="free-tools-title"><h2 id="free-tools-title">{t("What you can do with Free", "Qué puedes hacer con el plan gratis")}</h2><dl>{job_rows}</dl></section>
<section class="free-change" id="free-household" aria-labelledby="free-household-title"><h2 id="free-household-title">{t("When would Household help?", "¿Cuándo te conviene el plan Hogar?")}</h2>
<div><p>{t("Free covers your private list and one dinner you want to repeat. Household helps when you want to reuse a week of dinners and see what a change takes off the grocery list.", "El plan gratis te sirve para llevar tu lista privada y repetir una cena. El plan Hogar te ayuda a volver a usar un menú semanal y a ver qué puedes quitar de la lista cuando cambia una cena.")}</p>
<p>{t("Two adults can have named planning seats. On a shared draft, the other planner can suggest a change with permission for that shop. The shopper in charge checks the new pack count and confirms.", "Dos personas adultas pueden tener un lugar a su nombre. Si la compra sigue en borrador, la otra persona puede proponer un cambio con permiso para planear esa compra. Quien hace el súper revisa cuántos paquetes llevar y confirma.")}</p>
<p class="free-market">{t("Household Annual is planned for the U.S. first. Apple will show the price before purchase.", "El plan Hogar anual se ofrecerá primero en Estados Unidos. Por ahora no se pueden contratar nuevas suscripciones en México.")}</p>
{link("household", t("Try removing two dinners from a saved week", "Ver qué pasa si quitas dos cenas del menú"), "#saved-week")}</div></section>
</article>'''
