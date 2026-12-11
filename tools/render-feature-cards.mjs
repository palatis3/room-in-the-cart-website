// Regenerate the two preview images for each feature page from bundled assets.
// Usage: node tools/render-feature-cards.mjs [page keys ...]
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
  const shared = t('Household · U.S. preview', 'Hogar · Vista previa para EE. UU.');
  return {
    features: {
      tone: 'lilac', pear: 'detective', label: preview,
      headline: t('What’s next on|your list?', '¿Qué sigue en|tu lista?'),
      caption: t('Check the pantry, pick a dinner and see what’s left to buy.',
        'Revisa la despensa, elige la cena y ve qué te falta comprar.'),
      ...phone('build14-pantry-640'),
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
    shopping: {
      tone: 'leaf', pear: 'shop', label: guide,
      headline: t('Shop one aisle|at a time.', 'Haz el súper|por pasillo.'),
      caption: t('Check off each item as it goes in the cart.',
        'Marca cada producto en tu lista al ponerlo en el carrito.'),
      ...phone('04-in-store-720'),
    },
    free: {
      tone: 'lilac', pear: 'shop', label: t('Free plan · iPhone preview', 'Plan gratis · Vista previa para iPhone'),
      headline: t('Two in the cart.|One to go.', 'Ya llevas dos.|Te falta una.'),
      caption: t('Keep a private grocery list on your iPhone, even offline.',
        'Lleva tu lista privada del súper en el iPhone, incluso sin señal.'),
      ...phone('08-beans-partial-720'),
    },
    household: {
      tone: 'lilac', pear: 'share', label: shared,
      headline: t('Three dinners.|One shared plan.', 'Tres cenas.|Un solo plan.'),
      caption: t('Plan the week together and set aside a serving of rice for lunch.',
        'Planeen la semana y aparten una porción de arroz para el almuerzo.'),
      ...phone('10-reserved-lunch-720'),
    },
    pickup: {
      tone: 'apricot', pear: 'shop', label: t('Grocery pickup · iPhone guide', 'Pedidos del súper · Guía para iPhone'),
      headline: t('What’s left|for dinner?', '¿Qué queda|para la cena?'),
      caption: t('Six wraps came home. Save two for lunch and use four for dinner.',
        'Llegaron seis tortillas. Aparta dos para el almuerzo y usa cuatro para la cena.'),
      ...phone('pickup-allocation-720'),
    },
    receipt: {
      tone: 'apricot', pear: 'detective', label: guide,
      headline: t('Two on the receipt.|One in the bag.', 'Dos en el ticket.|Una en la bolsa.'),
      caption: t('Correct the number of cans before updating your pantry.',
        'Corrige la cantidad de latas antes de actualizar tu despensa.'),
      type: 'detail', image: `screens/${locale}/receipt-line-review-detail.webp`,
    },
    shared: {
      tone: 'lilac', pear: 'share', label: shared,
      headline: t('“Can you get|some cereal?”', '«¿Me traes|cereal?»'),
      caption: t('See what the extra box would cost before adding it to the shared list.',
        'Revisa el total con la caja de cereal antes de agregarla a la lista compartida.'),
      type: 'detail', image: `screens/${locale}/shared-cereal-review-720.webp`,
    },
    recipes: {
      tone: 'apricot', pear: 'dinner', label: t('Recipe for two', 'Receta para dos'),
      headline: t('Tomato eggs|for dinner.', 'Huevos|con jitomate.'),
      caption: t('Four eggs, one tomato and a pinch of oregano.',
        'Cuatro huevos, un jitomate y una pizca de orégano.'),
      type: 'dish', image: 'tomato-eggs.webp',
    },
    pantry: {
      tone: 'leaf', pear: 'detective', label: t('Printable pantry inventory', 'Inventario de despensa para imprimir'),
      headline: t('What’s on|the shelf?', '¿Cuánto|te queda?'),
      caption: t('Count what you have and mark what you’ve set aside.',
        'Anota cuánto tienes y cuánto apartaste para después.'),
      ...note('Tortillas', [t('On hand', 'En casa'), '8'], [t('Saved for lunch', 'Para mañana'), '2'],
        [t('Available today', 'Disponibles hoy'), '6']),
    },
    list: {
      tone: 'leaf', pear: 'shop', label: t('Free grocery list', 'Lista del súper gratis'),
      headline: t('Your grocery list,|aisle by aisle.', 'Tu lista del súper,|por pasillo.'),
      caption: t('Write your list, print it or check things off on your phone.',
        'Haz tu lista, imprímela o marca lo que llevas desde tu celular.'),
      aisles: [t('Produce', 'Frutas y verduras'), t('Canned food', 'Abarrotes')],
      ...note(t('My list', 'Mi lista'), [t('Limes', 'Limones'), t('2', '3')],
        [t('Tomatoes', 'Jitomates'), '2'], [t('Black beans', 'Frijoles negros'), t('3 cans', '3 latas')]),
    },
    restock: {
      tone: 'leaf', pear: 'shop', label: t('Pantry restock checklist', 'Lista para reponer la despensa'),
      headline: t('How many cans|should I buy?', '¿Cuántas latas|me faltan?'),
      caption: t('Count what’s on the way before buying more.',
        'Toma en cuenta lo que viene en camino antes de comprar más.'),
      ...note(t('Need 4 cans', 'Necesitas 4 latas'), [t('At home', 'En casa'), '3'],
        [t('Set aside', 'Apartadas'), '1'], [t('On the way', 'En camino'), '1'],
        [t('Buy', 'Compra'), t('1 can', '1 lata')]),
    },
    meals: {
      tone: 'lilac', pear: 'dinner', label: t('Meal planner', 'Plan de comidas'),
      headline: t('What’s for dinner|this week?', '¿Qué cenamos|esta semana?'),
      caption: t('Pick your meals, set the servings and make one grocery list.',
        'Elige tus comidas, ajusta las porciones y arma una sola lista del súper.'),
      ...note(t('Dinner for two', 'Cenas para dos'),
        [t('Monday', 'Lunes'), t('Sheet-pan chicken and broccoli', 'Enfrijoladas con queso fresco')],
        [t('Tuesday', 'Miércoles'), t('Black bean quesadillas', 'Tostadas de tinga de pollo')]),
    },
    batch: {
      tone: 'apricot', pear: 'dinner', label: t('Meal prep · iPhone guide', 'Cocina por tandas · Guía para iPhone'),
      headline: t('Cook twice.|Plan the week.', 'Cocina dos días.|Planea la semana.'),
      caption: t('Pack lunches first, then count how many dinner portions are left.',
        'Aparta los almuerzos y cuenta cuántas porciones te quedan para cenar.'),
      ...note(t('This week', 'Esta semana'),
        [t('Sunday', 'Domingo'), t('Lentil soup', 'Sopa de lentejas')],
        [t('Wednesday', 'Miércoles'), t('Chicken tinga', 'Tinga de pollo')]),
    },
    scaler: {
      tone: 'apricot', pear: 'dinner', label: t('Recipe serving calculator', 'Calculadora de porciones'),
      headline: t('Dinner for two.|Lunch for one.', 'Cena para dos.|Un almuerzo más.'),
      caption: t('Adjust each ingredient to make one extra serving for tomorrow.',
        'Ajusta las cantidades para que te alcance para mañana.'),
      ...note(t('Tomato eggs', 'Huevos con jitomate'), [t('Servings', 'Porciones'), '3'],
        [t('Eggs', 'Huevos'), '6'], [t('Tomatoes', 'Jitomates'), '1½']),
    },
    calculator: {
      tone: 'apricot', pear: 'detective', label: t('Unit price calculator', 'Calculadora de precio por unidad'),
      headline: t('Which bag|costs less?', '¿Qué bolsa|cuesta menos?'),
      caption: t('You need 400 g of rice. Compare the price per kilo and the checkout total.',
        'Necesitas 400 g de arroz. Compara el precio por kilo y el total en caja.'),
      ...note(t('Rice · USD', 'Arroz · MXN'), ['2 × 250 g', t('$3.00', '$40')], ['1 × 400 g', t('$2.00', '$28')],
        [t('Per kilo', 'Por kilo'), t('$6 vs. $5', '$80 vs. $70')]),
    },
    estimate: {
      tone: 'apricot', pear: 'shop', label: t('Grocery cost estimator', 'Calculadora de gastos del súper'),
      headline: t('Will it fit|my budget?', '¿Me alcanza|para el súper?'),
      caption: t('One price is missing. How much can you spend on limes?',
        'Falta un precio. ¿Cuánto puedes gastar en limones?'),
      ...note(t('Groceries · USD', 'Compra · MXN'), [t('Spending limit', 'Presupuesto'), t('$10.00', '$100')],
        ['Subtotal', t('$4.90', '$58')], [t('Left for limes', 'Para limones'), t('$5.10', '$42')]),
    },
    secondstore: {
      tone: 'apricot', pear: 'shop', label: t('Two-store calculator', 'Comparador de dos tiendas'),
      headline: t('Is a second stop|worth it?', '¿Conviene ir a|otra tienda?'),
      caption: t('Compare your savings with the cost of an extra 15 minutes.',
        'Compara lo que ahorras con el valor de 15 minutos más de camino.'),
      ...note(t('Extra stop · USD', 'Otra tienda · MXN'),
        [t('Cash saved', 'Ahorro en dinero'), t('$4', '$50')],
        [t('Cost of time', 'Valor del tiempo'), t('$3', '$30')],
        [t('Net savings', 'Ahorro final'), t('$1', '$20')]),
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
  .dish .proof { width:100%; height:100%; object-fit:cover; transform:none; border-radius:inherit; box-shadow:none; }
  .dish .pear { width:242px; right:-25px; bottom:-40px; }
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
  .aisles .row { min-height:40px; }
  .aisles small { display:block; margin:3px 0; }
</style><header><img src="${icon}" alt="">Room in the Cart</header>
<section><p class="label"></p><h1></h1><p class="caption"></p></section>
<aside><article></article><img class="proof" alt=""><img class="pear" alt=""></aside>`;

async function render(card) {
  const { key, locale, tone, type, label, headline, caption, image, pear, title, rows, aisles } = card;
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
    paper.className = aisles ? 'aisles' : schedule ? 'schedule' : rows.length > 3 ? 'numbers compact' : 'numbers';
    paper.replaceChildren(el('h2', title));
    rows.forEach(([name, value], index) => {
      if (aisles && index !== 1) paper.append(el('small', aisles[index / 2]));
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

const keys = process.argv.slice(2);
const selected = keys.length ? keys : Object.keys(cards(locales[0]));
const browser = await chromium.launch({ executablePath: process.env.CHROMIUM_BINARY });
try {
  const page = await browser.newPage({
    viewport: { width: 1200, height: 630 }, deviceScaleFactor: 1, offline: true,
  });
  await page.setContent(template);
  const previews = new Map();
  for (const locale of locales) {
    const catalog = cards(locale);
    for (const key of selected) {
      if (!Object.hasOwn(catalog, key)) throw Error('Unknown feature card: ' + key);
      const card = catalog[key];
      await page.evaluate(render, {
        ...card, locale, key,
        image: card.image && await asset(card.image),
        pear: await asset('feature-pear-' + card.pear + '.webp'),
      });
      const bytes = await page.screenshot({ type: 'jpeg', quality: card.type === 'dish' ? 86 : 92 });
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
