import { expect, test } from '@playwright/test';

const locales = [
  { name: 'en-US', home: '/', features: '/features/', meal: '/meal-planner/', list: '/grocery-list/', pantry: '/pantry-inventory/', recipe: '/recipes/' },
  { name: 'es-MX', home: '/es/', features: '/es/funciones/', meal: '/es/plan-de-comidas/', list: '/es/lista-del-super/', pantry: '/es/inventario-de-despensa/', recipe: '/es/recetas/' },
];

for (const [index, locale] of locales.entries()) {
  const other = locales[1 - index];
  for (const width of [320, 1280]) {
    test(`menu exposes the planner and worksheets and closes on Tab at ${width}px in ${locale.name}`, async ({ page }) => {
      await page.setViewportSize({ width, height: 660 });
      await page.goto(locale.recipe);
      const menu = page.locator('.site-menu:visible, .tool-menu:visible');
      const trigger = menu.locator(':scope > summary');
      await trigger.focus();
      await page.keyboard.press('Enter');
      if (width === 320) {
        await menu.locator('[data-group=tools] summary').click();
      }
      for (const href of [locale.meal + '#weekly-menu', locale.list + '#worksheet', locale.pantry + '#worksheet']) {
        await expect(menu.locator(`a[href="${href}"]`)).toBeVisible();
      }

      await menu.locator('a').last().focus();
      await page.keyboard.press('Tab');
      await expect(menu).not.toHaveAttribute('open');
      const next = page.locator(':focus');
      await expect(next).toBeInViewport();
      expect(await next.evaluate(control => {
        const rect = control.getBoundingClientRect();
        return control.contains(document.elementFromPoint(rect.x + rect.width / 2, rect.y + rect.height / 2));
      })).toBe(true);
      await page.keyboard.press('Shift+Tab');
      await expect(trigger).toBeFocused();
      await page.keyboard.press('Enter');
      await page.keyboard.press('Shift+Tab');
      await expect(menu).not.toHaveAttribute('open');
    });
  }

  test(`language links preserve the current section in ${locale.name}`, async ({ page }) => {
    const sections = [
      ['home', '#tour'], ['home', '#guides'], ['features', '#topics'], ['features', '#talk-or-type'],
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

test('Spanish-only pantry sections switch to the English grocery list', async ({ page }) => {
  for (const fragment of ['#despensa-mensual', '#month-heading']) {
    await page.goto(locales[1].list + fragment);
    await expect(page.locator(fragment)).toBeAttached();
    await page.locator('.switch-lang').click();
    await expect(page).toHaveURL(url => url.pathname === locales[0].list && url.hash === '');
  }
});
