import {test, expect} from '@playwright/test';

const markets = [
  {lang:'en', currency:'USD', packs:'/tools/pack-calculator/', trip:'/tools/second-store-trip-calculator/'},
  {lang:'es', currency:'MXN', packs:'/es/herramientas/comparar-paquetes/', trip:'/es/herramientas/conviene-ir-a-otra-tienda/'},
];

// The ordinary two-option case can look fine while a cheaper third row squeezes
// a price or its last cent into an implicit column. Test the active comparison.
function brokenTokens(table) {
  const walker = document.createTreeWalker(table, NodeFilter.SHOW_TEXT);
  const range = document.createRange(), split = [];
  for (let node = walker.nextNode(); node; node = walker.nextNode()) {
    if (!node.parentElement.getClientRects().length || node.parentElement.closest('thead')?.offsetHeight <= 2) continue;
    for (const match of node.textContent.matchAll(/[\p{L}]{4,}|\d+\.\d{2}/gu)) {
      range.setStart(node,match.index);
      range.setEnd(node,match.index+match[0].length);
      const lines = [...range.getClientRects()].filter(rect => rect.width > 0).map(rect => Math.round(rect.top));
      if (new Set(lines).size > 1) split.push(match[0]);
    }
  }
  if (document.documentElement.scrollWidth > innerWidth) split.push('horizontal overflow');
  return split;
}

async function assertAboveFold(page, selector) {
  const target = page.locator(selector).first();
  await expect(target).toBeInViewport();
  await expect.poll(async () => (await target.boundingBox()).y -
    await page.locator('.site-header').evaluate(node => node.getBoundingClientRect().bottom)).toBeGreaterThanOrEqual(-1);
}

for (const {lang, currency, packs, trip} of markets) {
  const es = lang === 'es';
  test('pack and time jumps keep the labels visible · ' + lang, async ({page}) => {
    await page.emulateMedia({reducedMotion:'reduce'});
    await page.setViewportSize({width:360,height:780});
    await page.goto(packs);
    await page.locator('[href="#pack-priceA"]').first().click();
    await assertAboveFold(page, '.pc-offer legend');
    await assertAboveFold(page, 'label[for="pack-priceA"]');
    await expect(page.locator('#pack-priceA')).toBeFocused();
    await page.goto(trip);
    await page.locator('.ss-time-jump').click();
    await assertAboveFold(page, 'label[for="ss-minutes"]');
    await expect(page.locator('#ss-count-time')).toBeFocused();
  });

  test('the shorter detour shows the time decision by the fees · ' + lang, async ({page}) => {
    await page.setViewportSize({width:360,height:780});
    await page.goto(trip);
    const fees = page.locator('#ss-fees');
    const reminder = page.locator('[data-ss-decision]');
    await expect(reminder).toBeHidden();
    if (es) await page.locator('#ss-split').fill('770');
    await page.locator('#ss-distance').fill('2');
    await fees.fill('0');
    await expect(reminder).toBeVisible();
    await expect(reminder).toContainText(await page.locator('#ss-outcome').innerText());
    await expect(reminder).toContainText(es ? 'ejemplo' : 'sample');
    if (es) await expect(reminder).toContainText(/una parada.*27\.00/);
    await fees.fill('');
    await expect(reminder).toBeHidden();
    await fees.fill('0');
    await page.locator('#ss-check-window').check();
    await page.locator('#ss-available').fill('1');
    await expect(reminder).toContainText(es ? 'No hay tiempo' : 'isn’t time');
    await expect(reminder).not.toContainText('27.00');
    await page.locator('[data-ss-reset]').click();
    await expect(reminder).toBeHidden();
  });

  test('mixed sizes keep the cents, words and accurate caption in screen and print · ' + lang, async ({page}) => {
    await page.goto(packs);
    await page.locator('[data-need="18"]').click();
    const table = page.locator('[data-pack-results] table');
    await expect(table.locator('[data-offer]')).toHaveCount(3);
    await expect(table.locator('caption')).toContainText(es ? /combinación/ : /mix/);
    await page.evaluate(() => document.fonts.ready);
    for (const [width,size] of [[320,100],[390,100],[768,100],[1280,100],[1440,100],[320,200],[1280,200]]) {
      await page.setViewportSize({width, height:844});
      await page.evaluate(percent => document.documentElement.style.fontSize = percent + '%', size);
      expect(await table.evaluate(brokenTokens), width + 'px at ' + size + '%').toEqual([]);
    }
    await page.evaluate(() => document.documentElement.style.fontSize = '');
    await page.emulateMedia({media:'print'});
    await expect(table.locator('[data-offer="mix"] [data-value="cost"]')).toHaveText(es ? 'MXN 80.00' : 'USD 6.00');
    await expect(page.locator('[data-trip-compare]')).toBeHidden();
    await page.emulateMedia({media:'screen'});
    await page.locator('[data-need="6"]').click();
    await expect(page.locator('[data-trip-compare]')).toBeHidden();
    await expect(table.locator('caption')).not.toContainText(/combinación|mix/);
  });

  test('the example fee cannot silently reverse the cash winner · ' + lang, async ({page}) => {
    await page.goto(trip);
    const field = id => page.locator('#ss-' + id);
    await field('count-time').uncheck();
    await field('one').fill(es?'120':'30');
    await expect(page.locator('[data-ss-origin]')).toContainText(es ? 'ejemplo' : 'sample');
    await field('split').fill(es?'100':'27.50');
    for (const id of ['fees','distance','rate','minutes','hourly']) await expect(field(id)).toHaveValue('');
    await expect(field('complete')).not.toBeChecked();
    await field('distance').fill(es?'6':'4');
    await field('rate').fill(es?'2':'.50');
    await field('complete').check();
    const cash = page.locator('[data-ss-result="cash"]');
    await expect(cash).toHaveText('—');
    await expect(page.locator('[data-ss-fees-link]')).toBeVisible();
    await field('fees').fill('0');
    await expect(cash).toHaveText(es?'MXN 8.00':'USD 0.50');
    await field('fees').fill(es?'12':'1');
    await expect(cash).toHaveText(es?'−MXN 4.00':'−USD 0.50');
    await page.locator('[data-ss-reset]').click();
    await page.locator('[data-ss-start]').click();
    for (const id of ['one','split','fees','distance','rate','minutes','hourly']) await expect(field(id)).toHaveValue('');
    await expect(cash).toHaveText('—');
    await expect(field('complete')).not.toBeChecked();
    await expect(field('count-time')).not.toBeChecked();
  });

  for (const width of [390,1440]) {
    test('pack choice keeps distance and rate still · ' + lang + ' · ' + width, async ({page}) => {
      await page.setViewportSize({width,height:width === 390 ? 844 : 900});
      await page.goto(packs);
      await page.evaluate(({currency,es}) => sessionStorage.setItem('roominthecart:compare-stops:v1', JSON.stringify({
        currency, amounts: es ? ['60.00','66.00','53.00'] : ['7.20','7.20','6.00'],
        leftovers: es ? ['0 g','500 g','0 g'] : ['0 eggs','6 eggs','0 eggs']
      })), {currency,es});
      await page.goto(trip + '#compare-packs');
      const options = page.locator('[data-ss-packs] input');
      await expect(options.first()).toBeVisible();
      await page.evaluate(() => document.fonts.ready);
      const positions = () => page.locator('#ss-complete, #ss-distance, #ss-rate').evaluateAll(
        els => els.map(el => Math.round(el.getBoundingClientRect().top + scrollY)));
      await page.locator('[data-ss-pack-link]').click();
      await expect(options.first()).toBeFocused();
      await expect(options.first()).not.toBeChecked();
      const start = await positions();
      expect(start).toHaveLength(3);
      for (const index of [0,1,0]) {
        await options.nth(index).check();
        await expect(options.nth(index)).toBeChecked();
        const current = await positions();
        for (const [i,y] of start.entries()) expect(Math.abs(y-current[i]), JSON.stringify({start,current})).toBeLessThan(2);
      }
      await page.locator('#ss-one').fill('9');
      await expect(page.locator('[data-ss-extra]')).toBeHidden();
      await expect(page.locator('[data-ss-rounding]')).toBeHidden();
    });
  }

  test('pack comparison transfers only amounts and asks which store is local · ' + lang, async ({page}) => {
    await page.setViewportSize({width:390,height:844});
    await page.goto(packs);
    if (es) {
      await page.locator('#pack-sizeA').fill('500');
      await page.locator('#pack-priceA').fill('20');
      await page.locator('#pack-sizeB').fill('1000');
      await page.locator('#pack-priceB').fill('33');
      await page.locator('#pack-need').fill('1500');
    } else await page.locator('[data-need="18"]').click();
    await page.locator('[data-trip-compare]').click();
    await expect(page).toHaveURL(url => url.pathname === trip && url.hash === '#compare-packs' && !url.search);
    const one = page.locator('#ss-one'), split = page.locator('#ss-split');
    await expect(one).toBeDisabled();
    await expect(split).toHaveValue(es ? '53.00' : '6.00');
    await expect(page.locator('#ss-fees')).toHaveValue('');
    const options = page.locator('[data-ss-packs] input');
    await options.last().check();
    await expect(one).toHaveValue(es ? '66.00' : '7.20');
    const extra = page.locator('[data-ss-extra]');
    await expect(extra).toContainText(es ? /Solo A: 0 g.*Solo B: 500 g.*Dos tiendas: 0 g/ : /Only A: 0 eggs.*Only B: 6 eggs.*Two stores: 0 eggs/);
    await expect(extra.locator('.ss-chosen-pack')).toHaveText(es ? 'Solo B: 500 g' : 'Only B: 6 eggs');
    await expect(page.locator('[data-ss-rounding]')).toBeVisible();
    await options.first().check();
    await expect(one).toHaveValue(es ? '60.00' : '7.20');
    await expect(extra.locator('.ss-chosen-pack')).toHaveText(es ? 'Solo A: 0 g' : 'Only A: 0 eggs');
    await page.locator('#ss-complete').check();
    await page.locator('#ss-distance').fill('6');
    await page.locator('#ss-rate').fill('2');
    await page.locator('#ss-fees').fill('0');
    await expect(page.locator('[data-ss-result="twoStops"]')).toHaveText(currency + (es ? ' 65.00':' 18.00'));
    await page.locator('#ss-count-time').check();
    await page.locator('#ss-minutes').fill('15');
    await page.locator('#ss-hourly').fill('120');
    await expect(page.locator('[data-ss-adjusted-total]')).toContainText(es ? '95.00':'48.00');
    await expect(page.locator('#ss-outcome')).toContainText(es ? '35.00':'40.80');
    // The handoff is single-use. Reload must never substitute the demo prices.
    await page.reload();
    await expect(one).toHaveValue('');
    await expect(split).toHaveValue('');
    await expect(page.locator('[data-ss-no-packs]')).toBeVisible();
    await expect(extra).toBeHidden();
  });
}
