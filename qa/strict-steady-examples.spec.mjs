import { expect, test } from '@playwright/test';
import { useLocalHelp } from './help-host.mjs';

for (const lang of ['es', 'en']) {
  const mx = lang === 'es';

  test(lang + ' · the next freezer field stays under the same finger as the first count is entered', async ({page}) => {
    await page.setViewportSize({width:360,height:800});
    await page.goto(mx ? '/es/inventario-de-despensa/' : '/pantry-inventory/');
    await page.locator('main a[href="#freezer-sheet"]').first().click();
    await expect(page.locator('#pantry-place')).toHaveValue('freezer');
    await page.evaluate(() => document.fonts.ready);
    const fields = page.locator('#worksheet > table tbody tr:visible').first().getByRole('textbox');
    const amount = fields.nth(1), reserve = fields.nth(3);
    await amount.evaluate(el => el.scrollIntoView({block:'center',behavior:'instant'}));
    await amount.click();
    const before = await reserve.boundingBox();
    const x = before.x + before.width / 2, y = before.y + before.height / 2;
    const target = () => reserve.evaluate((el,[x,y]) => document.elementFromPoint(x,y) === el,[x,y]);
    expect(await target()).toBe(true);
    await amount.pressSequentially(mx ? '500 g' : '16 oz');
    await expect(page.locator('[data-freezer-example]')).toBeHidden();
    await expect(page.locator('[data-pantry-location-count]')).toContainText('1');
    expect(Math.abs((await reserve.boundingBox()).y - before.y)).toBeLessThan(2);
    expect(await target()).toBe(true);
    if (await page.evaluate(() => navigator.maxTouchPoints)) await page.touchscreen.tap(x,y);
    else await page.mouse.click(x,y);
    await expect(reserve).toBeFocused();
    await expect(amount).toHaveValue(mx ? '500 g' : '16 oz');
  });

  test(lang + ' · dinner suggestions appear above the count without moving the active row', async ({page}) => {
    await page.setViewportSize({width:320,height:640});
    await page.goto((mx ? '/es/inventario-de-despensa/' : '/pantry-inventory/') + '#worksheet');
    const row = page.locator('#worksheet tbody tr').first();
    const amount = row.getByRole('textbox').nth(1);
    const next = page.locator('[data-counted-dinner]');
    await row.locator('[data-preparation=tortilla] select').selectOption(mx ? 'corn' : 'flour');
    await page.evaluate(() => document.fonts.ready);
    await expect(next).toBeHidden();
    await amount.evaluate(el => el.scrollIntoView({block:'center',behavior:'instant'}));
    await amount.click();
    const initial = (await amount.boundingBox()).y;
    await amount.fill('8');
    await expect(next).toBeVisible();
    await expect(page.locator('.fg-pantry-next > span')).toBeHidden();
    expect(Math.abs((await amount.boundingBox()).y - initial)).toBeLessThan(2);
    await amount.clear();
    await expect(next).toBeHidden();
    await expect(page.locator('.fg-pantry-next > span')).toBeVisible();
    expect(Math.abs((await amount.boundingBox()).y - initial)).toBeLessThan(2);
  });

  test(lang + ' · a two-line header still keeps the return pear out of the reading area', async ({page}) => {
    await useLocalHelp(page);
    await page.setViewportSize({width:320,height:640});
    const planner = mx ? '/es/plan-de-comidas/' : '/meal-planner/';
    for (const path of [planner + '#ingredient-dinners', 'support', 'privacy']) {
      const main = path.startsWith('/');
      await page.goto(main ? path : 'https://help.roominthecart.com/' + path + '?lang=' + lang + '#' + lang);
      await page.evaluate(async () => {
        document.documentElement.style.fontSize = '200%';
        await document.fonts.ready;
      });
      const add = page.locator('[data-add-food]');
      if (main) {
        await page.locator('[data-personal-ingredients]').click();
        await page.locator('#wm-first-amount').fill('4');
        await add.evaluate(el => scrollBy({top:el.getBoundingClientRect().top - innerHeight + 56,behavior:'instant'}));
      } else {
        await page.evaluate(() => scrollTo({top:920,behavior:'instant'}));
      }
      const up = page.locator('.floating-top:visible');
      await expect(up).toHaveAttribute('data-pear-slot','');
      await expect(up).toBeInViewport({ratio:1});
      const rect = await up.boundingBox();
      const header = page.getByRole('banner');
      expect(rect.y + rect.height).toBeLessThanOrEqual((await header.boundingBox()).height + 1);
      const hits = await header.locator('a:visible, summary:visible').evaluateAll((els,r) => els.filter(el => {
        const b = el.getBoundingClientRect();
        return b.bottom > r.y && b.top < r.y+r.height && b.right > r.x && b.left < r.x+r.width;
      }).map(el=>el.className),rect);
      expect(hits).toEqual([]);
      if (main) {
        const r = await add.boundingBox();
        const x = r.x+15, y = r.y+28;
        expect(await add.evaluate((el,[x,y]) => el.contains(document.elementFromPoint(x,y)), [x,y])).toBe(true);
        if (await page.evaluate(() => navigator.maxTouchPoints)) await page.touchscreen.tap(x,y);
        else await page.mouse.click(x,y);
        await expect(page.locator('.wm-food input')).toHaveCount(2);
      } else {
        await up.click();
        await expect.poll(() => page.evaluate(() => scrollY)).toBe(0);
      }
    }
  });

  test(lang + ' · both sides of the over-budget example clear the sticky header', async ({page}) => {
    await page.setViewportSize({width:1280,height:800});
    const path = mx ? '/es/iphone/presupuesto-semanal-del-super/' : '/iphone/weekly-grocery-budget/';
    await page.goto(path + '#budget-choices');
    await page.evaluate(() => document.fonts.ready);
    await page.locator('.period-jumps a[href="#over-budget"]').click();
    await expect(page.locator('#over-budget')).toHaveAttribute('open','');
    for (const s of ['.period-state:visible .period-balance b','#over-budget summary','#over-budget .period-result strong']) {
      const el = page.locator(s);
      await expect(el).toBeInViewport({ratio:1});
      expect((await el.boundingBox()).y).toBeGreaterThanOrEqual((await page.getByRole('banner').boundingBox()).height - 1);
    }
  });

  test(lang + ' · the comparison arrow stays with the tortilla link at phone sizes', async ({page}) => {
    await page.goto(mx ? '/es/iphone/historial-de-precios-del-super/' : '/iphone/grocery-price-book/');
    await page.evaluate(() => document.fonts.ready);
    const link = page.locator('[data-compare-book-packs]:visible').first();
    for (const width of [360,320]) {
      await page.setViewportSize({width,height:760});
      const aligned = await link.evaluate(el => {
        const arrow = el.querySelector('[aria-hidden]').getBoundingClientRect();
        const range = document.createRange();
        range.selectNodeContents(el.firstChild);
        return [...range.getClientRects()].some(r => r.width > 10 && r.bottom > arrow.top && r.top < arrow.bottom);
      });
      expect(aligned).toBe(true);
      expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(width);
    }
  });

  test(lang + ' · the two-store result includes the full totals heading in a side-by-side layout', async ({page}) => {
    await page.setViewportSize({width:1280,height:800});
    await page.goto(mx ? '/es/herramientas/conviene-ir-a-otra-tienda/' : '/tools/second-store-trip-calculator/');
    await page.evaluate(() => document.fonts.ready);
    await page.locator('.ss-actions a[href="#ss-result"]').click();
    await expect(page).toHaveURL(/#ss-result$/);
    await expect(page.locator('[data-ss-heading]')).toBeInViewport({ratio:1});
    const title = await page.locator('#ss-calc-title').boundingBox();
    expect(title.y).toBeGreaterThanOrEqual((await page.getByRole('banner').boundingBox()).height - 1);
  });
}
