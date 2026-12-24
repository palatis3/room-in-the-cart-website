import { test, expect } from '@playwright/test';

const examples = [
  {
    section: '#household', target: '#budget-choices',
    en: ['/', '/iphone/weekly-grocery-budget/', /weekly grocery budget/i],
    es: ['/es/', '/es/iphone/presupuesto-semanal-del-super/', /presupuesto semanal del súper/i],
  },
  {
    section: '#freezer-inventory .food-drawers', target: '#portion-calendar',
    en: ['/iphone/food-inventory/', '/iphone/batch-cooking-planner/', /soup.*lunches and dinners/i],
    es: ['/es/iphone/inventario-de-alimentos/', '/es/iphone/plan-de-cocina-por-lotes/', /sopa.*almuerzos y cenas/i],
  },
  {
    section: '#receipt-next-trip', target: '#shopping-count',
    en: ['/receipt-to-pantry/', '/iphone/grocery-shopping/', /two of three cans/i],
    es: ['/es/del-ticket-a-la-despensa/', '/es/iphone/compras-del-super/', /dos de tres latas/i],
  },
];

for (const javaScriptEnabled of [true, false]) {
  test.describe(javaScriptEnabled ? 'touch navigation' : 'keyboard navigation without scripts', () => {
    test.use({ javaScriptEnabled, hasTouch: true, viewport: { width: 320, height: 640 } });
    for (const locale of ['en', 'es']) {
      test('links each example to the next task in ' + locale, async ({ page }) => {
        for (const { section, target, [locale]: [source, destination, name] } of examples) {
          await page.goto(source);
          const link = page.locator(section).getByRole('link', { name });
          await expect(link).toHaveAttribute('href', destination + target);
          await expect(link).toBeVisible();
          expect((await link.boundingBox()).height).toBeGreaterThanOrEqual(44);
          if (javaScriptEnabled) await link.tap();
          else await link.press('Enter');
          await expect(page).toHaveURL(url => url.pathname + url.hash === destination + target);
          const landing = page.locator(target);
          await expect(landing).toBeInViewport();
          const header = await page.getByRole('banner').boundingBox();
          expect((await landing.boundingBox()).y).toBeGreaterThanOrEqual(header.y + header.height - 1);
        }
      });
    }
  });
}
