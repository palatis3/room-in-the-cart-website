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

for (const market of markets) {
  for (const motion of ['no-preference', 'reduce']) {
    test('directory heading, search and full location labels at 320px / 200%, ' + market.directory + motion, async ({page}) => {
      await page.setViewportSize({width: 320, height: 640});
      await page.emulateMedia({reducedMotion: motion});
      await page.goto(market.home);
      await page.locator('.site-menu > summary').click();
      await page.locator(`.site-menu a[href="${market.directory}#iphone-features"]`).click();
      const heading = page.locator('h2#iphone-features');
      const search = page.locator('.fl-topic-search');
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
    await page.goBack();
    await expect(guide).toBeFocused();
    await page.keyboard.press(nextLink);
    await expect(page.locator('#task-free')).toBeFocused();
  });
}
