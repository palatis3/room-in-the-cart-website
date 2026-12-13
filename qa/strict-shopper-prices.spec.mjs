import {expect, test} from '@playwright/test';

for (const es of [false, true]) {
  const currency = es ? 'MXN' : 'USD';
  const meal = es ? '/es/plan-de-comidas/' : '/meal-planner/';
  const dinner = es ? 'enfrijoladas' : 'quesadillas';

  test(currency + ' · a language switch translates the generated estimate size without rewriting my list', async ({page}) => {
    await page.setViewportSize({width:390,height:844});
    await page.goto(es ? '/es/herramientas/comparar-paquetes/' : '/tools/pack-calculator/');
    await page.locator('[data-need="18"]').click();
    const name = es ? 'Huevos del rancho' : 'Eggs for June';
    await page.locator('#pack-item-name').fill(name);
    await page.locator('[data-transfer-choice]').first().click();
    const first = page.locator('[data-trip-row]').first();
    const item = first.locator('[data-item]');
    const original = es ? '6 huevos (Paquete A)' : '6 eggs (Pack A)';
    const translated = es ? '6 eggs (Pack A)' : '6 huevos (Paquete A)';
    await expect(item).toHaveValue(name + ' · ' + original);
    const snapshot = () => page.evaluate(() => JSON.parse(localStorage.getItem('roominthecart:trip:v1')).rows);
    const before = await snapshot();
    await page.locator('.switch-lang').click();
    await expect(item).toHaveValue(name + ' · ' + translated);
    await expect(first.locator('[data-price-label]')).toContainText(translated);
    await expect(first.locator('[data-line-total]')).toContainText(currency);
    await expect(first.locator('[data-pack-name]')).toBeHidden();
    expect(await snapshot()).toEqual(before);
    await first.locator('[data-price]').fill('3.87');
    await page.reload();
    await expect(item).toHaveValue(name + ' · ' + translated);
    expect((await snapshot())[0].name).toBe(before[0].name);
    await item.fill('Huevos · Sunday');
    await expect(first.locator('[data-pack-name]')).toBeVisible();
    await first.locator('[data-keep-pack]').click();
    await page.locator('.switch-lang').click();
    await expect(item).toHaveValue('Huevos · Sunday');
    await expect(first.locator('[data-price-label]')).toContainText(original);
    await expect(first.locator('[data-price]')).toHaveValue('3.87');
    await expect(first.locator('[data-line-total]')).toContainText(currency);
  });

  test(currency + ' · a measured pack is just a proposal until I confirm it', async ({page}) => {
    await page.setViewportSize({width:360,height:800});
    await page.goto(meal);
    if (es) {
      await page.locator('#ingredient-dinners select[name=food]').nth(1).selectOption('frijol');
      await page.locator('#ingredient-dinners input[name=available]').nth(1).fill('300');
    }
    await page.locator('[data-shop-match="' + dinner + '"]').click();
    await page.locator('[data-sheet-estimate]').click();
    const row = page.locator('[data-trip-row]');
    await expect(row).toHaveCount(1);
    const quantity = row.locator('[data-qty]');
    const suggestion = row.locator('[data-proposed-packs]');
    const size = row.locator('[data-known-pack-size]');
    await page.locator('#trip-limit').fill('5');
    await row.locator('[data-checkout-pack]').click();
    await row.locator('[data-price]').fill('4.50');
    await expect(suggestion).toBeHidden();
    for (const invalid of ['8','2 L','0 g','']) {
      await size.fill(invalid);
      await expect(suggestion).toBeHidden();
    }
    await size.fill(es ? '100 g' : '8 oz');
    await expect(suggestion).toHaveText(es ? 'Usar 1 paquete · MXN 4.50 · Te queda MXN 0.50' : 'Use 1 pack · USD 4.50 · Left to spend USD 0.50');
    await expect(quantity).toHaveValue('');
    await expect(page.locator('#trip-total [data-subtotal]')).toBeHidden();
    await page.reload();
    await expect(quantity).toHaveValue('');
    await expect(suggestion).toBeVisible();
    await size.fill(es ? '30 g' : '2 oz');
    await expect(suggestion).toContainText('2 ' + (es ? 'paquetes' : 'packs') + ' · ' + currency + ' 9.00');
    await expect(suggestion).toContainText((es?'Te pasas por ':'Over the limit ') + currency + ' 4.00');
    await expect(page.locator('#trip-total [data-subtotal]')).toBeHidden();
    await suggestion.click();
    await expect(quantity).toHaveValue('2');
    await expect(suggestion).toBeHidden();
    await expect(page.locator('#trip-total [data-subtotal]')).toHaveText(currency + ' 9.00');
    await quantity.fill('1');
    await expect(row.locator('[data-pack-gap]')).toContainText(es ? '30 g' : '1 oz');
    await expect(suggestion).toBeHidden();
    await expect(page.locator('#trip-total [data-subtotal]')).toHaveText(currency + ' 4.50');
    await expect(row.locator('[data-source-qty]')).toContainText(es ? '60 g' : '3 oz');
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(360);
  });

  test(currency + ' · count each search result once and take purchase recovery directly to the instructions', async ({page}) => {
    await page.setViewportSize({width:320,height:720});
    await page.goto(es ? '/es/funciones/' : '/features/');
    const search = page.getByRole('searchbox');
    const count = page.locator('.fl-count');
    await search.fill(es ? 'dos tiendas' : 'compare prices at two stores');
    await expect(count).toHaveText(es ? '3 resultados · 1 en iPhone · 2 enlaces web' : '3 results · 1 on iPhone · 2 web links');
    await expect(page.locator('.fl-feature:visible')).toHaveCount(1);
    await search.fill(es ? 'Restaurar mis compras' : 'restore purchases');
    await expect(count).toHaveText(es ? '1 resultado' : '1 result');
    await expect(page.locator('#assign-planners')).toBeHidden();
    await expect(page.locator('.fl-other')).toBeHidden();
    await search.press('Enter');
    const recovery = page.locator('[data-matches]');
    await expect(recovery).toBeFocused();
    await recovery.press('Enter');
    await expect(page).toHaveURL(url => url.hash === '#hh-restore');
    await expect(page.locator('#hh-restore')).toHaveAttribute('open','');
    await expect(page.locator('#hh-restore p').first()).toBeInViewport();
  });

  test(currency + ' · the Household label opens its overview and the soup picture identifies the starting example', async ({page}) => {
    await page.goto(es ? '/es/iphone/lista-del-super-compartida/' : '/iphone/shared-grocery-list/');
    await page.locator('#picking .guide-plan-link').click();
    await expect(page).toHaveURL(url => url.pathname === (es ? '/es/plan-hogar/' : '/household/') && !url.hash);
    await expect(page.locator('main h1')).toBeInViewport();
    await page.goto(es ? '/es/iphone/plan-de-cocina-por-lotes/' : '/iphone/batch-cooking-planner/');
    await expect(page.locator('.soup-serving p')).toContainText(es ? 'Con 9 platos' : 'With 9 bowls');
  });
}
