import {test, expect} from '@playwright/test';

for (const [url, lang] of [['/', 'en-US'], ['/es/', 'es-MX']]) {
  test('the first view gives the meal, shortage and ingredient finder distinct places in ' + lang, async ({page}) => {
    await page.setViewportSize({width:390, height:844});
    await page.emulateMedia({reducedMotion:'reduce'});
    await page.goto(url);
    await page.evaluate(() => document.fonts.ready);
    const heading = page.locator('#hp-headline');
    await expect(heading).toHaveCSS('font-family', /Figtree/);
    expect(Number(await heading.evaluate(h => getComputedStyle(h).fontWeight))).toBeGreaterThanOrEqual(650);
    await expect(heading.locator('em')).toHaveCSS('font-style','normal');
    for (const css of ['.hp-recipe img', '[data-list-link]', '.hp-more a']) {
      await expect(page.locator(css)).toBeInViewport({ratio:1});
    }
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
