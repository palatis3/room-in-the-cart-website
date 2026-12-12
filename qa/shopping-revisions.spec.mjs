import {test, expect} from '@playwright/test';

const markets = [
  {locale:'en-US', estimate:'/tools/grocery-cost-estimator/', list:'/grocery-list/', scaler:'/tools/recipe-scaler/',
    restock:'/tools/pantry-restock-checklist/', currency:'USD', limes:'Limes'},
  {locale:'es-MX', estimate:'/es/herramientas/calcular-gasto-del-super/', list:'/es/lista-del-super/', scaler:'/es/herramientas/calculadora-de-porciones/',
    restock:'/es/herramientas/que-falta-en-la-despensa/', currency:'MXN', limes:'Limones'},
];
test.use({viewport:{width:390,height:844}});

for (const [index, market] of markets.entries()) {
  test('a saved spending limit does not import example groceries in ' + market.locale, async ({page}) => {
    await page.goto(market.estimate);
    await page.locator('#trip-limit').fill('50');
    await page.goto(market.list);
    await page.locator('#worksheet tbody tr').first().getByRole('checkbox').check();
    await page.locator('[data-sheet-estimate]:visible').first().click();
    await expect(page.locator('[data-trip-row]')).toHaveCount(7);
    await expect(page.locator('#trip-limit')).toHaveValue('50');
    await expect(page.locator('[data-subtotal]')).toContainText(market.currency + '\u00a00.00');
    const names = await page.locator('[data-trip-row] [data-item]').evaluateAll(inputs => inputs.map(el => el.value));
    expect(names).not.toContain(market.limes);
  });

  test('translation keeps the outstanding price field after deleting a grocery in ' + market.locale, async ({page}) => {
    await page.goto(market.estimate);
    await page.locator('[data-trip-row]').first().locator('[data-remove]').click();
    await page.locator('[data-first-unresolved]').press('Enter');
    const field = page.locator('[data-trip-row] [data-price]').last();
    const id = await field.getAttribute('id');
    await expect(field).toBeFocused();
    await page.locator('.switch-lang').click();
    await expect(page).toHaveURL(url => url.pathname === markets[1-index].estimate && url.hash === '#' + id);
    await expect(field).toBeFocused();
    await expect(field).toHaveAttribute('id', id);
    await expect(page.locator('[data-trip-row] [data-item]').last()).toHaveValue(market.limes);
    await page.reload();
    await expect(field).toBeFocused();
  });

  test('a legacy trip keeps edited and personal rows when importing in the other language from ' + market.locale, async ({page}) => {
    await page.goto(market.estimate);
    await page.locator('#trip-1-price').fill('7.25');
    await page.locator('[data-add]').click();
    const manual = page.locator('[data-trip-row]').last();
    await manual.locator('[data-item]').fill('Coffee');
    await manual.locator('[data-price]').fill('2');
    // Simulate the older on-disk format, which predated explicit row provenance.
    await page.evaluate(() => {
      const key = 'roominthecart:trip:v1';
      const legacy = JSON.parse(localStorage.getItem(key));
      for (const row of legacy.rows) {delete row.example; delete row.fieldNumber;}
      localStorage.setItem(key, JSON.stringify(legacy));
    });
    await page.goto(markets[1-index].list);
    await page.locator('[data-sheet-estimate]:visible').first().click();
    const rows = page.locator('[data-trip-row]');
    // A different list starts with its own items. The two older entries
    // can be inspected and included without recreating either of them.
    await expect(rows).toHaveCount(8);
    const earlier = page.locator('[data-earlier]');
    await earlier.locator('summary').click();
    await expect(earlier.locator('li')).toHaveCount(2);
    await expect(earlier.locator('li').last()).toContainText('Coffee');
    await earlier.locator('button').click();
    await expect(rows).toHaveCount(10);
    await expect(rows.locator('[data-price]').nth(8)).toHaveValue('7.25');
    await expect(rows.locator('[data-item]').last()).toHaveValue('Coffee');
    await expect(page.locator('[data-subtotal]')).toContainText(market.currency + '\u00a016.50');
  });

  test('renaming an existing recipe revises the same shopping rows in ' + market.locale, async ({page}) => {
    await page.goto(market.scaler);
    await page.locator('[data-transfer]').click();
    await page.locator('[data-open-list]').click();
    const transferred = page.locator('#worksheet tr[data-id^="recipe:"]');
    await expect(transferred).toHaveCount(2);
    const originalIDs = await transferred.evaluateAll(rows => rows.map(row => row.dataset.id));
    await transferred.first().locator('input[type=text]').nth(2).fill('Aisle 5');
    await page.goto(market.scaler);
    const title = page.locator('[name=recipeName]');
    await title.fill(await title.inputValue() + '!');
    await page.reload();
    await page.locator('[data-transfer]').click();
    await page.locator('[data-open-list]').click();
    await expect(transferred).toHaveCount(2);
    expect(await transferred.evaluateAll(rows => rows.map(row => row.dataset.id))).toEqual(originalIDs);
    await expect(transferred.first().locator('input[type=text]').nth(2)).toHaveValue('Aisle 5');
  });

  test('the saved restock result stays in place while its editor loads in ' + market.locale, async ({page}) => {
    await page.goto(market.restock);
    await page.locator('#restock-1-minimum').fill('9');
    const result = page.locator('#restock-results');
    await expect(result.locator('[data-result-buy]').first()).toHaveText('6');
    let release;
    const gate = new Promise(resolve => {release = resolve;});
    await page.route('**/restock.mjs', async route => {await gate; await route.continue();});
    try {
      await page.reload({waitUntil:'commit'});
      await expect(result).toBeVisible();
      await page.evaluate(() => document.fonts.ready);
      await expect(result.locator('.restock-loading')).toBeVisible();
      await expect(result.locator('.restock-ledger')).toBeHidden();
      const before = await result.boundingBox();
      release();
      await expect(result.locator('[data-result-buy]').first()).toHaveText('6');
      await expect(result.locator('.restock-ledger')).toBeVisible();
      expect(Math.abs((await result.boundingBox()).y-before.y)).toBeLessThan(2);
    } finally {
      release();
    }
  });
}
