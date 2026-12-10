import {expect, test} from '@playwright/test';

for (const es of [false, true]) {
  const locale = es ? 'es-MX' : 'en-US';
  const tool = (en, mx) => es ? '/es/herramientas/' + mx + '/' : '/tools/' + en + '/';

  test('distinguishes sample shelf counts from a restored checklist in ' + locale, async ({page}) => {
    const path = tool('pantry-restock-checklist', 'que-falta-en-la-despensa');
    await page.goto(path);
    const editor = page.locator('#restock-edit-title');
    const result = page.locator('#restock-result-title');
    const sample = es ? /ejemplo/i : /example/i;
    await expect(editor).toHaveText(sample);
    await expect(result).toHaveText(sample);
    const received = page.locator('[data-restock-receive]').first();
    await expect(received).toHaveText(es ? 'Recibí 1 lata' : 'Received 1 can');
    await page.locator('#restock-1-food').fill('Pasta');
    await expect(received).toHaveText(es ? 'Recibí 1 paquete' : 'Received 1 pack');
    await page.locator('#restock-1-minimum').fill('7');
    await page.reload();
    await expect(editor).toHaveText(es ? 'Tus cantidades' : 'Your shelf counts');
    await expect(result).toHaveText(es ? 'Lo que falta comprar' : 'What to buy');
    await expect(page.locator('[data-result-buy]').first()).toHaveText('4');
  });

  test('labels the recipe example, saved amounts and linked recipe in ' + locale, async ({page}) => {
    const path = tool('recipe-scaler', 'calculadora-de-porciones');
    const heading = page.locator('[data-yield-heading]');
    await page.goto(path);
    await expect(heading).toHaveText(es ? 'Prueba con huevos con jitomate' : 'Try the tomato eggs example');
    await page.locator('[data-rs-start]').click();
    await expect(page.locator('#rs-dinner')).toBeFocused();
    await page.locator('#rs-lunch').fill('3');
    await page.reload();
    await expect(heading).toHaveText(es ? 'Las cantidades de tu receta' : 'Your recipe amounts');
    await expect(page.locator('#rs-lunch')).toHaveValue('3');
    await page.goto(path + '?recipe=tomato-eggs');
    await expect(heading).toHaveText(es ? 'Porciones para la receta de la tarjeta' : 'Servings for the recipe card');
    await expect(page.locator('#rs-lunch')).toHaveValue('0');
    await page.goto(path);
    await expect(page.locator('#rs-lunch')).toHaveValue('3');
  });

  test('price help follows newly added rows and the result jump names its destination in ' + locale, async ({page}) => {
    const path = tool('grocery-cost-estimator', 'calcular-gasto-del-super');
    await page.goto(path);
    await page.locator('[data-add]').click();
    const price = page.locator('[data-trip-row] [data-price]').last();
    await expect(price).toHaveAccessibleDescription(es ? /en blanco.*gratis.*0/ : /blank.*0.*free/);
    await page.locator('a[href="#trip-total"]').click();
    const summary = page.getByRole('region', {name:es ? '¿Cuánto te queda?' : 'How much is left?'});
    await expect(summary).toBeFocused();
    await expect(summary.locator('[data-subtotal]')).toContainText(es ? '58.00' : '4.90');
  });
}
