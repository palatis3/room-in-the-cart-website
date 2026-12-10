import { expect, test } from '@playwright/test';

const samples = [
  { path: '/tools/grocery-cost-estimator/', list: '/grocery-list/', price: '1.10', remaining: '4.00', incomplete: 'Left before items with missing amounts' },
  { path: '/es/herramientas/calcular-gasto-del-super/', list: '/es/lista-del-super/', price: '12', remaining: '30.00', incomplete: 'Te queda antes de sumar las cantidades pendientes' },
];

for (const sample of samples) {
  test(`a failed estimator dependency leaves a compact printable example on ${sample.path}`, async ({ page }) => {
    await page.route('**/shopping-drafts.mjs', route => route.abort());
    await page.goto(sample.path);
    const main = page.locator('#trip-estimator');
    await expect(main.locator('[data-trip-fallback]')).toBeVisible();
    await expect(main.locator('tbody tr')).toHaveCount(3);
    await expect(main.locator('[data-first-unresolved]')).toBeHidden();
    expect(await main.locator('form').boundingBox()).toBeNull();
    await page.emulateMedia({ media: 'print' });
    await expect(main.getByRole('table')).toBeVisible();
    await expect(main.locator('[data-trip-fallback]')).toBeHidden();
  });

  test(`missing prices and imported quantities link to the live fields on ${sample.path}`, async ({ page }) => {
    await page.goto(sample.path);
    const main = page.locator('#trip-estimator');
    await expect(main).toHaveAttribute('data-enhanced', 'true');
    const first = main.locator('[data-first-unresolved]');
    await expect(first).toHaveAttribute('href', '#trip-3-price');
    await first.focus();
    await first.press('Enter');
    const price = main.locator('#trip-3-price');
    await expect(price).toBeFocused();
    await price.fill(sample.price);
    await expect(main.locator('[data-balance]')).toContainText(sample.remaining);
    await expect(first).toBeHidden();
    await main.locator('#trip-1-qty').fill('');
    await expect(first).toHaveAttribute('href', '#trip-1-qty');
    await expect(main.locator('[data-balance-label]')).toHaveText(sample.incomplete);

    await page.goto(sample.list);
    await page.locator('[data-sheet-estimate]').click();
    await expect(main.locator('[data-source-qty]:visible').first()).toBeVisible();
    const qtyLink = main.locator('[data-missing] a[href$="-qty"]').first();
    const field = main.locator(await qtyLink.getAttribute('href'));
    await qtyLink.focus();
    await qtyLink.press('Enter');
    await expect(field).toBeFocused();
    await expect(field).toHaveValue('');
    const row = field.locator('xpath=ancestor::fieldset');
    await expect(field).not.toHaveAttribute('aria-invalid', 'true');
    await row.locator('[data-price-basis]').click();
    await expect(field).toHaveValue('3');
    await expect(row.locator('[data-price]')).toBeFocused();
    await expect(qtyLink).not.toHaveAttribute('href', '#' + await field.getAttribute('id'));
  });
}
