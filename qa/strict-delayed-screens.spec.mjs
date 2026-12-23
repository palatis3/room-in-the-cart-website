import { expect, test } from '@playwright/test';
import { readFileSync } from 'node:fs';

const routes = JSON.parse(readFileSync(new URL('../tests/guide-routes.json', import.meta.url)));
const proofPages = [
  '/iphone/food-inventory/', '/grocery-pickup-shortages/', '/iphone/shared-grocery-list/',
  '/iphone/grocery-shopping/', '/iphone/grocery-price-book/', '/iphone/recipe-organizer/',
  '/features/',
];

// Measure positions in document space. Scroll anchoring can keep a button
// apparently steady even as a late photo moves the actual pointer target.
function controls() {
  return [...document.querySelectorAll('main button, main input, main a:not([data-zoom]), footer')]
    .filter(el => el.offsetWidth && el.offsetHeight)
    .map(el => [el.id || el.name || el.innerText.trim().slice(0, 32),
      Math.round(el.getBoundingClientRect().top + scrollY)]);
}

for (const locale of ['en-US', 'es-MX']) {
  const path = slug => routes.find(pair => pair['en-US'].path === slug)[locale].path;

  test('late screenshots reserve space before the shopper taps in ' + locale, async ({ page }) => {
    await page.setViewportSize({width:370,height:740});
    for (const slug of proofPages) await test.step(path(slug), async () => {
      let release;
      const gate = new Promise(resolve => { release = resolve; });
      const screenshots = '**/screens/**';
      await page.route(screenshots, async route => {
        await gate;
        await route.continue();
      });
      try {
        await page.goto(path(slug), {waitUntil:'domcontentloaded'});
        await page.evaluate(async () => {
          document.documentElement.style.fontSize = '125%';
          // fonts.ready can wait on deliberately stalled images in WebKit.
          await Promise.all(['600 18px Figtree','800 22px Bitter'].map(face => document.fonts.load(face)));
          await new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve)));
        });
        const images = page.locator('main img[src*="/screens/"]:visible');
        // The feature carousel uses its text fallback until the first frame loads.
        if (slug !== '/features/') {
          expect(await images.count()).toBeGreaterThan(0);
          expect(await images.evaluateAll(items => items.filter(img =>
            !img.naturalWidth && img.offsetHeight < 32).map(img => img.src))).toEqual([]);
        }
        const before = await page.evaluate(controls);
        release();
        await page.evaluate(async () => {
          const items = [...document.querySelectorAll('main img[src*="/screens/"]')];
          await Promise.all(items.map(img => { img.loading = 'eager'; return img.decode(); }));
          await document.fonts.ready;
          await new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve)));
        });
        const after = await page.evaluate(controls);
        expect(after.map(([label]) => label)).toEqual(before.map(([label]) => label));
        expect(after.filter(([,top],i) => Math.abs(top - before[i][1]) > 2)).toEqual([]);
        if (slug === '/iphone/food-inventory/') {
          await page.locator('[data-food-use]').click();
          await expect(page.locator('[data-food-free]')).toHaveText('4');
        }
      } finally {
        release();
        await page.unroute(screenshots);
      }
    });
  });

  test('full receipt and pantry details explain store wording and codes only where relevant in ' + locale, async ({page}) => {
    await page.setViewportSize({width:320, height:640});
    for (const [route, expected] of [
      ['/receipt-to-pantry/', locale === 'es-MX' ? /frijoles negros.*ticket/ : /black beans.*receipt/],
      ['/iphone/food-inventory/', locale === 'es-MX' ? /Espinacas.*lote/ : /Spinach.*batch/],
    ]) {
      await page.goto(path(route));
      const link = page.locator('[data-zoom-note]').first();
      await link.focus();
      await link.press('Enter');
      const dialog = page.locator('#screen-dialog');
      await expect(dialog.locator('#screen-note')).toHaveText(expected);
      await expect(dialog.locator('#screen-note')).toBeInViewport();
      await dialog.locator('[data-toggle-zoom]').click();
      await expect(dialog.locator('#screen-note')).toBeHidden();
      await page.keyboard.press('Escape');
      await expect(dialog).toBeHidden();
      const plain = page.locator('a[data-zoom]:not([data-zoom-note]):visible').first();
      await plain.press('Enter');
      await expect(dialog).toBeVisible();
      await expect(dialog.locator('#screen-note')).toHaveText('');
    }
  });
}
