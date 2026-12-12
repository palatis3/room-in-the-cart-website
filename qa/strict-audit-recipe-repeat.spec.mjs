import {expect, test} from '@playwright/test';

for (const m of [
  {recipe:'/recipes/', scaler:'/tools/recipe-scaler/', once:'1 tomato', twice:'4 eggs and 2 tomatoes', eggs:'8 eggs'},
  {recipe:'/es/recetas/', scaler:'/es/herramientas/calculadora-de-porciones/', once:'1 jitomate', twice:'4 huevos y 2 jitomates', eggs:'8 huevos'},
]) {
  test('the repeated recipe carries both meals without replacing a personal draft on ' + m.recipe, async ({page}) => {
    await page.setViewportSize({width:390, height:844});
    await page.emulateMedia({colorScheme:'dark'});
    await page.goto(m.scaler);
    await page.locator('#rs-recipeName').fill('Sopa de casa');
    await page.locator('#rs-lunch').fill('5');
    await page.goto(m.recipe);
    const repeat = page.locator('[data-repeat-recipe] input');
    const link = page.locator('[data-recipe-servings]');
    await repeat.check();
    await expect(page.locator('[data-recipe-buy]')).toHaveText(m.twice);
    await expect(page.locator('[data-recipe-twice]')).toBeVisible();
    await expect(page.locator('[data-recipe-once]')).toBeHidden();
    await expect(page.locator('[data-recipe-adjustment]')).toContainText(/opens with four servings|abre con cuatro/);
    await link.click();
    await expect(page.locator('#rs-original')).toHaveValue('2');
    await expect(page.locator('#rs-dinner')).toHaveValue('2');
    await expect(page.locator('#rs-lunch')).toHaveValue('2');
    await expect(page.locator('[data-total]')).toHaveText(/2 .* \+ 2 .* = 4 /);
    await expect(page.locator('[data-first-amount]')).toContainText(m.eggs);
    await expect(page.locator('[data-shortages]')).toHaveText(m.twice);
    await page.locator('#rs-lunch').fill('½');
    await page.locator('#rs-lunch').blur();
    await page.reload();
    await expect(page.locator('#rs-lunch')).toHaveValue('½');
    await page.locator('.switch-lang').click();
    await expect(page).toHaveURL(url => url.pathname !== m.scaler);
    await expect(page.locator('#rs-lunch')).toHaveValue('½');
    page.once('dialog', dialog => dialog.accept());
    await page.locator('[data-reset]').click();
    await expect(page.locator('#rs-lunch')).toHaveValue('2');
    await page.goto(m.scaler);
    await expect(page.locator('#rs-recipeName')).toHaveValue('Sopa de casa');
    await expect(page.locator('#rs-lunch')).toHaveValue('5');
  });

  test('the recipe serving action is beside the yield on a small phone without JavaScript on ' + m.recipe, async ({browser, baseURL}) => {
    const context = await browser.newContext({baseURL, javaScriptEnabled:false, viewport:{width:320, height:568}});
    try {
      const page = await context.newPage();
      await page.goto(m.recipe + '#recipe-card');
      const link = page.locator('[data-recipe-servings]');
      await expect(link).toBeInViewport({ratio:1});
      await link.press('Enter');
      await expect(page).toHaveURL(url => url.pathname === m.scaler && url.searchParams.get('recipe') === 'tomato-eggs' && url.hash === '#card-servings');
    } finally {
      await context.close();
    }
  });

  test('clearing tomorrow restores the original recipe for two on ' + m.recipe, async ({page}) => {
    await page.goto(m.recipe);
    const repeat = page.locator('[data-repeat-recipe] input');
    await repeat.check();
    await page.locator('a[href="#recipe-card"]').first().click();
    await page.locator('[data-recipe-servings]').click();
    await expect(page.locator('#rs-lunch')).toHaveValue('2');
    await page.goBack();
    await expect(repeat).toBeChecked();
    await expect(page.locator('[data-recipe-buy]')).toHaveText(m.twice);
    await repeat.uncheck();
    await expect(page.locator('[data-recipe-once]')).toBeVisible();
    await expect(page.locator('[data-recipe-buy]')).toHaveText(m.once);
    await page.locator('[data-recipe-servings]').click();
    await expect(page.locator('#rs-lunch')).toHaveValue('0');
    await expect(page.locator('[data-shortages]')).toHaveText(m.once);
  });
}
