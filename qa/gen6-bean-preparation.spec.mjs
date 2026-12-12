import {expect, test} from '@playwright/test';

for (const es of [false, true]) {
  const locale = es ? 'es-MX' : 'en-US';
  test('pantry asks about beans and keeps the original entry in ' + locale, async ({page}) => {
    await page.goto(es ? '/es/inventario-de-despensa/' : '/pantry-inventory/');
    await page.locator('[data-add-line]').click();
    const row = page.locator('#worksheet tbody tr').last();
    const [name, amount, , held] = await row.getByRole('textbox').all();
    const entered = es ? 'Frijoles negros' : 'Black beans';
    const select = row.getByRole('combobox');
    const status = page.locator('[data-pantry-for-dinner]');
    const dinner = page.locator('.fg-pantry-dinner');
    await name.fill(entered);
    await amount.fill(es ? '150 g' : '2 cans');
    await expect(select).toHaveValue('');
    await expect(dinner).toHaveAttribute('href', /#wm-plan-title$/);
    await select.selectOption('dry');
    await expect(status).toContainText(es ? 'Dejamos fuera' : 'Left out');
    await page.reload();
    await expect(select).toHaveValue('dry');
    await expect(name).toHaveValue(entered);
    await select.selectOption(es ? 'cooked' : 'canned');
    await held.fill(es ? '50 g' : '1 can');
    await expect(status).toContainText(es ? '100 g' : '1 can');
    await dinner.click();
    await expect(page.locator('.wm-food input').first()).toHaveValue(es ? '100' : '1');
    await page.goBack();
    await expect(select).toHaveValue(es ? 'cooked' : 'canned');
    await amount.fill('2 cups');
    await expect(status).toContainText(es ? 'Revisa la cantidad' : 'Check the amount');
    await select.selectOption('');
    await expect(dinner).toHaveAttribute('href', /#wm-plan-title$/);
    await name.fill(es ? 'Manzana' : 'Apple');
    await expect(select).toHaveCount(0);
    await amount.fill('3');
    await dinner.click();
    await expect(page).toHaveURL(/#wm-plan-title$/);
    await expect(page.locator('#wm-plan-title')).toBeInViewport();
    await page.goBack();
    await name.fill(entered);
    await expect(select).toHaveValue('');
  });
}
