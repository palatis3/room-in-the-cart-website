import { expect, test } from '@playwright/test';

// Tap the visible control itself. Locator.click would scroll a partly covered
// button into view, hiding the extra swipe a shopper would need.
async function tapNearBottom(page, control, inset) {
  const {x,y} = await control.evaluate((el, inset) => {
    const before = el.getBoundingClientRect();
    window.scrollBy({top:before.top + before.height / 2 - innerHeight + inset, behavior:'instant'});
    const r = el.getBoundingClientRect();
    const x = r.left + r.width / 2, y = r.top + r.height / 2;
    if (!el.contains(document.elementFromPoint(x,y))) throw Error('Control is covered');
    return {x,y};
  }, inset);
  if (await page.evaluate(() => navigator.maxTouchPoints > 0)) await page.touchscreen.tap(x,y);
  else await page.mouse.click(x,y);
}

// Include the sticky bar and the reserved return strip in the usable viewport.
const clearOfChrome = async loc => {
  const box = await loc.evaluate(el => {
    const r = el.getBoundingClientRect(), root = document.documentElement;
    if (!r.width || !r.height) throw Error('Element has no size');
    const top = Math.max(0,document.querySelector('.site-header').getBoundingClientRect().bottom);
    const bottom = root.clientHeight - (parseFloat(getComputedStyle(root).scrollPaddingBottom) || 0);
    return {top:r.top - top, bottom:bottom - r.bottom};
  });
  expect(box.top, String(loc)).toBeGreaterThanOrEqual(-1);
  expect(box.bottom, String(loc)).toBeGreaterThanOrEqual(-1);
};

for (const es of [false,true]) {
  const locale = es ? 'es-MX' : 'en-US';
  const list = es ? '/es/lista-del-super/' : '/grocery-list/';
  const source = es ? '/es/iphone/organizador-de-recetas/' : '/iphone/recipe-organizer/';
  const tool = es ? '/es/herramientas/calculadora-de-porciones/' : '/tools/recipe-scaler/';

  for (const width of [320,360]) test(locale + ' · copy and close are visible after picking two cans · ' + width, async ({page}) => {
    await page.setViewportSize({width,height:width === 320 ? 640 : 780});
    await page.goto(list + '#worksheet');
    await page.evaluate(() => {
      Object.defineProperty(navigator,'clipboard',{value:{writeText:async s => { window.copied = s; }}});
      return document.fonts.ready;
    });
    const input = page.locator('#fg-grocery-name');
    await input.fill(es ? 'Frijoles' : 'Beans');
    await page.locator('input[name=amount]').fill(es ? '3 latas' : '3 cans');
    await input.press('Enter');
    await page.locator('[data-list-view=store]').click();
    await page.locator('[data-partial-for]').click();
    await page.locator('[data-pick-editor] input').fill('2');
    await page.locator('[data-pick-editor] [type=submit]').click();
    const show = page.locator('[data-show-pending]');
    await tapNearBottom(page, show, width === 360 ? 362 : 125);
    const expected = es ? 'Frijoles (1 lata)' : 'Beans (1 can)';
    const message = page.locator('#remaining-text');
    const copy = page.locator('[data-copy-pending]');
    const close = page.locator('[data-cancel-pending]');
    await expect(message).toBeFocused();
    await expect(message).toHaveValue(expected);
    await clearOfChrome(page.locator('[for=remaining-text]'));
    await clearOfChrome(message);
    await clearOfChrome(copy);
    await clearOfChrome(close);
    expect(await page.evaluate(() => window.copied)).toBeUndefined();
    await copy.click();
    const confirmation = page.locator('#remaining-preview [role=status]');
    await expect(confirmation).toContainText(es ? 'Listo' : 'Copied');
    await clearOfChrome(confirmation);
    await clearOfChrome(close);
    await close.click();
    await expect(show).toBeFocused();
    await clearOfChrome(show);
    // At large text the full review can be taller than a phone. Keep the
    // message in reach on open, then the outcome on copy.
    await page.addStyleTag({content:'html {font-size:200% !important}'});
    await show.click();
    await expect(message).toBeFocused();
    await clearOfChrome(message);
    await clearOfChrome(copy);
    await clearOfChrome(close);
    await copy.click();
    await expect(confirmation).toContainText(es ? 'Listo' : 'Copied');
    await clearOfChrome(confirmation);
  });

  test(locale + ' · see the missing ingredient and go straight from a recipe to its shelf price', async ({page}) => {
    await page.setViewportSize({width:393,height:852});
    await page.goto(tool);
    await page.evaluate(() => document.fonts.ready);
    await page.locator('[data-dinner-preset=half]').click();
    const gap = page.locator('[data-shortages]');
    await expect(gap).toContainText(es ? 'jitomate' : 'tomato');
    await clearOfChrome(gap);
    await clearOfChrome(page.locator('[data-total]').first());
    await page.locator('[data-transfer]').click();
    await page.locator('[data-open-list]').click();
    const quick = page.locator('[data-quick-estimate]');
    await expect(quick).toBeVisible();
    await clearOfChrome(quick);
    await clearOfChrome(page.locator('#worksheet tbody input[type=text]').first());
    await quick.click();
    const jump = page.locator('[data-import-price]');
    await expect(jump).toBeVisible();
    await clearOfChrome(jump);
    await jump.click();
    const price = page.locator('[data-trip-row] [data-price]').first();
    await expect(price).toBeFocused();
    await clearOfChrome(price);
  });

  test(locale + ' · saving soup shows the outcome and next step without scrolling', async ({page,browserName}) => {
    await page.setViewportSize(browserName === 'webkit' ? {width:360,height:780} : {width:1440,height:900});
    await page.goto(source + '#soup-example');
    await page.locator('#soup-example a').click();
    await page.locator('[data-six]').click();
    await page.locator('a[href="#rs-ingredients"]').first().click();
    const amounts = page.locator('[data-ingredients] [name=have]');
    await amounts.first().fill('0.5');
    await amounts.nth(1).fill('2');
    await amounts.nth(1).blur();
    const send = page.locator('[data-transfer]');
    await tapNearBottom(page, send, 125);
    const status = page.locator('[data-transfer-status]');
    const open = page.locator('[data-open-list]');
    await expect(open).toBeVisible();
    await expect(status).toContainText('2');
    await clearOfChrome(status);
    await clearOfChrome(open);
    await expect(send).toBeFocused();
    if (browserName === 'webkit') {
      const link = await open.boundingBox();
      await page.touchscreen.tap(link.x + link.width / 2, link.y + link.height / 2);
    } else {
      await send.press('Tab');
      await expect(open).toBeFocused();
      await open.press('Enter');
    }
    await expect(page).toHaveURL(url => url.pathname === list);
    await expect(page.locator('#worksheet tr[data-id^="recipe:"]')).toHaveCount(2);
  });

  test(locale + ' · a photo, a how-to and an invitation each signal where they lead', async ({page}) => {
    await page.setViewportSize({width:360,height:780});
    await page.goto(es ? '/es/del-ticket-a-la-despensa/' : '/receipt-to-pantry/');
    const zoom = page.locator('.fg-receipt-zoom');
    await expect(zoom).toHaveAccessibleName(es ? /Ampliar captura del iPhone/ : /Enlarge iPhone screenshot/);
    const label = zoom.locator(':scope > span');
    await expect(label).toBeVisible();
    expect((await label.boundingBox()).y).toBeLessThan((await zoom.locator('img').boundingBox()).y);
    await zoom.click();
    await expect(page.locator('#screen-dialog')).toBeVisible();
    await page.keyboard.press('Escape');
    await page.goto(es ? '/es/iphone/inventario-de-alimentos/' : '/iphone/food-inventory/');
    const how = page.locator('.food-actions a[href="#record-food"]');
    await expect(how).toContainText(es ? /Cómo.*iPhone/ : /How to.*iPhone/);
    await how.click();
    await expect(page.locator('#record-food h2')).toBeInViewport();
    await page.goto(es ? '/es/plan-gratis/' : '/free/');
    await page.locator('.plan-market [value=mx]').check();
    await page.locator('.plan-show-example input').check();
    const link = page.locator('.plan-invite');
    await expect(link).toBeVisible();
    await page.evaluate(() => document.fonts.ready);
    for (const width of [320,360,390]) {
      await page.setViewportSize({width,height:780});
      const sameLine = await link.locator('b').evaluate(arrow => {
        const text = arrow.previousSibling;
        const word = document.createRange();
        const end = text.textContent.trimEnd().length;
        word.setStart(text, end - 1);
        word.setEnd(text, end);
        const a = arrow.getBoundingClientRect(), b = word.getBoundingClientRect();
        return a.top < b.bottom && b.top < a.bottom;
      });
      expect(sameLine).toBe(true);
    }
    await link.click();
    await expect(page.locator('#cross-border-invite')).toHaveAttribute('open','');
  });

  test(locale + ' · the two desktop columns keep their headings below the sticky bar', async ({page}) => {
    await page.setViewportSize({width:1440,height:900});
    await page.goto((es ? '/es/plan-hogar/' : '/household/') + '#hh-invitation');
    await page.locator('#hh-invitation a[href="#hh-seats"]').click();
    await expect(page.locator('#hh-seats')).toHaveAttribute('open','');
    await clearOfChrome(page.locator('#hh-billing-title'));
    await clearOfChrome(page.locator('.hh-faq h3').first());
    await page.goto((es ? '/es/plan-de-comidas/' : '/meal-planner/') + '#ingredient-dinners');
    await page.locator('[data-personal-ingredients]').click();
    await page.locator('#wm-first-amount').fill('6');
    await expect(page.locator('[data-dinner-context]')).toBeVisible();
    await clearOfChrome(page.locator('#wm-match-heading'));
    await clearOfChrome(page.locator('[data-dinner-context]'));
  });

  test(locale + ' · the related recipe follows the soup even after an in-page jump', async ({page}) => {
    const back = page.locator('.rs-next a:visible').first();
    await page.goto(tool + '?recipe=lentil-soup#soup-servings');
    await page.locator('[data-six]').click();
    await page.locator('a[href="#rs-ingredients"]').first().click();
    await expect(back).toHaveAttribute('href',source + '#soup-example');
    await expect(back).toContainText('Elena');
    await back.click();
    await expect(page.locator('#soup-example')).toBeInViewport();
    for (const suffix of ['?recipe=tomato-eggs#card-servings','']) {
      await page.goto(tool + suffix);
      await expect(back).toHaveAttribute('href', (es ? '/es/recetas/' : '/recipes/') + '#recipe-card');
    }
  });
}
