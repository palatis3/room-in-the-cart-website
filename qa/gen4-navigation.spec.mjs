import { expect, test } from '@playwright/test';

const markets = [
  { home: '/', pack: '/tools/pack-calculator/', missing: '/missing-navigation-page/', top: 'Back to top', tour: 'See a dinner example' },
  { home: '/es/', pack: '/es/herramientas/comparar-paquetes/', missing: '/es/pagina-ausente/', top: 'Volver arriba', tour: 'Ver un ejemplo de cena' },
];

async function expectClearOfHeader(page, target) {
  await expect.poll(() => target.evaluate(element => {
    const rect = element.getBoundingClientRect();
    const header = document.querySelector('.site-header').getBoundingClientRect();
    return rect.top >= header.bottom - 1 && rect.top < document.documentElement.clientHeight;
  })).toBe(true);
}

for (const market of markets) {
  test(`floating return, keyboard focus and pantry example navigation on ${market.missing}`, async ({ page, browserName }) => {
    await page.setViewportSize({ width: 320, height: 568 });
    const response = await page.goto(market.missing);
    expect(response.status()).toBe(404);
    const header = page.getByRole('banner');
    const top = page.locator('.floating-top');
    await expect(top).toHaveAttribute('aria-label', market.top);
    await expect(top).toBeHidden();
    await page.evaluate(() => window.scrollTo(0, document.body.scrollHeight));
    await expect(top).toBeInViewport({ ratio: 1 });
    const box = await top.boundingBox();
    const brand = await header.locator('.brand').boundingBox();
    const grocery = await header.locator('.list-shortcut').boundingBox();
    expect(box.x).toBeGreaterThan(brand.x + brand.width);
    expect(box.x + box.width).toBeLessThan(grocery.x);
    expect(Math.abs(box.y - grocery.y)).toBeLessThanOrEqual(1);
    await expect(top).toHaveAttribute('data-pear-slot','');
    await expect(top).toHaveCSS('position', 'fixed');
    await expect(header.locator('.brand img')).toBeVisible();
    expect(box.width).toBeGreaterThanOrEqual(44);
    expect(box.height).toBeGreaterThanOrEqual(44);
    await header.locator('.brand').focus();
    // Chromium can re-center the sticky link before reverse tabbing.
    await page.evaluate(() => window.scrollTo(0, 221));
    await page.evaluate(() => new Promise(r => requestAnimationFrame(() => requestAnimationFrame(r))));
    await expect(top).toBeVisible();
    // Option-Tab visits links when Safari's full keyboard access is off.
    const tab = browserName === 'webkit' ? 'Alt+Tab' : 'Tab';
    await page.keyboard.press('Shift+' + tab);
    await expect(top).toBeFocused();
    // A delayed scroll after focusing the sticky brand must not eat Enter.
    await page.evaluate(() => window.scrollTo(0, 220));
    await expect.poll(() => page.evaluate(() => window.scrollY)).toBe(220);
    await page.evaluate(() => new Promise(r => requestAnimationFrame(() => requestAnimationFrame(r))));
    await expect(top).toBeFocused();
    await page.keyboard.press('Enter');
    await expect.poll(() => page.evaluate(() => window.scrollY)).toBe(0);
    await page.keyboard.press(tab);
    await expect(page.locator('.skip')).toBeFocused();

    const footer = page.getByRole('contentinfo');
    await expect(footer.getByRole('navigation')).toHaveCount(3);
    await expect(footer.locator('a[href*="#download-"]')).toHaveAttribute('href', new RegExp('#download-' + (market.home === '/' ? 'en' : 'es') + '$'));
    const tour = footer.getByRole('link', { name: market.tour, exact: true });
    await expect(tour).toHaveAttribute('href', market.home + '#tonight');
    await tour.click();
    await expect(page).toHaveURL(url => url.pathname === market.home && url.hash === '#tonight');
    await expectClearOfHeader(page, page.locator('#overview-tonight'));
    await header.locator('.site-menu > summary').click();
    await header.getByRole('link', { name: market.home === '/' ? 'Plans' : 'Planes', exact: true }).click();
    await expect(page).toHaveURL(url => url.pathname === (market.home === '/' ? '/free/' : '/es/plan-gratis/') && url.hash === '#compare-plans');
    await expect(header.locator('.site-menu')).not.toHaveAttribute('open');
    await expectClearOfHeader(page, page.locator('#compare-plans'));
  });

  test(`field deep link and enlarged navigation on ${market.pack}`, async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 720 });
    await page.goto(market.pack + '#pack-priceA');
    const field = page.locator('#pack-priceA');
    await expectClearOfHeader(page, field);
    await page.getByRole('banner').locator('.brand').focus();
    // Put the field partly underneath the masthead before focus returns to it.
    await field.evaluate(input => {
      const clearance = document.querySelector('.site-header').offsetHeight - 12;
      window.scrollBy(0, input.getBoundingClientRect().top - clearance);
    });
    await field.focus();
    await expect(field).toBeFocused();
    await expectClearOfHeader(page, field);
    await page.setViewportSize({ width: 320, height: 256 });
    await page.evaluate(() => { document.documentElement.style.fontSize = '200%'; });
    await expect(page.getByRole('banner')).toHaveCSS('position', 'relative');
    await field.scrollIntoViewIfNeeded();
    await expectClearOfHeader(page, field);
    await page.getByRole('contentinfo').scrollIntoViewIfNeeded();
    const returnLink = page.getByRole('link', { name: market.top, exact: true });
    await expect(returnLink).toHaveCount(1);
    await returnLink.click();
    await expect.poll(() => page.evaluate(() => window.scrollY)).toBe(0);
    await expect(page.getByRole('banner').locator('.switch-lang')).toBeInViewport({ ratio: 1 });
  });
}

test.describe('Touch navigation', () => {
  test.use({ hasTouch: true });
  test('the return link and menu can be tapped after scrolling', async ({ page }) => {
    await page.setViewportSize({ width: 320, height: 568 });
    await page.goto('/es/#app-features');
    const header = page.getByRole('banner');
    const returnLink = page.locator('.floating-top');
    await expect(returnLink).toBeInViewport({ ratio: 1 });
    const menu = header.locator('.site-menu');
    await menu.locator(':scope > summary').tap();
    await expect(menu.getByRole('link', { name: 'Ayuda' })).toHaveAttribute('href', 'https://help.roominthecart.com/support?lang=es#es');
    await menu.getByRole('link', { name: 'Planes' }).tap();
    await expect(page).toHaveURL(url => url.pathname === '/es/plan-gratis/' && url.hash === '#compare-plans');
    await page.evaluate(() => window.scrollTo(0, document.body.scrollHeight));
    await returnLink.tap();
    await expect.poll(() => page.evaluate(() => window.scrollY)).toBe(0);
  });
});

test.describe('Script-free navigation', () => {
  test.use({ javaScriptEnabled: false });
  test('a single arrow returns to the top without scripts in both languages', async ({ page }) => {
    await page.setViewportSize({ width: 320, height: 568 });
    for (const market of markets) {
      await page.goto(market.home + '#tonight');
      await expectClearOfHeader(page, page.locator('#tonight'));
      const top = page.getByRole('link', { name: market.top, exact: true });
      await expect(top).toHaveCount(1);
      await top.focus();
      await page.keyboard.press('Enter');
      await expect(page).toHaveURL(url => url.hash === '#page-top');
      await expect(page.getByRole('banner').locator('.brand')).toBeInViewport({ ratio: 1 });
    }
  });
});
