import { expect, test } from '@playwright/test';
import { readFileSync } from 'node:fs';

const routes = JSON.parse(readFileSync(new URL('../tests/guide-routes.json', import.meta.url)));
const guides = routes.filter(pair => pair['en-US'].path.startsWith('/iphone/')
  || ['/receipt-to-pantry/', '/grocery-pickup-shortages/'].includes(pair['en-US'].path));
const tools = routes.filter(pair => pair['en-US'].path.startsWith('/tools/')
  || ['/pantry-inventory/', '/grocery-list/', '/meal-planner/', '/recipes/'].includes(pair['en-US'].path));

for (const locale of ['en-US', 'es-MX']) {
  const mx = locale === 'es-MX';

  test(`localized Kitchen Stories have a spoken heading, caption and enlargeable iPhone evidence in ${locale}`, async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 844 });
    expect(guides).toHaveLength(9);
    for (const pair of guides) {
      await page.goto(pair[locale].path);
      const hero = page.locator('.ks-hero');
      const question = hero.getByRole('heading', { level: 1 });
      await expect(question).toHaveCount(1);
      expect(await question.evaluate(el => el.children.length)).toBe(0);
      const photo = hero.getByRole('figure');
      await expect(photo.locator('figcaption')).toHaveText(/\S/);
      // The soup story shows the 2 + 7 split first. Its separate rice
      // screenshot belongs next to the iPhone directions, not over the soup.
      const batch = pair['en-US'].path === '/iphone/batch-cooking-planner/';
      if (batch) {
        await expect(photo.locator('figcaption')).toHaveText(mx ? /lentejas.*9/ : /lentil.*9/);
        await expect(photo.locator('i')).toHaveCount(9);
        await expect(photo.locator('a[data-zoom]')).toHaveCount(0);
      }
      const example = batch ? page.locator('.bw-kitchen figure') : photo;
      if (batch) await expect(example.locator('figcaption')).toHaveText(mx ? /arroz/i : /rice/i);
      const link = example.locator('a[data-zoom]');
      await expect(link).toHaveAttribute('href', new RegExp('/screens/' + locale + '/'));
      expect(await link.locator('img').evaluate(async img => {
        await img.decode();
        return img.getBoundingClientRect().width;
      })).toBeGreaterThan(260);
      await link.focus();
      await link.press('Enter');
      await expect(page.locator('#screen-dialog img')).toHaveAttribute('src', await link.evaluate(a => a.href));
      await page.keyboard.press('Escape');
      await expect(link).toBeFocused();
    }
  });

  test(`browser tools keep their workspace above the six-egg story and use local prices in ${locale}`, async ({ page }) => {
    expect(tools).toHaveLength(9);
    for (const pair of tools) {
      await page.goto(pair[locale].path);
      const intro = page.locator('.ks-workspace-intro');
      await expect(intro.locator('.ks-kicker')).toHaveText(mx ? /navegador/ : /browser/);
      expect(await intro.locator('h1').evaluate(el => el.childElementCount)).toBe(0);
    }
    await page.goto(mx ? '/es/herramientas/comparar-paquetes/' : '/tools/pack-calculator/');
    const story = page.locator('#egg-cartons');
    const isAfterTool = await story.evaluate(el => Boolean(
      document.getElementById('pack-priceA').compareDocumentPosition(el) & Node.DOCUMENT_POSITION_FOLLOWING
    ));
    expect(isAfterTool).toBe(true);
    await page.locator('.ks-actions a[href="#egg-cartons"]').click();
    await expect(story).toBeInViewport();
    for (const amount of (mx ? ['MXN 32', 'MXN 48', 'MXN 1.33', 'MXN 16'] : ['USD 2.40', 'USD 3.60', '10¢', 'USD 1.20'])) {
      await expect(story).toContainText(amount);
    }
    await expect(story.locator('a[data-zoom]')).toHaveAttribute('href', new RegExp('/screens/' + locale + '/03-pack-comparison.webp$'));
    await story.locator('a[href="#pack-priceA"]').click();
    await expect(page.locator('#pack-priceA')).toBeInViewport();
  });
}
