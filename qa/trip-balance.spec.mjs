import { expect, test } from '@playwright/test';

const locales = [
  { path: '/tools/grocery-cost-estimator/', currency: 'USD', known: '4.90', example: '5.10',
    partial: 'Left to spend on items without a price', partialOver: 'Over budget on priced items alone',
    available: 'Left to spend', over: 'Over the limit' },
  { path: '/es/herramientas/calcular-gasto-del-super/', currency: 'MXN', known: '58.00', example: '42.00',
    partial: 'Te queda para los productos sin precio', partialOver: 'Exceso con los precios conocidos',
    available: 'Te queda', over: 'Te pasas por' },
];

for (const l of locales) {
  test('unpriced example has a qualified printable balance without JavaScript in ' + l.currency, async ({ browser, baseURL }) => {
    const context = await browser.newContext({ javaScriptEnabled: false, baseURL });
    try {
      const page = await context.newPage();
      await page.goto(l.path);
      await expect(page.locator('[data-balance-label]')).toHaveText(l.partial);
      await expect(page.locator('[data-balance]')).toHaveText(l.currency + ' ' + l.example);
      await expect(page.locator('[data-trip-status]')).toContainText(l.partial);
      await page.emulateMedia({ media: 'print' });
      await expect(page.locator('[data-balance-label]')).toBeVisible();
      await expect(page.locator('[data-trip-static]')).toBeVisible();
    } finally { await context.close(); }
  });

  test('balances follow unpriced, fully priced and zero-cost lines in ' + l.currency, async ({ page }) => {
    await page.goto(l.path);
    const limit = page.locator('#trip-limit');
    const price = page.locator('[data-trip-row] [data-price]').last();
    async function balance(label, amount) {
      await expect(page.locator('[data-balance-label]')).toHaveText(label);
      await expect(page.locator('[data-balance]')).toHaveText(l.currency + ' ' + amount);
      await expect(page.locator('[data-trip-status]')).toContainText(label + ' ' + l.currency + ' ' + amount);
    }
    await balance(l.partial, l.example);
    await limit.fill(l.known);
    await balance(l.partial, '0.00');
    await limit.fill('0.00');
    await balance(l.partialOver, l.known);
    await page.emulateMedia({ media: 'print' });
    await expect(page.locator('[data-balance-label]')).toBeVisible();
    await expect(page.locator('[data-trip-static]')).toBeVisible();
    await page.emulateMedia({ media: 'screen' });
    await price.fill('0');
    await balance(l.over, l.known);
    await limit.fill(l.known);
    await balance(l.available, '0.00');
    const returnToTotal = page.locator('a[href="#trip-total"]');
    await returnToTotal.focus();
    await returnToTotal.press('Enter');
    await expect(page.locator('#trip-total')).toBeFocused();
    await expect(page.locator('[data-balance]')).toBeInViewport();
    await price.fill('');
    await balance(l.partial, '0.00');
  });
}
