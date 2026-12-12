import { expect, test } from '@playwright/test';

const markets = [
  { home: '/', list: '/grocery-list/', dinner: '/meal-planner/', label: 'Grocery list', launch: 'no launch date' },
  { home: '/es/', list: '/es/lista-del-super/', dinner: '/es/plan-de-comidas/', label: 'Lista del súper', launch: 'fecha de lanzamiento' },
];

for (const market of markets) {
  test('the homepage has a working grocery list in the sticky bar and a separate dinner tool at ' + market.home, async ({ page }) => {
    await page.setViewportSize({ width: 320, height: 568 });
    await page.goto(market.home);
    const bar = page.getByRole('banner');
    const list = bar.getByRole('link', { name: market.label, exact: true });
    await expect(list).toBeInViewport({ ratio: 1 });
    await expect(list).toHaveAttribute('href', market.list + '#worksheet');
    await expect(page.locator('.hero-status')).toContainText(market.launch);
    await expect(page.locator('.hero-actions a').first()).toHaveAttribute('href', market.dinner + '#ingredient-dinners');
    await page.locator('.hero-actions a').first().click();
    const finder = page.locator('#ingredient-dinners');
    await expect(finder).toBeInViewport();
    await expect.poll(async () => Math.round((await finder.boundingBox()).y - (await bar.boundingBox()).height)).toBeLessThanOrEqual(22);
    expect((await finder.boundingBox()).y).toBeGreaterThanOrEqual((await bar.boundingBox()).height);
    await page.goBack();
    await page.locator('#tonight').scrollIntoViewIfNeeded();
    await expect(bar).toHaveCSS('position', 'sticky');
    await expect(list).toBeInViewport({ ratio: 1 });
    await list.focus();
    await page.keyboard.press('Enter');
    await expect(page).toHaveURL(url => url.pathname + url.hash === market.list + '#worksheet');
    await expect(page.locator('#worksheet')).toBeInViewport();
    await page.goBack();
    await expect(page).toHaveURL(url => url.pathname === market.home);
    await expect(list).toBeInViewport({ ratio: 1 });
    const feature = page.locator('.capability-shop');
    await page.evaluate(() => document.fonts.ready);
    await feature.scrollIntoViewIfNeeded();
    // The body of this single-purpose card is also part of its one native link.
    const body = feature.locator('p');
    await body.evaluate(el => el.scrollIntoView({block:'center', behavior:'instant'}));
    // Test the overlay itself. A forced click can land under a moving header
    // during history restoration and hides a genuinely obstructed target.
    const point = await body.evaluate(el => {
      const {left,top} = el.getBoundingClientRect();
      const x = left + 10, y = top + 10;
      return {x,y,link:document.elementFromPoint(x,y)?.closest('a')?.hash};
    });
    expect(point.link).toBe('#pack-title');
    await page.mouse.click(point.x,point.y);
    await expect(page).toHaveURL(url => url.hash === '#pack-title');
  });
}

// Each browser used to share one 30s budget across 24 loads and 48 resizes.
// Keep all routes and assertions. Bound the work inside a single test instead.
const resizeBatches = 4;
for (const [index, market] of markets.entries()) {
  for (let batch = 0; batch < resizeBatches; batch++) {
    test(`grocery shortcut after a phone resizes in ${market.home} · group ${batch + 1} of ${resizeBatches}`, async ({ page, request }) => {
      const sitemap = await (await request.get('/sitemap.xml')).text();
      const routes = [...sitemap.matchAll(/<loc>([^<]+)<\/loc>/g)]
        .map(match => new URL(match[1]).pathname)
        .filter(path => path.startsWith('/es/') === Boolean(index));
      expect(routes).toHaveLength(23);
      routes.push(market.home + 'missing-page/');
      expect(new Set(routes).size).toBe(24);
      const group = routes.filter((_, i) => i % resizeBatches === batch);
      expect(group).toHaveLength(6);
      for (const path of group) {
        await page.setViewportSize({ width: 390, height: 844 });
        await page.goto(path);
        await page.evaluate(() => document.fonts.ready);
        await page.setViewportSize({ width: 320, height: 568 });
        const link = page.getByRole('banner').getByRole('link', { name: market.label, exact: true });
        await expect(link, path).toBeInViewport({ratio:1});
        await expect(link, path).toHaveAttribute('href', market.list + '#worksheet');
        const size = await link.boundingBox();
        expect(Math.min(size.height, size.width), path).toBeGreaterThanOrEqual(44);
        await expect.poll(() => page.evaluate(() => document.documentElement.scrollWidth), {message:path})
          .toBeLessThanOrEqual(320);
      }
    });
  }
}

test.describe('the two homepage plan cards', () => {
  test.use({hasTouch:true});
  for (const [index, market] of markets.entries()) {
    test('a shopper can tap the plan description in ' + market.home, async ({page}) => {
      await page.setViewportSize({width:320, height:568});
      const plans = index ? ['/es/plan-gratis/', '/es/plan-hogar/'] : ['/free/', '/household/'];
      for (const [position, path] of plans.entries()) {
        await page.goto(market.home);
        const card = page.locator('.overview-plan-pair article').nth(position);
        const link = card.getByRole('link');
        await expect(link).toHaveCount(1);
        await expect(link).toHaveAttribute('href', path);
        await card.scrollIntoViewIfNeeded();
        const body = await card.locator('p').boundingBox();
        await page.touchscreen.tap(body.x + body.width / 2, body.y + body.height / 2);
        await expect(page).toHaveURL(url => url.pathname === path);
      }
    });
  }
});

test('loading the Spanish pantry photo preserves the position of the plans below it', async ({page}) => {
  await page.setViewportSize({width:320, height:568});
  let releasePhoto;
  let requestSeen = false;
  const gate = new Promise(resolve => { releasePhoto = resolve; });
  await page.route('**/screens/es-MX/build14-pantry-*.webp', async route => {
    requestSeen = true;
    await gate;
    await route.continue();
  });
  try {
    await page.goto('/es/', {waitUntil:'domcontentloaded'});
    await page.evaluate(() => document.fonts.ready);
    const photo = page.locator('.tonight-example .overview-screen img');
    const plan = page.locator('#household');
    // The real-life examples now sit between this lazy image and the plans.
    // Bring the photo near the viewport so WebKit actually requests it.
    await photo.scrollIntoViewIfNeeded();
    await expect.poll(() => requestSeen).toBe(true);
    await expect(photo).toHaveJSProperty('complete', false);
    const top = () => plan.evaluate(el => el.getBoundingClientRect().top + scrollY);
    const positionBeforeImage = await top();
    releasePhoto();
    await expect.poll(() => photo.evaluate(img => img.complete && img.naturalWidth > 0)).toBe(true);
    await photo.evaluate(img => img.decode());
    await page.evaluate(() => new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve))));
    expect(Math.abs(await top() - positionBeforeImage)).toBeLessThanOrEqual(1);
  } finally {
    releasePhoto();
  }
});
