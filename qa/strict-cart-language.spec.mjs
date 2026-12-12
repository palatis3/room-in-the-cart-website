import {test, expect} from '@playwright/test';

for (const es of [false,true]) {
  const code = es ? 'MXN' : 'USD';
  const pack = es ? '/es/herramientas/comparar-paquetes/' : '/tools/pack-calculator/';
  const read = page => page.evaluate(() => JSON.parse(localStorage.getItem('roominthecart:worksheet:v1:list')).rows);

  test(code + ' · a picked carton stays out of the bilingual message and paper list', async ({page}) => {
    await page.setViewportSize({width:360,height:780});
    await page.goto(pack);
    await page.locator('[data-need="18"]').click();
    const label = es ? 'Huevos de casa' : 'Eggs for Sunday';
    await page.locator('#pack-item-name').fill(label);
    await page.locator('[data-transfer-choice]').first().click();
    await page.locator('[data-return-review]').click();
    const review = page.locator('[data-return-lines] li');
    await expect(review).toHaveCount(2);
    await expect(review.first().locator('strong').first()).toHaveText(label);
    const word = es ? 'Paquete B' : 'Pack B';
    expect((await review.last().innerText()).split(word)).toHaveLength(2);
    await page.locator('[data-return-save]').click();
    await page.locator('[data-list-view=store]').click();
    const group = page.locator('[data-store-groups] li');
    await group.first().locator('input[type=checkbox]').check();
    const before = await read(page);
    for (const [i,spanish] of [es,!es,es].entries()) {
      if (i) await page.locator('.switch-lang').click();
      const unit = spanish ? '12 huevos (Paquete B)' : '12 eggs (Pack B)';
      await expect(page.locator('html')).toHaveAttribute('lang',spanish?'es-MX':'en-US');
      await expect(group.first().locator('[data-store-id]')).toBeChecked();
      await expect(group.last().locator('.fg-store-title')).toHaveText(label);
      await expect(group.last()).toContainText(code);
      await expect(group.last().locator('.fg-store-amount')).toHaveText('1 × ' + unit);
      await page.locator('[data-show-pending]').click();
      await expect(page.locator('#remaining-text')).toHaveValue(label + ' · 1 × ' + unit);
      await page.evaluate(() => {window.print = () => window.dispatchEvent(new Event('beforeprint'));});
      await page.locator('[data-print-pending]').click();
      await page.emulateMedia({media:'print'});
      const paper = page.locator('#worksheet tbody tr:visible');
      await expect(paper).toHaveCount(1);
      await expect(paper.locator('.fg-print-value').first()).toHaveText(label);
      await expect(paper.locator('.fg-print-value').nth(1)).toHaveText('1 × ' + unit);
      expect((await paper.innerText()).split(unit)).toHaveLength(2);
      await expect(paper).toContainText(code);
      await page.evaluate(() => window.dispatchEvent(new Event('afterprint')));
      await page.emulateMedia({media:'screen'});
      expect(await read(page)).toEqual(before);
      await page.locator('[data-cancel-pending]').click();
    }
  });
}
