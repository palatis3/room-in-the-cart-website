import { expect, test } from '@playwright/test';

const locales = [
  { name: 'en-US', home: '/', features: '/features/', meal: '/meal-planner/', list: '/grocery-list/', pantry: '/pantry-inventory/', recipe: '/recipes/' },
  { name: 'es-MX', home: '/es/', features: '/es/funciones/', meal: '/es/plan-de-comidas/', list: '/es/lista-del-super/', pantry: '/es/inventario-de-despensa/', recipe: '/es/recetas/' },
];

for (const [index, locale] of locales.entries()) {
  const other = locales[1 - index];
  const help = index ? 'https://help.roominthecart.com/support?lang=es#es' : 'https://help.roominthecart.com/support?lang=en#en';
  const paths = [locale.features + '#iphone-features', locale.features + '#fl-other-title', (index ? '/es/plan-gratis/' : '/free/') + '#compare-plans', help];
  for (const width of [320, 1280]) {
    test(`list shortcut and keyboard access to tools, guides, plans and help at ${width}px in ${locale.name}`, async ({ page }) => {
      await page.setViewportSize({ width, height: 660 });
      await page.goto(locale.recipe);
      const header = page.getByRole('banner');
      const list = header.getByRole('link', { name: index ? 'Lista del súper' : 'Grocery list', exact: true });
      await expect(list).toHaveAttribute('href', locale.list + '#worksheet');
      await expect(list).toBeInViewport({ ratio: 1 });
      const menu = header.locator('.site-menu');
      const trigger = menu.locator(':scope > summary');
      await list.focus();
      if (width === 320) {
        await page.keyboard.press('Tab');
        await expect(header.locator('.switch-lang')).toBeFocused();
        await page.keyboard.press('Tab');
        await expect(trigger).toBeFocused();
        await page.keyboard.press('Enter');
      }
      const nav = header.getByRole('navigation');
      await expect(nav.getByRole('link')).toHaveText(index ? ['Funciones para iPhone', 'Guías', 'Planes', 'Ayuda'] : ['iPhone features', 'Guides', 'Plans', 'Help']);
      await page.keyboard.press('Tab');
      await expect(nav.locator('.nav-tools > summary')).toBeFocused();
      for (const path of paths) {
        await page.keyboard.press('Tab');
        await expect(nav.locator(`a[href="${path}"]`)).toBeFocused();
      }
      await page.keyboard.press('Tab');
      await expect(menu).not.toHaveAttribute('open');
      const next = page.locator(':focus');
      await expect(next).toBeInViewport();
      expect(await next.evaluate(control => {
        const rect = control.getBoundingClientRect();
        return control.contains(document.elementFromPoint(rect.x + rect.width / 2, rect.y + rect.height / 2));
      })).toBe(true);
      await page.keyboard.press('Shift+Tab');
      if (width === 320) {
        await expect(trigger).toBeFocused();
        await page.keyboard.press('Enter');
        await page.keyboard.press('Shift+Tab');
        await expect(menu).not.toHaveAttribute('open');
      } else {
        await expect(nav.locator(`a[href="${help}"]`)).toBeFocused();
      }
      await list.press('Enter');
      await expect(page).toHaveURL(url => url.pathname === locale.list && url.hash === '#worksheet');
      await expect(page.locator('#worksheet')).toBeInViewport();
      if (width === 320) await trigger.press('Enter');
      await nav.locator(`a[href="${locale.features}#iphone-features"]`).press('Enter');
      const directory = page.locator('.fl-directory');
      for (const path of [locale.meal, locale.pantry, locale.list]) {
        await expect(directory.locator(`a[href="${path}"]`)).toBeVisible();
      }
    });
  }

  test(`compact header stays on one line and keeps the list visible in ${locale.name}`, async ({ page }) => {
    await page.goto(locale.recipe);
    await page.evaluate(() => document.fonts.ready);
    for (const width of [320, 340, 360, 368, 369, 374, 375, 376, 390, 400, 401, 449, 480, 496, 497, 768, 864, 865, 1024, 1120, 1152, 1280]) {
      await page.setViewportSize({ width, height: 740 });
      const bar = page.getByRole('banner');
      const direct = bar.locator('.list-shortcut');
      await expect(direct).toBeInViewport({ ratio: 1 });
      await expect(bar.locator('.brand')).toHaveAccessibleName('Room in the Cart');
      await expect(bar).toHaveCSS('position', 'sticky');
      const tops = await bar.locator('.brand, .list-shortcut, .switch-lang, summary:visible').evaluateAll(
        links => links.map(link => Math.round(link.getBoundingClientRect().top)));
      expect(new Set(tops).size, `header wrap at ${width}px`).toBe(1);
      if (width >= 369 && width <= 400) {
        const brand = bar.locator('.brand span');
        const shape = await brand.evaluate(el => {
          const font = getComputedStyle(el);
          return { lines: Math.round(el.getBoundingClientRect().height / parseFloat(font.lineHeight)), width: el.clientWidth };
        });
        expect(shape.lines).toBe(2);
        expect(shape.width).toBeGreaterThan(44);
        const tapWidths = await bar.locator('.list-shortcut, .switch-lang, summary:visible').evaluateAll(
          controls => controls.map(el => Math.min(el.clientHeight, el.clientWidth)));
        expect(Math.min(...tapWidths)).toBeGreaterThanOrEqual(44);
      }
    }
  });

  test(`language links preserve the current section in ${locale.name}`, async ({ page }) => {
    const sections = [
      ['home', '#tonight'], ['home', '#app-features'], ['features', '#topics'], ['features', '#talk-or-type'],
      ['features', '#feature-pantry-1'], ['meal', '#weekly-menu'], ['list', '#worksheet'], ['recipe', '#recipe-card'],
    ];
    for (const [key, fragment] of sections) {
      await page.goto(locale[key] + fragment);
      const switcher = page.locator('.switch-lang');
      await expect(switcher).toHaveAttribute('href', new RegExp(fragment + '$'));
      await switcher.click();
      await expect(page).toHaveURL(url => url.pathname === other[key] && url.hash === fragment);
      await expect(page.locator(fragment)).toBeAttached();
    }
    await page.evaluate(() => { location.hash = 'missing-section'; });
    await expect(page.locator('.switch-lang')).toHaveAttribute('href', new RegExp(locale.recipe + '$'));
  });

  test(`full-size screenshot can be explored and closed by keyboard in ${locale.name}`, async ({ page }) => {
    await page.setViewportSize({ width: 320, height: 660 });
    await page.goto(locale.list);
    const opener = page.locator('main [data-zoom]').first();
    await opener.focus();
    await page.keyboard.press('Enter');
    const viewer = page.getByRole('dialog');
    const close = viewer.locator('[data-close-zoom]');
    const fullSize = viewer.locator('[data-toggle-zoom]');
    const image = viewer.locator('img');
    await expect(close).toBeFocused();
    await image.evaluate(element => element.decode());
    const fit = await image.boundingBox();
    await page.keyboard.press('Tab');
    await expect(fullSize).toBeFocused();
    await page.keyboard.press('Enter');
    const viewport = viewer.getByRole('region');
    await expect(viewport).toBeFocused();
    await expect(fullSize).toHaveAttribute('aria-pressed', 'true');
    const pixels = await image.evaluate(element => [element.clientWidth, element.clientHeight, element.naturalWidth, element.naturalHeight]);
    expect(pixels.slice(0, 2)).toEqual(pixels.slice(2));
    expect(pixels[0]).toBeGreaterThan(fit.width * 2);

    await page.keyboard.press('End');
    await expect.poll(() => viewport.evaluate(element => element.scrollHeight - element.clientHeight - element.scrollTop)).toBeLessThan(2);
    for (let i = 0; i < Math.ceil(pixels[0] / 20); i++) await page.keyboard.press('ArrowRight');
    await expect.poll(() => viewport.evaluate(element => element.scrollWidth - element.clientWidth - element.scrollLeft)).toBeLessThan(2);
    await page.keyboard.press('Shift+Tab');
    await expect(fullSize).toBeFocused();
    await page.keyboard.press('Enter');
    await expect(fullSize).toHaveAttribute('aria-pressed', 'false');
    await page.keyboard.press('Escape');
    await expect(opener).toBeFocused();

    await page.keyboard.press('Enter');
    await expect(close).toBeFocused();
    await expect(fullSize).toHaveAttribute('aria-pressed', 'false');
    await expect(image).toHaveAttribute('alt', /\S/);
  });
}

test('Mexican pantry sections switch to the English worksheet', async ({ page }) => {
  for (const fragment of ['#despensa-mensual', '#month-heading']) {
    await page.goto(locales[1].list + fragment);
    await expect(page.locator(fragment)).toBeAttached();
    await page.locator('.switch-lang').click();
    await expect(page).toHaveURL(url => url.pathname === locales[0].list && url.hash === '#mexico-monthly-pantry');
  }
});

for (const mode of ['enabled', 'disabled', 'shared script failed']) {
  test.describe(`Navigation and worksheet printing with scripts ${mode}`, () => {
    test.use({ javaScriptEnabled: mode !== 'disabled' });

    for (const [index, locale] of locales.entries()) {
      test(`menu exit and print options work in ${locale.name}`, async ({ page }) => {
        if (mode === 'shared script failed') await page.route('**/site.js', route => route.abort());
        for (const [width, path] of [[320, locale.list], [390, locale.pantry], [1280, locale.list]]) {
          await page.setViewportSize({ width, height: 740 });
          await page.goto(path);
          const header = page.getByRole('banner');
          const menu = header.locator('.site-menu');
          if (await menu.isVisible()) {
            await menu.locator(':scope > summary').press('Enter');
            await expect(menu.locator('nav')).toBeVisible();
          }
          await header.getByRole('navigation').getByRole('link').last().focus();
          await page.keyboard.press('Tab');
          const target = page.locator(':focus');
          await expect(target).toBeInViewport();
          expect(await target.evaluate(element => {
            const box = element.getBoundingClientRect();
            return element.contains(document.elementFromPoint(box.x + box.width / 2, box.y + box.height / 2));
          })).toBe(true);
          await page.keyboard.press('Shift+Tab');
          await expect(page.locator(':focus')).toBeInViewport();
          const print = page.locator('#worksheet [data-print-guide]');
          const hint = page.locator('#worksheet [data-print-fallback]');
          if (path === locale.pantry && mode !== 'disabled') {
            await expect(print).toBeHidden();
            const quantity = page.locator('#worksheet > table tbody tr').first().getByRole('textbox').nth(1);
            await quantity.fill('8');
            await quantity.press('Tab');
          }
          if (mode === 'enabled') {
            await expect(print).toBeVisible();
            await expect(hint).toBeHidden();
            await page.evaluate(() => { window.print = () => { window.printCalls = (window.printCalls || 0) + 1; }; });
            await print.focus();
            await page.keyboard.press('Enter');
            expect(await page.evaluate(() => window.printCalls)).toBe(1);
          } else {
            await expect(print).toBeHidden();
            await expect(hint).toBeVisible();
            await expect(hint).toContainText(index ? /Imprimir/ : /Print/);
          }
        }
      });
    }
  });
}
