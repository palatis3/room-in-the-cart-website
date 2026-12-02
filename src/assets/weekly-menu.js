import { weeks } from './weekly-menu-food.js';

const units = {
  each: ['each', 'pzas'], g: ['g', 'g'], kg: ['kg', 'kg'], oz: ['oz', 'oz'], lb: ['lb', 'lb'],
  can: ['cans', 'latas'], cup: ['cups', 'tazas'], tbsp: ['tbsp', 'cdas'], tsp: ['tsp', 'cdtas'],
  ml: ['mL', 'mL'], l: ['L', 'L'], bunch: ['bunches', 'manojos'], bag: ['bags', 'bolsas']
};
const tr = (locale, en, es) => locale === 'es-MX' ? es : en;
const h = value => String(value).replace(/[&<>"']/g, token => ({'&':'&amp;', '<':'&lt;', '>':'&gt;', '"':'&quot;', "'":'&#39;'})[token]);
const round = value => Math.round(value * 1e6) / 1e6;
const keyFor = (name, unit) => unit + '|' + name.trim().replace(/\s+/g, ' ').toLowerCase();
const number = (locale, value) => value.toLocaleString(locale, { maximumFractionDigits: 4 });
const money = (locale, amount) => amount.toLocaleString(locale, { style: 'currency', currency: weeks[locale].currency, currencyDisplay: 'code' });
function quantity(locale, amount, unit) {
  let unitName = units[unit][locale === 'es-MX' ? 1 : 0];
  if (amount === 1) {
    const singular = { pzas: 'pza', cans: 'can', latas: 'lata', cups: 'cup', tazas: 'taza', bunches: 'bunch', manojos: 'manojo', cdas: 'cda', cdtas: 'cdta', bags: 'bag', bolsas: 'bolsa' };
    unitName = singular[unitName] || unitName;
  }
  return number(locale, amount) + ' ' + unitName;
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

export function initialState(locale) {
  const week = weeks[locale];
  const items = {};
  for (const [, name, unit, basis, price, sale = 'pack', stock = 0, reserved = 0] of week.groceries) {
    items[keyFor(name, unit)] = { name, unit, basis, price, sale, stock, reserved, extra: 0 };
  }
  return { nights: week.meals.map(([id]) => recipe(locale, id, 2)), items };
}

function newItem(name, unit) {
  const sale = ['each', 'can', 'bag', 'bunch'].includes(unit) ? 'pack' : 'loose';
  return { name, unit, basis: 1, price: null, sale, stock: 0, reserved: 0, extra: 0 };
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

function unitOptions(locale, value) {
  return Object.entries(units).map(([key, labels]) => '<option value="' + key + '"' + (value === key ? ' selected' : '') + '>' + labels[locale === 'es-MX' ? 1 : 0] + '</option>').join('');
}
function servingOptions(value) {
  return Array.from({length: 12}, (_, i) => '<option value="' + (i + 1) + '"' + (value === i + 1 ? ' selected' : '') + '>' + (i + 1) + '</option>').join('');
}
function servingCount(locale, number) {
  return number + ' ' + (number === 1 ? tr(locale, 'serving', 'porción') : tr(locale, 'servings', 'porciones'));
}
function ingredientRow(locale, ing = {name:'', amount:1, unit:'each'}, removable = true) {
  const t = (en, es) => tr(locale, en, es);
  return `<div class="wm-ingredient">
    <label><span>${t('Ingredient', 'Ingrediente')}</span><input name="ingredient" list="wm-food-names" maxlength="100" required value="${h(ing.name)}"></label>
    <label><span>${t('Amount', 'Cantidad')}</span><input name="amount" type="number" min=".001" max="1000000" step=".001" required value="${ing.amount}"></label>
    <label><span>${t('Unit', 'Unidad')}</span><select name="unit">${unitOptions(locale, ing.unit)}</select></label>
    ${removable ? `<button type="button" class="wm-remove" data-remove-ingredient aria-label="${t('Remove ingredient', 'Quitar ingrediente')}">×</button>` : ''}
  </div>`;
}

function nightCard(locale, night, index) {
  const t = (en, es) => tr(locale, en, es);
  const {days, meals} = weeks[locale];
  const choices = [...meals.map(([id, title]) => [id, title]), ['custom', t('Custom dinner', 'Cena propia')], ['off', t('Night off', 'Sin cena planeada')]];
  const options = choices.map(([id, title]) => `<option value="${id}"${night.id === id ? ' selected' : ''}>${h(title)}</option>`).join('');
  const active = night.id !== 'off';
  const ingredients = night.ingredients.map(({name, amount, unit}) => `<li>${h(name)} · ${quantity(locale, round(amount * night.servings / 2), unit)}</li>`).join('');
  return `<details class="wm-night" data-night="${index}"><summary>
    <span class="wm-day">${days[index]}</span><span class="wm-dish"><strong>${h(night.title)}</strong>${active ? `<small>${servingCount(locale, night.servings)}</small>` : ''}</span><span class="wm-chevron" aria-hidden="true"></span>
    </summary><div class="wm-night-body">
    <div class="wm-static">${active ? '<p>' + h(night.note) + '</p><ul>' + ingredients + '</ul>' : ''}</div>
    <label class="wm-interactive wm-replace">${t('Switch dinner', 'Cambiar cena')}<select data-switch-night>${options}</select></label>
    ${active ? `<form class="wm-interactive wm-night-form">
      <div class="wm-pair"><label>${t('Dinner name', 'Nombre de la cena')}<input name="title" maxlength="120" required value="${h(night.title)}"></label>
      <label>${t('Servings', 'Porciones')}<select name="servings">${servingOptions(night.servings)}</select></label></div>
      <fieldset><legend>${t('Ingredients for 2 servings', 'Ingredientes para 2 porciones')}</legend>
      <p class="wm-hint">${t('The list scales these amounts to the servings you choose.', 'La lista ajusta estas cantidades a las porciones que elijas.')}</p>
      <div data-ingredients>${night.ingredients.map(ing => ingredientRow(locale, ing)).join('')}</div>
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
    </div><p class="wm-hint">${t('Enter the pack size or the amount the price covers. Leave an unknown price blank.', 'Anota el tamaño del paquete o la cantidad que cubre el precio. Si aún no lo sabes, deja el precio en blanco.')}</p>
    <button type="submit" class="wm-action">${t('Update item', 'Actualizar producto')}</button></form>`;
}

function groceryCard(locale, row) {
  const t = (en, es) => tr(locale, en, es);
  const q = n => quantity(locale, n, row.unit);
  const purchase = row.buy === 0 ? t('Have enough', 'Ya alcanza') : q(row.buy);
  let packInfo = '';
  if (row.sale === 'pack' && row.buy > 0 && row.basis !== 1) packInfo = ' · ' + row.count + ' × ' + q(row.basis);
  const price = row.buy === 0 ? '' : (row.cost == null ? t('Unpriced', 'Sin precio') : money(locale, row.cost));
  const tick = row.buy > 0 && row.checkedQuantity === row.buy;
  const math = `<span data-needed="${row.needed}">${t('For dinners', 'Para las cenas')} ${q(row.needed)}</span> ·
    <span>${t('Extra', 'Extra')} ${q(row.extra)}</span> · <span>${t('Available', 'Disponible')} ${q(row.available)}</span> ·
    <span data-short="${row.short}">${t('Still needed', 'Falta')} ${q(row.short)}</span>`;
  return `<div class="wm-grocery" data-grocery="${h(row.key)}">
    <label class="wm-check"><input type="checkbox" data-picked ${row.buy === 0 ? 'disabled' : ''} ${tick ? 'checked' : ''} aria-label="${h(t('In cart', 'En el carrito') + ' · ' + row.name)}"></label>
    <details><summary><span class="wm-item-name">${h(row.name)}<small>${price}${packInfo}</small></span>
    <strong class="wm-buy" data-buy="${row.buy}">${purchase}</strong><span class="wm-chevron" aria-hidden="true"></span></summary>
    <div class="wm-item-body"><p class="wm-equation">${math}</p>${itemForm(locale, row)}</div></details></div>`;
}

function subtotal(locale, rows) {
  const t = (en, es) => tr(locale, en, es);
  const priced = rows.filter(row => row.buy > 0 && row.cost != null);
  const unknown = rows.filter(row => row.buy > 0 && row.cost == null).length;
  const total = priced.reduce((sum, row) => sum + row.cost, 0);
  const priceStatus = locale === 'es-MX' ? (unknown === 1 ? '1 producto sin precio' : unknown + ' productos sin precio') : (unknown === 1 ? '1 unpriced item' : unknown + ' unpriced items');
  return `<span>${t('Estimated priced subtotal', 'Subtotal estimado con precio')}</span><strong>${money(locale, total)}</strong><small>${priceStatus}</small>`;
}

function groceryListHTML(locale, rows) {
  return rows.map(row => groceryCard(locale, row)).join('') || `<p>${tr(locale, 'No groceries needed. Add a dinner or an extra item.', 'No hay productos pendientes. Agrega una cena o un producto extra.')}</p>`;
}

function houseValue(nights) {
  const counts = new Set(nights.filter(n => n.id !== 'off').map(n => n.servings));
  return counts.size === 1 ? [...counts][0] : 0;
}

function planner(locale, state) {
  const t = (en, es) => tr(locale, en, es);
  const rows = shoppingList(state);
  const count = houseValue(state.nights);
  const pantryNote = t('The example assumes water, oil and salt are on hand. Add any you need below.', 'El ejemplo supone que tienes agua, aceite y sal. Si te falta algo, agrégalo a la lista.');
  return `<div class="wm-layout"><section class="wm-plan" aria-labelledby="wm-plan-title">
    <div class="wm-panel-head"><h2 id="wm-plan-title">${t('This week’s dinners', 'Cenas de la semana')}</h2>
    <p>${t('Open a night to change its dinner, servings or ingredients.', 'Abre un día para cambiar la cena, las porciones o los ingredientes.')}</p>
    <a href="#weekly-groceries">${t('Jump to shopping list', 'Ir a la lista de compras')} ↓</a></div>
    <div class="wm-interactive wm-household"><label for="wm-household">${t('Servings for every dinner', 'Porciones para todas las cenas')}</label><select id="wm-household">
    <option value="0" disabled${count === 0 ? ' selected' : ''}>${t('Varies', 'Varía')}</option>${servingOptions(count)}</select></div>
    <div class="wm-nights">${state.nights.map((n, i) => nightCard(locale, n, i)).join('')}</div>
    <p class="wm-pantry-note">${pantryNote}</p>
    </section><section class="wm-list" id="weekly-groceries" aria-labelledby="wm-list-title">
    <div class="wm-panel-head"><h2 id="wm-list-title">${t('Weekly shopping list', 'Lista de compras semanal')}</h2>
    <p>${t('Open a grocery to adjust what you have, what’s set aside and its price. Matching names and units share one line.', 'Abre un producto para ajustar cuánto tienes, cuánto apartaste y su precio. Los ingredientes con el mismo nombre y unidad se suman.')}</p></div>
    <div class="wm-subtotal" data-subtotal>${subtotal(locale, rows)}</div>
    <p class="wm-pricing">${t('Illustrative US prices, December 2026. Replace them with your store’s prices. Whole packs round up.', 'Precios de ejemplo en México, diciembre de 2026. Cámbialos por los de tu tienda. Los paquetes se redondean hacia arriba.')}</p>
    <div class="wm-column-labels"><span>${t('Grocery', 'Producto')}</span><span>${t('To buy', 'Por comprar')}</span></div>
    <div class="wm-items" data-groceries>${groceryListHTML(locale, rows)}</div>
    <details class="wm-interactive wm-extra"><summary>+ ${t('Add a grocery', 'Agregar un producto')}</summary>
    <form data-extra-form>${ingredientRow(locale, undefined, false)}
    <button type="submit" class="wm-action">${t('Add to list', 'Agregar a la lista')}</button></form></details>
    <div class="wm-actions wm-interactive"><button type="button" class="wm-action" data-weekly-print>${t('Print menu and list', 'Imprimir menú y lista')}</button><small data-storage></small></div>
    </section></div>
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

function mount(root) {
  const locale = root.dataset.locale;
  const t = (en, es) => tr(locale, en, es);
  const storageKey = 'roominthecart:weekly-menu:v1:' + locale;
  let state = initialState(locale);
  try {
    const saved = localStorage.getItem(storageKey);
    if (saved) {
      const parsed = JSON.parse(saved);
      if (canRestore(locale, parsed)) {
        const html = planner(locale, parsed);
        root.innerHTML = html;
        state = parsed;
      }
    }
  } catch { /* The server-rendered week also works when storage is unavailable. */ }
  root.dataset.ready = 'true';
  const groceries = root.querySelector('[data-groceries]');
  const status = root.querySelector('[data-week-status]');
  const storageHint = root.querySelector('[data-storage]');
  const house = root.querySelector('#wm-household');
  const dishAt = index => root.querySelector('[data-night="' + index + '"]');

  function store() {
    try {
      localStorage.setItem(storageKey, JSON.stringify(state));
      storageHint.textContent = t('Saved in this browser.', 'Guardado en este navegador.');
    } catch {
      storageHint.textContent = t('Changes last for this visit. Print a copy to keep them.', 'Los cambios duran esta visita. Imprime una copia para conservarlos.');
    }
  }
  storageHint.textContent = t('Your edits stay in this browser.', 'Tus cambios se quedan en este navegador.');
  function updateNight(index, keepOpen) {
    const old = dishAt(index);
    old.outerHTML = nightCard(locale, state.nights[index], index);
    const card = dishAt(index);
    card.open = keepOpen;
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
      if (!old || key === editedKey) continue;
      next.querySelector('details').open = old.querySelector('details').open;
      next.querySelector('form').replaceWith(old.querySelector('form'));
    }
    groceries.replaceChildren(template.content);
    root.querySelector('[data-subtotal]').innerHTML = subtotal(locale, rows);
    house.value = String(houseValue(state.nights));
    store();
  }
  const findRow = key => Array.from(groceries.querySelectorAll('[data-grocery]')).find(row => row.dataset.grocery === key);
  const getItem = (name, unit) => state.items[keyFor(name, unit)] ||= newItem(name, unit);
  function announce(message) {
    status.textContent = message;
  }

  root.addEventListener('change', event => {
    const input = event.target;
    if (input === house) {
      state.nights.forEach((night, index) => {
        night.servings = Number(house.value);
        const card = dishAt(index);
        if (night.id !== 'off') {
          card.querySelector('[name="servings"]').value = house.value;
          card.querySelector('summary small').textContent = servingCount(locale, night.servings);
        }
      });
      refreshList();
      announce(t('All servings and the shopping list updated.', 'Se actualizaron las porciones y la lista de compras.'));
    }
    if (input.matches('[data-switch-night]')) {
      const index = Number(input.closest('[data-night]').dataset.night);
      state.nights[index] = recipe(locale, input.value, state.nights[index].servings);
      const card = updateNight(index, true);
      card.querySelector('[data-switch-night]').focus();
      refreshList();
      announce(t('Dinner and shopping list updated.', 'Se actualizaron la cena y la lista de compras.'));
    }
    if (input.matches('[data-picked]')) {
      const key = input.closest('[data-grocery]').dataset.grocery;
      const row = shoppingList(state).find(item => item.key === key);
      getItem(row.name, row.unit).checkedQuantity = input.checked ? row.buy : null;
      store();
    }
  });

  root.addEventListener('input', event => {
    if (event.target.setCustomValidity) event.target.setCustomValidity('');
    if (event.target.name === 'stock') event.target.form.elements.reserved.setCustomValidity('');
  });

  root.addEventListener('click', event => {
    const btn = event.target.closest('button');
    if (!btn) return;
    if (btn.matches('[data-add-ingredient]')) {
      const list = btn.form.querySelector('[data-ingredients]');
      list.insertAdjacentHTML('beforeend', ingredientRow(locale));
      list.lastElementChild.querySelector('input').focus();
    }
    if (btn.matches('[data-remove-ingredient]')) {
      const row = btn.closest('.wm-ingredient');
      const target = (row.nextElementSibling || row.previousElementSibling)?.querySelector('input') || btn.form.querySelector('[data-add-ingredient]');
      row.remove();
      target.focus();
    }
    if (btn.matches('[data-weekly-print]')) window.print();
  });

  root.addEventListener('submit', event => {
    event.preventDefault();
    const form = event.target;
    const {elements} = form;
    for (const name of form.querySelectorAll('input[name="title"], input[name="ingredient"]')) {
      if (!name.value.trim()) {
        name.setCustomValidity(t('Enter a name.', 'Escribe un nombre.'));
        name.reportValidity();
        return;
      }
    }
    if (form.matches('.wm-night-form')) {
      const index = Number(form.closest('[data-night]').dataset.night);
      const night = state.nights[index];
      night.title = elements.title.value.trim();
      night.servings = Number(elements.servings.value);
      night.note = elements.note.value.trim();
      night.ingredients = Array.from(form.querySelectorAll('.wm-ingredient'), row => ({
        name: row.querySelector('[name=ingredient]').value.trim(),
        amount: Number(row.querySelector('[name=amount]').value),
        unit: row.querySelector('[name=unit]').value
      }));
      const destination = Number(elements.day.value);
      if (destination !== index) {
        state.nights[index] = state.nights[destination];
        state.nights[destination] = night;
        updateNight(index, false);
      }
      const card = updateNight(destination, false);
      refreshList();
      card.querySelector('summary').focus();
      announce(t('Dinner and shopping list updated.', 'Se actualizaron la cena y la lista de compras.'));
    }
    if (form.matches('.wm-item-form')) {
      if (Number(elements.reserved.value) > Number(elements.stock.value)) {
        elements.reserved.setCustomValidity(t('The amount set aside cannot exceed what you have.', 'La cantidad apartada no puede superar lo que tienes.'));
        elements.reserved.reportValidity();
        return;
      }
      const key = form.closest('[data-grocery]').dataset.grocery;
      const row = shoppingList(state).find(item => item.key === key);
      const item = getItem(row.name, row.unit);
      for (const field of ['stock', 'reserved', 'extra', 'basis']) item[field] = Number(elements[field].value);
      item.price = elements.price.value === '' ? null : Number(elements.price.value);
      item.sale = elements.sale.value;
      refreshList(key);
      (findRow(key)?.querySelector('summary') || root.querySelector('.wm-extra summary')).focus();
      announce(t('Shopping list and subtotal updated.', 'Se actualizaron la lista y el subtotal.'));
    }
    if (form.matches('[data-extra-form]')) {
      const name = elements.ingredient.value.trim();
      const unit = elements.unit.value;
      const item = getItem(name, unit);
      item.extra = round(item.extra + Number(elements.amount.value));
      refreshList(keyFor(name, unit));
      form.reset();
      const details = form.closest('details');
      details.open = false;
      details.querySelector('summary').focus();
      announce(name + ' · ' + t('added to shopping list.', 'se agregó a la lista.'));
    }
  });
}

if (typeof document !== 'undefined') {
  const root = document.querySelector('#weekly-menu');
  if (root) mount(root);
}
