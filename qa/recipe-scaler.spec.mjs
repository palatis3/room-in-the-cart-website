import { expect, test } from '@playwright/test';

const markets = [
  { locale: 'en-US', path: '/tools/recipe-scaler/', title: 'Tomato eggs', unit: 'cups', empty: 'Check how much you have', enough: 'Have enough', taste: 'To taste' },
  { locale: 'es-MX', path: '/es/herramientas/calculadora-de-porciones/', title: 'Huevos con jitomate', unit: 'tazas', empty: 'Revisa cuánto tienes', enough: 'Ya alcanza', taste: 'Al gusto' },
];

for (const market of markets) {
  test(`recipe scaling keeps servings, fractions, stock and the saved draft accurate in ${market.locale}`, async ({ page }) => {
    await page.goto(market.path);
    const tool = page.locator('[data-recipe-scaler]');
    const form = tool.locator('[data-editor]');
    const rows = form.locator('fieldset');
    const food = tool.locator('[data-results] > li');
    await expect(form).toBeVisible();
    await expect(rows).toHaveCount(3);
    await expect(food.first().locator('dd').nth(2)).toContainText('6');
    await expect(food.first().locator('dd').last()).toContainText('2');
    await expect(food.nth(1).locator('dd').last()).toContainText('1½');
    await expect(food.nth(2).locator('dd').nth(2)).toHaveText(market.taste);
    await form.locator('[name="recipeName"]').fill('Prueba 1');
    await form.locator('[name="dinner"]').fill('1 1/2');
    await form.locator('[name="lunch"]').fill('½');
    await form.locator('[data-add]').click();
    const added = rows.last();
    await expect(added.locator('[name="name"]')).toBeFocused();
    await added.locator('[name="name"]').fill('Arroz');
    await added.locator('[name="amount"]').fill('1,5');
    await added.locator('[name="unit"]').fill(market.unit);
    await expect(food.last().locator('dd').last()).toHaveText(market.empty);
    const stock = tool.locator('[data-stock-summary]');
    await expect(stock).not.toContainText('Arroz');
    await added.locator('[name="have"]').fill('1/3');
    const es = market.locale === 'es-MX';
    const label = amount => es
      ? 'El cálculo supone que tienes 4 huevos, 0 jitomates y Arroz · ' + amount + ' en casa.'
      : 'This assumes you have 4 eggs, 0 tomatoes, and Arroz · ' + amount + ' at home.';
    await expect(stock).toHaveText(label(es ? '⅓ taza' : '⅓ cup'));
    await expect(food.last().locator('dd').last()).toHaveText('1⅙ ' + market.unit);
    await page.reload();
    await expect(tool.locator('[data-result-name]')).toHaveText('Prueba 1');
    await expect(food.last().locator('dd').last()).toHaveText('1⅙ ' + market.unit);
    await expect(added.locator('[name="unit"]')).toHaveValue(market.unit);
    await expect(stock).toHaveText(label(es ? '⅓ taza' : '⅓ cup'));
    await added.locator('[name="have"]').fill('1');
    await expect(stock).toHaveText(label(es ? '1 taza' : '1 cup'));
    await expect(food.last().locator('dd').last()).toHaveText(es ? '½ taza' : '½ cup');
    await added.locator('[name="have"]').fill('2');
    await expect(stock).toHaveText(label('2 ' + market.unit));
    await expect(food.last().locator('dd').last()).toHaveText(market.enough);
    await added.locator('[data-remove]').click();
    await expect(rows).toHaveCount(3);
    await expect(stock).not.toContainText('Arroz');
    await form.locator('[name="original"]').fill('0');
    await expect(stock).toBeHidden();
    await form.locator('[type="submit"]').click();
    await expect(form.locator('[name="original"]')).toBeFocused();
    await expect(form.locator('[name="original"]')).toHaveAttribute('aria-invalid', 'true');
    await form.locator('[name="original"]').fill('2');
    await form.locator('[type="submit"]').click();
    await expect(tool.locator('#rs-result-heading')).toBeFocused();
    await page.evaluate(() => { window.print = () => { document.body.dataset.didPrint = 'yes'; }; });
    await tool.locator('[data-print]').click();
    await expect(page.locator('body')).toHaveAttribute('data-did-print', 'yes');
    await page.emulateMedia({ media: 'print' });
    await expect(form).toBeHidden();
    await expect(tool.locator('#recipe-amounts')).toBeVisible();
    await page.emulateMedia({ media: 'screen' });
    page.once('dialog', dialog => dialog.dismiss());
    await tool.locator('[data-reset]').click();
    await expect(tool.locator('[data-result-name]')).toHaveText('Prueba 1');
    page.once('dialog', dialog => dialog.accept());
    await tool.locator('[data-reset]').click();
    await expect(tool.locator('[data-result-name]')).toHaveText(market.title);
  });

  test(`serving calculator stays within the narrow viewport at twice the font size in ${market.locale}`, async ({ page }) => {
    await page.setViewportSize({ width: 320, height: 667 });
    const cdp = await page.context().newCDPSession(page);
    await cdp.send('Page.setFontSizes', { fontSizes: { standard: 32, fixed: 26 } });
    await page.goto(market.path);
    await expect(page.locator('html')).toHaveCSS('font-size', '32px');
    await page.evaluate(() => document.fonts.ready);
    const overflow = await page.locator('[data-recipe-scaler]').evaluate(el => Array.from(el.querySelectorAll('h1, h2, input, button')).filter(n => {
      const r = n.getBoundingClientRect();
      return r.width > 0 && (r.left < -1 || r.right > innerWidth + 1);
    }).map(n => n.name || n.textContent.trim()));
    expect(overflow).toEqual([]);
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(320);
  });
}

test.describe('worked example without JavaScript', () => {
  test.use({ javaScriptEnabled: false });
  for (const market of markets) {
    test(`the printable recipe has servings and shortages in ${market.locale}`, async ({ page }) => {
      await page.goto(market.path);
      const card = page.locator('#recipe-amounts');
      await expect(page.locator('[data-editor]')).toBeHidden();
      await expect(card.locator('[data-yield]')).toContainText('= 3');
      await expect(card.locator('[data-results] li')).toHaveCount(3);
      await expect(card.locator('[data-results] li').nth(1)).toContainText('1½');
      await page.emulateMedia({ media: 'print' });
      await expect(card).toBeVisible();
      await expect(card.locator('[data-results] li').last()).toContainText(market.taste);
    });
  }
});

for (const market of markets) {
  test(`only known shortages reach the editable grocery worksheet and repeat safely in ${market.locale}`, async ({ page }) => {
    const es = market.locale === 'es-MX';
    const grocery = es ? '/es/lista-del-super/' : '/grocery-list/';
    await page.goto(grocery);
    const sheetRows = page.locator('#worksheet tbody tr');
    await page.locator('#worksheet [data-add-line]').click();
    await sheetRows.last().locator('input[type=text]').nth(0).fill('Coffee from my own list');
    await sheetRows.last().locator('input[type=text]').nth(1).fill('1 bag');
    await page.goto(market.path);
    const form = page.locator('[data-editor]');
    const ingredientRows = form.locator('fieldset');
    const send = page.locator('[data-transfer]');
    const viewList = page.locator('[data-open-list]');
    const editStock = async (i, value) => ingredientRows.nth(i).locator('[name=have]').fill(value);
    await send.click();
    for (const box of await page.getByRole('dialog').getByRole('checkbox').all()) await box.check();
    await page.locator('[data-confirm-import]').click();
    await expect(page.locator('[data-transfer-status]')).toHaveText(es
      ? 'Agregaste 2 huevos y 1½ jitomates. Revisa si tienes orégano.'
      : 'Added 2 eggs and 1½ tomatoes. Check your oregano.');
    await viewList.click();
    expect(new URL(page.url()).pathname).toBe(grocery);
    expect(new URL(page.url()).search).toBe('');
    expect(new URL(page.url()).hash).toBe('#worksheet');
    const imported = page.locator('#worksheet tbody tr[data-id^="recipe:"]');
    await expect(imported).toHaveCount(2);
    await expect(imported.nth(0).locator('input[type=text]').nth(1)).toHaveValue(es ? '2 huevos' : '2 eggs');
    await expect(imported.nth(1).locator('input[type=text]').nth(1)).toHaveValue(es ? '1½ jitomates' : '1½ tomatoes');
    expect(await sheetRows.locator('input[type=text]:first-of-type').evaluateAll(nodes => nodes.map(n => n.value))).toContain('Coffee from my own list');
    await page.goto(market.path);
    await form.locator('[data-add]').click();
    await ingredientRows.last().locator('[name=name]').fill('Arroz personalizado');
    await ingredientRows.last().locator('[name=amount]').fill('½');
    await ingredientRows.last().locator('[name=unit]').fill('kg');
    await ingredientRows.last().locator('[name=have]').fill('1/4');
    await form.locator('[data-add]').click();
    await ingredientRows.last().locator('[name=name]').fill('Unknown stock');
    await ingredientRows.last().locator('[name=amount]').fill('2');
    await send.click();
    await expect(page.locator('[data-transfer-status]')).toContainText(es ? '1 producto agregado' : '1 item added');
    await expect(page.locator('[data-transfer-status]')).not.toContainText(/(?:^| )0 /);
    await expect(page.locator('[data-transfer-status]')).toContainText(es ? 'cuánto tienes de 1' : '1 ingredient still needs');
    await page.reload();
    await send.click();
    await viewList.click();
    await expect(imported).toHaveCount(3);
    await expect(imported.last().locator('input[type=text]').first()).toHaveValue('Arroz personalizado');
    await expect(imported.last().locator('input[type=text]').nth(1)).toHaveValue('½ kg');
    await page.goto(market.path);
    await editStock(0, '100'); await editStock(1, '100'); await editStock(3, '100'); await editStock(4, '100');
    await send.click();
    await expect(page.locator('[data-transfer-status]')).toContainText(es ? 'Ya alcanza' : 'You have enough');
    await expect(page.locator('[data-transfer-status]')).toContainText(es ? '3 productos eliminados' : '3 items removed');
    await viewList.click();
    await expect(imported).toHaveCount(0);
    await expect(sheetRows.locator('input[type=text]').first()).toBeVisible();
    const names = await sheetRows.locator('input[type=text]:first-of-type').evaluateAll(nodes => nodes.map(n => n.value));
    expect(names).toContain('Coffee from my own list');
    await page.locator('[data-import-receipt] [data-undo-import]').click();
    await expect(imported).toHaveCount(3);
  });
}

test('blocked browser storage leaves the grocery transfer on the recipe with a printable recovery', async ({ page }) => {
  await page.addInitScript(() => {
    Storage.prototype.setItem = () => { throw new DOMException('Storage blocked', 'SecurityError'); };
  });
  await page.goto(markets[0].path);
  await page.locator('[data-transfer]').click();
  await expect(page.locator('[data-transfer-status]')).toContainText('Print the recipe');
  await expect(page.locator('[data-open-list]')).toBeHidden();
  await expect(page.locator('[data-results] li')).toHaveCount(3);
});

for (const market of markets) {
  test(`a delayed scaler module preserves the initial mobile layout in ${market.locale}`, async ({ page }) => {
    await page.setViewportSize({ width: 412, height: 820 });
    let release;
    const gate = new Promise(resolve => { release = resolve; });
    await page.route('**/recipe-scaler.mjs', async route => { await gate; await route.continue(); });
    const geometry = () => page.evaluate(() => {
      const selectors = ['.rs-hero', '[data-editor]', '[data-ingredients]', '[data-add]', '#recipe-amounts', '.rs-next'];
      return selectors.map(selector => {
        const rect = document.querySelector(selector).getBoundingClientRect();
        return [rect.top, rect.height];
      });
    });
    try {
      await page.goto(market.path, { waitUntil: 'commit' });
      const form = page.locator('[data-editor]');
      await expect(form).toHaveAttribute('inert', '');
      await expect(form.locator('fieldset')).toHaveCount(3);
      await expect(page.locator('[data-results] li')).toHaveCount(3);
      await page.evaluate(async () => {
        await document.fonts.ready;
        // The footer may be outside Chromium's lazy-loading window on long pages.
        await Promise.all(Array.from(document.querySelectorAll('img[src]'), img => {
          img.loading = 'eager';
          return img.decode();
        }));
        await new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve)));
        window.scalerShifts = [];
        const observer = new PerformanceObserver(list => {
          for (const entry of list.getEntries()) if (!entry.hadRecentInput) window.scalerShifts.push(entry.value);
        });
        observer.observe({ type: 'layout-shift' });
      });
      const initial = await geometry();
      release();
      await expect(form).not.toHaveAttribute('inert', '');
      await page.evaluate(() => new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve))));
      const enhanced = await geometry();
      for (const [i, bounds] of initial.entries()) {
        for (const [j, value] of bounds.entries()) expect(Math.abs(value - enhanced[i][j])).toBeLessThan(2);
      }
      expect(await page.evaluate(() => window.scalerShifts.reduce((sum, shift) => sum + shift, 0))).toBeLessThan(0.01);
      await form.locator('[name="dinner"]').fill('4');
      await expect(page.locator('[data-yield]')).toContainText('= 5');
    } finally {
      release();
    }
  });
}

test('the print-ready worked recipe remains reachable if the scaler module fails', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.route('**/recipe-scaler.mjs', route => route.abort());
  await page.goto(markets[0].path);
  await expect(page.locator('[data-editor]')).toHaveAttribute('inert', '');
  await page.locator('.rs-hero a[href="#recipe-amounts"]').click();
  await expect(page.locator('#rs-result-heading')).toBeInViewport();
  await expect(page.locator('[data-results] li').first()).toContainText('6 eggs');
  await page.emulateMedia({ media: 'print' });
  await expect(page.locator('[data-editor]')).toBeHidden();
  await expect(page.locator('#recipe-amounts')).toBeVisible();
});
