import { expect, test } from '@playwright/test';

const markets = [
  { home: '/', list: '/grocery-list/', trip: '/tools/grocery-cost-estimator/', currency: 'USD' },
  { home: '/es/', list: '/es/lista-del-super/', trip: '/es/herramientas/calcular-gasto-del-super/', currency: 'MXN' },
];

for (const market of markets) {
  test(`a dinner result joins a private worksheet and reaches the priced trip in ${market.currency}`, async ({ page }) => {
    await page.setViewportSize({ width: 375, height: 667 });
    const privateItem = 'Shopping draft 102';
    const requests = [];
    page.on('request', request => requests.push(request.url(), request.postData() || ''));

    await page.goto(market.list);
    await page.locator('[data-add-line]').click();
    const entry = page.locator('#worksheet tbody tr').last().locator('input[type=text]');
    await entry.nth(0).fill(privateItem);
    await entry.nth(1).fill('3');

    await page.goto(market.home);
    await page.locator('#taco-tab-dinner').click();
    await page.locator('.hp-diners summary').click();
    await page.getByRole('radio', { name: /5/ }).check();
    await expect(page.locator('[data-missing]')).toHaveText('4');
    await page.locator('#taco-tab-shop').click();
    await page.locator('[data-list-link]').click();

    const sheetRows = page.locator('#worksheet tbody tr');
    const groceries = () => sheetRows.evaluateAll(rows => rows.map(row =>
      Array.from(row.querySelectorAll('input[type=text]'), input => input.value)));
    await expect.poll(async () => (await groceries()).some(([name, quantity]) =>
      /^tortillas$/i.test(name) && /^4\b/.test(quantity))).toBe(true);
    await page.reload();
    expect((await groceries()).filter(([name, quantity]) => /^tortillas$/i.test(name) && /^4\b/.test(quantity))).toHaveLength(1);
    expect((await groceries()).some(([name, quantity]) => name === privateItem && quantity === '3')).toBe(true);

    await page.locator('[data-sheet-estimate]').click();
    await expect(page).toHaveURL(url => url.pathname === market.trip);
    const tripItems = page.locator('[data-trip-row] [data-item]');
    const position = await tripItems.evaluateAll((inputs, name) => inputs.findIndex(input => input.value === name), privateItem);
    expect(position).toBeGreaterThanOrEqual(0);
    const costRow = page.locator('[data-trip-row]').nth(position);
    await expect(costRow.locator('[data-qty]')).toHaveValue('3');
    await costRow.locator('[data-price]').fill('1.50');
    await expect(page.locator('[data-subtotal]')).toContainText(/4[.,]50/);

    await page.getByRole('banner').locator('a[hreflang]').click();
    await expect(page.locator('#trip-currency')).toHaveValue(market.currency);
    await expect(page.locator('[data-trip-row]').nth(position).locator('[data-price]')).toHaveValue('1.50');
    expect(decodeURIComponent(page.url())).not.toContain(privateItem);
    expect(requests.some(value => value.includes(privateItem) || value.includes(encodeURIComponent(privateItem)))).toBe(false);
  });
}
