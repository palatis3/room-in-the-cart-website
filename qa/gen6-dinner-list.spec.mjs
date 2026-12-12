import {expect, test} from '@playwright/test';

const markets = [
  {locale:'en-US', planner:'/meal-planner/', list:'/grocery-list/', meal:'quesadillas',
    name:'Cheddar', amount:'3 oz', aisle:'Dairy & eggs', title:'Skillet black bean quesadillas',
    food:'cheddar', stocked:'3', knownAisles:['Canned food', 'Produce', 'Frozen', 'Bakery']},
  {locale:'es-MX', planner:'/es/plan-de-comidas/', list:'/es/lista-del-super/', meal:'enfrijoladas',
    name:'Frijoles cocidos y escurridos', amount:'300 g', aisle:'Abarrotes', title:'Enfrijoladas con queso fresco',
    food:'frijol', stocked:'300', knownAisles:['Tortillería', 'Frutas y verduras', 'Carnicería', 'Lácteos']},
];

test.use({viewport:{width:390,height:844}});

for (const m of markets) {
  test('shop just the previewed dinner gap and retain editable aisles in ' + m.locale, async ({page}) => {
    const finder = page.locator('#ingredient-dinners');
    const match = finder.locator('[data-match-id="' + m.meal + '"]');
    await page.goto(m.planner + '#ingredient-dinners');
    const originalWeek = await page.locator('[data-night] summary strong').allTextContents();
    await expect(match.locator('li')).toHaveText([m.name + ' · ' + m.amount]);
    await expect(match.locator('[data-use-match]')).toBeVisible();
    await match.locator('[data-shop-match]').click();
    await expect(page).toHaveURL(url => url.pathname === m.list && url.hash === '#worksheet');
    const row = page.locator('#worksheet tbody tr');
    await expect(row).toHaveCount(1);
    const fields = row.locator('input[type=text]');
    await expect(fields.nth(0)).toHaveValue(m.name);
    await expect(fields.nth(1)).toHaveValue(m.amount);
    await expect(fields.nth(2)).toHaveValue(m.aisle);
    await page.locator('[data-list-view="store"]').click();
    await expect(page.getByRole('heading', {name:m.aisle, exact:true})).toBeVisible();
    await expect(page.locator('[data-store-groups]')).toContainText(m.title);
    await page.locator('[data-list-view="edit"]').click();
    await fields.nth(2).fill('A12');
    await page.goto(m.planner + '#ingredient-dinners');
    await expect(page.locator('[data-night] summary strong')).toHaveText(originalWeek);
    await match.locator('[data-shop-match]').click();
    await expect(fields.nth(2)).toHaveValue('A12');
    await expect(row).toHaveCount(1);
  });

  test('remove a previously imported shortage after counting it at home in ' + m.locale, async ({page}) => {
    await page.goto(m.planner + '#ingredient-dinners');
    const finder = page.locator('#ingredient-dinners');
    const match = finder.locator('[data-match-id="' + m.meal + '"]');
    await match.locator('[data-shop-match]').click();
    await expect(page.locator('#worksheet tbody tr')).toHaveCount(1);
    await page.goto(m.planner + '#ingredient-dinners');
    await finder.locator('[data-add-food]').click();
    const added = finder.locator('.wm-food').last();
    await added.locator('select').selectOption(m.food);
    await added.locator('input').fill(m.stocked);
    await expect(match.locator('li')).toHaveCount(0);
    await match.locator('[data-shop-match]').click();
    await expect(page).toHaveURL(url => url.pathname === m.list);
    await expect(page.locator('#worksheet tbody tr[data-recipe-key]')).toHaveCount(0);
  });

  test('covered dinner has no purchase; weekly menu groceries get local aisles in ' + m.locale, async ({page}) => {
    await page.goto(m.planner + '#ingredient-dinners');
    const finder = page.locator('#ingredient-dinners');
    await finder.locator('[data-add-food]').click();
    const extra = finder.locator('.wm-food').last();
    await extra.locator('select').selectOption(m.food);
    await extra.locator('input').fill(m.stocked);
    const match = finder.locator('[data-match-id="' + m.meal + '"]');
    await expect(match.locator('li')).toHaveCount(0);
    await expect(match.locator('[data-shop-match]')).toHaveCount(0);
    await expect(match.locator('[data-use-match]')).toBeVisible();
    await page.locator('[data-weekly-shop]').click();
    await expect(page).toHaveURL(url => url.pathname === m.list);
    await page.locator('[data-list-view="store"]').click();
    for (const aisle of m.knownAisles) {
      await expect(page.getByRole('heading', {name:aisle,exact:true})).toBeVisible();
    }
    await expect(page.getByRole('heading', {name:/^(Other groceries|Otros productos)$/})).toHaveCount(0);
  });
}

for (const m of markets) {
  const es = m.locale === 'es-MX';
  for (const amount of [2, 3]) {
    test('reopen directions on the list and in Store mode without changing picks · ' + amount + ' ' + m.locale, async ({page}) => {
      await page.setViewportSize({width:320, height:670});
      await page.goto(m.planner + '#ingredient-dinners');
      const dish = page.locator('[data-match-id="' + m.meal + '"]');
      if (amount !== 2) await page.locator('#wm-match-servings').selectOption(String(amount));
      const source = page.locator('.wm-cook');
      await expect(source).toHaveAttribute('data-servings', String(amount));
      const batch = es ? (3 * amount) + ' tortillas' : (4 * amount) + '–' + (6 * amount) + ' minutes';
      const guide = source.locator('[data-batch-guide]');
      await expect(guide).toContainText(batch);
      if (!es) await expect(guide).toContainText('Add time for prep');
      const planningNote = await guide.textContent();
      const ingredients = await source.locator('ul li').allTextContents();
      const steps = await source.locator('ol li').allTextContents();
      expect(steps).toHaveLength(3);
      await dish.locator('[data-shop-match]').click();
      await expect(page).toHaveURL(url => url.pathname === m.list);
      const detail = page.locator('#worksheet [data-saved-dinner] details');
      await expect(detail).toHaveCount(1);
      await expect(detail.locator('summary')).toContainText(String(amount) + (es ? ' porciones' : ' servings'));
      const picks = page.locator('[data-store-id]');
      await page.locator('[data-list-view=store]').click();
      const boxes = await picks.count();
      expect(boxes).toBeGreaterThan(0);
      for (const box of await picks.all()) await box.check();
      await detail.locator('summary').click();
      await expect(detail.locator('ol li')).toHaveText(steps);
      await expect(detail.locator('ul li')).toHaveText(ingredients);
      await expect(detail.locator('[data-batch-guide]')).toHaveText(planningNote);
      await expect(page.locator('[data-store-id]:checked')).toHaveCount(boxes);
      await page.reload();
      await detail.locator('summary').click();
      await expect(detail.locator('ol li')).toHaveText(steps);
      await expect(detail.locator('ul li')).toHaveText(ingredients);
      await expect(detail.locator('[data-batch-guide]')).toHaveText(planningNote);
      await expect(page.locator('#worksheet > table tbody tr')).toHaveCount(boxes);
      expect(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth)).toBeLessThanOrEqual(1);
      await page.goto(m.planner + '#ingredient-dinners');
      await expect(dish.locator('[data-match-shortage]')).toHaveText(es ? 'Antes de comprar' : 'Before shopping');
      await page.goto(m.list);
      await expect(page.locator('#worksheet > table tbody tr')).toHaveCount(boxes);
      await page.locator('[data-list-view=store]').click();
      await expect(page.locator('[data-store-id]:checked')).toHaveCount(boxes);
    });
  }
}
