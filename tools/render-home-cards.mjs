// Render the two homepage previews from their localized hero copy and bundled artwork.
import { execFileSync } from 'node:child_process';
import { readFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import { chromium } from 'playwright';

const src = new URL('../src/', import.meta.url);
const media = new URL('media/', src);
const locales = ['en-US', 'es-MX'];
const leads = JSON.parse(execFileSync('python3', ['-B', '-c', [
  'import json, sys',
  'from product_home import render',
  'print(json.dumps([render(locale) for locale in sys.argv[1:]]))',
].join('\n'), ...locales], { cwd: src, encoding: 'utf8' }));

async function dataURL(name, type) {
  const data = await readFile(new URL(name, media));
  return 'data:' + type + ';base64,' + data.toString('base64');
}

const [figtree, bitter, icon, pear] = await Promise.all([
  dataURL('fonts/figtree-latin-wght-normal.woff2', 'font/woff2'),
  dataURL('fonts/bitter-latin-800.woff2', 'font/woff2'),
  dataURL('app-icon.png', 'image/png'),
  dataURL('kitchen/pear-chef.webp', 'image/webp'),
]);

const browser = await chromium.launch({ executablePath: process.env.CHROMIUM_BINARY });
try {
  const page = await browser.newPage({
    viewport: { width: 1200, height: 630 }, deviceScaleFactor: 1, offline: true,
  });
  await page.setContent(`<!doctype html><html><head><meta charset="utf-8"><style>
    @font-face { font-family: Figtree; src: url("${figtree}"); font-weight: 300 900; }
    @font-face { font-family: Bitter; src: url("${bitter}"); font-weight: 800; }
    * { box-sizing: border-box; }
    body { margin: 0; background: white; color: #23251f; font-family: Figtree, sans-serif; }
    header { height: 94px; padding-inline: 54px; display: flex; align-items: center; gap: 13px;
      border-bottom: 1px solid #d6d9cf; color: #592549; font-size: 37px; font-weight: 680; letter-spacing: -.043em; }
    header img { width: 48px; height: 48px; border-radius: 11px; }
    header, h1 { font-family:Bitter,serif; font-weight:800; }
    main { position:relative; border-radius:25px; margin:24px; display:grid; align-items:center;
      height:484px; background:#f3f5ec; border:1px solid #dce2cf; overflow:hidden; }
    .photo { position:absolute; right:24px; width:47%; height:90%; border-radius:20px; object-fit:cover; object-position:76% center; }
    .chef { position:absolute; right:34px; bottom:24px; width:94px; height:auto; transform:rotate(8deg); }
    section { margin-left:34px; width:495px; color:#44233c; }
    p, h1 { margin: 0; }
    .hero-product { color: #4f573d; font-size: 24px; font-weight: 700; }
    h1 { margin-block: 18px; font-size: 64px; font-weight: 800; line-height: 1.02;
      letter-spacing: -.045em; text-wrap: balance; }
    h1 em { display: block; font-style: normal; }
    .hero-description { font-size: 26px; line-height: 1.3; }
  </style></head><body>
    <header><img src="${icon}" alt="">Room in the Cart</header>
    <main><img class="photo" alt=""><img class="chef" src="${pear}" alt=""><section><p class="hero-product"></p><h1></h1><p class="hero-description"></p></section></main>
  </body></html>`);
  for (const [index, locale] of locales.entries()) {
    const stem = locale === 'en-US' ? 'quesadilla-plate' : 'enfrijoladas-plate';
    const photo = await dataURL(stem + '-1440.avif', 'image/avif');
    await page.evaluate(async ({ locale, lead, photo }) => {
      document.querySelector('.photo').src = photo;
      document.documentElement.lang = locale;
      const template = document.createElement('template');
      template.innerHTML = lead;
      const hero = template.content.querySelector('.overview-hero');
      for (const selector of ['.hero-product', 'h1', '.hero-description']) {
        document.querySelector('section ' + selector).replaceChildren(...hero.querySelector(selector).childNodes);
      }
      await document.fonts.ready;
      await Promise.all(Array.from(document.images, image => image.decode()));
      const copy = document.querySelector('section').getBoundingClientRect();
      const frame = document.querySelector('main').getBoundingClientRect();
      if (copy.top < frame.top || copy.bottom > frame.bottom || document.documentElement.scrollWidth > innerWidth) {
        throw Error(locale + ' card copy exceeds its frame');
      }
    }, { locale, lead: leads[index], photo });
    await page.screenshot({ path: fileURLToPath(new URL('share-' + locale + '.jpg', media)), type: 'jpeg', quality: 90 });
  }
} finally {
  await browser.close();
}
