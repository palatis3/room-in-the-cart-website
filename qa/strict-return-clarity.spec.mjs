import {test, expect} from '@playwright/test';
import {useLocalHelp} from './help-host.mjs';

for (const lang of ['en', 'es']) {
  const es = lang === 'es';
  const trip = es ? '/es/herramientas/conviene-ir-a-otra-tienda/' : '/tools/second-store-trip-calculator/';

  test('Privacy keeps a short email together and still wraps at larger text · ' + lang, async ({page}) => {
    await useLocalHelp(page);
    await page.goto('https://help.roominthecart.com/privacy?lang=' + lang + '#mexico-' + lang);
    const address = page.locator('article:visible .answers a[href^="mailto:"]');
    await expect(address.first()).toBeVisible();
    for (const [width, size] of [[360,100], [320,100], [390,100], [320,200], [360,200]]) {
      await page.setViewportSize({width, height:780});
      await page.evaluate(async scale => {
        document.documentElement.style.fontSize = scale + '%';
        document.body.getBoundingClientRect();
        await document.fonts.ready;
      }, size);
      const info = await address.evaluateAll(links => links.map(a => {
        const range = document.createRange();
        range.selectNodeContents(a);
        const rects = [...range.getClientRects()].filter(r => r.width > 0);
        return {
          target:a.href, text:a.textContent,
          lines:new Set(rects.map(r => Math.round(r.y))).size,
          fits:rects.length > 0 && rects.every(r => r.x >= 0 && r.right <= innerWidth + 1),
        };
      }));
      for (const row of info) {
        expect(row.text).toBe('hello@roominthecart.com');
        expect(row.target).toBe('mailto:' + row.text);
        expect(row.fits).toBe(true);
        if (size === 100) expect(row.lines, lang + ' ' + width).toBe(1);
        else expect(row.lines).toBeGreaterThan(1);
      }
    }
  });

  test('Help keeps the contact arrow beside the action at double text · ' + lang, async ({page}) => {
    await useLocalHelp(page);
    await page.setViewportSize({width:320,height:640});
    await page.goto('https://help.roominthecart.com/support?lang=' + lang);
    await page.evaluate(async () => {
      document.documentElement.style.fontSize='200%';
      document.body.getBoundingClientRect();
      await document.fonts.ready;
    });
    const result = await page.locator('article:visible .help-links .contact-shortcut').evaluate(a => {
      const arrow = a.querySelector('span').getBoundingClientRect();
      const range = document.createRange();
      range.selectNodeContents(a.firstChild);
      const last = [...range.getClientRects()].filter(r => r.width > 0).at(-1);
      return {fits:arrow.right <= innerWidth + 1, together:arrow.top < last.bottom && arrow.bottom > last.top};
    });
    expect(result).toEqual({fits:true, together:true});
  });

  test('View comparison points to an unconfirmed basket after all prices are filled · ' + lang, async ({page}) => {
    await page.setViewportSize({width:360,height:780});
    await page.goto(trip);
    const confirm = page.locator('#ss-complete');
    for (const [id,value] of Object.entries({one:'60',split:'53',distance:'6',rate:'2',fees:'0'})) {
      await page.locator('#ss-' + id).fill(value);
    }
    await expect(confirm).not.toBeChecked();
    const view = page.locator('.ss-actions a[href="#ss-result"]');
    await view.click();
    await expect(confirm).toBeFocused();
    await expect(page.locator('[data-ss-note]')).toContainText(es ? /marca la casilla/i : /check the box/i);
    await expect(page.locator('[data-ss-result="cash"]')).toHaveText('—');
    await expect(confirm).toBeInViewport();
    await confirm.check();
    await view.click();
    await expect(page.locator('#ss-result')).toBeInViewport();
    await expect(page.locator('#ss-outcome')).toContainText((es ? 'MXN' : 'USD')+' 5.00');
    await expect(page.locator('#ss-one')).toHaveValue('60');
    await expect(page.locator('#ss-split')).toHaveValue('53');
  });
}
