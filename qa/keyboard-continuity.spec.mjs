import { expect, test } from '@playwright/test';

const locales = [
  {directory:'/features/', recipe:'/recipes/', scaler:'/tools/recipe-scaler/', twice:'4 eggs and 2 tomatoes', once:'1 tomato'},
  {directory:'/es/funciones/', recipe:'/es/recetas/', scaler:'/es/herramientas/calculadora-de-porciones/', twice:'4 huevos y 2 jitomates', once:'1 jitomate'},
];

async function expectVisibleFocus(control) {
  await expect(control).toBeFocused();
  await expect(control).toBeInViewport({ratio:1});
  // A control can be inside the viewport but behind the sticky header.
  await expect.poll(() => control.evaluate(element => {
    const r = element.getBoundingClientRect();
    return [0.1, 0.5, 0.9].every(y =>
      element.contains(document.elementFromPoint(r.left + r.width / 2, r.top + r.height * y)));
  })).toBe(true);
}

for (const [index, locale] of locales.entries()) {
  const other = locales[1 - index];
  test('Tab leaves the expanded tools menu on a short screen at ' + locale.directory, async ({page, browserName}) => {
    await page.setViewportSize({width:320, height:256});
    await page.goto(locale.directory);
    await page.evaluate(() => document.fonts.ready);
    const menu = page.locator('.site-menu');
    const tab = browserName === 'webkit' ? 'Alt+Tab' : 'Tab';
    await menu.locator(':scope > summary').press('Enter');
    await page.keyboard.press(tab);
    await expect(menu.locator('.nav-tools summary')).toBeFocused();
    await page.keyboard.press('Enter');
    for (const link of await menu.locator('.nav-tools a').all()) {
      await page.keyboard.press(tab);
      await expect(link).toBeFocused();
    }
    await page.keyboard.press(tab);
    await expect(menu.locator('.nav-tools')).not.toHaveAttribute('open');
    await expectVisibleFocus(menu.locator('nav > a').first());
  });

  test('serving presets keep keyboard focus in view at ' + locale.scaler, async ({page, browserName}) => {
    for (const [width, height, size] of [[320, 256, 100], [390, 680, 200]]) {
      await page.setViewportSize({width, height});
      await page.goto(locale.scaler);
      await page.addStyleTag({content:'html {font-size:' + size + '% !important}'});
      await page.evaluate(() => document.fonts.ready);
      await page.locator('#rs-lunch').focus();
      for (const [preset, key, value] of [['half', 'Enter', '1'], ['double', 'Space', '4']]) {
        const button = page.locator('[data-dinner-preset=' + preset + ']');
        await page.keyboard.press(browserName === 'webkit' ? 'Alt+Tab' : 'Tab');
        await expect(button).toBeFocused();
        await page.keyboard.press(key);
        await expect(page.locator('#rs-dinner')).toHaveValue(value);
        await expectVisibleFocus(button);
      }
    }
  });

  test('tomorrow’s dinner survives a language switch at ' + locale.recipe, async ({page}) => {
    await page.setViewportSize({width:375, height:667});
    await page.goto(locale.recipe + '#example');
    const toggle = page.locator('[data-repeat-recipe] input');
    const language = page.locator('.switch-lang');
    await toggle.press('Space');
    await expect(page.locator('[data-recipe-buy]')).toHaveText(locale.twice);
    await language.press('Enter');
    await expect(page).toHaveURL(other.recipe + '#example');
    await expect(toggle).toBeChecked();
    await expect(page.locator('[data-recipe-buy]')).toHaveText(other.twice);
    await page.reload();
    await expect(toggle).toBeChecked();
    await page.locator('[data-recipe-plan-servings]').press('Enter');
    await expect(page.locator('#rs-lunch')).toHaveValue('2');
    await expect(page.locator('[data-shortages]')).toHaveText(other.twice);
    await page.goBack();
    await expect(toggle).toBeChecked();
    await toggle.press('Space');
    await language.press('Enter');
    await expect(page).toHaveURL(locale.recipe + '#example');
    await expect(toggle).not.toBeChecked();
    await expect(page.locator('[data-recipe-buy]')).toHaveText(locale.once);
    await expect(page.locator('[data-recipe-servings]')).not.toHaveAttribute('href', /repeat=/);
  });
}
