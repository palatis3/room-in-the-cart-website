import {expect, test} from '@playwright/test';
import {defaultGroceryAisle} from '../src/assets/grocery-aisles.mjs';
import {readFileSync} from 'node:fs';

const {destinations} = JSON.parse(readFileSync(new URL('./feature-directory-baseline.json', import.meta.url)));
const markets = [
  {locale:'en-US', list:'/grocery-list/', month:'#mexico-monthly-pantry', beans:'Black beans', amount:'3 cans', remaining:'1 can', aisle:'Canned food', milk:'Milk'},
  {locale:'es-MX', list:'/es/lista-del-super/', month:'#despensa-mensual', beans:'Frijoles negros', amount:'3 latas', remaining:'1 lata', aisle:'Abarrotes', milk:'Leche'},
];

async function item(page, name) {
  const quick = page.locator('#fg-grocery-name');
  await quick.fill(name);
  await quick.press('Enter');
}

for (const m of markets) {
  const home = m.locale === 'es-MX' ? '/es/' : '/';
  const inputs = '#worksheet > table tbody input[type=text]';
  const open = async page => {
    await page.goto(home);
    await page.locator('header .list-shortcut:visible').click();
    await expect(page).toHaveURL(url => url.pathname === m.list && url.hash === '#worksheet');
    await page.evaluate(() => document.fonts.ready);
  };

  test('Sample groceries stay distinct from a personal list in ' + m.locale, async ({page}) => {
    const other = markets.find(other => other !== m);
    const es = m.locale === 'es-MX';
    const names = es ? ['Frijol seco','Arroz crudo','Avena','Tortillas','Huevo','Leche'] :
      ['Dry beans','Uncooked rice','Oats','Tortillas','Eggs','Milk'];
    for (const food of names) expect(defaultGroceryAisle(m.locale,food)).toBeTruthy();
    await page.goto(other.list + '#store-mode');
    await expect(page.locator('[data-store-id]').first()).toBeVisible();
    await page.goto(m.list + '#worksheet');
    await expect(page.locator(inputs).first()).toHaveValue(es ? 'Limones' : 'Limes');
    await page.locator('[data-quick-estimate]').click();
    await expect(page.locator('[data-entry-note]')).toContainText(es ? 'lista de ejemplo' : 'sample list');
    await page.goBack();
    await item(page,m.beans);
    await page.goto(other.list + '#worksheet');
    await expect(page.locator(inputs).first()).toHaveValue(m.beans);
  });

  test('Return to the clicked guide and keep the list heading visible on mode change in ' + m.locale, async ({page}) => {
    await page.setViewportSize({width:390,height:844});
    await open(page);
    await item(page,m.milk);
    await page.locator('[data-list-view=store]').click();
    const visibleBelowNav = loc => loc.evaluate(el =>
      el.getBoundingClientRect().top >= document.querySelector('.site-header').getBoundingClientRect().bottom - 1);
    await expect.poll(() => visibleBelowNav(page.locator('#worksheet-title'))).toBeTruthy();
    await page.locator('[data-list-view=edit]').click();
    const link = page.locator('.fg-related-link.trip-pantry');
    await link.click();
    await expect(page).toHaveURL(url => url.pathname === destinations['task-pantry'][m.locale].split('#')[0]);
    await page.goBack();
    await expect(link).toBeInViewport({ratio:1});
    await expect.poll(() => visibleBelowNav(link)).toBeTruthy();
    await expect(page.locator(inputs).first()).toHaveValue(m.milk);
  });

  test('Store mode keeps the amount and focused checkbox visible at 200% text in ' + m.locale, async ({page}) => {
    await page.setViewportSize({width:320,height:640});
    await page.goto(m.list + '#store-mode');
    await page.evaluate(() => {document.documentElement.style.fontSize = '200%';});
    // A single letter on its own line can still fit the page's scroll width.
    for (const selector of ['.trip-shared strong', '.trip-partial h2', '[data-store-progress]']) {
      const broken = await page.locator(selector).evaluate(el => {
        const text = document.createTreeWalker(el, NodeFilter.SHOW_TEXT);
        const range = document.createRange();
        while (text.nextNode()) {
          for (const word of text.currentNode.textContent.matchAll(/[a-záéíóúñü]+/giu)) {
            range.setStart(text.currentNode, word.index);
            range.setEnd(text.currentNode, word.index + word[0].length);
            if (new Set([...range.getClientRects()].map(r => Math.round(r.top))).size > 1) return word[0];
          }
        }
        return null;
      });
      expect(broken, selector).toBeNull();
    }
    const amount = page.locator('[data-partial-for]').first();
    expect((await amount.boundingBox()).width).toBeGreaterThan(185);
    expect((await amount.boundingBox()).height).toBeLessThan(190);
    await amount.click();
    const field = page.locator('[data-pick-editor] input');
    await field.fill('1');
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(320);
    const save = page.locator('[data-pick-editor] button[type=submit]');
    expect((await save.boundingBox()).height).toBeLessThan(190);
    await field.press('Enter');
    const box = page.locator('[data-store-id]').first();
    await expect(box).toBeFocused();
    await expect(box).toBeInViewport({ratio:1});
    const sample = page.locator('#example tbody td').first();
    expect((await sample.boundingBox()).width).toBeGreaterThan(165);
  });

  test('The list shortcut exposes the trip actions and keeps manual entries in ' + m.locale, async ({page}) => {
    await page.setViewportSize({width:390,height:844});
    await open(page);
    const month = page.locator('[data-quick-month]');
    const prices = page.locator('[data-quick-estimate]');
    for (const action of [month, prices, page.locator('[data-quick-pending]')]) {
      await expect(action).toBeInViewport({ratio:1});
      expect((await action.boundingBox()).height).toBeGreaterThanOrEqual(44);
    }
    await item(page, m.beans);
    await page.locator(inputs).nth(1).fill(m.amount);
    await month.click();
    await expect(page).toHaveURL(url => url.hash === m.month);
    await expect(page.locator('#mes-personas')).toBeInViewport();
    await expect(page.locator('#worksheet')).toBeHidden();
    await page.goBack();
    await expect(page.locator(inputs).nth(1)).toHaveValue(m.amount);
    await prices.click();
    await expect(page.locator('[data-trip-row] [data-item]').first()).toHaveValue(m.beans);
    await page.goBack();
    await expect(page.locator(inputs).nth(1)).toHaveValue(m.amount);
  });

  test('Print the remaining groceries without app examples and keep cart progress in ' + m.locale, async ({page}) => {
    await page.setViewportSize({width:390,height:844});
    await page.goto(m.list + '#worksheet');
    await page.evaluate(() => {
      window.printCount = 0;
      window.print = () => { window.printCount++; };
    });
    await item(page, m.beans);
    const fields = page.locator(inputs);
    await fields.nth(1).fill(m.amount);
    await fields.nth(2).fill(m.aisle);
    await item(page,m.milk);
    await page.locator('[data-list-view=store]').click();
    const meter = page.locator('[data-cart-meter]');
    await expect(meter).toHaveAttribute('max','2');
    await page.locator('[data-partial-for]').first().click();
    await page.locator('[data-pick-editor] input').fill('2');
    await page.locator('[data-pick-editor] button[type=submit]').click();
    await expect(meter).toHaveAttribute('value','0');
    await page.locator('#store-mode li').filter({hasText:m.milk}).getByRole('checkbox').check();
    await expect(meter).toHaveAttribute('value','1');
    await expect(page.locator('[data-store-progress]')).toContainText(m.remaining);
    await page.locator('[data-list-view=edit]').click();
    for (const [selector, count] of [['[data-quick-pending]',1],['[data-print-guide]',2]]) {
      await page.locator(selector).click();
      expect(await page.evaluate(() => window.printCount)).toBe(count);
      await page.emulateMedia({media:'print'});
      const lines = page.locator('#worksheet tbody tr:visible');
      await expect(lines).toHaveCount(count);
      await expect(lines.first()).toContainText(count === 1 ? m.remaining : m.amount);
      await expect(page.locator('.grocery-proof')).toBeHidden();
      await expect(page.locator('main img:visible,main button:visible,main a:visible')).toHaveCount(0);
      await page.emulateMedia({media:'screen'});
      await page.evaluate(() => window.dispatchEvent(new Event('afterprint')));
    }
    await expect(fields.nth(1)).toHaveValue(m.amount);
    await page.locator('[data-list-view=store]').click();
    await page.reload();
    await expect(meter).toHaveAttribute('value','1');
    await page.locator('[data-store-undo]').click();
    await expect(meter).toHaveAttribute('value','0');
  });

  test('Grocery entry remains wide enough for a named item on desktop and compact screens in ' + m.locale, async ({page}) => {
    await page.goto(m.list);
    for (const width of [1440,1024,768,390,320]) {
      await page.setViewportSize({width,height:844});
      await page.evaluate(() => document.fonts.ready);
      const field = page.locator('#fg-grocery-name');
      const bounds = await field.boundingBox();
      expect(bounds.width, String(width)).toBeGreaterThanOrEqual(width >= 1200 ? 340 : 155);
      expect(bounds.height).toBeGreaterThanOrEqual(44);
      expect(await field.evaluate(el => el.scrollWidth <= el.clientWidth + 1)).toBe(true);
    }
    await page.evaluate(() => { document.documentElement.style.fontSize = '200%'; });
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(320);
    const entry = page.locator('.fg-quick-fields button');
    expect((await entry.boundingBox()).height).toBeLessThan(145);
    for (const control of ['.ks-evidence a[data-zoom] > span','[data-sheet-estimate]']) {
      expect((await page.locator(control).first().boundingBox()).height).toBeLessThan(220);
    }
    for (const button of await page.locator('[data-trip-tools] > *').all()) {
      expect(await button.evaluate(el => el.scrollWidth - el.clientWidth)).toBeLessThanOrEqual(1);
    }
  });

  test('All six grocery destinations carry a localized, zoomable example in ' + m.locale, async ({page}) => {
    await page.setViewportSize({width:390,height:844});
    for (const task of ['list','shopping','shared','pantry','estimate','restock']) {
      await page.goto(destinations['task-'+task][m.locale]);
      const shot = page.locator('.grocery-shot');
      const link = shot.locator('a[data-zoom]');
      const stem = '/screens/' + m.locale + '/grocery-' + task;
      await expect(shot.locator('figcaption')).toHaveText(/.{20}/);
      await expect(link.locator('img')).toHaveAttribute('src',new RegExp(stem + '-350[.]webp$'));
      await link.press('Enter');
      const viewer = page.locator('#screen-dialog img');
      await expect(viewer).toBeVisible();
      await expect(viewer).toHaveAttribute('src',new RegExp(stem + '-900[.]webp$'));
      await expect.poll(() => viewer.evaluate(img => img.naturalWidth)).toBe(900);
      await page.keyboard.press('Escape');
      await expect(link).toBeFocused();
    }
  });
}
