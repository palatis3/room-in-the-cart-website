import {expect, test} from '@playwright/test';

test.use({isMobile:true, hasTouch:true, viewport:{width:360, height:800}});

async function add(page, name, amount) {
  const item = page.locator('#fg-grocery-name');
  await item.fill(name);
  await page.locator('[data-quick-grocery] input[name=amount]').fill(amount);
  await item.press('Enter');
}

for (const [es, name, amount, picked, count, symbol, translated] of [
  [false, 'Milk', '1.5 L', '0.25', '1.50', 'L', 'Precio por litro'],
  [true, 'Arroz', '1½ kg', '0.5', '1.500', 'kg', 'Price per kilo'],
  [false, 'Rice', '750g', '200', '750.0', 'g', 'Precio por gramo'],
  [true, 'Leche', '500 mililitros', '200', '500.00', 'mL', 'Price per milliliter'],
]) {
  test('keep a direct price per ' + symbol + ' and a partial pickup across languages', async ({page}) => {
    const list = es ? '/es/lista-del-super/' : '/grocery-list/';
    await page.goto(list + '#worksheet');
    await add(page, name, amount);
    await page.locator('[data-list-view=store]').click();
    await page.locator('[data-partial-for]').click();
    await page.locator('[data-pick-editor] input').fill(picked);
    await page.locator('[data-pick-editor] [type=submit]').click();
    await page.locator('[data-sheet-estimate]').click();
    const row = page.locator('#trip-estimator[data-enhanced] [data-trip-row]');
    await row.locator('[data-price-basis]').click();
    await row.locator('[data-price]').fill('2.20');
    await page.locator('[data-return-review]').click();
    await page.locator('[data-return-save]').click();
    await expect(page).toHaveURL(url => url.pathname === list);
    await page.getByRole('banner').locator('a[hreflang]').click();
    await page.locator('[data-sheet-estimate]').click();
    await expect(row.locator('[data-price-label]')).toHaveText(translated);
    await expect(row.locator('[data-qty]')).toHaveAccessibleName((es ? 'Quantity' : 'Cantidad') + ' (' + symbol + ')');
    await row.locator('[data-qty]').fill(count);
    await row.locator('[data-price]').fill('2.30');
    await page.locator('[data-return-review]').click();
    await expect(page.locator('[data-return-cart]')).toBeHidden();
    const line = page.locator('[data-return-lines] li');
    await expect(line).toContainText(amount);
    await expect(line).toContainText('2.30 / ' + symbol);
    await page.locator('[data-return-save]').click();
    await expect(page).toHaveURL(url => url.pathname === (es ? '/grocery-list/' : '/es/lista-del-super/'));
    const saved = await page.evaluate(() => JSON.parse(localStorage.getItem('roominthecart:worksheet:v1:list')).rows[0]);
    expect(saved.values.slice(0,2)).toEqual([name, amount]);
    expect(saved.partial).toEqual({amount:Number(picked), quantity:amount});
    expect(saved.pricing.prices).toEqual({[es ? 'MXN' : 'USD']:'2.30'});
  });
}

for (const es of [false, true]) {
  const list = es ? '/es/lista-del-super/' : '/grocery-list/';
  const code = es ? 'MXN' : 'USD';
  const use = es ? 'Usar precio por ' : 'Use price per ';
  const tomato = es ? 'Jitomates' : 'Tomatoes';
  for (const product of [
    {name:tomato, amount:'750 g', picked:'250', left:'500 g', count:'0.75', symbol:'kg',
      unit:'kilo', original:es ? 'gramo' : 'gram', price:'24.50', total:'18.38'},
    {name:es ? 'Leche' : 'Milk', amount:'1250 mL', picked:'500', left:'750 mL', count:'1.25', symbol:'L',
      unit:es ? 'litro' : 'liter', original:es ? 'mililitro' : 'milliliter', price:'21.80', total:'27.25'},
  ]) {
    const {name, amount, picked, left, count, symbol, unit, original, price, total} = product;
    test(code + ' per ' + symbol + ' preserves ' + amount + ' and partial pickup through review and reopening', async ({page}) => {
      await page.goto(list + '#worksheet');
      await add(page, name, amount);
      await page.locator('[data-list-view=store]').click();
      const item = page.locator('#store-mode li');
      await item.locator('[data-partial-for]').click();
      await item.getByRole('spinbutton').fill(picked);
      await item.locator('[type=submit]').click();
      await expect(item).toContainText(left);
      await page.locator('[data-sheet-estimate]').click();
      const row = page.locator('#trip-estimator[data-enhanced] [data-trip-row]');
      await expect(row).toHaveCount(1);
      const quantity = row.locator('[data-qty]');
      const input = row.locator('[data-price]');
      const subtotal = page.locator('[data-subtotal]');
      await expect(row.locator('[data-source-qty]')).toContainText(amount + ' = ' + count + ' ' + symbol);
      await expect(row.getByRole('button', {name:use + original, exact:true})).toBeVisible();
      await expect(quantity).toBeEmpty();
      await input.fill(price);
      await expect(subtotal).toHaveText(code + ' 0.00');
      await row.getByRole('button', {name:use + unit, exact:true}).click();
      await expect(input).toBeFocused();
      await expect(quantity).toHaveValue(count);
      await expect(quantity).toHaveAccessibleName((es ? 'Cantidad' : 'Quantity') + ' (' + symbol + ')');
      await expect(subtotal).toHaveText(code + ' ' + total);
      await page.reload();
      await expect(quantity).toHaveValue(count);
      await expect(row.locator('[data-price-label]')).toHaveText((es ? 'Precio por ' : 'Price per ') + unit);
      await expect(subtotal).toHaveText(code + ' ' + total);
      await page.locator('[data-return-review]').click();
      const review = page.locator('[data-return-lines] li');
      await expect(review).toContainText(amount);
      await expect(review).toContainText(code + ' ' + price + ' / ' + symbol);
      await expect(page.locator('[data-return-cart]')).toBeHidden();
      await page.locator('[data-return-save]').click();
      await expect(page).toHaveURL(url => url.pathname === list);
      await page.reload();
      await expect(page.locator('#worksheet > table tbody input[type=text]').nth(1)).toHaveValue(amount);
      await expect(page.locator('[data-saved-pricing]')).toContainText(code + ' ' + price + ' / ' + symbol);
      await page.getByRole('banner').locator('a[hreflang]').click();
      await page.locator('[data-list-view=store]').click();
      await expect(item).toContainText(left);
      await expect(item).toContainText(picked + ' ' + amount.split(' ')[1]);
      await expect(item).toContainText(code + ' ' + price + ' / ' + symbol);
      await page.locator('[data-sheet-estimate]').click();
      await expect(row.locator('[data-source-qty]')).toContainText(amount);
      await expect(quantity).toHaveValue(count);
      await expect(input).toHaveValue(price);
      await expect(subtotal).toHaveText(code + ' ' + total);
      const translatedUnit = symbol === 'kg' ? 'kilo' : es ? 'liter' : 'litro';
      await expect(row.locator('[data-price-label]')).toHaveText((es ? 'Price per ' : 'Precio por ') + translatedUnit);
      expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
      await quantity.fill(count + '0');
      await page.locator('[data-return-review]').click();
      await expect(review).toContainText(amount);
      await expect(page.locator('[data-return-cart]')).toBeHidden();
      await page.locator('[data-return-cancel]').click();
      await quantity.fill('1');
      await page.locator('[data-return-review]').click();
      await expect(page.locator('[data-return-cart]')).toContainText(name);
      await expect(page.locator('[data-return-save]')).toBeDisabled();
    });
  }

  test(code + ' keeps an edited kilo quantity measurable on the list', async ({page}) => {
    await page.goto(list + '#worksheet');
    await add(page, tomato, '750 g');
    await page.locator('[data-quick-estimate]').click();
    const row = page.locator('#trip-estimator[data-enhanced] [data-trip-row]');
    await row.getByRole('button', {name:use + 'kilo'}).click();
    await row.locator('[data-qty]').fill('0.5');
    await row.locator('[data-price]').fill('24.50');
    await page.locator('[data-return-review]').click();
    await expect(page.locator('[data-return-lines] li')).toContainText('0.5 kg');
    await page.locator('[data-return-save]').click();
    await page.locator('[data-list-view=store]').click();
    const item = page.locator('#store-mode li');
    await item.locator('[data-partial-for]').click();
    await item.getByRole('spinbutton').fill('0.2');
    await item.locator('[type=submit]').click();
    await expect(item).toContainText('0.3 kg');
  });

  test(code + ' converts only explicit, exact metric amounts and resets the price when switching units', async ({page}) => {
    await page.goto(list + '#worksheet');
    await add(page, tomato, es ? '1250.125 gramos' : '1250.125 grams');
    await add(page, es ? 'Arroz' : 'Rice', '2 × 500 g');
    await add(page, es ? 'Azafrán' : 'Saffron', '0.0001 g');
    await page.locator('[data-quick-estimate]').click();
    const rows = page.locator('#trip-estimator[data-enhanced] [data-trip-row]');
    const row = rows.first();
    await expect(rows).toHaveCount(3);
    await expect(rows.nth(1).locator('[data-metric-price]')).toBeHidden();
    await expect(rows.nth(2).locator('[data-metric-price]')).toBeHidden();
    await row.getByRole('button', {name:use + 'kilo'}).click();
    await expect(row.locator('[data-qty]')).toHaveValue('1.250125');
    await row.locator('[data-price]').fill('24.50');
    await row.getByRole('button', {name:es ? 'Usar otra unidad de precio' : 'Use a different price unit'}).click();
    await row.getByRole('button', {name:use + (es ? 'gramo' : 'gram')}).click();
    await expect(row.locator('[data-price]')).toBeEmpty();
    await expect(row.locator('[data-qty]')).toHaveValue('1250.125');
  });
}
