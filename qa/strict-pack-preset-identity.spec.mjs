import {expect, test} from '@playwright/test';

test.use({viewport:{width:390, height:844}, isMobile:true, hasTouch:true});

for (const es of [false, true]) {
  const packs = es ? '/es/herramientas/comparar-paquetes/' : '/tools/pack-calculator/';
  const trip = es ? '/es/herramientas/calcular-gasto-del-super/' : '/tools/grocery-cost-estimator/';
  const pairedTrip = es ? '/tools/grocery-cost-estimator/' : '/es/herramientas/calcular-gasto-del-super/';
  const code = es ? 'MXN' : 'USD';
  const rice = es ? 'Arroz integral' : 'Brown rice';
  const eggs = es ? 'Huevos del rancho' : 'Farm eggs';
  const carton = es ? '12 huevos (Paquete B)' : '12 eggs (Pack B)';
  const bag = es ? '400 g (Paquete B)' : '400 g (Pack B)';
  const product = page => page.locator('#pack-item-name');
  const rows = page => page.locator('#trip-estimator[data-enhanced] [data-trip-row]');
  const transfer = async (page, destination = trip) => {
    await page.locator('[data-transfer-choice]').click();
    await expect(page).toHaveURL(url => url.pathname === destination);
    await expect(rows(page).first()).toBeVisible();
  };

  test(code + ' a same-size second grocery survives a language switch and its price updates after a reload', async ({page}) => {
    const lentils = es ? 'Lentejas' : 'Lentils';
    const bagPrice = page.locator('#pack-priceB');
    await page.goto(packs);
    await page.locator('[data-sample=rice]').click();
    await product(page).fill(rice);
    await transfer(page);
    const riceId = await rows(page).first().getAttribute('data-row-id');
    await page.goBack();
    await product(page).fill(lentils);
    await bagPrice.fill(es ? '30.00' : '2.25');
    await page.locator('.switch-lang').click();
    await expect(product(page)).toHaveValue(lentils);
    await transfer(page, pairedTrip);
    await expect(rows(page)).toHaveCount(2);
    const second = rows(page).nth(1);
    const lentilId = await second.getAttribute('data-row-id');
    expect(lentilId).not.toBe(riceId);
    await expect(page.locator('[data-subtotal]')).toHaveText(code + (es ? ' 58.00' : ' 4.25'));
    await page.goBack();
    await bagPrice.fill(es ? '31.00' : '2.35');
    await page.reload();
    await expect(product(page)).toHaveValue(lentils);
    await transfer(page, pairedTrip);
    await expect(rows(page)).toHaveCount(2);
    await expect(rows(page).first()).toHaveAttribute('data-row-id',riceId);
    await expect(rows(page).first().locator('[data-item]')).toHaveValue(new RegExp('^' + rice + ' · 400 g'));
    await expect(second).toHaveAttribute('data-row-id',lentilId);
    await expect(second.locator('[data-item]')).toHaveValue(new RegExp('^' + lentils + ' · 400 g'));
    await expect(page.locator('[data-subtotal]')).toHaveText(code + (es ? ' 59.00' : ' 4.35'));
  });

  test(code + ' a new name before reloading keeps the original bag, including older saved drafts', async ({page}) => {
    await page.goto(packs);
    await page.locator('[data-sample=rice]').click();
    await product(page).fill(rice);
    await transfer(page);
    await page.evaluate(() => {
      const key = 'roominthecart:last-pack-comparison:v1';
      const saved = JSON.parse(localStorage.getItem(key));
      delete saved.savedProduct;
      localStorage.setItem(key, JSON.stringify(saved));
    });
    await page.goto(packs);
    await expect(product(page)).toHaveValue(rice);
    await product(page).fill(es ? 'Frijoles' : 'Beans');
    await page.locator('#pack-calculator form [type=submit]').click();
    await page.reload();
    await transfer(page);
    await expect(rows(page)).toHaveCount(2);
    await expect(rows(page).first().locator('[data-item]')).toHaveValue(rice + ' · ' + bag);
    await expect(page.locator('[data-subtotal]')).toHaveText(code + (es ? ' 56.00' : ' 4.00'));
  });

  test(code + ' switching to eggs via the unit selector preserves a previously unnamed purchase', async ({page}) => {
    await page.goto(packs);
    await page.locator('[data-sample=rice]').click();
    await transfer(page);
    const riceId = await rows(page).first().getAttribute('data-row-id');
    await page.goBack();
    await page.reload();
    await product(page).fill(rice);
    await transfer(page);
    await expect(rows(page)).toHaveCount(1);
    await expect(rows(page).first()).toHaveAttribute('data-row-id',riceId);
    await page.goBack();
    await page.locator('#pack-unit').selectOption('egg');
    await page.locator('[data-need="12"]').click();
    await expect(product(page)).toHaveValue('');
    await transfer(page);
    await expect(rows(page)).toHaveCount(2);
    await expect(rows(page).first().locator('[data-item]')).toHaveValue(rice + ' · ' + bag);
    await expect(rows(page).nth(1).locator('[data-item]')).toHaveValue(carton);
  });

  test(code + ' switching from named rice to eggs preserves the rice and updates only the egg count', async ({page}) => {
    await page.goto(packs);
    await page.locator('[data-sample=rice]').click();
    await page.locator('#pack-priceA').fill(es ? '22.50' : '1.55');
    await page.locator('#pack-priceB').fill(es ? '32.00' : '2.40');
    await product(page).fill(rice);
    await transfer(page);
    const first = rows(page).first();
    const second = rows(page).nth(1);
    const riceId = await first.getAttribute('data-row-id');
    await expect(first.locator('[data-item]')).toHaveValue(rice + ' · ' + bag);
    await page.goBack();
    await expect(product(page)).toHaveValue(rice);
    await page.locator('[data-need="12"]').click();
    await expect(product(page)).toHaveValue('');
    await transfer(page);
    await expect(rows(page)).toHaveCount(2);
    await expect(first).toHaveAttribute('data-row-id', riceId);
    await expect(first.locator('[data-price]')).toHaveValue(es ? '32.00' : '2.40');
    await expect(second.locator('[data-item]')).toHaveValue(carton);
    await expect(page.locator('[data-subtotal]')).toHaveText(code + (es ? ' 80.00' : ' 6.00'));

    await page.goBack();
    await product(page).fill(eggs);
    await page.locator('#pack-priceA').fill(es ? '31.50' : '2.30');
    await transfer(page);
    await expect(second.locator('[data-item]')).toHaveValue(eggs + ' · ' + carton);
    await page.goBack();
    await page.locator('[data-need="6"]').click();
    await expect(product(page)).toHaveValue(eggs);
    await expect(page.locator('#pack-priceA')).toHaveValue(es ? '31.50' : '2.30');
    await transfer(page);
    await expect(rows(page)).toHaveCount(2);
    await expect(first.locator('[data-item]')).toHaveValue(rice + ' · ' + bag);
    await expect(second.locator('[data-item]')).toHaveValue(eggs + ' · ' + (es ? '6 huevos (Paquete A)' : '6 eggs (Pack A)'));
    await expect(page.locator('[data-subtotal]')).toHaveText(code + (es ? ' 63.50' : ' 4.70'));
  });

  test(code + ' new product examples keep both sizes of a previous order and an unnamed bag', async ({page}) => {
    await page.goto(packs);
    await page.locator('[data-need="18"]').click();
    await product(page).fill(eggs);
    await transfer(page);
    await expect(rows(page)).toHaveCount(2);
    const items = rows(page).locator('[data-item]');
    const cartons = await items.evaluateAll(nodes => nodes.map(node => node.value));
    await page.goBack();
    await page.locator('[data-sample=rice]').click();
    await expect(product(page)).toHaveValue('');
    await transfer(page);
    await expect(rows(page)).toHaveCount(3);
    await expect(items.nth(2)).toHaveValue(bag);
    await page.goBack();
    await page.locator('[data-sample=unit-price]').click();
    const name = es ? 'Leche' : 'Oats';
    await product(page).fill(name);
    await transfer(page);
    await expect(rows(page)).toHaveCount(4);
    const purchase = es ? 'Leche · 500 mL (Paquete A)' : 'Oats · 12 oz (Pack A)';
    await expect(items.nth(3)).toHaveValue(purchase);
    await page.goBack();
    await page.locator('[data-sample=unit-price]').click();
    await expect(product(page)).toHaveValue(name);
    await transfer(page);
    await expect(rows(page)).toHaveCount(4);
    expect(await items.evaluateAll(nodes => nodes.map(node => node.value))).toEqual([...cartons, bag, purchase]);
  });
}
