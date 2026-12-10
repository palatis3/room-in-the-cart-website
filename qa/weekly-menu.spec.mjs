import {test, expect} from '@playwright/test';

const routes = { 'en-US': '/meal-planner/', 'es-MX': '/es/plan-de-comidas/' };
for (const [locale, path] of Object.entries(routes)) {
  const es = locale === 'es-MX';
  test('serving changes announce the visible subtotal and missing prices in ' + locale, async ({page}) => {
    await page.goto(path);
    const status = page.locator('[data-week-status]');
    const summary = page.locator('[data-plan-subtotal]');
    await expect(status).toHaveText('');
    await page.locator('#wm-household').selectOption('4');
    await expect(status).toContainText(es ? '4 porciones' : '4 servings');
    await expect(status).toContainText(es ? '500.56' : '47.30');
    await expect(status).toContainText(es ? '1 producto sin precio' : '1 unpriced item');
    const missing = page.locator('[data-grocery]').filter({has:page.locator('input[name=price][value=""]')}).first();
    await missing.locator('summary').click();
    await missing.locator('[name=price]').fill('3');
    await missing.locator('button[type=submit]').click();
    const monday = page.locator('[data-night="0"]');
    await monday.locator('summary').click();
    await monday.locator('[name=servings]').selectOption('3');
    await monday.locator('button[type=submit]').click();
    await expect(status).toContainText(es ? '3 porciones' : '3 servings');
    await expect(status).toContainText(await summary.locator('strong').innerText());
    await expect(status).toContainText(es ? '0 productos sin precio' : '0 unpriced items');
    await page.reload();
    await expect(status).toHaveText('');
  });

  test('weekly drafts, undo and printing in ' + locale, async ({page}) => {
    const errors = [];
    page.on('pageerror', error => errors.push(error.message));
    await page.goto(path);
    const night = page.locator('[data-night="0"]');
    const form = night.locator('form');
    await night.locator('summary').click();
    await night.locator('[data-switch-night]').selectOption('custom');
    await form.locator('[name=title]').fill('Dinner with Ana');
    await form.locator('[data-add-ingredient]').click();
    const remove = form.locator('[data-remove-ingredient]');
    await expect(remove).toHaveAccessibleName(es ? 'Quitar ingrediente 1' : 'Remove ingredient 1');
    await form.locator('[name=ingredient]').fill('Escarole');
    await expect(remove).toHaveAccessibleName(es ? 'Quitar Escarole' : 'Remove Escarole');
    await form.locator('[data-save-night]').click();
    await night.locator('summary').click();
    await night.locator('[data-switch-night]').selectOption('off');
    await page.reload();
    await page.locator('[data-undo-night]').click();
    await expect(form.locator('[name=title]')).toHaveValue('Dinner with Ana');
    await expect(form.locator('[name=ingredient]')).toHaveValue('Escarole');
    await form.locator('[name=title]').fill('Ana and Marco');
    await form.locator('[name=amount]').fill('3');
    const other = es ? 'en-US' : 'es-MX';
    await page.getByRole('banner').locator('a[hreflang="' + other + '"]').click();
    await page.getByRole('banner').locator('a[hreflang="' + locale + '"]').click();
    await expect(form.locator('[name=title]')).toHaveValue('Ana and Marco');
    await expect(form.locator('[name=amount]')).toHaveValue('3');
    await form.locator('[data-add-ingredient]').click();
    await expect(form.locator('[data-remove-ingredient]').last()).toHaveAccessibleName(es ? 'Quitar ingrediente 2' : 'Remove ingredient 2');
    await page.evaluate(() => { window.print = () => { document.body.dataset.printed = 'yes'; }; });
    await page.locator('[data-weekly-print]').click();
    await expect(page.locator('body')).not.toHaveAttribute('data-printed', 'yes');
    await expect(form.locator('[name=ingredient]').last()).toBeFocused();
    await form.locator('[data-remove-ingredient]').last().click();
    await page.locator('[data-weekly-print]').click();
    await expect(page.locator('body')).toHaveAttribute('data-printed', 'yes');
    await expect(night.locator('summary')).toContainText('Ana and Marco');
    const escarole = page.locator('[data-grocery="each|escarole"]');
    await expect(escarole.locator('[data-needed]')).toHaveAttribute('data-needed', '3');
    await page.emulateMedia({media:'print'});
    await expect(night.locator('summary')).toContainText('Ana and Marco');
    await expect(page.locator('#ingredient-dinners')).toBeHidden();
    expect(errors).toEqual([]);
  });

  test('ingredient choices schedule one night and keep other work in ' + locale, async ({page}) => {
    await page.goto(path);
    const night = page.locator('[data-night="0"]');
    await night.locator('summary').click();
    await night.locator('[name=title]').fill('Still editing Monday');
    await page.locator('a[href="#ingredient-dinners"]').first().click();
    const finder = page.locator('#ingredient-dinners');
    const results = finder.locator('.wm-match');
    await expect(results).toHaveCount(2);
    await expect(results.first().locator('li').first()).toContainText(es ? 'Frijoles cocidos' : 'Cheddar');
    const visibleAction = day => es ? 'Agregar al menú del ' + day : 'Add to ' + day + '’s menu';
    for (const [index, day] of [['0', es ? 'lunes' : 'Monday'], ['5', es ? 'sábado' : 'Saturday']]) {
      await finder.locator('[name=matchDay]').selectOption(index);
      for (const result of await results.all()) {
        const action = visibleAction(day);
        const title = await result.getByRole('heading').textContent();
        const button = result.getByRole('button', {name: action + ' · ' + title, exact:true});
        await expect(button).toHaveText(action);
      }
    }
    const chosen = await results.first().getByRole('heading').textContent();
    await results.first().locator('[data-use-match]').click();
    await expect(page.locator('[data-night="5"] summary')).toContainText(chosen);
    await expect(night.locator('[name=title]')).toHaveValue('Still editing Monday');
    await page.reload();
    await expect(night.locator('[name=title]')).toHaveValue('Still editing Monday');
    await expect(finder.locator('[name=matchDay]')).toHaveValue('5');
    await page.locator('[data-undo-night]').click();
    await expect(page.locator('[data-night="5"] summary')).not.toContainText(chosen);
  });
}

test('desktop shows suggestions first and jumps directly to the full week in both locales', async ({page}) => {
  await page.setViewportSize({width:1440, height:900});
  for (const path of Object.values(routes)) {
    await page.goto(path); await page.evaluate(() => document.fonts.ready);
    const matches = page.locator('[data-match-id]');
    await expect(matches).toHaveCount(2);
    for (const meal of await matches.all()) {
      await expect(meal.getByRole('heading')).toBeInViewport({ratio:1});
      await expect(meal.locator('[data-match-shortage]')).toBeInViewport({ratio:1});
    }
    await page.locator('.wm-entry a[href="#wm-plan-title"]').click();
    await expect(page.locator('#wm-plan-title')).toBeFocused();
    for (const selector of ['#wm-household','[data-subtotal]','[data-night="2"] summary','.wm-grocery:nth-child(2) summary']) {
      await expect(page.locator(selector)).toBeInViewport({ratio:1});
    }
    await page.setViewportSize({width:390,height:844});
    const jump = page.locator('.wm-jumps a[href="#weekly-groceries"]');
    const [a,b] = await Promise.all([jump.boundingBox(),page.locator('[data-night="0"] summary').boundingBox()]);
    expect(a.y+a.height).toBeLessThanOrEqual(b.y);
    await page.setViewportSize({width:1440,height:900});
  }
});

test('legacy plans retain their quantities, and open grocery edits print once', async ({page}) => {
  await page.goto(routes['en-US']);
  await page.evaluate(async () => {
    const {initialState} = await import('/assets/weekly-menu.js');
    const old = initialState('en-US');
    old.nights[0].title = 'Legacy meal';
    old.items['lb|boneless chicken thighs'].price = 8;
    localStorage.setItem('roominthecart:weekly-menu:v1:en-US', JSON.stringify(old));
  });
  await page.reload();
  await expect(page.locator('[data-night="0"] summary')).toContainText('Legacy meal');
  const chicken = page.locator('[data-grocery="lb|boneless chicken thighs"]');
  await chicken.locator('summary').click();
  await expect(chicken.locator('[name=price]')).toHaveValue('8');
  await chicken.locator('[name=stock]').fill('2');
  await chicken.locator('[name=reserved]').fill('0.5');
  const plus = page.locator('[data-extra-form]');
  await page.locator('.wm-extra summary').click();
  await plus.locator('[name=ingredient]').fill('Lemons');
  await plus.locator('[name=amount]').fill('4');
  await page.reload();
  await expect(chicken.locator('[name=stock]')).toHaveValue('2');
  await expect(plus.locator('[name=ingredient]')).toHaveValue('Lemons');
  // Native print dialogs dispatch beforeprint even outside the page's print button.
  await page.evaluate(() => {window.dispatchEvent(new Event('beforeprint')); window.dispatchEvent(new Event('beforeprint'));});
  await expect(chicken.locator('[data-buy]')).toHaveAttribute('data-buy','0');
  await expect(page.locator('[data-grocery="each|lemons"] [data-buy]')).toHaveAttribute('data-buy','4');
});

test('planning from the finder counts pantry food once and keeps confirmed grocery amounts', async ({page}) => {
  await page.goto(routes['en-US']);
  const finder = page.locator('#ingredient-dinners');
  const beans = page.locator('[data-grocery="can|black beans (15 oz can)"]');
  const tortillas = page.locator('[data-grocery="each|flour tortillas"]');
  await tortillas.locator('summary').click();
  await tortillas.locator('[name=stock]').fill('3');
  await tortillas.locator('button[type=submit]').click();
  const useQuesadillas = finder.locator('[data-use-match="quesadillas"]');
  await useQuesadillas.click();
  await expect(beans.locator('[data-short]')).toHaveAttribute('data-short', '2');
  await expect(beans.locator('[name=stock]')).toHaveValue('1');
  await expect(tortillas.locator('[name=stock]')).toHaveValue('3');
  await expect(tortillas.locator('[name=reserved]')).toHaveValue('2');
  await page.locator('[data-undo-night]').click();
  await expect(beans.locator('[name=stock]')).toHaveValue('0');
  await useQuesadillas.click();
  await finder.locator('[name=matchDay]').selectOption('1');
  await useQuesadillas.click();
  await page.reload();
  await expect(beans.locator('[data-short]')).toHaveAttribute('data-short', '2');
  await expect(beans.locator('[name=stock]')).toHaveValue('1');
  await expect(tortillas.locator('[name=stock]')).toHaveValue('3');
  // A revised finder count can lower its own entry, including to zero.
  await finder.locator('[name=available]').first().fill('0.5');
  await useQuesadillas.click();
  await expect(beans.locator('[name=stock]')).toHaveValue('0.5');
  await finder.locator('[name=available]').first().fill('0');
  await useQuesadillas.click();
  await expect(beans.locator('[name=stock]')).toHaveValue('0');
  await expect(beans.locator('[data-short]')).toHaveAttribute('data-short', '3');
  await expect(tortillas.locator('[name=stock]')).toHaveValue('3');
});
