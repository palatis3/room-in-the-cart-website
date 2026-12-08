import { expect, test } from '@playwright/test';

const pairs = [
  ['/iphone/batch-cooking-planner/#portion-calendar', '/es/iphone/plan-de-cocina-por-lotes/#portion-calendar'],
  ['/iphone/grocery-price-book/#compare-basket', '/es/iphone/historial-de-precios-del-super/#compare-basket'],
  ['/iphone/weekly-grocery-budget/#budget-choices', '/es/iphone/presupuesto-semanal-del-super/#budget-choices'],
];

for (const [locale, index] of [['en-US', 0], ['es-MX', 1]]) {
  test(`free exercises explain local iPhone access before a shopper makes a choice in ${locale}`, async ({ page }) => {
    for (const pair of pairs) {
      await page.goto(pair[index]);
      const section = page.locator(new URL(page.url()).hash);
      const offer = section.locator('.guide-offer');
      await expect(offer).toContainText(index ? 'Prueba el ejemplo gratis' : 'Try it here for free');
      const link = offer.getByRole('link');
      await expect(link).toHaveText(index ? /En México aún no se puede contratar/ : /planned at USD 49.99 a year/);
      await expect(link).toHaveAttribute('href', index ? '/es/plan-hogar/' : '/household/');
      expect(await section.evaluate(node => {
        const notice = node.querySelector('.guide-offer');
        const firstChoice = node.querySelector('input, details, button');
        return Boolean(notice.compareDocumentPosition(firstChoice) & Node.DOCUMENT_POSITION_FOLLOWING);
      })).toBe(true);
    }
  });
}
