import { helpAssets } from './assets.mjs';
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { readFile } from 'node:fs/promises';
import { chromium } from '@playwright/test';
import { verifyMobileHelp } from './verify-mobile.mjs';

const live = process.argv.includes('--live');
const helpHosts = ['help.roominthecart.com', 'room-in-the-cart-help.vercel.app'];
const website = 'https://roominthecart.com';
const topics = ['privacy', 'support'];
const locales = {
  en: { home: '/', contact: '/contact/', privacy: 'Privacy policy', support: 'Support', website: 'Room in the Cart website', contactLabel: 'Contact us' },
  es: { home: '/es/', contact: '/es/contacto/', privacy: 'Política de privacidad', support: 'Soporte', website: 'Sitio web de Room in the Cart', contactLabel: 'Contacto' }
};

const browser = await chromium.launch({ executablePath: process.env.CHROMIUM_BINARY });
try {
  const page = await browser.newPage({ viewport: { width: 375, height: 812 } });
  for (const topic of topics) {
    const source = new URL('./public/' + topic + '/index.html', import.meta.url);
    const otherTopic = topic === 'privacy' ? 'support' : 'privacy';
    for (const lang of Object.keys(locales)) {
      const locale = locales[lang];
      await page.goto(source.href + '?lang=' + lang);
      assert.equal(await page.locator('html').getAttribute('lang'), lang);
      // A source edit must also update the shipped CSP hash or browsers discard it.
      const csp = await page.locator('meta[http-equiv="Content-Security-Policy"]').getAttribute('content');
      for (const tag of ['style', 'script']) {
        const code = await page.locator(tag).textContent();
        const hash = createHash('sha256').update(code).digest('base64');
        assert.ok(csp.includes(tag + "-src 'sha256-" + hash + "'"), topic + ' ' + tag + ' hash');
      }
      const article = page.locator('article:visible');
      assert.equal(await article.count(), 1);
      assert.equal(await article.getAttribute('id'), lang);
      const heading = topic === 'support' ? (lang === 'es' ? 'Ayuda con la app y el sitio' : 'Help with the app and website') : locale.privacy;
      assert.equal(await article.locator('h1').textContent(), heading);
      assert.equal(await page.locator('.site-header .brand:visible').getAttribute('href'), website + locale.home);
      assert.equal(await page.title(), locale[topic] + ' | Room in the Cart');
      const snippet = await page.locator('meta[name=description]').getAttribute('content');
      const theme = topic === 'privacy'
        ? (lang === 'es' ? /datos.*dispositivo/ : /information.*device/)
        : (lang === 'es' ? /lista.*ticket/ : /grocery list.*receipt/);
      assert.match(snippet, theme, topic + ' reader description in ' + lang);
      const sectionIds = await article.locator('.answers > section').evaluateAll(sections =>
        sections.map(section => section.id || section.querySelector('h2').id));
      const indexIds = await article.locator('.topics a').evaluateAll(links => links.map(link => link.hash.slice(1)));
      if (topic === 'privacy') assert.deepEqual([...sectionIds].sort(), [...indexIds].sort(), lang + ' privacy topic index');
      if (topic === 'support') {
        assert.deepEqual(indexIds, ['restore', 'signin-code', 'receipt-photo', 'receipt-draft', 'offline', 'message-safety'].map(id => id + '-' + lang));
        assert.equal(sectionIds.length, 34);
        assert.equal(new Set(sectionIds).size, 34);
        assert.equal(await article.locator('.web-list-help').getAttribute('href'), '#browser-' + lang);
        await article.locator('.topics a[href="#receipt-photo-' + lang + '"]').click();
        const fallback = article.locator('#receipt-photo-' + lang + ' ol');
        assert.equal(await fallback.locator('li').count(), 3);
        const renewal = article.locator('#renewal-' + lang + ' .answer-copy');
        assert.match(await renewal.textContent(), lang === 'es'
          ? /Configuración.*tu nombre.*Suscripciones.*Room in the Cart/ : /Settings.*your name.*Subscriptions.*Room in the Cart/);
        const links = await article.locator('#receipt-photo-' + lang).locator('a').evaluateAll(anchors => anchors.map(link => link.hash));
        assert.deepEqual(links, ['#receipt-draft-' + lang, '#contact-' + lang]);
        const nativeLabels = await fallback.locator('b').allTextContents();
        assert.deepEqual(nativeLabels, lang === 'es'
          ? ['Mi despensa → Añadir un recibo', 'Archivo o texto', 'Escribe o pega las líneas del recibo', 'Revisar líneas impresas']
          : ['My Pantry → Add a receipt', 'File or text', 'Type or paste receipt lines', 'Review printed lines']);
        await article.locator('.topics a[href="#receipt-draft-' + lang + '"]').click();
        const draft = article.locator('#receipt-draft-' + lang + ' .answer-copy');
        assert.deepEqual(await draft.locator('b').allTextContents(), lang === 'es'
          ? ['Historial → Recibos y borradores', 'Guardar borrador en este iPhone', 'Actualizar el borrador guardado']
          : ['History → Receipts and drafts', 'Save draft on this iPhone', 'Update saved draft']);
        const draftText = await draft.innerText();
        assert.match(draftText, lang === 'es' ? /Al salir de la app se borra la revisión sin guardar/ : /Leaving the app clears an unsaved review/);
        assert.match(draftText, lang === 'es' ? /Solo se conserva la última versión que guardaste/ : /Only the last saved version is kept/);
      }
      if (topic === 'privacy') {
        const errands = await article.locator('#errands-' + lang).locator('..').innerText();
        const ideas = await article.locator('#ideas-' + lang).locator('..').innerText();
        for (const phrase of (lang === 'es'
          ? ['12 productos', 'una sola vez', 'una hora después', '30 días', 'dirección IP']
          : ['12 groceries', 'reply once', 'one hour after', '30 days', 'IP address'])) assert.ok(errands.includes(phrase), phrase);
        for (const phrase of (lang === 'es'
          ? ['no lo envía a OpenAI', 'nombres que aprobaste', '30 días', 'sugerencias locales']
          : ['does not send it to OpenAI', 'approved food names', '30 days', 'local suggestions'])) assert.ok(ideas.includes(phrase), phrase);
        const firstAnswer = article.locator('#household-' + lang + ' + p');
        assert.match(await firstAnswer.innerText(), lang === 'es'
          ? /^Unirte a un hogar no sube tus listas privadas/ : /^Joining a household does not upload your private lists/);
        const date = article.locator('time');
        const isoDate = await date.getAttribute('datetime');
        assert.match(isoDate, /^\d{4}-\d{2}-\d{2}$/);
        const formatter = new Intl.DateTimeFormat(lang === 'es' ? 'es-MX' : 'en-US', {
          dateStyle: 'long', timeZone: 'UTC'
        });
        assert.equal(await date.textContent(), formatter.format(new Date(isoDate + 'T00:00:00Z')));
        const policyDates = await page.locator('article time').evaluateAll(dates => dates.map(d => d.dateTime));
        assert.deepEqual(policyDates, [isoDate, isoDate]);
      }
      const addresses = article.locator('a[href^="mailto:"]');
      assert.ok(await addresses.count());
      for (const address of await addresses.all()) {
        assert.equal(await address.getAttribute('href'), 'mailto:hello@roominthecart.com');
        assert.equal(await address.textContent(),'hello@roominthecart.com');
      }
      const quickLinks = await article.locator('footer .help-next a').evaluateAll(links => links.map(link => link.href));
      const quickPaths = lang === 'es' ? ['/es/lista-del-super/#worksheet','/es/funciones/#web-tools','/es/plan-gratis/#compare-plans']
                                        : ['/grocery-list/#worksheet','/features/#web-tools','/free/#compare-plans'];
      assert.deepEqual(quickLinks, quickPaths.map(path => website + path));
      const footer = await article.locator('footer > a').evaluateAll(links => links.map(link => [link.textContent, link.getAttribute('href')]));
      assert.deepEqual(footer, [
        [locale[otherTopic], '../' + otherTopic + '?lang=' + lang + '#' + lang],
        [locale.website, website + locale.home],
        [locale.contactLabel, website + locale.contact]
      ]);
      assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= document.documentElement.clientWidth));
      await page.setViewportSize({ width: 320, height: 812 });
      const narrow = await page.evaluate(() => {
        const root = document.documentElement;
        root.style.fontSize = '200%';
        return { font: getComputedStyle(root).fontSize, viewport: root.clientWidth, content: root.scrollWidth };
      });
      assert.deepEqual(narrow, { font: '32px', viewport: 320, content: 320 }, topic + ' ' + lang + ' at 200%');
      await page.setViewportSize({ width: 375, height: 812 });
      const alternate = lang === 'es' ? 'en' : 'es';
      await page.locator('header a[hreflang="' + alternate + '"]').click();
      assert.equal(await page.locator('article:visible').getAttribute('id'), alternate);
    }
    const relevant = topic === 'support' ? ['receipt-fee', 'trip-priority', 'scale-recipe', 'dinner-ideas', 'estimate-list', 'past-price', 'short-order', 'download', 'browser', 'copy-list', 'two-stores', 'currency', 'data-rights', 'barcode', 'signin-code', 'message-safety', 'food-reminder', 'household-invite', 'restore', 'renewal', 'offline', 'receipt-photo', 'receipt-draft', 'recovery', 'share-list', 'household', 'contact', 'summary', 'language', 'invite-adult', 'lost-phone', 'refund', 'delete-account', 'backup'] :
      ['private', 'household', 'rights', 'guardian', 'permissions', 'barcode', 'deletion', 'recovery'];
    for (const lang of ['en', 'es']) {
      const other = lang === 'en' ? 'es' : 'en';
      for (const key of relevant) {
        await page.goto(source.href + '?lang=' + (lang === 'es' ? 'es-MX' : 'en-US') + '#' + key + '-' + lang);
        assert.equal(await page.locator('article:visible').getAttribute('id'), lang);
        const target = page.locator('#' + key + '-' + lang);
        assert.ok(await target.isVisible());
        const top = await target.evaluate(element => element.getBoundingClientRect().top);
        const headerBottom = await page.locator('.site-header').evaluate(el => el.getBoundingClientRect().bottom);
        const atEnd = await page.evaluate(() => Math.abs(document.documentElement.scrollHeight - innerHeight - scrollY) < 2);
        assert.ok(top >= headerBottom - 1 && (top < 200 || atEnd && top < 810), key + ' heading position ' + top);
        if (topic === 'support') assert.ok(await target.locator('.answer-copy').isVisible());
        await page.locator('header [hreflang="' + other + '"]').click();
        assert.equal(new URL(page.url()).hash, '#' + key + '-' + other);
        assert.equal(await page.locator('article:visible').getAttribute('id'), other);
        await page.goBack();
        assert.equal(new URL(page.url()).hash, '#' + key + '-' + lang);
      }
    }
    if (!live) continue;

    const bytes = await readFile(source);
    for (const host of helpHosts) {
      for (const suffix of ['', '/', '?lang=en', '?lang=es', '/?lang=es']) {
        const url = 'https://' + host + '/' + topic + suffix;
        const response = await fetch(url, { redirect: 'manual' });
        assert.equal(response.status, 200, url);
        assert.match(response.headers.get('content-type') ?? '', /text\/html/, url);
        assert.match(response.headers.get('cache-control') ?? '', /must-revalidate/, url);
        assert.match(response.headers.get('x-robots-tag') ?? '', /\bnoindex\b/i, url);
        assert.deepEqual(Buffer.from(await response.arrayBuffer()), bytes, url);
      }
    }
  }

  // Epic accepts one privacy URL for all guardians. Test that same URL without
  // an app-supplied language parameter, then follow the family's language choice.
  const privacy = new URL('./public/privacy/index.html', import.meta.url);
  for (const [locale, language] of [['en-US', 'en'], ['es-MX', 'es'], ['fr-FR', 'en']]) {
    const context = await browser.newContext({ locale, viewport: { width: 320, height: 812 } });
    try {
      const guardianPage = await context.newPage();
      const support = new URL('./public/support/index.html', import.meta.url);
      await guardianPage.goto(support.href);
      assert.equal(await guardianPage.locator('article:visible').getAttribute('lang'), language);
      assert.equal(await guardianPage.locator('.switch-lang:visible').getAttribute('hreflang'), language === 'en' ? 'es' : 'en');
      await guardianPage.goto(support.href + '?lang=en#en');
      assert.equal(await guardianPage.locator('article:visible').getAttribute('lang'), 'en');
      await guardianPage.goto(privacy.href);
      assert.equal(await guardianPage.locator('html').getAttribute('lang'), language);
      await guardianPage.locator('article:visible a[href="#guardian-' + language + '"]').click();
      const methods = guardianPage.locator('#guardian-' + language);
      assert.equal(await methods.isVisible(), true);
      assert.equal(new URL(guardianPage.url()).hash, '#guardian-' + language);
      const [unitedStates, mexico] = await methods.locator('li').allInnerTexts();
      assert.match(unitedStates, /credit or debit card with Stripe|tarjeta de crédito o débito con Stripe/);
      assert.match(unitedStates, /Social Security number with Veratad|Seguro Social con Veratad/);
      assert.match(mexico, /CURP with Nubarium or a debit card with Stripe|CURP con Nubarium o una tarjeta de débito con Stripe/);
      assert.doesNotMatch(mexico, /credit|crédito|Veratad/i);
      const other = language === 'es' ? 'en' : 'es';
      await guardianPage.locator('header a[hreflang="' + other + '"]').click();
      assert.equal(await guardianPage.locator('html').getAttribute('lang'), other);
      await guardianPage.goto(privacy.href + '#guardian-' + other);
      assert.equal(await guardianPage.locator('article:visible').getAttribute('id'), other);
    } finally {
      await context.close();
    }
  }

  // The language and topic links also work as ordinary document fragments.
  const noScript = await browser.newContext({ javaScriptEnabled: false, locale: 'en-US' });
  try {
    const reader = await noScript.newPage();
    for (const [topic, fragment] of [['support', 'receipt-photo-es'], ['support', 'receipt-draft-es'], ['privacy', 'rights-es']]) {
      const source = new URL('./public/' + topic + '/index.html', import.meta.url);
      await reader.goto(source.href + '?lang=es#' + fragment);
      assert.equal(await reader.locator('article:visible').getAttribute('lang'), 'es');
      assert.ok(await reader.locator('#' + fragment).isVisible());
      await reader.locator('header [hreflang="en"]').click();
      assert.equal(await reader.locator('article:visible').getAttribute('lang'), 'en');
    }
  } finally {
    await noScript.close();
  }

  if (live) {
    const help = 'https://help.roominthecart.com';
    for (const [path, destination] of [
      ['/privacy', '/privacy'],
      ['/support', '/support'],
      ['/privacy?lang=es', '/privacy?lang=es#es'],
      ['/support?lang=es', '/support?lang=es#es'],
      ['/es/privacidad/', '/privacy?lang=es#es'],
      ['/es/soporte/', '/support?lang=es#es']
    ]) {
      const url = website + path;
      const response = await fetch(url, { redirect: 'manual' });
      assert.equal(response.status, 308, url);
      assert.equal(response.headers.get('location'), help + destination, url);
      assert.match(response.headers.get('x-robots-tag') ?? '', /\bnoindex\b/i, url);
      await response.body?.cancel();
    }
    for (const host of helpHosts) {
      for (const file of Object.keys(helpAssets).map(path => path.slice(1))) {
        const url = 'https://' + host + '/' + file;
        const response = await fetch(url, { redirect: 'manual' });
        assert.equal(response.status, 200, url);
        assert.match(response.headers.get('x-robots-tag') ?? '', /\bnoindex\b/i, url);
        assert.deepEqual(Buffer.from(await response.arrayBuffer()), await readFile(new URL('./public/' + file, import.meta.url)), url);
      }
      const root = 'https://' + host + '/';
      const entry = await fetch(root, {redirect:'manual'});
      assert.equal(entry.status, 307, root);
      assert.equal(new URL(entry.headers.get('location'),root).href, root + 'support');
      assert.match(entry.headers.get('x-robots-tag') ?? '', /\bnoindex\b/i, root);
      await entry.body?.cancel();
      for (const path of ['/terms', '/terms/', '/unknown-page']) {
        const url = 'https://' + host + path;
        const response = await fetch(url, { redirect: 'manual' });
        assert.equal(response.status, 404, url);
        assert.match(response.headers.get('content-type') ?? '', /text\/html/, url);
        assert.match(response.headers.get('x-robots-tag') ?? '', /\bnoindex\b/i, url);
        assert.deepEqual(Buffer.from(await response.arrayBuffer()), await readFile(new URL('./public/404.html', import.meta.url)), url);
      }
    }
    for (const [lang, locale] of Object.entries(locales)) {
      for (const path of [locale.home, locale.contact]) {
        const response = await page.goto(website + path);
        assert.equal(response.status(), 200, path);
        assert.equal(page.url(), website + path);
        assert.equal((await page.locator('html').getAttribute('lang')).split('-')[0], lang);
      }
    }
  }
} finally {
  await browser.close();
}
await verifyMobileHelp();
console.log(live ? 'Help pages, both public hosts and website destinations verified.' : 'Bilingual help pages and mobile Chromium/WebKit navigation verified.');
