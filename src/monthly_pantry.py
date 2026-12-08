"""Server-rendered household pantry example for the Mexican grocery worksheet."""
from decimal import Decimal


# Each sample rate is the amount this example household expects one person to use per day.
STAPLES = (
    ("frijol", "Frijol seco", 35, "g", 1000, "kg"),
    ("arroz", "Arroz crudo", 25, "g", 1000, "kg"),
    ("avena", "Avena", 20, "g", 1000, "kg"),
    ("tortilla", "Tortillas", 3, "piezas", 1, "piezas"),
    ("huevo", "Huevo", 0.5, "piezas", 1, "piezas"),
    ("leche", "Leche", 125, "ml", 1000, "L"),
)


def render():
    rows = []
    shopping_rows = []
    for key, name, rate, unit, divisor, total_unit in STAPLES:
        sample = Decimal(str(rate)) * 2 * 30 / divisor
        number = format(sample.normalize(), "f")
        step = "1" if total_unit == "piezas" else "0.00001"
        shopping_rows.append(f'''<tr data-month-buy="{key}"><th scope="row">{name}</th>
<td data-month-planned></td><td><label><span class="fg-reader">{name}, cantidad en casa en {total_unit}</span>
<input type="number" aria-describedby="compra-{key}" min="0" max="9300000" step="{step}" value="0" required inputmode="decimal"> <span aria-hidden="true">{total_unit}</span></label></td><td id="compra-{key}" data-month-needed></td></tr>''')
        rows.append(f'''<tr data-month-food="{key}" data-divisor="{divisor}" data-rate-unit="{unit}" data-total-unit="{total_unit}">
<th scope="row">{name}</th><td><span data-month-rate-text>{rate} {unit}</span>
<label hidden data-month-edit for="mes-{key}"><span class="fg-reader">{name}, cantidad diaria por persona en {unit}</span>
<input id="mes-{key}" name="{key}" type="number" min="0" max="10000" step="0.01" value="{rate}" inputmode="decimal" required> <span aria-hidden="true">{unit}</span></label></td>
<td data-month-total>{number} {total_unit}</td></tr>''')
    return f'''<section class="fg-month" id="despensa-mensual" data-language-anchor="#mexico-monthly-pantry" aria-labelledby="month-heading">
<header><h2 id="month-heading">Lista de despensa básica para un mes</h2>
<p>Elige cuántas personas comen en casa y por cuántos días. Ajusta el consumo diario de cada alimento para calcular el total.</p></header>
<form><div class="fg-month-controls" data-month-edit hidden>
<label for="mes-personas">Personas en casa <input id="mes-personas" type="number" min="1" max="30" step="1" value="2" inputmode="numeric" required></label>
<label for="mes-dias">Días <input id="mes-dias" type="number" min="1" max="31" step="1" value="30" inputmode="numeric" required></label></div>
<table aria-labelledby="month-heading"><thead><tr><th scope="col">Alimento</th><th scope="col">Por persona al día</th><th scope="col">Total para la casa</th></tr></thead>
<tbody>{"".join(rows)}</tbody></table>
<p class="fg-month-example">Por ejemplo, 35 g de frijol × 2 personas × 30 días = 2.1 kg de frijol seco.</p>
<div class="fg-month-actions" data-month-edit hidden><button type="submit" class="button">Calcular cantidades</button>
<button type="button" class="fg-month-print" data-month-review>Revisar cuánto comprar</button>
<button type="button" class="fg-month-print" data-month-print>Imprimir despensa mensual</button></div>
<p data-month-status role="status" aria-atomic="true">Cantidades para 2 personas durante 30 días.</p></form>
<p>Antes de comprar, resta lo que ya tienes en casa. Si te faltan 3.5 huevos, compra 4. Puedes comprar la leche, los huevos y las tortillas en varias visitas al súper según el espacio que tengas.</p>
<template data-month-shopping-template><form data-month-shopping><h3 tabindex="-1">¿Cuánto te falta comprar?</h3>
<p>Anota cuánto tienes en casa. Deja 0 si necesitas comprar todo. Restamos lo que tienes y redondeamos los huevos y las tortillas que falten a piezas enteras.</p>
<table><thead><tr><th scope="col">Alimento</th><th scope="col">Consumo previsto</th><th scope="col">En casa</th><th scope="col">Por comprar</th></tr></thead><tbody>{"".join(shopping_rows)}</tbody></table>
<button type="submit" class="button" data-month-to-list>Agregar lo que falta a mi lista</button></form></template>
<noscript><p>La tabla muestra el ejemplo completo. Multiplica el consumo diario por las personas y por los días para adaptarlo en papel.</p></noscript>
</section><script type="module" src="/assets/monthly-pantry.js"></script>'''


def english_handoff():
    return '''<section class="fg-month fg-month-handoff" id="mexico-monthly-pantry" data-language-anchor="#despensa-mensual" aria-labelledby="monthly-mexico-heading">
<h2 id="monthly-mexico-heading">Plan a month of pantry groceries in Mexico</h2>
<p>The Mexican worksheet is in Spanish. Enter how many people you’re feeding, how many days to plan for and what you already have. It calculates how much to buy from the daily amounts you choose.</p>
<p><a class="text-link" href="/es/lista-del-super/#despensa-mensual" hreflang="es-MX">Return to the Mexican pantry worksheet in Spanish</a></p>
<p><a class="text-link" href="#worksheet">Use the grocery checklist in English</a></p>
</section>'''
