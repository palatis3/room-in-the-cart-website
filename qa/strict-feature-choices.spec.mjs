import {expect, test} from '@playwright/test';

const markets = [
  {path:'/features/', plan:'/free/', question:'What is free in Mexico?', answer:'only in the U.S.', dinner:'What can I cook with eggs?', saved:'saved dinner proposals'},
  {path:'/es/funciones/', plan:'/es/plan-gratis/', question:'¿Qué es gratis en México?', answer:'solo está disponible en EE. UU.', dinner:'¿Qué puedo cocinar con huevo?', saved:'propuestas de cena guardadas'},
];

for (const m of markets) {
  test('mobile shortcuts, clear topic scope and regional answers on ' + m.path, async ({page}) => {
    await page.setViewportSize({width:320, height:640});
    await page.goto(m.path);
    const shortcuts = page.locator('.fl-start-actions a');
    await expect(shortcuts).toHaveCount(3);
    for (const link of await shortcuts.all()) await expect(link).toBeInViewport({ratio:1});
    await shortcuts.first().click();
    await expect(page.locator('#heading-recipes')).toBeFocused();
    await page.locator('#recipes .fl-chapter-top').click();
    await shortcuts.last().click();
    await expect(page.locator('#review-receipt-photo > summary')).toBeFocused();
    await expect(page.locator('#review-receipt-photo')).toHaveAttribute('open', '');
    await shortcuts.nth(1).click();
    await expect(page.locator('#heading-shopping')).toBeFocused();
    const input = page.getByRole('searchbox');
    await input.fill(m.saved);
    await expect(page.locator('#saved-dinner-proposal')).toBeVisible();
    const scope = page.locator('[data-search-scope]');
    await scope.click();
    await expect(page.locator('#saved-dinner-proposal')).toBeHidden();
    await scope.click();
    await expect(input).toHaveValue(m.saved);
    await expect(page.locator('#saved-dinner-proposal')).toBeVisible();
    await input.fill(m.question);
    await expect(page.locator('[data-plan-answer]')).toContainText(m.answer);
    await expect(page.locator('[data-matches]')).toHaveAttribute('href', new RegExp(m.plan + '#compare-plans$'));
    await page.locator('[data-matches]').click();
    await expect(page.locator('#compare-plans')).toBeInViewport();
    await page.goBack();
    await input.fill(m.dinner);
    await expect(page.locator('[data-matches]')).toHaveAttribute('href', /#ingredient-dinners$/);
    await page.locator('[data-iphone-match]').click();
    await expect(page.locator('#what-can-i-make > summary')).toBeInViewport();
    await expect(page.locator('#what-can-i-make')).toHaveAttribute('open', '');
    await input.fill(m.path === '/features/' ? 'grocery list' : 'lista del súper');
    await expect(page.locator('[data-matches]')).toHaveAttribute('href', '#' + await page.locator('#enter-list summary').getAttribute('id'));
    await expect(page.locator('[data-web-match]')).toHaveAttribute('href', await page.locator('#task-list').getAttribute('href'));
    await page.locator('[data-clear]').click();
    const tasks = page.locator('.fl-feature:visible');
    await expect(tasks).toHaveCount(100);
    const ids = await tasks.evaluateAll(rows => rows.map(row => row.id));
    expect(new Set(ids).size).toBe(100);
  });
}
