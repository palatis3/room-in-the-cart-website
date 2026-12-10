import { expect, test } from '@playwright/test';

const locales = [
  { lang: 'en-US', home: '/', directory: '/features/', calculator: '/tools/pack-calculator/' },
  { lang: 'es-MX', home: '/es/', directory: '/es/funciones/', calculator: '/es/herramientas/comparar-paquetes/' },
];
const white = 'rgb(255, 255, 255)';

for (const { lang, home, directory, calculator } of locales) {
  test('the masthead, navigation, cards and controls keep their light appearance in ' + lang, async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 844 });
    for (const colorScheme of ['dark', 'light']) {
      await page.emulateMedia({ colorScheme });
      for (const [path, card] of [[home, '#app-features .capability-pantry'], [directory, '.fl-task'], [calculator, '.pack-calculator']]) {
        await page.goto(path);
        await expect(page.locator('html')).toHaveCSS('background-color', white);
        await expect(page.locator('.site-header')).toHaveCSS('background-color', white);
        await expect(page.locator('.site-footer')).toHaveCSS('background-color', white);
        if (path === home) {
          const pantryColor = await page.locator(card).first().evaluate(node => getComputedStyle(node).backgroundColor);
          const shopColor = await page.locator('#app-features .capability-shop').evaluate(node => getComputedStyle(node).backgroundColor);
          expect(new Set([white, pantryColor, shopColor]).size).toBe(3);
        } else {
          await expect(page.locator(card).first()).toHaveCSS('background-color', white);
        }
      }
      const price = page.locator('#pack-priceA');
      await expect(price).toHaveCSS('color-scheme', /\blight\b/);
      await expect(price).toHaveCSS('background-color', white);
      const menu = page.locator('.site-menu');
      await menu.locator(':scope > summary').click();
      await expect(menu.locator('nav')).toBeVisible();
      await expect(menu.locator('nav')).toHaveCSS('background-color', white);
    }
  });
}

test('printed worksheets and forced-color navigation respect the reader’s display mode', async ({ page, browserName }) => {
  await page.emulateMedia({ media: 'print', colorScheme: 'dark' });
  await page.goto('/tools/pack-calculator/');
  await expect(page.locator('.site-header')).toBeHidden();
  await expect(page.locator('.site-footer')).toBeHidden();
  await expect(page.locator('.pack-calculator')).toHaveCSS('background-color', white);

  if (browserName === 'chromium') {
    await page.emulateMedia({ media: 'screen', colorScheme: 'dark', forcedColors: 'active' });
    await expect(page.locator('.site-header')).toBeVisible();
    const canvas = await page.evaluate(() => {
      const sample = document.createElement('div');
      sample.style.backgroundColor = 'Canvas';
      document.body.append(sample);
      const color = getComputedStyle(sample).backgroundColor;
      sample.remove();
      return color;
    });
    await expect(page.locator('.site-header')).toHaveCSS('background-color', canvas);
    await expect(page.locator('.site-footer')).toHaveCSS('background-color', canvas);
    await expect(page.locator('.pc-result-summary')).toHaveCSS('border-top-style', 'solid');
  }
});
