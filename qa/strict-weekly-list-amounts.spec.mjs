import {expect, test} from '@playwright/test';

test.use({viewport:{width:390, height:844}, isMobile:true, hasTouch:true});

test('eight servings of enfrijoladas keep 1200 g measurable for pickup and pricing by kilo', async ({page}) => {
  await page.goto('/es/plan-de-comidas/#ingredient-dinners');
  await page.locator('#wm-match-servings').selectOption('8');
  const dish = page.locator('[data-match-id=enfrijoladas]');
  const beans = 'Frijoles cocidos y escurridos';
  await expect(dish.locator('li').filter({hasText:beans})).toContainText('1,200 g');
  await dish.locator('[data-shop-match]').click();
  const row = page.locator('#worksheet tbody tr').filter({has:page.getByText(beans, {exact:true})});
  await expect(row.getByRole('textbox').nth(1)).toHaveValue('1200 g');
  await page.locator('[data-list-view=store]').click();
  const item = page.locator('#store-mode li').filter({hasText:beans});
  await item.locator('[data-partial-for]').click();
  await item.getByRole('spinbutton').fill('450');
  await item.locator('[type=submit]').click();
  await expect(item).toContainText('750 g');
  await page.locator('[data-sheet-estimate]').click();
  const estimate = page.locator('[data-trip-row]').filter({has:page.locator('[data-source-qty]', {hasText:'1200 g'})});
  await estimate.getByRole('button', {name:'Usar precio por kilo'}).click();
  await expect(estimate.locator('[data-qty]')).toHaveValue('1.2');
  await estimate.locator('[data-price]').fill('24.50');
  await expect(estimate.locator('[data-line-total]')).toHaveText('MXN 29.40');
  await page.locator('[data-return-review]').click();
  await page.locator('[data-return-save]').click();
  await expect(row.getByRole('textbox').nth(1)).toHaveValue('1200 g');
  await page.locator('[data-list-view=store]').click();
  await expect(item).toContainText('750 g');
});

for (const locale of ['en-US', 'es-MX']) {
  const es = locale === 'es-MX';
  test(locale + ' weekly export separates grouped display from loose and packaged list amounts', async ({page}) => {
    await page.goto(es ? '/es/plan-de-comidas/' : '/meal-planner/');
    await page.locator('[data-open-week=personal]').click();
    const form = page.locator('[data-extra-form]');
    const rice = es ? 'Arroz' : 'Rice';
    const milk = es ? 'Leche' : 'Milk';
    for (const [name, amount, unit] of [[rice,'1250.5','g'], [milk,'2200','ml']]) {
      await page.locator('.wm-extra summary').click();
      await form.locator('[name=ingredient]').fill(name);
      await form.locator('[name=amount]').fill(amount);
      await form.locator('[name=unit]').selectOption(unit);
      await form.locator('[type=submit]').click();
    }
    await expect(page.locator('[data-buy="1250.5"]')).toHaveText('1,250.5 g');
    const dairy = page.locator('[data-grocery]').filter({hasText:milk});
    await dairy.locator('summary').click();
    await dairy.locator('[name=sale]').selectOption('pack');
    await dairy.locator('[name=basis]').fill('1000');
    await dairy.locator('[type=submit]').click();
    await expect(dairy.locator('summary')).toContainText('3 × 1,000 mL');
    await page.locator('[data-weekly-shop]').click();
    const rows = page.locator('#worksheet tbody tr');
    const line = name => rows.filter({has:page.getByText(name, {exact:true})});
    await expect(line(rice).getByRole('textbox').nth(1)).toHaveValue('1250.5 g');
    await expect(line(milk).getByRole('textbox').nth(1)).toHaveValue('3 × 1000 mL');
    await expect(line(rice).locator('[data-saved-pricing]')).toContainText('/ 1,000 g');
    await expect(line(milk).locator('[data-saved-pricing]')).toContainText('/ 1,000 mL');
    await page.locator('[data-list-view=store]').click();
    await expect(page.locator('#store-mode [data-partial-for]')).toHaveCount(2);
    // Recreate a saved weekly row from before the export fix with its own
    // estimator price. Refreshing the week must keep the shopper's quote.
    const code = es ? 'MXN' : 'USD';
    await page.evaluate(({rice, code}) => {
      const key = 'roominthecart:worksheet:v1:list';
      const sheet = JSON.parse(localStorage.getItem(key));
      const row = sheet.rows.find(item => item.values[0] === rice);
      row.values[1] = row.recipeSource.quantity = row.pricing.quantity = '1,250.5 g';
      row.pricing.prices[code] = '26.40';
      localStorage.setItem(key, JSON.stringify(sheet));
    }, {rice, code});
    await page.goto(es ? '/es/plan-de-comidas/' : '/meal-planner/');
    await page.locator('[data-weekly-shop]').click();
    await expect(line(rice).getByRole('textbox').nth(1)).toHaveValue('1250.5 g');
    await expect(line(rice).locator('[data-saved-pricing]')).toContainText(code + ' 26.40 / 1,000 g');
    await page.locator('[data-sheet-estimate]').click();
    const price = page.locator('[data-trip-row]').filter({has:page.locator('[data-source-qty]', {hasText:'1250.5 g'})});
    await expect(price.locator('[data-qty]')).toHaveValue('1.2505');
    await expect(price.locator('[data-line-total]')).toHaveText(code + ' 33.01');
  });
}
