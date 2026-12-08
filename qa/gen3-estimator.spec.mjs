import { expect, test } from '@playwright/test';

const markets = [
  {list: '/grocery-list/', code: 'USD', source: '3 cans', basis: 'Use price per can', qty: '3', price: '1.25', total: '3.75', other: 'a few small bags'},
  {list: '/es/lista-del-super/', code: 'MXN', source: '½ kilo', basis: 'Usar precio por kilo', qty: '0.5', price: '40', total: '20.00', other: 'unas bolsas chicas'},
];

for (const market of markets) {
  test('confirm the price unit on an imported list in ' + market.code, async ({ page }) => {
    await page.setViewportSize({width: 375, height: 667});
    await page.goto(market.list);
    const sheet = page.locator('#worksheet tbody tr');
    const sheetInputs = row => sheet.nth(row).locator('input[type=text]');
    await sheetInputs(0).nth(1).fill(market.source);
    await sheetInputs(1).nth(1).fill(market.other);
    await sheet.nth(2).getByRole('checkbox').check();
    const checkedName = await sheetInputs(2).first().inputValue();
    await page.locator('[data-sheet-estimate]').click();

    const rows = page.locator('[data-trip-row]');
    const first = rows.first();
    const other = rows.nth(1);
    const money = amount => market.code + '\u00a0' + amount;
    await expect(first.locator('[data-source-qty]')).toContainText(market.source);
    await expect(first.locator('[data-qty]')).not.toHaveAttribute('aria-invalid', 'true');
    await expect(page.locator('#trip-currency')).toHaveValue(market.code);
    const names = await rows.locator('[data-item]').evaluateAll(inputs => inputs.map(input => input.value));
    expect(names).not.toContain(checkedName);

    await first.locator('[data-price]').fill(market.price);
    await expect(page.locator('[data-subtotal]')).toHaveText(money('0.00'));
    await first.getByRole('button', {name: market.basis}).click();
    await expect(first.locator('[data-price]')).toBeFocused();
    await expect(first.locator('[data-qty]')).toHaveValue(market.qty);
    await expect(first.locator('[data-line-total]')).toHaveText(money(market.total));
    const printRow = page.locator('[data-trip-static] tbody tr').first();
    await expect(printRow).toContainText(market.source);
    await expect(printRow).toContainText(market.code === 'USD' ? 'Price per can' : 'Precio por kilo');
    await expect(other.locator('[data-price-basis]')).toBeHidden();
    await expect(other.locator('[data-source-qty]')).toContainText(market.other);
    await other.locator('[data-price]').fill('2');
    await expect(page.locator('[data-subtotal]')).toHaveText(money(market.total));
    await other.locator('[data-qty]').fill('1');
    await expect(other.locator('[data-line-total]')).toHaveText(money('2.00'));

    await page.goto(market.list);
    await page.locator('[data-sheet-estimate]').click();
    await expect(first.locator('[data-line-total]')).toHaveText(money(market.total));
    await expect(other.locator('[data-line-total]')).toHaveText(money('2.00'));
    await page.getByRole('banner').locator('a[hreflang]').click();
    await expect(page.locator('#trip-currency')).toHaveValue(market.code);
    await expect(first.locator('[data-source-qty]')).toContainText(market.source);
    await expect(first.locator('[data-line-total]')).toHaveText(money(market.total));
    await first.locator('[data-price-basis]').click();
    await expect(first.locator('[data-qty]')).toBeFocused();
    await expect(first.locator('[data-price]')).toHaveValue('');
    await first.locator('[data-qty]').fill('1');
    await first.locator('[data-price]').fill('5');
    await expect(first.locator('[data-line-total]')).toHaveText(money('5.00'));
    await expect(other.locator('[data-line-total]')).toHaveText(money('2.00'));
  });
}

test('la leche conserva un litro y el precio por litro', async ({page}) => {
  await page.goto('/es/lista-del-super/');
  await page.locator('[data-sheet-estimate]').click();
  const milk = page.locator('[data-trip-row]').filter({has: page.locator('[data-source-qty]', {hasText: '1 litro'})});
  await expect(milk.locator('[data-source-qty]')).toContainText('1 litro');
  await milk.getByRole('button', {name: 'Usar precio por litro'}).click();
  await milk.locator('[data-price]').fill('24');
  await expect(milk.locator('[data-line-total]')).toHaveText('MXN\u00a024.00');
});
