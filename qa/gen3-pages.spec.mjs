import { readFileSync } from 'node:fs';
import { expect, test } from '@playwright/test';

const website = 'https://roominthecart.com';
const help = 'https://help.roominthecart.com';
const locales = ['en-US', 'es-MX'];
const helpConfig = JSON.parse(readFileSync(new URL('../help-site/config.json', import.meta.url)));
const guidePairs = JSON.parse(readFileSync(new URL('../tests/guide-routes.json', import.meta.url)));

// Each link answers a specific question on arrival. Keep the existing route
// inventory as the source for translations and require coverage of new guides.
const destinations = new Map([
  ['/', 'app-features'],
  ['/features/', 'shopping'],
  ['/free/', 'free-offline-list'],
  ['/household/', 'saved-week'],
  ['/iphone/food-inventory/', 'talk-or-type'],
  ['/iphone/recipe-organizer/', 'recipe-review'],
  ['/iphone/grocery-shopping/', 'aisle-title'],
  ['/iphone/batch-cooking-planner/', 'portion-calendar'],
  ['/iphone/grocery-price-book/', 'compare-basket'],
  ['/iphone/weekly-grocery-budget/', 'budget-choices'],
  ['/iphone/shared-grocery-list/', 'picking'],
  ['/tools/pack-calculator/', 'pack-priceA'],
  ['/tools/grocery-cost-estimator/', 'trip-3-price'],
  ['/tools/pantry-restock-checklist/', 'restock-results'],
  ['/tools/second-store-trip-calculator/', 'ss-result'],
  ['/tools/recipe-scaler/', 'recipe-amounts'],
  ['/grocery-list/', 'worksheet'],
  ['/pantry-inventory/', 'worksheet'],
  ['/meal-planner/', 'ingredient-dinners'],
  ['/recipes/', 'recipe-card'],
  ['/receipt-to-pantry/', 'example'],
  ['/grocery-pickup-shortages/', 'meal-count'],
]);
const pairs = [['/', '/es/'], ...guidePairs.map(pair => locales.map(locale => pair[locale].path))];
const contact = ['/contact/', '/es/contacto/'];

test.use({ viewport: { width: 320, height: 640 }, reducedMotion: 'reduce' });

// Start each navigation with the reader's preferred text size. Resizing a long
// page after load can leave a native fragment jump aimed at its old layout.
test.beforeEach(async ({ context }) => {
  await context.addInitScript(() => {
    if (document.documentElement) {
      document.documentElement.style.fontSize = '150%';
      return;
    }
    const observer = new MutationObserver(() => {
      if (document.documentElement) {
        document.documentElement.style.fontSize = '150%';
        observer.disconnect();
      }
    });
    observer.observe(document, { childList: true });
  });
});

async function checkReaderSettings(page) {
  await page.evaluate(async () => {
    await document.fonts.ready;
    await new Promise(resolve => requestAnimationFrame(resolve));
  });
  await expect(page.locator('html')).toHaveCSS('font-size', '24px');
  expect(await page.evaluate(() => matchMedia('(prefers-reduced-motion: reduce)').matches)).toBe(true);
}

async function checkLanding(page, pair, index) {
  const response = await page.goto(pair[index]);
  expect(response.status()).toBe(200);
  await expect(page.locator('html')).toHaveAttribute('lang', locales[index]);
  await expect(page.locator('link[rel=canonical]')).toHaveAttribute('href', website + pair[index]);
  for (const [i, locale] of locales.entries()) {
    await expect(page.locator(`link[rel=alternate][hreflang="${locale}"]`))
      .toHaveAttribute('href', website + pair[i]);
  }
  await expect(page.locator('meta[name=robots]')).toHaveAttribute('content', /\bnoindex\b/i);
  await checkReaderSettings(page);
}

async function checkDestination(page, target) {
  await expect(target).toBeInViewport();
  const geometry = await target.evaluate(element => {
    const root = document.documentElement;
    const rect = element.getBoundingClientRect();
    return { left: rect.left, right: rect.right, width: root.clientWidth, overflow: root.scrollWidth - root.clientWidth };
  });
  expect(geometry.overflow).toBeLessThanOrEqual(1);
  expect(geometry.left).toBeGreaterThanOrEqual(-1);
  expect(geometry.right).toBeLessThanOrEqual(geometry.width + 1);
}

for (const pair of pairs) {
  test(`shopper can open the linked task at enlarged text in both languages on ${pair[0]}`, async ({ page }) => {
    const id = destinations.get(pair[0]);
    expect(id, 'Provide a shopper task for this route').toBeTruthy();
    for (const [index, path] of pair.entries()) {
      await test.step(path, async () => {
        await checkLanding(page, pair, index);
        const link = page.getByRole('main').locator(`a[href$="#${id}"]:visible`).first();
        await expect(link).toHaveAccessibleName(/\S/);
        await link.click();
        await checkDestination(page, page.locator('#' + id));
        if (pair[0] === '/features/') {
          await expect(page).toHaveURL(url => url.pathname === path && url.hash === '#shopping');
          await expect(page.locator('#heading-shopping')).toBeInViewport();
        }
      });
    }
  });
}

for (const [index, locale] of locales.entries()) {
  const lang = locale.slice(0, 2);
  const home = index ? '/es/' : '/';
  test(`a missing page recovers to local tools in ${locale}`, async ({ page }) => {
    const response = await page.goto(home + 'missing-gen3-page/');
    expect(response.status()).toBe(404);
    await expect(page.locator('html')).toHaveAttribute('lang', locale);
    await expect(page.locator('meta[name=robots]')).toHaveAttribute('content', /\bnoindex\b/i);
    await checkReaderSettings(page);
    const tools = index
      ? ['/es/lista-del-super/#worksheet', '/es/plan-de-comidas/#weekly-menu', '/es/herramientas/comparar-paquetes/#pack-calculator']
      : ['/grocery-list/#worksheet', '/meal-planner/#weekly-menu', '/tools/pack-calculator/#pack-calculator'];
    for (const tool of tools) {
      await page.getByRole('main').locator(`a[href="${tool}"]`).click();
      await expect(page).toHaveURL(url => url.pathname + url.hash === tool);
      await expect(page.locator(new URL(page.url()).hash)).toBeInViewport();
      await page.goBack();
    }
    const directory = index ? '/es/funciones/' : '/features/';
    await page.getByRole('main').locator(`a[href="${directory}"]`).click();
    await expect(page).toHaveURL(url => url.pathname === directory && !url.hash);
    await checkReaderSettings(page);
    await expect(page.locator('html')).toHaveAttribute('lang', locale);
    await checkDestination(page, page.locator('main h1'));
    await expect(page.locator('.fl-quick li a')).toHaveCount(3);

    // Direct links to the homepage features also work at enlarged text.
    const shared = await page.context().newPage();
    await shared.goto(home + '#app-features');
    await checkReaderSettings(shared);
    await expect(shared.locator('#overview-feature-title')).toBeInViewport();
    await shared.close();
  });

  test(`contact opens a support answer and privacy rights in ${locale}`, async ({ page }) => {
    // Use the separate help origin and its real shipped documents and CSP.
    // Only the two expected paths are fulfilled; CI never calls the live host.
    const sources = new Map(['support', 'privacy'].map(topic => [
      topic, new URL(`../help-site/public/${topic}/index.html`, import.meta.url),
    ]));
    await page.route(help + '/**', async route => {
      const topic = new URL(route.request().url()).pathname.replace(/^\/|\/$/g, '');
      const document = sources.get(topic);
      if (!document) return route.abort();
      const headerRule = helpConfig.routes.find(rule => rule.continue && rule.headers && new RegExp(rule.src).test('/' + topic));
      await route.fulfill({ contentType: 'text/html; charset=utf-8', headers: headerRule?.headers, body: readFileSync(document) });
    });
    for (const [topic, section] of [['support', 'receipt-draft'], ['privacy', 'rights']]) {
      await checkLanding(page, contact, index);
      const link = page.getByRole('main').locator(`a[href^="${help}/${topic}"]`).first();
      const response = page.waitForResponse(reply => reply.url().startsWith(help + '/' + topic));
      await link.click();
      expect((await response).headers()['x-robots-tag']).toMatch(/^noindex,\s*follow$/i);
      await expect(page).toHaveURL(url => url.origin === help && url.pathname.replace(/\/$/, '') === '/' + topic);
      const article = page.locator('article:visible');
      await expect(article).toHaveAttribute('lang', lang);
      await checkReaderSettings(page);
      const id = section + '-' + lang;
      await article.locator(`.topics a[href="#${id}"]`).click();
      await checkDestination(page, article.locator('#' + id));
    }
  });
}
