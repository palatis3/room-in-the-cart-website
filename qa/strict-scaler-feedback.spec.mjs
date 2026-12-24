import {expect, test} from '@playwright/test';

for (const es of [false, true]) {
  const path = es ? '/es/herramientas/calculadora-de-porciones/' : '/tools/recipe-scaler/';
  const control = page => page.locator('[data-editor] fieldset [name=have]');
  const readList = page => page.evaluate(() => JSON.parse(localStorage.getItem('roominthecart:worksheet:v1:list')));
  const setStock = async page => {
    await control(page).nth(0).fill('6');
    await control(page).nth(1).fill('2');
  };

  test('the transfer receipt and keyboard focus stay visible at double text size on ' + path, async ({page, browserName}) => {
    await page.setViewportSize(es ? {width:390, height:680} : {width:320, height:568});
    await page.goto(path);
    await page.evaluate(() => {
      document.documentElement.style.fontSize = '200%';
      return document.fonts.ready;
    });
    const transfer = page.locator('[data-transfer]');
    const open = page.locator('[data-open-list]');
    await transfer.focus();
    await transfer.evaluate(button => button.scrollIntoView({block:'start',behavior:'instant'}));
    await page.keyboard.press('Enter');
    await expect(open).toBeVisible();
    const receipt = page.locator('[data-transfer-status]');
    await expect(receipt).not.toBeEmpty();
    await expect.poll(() => receipt.evaluate(status => {
      const focus = document.activeElement;
      const view = document.documentElement;
      const top = parseFloat(getComputedStyle(view).scrollPaddingTop) || 0;
      const focused = focus.getBoundingClientRect(), message = status.getBoundingClientRect();
      return (focus === status || focus.matches('[data-transfer]')) &&
        focused.top >= top - 1 && focused.top < view.clientHeight &&
        message.top >= top - 1 && message.top < view.clientHeight;
    })).toBe(true);
    await page.keyboard.press(browserName === 'webkit' ? 'Alt+Tab' : 'Tab');
    await expect(open).toBeFocused();
    await expect(open).toBeInViewport();
  });

  test('finding all ingredients at home explains removals and lets the shopper restore the list on ' + path, async ({page}) => {
    await page.goto(path);
    const transfer = page.locator('[data-transfer]');
    const open = page.locator('[data-open-list]');
    const result = page.locator('[data-transfer-status]');
    await transfer.click();
    await expect(open).toBeVisible();
    const before = await readList(page);
    expect(before.rows).toHaveLength(2);
    await setStock(page);
    await transfer.click();
    await expect(result).toContainText(es ? 'Ya alcanza' : 'You have enough');
    const after = await readList(page);
    expect(after.rows).toHaveLength(0);
    expect(after.importReceipt.removed).toBe(2);
    await expect(result).toContainText(es ? '2 productos eliminados' : '2 items removed');
    await expect(result).toContainText(es ? 'deshacer' : 'undo');
    await open.click();
    await page.locator('[data-import-receipt] [data-undo-import]').click();
    expect((await readList(page)).rows.map(r => r.values)).toEqual(before.rows.map(r => r.values));
  });

  test('an unknown tomato count leaves the last saved amount on the list on ' + path, async ({page}) => {
    await page.goto(path + '?recipe=tomato-eggs#card-servings');
    const transfer = page.locator('[data-transfer]');
    const result = page.locator('[data-transfer-status]');
    await transfer.click();
    await expect(page.locator('[data-open-list]')).toBeVisible();
    const before = await readList(page);
    expect(before.rows).toHaveLength(1);
    expect(before.rows[0].values[1]).toBe(es ? '1 jitomate' : '1 tomato');
    await control(page).nth(1).fill('');
    await transfer.click();
    await expect(result).toContainText(es ? 'cuánto tienes de 1' : '1 ingredient still needs');
    await expect(result).not.toContainText(/removed|eliminado|deshacer|undo/i);
    expect((await readList(page)).rows).toEqual(before.rows);
    await control(page).nth(1).fill('1');
    await transfer.click();
    await expect(result).toContainText(es ? '1 producto eliminado' : '1 item removed');
    expect((await readList(page)).rows).toHaveLength(0);
  });

  test('a fully stocked recipe with no previous transfer makes no list or undo claim on ' + path, async ({page}) => {
    await page.goto(path);
    await setStock(page);
    await page.locator('[data-transfer]').click();
    await expect(page.locator('[data-transfer-status]')).toContainText(es ? 'Ya alcanza' : 'You have enough');
    await expect(page.locator('[data-transfer-status]')).not.toContainText(/deshacer|undo|removed|eliminados/i);
    await expect(page.locator('[data-open-list]')).toBeHidden();
    expect(await readList(page)).toBeNull();
  });
}
