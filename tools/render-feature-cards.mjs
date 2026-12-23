// Regenerate the two preview images for each feature page from bundled assets.
// Usage: node tools/render-feature-cards.mjs [--tools | --grocery | page keys ...]
import { readFile, writeFile } from 'node:fs/promises';
import { chromium } from 'playwright';

const media = new URL('../src/media/', import.meta.url);
const locales = ['en-US', 'es-MX'];

// The bar in each headline marks the start of the plum phrase.
// Keep the examples in step with social_card() in src/build.py.
function cards(locale) {
  const t = (en, es) => locale === 'es-MX' ? es : en;
  const phone = file => ({ type: 'phone', image: `screens/${locale}/${file}.webp` });
  const note = (title, ...rows) => ({ type: 'note', title, rows });
  const preview = t('iPhone features · Preview', 'Funciones para iPhone · Vista previa');
  const guide = t('iPhone guide', 'Guía para iPhone');
  const { shopping, shared } = groceryCards(locale);
  const householdLabel = t('Household · U.S. preview', 'Hogar · Vista previa para EE. UU.');
  return {
    ...toolCards(locale),
    features: {
      tone: 'lilac', pear: 'detective', label: preview,
      headline: t('What’s next on|your list?', '¿Qué sigue en|tu lista?'),
      caption: t('Check the pantry, pick a dinner and see what’s left to buy.',
        'Revisa la despensa, elige la cena y ve qué te falta comprar.'),
      ...phone('build15-pantry-640'),
    },
    food: {
      tone: 'leaf', pear: 'detective', label: guide,
      headline: t('What’s in|the cupboard?', '¿Qué hay en|la alacena?'),
      caption: t('Find your food by shelf, fridge or freezer before you shop.',
        'Antes de comprar, revisa lo que tienes en la alacena, el refri o el congelador.'),
      ...phone('01-pantry-720'),
    },
    library: {
      tone: 'apricot', pear: 'dinner', label: guide,
      headline: t('Keep the recipes|you love.', 'Guarda tus|recetas favoritas.'),
      caption: t('Save a family recipe and follow the steps as you cook.',
        'Guarda las recetas de casa y sigue los pasos mientras cocinas.'),
      ...phone('05-dinners-720'),
    },
    shopping,
    free: {
      tone: 'leaf', pear: 'plan-pear-free', label: t('Free plan · iPhone preview', 'Plan gratis · Vista previa para iPhone'),
      headline: t('Your list.|Your call.', 'Tu lista.|Tú decides.'),
      caption: t('Choose what to send. Your changes stay on your iPhone.',
        'Elige qué mandar. Los cambios se quedan en tu iPhone.'),
      ...phone('plan-list-720'),
    },
    household: {
      tone: 'lilac', pear: 'plan-pear-together', label: householdLabel,
      headline: t('Two planners.|One menu.', 'Dos personas.|Un menú.'),
      caption: t('Compare dinner ideas and save the week to use again.',
        'Comparen cenas y guarden el menú de la semana para repetirlo.'),
      ...phone('plan-soup-720'),
    },
    pickup: {
      tone: 'apricot', pear: 'shop', label: t('Grocery pickup · iPhone guide', 'Pedidos del súper · Guía para iPhone'),
      headline: t('What’s left|for dinner?', '¿Qué queda|para la cena?'),
      caption: t('Six wraps came home. Save two for lunch and use four for dinner.',
        'Llegaron seis tortillas. Aparta dos para el almuerzo y usa cuatro para la cena.'),
      type: 'detail', image: `screens/${locale}/pickup-arrival-720.webp`,
    },
    receipt: {
      tone: 'apricot', pear: 'detective', label: guide,
      headline: t('Two on the receipt.|One in the bag.', 'Dos en el ticket.|Una en la bolsa.'),
      caption: t('Correct the number of cans before updating your pantry.',
        'Corrige la cantidad de latas antes de actualizar tu despensa.'),
      type: 'detail', image: `screens/${locale}/receipt-line-review-detail.webp`,
    },
    shared,
    batch: {
      tone: 'apricot', pear: 'dinner', label: t('Meal prep · iPhone guide', 'Cocina por tandas · Guía para iPhone'),
      headline: t('Cook twice.|Plan the week.', 'Cocina dos días.|Planea la semana.'),
      caption: t('Pack lunches first, then count how many dinner portions are left.',
        'Aparta los almuerzos y cuenta cuántas porciones te quedan para cenar.'),
      ...note(t('This week', 'Esta semana'),
        [t('Sunday', 'Domingo'), t('Lentil soup', 'Sopa de lentejas')],
        [t('Wednesday', 'Miércoles'), t('Chicken tinga', 'Tinga de pollo')]),
    },
    period: {
      tone: 'lilac', pear: 'share', label: t('Weekly grocery budget', 'Presupuesto semanal del súper'),
      headline: t('Save room|for Saturday.', 'Aparta dinero|para el sábado.'),
      caption: t('See what’s left after you set money aside for the next trip.',
        'Revisa cuánto te queda después de apartar dinero para la próxima compra.'),
      ...note(t('This week · USD', 'Esta semana · MXN'), [t('Weekly limit', 'Presupuesto'), t('$120', '$1,600')],
        [t('Mon + Wed', 'Lunes y miércoles'), t('$70', '$960')],
        [t('For Saturday', 'Para el sábado'), t('$20', '$280')], [t('Left', 'Disponible'), t('$30', '$360')]),
    },
    pricebook: {
      tone: 'leaf', pear: 'detective', label: t('Grocery price book', 'Historial de precios del súper'),
      headline: t('Where do tortillas|cost less?', '¿Dónde conviene|comprar tortillas?'),
      caption: t('Compare the tortilla prices you saved, even when pack sizes differ.',
        'Compara los precios que guardaste aunque cambie el tamaño del paquete.'),
      ...note(t('Tortillas · USD', 'Tortillas · MXN'),
        [t('Park Market · Nov 1', 'Mercado del Parque · 1 nov'), t('12 tortillas for $3.60', '500 g por $18')],
        [t('Elm Market · Nov 8', 'Súper del Olmo · 8 nov'), t('10 tortillas for $2.80', '400 g por $14')]),
    },
  };
}

function groceryCards(locale) {
  const card = (pose, tone, en, es) => {
    const [label, headline, caption] = locale === 'es-MX' ? es : en;
    return { type: 'tool', pear: 'grocery-pear-' + pose, tone, label, headline, caption };
  };
  return {
    list: card('cart', 'stock',
      ['Grocery checklist', 'Build your|grocery list', 'Sort by aisle and check off each item.'],
      ['Lista de compras', 'Arma tu|lista del súper', 'Ordena por pasillo y marca lo que llevas.']),
    shopping: card('cart', 'math',
      ['Shopping on iPhone', 'Only found|two cans?', 'Keep the third on your list.'],
      ['Compras en el iPhone', '¿Solo hay|dos latas?', 'Deja la tercera en tu lista.']),
    shared: card('share', 'cook',
      ['Sharing a grocery list', 'Who’s getting|the rice?', 'Two bags in the cart. One more to go.'],
      ['Lista del súper compartida', '¿Quién trae|el arroz?', 'Ya llevan dos bolsas. Falta una.']),
    restock: card('check', 'math',
      ['Pantry restock checklist', 'Need more|beans?', 'Count what’s on the shelf and on order.'],
      ['Lista para reponer la despensa', '¿Faltan|frijoles?', 'Revisa la alacena y lo que ya pediste.']),
    estimate: card('check', 'cook',
      ['Grocery cost estimator', 'Can I stay|under $10?', 'Beans and tortillas cost $4.90 so far.'],
      ['Cuenta del súper', '¿Me alcanzan|100 pesos?', 'Frijoles y tortillas suman 58 pesos.']),
    pantry: card('check', 'stock',
      ['Pantry inventory', 'Save two|for lunch', '8 tortillas on hand  ·  6 left for dinner'],
      ['Inventario de despensa', 'Aparta dos|para mañana', 'De 8 tortillas, te quedan 6 para cenar.']),
  };
}

function toolCards(locale) {
  const { pantry, estimate, list, restock } = groceryCards(locale);
  const tool = (tone, en, es) => {
    const [label, headline, caption] = locale === 'es-MX' ? es : en;
    return { type: 'tool', pear: 'tool-pear-' + tone, tone, label, headline, caption };
  };
  return {
    meals: tool('cook',
      ['Dinner finder', 'Beans and|tortillas?', 'Try black bean quesadillas for two.'],
      ['Ideas para cenar', '¿Frijoles y|tortillas?', 'Prepara enfrijoladas con queso fresco.']),
    pantry,
    calculator: tool('math',
      ['Pack calculator', 'Six eggs|or a dozen?', '6 for $2.40  ·  12 for $3.60'],
      ['Calculadora de paquetes', '¿Seis huevos|o la docena?', '6 por $32  ·  12 por $48 MXN']),
    estimate,
    list,
    restock,
    secondstore: tool('math',
      ['Two-store comparison', 'Is the detour|worth it?', '$8 less at checkout  ·  6 more miles'],
      ['Comparación de dos tiendas', '¿Conviene ir|a otra tienda?', '$90 MXN menos en caja  ·  8 km más']),
    scaler: tool('cook',
      ['Recipe scaler', 'Cooking for|one more?', '2 servings need 4 eggs. For 3, use 6.'],
      ['Calculadora de porciones', '¿Una porción|más?', '4 huevos para 2 personas  ·  6 para 3']),
    recipes: tool('cook',
      ['Recipe for two', 'Scrambled eggs|with tomato', '4 eggs  ·  1 tomato  ·  oregano'],
      ['Receta para dos', 'Huevos con|jitomate', '4 huevos  ·  1 jitomate  ·  orégano']),
  };
}

async function asset(path) {
  const type = path.endsWith('.woff2') ? 'font/woff2' : (path.endsWith('.png') ? 'image/png' : 'image/webp');
  return `data:${type};base64,${(await readFile(new URL(path, media))).toString('base64')}`;
}

const [figtree, bitter, icon] = await Promise.all([
  asset('fonts/figtree-latin-wght-normal.woff2'), asset('fonts/bitter-latin-800.woff2'), asset('app-icon.png'),
]);
const template = `<!doctype html><meta charset="utf-8"><style>
  @font-face { font-family:Figtree; src:url("${figtree}"); font-weight:300 900; }
  @font-face { font-family:Bitter; src:url("${bitter}"); font-weight:800; }
  * { box-sizing:border-box; }
  body { margin:0; font-family:Figtree,sans-serif; color:#2c192d; background:white; }
  header { position:absolute; left:58px; top:58px; display:flex; align-items:center; gap:12px;
    font:800 33px/1 Bitter,serif; color:#592549; letter-spacing:-.045em; }
  header img { width:52px; border-radius:12px; }
  section { position:absolute; inset:135px auto 44px 58px; width:523px;
    display:flex; flex-direction:column; justify-content:center; gap:22px; }
  p, h1, h2 { margin:0; }
  .label { font-size:24px; font-weight:740; letter-spacing:-.01em; display:flex; align-items:center; gap:12px; color:#395c25; }
  .label::before { content:""; width:25px; height:18px; background:#9ccb37; border-radius:85% 7%; transform:rotate(-8deg); }
  h1 { font-size:83px; line-height:1.01; letter-spacing:-.036em; font-weight:800; white-space:nowrap; }
  h1 span { display:block; color:#762460; }
  .caption { color:#524952; font-weight:520; font-size:29px; letter-spacing:-.017em; line-height:1.29; text-wrap:pretty; }
  aside { position:absolute; right:54px; top:65px; width:526px; height:500px; border-radius:62px; background:var(--tone); }
  .lilac { --tone:#eedff7; --tape:#c9afdf; }
  .leaf { --tone:#e6efd6; --tape:#bdd581; }
  .apricot { --tone:#fce7d4; --tape:#ffbc8b; }
  aside img { display:block; position:absolute; }
  .pear { width:224px; right:-21px; bottom:-42px; filter:drop-shadow(0 10px 7px #46213424); }
  .proof, article { transform:rotate(-4deg); box-shadow:0 18px 34px -11px #2c192d4f; }
  .phone .proof { width:247px; border:7px solid #221d24; border-radius:39px; outline:2px solid #746f73;
    left:34px; top:50%; transform:translateY(-50%) rotate(-4deg); }
  .phone .pear { width:278px; right:-18px; bottom:9px; }
  .detail .proof { width:364px; border:6px solid white; border-radius:25px; left:32px; top:46px; }
  .detail .pear { width:211px; right:-30px; bottom:-24px; }
  article { position:absolute; top:48px; left:31px; width:415px; padding:31px 26px 23px; background:#fffcf8;
    border-radius:11px; font-size:26px; font-weight:530; letter-spacing:-.016em; }
  article::before { content:""; position:absolute; top:-15px; left:131px; width:150px; height:34px;
    background:var(--tape); opacity:.83; transform:rotate(2deg); }
  h2 { font-size:35px; font-weight:800; line-height:1.08; letter-spacing:-.03em; padding-bottom:12px; }
  .row { display:flex; justify-content:space-between; align-items:center; gap:10px; min-height:55px; border-top:1px solid #d9ced5; }
  .row b { font-weight:760; }
  .numbers .row:last-child { color:#762460; font-weight:750; }
  .numbers .row:last-child b { font-size:32px; }
  .compact .row { min-height:44px; }
  .schedule .row { flex-direction:column; align-items:start; gap:4px; padding-block:12px; }
  small { font-size:20px; font-weight:720; color:#395c25; }
</style><header><img src="${icon}" alt="">Room in the Cart</header>
<section><p class="label"></p><h1></h1><p class="caption"></p></section>
<aside><article></article><img class="proof" alt=""><img class="pear" alt=""></aside>`;

async function render(card) {
  const { key, locale, tone, type, label, headline, caption, image, pear, title, rows } = card;
  const $ = selector => document.querySelector(selector);
  const el = (tag, value) => Object.assign(document.createElement(tag), { textContent: value });
  document.documentElement.lang = locale;
  $('aside').className = tone + ' ' + type;
  $('.label').textContent = label;
  const [start, accent] = headline.split('|');
  if (!start || !accent) throw Error('Missing headline phrase for ' + key);
  $('h1').replaceChildren(start, el('span', accent));
  $('.caption').textContent = caption;
  $('.pear').src = pear;
  $('.proof').style.display = image ? 'block' : 'none';
  if (image) $('.proof').src = image;
  const paper = $('article');
  paper.hidden = !rows;
  if (rows) {
    const schedule = rows.length === 2;
    paper.className = schedule ? 'schedule' : rows.length > 3 ? 'numbers compact' : 'numbers';
    paper.replaceChildren(el('h2', title));
    rows.forEach(([name, value]) => {
      const row = el('div', '');
      row.className = 'row';
      row.append(el(schedule ? 'small' : 'span', name), el('b', value));
      paper.append(row);
    });
  }
  await Promise.all([...document.images].filter(img => img.src).map(img => img.decode()));
  await document.fonts.ready;
  // Fit each translation to the same two-line measure.
  const titleNode = $('h1');
  titleNode.style.fontSize = '';
  const scale = Math.min(1, titleNode.clientWidth / titleNode.scrollWidth);
  titleNode.style.fontSize = Math.floor(83 * scale) + 'px';
  const first = $('.label').getBoundingClientRect(), last = $('.caption').getBoundingClientRect();
  const visual = (image ? $('.proof') : paper).getBoundingClientRect();
  if (first.top < 120 || last.bottom > 590 || titleNode.scrollWidth > titleNode.clientWidth + 1 ||
      parseFloat(titleNode.style.fontSize) < 52 || visual.left < 590 || visual.bottom > innerHeight ||
      visual.top < 0 || visual.right > innerWidth ||
      [...document.querySelectorAll('.row')].some(row => row.scrollWidth > row.clientWidth)) {
    throw Error(`${key} ${locale} exceeds its frame`);
  }
}

// Tool and grocery cards pair a large pear with a short example.
const toolTemplate = `<!doctype html><meta charset="utf-8"><style>
  @font-face { font-family:Figtree; src:url("${figtree}"); font-weight:300 900; }
  * { box-sizing:border-box; }
  body { margin:0; background:white; color:#2c192d; font:700 34px/1 Figtree,sans-serif; }
  .stock { --tone:#edf6d9; --accent:#315724; }
  .cook { --tone:#f4edfc; --accent:#702356; }
  .math { --tone:#fff1df; --accent:#823e14; }
  header { position:absolute; top:54px; left:72px; display:flex; align-items:center; gap:16px;
    letter-spacing:-1.5px; font-weight:850; }
  header img { width:68px; height:68px; border-radius:15px; }
  main { position:absolute; top:177px; left:72px; }
  .label { font-size:30px; letter-spacing:-.6px; color:var(--accent); display:flex; align-items:center;
    gap:12px; font-weight:760; }
  .label::before { content:""; width:28px; height:24px; border-radius:100% 0; background:#93bc3c; }
  h1 { font-weight:820; line-height:.995; letter-spacing:-.051em; font-size:108px; margin:22px 0 0; }
  h1 span { display:block; width:max-content; white-space:nowrap; }
  h1 span+span { color:#7c2159; }
  footer { position:absolute; left:73px; bottom:67px; white-space:pre; font-size:34px; letter-spacing:-.8px;
    color:#543d52; font-weight:635; }
  aside { position:absolute; right:64px; top:107px; width:416px; height:416px; border-radius:50%; background:var(--tone); }
  aside img { width:455px; height:455px; position:absolute; top:-20px; left:-20px; }
</style><header><img src="${icon}" alt="">Room in the Cart</header>
<main><div class="label"></div><h1><span></span><span></span></h1></main>
<aside><img alt=""></aside><footer></footer>`;

async function renderTool({ key, locale, tone, pear, label, headline, caption }) {
  const $ = selector => document.querySelector(selector);
  const bounds = selector => $(selector).getBoundingClientRect();
  document.documentElement.lang = locale;
  document.body.className = tone;
  $('.label').textContent = label;
  const [start, accent] = headline.split('|');
  $('h1 span').textContent = start;
  $('h1 span+span').textContent = accent;
  $('footer').textContent = caption;
  $('aside img').src = pear;
  await Promise.all([...document.images].map(image => image.decode()));
  await document.fonts.ready;

  // Refit both lines from their original sizes even when rendering a single key.
  for (const [selector, maxWidth] of [['h1', 590], ['footer', 685]]) {
    const node = $(selector);
    node.style.fontSize = '';
    const scale = Math.min(1, maxWidth / node.scrollWidth);
    node.style.fontSize = Math.floor(parseFloat(getComputedStyle(node).fontSize) * scale) + 'px';
  }
  $('main').style.top = (177 + (288 - bounds('main').height) / 2) + 'px';
  const heading = bounds('h1'), footer = bounds('footer'), art = bounds('aside img');
  if (!start || !accent || heading.right + 20 > art.left || heading.bottom + 38 > footer.top ||
      bounds('.label').top < bounds('header').bottom + 28 || footer.right > 765 ||
      parseFloat($('h1').style.fontSize) < 74 || parseFloat($('footer').style.fontSize) < 27) {
    throw Error(`${key} ${locale} exceeds its frame`);
  }
}

const keys = process.argv.slice(2);
let selected = keys.length ? keys : Object.keys(cards(locales[0]));
if (keys.length === 1 && keys[0] === '--tools') selected = Object.keys(toolCards(locales[0]));
if (keys.length === 1 && keys[0] === '--grocery') selected = Object.keys(groceryCards(locales[0]));
const browser = await chromium.launch({ executablePath: process.env.CHROMIUM_BINARY });
try {
  const page = await browser.newPage({
    viewport: { width: 1200, height: 630 }, deviceScaleFactor: 1, offline: true,
  });
  let currentTemplate;
  const previews = new Map();
  for (const locale of locales) {
    const catalog = cards(locale);
    for (const key of selected) {
      if (!Object.hasOwn(catalog, key)) throw Error('Unknown feature card: ' + key);
      const card = catalog[key];
      const isTool = card.type === 'tool';
      const layout = isTool ? toolTemplate : template;
      // Repaint the whole tool card so no glyph edges remain from a wider previous headline.
      if (isTool || layout !== currentTemplate) {
        await page.setContent(layout);
        currentTemplate = layout;
      }
      const pear = isTool || card.pear.startsWith('plan-') ? card.pear : 'feature-pear-' + card.pear;
      await page.evaluate(isTool ? renderTool : render, {
        ...card, locale, key,
        image: card.image && await asset(card.image),
        pear: await asset(pear + '.webp'),
      });
      const bytes = await page.screenshot({ type: 'jpeg', quality: 92 });
      const file = `share-${key}-${locale}.jpg`;
      if (bytes.length >= 220_000) throw Error(file + ' exceeds 220 KB');
      previews.set(file, bytes);
    }
  }
  // Do not replace a partial set if a translation overflows or an asset is missing.
  for (const [file, bytes] of previews) {
    await writeFile(new URL(file, media), bytes);
    console.log(file, bytes.length);
  }
} finally {
  await browser.close();
}
