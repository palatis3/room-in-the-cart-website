import { readFileSync } from 'node:fs';
import { expect, test } from '@playwright/test';

const catalog = JSON.parse(readFileSync(new URL('../src/feature_library_data.json', import.meta.url)));
const chapters = ['pantry', 'recipes', 'shopping', 'cooking', 'pickup', 'records', 'household', 'settings'];

for (const [locale, path] of [['en-US', '/features/'], ['es-MX', '/es/funciones/']]) {
  test('browse every chapter, return to the full index and revisit the last selection in ' + locale, async ({page}) => {
    await page.setViewportSize({width:390, height:844});
    await page.goto(path + '#iphone-features');
    const directory = page.locator('.fl-topic-nav');
    await expect(directory).toHaveAccessibleName(locale === 'es-MX' ? 'Elige una tarea' : 'Browse by task');
    await expect(page.locator('.fl-shortcuts')).toHaveAccessibleName(
      locale === 'es-MX' ? 'Accesos rápidos a funciones' : 'Feature shortcuts');
    const links = directory.locator('[data-topic-filter]:not([data-topic-filter=""])');
    expect(await links.evaluateAll(nodes => nodes.map(node => node.dataset.topicFilter))).toEqual(chapters);
    for (const id of chapters) {
      const group = catalog.find(row => row.id === id);
      const section = page.locator('.fl-group#' + id);
      const link = directory.locator('[data-topic-filter="' + id + '"]');
      await expect(link.locator('.fl-topic-count')).toHaveText(group.items.length + (locale === 'en-US' ? ' tasks' : ' tareas'));
      const title = await link.locator('strong').innerText();
      const count = await link.locator('.fl-topic-count').innerText();
      await expect(link).toHaveAccessibleName(title + ' ' + count);
      const location = group.location[locale === 'es-MX' ? 1 : 0];
      const hint = await page.locator('#fl-topic-hint-' + id).textContent();
      expect(hint.length).toBeGreaterThan(0);
      if (location !== title) expect(hint).toContain(location);
      else expect(hint.startsWith(title + '. ')).toBe(false);
      await expect(link).toHaveAccessibleDescription(hint);
      await link.click();
      await expect(section.getByRole('heading', {level:2})).toBeFocused();
      await expect(page.locator('.fl-group:visible')).toHaveCount(1);
      const rowIDs = await section.locator('.fl-division:visible .fl-feature:visible').evaluateAll(nodes => nodes.map(node => node.id));
      expect(rowIDs.sort()).toEqual(group.items.map(item => item.example || item.id).sort());
      const returns = section.locator('[data-topic-reset]');
      await expect(returns).toHaveCount(2);
      await expect(returns.first()).toBeInViewport();
      await returns.first().click();
      await expect(page.locator('#fl-featured-title')).toBeFocused();
      await expect(page.locator('.fl-group:visible')).toHaveCount(chapters.length);
    }
    await page.goBack();
    await expect(page.locator('.fl-group:visible')).toHaveAttribute('id', 'settings');
    await page.goForward();
    await expect(page.locator('.fl-group:visible')).toHaveCount(chapters.length);
  });

  test('real examples are localized and the saved dinner can be reached by its bookmark in ' + locale, async ({page}) => {
    await page.goto(path + '#saved-dinner-proposal');
    const proposal = page.locator('#saved-dinner-proposal');
    await expect(proposal).toHaveAttribute('open', '');
    await expect(proposal.locator('.fl-access')).toContainText(locale === 'en-US' ? 'Free' : 'Gratis');
    const photos = page.locator('.fl-case [data-zoom] img');
    await expect(photos).toHaveCount(5);
    for (const photo of await photos.all()) {
      await expect(photo).toHaveAttribute('src', new RegExp('/screens/' + locale + '/'));
      await photo.scrollIntoViewIfNeeded();
      await expect.poll(() => photo.evaluate(img => img.complete && img.naturalWidth > 0)).toBe(true);
    }
    await page.getByRole('searchbox').fill('barcode');
    for (const group of await page.locator('.fl-division:visible').all()) {
      expect(await group.locator('.fl-feature:visible').count()).toBeGreaterThan(0);
    }
  });
}
