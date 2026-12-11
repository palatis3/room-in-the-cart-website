import { expect, test } from '@playwright/test';

const markets = [
  { path: '/tools/pack-calculator/', trip: '/tools/grocery-cost-estimator/', code: 'USD', product: 'Eggs for lunch' },
  { path: '/es/herramientas/comparar-paquetes/', trip: '/es/herramientas/calcular-gasto-del-super/', code: 'MXN', product: 'Huevos para el almuerzo' },
];

for (const market of markets) {
  const mx = market.code === 'MXN';
  test('whole-pack estimate keeps mixed sizes and shopper edits in ' + market.code, async ({ page }) => {
    await page.goto(market.trip);
    const estimator = page.locator('#trip-estimator');
    await estimator.locator('#trip-limit').fill(mx ? '250' : '25');
    const manual = estimator.locator('[data-trip-row]').first();
    await manual.locator('[data-item]').fill(mx ? 'Café' : 'Coffee');
    await manual.locator('[data-price]').fill('4.99');
    await page.goto(market.path);
    const pack = page.locator('#pack-calculator');
    await pack.locator('[data-need="18"]').click();
    await pack.locator('#pack-item-name').fill(market.product);
    const save = pack.locator('[data-transfer-choice="0"]');
    await save.click();
    await expect(page).toHaveURL(url => url.pathname === market.trip && !url.search);
    const rows = estimator.locator('[data-trip-row]');
    await expect(rows).toHaveCount(3);
    const packRow = letter => estimator.locator('[data-row-id^="pack:"][data-row-id$=":' + letter + '"]');
    const rowA = packRow('A');
    const rowB = packRow('B');
    await expect(rowA.locator('[data-item]')).toHaveValue(new RegExp(market.product));
    await expect(rowA.locator('[data-qty]')).toHaveValue('1');
    await expect(rowB.locator('[data-qty]')).toHaveValue('1');
    await expect(rowA.locator('[data-price]')).toHaveValue(mx ? '32.00' : '2.40');
    await expect(rowB.locator('[data-price]')).toHaveValue(mx ? '48.00' : '3.60');
    await expect(estimator.locator('#trip-limit')).toHaveValue(mx ? '250' : '25');
    await rowA.locator('[data-price]').fill('7.17');
    await page.goBack();
    await expect(pack.locator('#pack-item-name')).toHaveValue(market.product);
    await save.click();
    await expect(rows).toHaveCount(3);
    await expect(rowA.locator('[data-price]')).toHaveValue('7.17');
    await page.goBack();
    await pack.locator('[data-need="6"]').click();
    await save.click();
    await expect(rows).toHaveCount(2);
    await expect(rowA.locator('[data-price]')).toHaveValue('7.17');
    expect(await estimator.locator('[data-item]').evaluateAll(inputs => inputs.map(input => input.value))).toContain(mx ? 'Café' : 'Coffee');
  });

  test('only a current whole-pack choice can enter a trip in ' + market.code, async ({ page }) => {
    await page.goto(market.path);
    const pack = page.locator('#pack-calculator');
    const transfer = pack.locator('[data-pack-transfer]');
    await pack.locator('[data-need="6"]').click();
    await pack.locator('#pack-mode-unit').check();
    await expect(transfer).toBeHidden();
    await pack.locator('#pack-mode-whole').check();
    await pack.locator('#pack-need').fill('0');
    await expect(transfer).toBeHidden();
    await pack.locator('#pack-need').fill('6');
    await pack.locator('#pack-priceB').fill('');
    await expect(transfer).toBeHidden();
    await pack.locator('#pack-priceA').fill('2');
    await pack.locator('#pack-priceB').fill('2');
    await expect(pack.locator('[data-transfer-choice]')).toHaveCount(2);
    // Exercise a stale displayed result even if an autofill service changes
    // the quantity without sending the normal input event.
    await pack.locator('#pack-need').evaluate(el => { el.value = '0'; });
    await pack.locator('[data-transfer-choice="1"]').click();
    await expect(page).toHaveURL(url => url.pathname === market.path);
    await expect(transfer).toBeHidden();
    await pack.locator('#pack-need').fill('6');
    await pack.locator('[data-transfer-choice="1"]').click();
    await expect(page).toHaveURL(url => url.pathname === market.trip);
    const row = page.locator('[data-trip-row]');
    await expect(row).toHaveCount(1);
    await expect(row.locator('[data-item]')).toHaveValue(mx ? /12 huevos.*Paquete B/ : /12 eggs.*Pack B/);
    await expect(row.locator('[data-price]')).toHaveValue('2.00');
  });

  test('returning explicitly restores a confirmed comparison in ' + market.code, async ({ page }) => {
    await page.goto(market.path);
    const pack = page.locator('#pack-calculator');
    await pack.locator('#pack-priceA').fill(' 7.88 ');
    await pack.locator('#pack-item-name').fill(market.product);
    await pack.locator('button[type=submit]').click();
    await page.goto(mx ? '/es/' : '/');
    await page.goto(market.path + '#shelf-eggs');
    await expect(pack.locator('#pack-priceA')).toHaveValue(mx ? '32' : '2.40');
    await pack.locator('[data-pack-restore]').click();
    await expect(pack.locator('#pack-priceA')).toHaveValue('7.88');
    await expect(pack.locator('#pack-item-name')).toHaveValue(market.product);
    await expect(pack.locator('.pc-result-summary')).toBeFocused();
  });
}

test('changing shelf currency retains old prices and cannot relabel a budget', async ({ page }) => {
  const market = markets[0];
  await page.goto(market.trip);
  const trip = page.locator('#trip-estimator');
  const rows = trip.locator('[data-trip-row]');
  const importedPack = rows.and(trip.locator('[data-row-id^="pack:"][data-row-id$=":A"]'));
  await trip.locator('#trip-limit').fill('40');
  await page.goto(market.path);
  const pack = page.locator('#pack-calculator');
  await pack.locator('[data-transfer-choice="0"]').click();
  await expect(rows).toHaveCount(1);
  await expect(importedPack).toHaveCount(1);
  await expect(importedPack.locator('[data-price]')).toHaveValue('2.40');
  await page.goBack();
  await pack.locator('#pack-currency').selectOption('MXN');
  await expect(pack.locator('[data-pack-transfer]')).toBeHidden();
  await pack.locator('#pack-priceA').fill('18.51');
  await pack.locator('#pack-priceB').fill('32.98');
  await pack.locator('[data-transfer-choice="0"]').click();
  await expect(rows).toHaveCount(1);
  await expect(importedPack).toHaveCount(1);
  await expect(trip.locator('#trip-currency')).toHaveValue('MXN');
  await expect(trip.locator('#trip-limit')).toHaveValue('');
  await expect(importedPack.locator('[data-price]')).toHaveValue('18.51');
  await trip.locator('#trip-currency').selectOption('USD');
  await expect(trip.locator('#trip-limit')).toHaveValue('40');
  await expect(importedPack.locator('[data-price]')).toHaveValue('2.40');
});

for (const market of markets) {
  const es = market.code === 'MXN';
  const product = es ? 'Arroz' : 'Rice';
  const aisle = es ? 'Abarrotes' : 'Dry goods';
  const list = es ? '/es/lista-del-super/' : '/grocery-list/';
  test('rice pack completes one aisle row, can stay separate, and survives returning in ' + market.code, async ({page, context}) => {
    await page.goto(list + '#worksheet');
    await page.locator('[data-blank-sheet]').click();
    const fields = page.locator('#worksheet tbody tr').first().locator('input[type=text]');
    await fields.nth(0).fill(product);
    await fields.nth(1).fill('600 g');
    await fields.nth(2).fill(aisle);
    await page.goto(market.path);
    await expect(page.locator('[data-resume-comparison]')).toBeHidden();
    await page.locator('[data-sample=rice]').click();
    for (const [field,value] of Object.entries({need:'600',sizeA:'400',priceA:'29',sizeB:'750',priceB:'51'}))
      await page.locator('#pack-' + field).fill(value);
    await page.locator('#pack-item-name').fill(product);
    await expect(page.locator('[data-pack-quantities]')).toHaveText(/600 g.*750 g.*150 g/);
    await expect(page.locator('[data-metric-value]')).toHaveText(/51.00/);
    await page.locator('[data-transfer-choice]').click();
    await page.locator('[data-return-review]').click();
    const use = page.getByRole('radio',{name:es ? /Usar este paquete para Arroz/ : /Use this pack for Rice/});
    await expect(use).toBeChecked();
    await expect(page.locator('[data-return-lines]')).toContainText(/600 g.*750 g.*51.00.*150 g/);
    await page.locator('[data-return-save]').click();
    await page.locator('[data-list-view=store]').click();
    await expect(page.locator('[data-store-id]')).toHaveCount(1);
    await expect(page.locator('.fg-store-price')).toHaveText(/600 g.*750 g.*51.00.*150 g/);
    await expect(page.locator('.fg-store')).toContainText(aisle);
    await page.locator('[data-store-id]').check();
    const fresh = await context.newPage();
    await fresh.goto(list);
    await expect(fresh.locator('[data-store-id]')).toBeChecked();
    await expect(fresh.locator('[data-last-import]')).toContainText(es ? 'Última importación' : 'Last import');
    await expect(fresh.locator('[data-undo-import]')).toBeVisible();
    await fresh.locator('[data-undo-import]').click();
    await expect(fresh.locator('[data-store-id]')).toBeChecked();
    await expect(fresh.locator('.fg-store-price')).toHaveCount(0);
    await fresh.locator('[data-store-id]').uncheck();
    await fresh.goto(market.trip);
    await fresh.locator('[data-return-review]').click();
    await fresh.getByRole('radio',{name:es ? 'Agregar un producto por separado' : 'Add a separate item'}).check();
    await fresh.locator('[data-return-save]').click();
    await fresh.locator('[data-list-view=store]').click();
    await expect(fresh.locator('[data-store-id]')).toHaveCount(2);
    await fresh.goto(market.path);
    await expect(fresh.locator('[data-resume-comparison]')).toBeVisible();
    await expect(fresh.locator('#pack-priceB')).toHaveValue('51');
    await expect(fresh.locator('[data-example]')).toContainText(es ? 'datos que ingresaste' : 'your entries');
    await expect(fresh.locator('[data-pack-quantities]')).toHaveText(/600 g.*750 g.*150 g/);
  });
}

for (const market of markets) {
  test('editing egg cartons into oats keeps the intro and checkout in the new unit in ' + market.code, async ({page}) => {
    await page.goto(market.path);
    await page.locator('[data-need="6"]').click();
    await page.locator('#pack-unit').selectOption('oz');
    for (const [field,value] of Object.entries({need:'12',sizeA:'12',priceA:'3',sizeB:'20',priceB:'4'}))
      await page.locator('#pack-' + field).fill(value);
    await page.locator('#pack-item-name').fill(market.code === 'MXN' ? 'Avena' : 'Oats');
    await expect(page.locator('.ks-pack-intro .ks-lead')).not.toContainText(/egg|huevo|kilo/i);
    await expect(page.locator('[data-pack-quantities]')).toHaveText(/12 oz.*12 oz.*0 oz/);
    await expect(page.locator('[data-best-rate]')).toContainText('/oz');
    await expect(page.locator('[data-metric-value]')).toHaveText(market.code + '\u00a03.00');
  });
}
