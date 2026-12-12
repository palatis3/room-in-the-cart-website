import {test, expect} from '@playwright/test';

const pairs = [
  {es:false, period:'/iphone/weekly-grocery-budget/', pickup:'/grocery-pickup-shortages/', library:'/iphone/recipe-organizer/'},
  {es:true, period:'/es/iphone/presupuesto-semanal-del-super/', pickup:'/es/compra-del-super-incompleta/', library:'/es/iphone/organizador-de-recetas/'},
];

for (const {es, period, pickup, library} of pairs) {
  const language = es ? 'es-MX' : 'en-US';
  test('changing language keeps the weekly overview until a shopper picks another outcome · ' + language, async ({page}) => {
    await page.goto(period + '#budget-choices');
    const initial = page.locator('#as-planned');
    const other = page.locator('.site-header a[hreflang]');
    await expect(initial).toHaveAttribute('open','');
    // Reproduce a delayed initial event regardless of the parser's timing.
    await initial.dispatchEvent('toggle');
    await expect(other).toHaveAttribute('href', /#budget-choices$/);
    await page.locator('#apply summary').click();
    await expect(other).toHaveAttribute('href', /#apply$/);
    await initial.locator('summary').click();
    await expect(other).toHaveAttribute('href', /#as-planned$/);
    await other.click();
    await expect(page).toHaveURL(url => url.pathname === pairs[es ? 0 : 1].period && url.hash === '#as-planned');
    await expect(initial).toHaveAttribute('open','');
  });

  test('the high estimate and the canceled trip open directly with the correct total · ' + language, async ({page}) => {
    await page.setViewportSize({width:360,height:740});
    await page.goto(period + '#budget-choices');
    for (const [key, amount] of [['over-budget',es ? 'MXN 60':'USD 5'],['release',es ? 'MXN 640':'USD 50']]) {
      await page.locator('.period-jumps a[href="#' + key + '"]').click();
      const active = page.locator('#'+key);
      await expect(active).toHaveAttribute('open','');
      await expect(active.locator('summary')).toBeInViewport({ratio:1});
      await expect.poll(async () => active.evaluate(node => node.getBoundingClientRect().top >= document.querySelector('.site-header').getBoundingClientRect().bottom - 1)).toBe(true);
      await expect(active.locator('.period-result strong')).toHaveText(amount);
      await expect(active.locator('.period-result strong')).toBeInViewport();
      await expect(page.locator('.period-state:visible .period-balance b')).toHaveText(amount);
      await page.reload();
      await expect(active).toHaveAttribute('open','');
    }
  });
  test('the recipe and pickup links lead with the requested action or answer · ' + language, async ({page}) => {
    await page.setViewportSize({width:360,height:740});
    await page.goto(library);
    await page.locator('main a.button[href="#recipe-review"]').first().click();
    const steps = page.locator('#recipe-review .rg-save-steps li');
    await expect(steps.first()).toContainText(es ? 'Pega el mensaje' : 'Paste the message');
    await expect(steps.first()).toBeInViewport();
    await expect(steps).toHaveCount(3);
    await page.goto(pickup);
    const jump = page.locator('main a.button[href="#meal-count"]').first();
    await expect(jump).toContainText(es ? 'faltan seis tortillas' : 'six wraps are missing');
    await jump.click();
    const result = page.locator('#meal-count .pickup-shortage strong');
    await expect(result).toBeInViewport({ratio:1});
    await expect(result).toContainText(es ? 'seis tortillas' : 'six wraps');
    await expect(page.locator('#meal-count .pickup-amounts tbody tr')).toHaveCount(3);
  });
}

for (const [index,path] of ['/free/', '/es/plan-gratis/'].entries()) {
  test('large text leaves room for both App Store countries and a single return · ' + path, async ({page}) => {
    await page.setViewportSize({width:320,height:640});
    await page.goto(path);
    await page.addStyleTag({content:'html{font-size:200%!important}'});
    await expect(page.locator('html')).toHaveAttribute('data-return-strip', 'large-text');
    await page.locator('main a[href="#compare-plans"]').first().click();
    const options = page.locator('.plan-market label:visible');
    await expect(options).toHaveCount(2);
    await expect(page.locator('.floating-top:visible')).toHaveCount(1);
    await expect.poll(async () => options.evaluateAll(rows => {
      const header = document.querySelector('.site-header').getBoundingClientRect();
      const pear = document.querySelector('.floating-top').getBoundingClientRect();
      // A return link inside the header leaves the full screen below it usable.
      const floor = pear.bottom <= header.bottom ? innerHeight : pear.top - 2;
      return Math.round(Math.min(...rows.map(row => {
        const r = row.getBoundingClientRect();
        return Math.min(floor - r.bottom, r.top - header.bottom, r.height - 44);
      })));
    })).toBeGreaterThanOrEqual(-1);
    const option = options.nth(1-index);
    await option.click();
    await expect(option.locator('input')).toBeChecked();
    expect(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth)).toBeLessThanOrEqual(1);
  });
}

for (const [index,{library}] of pairs.entries()) {
  test('recipe steps and contact names stay readable on a 320px phone at double text · '+library, async ({page}) => {
    await page.setViewportSize({width:320,height:640});
    for (const [url, part] of [[library, '.rg-save-steps'],[index ? '/es/contacto/' : '/contact/', '.contact-address']]) {
      await page.goto(url);
      await page.addStyleTag({content:'html{font-size:200%!important}'});
      await expect(page.locator('html')).toHaveAttribute('data-return-strip','large-text');
      await page.evaluate(() => document.fonts.ready);
      const breaks = await page.locator(part).evaluate(element => {
        const tree = document.createTreeWalker(element,NodeFilter.SHOW_TEXT);
        const range = document.createRange();
        const split = [];
        for(let node=tree.nextNode();node;node=tree.nextNode()) {
          for (const word of node.data.matchAll(/\p{L}{5,}/gu)) {
            range.setStart(node,word.index);
            range.setEnd(node,word.index+word[0].length);
            if (new Set([...range.getClientRects()].filter(r=>r.width>0).map(r=>Math.round(r.top))).size>1) split.push(word[0]);
          }
        }
        return split;
      });
      expect(breaks).toEqual([]);
      if (part === '.contact-address') expect((await page.locator(part).textContent()).trim()).toBe('hello@roominthecart.com');
    }
  });
}
