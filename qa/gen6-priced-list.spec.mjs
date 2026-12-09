import {expect, test} from '@playwright/test';

for (const [code,week,list,trip] of [
  ['USD','/meal-planner/','/grocery-list/','/tools/grocery-cost-estimator/'],
  ['MXN','/es/plan-de-comidas/','/es/lista-del-super/','/es/herramientas/calcular-gasto-del-super/'],
]) {
  test('personal weekly pack price survives editing, currency changes and a reviewed return in ' + code, async ({page}) => {
    await page.goto(week);
    await page.locator('[data-open-week="personal"]').click();
    async function extra(name, amount, unit) {
      const form = page.locator('[data-extra-form]');
      await page.locator('.wm-extra summary').click();
      await form.locator('[name=ingredient]').fill(name);
      await form.locator('[name=amount]').fill(amount);
      await form.locator('[name=unit]').selectOption(unit);
      await form.locator('[type=submit]').click();
    }
    await extra('Pasta', '20', 'oz');
    const grocery = page.locator('[data-grocery]').filter({hasText:'Pasta'}).first();
    await grocery.locator('summary').click();
    await grocery.locator('[name=sale]').selectOption('pack');
    await grocery.locator('[name=basis]').fill('12');
    await grocery.locator('[name=price]').fill('3.25');
    await grocery.locator('[type=submit]').click();
    await extra('Herbs', '1', 'bunch');
    await page.locator('[data-weekly-shop]').click();
    await expect(page).toHaveURL(url => url.pathname === list);
    await expect(page.locator('[data-saved-pricing]').filter({hasText:code})).toContainText('3.25 / 12 oz');
    await page.locator('[data-sheet-estimate]').click();
    await expect(page).toHaveURL(url => url.pathname === trip);
    const pasta = page.locator('[data-trip-row]').filter({has:page.locator('[data-remove][aria-label$="Pasta"]')});
    await expect(pasta.locator('[data-qty]')).toHaveValue('2');
    await expect(pasta.locator('[data-price]')).toHaveValue('3.25');
    await expect(pasta.locator('[data-price-label]')).toContainText('12 oz');
    await expect(page.locator('[data-subtotal]')).toContainText('6.50');
    await expect(page.locator('[data-missing]')).toContainText('Herbs');
    await page.locator('#trip-currency').selectOption(code === 'USD' ? 'MXN' : 'USD');
    await expect(pasta.locator('[data-price]')).toHaveValue('');
    await page.locator('#trip-currency').selectOption(code);
    await pasta.locator('[data-price]').fill('4.10');
    await page.locator('[data-return-review]').click();
    await expect(page.locator('[data-return-lines]')).toContainText('4.10 / 12 oz');
    await page.locator('[data-return-cancel]').click();
    await page.locator('[data-return-review]').click();
    await page.locator('[data-return-save]').click();
    await expect(page).toHaveURL(url => url.pathname === list);
    await expect(page.locator('[data-saved-pricing]').filter({hasText:code})).toContainText('4.10 / 12 oz');
    await page.locator('[data-sheet-estimate]').click();
    await expect(page).toHaveURL(url => url.pathname === trip);
    await expect(page.locator('[data-trip-row]')).toHaveCount(2);
    await expect(page.locator('[data-subtotal]')).toContainText('8.20');
    await page.reload();
    await expect(page.locator('[data-trip-row]')).toHaveCount(2);
    await expect(page.locator('[data-subtotal]')).toContainText('8.20');
  });
}

test('edited sample limes stay out of a checklist estimate until explicitly counted separately', async ({page}) => {
  await page.goto('/tools/grocery-cost-estimator/');
  const lime = page.locator('[data-trip-row]').last();
  await lime.locator('[data-price]').fill('0.80');
  await lime.locator('[data-qty]').fill('3');
  await page.goto('/grocery-list/');
  await page.locator('#worksheet tbody tr').first().locator('[type=checkbox]').check();
  await page.locator('[data-sheet-estimate]').click();
  await expect(page.locator('[data-subtotal]')).toContainText('0.00');
  await expect(page.locator('[data-row-review]:visible')).toHaveCount(1);
  await page.locator('[data-include-separate]:visible').click();
  await expect(page.locator('[data-subtotal]')).toContainText('2.40');
});

test('untouched weekly sample prices do not enter a personal estimate', async ({page}) => {
  await page.goto('/meal-planner/');
  await page.locator('[data-weekly-shop]').click();
  await page.locator('[data-sheet-estimate]').click();
  await expect(page.locator('[data-subtotal]')).toContainText('0.00');
  await expect(page.locator('[data-trip-row]').first().locator('[data-qty]')).not.toHaveValue('');
});

for (const [code, trip, list] of [
  ['USD','/tools/grocery-cost-estimator/','/grocery-list/'],
  ['MXN','/es/herramientas/calcular-gasto-del-super/','/es/lista-del-super/'],
]) {
  test('a direct estimate return preserves independent worksheet edits in ' + code, async ({page}) => {
    await page.goto(trip);
    const tea = page.locator('[data-trip-row]').first();
    await tea.locator('[data-item]').fill('Tea');
    await tea.locator('[data-qty]').fill('2');
    await tea.locator('[data-price]').fill('3.17');
    await page.locator('[data-return-review]').click();
    await page.locator('[data-return-save]').click();
    const fields = page.locator('#worksheet > table tbody tr').first().locator('input[type=text]');
    await expect(fields.nth(0)).toHaveValue('Tea');
    await expect(fields.nth(1)).toHaveValue('2');
    // Switching from individually priced units to boxes invalidates the old quote.
    const confirmation = page.waitForEvent('dialog');
    await fields.nth(1).fill('7 boxes');
    const finish = fields.nth(1).blur();
    const dialog = await confirmation;
    expect(dialog.message()).toContain(code === 'USD' ? 'price' : 'precio');
    await dialog.accept();
    await finish;
    await fields.nth(0).fill('Green tea');
    await page.reload();
    await page.goto(trip);
    await page.locator('[data-return-review]').click();
    await expect(page.locator('[data-return-skipped]')).toContainText('Green tea · 7 boxes');
    await expect(page.locator('[data-return-save]')).toBeDisabled();
    await page.goto(list);
    await expect(fields.nth(0)).toHaveValue('Green tea');
    await expect(fields.nth(1)).toHaveValue('7 boxes');
  });
}
