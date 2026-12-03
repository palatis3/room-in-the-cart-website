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
    for key, name, rate, unit, divisor, total_unit in STAPLES:
        sample = Decimal(str(rate)) * 2 * 30 / divisor
        number = format(sample.normalize(), "f")
        rows.append(f'''<tr data-month-food data-divisor="{divisor}" data-rate-unit="{unit}" data-total-unit="{total_unit}">
<th scope="row">{name}</th><td><span data-month-rate-text>{rate} {unit}</span>
<label hidden data-month-edit for="mes-{key}"><span class="fg-reader">{name}, cantidad diaria por persona en {unit}</span>
<input id="mes-{key}" name="{key}" type="number" min="0" max="10000" step="0.01" value="{rate}" inputmode="decimal" required> {unit}</label></td>
<td data-month-total>{number} {total_unit}</td></tr>''')
    return f'''<section class="fg-month" id="despensa-mensual" data-localized-only aria-labelledby="month-heading">
<header><h2 id="month-heading">Lista de despensa básica para un mes</h2>
<p>El ejemplo es para dos personas durante 30 días. Cambia el número de personas, los días y la cantidad que usa cada persona al día. La hoja te dice cuánto necesita tu casa en total.</p></header>
<form><div class="fg-month-controls" data-month-edit hidden>
<label for="mes-personas">Personas en casa <input id="mes-personas" type="number" min="1" max="30" step="1" value="2" inputmode="numeric" required></label>
<label for="mes-dias">Días <input id="mes-dias" type="number" min="1" max="31" step="1" value="30" inputmode="numeric" required></label></div>
<table aria-labelledby="month-heading"><thead><tr><th scope="col">Alimento</th><th scope="col">Por persona al día</th><th scope="col">Total para la casa</th></tr></thead>
<tbody>{"".join(rows)}</tbody></table>
<p class="fg-month-example">Por ejemplo, 35 g de frijol × 2 personas × 30 días = 2.1 kg de frijol seco.</p>
<div class="fg-month-actions" data-month-edit hidden><button type="submit" class="button">Calcular cantidades</button>
<button type="button" class="fg-month-print">Imprimir despensa mensual</button></div>
<p data-month-status role="status" aria-atomic="true">Cantidades para 2 personas durante 30 días.</p></form>
<p>Antes de comprar, resta lo que ya tienes en casa. Si te faltan 3.5 huevos, compra 4. Puedes comprar la leche, los huevos y las tortillas en varias visitas al súper según el espacio que tengas.</p>
<noscript><p>La tabla muestra el ejemplo completo. Multiplica el consumo diario por las personas y por los días para adaptarlo en papel.</p></noscript>
</section><script src="/assets/monthly-pantry.js" defer></script>'''
