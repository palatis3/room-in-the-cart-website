import {test, expect} from '@playwright/test';

for (const [url, lang] of [['/', 'en-US'], ['/es/', 'es-MX']]) {
  test('the overview opens with a readable mobile hero and a link to its features in ' + lang, async ({page}) => {
    await page.setViewportSize({width:390, height:844});
    await page.goto(url);
    await page.evaluate(() => document.fonts.ready);
    const heading = page.getByRole('heading', {level:1});
    await expect(heading).toHaveText(lang === 'es-MX' ? '¿Qué cocino con lo que tengo?' : 'What can I make with what I have?');
    await expect(heading).toHaveCSS('font-family', /Figtree/);
    await expect(heading).toHaveCSS('font-weight', '800');
    await expect(page.locator('body')).toHaveCSS('font-family', /Figtree/);
    const start = page.getByRole('link', {name:lang === 'es-MX' ? 'Ver qué hace la app' : 'See what the app does', exact:true});
    await expect(start).toBeInViewport({ratio:1});
    await expect(start).toHaveAttribute('href', '#app-features');
    await start.click();
    await expect(page.locator('#app-features h2')).toBeInViewport();
    await expect(page.locator('main [data-dinner-demo], main [name=diners], main a[href*="tortillas="]')).toHaveCount(0);
  });

  test('a missing page offers the full localized directory including dinner, list and prices in ' + lang, async ({page}) => {
    await page.goto(url + 'no-such-dinner/');
    const missing = page.locator('.missing-page');
    await expect(missing.locator('.button')).toHaveAttribute('href', /#worksheet$/);
    await missing.locator('a[href$="#worksheet"]').click();
    await expect(page.locator('#worksheet')).toBeVisible();
    await page.goBack();
    await missing.locator('a[href$="/features/"], a[href$="/funciones/"]').click();
    await expect(page.locator('html')).toHaveAttribute('lang',lang);
    await expect(page.locator('.fl-quick li a')).toHaveCount(9);
    await expect(page.locator('.fl-quick a[href*="ingredient-dinners"]')).toBeVisible();
  });
}

for (const [lang, features, recipe, pack, planner] of [
  ['en', '/features/', '/recipes/', '/tools/pack-calculator/', '/meal-planner/'],
  ['es', '/es/funciones/', '/es/recetas/', '/es/herramientas/comparar-paquetes/', '/es/plan-de-comidas/'],
]) {
  test('standalone links and weekly checks have separate phone tap areas in ' + lang, async ({page}) => {
    await page.setViewportSize({width:320,height:600});
    for (const [path, selector, count] of [
      [features, '.fl-crumb a', 1],
      [recipe, '.cook-jumps a, .fg-recipe-shortage a[href="#example"], .fg-imports .text-link', 5],
      [pack, '.ks-pack-story a[href="#pack-priceA"]', 1],
    ]) {
      await page.goto(path);
      const links = page.locator(selector);
      await expect(links).toHaveCount(count);
      for (const link of await links.all()) {
        const rect = await link.boundingBox();
        expect(Math.min(rect.width, rect.height), selector).toBeGreaterThanOrEqual(44);
      }
    }
    await page.goto(planner);
    const item = page.locator('[data-grocery]:has([data-picked]:enabled)').first();
    const pick = item.locator('label.wm-check');
    const details = item.locator('details');
    await expect(pick).toBeVisible();
    const box = await pick.boundingBox();
    expect(Math.min(box.height,box.width)).toBeGreaterThanOrEqual(44);
    await pick.click({position:{x:40, y:24}});
    await expect(pick.locator('input')).toBeChecked();
    await expect(details).not.toHaveAttribute('open');
    await details.locator('summary').click();
    await expect(details).toHaveAttribute('open');
    await expect(pick.locator('input')).toBeChecked();
  });
}
