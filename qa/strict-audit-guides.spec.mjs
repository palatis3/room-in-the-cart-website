import { expect, test } from '@playwright/test';
import { readFileSync } from 'node:fs';

const routes = JSON.parse(readFileSync(new URL('../tests/guide-routes.json', import.meta.url)));

for (const locale of ['en-US', 'es-MX']) {
  const mx = locale === 'es-MX';
  const path = url => routes.find(row => row['en-US'].path === url)[locale].path;

  test(`the cupboard and cart keep whole labels at enlarged text sizes in ${locale}`, async ({ page }) => {
    await page.setViewportSize({ width: 370, height: 740 });
    for (const [route, counts] of [
      ['/iphone/food-inventory/', '.food-counts'],
      ['/iphone/grocery-shopping/', '.shop-counts'],
    ]) {
      await page.goto(path(route));
      await page.addStyleTag({ content: 'html { font-size: 125%; }' });
      if (counts === '.food-counts') {
        await page.locator('[data-food-use]').click();
        await expect(page.locator('[data-food-free]')).toHaveText('4');
        await expect(page.locator('[data-food-message]')).toBeVisible();
      } else {
        await page.locator('#shopping-cans').selectOption('1');
        await expect(page.locator('[data-shop-short]')).toHaveText('2');
        await expect(page.locator('a[href="#aisle-title"]')).toContainText(mx ? 'las latas' : 'the cans');
        const caption = page.locator('.shop-native-detail figcaption');
        await expect(caption).toContainText(mx ? 'Captura del iPhone · 2 de 3' : 'iPhone screenshot · 2 of 3');
      }
      const labels = page.locator(counts + ' dt');
      await expect(labels).toHaveCount(3);
      const splits = await labels.evaluateAll(async terms => {
        await document.fonts.ready;
        const broken = [];
        for (const term of terms) {
          const text = term.firstChild;
          for (const word of text.data.matchAll(/\S+/gu)) {
            const range = new Range();
            range.setStart(text, word.index);
            range.setEnd(text, word.index + word[0].length);
            if (range.getClientRects().length > 1) broken.push(word[0]);
          }
        }
        return broken;
      });
      expect(splits).toEqual([]);
      expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(370);
    }
  });

  test(`Household shows the local offer and actions before membership help at 390px in ${locale}`, async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 844 });
    await page.goto(path('/household/'));
    await page.evaluate(() => document.fonts.ready);
    const offer = page.locator('.hh-offer');
    const notice = offer.locator('.hh-local-status');
    const first = offer.locator('.hh-entry-actions a').first();
    const demo = offer.locator('a[href="#saved-week"]');
    const compare = offer.locator('a[href="#hh-plans"]');
    await expect(first).toHaveAttribute('href', mx ? path('/meal-planner/') + '#weekly-menu' : '#saved-week');
    for (const item of [notice, first, demo, compare]) await expect(item).toBeInViewport({ ratio: 1 });
    const bottom = async item => item.evaluate(element => element.getBoundingClientRect().bottom);
    const top = async item => item.evaluate(element => element.getBoundingClientRect().top);
    expect(await bottom(notice)).toBeLessThanOrEqual(await top(first));
    if (mx) {
      expect(await bottom(first)).toBeLessThanOrEqual(await top(demo));
      expect(await bottom(demo)).toBeLessThanOrEqual(await top(offer.locator('.hh-us-price')));
    }
    expect(await bottom(demo)).toBeLessThanOrEqual(await top(offer.locator('a[href="#hh-restore"]')));
  });

  test(`the first plan explanation distinguishes a copy from planning access in ${locale}`, async ({ page }) => {
    await page.emulateMedia({ colorScheme: 'dark' });
    await page.goto(path('/free/'));
    await expect(page.locator('.free-lead')).toContainText(mx ? 'la copia sigue igual' : 'It won’t update');
    await page.goto(path('/household/'));
    const region = page.locator('.hh-region');
    await expect(region).toContainText(mx ? 'acceso a la compra compartida' : 'permission to review this trip');
    if (mx) await region.locator('summary').click();
    await expect(region.getByText(mx ? /solo en la App Store de Estados Unidos/ : /U.S. App Store only/)).toBeVisible();
    await expect(region).toContainText('USD 49.99');
    await region.locator('a[href="#hh-seats"]').click();
    const seats = page.locator('#hh-seats');
    await expect(seats).toBeVisible();
    await expect(seats).toContainText(mx ? 'herramientas de planificación' : 'access to planning tools');
  });
}
