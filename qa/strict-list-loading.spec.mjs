import {expect, test} from '@playwright/test';

test.use({viewport:{width:390, height:844}, isMobile:true, hasTouch:true});

for (const [path, loading, print] of [
  ['/grocery-list/', 'Opening your worksheet…', 'Print all'],
  ['/es/lista-del-super/', 'Abriendo tu hoja…', 'Imprimir todo'],
]) {
  for (const mode of ['edit', 'store']) {
    test('a slow worksheet opens directly into ' + mode + ' on ' + path, async ({page}) => {
      if (mode === 'store') {
        await page.addInitScript(() => {
          const key = 'roominthecart:worksheet:v1:list';
          localStorage.setItem(key, JSON.stringify({sampleOnly:false, rows:[
            {id:'saved', values:['Mango','2','Local 12'], edited:true, picked:true},
          ]}));
          localStorage.setItem(key + ':view', JSON.stringify({mode:'store'}));
        });
      }
      let release;
      const pending = new Promise(resolve => { release = resolve; });
      await page.route('**/field-guide-tools.js', async route => {
        await pending;
        await route.continue();
      });
      const sheet = page.locator('#worksheet');
      const status = sheet.locator('.fg-sheet-loading[role=status]');
      try {
        await page.goto(path, {waitUntil:'commit'});
        await expect(status).toHaveText(loading);
        await expect(status).toBeInViewport();
        // The fallback toolbar would otherwise appear where quick entry opens.
        await expect(sheet.locator('.fg-sheet-toolbar')).toBeHidden();
        await expect(sheet.locator('.fg-print-scope')).toBeHidden();
        await expect(sheet.locator('[data-sheet-example]')).toBeHidden();
      } finally {
        release();
      }
      await expect(sheet).toHaveAttribute('data-view', mode);
      await expect(status).toBeHidden();
      await expect(sheet.locator('[data-list-view=' + mode + ']')).toHaveAttribute('aria-pressed','true');
      await expect(sheet.getByRole('button', {name:print, exact:true})).toBeVisible();
      if (mode === 'edit') {
        await expect(sheet.locator('#fg-grocery-name')).toBeInViewport();
        await expect(sheet.locator('[data-blank-sheet]')).toBeVisible();
      } else {
        await expect(sheet.locator('[data-quick-grocery]')).toBeHidden();
        await expect(sheet.locator('[data-store-groups]')).toContainText('Mango');
        await expect(sheet.locator('[data-store-id=saved]')).toBeChecked();
      }
    });
  }

  test('Print remains available if the worksheet script fails on ' + path, async ({page}) => {
    await page.route('**/field-guide-tools.js', route => route.abort());
    await page.addInitScript(() => { window.print = () => { window.printRequested = true; }; });
    await page.goto(path);
    const button = page.locator('#worksheet').getByRole('button', {name:print, exact:true});
    await expect(button).toBeInViewport();
    await button.tap();
    expect(await page.evaluate(() => window.printRequested)).toBe(true);
  });

  test.describe('without scripts on ' + path, () => {
    test.use({javaScriptEnabled:false});
    test('shows print instructions and an editable paper list', async ({page}, testInfo) => {
      await page.goto(path);
      const sheet = page.locator('#worksheet');
      await expect(sheet.locator('.fg-sheet-loading')).toBeHidden();
      await expect(sheet.locator('[data-print-fallback]')).toBeInViewport();
      await expect(sheet.locator('[data-sheet-example]')).toBeVisible();
      await expect(sheet.locator('tbody input[type=text]').first()).toBeEditable();
      await testInfo.attach('No JavaScript', {body:await page.screenshot({scale:'css'}), contentType:'image/png'});
      await sheet.locator('.fg-blank-paper summary').tap();
      await expect(sheet.locator('.fg-blank-paper table')).toBeVisible();
    });
  });
}
