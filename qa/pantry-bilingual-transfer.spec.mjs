import {expect, test} from '@playwright/test';

const pantry = '/es/inventario-de-despensa/';
const planner = '/es/plan-de-comidas/';
const field = (page, index) => page.locator('#worksheet > table tbody tr').nth(index).getByRole('textbox');
const ingredient = (page, id) => page.locator('.wm-food[data-food-id="' + id + '"] input');

for (const es of [true, false]) {
  test('the counted tomato recipe survives a round trip from ' + (es ? 'Spanish' : 'English'), async ({page}) => {
    await page.setViewportSize({width:390, height:844});
    await page.goto(es ? pantry : '/pantry-inventory/');
    const eggs = field(page, 3);
    await eggs.nth(1).fill(es ? '6 huevos' : '6 eggs');
    await eggs.nth(3).fill(es ? '2 para mañana' : '2 for tomorrow');
    const tomato = field(page, 5);
    await tomato.first().fill(es ? 'Jitomate' : 'Tomatoes');
    await tomato.nth(1).fill('1');
    await field(page, 2).first().fill(es ? 'Orégano' : 'Oregano');
    await field(page, 2).nth(1).fill(es ? 'al gusto' : 'to taste');
    await expect(page.locator('[data-pantry-for-dinner]')).toContainText(es ? 'al gusto' : 'to taste');
    const stored = () => page.evaluate(() => localStorage.getItem('roominthecart:worksheet:v1:pantry'));
    const before = await stored();
    expect(before).toBeTruthy();
    await page.locator('.fg-pantry-dinner').click();
    for (const [step, spanish] of [es, !es, es].entries()) {
      if (step) await page.locator('.switch-lang').click();
      await expect(page).toHaveURL(url => url.pathname === (spanish ? planner : '/meal-planner/') &&
        url.search === '?from=pantry' && url.hash === '#ingredient-dinners');
      await expect(ingredient(page, spanish ? 'huevo' : 'eggs')).toHaveValue('4');
      await expect(ingredient(page, spanish ? 'jitomatePieza' : 'freshTomato')).toHaveValue('1');
      await expect(ingredient(page, 'jitomate')).toHaveCount(0);
      const dish = page.locator('[data-match-id]').first();
      await expect(dish).toHaveAttribute('data-match-id', 'tomato-eggs');
      await expect(dish.locator('[data-match-shortage]')).toContainText(spanish ? 'Te alcanza' : 'You have enough');
      expect(await stored()).toBe(before);
      // The language switch must carry only the mode, never other query data.
      if (!step) await page.goto(new URL('?from=pantry&other=private#ingredient-dinners', page.url()).href);
    }
  });
}

test('a gram amount stays separate from a tomato count, including after switching languages', async ({page}) => {
  await page.goto(pantry);
  const tomato = field(page, 5);
  await tomato.first().fill('Jitomates');
  await tomato.nth(1).fill('250 g');
  await tomato.nth(3).fill('1 pieza');
  await expect(tomato.nth(3)).toHaveAccessibleDescription(/misma unidad.*g/);
  await page.locator('[data-prep-jump]').click();
  await expect(tomato.nth(3)).toBeFocused();
  await tomato.nth(3).fill('100 g');
  await expect(page.locator('[data-prep-jump]')).toBeHidden();
  await field(page, 3).nth(1).fill('4');
  await page.locator('.fg-pantry-dinner').click();
  await expect(ingredient(page, 'jitomate')).toHaveValue('150');
  await expect(ingredient(page, 'jitomatePieza')).toHaveCount(0);
  await page.locator('.switch-lang').click();
  await expect(ingredient(page, 'eggs')).toHaveValue('4');
  await expect(ingredient(page, 'freshTomato')).toHaveCount(0);
  await expect(page.locator('[data-finder-source]')).toContainText(/Jitomates.*pieces/);
  await page.locator('.switch-lang').click();
  await expect(ingredient(page, 'jitomate')).toHaveValue('150');
});

test('separate tomato rows keep their units and a saved dinner adjustment', async ({page}) => {
  await page.goto(pantry);
  const weight = field(page, 5);
  const count = field(page, 2);
  await weight.first().fill('Jitomate');
  await weight.nth(1).fill('½ kg');
  await weight.nth(3).fill('150 g');
  await count.first().fill('Jitomates');
  await count.nth(1).fill('3 piezas');
  await count.nth(3).fill('1 para mañana');
  await page.locator('.fg-pantry-dinner').click();
  await expect(ingredient(page, 'jitomate')).toHaveValue('350');
  await expect(ingredient(page, 'jitomatePieza')).toHaveValue('2');
  await ingredient(page, 'jitomatePieza').fill('1');
  await page.locator('.switch-lang').click();
  await expect(ingredient(page, 'freshTomato')).toHaveValue('2');
  await page.locator('.switch-lang').click();
  await expect(ingredient(page, 'jitomate')).toHaveValue('350');
  await expect(ingredient(page, 'jitomatePieza')).toHaveValue('1');
  await expect(page.locator('[data-count-differences]')).toContainText('Jitomate por pieza');
  await page.locator('[data-use-counts]').click();
  await expect(ingredient(page, 'jitomatePieza')).toHaveValue('2');
});

test('spinach needs cups and the other language cannot change the tortilla type', async ({page}) => {
  await page.setViewportSize({width:360, height:780});
  await page.goto(pantry);
  await page.locator('[data-preparation=tortilla] select').selectOption('corn');
  await field(page, 0).nth(1).fill('4');
  await field(page, 3).nth(1).fill('4');
  const spinach = field(page, 5);
  await spinach.first().fill('Espinacas');
  await spinach.nth(1).fill('1 bolsa');
  await expect(spinach.nth(1)).toHaveAccessibleDescription(/1 taza/);
  await page.locator('[data-prep-jump]').click();
  await expect(spinach.nth(1)).toBeFocused();
  await spinach.nth(1).fill('1½ tazas');
  await spinach.nth(3).fill('½ taza para mañana');
  await expect(page.locator('[data-row-dinner]:visible')).toContainText('1 taza para la cena');
  await page.locator('.fg-pantry-dinner').click();
  await expect(ingredient(page, 'espinaca')).toHaveValue('1');
  await expect(page.locator('[data-match-id]').first()).toHaveAttribute('data-match-id','spinach-eggs');
  await page.locator('.switch-lang').click();
  await expect(ingredient(page, 'spinach')).toHaveValue('1');
  await expect(ingredient(page, 'tortilla')).toHaveCount(0);
  await expect(page.locator('[data-finder-source]')).toContainText('flour tortillas');
});
