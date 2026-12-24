import {importSummary, reviewRecipeImport} from './list-import.mjs';
import { readDraft, saveDraft, worksheetKey } from './shopping-drafts.mjs';

const fractions = {
  '¼': [1n, 4n], '½': [1n, 2n], '¾': [3n, 4n], '⅐': [1n, 7n], '⅑': [1n, 9n],
  '⅒': [1n, 10n], '⅓': [1n, 3n], '⅔': [2n, 3n], '⅕': [1n, 5n], '⅖': [2n, 5n],
  '⅗': [3n, 5n], '⅘': [4n, 5n], '⅙': [1n, 6n], '⅚': [5n, 6n], '⅛': [1n, 8n],
  '⅜': [3n, 8n], '⅝': [5n, 8n], '⅞': [7n, 8n],
};
const symbols = new Map(Object.entries(fractions).map(([symbol, [n, d]]) => [n + '/' + d, symbol]));

function rational(n, d = 1n) {
  if (d === 0n) return null;
  let a = n < 0n ? -n : n;
  let b = d;
  while (b) [a, b] = [b, a % b];
  return { n: n / a, d: d / a };
}

export function parseQuantity(value) {
  if (typeof value !== 'string' || value.length > 32) return null;
  const s = value.trim().replace(/[⁄／]/g, '/');
  const last = s.slice(-1);
  if (Object.hasOwn(fractions, last)) {
    const whole = s.slice(0, -1).trim();
    if (!/^\d*$/.test(whole)) return null;
    const [n, d] = fractions[last];
    return rational(BigInt(whole || 0) * d + n, d);
  }
  const ratio = s.match(/^(?:(\d+)(?:\s+|\s*-\s*))?(\d+)\s*\/\s*(\d+)$/);
  if (ratio) {
    const [, whole = '0', numerator, denominator] = ratio;
    const d = BigInt(denominator);
    return rational(BigInt(whole) * d + BigInt(numerator), d);
  }
  if (!/^(?:\d+(?:[.,]\d*)?|[.,]\d+)$/.test(s)) return null;
  const [whole, decimal = ''] = s.split(/[.,]/);
  return rational(BigInt(whole + decimal), 10n ** BigInt(decimal.length));
}

export function formatQuantity({ n, d }) {
  const whole = n / d;
  const remainder = n % d;
  if (remainder === 0n) return String(whole);
  const key = remainder + '/' + d;
  const symbol = symbols.get(key);
  if (symbol) return (whole > 0n ? String(whole) : '') + symbol;
  const mixed = (whole > 0n ? whole + ' ' : '') + key;
  // Use a decimal only if it terminates exactly and is easier to read than the fraction.
  let remaining = remainder;
  let digits = '';
  while (remaining && digits.length + String(whole).length + 1 < mixed.length) {
    remaining *= 10n;
    digits += String(remaining / d);
    remaining %= d;
  }
  return remaining ? mixed : whole + '.' + digits;
}

const zero = rational(0n);
const add = (a, b) => rational(a.n * b.d + b.n * a.d, a.d * b.d);
const multiply = (a, b) => rational(a.n * b.n, a.d * b.d);
export function dinnerPreset(original, preset) {
  const count = parseQuantity(original);
  if (!count?.n || !['half', 'double'].includes(preset)) return null;
  const result = formatQuantity(multiply(count, preset === 'half' ? rational(1n, 2n) : rational(2n)));
  return result.length <= 32 ? result : null;
}

const shortage = (need, have) => {
  const difference = need.n * have.d - have.n * need.d;
  return difference > 0n ? rational(difference, need.d * have.d) : zero;
};

export function scaleRecipe(recipe) {
  const errors = new Map();
  const original = parseQuantity(recipe.original);
  const dinner = parseQuantity(recipe.dinner);
  const lunch = recipe.lunch.trim() ? parseQuantity(recipe.lunch) : zero;
  if (!recipe.name.trim()) errors.set('recipeName', 'errorName');
  if (!original?.n) errors.set('original', 'errorPositive');
  if (!dinner) errors.set('dinner', 'errorZero');
  if (!lunch) errors.set('lunch', 'errorZero');
  const total = dinner && lunch ? add(dinner, lunch) : null;
  if (total && total.n === 0n) errors.set('dinner', 'errorTotal');
  const factor = original?.n && total?.n ? rational(total.n * original.d, total.d * original.n) : null;
  if (!recipe.ingredients.length) errors.set('rows', 'errorRows');
  const rows = recipe.ingredients.map((item, i) => {
    if (!item.name.trim()) errors.set(i + '.name', 'errorName');
    if (item.taste) return { taste: true };
    const amount = parseQuantity(item.amount);
    const hasStock = item.have.trim() !== '';
    const have = hasStock ? parseQuantity(item.have) : null;
    if (!amount?.n) errors.set(i + '.amount', 'errorPositive');
    if (hasStock && !have) errors.set(i + '.have', 'errorZero');
    const scaled = amount?.n && factor ? multiply(amount, factor) : null;
    return { amount, have, hasStock, scaled, gap: scaled && have ? shortage(scaled, have) : null };
  });
  return { errors, original, dinner, lunch, total, factor, rows };
}

function validDraft(draft) {
  const strings = (object, names) => object && names.every(name => typeof object[name] === 'string');
  return draft?.version === 1 && strings(draft, ['name', 'original', 'dinner', 'lunch']) &&
    Array.isArray(draft.ingredients) && draft.ingredients.every(item =>
      strings(item, ['name', 'amount', 'unit', 'have']) && typeof item.taste === 'boolean');
}

function fill(message, values) {
  return message.replace(/\{(\w+)\}/g, (_, key) => values[key]);
}

function amountWithUnit(amount, unit) {
  if (!amount) return '—';
  const singular = { eggs: 'egg', tomatoes: 'tomato', huevos: 'huevo', jitomates: 'jitomate', cups: 'cup', tazas: 'taza' };
  let displayUnit = unit;
  if (amount.n > 0n && amount.n <= amount.d && Object.hasOwn(singular, unit)) {
    displayUnit = singular[unit];
    if (amount.n < amount.d && (unit === 'huevos' || unit === 'jitomates')) displayUnit = 'de ' + displayUnit;
  }
  return [formatQuantity(amount), displayUnit].filter(Boolean).join(' ');
}

function element(tag, text, className) {
  const el = document.createElement(tag);
  if (className) el.className = className;
  if (text) el.textContent = text;
  return el;
}

export function enhanceScaler(root) {
  const config = JSON.parse(root.querySelector('[data-scaler-config]').textContent);
  const c = config.copy;
  const locale = root.dataset.locale;
  const storageKey = 'roominthecart:recipe-scaler:v1:' + locale;
  const form = root.querySelector('[data-editor]');
  const fields = Object.fromEntries(['recipeName', 'original', 'dinner', 'lunch'].map(key => [key, form.elements.namedItem(key)]));
  const list = form.querySelector('[data-ingredients]');
  const addButton = form.querySelector('[data-add]');
  const status = root.querySelector('[data-status]');
  const saved = form.querySelector('[data-saved]');
  const printButton = root.querySelector('[data-print]');
  const transferStatus = root.querySelector('[data-transfer-status]');
  const openList = root.querySelector('[data-open-list]');
  const resultHeading = root.querySelector('#rs-result-heading');
  const resultName = root.querySelector('[data-result-name]');
  let lastRowId = 0;
  let recipeKey;
  let ingredientLocale = locale;
  const query = new URL(location.href).searchParams;
  const card = query.get('recipe');
  const soup = card === 'lentil-soup';
  const fromCard = soup || card === 'tomato-eggs';
  const example = soup ? config.soup : config.example;
  const pairedExample = soup ? config.pairedSoup : config.pairedExample;
  const languageKey = soup ? 'roominthecart:recipe-soup-language:v1' : 'roominthecart:recipe-card-language:v1';
  if (soup) {
    root.dataset.soup = '';
    const es = locale === 'es-MX';
    c.confirm = es ? '¿Restablecer la sopa de Elena para cuatro?' : 'Reset Elena’s soup to four servings?';
    c.resetDone = es ? 'La sopa para cuatro está lista.' : 'The soup for four is ready.';
    c.cardYield = example.name;
    root.querySelector('[data-soup-info]').hidden = false;
    root.querySelector('[data-card-note]').textContent = es
      ? 'Volvimos a la sopa para cuatro. Regresa para ver tus cambios.'
      : 'This is the soup for four. Go back to see your changes.';
  }
  // Seed a new card only. Back, reload and translation keep the shopper’s edits.
  const repeatCard = card === 'tomato-eggs' && query.get('repeat') === '1';
  const starter = fromCard ? {
    ...example, lunch: repeatCard ? '2' : '0', recipeKey: 'card:' + card + ':' + locale,
    ingredients: example.ingredients.map(item => ({...item, id: 'card:' + item.id})),
  } : example;
  let stored = fromCard ? history.state?.servingsCard : readDraft(storageKey);
  if (fromCard && query.get('continue') === '1' && !validDraft(stored)) {
    try {
      const transfer = JSON.parse(sessionStorage.getItem(languageKey));
      if (transfer?.destination === location.pathname) {
        stored = transfer.draft;
        sessionStorage.removeItem(languageKey);
      }
    } catch { /* The original recipe remains usable if tab storage is restricted. */ }
    root.querySelector('[data-card-note]').hidden = validDraft(stored);
  }
  const cached = validDraft(stored) ? stored : starter;

  function addRow(item) {
    const row = root.querySelector('[data-row-template]').content.firstElementChild.cloneNode(true);
    lastRowId++;
    for (const input of row.querySelectorAll('input')) {
      if (input.type === 'checkbox') input.checked = item.taste;
      else input.value = item[input.name];
      input.id = 'rs-' + lastRowId + '-' + input.name;
    }
    row.dataset.ingredientId = item.id || crypto.randomUUID();
    row.querySelector('.rs-amount-fields').hidden = item.taste;
    list.append(row);
    return row;
  }

  function setRecipe(recipe) {
    // Existing worksheets use this legacy name-based key. Keep it with the
    // editable draft so subsequent title changes still update that worksheet.
    recipeKey = typeof recipe.recipeKey === 'string' && recipe.recipeKey
      ? recipe.recipeKey : JSON.stringify([locale, recipe.name.trim().normalize('NFC')]);
    ingredientLocale = ['en-US', 'es-MX'].includes(recipe.ingredientLocale) ? recipe.ingredientLocale : locale;
    fields.recipeName.value = recipe.name;
    for (const f of ['original', 'dinner', 'lunch']) fields[f].value = recipe[f];
    list.replaceChildren();
    const ids = new Set();
    for (const item of recipe.ingredients) {
      const id = typeof item.id === 'string' && item.id && !ids.has(item.id) ? item.id : crypto.randomUUID();
      ids.add(id);
      addRow({ ...item, id });
    }
  }

  function collect() {
    const ingredients = Array.from(list.children, row => {
      const f = row.elements;
      return { id: row.dataset.ingredientId, name: f.namedItem('name').value, amount: f.namedItem('amount').value, unit: f.namedItem('unit').value,
        have: f.namedItem('have').value, taste: f.namedItem('taste').checked };
    });
    return { version: 1, recipeKey, ingredientLocale, name: fields.recipeName.value, original: fields.original.value,
      dinner: fields.dinner.value, lunch: fields.lunch.value, ingredients };
  }

  function showField(input, message) {
    const error = input.closest('label').querySelector('[data-error]');
    error.id = input.id + '-error';
    if (message) {
      input.setAttribute('aria-invalid', 'true');
      input.setAttribute('aria-describedby', error.id);
      error.textContent = message;
      error.hidden = false;
    } else {
      input.removeAttribute('aria-invalid');
      input.removeAttribute('aria-describedby');
      error.hidden = true;
    }
  }

  for (const [name, input] of Object.entries(fields)) input.id = 'rs-' + name;
  const start = root.querySelector('[data-rs-start]');
  start.href = '#rs-dinner';
  start.textContent = c.start + ' ↓';

  const ingredientList = new Intl.ListFormat(root.dataset.locale);
  function namedAmount(item, amount) {
    const unit = item.unit.trim();
    const name = item.name.trim();
    const quantity = amountWithUnit(amount, unit);
    return unit.toLowerCase() === name.toLowerCase() ? quantity : name + ' · ' + quantity;
  }

  function outputRow(item, calc, index) {
    const card = element('li');
    card.append(element('h3', item.name.trim() || c.item + ' ' + (index + 1)));
    const values = calc.taste ? [c.taste, '—', c.taste, c.tasteGap] : [
      amountWithUnit(calc.amount, item.unit.trim()), calc.hasStock ? amountWithUnit(calc.have, item.unit.trim()) : c.unknown,
      amountWithUnit(calc.scaled, item.unit.trim()), !calc.scaled ? '—' :
        !calc.hasStock ? c.unknown : calc.gap?.n === 0n ? c.enough : amountWithUnit(calc.gap, item.unit.trim()),
    ];
    const details = element('dl');
    [c.original, c.pantry, c.needed, c.gap].forEach((label, i) => {
      const cell = element('div', '', i >= 2 ? 'rs-key' : '');
      cell.append(element('dt', label), element('dd', values[i]));
      details.append(cell);
    });
    card.append(details);
    return card;
  }

  function refresh({ save = true, validate = false, changed } = {}) {
    const recipe = collect();
    const calc = scaleRecipe(recipe);
    // Compare the visible amounts, since a restored or translated card can have different internal IDs.
    const matchesStarter = ['name', 'original', 'dinner', 'lunch'].every(key => recipe[key] === starter[key])
      && recipe.ingredients.length === starter.ingredients.length
      && recipe.ingredients.every((item, i) => ['name', 'amount', 'unit', 'have', 'taste']
        .every(key => item[key] === starter.ingredients[i][key]));
    form.querySelector('[data-yield-heading]').textContent = matchesStarter
      ? (fromCard ? c.cardYield : c.yieldHeading) : soup && recipe.name === starter.name ? starter.name : c.ownYield;
    const entries = new Map(Object.entries(fields));
    for (const [i, row] of Array.from(list.children).entries()) {
      row.querySelector('[data-number]').textContent = String(i + 1);
      row.querySelector('[data-remove]').setAttribute('aria-label', c.remove + ' ' + (recipe.ingredients[i].name.trim() || c.item + ' ' + (i + 1)));
      for (const field of ['name', 'amount', 'have']) entries.set(i + '.' + field, row.elements.namedItem(field));
    }
    for (const [key, input] of entries) {
      if (validate || input === changed || input.hasAttribute('aria-invalid')) {
        const message = calc.errors.get(key);
        showField(input, message ? c[message] : '');
      }
    }
    resultName.textContent = recipe.name.trim();
    const servings = count => count.n === count.d ? c.oneServing : c.manyServings;
    root.querySelector('[data-original]').textContent = calc.original?.n ? fill(c.originalLine, {
      original: formatQuantity(calc.original) + ' ' + servings(calc.original),
    }) : '';
    root.querySelector('[data-repeat-note]').hidden = !repeatCard || !calc.lunch?.n;
    const servingsSummary = calc.factor ? fill(c.servingLine, {
      dinner: formatQuantity(calc.dinner), lunch: formatQuantity(calc.lunch), total: formatQuantity(calc.total), servings: servings(calc.total),
    }) : c.yieldMissing;
    root.querySelector('[data-factor]').textContent = calc.factor ? fill(c.scaleLine, { factor: formatQuantity(calc.factor) }) : '';
    root.querySelector('[data-yield]').textContent = servingsSummary;
    root.querySelector('[data-total]').textContent = servingsSummary;
    const preview = root.querySelector('[data-first-amount]');
    const index = calc.rows.findIndex(row => row.scaled);
    preview.hidden = index < 0 || calc.errors.size > 0;
    if (!preview.hidden) {
      const item = recipe.ingredients[index];
      const { amount, scaled } = calc.rows[index];
      preview.textContent = fill(c.firstAmount, {
        item: item.name.trim(), amount: amountWithUnit(scaled, item.unit.trim()),
        original: amountWithUnit(amount, item.unit.trim()),
      });
    }
    const stock = [];
    const shortages = [];
    const wholeItems = [];
    for (const [i, row] of calc.rows.entries()) {
      const item = recipe.ingredients[i];
      // An explicit zero is known stock. Blank and to-taste amounts are unmeasured.
      if (row.have) stock.push(namedAmount(item, row.have));
      if (!row.gap?.n) continue;
      shortages.push(namedAmount(item, row.gap));
      // Keep the exact recipe and list amount. For unmistakable piece counts,
      // also explain how many whole pieces would cover a fractional shortage.
      const unit = item.unit.trim();
      if (row.gap.n % row.gap.d && /^(eggs|huevos|tomatoes|jitomates)$/i.test(unit)) {
        const pieces = (row.gap.n + row.gap.d - 1n) / row.gap.d;
        wholeItems.push(namedAmount(item, rational(pieces)));
      }
    }
    const stockSummary = root.querySelector('[data-stock-summary]');
    stockSummary.hidden = calc.errors.size > 0 || stock.length === 0;
    stockSummary.textContent = stockSummary.hidden ? '' : fill(c.stock, { items: ingredientList.format(stock) });
    const unknown = calc.rows.filter(row => !row.taste && !row.hasStock).length;
    const summary = [];
    if (calc.errors.size) summary.push(c.unfinished);
    else {
      if (shortages.length) summary.push(ingredientList.format(shortages));
      else if (!unknown) summary.push(calc.rows.every(row => row.taste) ? c.tasteOnly : c.fullyStocked);
      if (unknown) summary.push(unknown === 1 ? c.oneUnknown : fill(c.manyUnknown, { n: unknown }));
    }
    root.querySelector('[data-shortages]').textContent = summary.join(' ');
    const whole = root.querySelector('[data-whole-items]');
    whole.hidden = calc.errors.size > 0 || !wholeItems.length;
    whole.textContent = whole.hidden ? '' : (locale === 'es-MX' ? 'Si compras por pieza, lleva ' : 'If sold whole, pick up ') +
      ingredientList.format(wholeItems) + (locale === 'es-MX' ? '. La lista conserva la cantidad exacta.' : '. The list keeps the exact amount.');
    const output = root.querySelector('[data-results]');
    output.replaceChildren(...recipe.ingredients.map((item, i) => outputRow(item, calc.rows[i], i)));
    if (!recipe.ingredients.length) output.append(element('li', c.empty));
    if (save && !fromCard) {
      const store = saveDraft(storageKey, recipe);
      saved.textContent = store === 'localStorage' ? c.save : store === 'sessionStorage' ? c.saveSession : c.saveIssue;
    }
    return { calc, entries, recipe };
  }

  function validate() {
    const result = refresh({ validate: true });
    const { calc: { errors }, entries } = result;
    if (!errors.size) return result;
    const first = errors.keys().next().value;
    status.textContent = c[errors.get(first)];
    (entries.get(first) || addButton).focus();
    return false;
  }

  let currentCard;
  function rememberCard() {
    if (!fromCard) return;
    try {
      history.replaceState({...history.state, servingsCard: collect()}, '');
      currentCard = history.state.servingsCard;
      saved.textContent = c.cardSaved;
    } catch {
      saved.textContent = c.saveIssue;
    }
  }

  function switchCardLanguage(event) {
    if (event.defaultPrevented || event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
    const link = event.currentTarget;
    const destination = new URL(link.href);
    destination.searchParams.set('recipe', card);
    if (soup) destination.hash = 'soup-servings';
    if (repeatCard) destination.searchParams.set('repeat', '1');
    destination.searchParams.set('continue', '1');
    link.href = destination.href;
    const draft = collect();
    if (draft.name === example.name) draft.name = pairedExample.name;
    for (const item of draft.ingredients) {
      const index = example.ingredients.findIndex(original => item.id === 'card:' + original.id);
      if (index < 0) continue;
      for (const key of ['name', 'unit']) {
        if (item[key] === example.ingredients[index][key]) item[key] = pairedExample.ingredients[index][key];
      }
    }
    try {
      sessionStorage.setItem(languageKey, JSON.stringify({ destination: destination.pathname, draft }));
    } catch { /* The translated page explains how to return to the edited recipe. */ }
    rememberCard();
  }

  setRecipe(cached);
  if (fromCard) {
    rememberCard();
    const languageLink = document.querySelector('.switch-lang');
    if (languageLink) languageLink.addEventListener('click', switchCardLanguage);
    // On Back, WebKit may already expose the destination entry during pagehide.
    // Saving into it would erase the choice on the recipe page.
    function saveBeforeLeaving() {
      if (currentCard && history.state?.servingsCard === currentCard) rememberCard();
    }
    window.addEventListener('pagehide', saveBeforeLeaving);
    document.addEventListener('visibilitychange', () => { if (document.hidden) saveBeforeLeaving(); });
    form.addEventListener('change', rememberCard);
  }
  refresh({ save: false });
  function clearTransfer() {
    transferStatus.textContent = '';
    openList.hidden = true;
  }
  if (soup) form.querySelector('[data-six]').addEventListener('click', () => {
    clearTransfer();
    fields.dinner.value = '6';
    refresh({changed:fields.dinner});
    rememberCard();
  });
  for (const button of form.querySelectorAll('[data-dinner-preset]')) {
    button.addEventListener('click', event => {
      const dinner = dinnerPreset(fields.original.value, button.dataset.dinnerPreset);
      if (dinner === null) {
        const message = parseQuantity(fields.original.value)?.n ? c.tooLarge : c.errorPositive;
        showField(fields.original, message);
        fields.original.focus();
        return;
      }
      clearTransfer();
      fields.dinner.value = dinner;
      refresh({ changed: fields.original });
      rememberCard();
      // Show the changed total and the food still missing together, even
      // if the preset was tapped near the lower edge of a phone.
      const need = root.querySelector('[data-shortages]');
      const gap = need.getBoundingClientRect();
      const viewport = document.documentElement;
      if (event.detail === 0) {
        // Keep the active keyboard control in view. The live summary will
        // announce the new amounts when they cannot fit below the button.
        const style = getComputedStyle(viewport);
        const room = viewport.clientHeight - (parseFloat(style.scrollPaddingTop) || 0)
          - (parseFloat(style.scrollPaddingBottom) || 0);
        if (gap.bottom - button.getBoundingClientRect().top > room) return;
      }
      if (gap.height < viewport.clientHeight / 2)
        need.scrollIntoView({block:'nearest', behavior:'instant'});
    });
  }
  form.addEventListener('input', event => {
    clearTransfer();
    if (event.target.name === 'taste') {
      event.target.closest('fieldset').querySelector('.rs-amount-fields').hidden = event.target.checked;
    }
    refresh();
  });
  const validatingAction = 'button[type="submit"], [data-transfer], [data-print]';
  root.addEventListener('mousedown', event => {
    // Validate on click. Blurring an input during the press can insert an error
    // or dismiss the mobile keyboard and move the button before pointer release.
    if (event.button === 0 && document.activeElement?.matches('.rs-field input') && event.target.closest(validatingAction)) {
      event.preventDefault();
    }
  });
  form.addEventListener('focusout', event => {
    if (event.relatedTarget?.matches(validatingAction)) return;
    if (event.target.matches('input:not([type=checkbox])')) refresh({ changed: event.target, save: false });
  });
  form.addEventListener('submit', event => {
    event.preventDefault();
    if (validate()) {
      status.textContent = c.updated;
      resultHeading.focus({preventScroll:true});
      resultHeading.scrollIntoView({block:'start',behavior:'instant'});
    }
  });
  addButton.addEventListener('click', () => {
    clearTransfer();
    const row = addRow({ name: '', amount: '', unit: '', have: '', taste: false });
    refresh();
    row.elements.namedItem('name').focus();
    status.textContent = c.added;
  });
  list.addEventListener('click', event => {
    const remove = event.target.closest('[data-remove]');
    if (!remove) return;
    clearTransfer();
    const row = remove.closest('fieldset');
    const next = row.nextElementSibling || row.previousElementSibling;
    row.remove();
    refresh();
    (next?.querySelector('[data-remove]') || addButton).focus();
    status.textContent = c.removed;
  });
  form.querySelector('[data-reset]').addEventListener('click', event => {
    if (!window.confirm(c.confirm)) return;
    clearTransfer();
    const resetKey = fromCard || fields.recipeName.value.trim() === starter.name ? recipeKey : crypto.randomUUID();
    setRecipe({...starter, recipeKey: resetKey, ingredientLocale});
    refresh({ validate: true });
    rememberCard();
    // Keep the reset button in place without opening the mobile keyboard.
    event.currentTarget.focus({preventScroll: true});
    status.textContent = c.resetDone;
  });
  root.querySelector('[data-transfer]').addEventListener('click', async event => {
    const result = validate();
    openList.hidden = true;
    if (!result) { transferStatus.textContent = c.transferInvalid; return; }
    const button = event.currentTarget;
    button.focus({preventScroll: true});
    const showOutcome = message => {
      transferStatus.textContent = message;
      // A pending import can yield to another tab or a review dialog. Don't
      // move a shopper who has already continued elsewhere.
      if (document.activeElement === button) {
        transferStatus.parentElement.scrollIntoView({block:'nearest', behavior:'instant'});
        // With large text the receipt and its sender may not fit together.
        // Continue at the receipt so the next Tab still reaches the list.
        const viewport = document.documentElement;
        const padding = getComputedStyle(viewport);
        const top = parseFloat(padding.scrollPaddingTop) || 0;
        const bottom = viewport.clientHeight - (parseFloat(padding.scrollPaddingBottom) || 0);
        const sender = button.getBoundingClientRect();
        const message = transferStatus.getBoundingClientRect();
        if (sender.top < top - 1 || sender.bottom > bottom + 1 ||
            message.top < top - 1 || message.top >= bottom) {
          transferStatus.focus({preventScroll:true});
          transferStatus.scrollIntoView({block:'start', behavior:'instant'});
        }
      }
    };
    const { calc, recipe } = result;
    const lines = [];
    const names = [], seasonings = [];
    let unknown = 0;
    for (const [i, row] of calc.rows.entries()) {
      if (row.taste) { seasonings.push(recipe.ingredients[i].name.trim()); continue; }
      if (!row.hasStock) { unknown++; continue; }
      if (!row.gap?.n) continue;
      const ingredient = recipe.ingredients[i];
      if (ingredient.name.trim().toLowerCase() === ingredient.unit.trim().toLowerCase()) {
        names.push(namedAmount(ingredient, row.gap));
      }
      lines.push({ id: ingredientLocale + ':' + ingredient.id, name: ingredient.name.trim(), quantity: amountWithUnit(row.gap, ingredient.unit.trim()) });
    }
    const parts = [];
    const saved = await reviewRecipeImport(lines, {...recipe, locale: ingredientLocale}, button);
    if (saved === 'cancelled') return;
    if (!saved) {
      showOutcome(c.transferFail);
      return;
    }
    // A new pantry count can remove the final shortage. Only describe this
    // transfer's receipt, never a previous one left by an unchanged worksheet.
    const receipt = saved === 'unchanged' ? null : readDraft(worksheetKey('list'))?.importReceipt;
    const ours = receipt?.source === recipe.recipeKey;
    if (lines.length) {
      // Name the actual groceries for a small, wholly new addition. A merge,
      // change or skipped item needs the actual outcome from the receipt.
      if (ours && receipt.added === lines.length && !receipt.updated && !receipt.removed &&
          !receipt.kept?.length && names.length === lines.length && names.length <= 2 &&
          names.join('').length <= 75) {
        parts.push(fill(c.addedGroceries, {items:ingredientList.format(names)}));
      } else if (ours) {
        if (!receipt.kept?.length || receipt.added || receipt.updated || receipt.removed) {
          parts.push(importSummary(receipt) + '.');
        }
        if (receipt.kept?.length) {
          const kept = receipt.kept.map(entry => {
            const item = lines.find(line => line.name + ' · ' + line.quantity === entry);
            if (!item) return null;
            const original = starter.ingredients.find(row => ingredientLocale + ':' + row.id === item.id);
            return original?.name === item.name ? item.name.toLocaleLowerCase(ingredientLocale) : item.name;
          });
          parts.push(kept.length <= 3 && kept.every(Boolean) && kept.join('').length <= 75
            ? fill(c.skippedItems, {items:ingredientList.format(kept)}) : c.reviewKept);
        }
      } else {
        parts.push(c.listReady);
      }
      openList.hidden = false;
    } else {
      parts.push(seasonings.length === calc.rows.length ? c.tasteOnly : unknown ? c.noKnown : c.fullyStocked);
      if (ours) {
        parts.push(importSummary(receipt) + '.');
        openList.hidden = false;
      }
    }
    if (ours && (receipt.removed || (!lines.length && receipt.updated))) parts.push(c.undoList);
    if (unknown) parts.push(unknown === 1 ? c.oneUnknown : fill(c.manyUnknown, {n: unknown}));
    if (seasonings.length && seasonings.length < calc.rows.length) {
      if (seasonings.length === 1 && /^or[ée]gano$/i.test(seasonings[0])) parts.push(c.checkOregano);
      else parts.push(seasonings.length === 1 ? c.oneSeasoning : fill(c.manySeasonings, {n:seasonings.length}));
    }
    showOutcome(parts.join(' '));
  });
  printButton.addEventListener('click', () => { if (validate()) window.print(); });
  root.dataset.ready = '';
  form.inert = false;
  root.querySelector('[data-result-actions]').inert = false;
}

if (typeof document !== 'undefined') {
  const root = document.querySelector('[data-recipe-scaler]');
  if (root) enhanceScaler(root);
}
