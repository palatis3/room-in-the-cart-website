import { expect, test } from '@playwright/test';

for (const [url, label, receipt, pantry] of [
  ['/', 'Choose an example', 'Use a receipt', 'Update the pantry'],
  ['/es/', 'Elige un ejemplo', 'Usar un ticket', 'Actualizar la despensa'],
]) {
  test('choose a specific iPhone workflow on mobile at ' + url, async ({ page }) => {
    await page.setViewportSize({ width: 320, height: 740 });
    await page.goto(url + '#app-highlights');
    const tour = page.locator('[data-feature-slider]');
    const picker = tour.getByRole('combobox', { name: label });
    await picker.scrollIntoViewIfNeeded();
    await picker.selectOption({ label: receipt });
    const card = tour.locator('#feature-receipt');
    await expect(card).toBeInViewport();
    await expect(card).not.toHaveAttribute('inert', '');
    await expect(page).toHaveURL(/#feature-receipt$/);
    await expect(tour.getByRole('status')).toContainText(await card.getByRole('heading').innerText());
    await expect(card.getByRole('link')).toHaveAttribute('href', /receipt|ticket/);
    await page.reload();
    await expect(picker).toHaveValue('receipt');
    await picker.selectOption({ label: pantry });
    await expect(tour.locator('[data-position]')).toHaveText('2 / 6');
    await tour.locator('[data-step="-1"]').click();
    await expect(picker).not.toHaveValue('pantry');
    const metrics = await picker.evaluate(el => ({
      width: document.documentElement.clientWidth,
      right: el.getBoundingClientRect().right,
      left: el.getBoundingClientRect().left,
    }));
    expect(metrics.left).toBeGreaterThanOrEqual(0);
    expect(metrics.right).toBeLessThanOrEqual(metrics.width);
  });
}
