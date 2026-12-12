import {expect, test} from '@playwright/test';

const help = 'https://help.roominthecart.com';

// Model Pages' internal 200 rewrite. Read the real built Contact document
// into the original address, keeping its query and hash in the browser.
async function staticFallback(page, baseURL, contact) {
  const document = await page.request.get(baseURL + contact);
  expect(document.status()).toBe(200);
  await page.route(/\/(support|privacy|es\/soporte|es\/privacidad)\/?(\?.*)?$/, route =>
    route.fulfill({response: document}));
  const calls = [];
  await page.route(help + '/**', async route => {
    const request = route.request();
    calls.push([request.url(), await request.headerValue('referer')]);
    await route.fulfill({contentType: 'text/html', body: '<title>Help document</title>'});
  });
  return calls;
}

for (const [alias, contact, path] of [
  ['/support', '/contact/', '/support'],
  ['/privacy', '/contact/', '/privacy'],
  ['/es/soporte', '/es/contacto/', '/support'],
  ['/es/privacidad', '/es/contacto/', '/privacy'],
]) {
  test('static recovery sends only the selected language for ' + alias, async ({page, baseURL}) => {
    const calls = await staticFallback(page, baseURL, contact);
    const spanish = alias.startsWith('/es/');
    for (const [suffix, expected] of [
      ['?lang=es-MX', '?lang=es#es'],
      ['/?lang=en-US', spanish ? '?lang=es#es' : '?lang=en'],
      ['?lang=unknown', spanish ? '?lang=es#es' : ''],
    ]) {
      const target = help + path + expected;
      await page.goto(alias + suffix + '&next=https://example.org&email=private#private', {waitUntil:'commit'});
      await expect(page).toHaveURL(target);
      await expect(page).toHaveTitle('Help document');
      expect(calls.splice(0)).toEqual([[target.split('#')[0], null]]);
    }
    await page.goto(contact + '?lang=es&next=/support');
    await expect(page).toHaveURL(baseURL + contact + '?lang=es&next=/support');
    await expect(page.locator('.contact-address')).toBeVisible();
    expect(calls).toEqual([]);
  });
}

test.describe('static recovery without JavaScript', () => {
  test.use({javaScriptEnabled: false});
  for (const [alias, contact, lang] of [
    ['/privacy/', '/contact/', 'en'], ['/es/soporte/', '/es/contacto/', 'es'],
  ]) {
    test('both help documents are reachable from ' + alias, async ({page, baseURL}) => {
      const calls = await staticFallback(page, baseURL, contact);
      await page.goto(alias + '?email=private');
      for (const topic of ['/privacy', '/support']) {
        const link = page.locator('footer a[href^="' + help + topic + '?lang=' + lang + '"]').first();
        await expect(link).toBeVisible();
        await link.click();
        await expect(page).toHaveTitle('Help document');
        expect(calls.splice(0)).toEqual([[help + topic + '?lang=' + lang, null]]);
        await page.goBack();
      }
    });
  }
});
