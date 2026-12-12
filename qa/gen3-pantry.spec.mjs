import {expect,test} from '@playwright/test';

const plans = [
  {locale:'en-US', inventory:'/pantry-inventory/', planner:'/meal-planner/', food:'Eggs', amount:'4 eggs', held:'2 for lunch', recipe:'tomato-eggs', key:'each|eggs', anchor:'black-bean-quesadillas'},
  {locale:'es-MX', inventory:'/es/inventario-de-despensa/', planner:'/es/plan-de-comidas/', food:'Nopales', amount:'½ kilo', held:'100 g para mañana', recipe:'nopales-huevo', key:'g|nopales', anchor:'enfrijoladas'},
];
for (const plan of plans) {
  const es = plan.locale === 'es-MX';
  test('carries usable pantry food into a dinner and protects reservations in ' + plan.locale, async ({page}) => {
    await page.goto(plan.planner + '#ingredient-dinners');
    const example = page.locator('[data-finder-example]');
    await expect(example).toBeVisible();
    await page.goto(plan.inventory);
    const fields = page.locator('#worksheet tbody tr').nth(3).locator('input');
    await fields.nth(0).fill(plan.food);
    await fields.nth(1).fill(plan.amount);
    await fields.nth(3).fill(plan.held);
    const unknown = page.locator('#worksheet tbody tr').last().locator('input');
    await unknown.nth(0).fill(es ? 'Pera' : 'Pear');
    await unknown.nth(1).fill('1');
    const preview = page.locator('[data-pantry-for-dinner]');
    await expect(preview).toContainText(es ? 'Nopales · 400 g' : 'Eggs · 2');
    await expect(preview).toContainText(es ? 'Aún no hay recetas aquí con Pera' : 'This finder has no recipes for Pear');
    await page.locator('.fg-pantry-dinner').click();
    const source = page.locator('[data-finder-source]');
    await expect(source).toContainText(es ? 'Nopales · 400 g' : 'Eggs · 2');
    await expect(example).toBeHidden();
    const finder = page.locator('.wm-match-form');
    await expect(finder.locator('[name=food]')).toHaveCount(1);
    await expect(finder.locator('[name=available]')).toHaveValue(es ? '400' : '2');
    await expect(page.locator('[data-match-id]').first()).toHaveAttribute('data-match-id',plan.recipe);
    await page.locator('[data-use-match="'+plan.recipe+'"]').click();
    const item = page.locator('[data-grocery="'+plan.key+'"]');
    await expect(item.locator('[name=stock]')).toHaveValue(es ? '500' : '4');
    await expect(item.locator('[name=reserved]')).toHaveValue(es ? '100' : '2');
    await page.locator('[data-undo-night]').click();
    await expect(page.locator('[data-night="0"] summary')).not.toContainText(es ? 'Nopales' : 'Tomato eggs');
  });
  test('shows a complete cookable recipe at a stable anchor in '+plan.locale, async ({page}) => {
    await page.goto(plan.planner);
    await page.locator('.fg-compact a[href="#'+plan.anchor+'"]').click();
    const heading = page.locator('#'+plan.anchor);
    await expect(heading).toBeInViewport();
    await expect(heading).toBeFocused();
    await expect(heading.locator('..').locator('ol li')).toHaveCount(3);
    await expect(heading.locator('..').locator('ul li')).toHaveCount(es?4:3);
    await expect(page.locator('.wm-locale-note')).toContainText(es?'por separado':'separately');
  });
}

test('uncertain reservations and mismatched units never become usable counts', async ({page}) => {
  await page.goto('/pantry-inventory/');
  const eggs = page.locator('#worksheet tbody tr').nth(3).locator('input');
  await eggs.nth(1).fill('4');
  await eggs.nth(3).fill('some for lunch');
  const beans = page.locator('#worksheet tbody tr').nth(1).locator('input');
  await beans.nth(1).fill('2 cups');
  await beans.nth(1).blur();
  const review = page.getByRole('link', {name:'Review dinner quantities'});
  await review.scrollIntoViewIfNeeded();
  await expect(review).toBeInViewport();
  await review.click();
  await expect(page.locator('[data-finder-source]')).toContainText('Black beans');
  await expect(page.locator('[data-finder-source]')).toContainText('Eggs');
  await expect(page.locator('[data-match-id]')).toHaveCount(0);
});

test('pantry entry keeps saved finder amounts and other days', async ({page}) => {
  await page.goto('/meal-planner/');
  await page.locator('.wm-food select').first().selectOption('eggs');
  await page.locator('.wm-food input').first().fill('7');
  await page.goto('/pantry-inventory/');
  await page.locator('#worksheet tbody tr').nth(3).locator('input').nth(1).fill('4');
  await page.locator('.fg-pantry-dinner').click();
  await expect(page.locator('.wm-food input').first()).toHaveValue('7');
  await expect(page.locator('[data-finder-source]')).toContainText('Your saved dinner amounts stay as entered');
  await expect(page.locator('[data-night]')).toHaveCount(7);
});

test('repeat pantry transfers refresh untouched food, preserve each manual override and drop removed stock', async ({page}) => {
  const pantryPath = '/pantry-inventory/';
  await page.goto(pantryPath);
  const eggs = page.locator('#worksheet tbody tr').nth(3).locator('input');
  const tomatoes = page.locator('#worksheet tbody tr').last().locator('input');
  await eggs.nth(1).fill('6');
  await eggs.nth(3).fill('2 for lunch');
  await tomatoes.nth(0).fill('Tomatoes');
  await tomatoes.nth(1).fill('3');
  const enter = async () => {
    const link = page.locator('.fg-pantry-dinner');
    // Bring the live preview into view as a shopper would after typing. Wait for the
    // label and link to settle before the tap, including when the keyboard closes.
    await expect(page.locator('[data-pantry-for-dinner]')).toContainText(/tomatoes/i);
    await page.locator('#worksheet input:focus').blur();
    await link.scrollIntoViewIfNeeded();
    await expect(link).toBeInViewport({ratio:1});
    await link.click();
    await expect(page).toHaveURL(/meal-planner\/?\?from=pantry#ingredient-dinners$/);
  };
  await enter();
  const amount = food => page.locator('.wm-food').filter({has:page.locator('select option[value="'+food+'"]:checked')}).locator('input');
  await expect(amount('eggs')).toHaveValue('4');
  await amount('freshTomato').fill('1');
  await page.locator('[data-use-match="tomato-eggs"]').click();
  await page.goto(pantryPath);
  await eggs.nth(1).fill('4');
  await tomatoes.nth(1).fill('5');
  await enter();
  await expect(amount('eggs')).toHaveValue('2');
  await expect(amount('freshTomato')).toHaveValue('1');
  await page.locator('[data-use-match="tomato-eggs"]').click();
  const weeklyEggs = page.locator('[data-grocery="each|eggs"]');
  await expect(weeklyEggs.locator('[name=stock]')).toHaveValue('4');
  await expect(weeklyEggs.locator('[name=reserved]')).toHaveValue('2');
  await page.goto(pantryPath);
  await eggs.nth(0).fill('');
  await enter();
  await expect(amount('eggs')).toHaveCount(0);
  await expect(amount('freshTomato')).toHaveValue('1');
  await page.locator('[data-use-match="tomato-eggs"]').click();
  await expect(weeklyEggs.locator('[name=stock]')).toHaveValue('0');
  await expect(weeklyEggs.locator('[name=reserved]')).toHaveValue('0');
  await page.locator('[data-undo-night]').click();
  await expect(weeklyEggs.locator('[name=stock]')).toHaveValue('4');
});

for (const plan of plans) {
  const es = plan.locale === 'es-MX';
  const meal = es ? 'enfrijoladas' : 'quesadillas';
  const shopping = es ? '/es/lista-del-super/' : '/grocery-list/';
  const gaps = es
    ? [['Tortillas de maíz','2 pzas'], ['Frijoles cocidos y escurridos','300 g'], ['Queso fresco','60 g'], ['Cebolla','40 g']]
    : [['Black beans (15 oz can)','1 can'], ['Cheddar','3 oz']];

  test('use my ingredients carries only personal shortages to the list in ' + plan.locale, async ({page}) => {
    await page.goto(plan.planner + '#ingredient-dinners');
    const finder = page.locator('#ingredient-dinners');
    await expect(finder.locator('h2')).toHaveText(es ? 'Cena con ingredientes de ejemplo' : 'Dinner with example ingredients');
    await finder.getByRole('button', {name: es ? 'Usar mis ingredientes' : 'Use my ingredients'}).click();
    await expect(finder.locator('h2')).toHaveText(es ? 'Tus ingredientes para la cena' : 'Your dinner ingredients');
    await expect(finder.locator('[name=available]')).toHaveValue('');
    await expect(finder.locator('[name=food]')).toBeFocused();
    await finder.locator('[name=food]').selectOption('tortilla');
    await finder.locator('[name=available]').fill('4');
    await page.reload();
    const match = finder.locator('[data-match-id="' + meal + '"]');
    await expect(match.locator('li')).toHaveText(gaps.map(([name, amount]) => name + ' · ' + amount));
    await match.locator('[data-shop-match]').click();
    await expect(page).toHaveURL(url => url.pathname === shopping);
    const rows = page.locator('#worksheet > table tbody tr');
    await expect(rows).toHaveCount(gaps.length);
    for (const [index, [name, amount]] of gaps.entries()) {
      const fields = rows.nth(index).getByRole('textbox');
      await expect(fields.nth(0)).toHaveValue(name);
      await expect(fields.nth(1)).toHaveValue(amount);
    }
  });

  test('read the reservation beside its entry and use the available tortillas in ' + plan.locale, async ({page}) => {
    await page.goto(plan.inventory + '#worksheet');
    const row = page.locator('#worksheet > table tbody tr').first();
    const fields = row.getByRole('textbox');
    await row.locator('[data-preparation=tortilla] select').selectOption(es ? 'corn' : 'flour');
    await fields.nth(1).fill('6');
    await fields.nth(3).fill(es ? '2 para el almuerzo' : '2 for lunch');
    const summary = row.locator('[data-row-dinner]');
    await expect(summary).toContainText(es ? '6 en total − 2 para el almuerzo = 4 para la cena.' : '6 counted − 2 set aside for lunch = 4 for dinner.');
    await summary.getByRole('link').click();
    await expect(page.locator('#weekly-menu')).toHaveAttribute('data-ready','true');
    await expect(page.locator('.wm-food [name=available]')).toHaveValue('4');
    await expect(page.locator('[data-match-id="' + meal + '"] li')).toHaveText(gaps.map(([name, amount]) => name + ' · ' + amount));
  });

  test('unmatched spinach and milk give a package check and editable inventory in ' + plan.locale, async ({page}) => {
    await page.setViewportSize({width:390, height:844});
    await page.goto(plan.inventory + '#worksheet');
    await page.addStyleTag({content:'html {font-size:200% !important}'});
    const names = es ? ['Espinacas', 'Leche'] : ['Spinach','Milk'];
    for (const [index, name] of names.entries()) {
      const fields = page.locator('#worksheet > table tbody tr').nth(index).getByRole('textbox');
      await fields.nth(0).fill(name);
      await fields.nth(1).fill('1');
    }
    await page.reload();
    await page.addStyleTag({content:'html {font-size:200% !important}'});
    const preview = page.locator('[data-pantry-for-dinner]');
    for (const name of names) await expect(preview).toContainText(name);
    const help = page.locator('[data-pantry-date-help]');
    await expect(help).toContainText(es ? 'no indican qué alimento usar primero' : 'don’t tell us which food to use first');
    await expect(help).toContainText(es ? 'fecha impresa' : 'printed date');
    await expect(help).toContainText(es ? 'último recuento' : 'last count');
    await expect(help).toContainText(es ? 'recordatorio aparte' : 'separate reminder');
    await expect(help.getByRole('link', {name: es ? 'Cambiar mis ingredientes' : 'Change my ingredients'})).toHaveAttribute('href','#worksheet');
    await help.locator('a[href$="#package-date"]').click();
    await expect(page.locator('#package-date')).toHaveAttribute('open','');
    await page.goto(plan.planner + '?from=pantry#ingredient-dinners');
    const finderHelp = page.locator('[data-finder-date-help]');
    await expect(finderHelp.getByRole('heading')).toBeVisible();
    await expect(finderHelp.locator('a[href$="#worksheet"]')).toHaveAttribute('href', plan.inventory + '#worksheet');
    await expect(page.locator('[data-match-results] article')).toHaveCount(0);
    await page.goto(plan.planner);
    await page.locator('[data-personal-ingredients]').click();
    await expect(finderHelp.getByRole('heading')).toBeVisible();
    for (const name of names) await expect(page.locator('[data-finder-source]')).toContainText(name);
  });
}
