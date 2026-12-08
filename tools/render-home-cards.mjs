// Run after building the site and starting the local preview server.
import { chromium } from 'playwright';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const origin = process.argv[2] || 'http://127.0.0.1:8050';
const output = resolve(dirname(fileURLToPath(import.meta.url)), '../src/media');
const browser = await chromium.launch({ executablePath: process.env.CHROMIUM_BINARY });
try {
  for (const [locale, route, headline, subtitle] of [
    ['en-US', '/', 'Plan dinner.<br>Buy only what’s <em>missing.</em>', 'Your pantry, dinner ideas and grocery list on iPhone.'],
    ['es-MX', '/es/', 'Planea la cena.<br>Compra solo lo que <em>falta.</em>', 'Tu despensa, ideas para cenar y la lista del súper en tu iPhone.'],
  ]) {
    const page = await browser.newPage({ viewport: { width: 1200, height: 630 }, deviceScaleFactor: 1 });
    await page.goto(new URL(route, origin).href);
    await page.setContent(`<!doctype html><html lang="${locale}"><meta charset="utf-8"><style>
      @font-face{font-family:Garden;src:url(/assets/fonts/instrument-serif-regular.woff2)}
      @font-face{font-family:Garden;src:url(/assets/fonts/instrument-serif-italic.woff2);font-style:italic}
      @font-face{font-family:Source;src:url(/assets/fonts/source-sans-3.woff2)}
      *{box-sizing:border-box}body{margin:0;background:#faf7ef;color:#351c31;font-family:Source,sans-serif}
      main{height:630px;display:grid;grid-template-columns:1fr 1fr;padding:32px;gap:20px}
      section{padding:18px 22px;display:flex;flex-direction:column;justify-content:space-between}
      header{font:35px Garden,serif;display:flex;gap:12px;align-items:center}header img{width:43px;height:43px;border-radius:10px}
      h1{font:86px/.98 Garden,serif;letter-spacing:-.035em;margin:20px 0 24px}footer{font:26px/1.18 Source,sans-serif;max-width:30ch}
      aside{position:relative;overflow:hidden;border-radius:8px}.photo{width:100%;height:100%;object-fit:cover;object-position:62% center}
      .screen{position:absolute;left:24px;bottom:31px;width:213px;border:4px solid #351c31;border-radius:32px;box-shadow:0 6px 26px #241d2540}
      </style><main><section><header><img src="/assets/app-icon.png" alt="">Room in the Cart</header><h1>${headline}</h1><footer>${subtitle}</footer></section>
      <aside><img class="photo" src="/assets/taco-table-wide-1280.avif" alt=""><img class="screen" src="/assets/screens/${locale}/build14-dinners-640.webp" alt=""></aside></main></html>`);
    await page.evaluate(async () => {
      await document.fonts.ready;
      await Promise.all(Array.from(document.images, image => image.decode()));
    });
    await page.screenshot({ path: resolve(output, 'share-' + locale + '.jpg'), type: 'jpeg', quality: 88 });
    await page.close();
  }
} finally {
  await browser.close();
}
