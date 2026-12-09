import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { createServer } from 'node:http';
import { chromium, devices, webkit } from '@playwright/test';

// Serve ordinary URLs so browser navigation exercises the shipped relative links.
const server = createServer(async (request, response) => {
  const path = new URL(request.url, 'http://localhost').pathname;
  const topic = /^\/(privacy|support)\/?$/.exec(path)?.[1];
  if (path === '/fonts/bitter-latin-800.woff2') {
    const font = new URL('./public' + path, import.meta.url);
    return response.writeHead(200, { 'Content-Type': 'font/woff2' }).end(await readFile(font));
  }
  if (!topic) return response.writeHead(404).end();
  const source = new URL('./public/' + topic + '/index.html', import.meta.url);
  response.writeHead(200, { 'Content-Type': 'text/html; charset=utf-8' }).end(await readFile(source));
});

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
          return [...document.fonts].some(font => font.family === 'Bitter' && font.status === 'loaded');
        });
        assert.ok(loadedFont, topic + ' ' + lang + ' self-hosted Bitter');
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
          assert.ok(m.topEdge > m.screenHeight / 2, label + ' floating control in lower half');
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
        await page.keyboard.press('Tab');
        if (browser.browserType().name() === 'webkit' && !await peer.evaluate(el => el === document.activeElement)) {
          // With Safari's default keyboard preference, Option-Tab includes links.
          await article.focus();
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
    await page.setViewportSize({ width: 740, height: 320 });
    await page.goto(base + '/privacy/?lang=es#rights-es');
    const landscape = await measure(page.locator('#rights-es'));
    assert.ok(landscape.headerBottom < 80 && landscape.headerTop === 0, 'compact landscape masthead');
    assert.ok(landscape.top >= landscape.headerBottom && landscape.top < landscape.headerBottom + 32, 'landscape anchor');
  } finally {
    await context.close();
  }
}

export async function verifyMobileHelp() {
  await new Promise(resolve => server.listen(0, '127.0.0.1', resolve));
  const base = 'http://127.0.0.1:' + server.address().port;
  try {
    for (const engine of [chromium, webkit]) {
      const browser = await engine.launch(engine === chromium ? { executablePath: process.env.CHROMIUM_BINARY } : {});
      try {
        for (const scripted of [true, false]) {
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
