import {needsBeanChoice, preparationKind} from './bean-preparation.mjs';
import {quantityBasis} from './worksheet-quantity.mjs';
import {weeks} from './weekly-menu-food.js';
import {readDraft, validSheet, worksheetKey} from './shopping-drafts.mjs';

const aliases = {
  'en-US': {
    eggs: ['egg', 'eggs'], freshTomato: ['tomato', 'tomatoes', 'fresh tomato', 'fresh tomatoes'],
    tortilla: ['tortilla', 'tortillas', 'flour tortilla'], beans: ['black beans', 'canned black beans'],
    cheddar: ['cheddar cheese'], corn: ['frozen corn kernels'], potato: ['russet potato'],
  },
  'es-MX': {
    huevo: ['huevos'], nopales: ['nopal', 'nopales', 'nopales limpios'],
    tortilla: ['tortillas', 'tortilla de maíz'], jitomate: ['jitomates'],
    frijol: ['frijoles cocidos', 'frijoles negros cocidos'], calabacita: ['calabacitas'],
    cebolla: ['cebollas'], zanahoria: ['zanahorias'],
  },
};
const normalize = text => text.trim().toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g,'').replace(/\s+/g,' ');
const unitWords = {
  each: ['each','pieces','piece','pzas','pza','pieza','piezas'],
  can: ['can','cans','lata','latas'], oz: ['oz','ounce','ounces'],
  g: ['g','gr','gramos','gramo','grams'], lb:['lb','lbs','pound','pounds'],
};

function measured(text, unit, names, isReservation, confirmedUnit) {
  let value = normalize(text).replace(/^medio kilo(?=\s|$)/, '0.5 kilo')
    .replace(/^(?:½|1\/2)(?=\s|$)/, '0.5')
    .replace(/^(?:¼|1\/4)(?=\s|$)/, '0.25')
    .replace(/^(?:¾|3\/4)(?=\s|$)/, '0.75');
  if (isReservation) {
    if (/^(none|nothing|ninguno|nada)$/.test(value)) return 0;
    value = value.replace(/\s+(?:for (?:lunch|dinner|tomorrow)|para (?:el almuerzo|la comida|la cena|el lonche|manana))$/, '');
  }
  const match = /^(\d+(?:[.]\d+)?)\s*(.*)$/.exec(value);
  if (!match) return null;
  const n = Number(match[1]);
  const suffix = match[2];
  if (!Number.isFinite(n) || n > 1e6) return null;
  if ((!suffix && (unit === 'each' || n === 0 || confirmedUnit)) || unitWords[unit]?.includes(suffix) || (unit === 'each' && names.includes(suffix))) return n;
  if (unit === 'g' && ['kg','kilo','kilos'].includes(suffix) && n <= 1000) return n * 1000;
  return null;
}

// Check inventory even for foods outside the small menu. Compare only quantities
// with the same meaning. An unlabelled number is never a guess about weight.
function inventoryBasis(text) {
  const value = text.trim().replace(/\s+(?:for (?:lunch|dinner|tomorrow)|para (?:el almuerzo|la comida|la cena|el lonche|ma[ñn]ana))$/i, '');
  const zero = /^0+(?:\.0+)?(?=\s|$)/.test(value);
  const basis = quantityBasis(zero ? value.replace(/^0+(?:\.0+)?/, '1') : value);
  if (!basis) return null;
  const unit = basis.unit === 'kg' ? 'g' : basis.unit === 'l' ? 'ml' : basis.unit;
  const total = zero ? 0n : BigInt(Math.round(basis.total * 1e6)) * (unit === basis.unit ? 1n : 1000n);
  return {total, unit, packKey: basis.packKey};
}

export function exceedsCount(amount, held) {
  if (!held.trim()) return false;
  const count = inventoryBasis(amount);
  const aside = inventoryBasis(held);
  return !!(count && aside && count.unit === aside.unit && count.packKey === aside.packKey && aside.total > count.total);
}

export function matchPantryRows(locale, rows) {
  const available = new Map();
  const reservedCounts = new Map();
  const skipped = [];
  const allocations = new Map();
  const foods = weeks[locale].groceries.map(([id, name, unit]) =>
    ({id, unit, names:[name, ...(aliases[locale][id] || [])].map(normalize)}));
  for (const row of rows) {
    if (!row.edited && row.id.startsWith('example-')) continue;
    const [label, amount, , held] = row.values;
    if (!label.trim()) continue;
    if (exceedsCount(amount, held)) {
      skipped.push({label, reason:'excess', id:row.id});
      continue;
    }
    let food;
    const kind = preparationKind(label);
    if (kind === 'tortilla' || kind === 'rice') {
      const es = locale === 'es-MX';
      const expected = kind === 'tortilla' ? (es ? 'corn' : 'flour') : (es ? 'rawRice' : 'longGrain');
      if (row.foodForm !== expected) {
        skipped.push({label, id:row.id, reason:row.foodForm ? kind : 'confirm'});
        continue;
      }
      food = foods.find(item => item.id === (es && kind === 'rice' ? 'arroz' : kind));
    } else if (needsBeanChoice(label)) {
      const es = locale === 'es-MX';
      if (row.beanForm !== (es ? 'cooked' : 'canned')) {
        skipped.push({label, id:row.id, reason: row.beanForm ? 'preparation' : 'confirm'});
        continue;
      }
      food = foods.find(item => item.id === (es ? 'frijol' : 'beans'));
    } else {
      food = foods.find(item => item.names.includes(normalize(label)));
    }
    // Only a deliberately selected preparation supplies an implicit unit.
    // A typed unit must still match, and a bare amount on any other row stays ambiguous.
    const confirmedUnit = kind === 'beans' || kind === 'rice';
    const left = food && measured(amount, food.unit, food.names, false, confirmedUnit);
    const reserved = !held.trim() ? 0 : food && measured(held, food.unit, food.names, true, confirmedUnit);
    if (!food || left == null || reserved == null || reserved > left) {
      const excess = left != null && reserved != null && reserved > left;
      skipped.push(excess ? {label, reason:'excess', id:row.id} : {label, reason: food ? 'amount' : 'food'});
      continue;
    }
    if (reserved > 0) allocations.set(row.id, {unit: food.unit, counted: left, reserved});
    available.set(food.id, (available.get(food.id) || 0) + left - reserved);
    reservedCounts.set(food.id, (reservedCounts.get(food.id) || 0) + reserved);
  }
  return {allocations, reserved: Object.fromEntries(reservedCounts), foods:[...available].map(([id,n]) => [id, Math.round(n * 1e6) / 1e6]), skipped};
}

// A plain "tortillas" row is a question, never a match. A single
// unambiguous whole count can be offered without changing the inventory.
export function dinnerTortillas(locale, rows) {
  const candidates = rows.filter(row => (row.edited || !row.id.startsWith('example-')) &&
    /\btortillas?\b/i.test(row.values[0]));
  if (candidates.length !== 1) return null;
  const [row] = candidates;
  if (row.foodForm || preparationKind(row.values[0]) !== 'tortilla') return null;
  const foodForm = locale === 'es-MX' ? 'corn' : 'flour';
  const checked = matchPantryRows(locale, [{...row, foodForm}]);
  const available = checked.foods[0]?.[1];
  const held = checked.reserved.tortilla || 0;
  if (!Number.isInteger(available) || available <= 0 || !Number.isInteger(held)) return null;
  return {id:row.id, available, held};
}

export function savedPantry(locale) {
  const draft = readDraft(worksheetKey('pantry'));
  const rows = validSheet(draft, 'pantry') ? draft.rows : [];
  return {...matchPantryRows(locale, rows), tortillaChoice:dinnerTortillas(locale, rows)};
}

export function pantrySummary(locale, pantry) {
  const es = locale === 'es-MX';
  const lines = pantry.foods.map(([id, n]) => {
    const [,name,unit] = weeks[locale].groceries.find(food => food[0] === id);
    const displayUnit = unit === 'each' ? (es ? 'pzas' : '') : unit === 'can' && n !== 1 ? 'cans' : unit;
    return name + ' · ' + [n.toLocaleString(locale), displayUnit].filter(Boolean).join(' ');
  });
  const parts = [];
  if (lines.length) parts.push((es ? 'Disponible para la cena: ' : 'Available for dinner: ') + lines.join(', ') + '.');
  for (const [reason, message] of [
    ['food', es ? 'Aún no hay recetas aquí con' : 'This finder has no recipes for'],
    ['confirm', es ? 'Antes de buscar una cena, elige la preparación de' : 'Before finding dinner, choose the preparation for'],
    ['preparation', es ? 'Estas cenas usan el peso cocido y escurrido. Dejamos fuera' : 'These dinners count cooked beans in 15 oz cans. Left out'],
    ['tortilla', es ? 'Estas cenas usan tortillas de maíz. Dejamos fuera' : 'These dinners use flour tortillas. Left out'],
    ['rice', es ? 'Este menú usa arroz crudo en gramos. Dejamos fuera' : 'This menu uses dry long-grain rice in ounces. Left out'],
    ['excess', es ? 'Apartaste más de lo que tienes. Revisa' : 'You set aside more than you have. Check'],
    ['amount', es ? 'Revisa la cantidad y la unidad, incluso lo apartado, para' : 'Check the amount and unit, including any set aside, for'],
  ]) {
    const labels = pantry.skipped.filter(row => row.reason === reason).map(row => row.label);
    if (labels.length) parts.push(message + ' ' + labels.join(', ') + '.');
  }
  if (!parts.length) parts.push(es ? 'Anota lo que tienes en una fila. Solo usamos las filas que cambias.' : 'Count a food in one row. Only rows you change are used.');
  return parts.join(' ');
}

export function dateHelp(locale, inWorksheet = false) {
  const es = locale === 'es-MX';
  const guide = es ? '/es/iphone/inventario-de-alimentos/' : '/iphone/food-inventory/';
  const worksheet = inWorksheet ? '' : es ? '/es/inventario-de-despensa/' : '/pantry-inventory/';
  const heading = inWorksheet ? 'h4' : 'h3';
  return `<${heading}>${es ? '¿Qué uso primero?' : 'What should I use first?'}</${heading}>
    <p>${es ? 'Las cantidades que contaste no indican qué alimento usar primero. Revisa la fecha impresa y las instrucciones de conservación de cada envase.' : 'The amounts you counted don’t tell us which food to use first. Check each package for its printed date and storage instructions.'}</p>
    <p>${es ? 'El último recuento te dice cuándo revisaste la cantidad. En el iPhone puedes elegir un recordatorio aparte para volver a revisar el alimento.' : 'The last count tells you when you checked the quantity. On iPhone you can choose a separate reminder to check the food again.'}</p>
    <a class="text-link" href="${guide}#package-date">${es ? 'Cómo revisar la fecha del envase en el iPhone' : 'Check a package date on iPhone'} →</a>
    <p>${es ? 'Las cenas de ejemplo del navegador solo incluyen algunos ingredientes.' : 'These browser dinner examples cover a small set of ingredients.'} <a href="${worksheet}#worksheet">${es ? 'Cambiar mis ingredientes' : 'Change my ingredients'}</a></p>`;
}

if (typeof document !== 'undefined') {
  const worksheet = document.querySelector('#worksheet[data-kind="pantry"]');
  const output = document.querySelector('[data-pantry-for-dinner]');
  if (worksheet && output) {
    const locale = document.documentElement.lang;
    const link = document.querySelector('.fg-pantry-dinner');
    const label = link.querySelector('[data-pantry-dinner-label]');
    const pantryLink = link.getAttribute('href');
    const originalLabel = label.textContent;
    const jump = document.querySelector('[data-prep-jump]');
    let pending;
    jump.addEventListener('click', () => {
      if (!pending?.isConnected) return;
      const field = pending.querySelector('[data-preparation] select');
      if (!field) return;
      if (pending.hidden) {
        const place = worksheet.querySelector('#pantry-place');
        place.value = '';
        place.dispatchEvent(new Event('change', {bubbles:true}));
      }
      field.focus({preventScroll:true});
      // On desktop the dinner summary sits beside the fields. Keep its
      // heading with the choice whenever both fit below the navigation.
      const heading = output.closest('.fg-pantry-result').querySelector('h3');
      const box = field.getBoundingClientRect(), side = heading.getBoundingClientRect();
      const root = document.documentElement, style = getComputedStyle(root);
      const space = root.clientHeight - (parseFloat(style.scrollPaddingTop) || 0)
        - (parseFloat(style.scrollPaddingBottom) || 0);
      if (side.left >= box.right && side.top < box.top && box.bottom - side.top + 32 < space) {
        heading.scrollIntoView({block:'start', behavior:'instant'});
      } else field.scrollIntoView({block:'center', behavior:'instant'});
    });
    const datePanel = document.querySelector('[data-pantry-date-help]');
    datePanel.innerHTML = dateHelp(locale, true);
    const es = locale === 'es-MX';
    const update = () => {
      const tableRows = [...worksheet.querySelectorAll(':scope > table > tbody > tr')];
      const rows = tableRows.map(row => ({
        id: row.dataset.id || 'example-', edited: row.dataset.edited === 'true',
        beanForm: row.querySelector('[data-bean-choice] select')?.value,
        foodForm: row.querySelector('[data-preparation]:not([data-bean-choice]) select')?.value,
        values: [...row.querySelectorAll('input[type=text]')].map(input => input.value),
      }));
      const pantry = matchPantryRows(locale, rows);
      for (const [index, row] of tableRows.entries()) {
        const panel = row.querySelector('[data-row-dinner]');
        const warning = row.querySelector('[data-reservation-warning]');
        const reservedField = row.querySelectorAll('input[type=text]')[3];
        const excess = pantry.skipped.some(skip => skip.reason === 'excess' && skip.id === row.dataset.id);
        if (excess) {
          warning.id = 'held-count-' + index;
          warning.hidden = false;
          warning.textContent = es
            ? 'Apartaste más de lo que tienes. Corrige el total o la cantidad apartada.'
            : 'You set aside more than you have. Check the total or lower the amount set aside.';
          reservedField.setAttribute('aria-invalid', 'true');
          reservedField.setAttribute('aria-describedby', warning.id);
        } else if (!warning.hidden) {
          warning.hidden = true;
          warning.textContent = '';
          reservedField.removeAttribute('aria-invalid');
          reservedField.removeAttribute('aria-describedby');
        }
        const allocation = pantry.allocations.get(row.dataset.id);
        panel.hidden = !allocation;
        if (!allocation) continue;
        const {unit, counted, reserved} = allocation;
        const format = n => n.toLocaleString(locale, {maximumFractionDigits: 6}) +
          (unit === 'each' ? '' : ' ' + (unit === 'can' && n !== 1 ? 'cans' : unit));
        const remaining = format(Math.round((counted - reserved) * 1e6) / 1e6);
        const lunch = /(?:for lunch|para el (?:almuerzo|lonche))$/i.test(rows[index].values[3].trim());
        panel.querySelector('span').textContent = es
          ? format(counted) + ' en total − ' + format(reserved) + (lunch ? ' para el almuerzo' : ' aparte') + ' = ' + remaining + ' para la cena.'
          : format(counted) + ' counted − ' + format(reserved) + (lunch ? ' set aside for lunch' : ' set aside') + ' = ' + remaining + ' for dinner.';
        panel.querySelector('a').hidden = reserved === counted;
      }
      output.textContent = pantrySummary(locale, pantry);
      // The dinner summary uses all locations. A filtered-out row must still be reachable.
      const match = pantry.skipped.find(item => item.reason === 'confirm');
      pending = match && tableRows.find(row => row.dataset.id === match.id);
      jump.hidden = !pending;
      if (pending) jump.textContent = (es ? 'Elegir el tipo de ' : 'Choose the type of ') + match.label;
      const foodAvailable = pantry.foods.some(([, quantity]) => quantity > 0);
      worksheet.querySelector('[data-counted-dinner]').hidden = !foodAvailable;
      const needsAmounts = pantry.skipped.some(row => row.reason === 'amount' || row.reason === 'excess');
      const unsupported = !foodAvailable && !needsAmounts && pantry.skipped.some(row => ['food', 'confirm', 'preparation', 'rice', 'tortilla'].includes(row.reason));
      datePanel.hidden = !pantry.skipped.some(row => row.reason === 'food');
      link.href = unsupported ? link.dataset.weekMenu : pantryLink;
      if (unsupported) {
        label.textContent = es ? 'Ver las cenas de la semana' : 'Browse this week’s dinners';
      } else if (!foodAvailable && (needsAmounts || pantry.foods.length)) {
        label.textContent = es ? 'Revisar las cantidades para la cena' : 'Review dinner quantities';
      } else if (foodAvailable) {
        label.textContent = es ? 'Buscar una cena con los alimentos que conté' : 'Find dinner with the foods I counted';
      } else {
        label.textContent = originalLabel;
      }
    };
    new MutationObserver(update).observe(worksheet.querySelector('tbody'), {childList:true});
    worksheet.addEventListener('input', update);
    update();
  }
}
