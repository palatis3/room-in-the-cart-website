import {expect, test} from '@playwright/test';

const key = 'roominthecart:worksheet:v1:list';
const locales = [
  {path:'/grocery-list/', unit:'cans', one:'1 can', two:'2 cans', trip:'/tools/grocery-cost-estimator/'},
  {path:'/es/lista-del-super/', unit:'latas', one:'1 lata', two:'2 latas', trip:'/es/herramientas/calcular-gasto-del-super/'},
];

for (const locale of locales) {
  test('records a partial pickup, prints the remainder, and restores it after undo on ' + locale.path, async ({page}) => {
    await page.setViewportSize({width:320, height:640});
    await page.goto(locale.path + '#store-mode');
    const item = page.locator('#store-mode li').filter({has:page.locator('[data-store-id="example-2"]')});
    const box = item.getByRole('checkbox');
    const edit = item.locator('[data-partial-for]');
    await edit.click();
    const input = item.getByRole('spinbutton');
    await expect(input).toBeFocused();
    await input.fill('4');
    await item.locator('[type=submit]').click();
    await expect(input).toBeVisible();
    await input.fill('1.5');
    await item.locator('[type=submit]').click();
    await expect(input).toBeVisible();
    await input.fill('2');
    await item.locator('[type=submit]').click();
    await expect(box).not.toBeChecked();
    await expect(item.locator('.fg-store-amount')).toContainText(locale.two);
    await expect(item.locator('.fg-store-amount')).toContainText(locale.one);
    expect((await item.locator('.fg-store-name').boundingBox()).width).toBeGreaterThan(120);
    await page.reload();
    await expect(item).toContainText(locale.one);
    await page.evaluate(() => { window.print = () => window.dispatchEvent(new Event('beforeprint')); });
    const quantity = page.locator('#worksheet > table [data-id="example-2"] .fg-print-value').nth(1);
    await page.locator('[data-print-pending]').click();
    await page.emulateMedia({media:'print'});
    await expect(quantity).toBeVisible();
    await expect(quantity).toHaveText(locale.one);
    await page.emulateMedia({media:'screen'});
    await page.locator('[data-print-guide]').click();
    await expect(quantity).toHaveText('3 ' + locale.unit);
    await box.check();
    await expect(box).toBeChecked();
    await page.reload();
    await page.locator('[data-store-undo]').click();
    await expect(box).not.toBeChecked();
    await expect(box).toBeFocused();
    await expect(item).toContainText(locale.two);
    await expect(item).toContainText(locale.one);
    await edit.click();
    await expect(input).toHaveValue('2');
    await input.fill('1');
    await item.locator('[data-pick-cancel]').click();
    await expect(edit).toBeFocused();
    await expect(item).toContainText(locale.two);
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(320);
    await page.locator('[data-sheet-estimate]').click();
    await expect(page).toHaveURL(url => url.pathname === locale.trip);
    const row = page.locator('[data-trip-row]').filter({has:page.locator('[data-item]')}).nth(2);
    await expect(row).toContainText('3 ' + locale.unit);
  });
}

test('keeps older checks, readable measures, and ambiguous shopping text when reopening a saved list', async ({page}) => {
  await page.addInitScript(key => {
    if (localStorage.getItem(key)) return;
    localStorage.setItem(key, JSON.stringify({rows:[
    {id:'old', values:['Coffee', '2 bags', 'Coffee'], picked:true},
    {id:'weight', values:['Rice', '½ kilo', 'Rice']},
    {id:'unknown', values:['Tea', '2–3 boxes or a sampler', 'Tea']},
    ],lastPick:{id:'old', before:false}}));
  }, key);
  await page.goto('/grocery-list/#store-mode');
  await expect(page.locator('[data-store-id=old]')).toBeChecked();
  await page.locator('[data-store-undo]').click();
  await expect(page.locator('[data-store-id=old]')).not.toBeChecked();
  await expect(page.locator('[data-partial-for=unknown]')).toHaveCount(0);
  await expect(page.locator('[data-store-id=unknown]')).toHaveAccessibleName(/2–3 boxes or a sampler/);
  await page.locator('[data-partial-for=weight]').click();
  await page.getByRole('spinbutton').fill('0.125');
  await page.locator('[data-pick-editor] [type=submit]').click();
  await expect(page.locator('#store-mode li').filter({has:page.locator('[data-store-id=weight]')})).toContainText('0.375 kg');
  await page.reload();
  await page.locator('[data-store-undo]').click();
  await expect(page.locator('#store-mode li').filter({has:page.locator('[data-store-id=weight]')})).toContainText('½ kilo');
});

for (const [index, locale] of locales.entries()) {
  test('records partial egg and tomato counts transferred from the recipe scaler on ' + locale.path, async ({page}) => {
    const es = index === 1;
    await page.goto(es ? '/es/herramientas/calculadora-de-porciones/' : '/tools/recipe-scaler/');
    await page.locator('#rs-dinner').fill('4');
    await page.locator('#rs-lunch').fill('2');
    await expect(page.locator('[data-shortages]')).toHaveText(es ? '8 huevos y 3 jitomates' : '8 eggs and 3 tomatoes');
    await page.locator('[data-transfer]').click();
    await page.locator('[data-open-list]').click();
    await expect(page).toHaveURL(url => url.pathname === locale.path);
    await page.locator('[data-list-view=store]').click();
    const items = page.locator('#store-mode li');
    const eggs = items.filter({has:page.locator('[data-store-id$="original-eggs"]')});
    const tomatoes = items.filter({has:page.locator('[data-store-id$="original-tomato"]')});
    const pick = async (item, number) => {
      await item.locator('[data-partial-for]').click();
      const input = item.getByRole('spinbutton');
      await expect(input).toHaveAttribute('step', '1');
      await input.fill(number);
      await item.locator('[type=submit]').click();
    };
    await pick(eggs, '3');
    await pick(tomatoes, '2');
    await page.reload();
    await expect(eggs.locator('.fg-store-amount')).toHaveText(es ? 'En el carrito: 3 huevos · Falta: 5 huevos' : 'In cart: 3 eggs · Left: 5 eggs');
    await expect(tomatoes.locator('.fg-store-amount')).toHaveText(es ? 'En el carrito: 2 jitomates · Falta: 1 jitomate' : 'In cart: 2 tomatoes · Left: 1 tomato');
    await tomatoes.getByRole('checkbox').check();
    await page.goto(locales[1-index].path + '#store-mode');
    await page.locator('[data-store-undo]').click();
    await expect(tomatoes.getByRole('checkbox')).not.toBeChecked();
    await expect(tomatoes.locator('.fg-store-amount')).toHaveText(es ? 'In cart: 2 tomatoes · Left: 1 tomato' : 'En el carrito: 2 jitomates · Falta: 1 jitomate');
    await expect(eggs.locator('.fg-store-amount')).toHaveText(es ? 'In cart: 3 eggs · Left: 5 eggs' : 'En el carrito: 3 huevos · Falta: 5 huevos');
  });
}
