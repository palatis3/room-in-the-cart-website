import { expect, test } from '@playwright/test';

for (const m of [
  {
    locale: 'en-US', free: '/free/', household: '/household/',
    copy: 'Ana’s copy still shows one can', restriction: 'You can’t buy Household in the Mexico App Store',
    confirm: 'Mar can now confirm', restore: 'Apple Account that paid',
  },
  {
    locale: 'es-MX', free: '/es/plan-gratis/', household: '/es/plan-hogar/',
    copy: 'en la copia de Ana sigue faltando una', restriction: 'En la App Store de México no puedes contratar',
    confirm: 'Mar ya puede confirmar', restore: 'cuenta de Apple con la que pagaste',
  },
]) {
  test(`${m.locale} follows the dated copy through the comparison to the shopper’s decision`, async ({ page }) => {
    await page.goto(m.free);
    await expect(page.locator('#free-example')).toContainText(m.copy);
    const screen = page.locator('#free-example a[data-zoom]');
    await expect(screen).toHaveAttribute('href', new RegExp(`/screens/${m.locale}/08-beans-partial[.]webp$`));
    await page.locator('.free-heading a[href$="#compare-plans"]').click();
    const plans = page.locator('#free-household');
    await expect(plans).toBeInViewport();
    await plans.locator('input[value=mx]').check();
    await expect(plans.locator('[data-country=mx]')).toContainText(m.restriction);
    await expect(plans.locator('[data-country=us]')).toBeHidden();
    await expect(plans.locator('.plan-annual')).toBeHidden();
    await plans.getByRole('checkbox').check();
    await plans.locator('.plan-annual a[href$="#oats-substitute"]').click();
    await expect(page).toHaveURL(url => url.pathname + url.hash === m.household + '#oats-substitute');
    const oats = page.locator('#oats-substitute');
    await expect(oats.getByRole('listitem')).toHaveCount(3);
    await expect(oats.locator('a[data-zoom]')).toHaveAttribute('href', new RegExp('/' + m.locale + '/oats-substitute[.]webp$'));
    await oats.locator('a[href="#saved-week"]').click();
    await page.locator('#saved-tuesday').check();
    await page.locator('#saved-thursday').check();
    const result = page.locator('#saved-week-result');
    await expect(result.locator('.hh-week-outcome:visible')).toContainText(m.confirm);
    await expect(result.locator('strong:visible')).toContainText('400 g');
    await expect(result.locator('.hh-week-outcome:visible')).toContainText('500 g');
    await expect(result.locator('.hh-week-outcome:visible')).toContainText('100 g');
    await expect(result.locator('p:visible').last()).toContainText('200 g');
    await page.locator('.hh-region a[href="#hh-restore"]').click();
    const restore = page.locator('#hh-restore p').first();
    await expect(restore.locator('strong')).toHaveText(m.locale === 'es-MX'
      ? 'Configuración → Membresía del hogar → Restaurar compras'
      : 'Settings → Household membership → Restore Purchases');
    await expect(page.locator('#hh-restore p').nth(1)).toContainText(/yearly|cada año/);
    await expect(restore).toBeInViewport();
    await expect(restore).toContainText(m.restore);
    const lang = m.locale === 'es-MX' ? 'es' : 'en';
    for (const help of ['restore', 'renewal']) {
      await expect(page.locator('#hh-restore a[href$="#' + help + '-' + lang + '"]')).toHaveAttribute('href',
        'https://help.roominthecart.com/support?lang=' + lang + '#' + help + '-' + lang);
    }
  });
}
