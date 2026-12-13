import {expect, test} from '@playwright/test';

const lists = ['/grocery-list/', '/es/lista-del-super/'];
const pantry = ['/pantry-inventory/', '/es/inventario-de-despensa/'];
const planners = ['/meal-planner/', '/es/plan-de-comidas/'];
const estimator = ['/tools/grocery-cost-estimator/', '/es/herramientas/calcular-gasto-del-super/'];
const packs = ['/tools/pack-calculator/', '/es/herramientas/comparar-paquetes/'];
const trips = ['/tools/second-store-trip-calculator/', '/es/herramientas/conviene-ir-a-otra-tienda/'];
const readList = page => page.evaluate(() => JSON.parse(localStorage.getItem('roominthecart:worksheet:v1:list')));
const entry = page => page.locator('#fg-grocery-name');
const sheet = page => page.locator('#worksheet > table tbody tr');

test.use({viewport:{width:390, height:844}});

for (const [index, lang] of ['en-US','es-MX'].entries()) {
  const es = !!index;
  const unit = es ? 'latas' : 'cans';
  const name = es ? 'Frijoles' : 'Beans';

  test(lang + ' · a saved phrase can be split and undone before a partial pickup', async ({page}) => {
    await page.setViewportSize({width:360,height:780});
    await page.goto(lists[index] + '#worksheet');
    const phrase = es ? '3 latas de frijoles' : '3 cans of beans';
    await entry(page).fill(phrase);
    await entry(page).press('Enter');
    await page.locator('[data-list-view=store]').click();
    const split = page.locator('[data-store-split]');
    await expect(split).toContainText('3 ' + unit);
    expect((await readList(page)).rows[0].values[0]).toBe(phrase);
    await split.click();
    await expect(page.locator('[data-partial-for]')).toBeFocused();
    await split.click();
    expect((await readList(page)).rows[0].values.slice(0,2)).toEqual([phrase,'']);
    await split.click();
    await page.locator('[data-partial-for]').click();
    await page.locator('#store-mode input[type=number]').fill('2');
    await page.locator('#store-mode input[type=number]').press('Enter');
    await expect(split).toHaveCount(0);
    await expect(page.locator('[data-cart-label]')).toContainText('0/1');
    await page.reload();
    await page.locator('[data-list-view=edit]').click();
    await expect(page.locator('[data-edit-picked]')).toContainText('2 ' + unit);
    await expect(page.locator('[data-edit-picked]')).toContainText(es ? '1 lata':'1 can');
  });

  test(lang + ' · a spelling correction after a full pickup keeps the check after reload', async ({page}) => {
    await page.goto(lists[index] + '#worksheet');
    await entry(page).fill('Garbanzo');
    await page.locator('input[name=amount]').fill('7 ' + unit);
    await entry(page).press('Enter');
    const box = page.locator('[data-store-id]');
    const open = page.locator('[data-list-view=store]');
    const edit = page.locator('[data-list-view=edit]');
    const grocery = sheet(page).first().locator('input[type=text]').first();
    await open.click();
    await box.check();
    await edit.click();
    await grocery.fill('Garbanzos');
    await grocery.press('Tab');
    await expect(page.locator('#fg-choice-count')).toContainText('7 ' + unit);
    await page.locator('#fg-choice-keep').click();
    await expect(grocery).toHaveValue('Garbanzos');
    await open.click();
    await page.reload();
    await expect(box).toBeChecked();
    await expect(page.locator('[data-show-pending]')).toBeHidden();
    await edit.click();
    await grocery.fill('Hummus');
    await grocery.press('Tab');
    await page.locator('#fg-choice-replace').click();
    await open.click();
    await expect(box).not.toBeChecked();
    await page.locator('[data-show-pending]').click();
    await expect(page.locator('#remaining-text')).toHaveValue('Hummus (7 ' + unit + ')');
  });

  test(lang + ' · a long copy starts at its first item and labels a sample separately', async ({page}) => {
    await page.setViewportSize({width:360,height:780});
    await page.goto(lists[index] + '#worksheet');
    const open = page.locator('[data-list-view=store]');
    const show = page.locator('[data-show-pending]');
    const preview = page.locator('#remaining-text');
    const note = page.locator('#remaining-size');
    await open.click();
    await show.click();
    await expect(note).toContainText(es ? 'Ejemplo' : 'Example');
    await page.locator('[data-cancel-pending]').click();
    await page.locator('[data-list-view=edit]').click();
    for (let i = 1; i <= 10; i++) {
      await entry(page).fill(name + ' ' + i);
      await entry(page).press('Enter');
    }
    await open.click();
    await show.click();
    await expect(note).toContainText(es ? '10 productos' : '10 items');
    await expect(note).not.toContainText(es ? 'Ejemplo' : 'Example');
    await expect(preview).toBeFocused();
    expect((await preview.inputValue()).split('\n')).toHaveLength(10);
    expect(await preview.evaluate(el => el.scrollHeight > el.clientHeight)).toBe(true);
    await expect.poll(() => preview.evaluate(el => el.scrollTop)).toBe(0);
    await preview.press('End');
    await preview.press('Escape');
    await show.click();
    await expect.poll(() => preview.evaluate(el => [el.selectionStart,el.scrollTop])).toEqual([0,0]);
  });

  for (const method of ['check','number','partial']) {
    test(lang + ' · a larger target preserves the picked amount through ' + method + ', reload, translation, undo and print', async ({page}) => {
      await page.goto(lists[index] + '#worksheet');
      await entry(page).fill((es ? '7 latas de ' : '7 cans of ') + name);
      await page.locator('[data-split-entry]').click();
      await expect(entry(page)).toHaveValue(name);
      await page.locator('input[name=amount]').press('Enter');
      const quantity = sheet(page).first().locator('input[type=text]').nth(1);
      await expect(quantity).toHaveValue('7 ' + unit);
      const edit = page.locator('[data-list-view=edit]');
      const shop = page.locator('[data-list-view=store]');
      const checkbox = page.locator('[data-store-id]');
      await shop.click();
      if (method === 'check') await checkbox.check();
      else {
        await page.locator('[data-partial-for]').click();
        const field = page.locator('#store-mode input[type=number]');
        await field.fill(method === 'partial' ? '3' : '7');
        await field.press('Enter');
      }
      await edit.click();
      if (method === 'partial') {
        await quantity.fill('3 ' + unit);
        await quantity.blur();
        expect((await readList(page)).rows[0].picked).toBe(true);
      }
      await quantity.fill('9 ' + unit);
      await quantity.blur();
      const picked = method === 'partial' ? 3 : 7;
      const remainder = (9 - picked) + ' ' + unit;
      await shop.click();
      await page.reload();
      await expect(checkbox).not.toBeChecked();
      await expect(page.locator('.fg-store-amount')).toContainText(remainder);
      expect((await readList(page)).rows[0].partial.amount).toBe(picked);
      await checkbox.check();
      await page.goto(lists[1-index] + '#store-mode');
      await page.locator('[data-store-undo]').click();
      await expect(checkbox).not.toBeChecked();
      const translated = (9 - picked) + (es ? ' cans' : ' latas');
      await expect(page.locator('[data-store-progress]')).toContainText(translated);
      await page.evaluate(() => { window.print = () => window.dispatchEvent(new Event('beforeprint')); });
      await page.locator('[data-print-pending]').click();
      await page.emulateMedia({media:'print'});
      const printed = sheet(page).first().locator('.fg-print-value').nth(1);
      await expect(printed).toBeVisible();
      await expect(printed).toHaveText(translated);
    });
  }

  test(lang + ' · one can left previews without notes, prices, picked or at-home items', async ({page}) => {
    await page.goto(lists[index]);
    await page.evaluate(() => {
      Object.defineProperty(navigator, 'clipboard', {value:{writeText:async value => { window.clip = value; }}});
    });
    for (const [item,amount] of [[name,'3 ' + unit],['Milk','1 L'],['Peas','4']]) {
      await entry(page).fill(item);
      await page.locator('input[name=amount]').fill(amount);
      await entry(page).press('Enter');
    }
    await sheet(page).first().locator('input[type=text]').last().fill('Private note · $7');
    await sheet(page).nth(2).getByRole('checkbox').check();
    await page.locator('[data-list-view=store]').click();
    const row = page.locator('#store-mode li').filter({hasText:name});
    await page.locator('#store-mode li').filter({hasText:'Milk'}).getByRole('checkbox').check();
    await row.locator('[data-partial-for]').click();
    await row.getByRole('spinbutton').fill('2');
    await row.getByRole('spinbutton').press('Enter');
    const before = await readList(page);
    const show = page.locator('[data-show-pending]');
    await show.click();
    const text = name + (es ? ' (1 lata)' : ' (1 can)');
    const preview = page.locator('#remaining-text');
    await expect(preview).toHaveValue(text);
    expect(await page.evaluate(() => window.clip)).toBeUndefined();
    await preview.press('Escape');
    await expect(show).toBeFocused();
    await show.click();
    await page.locator('[data-copy-pending]').click();
    expect(await page.evaluate(() => window.clip)).toBe(text);
    await page.evaluate(() => { navigator.clipboard.writeText = () => Promise.reject(new Error('denied')); });
    await page.locator('[data-copy-pending]').click();
    await expect(preview).toBeFocused();
    expect(await preview.evaluate(el => el.value.substring(el.selectionStart, el.selectionEnd))).toBe(text);
    await page.locator('[data-cancel-pending]').click();
    expect(await readList(page)).toEqual(before);
  });

  test(lang + ' · language or preparation cannot reassign the same beans or tortillas to a different unit', async ({page}) => {
    await page.goto(pantry[index]);
    const row = sheet(page).nth(1);
    const choose = row.locator('[data-bean-choice] select');
    const count = row.getByRole('textbox').nth(1);
    const held = row.getByRole('textbox').nth(3);
    await choose.selectOption(es ? 'cooked' : 'canned');
    await count.fill(es ? '150' : '3');
    await held.fill(es ? '20' : '1');
    await sheet(page).first().getByRole('textbox').nth(1).fill('7');
    const type = sheet(page).first().locator('[data-preparation=tortilla] select');
    await expect(type).toHaveValue('');
    await expect(page.locator('[data-pantry-for-dinner]')).toContainText(es ? 'elige la preparación' : 'choose the preparation');
    await type.selectOption(es ? 'corn':'flour');
    await expect(type).toHaveValue(es ? 'corn':'flour');
    await page.goto(pantry[1-index]);
    await expect(type).toHaveValue(es ? 'corn':'flour');
    await expect(choose).toHaveValue(es ? 'cooked':'canned');
    const match = page.locator('[data-pantry-for-dinner]');
    await expect(match).not.toContainText(/Available for dinner|Disponible para la cena/);
    await choose.selectOption(es ? 'canned' : 'cooked');
    await page.reload();
    await expect(count).toHaveValue(es ? '150 g':'3 cans');
    await expect(held).toHaveValue(es ? '20 g':'1 can');
    await expect(match).not.toContainText(/Available for dinner|Disponible para la cena/);
    await count.fill(es ? '2':'150');
    await expect(match).not.toContainText(/Available for dinner|Disponible para la cena/);
    await held.fill(es ? '1':'50');
    await expect(match).toContainText(es ? '1 can' : '100 g');
    await page.locator('[data-counted-dinner]').click();
    await expect(page.locator('.wm-food input')).toHaveCount(1);
    await expect(page.locator('.wm-food input')).toHaveValue(es ? '1':'100');
  });

  test(lang + ' · editing a pantry handoff keeps the next ingredient control still', async ({page}) => {
    await page.goto(pantry[index] + '#worksheet');
    const tortillas = sheet(page).first();
    const beans = sheet(page).nth(1);
    await tortillas.locator('[data-preparation=tortilla] select').selectOption(es ? 'corn':'flour');
    await tortillas.getByRole('textbox').nth(1).fill('6');
    await beans.locator('[data-bean-choice] select').selectOption(es ? 'cooked':'canned');
    await beans.getByRole('textbox').nth(1).fill(es ? '300' : '1');
    await page.locator('.fg-pantry-dinner').click();
    const field = page.locator('#wm-first-amount');
    await expect(field).toHaveValue('6');
    await page.evaluate(() => document.fonts.ready);
    await field.evaluate(el => { el.scrollIntoView({block:'center',behavior:'instant'}); el.focus(); el.select(); });
    const add = page.locator('[data-add-food]');
    const initial = await add.boundingBox();
    const top = await page.evaluate(() => scrollY);
    for (const key of ['6','Backspace','4','Backspace','3']) {
      await page.keyboard.press(key);
      await page.evaluate(() => new Promise(done => requestAnimationFrame(() => requestAnimationFrame(done))));
      const next = await add.boundingBox();
      expect(Math.abs(next.y - initial.y),key).toBeLessThan(2);
      expect(Math.abs(top - await page.evaluate(() => scrollY)),key).toBeLessThan(2);
      expect(await add.evaluate(el => {
        const box = el.getBoundingClientRect();
        return el.contains(document.elementFromPoint(box.left + 8, box.top + box.height / 2));
      })).toBe(true);
    }
    await expect(page.locator('[data-count-differences]')).toContainText(/3 .*6 /);
    await page.locator('[data-use-counts]').click();
    await expect(field).toHaveValue('6');
    await expect(page.locator('[data-count-review]')).toBeHidden();
  });

  test(lang + ' · a tortilla count needs a choice before dinner can use it', async ({page}) => {
    await page.goto(pantry[index] + '#worksheet');
    const fields = sheet(page).first().getByRole('textbox');
    await fields.nth(1).fill('8');
    await fields.nth(3).fill(es ? '2 para el almuerzo' : '2 for lunch');
    const original = () => page.evaluate(() => localStorage.getItem('roominthecart:worksheet:v1:pantry'));
    const before = await original();
    expect(before).toBeTruthy();
    await page.goto(planners[index] + '#ingredient-dinners');
    await page.locator('[data-personal-ingredients]').click();
    const choice = page.locator('[data-tortilla-choice]');
    await expect(choice).toBeVisible();
    await expect(choice).toContainText(/8.*2.*6/);
    await expect(page.locator('[data-match-results]')).toContainText(es ? 'elige el tipo de tortilla' : 'Choose the tortilla type');
    await expect(page.locator('.wm-food')).toHaveCount(0);
    await expect(page.locator('[data-match-id]')).toHaveCount(0);
    await choice.locator('[data-confirm-tortillas]').click();
    await expect(choice).toBeHidden();
    await expect(page.locator('.wm-food select').first()).toHaveValue('tortilla');
    await expect(page.locator('.wm-food input')).toHaveValue('6');
    await expect(page.locator('[data-finder-source]')).not.toContainText(/preparation|preparación/i);
    expect(await original()).toBe(before);
    await page.reload();
    await expect(page.locator('.wm-food input')).toHaveValue('6');
    expect(await original()).toBe(before);
  });

  for (const action of ['skip', 'changed']) {
    test(lang + ' · a tortilla count needs a fresh choice · ' + action, async ({page}) => {
      await page.goto(pantry[index] + '#worksheet');
      const fields = sheet(page).first().getByRole('textbox');
      await fields.nth(1).fill('8');
      await fields.nth(3).fill(es ? '2 para el almuerzo' : '2 for lunch');
      await page.goto(planners[index] + '#ingredient-dinners');
      await page.locator('[data-personal-ingredients]').click();
      const choice = page.locator('[data-tortilla-choice]');
      await expect(choice).toBeVisible();
      const key = 'roominthecart:worksheet:v1:pantry';
      if (action === 'changed') {
        const other = await page.context().newPage();
        await other.goto(pantry[index] + '#worksheet');
        await sheet(other).first().getByRole('textbox').nth(1).fill('3');
        await expect.poll(() => page.evaluate(key => JSON.parse(localStorage.getItem(key)).rows[0].values[1], key)).toBe('3');
        await other.close();
      }
      const before = await page.evaluate(key => localStorage.getItem(key), key);
      await choice.locator(action === 'changed' ? '[data-confirm-tortillas]' : '[data-skip-tortillas]').click();
      await expect(choice).toBeHidden();
      await expect(page.locator('[data-finder-source]')).toContainText(action === 'changed' ? /changed|Cambió/ : /left those|No usamos/);
      await expect(page.locator('.wm-food')).toHaveCount(0);
      await expect(page.locator('[data-match-id]')).toHaveCount(0);
      await page.locator('[data-add-food]').click();
      await expect(page.locator('.wm-food input')).not.toHaveValue('6');
      expect(await page.evaluate(key => localStorage.getItem(key), key)).toBe(before);
    });
  }

  test(lang + ' · the next ingredient stays in the same place as suggestions appear and disappear', async ({page}) => {
    await page.goto(planners[index] + '#ingredient-dinners');
    await page.locator('[data-personal-ingredients]').click();
    await page.evaluate(() => document.fonts.ready);
    const field = page.locator('.wm-food input').first();
    const add = page.locator('[data-add-food]');
    await field.focus();
    await add.evaluate(el => el.scrollIntoView({block:'center',behavior:'instant'}));
    const before = await add.boundingBox();
    for (const value of ['4','','5']) {
      await field.fill(value);
      const after = await add.boundingBox();
      expect(Math.abs(after.y - before.y)).toBeLessThan(2);
      expect(await add.evaluate((el, rect) => el.contains(document.elementFromPoint(rect.x + rect.width/2, rect.y + rect.height/2)),before)).toBe(true);
    }
    await add.click();
    await expect(page.locator('.wm-food')).toHaveCount(2);
  });

  test(lang + ' · list-only estimate, optional earlier items and safe decimal input', async ({page}) => {
    await page.goto(estimator[index]);
    const rows = page.locator('[data-trip-row]');
    await rows.first().locator('[data-item]').fill('Limes');
    await rows.first().locator('[data-qty]').fill('6');
    await rows.first().locator('[data-price]').fill(es ? '9' : '0.89');
    await page.goto(lists[index]);
    await entry(page).fill('Papaya');
    await page.locator('input[name=amount]').fill('1');
    await entry(page).press('Enter');
    await page.locator('[data-sheet-estimate]').click();
    await expect(rows).toHaveCount(1);
    const price = rows.first().locator('[data-price]');
    await price.fill('18,50');
    await expect(price).toHaveValue('18.50');
    await price.fill('1,000');
    await expect(price).toHaveAttribute('aria-invalid','true');
    await price.fill(es ? '50' : '4.99');
    const total = page.locator('[data-subtotal]');
    await expect(total).toHaveText(es ? 'MXN 50.00':'USD 4.99');
    const earlier = page.locator('[data-earlier]');
    await expect(earlier.locator('summary')).toContainText(es ? '54.00' : '5.34');
    await earlier.locator('button').click();
    await expect(total).toHaveText(es ? 'MXN 104.00':'USD 10.33');
    await page.reload();
    await expect(rows).toHaveCount(2);
    await earlier.locator('button').click();
    await expect(total).toHaveText(es ? 'MXN 50.00':'USD 4.99');
    await page.goto(estimator[index] + '?from=checklist');
    await page.locator('[data-return-review]').click();
    await expect(page.locator('[data-return-lines] li')).toHaveCount(1);
    await page.locator('[data-return-cancel]').click();
    await earlier.locator('button').click();
    await expect(rows).toHaveCount(2);
  });

  test(lang + ' · a winning mix stays beside both alternatives, then clears on a different preset', async ({page}) => {
    await page.goto(packs[index]);
    await page.locator('[data-need="18"]').click();
    const mix = page.locator('[data-offer=mix]');
    await expect(mix.locator('[data-value=cost]')).toHaveText(es ? 'MXN 80.00' : 'USD 6.00');
    await expect(page.locator('[data-mix-scope]')).toBeVisible();
    for (const id of ['A','B']) {
      await expect(page.locator('[data-offer='+id+'] [data-value=cost]')).toHaveText(es ? 'MXN 96.00' : 'USD 7.20');
    }
    await page.locator('[data-need="6"]').click();
    await expect(mix).toHaveCount(0);
    await expect(page.locator('[data-mix-scope]')).toBeHidden();
  });

  test(lang + ' · an imported total requires a side and the verdict follows the chosen costs', async ({page}) => {
    await page.goto(trips[index] + '#estimate=' + (es ? 'MXN':'USD') + ',53.00');
    const one = page.locator('#ss-one'), split = page.locator('#ss-split');
    await expect(one).toBeEmpty();
    await expect(split).toBeEmpty();
    await page.locator('[name=estimateStores][value=split]').check();
    await expect(split).toHaveValue('53.00');
    await one.fill('60');
    for (const id of ['distance','rate']) await page.locator('#ss-' + id).fill('0');
    await page.locator('#ss-fees').fill('12');
    await page.locator('#ss-complete').check();
    const verdict = page.locator('[data-ss-heading]');
    await expect(verdict).toContainText(/(Una sola parada|One stop).*5\.00/);
    await page.locator('#ss-fees').fill('3');
    await page.locator('#ss-count-time').check();
    await page.locator('#ss-minutes').fill('45');
    await page.locator('#ss-hourly').fill('12');
    await expect(verdict).toContainText(/(una parada|one stop).*5\.00/);
    await expect(page.locator('[data-ss-note]')).toContainText(/(Dos paradas|Two stops).*4\.00/);
    await page.emulateMedia({media:'print'});
    await expect(verdict).toBeVisible();
  });
}

for (const [index,lang] of ['en-US','es-MX'].entries()) {
  const es = index === 1;
  const label = es ? 'Arroz' : 'Rice';
  const quantity = es ? '3 bolsas de 500 g' : '3 bags of 500 g';
  const left = es ? '1 bolsa de 500 g' : '1 bag of 500 g';
  test(lang + ' · the size follows the remaining bags and a rename protects picks', async ({page}) => {
    await page.goto(lists[index]);
    await entry(page).fill(label);
    await page.locator('input[name=amount]').fill(quantity);
    await entry(page).press('Enter');
    await page.locator('[data-list-view=store]').click();
    const store = page.locator('#store-mode li').first();
    await store.locator('[data-partial-for]').click();
    await store.getByRole('spinbutton').fill('2');
    await store.getByRole('spinbutton').press('Enter');
    await expect(store).toContainText(left);
    await page.reload();
    await page.locator('[data-show-pending]').click();
    await expect(page.locator('#remaining-text')).toHaveValue(label + ' (' + left + ')');
    await page.locator('[data-list-view=edit]').click();
    const item = sheet(page).first().locator('input[type=text]').first();
    await item.fill(label + ' Uno');
    await item.press('Tab');
    const dialog = page.locator('.fg-name-choice');
    await expect(dialog).toBeVisible();
    await expect(dialog).toContainText('500 g');
    expect((await readList(page)).rows[0].values[0]).toBe(label);
    await dialog.press('Escape');
    await expect(item).toHaveValue(label);
    await item.fill(label + ' Dos');
    await item.press('Tab');
    await dialog.locator('#fg-choice-keep').click();
    await expect(dialog).toHaveCount(0);
    await page.reload();
    expect((await readList(page)).rows[0].partial.amount).toBe(2);
    await page.locator('[data-list-view=store]').click();
    await expect(store).toContainText(label + ' Dos');
    await expect(store).toContainText(left);
    await page.locator('[data-list-view=edit]').click();
    await item.fill('Papaya');
    await item.press('Tab');
    await dialog.locator('#fg-choice-replace').click();
    await expect(item).toHaveValue('Papaya');
    expect((await readList(page)).rows[0].partial).toBeUndefined();
  });

  test(lang + ' · a saved pack comparison accepts a partial pickup without losing the pack size', async ({page}) => {
    await page.goto(packs[index]);
    await page.locator('[data-need="18"]').click();
    await page.locator('#pack-priceB').fill('999');
    await page.locator('#pack-item-name').fill(es ? 'Huevos' : 'Eggs');
    await page.locator('[data-transfer-choice="0"]').click();
    await page.locator('[data-return-review]').click();
    await page.locator('[data-return-save]').click();
    await page.locator('[data-list-view=store]').click();
    const row = page.locator('#store-mode li').first();
    await row.locator('[data-partial-for]').click();
    await row.getByRole('spinbutton').fill('2');
    await row.getByRole('spinbutton').press('Enter');
    await expect(row.locator('.fg-store-amount')).toContainText(es ? '1 × 6 huevos (Paquete A)' : '1 × 6 eggs (Pack A)');
    await page.reload();
    expect((await readList(page)).rows[0].partial.amount).toBe(2);
  });
}
