import { expect, test } from '@playwright/test';

for (const [language, home, free, paid] of [
  ['en-US', '/', 'Free · U.S. and Mexico', 'Household Annual · U.S. subscription'],
  ['es-MX', '/es/', 'Gratis en México y EE. UU.', 'Hogar anual · suscripción de EE. UU.'],
]) {
  test('three native examples show their plan and open the right local guide in ' + language, async ({ page }) => {
    await page.setViewportSize({ width: 320, height: 680 });
    await page.goto(home);
    const moments = page.locator('.shopper-moments');
    await expect(moments.locator('.moment-plan')).toHaveText([free, free, paid]);
    for (const [index, fragment] of ['#check-the-shelf', '#meal-count', '#serve-dinner'].entries()) {
      const card = moments.locator('article').nth(index);
      const image = card.locator('img');
      await image.scrollIntoViewIfNeeded();
      const width = await image.evaluate(async node => { await node.decode(); return node.naturalWidth; });
      expect(width).toBeGreaterThan(150);
      const zoom = card.locator('[data-zoom]');
      const source = await zoom.evaluate(link => link.href);
      expect(source).toContain('/screens/' + language + '/');
      await zoom.click();
      const full = page.locator('#screen-dialog img');
      await expect(full).toHaveAttribute('src', source);
      expect(await full.evaluate(async node => { await node.decode(); return node.naturalWidth; })).toBeGreaterThan(900);
      await page.locator('[data-close-zoom]').click();
      await card.locator('.overview-text').click();
      await expect(page).toHaveURL(url => url.hash === fragment);
      await expect(page.locator('html')).toHaveAttribute('lang', language);
      await expect(page.locator(fragment)).toBeVisible();
      await page.goBack();
    }
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(320);
  });
}
