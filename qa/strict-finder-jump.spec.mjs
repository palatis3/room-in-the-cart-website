import {expect, test} from '@playwright/test';

for (const [path, label] of [
  ['/meal-planner/', 'See dinner suggestions'],
  ['/es/plan-de-comidas/', 'Ver las cenas sugeridas'],
]) {
  test('the pantry arrival offers keyboard access to the first count on a small phone on ' + path, async ({page}) => {
    await page.setViewportSize({width:320,height:568});
    await page.goto(path + '?from=pantry#ingredient-dinners');
    const link = page.locator('[data-enter-amounts]');
    await expect(link).toBeInViewport({ratio:1});
    await link.press('Enter');
    const amount = page.locator('[name=available]').first();
    await expect(amount).toBeFocused();
    await expect(amount).toBeInViewport({ratio:1});
    const header = page.locator('.site-header');
    const food = page.locator('.wm-food .wm-food-value').first();
    const unit = page.locator('.wm-food [data-food-unit]').first();
    for (const field of [food, unit]) {
      const head = await header.boundingBox();
      expect((await field.boundingBox()).y).toBeGreaterThanOrEqual(head.y + head.height - 1);
    }
    await amount.fill('4');
    await expect(page.locator('[data-jump-matches]')).toBeVisible();
  });

  test('reaches the current valid dinner by keyboard after editing the first ingredient on ' + path, async ({page}) => {
    await page.setViewportSize({width:360, height:740});
    await page.goto(path + '#ingredient-dinners');
    await page.addStyleTag({content:'html {font-size:125% !important}'});
    const finder = page.locator('#ingredient-dinners');
    const jump = finder.getByRole('link', {name:label});
    const heading = finder.locator('[data-match-id] h3').first();
    const first = finder.locator('[name=available]').first();
    const day = finder.locator('[name=matchDay]');
    await expect(jump).toBeVisible();
    await expect(heading).not.toBeFocused();
    expect(new URL(page.url()).hash).toBe('#ingredient-dinners');
    await day.selectOption('3');
    await first.fill('7');
    await expect(first).toBeFocused();
    // From the first quantity, one previous control is the food; the next is the jump.
    await first.press('Shift+Tab');
    await expect(finder.locator('select[name=food]').first()).toBeFocused();
    await page.keyboard.press('Shift+Tab');
    await expect(jump).toBeFocused();
    const linkBox = await jump.boundingBox();
    const nameBox = await finder.locator('.wm-food label').first().boundingBox();
    expect(linkBox.y + linkBox.height).toBeLessThanOrEqual(nameBox.y + 1);
    expect(linkBox.height).toBeGreaterThanOrEqual(44);
    await jump.press('Enter');
    await expect(heading).toBeFocused();
    await expect(heading).toBeInViewport();
    expect(new URL(page.url()).hash).toBe('#' + await heading.getAttribute('id'));
    await expect(first).toHaveValue('7');
    await expect(day).toHaveValue('3');
    await finder.locator('[data-draw-dinner]').click();
    expect(await jump.getAttribute('href')).toBe('#' + await heading.getAttribute('id'));
    await first.fill('');
    await expect(jump).toHaveCount(0);
    await expect(finder.locator('[data-jump-matches]')).not.toHaveAttribute('href', /./);
    await expect(heading).toHaveCount(0);
    for (const field of await finder.locator('[name=available]').all()) await field.fill('0');
    await expect(jump).toHaveCount(0);
    await first.fill('2');
    await expect(jump).toBeVisible();
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(360);
  });
}
