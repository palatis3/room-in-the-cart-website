import {test, expect} from '@playwright/test';

const markets = [
  {lang:'en-US', home:'/', shelf:'/tools/pantry-restock-checklist/', savings:'/tools/second-store-trip-calculator/', tie:'58', back:'Back to top'},
  {lang:'es-MX', home:'/es/', shelf:'/es/herramientas/que-falta-en-la-despensa/', savings:'/es/herramientas/conviene-ir-a-otra-tienda/', tie:'730', back:'Volver arriba'},
];

const fits = async page => {
  expect(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth)).toBeLessThanOrEqual(1);
};
async function noMotion(piece) {
  expect(await piece.evaluate(el => el.getAnimations({subtree:true}).length)).toBe(0);
}
for (const market of markets) {
  test('Three shelf places count only usable food, including after reload in ' + market.lang, async ({page}) => {
    await page.setViewportSize({width:320,height:640});
    await page.goto(market.shelf);
    const summary = page.locator('[data-available-foods]');
    const jars = page.locator('.restock-snapshot i:visible');
    await expect(summary).toHaveText('2 / 3');
    await page.locator('#restock-3-incoming').fill('1');
    await expect(jars).toHaveCount(0);
    await expect(summary).toHaveText('0 / 1');
    await page.locator('[data-restock-row]').nth(2).locator('[data-restock-receive]').click();
    await expect(summary).toHaveText('1 / 1');
    await page.locator('#restock-1-held').fill('3');
    await expect(jars).toHaveCount(1);
    await expect(page.locator('.restock-snapshot i').first()).toBeHidden();
    await page.reload();
    await expect(summary).toHaveText('1 / 2');
    await expect(page.locator('.restock-snapshot i').last()).toBeVisible();
    await page.locator('#restock-1-held').fill('4');
    await expect(page.locator('.restock-snapshot')).toBeHidden();
    await page.locator('#restock-1-held').fill('1');
    await expect(summary).toHaveText('2 / 2');
    await page.locator('#restock-2-shelf').fill('3');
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

  test('the overview stays readable at large text size without JavaScript in ' + market.lang, async ({browser, baseURL}) => {
    const page = await browser.newPage({baseURL, javaScriptEnabled:false, viewport:{width:320,height:640}});
    try {
      await page.goto(market.home);
      await page.evaluate(() => { document.documentElement.style.fontSize = '200%'; });
      const screen = page.locator('.overview-screen');
      await screen.scrollIntoViewIfNeeded();
      await expect(screen).toBeInViewport();
      await fits(page);
    } finally {
      await page.close();
    }
  });

  test('the footer return respects reduced motion and supports the keyboard in ' + market.lang, async ({page}) => {
    await page.emulateMedia({reducedMotion:'no-preference'});
    await page.goto(market.home);
    const pear = page.locator('.footer-pear');
    await pear.scrollIntoViewIfNeeded();
    await expect(pear).toHaveAttribute('aria-hidden','true');
    await expect(pear.locator('a,button,[tabindex]')).toHaveCount(0);
    const image = pear.locator('img');
    await image.evaluate(img => img.decode());
    await pear.hover();
    await expect(image).toHaveCSS('animation-name','pear-wave');
    await expect(image).toHaveCSS('animation-iteration-count','1');
    await page.emulateMedia({reducedMotion:'reduce'});
    await expect(image).toHaveCSS('animation-name','none');
    await noMotion(pear);
    const up = page.getByRole('link', {name:market.back, exact:true});
    await expect(up).toHaveCount(1);
    await expect(up).toHaveClass('floating-top');
    await expect(up).toHaveText('↑');
    await up.press('Enter');
    await expect(page.locator('#page-top')).toBeFocused();
  });
}
