import { expect, test } from '@playwright/test';

const markets = [
  { home: '/', directory: '/features/', pantry: '/pantry-inventory/', all: 'All locations' },
  { home: '/es/', directory: '/es/funciones/', pantry: '/es/inventario-de-despensa/', all: 'Todos los lugares' },
];

async function expectReadable(locator) {
  await expect.poll(() => locator.evaluate(element => {
    const rect = element.getBoundingClientRect();
    const header = document.querySelector('.site-header').getBoundingClientRect();
    const topLink = document.querySelector('.floating-top');
    const bottom = document.documentElement.clientHeight -
      (topLink.hidden ? 0 : parseFloat(getComputedStyle(document.documentElement).scrollPaddingBottom) || 0);
    return rect.top >= Math.max(0, header.bottom) - 1 && rect.bottom <= bottom + 1;
  })).toBe(true);
}

// Arrival via the feature directory deliberately sets reading focus. Only
// controls should look interactive, even when WebKit restores the #fragment.
async function expectPlainTitle(title) {
  await expect(title).toHaveCSS('outline-style','none');
  await expect(title).toHaveCSS('box-shadow','none');
}

for (const market of markets) {
  for (const width of [390,1440]) {
    test('plain title on reload and visible next keyboard control at ' + width + ' · ' + market.directory,
      async ({page,browserName}) => {
        await page.setViewportSize({width,height:width===390 ? 844 : 900});
        await page.goto(market.directory + '#iphone-features');
        const title = page.locator('main h1');
        await expect(title).toBeFocused();
        await expectPlainTitle(title);
        await page.reload();
        await expectReadable(title);
        await expectPlainTitle(title);
        // Some engines restore focus to the document. Test the intended
        // reading position explicitly in those engines, too.
        await title.focus();
        await expect(title).toBeFocused();
        await expectPlainTitle(title);
        await page.keyboard.press(browserName === 'webkit' ? 'Alt+Tab' : 'Tab');
        const next = page.getByRole('searchbox');
        await expect(next).toBeFocused();
        await expect(next).toBeInViewport();
        await expect(next).toHaveCSS('outline-style','solid');
        expect(await next.evaluate(el => parseFloat(getComputedStyle(el).outlineWidth))).toBeGreaterThanOrEqual(2);
      });
  }

  for (const motion of ['no-preference', 'reduce']) {
    test('directory heading, search and full location labels at 320px / 200%, ' + market.directory + motion, async ({page}) => {
      await page.setViewportSize({width: 320, height: 640});
      await page.emulateMedia({reducedMotion: motion});
      await page.goto(market.home);
      await page.locator('.site-menu > summary').click();
      await page.locator(`.site-menu a[href="${market.directory}#iphone-features"]`).click();
      const intro = page.locator('h1#iphone-features');
      const heading = page.locator('h2#fl-featured-title');
      const topics = page.locator('.fl-start-links a[href="#fl-featured-title"]');
      const search = page.locator('.fl-topic-search');
      await expect(intro).toBeFocused();
      await expectReadable(intro);
      await topics.click();
      await expect(heading).toBeFocused();
      await expectReadable(heading);
      await expectReadable(search);

      // Reflow the already-settled directory, as the enlarged-text shopper did.
      await page.evaluate(() => { document.documentElement.style.fontSize = '200%'; });
      await expectReadable(heading);
      await expectReadable(search);
      const splitCounts = await page.locator('.fl-topic-count').evaluateAll(badges => badges.filter(badge => {
        const range = document.createRange();
        range.selectNodeContents(badge);
        return range.getClientRects().length !== 1;
      }).map(badge => badge.textContent));
      expect(splitCounts).toEqual([]);
      await search.click();
      await expect(page.getByRole('searchbox')).toBeFocused();
      await expectReadable(page.locator('#fl-search-label'));
      await expectReadable(page.getByRole('searchbox'));

      // This time the next document opens with the enlarged setting.
      await page.addInitScript(() => document.addEventListener('DOMContentLoaded', () => {
        document.documentElement.style.fontSize = '200%';
      }));
      await page.goto(market.pantry + '#worksheet');
      const picker = page.locator('#pantry-place');
      const label = page.locator('[data-place-label]');
      await expect(label).toHaveText(market.all);
      const place = market.home === '/' ? 'Freezer drawer below the fridge' : 'Cajón del congelador debajo del refri';
      const location = page.locator('#worksheet tbody tr').first().getByRole('textbox').nth(2);
      await location.fill(place);
      await location.press('Tab');
      await picker.selectOption({label: place});
      await expect(label).toHaveText(place);
      expect(await label.evaluate(element => {
        const range = document.createRange();
        range.selectNodeContents(element);
        const select = document.querySelector('#pantry-place').getBoundingClientRect();
        return [...range.getClientRects()].every(line => line.left >= select.left && line.right <= select.right &&
          line.top >= select.top && line.bottom <= select.bottom);
      })).toBe(true);
      await page.locator('.site-menu > summary').click();
      await page.locator(`.site-menu a[href="${market.directory}#iphone-features"]`).click();
      await expect(intro).toBeFocused();
      await expectReadable(intro);
      await topics.click();
      await expect(heading).toBeFocused();
      await expectReadable(heading);
      await expectReadable(search);
      expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(320);

      await page.locator('.site-menu > summary').click();
      await page.locator('.site-menu .nav-tools > summary').click();
      await page.locator(`.site-menu a[href="${market.directory}#web-tools"]`).click();
      await expect(page.locator('#web-tools')).toBeFocused();
      await expectReadable(page.locator('#web-tools'));
      await expectReadable(page.locator('.fl-quick a').first());
      await page.goto(market.directory + '#records');
      await expect(page.locator('#heading-records')).toBeFocused();
      await expectReadable(page.locator('#heading-records'));
    });
  }

  test('Back restores the exact tool and guide links, ' + market.directory, async ({page, browserName}) => {
    // WebKit's default keyboard preference uses Option+Tab to include links.
    const nextLink = browserName === 'webkit' ? 'Alt+Tab' : 'Tab';
    await page.setViewportSize({width: 1280, height: 800});
    await page.goto(market.directory + '#web-tools');
    const quick = page.locator('.fl-quick');
    const calculator = quick.locator('a[href$="#pack-calculator"]');
    const nextTool = calculator.locator('xpath=../following-sibling::li[1]/a');
    await calculator.press('Enter');
    await expect(page.locator('#pack-heading')).toBeFocused();
    await page.reload();
    await page.goBack();
    await expect(calculator).toBeFocused();
    await page.keyboard.press(nextLink);
    await expect(nextTool).toBeFocused();

    const guide = page.locator('#task-shared');
    await guide.press('Enter');
    await expect(page.locator('main h1')).toBeFocused();
    await expectPlainTitle(page.locator('main h1'));
    await page.goBack();
    await expect(guide).toBeFocused();
    await page.keyboard.press(nextLink);
    await expect(page.locator('#task-free')).toBeFocused();
  });
}

async function settledPage(page) {
  await page.evaluate(async () => {
    await document.fonts.ready;
    await new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(() => requestAnimationFrame(resolve))));
  });
}

async function tapVisibleLink(page, link) {
  const point = await link.evaluate(element => {
    const box = element.getBoundingClientRect();
    const x = box.left + box.width / 2;
    const y = box.top + box.height / 2;
    return element.contains(document.elementFromPoint(x, y)) ? {x, y} : null;
  });
  expect(point, 'the link must already be visible and receive the tap').not.toBeNull();
  await page.touchscreen.tap(point.x, point.y);
}

for (const market of markets) {
  test('desktop keyboard arrival exposes all nine free tools, ' + market.directory, async ({page}) => {
    await page.setViewportSize({width: 1280, height: 800});
    await page.goto(market.home);
    await page.locator('.site-header .nav-tools:visible > summary').press('Enter');
    await page.locator(`.site-header a[href="${market.directory}#web-tools"]:visible`).press('Enter');
    await expect(page.locator('#web-tools')).toBeFocused();
    await settledPage(page);
    const links = page.locator('.fl-quick a');
    await expect(links).toHaveCount(9);
    for (const link of await links.all()) await expectReadable(link);
  });
}

test.describe('mobile guide history', () => {
  test.use({hasTouch: true, viewport: {width: 390, height: 844}});
  for (const market of markets) {
    test('two Back actions restore the tapped link at its reading position, ' + market.directory, async ({page}) => {
      await page.goto(market.directory + '#web-tools');
      await settledPage(page);
      const food = page.locator('#task-food');
      // The grouped tool descriptions now take up more than one phone screen.
      await food.scrollIntoViewIfNeeded();
      await settledPage(page);
      const before = await food.boundingBox();
      await tapVisibleLink(page, food);
      await expect(page.locator('main h1')).toBeFocused();
      await expectPlainTitle(page.locator('main h1'));
      expect(await page.evaluate(() => history.scrollRestoration)).toBe('auto');
      await tapVisibleLink(page, page.locator('.button[href="#talk-or-type"]').first());
      await expect(page).toHaveURL(/#talk-or-type$/);
      await page.goBack();
      await expect(page).toHaveURL(url => !url.hash);
      await page.goBack();
      await settledPage(page);
      await expect(food).toBeFocused();
      await expectReadable(food);
      // The browser must not reapply the earlier fragment on a later frame.
      expect(await page.evaluate(() => history.scrollRestoration)).toBe('manual');
      expect(Math.abs((await food.boundingBox()).y - before.y)).toBeLessThanOrEqual(2);

      // Leaving from the sticky header creates no new directory-card origin.
      const list = page.locator('.site-header .list-shortcut');
      await tapVisibleLink(page, list);
      await expect(page).toHaveURL(/#worksheet$/);
      await page.goBack();
      await settledPage(page);
      await expect(food).not.toBeFocused();
      expect(await page.evaluate(() => history.scrollRestoration)).toBe('auto');
    });
  }
});
