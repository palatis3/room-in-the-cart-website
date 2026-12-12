import {test, expect} from '@playwright/test';

const recipes = [
  {source:'/iphone/recipe-organizer/', tool:'/tools/recipe-scaler/', title:'Sunday lentil soup',
    lentils:'Dry lentils', broth:'Broth', salt:'Salt', unit:'cups'},
  {source:'/es/iphone/organizador-de-recetas/', tool:'/es/herramientas/calculadora-de-porciones/',
    title:'Sopa de lentejas del domingo', lentils:'Lentejas secas', broth:'Caldo', salt:'Sal', unit:'tazas'},
];

for (const [n, market] of recipes.entries()) {
  const other = recipes[1-n];
  test('Elena’s soup scales separately and keeps edits across languages · ' + market.tool, async ({page}) => {
    await page.setViewportSize({width:360,height:780});
    const name = page.locator('#rs-recipeName');
    const dinner = page.locator('#rs-dinner');
    await page.goto(market.tool);
    await name.fill('Guiso de casa');
    await dinner.fill('8');
    await page.goto(market.source);
    await page.locator('#soup-example a').click();
    await expect(page).toHaveURL(url => url.pathname === market.tool &&
      url.searchParams.get('recipe') === 'lentil-soup' && url.hash === '#soup-servings');
    await expect(name).toHaveValue(market.title);
    await expect(page.locator('[data-soup-info]')).toBeVisible();
    await expect(page.locator('[data-yield-heading]')).toBeInViewport();
    await expect(page.locator('#rs-original')).toHaveValue('4');
    await expect(dinner).toHaveValue('4');
    await expect(page.locator('#rs-lunch')).toHaveValue('0');
    const row = page.locator('[data-ingredients] fieldset');
    const result = page.locator('[data-results] li');
    await expect(row).toHaveCount(3);
    for (const [i, ingredient] of [market.lentils, market.broth, market.salt].entries()) {
      await expect(row.nth(i).locator('[name=name]')).toHaveValue(ingredient);
    }
    await expect(row.nth(2).locator('[name=taste]')).toBeChecked();
    await expect(row.first().locator('[name=have]')).toHaveValue('');
    await page.locator('[data-six]').click();
    await expect(dinner).toHaveValue('6');
    await expect(result.first()).toContainText('1½ ' + market.unit);
    await expect(result.nth(1)).toContainText('6 ' + market.unit);
    await row.first().locator('[name=have]').fill('1');
    await row.first().locator('[name=have]').blur();
    await page.reload();
    await expect(name).toHaveValue(market.title);
    await expect(dinner).toHaveValue('6');
    await expect(row.first().locator('[name=have]')).toHaveValue('1');
    await page.locator('.switch-lang').click();
    await expect(page).toHaveURL(url => url.pathname === other.tool && url.searchParams.get('recipe') === 'lentil-soup');
    await expect(name).toHaveValue(other.title);
    await expect(row.first().locator('[name=name]')).toHaveValue(other.lentils);
    await expect(row.first().locator('[name=have]')).toHaveValue('1');
    await expect(result.nth(1)).toContainText('6 ' + other.unit);
    page.once('dialog', dialog => dialog.accept());
    await page.locator('[data-reset]').click();
    await expect(name).toHaveValue(other.title);
    await expect(dinner).toHaveValue('4');
    await page.goto(market.tool + '?recipe=tomato-eggs#card-servings');
    await expect(page.locator('#rs-original')).toHaveValue('2');
    await page.goto(market.tool);
    await expect(name).toHaveValue('Guiso de casa');
    await expect(dinner).toHaveValue('8');
  });

  test('the soup guide still shows the amounts if the serving tool cannot load · ' + market.tool, async ({page}) => {
    await page.route('**/recipe-scaler.mjs', route => route.abort());
    await page.goto(market.source);
    await page.locator('#soup-example a').click();
    const example = page.locator('.rs-soup-fallback');
    await expect(example).toBeInViewport();
    await expect(example.locator('h2')).toHaveText(market.title);
    await expect(example).toContainText('1½ ' + market.unit);
    await expect(example).toContainText('6 ' + market.unit);
    await expect(page.locator('.rs-layout')).toBeHidden();
    await expect(page.locator('.rs-card-fallback')).toBeHidden();
    await expect(page.locator('.rs-next a:visible').first()).toHaveAttribute('href',market.source + '#soup-example');
    await example.locator('a').click();
    await expect(page.locator('#soup-example')).toBeInViewport();
  });
}
