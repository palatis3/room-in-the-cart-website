import { expect, test } from '@playwright/test';
import { readFileSync } from 'node:fs';

const routes = JSON.parse(readFileSync(new URL('../tests/guide-routes.json', import.meta.url)));
for (const locale of ['en-US', 'es-MX']) {
  const mx = locale === 'es-MX';
  const path = url => routes.find(row => row['en-US'].path === url)[locale].path;

  test('the inventory distinguishes three iPhone locations from the printable sheet in ' + locale, async ({page}) => {
    await page.goto(path('/iphone/food-inventory/'));
    for (const [section, stem] of [['.food-phone', '01-pantry'], ['.food-fridge', 'build14-pantry-1000'], ['.food-frozen', 'pantry-freezer']]) {
      const link = page.locator(section + ' a[data-zoom]');
      await expect(link).toHaveAttribute('href', new RegExp('/screens/' + locale + '/' + stem + '[.]webp$'));
      await link.scrollIntoViewIfNeeded();
      await link.focus();
      await page.keyboard.press('Enter');
      const viewer = page.getByRole('dialog');
      await expect(viewer).toBeVisible();
      await expect(viewer.locator('img')).toHaveAttribute('src', await link.evaluate(node => node.href));
      await viewer.locator('img').evaluate(image => image.decode());
      await page.keyboard.press('Escape');
      await expect(viewer).toBeHidden();
      // History traversal restores the original scroll and focus on the next frame.
      await page.evaluate(() => new Promise(resolve => requestAnimationFrame(resolve)));
      await expect(link).toBeFocused();
    }
    await page.locator('.food-actions a[href$="#worksheet"]').click();
    await expect(page).toHaveURL(url => url.pathname === path('/pantry-inventory/') && url.hash === '#worksheet');
  });

  test('the saved soup and the separate browser recipe stay distinct in ' + locale, async ({page}) => {
    await page.goto(path('/iphone/recipe-organizer/'));
    const title = await page.locator('.rg-letter-title').textContent();
    await expect(page.locator('.rg-revisit')).toContainText(title);
    await page.locator('.rg-entry-links a[href$="#recipe-card"]').click();
    await expect(page).toHaveURL(url => url.pathname === path('/recipes/') && url.hash === '#recipe-card');
    await expect(page.locator('#recipe-card')).toBeInViewport();
  });

  test('the comparison keeps each dated unit price and separates a single trip from the week in ' + locale, async ({page}) => {
    await page.goto(path('/iphone/grocery-price-book/'));
    const prices = page.locator('.pb-notebook dl > div');
    for (const [index, unit] of (mx ? ['$36 por kilo', '$35 por kilo'] : ['30¢ each', '28¢ each']).entries()) {
      await expect(prices.nth(index)).toContainText(unit);
      await expect(prices.nth(index).locator('time')).toHaveAttribute('datetime', index ? '2026-11-08' : '2026-11-01');
    }
    await page.goto(path('/iphone/weekly-grocery-budget/'));
    await expect(page.locator('.period-sheet > dl dd').nth(1)).toHaveText(mx ? 'MXN 990' : 'USD 74');
    await page.locator('.period-actions .text-link').click();
    await expect(page).toHaveURL(url => url.pathname === path('/tools/grocery-cost-estimator/'));
  });

  test('the dated copy stays still when Mar picks the last bag in ' + locale, async ({page}) => {
    await page.goto(path('/iphone/shared-grocery-list/'));
    const copy = page.locator('#copy blockquote');
    await expect(copy.locator('time')).toHaveAttribute('datetime', '2026-11-08T17:20');
    const original = await copy.innerText();
    await page.locator('#sl-last').check();
    await expect(page.locator('#sl-bag-result .sl-last')).toContainText(mx ? 'Mar se encarga de pagar' : 'Mar handles checkout');
    expect(await copy.innerText()).toBe(original);
  });
}
