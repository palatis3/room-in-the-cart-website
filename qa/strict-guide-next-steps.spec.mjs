import {test,expect} from '@playwright/test';

// Visible in the browser isn't enough if the sticky header or return strip
// covers part of the control. Check both edges after fonts and focus settle.
async function readable(target) {
  await expect(target).toBeVisible();
  await expect.poll(() => target.evaluate(async item => {
    await document.fonts.ready;
    const root = document.documentElement;
    const box = item.getBoundingClientRect();
    const top = Math.max(0,document.querySelector('.site-header').getBoundingClientRect().bottom);
    const end = root.clientHeight - (parseFloat(getComputedStyle(root).scrollPaddingBottom) || 0);
    return {top:box.top >= top-1, bottom:box.bottom <= end+1, fits:box.left >= -1 && box.right <= root.clientWidth+1};
  })).toEqual({top:true,bottom:true,fits:true});
}

for (const locale of ['en-US','es-MX']) {
  const es = locale === 'es-MX';
  const pantry = es ? '/es/inventario-de-despensa/' : '/pantry-inventory/';
  const restock = es ? '/es/herramientas/que-falta-en-la-despensa/' : '/tools/pantry-restock-checklist/';
  const pickup = es ? '/es/compra-del-super-incompleta/' : '/grocery-pickup-shortages/';
  const receipt = es ? '/es/del-ticket-a-la-despensa/' : '/receipt-to-pantry/';
  const planner = es ? '/es/plan-de-comidas/' : '/meal-planner/';
  const trips = es ? '/es/herramientas/conviene-ir-a-otra-tienda/' : '/tools/second-store-trip-calculator/';
  const packs = es ? '/es/herramientas/comparar-paquetes/' : '/tools/pack-calculator/';
  const features = es ? '/es/funciones/' : '/features/';
  const shared = es ? '/es/iphone/lista-del-super-compartida/' : '/iphone/shared-grocery-list/';
  const household = es ? '/es/plan-hogar/' : '/household/';
  const period = es ? '/es/iphone/presupuesto-semanal-del-super/' : '/iphone/weekly-grocery-budget/';

  test('a short order leads straight to the missing quantity on a phone · '+locale, async({page})=>{
    await page.setViewportSize({width:360,height:780});
    await page.goto(pickup+'#meal-count');
    const action = page.locator('[data-pickup-handoff]');
    await expect(action).toContainText('6');
    await readable(action);
    expect(await action.evaluate(a => {
      const range = document.createRange(), node = a.firstChild;
      const last = node.textContent.trim().split(/\s+/).slice(-2).join(' ');
      range.selectNodeContents(node);
      range.setStart(node,node.textContent.trim().length - last.length);
      return new Set([...range.getClientRects()].map(b => Math.round(b.top))).size;
    })).toBe(1);
    expect((await action.boundingBox()).y).toBeLessThan((await page.locator('.pickup-amounts').boundingBox()).y);
    await action.click();
    await expect(page).toHaveURL(/#worksheet$/);
    await page.goto(receipt+'#example');
    const top = page.locator('#example .fg-proof-label');
    await readable(top);
    await expect.poll(()=>top.evaluate(el => el.getBoundingClientRect().top -
      document.querySelector('.site-header').getBoundingClientRect().bottom)).toBeLessThan(70);
  });

  test('a long package name and its quantity still make sense on a narrow screen · '+locale, async({page})=>{
    await page.goto(restock);
    const food = page.locator('#restock-2-food');
    const card = page.locator('[data-restock-row]').first();
    const count = card.locator('[data-row-answer]');
    const receive = card.locator('[data-restock-receive]');
    await card.locator('[name=minimum]').fill('5');
    await expect(count).toContainText(es?'2 latas':'2 cans');
    for (const width of [320,360,390]) {
      await page.setViewportSize({width,height:780});
      await page.evaluate(()=>document.fonts.ready);
      expect(await food.evaluate(el=>el.scrollWidth-el.clientWidth)).toBeLessThanOrEqual(1);
      expect(await food.evaluate(el=>el.scrollHeight-el.clientHeight)).toBeLessThanOrEqual(2);
      const bounds = await count.boundingBox();
      expect((await receive.boundingBox()).y).toBeGreaterThanOrEqual(bounds.y+bounds.height-1);
      const quantity = await count.evaluate(el=>{
        const node = el.firstChild, range = new Range();
        range.setStart(node,node.textContent.indexOf('2'));
        range.setEnd(node,node.textContent.length);
        return new Set([...range.getClientRects()].map(rect=>Math.round(rect.top))).size;
      });
      expect(quantity).toBe(1);
    }
    await receive.click();
    await expect(count).toContainText(es?'2 latas':'2 cans');
    await food.fill(es?'Mi avena\n500 g':'My oats\n500 g');
    await page.reload();
    await expect(food).toHaveValue(es?'Mi avena 500 g':'My oats 500 g');
  });

  test('a pantry correction keeps its heading and the food picker comes before date help · '+locale, async({page})=>{
    await page.setViewportSize({width:1440,height:900});
    await page.goto(pantry);
    const foods = page.locator('#worksheet > table tbody tr');
    await foods.first().getByRole('textbox').nth(1).fill('8');
    await page.locator('#pantry-place').selectOption('freezer');
    await expect(page.locator('[data-freezer-example]')).toContainText(es?'frijoles':'frozen corn');
    await page.locator('#worksheet > table tbody tr:visible').first().getByRole('textbox').nth(1).fill('500 g');
    await expect(page.locator('[data-freezer-example]')).toBeHidden();
    await page.locator('[data-prep-jump]').click();
    await readable(page.locator('.fg-pantry-result h3').first());
    await readable(foods.first().locator('[data-preparation] select'));
    await page.setViewportSize({width:360,height:780});
    await page.goto(planner+'#ingredient-dinners');
    await page.locator('[data-personal-ingredients]').click();
    const detail = page.locator('[data-finder-date-help]');
    await expect(detail).toBeVisible();
    // The pending preparation is now the first food choice. A schedule
    // selector can be the first select when no usable foods are present.
    const choice = page.locator('[data-confirm-tortillas]');
    await expect(choice).toBeFocused();
    await readable(choice);
    await readable(page.locator('[data-skip-tortillas]'));
    await choice.click();
    const field = page.locator('.wm-match-form .wm-food select').first();
    await expect(field).toHaveValue('tortilla');
    await readable(field);
    expect((await detail.boundingBox()).y).toBeGreaterThan((await field.boundingBox()).y);
    await expect(detail.locator('a[href$="#package-date"]')).toHaveCount(1);
  });

  test('the two-store comparison can start with two shelf prices · '+locale, async({page})=>{
    await page.setViewportSize({width:1280,height:800});
    await page.goto(trips);
    await page.locator('.ss-pack-prices').click();
    await expect(page).toHaveURL(url=>url.pathname===packs && url.hash==='#pack-heading');
    const link = page.locator('[data-trip-outcome]');
    if(es) {
      await page.locator('#pack-sizeA').fill('500');
      await page.locator('#pack-priceA').fill('20');
      await page.locator('#pack-sizeB').fill('1000');
      await page.locator('#pack-priceB').fill('33');
      await page.locator('#pack-need').fill('1500');
    } else await page.locator('[data-need="18"]').click();
    await expect(link).toBeVisible();
    const href = await page.locator('[data-trip-compare]').getAttribute('href');
    await expect(link).toHaveAttribute('href',href);
    await page.locator('#pack-item-name').fill('Personal grocery');
    await link.click();
    await expect(page).toHaveURL(url=>url.pathname===trips&&url.hash==='#compare-packs'&&!url.search);
    await expect(page.locator('#ss-split')).toHaveValue(es?'53.00':'6.00');
    await expect(page.locator('.ss-pack-prices')).toBeHidden();
    await expect(page.locator('#ss-one')).toBeDisabled();
    await page.locator('[data-ss-packs] input').first().check();
    await expect(page.locator('#ss-one')).toHaveValue(es?'60.00':'7.20');
  });

  test('a saved partial quantity is visible when the editor reopens · '+locale,async({page})=>{
    await page.setViewportSize({width:360,height:780});
    const list = es ? '/es/lista-del-super/' : '/grocery-list/';
    await page.goto(list+'#worksheet');
    await page.locator('#fg-grocery-name').fill(es?'Frijoles':'Beans');
    await page.locator('input[name=amount]').fill(es?'3 latas':'3 cans');
    await page.locator('#fg-grocery-name').press('Enter');
    await page.locator('[data-list-view=store]').click();
    await page.locator('[data-partial-for]').click();
    await page.locator('[data-pick-editor] input').fill('2');
    await page.locator('[data-pick-editor] [type=submit]').click();
    const recap = page.locator('[data-partial-recap]');
    await expect(recap).toBeHidden();
    await page.goto(es?'/es/':'/');
    await page.locator('.site-header a.list-shortcut:visible').first().click();
    await expect(recap).toHaveText(es?'Frijoles · En el carrito: 2 latas · Falta: 1 lata':'Beans · In cart: 2 cans · Left: 1 can');
    await readable(recap);
    expect(await recap.evaluate(el=>{
      const range = document.createRange(), node = el.firstChild;
      range.selectNodeContents(node);
      range.setStart(node,node.textContent.lastIndexOf('1'));
      return new Set([...range.getClientRects()].map(b => Math.round(b.top))).size;
    })).toBe(1);
    await page.locator('[data-list-view=store]').click();
    await page.locator('[data-store-id]').first().check();
    await page.locator('[data-list-view=edit]').click();
    await expect(recap).toBeHidden();
    await page.reload();
    await expect(recap).toBeHidden();
  });

  test('first action, live rice result and weekly budget stay reachable · '+locale,async({page})=>{
    await page.setViewportSize({width:360,height:780});
    await page.goto(features);
    await page.getByRole('searchbox').fill(es?'¿Puedo mandar mi lista sin pagar?':'Can I send my list for free?');
    await page.locator('[data-matches]').click();
    await expect(page).toHaveURL(url=>url.pathname===shared && url.hash==='#web-copy');
    await expect(page.locator('#web-copy-title')).toBeFocused();
    await page.goto(shared+'#picking');
    await page.locator('#sl-last').check();
    await readable(page.locator('.sl-last p'));
    await expect(page.locator('#picking .sl-plan-note')).toContainText(es?'México':'Mexico');
    await page.goto(period+'#budget-choices');
    await readable(page.locator('.period-state:visible .period-balance'));
    await expect(page.locator('.period-before strong')).toHaveText(es?'MXN 640':'USD 50');
    await expect(page.locator('.period-state:visible .period-balance b')).toHaveText(es?'MXN 360':'USD 30');
    expect(await page.locator('.period-state:visible .period-balance b').evaluate(b=>{
      const r = document.createRange();
      r.selectNodeContents(b);
      return new Set([...r.getClientRects()].map(box=>Math.round(box.top))).size;
    })).toBe(1);
    await readable(page.locator('.period-jumps a').first());
    await page.setViewportSize({width:1280,height:800});
    await page.goto(household);
    await page.locator('.hh-entry-actions a[href="#saved-week"]').click();
    await readable(page.locator('#hh-week-title'));
    await page.locator('.hh-offer-links a[href="#hh-restore"]').click();
    await readable(page.locator('#hh-restore summary').first());
    await readable(page.locator('#hh-restore p').first());
  });
}
