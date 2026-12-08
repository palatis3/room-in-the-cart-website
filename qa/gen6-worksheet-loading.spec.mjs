import {expect, test} from '@playwright/test';

for (const [path, sample] of [['/grocery-list/', 'Limes'], ['/es/lista-del-super/', 'Limones']]) {
  test('restores the draft before accepting worksheet edits on ' + path, async ({page}) => {
    await page.addInitScript(() => {
      const key = 'roominthecart:worksheet:v1:list';
      if (!localStorage.getItem(key)) localStorage.setItem(key, JSON.stringify({
        rows:[{id:'tea', values:['Tea', '2 boxes', '']}], sampleOnly:false,
      }));
    });
    let releaseModule;
    const gate = new Promise(resolve => { releaseModule = resolve; });
    await page.route('**/field-guide-tools.js', async route => { await gate; await route.continue(); });
    await page.goto(path + '#worksheet', {waitUntil:'commit'});
    const first = page.locator('#worksheet > table tbody tr').first();
    const name = first.locator('input[type=text]').first();
    const quantity = first.locator('input[type=text]').nth(1);
    const loading = page.locator('.fg-sheet-loading');
    try {
      await expect(loading).toBeVisible();
      await expect(name).toHaveValue(sample);
      await expect(name).toBeHidden();
      await name.evaluate(input => input.focus());
      await expect(name).not.toBeFocused();
      await page.keyboard.type('Lost edit');
      await expect(name).toHaveValue(sample);
    } finally {
      releaseModule();
    }
    await expect(name).toHaveValue('Tea');
    await expect(loading).toBeHidden();
    await quantity.fill('7 boxes');
    await name.fill('Green tea');
    await page.reload();
    await expect(name).toHaveValue('Green tea');
    await expect(quantity).toHaveValue('7 boxes');
  });

  test('keeps the example usable and printable with scripts disabled on ' + path, async ({browser, baseURL}) => {
    const context = await browser.newContext({baseURL, javaScriptEnabled:false});
    try {
      const page = await context.newPage();
      await page.goto(path);
      const name = page.locator('#worksheet > table tbody input[type=text]').first();
      await expect(name).toBeVisible();
      await expect(name).toHaveValue(sample);
      await name.fill('Tea');
      await page.emulateMedia({media:'print'});
      await expect(name).toBeVisible();
      await expect(name).toHaveValue('Tea');
      await expect(page.locator('.fg-sheet-loading')).toBeHidden();
    } finally {
      await context.close();
    }
  });
}
