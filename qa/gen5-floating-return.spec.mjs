import { expect, test } from '@playwright/test';

const markets = [
  { features: '/features/', planner: '/meal-planner/', top: 'Back to top' },
  { features: '/es/funciones/', planner: '/es/plan-de-comidas/', top: 'Volver arriba' },
];

for (const market of markets) {
  test(`left return stays available along the feature directory and planner in ${market.features}`, async ({ page }) => {
    await page.setViewportSize({ width: 320, height: 568 });
    for (const path of [market.features, market.planner]) {
      await page.goto(path);
      const top = page.locator('.floating-top');
      await expect(top).toBeHidden();
      for (const fraction of [.1, .25, .5, .75, .9, 1]) {
        await page.evaluate(value => window.scrollTo(0, value * (document.documentElement.scrollHeight - innerHeight)), fraction);
        await expect(top).toBeInViewport({ ratio: 1 });
        const geometry = await top.evaluate(link => {
          const rect = link.getBoundingClientRect();
          const middle = document.elementFromPoint(rect.x + rect.width / 2, rect.y + rect.height / 2);
          const collisions = [...document.querySelectorAll('main :is(a, button, input, textarea, select, summary, h1, h2, h3, p), footer a')]
            .filter(element => {
              const content = element.getBoundingClientRect();
              return content.width && content.height && rect.left < content.right && rect.right > content.left &&
                rect.top < content.bottom && rect.bottom > content.top;
            }).map(element => element.id || element.className || element.tagName);
          return { left: rect.left, bottomGap: innerHeight - rect.bottom, tappable: link.contains(middle), collisions };
        });
        expect(geometry.left).toBeLessThan(24);
        expect(geometry.bottomGap).toBeLessThan(24);
        expect(geometry.tappable).toBe(true);
        expect(geometry.collisions).toEqual([]);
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
  await expect(root).toHaveAttribute('data-return-strip', '');
  const top = page.locator('.floating-top');
  await expect(top).toBeInViewport({ ratio: 1 });
  const column = await page.locator('main > .wrap').boundingBox();
  expect(column.width).toBeGreaterThan(260);
  const field = page.locator('#pack-priceA');
  await top.focus();
  await field.evaluate(input => window.scrollBy(0, input.getBoundingClientRect().bottom - innerHeight + 4));
  await field.focus();
  await expect.poll(() => field.evaluate(input => {
    const strip = parseFloat(getComputedStyle(document.documentElement).scrollPaddingBottom);
    return input.getBoundingClientRect().bottom <= innerHeight - strip + 1;
  })).toBe(true);
});
