import {expect, test} from '@playwright/test';
import {readFileSync} from 'node:fs';

const groups = JSON.parse(readFileSync(new URL('../src/feature_library_data.json', import.meta.url)));
const additions = groups.flatMap(group => group.items).filter(item => item.fragment?.endsWith('-guide'));

for (const [language, directory, free, paid] of [
  ['en-US', '/features/', '/free/', '/household/'],
  ['es-MX', '/es/funciones/', '/es/plan-gratis/', '/es/plan-hogar/'],
]) {
  const index = Number(language === 'es-MX');
  test('all new tasks open a localized, readable set of steps in ' + language, async ({page}) => {
    expect(additions.filter(item => item.access === 'household')).toHaveLength(9);
    expect(additions.filter(item => item.access !== 'household')).toHaveLength(10);
    await page.setViewportSize({width:320,height:650});
    await page.goto(directory);
    const targets = await page.locator('a.fl-card-link[href$="-guide"]').evaluateAll(links =>
      Object.fromEntries(links.map(a => [a.closest('details').id, a.getAttribute('href')])));
    for (const item of additions) {
      const url = targets[item.id];
      expect(url).toContain(item.fragment);
      await page.goto(url);
      const walk = page.locator(item.fragment);
      await expect(walk).toBeVisible();
      await expect(walk.locator('h3')).toHaveText(item.title[index]);
      await expect(walk.locator('.walk-access')).toContainText(item.access === 'household'
        ? (index ? 'Hogar' : 'Household') : (index ? 'Gratis' : 'Free'));
      await expect(walk.locator('.walk-steps')).toHaveText(item.copy[index]);
      expect(await walk.evaluate(el => el.scrollWidth - el.offsetWidth)).toBeLessThanOrEqual(1);
      await expect(page.locator('html')).toHaveAttribute('lang', language);
    }
  });
  test('free and paid previews agree with the task directory in ' + language, async ({page}) => {
    for (const [url, total] of [[free,10],[paid,9]]) {
      await page.goto(url);
      await expect(page.locator('.iphone-walk,.walk-links li')).toHaveCount(total);
      await expect(page.locator('main')).toContainText('24.99');
      await expect(page.locator('main')).not.toContainText('49.99');
    }
  });
}
