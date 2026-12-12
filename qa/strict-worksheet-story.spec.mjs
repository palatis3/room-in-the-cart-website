import {expect, test} from '@playwright/test';

for (const m of [
  {locale:'en-US', list:'/grocery-list/', pantry:'/pantry-inventory/', recipe:'/recipes/', meal:'/meal-planner/', receipt:'/receipt-to-pantry/', buy:'1 tomato', twice:'4 eggs and 2 tomatoes', lunch:'sandwich', store:/browser/, food:'Tortillas'},
  {locale:'es-MX', list:'/es/lista-del-super/', pantry:'/es/inventario-de-despensa/', recipe:'/es/recetas/', meal:'/es/plan-de-comidas/', receipt:'/es/del-ticket-a-la-despensa/', buy:'1 jitomate', twice:'4 huevos y 2 jitomates', lunch:'sándwich', store:/navegador/, food:'Tortillas'},
]) {
  test('keeps a repeated recipe example separate from the saved grocery list in ' + m.locale, async ({page}) => {
    await page.setViewportSize({width:390,height:844});
    await page.goto(m.list + '#worksheet');
    const first = page.locator('#worksheet > table tbody tr').first().getByRole('textbox');
    await expect(first.first()).toBeInViewport();
    await expect(page.locator('#worksheet [data-print-guide]')).toBeInViewport();
    await expect(page.locator('[data-sheet-status]')).toContainText(m.store);
    await first.first().fill('Papaya');
    await page.goto(m.recipe);
    const example = page.locator('#example');
    await expect(example.locator('[data-recipe-buy]')).toHaveText(m.buy);
    await example.getByRole('checkbox').check();
    await expect(example.locator('[data-recipe-buy]')).toHaveText(m.twice);
    await example.getByRole('checkbox').uncheck();
    await expect(example.locator('[data-recipe-buy]')).toHaveText(m.buy);
    await page.goto(m.list + '?tortillas=4#worksheet');
    await page.goto(m.list + '?tortillas=4#worksheet');
    await expect(first.first()).toHaveValue('Papaya');
    await expect(page.locator('[data-id="taco-demo"]')).toHaveCount(1);
    await expect(page.locator('[data-id="taco-demo"]').getByRole('textbox').nth(1)).toHaveValue('4');
  });

  test('starts with a shelf count and shows dinner before the weekly editor in ' + m.locale, async ({page}) => {
    await page.setViewportSize({width:390,height:844});
    await page.goto(m.pantry + '#worksheet');
    const controls = page.locator('[data-count-actions]');
    const fields = page.locator('#worksheet > table tbody tr').first().getByRole('textbox');
    await expect(fields.first()).toHaveValue(m.food);
    await expect(controls).toBeHidden();
    await page.locator('[data-preparation=tortilla] select').selectOption(m.locale === 'es-MX' ? 'corn' : 'flour');
    await fields.nth(1).fill('8');
    await fields.nth(3).fill('2');
    await expect(controls.locator('button')).toBeVisible();
    await expect(controls.locator('a')).toBeVisible();
    await expect(page.locator('[data-pantry-for-dinner]')).toContainText('6');
    await page.locator('.fg-pantry-dinner').click();
    await expect(page).toHaveURL(url => url.pathname === m.meal && url.hash === '#ingredient-dinners');
    const preview = page.locator('[data-quick-match]');
    await expect(preview).toBeInViewport();
    const first = page.locator('[data-match-id]').first();
    await expect(preview).toContainText(await first.locator('h3').innerText());
    expect((await first.boundingBox()).y).toBeLessThan((await page.locator('#wm-plan-title').boundingBox()).y);
    await page.goto(m.receipt);
    await expect(page.locator('.fg-hero-copy')).toContainText('iPhone');
    await expect(page.locator('[data-prepared-lunch]')).toContainText(m.lunch);
    await expect(page.locator('.fg-receipt-next')).toHaveAttribute('href',m.pantry + '#worksheet');
  });
}
