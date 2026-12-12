import {expect, test} from '@playwright/test';

const markets = [
  {list:'/grocery-list/', week:'/meal-planner/', pack:'Frozen broccoli florets', loose:'Boneless chicken thighs', packed:'2 × 12 oz', looseQty:'1 lb', night:2, recipe:'tomato-eggs', extra:'Eggs'},
  {list:'/es/lista-del-super/', week:'/es/plan-de-comidas/', pack:'Tortillas de maíz', loose:'Pechuga de pollo sin hueso', packed:'2 × 12 pzas', looseQty:'249.5 g', night:3, recipe:'nopales-huevo', extra:'Nopales'},
];
const fields = row => row.locator('input[type=text]');
const rowFor = (page, name) => page.locator('#worksheet > table tbody tr').filter({
  has:page.locator('.fg-print-value', {hasText:new RegExp('^' + name + '$')}),
});

for (const market of markets) {
  test('starts a personal list from the first item and recovers it after viewing the example on ' + market.list, async ({page}) => {
    await page.setViewportSize({width:320,height:568});
    await page.goto(market.list);
    const es = market.list.startsWith('/es/');
    const form = page.locator('[data-quick-grocery]');
    const entry = form.locator('input[name=grocery]');
    const rows = page.locator('#worksheet > table tbody tr');
    const itemLabel = es ? '¿Qué necesitas comprar?' : 'What do you need?';
    await expect(entry).toHaveAccessibleName(itemLabel);
    const button = form.getByRole('button');
    const feedback = form.getByRole('status');
    await page.evaluate(() => document.fonts.ready);
    await expect(button).toHaveAccessibleName(es ? 'Empezar mi lista' : 'Start my list');
    await expect(button).toBeInViewport({ratio:1});
    await expect(entry).toBeInViewport({ratio:1});
    await expect(feedback).toHaveCount(0);
    await expect(page.locator('[data-sheet-example]')).toBeVisible();
    await entry.fill('  ');
    await entry.press('Enter');
    await expect(rows).toHaveCount(9);
    await expect(feedback).toHaveCount(0);
    await entry.fill('  Papaya  ');
    await entry.press('Enter');
    await expect(rows).toHaveCount(1);
    await expect(fields(rows.first()).first()).toHaveValue('Papaya');
    await expect(entry).toBeFocused();
    await expect(entry).toHaveValue('');
    await expect(feedback).toHaveText(es ? 'Agregaste Papaya. Lista guardada.' : 'Added Papaya. List saved.');
    await expect(feedback).toBeInViewport({ratio:1});
    await expect(entry).toHaveAccessibleName(itemLabel);
    await expect(button).toHaveAccessibleName(es ? 'Agregar' : 'Add item');
    await expect(button).toBeInViewport({ratio:1});
    await fields(rows.first()).nth(1).fill('3');
    await entry.fill('Café');
    await form.getByRole('button').click();
    await expect(rows).toHaveCount(2);
    await page.locator('[data-list-view=store]').click();
    await expect(form).toBeHidden();
    await expect(page.locator('#store-mode li')).toHaveCount(2);
    await page.locator('[data-list-view=edit]').click();
    await page.locator('[data-reset-sheet]').click();
    await expect(page.locator('[data-sheet-example]')).toBeVisible();
    await page.reload();
    await page.locator('[data-previous-sheet]').click();
    await expect(fields(rows.first()).nth(1)).toHaveValue('3');
    await expect(fields(rows.last()).first()).toHaveValue('Café');
    await expect(rows).toHaveCount(2);
  });

  for (const sessionOnly of [true, false]) {
    test(`reports ${sessionOnly ? 'tab-only' : 'unavailable'} storage at the submitted grocery on ${market.list}`, async ({page}) => {
      await page.addInitScript(sessionOnly => {
        const write = Storage.prototype.setItem;
        Storage.prototype.setItem = function (key, value) {
          if (this === localStorage || !sessionOnly) throw new Error('Storage is disabled.');
          return write.call(this, key, value);
        };
      }, sessionOnly);
      await page.goto(market.list + '#worksheet');
      const form = page.locator('[data-quick-grocery]');
      const entry = form.locator('input[name=grocery]');
      const es = market.list.startsWith('/es/');
      await entry.fill('Guayabas');
      await entry.press('Enter');
      const feedback = form.getByRole('status');
      await expect(feedback).toContainText(es ? 'Agregaste Guayabas.' : 'Added Guayabas.');
      const expected = sessionOnly
        ? (es ? 'duran en esta pestaña' : 'last in this tab')
        : (es ? 'no puede guardar' : 'cannot save');
      await expect(feedback).toContainText(expected);
      await expect(form.locator('input[name=grocery]')).toBeFocused();
      await expect(page.locator('[data-sheet-status]')).toHaveCount(1);
    });
  }

  test('adds a quick item to a legacy saved list without losing its cart state on ' + market.list, async ({page}) => {
    await page.goto(market.list);
    await page.evaluate(() => localStorage.setItem('roominthecart:worksheet:v1:list', JSON.stringify({rows:[
      {id:'original', values:['Arroz', '3 kg', ''], partial:{amount:1, quantity:'3 kg'}},
      {id:'empty', values:['', '', '']},
    ]})));
    await page.reload();
    const entry = page.locator('[data-quick-grocery] input[name=grocery]');
    await entry.fill('Café');
    await entry.press('Enter');
    const rows = page.locator('#worksheet > table tbody tr');
    await expect(rows).toHaveCount(2);
    await expect(rows.first()).toHaveAttribute('data-partial','1');
    await expect(rows.last()).toHaveAttribute('data-id','empty');
    await expect(fields(rows.last()).first()).toHaveValue('Café');
  });

  test('recovers either earlier draft with shopping state on ' + market.list, async ({page}) => {
    await page.goto(market.list + '#worksheet');
    const rows = page.locator('#worksheet > table tbody tr');
    await fields(rows.first()).first().fill('My limes');
    await rows.first().getByRole('checkbox').check();
    await page.locator('[data-blank-sheet]').press('Enter');
    await expect(fields(rows.first()).first()).toBeFocused();
    await expect(page.locator('[data-previous-sheet]')).toBeVisible();
    expect(await page.locator('[data-previous-sheet]').evaluate(restore =>
      !!(restore.compareDocumentPosition(document.querySelector('#worksheet tbody')) & Node.DOCUMENT_POSITION_FOLLOWING))).toBe(true);
    await fields(rows.first()).first().fill('Papaya');
    await fields(rows.first()).nth(1).fill('2');
    await fields(rows.first()).nth(2).fill('Produce');
    await page.locator('[data-reset-sheet]').click();
    await expect(page.locator('[data-sheet-example]')).toBeVisible();
    await page.reload();
    await page.locator('[data-previous-sheet]').click();
    await expect(fields(rows.first()).first()).toHaveValue('Papaya');
    await page.locator('[data-previous-sheet]').click();
    await expect(fields(rows.first()).first()).toHaveValue('My limes');
    await expect(rows.first().getByRole('checkbox')).toBeChecked();
  });

  test('prints only unpicked shopping needs, keeps full print and handles an empty trip on ' + market.list, async ({page}) => {
    await page.goto(market.list + '#worksheet');
    await page.locator('[data-blank-sheet]').click();
    const rows = page.locator('#worksheet > table tbody tr');
    for (const [index, name] of ['Tea', 'Bread', 'Fruit'].entries()) await fields(rows.nth(index)).first().fill(name);
    await fields(rows.nth(2)).nth(1).fill('½ kg');
    await fields(rows.nth(2)).nth(2).fill('Produce');
    await rows.first().getByRole('checkbox').check();
    await page.locator('[data-list-view=store]').click();
    const products = page.locator('#store-mode li');
    const lastGrocery = await products.last().boundingBox();
    expect((await page.locator('[data-print-pending]').boundingBox()).y).toBeGreaterThan(lastGrocery.y);
    // Keep Fruit (with its unit and aisle) on the paper list.
    await products.filter({hasText:'Bread'}).getByRole('checkbox').check();
    const wanted = await products.filter({hasText:'Fruit'}).getByRole('checkbox').getAttribute('data-store-id');
    await page.evaluate(() => { window.printCalls = 0; window.print = () => window.printCalls++; });
    await page.locator('[data-print-pending]').click();
    await page.emulateMedia({media:'print'});
    await expect(rows.filter({visible:true})).toHaveCount(1);
    await expect(rows.filter({visible:true})).toHaveAttribute('data-id', wanted);
    await expect(rows.filter({visible:true})).toContainText('½ kg');
    await expect(rows.filter({visible:true})).toContainText('Produce');
    await page.emulateMedia({media:'screen'});
    await page.locator('[data-print-guide]').click();
    await page.emulateMedia({media:'print'});
    await expect(rows.filter({visible:true})).toHaveCount(9);
    await page.emulateMedia({media:'screen'});
    await products.filter({hasText:'Fruit'}).getByRole('checkbox').check();
    await page.locator('[data-print-pending]').click();
    await expect(page.locator('[data-sheet-status]')).toContainText(/nothing left|no queda nada/i);
    expect(await page.evaluate(() => window.printCalls)).toBe(2);
  });

  test('transfers weekly purchases with shelf packs, loose food, reservations and repeat edits on ' + market.week, async ({page}) => {
    await page.goto(market.list);
    await page.locator('[data-blank-sheet]').click();
    await fields(page.locator('#worksheet > table tbody tr').first()).first().fill('Personal item');
    await page.goto(market.week + '#weekly-groceries');
    const night = page.locator('[data-night="' + market.night + '"]');
    await night.locator('summary').click();
    await night.locator('[data-switch-night]').selectOption(market.recipe);
    const loose = page.locator('[data-grocery]').filter({has:page.locator('.wm-item-name', {hasText:market.loose})});
    await loose.locator('summary').click();
    await loose.locator('[name=stock]').fill('1');
    await loose.locator('[name=reserved]').fill('0.5');
    const picked = page.locator('[data-grocery]').filter({has:page.locator('.wm-item-name', {hasText:market.list === '/grocery-list/' ? 'Russet potatoes' : 'Calabacita'})});
    await picked.locator('[data-picked]').check();
    await page.locator('[data-weekly-shop]').click();
    await expect(page).toHaveURL(new RegExp(market.list + '#worksheet$'));
    const rows = page.locator('#worksheet > table tbody tr');
    await expect(fields(rowFor(page, market.pack)).nth(1)).toHaveValue(market.packed);
    await expect(fields(rowFor(page, market.loose)).nth(1)).toHaveValue(market.looseQty);
    await expect(rowFor(page, 'Personal item')).toHaveCount(1);
    await expect(rowFor(page, market.extra)).toHaveCount(1);
    await expect(rowFor(page, market.list === '/grocery-list/' ? 'Russet potatoes' : 'Calabacita')).toHaveCount(0);
    const count = await rows.count();
    await fields(rowFor(page, market.loose)).nth(1).fill('Personal amount');
    await page.goto(market.week);
    await page.locator('[data-weekly-shop]').click();
    await page.locator('[data-confirm-import]').click();
    await expect(rows).toHaveCount(count);
    await expect(fields(rowFor(page, market.loose)).nth(1)).toHaveValue('Personal amount');
    await expect(page.locator('[data-sheet-status]')).toContainText(market.loose);
  });

  test('offers a printable blank sheet without scripts on ' + market.list, async ({browser, baseURL}) => {
    const context = await browser.newContext({baseURL, javaScriptEnabled:false});
    const page = await context.newPage();
    await page.goto(market.list + '#worksheet');
    const blank = page.locator('.fg-blank-paper');
    await blank.locator('summary').click();
    await page.emulateMedia({media:'print'});
    await expect(blank.locator('table')).toBeVisible();
    await expect(blank.locator('tbody tr')).toHaveCount(9);
    await expect(page.locator('#worksheet > table')).toBeHidden();
    await context.close();
  });
}

test('reviews monthly use against stock, rounds only whole pieces and preserves overlapping manual entries', async ({page}) => {
  await page.goto('/es/lista-del-super/#worksheet');
  await page.locator('[data-blank-sheet]').click();
  const manual = fields(page.locator('#worksheet > table tbody tr').first());
  await manual.first().fill('Leche');
  await manual.nth(1).fill('Mi caja');
  const monthly = page.locator('.fg-list-choices a[href="#despensa-mensual"]');
  await monthly.click();
  await page.locator('#mes-personas').fill('1');
  await page.locator('#mes-dias').fill('7');
  await page.locator('[data-month-review]').click();
  const egg = page.locator('[data-month-buy=huevo]');
  await expect(egg.locator('[data-month-planned]')).toHaveText('3.5 piezas');
  await egg.locator('input').fill('1');
  await expect(egg.locator('[data-month-needed]')).toHaveText('3 piezas');
  await page.locator('[data-month-buy=avena] input').fill('1');
  await page.locator('[data-month-to-list]').click();
  await page.locator('[data-confirm-import]').click();
  await expect(fields(rowFor(page, 'Huevo')).nth(1)).toHaveValue('3 piezas');
  await expect(fields(rowFor(page, 'Frijol seco')).nth(1)).toHaveValue('0.245 kg');
  await expect(fields(rowFor(page, 'Tortillas')).nth(1)).toHaveValue('21 piezas');
  await expect(fields(rowFor(page, 'Leche')).nth(1)).toHaveValue('Mi caja');
  await expect(page.locator('[data-sheet-status]')).toContainText('Leche · 0.875 L');
  await expect(rowFor(page, 'Avena')).toHaveCount(0);
  await monthly.click();
  await egg.locator('input').fill('4');
  await page.locator('[data-month-to-list]').click();
  await page.locator('[data-confirm-import]').click();
  await expect(rowFor(page, 'Huevo')).toHaveCount(0);
  await expect(rowFor(page, 'Frijol seco')).toHaveCount(1);
});
