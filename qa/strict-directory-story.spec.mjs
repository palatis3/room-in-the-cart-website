import { readFileSync } from 'node:fs';
import { expect, test } from '@playwright/test';

const routes = JSON.parse(readFileSync(new URL('../tests/guide-routes.json', import.meta.url)));
const markets = [
  { locale: 'en-US', path: '/features/', query: 'recipe serving calculator', tool: '/tools/recipe-scaler/',
    kinds: ['Free web tools', 'iPhone guides', 'Plans'] },
  { locale: 'es-MX', path: '/es/funciones/', query: 'calculadora de porciones', tool: '/es/herramientas/calculadora-de-porciones/',
    kinds: ['Herramientas web gratis', 'Guías para iPhone', 'Planes'] },
];

for (const {locale, path, query, tool, kinds} of markets) {
  test.describe('Browse without JavaScript in ' + locale, () => {
    test.use({ javaScriptEnabled: false, viewport: { width: 320, height: 640 } });
    test('every destination is a visible link under a task and a type', async ({page}) => {
      await page.goto(path);
      const directory = page.getByRole('main').locator('.fl-directory');
      const expected = routes.map(row => row[locale].path).filter(url => url !== path).sort();
      const links = directory.locator('a:visible');
      expect(await links.evaluateAll(items => items.map(item => item.getAttribute('href')).sort())).toEqual(expected);
      for (const [index, kind] of kinds.entries()) {
        const section = directory.locator('.fl-kind').filter({has: page.getByRole('heading', { name: kind, exact: true })});
        await expect(section.getByRole('link')).toHaveCount([9, 9, 2][index]);
      }
      await expect(directory.locator('.fl-task > h2')).toHaveCount(3);
      await expect(page.getByRole('searchbox')).toHaveCount(0);
      expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(320);
    });
  });

  test('search a browser tool by name and follow it by keyboard in ' + locale, async ({page}) => {
    await page.goto(path);
    const search = page.getByRole('searchbox');
    await search.fill(query);
    const result = page.locator('.fl-directory a:visible');
    await expect(result).toHaveCount(1);
    await expect(result).toHaveAttribute('href', tool);
    await expect(page.locator('.fl-feature:visible')).toHaveCount(0);
    await search.press('Enter');
    await expect(result).toBeFocused();
    await page.keyboard.press('Enter');
    await expect(page).toHaveURL(url => url.pathname === tool);
    await page.goBack();
    await expect(search).toHaveValue(query);
    await page.locator('[data-clear]').click();
    await expect(page.locator('.fl-directory a:visible')).toHaveCount(20);
  });
}
