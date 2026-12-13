import {test,expect} from '@playwright/test';

for (const es of [false,true]) {
  const currency = es ? 'MXN' : 'USD';
  const pack = es ? '/es/herramientas/comparar-paquetes/' : '/tools/pack-calculator/';
  const rice = es ? 'Arroz' : 'Rice';
  const deficit = es ? 'Falta comprar 500 g' : 'Still needed 500 g';
  const shortage = es ? /paquetes completos/ : /whole packs/;

  test(currency + ' · split a full pack phrase before or after Return and keep the size', async ({page}) => {
    await page.setViewportSize({width:360,height:780});
    await page.goto(es ? '/es/lista-del-super/#worksheet':'/grocery-list/#worksheet');
    const name = page.locator('#fg-grocery-name');
    const phrase = es ? '3 bolsas de 500 g de arroz' : '3 bags of 500 g rice';
    const quantity = es ? '3 bolsas de 500 g' : '3 bags of 500 g';
    const one = es ? '1 bolsa de 500 g' : '1 bag of 500 g';
    await name.fill(phrase);
    await page.locator('[data-split-entry]').click();
    await expect(name).toHaveValue(rice.toLowerCase());
    await expect(page.locator('input[name=amount]')).toHaveValue(quantity);
    await page.locator('input[name=amount]').fill('');
    await name.fill(phrase);
    await name.press('Enter');
    await page.locator('[data-list-view=store]').click();
    const split = page.locator('[data-store-split]');
    await expect(split).toContainText(quantity);
    await split.click();
    await expect(page.locator('.fg-store-name')).toContainText(rice.toLowerCase());
    await split.click();
    await expect(page.locator('.fg-store-name')).toContainText(phrase);
    await split.click();
    await page.locator('[data-partial-for]').click();
    await page.locator('[data-pick-editor] input').fill('2');
    await page.locator('[data-pick-editor] [type=submit]').click();
    await page.reload();
    await page.locator('[data-show-pending]').click();
    await expect(page.locator('#remaining-text')).toHaveValue(rice.toLowerCase() + ' (' + one + ')');
  });

  test(currency + ' · from the tools menu, start with my prices beside the example', async ({page}) => {
    await page.setViewportSize({width:360,height:780});
    const url = es ? '/es/herramientas/conviene-ir-a-otra-tienda/' : '/tools/second-store-trip-calculator/';
    await page.goto(url);
    const here = page.locator('[data-ss-own]');
    await expect(here).toBeHidden();
    await page.goto(url+'#second-store-calculator');
    await expect(here).toBeInViewport({ratio:1});
    await page.locator('#ss-one').fill('60');
    await here.click();
    await expect(here).toBeHidden();
    await expect(page.locator('#ss-one')).toHaveValue('60');
    await expect(page.locator('#ss-split')).toBeFocused();
    await expect(page.locator('#ss-split')).toBeEmpty();
    await expect(page.locator('#ss-complete')).not.toBeChecked();
    await page.locator('[data-ss-reset]').click();
    await expect(here).toBeVisible();
    await here.click();
    await expect(page.locator('#ss-one')).toBeFocused();
    await expect(page.locator('#ss-one')).toBeEmpty();
  });

  async function compare(page, mixed) {
    await page.goto(pack);
    await page.locator('[data-sample=rice]').click();
    for (const [field,value] of Object.entries({sizeA:'500',priceA:'20',sizeB:'1000',priceB:mixed?'27':'41',need:'1500'})) {
      await page.locator('#pack-'+field).fill(value);
    }
    await page.locator('#pack-item-name').fill(rice);
    await page.locator('[data-transfer-choice]').first().click();
    await expect(page.locator('[data-trip-row]')).toHaveCount(mixed ? 2 : 1);
    await page.locator('#trip-limit').fill('60');
  }

  test(currency + ' · the last bag leaves a readable shortage and a way to fix it', async ({page}) => {
    await page.setViewportSize({width:360,height:780});
    await compare(page,true);
    await page.locator('[data-row-id$=":A"] [data-remove]').click();
    await page.locator('[data-return-review]').click();
    await page.locator('[data-return-save]').click();
    await page.locator('[data-list-view=store]').click();
    const panel = page.locator('#store-mode');
    const pick = panel.locator('[data-store-id]');
    const link = panel.locator('[data-review-packs]');
    const hint = panel.locator('[data-picked-pack-hint]');
    const meter = panel.locator('[data-cart-meter]');
    await pick.check();
    await page.reload();
    await expect(pick).toBeChecked();
    await expect(panel.locator('[data-store-progress]')).toContainText(deficit);
    await expect(meter).toBeHidden();
    await expect(panel).toHaveAttribute('data-check-packs','');
    await expect(hint).toBeVisible();
    await expect(link).toBeHidden();
    const price = panel.locator('.fg-store-price');
    await expect(price).toContainText(deficit);
    await expect(panel.locator('.fg-store-title')).toHaveCSS('text-decoration-line','line-through');
    const amount = await panel.locator('.fg-store-amount').innerText();
    expect(amount).toContain('1 ×');
    await expect(price).not.toContainText(amount);
    // A line drawn by a parent still crosses the text of its children.
    expect(await price.evaluate(el => {
      for (let node = el; node; node = node.parentElement) {
        if (getComputedStyle(node).textDecorationLine.includes('line-through')) return false;
      }
      return true;
    })).toBe(true);
    await pick.uncheck();
    await expect(hint).toBeHidden();
    await expect(link).toBeVisible();
    await expect(link).toHaveAccessibleName(es ? 'Revisar paquetes' : 'Review packs');
    await link.click();
    await expect(page.locator('#trip-total [data-missing]')).toContainText(deficit);
    await expect(page.locator('#trip-total [data-missing]')).toBeInViewport();
    const gap = page.locator('[data-trip-row] [data-pack-gap]');
    await gap.locator('button').click();
    await page.locator('[data-return-review]').click();
    await page.locator('[data-return-save]').click();
    await page.locator('[data-list-view=store]').click();
    await expect(pick).not.toBeChecked();
    await expect(panel).not.toHaveAttribute('data-check-packs','');
    await expect(hint).toBeHidden();
    await expect(link).toBeHidden();
    await expect(meter).toBeVisible();
    await expect(meter).toHaveAttribute('value','0');
    await pick.check();
    await expect(meter).toHaveAttribute('value','1');
    await expect(panel).toHaveAttribute('data-trip-complete','');
  });

  for (const mixed of [false,true]) {
    test(currency + ' · editing a ' + (mixed?'mixed':'single-size') + ' pack order keeps the original shortage visible', async ({page}) => {
      await page.setViewportSize({width:360,height:780});
      await compare(page,mixed);
      const bag = page.locator('[data-row-id$=":A"]');
      const bill = page.locator('#trip-total');
      const row = page.locator('[data-trip-row]').first();
      const count = row.locator('[data-qty]');
      const gap = row.locator('[data-pack-gap]');
      const balance = bill.locator('[data-budget-balance]');
      await expect(balance).toBeVisible();
      const compareLink = page.locator('[data-second-store]');
      await expect(compareLink).toHaveAttribute('href',/#estimate=/);
      expect(await compareLink.evaluate(el => !!(el.compareDocumentPosition(document.querySelector('[data-trip-store]')) &
        Node.DOCUMENT_POSITION_FOLLOWING))).toBe(true);
      if (mixed) await bag.locator('[data-remove]').click();
      else await count.fill('2');
      await page.reload();
      await expect(page.locator('[data-trip-row]')).toHaveCount(1);
      await expect(count).toHaveValue(mixed?'1':'2');
      await expect(bill.locator('[data-subtotal]')).toHaveText(currency + (mixed?' 27.00':' 40.00'));
      await expect(gap).toContainText(deficit);
      await expect(bill.locator('[data-missing]')).toContainText(deficit);
      await expect(balance).toBeHidden();
      await expect(bill.locator('meter, progress')).toBeHidden();
      for (const note of await page.locator('[data-subtotal-missing]').all()) {
        await expect(note).toContainText(es ? 'Revisa los paquetes' : 'Check pack quantities');
      }
      await expect(page.locator('a[href*="#estimate="]')).toHaveCount(0);
      await page.emulateMedia({media:'print'});
      const paper = page.locator('[data-trip-static] tbody');
      await expect(paper).toContainText(deficit);
      await expect(paper).toContainText('1,500 g');
      await expect(paper).toContainText('1,000 g');
      await expect(paper).not.toContainText(/No quantity entered|Sin cantidad/);
      await page.emulateMedia({media:'screen'});
      await page.locator('[data-return-review]').click();
      await expect(page.locator('[data-return-lines]')).toContainText(deficit);
      await page.locator('[data-return-save]').click();
      const price = page.locator('[data-saved-pricing]');
      await expect(price).toContainText(deficit);
      await page.locator('[data-list-view=store]').click();
      const picked = page.locator('[data-store-id]');
      await picked.check();
      await page.reload();
      await expect(picked).toBeChecked();
      const progress = page.locator('[data-store-progress]');
      await expect(progress).toContainText(deficit);
      await expect(progress).not.toContainText(/0 left|0 pendientes/);
      await expect(page.locator('#store-mode')).not.toHaveAttribute('data-trip-complete','');
      await page.locator('[data-print-pending]').click();
      await expect(page.locator('#worksheet [role=status]').filter({hasText:deficit}).first()).toBeVisible();
      await picked.uncheck();
      await page.locator('[data-list-view=edit]').click();
      await page.locator('[data-sheet-estimate]').click();
      await expect(gap).toContainText(deficit);
      await gap.locator('button').click();
      await expect(gap).toBeHidden();
      await expect(count).toHaveValue(mixed?'2':'3');
      await expect(balance).toBeVisible();
      await expect(bill.locator('[data-subtotal]')).toHaveText(currency + (mixed?' 54.00':' 60.00'));
    });
  }

  for (const mixed of [false,true]) {
    test(currency + ' · resolve a spelling correction before spending the balance · ' + (mixed?'pair':'single'), async ({page}) => {
      await page.setViewportSize({width:360,height:780});
      await compare(page,mixed);
      if (mixed) await page.locator('[data-row-id$=":A"] [data-remove]').click();
      else await page.locator('[data-trip-row] [data-qty]').fill('2');
      const item = page.locator('[data-trip-row] [data-item]');
      const original = await item.inputValue();
      const newName = es ? 'Arroz integral' : 'Brown rice';
      const review = page.locator('[data-return-review]');
      const prompt = page.locator('[data-pack-name]');
      const balance = page.locator('[data-budget-balance]');
      const shortage = page.locator('[data-pack-gap]');
      await item.fill(original.replace(rice,newName));
      await expect(prompt).toContainText(original);
      await expect(review).toBeDisabled();
      await expect(balance).toBeHidden();
      await expect(page.locator('a[href*="#estimate="]')).toHaveCount(0);
      await expect(shortage).toContainText(deficit);
      await page.reload();
      await expect(prompt).toBeVisible();
      await expect(balance).toBeHidden();
      await expect(page.locator('[data-trip-static] tbody')).toContainText(deficit);
      await page.locator('[data-undo-name]').click();
      await expect(item).toHaveValue(original);
      await expect(prompt).toBeHidden();
      await item.fill(newName);
      await page.locator('[data-keep-pack]').click();
      await expect(review).toBeEnabled();
      await expect(shortage).toContainText(deficit);
      await expect(balance).toBeHidden();
      await page.reload();
      await expect(shortage).toContainText(deficit);
      await review.click();
      await expect(page.locator('[data-return-lines]')).toContainText(newName);
      await expect(page.locator('[data-return-lines]')).toContainText(deficit);
      await page.locator('[data-return-save]').click();
      await page.locator('[data-list-view=store]').click();
      await page.locator('[data-store-id]').check();
      await page.reload();
      await expect(page.locator('[data-store-progress]')).toContainText(newName + ' · ' + deficit);
      await expect(page.locator('#store-mode')).not.toHaveAttribute('data-trip-complete','');
      await page.locator('[data-list-view=edit]').click();
      await page.locator('[data-sheet-estimate]').click();
      await expect(page.locator('#trip-estimator')).toHaveAttribute('data-enhanced','true');
      await expect(page.locator('[data-trip-row]')).toHaveCount(1);
      await expect(shortage).toContainText(deficit);
      const mango = es ? 'Mango' : 'Mangoes';
      await item.fill(mango);
      await page.locator('[data-different-pack]').click();
      await expect(item).toHaveValue(mango);
      await expect(page.locator('[data-trip-row] [data-price]')).toBeEmpty();
      await expect(page.locator('[data-trip-row] [data-qty]')).toBeEmpty();
      await expect(prompt).toBeHidden();
      await page.locator('[data-trip-row] [data-qty]').fill('2');
      await review.click();
      await page.locator('[data-return-save]').click();
      await page.locator('[data-list-view=store]').click();
      await expect(page.locator('[data-store-id]')).toHaveCount(2);
      await expect(page.locator('[data-store-id]:checked')).toHaveCount(1);
      await expect(page.locator('[data-store-progress]')).toContainText(deficit);
    });
  }

  test(currency + ' · unit names fit beside the package quantity at laptop and phone widths', async ({page}) => {
    await page.goto(pack);
    await page.locator('[data-sample=rice]').click();
    await page.locator('#pack-unitB').selectOption('kg');
    await page.evaluate(() => document.fonts.ready);
    for (const [width,scale] of [[1280,100],[1440,100],[390,100],[360,100],[320,100],[1280,200],[320,200],[321,200],[360,200]]) {
      await page.setViewportSize({width,height:800});
      await page.evaluate(s => document.documentElement.style.fontSize = s+'%',scale);
      const info = await page.locator('#pack-unitB').evaluate(node => {
        const font = getComputedStyle(node);
        const ctx = document.createElement('canvas').getContext('2d');
        ctx.font = font.fontWeight + ' ' + font.fontSize + ' ' + font.fontFamily;
        return {width:node.clientWidth, text:ctx.measureText(node.selectedOptions[0].textContent).width,
          padding:parseFloat(font.paddingLeft)+parseFloat(font.paddingRight), overflow:document.documentElement.scrollWidth - innerWidth};
      });
      expect(info.overflow).toBeLessThanOrEqual(1);
      expect(info.width - info.text, JSON.stringify({viewport:width,scale,...info})).toBeGreaterThanOrEqual(Math.max(info.padding,40));
      if (scale === 200 && width <= 360) {
        // Read synchronously in the frame before the header resize handler runs.
        const beforeResize = await page.locator('#pack-unitB').evaluate(node => {
          const html = document.documentElement;
          const old = html.getAttribute('data-return-strip');
          html.removeAttribute('data-return-strip');
          try {
            return {width:node.clientWidth, overflow:html.scrollWidth - innerWidth};
          } finally {
            if (old !== null) html.setAttribute('data-return-strip',old);
          }
        });
        expect(beforeResize.overflow).toBeLessThanOrEqual(1);
        expect(beforeResize.width - info.text).toBeGreaterThanOrEqual(Math.max(info.padding,40));
      }
    }
  });

  test(currency + ' · a saved list is optional and the example cost stays labeled on comparison', async ({page}) => {
    const estimate = es?'/es/herramientas/calcular-gasto-del-super/':'/tools/grocery-cost-estimator/';
    await page.goto(estimate);
    const useList = page.locator('[data-use-checklist]');
    await expect(useList).toBeHidden();
    await page.goto(es ? '/es/lista-del-super/#worksheet':'/grocery-list/#worksheet');
    const add = page.locator('#fg-grocery-name');
    await add.fill('Papaya');
    await add.press('Enter');
    await page.goto(estimate);
    await expect(useList).toBeVisible();
    const rows = page.locator('[data-trip-row]');
    await expect(rows).toHaveCount(3);
    const sample = currency + (es?' 58.00':' 4.90');
    const total = currency + (es?' 58.35':' 5.25');
    await rows.last().locator('[data-price]').fill('0.35');
    await expect(page.locator('#trip-total [data-subtotal]')).toHaveText(total);
    await expect(page.locator('#trip-total [data-missing]')).toContainText(sample);
    const compare = page.locator('[data-second-store]');
    await expect(compare).toHaveAttribute('href',/,sample$/);
    for (const note of await page.locator('[data-subtotal-example]').all()) await expect(note).toContainText(sample);
    await compare.click();
    await expect(page.locator('[data-ss-estimate] legend')).toContainText(es ? 'productos de ejemplo' : 'sample items');
    await page.locator('[name=estimateStores][value=one]').check();
    await expect(page.locator('#ss-one')).toHaveValue(total.slice(4));
    await expect(page.locator('[data-ss-origin]')).toContainText(es?'ejemplo':'sample');
    await page.locator('#ss-one').fill('14.00');
    await expect(page.locator('[data-ss-origin]')).not.toContainText(es?'ejemplo':'sample');
    await page.goBack();
    await expect(page.locator('#trip-estimator')).toHaveAttribute('data-enhanced','true');
    await page.locator('[data-return-review]').click();
    await expect(page.locator('[data-example-share]')).toContainText(sample);
    await expect(page.locator('[data-return-lines] li')).toHaveCount(1);
    await page.reload();
    await expect(page.locator('#trip-total [data-missing]')).toContainText(sample);
    await useList.click();
    await expect(rows).toHaveCount(1);
    await expect(rows.first().locator('[data-item]')).toHaveValue('Papaya');
    await expect(page.locator('[data-earlier] summary')).toContainText(currency + ' 0.35');
    await expect(page.locator('#trip-total [data-missing]')).not.toContainText(sample);
    await expect(useList).toBeHidden();
  });

  test(currency + ' · a picked bag with a shortage follows another item into the message and printout', async ({page}) => {
    await page.setViewportSize({width:360,height:780});
    await compare(page,true);
    await page.locator('[data-row-id$=":A"] [data-remove]').click();
    await page.locator('[data-return-review]').click();
    await page.locator('[data-return-save]').click();
    const extra = es ? 'Manzanas' : 'Apples';
    const add = page.locator('#fg-grocery-name');
    await add.fill(extra);
    await add.press('Enter');
    await page.locator('[data-list-view=store]').click();
    const pick = page.locator('#store-mode li').filter({hasText:rice}).locator('[data-store-id]');
    await pick.check();
    await page.reload();
    await expect(pick).toBeChecked();
    await page.evaluate(() => {
      Object.defineProperty(navigator,'clipboard',{value:{writeText:async s => { window.copied = s; }}});
      window.print = () => window.dispatchEvent(new Event('beforeprint'));
    });
    await page.locator('[data-show-pending]').click();
    const message = page.locator('#remaining-text');
    const expected = extra + '\n' + rice + ' · ' + deficit;
    await expect(message).toHaveValue(expected);
    await expect(page.locator('[data-store-progress]')).toContainText(deficit);
    await page.locator('[data-copy-pending]').click();
    await expect.poll(() => page.evaluate(() => window.copied)).toBe(expected);
    await page.locator('[data-print-pending]').click();
    await page.emulateMedia({media:'print'});
    const paper = page.locator('#worksheet');
    await expect(paper.locator('tbody tr:visible')).toHaveCount(1);
    await expect(paper.locator('tbody tr:visible')).toContainText(extra);
    await expect(paper.locator('[data-unmet-packs]')).toBeVisible();
    await expect(paper.locator('[data-unmet-packs]')).toHaveText(rice + ' · ' + deficit);
    expect(await paper.innerText()).not.toContain(currency);
    await page.evaluate(() => window.dispatchEvent(new Event('afterprint')));
    await expect(paper.locator('[data-unmet-packs]')).toBeHidden();
    await page.emulateMedia({media:'screen'});
    await pick.uncheck();
    await page.locator('[data-show-pending]').click();
    await expect(message).not.toHaveValue(expected);
    await expect(message).toHaveValue(/1 × (?:1000|1,000|1 000) g/);
    await expect(message).not.toHaveValue(/USD|MXN/);
  });

  test(currency + ' · a lone short carton follows the shopper before pickup, after the last check and after Undo', async ({page}) => {
    await page.setViewportSize({width:375,height:760});
    await page.goto(pack);
    await page.locator('[data-need="18"]').click();
    const eggs = es ? 'Huevos' : 'Eggs';
    const gap = es ? 'Falta comprar 6 huevos' : 'Still needed 6 eggs';
    await page.locator('#pack-item-name').fill(eggs);
    await page.locator('[data-transfer-choice]').first().click();
    await page.locator('[data-row-id$=":A"] [data-remove]').click();
    await page.locator('[data-return-review]').click();
    await page.locator('[data-return-save]').click();
    await page.locator('[data-list-view=store]').click();
    const pick = page.locator('[data-store-id]');
    const open = page.locator('[data-show-pending]');
    const message = page.locator('#remaining-text');
    await open.click();
    const before = await message.inputValue();
    expect(before).toContain(es ? '1 × 12 huevos' : '1 × 12 eggs');
    expect(before.split(gap)).toHaveLength(2);
    expect(before).not.toMatch(/USD|MXN|\$/);
    await page.locator('[data-cancel-pending]').click();
    await pick.check();
    await page.reload();
    await expect(pick).toBeChecked();
    await page.evaluate(() => {
      Object.defineProperty(navigator,'clipboard',{value:{writeText:async s => { window.copied = s; }}});
      window.print = () => window.dispatchEvent(new Event('beforeprint'));
    });
    await open.click();
    const remaining = eggs + ' · ' + gap;
    await expect(message).toHaveValue(remaining);
    await page.locator('[data-copy-pending]').click();
    await expect.poll(() => page.evaluate(() => window.copied)).toBe(remaining);
    await page.locator('[data-cancel-pending]').click();
    await page.locator('[data-print-pending]').click();
    await page.emulateMedia({media:'print'});
    const sheet = page.locator('#worksheet');
    await expect(sheet.locator('[data-unmet-packs]')).toBeVisible();
    await expect(sheet.locator('[data-unmet-packs]')).toHaveText(remaining);
    await expect(page.locator('#worksheet > table')).toBeHidden();
    expect(await sheet.innerText()).not.toMatch(/USD|MXN|12 (huevos|eggs)/);
    await page.evaluate(() => window.dispatchEvent(new Event('afterprint')));
    await expect(page.locator('#worksheet > table')).toBeVisible();
    await expect(sheet.locator('[data-unmet-packs]')).toBeHidden();
    await page.emulateMedia({media:'screen'});
    await pick.uncheck();
    await open.click();
    await expect(message).toHaveValue(before);
  });

  test(currency + ' · one picked and one pending bag still leave half a kilo outside the pack order', async ({page}) => {
    await compare(page,false);
    await page.locator('[data-trip-row] [data-qty]').fill('2');
    await page.locator('[data-return-review]').click();
    await page.locator('[data-return-save]').click();
    await page.locator('[data-list-view=store]').click();
    await page.locator('[data-partial-for]').click();
    const editor = page.locator('[data-pick-editor]');
    await editor.getByRole('spinbutton').fill('1');
    await editor.locator('[type=submit]').click();
    await page.locator('[data-show-pending]').click();
    const remaining = await page.locator('#remaining-text').inputValue();
    expect(remaining).toContain('1 × 500 g');
    expect(remaining.split(deficit)).toHaveLength(2);
    expect(remaining).not.toMatch(/USD|MXN|\$/);
    await page.evaluate(() => { window.print = () => window.dispatchEvent(new Event('beforeprint')); });
    await page.locator('[data-print-pending]').click();
    await page.emulateMedia({media:'print'});
    const paper = page.locator('#worksheet');
    expect((await paper.innerText()).split(deficit)).toHaveLength(2);
    await expect(paper.locator('[data-unmet-packs]')).toBeHidden();
  });

  test(currency + ' · show one shared total for 6 and 12 eggs and identify a retained carton', async ({page}) => {
    await page.goto(pack);
    await page.locator('[data-need="18"]').click();
    await page.locator('#pack-item-name').fill(es?'Huevos':'Eggs');
    await page.locator('[data-transfer-choice]').first().click();
    const egg = es ? 'huevos' : 'eggs';
    async function oneTotal(loc) {
      const text = (await loc.allTextContents()).join('\n');
      expect(text.split('18 ' + egg).length - 1).toBe(1);
      expect(text).toContain('6 ' + egg);
      expect(text).toContain('12 ' + egg);
      expect(text).toContain(es ? 'Ambos tamaños' : 'Both sizes');
      expect(text).not.toMatch(/No quantity entered|Sin cantidad/);
    }
    await expect(page.locator('[data-trip-row]')).toHaveCount(2);
    await oneTotal(page.locator('[data-trip-static] tbody'));
    await page.locator('[data-return-review]').click();
    const review = page.locator('[data-return-lines]');
    await oneTotal(review);
    await expect(review.locator('li')).toHaveCount(2);
    for (const item of await review.locator('li').all()) await expect(item).toContainText(currency);
    await page.locator('[data-return-save]').click();
    await expect(page.locator('[data-saved-pricing]')).toHaveCount(2);
    await oneTotal(page.locator('[data-saved-pricing]'));
    await page.locator('[data-list-view=store]').click();
    await oneTotal(page.locator('[data-store-groups]'));
    await page.locator('[data-store-groups] li').filter({hasText:'6 ' + egg}).locator('[data-store-id]').check();
    await page.locator('[data-list-view=edit]').click();
    await page.locator('[data-sheet-estimate]').click();
    await page.locator('[data-row-id$=":A"] [data-remove]').click();
    await expect(page.locator('[data-pack-gap]')).toContainText((es ? 'Falta comprar 6 ' : 'Still needed 6 ') + egg);
    await page.locator('[data-return-review]').click();
    await expect(review.locator('li')).toHaveCount(1);
    await expect(review).toContainText(es ? 'Ya en tu carrito' : 'Already in your cart');
    await expect(review.locator('[data-both-sizes]')).toHaveText(es
      ? 'Costo de los dos tamaños en la lista · MXN 80.00' : 'Cost of both sizes on your list · USD 6.00');
    await oneTotal(review);
    await page.locator('[data-return-save]').click();
    await expect(page.locator('[data-saved-pricing]')).toHaveCount(2);
    await page.locator('[data-list-view=store]').click();
    await expect(page.locator('[data-store-id]:checked')).toHaveCount(1);
    await oneTotal(page.locator('[data-store-groups]'));
  });

  test(currency + ' · the pair counts once through list, pickup, translation and the next estimate', async ({page}) => {
    await compare(page,true);
    await expect(page.locator('[data-trip-row] [data-pack-gap]:visible')).toHaveCount(0);
    await page.locator('[data-return-review]').click();
    await expect(page.locator('[data-return-lines]')).not.toContainText(deficit);
    await page.locator('[data-return-save]').click();
    const saved = page.locator('[data-saved-pricing]');
    await expect(saved).toHaveCount(2);
    await expect(saved.filter({hasText:es ? 'Sobrante 0 g' : 'Left over 0 g'})).toHaveCount(1);
    for (const record of await saved.all()) await expect(record).toContainText(currency);
    await page.locator('[data-list-view=store]').click();
    for (const picked of await page.locator('[data-store-id]').all()) await picked.check();
    await expect(page.locator('#store-mode')).toHaveAttribute('data-trip-complete','');
    await page.locator('.switch-lang').click();
    await expect(page.locator('#store-mode')).toHaveAttribute('data-trip-complete','');
    await expect(page.locator('.fg-store-price')).toHaveCount(2);
    await expect(page.locator('.fg-store-price').filter({hasText:es ? 'Left over 0 g' : 'Sobrante 0 g'})).toHaveCount(1);
    for (const record of await page.locator('.fg-store-price').all()) await expect(record).toContainText(currency);
    await page.locator('.switch-lang').click();
    await page.locator('[data-list-view=edit]').click();
    await page.locator('[data-sheet-estimate]').click();
    await expect(page.locator('[data-trip-row]')).toHaveCount(2);
    await expect(page.locator('#trip-total [data-subtotal]')).toHaveText(currency+' 47.00');
    await expect(page.locator('#trip-total')).not.toHaveAttribute('data-short-pack','');
    await page.locator('[data-return-review]').click();
    await expect(page.locator('[data-extra-pack]')).toHaveCount(0);
    await page.locator('[data-return-save]').click();
    await expect(saved).toHaveCount(2);
    await expect(page.locator('[data-saved-pricing]').first()).toContainText(es ? 'Sobrante 0 g' : 'Left over 0 g');
  });

  test(currency + ' · an old fractional price is flagged without discarding the saved item', async ({page}) => {
    await compare(page,false);
    await page.locator('[data-return-review]').click();
    await page.locator('[data-return-save]').click();
    await expect(page.locator('[data-saved-pricing]')).toBeVisible();
    await page.evaluate(() => {
      const key = 'roominthecart:worksheet:v1:list';
      const value = JSON.parse(localStorage.getItem(key));
      const row = value.rows.find(row => row.pricing.purchase);
      row.pricing.count = '1.5';
      row.pricing.quantity = row.values[1] = row.values[1].replace(/^3/,'1.5');
      delete value.importReceipt;
      localStorage.setItem(key,JSON.stringify(value));
    });
    await page.reload();
    await expect(page.locator('[data-saved-pricing]')).toContainText(shortage);
    await expect(page.locator('[data-saved-pricing]')).not.toContainText(currency);
    await page.locator('[data-list-view=store]').click();
    await page.locator('[data-store-id]').check();
    await expect(page.locator('[data-store-progress]')).toContainText(shortage);
    await expect(page.locator('#store-mode')).not.toHaveAttribute('data-trip-complete','');
    await page.locator('[data-list-view=edit]').click();
    await page.locator('[data-sheet-estimate]').click();
    await expect(page.locator('#trip-estimator')).toHaveAttribute('data-enhanced','true');
    await expect(page.locator('[data-trip-row]')).toHaveCount(1);
    await expect(page.locator('[data-trip-row] [data-qty]')).toHaveValue('1.5');
    await expect(page.locator('[data-trip-row] [data-qty]')).toHaveAttribute('aria-invalid','true');
  });

  test(currency + ' · no partial shelf pack, no invented total, no invalid price returned', async ({page}) => {
    await compare(page,false);
    const row = page.locator('[data-trip-row]').first();
    const count = row.locator('[data-qty]');
    await count.fill('1.5');
    await expect(count).toHaveAttribute('aria-invalid','true');
    await expect(row).toContainText(shortage);
    await expect(page.locator('#trip-total [data-subtotal]')).toBeHidden();
    await expect(page.locator('#trip-total [data-budget-balance]')).toBeHidden();
    await page.locator('[data-return-review]').click();
    await expect(page.locator('[data-return-save]')).toBeDisabled();
    await page.reload();
    await expect(count).toHaveValue('1.5');
    await expect(count).toHaveAttribute('aria-invalid','true');
    await row.locator('[data-pack-gap] button').click();
    await expect(count).toHaveValue('3');
    await expect(row.locator('[data-line-total]')).toHaveText(currency+' 60.00');
    await expect(count).not.toHaveAttribute('aria-invalid','true');
    await count.fill('4');
    await expect(page.locator('#trip-total')).toHaveAttribute('data-over-budget','');
    await page.locator('[data-return-review]').click();
    await expect(page.locator('[data-return-lines]')).toContainText(es?'Sobrante 500 g':'Left over 500 g');
  });
}
