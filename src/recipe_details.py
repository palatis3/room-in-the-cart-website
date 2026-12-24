"""One bilingual tomato-egg recipe. Keep the reader's copy and Recipe data together."""
from html import escape
import json

from routes import local, route

SITE = "https://roominthecart.com"
COOK = "Room in the Cart"
PUBLISHED = "2026-12-24"
# First upload to the production Pages asset store. Retain across deployments.
VIDEO_UPLOADED_AT = {
    "en-US": "2026-12-24T00:55:59+00:00",
    "es-MX": "2026-12-24T00:56:15+00:00",
}
SERVINGS = 2
PREP, COOKING = 5, 10
CALORIES = 155
DURATION = 36

RECIPE = {
    "en-US": (
        "Scrambled eggs with tomatoes", "Dinner", "Mediterranean-style",
        "one skillet, three ingredients, cooking for two",
        "Fold four beaten eggs into softened tomato with a pinch of oregano. Cook gently until the eggs are fully set.",
        ("4 eggs", "1 tomato", "Dried oregano to taste"),
        ("Wash the tomato and cut it into small, even pieces.",
         "In a bowl, beat the eggs until the yolks and whites blend.",
         "Cook the tomato in a nonstick skillet over medium heat until soft and most of the juice has evaporated. Add a spoonful of water if it sticks.",
         "Pour in the eggs and add the oregano. Gently fold the eggs until fully set with no liquid egg left. Divide between two plates.")),
    "es-MX": (
        "Huevos con jitomate", "Cena", "Estilo mediterráneo",
        "un solo sartén, tres ingredientes, cocina para dos",
        "Agrega cuatro huevos batidos al jitomate ya suave y añade una pizca de orégano. Revuelve con suavidad hasta que cuajen.",
        ("4 huevos", "1 jitomate", "Orégano seco al gusto"),
        ("Lava el jitomate y córtalo en cubitos del mismo tamaño.",
         "En un tazón, bate los huevos hasta que se mezclen las yemas y las claras.",
         "Cocina el jitomate en un sartén antiadherente a fuego medio hasta que se suavice y se evapore casi todo el jugo. Si se pega, agrega una cucharada de agua.",
         "Vierte los huevos y agrega el orégano. Revuelve con suavidad hasta que cuajen por completo y no quede huevo líquido. Reparte en dos platos.")),
}


def video_data(locale):
    # Use the visible dish description in both the recipe and video sitemap.
    _, _, _, _, description, _, _ = RECIPE[locale]
    def t(en, es):
        return local(locale, en, es)
    base = f"{SITE}/assets/cooking/tomato-eggs-{locale}"
    return {
        "@type": "VideoObject",
        "name": t("How to make scrambled eggs with tomato", "Cómo preparar huevos con jitomate"),
        "description": description,
        "thumbnailUrl": base + ".jpg", "contentUrl": base + ".mp4",
        "duration": f"PT{DURATION}S", "uploadDate": VIDEO_UPLOADED_AT[locale], "inLanguage": locale,
    }


# Keep the anchors stable and the order aligned with the four video chapters.
CHAPTERS = (
    ("prep", 5, "Dice the tomato", "Pica el jitomate",
     "Small tomato pieces on a cutting board", "Jitomate en cubitos sobre una tabla de cocina"),
    ("whisk", 11, "Beat the eggs", "Bate los huevos",
     "A whisk in a bowl of beaten eggs", "Un batidor en un tazón con huevos batidos"),
    ("tomato", 17, "Soften the tomato", "Suaviza el jitomate",
     "Diced tomato steaming in a skillet", "Jitomate en cubitos soltando vapor en un sartén"),
    ("eggs", 23, "Fold until set", "Revuelve hasta que cuajen",
     "Soft curds of cooked egg folded through the tomato", "Huevos ya cuajados mezclados con el jitomate"),
)


def method(locale, source, directions):
    """Build visible chapters and search data from the exact same actions."""
    items, steps = [], []
    assert len(directions) == len(CHAPTERS)
    for (slug, second, name_en, name_es, alt_en, alt_es), text in zip(CHAPTERS, directions):
        name = local(locale, name_en, name_es)
        alt = local(locale, alt_en, alt_es)
        anchor = "step-" + slug
        path = "/assets/cooking/" + anchor
        steps.append({"@type": "HowToStep", "name": name, "text": text,
                      "url": source + "#" + anchor, "image": SITE + path + ".jpg"})
        timestamp = f"{second // 60}:{second % 60:02d}"
        watch = local(locale, f"Play from {timestamp}", f"Ver desde {timestamp}")
        link = local(locale, "Link to this step", "Enlace a este paso")
        items.append(f'''<li id="{anchor}" tabindex="-1">
<span class="cook-scene"><img loading="lazy" decoding="async" src="{path}.jpg" width="640" height="640"
 srcset="{path}-240.jpg 240w, {path}.jpg 640w" sizes="84px" alt="{escape(alt)}">
<button type="button" hidden data-cook-at="{second}" aria-controls="cook-video" aria-label="{watch} · {escape(name)}">
<span aria-hidden="true">▶ {timestamp}</span></button></span>
<strong class="cook-step-name"><a href="#{anchor}" aria-label="{escape(name)} · {link}">{escape(name)}<svg aria-hidden="true" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"><path d="m10 14 4-4m-5-2 3-3a5 5 0 0 1 7 7l-3 3m-1 1-3 3a5 5 0 0 1-7-7l3-3"/></svg></a></strong> <span class="cook-step-text">{escape(text)}</span></li>''')
    return "".join(items), steps


def recipe_card(locale):
    def t(en, es):
        return local(locale, en, es)
    name, category, cuisine, keywords, description, ingredients, directions = RECIPE[locale]
    source = SITE + route("recipes", locale)
    image = "/assets/tomato-eggs.webp"
    video = video_data(locale)
    steps, instructions = method(locale, source, directions)
    schema = {
        "@context": "https://schema.org", "@type": "Recipe", "name": name, "recipeYield": SERVINGS,
        "image": SITE + image, "@id": source + "#recipe-card", "inLanguage": locale, "url": source,
        "description": description, "recipeCategory": category, "recipeCuisine": cuisine, "keywords": keywords,
        "author": {"@type": "Organization", "name": COOK, "url": SITE + "/"},
        "publisher": {"@id": SITE + "/#publisher"},
        "prepTime": f"PT{PREP}M", "cookTime": f"PT{COOKING}M", "totalTime": f"PT{PREP+COOKING}M",
        "nutrition": {"@type": "NutritionInformation", "calories": f"{CALORIES} kcal"},
        "recipeIngredient": ingredients,
        "recipeInstructions": instructions,
        "video": video,
    }
    items = "".join(f"<li>{escape(item)}</li>" for item in ingredients)
    sizes = "(max-width: 55rem) 90vw, (max-width: 86rem) 44vw, 36rem"
    avif = ", ".join(f"/assets/tomato-eggs-{width}.avif {width}w" for width in (400, 720, 1040))
    webp = ", ".join(f"/assets/tomato-eggs-{width}.webp {width}w" for width in (560, 720))
    times = ((t('Prep', 'Preparación'), PREP), (t('Cook', 'Cocción'), COOKING), ('Total', PREP + COOKING))
    clock = ''.join(f'<div><dt>{label}</dt><dd><time datetime="PT{n}M">{n} min</time></dd></div>' for label, n in times)
    return f'''<div class="fg-recipe-card" id="recipe-card" tabindex="-1">
<div class="fg-recipe-heading">
<p class="fg-yield">{category} · {cuisine} · {t(f"Serves {SERVINGS}", f"{SERVINGS} porciones")}</p>
<h2 class="cook-card-name">{escape(name)}</h2>
<dl class="cook-clock" aria-label="{t("Estimated time", "Tiempo estimado")}">{clock}</dl>
<div class="cook-ingredients"><h3>{t("Ingredients", "Ingredientes")}</h3><ul>{items}</ul></div>
<div class="cook-tools"><button type="button" class="button" hidden data-cook-open aria-haspopup="dialog">{t("Cook step by step", "Cocinar paso a paso")}</button>
<a class="text-link" data-recipe-servings href="{route("scaler", locale)}?recipe=tomato-eggs#card-servings">{t("Adjust servings", "Ajustar porciones")} <span aria-hidden="true">→</span></a></div></div>
<figure class="fg-serving"><picture><source type="image/avif" srcset="{avif}" sizes="{sizes}">
<img class="fg-finished-dish" src="{image}" srcset="{webp}, {image} 1280w" sizes="{sizes}" width="1280" height="853" fetchpriority="high" decoding="async" alt="{t("A bowl of scrambled eggs with tomato on a yellow checkered cloth.", "Un tazón de huevos revueltos con jitomate sobre un mantel de cuadros amarillos.")}"></picture>
<figcaption>{t("Serving illustration", "Sugerencia de presentación")} · {t("Recipe by", "Receta de")} <b>{COOK}</b></figcaption></figure>
<div class="cook-directions">
<h3>{t("Method", "Preparación")}</h3><ol id="cook-method">{steps}</ol>
<details class="cook-nutrition"><summary>{t(f"About {CALORIES} calories per serving", f"Aprox. {CALORIES} calorías por porción")}</summary>
<p>{t("This estimate uses 4 large eggs, 1 medium tomato and ½ teaspoon of dried oregano for two servings. It excludes oil, butter and sides.", "El cálculo para dos porciones incluye 4 huevos grandes, 1 jitomate mediano y ½ cucharadita de orégano seco. No incluye aceite, mantequilla ni guarniciones.")}</p></details>
<p class="cook-paper-link">{t("Watch the steps or change servings", "Ve el video o ajusta las porciones")} · {source.removeprefix("https://")}</p>
</div>
<div class="cook-movie" id="watch" tabindex="-1">
<h3>{t("See how the eggs come together", "Así se preparan los huevos")}</h3>
<p id="cook-duration">{t("Silent animation", "Animación sin sonido")} · {DURATION} {t("seconds", "segundos")}</p>
<video id="cook-video" controls playsinline preload="none" width="1280" height="720" aria-label="{video["name"]}" aria-describedby="cook-duration" aria-details="cook-method" poster="{video["thumbnailUrl"].removeprefix(SITE)}" src="{video["contentUrl"].removeprefix(SITE)}"></video>
<a class="cook-return" data-cook-return hidden href="#cook-method">{t("Back to the recipe steps", "Volver a los pasos de la receta")}</a>
<p data-recipe-description>{description}</p>
</div>
<p class="fg-recipe-shortage"><strong>{t("Already have 4 eggs and oregano?", "¿Ya tienes 4 huevos y orégano?")}</strong>
<span data-recipe-once>{t("Buy 1 tomato for two servings.", "Compra 1 jitomate para dos porciones.")}</span>
<span data-recipe-twice hidden>{t("For both meals, buy 4 more eggs and 2 tomatoes.", "Para las dos comidas compra 4 huevos más y 2 jitomates.")}</span>
<a href="#example">{t("Plan tomorrow’s servings", "Planear las porciones de mañana")} <span aria-hidden="true">↓</span></a></p>
<div class="fg-recipe-source" id="recipe-source" tabindex="-1"><button hidden class="button" type="button" data-copy-recipe="{source}">{t("Copy the recipe link", "Copiar el enlace de la receta")}</button>
<a class="text-link" data-recipe-address href="{source}">{t("Recipe link", "Enlace de la receta")}</a><noscript>{t("Use the link’s menu to copy its address.", "Usa el menú del enlace para copiar la dirección.")}</noscript><button type="button" class="text-link" hidden data-print-recipe>{t("Print recipe", "Imprimir receta")}</button><a class="text-link cook-save-card" href="/assets/recipe-card-{locale}.png" download>{t("Save recipe card", "Guardar la receta como imagen")}</a>
<span data-copy-result role="status"></span></div>
<script id="recipe-data" type="application/ld+json">{json.dumps(schema, ensure_ascii=False)}</script></div>'''


def kitchen_controls(locale):
    def t(en, es):
        return local(locale, en, es)
    labels = t(('Not for me', 'Needs work', 'Good', 'Very good', 'Loved it'),
               ('No me gustó', 'Mejorable', 'Bien', 'Muy bien', 'Me encantó'))
    stars = ''.join(f'<label><input type="radio" required name="stars" value="{i}" aria-label="{i} {t("of", "de")} 5 · {name}">'
                    f'<span aria-hidden="true">★</span><span class="cook-score">{i}</span></label>' for i, name in enumerate(labels, 1))
    return f'''<dialog id="cook-view" aria-labelledby="cook-title" aria-describedby="cook-current">
<div class="cook-top"><img width="64" height="64" alt="" src="/assets/tool-pear-cook.webp"><h2 id="cook-title">{RECIPE[locale][0]}</h2>
<button type="button" data-cook-close>{t("Close", "Cerrar")}</button></div>
<div aria-live="polite" aria-atomic="true">
<p data-cook-count tabindex="-1"></p><p id="cook-current"></p></div>
<div class="cook-foot"><button type="button" data-cook-back>{t("Back", "Atrás")}</button>
<button type="button" class="button" data-cook-next autofocus>{t("Next", "Siguiente")}</button></div>
<button type="button" data-cook-rate hidden>{t("Made it? Rate this recipe", "¿Ya la preparaste? Califica la receta")}</button>
</dialog>
<p data-ratings-unavailable hidden><span role="status">{t("Ratings are temporarily unavailable.", "Por ahora no se pueden cargar las calificaciones.")}</span>
<button type="button" data-ratings-retry>{t("Retry loading ratings", "Volver a cargar las calificaciones")}</button></p>
<section class="cook-feedback" data-recipe-feedback hidden aria-labelledby="rate-title">
<h2 id="rate-title">{t("How did your eggs turn out?", "¿Cómo te quedaron los huevos?")}</h2>
<p data-ratings-average></p>
<details data-rate-editor><summary tabindex="0">{t("Rate this recipe", "Calificar esta receta")}</summary>
<form autocomplete="off"><fieldset><legend>{t("Choose a score from 1 to 5", "Elige una calificación del 1 al 5")}</legend>
<div class="cook-stars">{stars}</div></fieldset>
<label class="cook-confirm"><input type="checkbox" required>{t("I made this recipe.", "Preparé esta receta.")}</label>
<p>{t("Your score counts toward the public average in both languages. This browser keeps a random code for edits and removal and remembers if a change is unconfirmed. We store your score and a hash of the code until you remove the score. Clearing site data erases your code and leaves your score in the average.", "Tu calificación cuenta para el promedio público en ambos idiomas. Este navegador guarda un código al azar para cambiarla o eliminarla y recuerda si hay un cambio sin confirmar. Conservamos tu calificación y una huella del código hasta que la elimines. Si borras los datos del sitio, pierdes el código y tu calificación sigue contando en el promedio.")}</p>
<div class="cook-submit"><button type="submit" class="button">{t("Submit rating", "Enviar calificación")}</button>
<button type="button" data-rating-remove hidden>{t("Remove my rating", "Eliminar mi calificación")}</button></div></form></details>
<p role="status" tabindex="-1" data-rating-status></p></section>
<script type="module" src="/assets/cooking-guide.mjs"></script>'''
