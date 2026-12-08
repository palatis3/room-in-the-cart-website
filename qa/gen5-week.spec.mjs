import {test, expect} from '@playwright/test';

const markets = [
  {locale:'en-US', path:'/meal-planner/', list:'/grocery-list/', titles:['sheet-pan','quesadillas','rice-bowls'], food:'lb|boneless chicken thighs', off:'No dinner planned', personal:'My weekly menu', blank:'Start a blank week'},
  {locale:'es-MX', path:'/es/plan-de-comidas/', list:'/es/lista-del-super/', titles:['tinga','enfrijoladas','sopa'], food:'g|pechuga de pollo sin hueso', off:'Sin cena planeada', personal:'Mi menú semanal', blank:'Empezar una semana en blanco'},
];

if (process.env.WEEK_TEST_ORIGIN) test.use({baseURL:process.env.WEEK_TEST_ORIGIN});

for (const market of markets) {
  test('schedules three dinners from a blank week and keeps independent drafts in ' + market.locale, async ({page}) => {
    await page.goto(market.list + '#worksheet');
    await page.locator('[data-blank-sheet]').click();
    await page.locator('#worksheet tbody tr').first().locator('input[type=text]').first().fill('My tea');
    await page.goto(market.path + '#weekly-menu');
    const night = i => page.locator('[data-night="' + i + '"]');
    await night(6).locator('summary').click();
    await night(6).locator('[name=title]').fill('Unfinished example dinner');
    await page.getByRole('button', {name:market.blank, exact:true}).press('Enter');
    await expect(page.locator('#wm-plan-title')).toBeFocused();
    await expect(page.locator('#wm-plan-title')).toHaveText(market.personal);
    await expect(page.locator('.wm-dish strong').filter({hasText:market.off})).toHaveCount(7);
    await expect(page.locator('[data-grocery]')).toHaveCount(0);
    await expect(page.locator('.wm-food')).toHaveCount(0);
    await expect(page.locator('[data-match-id]')).toHaveCount(0);
    await page.locator('#wm-household').selectOption('3');
    for (const [i, recipe] of market.titles.entries()) {
      await night(i).locator('summary').click();
      await night(i).locator('[data-switch-night]').selectOption(recipe);
    }
    await expect(page.locator('.wm-dish strong').filter({hasText:market.off})).toHaveCount(4);
    const grocery = page.locator('[data-grocery="' + market.food + '"]');
    await grocery.locator('summary').click();
    await expect(grocery.locator('[name=price]')).toHaveValue('');
    await expect(grocery.locator('[name=stock]')).toHaveValue('0');
    await expect(grocery.locator('[name=reserved]')).toHaveValue('0');
    await expect(page.locator('[data-subtotal] small')).toContainText(/unpriced|sin precio/);
    await grocery.locator('[name=price]').fill('4.50');
    await grocery.locator('[name=stock]').fill('1');
    await grocery.locator('[name=reserved]').fill('0.5');
    await grocery.locator('button[type=submit]').click();
    if (!(await grocery.locator('details').evaluate(el => el.open))) await grocery.locator('summary').click();
    await grocery.locator('[name=extra]').fill('2');
    await grocery.locator('[data-picked]').check();
    await night(0).locator('[name=title]').fill('Personal dinner draft');
    await page.locator('[data-open-week=example]').click();
    await expect(night(6).locator('[name=title]')).toHaveValue('Unfinished example dinner');
    await page.reload();
    await page.locator('[data-open-week=personal]').click();
    await page.reload();
    await expect(page.locator('#wm-plan-title')).toHaveText(market.personal);
    await expect(night(0).locator('[name=title]')).toHaveValue('Personal dinner draft');
    await expect(grocery.locator('[name=price]')).toHaveValue('4.5');
    await expect(grocery.locator('[name=stock]')).toHaveValue('1');
    await expect(grocery.locator('[name=reserved]')).toHaveValue('0.5');
    await expect(grocery.locator('[name=extra]')).toHaveValue('2');
    await expect(grocery.locator('[data-picked]')).toBeChecked();
    await page.locator('[data-undo-night]').click();
    await expect(night(2).locator('summary')).toContainText(market.off);
    await page.locator('[data-weekly-shop]').click();
    await expect(page).toHaveURL(new RegExp(market.list + '#worksheet$'));
    await expect(page.locator('#worksheet .fg-print-value').getByText('My tea', {exact:true})).toBeAttached();
  });

  test('opens a preexisting personal week first and restores its pending edits in ' + market.locale, async ({page}) => {
    await page.goto(market.path);
    await page.evaluate(async locale => {
      const {initialState} = await import(document.querySelector('script[src$="/weekly-menu.js"]').src);
      const legacy = initialState(locale);
      legacy.nights[2].title = 'Legacy Thursday dinner';
      localStorage.setItem('roominthecart:weekly-menu:v1:' + locale, JSON.stringify(legacy));
    }, market.locale);
    await page.reload();
    const draft = page.locator('[data-night="2"]');
    await expect(draft.locator('summary')).toContainText('Legacy Thursday dinner');
    await draft.locator('summary').click();
    await draft.locator('[name=title]').fill('Earlier unfinished dinner');
    await page.locator('[data-open-week=personal]').click();
    await page.locator('[data-open-week=example]').click();
    await expect(draft.locator('summary')).not.toContainText('Legacy Thursday dinner');
    await page.locator('[data-open-week=legacy]').click();
    await expect(draft.locator('[name=title]')).toHaveValue('Earlier unfinished dinner');
    await page.reload();
    await expect(draft.locator('[name=title]')).toHaveValue('Earlier unfinished dinner');
  });
}

test('keeps language choices separate and leaving an older tab preserves a newer draft', async ({page, context}) => {
  const [en, mx] = markets;
  await page.goto(en.path);
  await page.locator('[data-open-week=personal]').click();
  const second = await context.newPage();
  await second.goto(new URL(en.path, page.url()).href);
  const monday = second.locator('[data-night="0"]');
  await monday.locator('summary').click();
  await monday.locator('[data-switch-night]').selectOption(en.titles[0]);
  await monday.locator('[name=title]').fill('Newer draft');
  await page.locator('[data-open-week=example]').click();
  await page.locator('[data-open-week=personal]').click();
  await expect(page.locator('[data-night="0"] [name=title]')).toHaveValue('Newer draft');
  await page.goto(mx.path);
  await expect(page.getByRole('button', {name:mx.blank})).toBeVisible();
  await page.goto(en.path);
  await expect(page.locator('#wm-plan-title')).toHaveText(en.personal);
  await expect(page.locator('[data-night="0"] [name=title]')).toHaveValue('Newer draft');
});
