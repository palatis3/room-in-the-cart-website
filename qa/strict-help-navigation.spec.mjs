import {test, expect} from '@playwright/test';
import {readFile} from 'node:fs/promises';
import {fileURLToPath} from 'node:url';

// Keep the browser's real cross-host navigation and load the Help files that ship from this repo.
async function useLocalHelp(page) {
  await page.route('https://help.roominthecart.com/**', async route => {
    const pathname = new URL(route.request().url()).pathname;
    const doc = /^\/(support|privacy)\/?$/.exec(pathname)?.[1];
    const types = {'/icon.png':'image/png',
      '/fonts/figtree-latin-wght-normal.woff2':'font/woff2'};
    if (!doc && !Object.hasOwn(types, pathname)) return route.fulfill({status:404});
    const file = doc ? '/' + doc + '/index.html' : pathname;
    await route.fulfill({contentType:doc ? 'text/html; charset=utf-8' : types[pathname],
      body:await readFile(new URL('../help-site/public' + file, import.meta.url))});
  });
}

for (const [lang, home, help, menu, list, plans, features] of [
  ['en','/','Help','Menu','/grocery-list/#worksheet','/free/#compare-plans','/features/#iphone-features'],
  ['es','/es/','Ayuda','Menú','/es/lista-del-super/#worksheet','/es/plan-gratis/#compare-plans','/es/funciones/#iphone-features'],
]) {
  test(lang + ' keeps website navigation when entering Help and reading a deep answer', async ({page}) => {
    await page.setViewportSize({width:320,height:680});
    await useLocalHelp(page);
    await page.goto(home);
    await page.locator('.site-menu > summary').click();
    await page.locator('.site-menu').getByRole('link',{name:help,exact:true}).click();
    await expect(page).toHaveURL(url=>url.hostname==='help.roominthecart.com' && url.pathname==='/support' && url.hash==='#'+lang);
    const bar=page.locator('.masthead');
    await expect(bar.locator('.help-quick:visible .list-shortcut')).toHaveAttribute('href','https://roominthecart.com'+list);
    await page.locator('.topics:visible a[href="#restore-'+lang+'"]').click();
    await expect(page.locator('#restore-'+lang+' .answer-copy')).toBeVisible();
    await expect.poll(()=>bar.evaluate(el=>Math.abs(el.getBoundingClientRect().top))).toBeLessThan(2);
    expect(await page.evaluate(()=>scrollY)).toBeGreaterThan(100);
    expect((await page.locator('#restore-'+lang).boundingBox()).y).toBeGreaterThanOrEqual((await bar.boundingBox()).height-1);
    const trigger=bar.locator('.help-menu:visible > summary');
    await expect(trigger).toHaveAccessibleName(menu);
    await trigger.click();
    const nav=bar.locator('.help-menu[open] nav');
    await expect(nav.locator('[aria-current=page]')).toHaveText(help);
    const tools = nav.locator('.help-tools');
    await tools.locator('summary').click();
    await expect(tools.getByRole('link')).toHaveCount(5);
    await expect(tools.getByRole('link').first()).toHaveAttribute('href', /#ingredient-dinners$/);
    await tools.locator('summary').click();
    for(const path of [plans, features]) await expect(nav.locator('a[href="https://roominthecart.com'+path+'"]')).toBeVisible();
    await trigger.focus();
    await page.keyboard.press('Escape');
    await expect(nav).toHaveCount(0);
    await expect(trigger).toBeFocused();
    await trigger.click();
    // Route the return trip to the local build without touching the public network.
    const target = new URL(plans, 'https://roominthecart.com');
    await page.route(target.origin+'/**', async route => {
      const path = new URL(route.request().url()).pathname;
      const file = path.endsWith('/') ? path+'index.html' : path;
      await route.fulfill({path:fileURLToPath(new URL('../dist'+file,import.meta.url))});
    });
    await nav.locator('a[href="https://roominthecart.com'+plans+'"]').click();
    await expect(page).toHaveURL(target.href);
    await page.waitForLoadState('load');
    await expect(page.locator('#compare-plans')).toBeInViewport();
  });
}
