import {weeks} from './weekly-menu-food.js';
const units = {
  each: ['each', 'pzas'], g: ['g', 'g'], kg: ['kg', 'kg'], oz: ['oz', 'oz'], lb: ['lb', 'lb'],
  can: ['cans', 'latas'], cup: ['cups', 'tazas'], tbsp: ['tbsp', 'cdas'], tsp: ['tsp', 'cdtas'],
  ml: ['mL', 'mL'], l: ['L', 'L'], bunch: ['bunches', 'manojos'], bag: ['bags', 'bolsas']
};
const tr = (locale, en, es) => locale === 'es-MX' ? es : en;
const h = value => String(value).replace(/[&<>"']/g, token => ({'&':'&amp;', '<':'&lt;', '>':'&gt;', '"':'&quot;', "'":'&#39;'})[token]);
const round = value => Math.round(value * 1e6) / 1e6;
const number = (locale, value) => value.toLocaleString(locale, { maximumFractionDigits: 4 });
function unitLabel(locale, amount, unit) {
  let unitName = units[unit][locale === 'es-MX' ? 1 : 0];
  if (amount === 1 || (unit === 'cup' && amount > 0 && amount < 1)) {
    const singular = { pzas: 'pza', cans: 'can', latas: 'lata', cups: 'cup', tazas: 'taza', bunches: 'bunch', manojos: 'manojo', cdas: 'cda', cdtas: 'cdta', bags: 'bag', bolsas: 'bolsa' };
    unitName = singular[unitName] || unitName;
  }
  return unitName;
}

function quantity(locale, amount, unit) {
  return number(locale, amount) + ' ' + unitLabel(locale, amount, unit);
}

// The list reads an ungrouped decimal. Format the known numeric amount
// directly so a shopper's own comma-separated text is never reinterpreted.
export function listQuantity(locale, amount, unit) {
  return round(amount) + ' ' + unitLabel(locale, amount, unit);
}

function recipe(locale, id, servings) {
  if (id === 'off' || id === 'custom') {
    return { id, title: id === 'off' ? tr(locale, 'Night off', 'Sin cena planeada') : tr(locale, 'My dinner', 'Mi cena'), servings, note: '', ingredients: [] };
  }
  const week = weeks[locale];
  const [, title, note, ingredients] = week.meals.find(meal => meal[0] === id);
  return { id, title, note, servings, ingredients: ingredients.map(([food, amount]) => {
    const [, name, unit] = week.groceries.find(item => item[0] === food);
    return { name, unit, amount };
  }) };
}

// Use the same two-serving recipes and units as the weekly menu. These
// amounts describe the dish, separate from the quantities still to buy.
function mealAmounts(locale, meal) {
  return meal.ingredients.map(({name, amount, unit}) =>
    [h(name), quantity(locale, round(amount * meal.servings / 2), unit)]);
}

function instructions(locale, servings, {next = '', showYield = true} = {}) {
  const es = locale === 'es-MX';
  const meal = recipe(locale, es ? 'enfrijoladas' : 'quesadillas', servings);
  const steps = es ? [
    `Pica la cebolla y desmorona el queso. Licúa los frijoles cocidos con ${servings === 2 ? 'media taza' : servings * 60 + ' ml'} de agua. Agrega más agua, poco a poco, hasta que la salsa cubra una cuchara.`,
    'Calienta la salsa en una olla a fuego medio. Mueve de vez en cuando hasta que burbujee suavemente. Calienta las tortillas por ambos lados en un comal para que se doblen sin romperse.',
    'Pasa cada tortilla por la salsa y dóblala en un plato. Sirve tres por persona. Baña con la salsa restante y reparte el queso fresco y la cebolla encima.',
  ] : [
    'Drain and rinse the beans. Mash them with a fork. Grate the cheddar.',
    'Spread beans over half of each tortilla. Divide the cheddar among them and fold the tortillas closed.',
    'Warm a skillet over medium heat. Toast the folded tortillas in batches, about 2–3 minutes on each side, until golden and the cheese melts. Serve two per person.',
  ];
  const serves = es ? 'Para ' + servings + (servings === 1 ? ' persona' : ' personas') : 'Serves ' + servings;
  // Two folded quesadillas fit in the example pan. Only the time per
  // side is known. Keep the pan estimate separate from prep and preheat.
  const timing = es
    ? `Calienta la salsa mientras preparas las ${3 * servings} tortillas. Sirve 3 por persona.`
    : `If two fit in your skillet, allow about ${4 * servings}–${6 * servings} minutes for ${servings === 1 ? '1 batch' : servings + ' batches'}. Add time for prep and heating the pan.`;
  const languageNote = es
    ? 'La versión en inglés muestra otra receta de ejemplo, quesadillas de frijoles negros.'
    : 'The Spanish version features a different recipe, enfrijoladas with queso fresco.';
  return `<div>${showYield ? '<p>' + serves + '</p><small class="wm-recipe-locale">' + languageNote + '</small>' : ''}
    <h3>${es ? 'Ingredientes' : 'Ingredients'}</h3><ul>${mealAmounts(locale, meal).map(([name, amount]) => '<li>' + name + ' · ' + amount + '</li>').join('')}</ul></div>
    <div class="cook-directions"><h3>${es ? 'Preparación' : 'How to cook it'}</h3><p data-batch-guide>${timing}</p><ol>${steps.map(step => '<li>' + step + '</li>').join('')}</ol>${next}</div>`;
}

function featuredRecipe(locale, servings = 2) {
  const es = locale === 'es-MX';
  const id = es ? 'enfrijoladas' : 'black-bean-quesadillas';
  const meal = recipe(locale, es ? 'enfrijoladas' : 'quesadillas', servings);
  return `<section class="wm-cook" data-servings="${servings}" data-language-anchor="#${es ? 'black-bean-quesadillas' : 'enfrijoladas'}" aria-labelledby="${id}"><h2 id="${id}" tabindex="-1">${h(meal.title)}</h2>
    ${instructions(locale, servings, {next: `<a href="#ingredient-dinners">${es ? 'Ver qué me falta para cenar' : 'Check what I still need for dinner'} ↑</a>`})}</section>`;
}

export {units, tr, h, round, number, quantity, recipe, mealAmounts, featuredRecipe};

// Only the two authored recipes have full directions. Never treat a shopper’s
// text as a label, a link or markup. Older lists may have no serving count.
const cookable = new Map([
  ['dinner:quesadillas:en-US', 'en-US'],
  ['dinner:enfrijoladas:es-MX', 'es-MX'],
]);

export function showDinnerSteps(panel, rows, language) {
  const menus = new Map();
  function include(key, count) {
    const locale = cookable.get(key);
    if (!locale) return;
    const servings = Number(count);
    const safe = Number.isInteger(servings) && servings >= 1 && servings <= 12 ? servings : null;
    // A mix of old and updated rows must not imply an agreed serving count.
    menus.set(locale, menus.has(locale) && menus.get(locale) !== safe ? null : safe);
  }
  for (const {dataset} of rows) {
    include(dataset.recipeKey, dataset.mealServings);
    if (dataset.combined) {
      const parts = JSON.parse(dataset.combined).parts;
      if (Array.isArray(parts)) for (const part of parts) include(part?.key, part?.mealServings);
    }
  }
  const signature = JSON.stringify([...menus]);
  if (panel.dataset.dishes === signature) return;
  panel.dataset.dishes = signature;
  panel.hidden = !menus.size;
  panel.replaceChildren();
  for (const [locale, count] of menus) {
    const es = locale === 'es-MX';
    const card = document.createElement('details');
    const button = document.createElement('summary');
    const name = es ? 'Preparar las enfrijoladas' : 'Cook the black bean quesadillas';
    button.textContent = name + ' · ' + (count ? count + ' ' +
      (es ? (count === 1 ? 'porción' : 'porciones') : count === 1 ? 'serving' : 'servings')
      : es ? 'receta original para dos' : 'original recipe for two');
    if (language !== locale) {
      const tag = document.createElement('small');
      tag.lang = language;
      tag.textContent = es ? 'Recipe in Spanish' : 'Receta en inglés';
      button.prepend(tag);
    }
    card.lang = locale;
    const body = document.createElement('div');
    body.innerHTML = instructions(locale, count || 2, {showYield:false});
    card.append(button, body);
    panel.append(card);
  }
}
