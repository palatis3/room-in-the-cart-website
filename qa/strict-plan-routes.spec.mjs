import { readFileSync } from 'node:fs';
import { expect, test } from '@playwright/test';
import { useLocalHelp } from './help-host.mjs';

const { destinations } = JSON.parse(readFileSync(new URL('./feature-directory-baseline.json', import.meta.url)));
const locales = ['en-US', 'es-MX'];
const route = (key, locale) => destinations['task-' + key][locale];
const helpOrigin = 'https://help.roominthecart.com';

// A removed link would still pass the static link checker. Keep the original
// journeys, including the actions inside disclosures and the U.S. example.
const common = [
  'list#worksheet', 'free#free-example', 'free#free-offline-list', 'household#oats-substitute',
  'shared#picking', 'shared#sl-access-title', 'household#hh-subscribe', 'household#hh-restore', 'help#restore',
];
const journeys = {
  free: [...common, 'free#compare-plans', 'free#milk-check', 'shopping#aisle-title', 'library#recipe-review',
    'food#pantry-dinner', 'calculator', 'shared#copy', 'receipt', 'features#saved-comparisons', 'help#offline'],
  household: [...common, 'household#hh-plans', 'household#milk-check', 'household#hh-seats', 'household#saved-week',
    'restock', 'pickup#backup-dinner', 'batch', 'features#permission-help', 'pricebook#compare-basket',
    'free#iphone-availability', 'meals#wm-plan-title', 'help#renewal', 'help#household'],
};

async function checkLanding(page, url, language) {
  await test.step(url.pathname + url.hash, async () => {
    const response = await page.goto(url.href, { waitUntil: 'domcontentloaded' });
    if (response) expect(response.status()).toBe(200);
    const target = page.locator(url.hash || 'main h1');
    await expect(target).toBeInViewport();
    expect(await target.evaluate(el => el.closest('[lang]').lang)).toBe(language);
    if (url.origin === helpOrigin) await expect(target.locator('.answer-copy')).toBeVisible();
  });
}

test.use({ viewport: { width: 390, height: 844 } });

for (const [index, locale] of locales.entries()) {
  const other = locales[1 - index];
  const lang = locale.slice(0, 2);
  const free = route('free', locale);
  const household = route('household', locale);
  const receipt = route('receipt', locale);
  const features = index ? '/es/funciones/' : '/features/';

  test(`the receipt and plan comparison link back to each other in ${locale}`, async ({ page }) => {
    await page.goto(receipt);
    const menu = page.locator('.site-menu');
    await menu.locator(':scope > summary').click();
    await menu.getByRole('link', { name: index ? 'Planes' : 'Plans', exact: true }).click();
    await expect(page).toHaveURL(url => url.pathname + url.hash === free + '#compare-plans');
    await expect(page.locator('#compare-plans')).toBeInViewport();
    await page.locator('.plan-market input[value=mx]').click();
    const putaway = page.locator('#free-confirm-putaway');
    await putaway.locator('summary').press('Enter');
    await putaway.getByRole('link').press('Enter');
    await expect(page).toHaveURL(url => url.pathname === receipt);
    await page.locator('main a[href="#example"]').first().click();
    await page.locator('#example a[href$="#free-confirm-putaway"]').click();
    await expect(page).toHaveURL(url => url.pathname + url.hash === free + '#free-confirm-putaway');
    await expect(putaway.locator('p')).toBeInViewport();
    await putaway.getByRole('link').click();
    await page.locator('main a[href$="#iphone-availability"]').first().click();
    await expect(page).toHaveURL(url => url.pathname + url.hash === free + '#iphone-availability');
    await expect(page.locator('.plan-market input[value=mx]')).toBeChecked();
    await expect(page.locator('.plan-market-result [data-country=mx]')).toBeInViewport();
  });

  for (const plan of ['free', 'household']) {
    test(`${plan} translates the U.S. preview while Mexico stays selected in ${locale}`, async ({ page }) => {
      await page.goto(route(plan, locale) + '#compare-plans');
      await page.locator('.plan-market input[value=mx]').click();
      const preview = page.locator('.plan-show-example input');
      await preview.check();
      await page.locator('.switch-lang').press('Enter');
      await expect(page).toHaveURL(url => url.pathname === route(plan, other) && url.hash === '#compare-plans'
        && url.searchParams.get('market') === 'mx' && url.searchParams.get('preview') === 'us');
      await expect(page.locator('.plan-market input[value=mx]')).toBeChecked();
      await expect(page.locator('.plan-market-result [data-country=mx]')).toBeVisible();
      await expect(page.locator('.plan-market-result [data-country=us]')).toBeHidden();
      await expect(preview).toBeChecked();
      await expect(page.locator('.plan-example-price')).toContainText('USD 24.99');
      await expect(page.locator('.plan-roles')).toBeVisible();
      await preview.uncheck();
      await page.locator('.switch-lang').click();
      await expect(page).toHaveURL(url => url.pathname === route(plan, locale)
        && url.searchParams.get('market') === 'mx' && !url.searchParams.has('preview'));
      await expect(page.locator('.plan-annual')).toBeHidden();
    });

    test(`${plan} translates the latest jump after an earlier answer was opened in ${locale}`, async ({ page }) => {
      const target = plan === 'free' ? '#free-example' : '#hh-plans';
      if (plan === 'free') {
        await page.goto(free + '?market=mx#compare-plans');
        await page.locator('.plan-invite').click();
        await expect(page.locator('#cross-border-invite p')).toBeVisible();
        await page.locator('.plan-comparison a[href$="#free-example"]').first().click();
      } else {
        await page.goto(household + '?market=mx&skip=tuesday&reply=unknown#hh-restore');
        await expect(page.locator('#hh-restore p')).toHaveCount(2);
        await expect(page.locator('#hh-restore p strong')).toBeVisible();
        await page.locator('.hh-entry-actions a[href$="#hh-plans"]').click();
      }
      await expect(page.locator(target)).toBeInViewport();
      await page.locator('.switch-lang').click();
      await expect(page).toHaveURL(url => url.pathname === route(plan, other) && url.hash === target
        && url.searchParams.get('market') === 'mx');
      await expect(page.locator(target)).toBeInViewport();
      if (plan === 'household') {
        await expect(page.locator('#saved-tuesday')).toBeChecked();
        await expect(page.locator('#cupboard-unknown')).toBeChecked();
      }
    });

    test(`${plan} offers working localized routes and Help answers in ${locale}`, async ({ page, baseURL, isMobile }) => {
      await page.goto(route(plan, locale) + '#compare-plans');
      await page.locator('.plan-market input[value=us]').check();
      const links = await page.locator('main').evaluate(main => {
        for (const detail of main.querySelectorAll('details')) detail.open = true;
        return [...new Set([...main.querySelectorAll('a[href]:not([data-zoom])')]
          .filter(a => a.getClientRects().length).map(a => a.href))];
      });
      const urls = links.map(href => new URL(href));
      const paths = new Set(urls.flatMap(url => url.origin === baseURL
        ? [url.pathname, url.pathname + url.hash] : [url.href]));
      for (const journey of journeys[plan]) {
        const [key, fragment] = journey.split('#');
        if (key === 'help') {
          expect(paths).toContain(`${helpOrigin}/support?lang=${lang}#${fragment}-${lang}`);
        } else {
          const path = key === 'features' ? features : route(key, locale);
          expect(paths).toContain(fragment ? path + '#' + fragment : path);
        }
      }

      // Install the Help route last so asset caching stays on for the local crawl.
      for (const url of urls) {
        expect([baseURL, helpOrigin]).toContain(url.origin);
        if (!isMobile && url.origin === baseURL) await checkLanding(page, url, locale);
      }
      await useLocalHelp(page);
      for (const url of urls.filter(item => item.origin === helpOrigin)) {
        await checkLanding(page, url, lang);
      }
    });
  }
}
