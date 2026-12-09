import {expect, test} from '@playwright/test';

const markets = [
  {lang:'en-US', planner:'/meal-planner/', list:'/grocery-list/', food:'Cheddar', stock:'cheddar', amount:'3', personal:'My tea', prefix:'See ', suffix:' in my list'},
  {lang:'es-MX', planner:'/es/plan-de-comidas/', list:'/es/lista-del-super/', food:'Frijoles cocidos y escurridos', stock:'frijol', amount:'300', personal:'Mi té', prefix:'Ver ', suffix:' en mi lista'},
];
const receipt = page => page.locator('[data-import-receipt]');
const jump = page => receipt(page).getByRole('link');
const tableRows = page => page.locator('#worksheet > table > tbody > tr');
const nameField = row => row.locator('input[type=text]').first();

async function personalList(page, m) {
  await page.goto(m.list + '#worksheet');
  await page.locator('[data-blank-sheet]').click();
  await nameField(tableRows(page).first()).fill(m.personal);
}

async function shopDinner(page,m) {
  await page.goto(m.planner + '#ingredient-dinners');
  await page.locator('[data-shop-match]').first().click();
  await expect(page).toHaveURL(url => url.pathname === m.list);
}

async function jumpWithKeyboard(page, target) {
  await jump(page).focus();
  await jump(page).press('Enter');
  await expect(target).toBeFocused();
  await expect(target).toBeInViewport();
}

for (const m of markets) {
  test('dinner arrival leads past existing groceries to the same row in each view in ' + m.lang, async ({page}) => {
    await personalList(page,m);
    await shopDinner(page,m);
    await expect(jump(page)).toHaveAccessibleName(m.prefix + m.food + m.suffix);
    const first = nameField(tableRows(page).first());
    await expect(first).toHaveValue(m.personal);
    const field = nameField(page.locator('tr[data-recipe-key]'));
    await expect(field).toHaveValue(m.food);
    expect(await receipt(page).evaluate(host => host.previousElementSibling.contains(document.querySelector('#worksheet-title'))
      && ['[data-reset-sheet]', '[data-list-views]', '.fg-list-print-controls'].every(selector =>
        Boolean(host.compareDocumentPosition(document.querySelector(selector)) & Node.DOCUMENT_POSITION_FOLLOWING)))).toBe(true);
    await jumpWithKeyboard(page,field);
    const id = await page.locator('tr[data-recipe-key]').getAttribute('data-id');
    await page.locator('[data-list-view=store]').click();
    const box = page.locator('[data-store-id=' + JSON.stringify(id) + ']');
    await expect(box).toHaveAttribute('data-store-id', id);
    await jumpWithKeyboard(page,box);
    await page.locator('[data-list-view=edit]').click();
    const have = page.locator('tr[data-recipe-key] input[type=checkbox]');
    await have.check();
    await page.locator('[data-list-view=store]').click();
    await expect(jump(page)).toHaveCount(0);
    await page.locator('[data-list-view=edit]').click();
    await jumpWithKeyboard(page,field);
    await have.uncheck();
    await shopDinner(page,m);
    await expect(receipt(page)).toContainText(/No changes|Sin cambios/);
    await expect(jump(page)).toHaveCount(0);
    await expect(receipt(page).locator('[data-undo-import]')).toBeVisible();
  });

  test('removing a covered dinner shortage provides no row shortcut in ' + m.lang, async ({page}) => {
    await personalList(page,m);
    await shopDinner(page,m);
    await page.goto(m.planner + '#ingredient-dinners');
    await page.locator('[data-add-food]').click();
    await page.locator('.wm-food').last().locator('select').selectOption(m.stock);
    await page.locator('.wm-food').last().locator('input').fill(m.amount);
    await page.locator('[data-shop-match]').first().click();
    await expect(receipt(page)).toContainText(/1 item removed|1 producto eliminado/);
    await expect(jump(page)).toHaveCount(0);
    await expect(nameField(tableRows(page).first())).toHaveValue(m.personal);
  });

  test('a multiple-grocery receipt skips a row marked Have it in Store view in ' + m.lang, async ({page}) => {
    await personalList(page,m);
    await page.goto(m.planner);
    await page.locator('[data-weekly-shop]').click();
    await expect(receipt(page)).toBeVisible();
    const imports = page.locator('tr[data-recipe-key]');
    const firstName = await nameField(imports.nth(0)).inputValue();
    const nextName = await nameField(imports.nth(1)).inputValue();
    await expect(jump(page)).toHaveAccessibleName(m.prefix + firstName + m.suffix);
    await imports.nth(0).locator('input[type=checkbox]').check();
    const nextId = await imports.nth(1).getAttribute('data-id');
    await page.locator('[data-list-view=store]').click();
    await expect(jump(page)).toHaveAccessibleName(m.prefix + nextName + m.suffix);
    await jumpWithKeyboard(page,page.locator('[data-store-id=' + JSON.stringify(nextId) + ']'));
  });

  test('price-only return links to the repriced dinner after an unrelated grocery in ' + m.lang, async ({page}) => {
    await personalList(page,m);
    await shopDinner(page,m);
    await page.locator('[data-sheet-estimate]').click();
    const entries = page.locator('[data-trip-row]');
    await expect(entries.nth(0).locator('[data-item]')).toHaveValue(m.personal);
    const dinner = entries.nth(1);
    await expect(dinner.locator('[data-item]')).toHaveValue(m.food);
    await dinner.locator('[data-qty]').fill('1');
    await dinner.locator('[data-price]').fill('3.99');
    await page.locator('[data-return-review]').click();
    await page.locator('[data-return-save]').click();
    await expect(receipt(page)).toContainText(/1 item updated|1 producto actualizado/);
    await expect(jump(page)).toHaveAccessibleName(m.prefix + m.food + m.suffix);
    await jumpWithKeyboard(page, nameField(page.locator('tr[data-recipe-key]')));
    await expect(page.locator('tr[data-recipe-key] [data-saved-pricing]')).toContainText('3.99');
    // Existing saved price-return receipts predate the explicit destination IDs.
    await page.evaluate(() => {
      const key = 'roominthecart:worksheet:v1:list';
      const saved = JSON.parse(localStorage.getItem(key));
      delete saved.importReceipt.affectedIds;
      localStorage.setItem(key,JSON.stringify(saved));
    });
    await page.reload();
    await expect(jump(page)).toHaveAccessibleName(m.prefix + m.food + m.suffix);
    await jumpWithKeyboard(page, nameField(page.locator('tr[data-recipe-key]')));
    await expect(nameField(tableRows(page).first())).toHaveValue(m.personal);
  });
}
