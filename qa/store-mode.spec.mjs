import {expect, test} from '@playwright/test';

const locales = [
  {lang:'en-US', pickup:'/grocery-pickup-shortages/', meal:'/meal-planner/', shortage:'Wraps', list:'/grocery-list/', trip:'/tools/grocery-cost-estimator/', other:'es-MX', store:'Store mode', edit:'Edit list'},
  {lang:'es-MX', pickup:'/es/compra-del-super-incompleta/', meal:'/es/plan-de-comidas/', shortage:'Tortillas', list:'/es/lista-del-super/', trip:'/es/herramientas/calcular-gasto-del-super/', other:'en-US', store:'En la tienda', edit:'Editar lista'}
];
const sheetRows = page => page.locator('#worksheet > table tbody tr');
const values = rows => rows.evaluateAll(nodes => nodes.map(row => [...row.querySelectorAll('input[type=text]')].map(input => input.value)));

async function pickupHandoff(page, locale) {
  await page.goto(locale.pickup);
  const handoff = page.locator('[data-pickup-handoff]');
  await expect(handoff).toHaveAttribute('href', /\?pickup=wraps#worksheet$/);
  await handoff.click();
  await expect(page.locator('#worksheet')).toHaveAttribute('data-view', 'edit');
  expect(new URL(page.url()).search).toBe('');
}
async function editRow(row, items) {
  const fields = row.locator('input[type=text]');
  for (const [index, value] of items.entries()) await fields.nth(index).fill(value);
}

for (const locale of locales) {
  test('store checkout preserves a pickup shortage through language switches and undo in ' + locale.lang, async ({page}) => {
    await pickupHandoff(page, locale);
    await expect(sheetRows(page)).toHaveCount(1);
    expect((await values(sheetRows(page)))[0].slice(0,2)).toEqual([locale.shortage,'6']);
    expect(new URL(page.url()).search).toBe('');
    await page.getByRole('button',{name:locale.store,exact:true}).click();
    const box = page.locator('[data-store-id="pickup-wraps"]');
    await box.check();
    await expect(page.locator('[data-store-progress]')).toContainText(locale.lang === 'en-US' ? '1 of 1 in cart' : '1 de 1 en el carrito');
    await page.reload();
    await expect(box).toBeChecked();
    await page.getByRole('banner').locator('a[hreflang="' + locale.other + '"]').click();
    await expect(box).toBeChecked();
    await page.getByRole('banner').locator('a[hreflang="' + locale.lang + '"]').click();
    await expect(box).toBeChecked();
    await page.locator('[data-store-undo]').click();
    await expect(box).not.toBeChecked();
    await expect(box).toBeFocused();
    await box.check();
    await page.getByRole('button',{name:locale.edit,exact:true}).click();
    await expect(sheetRows(page).first().getByRole('checkbox')).not.toBeChecked();
    await page.getByRole('button',{name:locale.store,exact:true}).click();
    await page.locator('[data-sheet-estimate]').click();
    await expect(page).toHaveURL(url => url.pathname === locale.trip);
    const tripRows = page.locator('[data-trip-row]');
    await expect(tripRows).toHaveCount(1);
    await expect(tripRows.locator('[data-item]')).toHaveValue(locale.shortage);
    await expect(tripRows.locator('[data-qty]')).toHaveValue('6');
    await tripRows.locator('[data-price]').fill('0.50');
    await expect(page.locator('[data-subtotal]')).toContainText(/3[.,]00/);
  });

  test('the store view keeps home stock, cart picks and typed aisles separate in ' + locale.lang, async ({page}) => {
    await page.setViewportSize({width:320,height:640});
    await pickupHandoff(page, locale);
    const rows = sheetRows(page);
    const add = page.locator('[data-add-line]');
    for (const record of [['Lentils', '2 bags', 'Aisle 6'], ['Milk','1 L',''], ['Rice','1 bag','Aisle 6']]) {
      await add.click();
      await editRow(rows.last(), record);
    }
    await rows.last().getByRole('checkbox').check(); // Already at home.
    await add.click(); // A blank editable line stays off the store checklist.
    await pickupHandoff(page, locale);
    await expect(rows).toHaveCount(5);
    await page.getByRole('button',{name:locale.store,exact:true}).click();
    const groups = page.locator('[data-store-groups]');
    await expect(groups.getByRole('checkbox')).toHaveCount(3);
    await expect(groups.getByRole('heading',{name:'Aisle 6'})).toBeVisible();
    await expect(groups.getByRole('checkbox',{name:/Rice/})).toHaveCount(0);
    const box = groups.getByRole('checkbox',{name:/Lentils.*2 bags/});
    await box.focus(); await page.keyboard.press('Space');
    await expect(box).toBeChecked();
    await page.emulateMedia({forcedColors:'active'});
    await expect(page.locator('[data-store-undo]')).toBeVisible();
    const settings = await page.context().newCDPSession(page);
    await settings.send('Page.setFontSizes',{fontSizes:{standard:32,fixed:26}});
    expect(await page.evaluate(()=>document.documentElement.scrollWidth)).toBe(320);
    await page.emulateMedia({media:'print'});
    await expect(page.locator('#worksheet > table')).toBeVisible();
    await expect(page.locator('#store-mode')).toBeHidden();
    await expect(rows.nth(3).getByRole('checkbox')).toBeChecked();
    await expect(rows.nth(1).getByRole('checkbox')).not.toBeChecked();
    await page.emulateMedia({media:'screen',forcedColors:'none'});
    await page.getByRole('button', {name:locale.edit,exact:true}).click();
    await page.getByRole('button', {name:locale.lang === 'en-US' ? 'Group by aisle' : 'Agrupar por pasillo'}).click();
    await page.reload();
    expect((await values(rows)).map(record => record[0])).toEqual([locale.shortage,'Lentils','Rice','Milk','']);
    await expect(rows.nth(2).getByRole('checkbox')).toBeChecked();
    await expect(rows.nth(2).getByRole('textbox').first()).toHaveAccessibleName(/3$/);
    await page.getByRole('button', {name:locale.store,exact:true}).click();
    await expect(box).toBeChecked();
    await page.locator('[data-sheet-estimate]').click();
    await expect(page.locator('#trip-estimator')).toHaveAttribute('data-enhanced', 'true');
    const tripRows = page.locator('[data-trip-row]');
    await expect.poll(() => tripRows.locator('[data-item]').evaluateAll(inputs => inputs.map(input => input.value))).toEqual([locale.shortage,'Lentils','Milk']);
    expect(page.url()).not.toContain('Lentils');
  });
}

test('viewing the sample list keeps it separate from a pickup shortage', async ({page}) => {
  await page.goto('/grocery-list/#store-mode');
  await expect(page.locator('#store-mode')).toBeVisible();
  await expect(page.locator('[data-store-groups] input')).toHaveCount(8);
  const locale = locales[0];
  await pickupHandoff(page, locale);
  await expect(sheetRows(page)).toHaveCount(1);
  expect((await values(sheetRows(page)))[0].slice(0,2)).toEqual([locale.shortage,'6']);
});

for (const locale of locales) {
  const es = locale.lang === 'es-MX';
  const name = locale.shortage;
  test('a first pickup shortage goes to checkout as six wraps in ' + locale.lang, async ({page}) => {
    await pickupHandoff(page, locale);
    await expect(sheetRows(page)).toHaveCount(1);
    expect(await values(sheetRows(page))).toEqual([[name, '6', es ? 'Tortillería' : 'Bakery']]);
    await page.getByRole('button',{name:locale.store,exact:true}).click();
    const box = page.locator('[data-store-id="pickup-wraps"]');
    await expect(box).toHaveAccessibleName(es ? /Tortillas.*martes.*miércoles.*6/ : /Wraps.*Tuesday.*Wednesday.*6/);
    await box.check();
    await pickupHandoff(page, locale);
    await expect(sheetRows(page)).toHaveCount(1);
    await page.getByRole('button',{name:locale.store,exact:true}).click();
    await expect(box).toBeChecked();
    await page.locator('[data-sheet-estimate]').click();
    const trip = page.locator('[data-trip-row]');
    await expect(trip).toHaveCount(1);
    await expect(trip.locator('[data-item]')).toHaveValue(name);
    await expect(trip.locator('[data-qty]')).toHaveValue('6');
  });
  test('a pickup shortage preserves personal rows and existing checks in ' + locale.lang, async ({page}) => {
    const dinnerFood = es ? 'Frijoles cocidos y escurridos' : 'Cheddar';
    await page.goto(locale.meal + '#ingredient-dinners');
    await page.locator('[data-shop-match]').first().click();
    await expect(sheetRows(page)).toHaveCount(1);
    await page.locator('[data-add-line]').click();
    await editRow(sheetRows(page).last(), ['Oats','2 bags','Aisle 4']);
    await sheetRows(page).last().getByRole('checkbox').check();
    await page.getByRole('button',{name:locale.store,exact:true}).click();
    const dinnerPick = page.locator('[data-store-groups]').getByRole('checkbox', {name: new RegExp(dinnerFood)});
    await dinnerPick.check();
    await pickupHandoff(page, locale);
    await pickupHandoff(page, locale);
    const rows = sheetRows(page);
    expect(await values(rows)).toEqual([
      [dinnerFood, es ? '300 g' : '3 oz', es ? 'Abarrotes' : 'Dairy & eggs'], ['Oats','2 bags','Aisle 4'],
      [name,'6',es ? 'Tortillería':'Bakery']
    ]);
    await expect(rows.nth(1).getByRole('checkbox')).toBeChecked();
    await page.getByRole('button',{name:locale.store,exact:true}).click();
    await expect(dinnerPick).toBeChecked();
    await expect(page.locator('[data-store-id="pickup-wraps"]')).not.toBeChecked();
    await expect(page.locator('[data-store-groups] input')).toHaveCount(2);
  });
}
