import { expect, test } from '@playwright/test';

for (const [start, next] of [['/free/', '/es/plan-gratis/'], ['/es/plan-gratis/', '/free/']]) {
  test(`keep the open offline answer when changing language from ${start}`, async ({ page }) => {
    await page.goto(start);
    const answer = page.locator('#free-offline-list');
    await answer.locator('summary').click();
    await page.locator('.switch-lang').click();
    await expect(page).toHaveURL(url => url.pathname === next && url.hash === '#free-offline-list');
    await expect(answer).toHaveAttribute('open', '');
    await expect(answer.locator('summary')).toBeInViewport();
  });
}

test('a Mexican rice budget keeps the requested 400 grams when changing the unit price basis', async ({ page }) => {
  await page.goto('/es/herramientas/comparar-paquetes/');
  const calculator = page.locator('#pack-calculator');
  await expect(calculator.locator('#pack-need')).toHaveValue('400');
  await expect(calculator.locator('#pack-needUnit')).toHaveValue('g');
  for (const reference of ['g', 'kg']) {
    await calculator.locator('#pack-unit').selectOption(reference);
    await expect(calculator.locator('#pack-needUnit')).toHaveValue('g');
    await expect(calculator.locator('[data-offer="A"] [data-value="cost"]')).toContainText(/40[.,]00/);
    await expect(calculator.locator('[data-offer="B"] [data-value="cost"]')).toContainText(/28[.,]00/);
  }
  await page.locator('.switch-lang').click();
  await expect(calculator.locator('#pack-needUnit')).toHaveValue('g');
  await expect(calculator.locator('#pack-need')).toHaveValue('400');
  await expect(calculator.locator('[data-offer="B"] [data-value="cost"]')).toContainText(/28[.,]00/);
});
