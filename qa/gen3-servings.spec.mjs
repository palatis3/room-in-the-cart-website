import { expect, test } from '@playwright/test';

for (const market of [
  { locale: 'en-US', recipe: '/recipes/', scaler: '/tools/recipe-scaler/', list: '/grocery-list/', tomato: 'tomato', eggs: 'eggs' },
  { locale: 'es-MX', recipe: '/es/recetas/', scaler: '/es/herramientas/calculadora-de-porciones/', list: '/es/lista-del-super/', tomato: 'jitomate', eggs: 'huevos' },
]) {
  test('the recipe for two carries only what is missing and keeps prior work in ' + market.locale, async ({ page }) => {
    await page.goto(market.list);
    await page.locator('#worksheet [data-add-line]').click();
    await page.locator('#worksheet tbody tr').last().locator('input[type=text]').first().fill('Café');

    await page.goto(market.scaler);
    await page.locator('#rs-recipeName').fill('Sopa de casa');
    await page.locator('#rs-lunch').fill('3');
    await page.goto(market.recipe);
    await page.locator('#recipe-card a[href*="?recipe="]').click();
    await expect(page.locator('#rs-dinner')).toHaveValue('2');
    await expect(page.locator('#rs-lunch')).toHaveValue('0');
    await expect(page.locator('[data-shortages]')).toHaveText('1 ' + market.tomato);
    await page.locator('[data-transfer]').click();
    const overlap = page.getByRole('dialog');
    const missingTomato = overlap.getByRole('checkbox', {name:new RegExp(market.tomato, 'i')});
    await expect(missingTomato).not.toBeChecked();
    await missingTomato.check();
    await overlap.locator('[data-confirm-import]').click();
    await page.locator('[data-open-list]').click();
    const imported = page.locator('#worksheet tr[data-id^="recipe:"]');
    await expect(imported).toHaveCount(1);
    await expect(imported.locator('input[type=text]').nth(1)).toHaveValue('1 ' + market.tomato);
    expect(await page.locator('#worksheet input').evaluateAll(nodes => nodes.map(node => node.value))).toContain('Café');

    await page.goBack();
    await page.locator('#rs-lunch').fill('½');
    await page.locator('[data-dinner-preset=double]').click();
    await expect(page.locator('#rs-dinner')).toHaveValue('4');
    await expect(page.locator('#rs-lunch')).toHaveValue('½');
    await expect(page.locator('[data-first-amount]')).toContainText('9 ' + market.eggs);
    await page.locator('[data-dinner-preset=half]').click();
    await expect(page.locator('#rs-dinner')).toHaveValue('1');
    await expect(page.locator('[data-total]')).toContainText('1½');
    await expect(page.locator('[data-results] li').first().locator('dd').nth(2)).toHaveText('3 ' + market.eggs);
    await expect(page.locator('[data-shortages]')).toContainText('¾');
    await page.locator('[data-transfer]').click();
    await page.locator('[data-open-list]').click();
    await expect(imported).toHaveCount(1);
    await expect(imported.locator('input[type=text]').nth(1)).toHaveValue('¾ ' + (market.locale === 'en-US' ? 'tomato' : 'de jitomate'));
    await page.goBack();
    await expect(page.locator('#rs-lunch')).toHaveValue('½');
    await page.reload();
    await expect(page.locator('#rs-dinner')).toHaveValue('1');
    await expect(page.locator('#rs-lunch')).toHaveValue('½');
    await page.goto(market.scaler);
    await expect(page.locator('#rs-recipeName')).toHaveValue('Sopa de casa');
    await expect(page.locator('#rs-lunch')).toHaveValue('3');

    await page.goto(market.recipe);
    await page.locator('#recipe-card a[href*="?recipe="]').click();
    await expect(page.locator('#rs-lunch')).toHaveValue('0');
    await expect(page.locator('#rs-dinner')).toHaveValue('2');
  });

  test('changing the card language keeps quantities, edits and the existing list row in ' + market.locale, async ({ page }) => {
    const es = market.locale === 'es-MX';
    const pairedScaler = es ? '/tools/recipe-scaler/' : '/es/herramientas/calculadora-de-porciones/';
    await page.goto(pairedScaler);
    await page.locator('#rs-recipeName').fill('My saved recipe');
    await page.goto(market.recipe);
    await page.locator('#recipe-card a[href*="?recipe="]').click();
    await page.locator('#rs-recipeName').fill('Receta de Nina');
    await page.locator('#rs-lunch').fill('½');
    await page.locator('[data-dinner-preset=half]').click();
    await page.locator('[data-transfer]').click();
    await page.locator('.switch-lang').click();
    await expect(page.locator('#rs-recipeName')).toHaveValue('Receta de Nina');
    await expect(page.locator('#rs-dinner')).toHaveValue('1');
    await expect(page.locator('#rs-lunch')).toHaveValue('½');
    await expect(page.locator('[data-shortages]')).toHaveText(es ? '¾ tomato' : '¾ de jitomate');
    await page.reload();
    await expect(page.locator('#rs-lunch')).toHaveValue('½');
    await page.locator('[data-transfer]').click();
    await page.locator('[data-open-list]').click();
    const imported = page.locator('#worksheet tr[data-id^="recipe:"]');
    await expect(imported).toHaveCount(1);
    await expect(imported.locator('input[type=text]').nth(1)).toHaveValue(es ? '¾ tomato' : '¾ de jitomate');
    await page.goBack();
    page.once('dialog', dialog => dialog.accept());
    await page.locator('[data-reset]').click();
    await expect(page.locator('[data-reset]')).toBeFocused();
    await page.locator('[data-transfer]').click();
    await page.locator('[data-open-list]').click();
    await expect(imported).toHaveCount(1);
    await expect(imported.locator('input[type=text]').nth(1)).toHaveValue(es ? '1 tomato' : '1 jitomate');
    await page.goto(pairedScaler);
    await expect(page.locator('#rs-recipeName')).toHaveValue('My saved recipe');
  });

  test('doubling the recipe explains and lets you change the stock deducted from the list in ' + market.locale, async ({ page }) => {
    const es = market.locale === 'es-MX';
    await page.setViewportSize({width: 390, height: 844});
    await page.goto(market.recipe + '#recipe-card');
    await page.locator('[data-recipe-servings]').click();
    await page.locator('[data-dinner-preset=double]').click();
    const summary = page.locator('.rs-shopping-summary');
    const stock = summary.locator('[data-stock-summary]');
    await expect(summary.locator('[data-first-amount]')).toContainText('8 ' + market.eggs);
    await expect(stock).toHaveText(es ? 'El cálculo supone que tienes 4 huevos y 0 jitomates en casa.'
      : 'This assumes you have 4 eggs and 0 tomatoes at home.');
    await expect(summary.locator('[data-shortages]')).toHaveText(es ? '4 huevos y 2 jitomates' : '4 eggs and 2 tomatoes');
    await summary.getByRole('link', {name: es ? /Editar cantidades en casa/ : /Edit amounts at home/}).click();
    await expect(page.locator('#rs-ingredients')).toBeInViewport();
    const eggs = page.locator('[data-ingredients] fieldset').first();
    await eggs.locator('[name=have]').fill('0');
    await expect(stock).toContainText('0 ' + market.eggs);
    await expect(summary.locator('[data-shortages]')).toContainText('8 ' + market.eggs);
    await page.locator('[data-transfer]').click();
    await page.locator('[data-open-list]').click();
    const imported = page.locator('#worksheet tr[data-id^="recipe:"]').first();
    await expect(imported.locator('input[type=text]').nth(1)).toHaveValue('8 ' + market.eggs);
  });

  test('a shopper can send a recipe directly from an edited field in ' + market.locale, async ({ page, hasTouch }) => {
    await page.goto(market.recipe);
    await page.locator('#recipe-card a[href*="?recipe="]').click();
    const dinner = page.locator('#rs-dinner');
    const send = page.locator('[data-transfer]');
    const pressSend = () => hasTouch ? send.tap() : send.click();
    await dinner.fill('4');
    await pressSend();
    await expect(page.locator('[data-open-list]')).toBeVisible();
    await expect(page.locator('[data-shortages]')).toContainText('4 ' + market.eggs);
    await dinner.fill('x');
    await pressSend();
    await expect(dinner).toHaveAttribute('aria-invalid', 'true');
    await expect(dinner).toBeFocused();
    await expect(page.locator('[data-transfer-status]')).toHaveText(
      market.locale === 'es-MX' ? 'Revisa los campos marcados antes de agregar los productos.' : 'Check the marked fields before adding groceries.'
    );
    await dinner.fill('2');
    await pressSend();
    await expect(page.locator('[data-open-list]')).toBeVisible();
    await expect(page.locator('[data-shortages]')).toHaveText('1 ' + market.tomato);
  });

  test.describe('when JavaScript is disabled', () => {
    test.use({ javaScriptEnabled: false });
    test('the card link keeps the printable quantities for two in ' + market.locale, async ({ page }) => {
      await page.goto(market.recipe);
      await page.locator('#recipe-card a[href*="?recipe="]').click();
      await expect(page.locator('.rs-card-fallback')).toBeVisible();
      await expect(page.locator('.rs-card-fallback')).toContainText('1 ' + market.tomato);
      await expect(page.locator('[data-yield]')).toBeHidden();
    });
  });
}
