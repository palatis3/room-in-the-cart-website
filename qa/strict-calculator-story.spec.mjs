import { test, expect } from '@playwright/test';

for (const es of [false, true]) {
  const locale = es ? 'es-MX' : 'en-US';
  const tool = (english, spanish) => es ? '/es/herramientas/' + spanish + '/' : '/tools/' + english + '/';
  const select = (english, spanish) => es ? spanish : english;
  test.describe('Shopping decisions in ' + locale, () => {
    test.use({viewport:{width: 360, height: 780}});

    test('receiving one pack keeps the shortfall and the saved shelf consistent', async ({page}) => {
      await page.goto(tool('pantry-restock-checklist', 'que-falta-en-la-despensa'));
      const first = page.locator('[data-restock-row]').first();
      const receive = first.locator('[data-restock-receive]');
      await expect(first.locator('[data-restock-math]')).toHaveText(/3 .* − 1 .* \+ 1 .* = 3/);
      await expect(receive).toHaveAccessibleName(select(/Received 1 can.*shelf/, /Recibí 1 lata.*alacena/));
      await page.evaluate(() => document.fonts.ready);
      await receive.focus();
      const nextRow = page.locator('[data-restock-row]').nth(1);
      const rowTop = () => nextRow.evaluate(el => el.getBoundingClientRect().top + scrollY);
      const before = await rowTop();
      await receive.press('Enter');
      await expect(receive).toBeHidden();
      expect(Math.abs((await rowTop()) - before)).toBeLessThan(2);
      await expect(first.locator('[name=incoming]')).toBeFocused();
      await expect(first.locator('[name=incoming]')).toHaveValue('0');
      await expect(first.locator('[name=shelf]')).toHaveValue('4');
      await expect(page.locator('[data-restock-status]')).toContainText(select('Moved one', 'Pasaste un'));
      await page.reload();
      await expect(page.locator('[data-result-buy]').first()).toHaveText('1');
      await expect(first.locator('[data-restock-math]')).toHaveText(/4 .* − 1 .* \+ 0 .* = 3/);
      await first.locator('[name=held]').fill('5');
      await expect(first.locator('[data-restock-math]')).toBeEmpty();
    });

    test('changing dinner keeps lunch in the calculation and the before and after amounts together', async ({page}) => {
      await page.goto(tool('recipe-scaler', 'calculadora-de-porciones'));
      await page.locator('#rs-lunch').fill('½');
      await page.locator('[data-dinner-preset=double]').click();
      await expect(page.locator('[data-total]')).toHaveText(/4 .* \+ ½ .* = 4½/);
      await expect(page.locator('[data-first-amount]')).toHaveText(/4 .* → 9 /);
      const first = page.locator('[data-results] li').first().locator('dd');
      const [old, scaled] = await Promise.all([first.first().boundingBox(), first.nth(2).boundingBox()]);
      expect(Math.abs(old.y - scaled.y)).toBeLessThan(1);
      expect(scaled.x).toBeGreaterThan(old.x);
    });

    test('a missing price stays out of the itemized subtotal until explicitly entered', async ({page}) => {
      await page.goto(tool('grocery-cost-estimator', 'calcular-gasto-del-super'));
      const summary = page.locator('[data-included]');
      await expect(summary).toHaveText(/^2 .* 3 /);
      await summary.click();
      const included = page.locator('[data-priced-lines] li');
      await expect(included).toHaveCount(2);
      await expect(included.first()).toContainText(select('2 × USD 1.25 = USD 2.50', '2 × MXN 18.00 = MXN 36.00'));
      const price = page.locator('[data-trip-row] [data-price]').last();
      await page.locator('[data-first-unresolved]').click();
      await expect(price).toBeFocused();
      await price.fill('0');
      await expect(included).toHaveCount(3);
      await expect(included.last()).toContainText('0.00');
      await price.clear();
      await expect(included).toHaveCount(2);
    });

    test('the pack comparison explains different checkout and unit winners', async ({page}) => {
      await page.goto(tool('pack-calculator', 'comparar-paquetes'));
      await page.locator('[data-sample="unit-price"]').click();
      await expect(page.locator('[data-result-detail]')).toContainText(select('8 oz extra', '500 mL'));
      const checkout = await page.locator('[data-pack-metric]').boundingBox();
      const rate = await page.locator('[data-rate-summary]').boundingBox();
      expect(Math.abs(rate.y - checkout.y)).toBeLessThan(1);
      expect(rate.x).toBeGreaterThan(checkout.x);
      await page.locator('.pc-heading-line a').click();
      await expect(page.locator('#pack-challenge')).toBeInViewport();
    });

    test('the hourly estimate can change without changing cash savings', async ({page}) => {
      await page.goto(tool('second-store-trip-calculator', 'conviene-ir-a-otra-tienda'));
      const cash = page.locator('[data-ss-heading]');
      const original = await page.locator('[data-ss-note]').innerText();
      await expect(cash).toContainText(/Including time|Si cuentas tu tiempo/);
      await page.locator('.ss-time-jump').click();
      await expect(page.locator('#ss-count-time')).toBeFocused();
      await page.locator('#ss-minutes').fill('5');
      await page.locator('#ss-hourly').fill('10');
      await expect(page.locator('[data-ss-time-math]')).toHaveText(/5 min .* ≈ .*0\.83/);
      await page.locator('#ss-count-time').uncheck();
      await expect(page.locator('[data-ss-time-math]')).toBeHidden();
      await expect(cash).toHaveText(original);
    });
  });
}
