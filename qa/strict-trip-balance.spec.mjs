import {test, expect} from '@playwright/test';

// Measure the drawn text itself, including each group of a very large total.
async function lines(amount) {
  return amount.evaluate(node => {
    const walker = document.createTreeWalker(node, NodeFilter.SHOW_TEXT);
    const result = [];
    while (walker.nextNode()) {
      const text = walker.currentNode;
      for (let i = 0; i < text.length; i++) {
        const range = document.createRange();
        range.setStart(text, i);
        range.setEnd(text, i + 1);
        const bounds = range.getBoundingClientRect();
        let line = result.find(row => Math.abs(row.y - bounds.y) < 1);
        if (!line) result.push(line = {y:bounds.y, value:''});
        line.value += text.data[i];
      }
    }
    return result.map(row => row.value);
  });
}

for (const [path, currency] of [
  ['/tools/grocery-cost-estimator/', 'USD'], ['/es/herramientas/calcular-gasto-del-super/', 'MXN'],
]) {
  test('retains readable monetary totals and return-link focus across phone widths in ' + currency, async ({page}) => {
    await page.goto(path);
    await expect(page.locator('#trip-estimator')).toHaveAttribute('data-enhanced', 'true');
    await page.evaluate(() => document.fonts.ready);
    const subtotal = page.locator('[data-editor-subtotal]');
    const balance = page.locator('[data-balance]');
    const price = page.locator('[data-trip-row] [data-price]').first();
    const jump = page.locator('a[href="#trip-total"]');
    for (const width of [320, 360, 390]) {
      await page.setViewportSize({width, height:740});
      await price.fill('3.25');
      await expect(subtotal).toContainText(currency);
      expect(await lines(subtotal)).toHaveLength(1);
      expect(await lines(balance)).toHaveLength(1);
      await price.fill('12345678901234567890.99');
      for (const amount of [subtotal, balance]) {
        await expect(amount).toContainText('24,691,357,802,469,135,');
        const wrapped = await lines(amount);
        for (const line of wrapped.slice(0,-1)) expect(line).toMatch(/,$/);
        expect(wrapped.at(-1)).toMatch(/\d+\.\d{2}$/);
        expect(await amount.evaluate(el => el.scrollWidth <= el.clientWidth + 1)).toBe(true);
      }
      expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(width);
      await jump.focus();
      await jump.press('Enter');
      await expect(page.locator('#trip-total')).toBeFocused();
      await expect(balance).toBeInViewport();
    }
  });
}
