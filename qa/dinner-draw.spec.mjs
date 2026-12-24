import { expect, test } from '@playwright/test';

const routes = {'en-US':'/meal-planner/', 'es-MX':'/es/plan-de-comidas/'};
for (const [locale, path] of Object.entries(routes)) {
  const es = locale === 'es-MX';
  test('the dinner draw previews eligible options and schedules only on request in ' + locale, async ({page, browserName}) => {
    await page.setViewportSize({width:390,height:844});
    await page.goto(path+'#ingredient-dinners');
    const finder = page.locator('#ingredient-dinners');
    const results = finder.locator('[data-match-id]');
    const pick = finder.locator('[data-draw-dinner]');
    const drawn = finder.locator('[data-drawn]');
    const titleOf = card => card.locator('h3').textContent();
    await finder.locator('[name=matchDay]').selectOption('5');
    const before = await page.locator('[data-night] summary').allTextContents();
    const draftBefore = await page.evaluate(() => JSON.stringify(localStorage));
    const choices = await results.evaluateAll(cards => Object.fromEntries(cards.map(card =>
      [card.dataset.matchId, [...card.querySelectorAll('li')].map(row => row.textContent)])));
    await expect(pick).toHaveAccessibleName(es?'Elige una cena por mí':'Pick a dinner for me');
    await pick.focus();
    await page.keyboard.press('Space');
    const first = await drawn.getAttribute('data-match-id');
    expect(choices[first]).toBeDefined();
    expect(await drawn.locator('li').allTextContents()).toEqual(choices[first]);
    await expect(page.locator('[data-week-status]')).toContainText(await titleOf(drawn));
    await expect(pick).toBeFocused();
    await page.keyboard.press('Enter');
    const second = await drawn.getAttribute('data-match-id');
    expect(second).not.toBe(first);
    expect(await drawn.locator('li').allTextContents()).toEqual(choices[second]);
    await expect(results.first()).toHaveAttribute('data-match-id',second);
    expect(await page.locator('[data-night] summary').allTextContents()).toEqual(before);
    expect(await page.evaluate(() => JSON.stringify(localStorage))).toBe(draftBefore);
    const dinner = await titleOf(drawn);
    const tab = browserName === 'webkit' ? 'Alt+Tab' : 'Tab';
    await page.keyboard.press(tab);
    await expect(drawn.locator('[data-shop-match]')).toBeFocused();
    await page.keyboard.press(tab);
    await expect(drawn.locator('[data-use-match]')).toBeFocused();
    await page.keyboard.press('Enter');
    await expect(page.locator('[data-night="5"] summary')).toContainText(dinner);
    await expect(page.locator('[data-night="5"] summary')).toBeFocused();
    const after = await page.locator('[data-night] summary').allTextContents();
    expect(after.filter((_,i) => i !== 5)).toEqual(before.filter((_,i) => i !== 5));
    await page.locator('[data-undo-night]').click();
    expect(await page.locator('[data-night] summary').allTextContents()).toEqual(before);
  });

  test('draw handles empty, invalid, single and scaled pantry matches in ' + locale, async ({page}) => {
    await page.goto(path);
    const finder = page.locator('#ingredient-dinners');
    const amounts = finder.locator('[name=available]');
    const pick = finder.locator('[data-draw-dinner]');
    const drawn = finder.locator('[data-drawn]');
    for (const field of await amounts.all()) await field.fill('0');
    await expect(pick).toBeDisabled();
    await expect(finder.locator('[data-match-id]')).toHaveCount(0);
    await amounts.first().fill('-1');
    await expect(pick).toBeDisabled();
    await finder.locator('[name=food]').first().selectOption(es?'lenteja':'corn');
    await amounts.first().fill(es?'140':'6');
    await expect(finder.locator('[data-match-id]')).toHaveCount(1);
    await pick.click();
    await expect(drawn.locator('h3')).toBeFocused();
    await expect(pick).toHaveAccessibleName(es?'Ver mi única opción':'Show my one match');
    const name = await drawn.locator('h3').textContent();
    await expect(drawn.locator('li').filter({hasText: es?'Lentejas secas':'Frozen corn'})).toHaveCount(0);
    await page.locator('#wm-household').selectOption('4');
    await expect(drawn.locator('li')).toContainText([es?'Lentejas secas · 140 g':'Frozen corn · 6 oz']);
    await pick.click();
    await expect(drawn.locator('h3')).toHaveText(name);
    await amounts.first().fill('');
    await expect(pick).toBeDisabled();
    await expect(drawn).toHaveCount(0);
  });
}

test('the finder keeps both static dinner suggestions when scripts are unavailable', async ({browser, baseURL}) => {
  const context = await browser.newContext({baseURL, javaScriptEnabled:false, viewport:{width:320,height:568}});
  const page = await context.newPage();
  for (const path of Object.values(routes)) {
    await page.goto(path+'#ingredient-dinners');
    const finder = page.locator('#ingredient-dinners');
    await expect(finder.locator('[data-draw-dinner]')).toBeHidden();
    await expect(finder.locator('[data-match-id]')).toHaveCount(2);
    await expect(finder.locator('[data-match-id] h3').first()).toBeVisible();
    await expect(finder.locator('[data-match-shortage]').first()).toBeVisible();
  }
  await context.close();
});
