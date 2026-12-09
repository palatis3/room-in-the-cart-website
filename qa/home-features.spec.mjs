import { expect, test } from '@playwright/test';

const markets = [
  {
    home: '/', lang: 'en-US', food: '/iphone/food-inventory/', features: '/features/',
    shopping: '/iphone/grocery-shopping/', library: '/iphone/recipe-organizer/',
    titles: ['Track expiration dates', 'Add food with a scan', 'Say what you used', 'Compare prices in the aisle'],
  },
  {
    home: '/es/', lang: 'es-MX', food: '/es/iphone/inventario-de-alimentos/', features: '/es/funciones/',
    shopping: '/es/iphone/compras-del-super/', library: '/es/iphone/organizador-de-recetas/',
    titles: ['Revisa las fechas de caducidad', 'Escanea tus compras', 'Di lo que usaste', 'Compara precios en el súper'],
  },
];

test.use({ javaScriptEnabled: false, viewport: { width: 320, height: 568 } });

for (const m of markets) {
  test('the localized feature guides can be reached without JavaScript in ' + m.lang, async ({ page }) => {
    await page.goto(m.home);
    const features = page.locator('#app-features');
    const destinations = [m.food, m.features + '#review-receipt-photo', m.food + '#talk-or-type', m.shopping + '#pack-title'];
    await expect(features.getByRole('link')).toHaveCount(m.titles.length);
    for (const [index, name] of m.titles.entries()) {
      const link = features.getByRole('link', { name, exact: true });
      await expect(link).toBeVisible();
      await expect(link).toHaveAttribute('href', destinations[index]);
    }

    const related = page.locator('.overview-more').getByRole('link');
    await expect(related).toHaveCount(3);
    for (const [index, path] of [m.library, m.features + '#list-by-aisle', m.features].entries()) {
      await expect(related.nth(index)).toHaveAttribute('href', path);
    }

    const guide = features.getByRole('link', { name: m.titles[2], exact: true });
    await guide.focus();
    await guide.press('Enter');
    await expect(page).toHaveURL(url => url.pathname + url.hash === m.food + '#talk-or-type');
    await expect(page.locator('#talk-or-type h2')).toBeInViewport();
    await expect(page.locator('html')).toHaveAttribute('lang', m.lang);
  });
}
