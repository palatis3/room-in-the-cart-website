import { readFileSync } from 'node:fs';
import { expect, test } from '@playwright/test';
import { catalogTerms } from '../src/assets/feature-library-search.js';

const catalog = JSON.parse(readFileSync(new URL('../src/feature_library_data.json', import.meta.url)));
const titles = new Map(catalog.flatMap(group => group.items.map((item, index) => [
  'feature-' + group.id + '-' + (index + 1), item.title,
])));
const baseline = JSON.parse(readFileSync(new URL('./feature-directory-baseline.json', import.meta.url)));

// Each pair of word prefixes identifies one task description in its original
// language. Editors can change sentence structure, punctuation or inflection.
function words(text) {
  return text.normalize('NFD').replace(/\p{M}/gu, '').toLowerCase().match(/[\p{L}\p{N}]+/gu) || [];
}

function readDirectory() {
  const ids = [...document.querySelectorAll('[id]')].map(element => element.id);
  const cards = [...document.querySelectorAll('main details.fl-feature')];
  // Expand the disclosures before reading what a visitor can actually see.
  for (const card of cards) card.open = true;
  const features = cards.map(card => {
    const heading = card.querySelector('summary h3');
    const paragraphs = [...card.querySelectorAll('p')].filter(p => p.checkVisibility());
    const visibleLinks = [...card.querySelectorAll('a[href]')].filter(a => a.checkVisibility());
    return {
      anchors: [card.id, ...Array.from(card.querySelectorAll('[id]'), element => element.id)],
      indexedWords: card.dataset.index.split(' '),
      title: heading?.checkVisibility() ? heading.innerText.trim().replace(/\s+/g, ' ') : '',
      description: paragraphs.map(p => p.innerText.replace(p.querySelector('.fl-access')?.innerText || '', '')).join(' '),
      links: visibleLinks.map(a => a.getAttribute('href')),
    };
  });
  const destinations = [...document.querySelectorAll('.fl-directory a[href]')]
    .filter(a => a.checkVisibility())
    .map(a => ({ id: a.id, path: a.getAttribute('href'), title: a.innerText }));
  return { ids, features, destinations };
}

for (const [locale, route] of [['en-US', '/features/'], ['es-MX', '/es/funciones/']]) {
  test('every original iPhone task and its bookmarks still identify the same task in ' + locale, async ({ page }) => {
    await page.goto(route);
    await expect(page.locator('html')).toHaveAttribute('lang', locale);
    const { features, ids } = await page.evaluate(readDirectory);

    // Count the historical fixture only. New tasks and links are welcome.
    expect(Object.keys(baseline.features)).toHaveLength(99);
    expect(Object.values(baseline.features).filter(feature => feature.alias)).toHaveLength(62);
    const byAnchor = new Map(features.flatMap(card => card.anchors.map(anchor => [anchor, card])));
    for (const [ordinal, entry] of Object.entries(baseline.features)) {
      const expected = entry[locale];
      const label = `#${ordinal} · ${expected.title}`;
      expect(ids.filter(id => id === ordinal), label).toHaveLength(1);
      const card = byAnchor.get(ordinal);
      expect(card, label).toBeDefined();
      expect(card.title, label).toBe(titles.get(ordinal)[locale === 'en-US' ? 0 : 1]);
      // A reader who remembers the previous wording should still find this exact task.
      for (const term of catalogTerms(expected.title)) {
        expect(card.indexedWords.some(word => word.startsWith(term)), label + ' · ' + term).toBe(true);
      }
      const description = words(card.description);
      for (const prefix of words(expected.terms.join(' '))) {
        expect(description.some(word => word.startsWith(prefix)), `${label} · ${prefix}`).toBe(true);
      }
      if (entry.alias) {
        expect(ids.filter(id => id === entry.alias), label).toHaveLength(1);
        expect(byAnchor.get(entry.alias), `${label} · #${entry.alias}`).toBe(card);
      }
      if (expected.guide) expect(card.links, label).toContain(expected.guide);
    }
  });

  test('the original directory destinations and linked guide sections are reachable in ' + locale, async ({ page }) => {
    await page.goto(route);
    const { ids, destinations } = await page.evaluate(readDirectory);
    expect(Object.keys(baseline.destinations)).toHaveLength(20);
    for (const [anchor, paths] of Object.entries(baseline.destinations)) {
      expect(ids.filter(id => id === anchor), anchor).toHaveLength(1);
      const link = destinations.find(row => row.id === anchor);
      expect(link?.path, anchor).toBe(paths[locale]);
      expect(link.title, anchor).toMatch(/[\p{L}]/u);
    }

    // Visit each localized page once, including the sections linked from the
    // original disclosures. Some features share a destination.
    const expectedLinks = [
      ...Object.values(baseline.destinations).map(entry => entry[locale]),
      ...Object.values(baseline.features).map(entry => entry[locale].guide).filter(Boolean),
    ];
    const pages = new Map();
    for (const link of expectedLinks) {
      const [path, fragment] = link.split('#');
      if (!pages.has(path)) pages.set(path, new Set());
      if (fragment) pages.get(path).add(fragment);
    }
    for (const [path, fragments] of pages) {
      const response = await page.goto(path, { waitUntil: 'domcontentloaded' });
      expect(response.status(), path).toBe(200);
      expect(new URL(response.url()).pathname, path).toBe(path);
      await expect(page.locator('html')).toHaveAttribute('lang', locale);
      const anchors = await page.locator('[id]').evaluateAll(nodes => nodes.map(node => node.id));
      for (const fragment of fragments) expect(anchors, path).toContain(fragment);
    }
  });
}
