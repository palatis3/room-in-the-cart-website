"""A bilingual recipe card with an editable serving calculator."""
from html import escape
import json

from routes import route


COPY = {
    "en-US": {
        "title": "Recipe serving calculator and recipe multiplier", "description": "Use the recipe serving calculator to cook for a different number of people. Add a lunch portion, enter what you have and make a list of what’s missing.",
        "heading": "Recipe serving calculator",
        "intro": "Double a recipe or scale it to any number of servings. Add what’s in your pantry to see how much you still need.",
        "yieldHeading": "How many servings?", "totalHint": "{total} {servings} in total", "shortHeading": "Still to buy", "sampleGaps": "2 eggs and 1½ tomatoes",
        "home": "Home", "sampleCaption": "Serving illustration · Tomato eggs", "photoAlt": "Scrambled eggs with tomato and oregano.",
        "recipeName": "Tomato eggs", "egg": "Eggs", "tomato": "Tomatoes", "oregano": "Oregano",
        "eggUnit": "eggs", "tomatoUnit": "tomatoes", "originalYield": "Servings in the original recipe", "dinner": "For dinner", "lunch": "For tomorrow’s lunch (optional)",
        "servingHelp": "For tomato eggs, the original recipe serves two with four eggs. To double it, enter 4 for dinner and leave lunch blank. Use eight eggs. For half, enter 1 serving and use two eggs.", "editor": "Your recipe", "name": "Recipe name",
        "ingredients": "Ingredients", "formatHelp": "Use the same unit in both boxes. If the recipe calls for cups, enter what you have in cups. You can type half as 0.5 or ½, and one and a half as 1 1/2. Type 1000 without a comma.",
        "item": "Ingredient", "amount": "Original amount", "unit": "Unit (optional)", "have": "On hand (optional)", "taste": "To taste",
        "add": "Add an ingredient", "remove": "Remove", "apply": "Show scaled recipe", "reset": "Reset to example",
        "confirm": "Replace your recipe with the original tomato eggs example?", "print": "Print recipe",
        "result": "Scaled recipe", "seeResult": "See my scaled ingredients", "original": "Original", "pantry": "On hand",
        "needed": "For the recipe", "gap": "Still needed", "unknown": "Pantry amount unknown", "enough": "Have enough", "tasteGap": "Check your seasoning",
        "empty": "Add an ingredient to see its scaled quantity.", "incomplete": "Complete the highlighted entries for the full result.",
        "unfinished": "Complete the entries for the full result.", "yieldMissing": "Enter the servings to scale the recipe.",
        "originalLine": "The original recipe makes {original}.", "servingLine": "{dinner} for dinner + {lunch} for lunch = {total} {servings}.", "oneServing": "serving", "manyServings": "servings",
        "scaleLine": "{factor}× the original recipe", "amountHelp": "Pantry amounts use the unit entered for each ingredient. Blank means unknown.",
        "send": "Add known shortages to my grocery list", "openList": "Open my grocery list", "listReady": "Your grocery list is ready to review.",
        "oneSelected": "1 known shortage selected.", "manySelected": "{n} known shortages selected.", "fullyStocked": "You have enough of every ingredient with a measured pantry amount.",
        "noKnown": "Enter what you have at home to find the quantities still needed.", "tasteOnly": "All ingredients are to taste. Check your seasonings at home.",
        "oneUnknown": "1 ingredient still needs a pantry amount.", "manyUnknown": "{n} ingredients still need pantry amounts.",
        "oneSeasoning": "Check 1 ingredient to taste.", "manySeasonings": "Check {n} ingredients to taste.",
        "transferFail": "This browser could not update your grocery list. Print the scaled recipe to keep the quantities.",
        "transferInvalid": "Check the marked fields before adding groceries.", "saveSession": "Edits are saved for this browser tab.",
        "save": "Edits are saved in this browser.", "saveIssue": "Your browser could not save this recipe. Print a copy to keep it.",
        "noJS": "This example serves three. You can print it with your browser’s Print command. Turn on JavaScript to enter your own recipe.",
        "errorName": "Enter a name.", "errorPositive": "Enter an amount greater than zero, such as 2 or 1/2.",
        "errorZero": "Enter zero or a positive quantity, such as 0.5 or 1/2.", "errorTotal": "Enter at least one positive dinner or lunch quantity.",
        "errorRows": "Add at least one ingredient.", "updated": "Scaled recipe updated.", "added": "Ingredient added.", "removed": "Ingredient removed.",
        "resetDone": "The tomato eggs example is ready.", "related": "Use the recipe or make a grocery list", "recipeLink": "Read the tomato eggs recipe", "listLink": "Make a grocery checklist", "plannerLink": "Plan the week’s dinners",
    },
    "es-MX": {
        "title": "Calculadora de porciones para recetas", "description": "Usa la calculadora de porciones para ajustar tu receta. Aparta una porción para mañana, anota lo que tienes y pasa lo que te falta a la lista del súper.",
        "heading": "Calculadora de porciones para recetas",
        "intro": "Ajusta los ingredientes para la cena y las porciones que quieres guardar. Anota lo que tienes para saber qué falta comprar.",
        "yieldHeading": "¿Cuántas porciones vas a preparar?", "totalHint": "{total} {servings} en total", "shortHeading": "Te falta comprar", "sampleGaps": "2 huevos y 1½ jitomates",
        "home": "Inicio", "sampleCaption": "Sugerencia de presentación · Huevos con jitomate", "photoAlt": "Huevos revueltos con jitomate y orégano.",
        "recipeName": "Huevos con jitomate", "egg": "Huevos", "tomato": "Jitomates", "oregano": "Orégano",
        "eggUnit": "huevos", "tomatoUnit": "jitomates", "originalYield": "Porciones de la receta original", "dinner": "Para la cena", "lunch": "Para la comida de mañana (opcional)",
        "servingHelp": "La receta de huevos con jitomate lleva cuatro huevos para dos porciones. Para duplicarla, anota 4 para la cena y deja en blanco la comida de mañana. Usarás ocho huevos. Para la mitad, anota 1 porción y usa dos huevos.", "editor": "Tu receta", "name": "Nombre de la receta",
        "ingredients": "Ingredientes", "formatHelp": "Usa la misma unidad en las dos casillas. Si la receta pide tazas, anota también en tazas lo que tienes. Para media taza puedes escribir 0.5 o ½. Para una taza y media, escribe 1 1/2. Escribe 1000 sin coma.",
        "item": "Ingrediente", "amount": "Cantidad original", "unit": "Unidad (opcional)", "have": "En casa (opcional)", "taste": "Al gusto",
        "add": "Agregar un ingrediente", "remove": "Quitar", "apply": "Ver receta ajustada", "reset": "Restablecer el ejemplo",
        "confirm": "¿Quieres reemplazar tu receta con el ejemplo original de huevos con jitomate?", "print": "Imprimir receta",
        "result": "Receta ajustada", "seeResult": "Ver las cantidades para mi receta", "original": "Original", "pantry": "En casa",
        "needed": "Para la receta", "gap": "Falta", "unknown": "Sin dato de despensa", "enough": "Ya alcanza", "tasteGap": "Revisa si tienes",
        "empty": "Agrega un ingrediente para ver la cantidad ajustada.", "incomplete": "Revisa los campos marcados para completar el cálculo.",
        "unfinished": "Completa los datos para ver el cálculo.", "yieldMissing": "Anota las porciones para ajustar la receta.",
        "originalLine": "La receta original rinde {original}.", "servingLine": "{dinner} para la cena + {lunch} para mañana = {total} {servings}.", "oneServing": "porción", "manyServings": "porciones",
        "scaleLine": "{factor}× la receta original", "amountHelp": "Anota lo que tienes en la unidad de cada ingrediente. Si dejas el campo vacío, la cantidad queda pendiente.",
        "send": "Agregar lo que falta a mi lista del súper", "openList": "Abrir mi lista del súper", "listReady": "Tu lista del súper está lista para revisar.",
        "oneSelected": "Seleccionaste 1 faltante con cantidad conocida.", "manySelected": "Seleccionaste {n} faltantes con cantidades conocidas.",
        "fullyStocked": "Ya alcanza para todos los ingredientes que mediste en casa.", "noKnown": "Anota cuánto tienes en casa para calcular qué falta.",
        "tasteOnly": "Todos los ingredientes son al gusto. Revisa tus condimentos en casa.",
        "oneUnknown": "Falta anotar cuánto tienes de 1 ingrediente.", "manyUnknown": "Falta anotar cuánto tienes de {n} ingredientes.",
        "oneSeasoning": "Revisa 1 ingrediente al gusto.", "manySeasonings": "Revisa {n} ingredientes al gusto.",
        "transferFail": "El navegador no pudo actualizar tu lista del súper. Imprime la receta ajustada para conservar las cantidades.",
        "transferInvalid": "Revisa los campos marcados antes de agregar los productos.", "saveSession": "Los cambios se guardan en esta pestaña.",
        "save": "Tu receta se guarda en este navegador.", "saveIssue": "El navegador no pudo guardar la receta. Imprime una copia para conservarla.",
        "noJS": "Este ejemplo rinde tres porciones. Puedes imprimirlo desde tu navegador. Activa JavaScript para ajustar tu propia receta.",
        "errorName": "Escribe un nombre.", "errorPositive": "Escribe una cantidad mayor que cero, por ejemplo 2 o 1/2.",
        "errorZero": "Escribe cero o una cantidad positiva, por ejemplo 0.5 o 1/2.", "errorTotal": "Anota una cantidad mayor que cero para la cena o para mañana.",
        "errorRows": "Agrega por lo menos un ingrediente.", "updated": "Receta ajustada.", "added": "Ingrediente agregado.", "removed": "Ingrediente eliminado.",
        "resetDone": "El ejemplo de huevos con jitomate está listo.", "related": "Consulta la receta o prepara tu lista del súper", "recipeLink": "Ver la receta de huevos con jitomate", "listLink": "Hacer la lista del súper", "plannerLink": "Planear las cenas de la semana",
    },
}


def metadata(locale):
    c = COPY[locale]
    return c["title"], c["description"]


def example(c):
    return {"name": c["recipeName"], "original": "2", "dinner": "2", "lunch": "1", "ingredients": [
        {"id": "original-eggs", "name": c["egg"], "amount": "4", "unit": c["eggUnit"], "have": "4", "taste": False},
        {"id": "original-tomato", "name": c["tomato"], "amount": "1", "unit": c["tomatoUnit"], "have": "0", "taste": False},
        {"id": "original-oregano", "name": c["oregano"], "amount": "", "unit": "", "have": "", "taste": True},
    ]}


def field(name, label, value="", *, quantity=False, length=100):
    return f'''<label class="rs-field"><span>{label}</span><input type="text" name="{name}" value="{escape(value, quote=True)}"
 maxlength="{32 if quantity else length}" autocomplete="off"{' spellcheck="false"' if quantity else ''}><small data-error hidden></small></label>'''


def ingredient(c, item=None, number=""):
    item = item or {"id": "", "name": "", "amount": "", "unit": "", "have": "", "taste": False}
    return f'''<fieldset class="rs-ingredient" data-ingredient-id="{item["id"]}"><legend>{c["item"]} <span data-number>{number}</span></legend>
<div class="rs-item-head">{field("name", c["item"], item["name"])}<button class="rs-remove" type="button" data-remove>{c["remove"]}</button></div>
<label class="rs-taste"><input type="checkbox" name="taste"{" checked" if item["taste"] else ""}>{c["taste"]}</label>
<div class="rs-amount-fields"{" hidden" if item["taste"] else ""}>{field("amount", c["amount"], item["amount"], quantity=True)}{field("unit", c["unit"], item["unit"], length=40)}{field("have", c["have"], item["have"], quantity=True)}</div></fieldset>'''


def sample_rows(c, locale):
    """The same starter quantities are available before interactive enhancement."""
    samples = (
        (c["egg"], "4 " + c["eggUnit"], "4 " + c["eggUnit"], "6 " + c["eggUnit"], "2 " + c["eggUnit"]),
        (c["tomato"], "1 " + ("jitomate" if locale == "es-MX" else "tomato"), "0 " + c["tomatoUnit"],
         "1½ " + c["tomatoUnit"], "1½ " + c["tomatoUnit"]),
        (c["oregano"], c["taste"], "—", c["taste"], c["tasteGap"]),
    )
    return "".join(f'''<li><h3>{name}</h3><dl><div><dt>{c["original"]}</dt><dd>{base}</dd></div>
<div><dt>{c["pantry"]}</dt><dd>{have}</dd></div><div class="rs-key"><dt>{c["needed"]}</dt><dd>{need}</dd></div>
<div class="rs-key"><dt>{c["gap"]}</dt><dd>{gap}</dd></div></dl></li>''' for name, base, have, need, gap in samples)


def render(locale):
    c = COPY[locale]
    starter = example(c)
    initial_rows = "".join(ingredient(c, item, index) for index, item in enumerate(starter["ingredients"], 1))
    data = json.dumps({"copy": c, "example": starter}, ensure_ascii=False).replace("<", "\\u003c")
    yield_line = c["servingLine"].format(dinner=2, lunch=1, total=3, servings=c["manyServings"])
    return f'''<div class="wrap rs" data-recipe-scaler data-locale="{locale}">
<a class="back-link" href="{route("home", locale)}">← {c["home"]}</a>
<header class="rs-hero"><div><h1>{c["heading"]}</h1><p>{c["intro"]}</p><a class="rs-jump" href="#recipe-amounts">{c["seeResult"]} ↓</a></div>
</header>
<noscript><style>.rs .rs-editor, .rs .rs-result-actions {{display:none!important}} .rs .rs-layout {{grid-template-columns:minmax(0,48rem)}}</style></noscript>
<div class="rs-layout">
<form class="rs-editor" data-editor inert novalidate><h2>{c["yieldHeading"]}</h2>
<div class="rs-servings">{field("original", c["originalYield"], "2", quantity=True)}{field("dinner", c["dinner"], "2", quantity=True)}{field("lunch", c["lunch"], "1", quantity=True)}</div>
<aside class="rs-sample-tip"><figure><img src="/assets/tomato-eggs-560.webp" width="560" height="373" alt="{c["photoAlt"]}"><figcaption>{c["sampleCaption"]}</figcaption></figure><p class="rs-hint">{c["servingHelp"]}</p></aside>
<div class="rs-shopping-summary" aria-live="polite" aria-atomic="true"><strong data-total>{c["totalHint"].format(total=3, servings=c["manyServings"])}</strong>
<p><span>{c["shortHeading"]}</span> <b data-shortages>{c["sampleGaps"]}</b></p></div>
<button class="button rs-show-result" type="submit">{c["apply"]}</button>
<h2 class="rs-edit-title">{c["ingredients"]}</h2>{field("recipeName", c["name"], c["recipeName"], length=150)}<p class="rs-hint">{c["formatHelp"]}</p>
<div data-ingredients>{initial_rows}</div><button type="button" data-add>+ {c["add"]}</button>
<div class="rs-actions"><a class="rs-jump" href="#recipe-amounts">{c["seeResult"]} →</a><button type="button" data-reset>{c["reset"]}</button></div>
<p class="rs-hint" data-saved>{c["save"]}</p></form>
<section class="rs-result" id="recipe-amounts" aria-labelledby="rs-result-heading">
<div class="rs-result-head"><p class="rs-label">{c["result"]}</p><h2 id="rs-result-heading" tabindex="-1" data-result-name>{c["recipeName"]}</h2></div>
<p class="rs-original" data-original>{c["originalLine"].format(original="2 " + c["manyServings"])}</p>
<div class="rs-yield"><p data-yield>{yield_line}</p><p data-factor>{c["scaleLine"].format(factor="1½")}</p></div>
<ul class="rs-ledger" data-results>{sample_rows(c, locale)}</ul><p class="rs-hint">{c["amountHelp"]}</p>
<div class="rs-result-actions" data-result-actions inert><button type="button" data-transfer>{c["send"]}</button>
<button type="button" data-print>{c["print"]}</button></div>
<div class="rs-transfer-feedback"><p data-transfer-status role="status" aria-atomic="true"></p>
<a href="{route("list", locale)}#worksheet" data-open-list hidden>{c["openList"]} →</a></div>
<noscript><p>{c["noJS"]}</p></noscript></section></div>
<p class="rs-sr" role="status" aria-live="polite" data-status></p>
<nav class="rs-next" aria-label="{c["related"]}"><h2>{c["related"]}</h2>
<a href="{route("recipes", locale)}#recipe-card">{c["recipeLink"]} →</a><a href="{route("list", locale)}">{c["listLink"]} →</a><a href="{route("meals", locale)}">{c["plannerLink"]} →</a></nav>
<template data-row-template>{ingredient(c)}</template><script type="application/json" data-scaler-config>{data}</script></div>
<script type="module" src="/assets/recipe-scaler.mjs"></script>'''
