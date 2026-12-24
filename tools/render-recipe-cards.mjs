// Create the two saveable, high-contrast recipe cards from a fresh build.
// Run: python3 -B src/build.py && node tools/render-recipe-cards.mjs
import {chromium} from 'playwright';
import {readFile} from 'node:fs/promises';
import {fileURLToPath} from 'node:url';

const base = new URL('../', import.meta.url);
const media = new URL('src/media/', base);
const font = await readFile(new URL('fonts/figtree-latin-wght-normal.woff2', media), 'base64');
const pear = await readFile(new URL('tool-pear-cook.webp', media), 'base64');
const browser = await chromium.launch();

try {
  for (const [locale, path] of [['en-US', 'recipes/'], ['es-MX', 'es/recetas/']]) {
    const page = await browser.newPage({viewport:{width:460, height:1550}, deviceScaleFactor:3});
    await page.route("**/*", route => route.abort());
    const html = await readFile(new URL('dist/' + path + 'index.html', base), 'utf8');
    // Only the source text is used. The card cannot run site scripts or contact a service.
    const card = await page.evaluate(html => {
      const dom = new DOMParser().parseFromString(html, 'text/html');
      const text = selector => dom.querySelector('#recipe-card ' + selector).textContent.trim();
      return {
        recipe: JSON.parse(text('#recipe-data')),
        ingredients: text('.cook-ingredients h3'), method: text('.cook-directions h3'),
        clock: [...dom.querySelectorAll('.cook-clock div')].map(d => [
          d.querySelector('dt').textContent, d.querySelector('dd').textContent
        ])
      };
    }, html);
    if (card.recipe.inLanguage !== locale) throw new Error('Wrong language in the build');
    await page.setContent(`<!doctype html><html lang="${locale}"><meta charset="utf-8">
      <style>
      @font-face{font-family:Figtree;src:url(data:font/woff2;base64,${font});font-weight:300 900}
      *{box-sizing:border-box;margin:0}
      body{font:520 17px/1.39 Figtree,sans-serif;color:#2c192d}
      article{padding:24px 28px 22px;border-top:8px solid #702356;background:#fffdf9}
      header{display:flex;align-items:center;justify-content:space-between;gap:10px}
      header p{font-size:16px;font-weight:750;color:#702356}
      h1{margin-top:7px;font-size:34px;line-height:1.03;font-weight:820;letter-spacing:-.035em;text-wrap:balance}
      h2{font-size:21px;line-height:1.2;font-weight:800;color:#6e2457;margin-bottom:7px;letter-spacing:-.015em}
      dl{display:grid;grid-template-columns:repeat(3,1fr);margin:20px 0;padding:12px 0;
        background:#f3eaf9;text-align:center;border-radius:15px}
      dl div+div{border-left:1px solid #d9c7df}
      dd{font-weight:780;font-size:19px}
      dt{color:#5e2a50;font-weight:650;font-size:15px}
      ul,ol{padding-left:22px}
      ol li{padding-left:4px}
      li+li{margin-top:5px}
      ol li+li{margin-top:12px}
      li::marker{font-weight:800;color:#742358}
      section+section{margin-top:20px;padding-top:17px;border-top:1px solid #ddcfda}
      footer{font-size:14px;color:#315724;font-weight:730;margin-top:23px;padding-top:15px;border-top:2px solid #bdcd9d}
      </style><article>
      <header><div><p></p><h1></h1></div><img width="85" height="85" alt="" src="data:image/webp;base64,${pear}"></header>
      <dl></dl><section><h2></h2><ul></ul></section><section><h2></h2><ol></ol></section><footer></footer>
      </article></html>`);
    await page.evaluate(async ({recipe, ingredients, method, clock}) => {
      const node = q => document.querySelector(q);
      const add = (parent, tag, text = '') => {
        const el = document.createElement(tag);
        el.textContent = text;
        parent.append(el);
        return el;
      };
      node('header p').textContent = recipe.author.name;
      node('h1').textContent = recipe.name;
      node('section h2').textContent = ingredients;
      node('section + section h2').textContent = method;
      // The number of servings stays beside cooking times for scanning on a phone.
      const mx = recipe.inLanguage === 'es-MX';
      for (const [key,value] of [[mx ? 'Porciones' : 'Servings',recipe.recipeYield], ...clock.slice(0,2)]) {
        const item = add(node('dl'),'div');
        add(item,'dt',key);
        add(item,'dd',value);
      }
      for (const item of recipe.recipeIngredient) add(node('ul'),'li',item);
      for (const step of recipe.recipeInstructions) add(node('ol'),'li',step.text);
      node('footer').textContent = recipe.url.replace('https://','');
      await Promise.all([document.fonts.ready, node('img').decode()]);
    }, card);
    await page.locator('article').screenshot({path:fileURLToPath(new URL('recipe-card-' + locale + '.png',media))});
    await page.close();
  }
} finally {
  await browser.close();
}
