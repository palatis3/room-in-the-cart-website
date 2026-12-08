import { expect, test } from '@playwright/test';

for (const m of [
  {
    locale: 'en-US', free: '/free/', household: '/household/',
    copy: 'Ana’s copy still shows one can', restriction: 'Unavailable in Mexico',
    confirm: 'Mar can now confirm', restore: 'Apple Account that paid',
  },
  {
    locale: 'es-MX', free: '/es/plan-gratis/', household: '/es/plan-hogar/',
    copy: 'en la copia de Ana sigue faltando una', restriction: 'En México todavía no se puede contratar',
    confirm: 'Mar ya puede confirmar', restore: 'cuenta de Apple que pagó',
  },
]) {
  test(`${m.locale} follows the dated copy through the comparison to the shopper’s decision`, async ({ page }) => {
    await page.goto(m.free);
    await expect(page.locator('#free-example')).toContainText(m.copy);
    const screen = page.locator('#free-example a[data-zoom]');
    await expect(screen).toHaveAttribute('href', new RegExp(`/screens/${m.locale}/08-beans-partial[.]webp$`));
    await page.locator('.free-heading a[href$="#free-household"]').click();
    const plans = page.locator('#free-household');
    await expect(plans).toBeInViewport();
    await expect(plans.locator('.plan-annual')).toContainText(m.restriction);
    await plans.locator('.plan-annual a').click();
    await expect(page).toHaveURL(url => url.pathname + url.hash === m.household + '#saved-week');
    await page.locator('#saved-tuesday').check();
    await page.locator('#saved-thursday').check();
    const result = page.locator('#saved-week-result');
    await expect(result.locator('.hh-week-outcome:visible')).toContainText(m.confirm);
    await expect(result.locator('strong:visible')).toContainText('400 g');
    await expect(result.locator('p:visible').last()).toContainText('200 g');
    await page.locator('.hh-region a[href="#hh-restore"]').click();
    const restore = page.locator('#hh-restore p');
    await expect(restore).toBeInViewport();
    await expect(restore).toContainText(m.restore);
  });
}
