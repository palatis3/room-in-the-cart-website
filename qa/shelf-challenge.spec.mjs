import { expect, test } from '@playwright/test';

const paths = { 'en-US':'/tools/pack-calculator/', 'es-MX':'/es/herramientas/comparar-paquetes/' };

for (const [locale, path] of Object.entries(paths)) {
  const es = locale === 'es-MX';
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
