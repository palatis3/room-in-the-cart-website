import { expect, test } from '@playwright/test';

const markets = [
  {
    home: '/', lang: 'en-US', food: '/iphone/food-inventory/', features: '/features/',
    shopping: '/iphone/grocery-shopping/', library: '/iphone/recipe-organizer/',
    titles: ['Set a reminder to check food', 'Scan a grocery receipt', 'Say what you used', 'Compare prices in the aisle'],
  },
  {
    home: '/es/', lang: 'es-MX', food: '/es/iphone/inventario-de-alimentos/', features: '/es/funciones/',
    shopping: '/es/iphone/compras-del-super/', library: '/es/iphone/organizador-de-recetas/',
    titles: ['Pon un recordatorio para revisar un alimento', 'Escanea un ticket del súper', 'Di lo que usaste', 'Compara precios en el súper'],
  },
];

test.use({ javaScriptEnabled: false, viewport: { width: 320, height: 568 } });

for (const m of markets) {
  test('the localized feature guides can be reached without JavaScript in ' + m.lang, async ({ page }) => {
    await page.goto(m.home);
    const features = page.locator('#app-features .overview-cards');
    await expect(page.locator('#app-features .overview-directory')).toHaveAttribute('href', m.features);
    const destinations = [m.food + '#package-date', m.features + '#review-receipt-photo', m.food + '#talk-or-type', m.shopping + '#pack-title'];
    await expect(features.getByRole('link')).toHaveCount(m.titles.length);
    for (const [index, name] of m.titles.entries()) {
      const link = features.getByRole('link', { name, exact: true });
      await expect(link).toBeVisible();
      await expect(link).toHaveAttribute('href', destinations[index]);
    }

    const related = page.locator('.overview-more').getByRole('link');
    const routes = [
      m.features + '#covered-ingredients', m.library + '#recipe-review', m.features + '#reserve-food',
      m.features + '#cooking-timers', m.features + '#enter-list', m.features + '#partial-pick',
      m.features + '#picked-subtotal', m.features + '#repeat-receipt', m.features + '#list-by-aisle', m.features,
    ];
    await expect(related).toHaveCount(routes.length);
    for (const [index, path] of routes.entries()) {
      await expect(related.nth(index)).toHaveAttribute('href', path);
    }

    await features.getByRole('link', { name: m.titles[0], exact: true }).click();
    await expect(page).toHaveURL(url => url.pathname + url.hash === m.food + '#package-date');
    const packageDate = page.locator('#package-date');
    const summary = packageDate.locator('summary');
    await expect(summary).toBeVisible();
    if (!(await packageDate.evaluate(detail => detail.open))) await summary.click();
    await expect(packageDate.locator('p')).toContainText(m.lang === 'es-MX' ? 'mes y año' : 'month and year');
    await expect(packageDate.locator('p')).toContainText(m.lang === 'es-MX' ? 'FoodKeeper estima' : 'FoodKeeper gives a storage estimate');
    await expect(packageDate.locator('p')).toContainText(m.lang === 'es-MX' ? 'avisos diarios' : 'daily alerts');
    await page.goBack();

    const guide = features.getByRole('link', { name: m.titles[2], exact: true });
    await guide.focus();
    await guide.press('Enter');
    await expect(page).toHaveURL(url => url.pathname + url.hash === m.food + '#talk-or-type');
    await expect(page.locator('#talk-or-type h2')).toBeInViewport();
    await expect(page.locator('html')).toHaveAttribute('lang', m.lang);
  });
}
