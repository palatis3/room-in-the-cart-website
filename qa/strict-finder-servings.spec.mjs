import {expect, test} from '@playwright/test';

for (const m of [
  {week:'/meal-planner/', list:'/grocery-list/', label:/^Servings for /, dayNames:['Monday','Tuesday','Friday'], dish:'quesadillas',
    product:'Cheddar', two:'3 oz', four:'6 oz', yield:'Serves 4', note:'Keep the peppers separate', suffix:'servings'},
  {week:'/es/plan-de-comidas/', list:'/es/lista-del-super/', label:/^Porciones para el /, dayNames:['lunes','martes','viernes'], dish:'enfrijoladas',
    product:'Frijoles cocidos y escurridos', two:'300 g', four:'600 g', yield:'Para 4 personas', note:'Servir la salsa aparte', suffix:'porciones'},
]) {
  test('changing the selected dinner to four rescales its list and keeps other nights and open edits on ' + m.week, async ({page}) => {
    await page.goto(m.week + '#ingredient-dinners');
    const finder = page.locator('#ingredient-dinners');
    const day = finder.locator('[name=matchDay]');
    const servings = finder.getByRole('combobox',{name:m.label, exact:true});
    const candidate = finder.locator('[data-match-id="'+m.dish+'"]');
    const monday = page.locator('[data-night="0"]');
    const tuesday = page.locator('[data-night="1"]');
    const house = page.locator('#wm-household');
    const supply = finder.locator('[name=available]').first();
    const originalSupply = await supply.inputValue();
    await expect(servings).toHaveAccessibleName(new RegExp(m.dayNames[0]+'$'));
    await expect(servings).toHaveValue('2');
    await expect(candidate.locator('li')).toContainText([m.product + ' · ' + m.two]);
    await tuesday.locator('summary').click();
    const title = await tuesday.locator('summary strong').innerText();
    await tuesday.locator('[name=title]').fill('Dinner 42');
    await tuesday.locator('[name=note]').fill(m.note);
    await monday.locator('summary').click();
    await monday.locator('[name=servings]').selectOption('3'); // An unsubmitted change on another day.
    await day.selectOption('1');
    await expect(servings).toHaveAccessibleName(new RegExp(m.dayNames[1]+'$'));
    await servings.selectOption('4');
    await expect(candidate.locator('li')).toContainText([m.product + ' · ' + m.four]);
    await expect(page.locator('.wm-cook p').first()).toHaveText(m.yield);
    await expect(page.locator('.wm-cook ul')).toContainText(m.product + ' · ' + m.four);
    await expect(tuesday.locator('summary strong')).toHaveText(title);
    // A preview must leave the current dinner and its open edits intact.
    await expect(tuesday.locator('summary small')).toHaveText('2 ' + m.suffix);
    await expect(tuesday.locator('[name=servings]')).toHaveValue('2');
    await expect(tuesday.locator('[name=title]')).toHaveValue('Dinner 42');
    await expect(tuesday.locator('[name=note]')).toHaveValue(m.note);
    await expect(monday.locator('[name=servings]')).toHaveValue('3');
    await expect(house).toHaveValue('2');
    await expect(supply).toHaveValue(originalSupply);
    await day.selectOption('0');
    await expect(servings).toHaveValue('2'); // Monday's saved dinner still has two servings.
    await expect(candidate.locator('li')).toContainText([m.product + ' · ' + m.two]);
    await day.selectOption('1');
    await page.reload();
    await expect(day).toHaveValue('1');
    await expect(servings).toHaveValue('4');
    await expect(tuesday.locator('[name=note]')).toHaveValue(m.note);
    await expect(monday.locator('[name=servings]')).toHaveValue('3');
    await candidate.locator('[data-shop-match]').click();
    await expect(page).toHaveURL(url=>url.pathname===m.list && url.hash==='#worksheet');
    const row = page.locator('#worksheet tbody tr').filter({has:page.getByText(m.product,{exact:true})});
    await expect(row.getByRole('textbox').nth(1)).toHaveValue(m.four);
    await page.goto(m.week);
    await expect(servings).toHaveValue('4');
    await tuesday.locator('[data-save-night]').click();
    await expect(tuesday.locator('summary strong')).toHaveText('Dinner 42');
    await house.selectOption('5');
    await expect(servings).toHaveValue('5');
    await day.selectOption('0');
    await expect(servings).toHaveValue('5');
  });

  test('servings chosen for an empty day follow its first scheduled dinner on ' + m.week, async ({page}) => {
    await page.goto(m.week);
    await page.locator('[data-open-week=personal]').click();
    const finder = page.locator('#ingredient-dinners');
    const day = finder.locator('[name=matchDay]');
    const servings = finder.getByRole('combobox',{name:m.label,exact:true});
    await day.selectOption('4');
    await expect(servings).toHaveAccessibleName(new RegExp(m.dayNames[2]+'$'));
    await servings.selectOption('4');
    await day.selectOption('2');
    await expect(servings).toHaveValue('2');
    await day.selectOption('4');
    await expect(servings).toHaveValue('4');
    await finder.locator('[data-add-food]').click();
    await finder.locator('[name=food]').selectOption(m.dish==='quesadillas'?'beans':'tortilla');
    await finder.locator('[name=available]').fill('2');
    await finder.locator('[data-use-match="'+m.dish+'"]').click();
    await expect(page.locator('[data-night="4"] summary small')).toHaveText('4 ' + m.suffix);
    await expect(page.locator('#wm-household')).toHaveValue('4'); // Only this day has a scheduled dinner.
    await page.reload();
    await expect(servings).toHaveValue('4');
    await expect(page.locator('[data-night="2"] form')).toHaveCount(0);
  });
}
