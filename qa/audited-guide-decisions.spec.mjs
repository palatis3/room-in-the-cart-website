import { expect, test } from '@playwright/test';
import { openGuideFragment } from './guide-fragment.mjs';

const locales = [
  {
    directory: '/features/', receipt: '/receipt-to-pantry/', shared: '/iphone/shared-grocery-list/',
    batch: '/iphone/batch-cooking-planner/', price: '/iphone/grocery-price-book/', budget: '/iphone/weekly-grocery-budget/',
    query: 'scan receipt', first: '2 of 3', last: '3 of 3',
  },
  {
    directory: '/es/funciones/', receipt: '/es/del-ticket-a-la-despensa/', shared: '/es/iphone/lista-del-super-compartida/',
    batch: '/es/iphone/plan-de-cocina-por-lotes/', price: '/es/iphone/historial-de-precios-del-super/', budget: '/es/iphone/presupuesto-semanal-del-super/',
    query: 'escanear ticket', first: '2 de 3', last: '3 de 3',
  },
];

for (const locale of locales) {
  test(`everyday receipt search reaches the localized review guide from ${locale.directory}`, async ({ page }) => {
    await page.goto(locale.directory);
    const input = page.getByRole('searchbox');
    await input.fill(locale.query);
    const card = page.locator('#review-receipt-photo');
    await expect(card).toBeVisible();
    await expect(card).toHaveAttribute('open', '');
    const guide = card.getByRole('link');
    await expect(guide).toHaveAttribute('href', locale.receipt);
    await guide.focus();
    await page.keyboard.press('Enter');
    await expect(page).toHaveURL(url => url.pathname === locale.receipt);
  });

  test(`the dated price comparison leads the history walkthrough in ${locale.price}`, async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 844 });
    await page.goto(locale.price);
    for (const choice of await page.locator('#compare-basket').getByRole('radio').all()) {
      await expect(choice).toBeInViewport();
    }
    const thumb = page.locator('.pb-screen img');
    await thumb.scrollIntoViewIfNeeded();
    await thumb.evaluate(image => image.decode());
    const data = await thumb.evaluate(image => ({
      preview: image.currentSrc,
      zoom: image.closest('a').href,
      candidates: image.srcset,
    }));
    expect(data.preview).toMatch(/build14-history-(360|640)\.webp$/);
    expect(data.zoom).toMatch(/build14-history-1000\.webp$/);
    expect(data.candidates.split(',')).toHaveLength(3);
    await expect(page.locator('.pb-method a[href*="contact"]')).toHaveCount(1);
    await expect(page.locator('a[href="https://qqp.profeco.gob.mx/"]')).toHaveCount(locale.price.startsWith('/es/') ? 1 : 0);
  });

  test.describe('without scripts', () => {
    test.use({ javaScriptEnabled: false, viewport: { width: 390, height: 844 } });

    test(`the last rice bag needs a separate confirmed pick in ${locale.shared}`, async ({ page }) => {
      await openGuideFragment(page, locale.shared, 'picking');
      const result = page.locator('#sl-bag-result');
      await expect(result.locator('.sl-bag-outcome:visible strong')).toContainText(locale.first);
      await page.locator('#sl-last').press('Space');
      await expect(page.locator('#sl-last')).toBeChecked();
      await expect(result.locator('.sl-bag-outcome:visible strong')).toContainText(locale.last);
      await expect(page.locator('#sl-last')).toBeFocused();
      await page.locator('#sl-last').press('Space');
      await expect(page.locator('#sl-last')).not.toBeChecked();
      await expect(result.locator('.sl-bag-outcome:visible strong')).toContainText(locale.first);
    });

    test(`the portion calendar links to the two chicken dishes in ${locale.batch}`, async ({ page }) => {
      await openGuideFragment(page, locale.batch, 'portion-calendar');
      const recipe = page.locator('#portion-calendar a[href="#pollo-deshebrado"]');
      await recipe.focus();
      await expect(recipe).toBeFocused();
      await recipe.press('Enter');
      await expect(page).toHaveURL(url => url.hash === '#pollo-deshebrado');
      await expect(page.locator('#pollo-deshebrado')).toBeInViewport();
      await expect(page.locator('#sin-microondas')).toContainText(/tostadas/i);
      await expect(page.locator('#pollo-deshebrado')).toContainText(/1 kg/);
    });
  });
}
