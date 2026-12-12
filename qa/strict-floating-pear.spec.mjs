import {expect, test} from '@playwright/test';
import {useLocalHelp} from './help-host.mjs';

for (const [lang,root,directory,guideName,backName,trip] of [
  ['en','/','/features/','Guides','Back to top','/tools/second-store-trip-calculator/'],
  ['es','/es/','/es/funciones/','Guías','Volver arriba','/es/herramientas/conviene-ir-a-otra-tienda/'],
]) {
  test(lang + ' · return uses one small floating pear with no bar on either host', async ({page}) => {
    await useLocalHelp(page);
    await page.setViewportSize({width:360,height:740});
    const up = page.getByRole('link',{name:backName,exact:true});
    for (const url of [root, directory, 'https://help.roominthecart.com/support?lang=' + lang + '#' + lang,
      'https://help.roominthecart.com/privacy?lang=' + lang + '#' + lang]) {
      await page.goto(url);
      await page.evaluate(() => document.fonts.ready);
      await expect(up).toHaveCount(0);
      await page.evaluate(() => scrollTo({top:document.body.scrollHeight*.45,behavior:'instant'}));
      await expect(up).toHaveCount(1);
      await expect(up).toBeInViewport({ratio:1});
      await expect(up).toHaveCSS('position','fixed');
      const icon = up.locator('img');
      await icon.evaluate(img => img.decode());
      expect(await icon.evaluate(img => [img.naturalWidth,img.naturalHeight])).toEqual([168,158]);
      const sample = await up.evaluate(button => {
        const box = button.getBoundingClientRect();
        const bar = getComputedStyle(document.body,'::after');
        const points = [.26,.5,.8].map(x => document.elementFromPoint(innerWidth*x,box.top + box.height/2));
        return {
          strip: bar.position === 'fixed' && bar.content !== 'none' && parseFloat(bar.width) > innerWidth*.7,
          blocked: points.some(el => el && getComputedStyle(el).position === 'fixed' &&
            el.getBoundingClientRect().width > innerWidth*.7),
          clickable: button.contains(document.elementFromPoint(box.x+box.width/2, box.y+box.height/2)),
          size:[box.width,box.height],
        };
      });
      expect(sample.strip).toBe(false);
      expect(sample.blocked).toBe(false);
      expect(sample.clickable).toBe(true);
      for (const size of sample.size) {
        expect(size).toBeGreaterThanOrEqual(44);
        expect(size).toBeLessThanOrEqual(56);
      }
      await up.click();
      await expect.poll(() => page.evaluate(() => scrollY)).toBeLessThan(2);
      await expect(page.locator(url.startsWith('/') ? '#page-top' : 'article#'+lang)).toBeFocused();
    }
  });

  test(lang + ' · long task names, plan labels and Help titles leave room for the pear', async ({page}) => {
    await useLocalHelp(page);
    for (const [url,selector] of [[directory,'.fl-feature summary :is(h3,.fl-access)'],
      ['https://help.roominthecart.com/support?lang=' + lang + '#' + lang,'.answers .answer > summary h3']]) {
      await page.goto(url);
      await page.evaluate(() => document.fonts.ready);
      for (const width of [320,390,420]) {
        await page.setViewportSize({width,height:740});
        const up = page.getByRole('link',{name:backName,exact:true});
        const labels = page.locator(selector + ':visible');
        expect(await labels.count()).toBeGreaterThan(25);
        const row = labels.nth(15);
        await row.evaluate(el=>{
          const r=el.getBoundingClientRect();
          scrollBy({top:r.bottom-innerHeight+26,behavior:'instant'});
        });
        await expect(up).toBeInViewport({ratio:1});
        await expect(up).toHaveAttribute('data-pear-slot','');
        const r = await up.boundingBox();
        const overlap = await labels.evaluateAll((list,pear) => {
          const edge = document.querySelector('.site-header').getBoundingClientRect().bottom;
          return list.filter(label => {
            const box = label.getBoundingClientRect();
            return box.right > pear.x && box.left < pear.x+pear.width &&
              box.bottom > Math.max(edge,pear.y) && Math.max(edge,box.top) < pear.y+pear.height;
          }).map(label=>label.outerHTML.slice(0,65));
        }, r);
        expect(overlap).toEqual([]);
        await expect(row).toBeInViewport();
        expect(await page.evaluate(()=>document.documentElement.scrollWidth)).toBe(width);
      }
    }
  });

  test(lang + ' · the return link works even if its illustration cannot load', async ({page}) => {
    await page.route('**/pear-up.webp',route=>route.abort());
    await page.goto(root);
    await page.evaluate(()=>scrollTo(0,document.body.scrollHeight));
    const up = page.getByRole('link',{name:backName,exact:true});
    await expect(up.locator('span')).toBeVisible();
    await expect(up.locator('img')).toBeHidden();
    await up.click();
    await expect(page.locator('#page-top')).toBeFocused();
    await expect.poll(()=>page.evaluate(()=>scrollY)).toBe(0);
  });

  test(lang + ' · the pear makes room for a small checkbox and a shopper can toggle it', async ({page}) => {
    await page.setViewportSize({width:320,height:670});
    await page.goto(trip);
    const box = page.locator('#ss-count-time');
    await expect(box).toBeChecked();
    const up = page.getByRole('link',{name:backName,exact:true});
    await page.evaluate(() => document.fonts.ready);
    await box.evaluate(node => {
      const r = node.getBoundingClientRect();
      scrollBy({top:r.top+r.height/2-(innerHeight-32),behavior:'instant'});
    });
    await expect(up).toBeInViewport({ratio:1});
    await expect.poll(() => box.evaluate(node => {
      const r = node.getBoundingClientRect();
      return document.elementFromPoint(r.x+r.width/2,r.y+r.height/2) === node;
    })).toBe(true);
    // A pointer should hit the original center, without Playwright scrolling the field first.
    const target = await box.boundingBox();
    await page.mouse.click(target.x+target.width/2,target.y+target.height/2);
    await expect(box).not.toBeChecked();
    await expect(up).toBeVisible();
    await page.emulateMedia({forcedColors:'active'});
    if (await page.evaluate(() => matchMedia('(forced-colors: active)').matches)) {
      await expect(up.locator('span')).toBeVisible();
      await expect(up.locator('img')).toBeHidden();
    }
  });

  test(lang + ' · Guides opens the task index and escapes a prior search', async ({page}) => {
    await useLocalHelp(page);
    // The Help host uses absolute return URLs. Route them to the candidate
    // site so a live deployment cannot produce a misleading pass or failure.
    await page.route('https://roominthecart.com/**',async route => {
      const url = new URL(route.request().url());
      const response = await page.request.get(url.pathname+url.search);
      await route.fulfill({response});
    });
    for (const width of [1152,320]) {
      await page.setViewportSize({width,height:780});
      await page.goto(width === 320 ? 'https://help.roominthecart.com/support?lang=' + lang + '#' + lang : root);
      const header = page.locator('.site-header');
      await page.evaluate(() => document.fonts.ready);
      const menu = header.locator('.site-menu:visible > summary');
      const openGuides = async () => {
        if (width === 320) await menu.click();
        await header.getByRole('link',{name:guideName,exact:true}).click();
        await expect(page).toHaveURL(new RegExp(directory + '#fl-other-title$'));
        await expect(page.locator('#fl-other-title')).toBeInViewport({ratio:1});
        await expect(page.locator('#task-batch')).toBeVisible();
        await expect(page.locator('#task-period')).toBeVisible();
      };
      await expect(header).toHaveCSS('position','sticky');
      expect((await header.boundingBox()).height).toBeLessThan(86);
      await openGuides();
      const input = page.locator('#fl-search-input');
      await input.fill('unrelated-xyz');
      await expect(page.locator('[data-no-results-links]')).toBeVisible();
      await openGuides();
      await expect(input).toHaveValue('');
      await expect(page.locator('#fl-other-title')).toBeFocused();
      await expect(page.locator('.fl-feature:visible')).toHaveCount(100);
    }
  });
}
