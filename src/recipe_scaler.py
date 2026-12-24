"""A bilingual recipe card with an editable serving calculator."""
import kitchen_stories as stories
from html import escape
import json

from routes import local, route


COPY = {
    "en-US": {
        "title": "Recipe scaler to halve or double a recipe", "description": "Use the free recipe scaler to halve or double dinner, set aside lunch and see which ingredients you still need to buy.",
        "heading": "How much do you need for dinner?",
        "intro": "Choose how many people will eat tonight and how many extra servings you want. See what you still need to buy.",
        "yieldHeading": "Try the tomato eggs example", "ownYield": "Your recipe amounts", "cardYield": "Servings for the recipe card", "shortHeading": "Still to buy", "sampleGaps": "2 eggs and 1½ tomatoes",
        "home": "Home",
        "recipeName": "Tomato eggs", "egg": "Eggs", "tomato": "Tomatoes", "oregano": "Oregano",
        "eggUnit": "eggs", "tomatoUnit": "tomatoes", "originalYield": "Servings in the original recipe", "dinner": "For dinner", "lunch": "Extra servings (optional)",
        "servingHelp": "Half and Double change dinner only. For exactly half of a 4-serving recipe, choose Half recipe for dinner and set extra servings to 0. You’ll get 2 servings.", "half": "Half recipe for dinner", "double": "Double recipe for dinner",
        "firstAmount": "{item} · {original} → {amount}", "tooLarge": "Enter a smaller original serving count to use this shortcut.",
        "cardUnavailable": "This is the original recipe for two. Use Back to return to the amounts you entered.", "cardSaved": "Your changes stay with this page in this tab.", "cardIngredients": "Ingredients for the original two servings", "cardExample": "For two dinner servings, use 4 eggs, 1 tomato and oregano to taste. With 4 eggs at home, buy 1 tomato.",
        "editor": "Your recipe", "name": "Recipe name",
        "ingredients": "Ingredients", "formatHelp": "Use the same unit for the recipe and what you have at home. Fractions like ½ and 1 1/2 work too.",
        "stock": "This assumes you have {items} at home.", "sampleStock": "4 eggs and 0 tomatoes",
        "edit": "Edit amounts at home", "change": "Change servings", "tip": "Only measured shortages go on your list. Check ingredients marked “To taste” at home.",
        "item": "Ingredient", "amount": "Original amount", "unit": "Unit (optional)", "have": "On hand (optional)", "taste": "To taste",
        "add": "Add an ingredient", "remove": "Remove", "apply": "Show amounts for my servings", "reset": "Reset to example",
        "confirm": "Replace your recipe with the original tomato eggs example?", "print": "Print recipe",
        "result": "Amounts for these servings", "seeResult": "See amounts for my servings", "openExample": "See the example amounts", "start": "Change dinner servings", "original": "Original", "pantry": "On hand",
        "needed": "For the recipe", "gap": "Still needed", "unknown": "Check how much you have", "enough": "Have enough", "tasteGap": "Check your seasoning",
        "empty": "Add an ingredient to see how much you need.", "incomplete": "Complete the highlighted entries for the full result.",
        "unfinished": "Complete the entries for the full result.", "yieldMissing": "Enter the number of servings you want.",
        "originalLine": "The original recipe makes {original}.", "servingLine": "{dinner} for dinner + {lunch} extra = {total} {servings}.", "oneServing": "serving", "manyServings": "servings",
        "scaleLine": "{factor}× the original recipe", "amountHelp": "Enter 0 if you have none. Leave On hand blank to keep any previous list quantity until you check.",
        "send": "Add the missing amounts to my grocery list", "openList": "Open my grocery list", "listReady": "Open your grocery list to review its quantities.",
        "addedGroceries": "Added {items}.", "checkOregano": "Check your oregano.",
        "skippedItems": "Skipped {items}.", "reviewKept": "See the skipped items on your grocery list.",
        "undoList": "You can undo this on your grocery list.",
        "fullyStocked": "You have enough of every ingredient with a measured pantry amount.",
        "noKnown": "Enter what you have at home to find the quantities still needed.", "tasteOnly": "All ingredients are to taste. Check your seasonings at home.",
        "oneUnknown": "1 ingredient still needs a pantry amount.", "manyUnknown": "{n} ingredients still need pantry amounts.",
        "oneSeasoning": "Check 1 ingredient to taste.", "manySeasonings": "Check {n} ingredients to taste.",
        "transferFail": "This browser could not update your grocery list. Print the recipe to keep the amounts.",
        "transferInvalid": "Check the marked fields before adding groceries.", "saveSession": "Edits are saved for this browser tab.",
        "save": "Edits are saved in this browser.", "saveIssue": "Your browser could not save this recipe. Print a copy to keep it.",
        "noJS": "This example serves three. You can print it with your browser’s Print command. Turn on JavaScript to enter your own recipe.",
        "errorName": "Enter a name.", "errorPositive": "Enter an amount greater than zero, such as 2 or 1/2.",
        "errorZero": "Enter zero or a positive quantity, such as 0.5 or 1/2.", "errorTotal": "Enter a dinner or extra serving amount above zero.",
        "errorRows": "Add at least one ingredient.", "updated": "Ingredient amounts updated.", "added": "Ingredient added.", "removed": "Ingredient removed.",
        "resetDone": "The tomato eggs example is ready.", "related": "Use the recipe or make a grocery list", "recipeLink": "Read the tomato eggs recipe", "listLink": "Make a grocery checklist", "plannerLink": "Plan the week’s dinners",
    },
    "es-MX": {
        "title": "Calculadora de porciones para recetas", "description": "Ajusta la receta a la mitad o al doble. Aparta una porción para mañana y pasa los ingredientes que te falten a tu lista de compras.",
        "heading": "¿Cuánto necesitas para la cena?",
        "intro": "Anota cuántas porciones necesitas para la cena y cuántas más quieres guardar. Luego revisa qué ingredientes te falta comprar.",
        "yieldHeading": "Prueba con huevos con jitomate", "ownYield": "Las cantidades de tu receta", "cardYield": "Porciones para la receta de la tarjeta", "shortHeading": "Te falta comprar", "sampleGaps": "2 huevos y 1½ jitomates",
        "home": "Inicio",
        "recipeName": "Huevos con jitomate", "egg": "Huevos", "tomato": "Jitomates", "oregano": "Orégano",
        "eggUnit": "huevos", "tomatoUnit": "jitomates", "originalYield": "Porciones de la receta original", "dinner": "Para la cena", "lunch": "Porciones extra (opcional)",
        "servingHelp": "Si haces media receta o el doble, las porciones extra no cambian. Para pasar de 4 a 2 porciones, elige Media receta para la cena y anota 0 en Porciones extra.", "half": "Media receta para la cena", "double": "Doble receta para la cena",
        "firstAmount": "{item} · {original} → {amount}", "tooLarge": "Anota un número menor de porciones originales para usar este botón.",
        "cardUnavailable": "Esta es la receta original para dos. Usa el botón Atrás para volver a las cantidades que anotaste.", "cardSaved": "Tus cambios se conservan en esta pestaña.", "cardIngredients": "Ingredientes para las dos porciones originales", "cardExample": "Para dos porciones de cena, usa 4 huevos, 1 jitomate y orégano al gusto. Si tienes los 4 huevos, compra 1 jitomate.",
        "editor": "Tu receta", "name": "Nombre de la receta",
        "ingredients": "Ingredientes", "formatHelp": "Usa la misma unidad para la receta y lo que tienes en casa. Puedes escribir ½ o 1 1/2.",
        "stock": "El cálculo supone que tienes {items} en casa.", "sampleStock": "4 huevos y 0 jitomates",
        "edit": "Editar cantidades en casa", "change": "Cambiar porciones", "tip": "Solo se agregan a tu lista los faltantes que tienen cantidad. Revisa en casa lo que va al gusto.",
        "item": "Ingrediente", "amount": "Cantidad original", "unit": "Unidad (opcional)", "have": "En casa (opcional)", "taste": "Al gusto",
        "add": "Agregar un ingrediente", "remove": "Quitar", "apply": "Ver cantidades para mis porciones", "reset": "Restablecer el ejemplo",
        "confirm": "¿Quieres reemplazar tu receta con el ejemplo original de huevos con jitomate?", "print": "Imprimir receta",
        "result": "Cantidades para estas porciones", "seeResult": "Ver las cantidades para mis porciones", "openExample": "Ver cantidades del ejemplo", "start": "Cambiar porciones de la cena", "original": "Original", "pantry": "En casa",
        "needed": "Para la receta", "gap": "Falta", "unknown": "Revisa cuánto tienes", "enough": "Ya alcanza", "tasteGap": "Revisa si tienes",
        "empty": "Agrega un ingrediente para ver la cantidad ajustada.", "incomplete": "Revisa los campos marcados para completar el cálculo.",
        "unfinished": "Completa los datos para ver el cálculo.", "yieldMissing": "Anota las porciones para ajustar la receta.",
        "originalLine": "La receta original rinde {original}.", "servingLine": "{dinner} para la cena + {lunch} extra = {total} {servings}.", "oneServing": "porción", "manyServings": "porciones",
        "scaleLine": "{factor}× la receta original", "amountHelp": "Escribe 0 si no tienes nada. Si aún no lo sabes, deja «En casa» en blanco para conservar la cantidad anterior en tu lista.",
        "send": "Agregar lo que falta a mi lista del súper", "openList": "Abrir mi lista del súper", "listReady": "Abre tu lista del súper para revisar las cantidades.",
        "addedGroceries": "Agregaste {items}.", "checkOregano": "Revisa si tienes orégano.",
        "skippedItems": "Omitiste {items}.", "reviewKept": "Los productos omitidos aparecen en el resumen de tu lista.",
        "undoList": "Puedes deshacer este cambio en tu lista del súper.",
        "fullyStocked": "Ya alcanza para todos los ingredientes que mediste en casa.", "noKnown": "Anota cuánto tienes en casa para calcular qué falta.",
        "tasteOnly": "Todos los ingredientes son al gusto. Revisa tus condimentos en casa.",
        "oneUnknown": "Falta anotar cuánto tienes de 1 ingrediente.", "manyUnknown": "Falta anotar cuánto tienes de {n} ingredientes.",
        "oneSeasoning": "Revisa 1 ingrediente al gusto.", "manySeasonings": "Revisa {n} ingredientes al gusto.",
        "transferFail": "El navegador no pudo actualizar tu lista del súper. Imprime la receta ajustada para conservar las cantidades.",
        "transferInvalid": "Revisa los campos marcados antes de agregar los productos.", "saveSession": "Los cambios se guardan en esta pestaña.",
        "save": "Tu receta se guarda en este navegador.", "saveIssue": "El navegador no pudo guardar la receta. Imprime una copia para conservarla.",
        "noJS": "Este ejemplo rinde tres porciones. Puedes imprimirlo desde tu navegador. Activa JavaScript para ajustar tu propia receta.",
        "errorName": "Escribe un nombre.", "errorPositive": "Escribe una cantidad mayor que cero, por ejemplo 2 o 1/2.",
        "errorZero": "Escribe cero o una cantidad positiva, por ejemplo 0.5 o 1/2.", "errorTotal": "Anota una cantidad mayor que cero para la cena o las porciones extra.",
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


def elena_soup(locale):
    def t(en, es):
        return local(locale, en, es)

    # These are recipe amounts. Never prefill the shopper's pantry.
    return {"name": t("Sunday lentil soup", "Sopa de lentejas del domingo"),
            "original": "4", "dinner": "4", "lunch": "0", "ingredients": [
                {"id": "soup-lentils", "name": t("Dry lentils", "Lentejas secas"), "amount": "1", "unit": t("cups", "tazas"), "have": "", "taste": False},
                {"id": "soup-broth", "name": t("Broth", "Caldo"), "amount": "4", "unit": t("cups", "tazas"), "have": "", "taste": False},
                {"id": "soup-salt", "name": t("Salt", "Sal"), "amount": "", "unit": "", "have": "", "taste": True},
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
    other = "es-MX" if locale == "en-US" else "en-US"
    soup = elena_soup(locale)
    data = json.dumps({"copy": c, "example": starter, "pairedExample": example(COPY[other]),
                       "soup": soup, "pairedSoup": elena_soup(other)}, ensure_ascii=False).replace("<", "\\u003c")
    yield_line = c["servingLine"].format(dinner=2, lunch=1, total=3, servings=c["manyServings"])
    action = f'<a class="rs-jump" data-rs-start href="#recipe-amounts">{c["openExample"]} ↓</a>'
    opening = stories.tool_intro(locale, c["heading"], c["intro"], action, css_class="rs-hero", tool_key="scaler")
    return f'''<div class="wrap rs" data-recipe-scaler data-locale="{locale}">

{opening}
<noscript><style>.rs .rs-editor, .rs .rs-result-actions {{display:none!important}} .rs .rs-layout {{grid-template-columns:minmax(0,48rem)}}</style></noscript>
<div id="soup-servings" tabindex="-1">
<section class="rs-soup-fallback"><h2>{soup["name"]}</h2>
<p>{local(locale, "For four, use 1 cup of dry lentils and 4 cups of broth. For six, use 1½ cups of lentils and 6 cups of broth. Add salt to taste.", "Para cuatro, usa 1 taza de lentejas secas y 4 tazas de caldo. Para seis, usa 1½ tazas de lentejas y 6 tazas de caldo. Agrega sal al gusto.")}</p>
<a href="{route("library", locale)}#soup-example">{local(locale, "Back to Elena’s recipe", "Volver a la receta de Elena")} →</a></section>
<div id="card-servings" tabindex="-1" role="region" aria-label="{c["change"]}">
<section class="rs-card-fallback"><h2>{c["cardIngredients"]}</h2><p>{c["cardExample"]}</p><a href="{route("recipes", locale)}#recipe-card">{c["recipeLink"]} →</a></section>
<div class="rs-layout">
<form class="rs-editor" data-editor inert novalidate><div class="rs-serving-block"><h2 data-yield-heading>{c["yieldHeading"]}</h2>
<div class="rs-soup-info" data-soup-info hidden>
<p>{local(locale, "This example stays separate from your saved recipe. Enter what you have before adding food to your list.", "Este ejemplo queda aparte de tu receta guardada. Anota lo que tienes antes de agregar productos a tu lista.")}</p>
<button type="button" data-six>{local(locale, "Set dinner for 6", "Cambiar la cena a 6 porciones")}</button>
</div>
<p class="rs-hint" data-card-note hidden>{c["cardUnavailable"]}</p>
<p class="rs-hint" hidden data-repeat-note>{local(locale, "The extra servings are for tomorrow’s dinner.", "Las porciones extra son para la cena de mañana.")}</p>
<div class="rs-servings">{field("original", c["originalYield"], "2", quantity=True)}{field("dinner", c["dinner"], "2", quantity=True)}{field("lunch", c["lunch"], "1", quantity=True)}</div>
<div class="rs-presets"><button type="button" data-dinner-preset="half" aria-describedby="rs-preset-help">{c["half"]}</button><button type="button" data-dinner-preset="double" aria-describedby="rs-preset-help">{c["double"]}</button></div>
<p class="rs-hint" id="rs-preset-help">{c["servingHelp"]}</p>
<div class="rs-shopping-summary" aria-live="polite" aria-atomic="true"><strong data-total>{yield_line}</strong>
<p><span>{c["shortHeading"]}</span> <b data-shortages>{c["sampleGaps"]}</b></p>
<p data-first-amount>{c["firstAmount"].format(item=c["egg"], original="4 " + c["eggUnit"], amount="6 " + c["eggUnit"])}</p>
<p data-stock-summary>{c["stock"].format(items=c["sampleStock"])}</p>
<p data-whole-items>{local(locale, "If sold whole, pick up 2 tomatoes. The list keeps the exact amount.", "Si compras por pieza, lleva 2 jitomates. La lista conserva la cantidad exacta.")}</p>
<p><a class="rs-jump" href="#rs-ingredients">{c["edit"]} ↓</a></p></div>
<div class="rs-controls"><button class="button rs-show-result" type="submit">{c["apply"]}</button></div></div>

<h2 class="rs-edit-title" id="rs-ingredients" tabindex="-1">{c["ingredients"]}</h2>{field("recipeName", c["name"], c["recipeName"], length=150)}<p class="rs-hint" id="rs-amount-help">{c["formatHelp"]} {c["amountHelp"]}</p>
<div data-ingredients>{initial_rows}</div><button type="button" data-add>+ {c["add"]}</button>
<div class="rs-actions"><a class="rs-jump" href="#recipe-amounts">{c["seeResult"]} →</a><button type="button" data-reset>{c["reset"]}</button></div>
<p class="rs-hint" data-saved>{c["save"]}</p></form>
<section class="rs-result" id="recipe-amounts" aria-labelledby="rs-result-heading">
<div class="rs-result-head"><p class="rs-label" data-result-name>{c["recipeName"]}</p><h2 id="rs-result-heading" tabindex="-1">{c["result"]}</h2></div>
<p class="rs-original" data-original>{c["originalLine"].format(original="2 " + c["manyServings"])}</p>
<div class="rs-yield"><p data-yield>{yield_line}</p><p data-factor>{c["scaleLine"].format(factor="1½")}</p></div>
<ul class="rs-ledger" data-results>{sample_rows(c, locale)}</ul>
<div class="rs-result-actions" data-result-actions inert><p class="rs-hint">{c["tip"]}</p>
<div class="rs-transfer-step"><button type="button" data-transfer>{c["send"]}</button>
<div class="rs-transfer-feedback"><p data-transfer-status role="status" aria-atomic="true" tabindex="-1"></p>
<a href="{route("list", locale)}#worksheet" data-open-list hidden>{c["openList"]} →</a></div></div>
<button type="button" data-print>{c["print"]}</button>
<a href="#card-servings">{c["change"]} <span aria-hidden="true">↑</span></a></div>
<noscript><p>{c["noJS"]}</p></noscript></section></div></div></div>
<p class="rs-sr" role="status" aria-live="polite" data-status></p>
<nav class="rs-next" aria-label="{c["related"]}"><h2>{c["related"]}</h2>
<a class="rs-related-soup" href="{route("library", locale)}#soup-example">{local(locale, "Back to Elena’s soup", "Volver a la sopa de Elena")} →</a>
<a class="rs-related-eggs" href="{route("recipes", locale)}#recipe-card">{c["recipeLink"]} →</a><a href="{route("list", locale)}">{c["listLink"]} →</a><a href="{route("meals", locale)}">{c["plannerLink"]} →</a></nav>
<template data-row-template>{ingredient(c)}</template><script type="application/json" data-scaler-config>{data}</script></div>
<script type="module" src="/assets/recipe-scaler.mjs"></script>'''
