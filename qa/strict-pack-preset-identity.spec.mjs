import {expect, test} from '@playwright/test';

test.use({viewport:{width:390, height:844}, isMobile:true, hasTouch:true});

for (const es of [false, true]) {
  const packs = es ? '/es/herramientas/comparar-paquetes/' : '/tools/pack-calculator/';
  const trip = es ? '/es/herramientas/calcular-gasto-del-super/' : '/tools/grocery-cost-estimator/';
  const code = es ? 'MXN' : 'USD';
  const rice = es ? 'Arroz integral' : 'Brown rice';
  const eggs = es ? 'Huevos del rancho' : 'Farm eggs';
  const carton = es ? '12 huevos (Paquete B)' : '12 eggs (Pack B)';
  const bag = es ? '400 g (Paquete B)' : '400 g (Pack B)';
  const product = page => page.locator('#pack-item-name');
  const rows = page => page.locator('#trip-estimator[data-enhanced] [data-trip-row]');
  const transfer = async page => {
    await page.locator('[data-transfer-choice]').click();
    await expect(page).toHaveURL(url => url.pathname === trip);
    await expect(rows(page).first()).toBeVisible();
  };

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
