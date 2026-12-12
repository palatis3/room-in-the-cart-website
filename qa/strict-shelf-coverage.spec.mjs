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
      await expect(page.locator('[data-trip-static]')).toContainText(deficit);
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

  test(currency + ' · the pair counts once through list, pickup, translation and the next estimate', async ({page}) => {
    await compare(page,true);
    await expect(page.locator('[data-trip-row] [data-pack-gap]:visible')).toHaveCount(0);
    await page.locator('[data-return-review]').click();
    await expect(page.locator('[data-return-lines]')).not.toContainText(deficit);
    await page.locator('[data-return-save]').click();
    const saved = page.locator('[data-saved-pricing]');
    await expect(saved).toHaveCount(2);
    for (const record of await saved.all()) await expect(record).toContainText(es ? 'Sobrante 0 g' : 'Left over 0 g');
    await page.locator('[data-list-view=store]').click();
    for (const picked of await page.locator('[data-store-id]').all()) await picked.check();
    await expect(page.locator('#store-mode')).toHaveAttribute('data-trip-complete','');
    await page.locator('.switch-lang').click();
    await expect(page.locator('#store-mode')).toHaveAttribute('data-trip-complete','');
    await expect(page.locator('.fg-store-price')).toHaveCount(2);
    for (const record of await page.locator('.fg-store-price').all()) await expect(record).toContainText(es ? 'Left over 0 g' : 'Sobrante 0 g');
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
