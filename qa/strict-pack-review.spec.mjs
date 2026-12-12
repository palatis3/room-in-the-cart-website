import {test, expect} from '@playwright/test';

for (const mx of [false,true]) {
  const list = mx ? '/es/lista-del-super/' : '/grocery-list/';
  const packs = mx ? '/es/herramientas/comparar-paquetes/' : '/tools/pack-calculator/';
  const estimate = mx ? '/es/herramientas/calcular-gasto-del-super/' : '/tools/grocery-cost-estimator/';
  const rice = mx ? 'Arroz' : 'Rice';
  const bags = mx ? '3 bolsas' : '3 bags';
  const wrapped = mx ? 'Arroz (bolsas de 500 g)' : 'Rice (500 g bags)';
  const current = page => page.evaluate(() => JSON.parse(localStorage.getItem('roominthecart:worksheet:v1:list')).rows);

  test('a pack review shows the two similar entries before a separate purchase · ' + rice, async ({page}) => {
    await page.setViewportSize({width:360,height:780});
    await page.goto(list);
    const lime = mx ? 'Limones' : 'Limes';
    for (const [grocery,quantity] of [[rice,bags],[wrapped,'2'],[lime,'4']]) {
      await page.locator('#fg-grocery-name').fill(grocery);
      const field = page.locator('input[name=amount]');
      await field.fill(quantity);
      await field.press('Enter');
    }
    const before = await current(page);
    await page.goto(packs);
    await page.locator('[data-sample=rice]').click();
    for (const [field,value] of Object.entries({sizeA:'500',priceA:'20',sizeB:'1000',priceB:'41',need:'1500'})) {
      await page.locator('#pack-'+field).fill(value);
    }
    await page.locator('#pack-item-name').fill(rice);
    await page.locator('[data-transfer-choice]').first().click();
    await expect(page).toHaveURL(url => url.pathname === estimate);
    await page.locator('#trip-estimator [data-add]').click();
    const entry = page.locator('[data-trip-row]').last();
    await entry.locator('[data-item]').fill(lime);
    await entry.locator('[data-qty]').fill('4');
    await entry.locator('[data-price]').fill('0.25');
    const review = page.locator('[data-return-review]');
    await review.click();
    const similar = page.locator('.te-existing');
    await expect(similar).toContainText(rice + ' · ' + bags);
    await expect(similar).toContainText(wrapped + ' · 2');
    const save = page.locator('[data-return-save]');
    await expect(save).toBeDisabled();
    await page.locator('[data-return-cancel]').click();
    expect(await current(page)).toEqual(before);
    await review.click();
    const extra = page.locator('[data-extra-pack]');
    await extra.check();
    await page.locator('[data-price-only]').check();
    await expect(extra).toBeChecked();
    await expect(save).toBeEnabled();
    await page.locator('[data-return-cancel]').click();
    await review.click();
    await expect(extra).not.toBeChecked();
    await expect(save).toBeDisabled();
    await extra.check();
    await expect(save).toBeEnabled();
    await save.click();
    await expect(page).toHaveURL(url => url.pathname === list);
    const rows = await current(page);
    expect(rows).toHaveLength(4);
    expect(rows.slice(0,3)).toEqual(before);
    expect(rows[3].values[1]).toContain('3 × 500 g');
    const purchased = page.locator('#worksheet tbody tr').nth(3);
    await expect(purchased.locator('[data-saved-pricing]')).toContainText(rows[3].values[1]);
    await page.setViewportSize({width:1280,height:800});
    await page.evaluate(() => document.fonts.ready);
    const amountField = purchased.locator('input[type=text]').nth(1);
    expect(await amountField.evaluate(el => el.scrollWidth - el.clientWidth)).toBeLessThanOrEqual(1);
    await page.goto(estimate);
    await review.click();
    await expect(similar).toHaveCount(0);
    await save.click();
    await expect(page).toHaveURL(url => url.pathname === list);
    expect(await current(page)).toHaveLength(4);
  });

  test('both subtotal shortcuts mention excluded prices in ' + estimate, async ({page}) => {
    await page.setViewportSize({width:320,height:700});
    await page.goto(estimate);
    const warning = page.locator('[data-subtotal-missing]');
    await expect(warning).toHaveCount(2);
    for (const item of await warning.all()) await expect(item).toContainText('1');
    for (const input of await page.locator('#trip-items [data-price]').all()) {
      if (await input.inputValue() === '') await input.fill('1');
    }
    for (const item of await warning.all()) await expect(item).toBeHidden();
    await page.locator('#trip-items [data-price]').first().fill('');
    await page.locator('#trip-items [data-price]').nth(1).fill('');
    for (const item of await warning.all()) await expect(item).toContainText('2');
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(320);
  });
}
