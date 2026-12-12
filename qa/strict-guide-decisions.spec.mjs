import { expect, test } from '@playwright/test';
import { readFileSync } from 'node:fs';

const routes = JSON.parse(readFileSync(new URL('../tests/guide-routes.json', import.meta.url)));
for (const locale of ['en-US', 'es-MX']) {
  const es = locale === 'es-MX';
  const path = english => routes.find(row => row['en-US'].path === english)[locale].path;
  test('the can example, live result and photo stay distinct in ' + locale, async ({ page }) => {
    await page.goto(path('/iphone/grocery-shopping/') + '#shopping-count');
    const select = page.locator('#shopping-cans');
    await expect(select).toBeVisible();
    expect((await select.boundingBox()).height).toBeGreaterThanOrEqual(44);
    await expect(page.locator('[data-shop-input]')).toContainText(es ? 'Ejemplo' : 'Example');
    await expect(page.locator('#shopping-count + p')).toContainText(es ? 'Tu lista no cambia' : 'Your list won’t change');
    for (const picked of ['0', '3', '1']) {
      await select.selectOption(picked);
      await expect(page.locator('#shopping-count')).toHaveText(es ? '¿Cuántas latas encontraste?' : 'How many cans did you find?');
      await expect(page.locator('[data-shop-picked]')).toHaveText(picked);
      await expect(page.locator('[data-shop-short]')).toHaveText(String(3 - Number(picked)));
    }
    await expect(page.locator('[data-shop-short]').locator('..')).toBeVisible();
    expect(await page.locator('[data-shop-short]').evaluate(cell => cell.parentElement.getAnimations().length)).toBe(0);
    await expect(page.locator('.shop-native-detail figcaption')).toContainText(es ? 'Ejemplo' : 'Example');
  });

  test('History opens the on-device receipt recovery steps directly in ' + locale, async ({ page }) => {
    await page.goto(es ? '/es/funciones/#records' : '/features/#records');
    const link = page.locator('#records .fl-group-intro').getByRole('link', { name: es ? /ticket o borrador de ayer/ : /yesterday’s receipt or draft/ });
    await link.click();
    await expect(page).toHaveURL(/#receipt-interruption$/);
    const guide = page.locator('#receipt-interruption');
    await expect(guide.locator('p').first()).toContainText(es ? 'Historial → Recibos y borradores' : 'History → Receipts and drafts');
    await expect(guide).toContainText(es ? 'Si saliste sin guardar' : 'If you leave without saving');
  });
}
