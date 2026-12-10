import { expect, test } from '@playwright/test';

const markets = [
  {
    locale: 'en-US', home: '/', pickup: '/grocery-pickup-shortages/', meals: '/meal-planner/',
    shared: '/iphone/shared-grocery-list/', household: '/household/', list: '/grocery-list/',
    packs: '/tools/pack-calculator/', trip: '/tools/grocery-cost-estimator/', restock: '/tools/pantry-restock-checklist/',
    featuresLabel: 'iPhone features', packLabel: /unit prices and checkout totals/i, tripLabel: /estimate one grocery trip/i,
    finder: /ingredients that arrived/i, copy: /how to text a copy on iPhone/i,
    localList: /my list in this browser/i, availability: /U.S. and Mexico.*eligible U.S. household.*permission for the trip/i,
    packDescription: /whole packs.*checkout/i, tripDescription: /one grocery trip.*your store prices/i,
  },
  {
    locale: 'es-MX', home: '/es/', pickup: '/es/compra-del-super-incompleta/', meals: '/es/plan-de-comidas/',
    shared: '/es/iphone/lista-del-super-compartida/', household: '/es/plan-hogar/', list: '/es/lista-del-super/',
    packs: '/es/herramientas/comparar-paquetes/', trip: '/es/herramientas/calcular-gasto-del-super/', restock: '/es/herramientas/que-falta-en-la-despensa/',
    featuresLabel: 'Funciones para iPhone', packLabel: /precio unitario y el total/i, tripLabel: /gasto de una compra/i,
    finder: /ingredientes que sí llegaron/i, copy: /cómo mandar una copia desde el iPhone/i,
    localList: /mi lista en este navegador/i, availability: /México y EE. UU.*En México aún no se pueden contratar.*hogar de EE. UU.*permiso para esa compra/i,
    packDescription: /por kilo.*menos en caja/i, tripDescription: /una ida al súper.*precios de tu tienda/i,
  },
];

for (const m of markets) {
  test(`existing ${m.locale} tool entrances explain what the shopper can calculate`, async ({ page }) => {
    await page.goto(m.home);
    const header = page.getByRole('banner');
    const nav = page.locator('.fl-directory');
    for (const [path, label, snippet] of [
      [m.packs, m.packLabel, m.packDescription], [m.trip, m.tripLabel, m.tripDescription],
    ]) {
      const menu = header.locator('.site-menu > summary');
      if (await menu.isVisible()) await menu.click();
      await header.getByRole('link', { name: m.featuresLabel, exact: true }).click();
      const action = nav.locator(`a[href="${path}"]`);
      await expect(action).toHaveAccessibleName(label);
      await action.click();
      await expect(page).toHaveURL(url => url.pathname === path);
      await expect(page.locator('meta[name="description"]')).toHaveAttribute('content', snippet);
      await expect(page.locator('link[rel="canonical"]')).toHaveAttribute('href', 'https://roominthecart.com' + path);
      await page.goto(m.home);
    }
  });

  test(`a short order leads directly from the ${m.locale} backup example to ingredient selection`, async ({ page }) => {
    await page.goto(m.pickup + '#backup-dinner');
    const backup = page.locator('#backup-dinner');
    const action = backup.getByRole('link', { name: m.finder });
    await expect(action).toHaveAttribute('href', m.meals + '#ingredient-dinners');
    const decision = backup.locator('.pickup-starts');
    await expect(action).toHaveCSS('color', await decision.evaluate(el => getComputedStyle(el).color));
    await action.click();
    await expect(page.locator('#ingredient-dinners')).toBeInViewport();
    await expect(page.locator('html')).toHaveAttribute('lang', m.locale);
  });

  test(`${m.locale} sharing and cupboard examples lead to the matching local tool`, async ({ page }) => {
    await page.goto(m.shared);
    await expect(page.locator('.sl-availability')).toHaveText(m.availability);
    await page.getByRole('link', { name: m.copy }).click();
    const privateList = page.locator('#copy').getByRole('link', { name: m.localList });
    await expect(privateList).toHaveAttribute('href', m.list + '#worksheet');
    await privateList.click();
    await expect(page.locator('#worksheet')).toBeInViewport();
    await page.goto(m.household + '#cupboard-check');
    const cupboard = page.locator('#cupboard-check');
    await expect(cupboard.locator('#cupboard-result-low')).toContainText('500 g');
    await cupboard.locator(`a[href="${m.restock}"]`).click();
    await expect(page).toHaveURL(url => url.pathname === m.restock);
  });
}
