import {test, expect} from '@playwright/test';

for (const m of [
  {path:'/meal-planner/', starting:'beans', same:'whitebeans', different:'eggs', unit:'cans', cue:'Enter how much you have. Enter 0 if you have none.'},
  {path:'/es/plan-de-comidas/', starting:'tortilla', same:'huevo', different:'frijol', unit:'pzas', cue:'Anota cuánto tienes. Si no tienes, escribe 0.'},
]) {
  test('confirms each changed ingredient count, including a new food with the same unit on ' + m.path, async ({page}) => {
    await page.goto(m.path + '#ingredient-dinners');
    const finder = page.locator('#ingredient-dinners');
    const rows = finder.locator('.wm-food');
    const first = rows.first();
    const select = first.locator('select');
    const amount = first.locator('input');
    const other = rows.nth(1).locator('input');
    const day = finder.locator('[name=matchDay]');
    const draw = finder.locator('[data-draw-dinner]');
    await expect(select).toHaveValue(m.starting);
    await day.selectOption('3');
    await other.fill('12');
    await amount.fill('8');
    await select.selectOption(m.same);
    await expect(first.locator('[data-food-unit]')).toHaveText(m.unit);
    await expect(amount).toHaveValue('');
    await expect(amount).toHaveAccessibleDescription(m.cue);
    await expect(draw).toBeDisabled();
    await expect(finder.locator('[data-use-match], [data-shop-match]')).toHaveCount(0);
    await page.reload();
    await expect(select).toHaveValue(m.same);
    await expect(amount).toHaveValue('');
    await expect(draw).toBeDisabled();
    await expect(day).toHaveValue('3');
    await expect(other).toHaveValue('12');
    await amount.fill('0');
    await expect(draw).toBeEnabled();
    await expect(first.locator('[data-food-prompt]')).toBeHidden();
    await expect(finder.locator('[data-use-match]').first()).toBeVisible();
    await select.selectOption(m.different);
    await expect(amount).toHaveValue('');
    await expect(draw).toBeDisabled();
    await amount.fill('2');
    await expect(draw).toBeEnabled();
    await page.reload();
    await expect(amount).toHaveValue('2');
    await expect(select).toHaveValue(m.different);
    await expect(other).toHaveValue('12');
  });
}
