import {expect, test} from '@playwright/test';

for (const es of [false, true]) {
  const path = es ? '/es/lista-del-super/#despensa-mensual' : '/grocery-list/#mexico-monthly-pantry';
  const pieces = es ? 'piezas' : 'pieces';
  const title = es ? '1 persona durante 7 días' : '1 person over 7 days';

  test('monthly stock follows household edits, reloads and prints the current plan in ' + path, async ({page}) => {
    await page.setViewportSize({width:390, height:844});
    await page.goto(path);
    const planner = page.locator('[data-month-planner]');
    await planner.locator('#mes-personas').fill('1');
    const days = planner.locator('#mes-dias');
    await days.fill('7');
    await planner.locator('[data-month-review]').press('Enter');
    await expect(planner.locator('#month-shopping-title')).toBeFocused();
    const egg = planner.locator('[data-month-buy=huevo]');
    await egg.locator('input').fill('1');
    await planner.locator('#home-avena').fill('0.2');
    await expect(egg.locator('[data-month-needed]')).toHaveText('3 ' + pieces);
    await expect(planner.locator('[data-month-count]')).toContainText('5');
    await planner.locator('[data-month-adjust]').press('Enter');
    await expect(planner.locator('#mes-personas')).toBeFocused();
    await days.fill('32');
    await expect(days).toHaveAttribute('aria-invalid', 'true');
    await expect(egg.locator('[data-month-needed]')).toHaveText('—');
    await days.fill('14');
    await expect(egg.locator('input')).toHaveValue('1');
    await expect(egg.locator('[data-month-needed]')).toHaveText('6 ' + pieces);
    await days.fill('7');
    await page.reload();
    await expect(planner.locator('[data-month-memory]')).toContainText(es ? 'recuperó' : 'restored');
    await expect(egg.locator('[data-month-needed]')).toHaveText('3 ' + pieces);
    await page.evaluate(() => { window.print = () => {}; });
    await planner.locator('[data-month-print]').click();
    await expect(page.locator('body')).toHaveAttribute('data-print-monthly-pantry', '');
    await page.emulateMedia({media:'print'});
    await expect(planner.locator('[data-month-status]')).toContainText(title);
    await expect(egg.locator('[data-month-stock-print]')).toHaveText(es ? '1 pieza' : '1 piece');
    await expect(egg.locator('[data-month-stock-print]')).toBeVisible();
    await expect(egg.locator('[data-month-needed]')).toBeVisible();
    await expect(planner.locator('.fg-month-example')).toBeHidden();
    await expect(planner.locator('.month-head p')).toBeHidden();
    await expect(page.locator('#worksheet')).toBeHidden();
    await expect(planner.locator('button:visible, input:visible, img:visible')).toHaveCount(0);
    expect(await page.locator('body').innerText()).not.toMatch(/30 days|30 días/);
    await page.evaluate(() => window.dispatchEvent(new Event('afterprint')));
    await expect(page.locator('body')).not.toHaveAttribute('data-print-monthly-pantry', '');
  });

  test('monthly pantry inputs and results fit small screens and enlarged text in ' + path, async ({page}) => {
    await page.goto(path);
    const planner = page.locator('[data-month-planner]');
    await planner.locator('[data-month-review]').click();
    await page.evaluate(() => document.fonts.ready);
    for (const [width, zoom] of [[1280,100],[768,100],[390,100],[320,100],[390,200],[320,200]]) {
      await page.setViewportSize({width,height:844});
      await page.evaluate(n => {document.documentElement.style.fontSize = n + '%';}, zoom);
      const issues = await planner.evaluate(root => {
        const width = document.documentElement.clientWidth;
        const problems = [];
        if (root.scrollWidth > root.clientWidth + 1) problems.push('overflow');
        for (const el of root.querySelectorAll('button, input, h2, h3, [data-month-needed], [data-month-total]')) {
          const box = el.getBoundingClientRect();
          if (box.left < -1 || box.right > width + 1 || (el.matches('button,input') && (box.width < 44 || box.height < 44))) {
            problems.push(el.id || el.textContent.trim());
          }
        }
        return problems;
      });
      expect(issues, width + 'px at ' + zoom + '%').toEqual([]);
    }
  });

  test('monthly pantry warns when this tab cannot save and still computes totals in ' + path, async ({page}) => {
    await page.addInitScript(() => {
      const store = Storage.prototype.setItem;
      Storage.prototype.setItem = function(key,value) {
        if (key.startsWith('roominthecart:monthly-pantry:')) throw new DOMException('Quota', 'QuotaExceededError');
        return store.call(this,key,value);
      };
    });
    await page.goto(path);
    const planner = page.locator('[data-month-planner]');
    await planner.locator('#mes-dias').fill('10');
    await expect(planner.locator('[data-month-memory]')).toContainText(es ? 'No se pueden guardar' : 'can’t save');
    await planner.locator('[data-month-review]').click();
    const stock = planner.locator('#home-huevo');
    await stock.fill('0.5');
    await expect(stock).toHaveAttribute('aria-invalid','true');
    await expect(planner.locator('#home-huevo-error')).toContainText(es ? 'número entero' : 'whole number');
    await expect(planner.locator('#compra-huevo')).toHaveText('—');
    await stock.fill('2');
    await expect(planner.locator('#compra-huevo')).toHaveText('8 ' + pieces);
  });
}
