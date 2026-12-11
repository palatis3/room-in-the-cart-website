"""The first four stories in the bilingual iPhone showcase."""
from routes import local, route


def render(locale):
    def t(en, es):
        return local(locale, en, es)

    scenes = [
        ("dinner", t("Dinner", "Cena"), t("Dinner from your pantry", "La cena sale de tu despensa"),
         t("Ground beef, peas and corn can go into one skillet. Start with what you have and add just what’s missing.",
           "Con carne molida, chícharos y elote puedes hacer un picadillo. Empieza con lo que tienes y anota solo lo que falta."),
         "food", "#pantry-dinner", t("Explore pantry dinners", "Ver cenas con tu despensa")),
        ("dates", t("Food dates", "Fechas"), t("Remember what to use first", "Recuerda qué usar primero"),
         t("Save the date on the package. Pick a day for your iPhone to remind you to check the food.",
           "Guarda la fecha del envase. Elige cuándo quieres que el iPhone te recuerde revisar ese alimento."),
         "food", "#package-date", t("Set a food reminder", "Ver cómo poner un recordatorio")),
        ("shopping", t("Grocery list", "Lista"), t("Keep what’s missing on your list", "Deja en tu lista lo que falte"),
         t("Need three cans, but only found two? Mark the two in your cart. The last one stays on your list.",
           "¿Necesitas tres latas y solo encontraste dos? Marca las dos que llevas. La que falta se queda en tu lista."),
         "features", "#partial-pick", t("See how partial picks work", "Ver cómo marcar lo que llevas")),
        ("receipts", t("Receipts", "Tickets"), t("From receipt to pantry", "Del ticket a la despensa"),
         t("Review the groceries on your receipt. Keep the food you brought home and skip the lunch you already ate.",
           "Revisa los productos de tu ticket. Guarda lo que llevaste a casa y deja fuera lo que ya te comiste."),
         "receipt", "", t("Follow a receipt", "Ver cómo usar un ticket")),
    ]
    photos = [
        '<picture class="overview-photo"><source type="image/avif" srcset="/assets/skillet-counter-560.avif 560w, /assets/skillet-counter-960.avif 960w, /assets/skillet-counter-1440.avif 1440w" sizes="(min-width: 800px) 48vw, 94vw"><img src="/assets/skillet-counter-960.webp" width="1536" height="1024" fetchpriority="high" alt=""></picture>',
        '<img src="/assets/guide-pantry-480.webp" srcset="/assets/guide-pantry-480.webp 480w, /assets/guide-pantry-720.webp 720w" sizes="(min-width: 800px) 48vw, 94vw" alt="">',
        '<picture><source type="image/avif" srcset="/assets/chapter-grocery-packs-400.avif 400w, /assets/chapter-grocery-packs-700.avif 700w" sizes="(min-width: 800px) 48vw, 94vw"><img src="/assets/chapter-grocery-packs-400.webp" alt=""></picture>',
        '<img src="/assets/guide-receipt-480.webp" srcset="/assets/guide-receipt-480.webp 480w, /assets/guide-receipt-720.webp 720w" sizes="(min-width: 800px) 48vw, 94vw" alt="">',
    ]
    panels, choices, direct = [], [], []
    for i, (key, label, heading, copy, destination, fragment, action) in enumerate(scenes):
        url = route(destination, locale) + fragment
        media = photos[i] if i == 0 else f'<template>{photos[i]}</template>'
        choices.append(f'<button type="button" data-scene="{key}" aria-controls="story-{key}" aria-pressed="{str(i == 0).lower()}">{label}</button>')
        direct.append(f'<a href="{url}">{label}</a>')
        panels.append(f"""<article id="story-{key}" class="gallery-slide" aria-labelledby="story-title-{key}"{'' if i == 0 else ' hidden'}>
          <div class="gallery-art">{media}</div>
          <div class="gallery-caption"><h2 id="story-title-{key}">{heading}</h2><p>{copy}</p><a href="{url}">{action} <span aria-hidden="true">→</span></a></div>
        </article>""")
    return f"""<section class="overview-hero" aria-labelledby="hp-headline">
      <div class="hero-intro">
        <p class="hero-product">{t("iPhone app preview", "Un vistazo a la app para iPhone")}</p>
        <h1 id="hp-headline">{t("What can I make <em>with what I have?</em>", "¿Qué cocino <em>con lo que tengo?</em>")}</h1>
        <p class="hero-description">{t("Start with your pantry. Pick a dinner. Put only what’s missing on your grocery list.", "Empieza con tu despensa. Elige una cena. Anota en tu lista del súper solo lo que te falte.")}</p>
        <div class="hero-actions"><a class="dinner-action" href="{route('meals',locale)}#ingredient-dinners">{t("Find dinner ideas online", "Busca ideas para cenar en línea")} <span aria-hidden="true">→</span></a>
        <a class="overview-action" href="#app-features">{t("See what the app does", "Ver qué hace la app")} <span aria-hidden="true">↓</span></a></div>
        <p class="hero-status">{t("The web tools are free today. The iPhone app has no launch date yet.", "Ya puedes usar las herramientas web gratis. La app para iPhone aún no tiene fecha de lanzamiento.")}</p>
      </div>
      <section class="kitchen-gallery" data-kitchen-gallery aria-label="{t('Explore four app features', 'Explora cuatro funciones de la app')}">
        <div class="gallery-play" hidden><button type="button" data-rotation data-play="{t('Play','Reproducir')}" data-pause="{t('Pause','Pausar')}" aria-label="{t('Pause feature rotation','Pausar los ejemplos')}" data-play-name="{t('Play feature rotation','Reproducir los ejemplos')}" data-pause-name="{t('Pause feature rotation','Pausar los ejemplos')}"><span data-rotation-icon aria-hidden="true">Ⅱ</span> <span data-rotation-text>{t('Pause','Pausar')}</span></button></div>
        <div class="gallery-choices" role="group" aria-label="{t('Choose a feature','Elige una función')}" hidden>{''.join(choices)}</div>
        <div class="gallery-stage">{''.join(panels)}<img class="kitchen-chef" src="/assets/kitchen/pear-chef.webp" width="160" height="180" alt=""></div>
        <noscript><nav class="gallery-direct" aria-label="{t('Feature guides','Guías de funciones')}">{' · '.join(direct)}</nav></noscript>
      </section>
    </section><script defer src="/assets/kitchen-gallery.js"></script>"""
