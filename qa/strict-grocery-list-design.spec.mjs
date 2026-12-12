import {expect, test} from '@playwright/test';

const markets = [
  {home:'/', list:'/grocery-list/', name:'Grocery list'},
  {home:'/es/', list:'/es/lista-del-super/', name:'Lista del súper'},
];

for (const market of markets) {
  test('a shopper can reach the grocery entry controls on a small phone at ' + market.list, async ({page}) => {
    await page.setViewportSize({width:320, height:568});
    const banner = page.getByRole('banner');
    const form = page.locator('[data-quick-grocery]');
    const textbox = form.locator('input[name=grocery]');
    const submit = form.getByRole('button');
    for (const entry of ['direct', 'homepage shortcut']) {
      if (entry === 'direct') {
        await page.goto(market.list);
      } else {
        await page.goto(market.home);
        await banner.getByRole('link', {name:market.name, exact:true}).click();
        await expect(page).toHaveURL(url => url.pathname === market.list && url.hash === '#worksheet');
      }
      await expect(form).toBeVisible();
      await expect(textbox).toHaveAccessibleDescription(market.home === '/' ? /one item at a time/ : /un producto a la vez/);
      await page.evaluate(() => document.fonts.ready);
      const masthead = await banner.boundingBox();
      for (const control of [textbox, submit]) {
        await expect(control, entry).toBeInViewport({ratio:1});
        const box = await control.boundingBox();
        expect(box.y, entry).toBeGreaterThanOrEqual(masthead.y + masthead.height);
        expect(Math.min(box.width, box.height), entry).toBeGreaterThanOrEqual(44);
      }
      expect(await textbox.evaluate(el => parseFloat(getComputedStyle(el).fontSize))).toBeGreaterThanOrEqual(16);
      expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(320);
    }
  });
}
