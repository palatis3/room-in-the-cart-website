import {reviewPlanImport} from './list-import.mjs';
import {readDraft, saveDraft, worksheetKey} from './shopping-drafts.mjs';
import {savedPantry, pantrySummary, dateHelp} from './weekly-menu-pantry.js';
import { weeks } from './weekly-menu-food.js';
import {units, tr, h, round, number, quantity, listQuantity, recipe, mealAmounts, featuredRecipe} from './weekly-menu-recipe.mjs';
import {starterFoods, matchDinners, foodAmounts} from './weekly-menu-matches.js';

const keyFor = (name, unit) => unit + '|' + name.trim().replace(/\s+/g, ' ').toLowerCase();
const money = (locale, amount) => amount.toLocaleString(locale, { style: 'currency', currency: weeks[locale].currency, currencyDisplay: 'code' });
export function initialState(locale, personal = false) {
  const week = weeks[locale];
  const items = {};
  for (const [, name, unit, basis, price, sale = 'pack', stock = 0, reserved = 0] of week.groceries) {
    items[keyFor(name, unit)] = personal ? {...newItem(name, unit), stockSource:'blank'}
      : { name, unit, basis, price, sale, stock, reserved, extra: 0 };
  }
  const nights = week.meals.slice(0, 7).map(([id]) => {
    if (!personal) return recipe(locale, id, 2);
    return {...recipe(locale, 'off', 2), title:tr(locale, 'No dinner planned', 'Sin cena planeada')};
  });
  return {nights, items};
}

function newItem(name, unit) {
  const sale = ['each', 'can', 'bag', 'bunch'].includes(unit) ? 'pack' : 'loose';
  // Mexican shelf prices for loose groceries are usually per kg. Keep the
  // quantity in grams and make the editable price basis explicit.
  return { name, unit, basis: unit === 'g' ? 1000 : 1, price: null, sale, stock: 0, reserved: 0, extra: 0 };
}

export function shoppingList(state) {
  const needed = new Map();
  for (const night of state.nights) {
    for (const {name, unit, amount} of night.ingredients) {
      const key = keyFor(name, unit);
      const row = needed.get(key) || { key, name, unit, needed: 0 };
      row.needed = round(row.needed + amount * night.servings / 2);
      needed.set(key, row);
    }
  }
  for (const [key, item] of Object.entries(state.items)) {
    if (item.extra > 0 && !needed.has(key)) needed.set(key, {key, name: item.name, unit: item.unit, needed: 0});
  }
  return Array.from(needed.values(), row => {
    const item = state.items[row.key] || newItem(row.name, row.unit);
    const available = Math.max(0, item.stock - item.reserved);
    const short = Math.max(0, round(row.needed + item.extra - available));
    const count = item.sale === 'pack' ? Math.ceil(Math.round(short * 10000) / Math.round(item.basis * 10000)) : short / item.basis;
    const buy = item.sale === 'pack' ? round(count * item.basis) : short;
    const cost = item.price == null ? null : Math.round(count * item.price * 100) / 100;
    return { ...item, ...row, available, short, count, buy, cost };
  });
}

// The finder counts food available for one dinner. The list deducts it once
// from the whole week's demand. A confirmed weekly count takes precedence.
function carryFinderCounts(locale, state, mealId, foods, drafts, pantry, pantryIds) {
  const week = weeks[locale];
  const ingredients = week.meals.find(([id]) => id === mealId)[3];
  const amounts = foodAmounts(foods);
  const changes = [];
  for (const [food] of ingredients) {
    const [, name, unit, , , , sampleStock = 0, sampleReserved = 0] = week.groceries.find(([id]) => id === food);
    const key = keyFor(name, unit);
    const item = state.items[key];
    if (!item || drafts[key] || item.stockSource === 'list') continue;
    // Older saves have no source marker. Keep any customized pantry count.
    if (!item.stockSource && (item.stock !== sampleStock || item.reserved !== sampleReserved)) continue;
    const disappeared = pantry && item.stockSource === 'pantry' && !pantry.foods.some(([id]) => id === food);
    if (!amounts.has(food) && !disappeared) continue;
    const imported = pantryIds.has(food) || (disappeared && !amounts.has(food));
    const reserved = imported ? (pantry?.reserved[food] || 0) : item.reserved;
    const stock = round(reserved + (amounts.get(food) || 0));
    const source = imported ? 'pantry' : 'finder';
    if (stock === item.stock && reserved === item.reserved && source === item.stockSource) continue;
    changes.push({key, stock: item.stock, source: item.stockSource, applied: stock, reserved: item.reserved});
    item.stock = stock;
    item.reserved = reserved;
    item.stockSource = source;
  }
  return changes;
}

function unitOptions(locale, value) {
  return Object.entries(units).map(([key, labels]) => '<option value="' + key + '"' + (value === key ? ' selected' : '') + '>' + labels[locale === 'es-MX' ? 1 : 0] + '</option>').join('');
}
function servingOptions(value) {
  return Array.from({length: 12}, (_, i) => '<option value="' + (i + 1) + '"' + (value === i + 1 ? ' selected' : '') + '>' + (i + 1) + '</option>').join('');
}
function servingCount(locale, number) {
  return number + ' ' + (number === 1 ? tr(locale, 'serving', 'porción') : tr(locale, 'servings', 'porciones'));
}
function dinnerServingsLabel(locale, dayIndex) {
  const day = weeks[locale].days[dayIndex];
  return locale === 'es-MX' ? 'Porciones para el ' + day.toLowerCase() : 'Servings for ' + day;
}

function removalName(locale, name, position) {
  return tr(locale, 'Remove ', 'Quitar ') + (name.trim() || tr(locale, 'ingredient ', 'ingrediente ') + position);
}
function ingredientRow(locale, ing = {name:'', amount:1, unit:'each'}, removable = true, position = 1) {
  const t = (en, es) => tr(locale, en, es);
  return `<div class="wm-ingredient">
    <label><span>${t('Ingredient', 'Ingrediente')}</span><input name="ingredient" list="wm-food-names" maxlength="100" required value="${h(ing.name)}"></label>
    <label><span>${t('Amount', 'Cantidad')}</span><input name="amount" type="number" min=".001" max="1000000" step=".001" required value="${h(ing.amount)}"></label>
    <label><span>${t('Unit', 'Unidad')}</span><select name="unit">${unitOptions(locale, ing.unit)}</select></label>
    ${removable ? `<button type="button" class="wm-remove" data-remove-ingredient aria-label="${h(removalName(locale, ing.name, position))}">×</button>` : ''}
  </div>`;
}

function dateStamp(value) {
  return value.getFullYear() + '-' + String(value.getMonth() + 1).padStart(2, '0') + '-' + String(value.getDate()).padStart(2, '0');
}
function mondayFor(date) {
  const monday = new Date(date);
  monday.setDate(monday.getDate() - (monday.getDay() + 6) % 7);
  return dateStamp(monday);
}
function datedWeek(locale, monday, index) {
  if (!monday) return '';
  const date = new Date(monday + 'T12:00:00');
  date.setDate(date.getDate() + index);
  return `<time datetime="${dateStamp(date)}">${h(date.toLocaleDateString(locale, {day:'numeric',month:'short'}))}</time>`;
}
function nightCard(locale, night, index, monday) {
  const t = (en, es) => tr(locale, en, es);
  const {days, meals} = weeks[locale];
  const choices = [...meals.map(([id, title]) => [id, title]), ['custom', t('Custom dinner', 'Cena propia')], ['off', t('Night off', 'Sin cena planeada')]];
  const options = choices.map(([id, title]) => `<option value="${id}"${night.id === id ? ' selected' : ''}>${h(title)}</option>`).join('');
  const active = night.id !== 'off';
  const ingredients = night.ingredients.map(({name, amount, unit}) => `<li>${h(name)} · ${quantity(locale, round(amount * night.servings / 2), unit)}</li>`).join('');
  return `<details class="wm-night" data-night="${index}"><summary>
    <span class="wm-day">${days[index]}${datedWeek(locale, monday, index)}</span><span class="wm-dish"><strong>${h(night.title)}</strong>${active ? `<small>${servingCount(locale, night.servings)}</small>` : ''}</span><span class="wm-chevron" aria-hidden="true"></span>
    </summary><div class="wm-night-body">
    <div class="wm-static">${active ? '<p>' + h(night.note) + '</p><ul>' + ingredients + '</ul>' : ''}</div>
    <label class="wm-interactive wm-replace">${active ? t('Switch dinner', 'Cambiar cena') : t('Choose a dinner', 'Elige una cena')}<select data-switch-night>${options}</select></label>
    ${active ? `<form class="wm-interactive wm-night-form">
      <div class="wm-pair"><label>${t('Dinner name', 'Nombre de la cena')}<input name="title" maxlength="120" required value="${h(night.title)}"></label>
      <label>${t('Servings', 'Porciones')}<select name="servings">${servingOptions(night.servings)}</select></label></div>
      <fieldset><legend>${t('Original recipe for 2', 'Receta original para 2')}</legend>
      <p class="wm-hint">${t('Enter enough for two. We’ll adjust each amount for your table.', 'Anota lo necesario para dos. Ajustamos las cantidades para tu mesa.')}</p>
      <div data-ingredients>${night.ingredients.map((ing, i) => ingredientRow(locale, ing, true, i + 1)).join('')}</div>
      <button type="button" class="wm-text" data-add-ingredient>+ ${t('Add ingredient', 'Agregar ingrediente')}</button></fieldset>
      <label>${t('Cooking notes', 'Notas de preparación')}<textarea name="note" maxlength="600" rows="2">${h(night.note)}</textarea></label>
      <label>${t('Schedule for', 'Programar para')}<select name="day">${days.map((day, i) => '<option value="' + i + '"' + (index === i ? ' selected' : '') + '>' + day + '</option>').join('')}</select></label>
      <p class="wm-hint">${t('Choosing another day swaps the two dinners.', 'Al elegir otro día, las dos cenas intercambian su lugar.')}</p>
      <button type="submit" class="wm-action" data-save-night>${t('Update dinner', 'Actualizar cena')}</button>
    </form>` : ''}</div></details>`;
}

function itemForm(locale, row) {
  const t = (en, es) => tr(locale, en, es);
  const unit = units[row.unit][locale === 'es-MX' ? 1 : 0];
  const field = (name, label, value, min = 0) => `<label>${label}<input type="number" name="${name}" min="${min}" max="10000000" step="0.001" required value="${value}"></label>`;
  return `<form class="wm-interactive wm-item-form"><div class="wm-fields">
    ${field('stock', t('At home', 'En casa') + ' (' + unit + ')', row.stock)}
    ${field('reserved', t('Of that, set aside', 'De eso, apartado') + ' (' + unit + ')', row.reserved)}
    ${field('extra', t('Extra needed', 'Cantidad extra') + ' (' + unit + ')', row.extra)}
    <label>${t('Sold as', 'Tipo de venta')}<select name="sale">
    <option value="pack"${row.sale === 'pack' ? ' selected' : ''}>${t('Whole packs', 'Paquetes enteros')}</option>
    <option value="loose"${row.sale === 'loose' ? ' selected' : ''}>${t('Loose amount', 'A granel')}</option></select></label>
    ${field('basis', t('Quantity per price', 'Cantidad por precio') + ' (' + unit + ')', row.basis, .001)}
    <label>${t('Price', 'Precio')} (${weeks[locale].currency})<input name="price" type="number" min="0" max="10000000" step=".01" value="${row.price ?? ''}" placeholder="${t('Unknown', 'Sin precio')}"></label>
    </div><p class="wm-hint">${row.unit === 'g' ? t('For a price per kilo, enter 1000 g. For a pack, enter the grams in one pack.', 'Para un precio por kilo, anota 1000 g. Si compras por paquete, anota los gramos que trae cada uno.') : t('Enter the pack size or the amount the price covers. Leave an unknown price blank.', 'Anota el tamaño del paquete o la cantidad que cubre el precio. Si aún no lo sabes, deja el precio en blanco.')}</p>
    <button type="submit" class="wm-action">${t('Update item', 'Actualizar producto')}</button></form>`;
}

function groceryCard(locale, row) {
  const t = (en, es) => tr(locale, en, es);
  const q = n => quantity(locale, n, row.unit);
  const amount = n => row.unit === 'each' ? number(locale,n) : q(n);
  const purchase = row.buy === 0 ? t('Have enough', 'Ya alcanza') : amount(row.buy);
  const packaged = row.sale === 'pack' && row.buy > 0 && row.basis !== 1;
  const packInfo = packaged ? ' · ' + row.count + ' × ' + amount(row.basis) : '';
  const remainder = round(row.buy - row.short);
  const shortage = packaged && remainder > 0
    ? '<span data-pack-shortage>' + t('Still needed ', 'Falta comprar ') + amount(row.short) +
      t(' · Left over ', ' · Sobrante ') + amount(remainder) + '</span>' : '';
  const price = row.buy === 0 ? '' : (row.cost == null ? t('Unpriced', 'Sin precio') : money(locale, row.cost));
  const tick = row.buy > 0 && row.checkedQuantity === row.buy;
  const math = `<span data-needed="${row.needed}">${t('For dinners', 'Para las cenas')} ${q(row.needed)}</span> ·
    <span>${t('Extra', 'Extra')} ${q(row.extra)}</span> · <span>${t('Available', 'Disponible')} ${q(row.available)}</span> ·
    <span data-short="${row.short}">${t('Still needed', 'Falta')} ${q(row.short)}</span>`;
  return `<div class="wm-grocery" data-grocery="${h(row.key)}">
    <label class="wm-check"><input type="checkbox" data-picked ${row.buy === 0 ? 'disabled' : ''} ${tick ? 'checked' : ''} aria-label="${h(t('In cart', 'En el carrito') + ' · ' + row.name)}"></label>
    <details><summary><span class="wm-item-name">${h(row.name)}<small>${price}${packInfo}${shortage}</small></span>
    <strong class="wm-buy" data-buy="${row.buy}">${purchase}</strong><span class="wm-chevron" aria-hidden="true"></span></summary>
    <div class="wm-item-body"><p class="wm-equation">${math}</p>${itemForm(locale, row)}</div></details></div>`;
}

function subtotal(locale, rows, mode) {
  const t = (en, es) => tr(locale, en, es);
  const priced = rows.filter(row => row.buy > 0 && row.cost != null);
  const missing = rows.filter(row => row.buy > 0 && row.cost == null);
  const unknown = missing.length;
  const total = priced.reduce((sum, row) => sum + row.cost, 0);
  const priceStatus = locale === 'es-MX' ? (unknown === 1 ? '1 producto sin precio' : unknown + ' productos sin precio') : (unknown === 1 ? '1 unpriced item' : unknown + ' unpriced items');
  const names = missing.length === 1 ? ` · ${h(missing[0].name)}` : '';
  const scope = mode === 'example' ? t('Example week · all priced groceries', 'Semana de ejemplo · compras con precio')
    : t('This week · all priced groceries', 'Esta semana · compras con precio');
  return `<span>${scope}</span><strong>${money(locale, total)}</strong><small>${priceStatus}${names}</small>`;
}

function groceryListHTML(locale, rows) {
  return rows.map(row => groceryCard(locale, row)).join('') || `<p>${tr(locale, 'No groceries needed. Add a dinner or an extra item.', 'No hay productos pendientes. Agrega una cena o un producto extra.')}</p>`;
}

function houseValue(nights) {
  const active = nights.filter(night => night.id !== 'off');
  const counts = new Set((active.length ? active : nights).map(night => night.servings));
  return counts.size === 1 ? [...counts][0] : 0;
}

function dinnerShortages(locale, meal, formatQuantity = quantity) {
  return meal.missing.map(([id, amount]) => {
    const [, name, unit] = weeks[locale].groceries.find(food => food[0] === id);
    return {id, name, quantity: formatQuantity(locale, amount, unit), mealTitle: meal.title};
  });
}

// Keep the quantity and its unit together in the narrow preview without
// changing the text exported to the shopping list.
function quickSummary(label, missing) {
  return [label, ...missing.map(line => line.replace(/ (\S+)$/, '\u00a0$1'))].join(' · ');
}

function dinnerContext(locale, day, servings) {
  const label = weeks[locale].days[day];
  const heading = locale === 'es-MX' ? 'Cena del ' + label.toLowerCase() : label + ' dinner';
  return h(heading + ' · ' + servingCount(locale, servings));
}

function matchResults(locale, foods, day, servings, {priorImports = new Set(), sample, exampleWeek}) {
  const t = (en, es) => tr(locale, en, es);
  const {days} = weeks[locale];
  const matches = matchDinners(locale, foods, servings);
  const dayLabel = locale === 'es-MX' ? days[day].toLowerCase() : days[day];
  const action = t('Add to ', 'Agregar al menú del ') + dayLabel + t('’s menu', '');
  if (!matches.length) return '<p>' + t('Enter an amount you have to see a dinner.', 'Anota una cantidad disponible para ver una cena.') + '</p>';
  return matches.map(meal => {
    const missing = dinnerShortages(locale, meal).map(line =>
      '<li>' + h(line.name) + ' · ' + h(line.quantity) + '</li>').join('');
    const listAction = missing ? t('Shop for this dinner only', 'Comprar solo para esta cena')
      : t('Update this dinner’s list', 'Actualizar la lista de esta cena');
    const amounts = mealAmounts(locale, recipe(locale, meal.id, servings))
      .map(([name, amount]) => '<div><dt>' + name + '</dt><dd>' + amount + '</dd></div>').join('');
    const hasList = priorImports.has('dinner:' + meal.id + ':' + locale);
    const recipeLink = meal.id === 'tomato-eggs'
      ? t('<a href="/recipes/#recipe-card">See recipe for two →</a>', '<a href="/es/recetas/#recipe-card">Ver receta para dos →</a>')
      : meal.id === 'quesadillas' ? '<a href="#black-bean-quesadillas">Cook the black bean quesadillas ↓</a>'
      : meal.id === 'enfrijoladas' ? '<a href="#enfrijoladas">Preparar las enfrijoladas ↓</a>' : '';
    const weekHint = exampleWeek ? t('The weekly list includes the other example dinners.', 'La lista semanal incluye las demás cenas de ejemplo.') : '';
    const details = `<div class="wm-dinner-recipe"><details class="wm-dinner-amounts"${missing ? '' : ' open'}><summary>${t('Ingredients for ', 'Ingredientes para ')}${servingCount(locale, servings)}</summary>
      <dl>${amounts}</dl></details>${recipeLink}</div>`;
    return `<article class="wm-match" data-match-id="${meal.id}"><div class="wm-dinner-overview"><span class="wm-draw-label" hidden>${t('Dinner draw', 'Ruleta de cenas')}</span><h3 id="wm-result-${h(meal.id)}" tabindex="-1">${h(meal.title)}</h3><p>${h(meal.note)}</p>
      ${meal.id === 'spinach-eggs' && servings === 2 ? '<small>' + t('About 15 minutes · Serves 2', 'Unos 15 minutos · Para 2 personas') + '</small>' : ''}
      ${sample ? '<small>' + t('Uses example ingredients', 'Incluye ingredientes de ejemplo') + '</small>' : ''}
      <strong data-match-shortage>${missing ? hasList ? t('Before shopping', 'Antes de comprar') : t('Still needed', 'Te falta') : t('You have enough for this dinner.', 'Te alcanza para esta cena.')}</strong>
      ${missing ? '<ul>' + missing + '</ul>' : ''}
      ${hasList && missing ? '<small>' + t('Check your grocery list for what’s still missing.', 'Revisa en tu lista del súper lo que aún te falta.') + '</small>' : ''}</div>
      ${missing ? '' : details}<div class="wm-dinner-actions">
      ${missing || hasList ? `<button type="button" class="wm-action wm-interactive" data-shop-match="${meal.id}" aria-label="${h(listAction + ' · ' + meal.title)}">${h(listAction)}</button><p data-match-feedback role="status" hidden></p>` : ''}
      <button type="button" class="wm-text wm-interactive" data-use-match="${meal.id}" aria-label="${h(action + ' · ' + meal.title)}"${weekHint ? ` aria-describedby="wm-week-hint-${meal.id}"` : ''}>${h(action)}</button>
      ${weekHint ? `<small class="wm-interactive" id="wm-week-hint-${meal.id}">${weekHint}</small>` : ''}
      </div>${missing ? details : ''}</article>`;
  }).join('');
}

function foodFields(locale, foods, offset = 0) {
  const t = (en, es) => tr(locale, en, es);
  // Show the unit before the shopper selects a tomato, without changing
  // the saved grocery name or the identifier on earlier shopping lists.
  const groceries = weeks[locale].groceries.map(([id, name, unit]) =>
    [id, id === 'jitomate' ? 'Jitomate en gramos' : name, unit]);
  return foods.map(([id, amount, source = 'example'], i) => {
    const [, selectedName, unit] = groceries.find(row => row[0] === id);
    const options = groceries.map(([food, name]) => `<option value="${food}"${food === id ? ' selected' : ''}>${h(name)}</option>`).join('');
    const example = source === 'example' && Number(amount) > 0
      ? `<small data-example-amount> · ${t('Example', 'Ejemplo')}</small>` : '';
    return `<div class="wm-food" data-food-id="${h(id)}" data-food-source="${source}"><label><span>${t('Ingredient', 'Ingrediente')} ${offset + i + 1}${example}</span><span class="wm-food-picker"><select name="food">${options}</select><span class="wm-food-value" aria-hidden="true">${h(selectedName)}</span></span></label>
      <label><span>${t('Available', 'Disponible')} (<span data-food-unit>${units[unit][locale === 'es-MX' ? 1 : 0]}</span>)</span><input ${offset + i === 0 ? 'id="wm-first-amount" ' : ''}name="available" type="number" min="0" max="1000000" step=".001" required value="${h(amount)}"></label>
      <small id="wm-count-${offset + i + 1}" data-food-prompt hidden>${t('Enter how much you have. Enter 0 if you have none.', 'Anota cuánto tienes. Si no tienes, escribe 0.')}</small></div>`;
  }).join('');
}

function ingredientFinder(locale, state, personal) {
  const t = (en, es) => tr(locale, en, es);
  const {days, groceries} = weeks[locale];
  const count = groceries.length;
  const foods = personal ? [] : starterFoods(locale);
  const [first] = matchDinners(locale, foods, state.nights[0].servings);
  const shortage = first ? dinnerShortages(locale, first).map(line => line.name + ' · ' + line.quantity) : [];
  const summary = shortage.length ? quickSummary(t('Still needed', 'Te falta'), shortage)
    : t('You have enough for this dinner.', 'Te alcanza para esta cena.');
  return `<section class="wm-finder" id="ingredient-dinners" aria-labelledby="wm-match-heading">
    <div class="wm-finder-inputs">
    <div class="wm-count-review wm-interactive" data-count-review hidden>
      <strong data-count-choice tabindex="-1"></strong>
      <ul data-count-differences></ul>
      <span>${t('This changes dinner only. Your pantry stays the same.', 'Solo cambia la cena. Tu despensa queda igual.')}</span>
      <button type="button" class="wm-action" data-use-counts>${t('Use the pantry counts saved here', 'Usar las cantidades que guardé aquí en la despensa')}</button>
      <button type="button" class="wm-text" data-keep-counts>${t('Keep the amounts I entered for dinner', 'Conservar lo que anoté para la cena')}</button>
    </div>
    <div class="wm-finder-head"><h2 id="wm-match-heading">${personal ? t('Your dinner ingredients', 'Tus ingredientes para la cena') : t('Dinner with example ingredients', 'Cena con ingredientes de ejemplo')}</h2>
    <button type="button" class="wm-action wm-interactive" data-personal-ingredients ${personal ? 'hidden' : ''}>${t('Use my ingredients', 'Usar mis ingredientes')}</button></div>
    <a class="wm-results-jump" data-enter-amounts hidden href="#wm-first-amount">${t('Enter ingredient amounts', 'Anotar cantidades')} <span aria-hidden="true">↓</span></a>
    <div class="wm-quick-match" ${first ? '' : 'hidden'} data-quick-match><strong>${h(first?.title || '')}</strong><span>${first ? h(summary) : ''}</span></div>
    <div class="wm-finder-head">
    <p>${t(`Choose from ${count} foods. Enter 0 for none. Leave out anything you’ve set aside.`, `Elige entre ${count} opciones. Usa 0 si no tienes. Descuenta lo que ya apartaste.`)} <span data-finder-example>${t('Example for two · 1 can of beans and 4 tortillas leave just the cheddar to buy.', 'Ejemplo para dos · Con tortillas, queso y cebolla solo faltan los frijoles para las enfrijoladas.')}</span></p>
    <p class="wm-locale-note">${t('Each language has its own example dinners. This browser saves your menus and amounts separately.', 'Cada idioma tiene sus propias cenas de ejemplo. El navegador guarda los menús y las cantidades por separado.')}</p></div>
    <p class="wm-pantry-source" data-finder-source hidden></p>
    <div class="wm-count-review wm-interactive" role="group" aria-labelledby="wm-tortilla-kind" data-tortilla-choice hidden>
      <strong id="wm-tortilla-kind">${t('Which tortillas did you count?', '¿Qué tortillas contaste?')}</strong>
      <p data-tortilla-count></p>
      <button type="button" class="wm-action" data-confirm-tortillas></button>
      <button type="button" class="wm-text" data-skip-tortillas>${t('Corn or mixed · Leave them out', 'De harina o surtidas · No usarlas')}</button>
    </div>
    <a class="wm-results-jump" data-jump-matches tabindex="0" ${first ? 'href="#wm-result-' + h(first.id) + '"' : 'hidden'}>${t('See dinner suggestions', 'Ver las cenas sugeridas')} <span aria-hidden="true">↓</span></a>
    <fieldset class="wm-static wm-finder-lock" disabled>
    <form class="wm-match-form">${foodFields(locale,foods)}
      <button class="wm-text" type="button" data-add-food>+ ${t('Add a food', 'Agregar un alimento')}</button>
      <div class="wm-match-schedule"><label>${t('Plan for', 'Día de la cena')}<select name="matchDay">${days.map((day, i) => `<option value="${i}">${day}</option>`).join('')}</select></label>
      <label><span data-day-servings-label>${dinnerServingsLabel(locale, 0)}</span><select id="wm-match-servings" aria-describedby="wm-servings-by-day">${servingOptions(state.nights[0].servings)}</select></label>
      <p id="wm-servings-by-day">${t('Try a serving size. Your week changes only when you add a dinner.', 'Elige las porciones para esta cena. Tu semana solo cambia si agregas la cena al menú.')}</p></div>
    </form></fieldset>
    <section data-finder-date-help hidden></section>
    </div>
    <fieldset class="wm-suggestions wm-finder-lock" disabled>
    <div class="wm-match-options">
    <p data-dinner-context>${dinnerContext(locale, 0, state.nights[0].servings)}</p>
    <div class="wm-draw wm-interactive"><button type="button" class="wm-action" data-draw-dinner aria-controls="wm-match-results">${t('Pick a dinner for me', 'Elige una cena por mí')}</button>
    <span>${t('You decide whether to schedule it.', 'Tú decides si la programas.')}</span></div></div>
    <div class="wm-results" id="wm-match-results" data-match-results data-language-anchor="#ingredient-dinners">${matchResults(locale, foods, 0, state.nights[0].servings, {sample:!personal, exampleWeek:!personal})}</div>
    </fieldset>
    <p class="wm-finder-foot">${t('Add a dinner to include it in the week. We use the amounts on your weekly list first, then your dinner counts. Shopping for one dinner leaves the menu unchanged.', 'Al agregar una cena al menú, usamos primero las cantidades de la lista semanal y luego las que anotaste para cenar. Si compras solo para esa cena, el menú sigue igual.')}</p>
    </section>`;
}

function planner(locale, state, mode = 'example', hasPersonal = false, hasLegacy = false) {
  const t = (en, es) => tr(locale, en, es);
  const rows = shoppingList(state);
  const count = houseValue(state.nights);
  const personal = mode === 'personal';
  const title = personal ? t('My weekly menu', 'Mi menú semanal') : mode === 'legacy' ? t('My saved week', 'Mi semana guardada') : t('Example week', 'Semana de ejemplo');
  const choices = [
    ['personal', hasPersonal ? t('Return to my week', 'Volver a mi semana') : t('Start a blank week', 'Empezar una semana en blanco')],
    ['example', t('Open example week', 'Abrir la semana de ejemplo')],
    ...(hasLegacy ? [['legacy', t('Open my earlier week', 'Abrir mi semana anterior')]] : []),
  ].filter(([id]) => id !== mode);
  const pantryNote = t('The example assumes water, oil and salt are on hand. Add any you need below.', 'El ejemplo supone que tienes agua, aceite y sal. Si te falta algo, agrégalo a la lista.');
  return `${ingredientFinder(locale, state, personal)}
    <div class="wm-layout"><section class="wm-plan" aria-labelledby="wm-plan-title">
    <div class="wm-panel-head"><div class="wm-week-heading"><h2 id="wm-plan-title" tabindex="-1">${title}</h2>
    <div class="wm-interactive wm-week-choices">${choices.map(([id, label]) => `<button type="button" class="wm-text" data-open-week="${id}">${label}</button>`).join('')}</div></div>
    <nav class="wm-jumps" aria-label="${t('Weekly menu shortcuts','Atajos del menú semanal')}"><a href="#weekly-groceries">${t('Review the weekly grocery list', 'Ver mi lista semanal del súper')} ↓</a>
    <a href="#ingredient-dinners">${personal ? t('Find a dinner with food I have', 'Cocinar con lo que tengo') : t('Start with three ingredients I have', 'Ya tengo ingredientes')} ↑</a></nav></div>
    <div class="wm-interactive wm-week-controls"><label class="wm-week-of">${t('Week of', 'Semana del')}<input type="date" data-week-of></label>
    <div class="wm-household"><label for="wm-household">${t('Servings for every dinner', 'Porciones para todas las cenas')}</label><select id="wm-household">
    <option value="0" disabled${count === 0 ? ' selected' : ''}>${t('Varies', 'Varía')}</option>${servingOptions(count)}</select></div></div>
    <div class="wm-subtotal wm-near-servings" data-plan-subtotal>${subtotal(locale, rows, mode)}</div>
    <div class="wm-interactive wm-undo" data-undo-box hidden><span data-undo-description></span><button class="wm-text" type="button" data-undo-night>${t('Undo change', 'Deshacer el cambio')}</button></div><div class="wm-nights">${state.nights.map((n, i) => nightCard(locale, n, i)).join('')}</div>
    ${personal ? '' : `<p class="wm-pantry-note">${t('Try a swap in the sample week for two. Open Monday and switch the chicken and broccoli to black bean quesadillas. The groceries with prices drop from $26.85 to $22.73. The corn still needs a price.', 'Para gastar menos en el menú de ejemplo para dos, abre el miércoles. Cambia las tostadas de tinga por las lentejas con zanahoria. Con los precios del ejemplo, la cuenta baja de 284.78 a 251.28 pesos. Todavía falta el precio del chipotle.')}</p>
    <p class="wm-pantry-note">${pantryNote}</p>`}
    </section><section class="wm-list" id="weekly-groceries" aria-labelledby="wm-list-title">
    <div class="wm-panel-head"><h2 id="wm-list-title">${t('Weekly shopping list', 'Lista de compras semanal')}</h2>
    <p>${t('Open a food to check what you have and what you’ll pay.', 'Abre un alimento para revisar cuánto tienes y cuánto pagarías.')}</p>
    <a class="wm-interactive" href="#wm-list-actions">${t('Shop or print this list', 'Usar o imprimir esta lista')} <span aria-hidden="true">↓</span></a></div>
    <div class="wm-subtotal" data-subtotal>${subtotal(locale, rows, mode)}</div>
    <p class="wm-pricing">${personal ? t('Use the price for one pack or one unit. Leave a price blank if you still need to check it.', 'Anota el precio de un paquete o una unidad. Si todavía no sabes el precio, déjalo en blanco.') : t('These are sample US prices for December 2026. Prices you enter go with your grocery list. If you need 20 oz of broccoli and the bags hold 12 oz each, the list counts two bags.', 'Son precios de ejemplo en México, de diciembre de 2026. Los precios que anotes se guardan con tu lista del súper. Si te faltan 20 tortillas y el paquete trae 12, la lista cuenta dos paquetes.')}</p>
    <div class="wm-column-labels"><span>${t('Grocery', 'Producto')}</span><span>${t('To buy', 'Por comprar')}</span></div>
    <div class="wm-items" data-groceries>${groceryListHTML(locale, rows)}</div>
    <details class="wm-interactive wm-extra"><summary>+ ${t('Add a grocery', 'Agregar un producto')}</summary>
    <form data-extra-form>${ingredientRow(locale, undefined, false)}
    <button type="submit" class="wm-action">${t('Add to list', 'Agregar a la lista')}</button></form></details>
    <div class="wm-actions wm-interactive" id="wm-list-actions" tabindex="-1"><button type="button" class="wm-action" data-weekly-shop>${t('Shop this week’s list', 'Llevar la lista al súper')}</button><button type="button" class="wm-action" data-weekly-print>${t('Print menu and list', 'Imprimir menú y lista')}</button><small data-storage></small></div>
    </section></div>
    ${featuredRecipe(locale)}
    <p class="wm-print-warning" data-print-warning></p>
    <datalist id="wm-food-names">${weeks[locale].groceries.map(([,name]) => '<option value="' + h(name) + '"></option>').join('')}</datalist>
    <noscript><p>${t('You can read and print this example. Enable JavaScript to edit the week.', 'Puedes consultar e imprimir este ejemplo. Activa JavaScript para editar la semana.')}</p></noscript>
    <p class="wm-sr" role="status" aria-live="polite" data-week-status></p>`;
}

export function render(locale) {
  return `<link rel="stylesheet" href="/assets/weekly-menu.css">
    <section id="weekly-menu" class="weekly-menu" data-locale="${locale}" aria-label="${tr(locale, 'Weekly dinner planner', 'Planeador semanal de cenas')}">
    ${planner(locale, initialState(locale))}</section>
    <script type="module" src="/assets/weekly-menu.js"></script>`;
}

// Persisted forms have a versioned key. Ignore an incomplete or malformed save.
function canRestore(locale, state) {
  const nonnegative = value => Number.isFinite(value) && value >= 0;
  const namedUnit = item => typeof item?.name === 'string' && item.name.trim() && Object.hasOwn(units, item.unit);
  const recipes = new Set(['off', 'custom', ...weeks[locale].meals.map(([id]) => id)]);
  if (!Array.isArray(state?.nights) || state.nights.length !== 7 || !state.items || typeof state.items !== 'object') return false;
  const validNights = state.nights.every(night =>
    recipes.has(night?.id) && typeof night.title === 'string' && typeof night.note === 'string' &&
    Number.isInteger(night.servings) && night.servings >= 1 && night.servings <= 12 &&
    Array.isArray(night.ingredients) && night.ingredients.every(ing => namedUnit(ing) && Number.isFinite(ing.amount) && ing.amount > 0)
  );
  return validNights && Object.entries(state.items).every(([key, item]) =>
    namedUnit(item) && key === keyFor(item.name, item.unit) && ['pack', 'loose'].includes(item.sale) &&
    Number.isFinite(item.basis) && item.basis > 0 && (item.price === null || nonnegative(item.price)) &&
    [item.stock, item.reserved, item.extra].every(nonnegative) && item.reserved <= item.stock
  );
}

// Raw values include unfinished numbers and empty ingredient lines. Keep them apart
// from the saved menu so its grocery calculations always use validated quantities.
const formValues = form => Array.from(new FormData(form).entries());
const validValues = values => Array.isArray(values) && values.every(pair => Array.isArray(pair) && pair.length === 2 && pair.every(value => typeof value === 'string'));

function restoreWork(locale, state) {
  const old = state.work || {};
  const drafts = entries => Object.fromEntries(Object.entries(entries || {}).filter(([,values]) => validValues(values)));
  const nights = Object.fromEntries(Object.entries(drafts(old.nights)).filter(([key]) => /^[0-6]$/.test(key)));
  const validDate = typeof old.monday === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(old.monday) && Number.isFinite(new Date(old.monday + 'T12:00:00').getTime());
  const work = {monday: mondayFor(validDate ? new Date(old.monday + 'T12:00:00') : new Date()), nights, items: drafts(old.items), extra: validValues(old.extra) ? old.extra : null,
    finder: validValues(old.finder) ? old.finder : null,
    finderServings: Object.fromEntries(Object.entries(old.finderServings || {}).filter(([day, n]) =>
      /^[0-6]$/.test(day) && Number.isInteger(n) && n >= 1 && n <= 12)),
    finderSources: Array.isArray(old.finderSources) ? old.finderSources : [],
    keptCounts: typeof old.keptCounts === 'string' ? old.keptCounts : '', undo: null};
  if (Number.isInteger(old.undo?.index) && old.undo.index >= 0 && old.undo.index < 7) {
    const nights = state.nights.slice();
    nights[old.undo.index] = old.undo.night;
    if (canRestore(locale, {...state,nights}) && (!old.undo.draft || validValues(old.undo.draft))) work.undo = old.undo;
  }
  return work;
}

// Only a deliberate directory link offers a one-use list of catalog IDs. A
// reload can replay its own history entry without consuming a later search.
function directoryFoods(knownIds) {
  const from = new URL(location.href).searchParams.get('from');
  if (from === 'tools') return [];
  if (from !== 'features') return null;
  const key = 'roominthecart:feature-directory:dinner';
  let foods = history.state?.featureDinnerFoods;
  if (!Array.isArray(foods)) {
    try {
      const offer = JSON.parse(sessionStorage.getItem(key));
      if (offer?.path !== location.pathname || !Array.isArray(offer.foods)) return null;
      foods = offer.foods;
      sessionStorage.removeItem(key);
    } catch { return null; }
    foods = [...new Set(foods.filter(id => knownIds.has(id)))];
    try { history.replaceState({...history.state, featureDinnerFoods: foods}, ''); }
    catch { /* The first visit still opens the selected ingredients. */ }
  }
  return foods.filter(id => knownIds.has(id));
}

function mount(root) {
  const locale = root.dataset.locale;
  const base = 'roominthecart:weekly-menu:v1:' + locale;
  const key = mode => mode === 'legacy' ? base : base + ':' + mode;
  const memory = new Map();
  const load = mode => memory.get(mode) || readDraft(key(mode));
  const hasLegacy = canRestore(locale, load('legacy'));
  let listeners;
  function open(mode, focus = false) {
    const saved = load(mode);
    const personal = mode === 'personal';
    const defaults = initialState(locale, personal);
    const state = canRestore(locale, saved) ? {...saved, items:{...defaults.items, ...saved.items}} : defaults;
    const hasPersonal = personal || canRestore(locale, load('personal'));
    if (listeners) listeners.abort();
    listeners = new AbortController();
    if (focus || saved || hasPersonal || hasLegacy) root.innerHTML = planner(locale, state, mode, hasPersonal, hasLegacy);
    const write = () => {
      const store = saveDraft(key(mode), state);
      if (store) memory.delete(mode);
      else memory.set(mode, state);
      return store;
    };
    mountWeek(root, locale, state, mode, write, open, listeners.signal, !focus);
    if (focus) {
      if (!saved) write();
      saveDraft(base + ':active', mode);
      root.querySelector('#wm-plan-title').focus();
    }
  }
  const selected = readDraft(base + ':active');
  open(['example', 'personal'].includes(selected) ? selected : hasLegacy ? 'legacy' : 'example');
}

function mountWeek(root, locale, state, mode, write, open, signal, initialVisit) {
  const t = (en, es) => tr(locale, en, es);
  // The server renders the real example at its final size. Until the draft is
  // restored, the disabled fieldsets keep those amounts readable and uneditable.
  for (const lock of root.querySelectorAll('.wm-finder-lock')) {
    lock.classList.remove('wm-static');
    lock.disabled = false;
  }
  root.dataset.ready = 'true';
  const groceries = root.querySelector('[data-groceries]');
  const status = root.querySelector('[data-week-status]');
  const storageHint = root.querySelector('[data-storage]');
  const house = root.querySelector('#wm-household');
  const dishAt = index => root.querySelector('[data-night="' + index + '"]');

  const work = state.work = restoreWork(locale, state);
  const weekOf = root.querySelector('[data-week-of]');
  weekOf.value = work.monday;
  const finder = root.querySelector('.wm-match-form');
  const matchServings = finder.querySelector('#wm-match-servings');
  const finderServings = day => work.finderServings[day] ?? state.nights[day].servings;
  const matchResultsBox = root.querySelector('[data-match-results]');
  const drawButton = root.querySelector('[data-draw-dinner]');
  const resultsJump = root.querySelector('[data-jump-matches]');
  let drawnId = null;
  const extraForm = root.querySelector('[data-extra-form]');
  const printButton = root.querySelector('[data-weekly-print]');
  const undoBox = root.querySelector('[data-undo-box]');

  function removalLabels(form) {
    form.querySelectorAll('.wm-ingredient').forEach((row, i) => {
      const button = row.querySelector('[data-remove-ingredient]');
      if (button) button.setAttribute('aria-label', removalName(locale, row.querySelector('[name=ingredient]').value, i + 1));
    });
  }
  function fill(form, values) {
    if (!form || !values) return;
    const grouped = new Map();
    for (const [name, value] of values) {
      if (!grouped.has(name)) grouped.set(name, []);
      grouped.get(name).push(value);
    }
    const ingredients = form.querySelector('[data-ingredients]');
    if (ingredients) ingredients.innerHTML = (grouped.get('ingredient') || []).map((_, i) => ingredientRow(locale, undefined, true, i + 1)).join('');
    for (const field of form.elements) {
      if (grouped.get(field.name)?.length) field.value = grouped.get(field.name).shift();
    }
    removalLabels(form);
  }
  function showDraw() {
    const cards = [...matchResultsBox.querySelectorAll('[data-match-id]')];
    const chosen = cards.find(card => card.dataset.matchId === drawnId);
    if (!chosen) drawnId = null;
    for (const card of cards) {
      card.querySelector('.wm-draw-label').hidden = card !== chosen;
      card.toggleAttribute('data-drawn', card === chosen);
    }
    if (chosen && chosen !== cards[0]) matchResultsBox.prepend(chosen);
    const first = chosen || cards[0];
    const preview = root.querySelector('[data-quick-match]');
    // Keep dynamic results below the entry controls when typing. Only the
    // untouched example can open with a preview above them.
    if (!pantryEntry && !finder.querySelector('[data-example-amount]') && finder.compareDocumentPosition(preview) & Node.DOCUMENT_POSITION_PRECEDING) {
      finder.after(preview, resultsJump);
    }
    preview.hidden = !first;
    if (first) {
      preview.querySelector('strong').textContent = first.querySelector('h3').textContent;
      const missing = [...first.querySelectorAll('li')].map(line => line.textContent);
      preview.querySelector('span').textContent = quickSummary(first.querySelector('[data-match-shortage]').textContent, missing);
    }
    resultsJump.hidden = !first;
    if (first) resultsJump.setAttribute('href', '#wm-result-' + first.dataset.matchId);
    else resultsJump.removeAttribute('href');
    drawButton.disabled = !cards.length;
    let label = t('Pick a dinner for me', 'Elige una cena por mí');
    if (chosen && cards.length > 1) label = t('Pick another dinner', 'Elegir otra cena');
    if (chosen && cards.length === 1) label = t('Show my one match', 'Ver mi única opción');
    if (drawButton.textContent !== label) drawButton.textContent = label;
    return chosen;
  }
  async function shopDinner(button) {
    const fields = new FormData(finder);
    const amounts = fields.getAll('available');
    const foods = fields.getAll('food').map((id, index) => [id, amounts[index]]);
    const servings = finderServings(Number(finder.elements.matchDay.value));
    const meal = matchDinners(locale, foods, servings).find(match => match.id === button.dataset.shopMatch);
    if (!meal || !finder.reportValidity()) return;
    const lines = dinnerShortages(locale, meal, listQuantity).map(line => ({...line, mealServings:servings}));
    const saved = await reviewPlanImport(lines, 'dinner:' + meal.id, locale, button);
    if (saved === 'cancelled') return;
    if (saved && saved !== 'unchanged') {
      location.assign(t('/grocery-list/#worksheet', '/es/lista-del-super/#worksheet'));
      return;
    }
    const feedback = button.parentElement.querySelector('[data-match-feedback]');
    feedback.hidden = false;
    feedback.textContent = saved ? t('You have everything for this dinner.', 'Ya tienes todo para esta cena.')
      : t('Your list could not be saved. The missing ingredients are shown above.', 'No se pudo guardar la lista. Arriba puedes ver los ingredientes que faltan.');
  }
  function drawDinner() {
    const cards = [...matchResultsBox.querySelectorAll('[data-match-id]')];
    if (!cards.length) return;
    const choices = cards.length > 1 ? cards.filter(card => card.dataset.matchId !== drawnId) : cards;
    drawnId = choices[Math.floor(Math.random() * choices.length)].dataset.matchId;
    const chosen = showDraw();
    const amounts = [...chosen.querySelectorAll('li')].map(item => item.textContent).join(', ');
    announce([chosen.querySelector('.wm-draw-label').textContent, chosen.querySelector('h3').textContent,
      chosen.querySelector('[data-match-shortage]').textContent, amounts].filter(Boolean).join('. '));
    if (cards.length === 1) chosen.querySelector('h3').focus();
  }
  function updateFinder() {
    let valid = true;
    const foods = Array.from(finder.querySelectorAll('.wm-food'), row => {
      const select = row.querySelector('select');
      const id = select.value;
      const amount = row.querySelector('input');
      const food = weeks[locale].groceries.find(item => item[0] === id);
      const unit = food ? units[food[2]][locale === 'es-MX' ? 1 : 0] : '';
      row.querySelector('.wm-food-value').textContent = select.selectedOptions[0]?.textContent || '';
      row.querySelector('[data-food-unit]').textContent = unit;
      const example = row.querySelector('[data-example-amount]');
      if (food) amount.setAttribute('aria-label', t('Available', 'Disponible') + ' · ' + food[1] + ' (' + unit + ')' + (example?.textContent || ''));
      const prompt = row.querySelector('[data-food-prompt]');
      prompt.hidden = amount.value !== '';
      if (prompt.hidden) amount.removeAttribute('aria-describedby');
      else amount.setAttribute('aria-describedby', prompt.id);
      valid &&= !!food && amount.validity.valid;
      return [id, amount.value];
    });
    finder.querySelector('[data-add-food]').disabled = new Set(foods.map(([id]) => id)).size >= weeks[locale].groceries.length;
    const day = Number(finder.elements.matchDay.value) || 0;
    const servings = finderServings(day);
    const sample = !!finder.querySelector('.wm-food[data-food-source="example"] [data-example-amount]');
    root.querySelector('#wm-match-heading').textContent = sample
      ? t('Dinner with example ingredients', 'Cena con ingredientes de ejemplo')
      : t('Your dinner ingredients', 'Tus ingredientes para la cena');
    root.querySelector('[data-personal-ingredients]').hidden = !sample;
    root.querySelector('[data-finder-example]').hidden = !sample || mode === 'personal' || pantryEntry || searchedFoods || servings !== 2 ||
      !!finder.querySelector('.wm-food:not([data-food-source="example"])');
    matchServings.value = String(servings);
    finder.querySelector('[data-day-servings-label]').textContent = dinnerServingsLabel(locale, day);
    root.querySelector('[data-enter-amounts]').hidden = !pantryEntry || !finder.querySelector('#wm-first-amount');
    const sheet = readDraft(worksheetKey('list'));
    const priorImports = new Set(Array.isArray(sheet?.rows) ? sheet.rows.map(row => row?.recipeSource?.recipeKey) : []);
    root.querySelector('[data-dinner-context]').textContent = dinnerContext(locale, day, servings);
    const expandedMeals = [...matchResultsBox.querySelectorAll('details[open]')].map(details => details.closest('[data-match-id]').dataset.matchId);
    if (!foods.length && !tortillaChoice.hidden) {
      matchResultsBox.textContent = t('Choose the tortilla type first. We’ll use the amount you already counted.',
        'Primero elige el tipo de tortilla. Usaremos la cantidad que ya contaste.');
    } else {
      matchResultsBox.innerHTML = valid ? matchResults(locale, foods, day, servings, {priorImports, sample, exampleWeek:mode === 'example'})
        : '<p>' + t('Enter a quantity of zero or more for each ingredient.', 'Anota una cantidad de cero o más para cada ingrediente.') + '</p>';
    }
    for (const card of matchResultsBox.querySelectorAll('[data-match-id]')) {
      if (expandedMeals.includes(card.dataset.matchId)) card.querySelector('.wm-dinner-amounts').open = true;
    }
    const cook = root.querySelector('.wm-cook');
    if (Number(cook.dataset.servings) !== servings) cook.outerHTML = featuredRecipe(locale, servings);
    showDraw();
    if (pantryEntry) reviewPantryCounts();
  }
  // Keep the section title in view when the title and the requested
  // control fit together. On a short screen give the control priority.
  function focusWithHeading(control, title) {
    control.focus({preventScroll:true});
    const bounds = control.getBoundingClientRect();
    const padding = getComputedStyle(document.documentElement);
    const space = document.documentElement.clientHeight -
      (parseFloat(padding.scrollPaddingTop) || 0) - (parseFloat(padding.scrollPaddingBottom) || 0);
    if (bounds.bottom - title.getBoundingClientRect().top < space - 48) {
      title.scrollIntoView({block:'start', behavior:'instant'});
    } else control.scrollIntoView({block:'center', behavior:'instant'});
  }
  function showUndo() {
    undoBox.hidden = !work.undo;
    if (work.undo) {
      const scope = mode === 'example' ? t('The list includes the other days in this example. ', 'La lista incluye los demás días del ejemplo. ') : '';
      undoBox.querySelector('[data-undo-description]').textContent = scope +
        weeks[locale].days[work.undo.index] + ' · ' + t('Previous dinner', 'Cena anterior') + ' · ' + work.undo.night.title;
    }
  }
  function hasDrafts() {
    return !!(work.extra || Object.keys(work.nights).length || Object.keys(work.items).length);
  }
  function printLabel() {
    printButton.textContent = hasDrafts() ? t('Apply edits and print', 'Aplicar cambios e imprimir') : t('Print menu and list', 'Imprimir menú y lista');
  }
  function showRecipeAmounts(form) {
    if (!form) return;
    const servings = Number(form.elements.servings.value);
    for (const row of form.querySelectorAll('.wm-ingredient')) {
      const amount = row.querySelector('[name=amount]');
      let label = row.querySelector('[data-for-table]');
      if (servings === 2 || !amount.validity.valid || !row.querySelector('[name=ingredient]').value.trim()) {
        label?.remove();
        continue;
      }
      if (!label) {
        label = document.createElement('small');
        label.dataset.forTable = '';
        row.append(label);
      }
      const unit = row.querySelector('[name=unit]').value;
      const needed = quantity(locale, round(amount.valueAsNumber * servings / 2), unit);
      const text = t('For ', 'Para ') + servingCount(locale, servings) + ' · ' + needed;
      if (label.textContent !== text) label.textContent = text;
    }
  }
  function remember(form) {
    if (!form) return;
    const values = formValues(form);
    if (form.matches('.wm-night-form')) {
      work.nights[form.closest('[data-night]').dataset.night] = values;
      showRecipeAmounts(form);
    } else if (form.matches('.wm-item-form')) work.items[form.closest('[data-grocery]').dataset.grocery] = values;
    else if (form === extraForm) work.extra = values;
    else if (form === finder) {
      work.finder = values;
      if (history.state?.featureDinnerFoods) {
        // Once edited, reload the shopper’s current choices, including a changed food.
        try { history.replaceState({...history.state, featureDinnerFoods: null}, ''); }
        catch { /* Saving the finder still works without history storage. */ }
      }
      work.finderSources = Array.from(finder.querySelectorAll('.wm-food'), row => row.dataset.foodSource);
    }
    else return;
    store();
  }
  function store() {
    printLabel();
    const store = write();
    storageHint.textContent = store === 'localStorage' ? t('Saved in this browser.', 'Guardado en este navegador.')
      : store === 'sessionStorage' ? t('Saved in this tab.', 'Guardado en esta pestaña.')
      : t('Changes last for this visit. Print a copy to keep them.', 'Los cambios duran esta visita. Imprime una copia para conservarlos.');
  }
  storageHint.textContent = t('Your edits stay in this browser.', 'Tus cambios se quedan en este navegador.');
  function updateNight(index, keepOpen) {
    const old = dishAt(index);
    old.outerHTML = nightCard(locale, state.nights[index], index, work.monday);
    const card = dishAt(index);
    const draft = work.nights[index];
    fill(card.querySelector('form'), draft);
    showRecipeAmounts(card.querySelector('form'));
    card.open = keepOpen || !!draft;
    return card;
  }
  function refreshList(editedKey) {
    const rows = shoppingList(state);
    // Preserve unsaved edits in other grocery forms while their totals change.
    const existing = new Map(Array.from(groceries.querySelectorAll('[data-grocery]'), el => [el.dataset.grocery, el]));
    const template = document.createElement('template');
    template.innerHTML = groceryListHTML(locale, rows);
    for (const next of template.content.querySelectorAll('[data-grocery]')) {
      const key = next.dataset.grocery;
      const old = existing.get(key);
      if (!old || key === editedKey) {
        if (work.items[key]) {
          fill(next.querySelector('form'), work.items[key]);
          next.querySelector('details').open = true;
        }
        continue;
      }
      next.querySelector('details').open = old.querySelector('details').open;
      if (work.items[key]) next.querySelector('form').replaceWith(old.querySelector('form'));
    }
    groceries.replaceChildren(template.content);
    const currentSubtotal = subtotal(locale, rows, mode);
    root.querySelector('[data-subtotal]').innerHTML = currentSubtotal;
    root.querySelector('[data-plan-subtotal]').innerHTML = currentSubtotal;
    house.value = String(houseValue(state.nights));
    updateFinder();
    showUndo();
    store();
  }
  const findRow = key => Array.from(groceries.querySelectorAll('[data-grocery]')).find(row => row.dataset.grocery === key);
  const getItem = (name, unit) => state.items[keyFor(name, unit)] ||= newItem(name, unit);
  function announce(message) {
    status.textContent = message;
  }
  function announceServings(subject) {
    const summary = root.querySelector('[data-plan-subtotal]');
    const values = Array.from(summary.children, part => part.textContent);
    announce([subject, ...values].join('. ') + '.');
  }

  function showDates() {
    root.querySelectorAll('.wm-day').forEach((label, index) => {
      label.innerHTML = weeks[locale].days[index] + datedWeek(locale, work.monday, index);
    });
  }
  showDates();
  for (let index = 0; index < 7; index++) {
    if (work.nights[index]) updateNight(index, true);
    else showRecipeAmounts(dishAt(index).querySelector('form'));
  }
  for (const [key, values] of Object.entries(work.items)) {
    const row = findRow(key);
    if (row) { fill(row.querySelector('form'), values); row.querySelector('details').open = true; }
  }
  if (work.extra) { fill(extraForm, work.extra); extraForm.closest('details').open = true; }
  const pantryEntry = initialVisit && new URL(location.href).searchParams.get('from') === 'pantry';
  const source = root.querySelector('[data-finder-source]');
  const savedFoods = (work.finder || []).filter(([key]) => key === 'food').map(([,id]) => id);
  const savedAmounts = (work.finder || []).filter(([key]) => key === 'available').map(([,val]) => val);
  const knownIds = new Set(weeks[locale].groceries.map(([id]) => id));
  // Prior versions did not record the origin of each field. Keep those saved amounts.
  const savedPairs = savedFoods.map((id,i) => [id, savedAmounts[i] || '',
    ['example','pantry'].includes(work.finderSources[i]) ? work.finderSources[i] : 'manual'
  ]).filter(([id]) => knownIds.has(id));
  let pairs = savedPairs;
  const searchedFoods = initialVisit ? directoryFoods(knownIds) : null;
  let pantry = pantryEntry || savedPairs.some(([, ,source]) => source === 'pantry') ? savedPantry(locale) : null;
  function showPantryDateHelp(counts) {
    const help = root.querySelector('[data-finder-date-help]');
    help.hidden = !counts.skipped.some(row => row.reason === 'food');
    if (!help.hidden) help.innerHTML = dateHelp(locale);
  }
  const tortillaChoice = root.querySelector('[data-tortilla-choice]');
  const confirmTortillas = tortillaChoice.querySelector('[data-confirm-tortillas]');
  function offerTortillas(counts, entries) {
    const offer = counts.tortillaChoice;
    tortillaChoice.hidden = !offer || entries.some(([id]) => id === 'tortilla');
    if (tortillaChoice.hidden) return;
    const {available, held} = offer;
    const total = available + held;
    // Ask the question once, before unrelated prep notes.
    const skipped = counts.skipped.filter(item => item.id !== offer.id);
    source.hidden = !skipped.length && !counts.foods.length;
    source.textContent = source.hidden ? '' : pantrySummary(locale, {...counts, skipped});
    root.querySelector('[data-enter-amounts]').after(tortillaChoice);
    tortillaChoice.querySelector('[data-tortilla-count]').textContent = t(
      total + ' counted − ' + held + ' set aside = ' + available + ' for dinner. This menu uses flour tortillas. Your pantry stays the same.',
      total + ' en total − ' + held + ' aparte = ' + available + ' para cenar. Este menú usa tortillas de maíz. Tu despensa queda igual.');
    confirmTortillas.textContent = t('Flour · Use ' + available + ' for dinner', 'De maíz · Usar ' + available + ' para la cena');
  }
  if (pantryEntry) {
    showPantryDateHelp(pantry);
    const manualPairs = savedPairs.filter(([, ,origin]) => origin === 'manual');
    const manualIds = new Set(manualPairs.map(([id]) => id));
    pairs = [...manualPairs, ...pantry.foods.filter(([id]) => !manualIds.has(id)).map(([id,n]) => [id,n,'pantry'])];
    source.textContent = pantrySummary(locale, pantry);
    offerTortillas(pantry, pairs);
    const countedIds = new Set(pantry.foods.map(([id]) => id));
    const separate = manualPairs.filter(([id, amount]) => !countedIds.has(id) && Number(amount) > 0);
    if (separate.length) {
      const labels = separate.map(([id, amount]) => {
        const [, name, unit] = weeks[locale].groceries.find(food => food[0] === id);
        return name + ' · ' + quantity(locale, Number(amount), unit);
      });
      source.textContent += ' ' + t('Still using earlier dinner entries', 'Seguimos usando tus cantidades anteriores para la cena') +
        ' (' + labels.join(', ') + '). ' + t('Your pantry did not update these. Enter 0 below to leave them out.', 'Tu inventario no cambió estas cantidades. Escribe 0 abajo para quitarlas.');
    }
    const includedIds = new Set(pairs.map(([id]) => id));
    const examples = savedPairs.filter(([id, amount, origin]) =>
      origin === 'example' && Number(amount) > 0 && !includedIds.has(id)).map(([id, amount]) => {
      const [,name,unit] = weeks[locale].groceries.find(food => food[0] === id);
      return name + ' · ' + quantity(locale, Number(amount), unit);
    });
    if (examples.length) source.textContent += ' ' + t('We left out unchanged examples', 'Omitimos las cantidades de ejemplo sin editar') + ' (' + examples.join(', ') + '). ' +
      t('Add any you have below.', 'Si tienes alguno de esos alimentos, agrégalo abajo.');
    if (!pairs.length && tortillaChoice.hidden) {
      pairs = starterFoods(locale).map(([id]) => [id, 0]);
      source.textContent += ' ' + t('Choose a food below and enter what you can use.', 'Elige un alimento abajo y anota cuánto puedes usar.');
    }
    source.hidden = !source.textContent.trim();
  }
  if (searchedFoods) {
    // Keep deliberate entries, including duplicate rows and unfinished counts.
    // Blank counts make the shopper, rather than the example menu, supply amounts.
    const entered = savedPairs.filter(([, , origin]) => origin !== 'example');
    const existing = new Set(entered.map(([id]) => id));
    pairs = [
      ...searchedFoods.filter(id => !existing.has(id)).map(id => [id, '', 'manual']),
      ...entered,
    ];
    if (!pairs.length && new URL(location.href).searchParams.get('from') === 'tools') {
      pairs = [[weeks[locale].groceries[0][0], '', 'manual']];
    }
    source.textContent = searchedFoods.length
      ? t('Check the amounts you have for the foods you searched for.', 'Revisa cuánto tienes de los alimentos que buscaste.')
      : t('Choose the foods you have and enter their amounts.', 'Elige los alimentos que tienes y anota sus cantidades.');
    source.hidden = false;
  }
  if (pairs.length || searchedFoods || !tortillaChoice.hidden) {
    finder.querySelectorAll('.wm-food').forEach(row => row.remove());
    finder.insertAdjacentHTML('afterbegin', foodFields(locale, pairs));
  }
  const countReview = root.querySelector('[data-count-review]');
  if (pantryEntry) {
    // Neither the comparison nor a disappearing match should move the
    // quantity being corrected or the next entry target. Keep the summary
    // of the original pantry stable while typing, even for an empty field.
    finder.querySelector('[data-add-food]').after(countReview, root.querySelector('[data-quick-match]'), resultsJump);
    if (pairs.some(([, ,kind]) => kind === 'manual') && pantry.foods.length) {
      source.textContent += ' ' + t('Your saved dinner amounts stay as entered unless you choose new counts below.',
        'Tus cantidades para la cena se conservan hasta que elijas las nuevas.');
    }
  }
  const freshCounts = new Map(pantry?.foods);
  let differences = [];
  function reviewPantryCounts() {
    const fields = [...finder.querySelectorAll('.wm-food')];
    const manualIds = new Set(fields.filter(row => row.dataset.foodSource === 'manual').map(row => row.querySelector('select').value));
    const amounts = fields.map(row => [row.querySelector('select').value, row.querySelector('input').value]);
    const totals = foodAmounts(amounts);
    const unfinished = new Set(fields.filter(row => !row.querySelector('input').validity.valid).map(row => row.querySelector('select').value));
    differences = [...manualIds].filter(id => freshCounts.has(id) && (unfinished.has(id) || totals.get(id) !== freshCounts.get(id)));
    countReview.hidden = !differences.length;
    if (!differences.length) return;
    const details = differences.map(id => {
      const [,name,unit] = weeks[locale].groceries.find(food => food[0] === id);
      const saved = unfinished.has(id) ? t('unfinished', 'sin completar') : quantity(locale, totals.get(id), unit);
      return '<li>' + h(name) + ' · ' + t('Dinner amount ', 'Para la cena ') + saved +
        ' · ' + t('New count ', 'Recuento ') + quantity(locale, freshCounts.get(id), unit) + '</li>';
    }).join('');
    const list = countReview.querySelector('[data-count-differences]');
    list.innerHTML = details;
    const kept = work.keptCounts === list.textContent;
    countReview.querySelector('[data-keep-counts]').hidden = kept;
    countReview.querySelector('[data-count-choice]').textContent = kept
      ? t('You kept your dinner amounts.', 'Conservaste tus cantidades para la cena.')
      : t('Which amounts should we use?', '¿Qué cantidades usamos?');
  }
  const savedDay = work.finder?.find(([key]) => key === 'matchDay')?.[1];
  function selectTonight() {
    const today = new Date();
    if (!work.finder && work.monday === mondayFor(today)) finder.elements.matchDay.value = String((today.getDay() + 6) % 7);
  }
  if (savedDay && /^[0-6]$/.test(savedDay)) finder.elements.matchDay.value = savedDay;
  else if (pantryEntry || searchedFoods || mode === 'personal') selectTonight();
  updateFinder();
  showUndo();
  printLabel();

  function replaceNight(index, id, pantryChanges = [], servings = state.nights[index].servings) {
    work.undo = {index, night: state.nights[index], draft: work.nights[index] || null, pantryChanges};
    delete work.nights[index];
    delete work.finderServings[index];
    state.nights[index] = recipe(locale, id, servings);
    const card = updateNight(index, true);
    refreshList();
    announce(mode === 'example'
      ? t('Dinner added to the example week. The grocery list includes the other days.', 'Se agregó la cena a la semana de ejemplo. La lista incluye los demás días.')
      : t('Dinner and shopping list updated.', 'Se actualizaron la cena y la lista de compras.'));
    return card;
  }
  function markInput(input) {
    if (input.setCustomValidity) input.setCustomValidity('');
    if (input.name === 'stock') input.form.elements.reserved.setCustomValidity('');
    if (input.name === 'ingredient') removalLabels(input.form);
    if (input.form === finder) {
      const row = input.closest('.wm-food');
      if (row) {
        row.dataset.foodSource = 'manual';
        row.querySelector('[data-example-amount]')?.remove();
        if (input.name === 'food' && input.value !== row.dataset.foodId) {
          row.dataset.foodId = input.value;
          row.querySelector('[name=available]').value = '';
        }
      }
      updateFinder();
    }
    remember(input.form);
  }

  function setNightServings(index, servings) {
    const night = state.nights[index];
    night.servings = servings;
    const card = dishAt(index);
    const form = card.querySelector('.wm-night-form');
    if (form) {
      form.elements.servings.value = String(servings);
      showRecipeAmounts(form);
      if (work.nights[index]) work.nights[index] = formValues(form);
      card.querySelector('summary small').textContent = servingCount(locale, servings);
    }
  }

  root.addEventListener('change', event => {
    const input = event.target;
    if (input === weekOf) {
      if (weekOf.value && weekOf.validity.valid) work.monday = mondayFor(new Date(weekOf.value + 'T12:00:00'));
      weekOf.value = work.monday;
      showDates();
      store();
    }
    if (input === matchServings) {
      const day = Number(finder.elements.matchDay.value);
      const servings = Number(matchServings.value);
      // Previewing one dinner shouldn't rescale an unrelated scheduled meal.
      work.finderServings[day] = servings;
      updateFinder();
      remember(finder);
      announce(dinnerContext(locale, day, servings));
      return;
    }
    if (input === house) {
      work.finderServings = {};
      state.nights.forEach((_, index) => setNightServings(index, Number(house.value)));
      refreshList();
      announceServings(servingCount(locale, Number(house.value)));
    }
    if (input.matches('[data-switch-night]')) {
      const index = Number(input.closest('[data-night]').dataset.night);
      replaceNight(index, input.value).querySelector('[data-switch-night]').focus();
    }
    if (input.tagName === 'SELECT' && input.form) markInput(input);
    if (input === finder.elements.matchDay) {
      const day = Number(input.value);
      announce(dinnerContext(locale, day, finderServings(day)));
    } else if (input.form === finder) {
      const prompt = finder.querySelector('[data-food-prompt]:not([hidden])');
      announce(prompt ? prompt.textContent : t('Dinner suggestions updated.', 'Se actualizaron las cenas sugeridas.'));
    }
    if (input.matches('[data-picked]')) {
      const key = input.closest('[data-grocery]').dataset.grocery;
      const row = shoppingList(state).find(item => item.key === key);
      getItem(row.name, row.unit).checkedQuantity = input.checked ? row.buy : null;
      store();
    }
  }, {signal});

  root.addEventListener('input', event => {
    if (event.target.name === 'price' && event.target.closest('[data-grocery]')) {
      const key = event.target.closest('[data-grocery]').dataset.grocery;
      if (state.items[key]) state.items[key].priceEntered = true;
    }
    if (event.target.form && event.target.tagName !== 'SELECT') markInput(event.target);
  }, {signal});

  root.addEventListener('click', async event => {
    const btn = event.target.closest('button');
    if (!btn) return;
    if (btn.dataset.openWeek) {
      // Inputs already save as they change. Leaving an untouched tab must
      // not write an older copy over a newer edit in another tab.
      if (pantryEntry && !work.finder) remember(finder);
      open(btn.dataset.openWeek, true);
      return;
    }
    if (btn.matches('[data-personal-ingredients]')) {
      selectTonight();
      const rows = [...finder.querySelectorAll('.wm-food')];
      const entered = rows.filter(row => row.dataset.foodSource !== 'example').map(row =>
        [row.querySelector('select').value, row.querySelector('input').value, row.dataset.foodSource]);
      const counts = savedPantry(locale);
      const enteredIds = new Set(entered.map(([id]) => id));
      for (const [id, amount] of counts.foods) {
        if (!enteredIds.has(id)) entered.push([id, amount, 'pantry']);
      }
      pantry = counts;
      if (counts.foods.length || counts.skipped.length) {
        source.textContent = pantrySummary(locale, counts);
        source.hidden = false;
        showPantryDateHelp(counts);
      }
      offerTortillas(counts, entered);
      if (!entered.length && tortillaChoice.hidden) entered.push(['tortilla', '', 'manual']);
      for (const row of rows) row.remove();
      finder.insertAdjacentHTML('afterbegin', foodFields(locale, entered));
      updateFinder();
      remember(finder);
      focusWithHeading(tortillaChoice.hidden ? finder.querySelector('select') : confirmTortillas, root.querySelector('#wm-match-heading'));
      announce(t('Using your ingredients for dinner.', 'Ya puedes planear la cena con tus ingredientes.'));
    }
    if (btn === confirmTortillas || btn.matches('[data-skip-tortillas]')) {
      if (tortillaChoice.hidden) return;
      const {id, available, held} = pantry.tortillaChoice;
      const latest = savedPantry(locale).tortillaChoice;
      const current = latest && latest.id === id && latest.available === available && latest.held === held;
      const foods = new FormData(finder).getAll('food');
      const use = btn === confirmTortillas && current && !foods.includes('tortilla');
      // This is a deliberate dinner entry. Never replace a value already
      // entered here, write into the pantry or accept a stale count.
      const add = finder.querySelector('[data-add-food]');
      if (use) add.insertAdjacentHTML('beforebegin', foodFields(locale, [['tortilla', available, 'manual']], foods.length));
      const note = !current ? t('Your count changed. Check the pantry before using it.', 'Cambió el recuento. Revisa la despensa antes de usarlo.')
        : use ? t('Added flour tortillas for dinner only.', 'Agregamos las tortillas de maíz solo para la cena.')
        : foods.includes('tortilla') ? t('We kept the amount you entered.', 'Conservamos la cantidad que anotaste.')
        : t('We left those tortillas out of dinner.', 'No usamos esas tortillas para la cena.');
      source.hidden = false;
      // Preserve warnings about other manual entries or examples.
      source.textContent = [source.textContent.trim(), note].filter(Boolean).join(' ');
      tortillaChoice.hidden = true;
      updateFinder();
      if (use) remember(finder);
      announce(note);
      (use ? add.previousElementSibling.querySelector('input') : add.disabled ? finder.querySelector('select') : add).focus();
      return;
    }
    if (btn.matches('[data-use-counts]')) {
      const replace = new Set(differences);
      const seen = new Set();
      const updated = [];
      for (const row of finder.querySelectorAll('.wm-food')) {
        const id = row.querySelector('select').value;
        if (!replace.has(id)) updated.push([id, row.querySelector('input').value, row.dataset.foodSource]);
        else if (!seen.has(id)) updated.push([id, freshCounts.get(id), 'pantry']);
        seen.add(id);
        row.remove();
      }
      finder.insertAdjacentHTML('afterbegin', foodFields(locale, updated));
      work.keptCounts = '';
      updateFinder();
      remember(finder);
      announce(t('Dinner suggestions use your new counts.', 'Las cenas sugeridas ya usan tu recuento.'));
      finder.querySelector('[name=available]').focus();
    }
    if (btn.matches('[data-keep-counts]')) {
      work.keptCounts = countReview.querySelector('[data-count-differences]').textContent;
      reviewPantryCounts();
      remember(finder);
      countReview.querySelector('[data-count-choice]').focus();
    }
    if (btn.matches('[data-add-food]')) {
      const current = new FormData(finder).getAll('food');
      const next = weeks[locale].groceries.find(([id]) => !current.includes(id));
      if (next) {
        btn.insertAdjacentHTML('beforebegin', foodFields(locale, [[next[0],'','manual']],current.length));
        btn.previousElementSibling.querySelector('select').focus();
        updateFinder();
        remember(finder);
      }
    }
    if (btn === drawButton) drawDinner();
    if (btn.matches('[data-shop-match]')) shopDinner(btn);
    if (btn.matches('[data-use-match]')) {
      const inputs = new FormData(finder);
      const amounts = inputs.getAll('available');
      const foods = inputs.getAll('food').map((food, index) => [food, amounts[index]]);
      const pantryIds = new Set(Array.from(finder.querySelectorAll('[data-food-source="pantry"] select'), field => field.value));
      const changes = carryFinderCounts(locale, state, btn.dataset.useMatch, foods, work.items, pantry, pantryIds);
      remember(finder);
      const day = Number(finder.elements.matchDay.value);
      const card = replaceNight(day, btn.dataset.useMatch, changes, finderServings(day));
      const summary = card.querySelector('summary');
      focusWithHeading(summary, root.querySelector('#wm-plan-title'));
    }
    if (btn.matches('[data-undo-night]') && work.undo) {
      const {index, night, draft, pantryChanges} = work.undo;
      for (const change of Array.isArray(pantryChanges) ? pantryChanges : []) {
        const item = state.items[change?.key];
        if (!item || !Number.isFinite(change.stock) || change.stock < (change.reserved ?? item.reserved)) continue;
        if (['finder','pantry'].includes(item.stockSource) && item.stock === change.applied && !work.items[change.key]) {
          item.stock = change.stock;
          item.reserved = change.reserved ?? item.reserved;
          item.stockSource = change.source;
        }
      }
      state.nights[index] = night;
      delete work.finderServings[index];
      delete work.nights[index];
      if (draft) work.nights[index] = draft;
      work.undo = null;
      const card = updateNight(index, true);
      refreshList();
      card.querySelector('summary').focus();
      announce(t('Restored ', 'Se restauró ') + night.title + '.');
    }
    if (btn.matches('[data-add-ingredient]')) {
      const list = btn.form.querySelector('[data-ingredients]');
      list.insertAdjacentHTML('beforeend', ingredientRow(locale));
      removalLabels(btn.form);
      remember(btn.form);
      list.lastElementChild.querySelector('input').focus();
    }
    if (btn.matches('[data-remove-ingredient]')) {
      const row = btn.closest('.wm-ingredient');
      const target = (row.nextElementSibling || row.previousElementSibling)?.querySelector('input') || btn.form.querySelector('[data-add-ingredient]');
      const form = btn.form;
      row.remove();
      removalLabels(form);
      remember(form);
      target.focus();
    }
    if (btn.matches('[data-weekly-print]') && applyOpenEdits(true)) window.print();
    if (btn.matches('[data-weekly-shop]') && applyOpenEdits(true)) {
      const lines = shoppingList(state).filter(row => row.buy > 0 && row.checkedQuantity !== row.buy).map(row => {
        const amount = row.sale === 'pack' && row.basis !== 1
          ? row.count + ' × ' + listQuantity(locale, row.basis, row.unit)
          : listQuantity(locale, row.buy, row.unit);
        const sample = weeks[locale].groceries.find(([,name,unit]) => name === row.name && unit === row.unit);
        const userPrice = mode === 'personal' || row.priceEntered || row.price !== sample?.[4];
        // The displayed price basis identifies existing weekly quotes. Keep
        // that label stable when refreshing the editable shopping quantity.
        return {id:row.key, name:row.name, quantity:amount, pricing:{
          currency:weeks[locale].currency, count:String(round(row.count)), basisLabel:quantity(locale, row.basis, row.unit),
          price:userPrice && row.price != null ? row.price.toFixed(2) : '',
        }};
      });
      const saved = await reviewPlanImport(lines, mode === 'legacy' ? 'weekly' : 'weekly:' + mode, locale, btn);
      if (saved === 'cancelled') return;
      if (saved && saved !== 'unchanged') {
        location.assign(t('/grocery-list/#worksheet', '/es/lista-del-super/#worksheet'));
      } else {
        const message = saved ? t('Nothing left to add to your list.', 'No falta nada por agregar a tu lista.')
          : t('Could not save this list. You can print it here.', 'No se pudo guardar la lista. Puedes imprimirla aquí.');
        storageHint.textContent = message;
        announce(message);
      }
    }
  }, {signal});

  function validForm(form, showError) {
    for (const name of form.querySelectorAll('input[name="title"], input[name="ingredient"]')) {
      name.setCustomValidity(name.value.trim() ? '' : t('Enter a name.', 'Escribe un nombre.'));
    }
    if (form.matches('.wm-item-form')) {
      const {reserved, stock} = form.elements;
      reserved.setCustomValidity(Number(reserved.value) <= Number(stock.value) ? ''
        : t('The amount set aside cannot exceed what you have.', 'La cantidad apartada no puede superar lo que tienes.'));
    }
    if (form.checkValidity()) return true;
    if (showError) {
      form.closest('details').open = true;
      form.reportValidity();
    }
    return false;
  }
  function readNight(form, night) {
    const fields = form.elements;
    return {...night, title:fields.title.value.trim(), servings:Number(fields.servings.value), note:fields.note.value.trim(),
      ingredients:Array.from(form.querySelectorAll('.wm-ingredient'), row => ({
        name:row.querySelector('[name=ingredient]').value.trim(), amount:Number(row.querySelector('[name=amount]').value),
        unit:row.querySelector('[name=unit]').value
      }))};
  }
  function saveItem(form) {
    const {elements} = form;
    const key = form.closest('[data-grocery]').dataset.grocery;
    const row = shoppingList(state).find(item => item.key === key);
    if (!row) return;
    const item = getItem(row.name, row.unit);
    for (const field of ['stock', 'reserved', 'extra', 'basis']) item[field] = Number(elements[field].value);
    item.price = elements.price.value === '' ? null : Number(elements.price.value);
    item.sale = elements.sale.value;
    item.stockSource = 'list';
    delete work.items[key];
    return key;
  }
  function saveExtra() {
    const {elements} = extraForm;
    const name = elements.ingredient.value.trim();
    const unit = elements.unit.value;
    const item = getItem(name, unit);
    item.extra = round(item.extra + Number(elements.amount.value));
    work.extra = null;
    extraForm.reset();
    return item;
  }
  function applyOpenEdits(interactive) {
    const nightForms = Object.keys(work.nights).map(index => dishAt(index)?.querySelector('form')).filter(Boolean);
    const itemForms = Object.keys(work.items).map(key => findRow(key)?.querySelector('form')).filter(Boolean);
    const forms = [...nightForms, ...itemForms, ...(work.extra ? [extraForm] : [])];
    const warning = root.querySelector('[data-print-warning]');
    warning.textContent = '';
    if (!forms.length) return true;
    if (!forms.every(form => validForm(form, interactive))) {
      warning.textContent = t('This copy shows the last updated menu. Finish your open edits to include them.', 'Esta copia muestra el último menú actualizado. Completa los cambios pendientes para incluirlos.');
      announce(warning.textContent);
      return false;
    }
    // Read every form before moving any dinner. Grocery rows can disappear when a
    // dinner changes, so apply their pantry and price updates while still present.
    const moves = [];
    const order = state.nights.map((_, index) => index);
    for (const form of itemForms) saveItem(form);
    if (work.extra) saveExtra();
    for (const form of nightForms) {
      const index = Number(form.closest('[data-night]').dataset.night);
      const destination = Number(form.elements.day.value);
      state.nights[index] = readNight(form, state.nights[index]);
      delete work.finderServings[index];
      delete work.finderServings[destination];
      delete work.nights[index];
      if (destination !== index) moves.push([index, destination]);
    }
    for (const [index, target] of moves) {
      const current = order.indexOf(index);
      [order[current], order[target]] = [order[target], order[current]];
    }
    state.nights = order.map(index => state.nights[index]);
    if (work.undo) work.undo.index = order.indexOf(work.undo.index);
    for (let index = 0; index < 7; index++) updateNight(index, false);
    refreshList();
    return true;
  }
  window.addEventListener('beforeprint', () => applyOpenEdits(false), {signal});
  window.addEventListener('afterprint', () => { root.querySelector('[data-print-warning]').textContent = ''; }, {signal});

  root.addEventListener('submit', event => {
    event.preventDefault();
    const form = event.target;
    if (form === finder || !validForm(form, true)) return;
    if (form.matches('.wm-night-form')) {
      const index = Number(form.closest('[data-night]').dataset.night);
      const destination = Number(form.elements.day.value);
      const night = readNight(form, state.nights[index]);
      delete work.finderServings[index];
      delete work.finderServings[destination];
      delete work.nights[index];
      if (destination !== index) {
        state.nights[index] = state.nights[destination];
        const otherDraft = work.nights[destination];
        if (otherDraft) {
          work.nights[index] = otherDraft.map(([name,value]) => [name, name === 'day' && Number(value) === destination ? String(index) : value]);
          delete work.nights[destination];
        }
        if (work.undo?.index === index) work.undo.index = destination;
        else if (work.undo?.index === destination) work.undo.index = index;
        updateNight(index, false);
      }
      state.nights[destination] = night;
      const card = updateNight(destination, false);
      refreshList();
      card.querySelector('summary').focus();
      announceServings(night.title + ' · ' + servingCount(locale, night.servings));
    } else if (form.matches('.wm-item-form')) {
      const key = saveItem(form);
      refreshList(key);
      (findRow(key)?.querySelector('summary') || root.querySelector('.wm-extra summary')).focus();
      announce(t('Shopping list and subtotal updated.', 'Se actualizaron la lista y el subtotal.'));
    } else if (form === extraForm) {
      const item = saveExtra();
      refreshList(keyFor(item.name, item.unit));
      form.closest('details').open = false;
      form.closest('details').querySelector('summary').focus();
      announce(item.name + ' · ' + t('added to shopping list.', 'se agregó a la lista.'));
    }
  }, {signal});

}

if (typeof document !== 'undefined') {
  const root = document.querySelector('#weekly-menu');
  if (root) mount(root);
}
