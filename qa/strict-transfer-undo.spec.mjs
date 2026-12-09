import {expect, test} from '@playwright/test';

const markets = [
  {home:'/', week:'/meal-planner/', list:'/grocery-list/', pickup:'/grocery-pickup-shortages/',
    trip:'/tools/grocery-cost-estimator/', code:'USD', food:'Cheddar', dinner:'One dinner', taco:'Taco night',
    shortage:'Pickup shortages', price:'Grocery estimate', unchanged:'No changes', updated:'1 item updated', undoPrior:'Undo the last list change'},
  {home:'/es/', week:'/es/plan-de-comidas/', list:'/es/lista-del-super/', pickup:'/es/compra-del-super-incompleta/',
    trip:'/es/herramientas/calcular-gasto-del-super/', code:'MXN', food:'Frijoles cocidos y escurridos', dinner:'Una cena', taco:'Cena de tacos',
    shortage:'Faltantes del pedido', price:'Estimación del súper', unchanged:'Sin cambios', updated:'1 producto actualizado', undoPrior:'Deshacer el último cambio de la lista'},
];
const receipt = page => page.locator('[data-import-receipt]');
const undo = page => receipt(page).locator('[data-undo-import]');
const rows = page => page.locator('#worksheet > table tbody tr');
const texts = row => row.locator('input[type=text]');

async function transfer(page,m,source) {
  if (source === 'taco') {
    await page.goto(m.home);
    await page.locator('[data-list-link]').click();
  } else if (source === 'pickup') {
    await page.goto(m.pickup);
    await page.locator('[data-pickup-handoff]').click();
  } else {
    await page.goto(m.week + '#ingredient-dinners');
    await page.locator('[data-shop-match]').first().click();
  }
  await expect(page).toHaveURL(url => url.pathname === m.list && url.hash === '#worksheet' && url.search === '');
  await expect(receipt(page)).toBeVisible();
}
async function returnEstimate(page,m) {
  await page.locator('[data-return-review]').click();
  await page.locator('[data-return-save]').click();
  await expect(page).toHaveURL(url => url.pathname === m.list);
}
for (const m of markets) {
  for (const [source,label] of [['pickup',m.shortage],['taco',m.taco]]) {
    test(source + ' handoff undoes its own groceries and keeps subsequent edits in ' + m.code, async ({page}) => {
      await transfer(page,m,'dinner');
      await transfer(page,m,source);
      await expect(receipt(page).locator('p').first()).toContainText(source === 'pickup' ? /6 (wraps|tortillas)/ : /[24] tortillas/);
      await expect(undo(page)).toHaveAccessibleName(new RegExp(label));
      await expect(receipt(page).getByRole('link', {name:/^(Open grocery list|Abrir lista del súper)$/})).toHaveCount(0);
      await expect(rows(page)).toHaveCount(2);
      await page.reload();
      await undo(page).click();
      await expect(rows(page)).toHaveCount(1);
      await expect(texts(rows(page).first()).first()).toHaveValue(m.food);
      await transfer(page,m,source);
      const added = rows(page).last();
      await texts(added).nth(1).fill('For lunch');
      await page.reload();
      await undo(page).click();
      await expect(rows(page)).toHaveCount(2);
      await expect(texts(added).nth(1)).toHaveValue('For lunch');
      await expect(texts(rows(page).first()).first()).toHaveValue(m.food);
    });
  }
  test('a repeated pickup keeps the last meaningful dinner undo in ' + m.code, async ({page}) => {
    await transfer(page,m,'pickup');
    await transfer(page,m,'dinner');
    await transfer(page,m,'pickup');
    await expect(receipt(page).locator('p').first()).toContainText(m.shortage);
    await expect(receipt(page)).toContainText(m.unchanged);
    await expect(undo(page)).toHaveAccessibleName(new RegExp(m.undoPrior));
    await expect(undo(page)).toHaveAccessibleName(new RegExp(m.dinner));
    await undo(page).click();
    await expect(rows(page)).toHaveCount(1);
    await expect(texts(rows(page).first()).nth(1)).toHaveValue('6');
  });
  test('price-only return, retry and undo retain the original dinner and later aisle in ' + m.code, async ({page}) => {
    await transfer(page,m,'dinner');
    const row = rows(page).first();
    const dinnerAmount = await texts(row).nth(1).inputValue();
    await page.locator('[data-sheet-estimate]').click();
    const estimate = page.locator('[data-trip-row]').first();
    await estimate.locator('[data-qty]').fill('1');
    await estimate.locator('[data-price]').fill('3.99');
    await returnEstimate(page,m);
    await expect(undo(page)).toHaveAccessibleName(new RegExp(m.price));
    await expect(receipt(page)).toContainText(m.updated);
    await expect(row.locator('[data-saved-pricing]')).toContainText('3.99');
    await page.locator('[data-sheet-estimate]').click();
    await returnEstimate(page,m);
    await expect(receipt(page)).toContainText(m.unchanged);
    await expect(undo(page)).toHaveAccessibleName(new RegExp(m.undoPrior));
    await texts(row).nth(2).fill('Aisle 12');
    await page.reload();
    await undo(page).click();
    await expect(rows(page)).toHaveCount(1);
    await expect(texts(row).first()).toHaveValue(m.food);
    await expect(texts(row).nth(1)).toHaveValue(dinnerAmount);
    await expect(texts(row).nth(2)).toHaveValue('Aisle 12');
    await expect(row.locator('[data-saved-pricing]')).toHaveCount(0);
  });
}

for (const m of markets) {
  test('returning an untouched estimate keeps the dinner undo in ' + m.code, async ({page}) => {
    await transfer(page,m,'dinner');
    await page.locator('[data-sheet-estimate]').click();
    await returnEstimate(page,m);
    await expect(receipt(page)).toContainText(m.price);
    await expect(receipt(page)).toContainText(m.unchanged);
    await expect(undo(page)).toHaveAccessibleName(new RegExp(m.dinner));
    await undo(page).click();
    await expect(page.locator('[data-sheet-example]')).toBeVisible();
    await expect(page.locator('#worksheet tr[data-recipe-key]')).toHaveCount(0);
  });
}

for (const m of markets) {
  test('undoing a new taco quantity retains an earlier hand-edited row once in ' + m.code, async ({page}) => {
    await page.goto(m.list + '?tortillas=2#worksheet');
    const initial = texts(rows(page).first()).nth(1);
    await initial.fill('6 for Sunday');
    const originalId = await rows(page).first().getAttribute('data-id');
    await page.goto(m.list + '?tortillas=4#worksheet');
    await page.getByRole('dialog').locator('[value=separate]').click();
    await expect(rows(page)).toHaveCount(2);
    await expect(texts(rows(page).last()).nth(1)).toHaveValue('4');
    await initial.fill('8 for Sunday');
    await undo(page).click();
    await expect(rows(page)).toHaveCount(1);
    await expect(rows(page).first()).toHaveAttribute('data-id',originalId);
    await expect(initial).toHaveValue('8 for Sunday');
  });
}
