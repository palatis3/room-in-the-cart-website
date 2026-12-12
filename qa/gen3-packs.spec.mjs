import { expect, test } from '@playwright/test';

const en = '/tools/pack-calculator/';
const es = '/es/herramientas/comparar-paquetes/';
const markets = [
  { locale: 'en-US', path: en, alternate: es, currency: 'USD', priceA: '3.10', priceB: '5.10',
    need: '18', unit: 'egg', total: '8.20', directTotal: '2.40', directNeed: '6' },
  { locale: 'es-MX', path: es, alternate: en, currency: 'MXN', priceA: '20', priceB: '28',
    need: '650', unit: 'kg', total: '48.00', directTotal: '28.00', directNeed: '400' },
];

async function expectComparison(page, market) {
  for (const key of ['currency', 'unit', 'need', 'priceA', 'priceB']) {
    await expect(page.locator('#pack-' + key)).toHaveValue(market[key]);
  }
  await expect(page.locator('[data-metric-value]')).toHaveText(market.currency + '\u00a0' + market.total);
}

for (const market of markets) {
  const mx = market.locale === 'es-MX';
  test('confirmed comparison survives translation, Back and Forward in ' + market.locale, async ({ page }) => {
    await page.setViewportSize({ width: 320, height: 568 });
    await page.goto(market.path);
    for (const key of ['priceA', 'priceB', 'need']) await page.locator('#pack-' + key).fill(market[key]);
    await page.locator('#pack-calculator button[type=submit]').press('Enter');
    await expect(page.locator('.pc-result-summary')).toBeFocused();
    await expectComparison(page, market);
    await page.getByRole('banner').locator('a[hreflang]').click();
    await expect(page).toHaveURL(url => url.pathname === market.alternate);
    await expectComparison(page, market);
    await page.goBack();
    await expectComparison(page, market);
    await page.goForward();
    await expectComparison(page, market);
    await page.goto(market.path);
    await expectComparison(page, market);
    await expect(page.locator('[data-resume-comparison]')).toBeVisible();
  });

  test('unit prices and checkout totals explain different winners in ' + market.locale, async ({ page }) => {
    await page.goto(market.path);
    await page.locator('[data-sample="unit-price"]').click();
    await expect(page.locator('[data-metric-value]')).toHaveText(mx ? 'MXN\u00a016.00' : 'USD\u00a03.00');
    await expect(page.locator('[data-status]')).toContainText(mx ? '(Paquete A)' : '(Pack A)');
    await expect(page.locator('[data-best-rate]')).toHaveText(mx ? 'Paquete B · MXN\u00a028.00/L' : 'Pack B · USD\u00a00.20/oz');
    await expect(page.locator('#pack-unitA option[value="fl-oz"]')).toHaveCount(mx ? 1 : 0);
    await expect(page.locator('#pack-unitA option[value="oz"]')).toHaveCount(mx ? 0 : 1);
    await page.locator('#pack-mode-unit').check();
    await expect(page.locator('[data-metric-value]')).toHaveText(mx ? 'MXN\u00a028.00' : 'USD\u00a00.20');
    await expect(page.locator('[data-rate-summary]')).toBeHidden();
    await page.locator('.pc-explanation summary').click();
    await expect(page.locator('.pc-explanation')).toContainText(mx ? '100 g' : 'US fluid ounce');
    await page.locator('#pack-unit').selectOption(mx ? 'oz' : 'fl-oz');
    await expect(page.locator('#pack-sizeA')).toHaveValue('');
    await expect(page.locator('#pack-sizeB')).toHaveValue('');
    await expect(page.locator('[data-pack-metric]')).toBeHidden();
  });

  test('change this egg challenge and revisit the edited shelf in ' + market.locale, async ({ page }) => {
    await page.goto(market.path + '#pack-challenge');
    const eggRound = page.locator('[data-round]').first();
    await eggRound.locator('[data-pick=B]').click();
    const popupPromise = page.waitForEvent('popup');
    await eggRound.getByRole('link', { name: mx ? /Cambiar estas cantidades/ : /Change these quantities/ }).click();
    const shelf = await popupPromise;
    await expect(shelf).toHaveURL(url => url.hash === '#shelf-eggs');
    await expect(shelf.locator('#pack-unit')).toHaveValue('egg');
    await expect(shelf.locator('#pack-priceA')).toHaveValue(mx ? '32' : '2.40');
    await expect(shelf.locator('#pack-need')).toHaveValue('6');
    await shelf.locator('#pack-need').fill('18');
    await shelf.locator('#pack-calculator button[type=submit]').click();
    await shelf.getByRole('banner').locator('a[hreflang]').click();
    // Check the translated tab has received the edit before navigating back.
    await expect(shelf).toHaveURL(url => url.pathname === market.alternate);
    await expect(shelf.locator('#pack-need')).toHaveValue('18');
    await expect(shelf.locator('#pack-currency')).toHaveValue(market.currency);
    await shelf.goBack();
    await expect(shelf).toHaveURL(url => url.pathname === market.path && url.hash === '#shelf-eggs');
    await expect(shelf.locator('#pack-need')).toHaveValue('18');
    await expect(shelf.locator('[data-metric-value]')).toHaveText(mx ? 'MXN\u00a080.00' : 'USD\u00a06.00');
    await expect(page.locator('#pack-need')).toHaveValue(market.directNeed);
    await shelf.close();
  });
}
