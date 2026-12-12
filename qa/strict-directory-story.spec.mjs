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
    // A single direct tool now appears beside the question, without a
    // second keyboard stop for the same destination in the directory.
    const useTool = tool + '#card-servings';
    const answers = page.locator('.fl-result-links a:visible, .fl-directory a:visible');
    await expect(answers).toHaveCount(1);
    await expect(answers).toHaveAttribute('data-matches', '');
    await expect(answers).toHaveAttribute('href', new URL(useTool, page.url()).href);
    await expect(page.locator('.fl-directory li:not([hidden]) > a')).toHaveCount(1);
    await expect(page.locator('#task-scaler')).toHaveAttribute('href', useTool);
    await expect(page.locator('.fl-feature:visible')).toHaveCount(0);
    await search.press('Enter');
    const direct = page.locator('[data-matches]');
    await expect(direct).toBeFocused();
    await expect(direct).toHaveAttribute('href', new URL(useTool,page.url()).href);
    await page.keyboard.press('Enter');
    await expect(page).toHaveURL(url => url.pathname + url.hash === useTool);
    await expect(page.locator('#card-servings')).toBeInViewport();
    await page.goBack();
    await expect(search).toHaveValue(query);
    await expect(answers).toHaveCount(1);
    await expect(direct).toBeVisible();
    await page.locator('[data-clear]').click();
    await expect(direct).toBeHidden();
    await expect(page.locator('#task-scaler')).toHaveAttribute('href', tool);
    await expect(page.locator('.fl-directory a:visible')).toHaveCount(20);
  });
}

for (const {locale, path} of markets) {
  test('the nine browser tools have distinct jobs and a personal dinner entry in ' + locale, async ({page}) => {
    await page.setViewportSize({width:320, height:640});
    await page.goto(path);
    await page.getByRole('searchbox').fill('xyzxyz');
    await expect(page.locator('#web-tools')).toBeHidden();
    await page.locator('.site-footer a[href$="#web-tools"]').click();
    await expect(page.locator('#web-tools')).toBeFocused();
    await expect(page.getByRole('searchbox')).toHaveValue('');
    await page.evaluate(() => { document.documentElement.style.fontSize = '200%'; });
    const groups = page.locator('.fl-tool-shelf');
    const names = locale === 'es-MX' ? ['Despensa y lista', 'Qué cocinar', 'Gastos del súper']
      : ['Pantry & list', 'What to cook', 'Grocery costs'];
    await expect(groups.getByRole('heading')).toHaveText(names);
    for (const group of await groups.all()) {
      const links = group.getByRole('link');
      await expect(links).toHaveCount(3);
      for (const link of await links.all()) await expect(link).toHaveAccessibleDescription(/.{20}/);
    }
    const all = page.locator('.fl-quick a');
    const destinations = await all.evaluateAll(links => links.map(link => link.pathname));
    expect(new Set(destinations).size).toBe(9);
    expect(destinations.every(url => url.startsWith('/es/') === (locale === 'es-MX'))).toBe(true);
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(320);
    await all.filter({hasText:locale === 'es-MX' ? 'Buscar qué cenar' : 'Find dinner'}).click();
    await expect(page.locator('#ingredient-dinners [name=available]')).toHaveCount(1);
    const quantity = page.locator('#ingredient-dinners [name=available]').first();
    await expect(quantity).toBeEnabled();
    await expect(quantity).toHaveValue('');
    await quantity.fill('3');
    await quantity.press('Tab');
    await page.goto(path + '#web-tools');
    await page.locator('.fl-quick a[href*="ingredient-dinners"]').click();
    await expect(quantity).toHaveValue('3');
  });
}

for (const {locale, path} of markets) {
  test('an early dinner quantity keeps focus while directory navigation settles in ' + locale, async ({page}) => {
    await page.goto(path + '#web-tools');
    // Assistive navigation can focus an editor without a pointer or key event.
    // Enter it before the deferred jump to the destination heading.
    await page.addInitScript(() => {
      window.addEventListener('pageshow', () => document.getElementById('wm-first-amount')?.focus(), {once:true});
    });
    await page.locator('.fl-quick a[href*="ingredient-dinners"]').click();
    const quantity = page.locator('#wm-first-amount');
    await expect(quantity).toBeEnabled();
    await page.waitForLoadState('load');
    await page.evaluate(async () => {
      await document.fonts.ready;
      await new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(() => requestAnimationFrame(resolve))));
    });
    await expect(quantity).toBeFocused();
    // Typing through the keyboard must reach the existing focus without reselecting it.
    await page.keyboard.type('3');
    await expect(quantity).toHaveValue('3');
    await page.reload();
    await expect(quantity).toHaveValue('3');
  });

  test('switching the directory dinner finder keeps each language’s own amounts from ' + locale, async ({page}) => {
    const paired = locale === 'es-MX' ? 'en-US' : 'es-MX';
    await page.goto(path + '#web-tools');
    await page.locator('.fl-quick a[href*="ingredient-dinners"]').click();
    const amounts = page.locator('#ingredient-dinners [name=available]');
    const toggle = page.locator('.switch-lang');
    await expect(amounts).toHaveCount(1);
    await expect(amounts.first()).toHaveValue('');
    await amounts.fill('3');
    await toggle.click();
    await expect(page.locator('html')).toHaveAttribute('lang', paired);
    await expect(page).toHaveURL(url => url.search === '?from=tools' && url.hash === '#ingredient-dinners');
    await expect(amounts).toHaveCount(1);
    await expect(amounts.first()).toHaveValue('');
    await amounts.fill('7');
    await toggle.click();
    await expect(page.locator('html')).toHaveAttribute('lang', locale);
    await expect(amounts).toHaveCount(1);
    await expect(amounts.first()).toHaveValue('3');
    await toggle.click();
    await expect(amounts).toHaveCount(1);
    await expect(amounts.first()).toHaveValue('7');
  });
}
