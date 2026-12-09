import { expect, test } from '@playwright/test';

for (const [home, locale, ingredients] of [
  ['/', 'en-US', 'Ground beef, peas & corn'],
  ['/es/', 'es-MX', 'Carne molida, chícharos y elote'],
]) {
  test('illustrated pantry dinner transfers just the missing food in ' + locale, async ({page}) => {
    await page.setViewportSize({width: 375, height: 812});
    await page.goto(home);
    await expect(page.locator('html')).toHaveAttribute('lang', locale);
    await expect(page.locator('#pantry h3')).toHaveText(ingredients);
    await expect(page.locator('.market-primary')).toBeInViewport({ratio: 1});
    await page.locator('.market-primary').click();
    await expect(page.locator('#dinner h3')).toBeInViewport();
    await page.locator('[data-market-list]').click();
    await expect(page.locator('#worksheet')).toBeVisible();
    const row = page.locator('tr[data-id="taco-demo"]');
    await expect(row.getByRole('textbox').first()).toHaveValue('Tortillas');
    await expect(row.getByRole('textbox').nth(1)).toHaveValue('2');
    await page.reload();
    await expect(row).toHaveCount(1);
    await expect(row.getByRole('textbox').nth(1)).toHaveValue('2');
  });

  test('switching language keeps the selected dinner in view from ' + locale, async ({page}) => {
    await page.setViewportSize({width: 320, height: 568});
    await page.goto(home + '#dinner');
    await page.locator('.switch-lang').click();
    await expect(page).toHaveURL(/#dinner$/);
    await expect(page.locator('html')).toHaveAttribute('lang', locale === 'en-US' ? 'es-MX' : 'en-US');
    await expect(page.locator('#dinner h3')).toBeInViewport();
  });
}
