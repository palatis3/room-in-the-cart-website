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

  test('keyboard shelf choices, receipt, replay and an isolated calculation in ' + locale, async ({page}) => {
    await page.setViewportSize({width: 390,height:844});
    await page.goto(path);
    await page.locator('#pack-priceA').fill('7.37');
    const shelf = page.locator('#pack-challenge');
    const stages = shelf.locator('[data-round]');
    const receipt = shelf.locator('[data-receipt]');
    const emitted = [];
    page.on('request', req => { if (req.method() !== 'GET') emitted.push(req.url()); });
    for (const [i, pick] of ['B','B','A'].entries()) {
      const stage = stages.nth(i);
      await expect(stage).toBeVisible();
      await expect(stage.locator('[aria-pressed=true]')).toHaveCount(0);
      await expect(stage.locator('[data-reveal]')).toBeHidden();
      const chosen = stage.locator('[data-pick="' + pick + '"]');
      await chosen.focus();
      await page.keyboard.press('Enter');
      await expect(chosen).toHaveAttribute('aria-pressed','true');
      await expect(stage.locator('[data-math]')).toBeVisible();
      await expect(shelf.getByRole('status')).toContainText(es?'Paquete':'Pack');
      if (i === 1) {
        const popupPromise = page.waitForEvent('popup');
        await stage.getByRole('link').click();
        const popup = await popupPromise;
        await expect(popup.locator('#pack-mode-unit')).toBeChecked();
        await expect(popup.locator('#pack-priceA')).toHaveValue(es?'19.00':'1.60');
        await expect(popup.locator('#pack-unit')).toHaveValue(es?'kg':'oz');
        await expect(popup.locator('#pack-calculator [data-status]')).toContainText(es?'paquete B':'Pack B',{ignoreCase:true});
        await popup.close();
        await expect(page.locator('#pack-priceA')).toHaveValue('7.37');
      }
      await stage.locator('[data-next]').focus();
      await page.keyboard.press('Enter');
      const next = i === 2 ? receipt : stages.nth(i+1);
      await expect(next.getByRole('heading')).toBeFocused();
    }
    await expect(receipt.locator('[data-receipt-pick]')).toHaveText(['B','B','A']);
    await receipt.locator('[data-replay]').click();
    await expect(stages.first().getByRole('heading')).toBeFocused();
    await expect(shelf.locator('[aria-pressed=true]')).toHaveCount(0);
    expect(emitted).toEqual([]);
    await page.emulateMedia({media:'print'});
    await expect(shelf).toBeHidden();
  });

  test('the worked shelf reads without JavaScript in ' + locale, async ({browser,baseURL}) => {
    const context = await browser.newContext({baseURL,javaScriptEnabled:false,viewport:{width:320,height:640}});
    const page = await context.newPage();
    await page.goto(path+'#pack-challenge');
    const shelf = page.locator('#pack-challenge');
    await shelf.locator('summary').click();
    await expect(shelf.locator('[data-worked]')).toContainText(es?'MXN':'USD');
    await expect(shelf.locator('[data-worked]')).toContainText(es?'te sobran seis huevos':'six eggs for another day');
    await expect(shelf.locator('[data-worked] > p').last()).toBeVisible();
    await expect(shelf.locator('[data-game]')).toBeHidden();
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

for (const [locale, path] of Object.entries(paths)) {
  test('the shopping guide compares exactly 14 tortillas in ' + locale, async ({ page }) => {
    const mx = locale === 'es-MX';
    await page.goto(path + '#shopping-tortillas');
    await expect(page.locator('#pack-need')).toHaveValue('14');
    await expect(page.locator('#pack-unit')).toHaveValue('piece');
    await expect(page.locator('#pack-sizeA')).toHaveValue('10');
    await expect(page.locator('#pack-sizeB')).toHaveValue('16');
    await expect(page.locator('#pack-priceA')).toHaveValue(mx ? '20.00' : '2.25');
    await expect(page.locator('#pack-priceB')).toHaveValue(mx ? '36.00' : '4.00');
    await expect(page.locator('[data-offer=B]')).toHaveAttribute('data-winner', 'true');
    await expect(page.locator('[data-offer=B] [data-value=left]')).toContainText('2');
  });
}

for (const [locale, path] of Object.entries(paths)) {
  test('a phone shows the current checkout total before the pack fields in ' + locale, async ({page}) => {
    await page.setViewportSize({width:390,height:844});
    await page.goto(path);
    const metric = page.locator('[data-pack-metric]');
    const value = metric.locator('[data-metric-value]');
    const price = page.locator('#pack-priceA');
    const mx = locale === 'es-MX';
    await expect(metric).toBeInViewport({ratio:1});
    expect((await metric.boundingBox()).y).toBeLessThan((await price.boundingBox()).y);
    await expect(value).toHaveText(mx ? /MXN\s28\.00/ : /USD\s2\.40/);
    await price.fill('0.80');
    await expect(value).toHaveText(mx ? /MXN\s1\.60/ : /USD\s0\.80/);
    await expect(page.locator('#pack-calculator [data-status]')).toContainText(mx ? 'paquete A' : 'Pack A', {ignoreCase:true});
    await price.fill('');
    await expect(metric).toBeHidden();
    await expect(page.locator('[data-pack-results]')).toBeHidden();
    await expect(page.locator('#pack-calculator [role=status]:visible')).toHaveCount(1);
  });
}

test('the full Mexican checkout result fits a 320px phone before scrolling', async ({page}) => {
  await page.setViewportSize({width:320, height:568});
  await page.goto(paths['es-MX']);
  await page.evaluate(() => document.fonts.ready);
  const result = page.locator('#pack-calculator .pc-result-summary[role=status]');
  await expect(result.locator('[data-metric-value]')).toHaveText(/MXN\s28\.00/);
  await expect(result).toBeInViewport({ratio:1});
  expect(await page.evaluate(() => window.scrollY)).toBe(0);
});
