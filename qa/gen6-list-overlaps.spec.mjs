import {expect, test} from '@playwright/test';

const markets = [
  {list:'/grocery-list/', week:'/meal-planner/', restock:'/tools/pantry-restock-checklist/',
    scaler:'/tools/recipe-scaler/', manual:'Black beans (15 oz can)', fromShelf:'Black beans (15 oz cans)',
    egg:'Egg', eggs:'Eggs', dry:'Dry black beans', cancel:'Cancel', selected:'2 items added', milk:'Milk (half-gallon cartons)'},
  {list:'/es/lista-del-super/', week:'/es/plan-de-comidas/', restock:'/es/herramientas/que-falta-en-la-despensa/',
    scaler:'/es/herramientas/calculadora-de-porciones/', manual:'Frijoles negros', fromShelf:'Frijoles negros (latas)',
    egg:'Huevo', eggs:'Huevos', dry:'Frijoles negros secos', cancel:'Cancelar', selected:'2 productos agregados', milk:'Leche (cajas de 1 L)'},
];
const namedRows = page => page.locator('#worksheet > table tbody tr');
const persisted = page => page.evaluate(() => JSON.parse(localStorage.getItem('roominthecart:worksheet:v1:list')));
async function personalRow(page, market, name, amount) {
  await page.goto(market.list + '#worksheet');
  await page.locator('[data-blank-sheet]').click();
  const row = namedRows(page).first();
  await row.locator('input[type=text]').nth(0).fill(name);
  await row.locator('input[type=text]').nth(1).fill(amount);
  await row.locator('input[type=text]').nth(2).fill('My aisle');
  return row;
}
for (const market of markets) {
  test('review keeps a personal pick, adds a distinct shelf purchase and undoes only untouched rows on ' + market.list, async ({page}) => {
    const manual = await personalRow(page,market,market.manual,'1 jar');
    await manual.getByRole('checkbox').check();
    const original = await persisted(page);
    await page.goto(market.restock);
    const send = page.locator('[data-restock-add]');
    const review = page.getByRole('dialog');
    await send.click();
    const overlap = review.getByRole('checkbox',{name:new RegExp(market.fromShelf.replace(/[()]/g,'\\$&'))});
    await expect(overlap).not.toBeChecked();
    await expect(review).toContainText('1 jar');
    await review.getByRole('button',{name:market.cancel,exact:true}).click();
    expect(await persisted(page)).toEqual(original);
    await send.click();
    await overlap.check();
    await review.locator('[data-confirm-import]').click();
    await expect(page).toHaveURL(new RegExp(market.list + '#worksheet$'));
    const receipt = page.locator('[data-import-receipt]');
    await expect(receipt).toContainText(market.selected);
    const milk = namedRows(page).filter({has:page.getByText(market.milk,{exact:true})});
    await milk.locator('input[type=text]').nth(1).fill('Family size');
    await receipt.locator('[data-undo-import]').click();
    const kept = (await persisted(page)).rows.filter(r => r.values[0]);
    expect(kept.map(r => r.values[0])).toEqual([market.manual,market.milk]);
    expect(kept[0].checked).toBe(true);
    expect(kept[0].values).toEqual([market.manual,'1 jar','My aisle']);
    expect(kept[1].values[1]).toBe('Family size');
  });

  test('declining a new tomato does not imply the tomato was already on the list on ' + market.scaler, async ({page}) => {
    await personalRow(page,market,market.egg,'1 dozen');
    await page.goto(market.scaler);
    await page.locator('[data-transfer]').click();
    const review = page.getByRole('dialog');
    await review.getByRole('checkbox').last().uncheck();
    await review.locator('[data-confirm-import]').click();
    await expect(page.locator('[data-transfer-status]')).toHaveText(market.eggs === 'Huevos'
      ? 'Omitiste huevos y jitomates. Revisa si tienes orégano.'
      : 'Skipped eggs and tomatoes. Check your oregano.');
    const saved = (await persisted(page)).rows.filter(r => r.values[0]);
    expect(saved.map(r => r.values[0])).toEqual([market.egg]);
  });

  test('recipe shortage may stay off the list and repeated confirmed additions retain source identity on ' + market.scaler, async ({page}) => {
    await personalRow(page,market,market.egg,'1 dozen');
    await page.goto(market.scaler);
    const send = page.locator('[data-transfer]');
    const review = page.getByRole('dialog');
    await send.click();
    await expect(review).toContainText('1 dozen');
    await review.locator('[data-confirm-import]').click();
    await expect(page.locator('[data-transfer-status]')).toHaveText(market.eggs === 'Huevos'
      ? '1 producto agregado. Omitiste huevos. Revisa si tienes orégano.'
      : '1 item added. Skipped eggs. Check your oregano.');
    await page.locator('[data-open-list]').click();
    const before = (await persisted(page)).rows.filter(r => r.values[0]);
    expect(before).toHaveLength(2);
    expect(before[0].values[1]).toBe('1 dozen');
    await page.goto(market.scaler);
    await send.click();
    await review.getByRole('checkbox',{name:new RegExp(market.eggs,'i')}).check();
    await review.locator('[data-confirm-import]').click();
    await page.locator('[data-open-list]').click();
    const separate = (await persisted(page)).rows.filter(r => r.values[0]);
    expect(separate).toHaveLength(3);
    await page.goto(market.scaler);
    await send.click();
    await page.locator('[data-open-list]').click();
    expect((await persisted(page)).rows.filter(r => r.values[0])).toEqual(separate);
    await expect(page.locator('[data-import-receipt]')).toContainText(/No changes|Sin cambios/);
  });

  test('dry beans and canned stock remain different entries on ' + market.restock, async ({page}) => {
    await personalRow(page,market,market.dry,'400 g');
    await page.goto(market.restock);
    await page.locator('[data-restock-add]').click();
    await expect(page).toHaveURL(new RegExp(market.list + '#worksheet$'));
    const foods = (await persisted(page)).rows.map(r => r.values[0]);
    expect(foods).toContain(market.dry);
    expect(foods).toContain(market.fromShelf);
  });
}
test('foreign-language weekly import previews its destination and preserves earlier groceries', async ({page}) => {
  const [en,mx] = markets;
  await page.goto(en.week);
  await page.locator('[data-weekly-shop]').click();
  await expect(page).toHaveURL(/grocery-list\/#worksheet$/);
  const original = (await persisted(page)).rows;
  await page.goto(mx.week);
  await page.locator('[data-weekly-shop]').click();
  const review = page.getByRole('dialog');
  await expect(review.locator('legend')).toContainText('Español');
  await review.locator('summary').click();
  await expect(review.locator('details')).toContainText('Inglés');
  expect((await persisted(page)).rows).toEqual(original);
  const choices = review.getByRole('checkbox');
  for (const checkbox of await choices.all()) await checkbox.uncheck();
  await choices.first().check();
  await review.locator('[data-confirm-import]').click();
  await expect(page).toHaveURL(/lista-del-super\/#worksheet$/);
  const after = (await persisted(page)).rows;
  expect(after).toHaveLength(original.length + 1);
  expect(after.slice(0,original.length)).toEqual(original);
  await page.locator('[data-undo-import]').click();
  expect((await persisted(page)).rows).toEqual(original);
});

for (const [index, market] of markets.entries()) {
  test('combine two compatible cans with two, retain sources, retry and undo on ' + market.restock, async ({page}) => {
    const quantity = index ? '2 latas' : '2 cans';
    const total = index ? '4 latas' : '4 cans';
    await personalRow(page,market,market.fromShelf,quantity);
    const original = (await persisted(page)).rows;
    await page.goto(market.restock);
    await page.locator('#restock-1-minimum').fill('5');
    await page.locator('[data-restock-add]').click();
    const review = page.getByRole('dialog');
    const combine = review.locator('[data-combine-with]');
    await expect(combine).toHaveValue('');
    await expect(combine).toContainText(total);
    expect((await persisted(page)).rows).toEqual(original);
    await combine.selectOption({index:1});
    await review.locator('[data-confirm-import]').click();
    await expect(page).toHaveURL(new RegExp(market.list + '#worksheet$'));
    await expect(namedRows(page).first().locator('input[type=text]').nth(1)).toHaveValue(total);
    await expect(page.locator('[data-combined-origin]')).toContainText(quantity);
    await expect(page.locator('[data-combined-origin]')).toContainText(index ? 'Reposición de despensa' : 'Pantry restock');
    await page.goto(market.restock);
    await page.locator('[data-restock-add]').click();
    await expect(page).toHaveURL(new RegExp(market.list + '#worksheet$'));
    await expect(namedRows(page).first().locator('input[type=text]').nth(1)).toHaveValue(total);
    await expect(page.locator('[data-import-receipt]')).toContainText(/No changes|Sin cambios/);
    await page.locator('[data-undo-import]').click();
    expect((await persisted(page)).rows).toEqual(original);
  });

  test('combination rejects incompatible pack units, partial picks and other-currency prices on ' + market.restock, async ({page}) => {
    await personalRow(page,market,market.fromShelf,'400 g');
    for (const variant of ['unit','partial','currency']) {
      await page.goto(market.list);
      if (variant !== 'unit') await page.evaluate(({variant, name, qty, code}) => {
        const key = 'roominthecart:worksheet:v1:list';
        const draft = JSON.parse(localStorage.getItem(key));
        const row = draft.rows[0];
        row.values = [name,qty,'My aisle'];
        delete row.partial;
        if (variant === 'partial') row.partial = {amount:1,quantity:qty};
        else row.pricing = {name,quantity:qty,count:'2',basisLabel:'1 can',prices:{[code]:'4.00'}};
        localStorage.setItem(key,JSON.stringify(draft));
      },{variant,name:market.fromShelf,qty:index ? '2 latas' : '2 cans',code:index ? 'USD' : 'MXN'});
      await page.goto(market.restock);
      await page.locator('[data-restock-add]').click();
      const review = page.getByRole('dialog');
      await expect(review).toBeVisible();
      await expect(review.locator('[data-combine-with]')).toHaveCount(0);
      await review.getByRole('button',{name:market.cancel,exact:true}).click();
    }
  });
}

for (const [index, market] of markets.entries()) {
  test('withdraw only the restock contribution when the shortage disappears on ' + market.restock, async ({page}) => {
    const qty = index ? '2 latas' : '2 cans';
    const combined = index ? '4 latas' : '4 cans';
    await personalRow(page, market, market.fromShelf, qty);
    await page.goto(market.restock);
    await page.locator('#restock-1-minimum').fill('5');
    await page.locator('[data-restock-add]').click();
    await page.locator('[data-combine-with]').selectOption({index:1});
    await page.locator('[data-confirm-import]').click();
    const amount = namedRows(page).first().locator('input[type=text]').nth(1);
    await expect(amount).toHaveValue(combined);
    await page.goto(market.restock);
    await page.locator('#restock-1-minimum').fill('0');
    await page.locator('[data-restock-add]').click();
    await expect(amount).toHaveValue(qty);
    await page.locator('[data-undo-import]').click();
    await expect(amount).toHaveValue(combined);
    await amount.fill('My revised amount');
    await page.goto(market.restock);
    await page.locator('[data-restock-add]').click();
    const review = page.getByRole('dialog');
    await expect(review).toContainText('My revised amount');
    await review.locator('[data-confirm-import]').click();
    await expect(amount).toHaveValue('My revised amount');
  });
}

for (const [index, market] of markets.entries()) {
  test('either source can revise its contribution to a shared purchase on ' + market.scaler, async ({page}) => {
    await page.goto(market.restock);
    await page.locator('#restock-1-minimum').fill('5');
    await page.locator('[data-restock-add]').click();
    await expect(page).toHaveURL(new RegExp(market.list + '#worksheet$'));
    const id = (await persisted(page)).rows[0].id;
    await page.goto(market.scaler);
    const ingredient = page.locator('[data-editor] fieldset').first();
    await ingredient.locator('[name=name]').fill(market.fromShelf);
    await ingredient.locator('[name=unit]').fill(index ? 'latas' : 'cans');
    await page.locator('[data-transfer]').click();
    await page.locator('[data-combine-with]').selectOption({index:1});
    await page.locator('[data-confirm-import]').click();
    await page.locator('[data-open-list]').click();
    const row = page.locator('#worksheet tbody tr').first();
    const amount = row.locator('input[type=text]').nth(1);
    await expect(amount).toHaveValue(index ? '4 latas' : '4 cans');
    await page.goto(market.restock);
    await page.locator('#restock-1-minimum').fill('6');
    await page.locator('[data-restock-add]').click();
    await page.locator('[data-combine-with]').selectOption({index:1});
    await page.locator('[data-confirm-import]').click();
    await expect(amount).toHaveValue(index ? '5 latas' : '5 cans');
    await page.goto(market.restock);
    await page.locator('#restock-1-minimum').fill('0');
    await page.locator('[data-restock-add]').click();
    await expect(amount).toHaveValue(index ? '2 latas' : '2 cans');
    await expect(row).toHaveAttribute('data-id', id);
    await page.goto(market.scaler);
    await page.locator('[data-transfer]').click();
    await page.locator('[data-open-list]').click();
    await expect(amount).toHaveValue(index ? '2 latas' : '2 cans');
  });
}

test('an open review rechecks edits made to the same list in a second tab', async ({page,context}) => {
  const market = markets[0];
  await personalRow(page,market,market.fromShelf,'2 cans');
  await page.goto(market.restock);
  await page.locator('[data-restock-add]').click();
  const review = page.getByRole('dialog');
  await review.locator('[data-combine-with]').selectOption({index:1});
  const other = await context.newPage();
  await other.goto(market.list);
  await namedRows(other).first().locator('input[type=text]').nth(1).fill('For the picnic');
  await review.locator('[data-confirm-import]').click();
  await expect(review).toContainText('Your list changed');
  await expect(review).toContainText('For the picnic');
  await expect(review.locator('[data-combine-with]')).toHaveCount(0);
  await review.locator('[data-confirm-import]').click();
  await expect(namedRows(page).first().locator('input[type=text]').nth(1)).toHaveValue('For the picnic');
});
