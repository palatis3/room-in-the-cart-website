import { expect, test } from '@playwright/test';
import { readFileSync } from 'node:fs';

const routes = JSON.parse(readFileSync(new URL('../tests/guide-routes.json', import.meta.url)));

for (const locale of ['en-US', 'es-MX']) {
  const mx = locale === 'es-MX';
  const path = en => routes.find(pair => pair['en-US'].path === en)[locale].path;

  test(`shared rice count still fits after the phone gets narrower in ${locale}`, async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 844 });
    await page.goto(path('/iphone/shared-grocery-list/'));
    const example = page.locator('.sl-jumps a').first();
    await expect(example).toHaveAccessibleName(mx ? 'Probar el ejemplo de la lista' : 'Try the shared-list example');
    await expect(example).toHaveAttribute('href', '#picking');
    await page.evaluate(() => document.fonts.ready);
    await page.locator('#request').scrollIntoViewIfNeeded();
    await page.setViewportSize({ width: 320, height: 680 });
    await page.evaluate(() => window.scrollTo(0, 0));
    const rice = page.locator('#picking');
    const legend = rice.locator('legend');
    await legend.scrollIntoViewIfNeeded();
    await expect.poll(() => page.evaluate(() => document.documentElement.scrollWidth)).toBe(320);
    const box = await legend.boundingBox();
    expect(box.x + box.width).toBeLessThanOrEqual(320);
    await rice.getByRole('checkbox').check();
    await expect(rice.locator('.sl-last strong')).toHaveText(mx ? '3 de 3 en el carrito' : '3 of 3 picked');
    expect(await page.locator('#request .sl-steps').evaluate(steps =>
      Boolean(steps.compareDocumentPosition(document.querySelector('#request .sl-choices')) & Node.DOCUMENT_POSITION_FOLLOWING)
    )).toBe(true);
  });

  test(`a direct guide link shows the access terms for its own task in ${locale}`, async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 844 });
    for (const [route, id, context] of [
      ['/iphone/recipe-organizer/', 'serve-time', '#serve-time .guide-access'],
      ['/grocery-pickup-shortages/', 'backup-dinner', '#backup-dinner .guide-access'],
      ['/iphone/grocery-price-book/', 'pb-paid', '.pb-private .pb-label'],
    ]) {
      await page.goto(path(route) + '#' + id);
      const note = page.locator(context);
      await expect(note).toBeInViewport({ ratio: 1 });
      if (id === 'pb-paid') {
        await expect(note).toContainText(mx ? /Gratis.*México.*EE. UU./ : /Free.*U.S.*Mexico/);
      } else {
        await expect(note).toContainText(mx ? /Hogar.*solo para EE. UU./ : /Household.*U.S. only/);
        if (id === 'backup-dinner') await expect(note).toContainText(mx ? /aquí.*gratis/ : /here for free/);
      }
    }
  });
}
