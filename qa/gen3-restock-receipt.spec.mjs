import { expect, test } from '@playwright/test';

const markets = [
  { locale:'en-US', restock:'/tools/pantry-restock-checklist/', list:'/grocery-list/',
    receipt:'/receipt-to-pantry/', pickup:'/grocery-pickup-shortages/',
    food:'/iphone/food-inventory/', shopping:'/iphone/grocery-shopping/', cans:'cans' },
  { locale:'es-MX', restock:'/es/herramientas/que-falta-en-la-despensa/', list:'/es/lista-del-super/',
    receipt:'/es/del-ticket-a-la-despensa/', pickup:'/es/compra-del-super-incompleta/',
    food:'/es/iphone/inventario-de-alimentos/', shopping:'/es/iphone/compras-del-super/', cans:'latas' },
];

test.use({viewport:{width:360, height:780}});

for (const market of markets) {
  test('shelf shortages update their own rows and keep shopper edits in ' + market.locale, async ({page}) => {
    const worksheet = page.locator('#worksheet');
    await page.goto(market.list);
    await worksheet.locator('[data-add-line]').click();
    const personal = worksheet.locator('tbody tr').last().locator('input[type=text]').first();
    await personal.fill('Nopales');
    async function send(minimum) {
      await page.goto(market.restock);
      if (minimum) await page.locator('#restock-1-minimum').fill(minimum);
      await page.locator('[data-restock-add]').click();
      await expect(page).toHaveURL(url => url.pathname === market.list && url.hash === '#worksheet');
    }
    await send('6');
    const sourceRows = worksheet.locator('tbody tr[data-recipe-key^="restock:"]');
    const beans = sourceRows.first().locator('input[type=text]');
    const incomingName = await beans.nth(0).inputValue();
    await expect(sourceRows).toHaveCount(2);
    await expect(beans.nth(1)).toHaveValue('3');
    await send('7');
    await expect(sourceRows).toHaveCount(2);
    await expect(beans.nth(1)).toHaveValue('4');
    await beans.nth(1).fill('7');
    await send('8');
    await expect(beans.nth(0)).toHaveValue(incomingName);
    await expect(beans.nth(1)).toHaveValue('7');
    await expect(sourceRows.first()).toHaveAttribute('data-recipe-quantity','5');
    await send();
    await expect(sourceRows).toHaveCount(2);
    expect(await worksheet.locator('tbody input[type=text]').evaluateAll(nodes => nodes.some(n => n.value === 'Nopales'))).toBe(true);
    await worksheet.locator('[data-list-view="store"]').click();
    await expect(worksheet.locator('[data-store-groups]')).toContainText(market.locale === 'es-MX' ? 'De tu cuenta de la despensa' : 'From your pantry count');
  });

  test('invalid counts stay editable, and covered shortages disappear on resend in ' + market.locale, async ({page}) => {
    await page.goto(market.restock);
    await page.locator('#restock-1-held').fill('10');
    await page.locator('[data-restock-add]').click();
    await expect(page.locator('#restock-1-held')).toBeFocused();
    await expect(page.locator('[data-restock-feedback]')).toContainText(/\S/);
    await page.locator('#restock-1-held').fill('1');
    await page.locator('[data-restock-add]').click();
    await expect(page.locator('#worksheet tbody tr')).toHaveCount(2);
    await page.goto(market.restock);
    await page.locator('#restock-1-incoming').fill('4');
    await page.locator('[data-restock-add]').click();
    await expect(page.locator('#worksheet tbody tr')).toHaveCount(1);
    await expect(page.locator('#worksheet tbody tr input[type=text]').first()).toHaveValue(/Milk|Leche/);
  });

  test('receipt sorting, missing delivery and dinner counts in ' + market.locale, async ({page}) => {
    await page.goto(market.receipt);
    await page.locator('#receipt-cans').selectOption('2');
    await expect(page.locator('[data-receipt-stored]')).toHaveText('2 ' + market.cans);
    await expect(page.locator('#example tbody tr').first().locator('th')).toContainText('2');
    await page.locator('#receipt-missing-delivery summary').click();
    await page.locator('#receipt-missing-delivery a').click();
    await expect(page).toHaveURL(url => url.pathname === market.pickup && url.hash === '#meal-count');
    await page.locator('[data-pickup-handoff]').click();
    await expect(page.locator('#worksheet tbody tr')).toHaveCount(1);
    await page.goto(market.pickup);
    await page.locator('[data-pickup-handoff]').click();
    await expect(page.locator('#worksheet tbody tr')).toHaveCount(1);
    await expect(page.locator('#worksheet tbody tr input[type=text]').nth(1)).toHaveValue('6');
    await page.goto(market.food);
    await expect(page.locator('[data-food-free]')).toHaveText('6');
    await page.locator('[data-food-use]').click();
    await expect(page.locator('[data-food-free]')).toHaveText('4');
    await expect(page.locator('[data-food-total]')).toHaveText('6');
    await page.goto(market.shopping);
    await page.locator('#shopping-cans').selectOption('1');
    await expect(page.locator('[data-shop-next]')).toContainText('2 ' + market.cans);
  });
}
