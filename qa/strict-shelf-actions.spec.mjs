import {expect, test} from '@playwright/test';

const locales = [
  { pantry: '/pantry-inventory/', meals: '/meal-planner/', restock: '/tools/pantry-restock-checklist/', list: '/grocery-list/' },
  { pantry: '/es/inventario-de-despensa/', meals: '/es/plan-de-comidas/', restock: '/es/herramientas/que-falta-en-la-despensa/', list: '/es/lista-del-super/' },
];

for (const m of locales) {
  test('a counted pantry food opens dinner ideas before the shopper leaves the worksheet in ' + m.pantry, async ({page}) => {
    await page.setViewportSize({width: 360, height: 640});
    await page.goto(m.pantry + '#worksheet');
    const link = page.locator('[data-counted-dinner]');
    await expect(link).toBeHidden();
    const row = page.locator('#worksheet tbody tr').first();
    await row.getByRole('textbox').nth(1).fill('8');
    await expect(link).toBeHidden();
    await row.locator('[data-preparation=tortilla] select').selectOption(m.pantry.startsWith('/es/') ? 'corn' : 'flour');
    await expect(link).toBeVisible();
    expect(await link.evaluate(el => Boolean(el.compareDocumentPosition(document.querySelector('#worksheet table')) & Node.DOCUMENT_POSITION_FOLLOWING))).toBe(true);
    await link.click();
    await expect(page).toHaveURL(url => url.pathname === m.meals && url.searchParams.get('from') === 'pantry');
    await expect(page.locator('[data-finder-source]')).toContainText(/6|8/);
  });

  test('restock puts editable shelf counts and the shopping action within reach in ' + m.restock, async ({page}) => {
    await page.setViewportSize({width: 360, height: 640});
    await page.goto(m.restock);
    const card = page.locator('[data-restock-row]').first();
    await card.locator('[name=minimum]').fill('6');
    const buy = card.locator('a[href="#restock-results"]');
    await expect(buy).toContainText('3');
    await buy.focus();
    await buy.press('Enter');
    const summary = page.locator('#restock-results');
    await expect(summary).toBeFocused();
    const details = summary.locator('[data-restock-breakdown]');
    await expect(summary.locator('dl').first()).toBeHidden();
    await expect(summary.locator('[data-restock-add]')).toBeInViewport({ratio:1});
    await details.click();
    await expect(details).toHaveAttribute('aria-expanded', 'true');
    await expect(summary.locator('[data-amount=minimum]').first()).toHaveText('6');
    await details.click();
    await page.emulateMedia({media:'print'});
    await expect(summary.locator('dl').first()).toBeVisible();
    await page.emulateMedia({media:'screen'});
    await summary.locator('[data-restock-add]').click();
    await expect(page).toHaveURL(url => url.pathname === m.list);
    await expect(page.locator('#worksheet tbody tr input').filter({visible:true}).first()).toBeVisible();
  });
}
