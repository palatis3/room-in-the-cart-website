import { expect, test } from '@playwright/test';
import { readFileSync } from 'node:fs';

const { captures } = JSON.parse(readFileSync(new URL('./seven-native-captures.json', import.meta.url)));
for (const [locale, directory, sample, free, paid] of [
  ['en-US', '/features/', 'oats', 'Free in the U.S. and Mexico', 'U.S. Household'],
  ['es-MX', '/es/funciones/', 'avena', 'Gratis en México y EE. UU.', 'Plan Hogar de EE. UU.'],
]) {
  test('feature directory finds and links every photographed example in ' + locale, async ({ page }) => {
    await page.goto(directory);
    const stems = [...new Set(captures.filter(c => c.locale === locale).map(c => c.feature))];
    expect(stems).toHaveLength(7);
    for (const stem of stems) {
      const card = page.locator('.fl-feature#' + stem);
      await card.locator('summary').click();
      await expect(card.locator('.fl-access')).toContainText(stem === 'oats-substitute' ? paid : free);
      const link = card.getByRole('link');
      const href = await link.getAttribute('href');
      expect(href.endsWith('#' + stem)).toBe(true);
      const guide = await page.context().newPage();
      await guide.goto(href);
      await expect(guide.locator('html')).toHaveAttribute('lang', locale);
      await expect(guide.locator('#' + stem + ' [data-zoom]')).toHaveAttribute('href', new RegExp('/' + locale + '/' + stem + '\\.webp$'));
      await guide.close();
    }
    await page.getByRole('searchbox').fill(sample);
    await expect(page.locator('#oats-substitute')).toBeVisible();
    await expect(page.locator('#oats-substitute')).toHaveAttribute('open', '');
  });
}
