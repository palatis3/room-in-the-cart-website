import {expect, test} from '@playwright/test';

const markets = [
  {path:'/meal-planner/', pantry:'/pantry-inventory/', dish:'quesadillas', recipe:'black-bean-quesadillas',
    separate:'separately', omitted:'Dry long-grain rice · 4 oz', otherAmount:'6', tortilla:1, unit:'oz'},
  {path:'/es/plan-de-comidas/', pantry:'/es/inventario-de-despensa/', dish:'enfrijoladas', recipe:'enfrijoladas',
    separate:'por separado', omitted:'Cebolla · 40 g', otherAmount:'1', tortilla:0, unit:'g'},
];

for (const [index, market] of markets.entries()) {
  const other = markets[1 - index];

  test('switching language from a suggestion lands at the other dinner finder on ' + market.path, async ({page}) => {
    await page.setViewportSize({width:375, height:812});
    await page.goto(market.path + '#ingredient-dinners');
    const amounts = page.locator('.wm-food input');
    await amounts.first().fill('5');
    await page.locator('[data-jump-matches]').click();
    await expect(page).toHaveURL(url => url.hash === '#wm-result-' + market.dish);
    const language = page.locator('.switch-lang');
    await language.click();
    await expect(page).toHaveURL(url => url.pathname === other.path && url.hash === '#ingredient-dinners');
    const note = page.locator('#ingredient-dinners .wm-locale-note');
    await expect(note).toContainText(other.separate);
    await expect(note).toBeInViewport();
    await expect(amounts.first()).toHaveValue(market.otherAmount);
    await language.click();
    await expect(amounts.first()).toHaveValue('5');
    await expect(note).toContainText(market.separate);
    await page.locator('.wm-entry a[href="#' + market.recipe + '"]').click();
    await language.click();
    await expect(page.locator('#' + other.recipe)).toBeInViewport();
  });

  test('a pantry recount distinguishes entered dinner amounts from examples on ' + market.path, async ({page}) => {
    await page.setViewportSize({width:412, height:915});
    await page.goto(market.path + '#ingredient-dinners');
    const amounts = page.locator('.wm-food input');
    const examples = page.locator('[data-example-amount]');
    await expect(examples).toHaveCount(3);
    await amounts.nth(market.tortilla).fill('3');
    await amounts.nth(1 - market.tortilla).fill('2');
    await expect(examples).toHaveCount(1);
    await expect(amounts.last()).toHaveAccessibleName(/Example|Ejemplo/);
    await expect(amounts.first()).not.toHaveAccessibleName(/Example|Ejemplo/);
    await page.goto(market.pantry);
    const kind = page.locator('#worksheet [data-preparation=tortilla] select');
    await expect(kind).toHaveValue('');
    await kind.selectOption(index ? 'corn' : 'flour');
    const fields = page.locator('#worksheet tbody tr').first().getByRole('textbox');
    await fields.nth(1).fill('8');
    await fields.nth(3).fill('2');
    await fields.nth(3).blur();
    const pantryDraft = () => page.evaluate(() => localStorage.getItem('roominthecart:worksheet:v1:pantry'));
    const original = await pantryDraft();
    expect(original).toBeTruthy();
    await page.locator('.fg-pantry-dinner').click();
    await expect(page.locator('[data-finder-source]')).toContainText(market.omitted);
    await expect(examples).toHaveCount(0);
    await expect(page.locator('[data-count-differences]')).toContainText(/3 .*6 /);
    const keep = page.locator('[data-keep-counts]');
    const preview = page.locator('[data-quick-match]');
    expect(await keep.evaluate(el => !!(el.compareDocumentPosition(document.querySelector('[data-quick-match]')) & Node.DOCUMENT_POSITION_FOLLOWING))).toBe(true);
    await keep.click();
    const status = page.locator('[data-count-choice]');
    await expect(status).toBeFocused();
    await expect(status).toContainText(/You kept|Conservaste/);
    await expect(preview).toBeVisible();
    await expect(amounts).toHaveCount(2);
    await expect(amounts.nth(market.tortilla)).toHaveValue('3');
    await expect(amounts.nth(1 - market.tortilla)).toHaveValue('2');
    expect(await pantryDraft()).toBe(original);
    await page.locator('[data-use-counts]').click();
    await expect(amounts.nth(market.tortilla)).toHaveValue('6');
    await expect(amounts.nth(1 - market.tortilla)).toHaveValue('2');
    expect(await pantryDraft()).toBe(original);
  });

  test('counted tortillas appear once and the remaining omitted examples stay visible on ' + market.path, async ({page}) => {
    await page.goto(market.path);
    await page.locator('[name=matchDay]').selectOption('4');
    await page.goto(market.pantry);
    const kind = page.locator('#worksheet [data-preparation=tortilla] select');
    await expect(kind).toHaveValue('');
    await kind.selectOption(index ? 'corn' : 'flour');
    const row = page.locator('#worksheet tbody tr').first().getByRole('textbox');
    await row.nth(1).fill('8');
    await row.nth(3).fill('2');
    await row.nth(3).blur();
    await page.locator('.fg-pantry-dinner').click();
    const source = page.locator('[data-finder-source]');
    const tortillaName = index ? 'Tortillas de maíz' : 'Flour tortillas';
    await expect(source).toContainText(tortillaName + ' · 6');
    await expect(source).toContainText(market.omitted);
    expect((await source.innerText()).split(tortillaName)).toHaveLength(2);
    await expect(page.locator('.wm-food input')).toHaveValue('6');
  });

  test('the narrow preview keeps units attached and scheduling reveals the changed day on ' + market.path, async ({page}) => {
    await page.setViewportSize({width:360, height:740});
    await page.goto(market.path + '#ingredient-dinners');
    const preview = page.locator('[data-quick-match] span');
    await expect(preview).toBeVisible();
    await page.locator('#wm-match-servings').selectOption('3');
    expect(await preview.textContent()).toContain('\u00a0' + market.unit);
    await page.locator('[data-jump-matches]').click();
    const title = await page.locator('#wm-result-' + market.dish).innerText();
    await page.locator('[data-use-match="' + market.dish + '"]').click();
    const monday = page.locator('[data-night="0"] summary');
    await expect(monday).toBeFocused();
    await expect(monday).toBeInViewport({ratio:1});
    await expect(monday).toContainText(title);
  });
}
