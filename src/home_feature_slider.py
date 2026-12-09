"""Homepage feature tour. Each example links to its full, localized walkthrough."""

from html import escape

from routes import local, route


def feature_slider(locale):
    locale = {"es": "es-MX", "en": "en-US"}.get(locale, locale)

    def t(en, es):
        return local(locale, en, es)

    def tally(title, rows):
        pairs = "".join(f"<div><dt>{escape(label)}</dt><dd>{escape(value)}</dd></div>" for label, value in rows)
        return f'<div class="hf-note"><p>{escape(title)}</p><dl>{pairs}</dl></div>'

    def screen(stem, alt, width, height):
        image = (f'<img class="hf-capture" src="/assets/screens/{locale}/{stem}.webp" width="{width}" '
                f'height="{height}" loading="lazy" decoding="async" alt="{escape(alt, quote=True)}">')

        return f'<template>{image}</template><noscript>{image}</noscript>'

    paid = t("U.S. Household Annual on iPhone", "Plan Hogar anual para iPhone · Solo en EE. UU.")
    free = t("Free on iPhone", "Gratis en el iPhone")
    slides = (
        ("dinners", paid, t("Make one grocery list for three dinners", "Haz una sola lista del súper para tres cenas"),
         t("Pick three saved recipes. If two need peppers, the app adds the amounts and shows how many packs to buy. You review the list before adding anything.",
           "Elige tres recetas guardadas. Si dos llevan pimientos, la app suma las cantidades y te dice cuántos paquetes comprar. Tú revisas la lista antes de agregar nada."),
         "household", "#hh-basket", t("See how the app adds up the peppers", "Ver cómo suma los pimientos"),
         tally(t("Bell peppers on the list", "Pimientos en la lista"), (
             (t("Already on your list", "Ya estaban en la lista"), "8"),
             (t("For the three dinners", "Para las tres cenas"), "+12"),
             (t("Buy in packs of 8", "En paquetes de 8"), t("3 packs", "3 paquetes"))))),
        ("pantry", free, t("Tell your pantry what you used.", "Dile a la app qué usaste."),
         t("Say “I used two tortillas” or type it in. Check the new count before you save it. You can also ask how much is left.",
           "Di «Usé dos tortillas» o escríbelo. Revisa cuántas quedan antes de guardar el cambio. También puedes preguntar cuánto te queda."),
         "food", "#talk-or-type", t("Try the pantry example", "Ver el ejemplo de la despensa"),
         screen("pantry-use-review-detail", t("The iPhone shows six tortillas left after using two of eight.",
                                              "El iPhone muestra que quedan seis tortillas después de usar dos de las ocho."), 798, 836)),
        ("prices", paid, t("Which store costs less for your list?", "¿En qué tienda te sale más barata la lista?"),
         t("Compare prices your household saved at two stores you can access. Count the whole packs you need to take home.",
           "Compara los precios que guardaron en casa de dos tiendas a las que tienes acceso. Cuenta los paquetes completos que necesitas llevar."),
         "pricebook", "#compare-basket", t("Compare the two stores", "Comparar las dos tiendas"),
         tally(t("Sample basket · tortillas and beans", "Compra de ejemplo · tortillas y frijoles"), (
             (t("Park Market", "Mercado del Parque"), t("USD 6.60", "MXN 52")),
             (t("Elm Market", "Súper del Olmo"), t("USD 8.20", "MXN 58")),
             (t("Difference", "Diferencia"), t("USD 1.60", "MXN 6"))))),
        ("shop", free, t("Only two cans on the shelf?", "¿Solo quedan dos latas en la tienda?"),
         t("If your list says three, mark the two you found. The last can stays on your list for the next stop.",
           "Si anotaste tres, marca las dos que encontraste. La lata que falta sigue en tu lista para la siguiente tienda."),
         "free", "", t("See how the free plan works", "Ver cómo funciona el plan gratis"),
         screen("08-beans-partial-guide-detail", t("Black beans. Two cans picked and one still needed.",
                                                   "Frijoles negros. Dos latas en el carrito y una por comprar."), 1122, t(335, 377))),
        ("pickup", paid, t("Find a backup dinner after pickup.", "Busca otra cena si tu pedido llega incompleto."),
         t("Short on tortillas? The shopper can compare two backup meals for a shared order. See which one you can make with what came home.",
           "¿Faltaron tortillas? Quien hizo el pedido compartido puede comparar dos cenas de respaldo y ver cuál se puede preparar con lo que llegó."),
         "pickup", "#backup-dinner", t("Compare the backup dinners", "Comparar las cenas de respaldo"),
         tally(t("Dinner by six", "La cena a las seis"), (
             (t("Use the food at home", "Con lo que hay en casa"), "10 min"),
             (t("Make another store trip", "Con otra vuelta a la tienda"), "16 min"),
             (t("Time saved", "Tiempo que ahorras"), "6 min")))),
        ("receipt", free, t("Put away what actually came home.", "Anota lo que sí llegó a casa."),
         t("Start with a receipt photo. If it says two cans but only one came home, review the line and add just one to your pantry.",
           "Empieza con una foto del ticket. Si marca dos latas y solo llegó una, revisa ese renglón y agrega una a tu despensa."),
         "receipt", "", t("Follow a receipt into the pantry", "Ver cómo pasar el ticket a la despensa"),
         screen("receipt-line-review-detail", t("Receipt review on iPhone shows two cans printed and one received.",
                                                 "En el iPhone, el ticket marca dos latas y la cantidad recibida es una."), 1110, 1140)),
    )
    if locale == "es-MX":
        # Lead with what a shopper in Mexico can use when the free app launches.
        regional_order = ("shop", "pantry", "receipt", "dinners", "prices", "pickup")
        slides = sorted(slides, key=lambda slide: regional_order.index(slide[0]))
    title = t("Inside the iPhone app.", "Así funciona la app para iPhone.")
    topics = {
        "dinners": t("Plan three dinners", "Planear tres cenas"),
        "pantry": t("Update the pantry", "Actualizar la despensa"),
        "prices": t("Compare stores", "Comparar tiendas"),
        "shop": t("Shop a list", "Usar la lista en el súper"),
        "pickup": t("Handle a missing item", "Resolver un faltante"),
        "receipt": t("Use a receipt", "Usar un ticket"),
    }
    options = "".join(f'<option value="{key}">{topics[key]}</option>' for key, *_ in slides)
    count = len(slides)
    articles = []
    for key, plan, heading, description, page, fragment, action, proof in slides:
        articles.append(f'''<article id="feature-{key}" class="hf-slide hf-{key}" aria-labelledby="hf-{key}">
<div class="hf-copy"><p class="hf-plan">{plan}</p><h3 id="hf-{key}">{heading}</h3><p>{description}</p>
<a class="hf-link" href="{route(page, locale)}{fragment}">{action} <span aria-hidden="true">→</span></a></div><div class="hf-proof">{proof}</div></article>''')
    return f'''<section id="app-highlights" class="hf-section hp-wrap" data-feature-slider aria-labelledby="hf-title">
<div class="hf-heading"><h2 id="hf-title">{title}</h2><div class="hf-controls" hidden>
<label class="hf-picker">{t("Choose an example", "Elige un ejemplo")}<select data-example aria-controls="hf-track">{options}</select></label>
<div class="hf-paging">
<button type="button" data-step="-1" aria-controls="hf-track" aria-disabled="true"><span aria-hidden="true">←</span><span class="hf-sr">{t("Previous", "Anterior")}</span></button>
<span class="hf-progress" aria-hidden="true" data-kitchen-art>
<span class="hf-cupboard">{"".join('<span class="k-shelf"><i></i><i></i><i></i></span>' for _ in range(2))}</span>
<span data-position>1 / {count}</span></span>
<button type="button" data-step="1" aria-controls="hf-track"><span aria-hidden="true">→</span><span class="hf-sr">{t("Next", "Siguiente")}</span></button></div></div></div>
<div id="hf-track" class="hf-track">{''.join(articles)}</div>
<p data-hf-status class="hf-sr" role="status" aria-atomic="true" data-of="{t("of", "de")}"></p>
<a class="hf-directory" href="{route("features", locale)}">{t("Browse all iPhone features", "Ver todas las funciones del iPhone")}</a>
</section><script src="/assets/home-features.js" defer></script>'''
