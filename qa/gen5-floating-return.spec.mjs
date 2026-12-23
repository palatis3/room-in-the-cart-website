import { expect, test } from '@playwright/test';

const markets = [
  { features: '/features/', planner: '/meal-planner/', top: 'Back to top' },
  { features: '/es/funciones/', planner: '/es/plan-de-comidas/', top: 'Volver arriba' },
];

for (const market of markets) {
  test(`floating return stays available along the feature directory and planner in ${market.features}`, async ({ page }) => {
    for (const [path, width] of [[market.features, 320], [market.planner, 800]]) {
      await page.setViewportSize({ width, height: 568 });
      await page.goto(path);
      const top = page.locator('.floating-top');
      await expect(top).toBeHidden();
      for (const fraction of [.1, .25, .5, .75, .9, 1]) {
        await page.evaluate(value => window.scrollTo(0, value * (document.documentElement.scrollHeight - innerHeight)), fraction);
        await expect(top).toBeInViewport({ ratio: 1 });
        await expect(page.getByRole('link', { name: market.top, exact: true })).toHaveCount(1);
        const geometry = await top.evaluate(link => {
          const rect = link.getBoundingClientRect();
          const middle = document.elementFromPoint(rect.x + rect.width / 2, rect.y + rect.height / 2);
          const visibleTop = Math.max(0, document.querySelector('.site-header').getBoundingClientRect().bottom);
          const collisions = [...document.querySelectorAll('main :is(a, button, input, textarea, select, summary, h1, h2, h3, p), footer a')]
            .filter(element => {
              const content = element.getBoundingClientRect();
              return content.width && content.height && rect.left < content.right && rect.right > content.left &&
                Math.max(rect.top, visibleTop) < content.bottom && rect.bottom > Math.max(content.top, visibleTop);
            }).map(element => element.id || element.className || element.tagName);
          const root = document.documentElement;
          const bottomPadding = parseFloat(getComputedStyle(document.body).paddingBottom);
          const scrollPadding = parseFloat(getComputedStyle(root).scrollPaddingBottom);
          return { left: rect.left, bottomGap: innerHeight - rect.bottom, tappable: link.contains(middle), collisions, bottomPadding, scrollPadding };
        });
        expect(geometry.tappable).toBe(true);
        if (width === 800) {
          expect(geometry.left).toBeLessThan(24);
          expect(geometry.bottomGap).toBeLessThan(24);
          expect(geometry.collisions).toEqual([]);
        }
        else {
          expect(geometry.bottomPadding).toBeGreaterThanOrEqual(56);
          expect(geometry.scrollPadding).toBeGreaterThanOrEqual(geometry.bottomPadding);
          expect(geometry.collisions).toEqual([]);
          await expect(top).toHaveAttribute('data-pear-slot', '');
          const box = await top.boundingBox();
          const brand = await page.locator('.site-header .brand').boundingBox();
          const list = await page.locator('.list-shortcut').boundingBox();
          expect(box.x).toBeGreaterThan(brand.x + brand.width);
          expect(box.x + box.width).toBeLessThan(list.x);
          expect(Math.abs(box.y - list.y)).toBeLessThan(2);
        }
      }
      await expect(top).toHaveAccessibleName(market.top);
      await top.focus();
      await page.keyboard.press('Enter');
      await expect(page.locator('#page-top')).toBeFocused();
      await expect.poll(() => page.evaluate(() => scrollY)).toBe(0);
    }
  });
}

test('larger text keeps the reading width and a focused field clears the lower strip', async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 568 });
  await page.goto('/tools/pack-calculator/#pack-priceA');
  const root = page.locator('html');
  await root.evaluate(element => { element.style.fontSize = '200%'; });
  await expect(root).toHaveAttribute('data-return-strip', 'large-text');
  const top = page.locator('.floating-top');
  await expect(top).toBeInViewport({ ratio: 1 });
  // The calculator, iPhone example and new feature guide all get the full reading width.
  const blocks = page.locator('main > .wrap');
  await expect(blocks).toHaveCount(3);
  for (const name of ['.calc-page', '.ft-next', '.iphone-guide-wrap']) {
    const column = await page.locator('main > .wrap' + name).boundingBox();
    expect(column.width, name).toBeGreaterThan(260);
    expect(column.x, name).toBeGreaterThanOrEqual(0);
    expect(column.x + column.width, name).toBeLessThanOrEqual(320);
  }
  const field = page.locator('#pack-priceA');
  await top.focus();
  await field.evaluate(input => window.scrollBy(0, input.getBoundingClientRect().bottom - innerHeight + 4));
  await field.focus();
  await expect.poll(() => field.evaluate(input => {
    const strip = parseFloat(getComputedStyle(document.documentElement).scrollPaddingBottom);
    return input.getBoundingClientRect().bottom <= innerHeight - strip + 1;
  })).toBe(true);
});
