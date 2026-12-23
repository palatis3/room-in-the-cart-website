import { expect, test } from '@playwright/test';

const markets = [
  { home: '/', lang: 'en-US', dinner: 'spinach and egg wraps', pantry: '/iphone/food-inventory/' },
  { home: '/es/', lang: 'es-MX', dinner: 'tacos de huevo con espinacas', pantry: '/es/iphone/inventario-de-alimentos/' },
];

for (const [index, m] of markets.entries()) {
  test('the pantry dinner example stays in view across languages from ' + m.lang, async ({ page }) => {
    await page.setViewportSize({ width: 320, height: 568 });
    await page.goto(m.home + '#tonight');
    const example = page.locator('#tonight');
    for (const market of [m, markets[1 - index]]) {
      await expect(page).toHaveURL(url => url.pathname + url.hash === market.home + '#tonight');
      await expect(page.locator('html')).toHaveAttribute('lang', market.lang);
      await expect(example.getByRole('heading')).toBeInViewport();
      await expect(example.getByRole('listitem').nth(1)).toContainText(market.dinner);
      await expect(example.locator('a[href$="#pantry-dinner"]')).toHaveAttribute('href', market.pantry + '#pantry-dinner');
      if (market === m) await page.locator('.switch-lang').click();
    }
    await example.locator('a[href$="#pantry-dinner"]').click();
    await expect(page.locator('#pantry-dinner h2')).toBeInViewport();
  });
}
