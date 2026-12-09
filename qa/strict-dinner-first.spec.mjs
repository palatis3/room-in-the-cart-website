import { test, expect } from '@playwright/test';

const markets = [
  { home: '/', list: '/grocery-list/', contact: '/contact/', lang: 'en-US', unavailable: 'Unavailable in Mexico', enough: 'just enough' },
  { home: '/es/', list: '/es/lista-del-super/', contact: '/es/contacto/', lang: 'es-MX', unavailable: 'Aún no se puede contratar en México', enough: 'alcanza justo' },
];

for (const [index, m] of markets.entries()) {
  test('one dinner drives the list and the cancellation preview in ' + m.lang, async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 844 });
    await page.goto(m.home);
    const demo = page.locator('[data-dinner-demo]');
    const add = demo.locator('[data-list-link]');
    const lunch = demo.getByRole('checkbox');
    const plans = page.locator('#household');
    await expect(page.locator('.market-lead .market-primary')).toBeInViewport({ ratio: 1 });
    await expect(demo.getByRole('link')).toHaveCount(1);
    await expect(plans).toContainText(m.unavailable);
    await expect(plans).toContainText('49.99');
    await expect(plans.locator('article')).toHaveCount(2);
    await plans.locator('#skip-dinner summary').click();
    const result = plans.locator('[data-skip-result]');
    for (const [people, keep, gap] of [[4,true,2],[5,true,4],[5,false,2],[4,false,0]]) {
      await demo.getByRole('radio', {name:String(people), exact:true}).check();
      await lunch.setChecked(keep);
      await expect(demo.locator('[data-available]')).toHaveText(keep ? '6' : '8');
      await expect(demo.locator('[data-demand]')).toHaveText(String(2*people));
      await expect(demo.locator('[data-missing]')).toHaveText(String(gap));
      await expect(add).toHaveAttribute('href', new RegExp(m.list + (gap ? '\\?tortillas=' + gap : '') + '#worksheet$'));
      if (gap) {
        await expect(add).toContainText(gap + ' tortillas');
        await expect(result).toContainText(gap + ' tortillas');
      } else {
        await expect(demo.getByRole('status')).toContainText(m.enough);
        await expect(add).not.toContainText('0 tortillas');
        await expect(result).toContainText(index ? 'No faltaban' : 'No extra');
      }
      await expect(plans.locator('[data-keep-lunch]')).toBeVisible({ visible:keep });
    }
    await demo.getByRole('radio', {name:'5', exact:true}).check();
    await page.locator('.switch-lang').click();
    await expect(page.locator('html')).toHaveAttribute('lang', markets[1-index].lang);
    await expect(page.locator('#skip-dinner')).toHaveAttribute('open');
    await expect(result).toContainText('2 tortillas');
    await expect(lunch).not.toBeChecked();
    await expect(page.locator('#hp-needed')).toHaveAttribute('aria-atomic','true');
  });

  test('old dinner links keep their purpose, even in dark mode on ' + m.lang, async ({page}) => {
    await page.setViewportSize({ width: 320, height: 568 });
    await page.emulateMedia({colorScheme: 'dark'});
    await page.goto(m.home + '?diners=5&lunch=0#taco-shop');
    const add = page.locator('[data-list-link]');
    await expect(add).toBeInViewport();
    await expect(add).toContainText('2 tortillas');
    await expect(page.locator('[data-keep-lunch]')).toBeHidden();
    await expect(page.locator('#taco-night .hp-recipe img')).toHaveAttribute('loading', 'lazy');
    await page.locator('#list-copy summary').click();
    await expect(page.locator('#list-copy p')).toContainText(index ? 'con fecha' : 'dated copy');
    await page.goto(m.contact + '#restore');
    await expect(page.locator('#restore')).toHaveAttribute('open');
    await expect(page.locator('#restore strong')).toHaveText(index ? 'Restaurar compras' : 'Restore Purchases');
    await expect(page.locator('#restore a')).toHaveAttribute('href','https://apps.apple.com/account/subscriptions/');
  });
}
