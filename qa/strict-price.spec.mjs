import {expect, test} from '@playwright/test';

const markets = [
  {week:'/meal-planner/', dish:'quesadillas', name:'Cheddar', need:'3 oz', alternative:'4 oz', price:'3.99', code:'USD', pack:'pack',
    required:'Needed for dinner', count:'Checkout quantity', unknown:'Pack size unknown.'},
  {week:'/es/plan-de-comidas/', dish:'enfrijoladas', name:'Queso fresco', need:'60 g', alternative:'80 g', price:'29.90', code:'MXN', pack:'paquete',
    required:'Cantidad para la cena', count:'Cantidad a comprar', unknown:'Tamaño del paquete sin especificar.'},
];

for (const m of markets) {
  test('keeps a dinner ingredient and its priced purchase separate in ' + m.code, async ({page,context}) => {
    await page.goto(m.week);
    if (m.code === 'MXN') {
      await page.locator('#ingredient-dinners select[name=food]').nth(1).selectOption('frijol');
      await page.locator('#ingredient-dinners input[name=available]').nth(1).fill('300');
    }
    await page.locator('[data-shop-match="' + m.dish + '"]').click();
    const sheet = page.locator('#worksheet > table tbody tr').filter({has:page.getByText(m.name,{exact:true})}).first();
    const need = sheet.locator('input[type=text]').nth(1);
    await expect(need).toHaveValue(m.need);
    const listURL = page.url();
    await page.locator('[data-sheet-estimate]').click();
    const item = page.locator('[data-trip-row]').filter({has:page.locator('[data-remove][aria-label$="' + m.name + '"]')});
    await expect(item.locator('[data-source-qty]')).toContainText(m.required + ' · ' + m.need);
    await item.getByRole('textbox',{name:m.count,exact:true}).fill('1');
    await item.locator('[data-price]').fill(m.price);
    // Entering a checkout count alone must never infer how much food one pack contains.
    await page.locator('[data-return-review]').click();
    await expect(page.locator('[data-return-lines]')).toContainText(m.required + ' · ' + m.need);
    await expect(page.locator('[data-return-lines]')).toContainText(m.count + ' · 1');
    await page.locator('[data-return-save]').click();
    await expect(need).toHaveValue(m.need);
    await page.locator('[data-sheet-estimate]').click();
    await item.locator('[data-checkout-pack]').click();
    await expect(item.locator('[data-price]')).toHaveValue(m.price);
    await expect(item.locator('[data-line-total]')).toContainText(m.price);
    await expect(item.locator('[data-source-qty]')).toContainText(m.unknown);
    await page.emulateMedia({media:'print'});
    const printed = page.locator('[data-trip-static] tbody tr').filter({hasText:m.name});
    await expect(printed).toBeVisible();
    await expect(printed).toContainText(m.required + ' · ' + m.need);
    await expect(printed).toContainText(m.count + ' · 1');
    await expect(printed).toContainText(m.price);
    await page.emulateMedia({media:'screen'});
    await page.locator('[data-return-review]').click();
    await expect(page.locator('[data-return-lines]')).toContainText(m.price + ' / ' + m.pack);
    await page.locator('[data-return-save]').click();
    // WebKit can complete the click before location.assign commits. Confirm the
    // saved list first so reload exercises persistence on the destination page.
    await expect(page).toHaveURL(listURL);
    await expect(need).toHaveValue(m.need);
    const price = sheet.locator('[data-saved-pricing]');
    await expect(price).toContainText(m.price + ' / ' + m.pack);
    await page.reload();
    await expect(need).toHaveValue(m.need);
    await expect(price).toContainText(m.count + ' · 1');
    await expect(price).toContainText(m.price + ' / ' + m.pack);
    await expect(price).toContainText(m.unknown);
    await page.locator('[data-list-view=store]').click();
    const picked = page.locator('#store-mode li').filter({hasText:m.name});
    await expect(picked).toContainText(m.required + ' · ' + m.need);
    await expect(picked).toContainText(m.count + ' · 1');
    await expect(picked).toContainText(m.price);
    await page.evaluate(() => { window.print = () => window.dispatchEvent(new Event('beforeprint')); });
    await page.locator('[data-print-pending]').click();
    await page.emulateMedia({media:'print'});
    await expect(sheet.locator('.fg-print-value').nth(1)).toBeVisible();
    await expect(sheet.locator('.fg-print-value').nth(1)).toHaveText(m.need);
    await expect(price).toBeVisible();
    await expect(price).toContainText(m.price);
    await page.emulateMedia({media:'screen'});
    await page.locator('[data-sheet-estimate]').click();
    await expect(item.locator('[data-qty]')).toHaveValue('1');
    await expect(item.locator('[data-price]')).toHaveValue(m.price);
    await expect(item.locator('[data-source-qty]')).toContainText(m.need);
    const packSize = m.code === 'USD' ? '8 oz' : '250 g';
    await item.locator('[data-known-pack-size]').fill(packSize);
    await expect(item.locator('[data-source-qty]')).toContainText(packSize);
    await page.locator('[data-return-review]').click();
    await expect(page.locator('[data-return-lines]')).toContainText(packSize);
    await page.locator('[data-return-save]').click();
    await expect(need).toHaveValue(m.need);
    await page.locator('[data-sheet-estimate]').click();
    await expect(item.locator('[data-known-pack-size]')).toHaveValue(packSize);
    await expect(item.locator('[data-line-total]')).toContainText(m.price);
    // Keep an independently edited list row when returning an older estimate.
    const other = await context.newPage();
    await other.goto(listURL);
    const personal = other.locator('#worksheet > table tbody tr').filter({has:other.getByText(m.name,{exact:true})}).first().locator('input[type=text]');
    await expect(personal.nth(1)).toHaveValue(m.need);
    await personal.nth(1).fill(m.alternative);
    await personal.nth(0).fill(m.name + ' ★');
    await page.locator('[data-return-review]').click();
    await expect(page.locator('[data-return-skipped]')).toContainText(m.alternative);
    await expect(page.locator('[data-return-save]')).toBeDisabled();
    await other.reload();
    await expect(other.locator('#worksheet > table tbody tr input[type=text]').first()).toHaveValue(m.name + ' ★');
    await other.close();
  });
}

test('an imported estimate exposes its own total and announcement together on the first ready frame', async ({page}) => {
  await page.addInitScript(() => {
    localStorage.setItem('roominthecart:worksheet:v1:list', JSON.stringify({rows:[
      {id:'cheddar', values:['Cheddar','3 oz','Dairy']},
    ]}));
  });
  let release;
  const held = new Promise(resolve => { release = resolve; });
  await page.route('**/trip-estimator.mjs', async route => {
    await held;
    await route.continue();
  });
  await page.goto('/tools/grocery-cost-estimator/?from=checklist', {waitUntil:'commit'});
  try {
    await expect(page.locator('[data-trip-pending]')).toBeVisible();
    await expect(page.locator('[data-trip-status]')).toHaveText('');
    await expect(page.getByRole('status')).toHaveCount(0);
    await expect(page.locator('[data-subtotal]')).toBeHidden();
    await page.evaluate(() => {
      const section = document.querySelector('#trip-estimator');
      new MutationObserver(() => {
        window.firstEstimate = {total:section.querySelector('[data-subtotal]').textContent,
          status:section.querySelector('[data-trip-status]').textContent};
      }).observe(section, {attributes:true, attributeFilter:['data-enhanced']});
    });
  } finally { release(); }
  await expect(page.locator('#trip-estimator')).toHaveAttribute('data-enhanced','true');
  const first = await page.evaluate(() => window.firstEstimate);
  expect(first.total).toMatch(/USD\s0\.00/);
  expect(first.status).toContain(first.total);
  expect(first.status).toContain('Cheddar');
  expect(first.status).not.toMatch(/Limes|4\.90/);
});

for (const m of markets) {
  test('a small pack warns before checkout and keeps the real dinner amount · ' + m.code, async ({page}) => {
    const es = m.code === 'MXN';
    await page.setViewportSize({width:390,height:844});
    await page.goto(m.week);
    if (es) {
      await page.locator('#ingredient-dinners select[name=food]').nth(1).selectOption('frijol');
      await page.locator('#ingredient-dinners input[name=available]').nth(1).fill('300');
    }
    await page.locator('[data-shop-match="' + m.dish + '"]').click();
    await page.locator('[data-sheet-estimate]').click();
    const item = page.locator('[data-trip-row]').filter({has:page.locator('[data-remove][aria-label$="' + m.name + '"]')});
    const short = es ? '30 g' : '1 oz';
    await page.locator('#trip-limit').fill('4');
    await item.locator('[data-checkout-pack]').click();
    await item.locator('[data-qty]').fill('1');
    await item.locator('[data-price]').fill('3');
    await item.locator('[data-known-pack-size]').fill(es ? '30 g':'2 oz');
    const gap = item.locator('[data-pack-gap]');
    await expect(gap).toContainText(short);
    await expect(gap.locator('button')).toContainText(m.code + ' 6.00');
    const size = item.locator('[data-known-pack-size]');
    await size.fill(es ? '30 mililitros' : '2 L');
    await expect(gap).toContainText(es ? 'No podemos comparar' : 'We can’t compare');
    await expect(gap.locator('button')).toBeHidden();
    await expect(page.locator('#trip-total [data-budget-balance]')).toBeHidden();
    await page.reload();
    await expect(gap).toContainText(es ? 'No podemos comparar' : 'We can’t compare');
    await expect(gap.locator('button')).toBeHidden();
    await size.fill(es ? '30 gramos' : '2 ounces');
    // Even when one and a half packs cover the exact dinner amount, the
    // checkout price must not silently assume the store will split a pack.
    const packages = item.locator('[data-qty]');
    await packages.fill('1.5');
    await expect(packages).toHaveAttribute('aria-invalid','true');
    await expect(item.locator('[data-line-total]')).not.toContainText('4.50');
    await expect(page.locator('#trip-total [data-budget-balance]')).toBeHidden();
    await page.locator('[data-return-review]').click();
    await expect(page.locator('[data-return-save]')).toBeDisabled();
    await packages.fill('1');
    await expect(packages).not.toHaveAttribute('aria-invalid','true');
    await expect(gap).toContainText(short);
    await expect(gap.locator('button')).toContainText(m.code + ' 6.00');
    await expect(page.locator('#trip-total [data-budget-balance]')).toBeHidden();
    await expect(page.locator('#trip-total [data-missing]')).toContainText(short);
    await page.emulateMedia({media:'print'});
    await expect(page.locator('[data-trip-static]')).toContainText(es ? 'Falta para la cena' : 'Still short for dinner');
    await page.emulateMedia({media:'screen'});
    await page.locator('[data-return-review]').click();
    await expect(page.locator('[data-return-lines]')).toContainText(short);
    await page.locator('[data-return-save]').click();
    const row = page.locator('#worksheet tbody tr').filter({has:page.getByText(m.name,{exact:true})}).first();
    await expect(row.locator('[data-saved-pricing]')).toContainText(short);
    await expect(row.locator('input[type="text"]').nth(1)).toHaveValue(m.need);
    await page.locator('[data-list-view="store"]').click();
    await expect(page.locator('#store-mode')).toContainText(short);
    await page.locator('[data-list-view="edit"]').click();
    await page.locator('[data-sheet-estimate]').click();
    await gap.locator('button').click();
    await expect(gap).toBeHidden();
    await expect(item.locator('[data-qty]')).toHaveValue('2');
    await expect(item.locator('[data-source-qty]')).toContainText(m.need);
    await expect(page.locator('#trip-total')).toHaveAttribute('data-over-budget','');
    await expect(item.locator('[data-line-total]')).toHaveText(m.code + ' 6.00');
    await page.reload();
    await expect(item.locator('[data-qty]')).toHaveValue('2');
    await expect(gap).toBeHidden();
  });
}
