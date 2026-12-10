import { expect, test } from '@playwright/test';

const markets = [
  { locale: 'en-US', home: '/', features: '/features/', packs: '/tools/pack-calculator/', currency: 'USD' },
  { locale: 'es-MX', home: '/es/', features: '/es/funciones/', packs: '/es/herramientas/comparar-paquetes/', currency: 'MXN' },
];

async function checkPage(page, path, locale) {
  await expect(page).toHaveURL(url => url.pathname === path);
  await expect(page.locator('html')).toHaveAttribute('lang', locale);
  await expect(page.getByRole('main').getByRole('heading', { level: 1 })).toBeVisible();
  const overflow = await page.evaluate(async () => {
    await document.fonts.ready;
    return document.documentElement.scrollWidth - document.documentElement.clientWidth;
  });
  expect(overflow, `Horizontal overflow on ${path}`).toBeLessThanOrEqual(1);
}

for (const [index, market] of markets.entries()) {
  test(`navigate from home and compare grocery packs in ${market.locale}`, async ({ page, hasTouch }) => {
    const activate = control => hasTouch ? control.tap() : control.click();
    const errors = [];
    page.on('pageerror', error => errors.push(error.message));
    await page.goto(market.home);
    await checkPage(page, market.home, market.locale);

    const header = page.getByRole('banner');
    const menu = header.locator('.site-menu > summary');
    if (await menu.isVisible()) await activate(menu);
    await activate(header.locator(`a[href="${market.features}#iphone-features"]:visible`));
    await checkPage(page, market.features, market.locale);

    await activate(page.locator('.fl-directory').locator(`a[href="${market.packs}"]`));
    await checkPage(page, market.packs, market.locale);
    const calculator = page.locator('#pack-calculator');
    await expect(calculator.locator('#pack-currency')).toHaveValue(market.currency);
    await activate(calculator.locator('[data-need="12"]'));
    await expect(calculator.locator('#pack-need')).toHaveValue('12');
    await activate(calculator.locator('button[type=submit]'));
    await expect(calculator.getByRole('status')).toContainText(/(?:pack|paquete) B/i);
    await expect(calculator.locator('[data-offer="A"] [data-value="cost"]'))
      .toContainText(index ? /64[.,]00/ : /4[.,]80/);

    const translation = markets[1 - index];
    await activate(header.locator(`a[hreflang="${translation.locale}"]`));
    await checkPage(page, translation.packs, translation.locale);
    expect(errors).toEqual([]);
  });
}
