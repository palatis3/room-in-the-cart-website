import {expect, test} from '@playwright/test';

test.use({viewport:{width:390, height:844}, isMobile:true, hasTouch:true});

for (const [path, loading, print] of [
  ['/grocery-list/', 'Opening your worksheet…', 'Print all'],
  ['/es/lista-del-super/', 'Abriendo tu hoja…', 'Imprimir todo'],
]) {
  const es = path.startsWith('/es/');
  async function expectPaperList(page) {
    const sheet = page.locator('#worksheet');
    await expect(sheet.locator('.fg-sheet-loading')).toBeHidden();
    await expect(sheet.locator('.fg-print-scope')).toBeHidden();
    await expect(sheet.locator('#fg-have-help')).toBeHidden();
    await expect(sheet.locator('[data-sheet-example]')).toContainText(es ? 'Los cambios no se guardan' : 'Changes aren’t saved');
    expect(await sheet.innerText()).not.toMatch(/Start your list above|Empieza tu lista arriba|Print what’s left|Lo que falta|Store mode|En la tienda/i);
    const first = sheet.locator('tbody input[type=text]').first();
    await expect(first).toBeVisible();
    await first.fill('Mango');
    await page.emulateMedia({media:'print'});
    await expect(first).toBeVisible();
    await expect(first).toHaveValue('Mango');
    await page.emulateMedia({media:'screen'});
  }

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
        await expect(sheet.locator('.trip-sample-tip')).toContainText(es ? 'Empieza tu lista arriba' : 'Start your list above');
        await expect(sheet.locator('.fg-print-scope')).toBeVisible();
        await expect(sheet.locator('#fg-have-help')).toBeVisible();
      } else {
        await expect(sheet.locator('[data-quick-grocery]')).toBeHidden();
        await expect(sheet.locator('[data-store-groups]')).toContainText('Mango');
        await expect(sheet.locator('[data-store-id=saved]')).toBeChecked();
      }
    });
  }

  test('the focused list switch stays visible with an import at 200% on ' + path, async ({page}) => {
    await page.setViewportSize(es ? {width:390, height:680} : {width:320, height:568});
    await page.goto(path + '?tortillas=4#worksheet');
    await page.addStyleTag({content:'html {font-size:200% !important}'});
    await page.evaluate(() => document.fonts.ready);
    await expect(page.locator('[data-import-receipt]')).toBeVisible();
    for (const mode of ['edit', 'store', 'edit']) {
      const button = page.locator('[data-list-view=' + mode + ']');
      await button.press('Enter');
      await expect(button).toHaveAttribute('aria-pressed','true');
      await expect(button).toBeFocused();
      await expect(button).toBeInViewport({ratio:1});
      await expect.poll(() => button.evaluate(el => {
        const r = el.getBoundingClientRect();
        return [0.1,0.9].every(y => el.contains(document.elementFromPoint(r.left + r.width / 2, r.top + r.height * y)));
      })).toBe(true);
    }
  });

  test('Print remains available if the worksheet script fails on ' + path, async ({page}) => {
    await page.route('**/field-guide-tools.js', route => route.abort());
    await page.addInitScript(() => { window.print = () => { window.printRequested = true; }; });
    await page.goto(path);
    const button = page.locator('#worksheet').getByRole('button', {name:print, exact:true});
    await expect(button).toBeInViewport();
    await button.tap();
    expect(await page.evaluate(() => window.printRequested)).toBe(true);
    await expectPaperList(page);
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
      await expectPaperList(page);
      await sheet.locator('.fg-blank-paper summary').tap();
      await expect(sheet.locator('.fg-blank-paper table')).toBeVisible();
    });
  });
}
