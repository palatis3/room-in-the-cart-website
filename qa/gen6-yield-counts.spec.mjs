import {expect, test} from '@playwright/test';

const markets = [
  {
    planner:'/meal-planner/', pantry:'/pantry-inventory/', recipe:'quesadillas', anchor:'black-bean-quesadillas',
    yield3:'Serves 3', yield2:'Serves 2', tortilla:'Flour tortillas', itemKey:'each|flour tortillas',
    foods:[['tortilla','8'],['eggs','3'],['beans','1']], egg:'Eggs', eggId:'eggs', held:'3 for tomorrow',
    ingredients:['Black beans (15 oz can) · 1.5 cans','Flour tortillas · 6 each','Cheddar · 4.5 oz'],
    shortage:'Flour tortillas · 1 each', preservedFood:'beans', preservedAmount:'1',
  },
  {
    planner:'/es/plan-de-comidas/', pantry:'/es/inventario-de-despensa/', recipe:'enfrijoladas', anchor:'enfrijoladas',
    yield3:'Para 3 personas', yield2:'Para 2 personas', tortilla:'Tortillas de maíz', itemKey:'each|tortillas de maíz',
    foods:[['tortilla','8'],['huevo','3'],['frijol','150']], egg:'Huevos', eggId:'huevo', held:'3 para mañana',
    ingredients:['Tortillas de maíz · 9 pzas','Frijoles cocidos y escurridos · 450 g','Queso fresco · 90 g','Cebolla · 60 g'],
    shortage:'Tortillas de maíz · 4 pzas', preservedFood:'frijol', preservedAmount:'150',
  },
];

async function planTuesday(page, market) {
  await page.goto(market.planner);
  await page.locator('[data-open-week=personal]').click();
  await page.locator('#wm-household').selectOption('3');
  await page.selectOption('[name=matchDay]', '1');
  for (const [food, amount] of market.foods) {
    await page.locator('[data-add-food]').click();
    const row = page.locator('.wm-food').last();
    await row.locator('select').selectOption(food);
    await row.locator('input').fill(amount);
  }
}

function amountFor(page, id) {
  return page.locator('.wm-food').filter({has:page.locator('option[value="' + id + '"]:checked')}).locator('input');
}

for (const market of markets) {
  test('cooking instructions follow the selected dinner yield on ' + market.planner, async ({page}) => {
    const cook = page.locator('.wm-cook');
    await page.goto(market.planner + '#' + market.anchor);
    await expect(cook.locator('p').first()).toHaveText(market.yield2);
    await planTuesday(page, market);
    await page.locator('[data-use-match="' + market.recipe + '"]').click();
    await page.locator('#wm-household').selectOption('2');
    const monday = page.locator('[data-night="0"]');
    await monday.locator('summary').click();
    await monday.locator('[data-switch-night]').selectOption('custom');
    const tuesday = page.locator('[data-night="1"]');
    const base = tuesday.locator('[name=amount]');
    const original = await base.evaluateAll(fields => fields.map(f => f.value));
    await tuesday.locator('[name=servings]').selectOption('3');
    await expect(tuesday.locator('[data-for-table]')).toHaveText(market.ingredients.map(line =>
      (market.planner.startsWith('/es/') ? 'Para 3 porciones · ' : 'For 3 servings · ') + line.split(' · ')[1]));
    expect(await base.evaluateAll(fields => fields.map(f => f.value))).toEqual(original);
    await tuesday.locator('[data-save-night]').click();
    await expect(page.locator('#wm-household')).toHaveValue('0');
    await page.locator('[data-match-id="' + market.recipe + '"] a[href="#' + market.anchor + '"]').click();
    await expect(cook.locator('p').first()).toHaveText(market.yield3);
    await expect(cook.locator('ul li')).toHaveText(market.ingredients);
    await page.reload();
    await expect(cook.locator('ul li')).toHaveText(market.ingredients);
    await page.emulateMedia({media:'print'});
    await expect(cook).toBeVisible();
    await expect(cook.locator('p').first()).toHaveText(market.yield3);
  });

  test('reviewing and applying a new pantry count on ' + market.planner, async ({page}) => {
    await planTuesday(page, market);
    const friday = page.locator('[data-night="4"]');
    await friday.locator('summary').click();
    await friday.locator('[data-switch-night]').selectOption('custom');
    await friday.locator('[name=title]').fill('Cooking with Ana');
    await page.goto(market.pantry);
    const rows = page.locator('#worksheet tbody tr');
    const tortillas = rows.first().getByRole('textbox');
    await tortillas.nth(0).fill(market.tortilla);
    await tortillas.nth(1).fill('8');
    await tortillas.nth(3).fill(market.held);
    const eggs = rows.nth(3).getByRole('textbox');
    await eggs.nth(0).fill(market.egg);
    await eggs.nth(1).fill('4');
    await page.locator('.fg-pantry-dinner').click();
    await expect(amountFor(page, 'tortilla')).toHaveValue('8');
    await expect(amountFor(page, market.eggId)).toHaveValue('3');
    await expect(page.locator('[data-count-differences]')).toContainText(market.tortilla);
    await page.locator('[data-keep-counts]').click();
    await page.reload();
    await expect(page.locator('[data-keep-counts]')).toBeHidden();
    await expect(amountFor(page, 'tortilla')).toHaveValue('8');
    await page.locator('[data-use-counts]').click();
    await expect(page.locator('[data-count-review]')).toBeHidden();
    await expect(amountFor(page, 'tortilla')).toHaveValue('5');
    await expect(amountFor(page, market.eggId)).toHaveValue('4');
    await expect(amountFor(page, market.preservedFood)).toHaveValue(market.preservedAmount);
    await expect(page.locator('[data-match-id="' + market.recipe + '"]')).toContainText(market.shortage);
    await page.reload();
    await expect(amountFor(page, 'tortilla')).toHaveValue('5');
    await page.locator('[data-use-match="' + market.recipe + '"]').click();
    const item = page.locator('[data-grocery="' + market.itemKey + '"]');
    await expect(item.locator('[name=stock]')).toHaveValue('8');
    await expect(item.locator('[name=reserved]')).toHaveValue('3');
    await expect(page.locator('[name=matchDay]')).toHaveValue('1');
    await expect(friday.locator('[name=title]')).toHaveValue('Cooking with Ana');
  });
}
