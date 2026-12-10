import { readFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import { expect, test } from '@playwright/test';

const support = await readFile(new URL('../help-site/public/support/index.html', import.meta.url), 'utf8');

for (const market of [
  { lang: 'en', guide: '/iphone/grocery-price-book/', free: '/free/', household: '/household/', contact: '/contact/', features: '/features/' },
  { lang: 'es', guide: '/es/iphone/historial-de-precios-del-super/', free: '/es/plan-gratis/', household: '/es/plan-hogar/', contact: '/es/contacto/', features: '/es/funciones/' },
]) {
  test(`the guide, plans and contact lead directly to the right help language (${market.lang})`, async ({ page }) => {
    // Serve the checked-in Help release at its real origin. CI exercises both
    // sites together without depending on what happens to be deployed.
    await page.route('https://help.roominthecart.com/**', route => {
      const { pathname } = new URL(route.request().url());
      if (pathname === '/support') return route.fulfill({ contentType: 'text/html; charset=utf-8', body: support });
      if (pathname === '/icon.png' || pathname === '/fonts/figtree-latin-wght-normal.woff2') {
        return route.fulfill({ path: fileURLToPath(new URL('../help-site/public' + pathname, import.meta.url)) });
      }
      return route.abort();
    });
    await page.setViewportSize({ width: 390, height: 844 });
    for (const path of [market.guide, market.free, market.household, market.contact]) {
      await page.goto(path);
      const menu = page.locator('.site-menu');
      await menu.locator(':scope > summary').click();
      const nav = menu.getByRole('navigation');
      const current = path === market.guide ? market.features + '#iphone-features'
        : path === market.contact ? `https://help.roominthecart.com/support?lang=${market.lang}#${market.lang}`
        : market.free + '#compare-plans';
      await expect(nav.locator('[aria-current]')).toHaveAttribute('href', current);
      await nav.getByRole('link', { name: market.lang === 'es' ? 'Ayuda' : 'Help', exact: true }).click();
      await expect(page).toHaveURL(`https://help.roominthecart.com/support?lang=${market.lang}#${market.lang}`);
      await expect(page.locator(`article[lang="${market.lang}"]`)).toBeVisible();
    }
  });
}
