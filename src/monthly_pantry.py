"""Render the same Mexico household pantry worksheet in either site language."""
from decimal import Decimal

from routes import local

# Daily sample amounts, units and conversion factors are shared across languages.
STAPLES = (
    ("frijol", "Dry beans", "Frijol seco", 35, "g", 1000, "kg"),
    ("arroz", "Uncooked rice", "Arroz crudo", 25, "g", 1000, "kg"),
    ("avena", "Oats", "Avena", 20, "g", 1000, "kg"),
    ("tortilla", "Tortillas", "Tortillas", 3, "piece", 1, "piece"),
    ("huevo", "Eggs", "Huevo", 0.5, "piece", 1, "piece"),
    ("leche", "Milk", "Leche", 125, "ml", 1000, "L"),
)


def render(locale):
    t = lambda en, es: local(locale, en, es)
    section = t("mexico-monthly-pantry", "despensa-mensual")
    paired = t("despensa-mensual", "mexico-monthly-pantry")
    rows = []
    shopping_rows = []
    for key, en_name, es_name, rate, unit, divisor, total_unit in STAPLES:
        name = t(en_name, es_name)
        sample = Decimal(str(rate)) * 2 * 30 / divisor
        number = format(sample.normalize(), "f")
        whole = total_unit == "piece"
        if whole:
            unit = total_unit = t("pieces", "piezas")
        step = "1" if whole else "0.00001"
        home_label = t(f"{name}, amount at home in {total_unit}", f"{name}, cantidad en casa en {total_unit}")
        daily_label = t(f"{name}, daily amount per person in {unit}", f"{name}, cantidad diaria por persona en {unit}")
        shopping_rows.append(f'''<tr data-month-buy="{key}"><th scope="row">{name}</th>
<td data-month-planned data-caption="{t('Planned use', 'Consumo previsto')}"></td><td><label data-caption="{t('At home', 'En casa')}"><span class="fg-reader">{home_label}</span>
<input type="number" aria-describedby="compra-{key}" min="0" max="9300000" step="{step}" value="0" required inputmode="decimal"> <span aria-hidden="true">{total_unit}</span></label><span data-month-stock-print></span></td><td id="compra-{key}" data-month-needed data-caption="{t('To buy', 'Por comprar')}"></td></tr>''')
        count_attr = ' data-whole-pieces' if whole else ''
        rows.append(f'''<tr data-month-food="{key}" data-divisor="{divisor}" data-rate-unit="{unit}" data-total-unit="{total_unit}"{count_attr}>
<th scope="row">{name}</th><td data-caption="{t('Per person per day', 'Por persona al día')}"><span data-month-rate-text>{rate} {unit}</span>
<label hidden data-month-edit for="mes-{key}"><span class="fg-reader">{daily_label}</span>
<input id="mes-{key}" name="{key}" type="number" min="0" max="10000" step="0.01" value="{rate}" inputmode="decimal" required> <span aria-hidden="true">{unit}</span></label></td>
<td data-month-total>{number} {total_unit}</td></tr>''')
    return f'''<section class="fg-month" id="{section}" data-month-planner data-language-anchor="#{paired}" aria-labelledby="month-heading">
<header><h2 id="month-heading">{t("Plan a month of pantry groceries in Mexico", "Lista de despensa básica para un mes")}</h2>
<p>{t("Start with this Mexican household’s sample foods and daily amounts. Enter how many people you’re feeding and how many days you’re planning for. Adjust each amount to fit your household.", "Elige cuántas personas comen en casa y por cuántos días. Ajusta el consumo diario de cada alimento para calcular el total.")}</p></header>
<form><div class="fg-month-controls" data-month-edit hidden>
<label for="mes-personas">{t("People at home", "Personas en casa")} <input id="mes-personas" type="number" min="1" max="30" step="1" value="2" inputmode="numeric" required></label>
<label for="mes-dias">{t("Days", "Días")} <input id="mes-dias" type="number" min="1" max="31" step="1" value="30" inputmode="numeric" required></label></div>
<table aria-labelledby="month-heading"><thead><tr><th scope="col">{t("Food", "Alimento")}</th><th scope="col">{t("Per person per day", "Por persona al día")}</th><th scope="col">{t("Household total", "Total para la casa")}</th></tr></thead>
<tbody>{"".join(rows)}</tbody></table>
<p class="fg-month-example">{t("For example, 35 g of dry beans × 2 people × 30 days = 2.1 kg of dry beans.", "Por ejemplo, 35 g de frijol × 2 personas × 30 días = 2.1 kg de frijol seco.")}</p>
<div class="fg-month-actions" data-month-edit hidden><button type="submit" class="button">{t("Calculate quantities", "Calcular cantidades")}</button>
<button type="button" class="fg-month-print" data-month-review>{t("Review how much to buy", "Revisar cuánto comprar")}</button>
<button type="button" class="fg-month-print" data-month-print>{t("Print monthly pantry plan", "Imprimir despensa mensual")}</button></div>
<p data-month-status role="status" aria-atomic="true">{t("Quantities for 2 people over 30 days.", "Cantidades para 2 personas durante 30 días.")}</p></form>
<p>{t("Subtract what you already have before shopping. If you need 3.5 more eggs, buy 4. You can spread milk, eggs and tortillas across several trips to fit your storage space.", "Antes de comprar, resta lo que ya tienes en casa. Si te faltan 3.5 huevos, compra 4. Puedes comprar la leche, los huevos y las tortillas en varias visitas al súper según el espacio que tengas.")}</p>
<template data-month-shopping-template><form data-month-shopping><h3 tabindex="-1">{t("How much do you still need?", "¿Cuánto te falta comprar?")}</h3>
<p>{t("Enter what you have at home. Leave 0 to buy the full amount. The list subtracts your stock and rounds the remaining eggs and tortillas up to whole pieces.", "Anota cuánto tienes en casa. Deja 0 si necesitas comprar todo. Restamos lo que tienes y redondeamos los huevos y las tortillas que falten a piezas enteras.")}</p>
<table><thead><tr><th scope="col">{t("Food", "Alimento")}</th><th scope="col">{t("Planned use", "Consumo previsto")}</th><th scope="col">{t("At home", "En casa")}</th><th scope="col">{t("To buy", "Por comprar")}</th></tr></thead><tbody>{"".join(shopping_rows)}</tbody></table>
<button type="submit" class="button" data-month-to-list>{t("Add what’s missing to my list", "Agregar lo que falta a mi lista")}</button></form></template>
<noscript><p>{t("The table shows the complete example. On paper, multiply each daily amount by the number of people and days in your plan.", "La tabla muestra el ejemplo completo. Multiplica el consumo diario por las personas y por los días para adaptarlo en papel.")}</p></noscript>
</section><script type="module" src="/assets/monthly-pantry.js"></script>'''
