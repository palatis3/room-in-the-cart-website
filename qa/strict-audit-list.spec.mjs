import {expect, test} from '@playwright/test';

const markets = [
  {lang:'en-US', list:'/grocery-list/', notice:'Added 4 tortillas to your list.', undo:'Undo this import · Taco night',
    food:'Shredded cheddar cheese', need:'3 oz', pack:'8 oz', code:'USD', partial:'2', help:'check the item', error:'Dinner needs 3 oz'},
  {lang:'es-MX', list:'/es/lista-del-super/', notice:'Agregaste 4 tortillas a tu lista.', undo:'Deshacer esta importación · Cena de tacos',
    food:'Frijoles cocidos y escurridos', need:'300 g', pack:'500 g', code:'MXN', partial:'200', help:'marca el producto', error:'Necesitas 300 g'},
];
test.use({viewport:{width:320, height:640}});

// Measure the actual opaque surface, including transparent buttons and links.
async function expectReadable(locator) {
  await expect(locator).toBeVisible();
  const contrast = await locator.evaluate(node => {
    const luminance = rgb => rgb.match(/[\d.]+/g).slice(0,3).map(Number).reduce((sum,channel,i) => {
      const value = channel / 255;
      return sum + [0.2126,0.7152,0.0722][i] * (value <= 0.04045 ? value/12.92 : ((value+0.055)/1.055)**2.4);
    },0);
    let surface = node;
    while (getComputedStyle(surface).backgroundColor === 'rgba(0, 0, 0, 0)') surface = surface.parentElement;
    const a = luminance(getComputedStyle(node).color);
    const b = luminance(getComputedStyle(surface).backgroundColor);
    return (Math.max(a,b)+0.05) / (Math.min(a,b)+0.05);
  });
  expect(contrast).toBeGreaterThanOrEqual(4.5);
}

for (const m of markets) {
  for (const colorScheme of ['dark','light']) {
    test('readable handoff, row jump and undo at 320px in ' + m.lang + ' ' + colorScheme, async ({page}) => {
      await page.emulateMedia({colorScheme});
      await page.goto(m.list + '?tortillas=4#worksheet');
      const receipt = page.locator('[data-import-receipt]');
      const jump = receipt.locator('[data-receipt-row]');
      const undo = receipt.locator('[data-undo-import]');
      const row = page.locator('tr[data-id="taco-demo"]');
      await expect(receipt.locator('p')).toHaveText(m.notice);
      await expect(receipt).not.toContainText(/en-US|es-MX|\b0\b/);
      await expect(undo).toHaveAccessibleName(m.undo);
      await expect(undo).toHaveText(m.undo.split(' · ')[0]);
      for (const part of [receipt.locator('strong'),jump,undo]) await expectReadable(part);
      await expect(row.getByRole('textbox').nth(1)).toBeInViewport();
      await jump.press('Enter');
      await expect(row.getByRole('textbox').first()).toBeFocused();
      await page.locator('[data-list-view=store]').click();
      await expect(page.locator('#worksheet > table')).toBeHidden();
      const amount = page.locator('[data-partial-for="taco-demo"]');
      await expectReadable(amount);
      await amount.click();
      const editor = page.locator('[data-pick-editor]');
      await expectReadable(editor.locator('[type=submit]'));
      await expectReadable(editor.locator('[data-pick-cancel]'));
      await editor.getByRole('spinbutton').fill('2');
      await editor.locator('[type=submit]').click();
      await expectReadable(amount);
      await page.reload();
      await expect(page.locator('.fg-store-amount')).toContainText('2');
      await expect(page.locator('[data-store-progress]')).toContainText('Tortillas (2)');
      await page.locator('[data-store-undo]').click();
      await expect(page.locator('.fg-store-amount')).toHaveText('4');
      await undo.click();
      await expect(page.locator('[data-store-id="taco-demo"]')).toHaveCount(0);
      await expect(receipt).toBeHidden();
      expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(320);
    });
  }

  test('long names, full pack and partial dinner amounts stay distinct at 320px in ' + m.lang, async ({page}) => {
    await page.emulateMedia({colorScheme:'dark'});
    await page.addInitScript(m => {
      const key = 'roominthecart:worksheet:v1:list';
      if (localStorage.getItem(key)) return;
      localStorage.setItem(key, JSON.stringify({sampleOnly:false, rows:[{
        id:'dinner', values:[m.food, m.need, ''],
        recipeSource:{name:m.food, quantity:m.need, recipeKey:'dinner:' + m.lang, ingredientId:'food'},
        pricing:{name:m.food, quantity:m.need, count:'1', checkoutPack:true, basisLabel:m.pack, prices:{[m.code]:'3.99'}},
      }]}));
    }, m);
    await page.goto(m.list + '#worksheet');
    const row = page.locator('tr[data-id=dinner]');
    const name = row.getByRole('textbox').first();
    const price = row.locator('[data-saved-pricing]');
    await expect(name).toHaveValue(m.food);
    await page.evaluate(() => document.fonts.ready);
    expect(await name.evaluate(el => el.scrollWidth <= el.clientWidth + 1)).toBe(true);
    await expectReadable(price);
    await expect(price).toContainText(m.pack);
    expect((await price.boundingBox()).width).toBeGreaterThanOrEqual((await name.boundingBox()).width - 2);
    await page.locator('[data-list-view=store]').click();
    await page.locator('[data-partial-for=dinner]').click();
    const form = page.locator('[data-pick-editor]');
    const amount = form.getByRole('spinbutton');
    await expect(amount).toHaveAccessibleDescription(new RegExp(m.help));
    await amount.fill(m.pack.split(' ')[0]);
    await form.locator('[type=submit]').click();
    await expect(form.getByRole('alert')).toContainText(m.error);
    await expect(page.locator('[data-store-id=dinner]')).not.toBeChecked();
    await amount.fill(m.partial);
    await form.locator('[type=submit]').click();
    await expect(page.locator('.fg-store-amount')).toContainText(m.partial);
    await page.locator('[data-store-id=dinner]').check();
    await page.reload();
    await expect(page.locator('[data-store-id=dinner]')).toBeChecked();
    await expect(page.locator('.fg-store-name')).toContainText(m.need);
    await expect(page.locator('.fg-store-name')).toContainText(m.pack);
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(320);
  });
}

for (const [index, m] of markets.entries()) {
  test('review a second taco quantity across languages and preserve the partial pick in ' + m.lang, async ({page}) => {
    await page.emulateMedia({colorScheme:'dark'});
    const other = markets[1-index];
    const rows = page.locator('#worksheet > table tbody tr');
    await page.goto(other.list + '?tortillas=4#worksheet');
    const quantity = rows.first().getByRole('textbox').nth(1);
    const aisle = await rows.first().getByRole('textbox').last().inputValue();
    await quantity.fill('3');
    await page.locator('[data-list-view=store]').click();
    await page.locator('[data-partial-for]').click();
    await page.locator('[data-pick-editor] input').fill('2');
    await page.locator('[data-pick-editor] [type=submit]').click();
    const review = page.getByRole('dialog');
    await page.goto(m.list + '?tortillas=2#worksheet');
    await expect(review).toContainText(aisle);
    await expect(review).toContainText(index ? 'En el carrito · 2' : 'In cart · 2');
    await expect(rows).toHaveCount(1);
    await expect(review.locator('[value=keep]')).toBeFocused();
    await review.locator('[value=keep]').click();
    await expect(quantity).toBeFocused();
    await expect(quantity).toHaveValue('3');
    await page.reload();
    await expect(review).toHaveCount(0);
    await expect(rows).toHaveCount(1);
    await page.goto(m.list + '?tortillas=2#worksheet');
    await review.locator('[value=separate]').click();
    await expect(rows).toHaveCount(2);
    await expect(rows.last().getByRole('textbox').nth(1)).toHaveValue('2');
    await expect(rows.last().getByRole('textbox').last()).toHaveValue(aisle);
    await page.locator('[data-list-view=store]').click();
    await expect(page.locator('[data-store-groups] h3')).toHaveCount(1);
    await expect(page.locator('.fg-store-name').last()).toContainText(index ? 'aparte' : 'separately');
    await page.locator('[data-undo-import]').click();
    await expect(rows).toHaveCount(1);
    await expect(page.locator('.fg-store-amount')).toContainText(index ? 'Falta: 1' : 'Left: 1');
    await page.reload();
    await expect(page.locator('.fg-store-amount')).toContainText(index ? 'Falta: 1' : 'Left: 1');
  });
}

for (const [index, m] of markets.entries()) {
  test('a corrected quantity stays current across languages and enlarged list actions in ' + m.lang, async ({page}) => {
    const other = markets[1-index];
    await page.goto(other.list + '?tortillas=4#worksheet');
    const summary = page.locator('[data-handoff-summary]');
    const quantity = page.locator('tr[data-id="taco-demo"]').getByRole('textbox').nth(1);
    await quantity.fill('3');
    await expect(summary).toContainText('3 tortillas');
    await page.locator('.switch-lang').click();
    await expect(page).toHaveURL(url => url.pathname === m.list);
    await expect(summary).toHaveText((index ? 'Ahora en tu lista' : 'On your list now') + ' · 3 tortillas');
    await expect(summary).not.toContainText('4 tortillas');
    await page.reload();
    await expect(quantity).toHaveValue('3');
    await expect(summary).toContainText('3 tortillas');
    await expect(page.locator('[data-undo-import]')).toHaveAccessibleName(m.undo);
    expect(await page.evaluate(() => JSON.parse(localStorage.getItem('roominthecart:worksheet:v1:list')).importReceipt.demoAmount)).toBe('4');
    const add = page.locator('[data-add-line]');
    const print = page.locator('.fg-list-print-controls');
    const sample = page.locator('[data-reset-sheet]');
    await expectReadable(add);
    await expectReadable(sample);
    for (const scale of [125, 200]) {
      await page.evaluate(size => {document.documentElement.style.fontSize = size + '%';}, scale);
      await page.evaluate(() => document.fonts.ready);
      const bounds = await page.locator('#worksheet :is([data-add-line], [data-group-aisles], [data-blank-sheet], [data-reset-sheet], .fg-print-button)').evaluateAll(buttons =>
        buttons.map(button => {
          const rect = button.getBoundingClientRect();
          return rect.left >= 0 && rect.right <= innerWidth + 1 && rect.height >= 44 && button.scrollWidth <= button.clientWidth + 1;
        }));
      expect(bounds).toEqual([true, true, true, true, true, true]);
      const area = await print.boundingBox();
      expect((await sample.boundingBox()).y - area.y - area.height).toBeGreaterThan(12);
      expect(await page.locator('#worksheet').evaluate(sheet => sheet.scrollWidth <= sheet.clientWidth + 1)).toBe(true);
    }
    await page.locator('[data-undo-import]').click();
    await expect(summary).toHaveCount(0);
    await expect(quantity).toHaveValue('3');
  });
}

for (const [index, m] of markets.entries()) {
  test('store fragment lands below the pinned header across languages in ' + m.lang, async ({page}) => {
    await page.setViewportSize({width:375,height:812});
    await page.emulateMedia({colorScheme:'dark'});
    await page.goto(m.list + '?tortillas=4#worksheet');
    await page.locator('[data-add-line]').click();
    await page.locator('#worksheet tbody tr').last().getByRole('textbox').first().fill('Rice');
    await page.locator('[data-undo-import]').click();
    await page.goto(m.list + '#store-mode');
    await page.reload();
    for (const lang of [m.lang,markets[1-index].lang]) {
      await expect(page.locator('html')).toHaveAttribute('lang',lang);
      await expect(page.locator('#worksheet')).toHaveAttribute('data-view','store');
      await page.evaluate(() => document.fonts.ready);
      await expect.poll(() => page.evaluate(() =>
        document.querySelector('#worksheet-title').getBoundingClientRect().top >= document.querySelector('.site-header').getBoundingClientRect().bottom
      )).toBe(true);
      await expect(page.locator('#worksheet-title')).toBeInViewport();
      if (lang === m.lang) await page.locator('.switch-lang').click();
    }
  });
}

for (const input of ['typing', 'accepting the proposed total']) {
  test('a skipped scaled dinner keeps the correct remainder after ' + input, async ({page}) => {
    const planner = '/meal-planner/#ingredient-dinners';
    const shop = page.locator('[data-shop-match="quesadillas"]');
    await page.goto(planner);
    await shop.click();
    await page.locator('[data-sheet-estimate]').click();
    const trip = page.locator('[data-trip-row]').first();
    await page.locator('#trip-limit').fill('5');
    await trip.locator('[data-checkout-pack]').click();
    await trip.locator('[data-qty]').fill('1');
    await trip.locator('[data-price]').fill('4.50');
    await trip.locator('[data-known-pack-size]').fill('8 oz');
    await page.locator('[data-return-review]').click();
    await page.locator('[data-return-cancel]').click();
    await trip.locator('[data-price]').fill('3.20');
    await page.locator('[data-return-review]').click();
    await page.locator('[data-return-save]').click();
    await page.locator('[data-list-view=store]').click();
    await page.locator('[data-partial-for]').click();
    await page.locator('[data-pick-editor] input').fill('2');
    await page.locator('[data-pick-editor] [type=submit]').click();
    await page.goto(planner);
    await page.locator('#wm-match-servings').selectOption('4');
    await shop.click();
    const review = page.locator('[data-import-review]');
    await expect(review.getByRole('checkbox', {name:/Cheddar/})).not.toBeChecked();
    await expect(review.locator('fieldset')).toContainText('In cart 2 oz · Still needed 1 oz');
    await review.locator('[data-confirm-import]').click();
    const note = page.locator('[data-skipped-dinner]');
    await expect(note).toContainText('Cheddar · Dinner shortfall · 6 oz');
    await expect(note).toContainText('On your list · 3 oz · Still needed 1 oz');
    await page.locator('[data-list-view=store]').click();
    await page.reload();
    if (input !== 'typing') {
      await page.locator('.switch-lang').click();
      await note.getByRole('button', {name:'Revisar cantidad · Cheddar'}).click();
    } else {
      await note.getByRole('button', {name:'Review quantity · Cheddar'}).click();
    }
    const original = page.locator('#worksheet tbody tr').first();
    const quantity = original.getByRole('textbox').nth(1);
    await expect(quantity).toBeFocused();
    await expect(quantity).toHaveValue('3 oz');
    await expect(original).toHaveAttribute('data-partial','2');
    await expect(page.locator('#worksheet')).toHaveAttribute('data-view','edit');
    const readCheddar = () => page.evaluate(() => JSON.parse(localStorage.getItem('roominthecart:worksheet:v1:list')).rows[0]);
    const use = original.getByRole('button', { name:input === 'typing' ? 'Use 6 oz total' : 'Usar 6 oz en total' });
    await expect(use).toBeInViewport({ratio:1});
    expect((await readCheddar()).values[1]).toBe('3 oz');
    if (input === 'typing') {
      await quantity.selectText();
      await page.keyboard.type('6 o');
      expect((await readCheddar()).values[1]).toBe('3 oz');
      await page.keyboard.type('z');
    } else {
      await use.click();
      await expect(quantity).toBeFocused();
    }
    await expect(use).toHaveCount(0);
    await original.getByRole('textbox').last().click();
    await expect(quantity).toHaveValue('6 oz');
    expect(await readCheddar()).toMatchObject({
      partial:{amount:2, quantity:'6 oz'},
      pricing:{quantity:'6 oz', count:'1', basisLabel:'8 oz', prices:{USD:'3.20'}, checkoutPack:true},
    });
    if (input !== 'typing') await page.locator('.switch-lang').click();
    await page.locator('[data-list-view=store]').click();
    await page.reload();
    const cheddar = page.locator('#store-mode li').filter({hasText:'Cheddar'}).first();
    await expect(cheddar).toContainText('In cart: 2 oz · Left: 4 oz');
    await expect(cheddar).toContainText('USD 3.20 / pack');
    await expect(cheddar).toContainText('Pack size · 8 oz');
    await page.locator('[data-undo-import]').click();
    await expect(page.locator('#worksheet tbody tr')).toHaveCount(1);
    await expect(cheddar).toContainText('In cart: 2 oz · Left: 4 oz');
    await page.locator('[data-sheet-estimate]').click();
    await expect(page.locator('#trip-limit')).toHaveValue('5');
    await expect(trip.locator('[data-source-qty]')).toContainText('6 oz');
    await expect(trip.locator('[data-qty]')).toHaveValue('1');
    await expect(trip.locator('[data-known-pack-size]')).toHaveValue('8 oz');
    await expect(trip.locator('[data-price]')).toHaveValue('3.20');
  });
}

for (const [index, m] of markets.entries()) {
  test('incompatible edits ask before clearing checkout or cart data in ' + m.lang, async ({page}) => {
    await page.goto(m.list);
    await page.evaluate(m => localStorage.setItem('roominthecart:worksheet:v1:list', JSON.stringify({sampleOnly:false, rows:[{
      id:'dinner', values:[m.food,m.need,''], partial:{amount:Number(m.partial),quantity:m.need},
      recipeSource:{name:m.food,quantity:m.need,recipeKey:'dinner:' + m.lang,ingredientId:'ingredient'},
      pricing:{name:m.food,quantity:m.need,checkoutPack:true,basisLabel:m.pack,count:'1',prices:{[m.code]:'3.99'}},
    }]})),m);
    await page.reload();
    const row = page.locator('tr[data-id=dinner]');
    const quantity = row.getByRole('textbox').nth(1);
    const revised = index ? '450 g' : '6 oz';
    await quantity.fill(revised);
    await quantity.blur();
    await page.reload();
    await expect(quantity).toHaveValue(revised);
    await expect(row).toHaveAttribute('data-partial',m.partial);
    await expect(row.locator('[data-saved-pricing]')).toContainText(m.pack);
    const editWithWarning = async (value, accept) => {
      const popup = page.waitForEvent('dialog');
      await quantity.fill(value);
      const finish = quantity.blur();
      const dialog = await popup;
      const message = dialog.message();
      if (accept) await dialog.accept();
      else await dialog.dismiss();
      await finish;
      return message;
    };
    const warning = await editWithWarning('2 bags',false);
    expect(warning).toContain(index ? 'precio' : 'price');
    expect(warning).toContain(index ? 'cantidad que llevas' : 'amount in your cart');
    await expect(quantity).toHaveValue(revised);
    await expect(row).toHaveAttribute('data-partial',m.partial);
    await expect(row.locator('[data-saved-pricing]')).toContainText(m.pack);
    const more = index ? '550 g' : '10 oz';
    const clearPrice = await editWithWarning(more,true);
    expect(clearPrice).toContain(index ? 'precio' : 'price');
    expect(clearPrice).not.toContain(index ? 'cantidad que llevas' : 'amount in your cart');
    await page.reload();
    await expect(quantity).toHaveValue(more);
    await expect(row).toHaveAttribute('data-partial',m.partial);
    await expect(row.locator('[data-saved-pricing]')).toHaveCount(0);
  });
}

// History restoration can run a frame after pageshow. The saved position is
// valid for the old font metrics but can tuck the heading under the header.
for (const m of markets) {
  test('late store scroll restoration leaves the list name readable in ' + m.lang, async ({page}) => {
    await page.setViewportSize({width:375, height:812});
    await page.emulateMedia({colorScheme:'dark'});
    await page.goto(m.list + '#store-mode');
    await page.addInitScript(() => {
      window.addEventListener('pageshow', async () => {
        await document.fonts.ready;
        requestAnimationFrame(() => {
          const title = document.querySelector('#worksheet-title');
          const header = document.querySelector('.site-header');
          window.scrollBy({top:title.getBoundingClientRect().top - header.getBoundingClientRect().bottom + 15,
            behavior:'instant'});
          window.restoredTop = title.getBoundingClientRect().top - header.getBoundingClientRect().bottom;
        });
      }, {once:true});
    });
    await page.reload();
    await page.waitForFunction(() => Number.isFinite(window.restoredTop));
    expect(await page.evaluate(() => window.restoredTop)).toBeLessThan(-10);
    await expect.poll(() => page.evaluate(() =>
      document.querySelector('#worksheet-title').getBoundingClientRect().top -
      document.querySelector('.site-header').getBoundingClientRect().bottom
    )).toBeGreaterThanOrEqual(0);
    await expect(page.locator('#worksheet-title')).toBeInViewport({ratio:1});
  });
}
