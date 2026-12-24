import {expect, test} from '@playwright/test';

const draft = page => page.evaluate(() => JSON.parse(localStorage.getItem('roominthecart:worksheet:v1:list')));
const mxList = '/es/lista-del-super/';
const usList = '/grocery-list/';

async function add(page, name, quantity) {
  const form = page.locator('[data-quick-grocery]');
  await form.locator('[name=grocery]').fill(name);
  await form.locator('[name=amount]').fill(quantity);
  await form.locator('[type=submit]').click();
}

async function dinnerReview(page, es, meal) {
  await page.goto((es ? '/es/plan-de-comidas/' : '/meal-planner/') + '#ingredient-dinners');
  await page.locator('[data-personal-ingredients]').click();
  const food = page.locator('.wm-food').last();
  await food.locator('select').selectOption(es ? 'huevo' : 'eggs');
  await food.locator('input').fill('4');
  if (meal === 'spinach-eggs') {
    await page.locator('[data-add-food]').click();
    await food.locator('select').selectOption('tortilla');
    await food.locator('input').fill('4');
  }
  await page.locator('[data-shop-match="' + meal + '"]').click();
  const review = page.locator('[data-import-review]');
  await expect(review).toBeVisible();
  await expect(review.getByRole('checkbox')).not.toBeChecked();
  await expect(review.locator('[data-combine-with]')).toHaveCount(0);
  return review;
}

test('a tomato already picked and one still needed stay intact when shopping for huevos con jitomate', async ({page}) => {
  await page.goto(mxList + '#worksheet');
  await add(page,'Jitomates','2 piezas');
  await add(page,'Leche','1 L');
  await page.locator('[data-list-view=store]').click();
  const tomatoes = page.locator('#store-mode li').first();
  await tomatoes.locator('[data-partial-for]').click();
  await tomatoes.getByRole('spinbutton').fill('1');
  await tomatoes.locator('[type=submit]').click();
  const before = await draft(page);
  const review = await dinnerReview(page,true,'tomato-eggs');
  await expect(review).toContainText('Jitomate por pieza · 1 pza');
  await expect(review.locator('fieldset')).toContainText('Jitomates · 2 piezas · En el carrito 1 pieza · Falta comprar 1 pieza');
  expect(await draft(page)).toEqual(before);
  await review.locator('[data-confirm-import]').click();
  await expect(page).toHaveURL(/lista-del-super\/#worksheet$/);
  const after = await draft(page);
  expect(after.rows).toEqual(before.rows);
  expect(after.lastPick).toEqual(before.lastPick);
});

for (const [name, qty, es, meal, request] of [
  ['Tomatoes', '250 g', true, 'tomato-eggs', ['Jitomate por pieza', '1 pza']],
  ['Espinacas', '1 taza', false, 'spinach-eggs', ['Spinach', '1 cup']],
  ['Spinach', '1 bag', true, 'spinach-eggs', ['Espinacas', '1 taza']],
]) {
  test('review a saved ' + name + ' entry before adding a separate ' + request[0] + ' purchase', async ({page}) => {
    await page.goto((es ? usList : mxList) + '#worksheet');
    await add(page,name,qty);
    const before = await draft(page);
    const review = await dinnerReview(page,es,meal);
    await expect(review.locator('fieldset')).toContainText(name + ' · ' + qty);
    await expect(review.getByRole('checkbox')).toHaveAccessibleName(new RegExp(request.join(' · ')));
    await review.getByRole('checkbox').check();
    await review.locator('[data-confirm-import]').click();
    await expect(page).toHaveURL(url => url.pathname === (es ? mxList : usList));
    const after = await draft(page);
    expect(after.rows).toHaveLength(2);
    expect(after.rows[0]).toEqual(before.rows[0]);
    expect(after.rows[1].values.slice(0,2)).toEqual(request);
    await page.locator('[data-import-receipt] [data-undo-import]').click();
    expect((await draft(page)).rows).toEqual(before.rows);
  });
}
