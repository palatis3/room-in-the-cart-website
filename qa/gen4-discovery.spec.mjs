import { expect, test } from '@playwright/test';

const markets = [
  { home: '/', features: '/features/', query: 'grocery spending', restock: '/tools/pantry-restock-checklist/', estimate: '/tools/grocery-cost-estimator/', code: 'USD' },
  { home: '/es/', features: '/es/funciones/', query: 'gastos del súper', restock: '/es/herramientas/que-falta-en-la-despensa/', estimate: '/es/herramientas/calcular-gasto-del-super/', code: 'MXN' },
];

for (const market of markets) {
  test('find pantry restocking and a free spending tool in ' + market.code, async ({ page }) => {
    await page.setViewportSize({ width: 375, height: 750 });
    await page.goto(market.home);
    await page.locator(`.overview-more a[href="${market.features}"]`).press('Enter');
    await expect(page).toHaveURL(url => url.pathname === market.features);
    await page.locator(`.fl-directory a[href="${market.restock}"]`).click();
    await expect(page).toHaveURL(url => url.pathname === market.restock);

    await page.goto(market.features);
    await page.getByRole('searchbox').fill(market.query);
    await expect(page.locator('.fl-topic-nav')).toBeHidden();
    await expect(page.locator('#weekly-budget')).toBeVisible();
    await page.locator('.fl-feature:not([hidden]) a[href="' + market.estimate + '"]').first().click();
    await expect(page).toHaveURL(url => url.pathname === market.estimate);
    const first = page.locator('[data-trip-row]').first();
    await first.locator('[data-qty]').fill('2');
    await first.locator('[data-price]').fill('3.75');
    await expect(first.locator('[data-line-total]')).toContainText('7.50');
    await expect(page.locator('[data-editor-subtotal]')).toHaveText(await page.locator('[data-subtotal]').innerText());
    await page.goto(market.features);
    await page.getByRole('searchbox').fill(market.query);
    await page.locator('[data-clear]').click();
    await expect(page.locator('.fl-topic-nav')).toBeVisible();
  });
}

for (const [home, plan, features, label, ingredient, marketLabel] of [
  ['/', '/household/', '/features/', 'Make one grocery list for three dinners', /peppers/, 'U.S. Household'],
  ['/es/', '/es/plan-hogar/', '/es/funciones/', 'Haz una sola lista del súper para tres cenas', /pimientos/, 'Hogar de EE. UU.'],
]) {
  test('the three recipes lead to the same grocery-list example from ' + home, async ({page}) => {
    await page.goto(home);
    await page.locator(`.overview-more a[href="${features}"]`).click();
    const card = page.locator('#three-dinners-one-basket');
    await expect(card.locator('summary h3')).toHaveText(home === '/' ?
      'Combine three dinners into one grocery list' : 'Junta tres cenas en una sola lista del súper');
    await expect(card.locator('summary .fl-access')).toContainText(marketLabel);
    await card.locator('summary').press('Enter');
    await card.getByRole('link').click();
    await expect(page).toHaveURL(url => url.pathname + url.hash === plan + '#hh-basket');
    await expect(page.locator('#hh-proof-title')).toHaveText(label);
    await expect(page.locator('#hh-basket')).toContainText(ingredient);
  });
}
