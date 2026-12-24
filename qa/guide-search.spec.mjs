import { expect, test } from '@playwright/test';

const sections = [
  ['/tools/pantry-restock-checklist/', '/es/herramientas/que-falta-en-la-despensa/', 'restock'],
  ['/grocery-list/', '/es/lista-del-super/', 'list'],
  ['/pantry-inventory/', '/es/inventario-de-despensa/', 'pantry'],
  ['/meal-planner/', '/es/plan-de-comidas/', 'meals'],
  ['/contact/', '/es/contacto/', 'contact'],
  ["/tools/second-store-trip-calculator/", "/es/herramientas/conviene-ir-a-otra-tienda/", "secondstore"],
  ['/recipes/', '/es/recetas/', 'recipes'],
  ['/receipt-to-pantry/', '/es/del-ticket-a-la-despensa/', 'receipt'],
  ['/tools/pack-calculator/', '/es/herramientas/comparar-paquetes/', 'calculator'],
  ['/tools/grocery-cost-estimator/', '/es/herramientas/calcular-gasto-del-super/', 'estimate'],
  ["/iphone/batch-cooking-planner/", "/es/iphone/plan-de-cocina-por-lotes/", "batch"],
  ["/iphone/grocery-price-book/", "/es/iphone/historial-de-precios-del-super/", "pricebook"],
  ["/iphone/weekly-grocery-budget/", "/es/iphone/presupuesto-semanal-del-super/", "period"],
  ["/iphone/shared-grocery-list/", "/es/iphone/lista-del-super-compartida/", "shared"],
  ['/features/', '/es/funciones/', 'features'],
  ['/free/', '/es/plan-gratis/', 'free'],
  ['/household/', '/es/plan-hogar/', 'household'],
  ['/iphone/food-inventory/', '/es/iphone/inventario-de-alimentos/', 'food'],
  ['/iphone/recipe-organizer/', '/es/iphone/organizador-de-recetas/', 'library'],
  ['/iphone/grocery-shopping/', '/es/iphone/compras-del-super/', 'shopping'],
];

for (const [localeIndex, locale] of ['en-US', 'es-MX'].entries()) {
  test(`feature search finds a task by keyboard and restores the directory in ${locale}`, async ({ page }) => {
    await page.setViewportSize({ width: 320, height: 568 });
    await page.goto(localeIndex ? '/es/funciones/' : '/features/');
    const search = page.getByRole('search');
    const input = search.getByRole('searchbox');
    const clear = search.locator('[data-clear]');
    const initial = await page.locator('.fl-feature[open] summary').evaluateAll(items => items.map(item => item.id));
    const total = await page.locator('.fl-feature').count();
    await expect(search.getByRole('status')).toContainText(String(total));
    // An alternate word and an unaccented spelling both lead to the native dictation task.
    await input.fill(localeIndex ? 'microfono' : 'microphone');
    const result = page.locator('#talk-or-type');
    await expect(result).toBeVisible();
    await expect(result).toHaveAttribute('open');
    await input.press('Enter');
    await expect(result.locator('summary')).toBeFocused();
    for (const [words, id, path] of [
      [localeIndex ? 'qué falta en la despensa' : 'pantry restock', 'restock-staples', localeIndex ? '/es/herramientas/que-falta-en-la-despensa/' : '/tools/pantry-restock-checklist/'],
      [localeIndex ? 'escáner de recetas' : 'recipe scanner', 'save-recipe-from-photo', localeIndex ? '/es/recetas/' : '/recipes/'],
      [localeIndex ? 'escanear ticket' : 'receipt scanner', 'review-receipt-photo', localeIndex ? '/es/del-ticket-a-la-despensa/' : '/receipt-to-pantry/'],
    ]) {
      await input.fill(words);
      const match = page.locator('#' + id);
      await expect(match).toBeVisible();
      await input.press('Enter');
      await expect(match.locator('summary')).toBeFocused();
      await expect(match.locator('a').first()).toHaveAttribute('href', new RegExp('^' + path + '(#|$)'));
    }
    await input.fill(localeIndex ? 'arroz' : 'rice');
    await expect(page.locator('.fl-feature:visible').first()).toBeVisible();
    if (!localeIndex) {
      await expect(page.getByRole('heading', {name: 'Choose two adult planners'})).toBeHidden();
    }
    await input.fill('xqz784');
    await expect(search.getByRole('status')).toContainText(localeIndex ? 'No se encontraron' : 'No matching');
    await expect(page.locator('.fl-feature:visible')).toHaveCount(0);
    await clear.focus();
    await clear.press('Enter');
    await expect(input).toBeFocused();
    await expect(input).toHaveValue('');
    await expect(page.locator('.fl-feature:visible')).toHaveCount(total);
    expect(await page.locator('.fl-feature[open] summary').evaluateAll(items => items.map(item => item.id))).toEqual(initial);
  });

  test(`the directory locates tab tasks, help and scoped planning in ${locale}`, async ({ page }) => {
    const es = Boolean(localeIndex);
    await page.goto(es ? '/es/funciones/' : '/features/');
    const menu = page.locator('.fl-topic-nav');
    for (const [id, name] of [
      ['pantry', es ? 'Despensa' : 'Pantry'], ['shopping', es ? 'Compras' : 'Shop'],
      ['recipes', es ? 'Cenas' : 'Dinners'], ['records', es ? 'Historial' : 'History'],
      ['settings', es ? 'Configuración' : 'Settings'],
    ]) {
      const topic = menu.locator(`a[href="#${id}"]`);
      // Keep the tab name available when the card title and iPhone tab differ.
      if ((!es && id === 'recipes') || (es && id === 'settings')) {
        await expect(topic).toHaveAccessibleDescription(new RegExp(name));
      } else {
        await expect(topic).toHaveAccessibleName(new RegExp(name));
      }
    }
    for (const stem of ['pantry', 'dinners', 'shop']) {
      const imageLink = page.locator(`.fl-screen[href$="/${locale}/build15-${stem}-1000.webp"]`);
      await expect(imageLink).toHaveCount(1);
      const screenshot = imageLink.locator('img');
      await screenshot.scrollIntoViewIfNeeded();
      await expect.poll(() => screenshot.evaluate(el => el.complete && el.naturalWidth > 0)).toBe(true);
    }
    const search = page.getByRole('searchbox');
    for (const [query, id] of [
      [es ? 'lista de mandado por pasillo' : 'grocery list by aisle', 'list-by-aisle'],
      [es ? 'corrección de ortografía' : 'spelling correction', 'spelling'],
      [es ? 'comparación de paquetes' : 'pack comparison', 'saved-comparisons'],
      [es ? 'tres cenas' : 'three dinners', 'plan-three-dinners'],
    ]) {
      await search.fill(query);
      await expect(page.locator('#' + id)).toBeVisible();
      await expect(page.locator('#' + id)).toHaveAttribute('open');
    }
    await search.fill('');
    await page.locator('#shared-grocery-list > summary').click();
    await expect(page.locator('#shared-grocery-list .fl-access')).toContainText(es ? 'EE. UU.' : 'U.S.');
  });

  test(`pantry inventory leads directly to dinner ingredient selection in ${locale}`, async ({ page }) => {
    const inventory = localeIndex ? '/es/inventario-de-despensa/' : '/pantry-inventory/';
    const planner = localeIndex ? '/es/plan-de-comidas/' : '/meal-planner/';
    await page.goto(inventory);
    const next = page.locator('.fg-tool-grid').getByRole('link', { name: localeIndex ? /buscar una cena con lo que tengo/i : /find dinner with my food/i });
    await expect(next).toHaveAttribute('href', planner + '?from=pantry#ingredient-dinners');
    await next.click();
    await expect(page).toHaveURL(url => url.pathname === planner && url.hash === '#ingredient-dinners');
    await expect(page.locator('#ingredient-dinners')).toBeInViewport();
  });

  test(`specific social cards and the finished recipe image in ${locale}`, async ({ page }) => {
    const previews = new Set();
    for (const route of sections) {
      await page.goto(route[localeIndex]);
      const og = await page.locator('meta[property="og:image"]').getAttribute('content');
      expect(new URL(og).hostname).toBe('roominthecart.com');
      expect(og).toMatch(new RegExp('/share-' + route[2] + '-' + locale + '\\.jpg$'));
      previews.add(og);
      await expect(page.locator('meta[name="twitter:image"]')).toHaveAttribute('content', og);
      await expect(page.locator('meta[property="og:image:alt"]')).toHaveAttribute('content', /\S/);
      const size = await page.evaluate(async url => {
        const image = new Image();
        image.src = new URL(url).pathname;
        await image.decode();
        return [image.naturalWidth, image.naturalHeight];
      }, og);
      expect(size).toEqual([1200, 630]);
    }
    expect(previews.size).toBe(sections.length);
    await page.goto(sections.find(route => route[2] === 'recipes')[localeIndex]);
    const card = page.locator('#recipe-card');
    const recipe = JSON.parse(await card.locator('script[type="application/ld+json"]').textContent());
    const photo = card.locator('figure img.fg-finished-dish');
    const scenes = card.locator('#cook-method li img');
    await expect(scenes).toHaveCount(4);
    expect(await scenes.evaluateAll(images => images.map(im => im.getAttribute('src'))))
      .toEqual(recipe.recipeInstructions.map(step => new URL(step.image).pathname));
    for (const scene of await scenes.all()) await expect(scene).toHaveAttribute('alt', /\S/);
    await expect(photo).toBeVisible();
    await expect(photo).toHaveAttribute('alt', /\S/);
    expect(new URL(recipe.image).pathname).toBe(await photo.getAttribute('src'));
    expect(recipe.image).toMatch(/^https:\/\/roominthecart\.com\/assets\/(?:.+\/)?tomato-eggs\.webp$/);
    await expect(card.locator('figcaption')).toContainText(localeIndex ? /sugerencia de presentación/i : /serving illustration/i);
  });
}

test('Mexican pantry quantities update per person and day and print with their assumptions', async ({ page }) => {
  await page.goto('/es/lista-del-super/#despensa-mensual');
  const tool = page.locator('#despensa-mensual');
  const beans = tool.getByRole('row', { name: /frijol seco/i }).locator('[data-month-total]');
  const egg = tool.getByRole('row', { name: /huevo/i }).locator('[data-month-total]');
  await expect(beans).toHaveText('2.1 kg');
  await expect(egg).toHaveText('30 piezas');
  await tool.getByLabel('Personas en casa').fill('1');
  await tool.getByLabel('Días', { exact: true }).fill('28');
  await tool.locator('#mes-frijol').fill('50');
  await tool.getByRole('button', { name: 'Calcular cantidades' }).click();
  await expect(beans).toHaveText('1.4 kg');
  await expect(egg).toHaveText('14 piezas');
  await expect(tool.getByRole('status')).toContainText('1 persona durante 28 días');
  await tool.locator('#mes-frijol').fill('');
  await expect(beans).toHaveText('—');
  await tool.locator('#mes-frijol').fill('0');
  await expect(beans).toHaveText('0 kg');
  await page.evaluate(() => { window.print = () => {}; });
  await tool.getByRole('button', { name: 'Imprimir despensa mensual' }).click();
  await page.emulateMedia({ media: 'print' });
  await expect(tool).toBeVisible();
  await expect(tool.getByText('0 g', { exact: true })).toBeVisible();
  await expect(page.locator('#worksheet')).toBeHidden();
});

test('large-text Mexican pantry print heading and button wrap only at word boundaries', async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 844 });
  const cdp = await page.context().newCDPSession(page);
  await cdp.send('Page.setFontSizes', { fontSizes: { standard: 32, fixed: 26 } });
  await page.goto('/es/inventario-de-despensa/');
  await expect(page.locator('html')).toHaveCSS('font-size', '32px');
  await page.evaluate(() => document.fonts.ready);
  const inventory = page.locator('#worksheet');
  await expect(inventory.locator('[data-print-guide]')).toBeHidden();
  await inventory.locator('tbody tr').first().getByRole('textbox').nth(1).fill('8');
  await expect(inventory.locator('[data-print-guide]')).toBeVisible();
  for (const target of ['#worksheet-title', '#worksheet [data-print-guide]']) {
    const metrics = await page.locator(target).evaluate(el => {
      const text = el.firstChild;
      const allLines = new Set();
      const broken = [];
      for (const match of text.textContent.matchAll(/\S+/gu)) {
        const range = new Range();
        range.setStart(text, match.index);
        range.setEnd(text, match.index + match[0].length);
        const rects = Array.from(range.getClientRects());
        if (rects.length > 1) broken.push(match[0]);
        for (const rect of rects) allLines.add(Math.round(rect.top));
      }
      const { left, right } = el.getBoundingClientRect();
      return { broken, lines: allLines.size, left, right };
    });
    expect(metrics.broken).toEqual([]);
    expect(metrics.left).toBeGreaterThanOrEqual(6);
    expect(metrics.right).toBeLessThanOrEqual(314);
    if (target.includes('print')) expect(metrics.lines).toBeLessThanOrEqual(2);
  }
});

test.describe('monthly pantry without scripts', () => {
  test.use({ javaScriptEnabled: false });

  test('the full worked month and calculation assumptions remain readable', async ({ page }) => {
    await page.goto('/es/lista-del-super/#despensa-mensual');
    const tool = page.locator('#despensa-mensual');
    await expect(tool.getByRole('table')).toBeVisible();
    await expect(tool.locator('tbody tr')).toHaveCount(6);
    await expect(tool.locator('tbody tr').first()).toContainText('2.1 kg');
    await expect(tool.locator('.fg-month-example')).toContainText('35 g de frijol × 2 personas × 30 días');
    await expect(tool.getByRole('spinbutton')).toHaveCount(0);
  });
});
