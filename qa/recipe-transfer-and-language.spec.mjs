import {test, expect} from '@playwright/test';

const tasks = [
  [['/', '/es/'], ['taco-night']],
  [['/household/', '/es/plan-hogar/'], ['shared-week-costs', 'hh-dinner-pairings', 'hh-leftovers', 'hh-use-soon', 'hh-seats']],
  [['/iphone/batch-cooking-planner/', '/es/iphone/plan-de-cocina-por-lotes/'], ['sin-microondas']],
  [['/tools/second-store-trip-calculator/', '/es/herramientas/conviene-ir-a-otra-tienda/'], ['ss-inputs']],
  [['/tools/grocery-cost-estimator/', '/es/herramientas/calcular-gasto-del-super/'], ['trip-3-price']],
];

for (const [index, locale] of ['en-US', 'es-MX'].entries()) {
  test('switching from a worked example or input keeps the translated task in view from ' + locale, async ({page}) => {
    for (const [paths, fragments] of tasks) {
      for (const fragment of fragments) {
        if (fragment === 'trip-3-price') {
          await page.goto(paths[index]);
          await page.locator('[data-first-unresolved]').press('Enter');
          await expect(page.locator('#trip-3-price')).toBeFocused();
        } else {
          await page.goto(paths[index] + '#' + fragment);
        }
        await page.locator('.switch-lang').click();
        await expect(page).toHaveURL(url => url.pathname === paths[1 - index] && url.hash === '#' + fragment);
        await expect(page.locator('#' + fragment)).toBeInViewport();
      }
    }
  });

  test('resending after removing lunch removes the old egg shortage in ' + locale, async ({page}) => {
    const scaler = index ? '/es/herramientas/calculadora-de-porciones/' : '/tools/recipe-scaler/';
    const worksheet = index ? '/es/lista-del-super/' : '/grocery-list/';
    const send = page.locator('[data-transfer]');
    const items = page.locator('#worksheet tr[data-id^="recipe:"]');
    await page.goto(scaler);
    await send.click();
    await page.locator('[data-open-list]').click();
    await expect(items).toHaveCount(2);
    await page.locator('#worksheet [data-add-line]').click();
    await page.locator('#worksheet tbody tr').last().locator('input[type=text]').first().fill('Tea');
    await page.goto(scaler);
    await page.locator('[name=lunch]').fill('');
    await send.click();
    await page.locator('[data-open-list]').click();
    await expect(items).toHaveCount(1);
    await expect(items.locator('input[type=text]').nth(1)).toHaveValue(index ? '1 jitomate' : '1 tomato');
    await page.goto(scaler);
    await page.locator('[data-ingredients] [name=have]').nth(1).fill('2');
    await send.click();
    // The browser may still be waiting for the worksheet's write lock.
    // Navigate only after the shopper sees the completed fully-stocked result.
    await expect(page.locator('[data-transfer-status]')).toContainText(index ? 'Ya alcanza' : 'You have enough');
    await page.goto(worksheet);
    await expect(page.locator('#worksheet')).toHaveAttribute('data-print-values', '');
    await expect(items).toHaveCount(0);
    await expect(page.locator('#worksheet tbody tr input[type=text]').first()).toHaveValue('Tea');
  });
}
