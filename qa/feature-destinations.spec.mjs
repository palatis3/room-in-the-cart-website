import { readFileSync } from 'node:fs';
import { expect, test } from '@playwright/test';

const { destinations } = JSON.parse(readFileSync(new URL('./feature-directory-baseline.json', import.meta.url)));

// Most introductions link to the exercise. Two let shoppers start directly.
const starts = {
  tools: {
    pantry: '#worksheet', meals: '#ingredient-dinners', recipes: '#recipe-card',
    scaler: '#rs-dinner', list: '#worksheet', restock: '#restock-1-food',
    calculator: '#pack-priceA', estimate: 'input#trip-limit', secondstore: '#ss-inputs',
  },
  guides: {
    food: '#talk-or-type', library: '#recipe-review', batch: '#portion-calendar',
    shopping: '#shopping-count', pickup: '#meal-count', receipt: '#example',
    pricebook: '.pb-picker .guide-offer summary', period: '#budget-choices', shared: '#picking',
  },
  plans: { free: '#compare-plans', household: '#oats-substitute' },
};

function measureIntro(action) {
  const title = document.querySelector('main h1');
  const lead = document.querySelector('main h1 + p');
  const root = document.documentElement;
  const box = action.getBoundingClientRect();
  const heading = getComputedStyle(title);
  const clipped = [title, lead, action].filter(element => {
    const rect = element.getBoundingClientRect();
    return !rect.height || rect.left < -1 || rect.right > root.clientWidth + 1 ||
      element.scrollWidth > element.clientWidth + 1;
  });
  return {
    clipped: clipped.map(element => element.localName),
    overflow: root.scrollWidth - root.clientWidth,
    leadSize: parseFloat(getComputedStyle(lead).fontSize),
    titleSize: parseFloat(heading.fontSize), weight: Number(heading.fontWeight),
    targetSize: Math.min(box.width, box.height),
    actionBottom: box.bottom,
  };
}

async function checkGuideLinks(page, locale, task) {
  const chapters = {
    food: 'pantry', library: 'recipes', batch: 'cooking', shopping: 'shopping',
    pickup: 'pickup', receipt: 'pickup', pricebook: 'shopping', period: 'shopping', shared: 'household',
  };
  const links = page.locator('.guide-sections a[href^="#"]:visible');
  const sections = await links.evaluateAll(anchors => anchors.map(anchor => anchor.hash));
  expect(sections).toHaveLength(3);
  expect(new Set(sections).size).toBe(sections.length);
  for (const section of sections) await expect(page.locator(section)).toBeVisible();

  const directory = locale === 'es-MX' ? '/es/funciones/' : '/features/';
  const chapter = directory + '#' + chapters[task];
  await expect(page.locator('.ks-kicker a')).toHaveAttribute('href', directory);
  await expect(page.locator(`.guide-end a[href="${chapter}"]`)).toBeVisible();
}

async function checkAction(page, action, start, path) {
  await action.click();
  if (start.startsWith('#')) {
    await expect(page).toHaveURL(url => url.pathname === path && url.hash === start);
    const target = page.locator(start);
    await expect(target).toBeInViewport();
    const clearance = await target.evaluate(element =>
      element.getBoundingClientRect().top - document.querySelector('.site-header').getBoundingClientRect().bottom);
    expect(clearance, start + ' behind the header').toBeGreaterThanOrEqual(-1);
  } else if (start === 'input#trip-limit') {
    await expect(action).toBeFocused();
    await expect(action).toBeEditable();
  } else {
    await expect(page.locator('.pb-picker details[open] p')).toBeVisible();
  }
}

test.use({ colorScheme: 'dark' });

for (const locale of ['en-US', 'es-MX']) {
  for (const [group, tasks] of Object.entries(starts)) {
    test(`feature ${group} keep the first action usable after reflow in ${locale}`, async ({ page, isMobile }) => {
      const sizes = [[320, 568], [390, 844]];
      if (!isMobile) sizes.unshift([1280, 900]);
      for (const [task, start] of Object.entries(tasks)) {
        const path = destinations['task-' + task][locale];
        await test.step(path, async () => {
          await page.goto(path);
          const styles = await page.evaluate(async () => {
            await document.fonts.ready;
            // Individual worksheets can load extra styles in the body.
            return [...document.head.querySelectorAll('link[rel="stylesheet"]')]
              .filter(link => link.sheet && !link.sheet.disabled)
              .map(link => new URL(link.href).pathname);
          });
          expect(styles.filter(path => /\/feature-(tools|guides|plans)\.css$/.test(path))).toHaveLength(1);
          const grocery = {
            list:'month', shopping:'guides', shared:'guides', pantry:'handoff', restock:'handoff', estimate:'handoff',
          }[task];
          const original = grocery ? styles.slice(0, -2) : task === 'recipes' ? styles.slice(0, -1) : styles;
          const baseStyle = original.at(group === 'tools' ? -3 : -1);
          if (task === 'recipes') {
            expect(styles.at(-1)).toBe(baseStyle.replace('feature-tools.css', 'cooking-guide.css'));
          }
          if (grocery) {
            expect(styles.slice(-2)).toEqual(['studio', grocery].map(file =>
              baseStyle.replace('feature-' + group + '.css', 'grocery-' + file + '.css')));
          }
          expect(baseStyle).toMatch(new RegExp(`^/assets/v/[^/]+/feature-${group}[.]css$`));
          if (group === 'tools') {
            const family = await page.locator('body').getAttribute('data-family');
            expect(family).toMatch(/^(cook|stock|costs)$/);
            expect(original.slice(-2)).toEqual(['studio', family].map(key => baseStyle.replace('feature-tools.css', 'tool-' + key + '.css')));
          }
          await expect(page.locator('html')).toHaveCSS('background-color', 'rgb(255, 255, 255)');

          const selector = start.startsWith('#') ? `main a[href$="${start}"]:visible` : start;
          const action = page.locator(selector).first();
          for (const [width, height] of sizes) {
            await page.setViewportSize({ width, height });
            const intro = await action.evaluate(measureIntro);
            const label = `${path} at ${width}px`;
            expect(intro.clipped, label).toEqual([]);
            expect(intro.overflow, label).toBeLessThanOrEqual(1);
            expect(intro.leadSize, label).toBeGreaterThanOrEqual(16);
            expect(intro.weight, label).toBeGreaterThanOrEqual(700);
            expect(intro.weight, label).toBeLessThanOrEqual(900);
            expect(intro.titleSize, label).toBeGreaterThanOrEqual(1.6 * intro.leadSize);
            expect(intro.targetSize, label).toBeGreaterThanOrEqual(44);
            if (width !== 320) expect(intro.actionBottom, label).toBeLessThanOrEqual(height);
          }
          if (group === 'guides') await checkGuideLinks(page, locale, task);
          await checkAction(page, action, start, path);
        });
      }
    });
  }
}
