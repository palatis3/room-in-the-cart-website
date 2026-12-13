"""The first four stories in the bilingual iPhone showcase."""
from html import escape

from field_guides import WORKSHEETS
from routes import local, route


def render(locale):
    def t(en, es):
        return local(locale, en, es)

    scenes = [
        ("dinner", t("Dinner", "Cena"), t("Skillet black bean quesadillas", "Enfrijoladas con queso fresco"),
         t("Got black beans and four tortillas? You’re 3 oz of cheddar away from dinner for two.",
           "Si tienes tortillas, queso fresco y cebolla, solo te faltan 300 g de frijoles cocidos para dos porciones."),
         "meals", "#ingredient-dinners", t("Find dinner with my ingredients", "Buscar una cena con mis ingredientes")),
        ("dates", t("Set a reminder", "Poner un recordatorio"), t("Set a reminder to check food", "Pon un recordatorio para revisar un alimento"),
         t("Save the date printed on the package. Pick a day to check it and turn on daily alerts.",
           "Guarda la fecha del envase. Elige qué día revisarlo y activa los avisos diarios en tu iPhone."),
         "food", "#package-date", t("See how to set the reminder", "Ver cómo poner el recordatorio")),
        ("shopping", t("List preview", "Vista de la lista"), t("What’s on your grocery list?", "¿Qué llevas en tu lista del súper?"),
         t("Start a list right here in your browser. Check things off in the aisle and see what’s left.",
           "Prueba esta lista de ejemplo en el navegador. Anota lo que necesitas y marca lo que ya llevas."),
         "list", "#worksheet", t("Open my grocery list", "Abrir mi lista del súper")),
        ("receipts", t("Scan a receipt", "Escanear un ticket"), t("Scan a grocery receipt", "Escanea un ticket del súper"),
         t("Scan your receipt, skip the hot lunch you already ate and save the groceries you brought home.",
           "Escanea el ticket, omite el almuerzo que ya te comiste y guarda lo que sí llegó a casa."),
         "receipt", "#example", t("Try the receipt review example", "Probar el ejemplo con un ticket")),
    ]
    stem = t("quesadilla-plate", "enfrijoladas-plate")
    sizes = "(min-width: 1240px) 560px, (min-width: 800px) 45vw, (min-width: 620px) 560px, 94vw"
    sources = ", ".join(f"/assets/{stem}-{width}.avif {width}w" for width in (560, 960, 1440))
    photo_alt = t("Toasted flour tortillas filled with black beans and melted cheddar.",
                  "Tortillas de maíz bañadas en salsa de frijol con queso fresco y cebolla.")
    pantry_alt = t("A bowl of black beans beside tortillas and a sliced lime.",
                   "Un tazón de frijoles negros junto a tortillas y un limón partido.")
    receipt_alt = t("A grocery receipt beside tomatoes and a bag of green onions.",
                    "Un ticket del súper junto a jitomates y una bolsa de cebollitas.")
    _, _, groceries = WORKSHEETS["list"][locale]
    items = "".join(f'<li><span>{escape(name)}</span><b>{escape(qty)}</b></li>' for name, qty, _ in groceries[:3])
    preview = f'<div class="gallery-list"><strong>{t("Example grocery list", "Lista del súper de ejemplo")}</strong><ul>{items}</ul></div>'
    art = [
        f'<picture class="gallery-dinner"><source type="image/avif" srcset="{sources}" sizes="{sizes}"><img src="/assets/{stem}-960.webp" width="960" height="640" loading="lazy" alt="{photo_alt}"></picture>',
        f'<img src="/assets/guide-pantry-480.webp" srcset="/assets/guide-pantry-480.webp 480w, /assets/guide-pantry-720.webp 720w" sizes="(min-width: 800px) 48vw, 94vw" alt="{escape(pantry_alt)}">',
        preview,
        f'<img src="/assets/guide-receipt-480.webp" srcset="/assets/guide-receipt-480.webp 480w, /assets/guide-receipt-720.webp 720w" sizes="(min-width: 800px) 48vw, 94vw" alt="{escape(receipt_alt)}">',
    ]
    origin = {
        "dinner": t("Free online planner", "Planificador gratis en línea"),
        "dates": t("iPhone preview", "Vista previa para iPhone"),
        "shopping": t("Free online list", "Lista gratis en línea"),
        "receipts": t("iPhone preview", "Vista previa para iPhone"),
    }
    panels, choices, direct = [], [], []
    for i, (key, label, heading, copy, destination, fragment, action) in enumerate(scenes):
        url = route(destination, locale) + fragment
        media = art[i] if key in ('dinner', 'shopping') else f'<template>{art[i]}</template>'
        choices.append(f'<button type="button" data-scene="{key}" aria-controls="story-{key}" aria-pressed="{str(i == 0).lower()}">{label}</button>')
        direct.append(f'<a href="{url}">{action}</a>')
        panels.append(f"""<article id="story-{key}" class="gallery-slide" aria-labelledby="story-title-{key}"{'' if i == 0 else ' hidden'}>
          <div class="gallery-art">{media}</div>
          <div class="gallery-caption"><p class="context-label">{origin[key]}</p><h3 id="story-title-{key}">{heading}</h3><p>{copy}</p><a href="{url}">{action} <span aria-hidden="true">→</span></a></div>
        </article>""")
    return f"""<section class="kitchen-gallery overview-width" data-kitchen-gallery aria-label="{t('Kitchen tool previews', 'Ejemplos de herramientas de cocina')}">
      <h2>{t("What’s on your mind?", "¿Qué necesitas hoy?")}</h2>
      <div class="gallery-choices" role="group" aria-label="{t('Choose a feature','Elige una función')}" hidden>{''.join(choices)}</div>
      <div class="gallery-stage">
        <span class="gallery-window" aria-hidden="true"></span>
        <button class="gallery-play" type="button" hidden data-rotation data-play-name="{t('Play feature rotation','Reproducir los ejemplos')}" data-pause-name="{t('Pause feature rotation','Pausar los ejemplos')}">
          <svg aria-hidden="true" width="20" height="20" viewBox="0 0 20 20" fill="currentColor"><path d="M7 4v12m6-12v12" stroke="currentColor" stroke-width="3.5" stroke-linecap="round"/><path d="M6 3.8q0-1.3 1.2-.6l10 6.1q1.1.7 0 1.4l-10 6.1Q6 17.5 6 16.2Z"/></svg>
        </button>
        {''.join(panels)}
      </div>
      <nav class="gallery-direct" aria-label="{t('Feature guides','Guías de funciones')}">{''.join(direct)}</nav>
      <div class="gallery-tools"><a href="{route('features', locale)}#web-tools">{t("Browse all 9 free tools", "Ver las 9 herramientas gratis")}</a> <span aria-hidden="true">→</span></div>
    </section><script defer src="/assets/kitchen-gallery.js"></script>"""
