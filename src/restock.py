"""Printable shelf count for staples bought in whole cans, bags or cartons."""
import kitchen_stories as stories
import json
from html import escape

from routes import local, route


SAMPLES = (
    ("Black beans (15 oz cans)", "Frijoles negros (latas)", 4, 3, 1, 1),
    ("Rice (1 lb bags)", "Tortillas de maíz (paquetes de medio kilo)", 2, 2, 0, 0),
    ("Milk (half-gallon cartons)", "Leche (cajas de 1 L)", 2, 0, 0, 0),
)
FIELDS = (
    ("minimum", "Packs I want available", "Paquetes que quiero tener disponibles"),
    ("shelf", "On the shelf now", "Hay en casa"),
    ("held", "Set aside", "Ya aparté"),
    ("incoming", "Still on the way", "Viene en camino"),
)


def metadata(locale):
    return (
        local(locale, "Pantry restock checklist for everyday staples",
              "Lista de despensa básica para saber qué reponer"),
        local(locale, "Make a pantry restock list. Count what’s on the shelf, set aside food for meals and subtract packs already on order before you shop.",
              "Prepara tu lista de despensa básica. Cuenta los paquetes que tienes, aparta los de la cena y descuenta los que ya vienen en camino."),
    )


def render(locale):
    def t(en, es):
        return local(locale, en, es)

    names = [t(row[0], row[1]) for row in SAMPLES]
    title = t("Which staples should I buy again?", "¿Qué básicos me faltan en la despensa?")
    labels = [t(en, es) for _, en, es in FIELDS]
    package_units = [
        (t("can", "lata"), t("cans", "latas")),
        (t("bag", "paquete"), t("bags", "paquetes")),
        (t("carton", "caja"), t("cartons", "cajas")),
    ]
    equation = t("{shelf} on hand − {held} set aside + {incoming} on the way = {covered}. Goal · {minimum}",
                 "{shelf} en casa − {held} que apartaste + {incoming} en camino = {covered}. Meta · {minimum}")
    receive = t("Received 1 {unit}", "Recibí 1 {unit}")
    shelf_action = t("Move it to the shelf.", "Suma 1 a lo que hay en la alacena.")
    cards, summaries = [], []
    for index, (row, name) in enumerate(zip(SAMPLES, names), start=1):
        amounts = row[2:]
        minimum, shelf, held, incoming = amounts
        available = shelf - held
        buy = max(0, minimum - available - incoming)
        singular, plural = package_units[index - 1]
        unit = singular if buy == 1 else plural
        inputs = []
        for (field, _, _), label, value in zip(FIELDS, labels, amounts):
            field_id = f"restock-{index}-{field}"
            inputs.append(f'<label for="{field_id}">{label}<input id="{field_id}" name="{field}" '
                          f'type="text" inputmode="numeric" maxlength="15" value="{value}" '
                          f'aria-describedby="restock-error-{index}"></label>')
        row_title = t(f"Example {index}", f"Ejemplo {index}")
        cards.append(f'''<fieldset data-restock-row data-unit-one="{singular}" data-unit-many="{plural}"><legend><span data-row-label>{row_title}</span><span data-row-name>{escape(name)}</span></legend>
<label for="restock-{index}-food">{t("Food and pack size", "Alimento y tamaño del paquete")}
<input id="restock-{index}-food" name="food" maxlength="100" value="{escape(name, quote=True)}" aria-describedby="restock-error-{index}"></label>
<div class="restock-fields">{"".join(inputs)}</div>
<div class="restock-count-result"><div class="restock-result-line"><a class="restock-row-answer" href="#restock-results"><span data-row-answer>{t("To buy", "Por comprar")} · {buy} {unit}</span><span aria-hidden="true">&nbsp;→</span><span class="restock-status">{t(" · Review the shopping quantities", " · Revisar cuánto comprar")}</span></a>
<button type="button" data-restock-receive hidden aria-label="{receive.format(unit=singular)}. {shelf_action}">{receive.format(unit=singular)}</button></div>
<p data-restock-math>{equation.format(shelf=shelf, held=held, incoming=incoming, covered=available+incoming, minimum=minimum)}</p></div>
<p id="restock-error-{index}" class="restock-error" data-row-error></p></fieldset>''')
        sums = [*amounts, available]
        counts = "".join(f'<div><dt>{label}</dt><dd data-amount="{key}">{value}</dd></div>'
                         for label, key, value in zip([*labels, t("Free to use now", "Disponible hoy")],
                                                      [*(field[0] for field in FIELDS), "available"], sums))
        summaries.append(f'''<li data-restock-result><div class="restock-line"><strong data-result-name id="restock-food-{index}">{name}</strong>
<span data-restock-quantity><span data-quantity-label>{t("To buy", "Por comprar")}</span> <b data-result-buy>{buy}</b> <span data-result-unit>{unit}</span></span>
<button type="button" hidden data-restock-use aria-describedby="restock-food-{index}">{t("Use example", "Usar ejemplo")} · {buy} {unit}</button>
<a href="#restock-{index}-food" class="stock-edit" id="stock-edit-{index}" aria-labelledby="stock-edit-{index} restock-food-{index}">{t("Edit", "Editar")}</a></div><dl>{counts}</dl></li>''')

    copy = {
        "equation": equation, "receive": receive, "shelfAction": shelf_action,
        "showCounts": t("Show shelf counts", "Mostrar cantidades de la despensa"),
        "hideCounts": t("Hide shelf counts", "Ocultar cantidades de la despensa"),
        "exampleCounts": t("Example shelf counts", "Cantidades de ejemplo"),
        "yourCounts": t("Your shelf counts", "Tus cantidades"),
        "exampleList": t("What to buy in this example", "Qué comprar en este ejemplo"),
        "yourList": t("What to buy", "Lo que falta comprar"),
        "example": t("Example", "Ejemplo"),
        "addExamples": t("Add the example items to my list", "Agregar los ejemplos a mi lista"),
        "add": t("Add what I need to my list", "Agregar lo que falta a mi lista"),
        "received": t("Moved one pack to the shelf. {shelf} on hand, {incoming} on the way.", "Pasaste un paquete a la alacena. Hay {shelf} en casa y {incoming} en camino."),
        "whole": t("Use whole packs. Enter 0, 1, 2 or more.", "Cuenta paquetes enteros. Escribe 0, 1, 2 o más."),
        "edit": t("Edit my counts", "Cambiar mis cantidades"),
        "name": t("Enter a food and pack size.", "Escribe el alimento y el tamaño del paquete."),
        "held": t("Set aside only packs that are on the shelf now.", "Solo puedes apartar paquetes que ya tengas en casa."),
        "pending": t("Check this row", "Revisa este renglón"),
        "buy": t("To buy", "Por comprar"),
        "pack": t("pack", "paquete"), "packs": t("packs", "paquetes"),
        "noShortage": t("You have enough of the foods you counted.", "Tienes suficiente de los alimentos que contaste."),
        "fixRows": t("Check the marked amounts before adding food to your list.", "Revisa las cantidades marcadas antes de agregar alimentos a tu lista."),
        "transferError": t("We couldn’t update your list. Open it to enter the amounts yourself.", "No pudimos actualizar tu lista. Ábrela para anotar las cantidades."),
        "unnamed": t("Food", "Alimento"),
        "saved": t("Your English and Spanish counts are saved separately in this browser.", "Tus cantidades en inglés y en español se guardan por separado en este navegador."),
        "session": t("Your edits last in this tab. Print a copy to keep them.", "Los cambios duran en esta pestaña. Imprime una copia para guardarlos."),
        "unsaved": t("This browser can’t save these edits. Print a copy to keep them.", "Este navegador no puede guardar los cambios. Imprime una copia para conservarlos."),
    }
    config = json.dumps(copy, ensure_ascii=False).replace("<", "\\u003c")

    actions = f"""<div class="restock-links"><a class="text-link" href="#restock-results" data-restock-start>{t("See the three shelf counts", "Ver la cuenta de los tres alimentos")}</a>
<a class="text-link" href="#restock-results" data-restock-review hidden>{t("See what to buy", "Ver qué comprar")}</a></div>"""
    plans = stories.tool_plan_note(locale, "household", t(
        "Your counts stay in this browser. On iPhone, your pantry is private and you choose what to share.",
        "Las cantidades se quedan en este navegador. En el iPhone, tu despensa es privada y tú decides qué compartir."))
    opening = stories.tool_intro(locale, title,
        t("Count every pack on the shelf, including any saved for a meal. How many packs do you want left after you set some aside?",
          "Cuenta todos los que hay en la alacena, incluso los apartados. ¿Cuántos paquetes quieres que queden después de apartar los de tus comidas?"),
        actions, css_class="restock-intro", heading_id="restock-title", tool_key="restock")
    return f'''<section id="restock-checklist" class="restock wrap" data-restock-locale="{locale}" aria-labelledby="restock-title">
<script>
{{
  const checklist = document.currentScript.parentElement;
  const key = 'roominthecart:restock:v1:' + checklist.dataset.restockLocale;
  for (const store of ['sessionStorage', 'localStorage']) {{
    try {{
      if (window[store].getItem(key) !== null) {{ checklist.dataset.restoring = ''; break; }}
    }} catch {{ /* The other browser store may still be available. */ }}
  }}
  document.addEventListener('DOMContentLoaded', () => delete checklist.dataset.restoring, {{once:true}});
}}
</script>
{opening}
<div class="restock-work">
<section id="restock-counts" hidden data-restock-editor aria-labelledby="restock-edit-title"><h2 id="restock-edit-title">{copy["exampleCounts"]}</h2>
<p>{t("Change the foods and pack sizes to match your shelf. Count whole packs and enter 0 for none.", "Cambia los alimentos y tamaños según lo que tengas en casa. Cuenta paquetes enteros y escribe 0 si no hay.")}</p>
<div class="restock-rows">{"".join(cards)}</div><p>{t("Under Still on the way, count only packs you’ve already ordered. When one arrives, mark it received to move it to the shelf.", "En «Viene en camino», cuenta solo los paquetes que ya pediste. Cuando llegue uno, márcalo como recibido para sumarlo a lo que hay en casa.")}</p><p class="restock-hint" data-restock-storage>{copy["saved"]}</p>
<p class="restock-status" data-restock-status role="status" aria-atomic="true"></p></section>
<section id="restock-results" aria-labelledby="restock-result-title" tabindex="-1"><h2 id="restock-result-title">{copy["exampleList"]}</h2>
<p class="restock-loading" role="status">{t("Loading your saved counts…", "Cargando tus cantidades guardadas…")}</p>
<button type="button" class="restock-breakdown" data-restock-breakdown hidden aria-expanded="false" aria-controls="restock-ledger">{t("Show shelf counts", "Mostrar cantidades de la despensa")}</button>
<ul class="restock-ledger" id="restock-ledger">{"".join(summaries)}</ul>

<div class="restock-transfer"><button class="button" type="button" data-restock-add hidden data-list-url="{route('list',locale)}#worksheet" aria-describedby="restock-list-note">{copy["addExamples"]}&nbsp;→</button>
<p data-restock-scope hidden>{t("Only the foods you edit or choose go on your list.", "Solo se agregan los alimentos que cambies o elijas.")}</p>
<p data-restock-feedback role="status"></p>
<div class="gh-restock">
<p id="restock-list-note">{t("If a name matches your list, check the pack size before adding it. Keep different sizes on separate lines.", "Si un nombre coincide con el de tu lista, revisa el tamaño del paquete. Anota los tamaños distintos por separado.")}</p>
<details><summary>{t("What if I already have it on my list?", "¿Y si ya está en mi lista?")}</summary>
<p>{t("Leave a match unchecked to keep your entry. Choose “Add separately” for a second purchase, or combine quantities when the units match.", "Deja la casilla sin marcar para conservar lo que anotaste. Elige «Agregar por separado» si vas a comprar otro producto o suma las cantidades si las unidades coinciden.")}</p></details>
</div>
<a class="text-link" data-restock-list href="{route('list',locale)}#worksheet">{t("Open my list as it is", "Abrir mi lista sin cambios")}&nbsp;<span aria-hidden="true">→</span></a></div>
<div class="restock-snapshot" hidden>
<div class="k-shelf" aria-hidden="true"><i></i><i></i><i></i></div>
<p>{t("Foods you can use now", "Alimentos que puedes usar ahora")}<span data-restock-sample-count> {t("(your counts only)", "(solo lo que contaste)")}</span><strong data-available-foods></strong></p>
</div>
<button type="button" data-restock-print hidden>{t("Print my restock checklist", "Imprimir lo que falta comprar")}</button>
<noscript><p>{t("Print this example from your browser. To use it on paper, cross out the sample counts and write your own.", "Imprime este ejemplo desde tu navegador. Para usarlo en papel, tacha las cantidades de muestra y anota las tuyas.")}</p></noscript>
{plans}</section>
</div>
<section id="restock-iphone" class="restock-native" aria-labelledby="restock-native-title">
<p class="restock-kicker">{t("Free iPhone app preview", "Avance de la app gratuita para iPhone")}</p>
<h2 id="restock-native-title">{t("Keep a minimum for a food on iPhone", "Fija un mínimo para un alimento en el iPhone")}</h2>
{stories.grocery_screen(locale, 'restock')}
<ol><li>{t("In your private pantry, open Pantry tools, then Staple minimums. Pick a food and set the amount and unit you want to keep.", "En tu despensa privada, abre Herramientas de la despensa y luego Mínimos de productos básicos. Elige un alimento, la cantidad que quieres tener y su unidad.")}</li>
<li>{t("Choose whether food set aside for a meal counts toward your minimum. To match the beans above, count only the cans free to use.", "Elige si lo que apartaste para una comida cuenta para tu mínimo. Para seguir el ejemplo de los frijoles, cuenta solo las latas disponibles.")}</li>
<li>{t("Check any incoming packs linked to that food. Review the amount before you add it to your shopping list. You still place any store order yourself.", "Revisa los paquetes en camino que correspondan a ese alimento. Comprueba cuánto falta antes de agregarlo a tu lista del súper. Tú haces el pedido con la tienda.")}</li></ol>
<a class="text-link" href="{route("features",locale)}#feature-pantry-7">{t("See staple minimums in the iPhone guide", "Ver los mínimos de despensa en la guía para iPhone")}</a></section>
<nav class="restock-next" aria-label="{t("For your next grocery trip", "Para tu próxima compra")}">
<a href="{route("pantry",locale)}#worksheet">{t("Count a shelf on the pantry worksheet", "Anota lo que hay en una repisa")}</a>
</nav>
<script type="application/json" data-restock-copy>{config}</script>
<script type="module" src="/assets/restock.mjs"></script></section>'''
