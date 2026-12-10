import { expect, test } from '@playwright/test';

const markets = [
  { home: '/', free: '/free/', household: '/household/', contact: '/contact/', lang: 'en-US',
    status: 'Planned for the U.S. at USD 49.99 a year. Only Free is planned for Mexico at launch.', detail: '49.99', restore: 'Restore Purchases' },
  { home: '/es/', free: '/es/plan-gratis/', household: '/es/plan-hogar/', contact: '/es/contacto/', lang: 'es-MX',
    status: 'En EE. UU. el precio previsto es de USD 49.99 al año. En México solo está previsto el plan gratis al lanzamiento.', detail: 'En México, la app llegará solo con el plan gratis.', restore: 'Restaurar compras' },
];

for (const m of markets) {
  test('free and annual plans lead to their localized details in ' + m.lang, async ({ page }) => {
    await page.goto(m.home + '#household');
    const plans = page.locator('#household').getByRole('article');
    await expect(plans).toHaveCount(2);
    await expect(plans.first().getByRole('link')).toHaveAttribute('href', m.free);
    const annual = plans.last();
    await expect(annual).toContainText(m.status);
    await expect(annual.getByRole('link')).toHaveAttribute('href', m.household);
    await annual.getByRole('link').click();
    await expect(page).toHaveURL(url => url.pathname === m.household);
    await expect(page.locator('.hh-local-status')).toContainText(m.detail);
  });

  test('purchase restoration opens from its direct link in ' + m.lang, async ({ page }) => {
    await page.setViewportSize({ width: 320, height: 568 });
    await page.emulateMedia({ colorScheme: 'dark' });
    await page.goto(m.contact + '#restore');
    await expect(page.locator('#restore')).toHaveAttribute('open');
    await expect(page.locator('#restore strong')).toHaveText(m.restore);
    await expect(page.locator('#restore a')).toHaveAttribute('href', 'https://apps.apple.com/account/subscriptions/');
  });
}
