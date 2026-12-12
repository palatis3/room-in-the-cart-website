import { expect, test } from '@playwright/test';

for (const es of [false, true]) {
  const unit = es ? 'huevo' : 'egg';
  const tomato = es ? 'jitomate' : 'tomato';
  const currency = es ? 'MXN' : 'USD';
  test('one tomato can be priced individually without inferring a pack in ' + currency, async ({page}) => {
    await page.setViewportSize({width:390, height:844});
    await page.goto(es ? '/es/recetas/' : '/recipes/');
    await page.locator('[data-recipe-plan-servings]').click();
    await page.locator('[data-transfer]').click();
    await page.locator('[data-open-list]').click();
    await page.locator('[data-sheet-estimate]').click();
    const row = page.locator('[data-trip-row]');
    await expect(row).toHaveCount(1);
    await expect(row.locator('[data-source-qty]')).toContainText('1 ' + tomato);
    await expect(row.locator('[data-price-basis]')).toHaveAccessibleName((es ? 'Usar precio por ' : 'Use price per ') + tomato);
    await row.locator('[data-price]').fill('0.75');
    await expect(row.locator('[data-qty]')).toBeEmpty();
    const status = page.locator('[data-trip-status]');
    await expect(status).not.toContainText(es ? 'Falta el precio' : 'still needs a price');
    await expect(status).toContainText(es ? 'ningún producto' : 'No items counted');
    await expect(status).not.toContainText('0.00');
    await row.locator('[data-price-basis]').click();
    await expect(row.locator('[data-qty]')).toHaveValue('1');
    await expect(page.locator('[data-subtotal]')).toHaveText(currency + ' 0.75');
    await expect(status).toContainText(currency + ' 0.75');
  });

  test('recipe prices require a confirmed checkout quantity in ' + currency, async ({page}) => {
    await page.setViewportSize({width:390, height:844});
    await page.goto(es ? '/es/recetas/' : '/recipes/');
    await page.locator('[data-repeat-recipe] input').check();
    await page.locator('[data-recipe-servings]').click();
    await page.locator('[data-transfer]').click();
    await page.locator('[data-open-list]').click();
    await page.locator('[data-sheet-estimate]').click();
    const rows = page.locator('[data-trip-row]');
    const eggs = rows.filter({has:page.locator('[data-source-qty]',{hasText:'4 ' + unit})});
    const tomatoes = rows.filter({has:page.locator('[data-source-qty]',{hasText:'2 ' + tomato})});
    await expect(eggs.locator('[data-qty]')).toBeEmpty();
    await expect(tomatoes.locator('[data-qty]')).toBeEmpty();
    await eggs.locator('[data-price]').fill('0.50');
    await tomatoes.locator('[data-price]').fill('0.75');
    await expect(eggs.locator('[data-qty]')).toBeEmpty();
    await expect(eggs.locator('[data-error=qty]')).toContainText(es ? 'cantidad' : 'quantity');
    await expect(page.locator('[data-subtotal]')).toBeHidden();
    await expect(page.locator('#trip-total [data-cost-label]')).toContainText(es ? 'ningún producto' : 'No items');
    await page.locator('[data-return-review]').click();
    await expect(page.locator('[data-return-lines] li')).toHaveCount(0);
    await expect(page.locator('[data-return-save]')).toBeDisabled();
    const pending = page.locator('[data-return-pending] a');
    await expect(pending).toHaveCount(2);
    await pending.first().press('Enter');
    await expect(eggs.locator('[data-qty]')).toBeFocused();
    await eggs.locator('[data-price-basis]').click();
    await expect(eggs.locator('[data-qty]')).toHaveValue('4');
    await expect(page.locator('[data-subtotal]')).toHaveText(currency + ' 2.00');
    await page.locator('[data-return-review]').click();
    await expect(page.locator('[data-return-lines] li')).toHaveCount(1);
    await expect(page.locator('[data-return-lines]')).toContainText('0.50 / ' + unit);
    await page.locator('[data-return-save]').click();
    const prices = page.locator('#worksheet [data-saved-pricing]');
    await expect(prices).toHaveCount(1);
    await expect(prices).toContainText('0.50 / ' + unit);
    await page.locator('[data-sheet-estimate]').click();
    await expect(tomatoes.locator('[data-price]')).toHaveValue('0.75');
    await tomatoes.locator('[data-price-basis]').click();
    await expect(tomatoes.locator('[data-qty]')).toHaveValue('2');
    await expect(page.locator('[data-subtotal]')).toHaveText(currency + ' 3.50');
  });
}

for (const [path, currency] of [
  ['/tools/grocery-cost-estimator/', 'USD'],
  ['/es/herramientas/calcular-gasto-del-super/', 'MXN'],
]) {
  test('the two-store handoff lands with its explanation clear of the header in ' + currency, async ({page}) => {
    for (const width of [390, 1440]) {
      await page.setViewportSize({width, height:844});
      await page.goto(path);
      await page.locator('[data-trip-row] [data-price]').last().fill('1.70');
      const subtotal = await page.locator('[data-subtotal]').textContent();
      await page.locator('[data-second-store]').click();
      await expect(page.locator('#ss-inputs')).toBeFocused();
      await page.evaluate(() => document.fonts.ready);
      const header = await page.locator('.site-header').boundingBox();
      for (const selector of ['#ss-calc-title', '[data-ss-estimate]', '#ss-one', '.ss-temporary']) {
        const target = page.locator(selector);
        await expect(target).toBeInViewport({ratio:1});
        expect((await target.boundingBox()).y).toBeGreaterThanOrEqual(header.y + header.height);
      }
      await expect(page.locator('#ss-one')).toBeEmpty();
      await page.locator('input[name=estimateStores][value=one]').check();
      await expect(page.locator('#ss-one')).toHaveValue(subtotal.split(/\s/).at(-1));
      await page.locator('#ss-split').fill('5');
      await page.reload();
      await expect(page.locator('#ss-split')).toBeEmpty();
      await expect(page.locator('.ss-temporary')).toContainText(currency === 'USD' ? 'reload' : 'recargar');
    }
  });
}

for (const es of [false, true]) {
  const currency = es ? 'MXN' : 'USD';
  const other = es ? 'USD' : 'MXN';
  test('clearing a quantity in another currency preserves a priced list item in ' + currency, async ({page}) => {
    await page.goto(es ? '/es/recetas/' : '/recipes/');
    await page.locator('[data-repeat-recipe] input').check();
    await page.locator('[data-recipe-plan-servings]').click();
    await page.locator('[data-transfer]').click();
    await page.locator('[data-open-list]').click();
    const estimate = page.locator('[data-sheet-estimate]');
    await estimate.click();
    const rows = page.locator('[data-trip-row]');
    const request = es ? '4 huevos' : '4 eggs';
    const eggs = rows.filter({has:page.locator('[data-source-qty]', {hasText:request})});
    await eggs.locator('[data-price]').fill('0.50');
    await eggs.locator('[data-price-basis]').click();
    const review = page.locator('[data-return-review]');
    const save = page.locator('[data-return-save]');
    await review.click();
    await save.click();
    const listRow = page.locator('#worksheet tbody tr').first();
    const count = listRow.locator('input[type=text]').nth(1);
    await expect(count).toHaveValue(request);
    await estimate.click();
    await eggs.locator('[data-qty]').clear();
    await page.locator('#trip-currency').selectOption(other);
    const tomatoes = rows.filter({has:page.locator('[data-source-qty]', {hasText:es ? '2 jitomates' : '2 tomatoes'})});
    await tomatoes.locator('[data-price-basis]').click();
    await tomatoes.locator('[data-price]').fill('0.75');
    await review.click();
    await expect(page.locator('[data-return-lines] li')).toHaveCount(1);
    await expect(page.locator('[data-return-pending]')).toContainText(es ? /huevos/i : /eggs/i);
    await save.click();
    await expect(count).toHaveValue(request);
    await expect(listRow.locator('[data-saved-pricing]')).toContainText(currency + ' 0.50');
    await expect(page.locator('#worksheet tbody tr').nth(1).locator('[data-saved-pricing]')).toContainText(other + ' 0.75');
    await estimate.click();
    await page.locator('#trip-currency').selectOption(currency);
    await expect(eggs.locator('[data-qty]')).toHaveValue('4');
    await expect(eggs.locator('[data-price]')).toHaveValue('0.50');
    await expect(eggs.locator('[data-line-total]')).toHaveText(currency + ' 2.00');
  });

  test('desktop pack cost and rate keep their cents in ' + currency, async ({page}) => {
    await page.setViewportSize({width:1390, height:900});
    await page.goto(es ? '/es/herramientas/comparar-paquetes/' : '/tools/pack-calculator/');
    await page.evaluate(() => document.fonts.ready);
    for (const width of [1230, 1390, 1440]) {
      await page.setViewportSize({width, height:900});
      const lines = await page.locator('td [data-value=cost],td [data-value=rate]').evaluateAll(amounts => amounts.map(el => {
        const range = document.createRange();
        range.selectNodeContents(el);
        return new Set([...range.getClientRects()].map(box => box.top)).size;
      }));
      expect(lines).toEqual([1,1,1,1]);
    }
  });
}
