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
      await expect(offer).toContainText(index ? /EE. UU. por USD 49.99 al año.*México aún no se puede contratar/ : /USD 49.99 a year in the U.S.*unavailable in Mexico/);
      await expect(link).toHaveText(index ? 'Compara los planes' : 'Compare plans');
      await expect(link).toHaveAttribute('href', index ? '/es/plan-gratis/#compare-plans' : '/free/#compare-plans');
      expect(await section.evaluate(node => {
        const notice = node.querySelector('.guide-offer');
        const firstChoice = node.querySelector('input, details, button');
        return Boolean(notice.compareDocumentPosition(firstChoice) & Node.DOCUMENT_POSITION_FOLLOWING);
      })).toBe(true);
    }
  });
}

for (const [locale, paths, cue, checkout] of [
  ['en-US', ['/free/#free-share-list','/household/#hh-free-picking'], 'Choose adult and rows', 'Only the assigned shopper checks out.'],
  ['es-MX', ['/es/plan-gratis/#free-share-list','/es/plan-hogar/#hh-free-picking'], 'Elegir la persona y los artículos', 'Solo paga quien tiene la compra a su cargo.'],
]) {
  test(`both plan pages give the same sharing cue and checkout owner in ${locale}`, async ({page}) => {
    const answers = [];
    for (const path of paths) {
      await page.goto(path);
      const answer = page.locator(new URL(page.url()).hash).locator('p').first();
      await expect(answer).toBeVisible();
      await expect(answer).toContainText(cue);
      await expect(answer).toContainText(checkout);
      answers.push(await answer.innerText());
    }
    expect(answers[1]).toBe(answers[0]);
  });
}
