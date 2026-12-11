import { expect, test } from '@playwright/test';

for (const [path, costHeading, balanceHeading, missingBudget] of [
  ['/tools/grocery-cost-estimator/', 'Estimated cost', 'How much is left?', 'No limit set'],
  ['/es/herramientas/calcular-gasto-del-super/', 'Costo estimado', '¿Cuánto te queda?', 'Sin límite indicado'],
]) {
  test('a spending limit is optional and zero remains a real limit in ' + path, async ({page}) => {
    await page.goto(path);
    const limit = page.locator('#trip-limit');
    const total = page.locator('#trip-total');
    const balance = total.locator('[data-budget-balance]');
    const subtotal = await total.locator('[data-subtotal]').innerText();
    await limit.fill('');
    await expect(total).toHaveAccessibleName(costHeading);
    await expect(balance).toBeHidden();
    await expect(total.locator('[data-summary-limit]')).toHaveText(missingBudget);
    await expect(page.locator('[data-trip-status]')).toContainText(missingBudget);
    await page.reload();
    await expect(total).toHaveAccessibleName(costHeading);
    await expect(total.locator('[data-subtotal]')).toHaveText(subtotal);
    await limit.fill('abc');
    await expect(limit).toHaveAttribute('aria-invalid', 'true');
    await expect(balance).toBeHidden();
    await limit.fill('0');
    await expect(total).toHaveAccessibleName(balanceHeading);
    await expect(balance).toBeVisible();
    await expect(total).toHaveAttribute('data-over-budget', '');
    await expect(balance.locator('[data-balance]')).toHaveText(subtotal);
  });
}
