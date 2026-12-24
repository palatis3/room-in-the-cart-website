import {expect, test} from '@playwright/test';

const markets = [
  {lang:'en-US', list:'/grocery-list/', pantry:'/pantry-inventory/', restock:'/tools/pantry-restock-checklist/',
    trip:'/tools/grocery-cost-estimator/', beans:'Black beans', unit:'cans', left:'1 can', cancel:'Cancel'},
  {lang:'es-MX', list:'/es/lista-del-super/', pantry:'/es/inventario-de-despensa/', restock:'/es/herramientas/que-falta-en-la-despensa/',
    trip:'/es/herramientas/calcular-gasto-del-super/', beans:'Frijoles negros', unit:'latas', left:'1 lata', cancel:'Cancelar'},
];
test.use({viewport:{width:320, height:640}});

async function startList(page) {
  const quick = page.locator('[data-quick-grocery] input[name=grocery]');
  await quick.fill('Papaya');
  await quick.press('Enter');
  const inputs = page.locator('#worksheet > table tbody input[type=text]');
  await inputs.nth(1).fill('2');
  await inputs.nth(2).fill('A4');
  return inputs;
}

for (const m of markets) {
  test('Location names and package counts stay readable at double text size in ' + m.lang, async ({page}) => {
    for (const [path, control] of [[m.pantry, '[data-place-label]'], [m.restock, '[data-row-answer]']]) {
      await page.goto(path);
      await page.evaluate(async () => {
        document.documentElement.style.fontSize = '200%';
        await document.fonts.ready;
      });
      const label = page.locator(control).nth(path === m.pantry ? 0 : 1);
      await expect(label).toBeVisible();
      const broken = await label.evaluate(el => {
        const text = el.firstChild;
        const range = new Range();
        for (const word of text.textContent.matchAll(/[a-záéíóúñü]+/giu)) {
          range.setStart(text, word.index);
          range.setEnd(text, word.index + word[0].length);
          if (new Set([...range.getClientRects()].map(r => Math.round(r.top))).size > 1) return word[0];
        }
        return null;
      });
      expect(broken, path).toBeNull();
    }
  });

  test('pantry navigation and a cancelled restock match preserve list edits in ' + m.lang, async ({page, hasTouch}) => {
    await page.goto(m.list);
    const inputs = await startList(page);
    await page.goto(m.pantry);
    const amount = page.locator('#worksheet tbody tr').first().getByRole('textbox').nth(1);
    await amount.fill('8');
    // Commit the edit before WebKit scrolls down to a different control.
    await amount.blur();
    await expect(amount).toHaveValue('8');
    const openList = page.locator('[data-pantry-list]');
    if (hasTouch) await openList.tap();
    else await openList.click();
    await expect(page).toHaveURL(url => url.pathname === m.list && url.hash === '#worksheet');
    await expect(inputs.nth(2)).toHaveValue('A4');

    await page.goto(m.restock);
    await page.locator('#restock-1-food').fill('Papaya');
    await page.locator('.gh-restock summary').click();
    await expect(page.locator('.gh-restock details p')).toBeVisible();
    await page.locator('[data-restock-add]').click();
    const dialog = page.getByRole('dialog');
    await expect(dialog.getByRole('checkbox')).not.toBeChecked();
    await dialog.getByRole('button', {name:m.cancel}).click();
    await page.locator('[data-restock-list]').click();
    await expect(inputs).toHaveCount(3);
    await expect(inputs.first()).toHaveValue('Papaya');
    await expect(inputs.nth(1)).toHaveValue('2');
    await expect(inputs.nth(2)).toHaveValue('A4');
  });

  test('opening a list keeps earlier estimate prices out of a matching new purchase in ' + m.lang, async ({page}) => {
    await page.goto(m.trip);
    const rows = page.locator('[data-trip-row]');
    await rows.first().locator('[data-item]').fill('Papaya');
    await rows.first().locator('[data-qty]').fill('1');
    await rows.first().locator('[data-price]').fill('4.20');
    await page.locator('[data-trip-list]').click();
    await expect(page.locator('[data-sheet-example]')).toBeVisible();
    await startList(page);
    await page.locator('[data-sheet-estimate]').click();
    await expect(rows).toHaveCount(2);
    await expect(rows.last().locator('[data-row-review]')).toBeVisible();
    await expect(rows.last().locator('[data-price]')).toHaveValue('4.20');
    await rows.first().locator('[data-price]').fill('3.25');
    await expect(page.locator('[data-subtotal]')).toContainText('6.50');
    await page.locator('[data-return-review]').click();
    await expect(page.locator('[data-return-lines] li')).toHaveCount(1);
    await expect(page.locator('[data-return-cart]')).toBeHidden();
    await page.locator('[data-return-cancel]').click();
    await page.locator('[data-trip-store]').click();
    await expect(page).toHaveURL(url => url.pathname === m.list && url.hash === '#store-mode');
    await expect(page.locator('#store-mode li')).toHaveCount(1);
    await page.locator('[data-list-view=edit]').click();
    await expect(page.locator('[data-saved-pricing]')).toHaveCount(0);
  });

  test('saving one currency keeps the other price only in the estimate in ' + m.lang, async ({page}) => {
    await page.goto(m.list);
    await startList(page);
    await page.locator('[data-sheet-estimate]').click();
    const currency = page.locator('#trip-currency');
    const price = page.locator('#trip-estimator[data-enhanced] [data-price]');
    const [home, other] = m.lang === 'es-MX' ? ['MXN', 'USD'] : ['USD', 'MXN'];
    await price.fill('1.50');
    await currency.selectOption(other);
    await price.fill('8.01');
    await currency.selectOption(home);
    await page.locator('[data-return-review]').click();
    await page.locator('[data-return-save]').click();
    const savedPrice = page.locator('[data-saved-pricing]');
    await expect(savedPrice).toContainText(home + ' 1.50');
    await expect(savedPrice).not.toContainText(other);
    await page.locator('[data-sheet-estimate]').click();
    await expect(price).toHaveValue('1.50');
    await currency.selectOption(other);
    await expect(price).toHaveValue('8.01');
    await expect(page.locator('[data-subtotal]')).toHaveText(other + ' 16.02');
    await page.locator('[data-trip-list]').click();
    await expect(savedPrice).toContainText(home + ' 1.50');
    await expect(savedPrice).not.toContainText(other);
  });

  test('a price-only save keeps a partial pick and the original spacing in ' + m.lang, async ({page}) => {
    await page.goto(m.list);
    const quick = page.locator('[data-quick-grocery] input[name=grocery]');
    await quick.fill(m.beans);
    await quick.press('Enter');
    const fields = page.locator('#worksheet > table tbody input[type=text]');
    const quantity = '3 ' + m.unit + ' ';
    await fields.first().fill(' ' + m.beans);
    await fields.nth(1).fill(quantity);
    await page.locator('[data-list-view=store]').click();
    const item = page.locator('#store-mode li');
    await item.locator('[data-partial-for]').click();
    await item.getByRole('spinbutton').fill('2');
    await item.locator('[type=submit]').click();
    await page.locator('[data-sheet-estimate]').click();
    const estimate = page.locator('#trip-estimator[data-enhanced] [data-trip-row]');
    await estimate.locator('[data-price-basis]').click();
    await estimate.locator('[data-price]').fill('1.25');
    await page.locator('[data-return-review]').click();
    await expect(page.locator('[data-return-lines] li')).toContainText('1.25');
    await expect(page.locator('[data-return-cart]')).toBeHidden();
    await page.locator('[data-return-save]').click();
    await expect(page).toHaveURL(url => url.pathname === m.list);
    await page.reload();
    await expect(fields.first()).toHaveValue(' ' + m.beans);
    await expect(fields.nth(1)).toHaveValue(quantity);
    await expect(page.locator('[data-saved-pricing]')).toContainText('1.25');
    await page.locator('[data-list-view=store]').click();
    await expect(item).toContainText('2 ' + m.unit);
    await expect(item).toContainText(m.left);
  });

  test('a changed estimate explains a protected partial pick and returns to it in ' + m.lang, async ({page}) => {
    await page.goto(m.list + '#store-mode');
    const beans = page.locator('#store-mode li').filter({has:page.locator('[data-store-id="example-2"]')});
    await beans.locator('[data-partial-for]').click();
    await beans.getByRole('spinbutton').fill('2');
    await beans.locator('[type=submit]').click();
    await page.locator('[data-sheet-estimate]').click();
    const row = page.locator('[data-trip-row]').nth(2);
    await row.locator('[data-price-basis]').click();
    await row.locator('[data-price]').fill('1.25');
    const review = page.locator('[data-return-review]');
    const cart = page.locator('[data-return-cart]');
    await review.click();
    await expect(cart).toBeHidden();
    await page.locator('[data-return-cancel]').click();
    await row.locator('[data-qty]').fill('2');
    await review.click();
    await expect(page.locator('[data-return-skipped]')).toContainText('3 ' + m.unit);
    await expect(cart.locator('strong')).toHaveText(m.beans);
    await expect(cart).toContainText(m.lang === 'en-US' ? 'your cart' : 'carrito');
    await cart.getByRole('link').click();
    await expect(beans).toContainText('2 ' + m.unit);
    await expect(beans).toContainText(m.left);
    await expect(beans.getByRole('checkbox')).not.toBeChecked();
  });
}

for (const m of markets) {
  test('a typed estimate price can be applied once to an exact list item without losing the pick · ' + m.lang, async ({page}) => {
    const es = m.lang === 'es-MX';
    const name = es ? 'Limones' : 'Limes';
    await page.goto(m.list);
    const quick = page.locator('#fg-grocery-name');
    await quick.fill(name);
    await quick.press('Enter');
    const fields = page.locator('#worksheet > table tbody input[type=text]');
    await fields.nth(1).fill('4');
    await fields.nth(2).fill('A4');
    await page.locator('[data-list-view=store]').click();
    const item = page.locator('#store-mode li');
    await item.locator('[data-partial-for]').click();
    await item.getByRole('spinbutton').fill('2');
    await item.locator('[type=submit]').click();
    await page.goto(es ? '/es/herramientas/comparar-paquetes/' : '/tools/pack-calculator/');
    await page.locator('[data-need="18"]').click();
    await page.locator('#pack-item-name').fill(es ? 'Huevos' : 'Eggs');
    await page.locator('[data-transfer-choice="0"]').click();
    await page.locator('#trip-estimator [data-add]').click();
    const rows = page.locator('[data-trip-row]');
    await rows.last().locator('[data-item]').fill(name);
    await rows.last().locator('[data-qty]').fill('4');
    await rows.last().locator('[data-price]').fill('0,25');
    await page.locator('[data-return-review]').click();
    const explanation = page.locator('[data-return-skipped]');
    await expect(explanation).toHaveText((es ? 'Ya está en tu lista' : 'Already on your list') + ' · ' + name);
    await expect(page.locator('[data-return-prices]')).toContainText(es ? 'Guardar solo el precio' : 'Save only the price');
    await expect(page.locator('[data-return-prices]')).toContainText(name);
    const check = page.locator('[data-price-only]');
    await expect(check).not.toBeChecked();
    await check.check();
    await expect(check).toBeFocused();
    await expect(page.locator('[data-return-lines] li')).toHaveCount(3);
    await expect(page.locator('[data-return-skipped]')).toBeEmpty();
    await check.uncheck();
    await expect(page.locator('[data-return-lines] li')).toHaveCount(2);
    await check.check();
    await page.locator('[data-return-save]').click();
    await expect(page).toHaveURL(u => u.pathname === m.list);
    await page.reload();
    const list = await page.evaluate(() => JSON.parse(localStorage.getItem('roominthecart:worksheet:v1:list')));
    const matched = list.rows.filter(r => r.values[0] === name);
    expect(matched).toHaveLength(1);
    expect(matched[0].values).toEqual([name,'4','A4']);
    expect(matched[0].partial.amount).toBe(2);
    expect(matched[0].pricing.prices[es?'MXN':'USD']).toBe('0.25');
    await page.locator('[data-sheet-estimate]').click();
    // The static worked example also has three rows. Confirm the personal
    // editor has restored the list before checking the price and its owner.
    await expect(page.locator('#trip-estimator')).toHaveAttribute('data-enhanced','true');
    await expect(rows).toHaveCount(3);
    const priced = await rows.evaluateAll(items => items
      .filter(item => item.querySelector('[data-price]').value === '0.25')
      .map(item => item.querySelector('[data-item]').value));
    expect(priced).toEqual([name]);
  });
}
