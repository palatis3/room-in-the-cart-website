import { expect, test } from '@playwright/test';

const locales = {
  'en-US': '/tools/pack-calculator/',
  'es-MX': '/es/herramientas/comparar-paquetes/',
};

async function prepare(page, path, { enabled = true, webdriver = false, rejectReady = false, gpc = false, dnt = false } = {}) {
  // Simulate a reader only in the local fixture. Every count request is intercepted.
  await page.addInitScript(({ webdriver, gpc, dnt }) => {
    Object.defineProperty(navigator, 'webdriver', { value: webdriver });
    Object.defineProperty(navigator, 'globalPrivacyControl', { value: gpc });
    Object.defineProperty(navigator, 'doNotTrack', { value: dnt ? '1' : null });
  }, { webdriver, gpc, dnt });
  await page.route('**' + path, async (route) => {
    const response = await route.fetch();
    const headers = { ...response.headers() };
    if (enabled) headers['server-timing'] = 'pack-counts;desc="available"';
    await route.fulfill({ response, headers });
  });
  const events = [];
  await page.route('**/_counts/pack/**', async (route) => {
    const request = route.request();
    const url = new URL(request.url());
    events.push(url.pathname);
    expect(request.method()).toBe('POST');
    expect(request.postData()).toBeNull();
    expect(url.search).toBe('');
    expect(request.headers()).not.toHaveProperty('referer');
    expect(request.headers()).not.toHaveProperty('cookie');
    expect(request.headers()['x-pack-count']).toBe('1');
    await route.fulfill({ status: rejectReady ? 503 : 204 });
  });
  await page.goto(path);
  return events;
}

for (const [locale, path] of Object.entries(locales)) {
  test('counts one explicit valid comparison per ready page in ' + locale, async ({ page }) => {
    const events = await prepare(page, path);
    const ready = '/_counts/pack/' + locale + '/ready';
    const completed = '/_counts/pack/' + locale + '/completed';
    await expect(page.locator('[data-pack-counts-note]')).toBeVisible();
    await expect.poll(() => events).toEqual([ready]);
    await page.locator('[data-need="12"]').click();
    await page.locator('#pack-priceA').fill('');
    await page.locator('button.pc-submit[type=submit]').click();
    await expect(page.locator('#pack-priceA')).toHaveAttribute('aria-invalid', 'true');
    expect(events).toEqual([ready]);
    await page.locator('#pack-priceA').fill('13.50');
    await expect(page.locator('[data-pack-results]')).toBeVisible();
    expect(events).toEqual([ready]);
    await page.locator('button.pc-submit[type=submit]').click();
    await expect.poll(() => events).toEqual([ready, completed]);
    await page.locator('button.pc-submit[type=submit]').click();
    expect(events).toEqual([ready, completed]);
  });
}

for (const [name, options] of Object.entries({
  'static preview': { enabled: false }, WebDriver: { webdriver: true },
  'Global Privacy Control': { gpc: true }, 'Do Not Track': { dnt: true },
})) {
  test(name + ' omits requests', async ({ page }) => {
    const events = await prepare(page, locales['en-US'], options);
    await expect(page.locator('form')).not.toHaveAttribute('inert');
    await expect(page.locator('[data-pack-counts-note]')).toBeHidden();
    await page.locator('button.pc-submit[type=submit]').click();
    expect(events).toEqual([]);
  });
}

test('a failed ready write leaves the calculator working and suppresses its completion', async ({ page }) => {
  const events = await prepare(page, locales['en-US'], { rejectReady: true });
  await expect.poll(() => events.length).toBe(1);
  await page.locator('button.pc-submit[type=submit]').click();
  await expect(page.locator('[data-pack-results]')).toBeVisible();
  expect(events).toEqual(['/_counts/pack/en-US/ready']);
});
