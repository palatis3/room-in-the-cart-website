// Render directly from the localized homepage lead and tracked artwork, offline.
import { execFileSync } from 'node:child_process';
import { readFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import { chromium } from 'playwright';

const src = new URL('../src/', import.meta.url);
const media = new URL('media/', src);
const locales = ['en-US', 'es-MX'];
const leads = JSON.parse(execFileSync('python3', ['-B', '-c', [
  'import json, sys',
  'from market_home import market_home',
  'print(json.dumps([market_home(locale) for locale in sys.argv[1:]]))',
].join('\n'), ...locales], { cwd: src, encoding: 'utf8' }));

async function dataURL(name, type) {
  const data = await readFile(new URL(name, media));
  return 'data:' + type + ';base64,' + data.toString('base64');
}

const [bitter, figtree, icon, illustration] = await Promise.all([
  dataURL('fonts/bitter-latin-800.woff2', 'font/woff2'),
  dataURL('fonts/figtree-latin-wght-normal.woff2', 'font/woff2'),
  dataURL('app-icon.png', 'image/png'),
  dataURL('kitchen-print-960.webp', 'image/webp'),
]);

const browser = await chromium.launch({ executablePath: process.env.CHROMIUM_BINARY });
try {
  const page = await browser.newPage({
    viewport: { width: 1200, height: 630 }, deviceScaleFactor: 1, offline: true,
  });
  await page.setContent(`<!doctype html><html><head><meta charset="utf-8"><style>
    @font-face { font-family: Bitter; src: url("${bitter}"); font-weight: 800; }
    @font-face { font-family: Figtree; src: url("${figtree}"); font-weight: 300 900; }
    * { box-sizing: border-box; }
    body { margin: 0; background: #fbf7f0; color: #281b29; border-top: 6px solid #5e2a50; }
    header { height: 98px; margin: 0 40px; display: flex; align-items: center; gap: 14px;
      color: #5e2a50; font: 800 38px/1 Bitter, Georgia, serif; letter-spacing: -.04em; }
    header img { width: 52px; height: 52px; border-radius: 12px; }
    main { display: grid; grid-template-columns: 1fr 1fr; height: 492px; margin: 0 40px;
      border-block: 2px solid #c4b6af; }
    figure { display: grid; align-items: center; margin: 0; background: #f2ebe3;
      border-right: 1px solid #c4b6af; }
    figure img { display: block; width: 100%; }
    section { align-self: center; padding: 0 4px 0 40px; }
    h1 { margin: 0; font: 800 68px/1.035 Bitter, Georgia, serif; letter-spacing: -.04em; text-wrap: balance; }
    p { margin: 22px 0 0; font: 500 28px/1.25 Figtree, sans-serif; }
  </style></head><body>
    <header><img src="${icon}" alt="">Room in the Cart</header>
    <main><figure><img src="${illustration}" alt=""></figure><section><h1></h1><p></p></section></main>
  </body></html>`);
  for (const [index, locale] of locales.entries()) {
    await page.evaluate(async ({ locale, lead }) => {
      document.documentElement.lang = locale;
      const template = document.createElement('template');
      template.innerHTML = lead;
      for (const tag of ['h1', 'p']) {
        document.querySelector('section ' + tag).textContent = template.content.querySelector('.market-copy ' + tag).textContent;
      }
      await document.fonts.ready;
      await Promise.all(Array.from(document.images, image => image.decode()));
      const copy = document.querySelector('section').getBoundingClientRect();
      const frame = document.querySelector('main').getBoundingClientRect();
      if (copy.top < frame.top || copy.bottom > frame.bottom || document.documentElement.scrollWidth > innerWidth) {
        throw Error(locale + ' card copy exceeds its frame');
      }
    }, { locale, lead: leads[index] });
    await page.screenshot({ path: fileURLToPath(new URL('share-' + locale + '.jpg', media)), type: 'jpeg', quality: 90 });
  }
} finally {
  await browser.close();
}
