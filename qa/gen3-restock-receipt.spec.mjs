import { expect, test } from '@playwright/test';

const markets = [
  { locale:'en-US', restock:'/tools/pantry-restock-checklist/', list:'/grocery-list/',
    receipt:'/receipt-to-pantry/', pickup:'/grocery-pickup-shortages/',
    food:'/iphone/food-inventory/', shopping:'/iphone/grocery-shopping/', cans:'cans' },
  { locale:'es-MX', restock:'/es/herramientas/que-falta-en-la-despensa/', list:'/es/lista-del-super/',
    receipt:'/es/del-ticket-a-la-despensa/', pickup:'/es/compra-del-super-incompleta/',
    food:'/es/iphone/inventario-de-alimentos/', shopping:'/es/iphone/compras-del-super/', cans:'latas' },
];

test.use({viewport:{width:360, height:780}});

for (const market of markets) {
  test('receiving a personal order never sends untouched examples in ' + market.locale, async ({page}) => {
    const es = market.locale === 'es-MX';
    const coffee = es ? 'Bolsas de café' : 'Coffee bags';
    await page.goto(market.restock);
    const add = page.locator('[data-restock-add]');
    await expect(add).toContainText(es ? 'ejemplos' : 'example');
    await page.locator('#restock-1-food').fill(coffee);
    await page.locator('[data-restock-receive]').first().click();
    await page.reload();
    const results = page.locator('[data-restock-result]');
    await expect(results.first().locator('[data-result-buy]')).toHaveText('1');
    await expect(results.last().locator('[data-restock-use]')).toBeVisible();
    await expect(page.locator('[data-restock-row] legend').last()).toContainText(es ? 'Ejemplo' : 'Example');
    await page.emulateMedia({media:'print'});
    await expect(results.filter({visible:true})).toHaveCount(1);
    await page.emulateMedia({media:'screen'});
    await add.click();
    const groceries = page.locator('#worksheet tbody tr');
    await expect(groceries).toHaveCount(1);
    await expect(groceries.locator('input[type=text]').first()).toHaveValue(coffee);
  });

  test('shelf shortages update their own rows and keep shopper edits in ' + market.locale, async ({page}) => {
    const worksheet = page.locator('#worksheet');
    await page.goto(market.list);
    await worksheet.locator('[data-add-line]').click();
    const personal = worksheet.locator('tbody tr').last().locator('input[type=text]').first();
    await personal.fill('Nopales');
    async function send(minimum, review = false) {
      await page.goto(market.restock);
      if (minimum) await page.locator('#restock-1-minimum').fill(minimum);
      if (review === 'separate') await page.locator('[data-restock-use]').last().click();
      await page.locator('[data-restock-add]').click();
      if (review) {
        if (review === 'separate') {
          const boxes = page.getByRole('dialog').getByRole('checkbox');
          for (const box of await boxes.all()) await box.check();
        }
        await page.locator('[data-confirm-import]').click();
      }
      await expect(page).toHaveURL(url => url.pathname === market.list && url.hash === '#worksheet');
    }
    await send('6','separate');
    const sourceRows = worksheet.locator('tbody tr[data-recipe-key^="restock:"]');
    const beans = sourceRows.first().locator('input[type=text]');
    const incomingName = await beans.nth(0).inputValue();
    await expect(sourceRows).toHaveCount(2);
    await expect(beans.nth(1)).toHaveValue('3');
    await send('7');
    await expect(sourceRows).toHaveCount(2);
    await expect(beans.nth(1)).toHaveValue('4');
    await beans.nth(1).fill('7');
    await send('8', true);
    await expect(beans.nth(0)).toHaveValue(incomingName);
    await expect(beans.nth(1)).toHaveValue('7');
    await expect(page.locator('[data-sheet-status]')).toContainText(incomingName + ' · 5');
    await send(undefined, true);
    await expect(sourceRows).toHaveCount(2);
    expect(await worksheet.locator('tbody input[type=text]').evaluateAll(nodes => nodes.some(n => n.value === 'Nopales'))).toBe(true);
    await worksheet.locator('[data-list-view="store"]').click();
    await expect(worksheet.locator('[data-store-groups]')).toContainText(market.locale === 'es-MX' ? 'De tu cuenta de la despensa' : 'From your pantry count');
  });

  test('invalid counts stay editable, and covered shortages disappear on resend in ' + market.locale, async ({page}) => {
    await page.goto(market.restock);
    await page.locator('#restock-1-held').fill('10');
    await page.locator('[data-restock-add]').click();
    await expect(page.locator('#restock-1-held')).toBeFocused();
    await expect(page.locator('[data-restock-feedback]')).toContainText(/\S/);
    await page.locator('#restock-1-held').fill('1');
    await page.locator('[data-restock-use]').last().click();
    await page.locator('[data-restock-add]').click();
    await expect(page.locator('#worksheet tbody tr')).toHaveCount(2);
    await page.goto(market.restock);
    await page.locator('#restock-1-incoming').fill('4');
    await page.locator('[data-restock-add]').click();
    await expect(page.locator('#worksheet tbody tr')).toHaveCount(1);
    await expect(page.locator('#worksheet tbody tr input[type=text]').first()).toHaveValue(/Milk|Leche/);
  });

  test('receipt sorting, missing delivery and dinner counts in ' + market.locale, async ({page, hasTouch}) => {
    async function activate(control) {
      await control.scrollIntoViewIfNeeded();
      await expect(control).toBeInViewport();
      if (hasTouch) await control.tap();
      else await control.click();
    }
    await page.goto(market.receipt);
    await page.locator('#receipt-cans').selectOption('2');
    await expect(page.locator('[data-receipt-stored]')).toHaveText('2 ' + market.cans);
    await expect(page.locator('#example tbody tr').first().locator('th')).toContainText('2');
    const missing = page.locator('#receipt-missing-delivery');
    await activate(missing.locator('summary'));
    await expect(missing).toHaveAttribute('open', '');
    await activate(missing.locator('a'));
    await expect(page).toHaveURL(url => url.pathname === market.pickup && url.hash === '#meal-count');
    // A URL can change before WebKit has placed the linked section. Check
    // where the shopper lands and what will be added before moving to the link.
    await page.waitForLoadState('load');
    await page.evaluate(async () => {
      await document.fonts.ready;
      await new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve)));
    });
    await expect(page.locator('#meal-count .pickup-shortage strong')).toBeInViewport();
    const addWraps = page.locator('[data-pickup-handoff]');
    await expect(addWraps).toHaveAttribute('href', /\?pickup=wraps#worksheet$/);
    await activate(addWraps);
    await expect(page.locator('#worksheet tbody tr')).toHaveCount(1);
    await page.goto(market.pickup);
    await activate(page.locator('.ks-actions a[href="#meal-count"]'));
    await expect(page.locator('#meal-count .pickup-shortage strong')).toBeInViewport();
    await activate(addWraps);
    await expect(page.locator('#worksheet tbody tr')).toHaveCount(1);
    await expect(page.locator('#worksheet tbody tr input[type=text]').nth(1)).toHaveValue('6');
    await page.goto(market.food);
    // Take the guide shortcut before using the example. An automatic scroll
    // over several screens can send WebKit mouse-down to the preceding panel.
    const use = page.locator('[data-food-use]');
    await activate(page.locator('.ks-actions a[href="#talk-or-type"]'));
    await expect(page).toHaveURL(url => url.hash === '#talk-or-type');
    await expect(use).toBeInViewport({ratio:1});
    await expect(page.locator('[data-food-free]')).toHaveText('6');
    await activate(use);
    await expect(page.locator('[data-food-free]')).toHaveText('4');
    await expect(page.locator('[data-food-total]')).toHaveText('6');
    await expect(page.locator('[data-food-message]')).toContainText(market.locale === 'es-MX' ? 'cuatro' : 'Four');
    await use.press('Enter');
    await expect(page.locator('[data-food-free]')).toHaveText('6');
    await expect(page.locator('[data-food-total]')).toHaveText('8');
    await page.goto(market.shopping);
    const cans = page.locator('#shopping-cans');
    const instruction = page.locator('[data-shop-instruction]');
    const answers = market.locale === 'es-MX'
      ? ['Las tres latas quedan pendientes', 'Quedan dos pendientes', 'Queda una pendiente', 'Ya llevas las tres latas']
      : ['All three cans stay on the list', 'Two cans stay on the list', 'One can stays on the list', 'You have all three cans'];
    for (const count of [1, 0, 3, 2]) {
      await cans.selectOption(String(count));
      await expect(page.locator('[data-shop-short]')).toHaveText(String(3 - count));
      const shoppingExamples = page.getByRole('navigation', { name: market.locale === 'es-MX' ? 'Ejemplos de compra' : 'Shopping examples' });
      await activate(shoppingExamples.locator('a[href="#aisle-title"]'));
      await expect(instruction).toContainText(answers[count]);
      await expect(instruction).toBeInViewport();
    }
  });
}

for (const m of markets) {
  const es = m.locale === 'es-MX';
  test('a size in the restock name asks for review and never merges blindly · ' + m.locale, async ({page}) => {
    await page.setViewportSize({width:360,height:740});
    const food = es ? 'Arroz' : 'Rice';
    const packed = food + (es ? ' (bolsas de 500 g)' : ' (500 g bags)');
    const quantity = es ? '3 bolsas de 500 g' : '3 bags of 500 g';
    await page.goto(m.list + '#worksheet');
    await page.locator('#fg-grocery-name').fill(food);
    await page.locator('#fg-grocery-name').press('Enter');
    const rows = page.locator('#worksheet > table tbody tr');
    await rows.first().getByRole('textbox').nth(1).fill(quantity);
    await page.goto(m.restock);
    await page.locator('#restock-1-food').fill(packed);
    await page.locator('#restock-1-minimum').fill('5');
    const send = page.locator('[data-restock-add]');
    await send.click();
    const review = page.locator('[data-import-review]');
    const proposal = review.getByRole('checkbox');
    await expect(review).toBeVisible();
    await expect(review).toContainText(quantity);
    await expect(proposal).toHaveAccessibleDescription(/pack size|tamaño del paquete/);
    await expect(proposal).not.toBeChecked();
    await expect(review.locator('[data-combine-with]')).toHaveCount(0);
    await page.keyboard.press('Escape');
    await expect(review).toBeHidden();
    await send.click();
    await proposal.check();
    await review.locator('[data-confirm-import]').click();
    await expect(rows).toHaveCount(2);
    await expect(rows.first().getByRole('textbox').nth(1)).toHaveValue(quantity);
    await expect(rows.last().getByRole('textbox').first()).toHaveValue(packed);
    await expect(rows.last().getByRole('textbox').nth(1)).toHaveValue('2');
  });
}
