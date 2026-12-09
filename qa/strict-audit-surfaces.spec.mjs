import {test, expect} from '@playwright/test';

for (const [url, lang] of [['/', 'en-US'], ['/es/', 'es-MX']]) {
  test('the opening dinner link and interactive tortilla shortage work in ' + lang, async ({page}) => {
    await page.setViewportSize({width:390, height:844});
    await page.emulateMedia({reducedMotion:'reduce'});
    await page.goto(url);
    await page.evaluate(() => document.fonts.ready);
    const heading = page.locator('#hp-headline');
    await expect(heading).toHaveCSS('font-family', /Bitter/);
    await expect(heading).toHaveCSS('font-weight', '800');
    await expect(page.locator('body')).toHaveCSS('font-family', /Figtree/);
    const start = page.locator('.market-lead .market-primary');
    await expect(start).toBeInViewport({ratio:1});
    await expect(start).toHaveAttribute('href', '#dinner');
    await start.click();
    await expect(page.locator('#dinner')).toBeInViewport();
    const [food, controls, action] = await Promise.all(['.hp-recipe', '.hp-choices', '.hp-more'].map(s => page.locator(s).boundingBox()));
    expect(food.y + food.height).toBeLessThanOrEqual(controls.y + 1);
    expect(action.y).toBeGreaterThan(controls.y + controls.height);
    const cart = page.locator('.hp-cart');
    await expect(cart).toHaveAttribute('aria-hidden','true');
    for (const [people, lunch, amount] of [[4,true,2],[5,true,4],[5,false,2],[4,false,0]]) {
      await page.getByRole('radio',{name:String(people),exact:true}).check();
      await page.locator('.hp-hold input').setChecked(lunch);
      await expect(cart.locator('.hp-pair:visible')).toHaveCount(amount / 2);
      await expect(page.locator('[data-missing]')).toHaveText(String(amount));
      expect(await cart.evaluate(el => el.getAnimations({subtree:true}).length)).toBe(0);
    }
    await page.setViewportSize({width:320,height:640});
    await page.evaluate(() => { document.documentElement.style.fontSize='200%'; });
    await expect(cart).toBeHidden();
    await expect(page.locator('[data-enough]')).toBeVisible();
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(321);
  });

  test('a missing page offers the full localized directory including dinner, list and prices in ' + lang, async ({page}) => {
    await page.goto(url + 'no-such-dinner/');
    await page.locator('.missing-page .button').click();
    await expect(page.locator('html')).toHaveAttribute('lang',lang);
    await expect(page.locator('.fl-quick li a')).toHaveCount(3);
    await expect(page.locator('.fl-quick a[href*="ingredient-dinners"]')).toBeVisible();
  });
}
