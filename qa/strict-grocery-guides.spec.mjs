import { expect, test } from '@playwright/test';

for (const market of [
  {locale:'en-US', list:'/grocery-list/', shopping:'/iphone/grocery-shopping/', shared:'/iphone/shared-grocery-list/',
    prices:['$4.50', '$4.00'], paid:'$3.60', item:'Black tea'},
  {locale:'es-MX', list:'/es/lista-del-super/', shopping:'/es/iphone/compras-del-super/', shared:'/es/iphone/lista-del-super-compartida/',
    prices:['$40', '$36'], paid:'$32', item:'Té negro'},
]) {
  test('the iPhone examples return to the shopper’s own browser list in ' + market.locale, async ({page}) => {
    await page.setViewportSize({width:390, height:844});
    await page.goto(market.list + '#worksheet');
    const add = page.locator('#fg-grocery-name');
    await add.fill(market.item);
    await add.press('Enter');
    const names = page.locator('#worksheet > table tbody input[type=text]');
    const saved = async () => names.evaluateAll(fields => fields.map(input => input.value));
    await expect.poll(saved).toContain(market.item);
    for (const key of ['shopping','shared']) {
      const path = market[key];
      await page.locator('.fg-related-link[href="' + path + '"]').click();
      await expect(page).toHaveURL(url => url.pathname === path);
      const shot = page.locator('.grocery-shot a[data-zoom]');
      if (key === 'shared') {
        await expect(page.locator('.ks-hero .grocery-shot figcaption')).toContainText(market.locale === 'en-US' ? 'dated copy' : 'copia con fecha');
        await expect(page.locator('#copy .gg-share-art img')).toHaveAttribute('src', /grocery-pear-share[.]webp$/);
      }
      const prefix = '/screens/' + market.locale + '/grocery-' + key;
      await expect(shot.locator('img')).toHaveAttribute('src', new RegExp(prefix + '-350[.]webp$'));
      await shot.press('Enter');
      const large = page.locator('#screen-dialog img');
      await expect(large).toBeVisible();
      await expect(large).toHaveAttribute('src', new RegExp(prefix + '-900[.]webp$'));
      await page.keyboard.press('Escape');
      await expect(shot).toBeFocused();
      if (key === 'shopping') {
        await page.locator('#shopping-cans').selectOption('1');
        await expect(page.locator('[data-shop-short]')).toHaveText('2');
      } else {
        await expect(page.locator('#copy')).toContainText(market.locale === 'en-US' ? 'Preview list copy' : 'Vista previa de la lista');
        await page.locator('#sl-last').check();
        await expect(page.locator('#sl-bag-result strong:visible')).toHaveText(/3 (of|de) 3/);
      }
      await page.locator('.gg-return a[href$="#worksheet"]').click();
      await expect(page).toHaveURL(url => url.pathname + url.hash === market.list + '#worksheet');
      await expect.poll(saved).toContain(market.item);
    }
  });

  test('rice, pack prices and quantities keep whole words at double text size in ' + market.locale, async ({page}) => {
    await page.setViewportSize({width:320, height:640});
    for (const [url, selector] of [
      [market.shared + '#picking', '.sl-choose label'],
      [market.shopping + '#pack-title', '.gg-pack-options label, .shop-counts dt'],
    ]) {
      await page.goto(url);
      await page.evaluate(async () => {
        document.documentElement.style.fontSize = '200%';
        await document.fonts.ready;
      });
      const controls = page.locator(selector);
      await expect(controls.first()).toBeVisible();
      const split = await controls.evaluateAll(elements => elements.flatMap(control => {
        const walker = document.createTreeWalker(control, NodeFilter.SHOW_TEXT);
        const broken = [];
        for (let node = walker.nextNode(); node; node = walker.nextNode()) {
          for (const word of node.data.matchAll(/\S+/gu)) {
            const range = document.createRange();
            range.setStart(node, word.index);
            range.setEnd(node, word.index + word[0].length);
            if (new Set([...range.getClientRects()].map(r => Math.round(r.top))).size > 1) broken.push(word[0]);
          }
        }
        return broken;
      }));
      expect(split, url).toEqual([]);
      expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(320);
    }
  });

  test.describe('the shelf comparison works without JavaScript', () => {
    test.use({javaScriptEnabled:false, viewport:{width:320,height:660}});
    test('compare whole packs for 14 tortillas in ' + market.locale, async ({page}) => {
      await page.goto(market.shopping + '#pack-title');
      const options = page.getByRole('radio');
      const amount = page.locator('.gg-pack-result strong:visible');
      for (const i of [1,0,1]) {
        await options.nth(i).check();
        await expect(amount).toHaveText(market.prices[i]);
      }
      await expect(page.locator('.gg-price-lines dd').last()).toHaveText(market.paid);
      await expect(page.locator('[data-shop-instruction]')).toContainText(/Pick part|Agregar una parte/);
      await page.evaluate(async () => {
        document.documentElement.style.fontSize = '200%';
        await document.fonts.ready;
      });
      expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(320);
    });
  });
}
