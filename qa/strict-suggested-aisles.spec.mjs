import {expect, test} from '@playwright/test';

test.use({isMobile:true, hasTouch:true, viewport:{width:375, height:667}});
const key = 'roominthecart:worksheet:v1:list';
const draft = page => page.evaluate(key => JSON.parse(localStorage.getItem(key)), key);
const markets = [
  {path:'/grocery-list/', action:'Use suggested aisles', other:'Other groceries',
    items:[['Flour tortillas','1 pack','Bakery'], ['Black beans','2 cans','Canned food'],
      ['Eggs','6','Dairy & eggs'], ['Tomatoes','1.5 lb','Produce']]},
  {path:'/es/lista-del-super/', action:'Usar pasillos sugeridos', other:'Otros productos',
    items:[['Tortillas de maíz','½ kg','Tortillería'], ['Frijoles negros','2 latas','Abarrotes'],
      ['Huevos','6','Huevo y lácteos'], ['Jitomates','1.5 kg','Frutas y verduras']]},
];

async function add(page, name, amount) {
  const entry = page.locator('[data-quick-grocery]');
  await entry.locator('[name=grocery]').fill(name);
  await entry.locator('[name=amount]').fill(amount);
  await entry.locator('[type=submit]').tap();
}

for (const m of markets) {
  test('pricing a manual grocery keeps its aisle suggestion separate from imports on ' + m.path, async ({page}) => {
    await page.goto(m.path + '#worksheet');
    const [tortillas, , eggs, tomatoes] = m.items;
    await add(page, eggs[0], eggs[1]);
    await add(page, tomatoes[0], '2');
    const rows = page.locator('#worksheet > table tbody tr');
    await rows.nth(1).getByRole('textbox').nth(2).fill('Local 12');
    const offer = page.locator('[data-suggest-aisles]');
    await expect(offer).toHaveAccessibleName(m.action + ' (1)');
    await page.locator('[data-sheet-estimate]').tap();
    const trip = page.locator('#trip-estimator[data-enhanced] [data-trip-row]');
    await trip.nth(0).locator('[data-price]').fill('2.50');
    await trip.nth(1).locator('[data-price]').fill('3.25');
    // A new item from the estimator also matches the aisle dictionary.
    await page.locator('#trip-estimator [data-add]').tap();
    await trip.last().locator('[data-item]').fill(tortillas[0]);
    await trip.last().locator('[data-qty]').fill('1');
    await trip.last().locator('[data-price]').fill('4.50');
    await page.locator('[data-return-review]').tap();
    await page.locator('[data-return-save]').tap();
    await expect(page).toHaveURL(url => url.pathname === m.path);
    await expect(rows).toHaveCount(3);
    const expected = await draft(page);
    expect(expected.rows.map(row => row.values[2])).toEqual(['','Local 12','']);
    expect(expected.rows[0].estimateSource.name).toBe(eggs[0]);
    expect(expected.rows[2].id).toMatch(/^estimate:/);
    await expect(offer).toHaveAccessibleName(m.action + ' (1)');
    await offer.tap();
    expected.rows[0].values[2] = eggs[2];
    await page.reload();
    await expect(offer).toBeHidden();
    expect(await draft(page)).toMatchObject(expected);
    await page.locator('[data-sheet-estimate]').tap();
    await expect(trip).toHaveCount(3);
    expect(await trip.locator('[data-price]').evaluateAll(inputs => inputs.map(input => input.value))).toEqual(['2.50','3.25','4.50']);
  });

  test('quick entries stay unassigned until accepted in Store mode on ' + m.path, async ({page}) => {
    await page.goto(m.path + '#worksheet');
    const offer = page.locator('[data-suggest-aisles]');
    await expect(offer).toBeHidden();
    for (const [name, amount] of m.items) await add(page,name,amount);
    await expect(offer).toHaveAccessibleName(m.action + ' (4)');
    const original = await draft(page);
    expect(original.rows.map(row => row.values[2])).toEqual(['','','','']);
    await page.locator('[data-group-aisles]').tap();
    await expect(offer).toBeFocused();
    await expect(page.locator('[data-sheet-status]')).toContainText(/No aisles|Aún no hay pasillos/);
    expect(await draft(page)).toEqual(original);
    await page.locator('[data-list-view=store]').tap();
    await page.reload();
    const headings = page.locator('[data-store-groups] h3');
    await expect(headings).toHaveText([m.other]);
    expect(await draft(page)).toEqual(original);
    await expect(offer).toBeInViewport({ratio:1});
    expect((await offer.boundingBox()).height).toBeGreaterThanOrEqual(44);
    const items = page.locator('[data-store-groups] li');
    const beans = items.nth(1);
    await beans.locator('[data-partial-for]').tap();
    await beans.getByRole('spinbutton').fill('1');
    await expect(offer).toBeHidden();
    await beans.locator('button[type=submit]').tap();
    await items.nth(2).getByRole('checkbox').check();
    const expected = await draft(page);
    expected.rows.forEach((row,i) => {row.values[2] = m.items[i][2];});
    await offer.tap();
    await expect(offer).toBeHidden();
    await expect(headings.first()).toBeFocused();
    await expect(headings).toHaveText(m.items.map(item => item[2]));
    expect(await draft(page)).toEqual(expected);
    await page.reload();
    await expect(headings).toHaveText(m.items.map(item => item[2]));
    await expect(items.nth(2).getByRole('checkbox')).toBeChecked();
    await page.locator('[data-store-undo]').tap();
    await expect(items.nth(2).getByRole('checkbox')).not.toBeChecked();
    expect((await draft(page)).rows[1].partial.amount).toBe(1);
  });

  test('edit mode preserves custom aisles and literal names, and only sorts on request on ' + m.path, async ({page}) => {
    await page.setViewportSize({width:320,height:640});
    await page.goto(m.path + '#worksheet');
    const offer = page.locator('[data-suggest-aisles]');
    await page.locator('[data-blank-sheet]').tap();
    await expect(offer).toBeHidden();
    const [first, second, third, last] = m.items;
    await add(page, first[0] + ' XL', '3');
    await expect(offer).toBeHidden();
    await add(page, second[0], second[1]);
    await add(page, third[0], third[1]);
    await add(page, last[0], last[1]);
    await add(page, second[0].toUpperCase(), '2');
    const rows = page.locator('#worksheet > table tbody tr');
    await rows.nth(2).getByRole('textbox').nth(2).fill('Local 12');
    await rows.nth(3).getByRole('checkbox').check();
    await expect(offer).toHaveAccessibleName(m.action + ' (2)');
    await page.evaluate(() => { document.documentElement.style.fontSize = '200%'; });
    await expect(offer).toBeVisible();
    expect(await offer.evaluate(el => el.scrollWidth <= el.clientWidth + 1 && el.getBoundingClientRect().right <= innerWidth)).toBe(true);
    const expected = await draft(page);
    for (const index of [1,4]) expected.rows[index].values[2] = second[2];
    await offer.press('Enter');
    const group = page.locator('[data-group-aisles]');
    await expect(group).toBeFocused();
    expect(await draft(page)).toEqual(expected);
    await expect(rows.nth(1).locator('.fg-print-value').last()).toHaveText(second[2]);
    await group.tap();
    const names = (await draft(page)).rows.map(row => row.values[0]);
    expect(names.slice(0,3)).toEqual([second[0],second[0].toUpperCase(),third[0]]);
    await page.reload();
    await expect(offer).toBeHidden();
    await expect(rows.nth(2).getByRole('textbox').nth(2)).toHaveValue('Local 12');
  });
}

test('one suggestion leaves saved prices, imports and picks intact', async ({page}) => {
  await page.goto('/grocery-list/');
  await page.evaluate(key => localStorage.setItem(key,JSON.stringify({sampleOnly:false,rows:[
    {id:'item', values:['Milk','2 bottles',''], edited:true,
      pricing:{name:'Milk',quantity:'2 bottles',count:'2',basisLabel:'1 bottle',prices:{USD:'2.50'}}},
    {id:'recipe',values:['Eggs','4 eggs',''],recipeSource:{name:'Eggs',quantity:'4 eggs',aisle:''}},
    {id:'custom',values:['Tomatoes','2','Farmstand'],picked:true},
  ]})),key);
  await page.reload();
  const offer = page.getByRole('button',{name:'Use suggested aisles (1)'});
  await expect(offer).toBeVisible();
  await page.locator('[data-list-view=store]').tap();
  await page.locator('[data-show-pending]').tap();
  await expect(page.locator('[data-suggest-aisles]')).toBeHidden();
  await page.locator('[data-cancel-pending]').tap();
  await offer.tap();
  const {rows} = await draft(page);
  expect(rows.map(row => row.values[2])).toEqual(['Dairy & eggs','','Farmstand']);
  expect(rows[0].pricing.prices.USD).toBe('2.50');
  expect(rows[1].recipeSource.aisle).toBe('');
  expect(rows[2].picked).toBe(true);
});
