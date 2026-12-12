import {expect, test} from '@playwright/test';

const markets = [
  {page:'/pantry-inventory/', guide:'/iphone/food-inventory/', freezer:'Freezer', drawer:'Top drawer', added:'Corn', hero:'Count just the freezer'},
  {page:'/es/inventario-de-despensa/', guide:'/es/iphone/inventario-de-alimentos/', freezer:'Congelador', drawer:'Cajón de arriba', added:'Elote', hero:'Revisar solo el congelador'},
];

for (const market of markets) {
  test('counts and prints one storage place on ' + market.page, async ({page}) => {
    const errors = [];
    page.on('pageerror', error => errors.push(error.message));
    await page.setViewportSize({width:390,height:844});
    await page.goto(market.guide + '#freezer-inventory');
    await page.locator('#freezer-inventory a[href$="#freezer-sheet"]').click();
    const place = page.locator('#pantry-place');
    const all = page.locator('#worksheet > table > tbody > tr');
    const visible = all.filter({visible:true});
    await expect(place).toHaveValue('freezer');
    await expect(visible).toHaveCount(1);
    await page.locator('[data-add-line]').click();
    const added = visible.last().getByRole('textbox');
    await expect(added.first()).toBeFocused();
    await expect(added.nth(2)).toHaveValue(market.freezer);
    await added.first().fill(market.added);
    await added.nth(1).fill('4');
    await added.nth(3).fill('2');
    await added.nth(3).press('Tab');
    await expect(visible).toHaveCount(2);
    await expect(page.locator('[data-pantry-location-count]')).toContainText('1');
    await page.emulateMedia({media:'print'});
    await expect(visible).toHaveCount(1);
    await expect(visible.locator('.fg-print-value').first()).toHaveText(market.added);
    await expect(page.locator('[data-pantry-print-heading]')).toBeVisible();
    await expect(page.locator('[data-pantry-print-heading]')).toHaveText(market.freezer);
    await expect(page.locator('.fg-pantry-paper-rows tr:visible')).toHaveCount(3);
    await page.emulateMedia({media:'screen'});
    await place.selectOption('');
    await expect(visible).toHaveCount(7);
    await visible.last().getByRole('textbox').nth(2).fill(market.drawer);
    await visible.last().getByRole('textbox').nth(2).press('Tab');
    await place.selectOption({label:market.drawer});
    await expect(visible).toHaveCount(1);
    await expect(visible.getByRole('textbox').first()).toHaveValue(market.added);
    await page.reload();
    await place.selectOption({label:market.drawer});
    await expect(visible.getByRole('textbox').nth(3)).toHaveValue('2');
    await page.locator('a[href="#freezer-sheet"]').filter({hasText:market.hero}).click();
    await expect(place).toHaveValue('freezer');
    expect(errors).toEqual([]);
  });

  test('prints a blank freezer inventory without JavaScript on ' + market.page, async ({browser,baseURL}) => {
    const context = await browser.newContext({baseURL,javaScriptEnabled:false});
    const page = await context.newPage();
    await page.goto(market.page + '#freezer-sheet');
    await page.locator('.fg-blank-paper summary').click();
    await page.emulateMedia({media:'print'});
    await expect(page.locator('.fg-blank-paper tbody tr:visible')).toHaveCount(8);
    await expect(page.locator('#worksheet > table')).toBeHidden();
    await context.close();
  });
}

for (const market of markets) {
  test('offers the weekly menu for an unmatched freezer food on ' + market.page, async ({page}) => {
    const es = market.page.startsWith('/es/');
    await page.goto(market.page + '#freezer-sheet');
    const amount = page.locator('#worksheet > table > tbody tr:visible').getByRole('textbox').nth(1);
    await amount.fill('500 g');
    const link = page.locator('.fg-pantry-dinner');
    await expect(page.locator('[data-pantry-for-dinner]')).toContainText(es ? 'Verduras congeladas' : 'Frozen peas');
    await expect(link).toHaveAccessibleName(es ? 'Ver las cenas de la semana' : 'Browse this week’s dinners');
    await expect(link).toHaveAttribute('href', /#wm-plan-title$/);
    await link.click();
    await expect(page.locator('#weekly-menu')).toBeVisible();
    await expect(page.locator('#wm-plan-title')).toBeInViewport();
    await page.goBack();
    await page.locator('#pantry-place').selectOption('fridge');
    await page.locator('#worksheet > table > tbody tr:visible').getByRole('textbox').nth(1).fill('4');
    await expect(link).toHaveAttribute('href', /from=pantry#ingredient-dinners$/);
  });
}

for (const market of markets) {
  test('warns about impossible set-asides on a food outside the menu in ' + market.page, async ({page}) => {
    const es = market.page.startsWith('/es/');
    await page.setViewportSize({width:320,height:670});
    await page.goto(market.page + '#freezer-sheet');
    const row = page.locator('#worksheet > table > tbody tr:visible');
    const fields = row.getByRole('textbox');
    const bags = es ? ' bolsas' : ' bags';
    const message = row.locator('[data-reservation-warning]');
    await expect(row).toHaveAttribute('data-pantry-example','');
    await fields.nth(1).fill('2' + bags);
    await fields.nth(3).fill('3' + bags);
    await expect(message).toBeVisible();
    await expect(fields.nth(3)).toHaveAttribute('aria-invalid','true');
    await page.reload();
    await expect(fields.nth(3)).toHaveValue('3' + bags);
    await expect(message).toContainText(es ? 'Apartaste más' : 'You set aside more');
    await expect(page.locator('[data-pantry-for-dinner]')).toContainText(es ? 'Apartaste más' : 'You set aside more');
    await expect(fields.nth(3)).toHaveAccessibleDescription(es ? /Apartaste más/ : /You set aside more/);
    await expect(row).not.toHaveAttribute('data-pantry-example','');
    await fields.nth(3).fill('2' + bags);
    await expect(message).toBeHidden();
    await expect(fields.nth(3)).not.toHaveAttribute('aria-invalid','true');
    await fields.nth(3).fill('9 g');
    await expect(message).toBeHidden();
    await page.locator('#pantry-place').selectOption('');
    await expect(page.locator('[data-pantry-location-count]')).toContainText('1');
    await page.emulateMedia({media:'print'});
    await expect(row).toHaveCount(1);
    await expect(row.locator('.fg-print-value').nth(1)).toHaveText('2' + bags);
  });
}
