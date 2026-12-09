import { expect, test } from '@playwright/test';
import { readFileSync } from 'node:fs';

const families = JSON.parse(readFileSync(new URL('../tests/guide-routes.json', import.meta.url)));
const locales = ['en-US', 'es-MX'];

for (const locale of locales) {
  test(`interior mastheads share the directory type hierarchy across ${locale} routes`, async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 844 });
    test.setTimeout(60_000);
    const home = locale === 'en-US' ? '/' : '/es/';
    await page.goto(locale === 'en-US' ? '/features/' : '/es/funciones/');
    const reference = await page.locator('main h1').evaluate(heading => {
      const style = getComputedStyle(heading);
      return {
        face: style.fontFamily,
        weight: style.fontWeight,
        tracking: parseFloat(style.letterSpacing) / parseFloat(style.fontSize),
        accent: getComputedStyle(heading.querySelector('em')).color,
      };
    });
    const routes = families.map(pair => pair[locale].path);
    routes.push(locale === 'en-US' ? '/contact/' : '/es/contacto/', home + 'unavailable-gen4/');
    for (const url of routes) {
      await test.step(url, async () => {
        await page.goto(url);
        const heading = page.getByRole('main').getByRole('heading', { level: 1 });
        const type = await heading.evaluate(async element => {
          await document.fonts.ready;
          const title = getComputedStyle(element);
          const bounds = element.getBoundingClientRect();
          const root = document.documentElement;
          return {
            face: title.fontFamily, weight: title.fontWeight,
            tracking: parseFloat(title.letterSpacing) / parseFloat(title.fontSize),
            accent: element.querySelector('em') && getComputedStyle(element.querySelector('em')).color,
            ratio: parseFloat(title.fontSize) / parseFloat(getComputedStyle(root).fontSize),
            left: bounds.left, right: bounds.right, width: root.clientWidth,
          };
        });
        expect(type.face).toBe(reference.face);
        expect(type.weight).toBe(reference.weight);
        expect(type.tracking).toBeCloseTo(reference.tracking, 3);
        if (families.some(pair => pair[locale].path === url)) expect(type.accent).toBe(reference.accent);
        expect(type.ratio).toBeGreaterThanOrEqual(2);
        expect(type.left).toBeGreaterThanOrEqual(0);
        expect(type.right).toBeLessThanOrEqual(type.width + 1);
      });
    }
  });
}

for (const [locale, home] of [['en-US', '/'], ['es-MX', '/es/']]) {
  test(`feature links reflow and open the pantry guide at enlarged text in ${locale}`, async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 844 });
    await page.goto(home + '#app-features');
    await expect(page.locator('#overview-feature-title')).toBeInViewport();
    const links = page.locator('#app-features h3 a');
    await expect(links).toHaveCount(4);
    for (const width of [390, 320]) {
      await page.setViewportSize({ width, height: 844 });
      await page.evaluate(value => { document.documentElement.style.fontSize = value; }, width === 320 ? '200%' : '100%');
      const cards = await links.evaluateAll(elements => elements.map(link => {
        const box = link.getBoundingClientRect();
        const note = link.closest('li').querySelector('p').getBoundingClientRect();
        return { left: box.left, right: box.right, height: box.height, bottom: box.bottom, noteTop: note.top };
      }));
      for (const card of cards) {
        expect(card.height).toBeGreaterThanOrEqual(44);
        expect(card.left).toBeGreaterThanOrEqual(0);
        expect(card.right).toBeLessThanOrEqual(width + 1);
        expect(card.noteTop).toBeGreaterThanOrEqual(card.bottom - 1);
      }
      expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(width + 1);
    }
    await links.first().press('Enter');
    await expect(page).toHaveURL(url => url.pathname === (locale === 'en-US' ? '/iphone/food-inventory/' : '/es/iphone/inventario-de-alimentos/'));
    await expect(page.getByRole('main').getByRole('heading', { level: 1 })).toBeVisible();
  });
}

async function textContrast(locator) {
  return locator.evaluate(element => {
    function luminance(rgb) {
      const channels = rgb.match(/[\d.]+/g).slice(0, 3).map(value => {
        const s = Number(value) / 255;
        return s <= .04045 ? s / 12.92 : ((s + .055) / 1.055) ** 2.4;
      });
      return .2126 * channels[0] + .7152 * channels[1] + .0722 * channels[2];
    }
    let surface = element;
    while (getComputedStyle(surface).backgroundColor === 'rgba(0, 0, 0, 0)') {
      surface = surface.parentElement;
    }
    const foreground = luminance(getComputedStyle(element).color);
    const background = luminance(getComputedStyle(surface).backgroundColor);
    return (Math.max(foreground, background) + .05) / (Math.min(foreground, background) + .05);
  });
}

test('prices and the labels on native examples are legible in both themes', async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 700 });
  for (const colorScheme of ['light', 'dark']) {
    await page.emulateMedia({ colorScheme });
    await page.goto('/tools/pack-calculator/');
    await page.evaluate(() => { document.documentElement.style.fontSize = '150%'; });
    const amount = page.locator('.pc-metric strong');
    await expect(amount).toBeVisible();
    expect(await textContrast(amount)).toBeGreaterThanOrEqual(4.5);
    // The cents belong on the same line as the dollars at enlarged text.
    const amountLines = await amount.evaluate(element => {
      const range = document.createRange();
      range.selectNodeContents(element);
      return new Set(Array.from(range.getClientRects(), rect => rect.top)).size;
    });
    expect(amountLines).toBe(1);
    await expect(amount).toHaveCSS('font-variant-numeric', /tabular-nums/);
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(321);

    for (const [route, label] of [
      ['/iphone/recipe-organizer/', '.rg-handoff-context .rg-eyebrow'],
      ['/iphone/shared-grocery-list/', '.sl-ticket .sl-kicker'],
      ['/grocery-pickup-shortages/', '.pickup-backup-intro .pickup-kicker'],
    ]) {
      await page.goto(route);
      expect(await textContrast(page.locator(label)), route).toBeGreaterThanOrEqual(4.5);
    }
  }
});

test('the calculator illustration loads only when there is room beside the working controls', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto('/tools/pack-calculator/', { waitUntil: 'networkidle' });
  await expect(page.locator('.pc-metric')).toBeInViewport();
  const requestedArt = () => page.evaluate(() => performance.getEntriesByType('resource')
    .map(entry => new URL(entry.name).pathname.split('/').pop())
    .filter(name => name === 'pantry-spots-510.webp' || name.startsWith('chapter-grocery-packs')));
  expect(await requestedArt()).toEqual([]);
  await page.setViewportSize({ width: 1280, height: 850 });
  await expect.poll(requestedArt).toEqual(['pantry-spots-510.webp']);
  await expect(page.locator('.pc-metric')).toBeInViewport();
});
