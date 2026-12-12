import {expect, test} from '@playwright/test';

async function expectOneLine(locator, text) {
  await expect(locator).toContainText(text);
  const fragments = await locator.evaluate((element, value) => {
    const node = element.firstChild;
    const start = node.textContent.indexOf(value);
    const range = document.createRange();
    range.setStart(node, start);
    range.setEnd(node, start + value.length);
    return range.getClientRects().length;
  }, text);
  expect(fragments).toBe(1);
}

for (const es of [false, true]) {
  for (const width of [390, 320]) {
    test('enlarged receipt amounts and directory words stay whole at ' + width + ' in ' + (es ? 'es-MX' : 'en-US'), async ({page}) => {
      await page.setViewportSize({width, height:844});
      await page.emulateMedia({reducedMotion:'reduce'});
      await page.goto(es ? '/es/del-ticket-a-la-despensa/' : '/receipt-to-pantry/');
      for (const control of await page.locator('[data-receipt-input] select').all()) {
        await expect(control).toBeVisible();
        expect((await control.boundingBox()).height).toBeGreaterThanOrEqual(44);
      }
      await page.evaluate(() => { document.documentElement.style.fontSize = '32px'; });
      await page.evaluate(() => document.fonts.ready);
      await page.locator('#receipt-cans').selectOption('2');
      await expectOneLine(page.locator('[data-receipt-stored]'), es ? '2 latas' : '2 cans');
      await expectOneLine(page.locator('[data-avocados-stored]'), es ? '3 aguacates' : '3 avocados');
      expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(width);

      await page.goto((es ? '/es/funciones/' : '/features/') + '#web-tools');
      await page.evaluate(() => { document.documentElement.style.fontSize = '32px'; });
      await page.evaluate(() => document.fonts.ready);
      await expectOneLine(page.locator('#fl-web-title'), es ? 'Herramientas' : 'Free');
      expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(width);
    });
  }
}
