import { expect, test } from '@playwright/test';

const markets = [
  {code:'USD', packs:'/tools/pack-calculator/', trip:'/tools/grocery-cost-estimator/',
    point:'decimal point', over:'Over the limit', partial:'Over budget on priced items alone', known:'4.90'},
  {code:'MXN', packs:'/es/herramientas/comparar-paquetes/', trip:'/es/herramientas/calcular-gasto-del-super/',
    point:'punto decimal', over:'Te pasas por', partial:'Exceso con los precios conocidos', known:'58.00'},
];

async function openLargeText(page, path) {
  await page.setViewportSize({width:360, height:740});
  await page.goto(path);
  await page.addStyleTag({content:'html { font-size: 125% !important; }'});
  await page.evaluate(() => document.fonts.ready);
}

for (const m of markets) {
  test('pack headings, unit rates and cents stay intact with larger text in ' + m.code, async ({page}) => {
    await openLargeText(page, m.packs);
    await page.locator('[data-sample=rice]').click();
    await expect(page.locator('[data-best-rate]')).toContainText('/kg');
    const math = page.locator('.pc-result-summary [data-checkout-math]');
    await expect(math).toHaveText(m.code === 'MXN'
      ? 'A · 2 × MXN 20 = MXN 40 B · 1 × MXN 28 = MXN 28'
      : 'A · 2 × USD 1.50 = USD 3 B · 1 × USD 2 = USD 2');
    for (const width of [320, 360, 390, 430, 850, 1280]) {
      await page.setViewportSize({width, height:740});
      const broken = await page.locator('#pack-heading, [data-best-rate], [data-metric-value], [data-value=rate], [data-value=cost]').evaluateAll(elements => {
        const failures = [];
        for (const el of elements) {
          const text = el.firstChild;
          for (const match of text.data.matchAll(/[^ ]+/gu)) {
            const range = document.createRange();
            range.setStart(text, match.index);
            range.setEnd(text, match.index + match[0].length);
            if (range.getClientRects().length > 1) failures.push(match[0]);
          }
        }
        return failures;
      });
      expect(broken, 'broken word or amount at ' + width).toEqual([]);
      expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(width);
    }
    await page.setViewportSize({width:390, height:740});
    await page.emulateMedia({colorScheme:'dark'});
    const price = page.locator('#pack-priceB');
    await price.fill('30,50');
    await page.locator('#pack-calculator button[type=submit]').click();
    await expect(price).toBeFocused();
    await expect(price).toHaveValue('30,50');
    await expect(price).toHaveAttribute('aria-invalid', 'true');
    await expect(page.locator('#pack-priceB-error')).toContainText(m.point);
    await expect(page.locator('#pack-priceB-error')).toContainText('30.50');
    await expect(page.locator('[data-pack-results]')).toBeHidden();
    await expect(math).toBeHidden();
    await price.fill('30.50');
    await expect(page.locator('[data-pack-results]')).toBeVisible();
    await expect(page.locator('#pack-priceB-error')).toBeEmpty();
    await expect(math).toContainText('30.50');
    await page.locator('#pack-mode-unit').check();
    await expect(math).toBeHidden();
  });

  test('weight and fluid ounces have distinct short labels in ' + m.code, async ({page}) => {
    await page.setViewportSize({width:390, height:844});
    await page.goto(m.packs);
    for (const [unit, label] of [['oz', m.code === 'USD' ? 'oz (weight)' : 'oz (peso)'],
      ['fl-oz', m.code === 'USD' ? 'US fl oz' : 'fl oz (EUA)']]) {
      await page.locator('#pack-unit').selectOption(unit);
      for (const id of ['unitA', 'unitB', 'needUnit']) {
        const select = page.locator('#pack-' + id);
        await select.selectOption(unit);
        await expect(select.locator('option:checked')).toHaveText(label);
        expect((await select.boundingBox()).height).toBeGreaterThanOrEqual(44);
      }
    }
  });

  test('a list quantity waits for confirmation of the price per can in ' + m.code, async ({page}) => {
    const mx = m.code === 'MXN';
    await page.goto(mx ? '/es/lista-del-super/' : '/grocery-list/');
    const qty = page.locator('#worksheet tbody tr').first().locator('input[type=text]').nth(1);
    await qty.fill(mx ? '3 latas' : '3 cans');
    await page.locator('[data-sheet-estimate]').click();
    const row = page.locator('[data-trip-row]').first();
    await expect(row.locator('[data-source-qty]')).toContainText(mx ? 'por lata, confirma para usar 3' : 'per can, confirm below to fill in 3');
    await row.locator('[data-price]').fill('2.50');
    await expect(row.locator('[data-qty]')).toHaveValue('');
    await expect(page.locator('[data-subtotal]')).toHaveText(m.code + ' 0.00');
    await row.locator('[data-price-basis]').click();
    await expect(row.locator('[data-qty]')).toHaveValue('3');
    await expect(row.locator('[data-line-total]')).toHaveText(m.code + ' 7.50');
    await expect(row.locator('[data-source-qty]')).toHaveText(mx ? 'Cantidad en tu lista · 3 latas' : 'Checklist quantity · 3 cans');
  });

  test('an over-budget subtotal gives a visible warning until corrected in ' + m.code, async ({page}) => {
    await openLargeText(page, m.trip);
    const limit = page.locator('#trip-limit');
    const total = page.locator('#trip-total');
    const warning = total.locator('.te-warning-mark');
    await expect(warning).toBeHidden();
    await limit.fill('0');
    await expect(total.locator('[data-balance-label]')).toHaveText(m.partial);
    await expect(warning).toBeVisible();
    await page.locator('[data-trip-row] [data-price]').last().fill('0');
    await expect(total.locator('[data-balance-label]')).toHaveText(m.over);
    await expect(total.locator('[data-balance]')).toHaveText(m.code + ' ' + m.known);
    for (const colorScheme of ['light', 'dark']) {
      await page.emulateMedia({colorScheme});
      await expect(warning).toBeVisible();
      const warm = await total.evaluate(el => {
        const [r, g, b] = getComputedStyle(el).backgroundColor.match(/\d+/g).map(Number);
        return r > g && r > b;
      });
      expect(warm).toBe(true);
    }
    await limit.fill(m.known);
    await expect(warning).toBeHidden();
    await expect(total.locator('[data-balance]')).toHaveText(m.code + ' 0.00');
    await limit.fill('0');
    await expect(warning).toBeVisible();
    await limit.clear();
    await expect(warning).toBeHidden();
  });

  test('review opens with the first priced row and save action in view in ' + m.code, async ({page}) => {
    await openLargeText(page, m.trip);
    const row = page.locator('[data-trip-row]').first();
    await row.locator('[data-item]').fill('Cheddar');
    await row.locator('[data-qty]').fill('1');
    await row.locator('[data-price]').fill('4.50');
    const review = page.locator('[data-return-review]');
    await review.evaluate(el => el.scrollIntoView({block:'end'}));
    await review.click();
    await expect(review).toHaveAttribute('aria-expanded', 'true');
    await expect(page.locator('#return-title')).toBeFocused();
    await expect(page.locator('#return-title')).toBeInViewport({ratio:1});
    await expect(page.locator('[data-return-lines] li')).toHaveCount(1);
    await expect(page.locator('[data-return-lines] li')).toContainText('Cheddar');
    await expect(page.locator('[data-return-lines] li')).toContainText(m.code + ' 4.50');
    await expect(page.locator('[data-return-lines] li')).toBeInViewport({ratio:1});
    await expect(page.locator('[data-return-save]')).toBeInViewport({ratio:1});
    await page.locator('[data-return-cancel]').click();
    await expect(row.locator('[data-price]')).toBeFocused();
    await expect(row.locator('[data-price]')).toBeInViewport({ratio:1});
    await row.locator('[data-price]').fill('3.20');
    await expect(row.locator('[data-line-total]')).toContainText('3.20');
    await expect(review).toHaveAttribute('aria-expanded', 'false');
    await expect(page.locator('[data-return-panel]')).toBeHidden();
  });
}
