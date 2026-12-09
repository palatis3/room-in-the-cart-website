import { expect, test } from '@playwright/test';

const markets = [
  {
    locale: 'en-US', home: '/', features: '/features/',
    dinner: '/meal-planner/#ingredient-dinners', list: '/grocery-list/#worksheet',
    packs: '/tools/pack-calculator/', free: '/free/', food: '/iphone/food-inventory/',
    receipt: '/receipt-to-pantry/', web: 'Free web tools', notice: /iPhone release date pending/,
  },
  {
    locale: 'es-MX', home: '/es/', features: '/es/funciones/',
    dinner: '/es/plan-de-comidas/#ingredient-dinners', list: '/es/lista-del-super/#worksheet',
    packs: '/es/herramientas/comparar-paquetes/', free: '/es/plan-gratis/', food: '/es/iphone/inventario-de-alimentos/',
    receipt: '/es/del-ticket-a-la-despensa/', web: 'Herramientas web gratis', notice: /iPhone aún sin fecha/,
  },
];

for (const market of markets) {
  for (const size of [{ width: 320, height: 568 }, { width: 390, height: 844 }]) {
    test(`Dinner, list and pack discovery in ${market.locale} at ${size.width}px`, async ({ page }) => {
      await page.setViewportSize(size);
      await page.goto(market.home);
      await expect(page.getByRole('main')).toContainText(market.notice);
      const paths = [market.dinner, market.list, market.packs];
      const entry = [page.locator('.hp-more a'), page.locator('header.site-header a[href="' + market.list + '"]'),
        page.locator('.hp-tools a[href="' + market.packs + '"]')];
      await expect(entry[1]).toBeInViewport({ratio:1});
      await expect(page.locator('.market-lead .market-primary')).toBeInViewport({ratio:1});
      for (const [index, path] of paths.entries()) {
        await expect(entry[index]).toHaveAttribute('href', path);
        await entry[index].click();
        await expect(page).toHaveURL(url => url.pathname + url.hash === path);
        await expect(page.locator(path.includes('#') ? '#' + path.split('#')[1] : '#pack-calculator')).toBeVisible();
        if (path === market.packs) {
          await page.locator('#pack-calculator a[href="#pack-challenge"]').first().click();
          await expect(page.locator('#pack-challenge')).toBeInViewport();
        }
        await page.goto(market.home);
      }

      await page.goto(market.features);
      const quick = page.locator('.fl-quick a');
      for (const [index, path] of paths.entries()) {
        await expect(quick.nth(index)).toHaveAttribute('href', path);
      }
      const quickBox = await page.locator('.fl-quick').boundingBox();
      const topicBox = await page.locator('.fl-topic-nav').boundingBox();
      expect(quickBox.y + quickBox.height).toBeLessThanOrEqual(topicBox.y + 1);

      await page.goto(market.home);
      const documentOrder = await page.locator('#pantry, #dinner, #list, #taco-night, #guides, #app-highlights, .hp-plan-row, #household').evaluateAll(
        elements => elements.map(element => element.id || element.className)
      );
      expect(documentOrder).toEqual(['pantry', 'dinner', 'list', 'taco-night', 'household', 'hp-plan-row', 'guides', 'app-highlights']);
      await page.locator(`.hp-share-note a[href="${market.free}#free-household"]`).click();
      await expect(page.locator('#free-household')).toBeInViewport();
    });
  }

  test(`Named search result leads to the localized guide in ${market.locale}`, async ({ page }) => {
    await page.setViewportSize({ width: 360, height: 780 });
    for (const [terms, result, path] of [
      [market.locale === 'es-MX' ? ['ticket', 'recibo', 'recibos'] : ['receipt'], '#review-receipt-photo', market.receipt],
      [market.locale === 'es-MX' ? ['despensa', 'alacena', 'alacenas'] : ['pantry'], '#food-by-location', market.food],
    ]) {
      await page.goto(market.features);
      const input = page.getByRole('searchbox');
      let previous;
      for (const query of terms) {
        await input.fill(query);
        const matches = await page.locator('.fl-feature:not([hidden]) summary').evaluateAll(nodes => nodes.map(node => node.id));
        if (previous) expect(matches).toEqual(previous);
        previous = matches;
        if (market.locale === 'es-MX' && path === market.receipt) {
          await expect(page.getByRole('heading', { name: 'Termina de revisar el ticket después' })).toBeVisible();
        }
        const summary = page.locator(result + ' summary');
        await expect(page.locator('[data-matches]')).toHaveAccessibleName(await summary.innerText());
        await input.press('Enter');
        await expect(summary).toBeFocused();
      }
      await page.locator(result).getByRole('link').click();
      await expect(page).toHaveURL(url => url.pathname === path);
      await expect(page.locator('html')).toHaveAttribute('lang', market.locale);
    }
  });
}
