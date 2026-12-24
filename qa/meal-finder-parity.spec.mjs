import {expect, test} from '@playwright/test';

test.use({viewport:{width:375, height:667}});
const places = [
  {path:'/meal-planner/', egg:'eggs', greens:'spinach', tomato:'freshTomato', card:'/recipes/#recipe-card',
    title:'Spinach and egg wraps', cup:'1 cup', ready:'You have enough for this dinner.', missing:'Spinach · 1 cup'},
  {path:'/es/plan-de-comidas/', egg:'huevo', greens:'espinaca', tomato:'jitomatePieza', card:'/es/recetas/#recipe-card',
    title:'Tacos de huevo con espinacas', cup:'1 taza', ready:'Te alcanza para esta cena.', missing:'Espinacas · 1 taza'},
];

async function addFood(page, id, value) {
  const rows = page.locator('.wm-food');
  if (await rows.last().locator('input').inputValue()) await page.locator('[data-add-food]').click();
  await rows.last().locator('select').selectOption(id);
  await rows.last().locator('input').fill(String(value));
}

for (const place of places) {
  test('tonight’s spinach dinner is ready without a purchase, and previews leave the week alone · ' + place.path, async ({page}) => {
    await page.clock.setFixedTime(new Date('2026-12-23T12:00:00'));
    await page.goto(place.path + '#ingredient-dinners');
    await page.locator('[data-personal-ingredients]').click();
    const day = page.locator('[name=matchDay]');
    await expect(day).toHaveValue('2');
    const weekly = page.locator('[data-plan-subtotal]');
    const before = await weekly.innerText();
    const nights = page.locator('[data-night] summary');
    const dinners = await nights.allTextContents();
    await addFood(page,place.egg,6);
    await addFood(page,'tortilla',4);
    await addFood(page,place.greens,1);
    await page.locator('[data-jump-matches]').click();
    const meal = page.locator('[data-match-id]').first();
    await expect(meal.locator('h3')).toHaveText(place.title);
    await expect(meal.locator('[data-match-shortage]')).toHaveText(place.ready);
    await expect(meal.locator('[data-shop-match]')).toHaveCount(0);
    await expect(meal.locator('dd').last()).toHaveText(place.cup);
    await expect(meal.locator('dd').last()).toBeVisible();
    await day.selectOption('4');
    await page.locator('#wm-match-servings').selectOption('4');
    await page.reload();
    await expect(day).toHaveValue('4');
    await expect(meal.locator('li').last()).toHaveText(place.missing);
    await expect(meal.getByRole('button').first()).toHaveAttribute('data-shop-match','spinach-eggs');
    await expect(weekly).toHaveText(before, {useInnerText:true});
    expect(await nights.allTextContents()).toEqual(dinners);
    await meal.locator('[data-use-match]').click();
    await expect(nights.nth(4)).toContainText(place.title);
    await expect(nights.nth(4).locator('small')).toContainText('4');
    await page.locator('[data-undo-night]').click();
    expect(await nights.allTextContents()).toEqual(dinners);
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(375);
  });

  test('four eggs and one tomato lead to the local recipe for two · ' + place.path, async ({page}) => {
    await page.goto(place.path + '#ingredient-dinners');
    await page.locator('[name=matchDay]').selectOption('5');
    await page.locator('[data-personal-ingredients]').click();
    await expect(page.locator('[name=matchDay]')).toHaveValue('5');
    await addFood(page,place.egg,4);
    await addFood(page,place.tomato,1);
    const meal = page.locator('[data-match-id]').first();
    await expect(meal).toHaveAttribute('data-match-id','tomato-eggs');
    await expect(meal.locator('[data-match-shortage]')).toHaveText(place.ready);
    await meal.getByRole('link').click();
    await expect(page).toHaveURL(url => url.pathname + url.hash === place.card);
    await expect(page.locator('#recipe-card')).toBeInViewport();
  });

  test('shop only the missing half cup of spinach in the produce aisle · ' + place.path, async ({page}) => {
    const es = place.egg === 'huevo';
    await page.goto(place.path + '#ingredient-dinners');
    await page.locator('[data-personal-ingredients]').click();
    await addFood(page,place.egg,4);
    await addFood(page,'tortilla',4);
    await addFood(page,place.greens,0.5);
    await page.locator('[data-shop-match="spinach-eggs"]').click();
    const row = page.locator('#worksheet > table > tbody > tr');
    await expect(row).toHaveCount(1);
    const grocery = row.locator('input[type=text]');
    await expect(grocery.nth(0)).toHaveValue(es ? 'Espinacas' : 'Spinach');
    await expect(grocery.nth(1)).toHaveValue(es ? '0.5 taza' : '0.5 cup');
    await expect(grocery.nth(2)).toHaveValue(es ? 'Frutas y verduras' : 'Produce');
  });
}

test('cheddar opens up a second no-shopping dinner with eggs and tortillas', async ({page}) => {
  await page.goto('/meal-planner/');
  await page.locator('[data-personal-ingredients]').click();
  await addFood(page,'eggs',6);
  await addFood(page,'tortilla',4);
  await addFood(page,'spinach',1);
  await addFood(page,'cheddar',2);
  await expect(page.locator('[data-match-id] h3')).toHaveText(['Spinach and egg wraps', 'Scrambled egg quesadillas']);
  await expect(page.locator('[data-shop-match]')).toHaveCount(0);
});

test('a tomato weighed in grams is distinct from a tomato counted by piece', async ({page}) => {
  await page.goto('/es/plan-de-comidas/');
  await page.locator('[data-personal-ingredients]').click();
  await addFood(page,'huevo',4);
  await addFood(page,'jitomate',1);
  const tomato = page.locator('.wm-food').last();
  await expect(tomato.locator('.wm-food-value')).toHaveText('Jitomate en gramos');
  await expect(tomato.locator('option[value="jitomate"] + option')).toHaveText('Jitomate por pieza');
  await expect(page.locator('[data-match-id="tomato-eggs"] li')).toHaveText('Jitomate por pieza · 1 pza');
  await page.locator('[data-shop-match="tomato-eggs"]').click();
  const fields = page.locator('#worksheet > table > tbody > tr input[type=text]');
  await expect(fields.nth(0)).toHaveValue('Jitomate por pieza');
  await expect(fields.nth(1)).toHaveValue('1 pza');
  await expect(fields.nth(2)).toHaveValue('Frutas y verduras');
});

test('a blank week prices a quarter kilo of chicken from its price per kilo', async ({page}) => {
  await page.goto('/es/plan-de-comidas/');
  await page.locator('[data-open-week=personal]').click();
  const monday = page.locator('[data-night="0"]');
  await monday.locator('summary').click();
  await monday.locator('[data-switch-night]').selectOption('tinga');
  const row = page.locator('[data-grocery="g|pechuga de pollo sin hueso"]');
  await row.locator('summary').click();
  await expect(row.locator('[name=basis]')).toHaveValue('1000');
  await row.locator('[name=price]').fill('130');
  await row.locator('button[type=submit]').click();
  await expect(row.locator('summary small')).toHaveText('MXN 32.50');
});
