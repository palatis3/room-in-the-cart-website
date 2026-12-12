import { expect, test } from '@playwright/test';

const paths = { 'en-US':'/tools/pack-calculator/', 'es-MX':'/es/herramientas/comparar-paquetes/' };

for (const [locale, path] of Object.entries(paths)) {
  const es = locale === 'es-MX';
  for (const count of [1,4]) {
    test('price history compares the selected tortilla amount without replacing my prices · ' + locale + ' · ' + count, async ({page}) => {
      await page.setViewportSize({width:count === 1 ? 360 : 1280,height:820});
      await page.goto(path);
      await page.locator('#pack-priceA').fill('7.37');
      await page.locator('.pack-calculator form button.pc-submit[type=submit]').click();
      const saved = () => page.evaluate(() => localStorage.getItem('roominthecart:last-pack-comparison:v1'));
      const before = await saved();
      expect(before).toContain('7.37');
      const book = es ? '/es/iphone/historial-de-precios-del-super/' : '/iphone/grocery-price-book/';
      await page.goto(book);
      await page.locator('[name="pb-quantity"][value="' + count + '"]').check();
      const action = page.locator('[data-compare-book-packs]:visible');
      await expect(action).toHaveCount(1);
      await action.click();
      await expect(page).toHaveURL(url => url.pathname === path && !url.search && url.hash === '#price-book-' + count);
      const trial = page.locator('[data-book-example]');
      await expect(trial).toBeVisible();
      await expect(trial).toBeInViewport();
      await expect(trial).toContainText(es ? 'ejemplo' : 'example');
      await expect(page.locator('#pack-unit')).toHaveValue(es ? 'g' : 'piece');
      await expect(page.locator('#pack-need')).toHaveValue(String((es ? 500 : 12) * count));
      for (const [field,amount] of Object.entries(es
        ? {sizeA:'500',priceA:'18.00',sizeB:'400',priceB:'14.00'}
        : {sizeA:'12',priceA:'3.60',sizeB:'10',priceB:'2.80'})) {
        await expect(page.locator('#pack-' + field)).toHaveValue(amount);
      }
      await page.locator('#pack-need').fill(es ? '700' : '20');
      await page.locator('.pack-calculator form button.pc-submit[type=submit]').click();
      await expect(page.locator('[data-offer="B"] [data-value="cost"]')).toContainText(es ? '28.00' : '5.60');
      expect(await saved()).toBe(before);
      await page.locator('[data-pack-restore]').click();
      await expect(trial).toBeHidden();
      await expect(page.locator('#pack-priceA')).toHaveValue('7.37');
      expect(await saved()).toBe(before);
    });
  }

  test('switching language keeps the example separate until I enter my own prices · ' + locale, async ({page}) => {
    await page.setViewportSize({width:390,height:844});
    await page.goto(path + '#price-book-4');
    await page.locator('#pack-need').fill(es ? '1700' : '42');
    await page.getByRole('banner').locator('a[hreflang]').click();
    await expect(page.locator('[data-book-example]')).toContainText(es ? 'example' : 'ejemplo');
    await expect(page.locator('#pack-currency')).toHaveValue(es ? 'MXN' : 'USD');
    await expect(page.locator('#pack-need')).toHaveValue(es ? '1700' : '42');
    await page.locator('.pack-calculator form button.pc-submit').click();
    const saved = () => page.evaluate(() => JSON.parse(localStorage.getItem('roominthecart:last-pack-comparison:v1')));
    expect(await saved()).toBeNull();
    await page.locator('[data-book-own]').click();
    await expect(page.locator('[data-book-example]')).toBeHidden();
    await expect(page.locator('#pack-priceA')).toBeFocused();
    await expect(page.locator('#pack-priceA')).toHaveValue('');
    await expect(page.locator('#pack-priceB')).toHaveValue('');
    await page.locator('#pack-priceA').fill('6.61');
    await page.locator('#pack-priceB').fill('5.20');
    await page.locator('.pack-calculator form button.pc-submit').click();
    expect((await saved()).values).toMatchObject({priceA:'6.61', priceB:'5.20'});
  });

  test('the two price history amounts also work without JavaScript · ' + locale, async ({browser,baseURL}) => {
    const context = await browser.newContext({baseURL,javaScriptEnabled:false,viewport:{width:320,height:640}});
    const page = await context.newPage();
    for (const count of [1, 4]) {
      await page.goto(path + '#price-book-' + count);
      const guide = page.locator('.pc-guide-example:visible');
      await expect(guide).toHaveCount(1);
      await expect(guide).toContainText(es ? (500 * count) + ' g de tortillas' : (12 * count) + ' tortillas');
      await expect(guide).toContainText(es ? 'MXN' : 'USD');
    }
    await context.close();
  });
}
