import { expect, test } from '@playwright/test';

const markets = [
  {
    locale: 'en-US', home: '/', features: '/features/',
    dinner: '/meal-planner/?from=tools#ingredient-dinners', list: '/grocery-list/#worksheet',
    packs: '/tools/pack-calculator/', free: '/free/', food: '/iphone/food-inventory/',
    receipt: '/receipt-to-pantry/',
  },
  {
    locale: 'es-MX', home: '/es/', features: '/es/funciones/',
    dinner: '/es/plan-de-comidas/?from=tools#ingredient-dinners', list: '/es/lista-del-super/#worksheet',
    packs: '/es/herramientas/comparar-paquetes/', free: '/es/plan-gratis/', food: '/es/iphone/inventario-de-alimentos/',
    receipt: '/es/del-ticket-a-la-despensa/',
  },
];

for (const market of markets) {
  for (const size of [{ width: 320, height: 568 }, { width: 390, height: 844 }]) {
    test(`Dinner, list and pack discovery in ${market.locale} at ${size.width}px`, async ({ page, hasTouch }) => {
      const activate = control => hasTouch ? control.tap() : control.click();
      await page.setViewportSize(size);
      await page.goto(market.home);
      const start = page.locator('.overview-action');
      await expect(start).toBeInViewport({ ratio: 1 });
      await start.click();
      await expect(page.locator('#overview-feature-title')).toBeInViewport();
      const paths = [[market.dinner, 'cook'], [market.list, 'stock'], [market.packs + '#pack-calculator', 'math']];
      for (const [path, category] of paths) {
        await activate(page.locator(`.overview-more a[href="${market.features}"]`));
        await expect(page).toHaveURL(url => url.pathname === market.features);
        const tools = page.locator('.fl-shortcuts a[href="#web-tools"]');
        await expect(tools).toBeInViewport({ ratio: 1 });
        await activate(tools);
        const shortcut = page.locator(`.fl-tool-skips a[href="#tools-${category}"]`);
        await expect(shortcut).toBeInViewport();
        await activate(shortcut);
        await expect(page.locator('#tools-' + category)).toBeInViewport({ ratio: 1 });
        const link = page.locator(`.fl-quick a[href="${path}"]`);
        await expect(link).toHaveAttribute('href', path);
        await link.scrollIntoViewIfNeeded();
        await expect(link).toBeInViewport({ ratio: 1 });
        await activate(link);
        await expect(page).toHaveURL(url => url.pathname + url.search + url.hash === path);
        await expect(page.locator(path.includes('#') ? '#' + path.split('#')[1] : '#pack-calculator')).toBeVisible();
        if (path.startsWith(market.packs)) {
          await page.locator('#pack-calculator a[href="#pack-challenge"]').first().click();
          await expect(page.locator('#pack-challenge')).toBeInViewport();
        }
        await page.goto(market.home);
      }

      await page.goto(market.features);
      const quickBox = await page.locator('.fl-quick').boundingBox();
      const topicBox = await page.locator('.fl-topic-nav').boundingBox();
      expect(topicBox.y + topicBox.height).toBeLessThanOrEqual(quickBox.y);
      const browseTopics = page.locator('.fl-shortcuts a[href="#fl-featured-title"]');
      await expect(browseTopics).toBeInViewport({ ratio: 1 });
      await expect(page.locator('.fl-shortcuts a[href="#web-tools"]')).toBeInViewport({ ratio: 1 });
      await expect(page.locator('.fl-proof')).toBeInViewport();
      await expect(page.locator('.fl-proof img')).toHaveAttribute('src', new RegExp('/' + market.locale + '/'));

      await page.goto(market.home);
      const sections = await page.locator('.overview > section[id]').evaluateAll(nodes => nodes.map(node => node.id));
      expect(sections).toEqual(['app-features', 'tonight', 'household']);
      await page.locator(`#household a[href="${market.free}"]`).click();
      await expect(page).toHaveURL(url => url.pathname === market.free);
      await expect(page.locator('#free-household')).toBeAttached();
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
          await expect(page.locator('#finish-receipt-draft').getByRole('heading', { name: 'Retoma el ticket de ayer' })).toBeVisible();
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
