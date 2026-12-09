import {test, expect} from '@playwright/test';

const markets = [
  {lang:'en-US', home:'/', shelf:'/tools/pantry-restock-checklist/', savings:'/tools/second-store-trip-calculator/', tie:'58', steps:['Warm two', 'Spoon warm', 'Add cabbage'], back:'Back to top'},
  {lang:'es-MX', home:'/es/', shelf:'/es/herramientas/que-falta-en-la-despensa/', savings:'/es/herramientas/conviene-ir-a-otra-tienda/', tie:'730', steps:['Calienta dos', 'Pon frijoles', 'Agrega col'], back:'Volver arriba'},
];

const fits = async page => {
  expect(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth)).toBeLessThanOrEqual(1);
};
async function noMotion(piece) {
  expect(await piece.evaluate(el => el.getAnimations({subtree:true}).length)).toBe(0);
}
for (const market of markets) {
  test('Kitchen art follows the shopping example, serving and feature position in ' + market.lang, async ({page}) => {
    await page.setViewportSize({width:390,height:844});
    await page.goto(market.home, {waitUntil:'networkidle'});
    const kitchen = () => page.evaluate(() => performance.getEntriesByType('resource')
      .filter(r => r.name.includes('/kitchen/')).map(r => r.name.split('/').pop()));
    expect(await kitchen()).not.toContain('cart.webp');
    expect(await kitchen()).not.toContain('plate.webp');
    expect(await kitchen()).not.toContain('shelf.webp');
    const cart = page.locator('.hp-cart');
    await cart.scrollIntoViewIfNeeded();
    await expect(cart).toHaveAttribute('data-painted', '');
    await expect.poll(kitchen).toEqual(expect.arrayContaining(['cart.webp','pair-1.webp']));
    await page.locator('[name=diners][value="5"]').check();
    await expect(cart).toHaveAttribute('data-pieces', '4');
    await expect(cart.locator('.hp-pair:visible')).toHaveCount(2);
    const link = await page.locator('[data-list-link]').getAttribute('href');
    const plate = page.locator('.taco-plate');
    await plate.evaluate(el => el.scrollIntoView({block:'center'}));
    await expect(plate).toHaveAttribute('data-painted','');
    await expect.poll(kitchen).toEqual(expect.arrayContaining(['beans.webp','garnish.webp','plate.webp']));
    for (const [i, instruction] of market.steps.entries()) {
      const radio = page.locator('[name=taco-step]').nth(i);
      await radio.check();
      await expect(page.locator('.taco-copy li:visible')).toContainText(instruction);
      await expect(plate.locator('span:visible')).toHaveCount(i);
      await expect(page.locator('[data-list-link]')).toHaveAttribute('href',link);
      await noMotion(plate);
    }
    await expect.poll(kitchen).toEqual(expect.arrayContaining(['pair-2.webp','beans.webp','garnish.webp','plate.webp']));
    const picker = page.locator('[data-example]');
    await picker.scrollIntoViewIfNeeded();
    const shelf = page.locator('.hf-cupboard');
    for (const index of [0,5,2]) {
      await picker.selectOption({index});
      await expect(shelf.locator('i:visible')).toHaveCount(index+1);
      await expect(page.locator('[data-position]')).toHaveText((index+1)+' / 6');
      await noMotion(shelf);
    }
    const pear = page.locator('.pear-return');
    await expect(pear).toHaveAccessibleName(new RegExp(market.back));
    await pear.focus();
    await pear.locator('img').evaluate(img => img.decode());
    await noMotion(pear);
    await pear.press('Enter');
    await expect(page.locator('#page-top')).toBeFocused();
    await fits(page);
  });

  test('Three shelf places count only usable food, including after reload in ' + market.lang, async ({page}) => {
    await page.setViewportSize({width:320,height:640});
    await page.goto(market.shelf);
    const summary = page.locator('[data-available-foods]');
    const jars = page.locator('.restock-snapshot i:visible');
    await expect(summary).toHaveText('2 / 3');
    await page.locator('#restock-3-incoming').fill('1');
    await expect(jars).toHaveCount(2);
    await page.locator('[data-restock-row]').nth(2).locator('[data-restock-receive]').click();
    await expect(summary).toHaveText('3 / 3');
    await page.locator('#restock-1-held').fill('3');
    await expect(jars).toHaveCount(2);
    await expect(page.locator('.restock-snapshot i').first()).toBeHidden();
    await page.reload();
    await expect(summary).toHaveText('2 / 3');
    await expect(page.locator('.restock-snapshot i').last()).toBeVisible();
    await page.locator('#restock-1-held').fill('4');
    await expect(page.locator('.restock-snapshot')).toBeHidden();
    await page.locator('#restock-1-held').fill('1');
    await expect(summary).toHaveText('3 / 3');
    await noMotion(page.locator('.restock-snapshot'));
    await fits(page);
  });

  test('Savings coins distinguish real savings, time, ties, losses and incomplete trips in ' + market.lang, async ({page}) => {
    await page.setViewportSize({width:320,height:640});
    await page.emulateMedia({colorScheme:'dark'});
    await page.goto(market.savings);
    const basket = page.locator('.savings-basket');
    async function coins(expected) {
      await expect(basket).toHaveAttribute('data-saves',String(expected));
      const painted = await basket.evaluate(el => getComputedStyle(el,'::after').backgroundImage);
      expect(painted.includes('coins.webp')).toBe(expected);
      await noMotion(basket);
      await fits(page);
    }
    await coins(true);
    await page.locator('#ss-one').fill(market.tie);
    await page.locator('#ss-count-time').uncheck();
    await coins(false);
    await page.locator('#ss-one').fill('0');
    await coins(false);
    await page.locator('#ss-one').fill('');
    await coins(false);
    await page.locator('[data-ss-reset]').click();
    await coins(true);
    await page.locator('#ss-hourly').fill('500');
    await coins(false);
    await page.locator('#ss-count-time').uncheck();
    await coins(true);
    await page.locator('#ss-check-window').check();
    await coins(false);
    await page.locator('#ss-available').fill('10');
    await coins(false);
    await page.locator('#ss-available').fill('15');
    await coins(true);
    await page.locator('#ss-complete').uncheck();
    await coins(false);
  });

  test('The recipe works at large text size without JavaScript in ' + market.lang, async ({browser}) => {
    const page = await browser.newPage({javaScriptEnabled:false,viewport:{width:320,height:640}});
    await page.goto(market.home);
    await page.evaluate(() => { document.documentElement.style.fontSize = '200%'; });
    await page.locator('[name=taco-step]').first().check();
    await expect(page.locator('.taco-copy li:visible')).toContainText(market.steps[0]);
    await expect(page.locator('.taco-plate')).toHaveCSS('background-image',/plate\.webp/);
    await fits(page);
    await page.close();
  });
}

test('Motion is brief, user controlled and stops when the visitor requests less', async ({page}) => {
  await page.emulateMedia({reducedMotion:'no-preference'});
  await page.goto('/');
  await page.locator('[name=diners][value="5"]').check();
  const pair = page.locator('.hp-pair').last();
  await expect(pair).toHaveCSS('animation-name','kitchen-settle');
  await expect(pair).toHaveCSS('animation-iteration-count','1');
  const pear = page.locator('.pear-return');
  await pear.focus();
  await expect(pear.locator('img')).toHaveCSS('animation-name','pear-wave');
  await page.emulateMedia({reducedMotion:'reduce'});
  await expect(pear.locator('img')).toHaveCSS('animation-name','none');
  await noMotion(page.locator('.hp-cart'));
});
