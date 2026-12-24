import {expect, test} from '@playwright/test';

test.use({viewport:{width:360, height:800}, isMobile:true, hasTouch:true});

for (const es of [false, true]) {
  const list = es ? '/es/lista-del-super/' : '/grocery-list/';
  const currency = es ? 'MXN' : 'USD';
  for (const [amount, name, left, rate, total] of [
    ['500g', es ? 'arroz' : 'rice', '300 g', 'kg', '12.00'],
    ['750mL', es ? 'leche' : 'milk', '550 mL', 'L', '18.00'],
  ]) {
    test(currency + ' keeps ' + amount + ' intact through a partial pickup and price review', async ({page}) => {
      await page.goto(list + '#worksheet');
      const field = page.locator('#fg-grocery-name');
      const split = page.locator('[data-split-entry]');
      await field.fill('1,000g ' + name);
      await expect(split).toBeHidden();
      const phrase = amount + (es ? ' de ' : ' ') + name;
      await field.fill(phrase);
      await expect(split).toContainText(amount);
      await expect(field).toHaveValue(phrase);
      await split.click();
      await expect(field).toHaveValue(name);
      await expect(page.locator('input[name=amount]')).toHaveValue(amount);
      await field.press('Enter');
      await page.locator('[data-list-view=store]').click();
      await page.locator('[data-partial-for]').click();
      await page.locator('[data-pick-editor] input').fill('200');
      await page.locator('[data-pick-editor] [type=submit]').click();
      await page.reload();
      await page.locator('[data-show-pending]').click();
      await expect(page.locator('#remaining-text')).toHaveValue(name + ' (' + left + ')');
      await page.locator('[data-sheet-estimate]').click();
      const row = page.locator('#trip-estimator[data-enhanced] [data-trip-row]');
      await expect(row.locator('[data-source-qty]')).toContainText(amount);
      await row.locator('[data-metric-price]').click();
      await row.locator('[data-price]').fill('24');
      await expect(row.locator('[data-line-total]')).toHaveText(currency + ' ' + total);
      await page.locator('[data-return-review]').click();
      await expect(page.locator('[data-return-lines] li')).toContainText(amount);
      await page.locator('[data-return-save]').click();
      await expect(page).toHaveURL(url => url.pathname === list);
      await page.getByRole('banner').locator('a[hreflang]').click();
      await expect(page.locator('#worksheet > table tbody input[type=text]').nth(1)).toHaveValue(amount);
      await expect(page.locator('[data-saved-pricing]')).toContainText(currency + ' 24.00 / ' + rate);
      await page.locator('[data-list-view=store]').click();
      await expect(page.locator('#store-mode li')).toContainText(left);
    });
  }
}
