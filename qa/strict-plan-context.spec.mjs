import {test, expect} from '@playwright/test';

async function belowHeader(page, target) {
  await expect(target).toBeInViewport({ratio:1});
  await expect.poll(async () => (await target.boundingBox()).y -
    await page.locator('.site-header').evaluate(el => el.getBoundingClientRect().bottom)).toBeGreaterThanOrEqual(-1);
}

for (const es of [false, true]) {
  const meals = es ? '/es/plan-de-comidas/' : '/meal-planner/';
  const scale = es ? '/es/herramientas/calculadora-de-porciones/' : '/tools/recipe-scaler/';
  const trip = es ? '/es/herramientas/conviene-ir-a-otra-tienda/' : '/tools/second-store-trip-calculator/';
  const dish = es ? 'enfrijoladas' : 'quesadillas';
  test('the weekly editor gives both columns their names and shows the pack difference · ' + meals, async ({page}) => {
    await page.setViewportSize({width:1440,height:900});
    await page.goto(meals + '#ingredient-dinners');
    await page.locator('[data-personal-ingredients]').click();
    await expect(page.locator('.wm-food select').first()).toBeFocused();
    await belowHeader(page, page.locator('#wm-match-heading'));
    await page.locator('.wm-food input').first().fill('6');
    await page.locator('[data-use-match="' + dish + '"]').click();
    await belowHeader(page, page.locator('#wm-plan-title'));
    await belowHeader(page, page.locator('#wm-list-title'));
    await belowHeader(page, page.locator('[data-night="0"] summary'));
    await expect(page.locator('.wm-subtotal:visible')).toHaveCount(1);
    await expect(page.locator('.wm-subtotal:visible')).toContainText(es ? 'Semana de ejemplo' : 'Example week');
    await expect(page.locator('[data-undo-description]')).toContainText(es ? 'los demás días' : 'the other days');
    const row = page.locator('.wm-grocery').filter({hasText:es ? 'Tortillas de maíz' : 'Flour tortillas'}).first();
    const hint = row.locator('summary [data-pack-shortage]');
    await expect(hint).toBeVisible();
    const buy = Number(await row.locator('[data-buy]').getAttribute('data-buy'));
    const short = Number(await row.locator('[data-short]').getAttribute('data-short'));
    expect(short).toBeLessThan(buy);
    await expect(hint).toHaveText(new RegExp((es ? 'Falta comprar ' : 'Still needed ') + short + '.*' + (buy-short)));
    await page.setViewportSize({width:360,height:740});
    await expect(page.locator('[data-plan-subtotal]')).toBeVisible();
    expect(await page.evaluate(() => document.body.scrollWidth)).toBeLessThanOrEqual(360);
  });

  test('day and serving choices provide a full tap target · ' + meals, async ({page}) => {
    await page.setViewportSize({width:360,height:780});
    await page.goto(meals);
    await expect(page.locator('#wm-household')).toBeVisible();
    await expect(page.locator('[name=matchDay]:visible').first()).toBeVisible();
    const small = await page.locator('#weekly-menu select:visible').evaluateAll(fields =>
      fields.filter(field => field.getBoundingClientRect().height < 44).map(f => f.name || f.id));
    expect(small).toEqual([]);
  });

  test('dinner questions bring hidden foods back without changing counts · ' + meals, async ({page}) => {
    await page.setViewportSize({width:360,height:780});
    const pantry = es ? '/es/inventario-de-despensa/' : '/pantry-inventory/';
    await page.goto(pantry + '#freezer-sheet');
    const place = page.locator('#pantry-place');
    const rows = page.locator('#worksheet > table > tbody > tr:visible');
    await expect(place).toHaveValue('freezer');
    await expect(page.locator('[data-pantry-location-count]')).toContainText(es ? 'Solo hay ejemplos' : 'Examples only');
    await rows.first().getByRole('textbox').nth(1).fill('500 g');
    await place.selectOption('cupboard');
    const amount = rows.first().getByRole('textbox').nth(1);
    await amount.fill('6');
    await place.selectOption('freezer');
    const jump = page.locator('[data-prep-jump]');
    await expect(jump).toContainText('Tortillas');
    await jump.click();
    await expect(place).toHaveValue('');
    const type = rows.first().locator('[data-preparation] select');
    await expect(type).toBeFocused();
    await belowHeader(page, type);
    expect((await type.boundingBox()).height).toBeGreaterThanOrEqual(44);
    await expect(amount).toHaveValue('6');
    await type.selectOption(es ? 'corn' : 'flour');
    await expect(jump).toBeHidden();
    await expect(page.locator('[data-pantry-for-dinner]')).toContainText('6');
    await page.reload();
    await expect(type).toHaveValue(es ? 'corn' : 'flour');
    await expect(amount).toHaveValue('6');
    await place.selectOption('freezer');
    await expect(rows.first().getByRole('textbox').nth(1)).toHaveValue('500 g');
    await expect(jump).toBeHidden();
  });

  test('wide servings and time shortcuts keep the next decision visible · ' + scale, async ({page}) => {
    await page.setViewportSize({width:1440, height:900});
    await page.goto(scale);
    await page.locator('.rs-shopping-summary a').click();
    await belowHeader(page, page.locator('#rs-ingredients'));
    await belowHeader(page, page.locator('[data-yield]'));
    await page.goto(trip);
    await page.locator('.ss-time-jump').click();
    await expect(page.locator('#ss-count-time')).toBeFocused();
    await belowHeader(page, page.locator('.ss-entry fieldset').last().locator('legend'));
  });
}
