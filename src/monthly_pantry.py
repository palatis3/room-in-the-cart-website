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


def icon(path):
    return f'''<svg aria-hidden="true" width="21" height="21" viewBox="0 0 24 24" fill="none"
stroke="currentColor" stroke-width="1.85" stroke-linecap="round" stroke-linejoin="round"><path d="{path}"/></svg>'''


def render(locale):
    def t(en, es):
        return local(locale, en, es)

    section = t("mexico-monthly-pantry", "despensa-mensual")
    paired = t("despensa-mensual", "mexico-monthly-pantry")
    title = t("Plan a month of pantry groceries in Mexico", "Lista de despensa básica para un mes")
    household = t("Quantities for 2 people over 30 days.", "Cantidades para 2 personas durante 30 días.")
    food = t("Food", "Alimento")
    daily = t("Per person per day", "Por persona al día")
    planned = t("Planned use", "Consumo previsto")
    at_home = t("At home", "En casa")
    to_buy = t("To buy", "Por comprar")

    def amount_field(field, label, unit, step, maximum, value, described_by, attributes=""):
        name = f' name="{field[4:]}"' if field.startswith('mes-') else ''
        return f'''<label class="month-amount" for="{field}"{attributes}><span class="fg-reader">{label}</span>
<input id="{field}"{name} type="number" min="0" max="{maximum}" step="{step}" value="{value}" required
inputmode="decimal" aria-describedby="{described_by} {field}-error"> <span aria-hidden="true">{unit}</span></label>
<small id="{field}-error" data-month-error></small>'''

    rows, shopping_rows = [], []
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
        stock = amount_field(f"home-{key}", home_label, total_unit, step, 9300000, 0, f"compra-{key}")
        usage = amount_field(f"mes-{key}", daily_label, unit, "0.01", 10000, rate, f"total-{key}", " hidden data-month-edit")
        shopping_rows.append(f'''<tr role="row" data-month-buy="{key}"><th role="rowheader" scope="row">{name}</th>
<td role="cell" data-month-planned data-caption="{t('Planned', 'Previsto')}"></td><td role="cell" data-caption="{at_home}">{stock}<span data-month-stock-print></span></td>
<td role="cell" id="compra-{key}" data-month-needed data-caption="{to_buy}"></td></tr>''')
        count_attr = ' data-whole-pieces' if whole else ''
        rows.append(f'''<tr role="row" data-month-food="{key}" data-divisor="{divisor}" data-rate-unit="{unit}" data-total-unit="{total_unit}"{count_attr}>
<th role="rowheader" scope="row">{name}</th><td role="cell" data-caption="{daily}"><span data-month-rate-text>{rate} {unit}</span>{usage}</td>
<td role="cell" id="total-{key}" data-month-total data-caption="Total">{number} {total_unit}</td></tr>''')

    return f'''<section class="fg-month" id="{section}" data-month-planner data-language-anchor="#{paired}" aria-labelledby="month-heading">
<header class="month-head">
<h2 id="month-heading">{title}</h2>
<p data-month-edit hidden>{t("Set the number of days until your next shop. Adjust the six daily amounts, then subtract what’s already at home.",
"Elige cuántos días faltan para tu próxima compra. Ajusta las seis cantidades diarias y descuenta lo que ya tienes en casa.")}</p>
<img loading="lazy" decoding="async" src="/assets/grocery-pear-check.webp" alt="" width="480" height="480">
</header>
<form id="month-plan" class="month-plan" autocomplete="off">
<div class="month-house">
<h3 data-month-edit hidden>{t("Your household", "Tu hogar")}</h3>
<div class="fg-month-controls" data-month-edit hidden>
<div><label for="mes-personas">{t("People at home", "Personas en casa")}</label>
<input id="mes-personas" type="number" min="1" max="30" step="1" value="2" inputmode="numeric" required aria-describedby="mes-personas-error">
<small data-month-error id="mes-personas-error"></small></div>
<div><label for="mes-dias">{t("Days", "Días")}</label>
<input id="mes-dias" type="number" min="1" max="31" step="1" value="30" inputmode="numeric" required aria-describedby="mes-dias-error">
<small data-month-error id="mes-dias-error"></small></div></div>
<p data-month-status role="status" aria-atomic="true">{household}</p>
<button data-month-edit hidden type="submit" class="fg-month-print">{t("Calculate quantities", "Calcular cantidades")}</button>
<p class="month-memory" data-month-edit hidden>{icon("M20 6 9 17l-5-5")}<span data-month-memory></span></p>
</div>
<div class="month-rates">
<h3 id="month-rates-title" tabindex="-1">{t("Daily amounts", "Cantidades diarias")}</h3>
<table role="table" aria-labelledby="month-rates-title"><thead role="rowgroup"><tr role="row"><th role="columnheader" scope="col">{food}</th><th role="columnheader" scope="col">{daily}</th>
<th role="columnheader" scope="col">{t("Household total", "Total para la casa")}</th></tr></thead>
<tbody role="rowgroup">{"".join(rows)}</tbody></table>
<p class="fg-month-example">{t("For example, 35 g of dry beans × 2 people × 30 days = 2.1 kg of dry beans.", "Por ejemplo, 35 g de frijol × 2 personas × 30 días = 2.1 kg de frijol seco.")}</p>
<div class="fg-month-actions" data-month-edit hidden>
<button type="button" class="button" data-month-review aria-controls="month-shopping">{t("Review how much to buy", "Revisar cuánto comprar")} {icon("M12 4v16m-6-6 6 6 6-6")}</button>
</div></div></form>
<template data-month-shopping-template>
<form data-month-shopping id="month-shopping" autocomplete="off" aria-labelledby="month-shopping-title">
<div class="month-stock-info">
<h3 id="month-shopping-title" tabindex="-1">{t("How much do you still need?", "¿Cuánto te falta comprar?")}</h3>
<p>{t("Enter what you have at home. Only what’s missing goes on your list. Eggs and tortillas round up to whole pieces.",
"Anota lo que ya tienes. Solo la diferencia pasa a tu lista. Los huevos y las tortillas se redondean hacia arriba a piezas enteras.")}</p>
<button type="button" data-month-adjust>{icon("M12 20V4m-6 6 6-6 6 6")}{t("Change people or days", "Cambiar personas o días")}</button>
</div>
<div class="month-stock">
<table role="table" aria-labelledby="month-shopping-title"><thead role="rowgroup"><tr role="row"><th role="columnheader" scope="col">{food}</th><th role="columnheader" scope="col">{planned}</th><th role="columnheader" scope="col">{at_home}</th>
<th role="columnheader" scope="col">{to_buy}</th></tr></thead><tbody role="rowgroup">{"".join(shopping_rows)}</tbody></table>
<div class="month-transfer">
<p data-month-count aria-live="polite" aria-atomic="true"></p>
<button type="submit" class="button" data-month-to-list>{t("Add what’s missing to my list", "Agregar lo que falta a mi lista")} {icon("M4 12h16m-6-6 6 6-6 6")}</button>
</div>
<p data-month-message aria-live="polite"></p>
</div></form></template>
<div id="month-copy" class="month-copy" data-month-edit hidden>
<p data-print-hint>{t("Print your household totals, or review your stock first to include what to buy.", "Imprime los totales de tu hogar. Para incluir lo que falta, revisa primero lo que tienes en casa.")}</p>
<button type="button" class="fg-month-print" data-month-print>{icon("M6 9V3h12v6M6 18H3V9h18v9h-3M6 14h12v7H6Zm11-2h1")}{t("Print monthly pantry plan", "Imprimir despensa mensual")}</button>
</div>
<noscript><p>{t("The table shows the complete example. On paper, multiply each daily amount by the number of people and days in your plan.", "La tabla muestra el ejemplo completo. Multiplica el consumo diario por las personas y por los días para adaptarlo en papel.")}</p></noscript>
</section><script type="module" src="/assets/monthly-pantry.js"></script>'''
