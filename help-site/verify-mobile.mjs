import { helpAssets as types } from './assets.mjs';
import assert from 'node:assert/strict';
import { verifyHelpAnswers } from './verify-answers.mjs';
import { readFile } from 'node:fs/promises';
import { createServer } from 'node:http';
import { chromium, devices, expect, webkit } from '@playwright/test';

const config = JSON.parse(await readFile(new URL('./config.json', import.meta.url), 'utf8'));
const fallback = config.routes[config.routes.findIndex(rule => rule.handle === 'filesystem') + 1];
assert.equal(fallback.status, 404);

// Serve ordinary URLs so browser navigation exercises the shipped relative links.
const server = createServer(async (request, response) => {
  const path = new URL(request.url, 'http://localhost').pathname;
  const topic = /^\/(privacy|support)\/?$/.exec(path)?.[1];
  if (Object.hasOwn(types, path)) {
    const asset = new URL('./public' + path, import.meta.url);
    return response.writeHead(200, { 'Content-Type': types[path] }).end(await readFile(asset));
  }
  if (path === '/') {
    const home = config.routes.find(r => r.src === '^/$');
    assert.equal(home.status, 307);
    assert.equal(home.headers.Location, '/support');
    return response.writeHead(home.status, home.headers).end();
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
    const root = await page.goto(base + '/');
    assert.equal(root.status(), 200);
    assert.equal(new URL(page.url()).pathname, '/support');
    // With scripts disabled, CSS starts in English on an unqualified URL.
    // The Spanish link must still select the Spanish article via its fragment.
    if (!scripted) await page.locator('.switch-lang:visible').click();
    await expect(page.locator('article:visible')).toHaveAttribute('lang', 'es');
    for (const path of ['/terms', '/missing/nested/page']) {
      const response = await page.goto(base + path);
      assert.equal(response.status(), 404);
      assert.ok(await page.locator('#es h1').isVisible(), path + ' Spanish fallback');
      for (const lang of ['en', 'es']) {
        await page.getByRole('link', { name: lang === 'en' ? 'English' : 'Español', exact: true }).click();
        const article = page.locator('article:visible');
        await expect(article).toHaveAttribute('lang', lang);
        await page.evaluate(() => { document.documentElement.style.fontSize = '200%'; });
        assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth));
        const home = lang === 'en' ? 'https://roominthecart.com/' : 'https://roominthecart.com/es/';
        await expect(article.locator('a[href="' + home + '"]')).toBeVisible();
        for (const [topic, fragment] of [['support',lang],['support','browser-' + lang],['privacy',lang]]) {
          const href = '/' + topic + '?lang=' + lang + '#' + fragment;
          await article.locator('a[href="' + href + '"]').click();
          await page.waitForURL(base + href, {waitUntil: 'load'});
          await expect(page.locator('#' + fragment)).toBeVisible();
          await expect(page.locator('article:visible'), [path, topic, lang, scripted].join(' ')).toHaveAttribute('lang', lang);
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
    const bar = document.querySelector('.site-header').getBoundingClientRect();
    const lang = target.closest('article').lang;
    const link = document.querySelector('.floating-top[href="#' + lang + '"]');
    const up = link.getBoundingClientRect();
    const row = document.querySelector('.header-row[lang="' + lang + '"]');
    const brand = row.querySelector('.brand').getBoundingClientRect();
    const list = row.querySelector('.list-shortcut').getBoundingClientRect();
    const menu = row.querySelector('.site-menu > summary').getBoundingClientRect();
    const bounds = target.getBoundingClientRect();
    return {
      sticky: document.documentElement.hasAttribute('data-sticky-header'), headerTop: bar.top, headerBottom: bar.bottom, top: bounds.top,
      left: up.left, topEdge: up.top, width: up.width, height: up.height,
      tappable: link.contains(document.elementFromPoint(up.left + up.width / 2, up.top + up.height / 2)),
      headerRoom: brand.width > 0 && list.width > 0 && list.left - brand.right >= 46 &&
        Math.abs(brand.top - list.top) < 2 && Math.min(brand.height, list.height) >= 44,
      afterMenu: menu.width > 0 && menu.top >= Math.max(brand.bottom, list.bottom) &&
        up.left >= menu.right + 4 && up.top >= list.bottom && up.bottom <= bar.bottom,
      inGap: brand.width > 0 && list.width > 0 && up.left >= brand.right && up.right <= list.left &&
        up.top >= bar.top && up.bottom <= bar.bottom,
      articleLeft: target.closest('article').getBoundingClientRect().left,
      viewport: document.documentElement.clientWidth,
      content: document.documentElement.scrollWidth, screenHeight: innerHeight,
    };
  });
}

// Record the painted layout after fragment scrolling, native disclosures and ResizeObserver.
function readingPosition(heading, scripted) {
  return heading.evaluate(async (target, hasScript) => {
    if (hasScript) await new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve)));
    const header = document.querySelector('.site-header').getBoundingClientRect();
    return {
      scroll: scrollY, headingTop: target.getBoundingClientRect().top,
      headerTop: header.top, headerHeight: header.height,
      sticky: document.documentElement.hasAttribute('data-sticky-header'),
      fonts: document.fonts.status, scale: window.visualViewport?.scale,
    };
  }, scripted);
}

// Hold the fresh font responses through the first layout, including enlarged text.
// This makes the fallback-to-webfont transition explicit without a timed delay.
async function loadMenuPage(page, url, magnified) {
  let release;
  const firstLayout = new Promise(resolve => { release = resolve; });
  const fonts = '**/fonts/*.woff2';
  const holdFont = async route => { await firstLayout; await route.continue(); };
  await page.route(fonts, holdFont);
  try {
    const requested = page.waitForRequest(request => request.url().endsWith('/fonts/figtree-latin-wght-normal.woff2'));
    await page.goto(url, { waitUntil: 'domcontentloaded' });
    if (magnified) await page.evaluate(() => { document.documentElement.style.fontSize = '200%'; });
    await page.locator('.site-header').boundingBox();
    await requested;
  } finally {
    release();
  }
  await page.evaluate(() => document.fonts.ready);
  await page.unroute(fonts, holdFont);
}

// A fresh browser context for each language keeps prior article journeys and browser
// font caches out of the cold start. Coordinate taps keep the viewport in place.
async function verifyMenuPosition(browser, base, options, lang, magnified) {
  const page = await browser.newPage(options);
  const scripted = options.javaScriptEnabled;
  try {
    const url = base + '/support/?lang=' + lang;
    const fragment = '#receipt-draft-' + lang;
    await loadMenuPage(page, url + '#' + lang, magnified);
    const heading = page.locator(fragment + ' h3');
    const layout = await readingPosition(heading, scripted);
    // Start at the menu for a native scrolling header. For a sticky header, navigate
    // through the shopper's shortcut so an initial page-load fragment cannot move it later.
    if (layout.sticky) {
      await page.locator('article:visible .topics a[href="' + fragment + '"]').tap();
      await page.waitForURL(url + fragment);
    }
    const before = await readingPosition(heading, scripted);
    const label = [browser.browserType().name(), lang, 'scripted=' + scripted, 'magnified=' + magnified].join(' ');
    const menu = page.locator('.site-menu:visible');
    const trigger = menu.locator(':scope > summary');
    const box = await trigger.boundingBox();
    assert.ok((before.sticky ? before.scroll > 240 : before.scroll < 2) && box && box.y >= 0 && box.y + box.height <= 170,
      label + ' menu stays in reach ' + JSON.stringify({ before, box }));
    await page.touchscreen.tap(box.x + box.width/2, box.y + box.height/2);
    await page.waitForFunction(() => !!document.querySelector('.site-menu[open]'));
    const path = lang === 'es' ? '/es/plan-gratis/#compare-plans' : '/free/#compare-plans';
    assert.ok(await menu.locator('a[href="https://roominthecart.com' + path + '"]').isVisible(), 'plans reachable');
    const grocery = page.locator('.site-header .list-shortcut:visible').first();
    assert.equal(await grocery.getAttribute('href'), 'https://roominthecart.com' +
      (lang === 'es' ? '/es/lista-del-super/#worksheet' : '/grocery-list/#worksheet'));
    assert.ok(await page.evaluate(() => document.documentElement.scrollWidth === document.documentElement.clientWidth),
      'menu fits without horizontal scrolling');
    const opened = await readingPosition(heading, scripted);
    const openBox = await trigger.boundingBox();
    await page.touchscreen.tap(openBox.x + openBox.width/2, openBox.y + openBox.height/2);
    await page.waitForFunction(() => !document.querySelector('.site-menu[open]'));
    const after = await readingPosition(heading, scripted);
    const diagnostic = label + ' reading position ' + JSON.stringify({ before, opened, after });
    assert.ok(Math.abs(after.scroll - before.scroll) <= 2, diagnostic);
    assert.ok(Math.abs(after.headingTop - before.headingTop) <= 2, diagnostic);
    if (before.sticky) {
      assert.ok(Math.abs(opened.scroll - before.scroll) <= 2 && Math.abs(opened.headingTop - before.headingTop) <= 2, diagnostic);
    }
  } finally {
    await page.close();
  }
}

async function exerciseMobile(browser, base, scripted, magnified) {
  const options = {
    ...devices['iPhone 16'], javaScriptEnabled: scripted, reducedMotion: 'reduce',
    colorScheme: magnified ? 'dark' : 'light',
    viewport: { width: magnified ? 320 : 390, height: magnified ? 640 : 844 }
  };
  const context = await browser.newContext(options);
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
        await expect(article).toHaveAttribute('id', lang);
        const surfaces = await article.evaluate(current => [
          document.body, document.querySelector('.site-header'), current.querySelector('.index'), current.querySelector('.answers')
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
        if (scripted) await page.locator('.floating-top[lang="' + lang + '"]').waitFor({ state: 'visible' });
        const label = [browser.browserType().name(), scripted, magnified, topic, lang].join(' ');
        await expect(async () => {
          const m = await measure(target);
          assert.equal(m.content, m.viewport, label + ' horizontal fit');
          if (m.sticky) assert.ok(Math.abs(m.headerTop) <= 1 && m.headerBottom <= m.screenHeight / 4, label + ' sticky masthead');
          const readingTop = m.sticky ? m.headerBottom : 0;
          assert.ok(m.top >= readingTop - 1 && m.top < readingTop + 32, label + ' uncovered anchor ' + JSON.stringify(m));
          if (scripted) {
            assert.ok(m.left >= 0 && m.width >= 44 && m.height >= 44, label + ' return target');
            assert.ok(m.articleLeft < 32, label + ' full-width reading column');
            assert.ok(m.tappable && m.left + m.width <= m.viewport, label + ' return link receives the tap ' + JSON.stringify(m));
            // A long list label can fill the first row at 200%. The pear
            // must still stay above the text, beside the second-row menu.
            if (m.sticky) {
              const inHeader = m.headerRoom ? m.inGap : magnified && m.afterMenu;
              assert.ok(inHeader && m.topEdge + m.height < m.top, label + ' return link fits in header, clear of the answer ' + JSON.stringify(m));
            } else {
              assert.ok(m.left < 16 && m.topEdge + m.height <= m.screenHeight && m.topEdge >= m.screenHeight - 72, label + ' floating return stays low on short screens ' + JSON.stringify(m));
            }
          }
        }).toPass({timeout: 5000});
        const returnName = lang === 'es' ? 'Volver arriba' : 'Back to top';
        const up = page.getByRole('link', {name: returnName, exact: true});
        await expect(up).toHaveCount(1);
        await expect(up).toHaveClass('floating-top');
        assert.equal(await up.getAttribute('href'), '#' + lang);
        await up.focus();
        assert.equal(await up.evaluate(link => link === document.activeElement), true, label + ' keyboard focus');
        await page.keyboard.press('Enter');
        await page.waitForURL(url + '#' + lang);
        await expect.poll(() => page.evaluate(() => scrollY), {message: label + ' returns to document start'}).toBeLessThan(2);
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
        await page.waitForURL(base + '/' + otherTopic + '?lang=' + lang + '#' + lang);
        await expect(page.locator('article:visible'), label + ' translated policy link').toHaveAttribute('lang', lang);
        await page.locator('.switch-lang[hreflang="' + otherLang + '"]').tap();
        await page.waitForURL(base + '/' + otherTopic + '?lang=' + otherLang + '#' + otherLang);
        await expect(page.locator('article:visible'), label + ' language change').toHaveAttribute('lang', otherLang);
        await page.locator('article:visible footer').scrollIntoViewIfNeeded();
        const translatedReturn = page.getByRole('link', {name: otherLang === 'es' ? 'Volver arriba' : 'Back to top', exact: true});
        await expect(translatedReturn).toHaveCount(1);
        await translatedReturn.tap();
        await page.waitForFunction(() => scrollY < 2);
      }
    }
    for (const lang of ['en', 'es']) await verifyMenuPosition(browser, base, options, lang, magnified);
    await page.setViewportSize({ width: 740, height: 320 });
    await page.goto(base + '/privacy/?lang=es#rights-es');
    // Wait for the actual browser fragment landing and its final font geometry.
    // Do not move the page in the test: a covered or misplaced heading must fail.
    await page.evaluate(() => document.fonts.ready);
    await expect(async () => {
      const landscape = await measure(page.locator('#rights-es'));
      const context = [browser.browserType().name(), scripted, magnified, JSON.stringify(landscape)].join(' ');
      if (scripted) assert.ok(landscape.sticky && landscape.headerBottom < 80 && landscape.headerTop === 0, 'compact landscape masthead ' + context);
      const readingTop = landscape.sticky ? landscape.headerBottom : 0;
      assert.ok(landscape.top >= readingTop - 1 && landscape.top < readingTop + 32, 'landscape anchor ' + context);
    }).toPass({timeout: 5000});
  } finally {
    await context.close();
  }
}

// Slow fonts and different installed fallbacks must not move a fragment the reader
// already reached. Both desktop CI and a phone can encounter different font metrics.
async function verifyColdLandscape(browser, base) {
  const page = await browser.newPage({...devices['iPhone 16'], javaScriptEnabled: false, viewport: {width: 740, height: 320}});
  let releaseFont;
  const reading = new Promise(resolve => { releaseFont = resolve; });
  try {
    await page.route('**/shell.css', async route => {
      const response = await route.fetch();
      const css = await response.text();
      await route.fulfill({response, body: css + '\nbody { font-family: Figtree, monospace; }'});
    });
    await page.route('**/figtree-*.woff2', async route => { await reading; await route.continue(); });
    await page.goto(base + '/privacy/?lang=es#rights-es', {waitUntil: 'domcontentloaded'});
    const heading = page.locator('#rights-es');
    const offset = () => heading.evaluate(el => Math.abs(el.getBoundingClientRect().top));
    await expect.poll(offset, {message: 'Spanish rights heading reached with the fallback font'}).toBeLessThanOrEqual(2);
    releaseFont();
    await page.evaluate(() => document.fonts.ready);
    await page.waitForLoadState('load');
    await expect.poll(offset, {message: 'late font preserves the rights heading position'}).toBeLessThanOrEqual(2);
  } finally {
    releaseFont();
    await page.close();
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
      const language = lang => page.locator('header .switch-lang[hreflang="' + lang + '"]');
      for (const [word, expected] of [
        ['copy what’s left', ['copy-list']], ['copiar lo que falta', ['copy-list']],
        ['two stores', ['two-stores']], ['dos tiendas', ['two-stores']],
        ['receipt', ['receipt-photo', 'receipt-draft', 'recovery']], ['ticket', ['receipt-photo', 'receipt-draft', 'recovery']],
        ['recibo', ['receipt-photo', 'receipt-draft', 'recovery']], ['pantry', ['receipt-photo', 'receipt-draft', 'recovery', 'backup', 'offline', 'food-reminder']],
        ['despensa', ['receipt-photo', 'receipt-draft', 'recovery', 'backup', 'offline', 'food-reminder']], ['offline', ['offline', 'summary']],
        ['sin conexión', ['offline', 'summary']], ['restore purchases', ['restore']], ['cancel renewal', ['renewal']],
        ['reinstall', ['restore']], ['I reinstalled the app', ['restore']], ['reinstalé la app', ['restore']],
        ['new phone', ['restore', 'recovery']], ['iPhone nuevo', ['restore', 'recovery']],
        ['cambié de teléfono', ['restore', 'recovery']],
        ['phone locks', ['receipt-draft']], ['screen locked', ['receipt-draft']],
        ['bloquear', ['message-safety', 'receipt-draft']], ['bloqueé la pantalla', ['receipt-draft']],
        ['my partner', ['household-invite', 'household', 'share-list']], ['mi pareja', ['household-invite', 'household', 'share-list']],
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
      assert.equal(await page.evaluate(() => document.activeElement.id), 'receipt-draft-es');
      assert.equal(await search.inputValue(), 'ticket');
      assert.deepEqual(await matches(), ['receipt-photo', 'receipt-draft', 'recovery']);
      assert.equal(await visible.locator('#receipt-draft-es .answer-copy').isVisible(), true);
      assert.equal(await visible.locator('.answer-count').innerText(), '3 temas de ayuda');
      assert.equal(await page.locator('.brand:visible').getAttribute('href'), 'https://roominthecart.com/es/');
      await page.goBack();
      await expect(visible).toHaveAttribute('lang', 'en');
      assert.equal(await search.inputValue(), 'ticket');
      await search.fill('zzzz');
      assert.equal(await visible.locator('.answer-count').innerText(), '0 help topics');
      await language('es').click();
      assert.ok(await visible.locator('.empty').isVisible());
      await visible.locator('.empty button').click();
      assert.ok(await search.evaluate(input => input === document.activeElement));
      assert.equal((await matches()).length, 34);
      await search.fill('zzzz');
      await expect(visible.locator('.empty a[href*="#web-tools"]')).toHaveAttribute('href', 'https://roominthecart.com/es/funciones/#web-tools');
      await visible.locator('.empty a[href="#contact-es"]').click();
      assert.equal(await search.inputValue(), '');
      assert.ok(await visible.locator('#contact-es .answer-copy').isVisible());
      assert.equal(await page.evaluate(() => document.documentElement.scrollWidth), width);
      const returnOverlay = await page.evaluate(() => {
        const strip = getComputedStyle(document.body, '::after');
        const link = document.querySelector('.floating-top[lang="es"]');
        return { strip: strip.position === 'fixed' && strip.content !== 'none',
          pear: link.querySelector('img')?.getAttribute('src') };
      });
      assert.equal(returnOverlay.strip, false, 'A full-width strip hides the last lines on small screens');
      assert.equal(returnOverlay.pear, '/pear-up.webp');
      // A language change can reveal below-the-fold examples for the first time.
      await page.evaluate(async () => {
        const shown = [...document.images].filter(img => img.getBoundingClientRect().width > 0);
        await Promise.all(shown.map(img => { img.loading = 'eager'; return img.decode(); }));
      });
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
        await verifyHelpAnswers(browser, base);
        await verifyTopicSearch(browser, base);
        await verifyColdLandscape(browser, base);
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
