import { expect, test } from '@playwright/test';

for (const market of [
  { path: '/receipt-to-pantry/', cans: '2 cans', avocado: '1 avocado', none: '0 avocados', fee: 'bag fee' },
  { path: '/es/del-ticket-a-la-despensa/', cans: '2 latas', avocado: '1 aguacate', none: '0 aguacates', fee: 'cargo por bolsa' },
]) {
  test('review receipt quantities and keep shopping charges out of food ' + market.path, async ({page}) => {
    await page.setViewportSize({ width: 320, height: 700 });
    await page.goto(market.path);
    const example = page.locator('[data-receipt-demo]');
    const message = example.locator('[data-receipt-message]');
    const fee = example.locator('#receipt-fee');
    const check = example.locator('[data-receipt-confirm]');
    await example.locator('#receipt-cans').selectOption('2');
    await example.locator('#receipt-eaten').selectOption('3');
    await expect(example.locator('[data-avocados-stored]')).toHaveText(market.avocado);
    await fee.selectOption('pantry');
    await check.click();
    await expect(fee).toBeFocused();
    await expect(message).toContainText(market.fee);
    await fee.selectOption('receipt');
    await check.click();
    await expect(message).toContainText(market.cans);
    await expect(message).toContainText(market.avocado);
    await example.locator('#receipt-eaten').selectOption('4');
    await expect(message).toBeEmpty();
    await check.click();
    await expect(message).toContainText(market.none);
    const interruption = example.locator('#receipt-interruption');
    const spanish = market.path.startsWith('/es/');
    await expect(interruption.locator('b')).toHaveText(spanish
      ? ['Guardar borrador en este iPhone', 'Actualizar el borrador guardado', 'Historial → Recibos y borradores']
      : ['Save draft on this iPhone', 'Update saved draft', 'History → Receipts and drafts']);
    await expect(interruption).toContainText(spanish ? 'si aparece' : 'if it appears');
    await expect(interruption).toContainText(spanish ? 'abre o escanea el ticket otra vez' : 'reopen or rescan the receipt');
    await expect(interruption).toContainText(spanish ? 'la última versión que guardaste' : 'the last version you saved');
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(320);
  });
}
