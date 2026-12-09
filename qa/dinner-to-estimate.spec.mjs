import { expect, test } from '@playwright/test';

const markets = [
  { planner: '/meal-planner/', food: 'Cheddar', amount: '3 oz', list: '/grocery-list/', trip: '/tools/grocery-cost-estimator/', currency: 'USD' },
  { planner: '/es/plan-de-comidas/', food: 'Frijoles cocidos y escurridos', amount: '300 g', list: '/es/lista-del-super/', trip: '/es/herramientas/calcular-gasto-del-super/', currency: 'MXN' },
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

    await page.goto(market.planner + '#ingredient-dinners');
    const dinner = page.locator('[data-match-id]').first();
    await expect(dinner.locator('li')).toHaveText([market.food + ' · ' + market.amount]);
    await dinner.locator('[data-shop-match]').click();
    await expect(page).toHaveURL(url => url.pathname === market.list && url.hash === '#worksheet');
    await expect(page.locator('#worksheet')).toHaveAttribute('data-print-values', '');

    const sheetRows = page.locator('#worksheet tbody tr');
    const groceries = () => sheetRows.evaluateAll(rows => rows.map(row =>
      Array.from(row.querySelectorAll('input[type=text]'), input => input.value)));
    await expect.poll(async () => (await groceries()).some(([name, quantity]) =>
      name === market.food && quantity === market.amount)).toBe(true);
    await page.reload();
    await expect(page.locator('#worksheet')).toHaveAttribute('data-print-values', '');
    expect((await groceries()).filter(([name, quantity]) => name === market.food && quantity === market.amount)).toHaveLength(1);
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
