import { expect, test } from '@playwright/test';
import { useLocalHelp } from './help-host.mjs';

const help = 'https://help.roominthecart.com';
const views = [
  ['/es/iphone/inventario-de-alimentos/', 360],
  ['/iphone/food-inventory/', 390],
  ['/es/funciones/', 390],
  ['/grocery-list/', 320],
  [help + '/support?lang=es#es', 360],
  [help + '/privacy?lang=en#en', 360],
];

test.use({hasTouch:true});

for (const [path, width] of views) {
  test('tapping just under the menu never activates the page behind it · ' + path, async ({page}) => {
    await useLocalHelp(page);
    await page.setViewportSize({width, height:780});
    await page.goto(path);
    await page.evaluate(() => document.fonts.ready);
    const origin = page.url();
    const menu = page.locator('.site-menu:visible');
    const open = menu.locator(':scope > summary');
    const panel = menu.locator('nav');
    await open.tap();
    await menu.locator('.nav-tools > summary').tap();
    const links = panel.locator('.nav-tools-links a');
    await expect(links.first()).toBeVisible();
    const bottom = await panel.evaluate(node => node.getBoundingClientRect().bottom);
    const point = {x:width/2, y:Math.ceil(bottom) + 6};
    // The old edge exposed a few pixels of a link. Mobile browsers snapped
    // the tap to that link even when the actual point landed on plain text.
    expect(await page.evaluate(({x,y}) => Boolean(document.elementFromPoint(x,y)
      ?.closest('.site-menu > summary')), point)).toBe(true);
    await page.touchscreen.tap(point.x,point.y);
    await expect(menu).not.toHaveAttribute('open', '');
    await expect(panel).toBeHidden();
    await expect(page).toHaveURL(origin);
    await expect(page.locator('dialog[open]')).toHaveCount(0);

    // The shade must disappear, including after a second open and close.
    await open.tap();
    await expect(menu.locator('.nav-tools')).not.toHaveAttribute('open','');
    await open.tap();
    await expect(panel).toBeHidden();
    expect(await page.evaluate(({x,y}) => !document.elementFromPoint(x,y)
      ?.closest('.site-menu'), point)).toBe(true);
  });
}

for (const lang of ['en','es']) {
  test('the Help result count heads the filtered questions across languages · ' + lang, async ({page}) => {
    await useLocalHelp(page);
    await page.goto(help + '/support?lang=' + lang + '#' + lang);
    const article = page.locator('article:visible');
    const search = article.getByRole('searchbox');
    const heading = article.locator('.answers h2').first();
    const category = article.locator('h2.category').first();
    const check = async language => {
      await expect(category).toBeHidden();
      const count = await article.locator('.answers > section:visible').count();
      expect(count).toBeGreaterThan(0);
      await expect(heading).toBeVisible();
      await expect(heading).toHaveAccessibleName(new RegExp('^' + count +
        (language === 'es' ? ' temas? de ayuda' : ' help topics?')));
      await expect(heading.getByRole('status')).toHaveCount(1);
      await expect(article.locator('.answers h3:visible').first()).toBeVisible();
    };
    await search.fill(lang === 'en' ? 'receipt' : 'ticket');
    await check(lang);
    await page.locator('.site-header .switch-lang:visible').click();
    const other = lang === 'en' ? 'es' : 'en';
    await expect(article).toHaveAttribute('lang', other);
    await check(other);
    await article.locator('.clear').click();
    await expect(search).toBeFocused();
    await expect(category).toBeVisible();
    await expect(article.locator('.answers > section:visible')).toHaveCount(27);
  });
}
