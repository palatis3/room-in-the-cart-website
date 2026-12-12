import { expect, test } from '@playwright/test';
import { openGuideFragment } from './guide-fragment.mjs';

const routes = {
  estimate: ['/tools/grocery-cost-estimator/', '/es/herramientas/calcular-gasto-del-super/'],
  household: ['/household/', '/es/plan-hogar/'],
  pickup: ['/grocery-pickup-shortages/', '/es/compra-del-super-incompleta/'],
  calculator: ['/tools/second-store-trip-calculator/', '/es/herramientas/conviene-ir-a-otra-tienda/'],
};

for (const [i, locale] of ['en-US', 'es-MX'].entries()) {
  const mx = locale === 'es-MX';
  const paths = Object.fromEntries(Object.entries(routes).map(([key, pair]) => [key, pair[i]]));

  test(`calculator compares cash and time and restores the local example in ${locale}`, async ({ page }) => {
    await page.goto(paths.calculator);
    const calculator = page.locator('#second-store-calculator');
    const field = name => calculator.locator('#ss-' + name);
    const result = name => calculator.locator(`[data-ss-result="${name}"]`);
    const currency = mx ? 'MXN' : 'USD';
    const amount = (name, cents) => expect(result(name)).toHaveText(
      (cents < 0 ? '−' : '') + currency + ' ' + (Math.abs(cents) / 100).toFixed(2));
    const example = mx
      ? { grocery: 9000, travel: 4000, cash: 5000, time: 3000, net: 2000, allowance: 7800 }
      : { grocery: 800, travel: 400, cash: 400, time: 300, net: 100, allowance: 700 };
    await expect(calculator.getByRole('textbox')).toHaveCount(7);
    await expect(field('distance')).toHaveAccessibleName(mx ? /km/i : /miles/i);
    await expect(field('one')).toHaveAccessibleName(new RegExp(currency));
    for (const [name, expected] of Object.entries(example)) await amount(name, expected);

    // Two units of extra travel at 0.75 plus a 0.50 fee exactly offset a 2.00 grocery saving.
    await field('one').fill('12');
    await field('split').fill('10');
    await expect(field('complete')).not.toBeChecked();
    await expect(field('fees')).toHaveValue('');
    await expect(field('count-time')).not.toBeChecked();
    await field('complete').check();
    await field('distance').fill('2');
    await field('rate').fill(mx ? '0,75' : '0.75');
    await field('fees').fill(mx ? '0,50' : '0.50');
    await field('count-time').focus();
    await page.keyboard.press('Space');
    await expect(field('count-time')).toBeChecked();
    await page.keyboard.press('Space');
    await expect(field('count-time')).not.toBeChecked();
    await amount('grocery', 200);
    await amount('travel', 200);
    await amount('cash', 0);
    await expect(calculator.locator('[data-ss-heading]')).toContainText(mx ? /lo mismo/i : /the same/i);
    await field('split').fill('11');
    await amount('cash', -100);
    await expect(calculator.getByRole('status')).toContainText(mx ? /una sola parada/i : /one stop/i);
    await field('split').fill('14');
    await expect(result('allowance')).toContainText(currency + ' 2.50');
    await field('split').fill('8');
    await amount('cash', 200);

    await field('count-time').check();
    await field('minutes').fill('30');
    await field('hourly').fill('6');
    await amount('cash', 200);
    await amount('time', 300);
    await amount('net', -100);
    await field('minutes').fill('');
    await amount('cash', 200);
    await expect(result('net')).toHaveText('—');
    await field('complete').uncheck();
    for (const name of ['grocery', 'cash', 'net']) await expect(result(name)).toHaveText('—');
    await field('complete').check();
    await field('split').fill('');
    await expect(field('split')).toHaveAttribute('aria-invalid', 'true');
    await expect(result('cash')).toHaveText('—');
    await field('split').fill('8');
    await field('distance').fill('-1');
    await expect(field('distance')).toHaveAttribute('aria-invalid', 'true');
    await expect(result('travel')).toHaveText('—');
    await expect(result('cash')).toHaveText('—');
    await amount('grocery', 400);

    const reset = calculator.locator('[data-ss-reset]');
    await reset.focus();
    await page.keyboard.press('Enter');
    await expect(field('count-time')).toBeChecked();
    await expect(field('complete')).toBeChecked();
    for (const [name, expected] of Object.entries(example)) await amount(name, expected);
  });

  test(`carries only a complete same-currency estimate into a fresh comparison in ${locale}`, async ({ page }) => {
    const code = mx ? 'MXN' : 'USD';
    await page.goto(paths.estimate);
    const calculatorURL = new URL(paths.calculator, page.url()).href;
    const link = page.locator('[data-second-store]');
    const rows = page.locator('[data-trip-row]');
    await expect(link).toHaveJSProperty('href', calculatorURL + '#worked-example');
    while (await rows.count() > 1) await rows.last().locator('[data-remove]').click();
    await rows.locator('[data-item]').fill(mx ? 'Huevos' : 'Eggs');
    await rows.locator('[data-qty]').fill('3');
    await rows.locator('[data-price]').fill('');
    await expect(link).toHaveJSProperty('href', calculatorURL + '#worked-example');
    await rows.locator('[data-price]').fill('3.50');
    await expect(link).toContainText(code + ' 10.50');
    await page.locator('#trip-currency').selectOption(mx ? 'USD' : 'MXN');
    await rows.locator('[data-price]').fill('8.00');
    await expect(link).toHaveJSProperty('href', calculatorURL + '#worked-example');
    await expect(link).toContainText(mx ? 'en MXN (tu cálculo está en USD)' : 'in USD (your estimate uses MXN)');
    await page.locator('#trip-currency').selectOption(code);
    await expect(link).toHaveJSProperty('href', calculatorURL + '#estimate=' + code + ',10.50');
    const draftKey = 'roominthecart:trip:v1';
    const draft = await page.evaluate(key => localStorage.getItem(key), draftKey);
    await link.click();
    await expect(page.locator('#ss-one')).toBeEmpty();
    await expect(page.locator('#ss-split')).toBeEmpty();
    await page.locator('input[name=estimateStores][value=one]').check();
    await expect(page.locator('#ss-one')).toHaveValue('10.50');
    await expect(page.locator('[data-ss-estimate]')).toBeVisible();
    for (const name of ['split', 'distance', 'rate', 'fees']) await expect(page.locator('#ss-' + name)).toBeEmpty();
    await expect(page.locator('#ss-complete')).not.toBeChecked();
    await expect(page.locator('[data-ss-result="cash"]')).toHaveText('—');
    await page.locator('#ss-split').fill('9.00');
    for (const name of ['distance', 'rate', 'fees']) await page.locator('#ss-' + name).fill('0');
    await page.locator('#ss-complete').check();
    await expect(page.locator('[data-ss-result="cash"]')).toHaveText(code + ' 1.50');
    await expect(page.locator('[data-ss-origin]')).toHaveText(mx ? 'Tu comparación' : 'Your comparison');
    expect(await page.evaluate(key => localStorage.getItem(key), draftKey)).toBe(draft);
    await page.locator('[data-ss-reset]').click();
    await expect(page.locator('[data-ss-estimate]')).toBeHidden();
    await expect(page.locator('#ss-one')).toHaveValue(mx ? '780.00' : '62.00');
    await page.goBack();
    await expect(rows.locator('[data-price]')).toHaveValue('3.50');
    await expect(link).toContainText(code + ' 10.50');
  });

  test(`mobile trip totals lead into a neutral comparison in ${locale}`, async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 844 });
    await page.goto(paths.calculator);
    const section = page.locator('#second-store-calculator');
    const net = section.locator('[data-ss-result="net"]');
    await expect(page.locator('[data-ss-start]')).toHaveAttribute('href', '#ss-inputs');
    await expect(section.locator('label[for="ss-one"]')).toBeInViewport();
    await expect(section.locator('label[for="ss-split"]')).toBeInViewport();
    await expect(section.locator('#ss-one')).toBeInViewport();
    await expect(section.locator('[data-ss-origin]')).toContainText(mx ? /Ejemplo/ : /example/);
    const firstPrice = await section.locator('#ss-one').boundingBox();
    const cashVerdict = await section.locator('#ss-outcome').boundingBox();
    expect(cashVerdict.y).toBeGreaterThan(firstPrice.y + firstPrice.height);
    await section.locator('#ss-one').fill(mx ? '720' : '55');
    await expect(section.locator('#ss-outcome')).toBeInViewport({ ratio: 1 });
    await expect(section.locator('#ss-outcome')).toContainText(mx ? /MXN.40.00/ : /USD.6.00/);
    await expect(section.locator('[data-ss-note]')).toContainText(mx ? /MXN.10.00/ : /USD.3.00/);
    await section.locator('#ss-one').fill(mx ? '780' : '62');

    await section.locator('#ss-count-time').uncheck();
    await section.locator('#ss-distance').fill(mx ? '30' : '20');
    await expect(section.locator('[data-ss-origin]')).toHaveText(mx ? 'Aún hay gastos de ejemplo' : 'Still using sample costs');
    await expect(section.locator('#ss-outcome')).toContainText(mx ? /Una sola parada.*MXN.27.00/ : /One stop.*USD.3.00/);
    await expect(net).toBeHidden();
    await expect(section.locator('#ss-minutes')).toBeDisabled();
    await section.locator('#ss-complete').uncheck();
    await expect(section.locator('[data-ss-result="cash"]')).toHaveText('—');
    await expect(section.locator('#ss-outcome')).toContainText(mx ? /falta calcular/ : /unknown/);
    await section.locator('[data-ss-reset]').click();
    await expect(net).toBeVisible();
    await expect(section.locator('[data-ss-origin]')).toContainText(mx ? /Ejemplo/ : /example/);
  });

  test(`the trip example survives a failed calculator module in ${locale}`, async ({ page }) => {
    await page.route('**/second-store.mjs', route => route.abort());
    await page.goto(paths.calculator);
    await expect(page.locator('[data-ss-start]')).toHaveAttribute('href', '#worked-example');
    await expect(page.locator('#ss-inputs').getByRole('textbox')).toHaveCount(0);
    await expect(page.locator('[data-ss-fallback]')).toBeVisible();
    await expect(page.locator('[data-ss-result="cash"]')).toHaveText(mx ? 'MXN 50.00' : 'USD 4.00');
    await expect(page.locator('[data-ss-result="net"]')).toHaveText(mx ? 'MXN 20.00' : 'USD 1.00');
  });

  test(`translated decisions keep their sections and reflow with enlarged text in ${locale}`, async ({ page }) => {
    await page.setViewportSize({ width: 320, height: 568 });
    const session = await page.context().newCDPSession(page);
    await session.send('Page.setFontSizes', { fontSizes: { standard: 32, fixed: 26 } });
    for (const [key, id] of [['household', 'cupboard-check'], ['pickup', 'competing-offers'], ['calculator', 'second-store-calculator']]) {
      await page.goto(paths[key] + '#' + id);
      await expect(page.locator('html')).toHaveCSS('font-size', '32px');
      const section = page.locator('#' + id);
      await section.locator('details').evaluateAll(items => items.forEach(item => { item.open = true; }));
      await page.addStyleTag({ content: `
        * { line-height: 1.5 !important; letter-spacing: .12em !important; word-spacing: .16em !important; }
        p { margin-bottom: 2em !important; }` });
      await page.evaluate(() => document.fonts.ready);
      const overflow = await section.evaluate(container => {
        const root = document.documentElement;
        const issues = [];
        if (root.scrollWidth > root.clientWidth + 1) issues.push('Page width ' + root.scrollWidth);
        for (const element of container.querySelectorAll('h2, h3, h4, label, input, button, summary, p, dd')) {
          if (!element.checkVisibility()) continue;
          const range = new Range();
          range.selectNodeContents(element);
          const rects = [...range.getClientRects(), element.getBoundingClientRect()];
          if (rects.some(r => r.width && r.height && (r.left < -1 || r.right > root.clientWidth + 1))) {
            issues.push(element.textContent.trim() || element.id);
          }
        }
        return issues;
      });
      expect(overflow, paths[key]).toEqual([]);
      await page.getByRole('banner').locator('a[hreflang]').click();
      await expect(page).toHaveURL(url => url.pathname === routes[key][1 - i] && url.hash === '#' + id);
      await expect(page.locator('#' + id)).toBeAttached();
    }
  });

  test.describe(`script-independent iPhone decisions in ${locale}`, () => {
    test.use({ javaScriptEnabled: false, viewport: { width: 390, height: 844 } });

    test('the three cupboard replies leave different decisions for the shopper', async ({ page }) => {
      await page.goto(paths.household);
      const check = page.locator('#cupboard-check');
      const replies = check.getByRole('radio');
      await expect(replies).toHaveCount(3);
      const low = check.locator('#cupboard-low');
      await expect(low).toBeChecked();
      const result = id => check.locator('#cupboard-result-' + id);
      await expect(result('low')).toBeVisible();
      await expect(result('low')).toContainText(/500\s*g/i);
      await expect(result('low')).toContainText(mx ? /dos bolsas a una/i : /two to one/i);
      await low.press('ArrowRight');
      await expect(check.locator('#cupboard-unknown')).toBeFocused();
      await expect(check.locator('#cupboard-unknown')).toBeChecked();
      await expect(result('unknown')).toBeVisible();
      await expect(result('unknown')).toContainText(mx ? /dos bolsas/i : /two bags/i);
      await expect(result('low')).toBeHidden();
      await page.keyboard.press('ArrowRight');
      await expect(check.locator('#cupboard-enough')).toBeFocused();
      await expect(check.locator('#cupboard-enough')).toBeChecked();
      await expect(result('enough')).toBeVisible();
      await expect(result('enough')).toContainText(/1\s*kg/i);
      await expect(result('unknown')).toBeHidden();
      await page.keyboard.press('ArrowRight');
      await expect(low).toBeFocused();
      await expect(result('low')).toBeVisible();
      await expect(result('unknown')).toContainText(mx ? /dos horas/i : /two hours/i);
    });

    test('the two individual pickup offers each fit a cap that the combined offer exceeds', async ({ page }) => {
      await openGuideFragment(page, paths.pickup, 'competing-offers');
      const offers = page.locator('#competing-offers');
      const totals = mx ? [354, 328, 316] : [43, 40, 39];
      const margins = mx ? [14, 12, 24] : [1, 2, 3];
      for (const [n, id] of ['offers-both', 'offers-tortillas', 'offers-beans'].entries()) {
        const choice = offers.locator('#' + id);
        if (n) {
          await choice.locator('summary').focus();
          await page.keyboard.press('Enter');
          await expect(choice.locator('summary')).toBeFocused();
        }
        await expect(choice).toHaveAttribute('open');
        await expect(choice.locator('.pickup-offer-total strong')).toHaveText(`${mx ? 'MXN' : 'USD'} ${totals[n]}`);
        await expect(choice.locator('.pickup-offer-total span')).toContainText(`${mx ? 'MXN' : 'USD'} ${margins[n]}`);
        await expect(choice.locator('.pickup-offer-total span')).toContainText(n
          ? (mx ? /debajo/ : /below/) : (mx ? /encima/ : /over/));
      }
      await expect(offers).toContainText(new RegExp('\\b' + (mx ? 340 : 42) + '\\b'));
      await expect(offers).toContainText(mx ? /tortillas/i : /tortilla/i);
      await expect(offers).toContainText(mx ? /frijoles/i : /beans/i);
    });

    test('the calculator serves its worked market example before scripts run', async ({ page }) => {
      const response = await page.goto(paths.calculator);
      expect(response.status()).toBe(200);
      const main = page.getByRole('main');
      await expect(main.getByRole('heading', { level: 1 })).toBeVisible();
      await expect(main).toContainText(mx ? /MXN/ : /USD/);
      await expect(main.locator('#worked-example')).toContainText(/15/);
      await expect(main.locator('[data-ss-result="cash"]')).toHaveText(mx ? 'MXN 50.00' : 'USD 4.00');
      await expect(main.locator('[data-ss-result="net"]')).toHaveText(mx ? 'MXN 20.00' : 'USD 1.00');
      await expect(main.getByRole('textbox')).toHaveCount(0);
    });
  });
}
