import { expect, test } from '@playwright/test';

const guides = [
  ['shopping', '/iphone/grocery-shopping/', '/es/iphone/compras-del-super/', ['trip-priority', 'pantry-while-typing']],
  ['food', '/iphone/food-inventory/', '/es/iphone/inventario-de-alimentos/', ['spinach-history']],
  ['meals', '/meal-planner/', '/es/plan-de-comidas/', ['smaller-dinner']],
  ['household', '/household/', '/es/plan-hogar/', ['oats-substitute']],
  ['pricebook', '/iphone/grocery-price-book/', '/es/iphone/historial-de-precios-del-super/', ['same-pack']],
  ['receipt', '/receipt-to-pantry/', '/es/del-ticket-a-la-despensa/', ['receipt-again']],
];

for (const [language, home, langIndex, free, paid] of [
  ['en-US', '/', 1, 'Free · U.S. and Mexico', 'Household Annual · U.S. subscription'],
  ['es-MX', '/es/', 2, 'Gratis en México y EE. UU.', 'Hogar anual · suscripción de EE. UU.'],
]) {
  test('seven localized native examples and regional plan labels in ' + language, async ({ page }) => {
    await page.setViewportSize({ width: 375, height: 812 });
    await page.goto(home);
    const highlights = page.locator('.se-home .shopper-example');
    await expect(highlights).toHaveCount(2);
    await expect(highlights.locator('.se-plan')).toHaveText([free, free]);
    await expect(highlights.nth(0).locator('.overview-text')).toHaveAttribute('href', guides[0][langIndex] + '#trip-priority');
    await expect(highlights.nth(1).locator('.overview-text')).toHaveAttribute('href', guides[1][langIndex] + '#spinach-history');

    for (const guide of guides) {
      await page.goto(guide[langIndex]);
      await expect(page.locator('html')).toHaveAttribute('lang', language);
      if (guide[0] === 'household') {
        await expect(page.locator('h1')).toHaveText(language === 'en-US' ? 'Plan a week of dinners together' : 'Planeen las cenas de la semana');
        await expect(page.locator('.hh-entry-actions a').first()).toHaveAttribute('href', '#oats-substitute');
        await expect(page.locator('.hh-guide section').first()).toHaveAttribute('id', 'oats-substitute');
        await expect(page.locator('#oats-substitute h2')).toContainText(language === 'en-US' ? 'oats' : 'avena');
      }
      for (const id of guide[3]) {
        const card = page.locator('#' + id);
        await expect(card.locator('.se-plan')).toHaveText(guide[0] === 'household' ? paid : free);
        const zoom = card.locator('[data-zoom]');
        await expect(zoom).toHaveAttribute('href', new RegExp('/screens/' + language + '/' + id + '\\.webp$'));
        await card.locator('img').scrollIntoViewIfNeeded();
        expect(await card.locator('img').evaluate(async img => { await img.decode(); return img.naturalWidth; })).toBeGreaterThanOrEqual(700);
        await zoom.click();
        const enlarged = page.locator('#screen-dialog img');
        await expect(enlarged).toBeVisible();
        await expect(enlarged).toHaveAttribute('src', await zoom.evaluate(el => el.href));
        expect(await enlarged.evaluate(async img => { await img.decode(); return img.naturalWidth; })).toBeGreaterThan(900);
        await page.locator('[data-close-zoom]').click();
      }
      expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(375);
    }
  });
}
