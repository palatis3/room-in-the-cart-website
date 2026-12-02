import { expect, test } from '@playwright/test';

const locales = [
  {name: 'English', grocery: '/grocery-list/', pantry: '/pantry-inventory/', trip: '/tools/grocery-cost-estimator/', code: 'USD'},
  {name: 'Mexican Spanish', grocery: '/es/lista-del-super/', pantry: '/es/inventario-de-despensa/', trip: '/es/herramientas/calcular-gasto-del-super/', code: 'MXN'},
];
const switchLanguage = page => page.locator('header a[hreflang]:visible').click();

for (const locale of locales) {
  test('keeps trip rows, both currency budgets and concise announcements in ' + locale.name, async ({page}) => {
    await page.goto(locale.trip);
    const tool = page.locator('#trip-estimator');
    const rows = tool.locator('[data-trip-row]');
    const currency = tool.locator('#trip-currency');
    const limit = tool.locator('#trip-limit');
    const otherCode = locale.code === 'USD' ? 'MXN' : 'USD';
    await rows.first().locator('[data-item]').fill('Pears');
    await rows.first().locator('[data-qty]').fill('1.25');
    await rows.first().locator('[data-price]').fill('2.50');
    await limit.fill('7.16');
    const originalSubtotal = await tool.locator('[data-subtotal]').innerText();
    await expect(tool.getByRole('status')).toContainText(originalSubtotal);
    await page.evaluate(() => {
      window.summaryMutations = 0;
      new MutationObserver(records => { window.summaryMutations += records.length; })
        .observe(document.querySelector('[data-trip-status]'), {childList: true, characterData: true, subtree: true});
    });
    await rows.first().locator('[data-item]').fill('');
    await rows.first().locator('[data-item]').pressSequentially('Blue pears');
    // Wait longer than the live region's short announcement debounce.
    await page.waitForTimeout(430);
    expect(await page.evaluate(() => window.summaryMutations)).toBe(0);

    await currency.selectOption(otherCode);
    await expect(rows.first().locator('[data-price]')).toHaveValue('');
    await rows.first().locator('[data-price]').fill('30');
    await limit.fill('100');
    await rows.nth(1).locator('[data-remove]').click();
    await switchLanguage(page);
    await expect(currency).toHaveValue(otherCode);
    await expect(rows.first().locator('[data-price]')).toHaveValue('30');
    await expect(limit).toHaveValue('100');
    await expect(rows).toHaveCount(2);
    await currency.selectOption(locale.code);
    await expect(limit).toHaveValue('7.16');
    await expect(rows.first().locator('[data-price]')).toHaveValue('2.50');
    await expect(rows.last().locator('[data-price]')).toHaveValue('');
    await switchLanguage(page);
    await page.reload();
    await expect(rows.first().locator('[data-item]')).toHaveValue('Blue pears');
    await expect(rows.first().locator('[data-qty]')).toHaveValue('1.25');
    await expect(tool.locator('[data-subtotal]')).toContainText('3.13');
    await currency.selectOption(otherCode);
    await expect(tool.locator('[data-subtotal]')).toContainText('37.50');
    await rows.first().locator('[data-qty]').fill('-1');
    await expect(rows.first().locator('[data-qty]')).toHaveAttribute('aria-invalid','true');
    await rows.first().locator('[data-qty]').fill('1.25');
    await expect(rows.first().locator('[data-qty]')).not.toHaveAttribute('aria-invalid','true');
    await expect(tool.getByRole('status')).toContainText('37.50');
  });

  test('restores worksheet fields and imports unchecked groceries for review in ' + locale.name, async ({page}) => {
    await page.goto(locale.grocery);
    const sheet = page.locator('#worksheet');
    const lines = sheet.locator('tbody tr');
    await lines.first().getByRole('checkbox').check();
    const checkedName = await lines.first().locator('input[type=text]').first().inputValue();
    await sheet.locator('[data-add-line]').click();
    await lines.last().locator('input[type=text]').nth(0).fill('Long grain rice');
    await lines.last().locator('input[type=text]').nth(1).fill('a half bag');
    await page.reload();
    await switchLanguage(page);
    await expect(lines).toHaveCount(10);
    await expect(lines.first().getByRole('checkbox')).toBeChecked();
    await expect(lines.last().locator('input[type=text]').nth(1)).toHaveValue('a half bag');
    await switchLanguage(page);
    await sheet.locator('[data-sheet-estimate]').click();
    const items = page.locator('[data-trip-row]');
    await expect(items).toHaveCount(8);
    expect(await items.locator('[data-item]').evaluateAll(fields => fields.map(f => f.value))).not.toContain(checkedName);
    const rice = items.last();
    await expect(rice.locator('[data-item]')).toHaveValue('Long grain rice');
    await expect(rice.locator('[data-qty]')).toHaveValue('');
    await expect(rice.locator('[data-source-qty]')).toContainText('a half bag');
    await expect(rice.locator('[data-qty]')).toHaveAccessibleDescription(/a half bag/);
    expect(page.url()).not.toContain('rice');
    expect(new URL(page.url()).search).toBe('');
    await rice.locator('[data-qty]').fill('0.5');
    await rice.locator('[data-price]').fill('3.20');
    await page.goto(locale.grocery);
    await page.locator('main .fg-related-link[href*="from=checklist"]').click();
    await expect(items).toHaveCount(8);
    await expect(items.last().locator('[data-qty]')).toHaveValue('0.5');
    await expect(items.last().locator('[data-price]')).toHaveValue('3.20');
    await expect(page.locator('[data-subtotal]')).toContainText('1.60');
    await page.goto(locale.pantry);
    await sheet.locator('[data-add-line]').click();
    await lines.last().locator('input[type=text]').nth(0).fill('Reserved rice');
    await lines.last().locator('input[type=text]').nth(3).fill('1 bowl');
    await switchLanguage(page);
    await page.reload();
    await expect(lines).toHaveCount(7);
    await expect(lines.last().locator('input[type=text]').nth(3)).toHaveValue('1 bowl');
    page.once('dialog', d => d.dismiss());
    await sheet.locator('[data-reset-sheet]').click();
    await expect(lines).toHaveCount(7);
    page.once('dialog', d => d.accept());
    await sheet.locator('[data-reset-sheet]').click();
    await expect(lines).toHaveCount(6);
  });
}

test('applies only the two dinner quantities, preserves personal rows and prints a long checklist', async ({page}) => {
  await page.goto('/grocery-list/');
  const sheet = page.locator('#worksheet');
  const rows = sheet.locator('tbody tr');
  await rows.nth(5).locator('input[type=text]').first().fill('My tortillas');
  await rows.nth(5).locator('input[type=text]').nth(1).fill('3 packs');
  await page.goto('/grocery-list/?tortillas=4#worksheet');
  await expect(rows).toHaveCount(10);
  await expect(rows.last().locator('input[type=text]').nth(1)).toHaveValue('4');
  await expect(rows.nth(5).locator('input[type=text]').nth(1)).toHaveValue('3 packs');
  expect(new URL(page.url()).search).toBe('');
  await rows.last().getByRole('checkbox').check();
  await page.goto('/grocery-list/?tortillas=4#worksheet');
  await page.reload();
  await expect(rows.last().getByRole('checkbox')).toBeChecked();
  await page.goto('/es/lista-del-super/?tortillas=2#worksheet');
  await expect(rows).toHaveCount(10);
  await expect(rows.last().locator('input[type=text]').nth(1)).toHaveValue('2');
  await page.goto('/grocery-list/?tortillas=200#worksheet');
  await expect(rows.last().locator('input[type=text]').nth(1)).toHaveValue('2');
  for (let i = 11; i <= 30; i++) {
    await sheet.locator('[data-add-line]').click();
    await rows.last().locator('input[type=text]').first().fill('Whole grain oats, row ' + i);
  }
  await rows.last().getByRole('checkbox').check();
  await page.emulateMedia({media:'print'});
  await expect(rows.last().locator('.fg-print-value').first()).toHaveText('Whole grain oats, row 30');
  await expect(rows.last().getByRole('checkbox')).toBeChecked();
  await expect(sheet.locator('thead')).toHaveCSS('display','table-header-group');
  const pdf = await page.pdf({format:'Letter', printBackground:true});
  expect(pdf.toString('latin1').match(/\/Type \/Page\b/g)?.length).toBeGreaterThan(1);
});
