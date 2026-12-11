import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { createServer } from 'node:http';
import { chromium, devices, webkit } from '@playwright/test';

const config = JSON.parse(await readFile(new URL('./config.json', import.meta.url), 'utf8'));
const fallback = config.routes[config.routes.findIndex(rule => rule.handle === 'filesystem') + 1];
assert.equal(fallback.status, 404);

// Serve ordinary URLs so browser navigation exercises the shipped relative links.
const server = createServer(async (request, response) => {
  const path = new URL(request.url, 'http://localhost').pathname;
  const topic = /^\/(privacy|support)\/?$/.exec(path)?.[1];
  if (path === '/fonts/figtree-latin-wght-normal.woff2' || path === '/icon.png') {
    const asset = new URL('./public' + path, import.meta.url);
    return response.writeHead(200, { 'Content-Type': path === '/icon.png' ? 'image/png' : 'font/woff2' }).end(await readFile(asset));
  }
  if (!topic) {
    assert.match(path, new RegExp(fallback.src));
    const document = await readFile(new URL('./public' + fallback.dest, import.meta.url));
    return response.writeHead(fallback.status, { 'Content-Type': 'text/html; charset=utf-8' }).end(document);
  }
  const source = new URL('./public/' + topic + '/index.html', import.meta.url);
  response.writeHead(200, { 'Content-Type': 'text/html; charset=utf-8' }).end(await readFile(source));
});

async function verifyMissingLinks(browser, base, scripted) {
  const page = await browser.newPage({ javaScriptEnabled: scripted, locale: 'es-MX', viewport: { width: 320, height: 640 } });
  try {
    for (const path of ['/', '/terms', '/missing/nested/page']) {
      const response = await page.goto(base + path);
      assert.equal(response.status(), 404);
      assert.ok(await page.locator('#es h1').isVisible(), path + ' Spanish fallback');
      for (const lang of ['en', 'es']) {
        await page.getByRole('link', { name: lang === 'en' ? 'English' : 'Español', exact: true }).click();
        const article = page.locator('article:visible');
        assert.equal(await article.getAttribute('lang'), lang);
        await page.evaluate(() => { document.documentElement.style.fontSize = '200%'; });
        assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth));
        for (const topic of ['support', 'privacy']) {
          await article.locator('a[href^="/' + topic + '?"]').click();
          assert.equal(page.url(), base + '/' + topic + '?lang=' + lang + '#' + lang);
          assert.equal(await page.locator('article:visible').getAttribute('lang'), lang);
          await page.goBack();
        }
      }
    }
  } finally {
    await page.close();
  }
}

function measure(locator) {
  return locator.evaluate(target => {
    const bar = document.querySelector('.masthead').getBoundingClientRect();
    const up = document.querySelector('.to-top[href="#' + target.closest('article').lang + '"]').getBoundingClientRect();
    const bounds = target.getBoundingClientRect();
    return {
      headerTop: bar.top, headerBottom: bar.bottom, top: bounds.top,
      left: up.left, topEdge: up.top, width: up.width, height: up.height,
      articleLeft: target.closest('article').getBoundingClientRect().left,
      viewport: document.documentElement.clientWidth,
      content: document.documentElement.scrollWidth, screenHeight: innerHeight,
    };
  });
}

async function exerciseMobile(browser, base, scripted, magnified) {
  const context = await browser.newContext({
    ...devices['iPhone 16'], javaScriptEnabled: scripted, reducedMotion: 'reduce',
    colorScheme: magnified ? 'dark' : 'light',
    viewport: { width: magnified ? 320 : 390, height: magnified ? 640 : 844 }
  });
  try {
    const page = await context.newPage();
    for (const topic of ['support', 'privacy']) {
      for (const lang of ['en', 'es']) {
        const otherLang = lang === 'en' ? 'es' : 'en';
        const otherTopic = topic === 'privacy' ? 'support' : 'privacy';
        const fragment = (topic === 'privacy' ? 'guardian-' : 'receipt-draft-') + lang;
        const url = base + '/' + topic + '/?lang=' + lang;
        await page.goto(url + '#' + lang);
        if (magnified) await page.evaluate(() => { document.documentElement.style.fontSize = '200%'; });
        const article = page.locator('article:visible');
        assert.equal(await article.getAttribute('id'), lang);
        const surfaces = await article.evaluate(current => [
          document.body, document.querySelector('.masthead'), current.querySelector('.index'), current.querySelector('.answers')
        ].map(element => getComputedStyle(element).backgroundColor));
        assert.deepEqual(surfaces, Array(4).fill('rgb(255, 255, 255)'), 'white reading surfaces in both system themes');
        const heading = article.locator('h1');
        const loadedFont = await heading.evaluate(async () => {
          await document.fonts.ready;
          return [...document.fonts].some(font => font.family === 'Figtree' && font.status === 'loaded');
        });
        assert.ok(loadedFont, topic + ' ' + lang + ' self-hosted Figtree');
        const sizes = await heading.evaluate(h1 => ({
          heading: parseFloat(getComputedStyle(h1).fontSize),
          section: parseFloat(getComputedStyle(document.querySelector('.answers h2')).fontSize),
          body: parseFloat(getComputedStyle(document.body).fontSize)
        }));
        assert.ok(sizes.heading > sizes.section && sizes.section > sizes.body, 'reading hierarchy');
        if (magnified) assert.ok(sizes.body >= 32, 'reader uses the larger text size');
        await article.locator('.topics a[href="#' + fragment + '"]').tap();
        await page.waitForURL(url + '#' + fragment);
        const target = article.locator('#' + fragment);
        const m = await measure(target);
        const label = [browser.browserType().name(), scripted, magnified, topic, lang].join(' ');
        assert.equal(m.content, m.viewport, label + ' horizontal fit');
        assert.ok(Math.abs(m.headerTop) <= 1 && m.headerBottom <= m.screenHeight / 4, label + ' sticky masthead ' + JSON.stringify(m));
        assert.ok(m.top >= m.headerBottom && m.top < m.headerBottom + 32, label + ' uncovered anchor ' + JSON.stringify(m));
        if (scripted) {
          assert.ok(m.left >= 0 && m.width >= 44 && m.height >= 44, label + ' return target');
          assert.ok(m.articleLeft < 32, label + ' full-width reading column');
          assert.ok(m.topEdge >= m.headerTop && m.topEdge + m.height <= m.headerBottom, label + ' return link in the masthead');
        }
        // The scroll event can follow the fragment change. Keep the intended
        // control even when the footer link is the first visible match.
        const up = scripted ? page.locator('.to-top[lang="' + lang + '"]') :
          article.locator('footer a[href="#' + lang + '"]');
        await up.waitFor({ state: 'visible' });
        assert.equal(await up.getAttribute('href'), '#' + lang);
        if (scripted) assert.equal(await up.getAttribute('aria-label'), lang === 'es' ? 'Volver arriba' : 'Back to top');
        await up.focus();
        assert.equal(await up.evaluate(link => link === document.activeElement), true, label + ' keyboard focus');
        await page.keyboard.press('Enter');
        await page.waitForURL(url + '#' + lang);
        assert.ok(await page.evaluate(() => scrollY < 2), label + ' returns to document start');
        assert.equal(await article.evaluate(el => el === document.activeElement), true, label + ' focus returns to the article');

        const peer = article.locator('.peer');
        const hasSearch = scripted && topic === 'support';
        const previous = hasSearch ? article.getByRole('searchbox') : article;
        if (hasSearch) {
          await page.keyboard.press('Tab');
          assert.ok(await previous.evaluate(el => el === document.activeElement), label + ' search gets focus first');
        }
        await page.keyboard.press('Tab');
        if (browser.browserType().name() === 'webkit' && !await peer.evaluate(el => el === document.activeElement)) {
          // With Safari's default keyboard preference, Option-Tab includes links.
          await previous.focus();
          await page.keyboard.press('Alt+Tab');
        }
        assert.equal(await peer.evaluate(el => el === document.activeElement), true, label + ' next keyboard stop');
        await peer.tap();
        await page.waitForURL(base + '/' + otherTopic + '/?lang=' + lang + '#' + lang);
        assert.equal(await page.locator('article:visible').getAttribute('lang'), lang, label + ' translated policy link');
        await page.locator('.languages a[hreflang="' + otherLang + '"]').tap();
        await page.waitForURL(base + '/' + otherTopic + '/?lang=' + otherLang + '#' + otherLang);
        assert.equal(await page.locator('article:visible').getAttribute('lang'), otherLang, label + ' language change');
        const footerTop = page.locator('article:visible footer a[href="#' + otherLang + '"]');
        await footerTop.tap();
        await page.waitForFunction(() => scrollY < 2);
      }
    }
    // Tap at the visible sticky control just as a finger would. A locator click
    // may scroll the document itself before clicking and mask a misplaced header.
    for (const lang of ['en', 'es']) {
      await page.goto(base + '/support/?lang=' + lang + '#receipt-draft-' + lang);
      if (magnified) await page.evaluate(() => { document.documentElement.style.fontSize = '200%'; });
      await page.locator('#receipt-draft-' + lang).evaluate(el => el.scrollIntoView());
      const before = await page.evaluate(() => scrollY);
      const menu = page.locator('.help-menu:visible');
      const trigger = menu.locator(':scope > summary');
      const box = await trigger.boundingBox();
      assert.ok(before > 240 && box && box.y >= 0 && box.y + box.height < 150, 'menu stays in reach');
      await page.touchscreen.tap(box.x + box.width/2, box.y + box.height/2);
      await page.waitForFunction(() => !!document.querySelector('.help-menu[open]'));
      const path = lang === 'es' ? '/es/plan-gratis/#compare-plans' : '/free/#compare-plans';
      assert.ok(await menu.locator('a[href="https://roominthecart.com' + path + '"]').isVisible(), 'plans reachable');
      const grocery = page.locator('.masthead .list-shortcut:visible').first();
      assert.equal(await grocery.getAttribute('href'), 'https://roominthecart.com' +
        (lang === 'es' ? '/es/lista-del-super/#worksheet' : '/grocery-list/#worksheet'));
      assert.ok(await page.evaluate(() => document.documentElement.scrollWidth === document.documentElement.clientWidth),
        'menu fits without horizontal scrolling');
      await page.touchscreen.tap(box.x + box.width/2, box.y + box.height/2);
      await page.waitForFunction(() => !document.querySelector('.help-menu[open]'));
      assert.ok(Math.abs(await page.evaluate(() => scrollY) - before) <= 2, 'reading position preserved');
    }
    await page.setViewportSize({ width: 740, height: 320 });
    await page.goto(base + '/privacy/?lang=es#rights-es');
    const landscape = await measure(page.locator('#rights-es'));
    assert.ok(landscape.headerBottom < 80 && landscape.headerTop === 0, 'compact landscape masthead');
    assert.ok(landscape.top >= landscape.headerBottom && landscape.top < landscape.headerBottom + 32, 'landscape anchor');
  } finally {
    await context.close();
  }
}

async function verifyTopicSearch(browser, base) {
  const page = await browser.newPage();
  try {
    for (const width of [320, 390, 768, 1280]) {
      await page.setViewportSize({ width, height: 844 });
      await page.goto(base + '/support/?lang=en#en');
      const visible = page.locator('article:visible');
      const search = visible.getByRole('searchbox');
      const matches = () => visible.locator('.answers > section:visible').evaluateAll(sections =>
        sections.map(section => section.id.slice(0, -3)));
      const language = lang => page.locator('header .languages a[hreflang="' + lang + '"]');
      for (const [word, expected] of [
        ['receipt', ['receipt-photo', 'receipt-draft']], ['ticket', ['receipt-photo', 'receipt-draft']],
        ['recibo', ['receipt-photo', 'receipt-draft']], ['pantry', ['receipt-photo', 'offline', 'receipt-draft', 'recovery']],
        ['despensa', ['receipt-photo', 'offline', 'receipt-draft', 'recovery']], ['offline', ['offline']],
        ['sin conexión', ['offline']], ['restore purchases', ['restore']], ['cancel renewal', ['renewal']],
        ['reinstall', ['restore']], ['I reinstalled the app', ['restore']], ['reinstalé la app', ['restore']],
        ['new phone', ['restore', 'recovery']], ['iPhone nuevo', ['restore', 'recovery']],
        ['cambié de teléfono', ['restore', 'recovery']],
        ['phone locks', ['receipt-draft']], ['screen locked', ['receipt-draft']],
        ['bloquear', ['receipt-draft']], ['bloqueé la pantalla', ['receipt-draft']],
        ['my partner', ['household', 'share-list']], ['mi pareja', ['household', 'share-list']],
        ['share with my partner', ['share-list']], ['compartir con mi pareja', ['share-list']]
      ]) {
        await search.fill(word);
        assert.deepEqual(await matches(), expected, word + ' at ' + width);
      }
      // Follow a situation in each language, from the Help home screen to the instructions.
      for (const [lang, query, update] of [
        ['en', 'my phone locked', 'Update saved draft'],
        ['es', 'se bloqueó mi teléfono', 'Actualizar el borrador guardado'],
      ]) {
        await page.goto(base + '/support/?lang=' + lang + '#' + lang);
        await search.fill(query);
        const draft = visible.locator('#receipt-draft-' + lang);
        await draft.locator('summary').click();
        assert.ok(await draft.getByText(update, { exact: true }).isVisible());
        await search.fill(lang === 'es' ? 'cambie de telefono' : 'new phone');
        const restore = visible.locator('#restore-' + lang);
        await restore.locator('summary').click();
        await restore.getByRole('link', { name: lang === 'es' ? 'pasos para trasladar los registros' : 'steps for moving records' }).click();
        assert.ok(await visible.locator('#recovery-' + lang + ' .answer-copy').isVisible());
      }
      await page.goto(base + '/support/?lang=en#en');
      await search.fill('ticket');
      await visible.locator('#receipt-draft-en .answer > summary').focus();
      await page.keyboard.press('Enter');
      assert.equal(await visible.locator('#receipt-draft-en .answer-copy').isVisible(), true);
      await language('es').click();
      assert.equal(new URL(page.url()).hash, '#receipt-draft-es');
      assert.equal(await search.inputValue(), 'ticket');
      assert.deepEqual(await matches(), ['receipt-photo', 'receipt-draft']);
      assert.equal(await visible.locator('#receipt-draft-es .answer-copy').isVisible(), true);
      assert.equal(await visible.locator('.answer-count').innerText(), '2 temas de ayuda');
      assert.equal(await page.locator('.brand:visible').getAttribute('href'), 'https://roominthecart.com/es/');
      await page.goBack();
      assert.equal(await visible.getAttribute('lang'), 'en');
      assert.equal(await search.inputValue(), 'ticket');
      await search.fill('zzzz');
      assert.equal(await visible.locator('.answer-count').innerText(), '0 help topics');
      await language('es').click();
      assert.ok(await visible.locator('.empty').isVisible());
      await visible.locator('.empty button').click();
      assert.ok(await search.evaluate(input => input === document.activeElement));
      assert.equal((await matches()).length, 10);
      await search.fill('zzzz');
      await visible.locator('.empty a').click();
      assert.equal(await search.inputValue(), '');
      assert.ok(await visible.locator('#contact-es .answer-copy').isVisible());
      assert.equal(await page.evaluate(() => document.documentElement.scrollWidth), width);
      assert.equal(await page.evaluate(() => getComputedStyle(document.body, '::after').position), 'static');
      assert.equal(await page.evaluate(() => [...document.images].filter(img => img.getBoundingClientRect().width > 0).every(img => img.complete && img.naturalWidth > 0)), true);
    }
  } finally {
    await page.close();
  }
}

export async function verifyMobileHelp() {
  await new Promise(resolve => server.listen(0, '127.0.0.1', resolve));
  const base = 'http://127.0.0.1:' + server.address().port;
  try {
    for (const engine of [chromium, webkit]) {
      const browser = await engine.launch(engine === chromium ? { executablePath: process.env.CHROMIUM_BINARY } : {});
      try {
        await verifyTopicSearch(browser, base);
        for (const scripted of [true, false]) {
          await verifyMissingLinks(browser, base, scripted);
          for (const magnified of [false, true]) await exerciseMobile(browser, base, scripted, magnified);
        }
      } finally {
        await browser.close();
      }
    }
  } finally {
    await new Promise(resolve => server.close(resolve));
  }
}
