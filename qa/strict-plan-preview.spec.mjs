import { expect, test } from '@playwright/test';

for (const [locale, plans, countryNote] of [
  ['en-US', ['/free/', '/household/'], 'Your store is still Mexico.'],
  ['es-MX', ['/es/plan-gratis/', '/es/plan-hogar/'], 'Tu tienda sigue en México.'],
]) {
  test('the U.S. price and Mexico notice stay with the focused checkbox at 200% in ' + locale, async ({ page, browserName }) => {
    await page.setViewportSize({ width: 390, height: 680 });
    for (const plan of plans) {
      await page.goto(plan + '#compare-plans');
      await page.evaluate(() => {
        document.documentElement.style.fontSize = '200%';
        return document.fonts.ready;
      });
      const mexico = page.locator('.plan-market [value=mx]');
      const preview = page.locator('.plan-show-example input');
      const hint = page.locator('.plan-preview-hint');
      await mexico.press('Space');
      await page.keyboard.press(browserName === 'webkit' ? 'Alt+Tab' : 'Tab');
      await expect(preview).toBeFocused();
      await expect(hint).toBeHidden();
      // A magnified reader can reach the checkbox near the bottom of the screen.
      await preview.evaluate(input => input.closest('label').scrollIntoView({ block: 'end' }));
      await page.keyboard.press('Space');
      await expect(hint).toBeInViewport({ ratio: 1 });
      await expect(preview).toBeInViewport({ ratio: 1 });
      await expect(preview).toBeFocused();
      await expect(mexico).toBeChecked();
      await expect(hint).toContainText('USD 24.99');
      await expect(hint).toContainText(countryNote);
      await expect(preview).toHaveAccessibleDescription(await hint.innerText());
      await expect(page.getByRole('status').filter({ has: hint })).toHaveCount(1);
      await page.keyboard.press('Space');
      await expect(hint).toBeHidden();
      await expect(preview).toHaveAccessibleDescription('');
      await expect(preview).toBeFocused();
    }
  });
}
