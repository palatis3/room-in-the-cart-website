import { test, expect } from '@playwright/test';
import { readFileSync } from 'node:fs';

const routes = JSON.parse(readFileSync(new URL('../tests/guide-routes.json', import.meta.url)));
const tools = [
  {
    path: '/tools/pantry-restock-checklist/', module: 'restock.mjs', anchor: '#restock-results',
    opening: '.restock-opening', control: '[data-restock-start]', ready: '[data-restock-editor]',
    example: '[data-restock-example-note]', hash: '#restock-results',
  },
  {
    path: '/tools/second-store-trip-calculator/', module: 'second-store.mjs', anchor: '.ss-result',
    opening: '.ss-loading', control: '[data-ss-start]', ready: '.ss-baskets',
    example: '[data-ss-fallback]', hash: '#worked-example',
  },
  {
    path: '/features/', module: 'feature-library.js', anchor: '.fl-start-actions a',
    opening: '.fl-search-wait', control: '#fl-search-input', ready: '.fl-search',
    example: '.fl-start-links a', hash: '#fl-featured-title',
  },
];

async function position(page, target) {
  return page.locator(target).first().evaluate(async el => {
    // WebKit can wait for the paused module before resolving fonts.ready.
    el.getBoundingClientRect();
    await Promise.all([...document.fonts].filter(f => f.status === 'loading').map(f => f.loaded));
    const {x, y, width} = el.getBoundingClientRect();
    return {x, y, width};
  });
}

for (const market of ['en-US','es-MX']) {
  for (const tool of tools) {
    const path = routes.find(pair => pair['en-US'].path === tool.path)[market].path;
    for (const width of [360,1440]) {
      test('opening a slow tool keeps its first target in place · ' + path + ' · ' + width, async ({page}) => {
        await page.setViewportSize({width, height: width === 360 ? 780 : 900});
        let release;
        const gate = new Promise(resolve => { release = resolve; });
        await page.route('**/' + tool.module, async route => {
          await gate;
          await route.continue();
        });
        try {
          await page.goto(path,{waitUntil:'commit'});
          await page.locator('footer').last().waitFor({state:'attached'});
          await expect(page.locator(tool.opening)).toBeVisible();
          await expect(page.locator(tool.control)).toBeHidden();
          const before = await position(page, tool.anchor);
          expect(before.width).toBeGreaterThan(0);
          release();
          await page.waitForLoadState('load');
          await expect(page.locator(tool.opening)).toBeHidden();
          await expect(page.locator(tool.control)).toBeVisible();
          await expect(page.locator(tool.ready)).toBeVisible();
          const after = await position(page, tool.anchor);
          expect(Math.abs(after.x - before.x)).toBeLessThan(2);
          expect(Math.abs(after.y - before.y)).toBeLessThan(2);
          if (tool.module === 'second-store.mjs') {
            // The subgrid must not give an empty validation message half a
            // row gap. Leave room for a real error as soon as one appears.
            const error = page.locator('#ss-split-error');
            await expect(error).toBeEmpty();
            expect(await error.evaluate(el => el.getBoundingClientRect().height)).toBe(0);
            await page.locator('#ss-split').fill('');
            await expect(error).toBeVisible();
            expect(await error.evaluate(el => el.getBoundingClientRect().top >=
              document.querySelector('#ss-split').getBoundingClientRect().bottom - 1)).toBe(true);
            await page.locator('#ss-split').fill('8');
            await expect(error).toBeHidden();
          }
          if (tool.path === '/features/') {
            const tasks = await page.locator('.fl-task li').count();
            await expect(page.locator('.fl-count')).toContainText('100');
            await expect(page.locator('.fl-count')).toContainText('· ' + tasks + ' ');
          } else {
            await expect(page.locator(tool.example)).toBeHidden();
          }
        } finally {
          release();
        }
      });
    }

    test('a blocked module still leaves a working example and navigation · ' + path, async ({page}) => {
      await page.setViewportSize({width:320,height:640});
      await page.route('**/' + tool.module, route => route.abort());
      await page.goto(path);
      await expect(page.locator(tool.opening)).toBeHidden();
      await expect(page.locator(tool.ready)).toBeHidden();
      await expect(page.locator(tool.example).first()).toBeVisible();
      if (tool.path === '/features/') {
        await expect(page.locator('.fl-feature')).toHaveCount(100);
        await page.locator(tool.example).first().click();
      } else {
        await page.locator(tool.control).click();
      }
      await expect(page).toHaveURL(url => url.hash === tool.hash);
      await expect(page.locator(tool.hash)).toBeInViewport();
    });
  }
}
