import { expect, test } from '@playwright/test';

const en = '/features/';
const es = '/es/funciones/';

for (const [source, destination] of [[en, es], [es, en]]) {
  test('feature search follows the selected language and preserves result links from ' + source, async ({page}) => {
    const literal = 'Paprika';
    const search = page.getByRole('search');
    const input = search.getByRole('searchbox');
    const matches = page.locator('.fl-feature:visible');
    const language = page.locator('.switch-lang');
    const requests = [];
    page.on('request', request => requests.push(request.url()));
    await page.goto(source);
    await input.fill(literal);
    await page.reload();
    await expect(input).toHaveValue(literal);
    await expect(matches).toHaveCount(1);
    const result = await search.locator('[data-matches]').getAttribute('href');
    await search.locator('[data-matches]').click();
    await language.click();
    await expect(page).toHaveURL(url => url.pathname === destination && url.hash === result && !url.search);
    await expect(input).toHaveValue(literal);
    await expect(matches).toHaveCount(1);
    await expect(page.locator(result)).toBeInViewport();
    await page.reload();
    await expect(input).toHaveValue(literal);
    await page.goBack();
    await expect(input).toHaveValue(literal);
    const localTerm = source === en ? 'microphone' : 'micrófono';
    await input.fill(localTerm);
    const before = await matches.evaluateAll(rows => rows.map(row => row.id));
    expect(before).toContain('talk-or-type');
    await language.click();
    await expect(input).toHaveValue(localTerm);
    expect(await matches.evaluateAll(rows => rows.map(row => row.id))).toEqual(before);
    await expect(search.getByRole('status')).toContainText(String(before.length));
    await expect(search).toBeInViewport();
    await search.locator('[data-clear]').click();
    await expect(input).toHaveValue('');
    await expect(matches).toHaveCount(await page.locator('.fl-feature').count());
    await language.click();
    await expect(input).toHaveValue('');
    await page.reload();
    await expect(input).toHaveValue('');
    await page.goto(destination);
    await expect(input).toHaveValue('');
    expect(requests.some(url => /paprika|microphone|micr%C3%B3fono/i.test(url))).toBe(false);
  });
}

const monthly = [
  {lang:'en-US', list:'/grocery-list/', anchor:'#mexico-monthly-pantry', title:'Plan a month of pantry groceries in Mexico',
    people:'People at home', days:'Days', review:'Review how much to buy', print:'Print monthly pantry plan',
    add:'Add what’s missing to my list', eggs:'Eggs', unit:'pieces', beans:'Dry beans', error:'Enter a whole number'},
  {lang:'es-MX', list:'/es/lista-del-super/', anchor:'#despensa-mensual', title:'Lista de despensa básica para un mes',
    people:'Personas en casa', days:'Días', review:'Revisar cuánto comprar', print:'Imprimir despensa mensual',
    add:'Agregar lo que falta a mi lista', eggs:'Huevo', unit:'piezas', beans:'Frijol seco', error:'Escribe un número entero'},
];

for (const [i, m] of monthly.entries()) {
  const other = monthly[1-i];
  test('complete the Mexican monthly plan in ' + m.lang + ' across language changes', async ({page}) => {
    await page.goto(m.list);
    await page.locator('[data-month-link]').click();
    const planner = page.locator('[data-month-planner]');
    const switcher = page.locator('.switch-lang');
    const eggs = planner.locator('[data-month-buy="huevo"]');
    const beans = planner.locator('[data-month-buy="frijol"]');
    await expect(planner.getByRole('heading',{name:m.title})).toBeVisible();
    await planner.getByLabel(m.people,{exact:true}).fill('3');
    await planner.getByLabel(m.days,{exact:true}).fill('14');
    await planner.getByRole('button',{name:m.review}).click();
    await expect(beans.locator('[data-month-planned]')).toHaveText('1.47 kg');
    await beans.getByRole('spinbutton').fill('0.47');
    await eggs.getByRole('spinbutton').fill('2');
    await expect(beans.locator('[data-month-needed]')).toHaveText('1 kg');
    await expect(eggs.locator('[data-month-needed]')).toHaveText('19 ' + m.unit);
    await switcher.click();
    await expect(page).toHaveURL(url=>url.pathname===other.list && url.hash===other.anchor && !url.search);
    await expect(page.locator('html')).toHaveAttribute('lang',other.lang);
    await expect(planner).toBeInViewport();
    await expect(planner.getByLabel(other.people,{exact:true})).toHaveValue('3');
    await expect(planner.getByLabel(other.days,{exact:true})).toHaveValue('14');
    await expect(beans.getByRole('spinbutton')).toHaveValue('0.47');
    await expect(eggs.locator('[data-month-needed]')).toHaveText('19 ' + other.unit);
    await eggs.getByRole('spinbutton').fill('4');
    await page.goBack();
    await expect(eggs.locator('[data-month-needed]')).toHaveText('17 ' + m.unit);
    await page.reload();
    await expect(eggs.locator('[data-month-needed]')).toHaveText('17 ' + m.unit);
    await planner.getByLabel(m.days,{exact:true}).fill('32');
    await planner.getByRole('button',{name:m.review}).click();
    await expect(planner.getByLabel(m.days,{exact:true})).toBeFocused();
    expect(await planner.getByLabel(m.days,{exact:true}).evaluate(el=>el.validationMessage)).toContain(m.error);
    await planner.getByLabel(m.days,{exact:true}).fill('14');
    await planner.getByRole('button',{name:m.review}).click();
    await page.evaluate(()=>{window.print=()=>{};});
    await planner.getByRole('button',{name:m.print}).click();
    await page.emulateMedia({media:'print'});
    await expect(planner.getByRole('heading',{name:m.title})).toBeVisible();
    await expect(eggs.locator('[data-month-needed]')).toBeVisible();
    await expect(eggs.locator('[data-month-stock-print]')).toBeVisible();
    await expect(eggs.locator('[data-month-stock-print]')).toHaveText('4 ' + m.unit);
    await expect(planner.getByRole('button',{name:m.add})).toBeHidden();
    await expect(page.locator('#worksheet')).toBeHidden();
    await page.emulateMedia({media:'screen'});
    await page.evaluate(()=>window.dispatchEvent(new Event('afterprint')));
    await planner.getByRole('button',{name:m.add}).click();
    await expect(page).toHaveURL(url=>url.pathname===m.list && url.hash==='#worksheet' && !url.search);
    const rows=page.locator('#worksheet > table tbody tr');
    const rowFor=name=>rows.filter({has:page.getByText(name,{exact:true})});
    await expect(rowFor(m.eggs).getByRole('textbox').nth(1)).toHaveValue('17 ' + m.unit);
    await expect(rowFor(m.beans).getByRole('textbox').nth(1)).toHaveValue('1 kg');
    await expect(page.locator('[data-import-receipt]')).toHaveAttribute('data-source-locale',m.lang);
    await expect(page.locator('link[rel=canonical]')).toHaveAttribute('href','https://roominthecart.com'+m.list);
  });

  test('reimport the same Mexican groceries in the other language from ' + m.lang, async ({page}) => {
    const planner = page.locator('[data-month-planner]');
    const rows = page.locator('#worksheet > table tbody tr[data-ingredient-id]');
    const egg = page.locator('#worksheet tr[data-ingredient-id="monthly:es-MX:huevo"]');
    const bean = page.locator('#worksheet tr[data-ingredient-id="monthly:es-MX:frijol"]');
    const quantities = async () => rows.evaluateAll(all => all.map(row => [
      row.dataset.id, row.querySelectorAll('input[type=text]')[1].value,
    ]));
    await page.goto(m.list + m.anchor);
    await planner.getByLabel(m.people,{exact:true}).fill('3');
    await planner.getByLabel(m.days,{exact:true}).fill('14');
    await planner.getByRole('button',{name:m.review}).click();
    await planner.getByRole('button',{name:m.add}).click();
    await expect(rows).toHaveCount(6);
    await expect(egg.getByRole('textbox').nth(1)).toHaveValue('21 ' + m.unit);
    await bean.getByRole('textbox').nth(2).fill('Shelf 27');
    const before = await quantities();
    await page.locator('[data-month-link]').click();
    await page.locator('.switch-lang').click();
    await expect(planner).toBeInViewport();
    await planner.getByRole('button',{name:other.add}).click();
    await expect(rows).toHaveCount(6);
    await expect(egg.getByRole('textbox').first()).toHaveValue(other.eggs);
    await expect(egg.getByRole('textbox').nth(1)).toHaveValue('21 ' + other.unit);
    await expect(bean.getByRole('textbox').first()).toHaveValue(other.beans);
    await expect(bean.getByRole('textbox').nth(2)).toHaveValue('Shelf 27');
    const after = await quantities();
    expect(after).toEqual(before.map(([id, quantity]) => [id, quantity.replace(m.unit,other.unit)]));
    await expect(page.locator('[data-import-receipt]')).toHaveAttribute('data-source-locale',other.lang);
    await egg.getByRole('textbox').nth(2).fill('Shelf 28');
    await page.locator('[data-undo-import]').click();
    await expect(rows).toHaveCount(6);
    await expect(bean.getByRole('textbox').first()).toHaveValue(m.beans);
    await expect(bean.getByRole('textbox').nth(2)).toHaveValue('Shelf 27');
    await expect(egg.getByRole('textbox').nth(2)).toHaveValue('Shelf 28');
    await expect(egg.getByRole('textbox').nth(1)).toHaveValue('21 ' + other.unit);
  });
}

test('an English transfer updates historic Spanish monthly rows and keeps a shopper’s quantity', async ({page}) => {
  await page.goto('/es/lista-del-super/');
  await page.evaluate(() => {
    const oldRow = (food, name, quantity, aisle) => ({
      id:'recipe:monthly:es-MX:' + food, values:[name, quantity, aisle], checked:false,
      recipeSource:{recipeKey:'monthly:es-MX', ingredientId:'monthly:es-MX:' + food, name, quantity, aisle},
    });
    const beans = oldRow('frijol','Frijol seco','2.1 kg','Abarrotes');
    beans.values[1] = '3 kg';
    beans.edited = true;
    localStorage.setItem('roominthecart:worksheet:v1:list',JSON.stringify({
      rows:[beans,oldRow('huevo','Huevo','30 piezas','Huevo y lácteos')], sampleOnly:false,
    }));
  });
  await page.goto('/grocery-list/#mexico-monthly-pantry');
  await page.locator('[data-month-review]').click();
  await page.locator('[data-month-to-list]').click();
  const dialog=page.getByRole('dialog');
  await expect(dialog).toContainText('Frijol seco');
  await dialog.locator('[data-confirm-import]').click();
  await expect(page.locator('#worksheet tr[data-ingredient-id]')).toHaveCount(6);
  const previousBean=page.locator('tr[data-id="recipe:monthly:es-MX:frijol"]');
  await expect(previousBean.getByRole('textbox').nth(1)).toHaveValue('3 kg');
  await expect(page.locator('tr[data-id="recipe:monthly:es-MX:huevo"]').getByRole('textbox').first()).toHaveValue('Eggs');
  await page.locator('[data-undo-import]').click();
  await expect(page.locator('#worksheet tr[data-ingredient-id]')).toHaveCount(2);
  await expect(previousBean.getByRole('textbox').nth(1)).toHaveValue('3 kg');
});

test.describe('monthly pantry example without JavaScript', () => {
  test.use({javaScriptEnabled:false});
  for (const m of monthly) test('read the six Mexico sample foods in ' + m.lang, async ({page}) => {
    await page.goto(m.list + m.anchor);
    const planner=page.locator(m.anchor);
    await expect(planner.getByRole('heading',{name:m.title})).toBeVisible();
    await expect(planner.locator('tbody tr')).toHaveCount(6);
    await expect(planner.locator('[data-month-food=frijol]')).toContainText('2.1 kg');
    await expect(planner.locator('[data-month-food=huevo]')).toContainText('30 ' + m.unit);
    await expect(planner.getByRole('spinbutton')).toHaveCount(0);
    await expect(planner.locator('noscript')).toBeAttached();
    await page.emulateMedia({media:'print'});
    await expect(planner).toBeVisible();
    await expect(page.locator('#worksheet')).toBeHidden();
  });
});
