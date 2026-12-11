"""The first four stories in the bilingual iPhone showcase."""
from html import escape

from field_guides import WORKSHEETS
from routes import local, route


def render(locale):
    def t(en, es):
        return local(locale, en, es)

    scenes = [
        ("dinner", t("Dinner", "Cena"), t("Skillet black bean quesadillas", "Enfrijoladas con queso fresco"),
         t("Have a can of black beans, four flour tortillas and rice? Add 3 oz of cheddar for quesadillas for two. Save the rice for another meal.",
           "Cena para dos. Si tienes seis tortillas de maíz, 60 g de queso fresco y 40 g de cebolla, solo te faltan 300 g de frijoles cocidos."),
         "meals", "#ingredient-dinners", t("Find dinner with my ingredients", "Buscar una cena con mis ingredientes")),
        ("dates", t("Set a reminder", "Poner un recordatorio"), t("Set a reminder to check food", "Pon un recordatorio para revisar un alimento"),
         t("Save the date printed on the package. Choose a day to check it and turn on daily alerts on your iPhone.",
           "Guarda la fecha del envase. Elige qué día revisarlo y activa los avisos diarios en tu iPhone."),
         "food", "#package-date", t("See how to set the reminder", "Ver cómo poner el recordatorio")),
        ("shopping", t("List preview", "Vista de la lista"), t("What’s on your grocery list?", "¿Qué llevas en tu lista del súper?"),
         t("Try this example in the free browser list. Add what you need and check it off as you shop.",
           "Prueba esta lista de ejemplo en el navegador. Anota lo que necesitas y marca lo que ya llevas."),
         "list", "#worksheet", t("Open my grocery list", "Abrir mi lista del súper")),
        ("receipts", t("Scan a receipt", "Escanear un ticket"), t("Scan a grocery receipt", "Escanea un ticket del súper"),
         t("On your iPhone, photograph the receipt, check each item and choose how much to add to your pantry.",
           "Toma una foto del ticket con tu iPhone, revisa cada producto y elige cuánto guardar en tu despensa."),
         "receipt", "#example", t("Try the receipt review example", "Probar el ejemplo con un ticket")),
    ]
    stem = t("quesadilla-plate", "enfrijoladas-plate")
    sizes = "(min-width: 1240px) 560px, (min-width: 800px) 45vw, (min-width: 620px) 560px, 94vw"
    sources = ", ".join(f"/assets/{stem}-{width}.avif {width}w" for width in (560, 960, 1440))
    photo_alt = t("Toasted flour tortillas filled with black beans and melted cheddar.",
                  "Tortillas de maíz bañadas en salsa de frijol con queso fresco y cebolla.")
    _, _, groceries = WORKSHEETS["list"][locale]
    items = "".join(f'<li><span>{escape(name)}</span><b>{escape(qty)}</b></li>' for name, qty, _ in groceries[:3])
    preview = f'<div class="gallery-list"><strong>{t("Example grocery list", "Lista del súper de ejemplo")}</strong><ul>{items}</ul></div>'
    art = [
        f'<picture class="overview-photo"><source type="image/avif" srcset="{sources}" sizes="{sizes}"><img src="/assets/{stem}-960.webp" width="960" height="640" fetchpriority="high" alt="{photo_alt}"></picture>',
        '<img src="/assets/guide-pantry-480.webp" srcset="/assets/guide-pantry-480.webp 480w, /assets/guide-pantry-720.webp 720w" sizes="(min-width: 800px) 48vw, 94vw" alt="">',
        preview,
        '<img src="/assets/guide-receipt-480.webp" srcset="/assets/guide-receipt-480.webp 480w, /assets/guide-receipt-720.webp 720w" sizes="(min-width: 800px) 48vw, 94vw" alt="">',
    ]
    panels, choices, direct = [], [], []
    for i, (key, label, heading, copy, destination, fragment, action) in enumerate(scenes):
        url = route(destination, locale) + fragment
        media = art[i] if key in ('dinner', 'shopping') else f'<template>{art[i]}</template>'
        choices.append(f'<button type="button" data-scene="{key}" aria-controls="story-{key}" aria-pressed="{str(i == 0).lower()}">{label}</button>')
        direct.append(f'<a href="{url}">{action}</a>')
        panels.append(f"""<article id="story-{key}" class="gallery-slide" aria-labelledby="story-title-{key}"{'' if i == 0 else ' hidden'}>
          <div class="gallery-art">{media}</div>
          <div class="gallery-caption"><h2 id="story-title-{key}">{heading}</h2><p>{copy}</p><a href="{url}">{action} <span aria-hidden="true">→</span></a></div>
        </article>""")
    return f"""<section class="overview-hero" aria-labelledby="hp-headline">
      <div class="hero-intro">
        <p class="hero-product">{t("Free web tools and iPhone app", "Herramientas web gratis y app para iPhone")}</p>
        <h1 id="hp-headline">{t("What can I make <em>with what I have?</em>", "¿Qué cocino <em>con lo que tengo?</em>")}</h1>
        <p class="hero-description">{t("Start with your pantry. Pick a dinner. Put only what’s missing on your grocery list.", "Empieza con tu despensa. Elige una cena. Anota en tu lista del súper solo lo que te falte.")}</p>
        <div class="hero-actions"><a class="dinner-action" href="{route('meals',locale)}#ingredient-dinners">{t("Find dinner ideas online", "Busca ideas para cenar en línea")} <span aria-hidden="true">→</span></a>
        <a class="overview-action" href="#app-features">{t("See what the app does", "Ver qué hace la app")} <span aria-hidden="true">↓</span></a></div>
        <p class="hero-status"><a href="{route('features',locale)}#web-tools">{t("Browse all 9 free tools", "Ver las 9 herramientas gratis")} <span aria-hidden="true">→</span></a> {t("The iPhone app has no launch date yet.", "La app para iPhone aún no tiene fecha de lanzamiento.")}</p>
      </div>
      <section class="kitchen-gallery" data-kitchen-gallery aria-label="{t('Kitchen tool previews', 'Ejemplos de herramientas de cocina')}">
        <div class="gallery-play" hidden><button type="button" data-rotation data-play="{t('Play','Reproducir')}" data-pause="{t('Pause','Pausar')}" aria-label="{t('Pause feature rotation','Pausar los ejemplos')}" data-play-name="{t('Play feature rotation','Reproducir los ejemplos')}" data-pause-name="{t('Pause feature rotation','Pausar los ejemplos')}"><span data-rotation-icon aria-hidden="true">Ⅱ</span> <span data-rotation-text>{t('Pause','Pausar')}</span></button></div>
        <div class="gallery-choices" role="group" aria-label="{t('Choose a feature','Elige una función')}" hidden>{''.join(choices)}</div>
        <div class="gallery-stage">{''.join(panels)}<img class="kitchen-chef" src="/assets/kitchen/pear-chef.webp" width="160" height="180" alt=""></div>
        <noscript><nav class="gallery-direct" aria-label="{t('Feature guides','Guías de funciones')}">{' · '.join(direct)}</nav></noscript>
      </section>
    </section><script defer src="/assets/kitchen-gallery.js"></script>"""
