import { clearDraft, readDraft, saveDraft, tripKey, validSheet, worksheetKey } from './shopping-drafts.mjs';

// Quantities have six decimal places. Round each purchased line to the nearest cent.
const quantityScale = 1_000_000n;
function scaled(input, places) {
  const text = String(input ?? '').trim();
  if (text.length > 24 || !/^(?:\d+(?:\.\d*)?|\.\d+)$/.test(text)) return null;
  const [integer, fraction = ''] = text.split('.');
  if (fraction.length > places) return null;
  return BigInt(integer + fraction.padEnd(places, '0'));
}

export function estimateTrip(rows, limit) {
  const lines = rows.map(({ qty, price }) => {
    const quantity = scaled(qty, 6);
    const unitPrice = scaled(price, 2);
    const validQuantity = quantity !== null && quantity > 0n;
    return {
      unitPrice,
      validQuantity,
      invalidPrice: String(price ?? '').trim() !== '' && unitPrice === null,
      cents: validQuantity && unitPrice !== null ? (unitPrice * quantity + quantityScale / 2n) / quantityScale : null,
    };
  });
  const subtotal = lines.reduce((sum, { cents }) => sum + (cents ?? 0n), 0n);
  const cap = scaled(limit, 2);
  return { lines, subtotal, cap, balance: cap === null ? null : cap - subtotal };
}

function money(cents, currency, locale) {
  const digits = new Intl.NumberFormat(locale).format(cents / 100n);
  return currency + '\u00a0' + digits + '.' + String(cents % 100n).padStart(2, '0');
}

function markError(input, message) {
  const error = document.getElementById(input.getAttribute('aria-describedby').split(' ')[0]);
  if (message) input.setAttribute('aria-invalid', 'true');
  else input.removeAttribute('aria-invalid');
  setText(error, message);
}

function validTrip(draft) {
  return ['USD', 'MXN'].includes(draft?.currency) && draft.limits &&
    Array.isArray(draft.rows) && new Set(draft.rows.map(r => r?.id)).size === draft.rows.length &&
    draft.rows.every(r => typeof r?.id === 'string' && typeof r.name === 'string' &&
      typeof r.qty === 'string' && r.prices && ['USD', 'MXN'].every(code =>
        r.prices[code] === undefined || typeof r.prices[code] === 'string')) &&
    ['USD', 'MXN'].every(code => draft.limits[code] === undefined || typeof draft.limits[code] === 'string');
}

// Match only an entire amount and an explicit unit. Pack counts and weights are never inferred.
const priceUnits = {
  can: ['can', 'cans', 'lata', 'latas'], bag: ['bag', 'bags', 'bolsa', 'bolsas'],
  box: ['box', 'boxes', 'caja', 'cajas'], pack: ['pack', 'packs', 'paquete', 'paquetes'],
  tub: ['tub', 'tubs', 'bote', 'botes'], piece: ['piece', 'pieces', 'pieza', 'piezas'],
  kg: ['kg', 'kilo', 'kilos', 'kilogram', 'kilograms', 'kilogramo', 'kilogramos'],
  l: ['l', 'liter', 'liters', 'litre', 'litres', 'litro', 'litros'],
  g: ['g', 'gram', 'grams', 'gramo', 'gramos'],
  ml: ['ml', 'milliliter', 'milliliters', 'mililitro', 'mililitros'],
};
const fractions = {'¼': '.25', '½': '.5', '¾': '.75', '1/4': '.25', '1/2': '.5', '3/4': '.75'};

export function worksheetPriceBasis(source) {
  if (typeof source !== 'string') return null;
  const match = /^(.*?)\s+([a-z]+)$/i.exec(source.trim());
  if (!match) return null;
  const unit = Object.keys(priceUnits).find(key => priceUnits[key].includes(match[2].toLowerCase()));
  if (!unit) return null;
  let qty = match[1];
  const fraction = /^(?:(\d+)\s*)?([¼½¾])$|^(?:(\d+)\s+)?(1\/4|1\/2|3\/4)$/.exec(qty);
  if (fraction) qty = (fraction[1] || fraction[3] || '0') + fractions[fraction[2] || fraction[4]];
  return scaled(qty, 6) > 0n ? {unit, qty} : null;
}

// Keep manual rows and reuse the shopper's confirmed quantity and prices on repeat imports.
export function mergeWorksheet(previous, worksheetRows) {
  const prior = new Map(previous.map(row => [row.id, row]));
  const transferred = worksheetRows.filter(row => !row.checked && row.values[0].trim()).map(row => {
    const id = 'sheet:' + row.id;
    const name = row.values[0].trim();
    const originalQty = row.values[1].trim();
    const parsed = scaled(originalQty, 6);
    const qty = parsed !== null && parsed > 0n ? originalQty : '';
    const old = prior.get(id);
    if (old?.sourceName === name && old.sourceQty === originalQty) return old;
    const sameUnit = old?.sourceName === name && qty && scaled(old.sourceQty, 6) !== null;
    const entry = {id, name, qty, prices: sameUnit ? old.prices : {}, sourceName: name, sourceQty: originalQty};
    if (old?.sourceName === name && old.priceBasis) {
      const basis = worksheetPriceBasis(originalQty);
      if (basis?.unit === old.priceBasis) {
        entry.priceBasis = basis.unit;
        entry.qty = basis.qty;
        entry.prices = old.prices;
      }
    }
    if (old?.fieldNumber) entry.fieldNumber = old.fieldNumber;
    return entry;
  });
  return [...transferred, ...previous.filter(row => !row.id.startsWith('sheet:') && !row.example)];
}

function setText(element, text) {
  if (element.textContent !== text) element.textContent = text;
}

export function enhanceEstimate(section) {
  const c = JSON.parse(section.querySelector('[data-trip-copy]').textContent);
  const form = section.querySelector('form');
  const list = form.querySelector('[data-trip-rows]');
  const limit = section.querySelector('#trip-limit');
  const currency = section.querySelector('#trip-currency');
  const getRows = () => [...list.querySelectorAll('[data-trip-row]')];
  const note = section.querySelector('[data-entry-note]');
  const printed = section.querySelector('[data-trip-static]');
  const add = form.querySelector('[data-add]');
  const format = (cents) => money(cents, currency.value, section.dataset.locale);
  const status = section.querySelector('[data-trip-status]');
  const missingNote = section.querySelector('[data-missing]');
  const firstUnresolved = section.querySelector('[data-first-unresolved]');
  const storageNote = section.querySelector('[data-storage-note]');
  const defaultCode = currency.value;
  const initial = {
    currency: defaultCode, limits: {[defaultCode]: limit.value},
    rows: getRows().map((row, index) => ({
      id: 'sample-' + index, example: true, name: row.querySelector('[data-item]').value,
      qty: row.querySelector('[data-qty]').value, prices: {[defaultCode]: row.querySelector('[data-price]').value},
    })),
  };
  let draft;
  let lastId = 0;
  let announcement;
  function restore() {
    const saved = readDraft(tripKey);
    const valid = validTrip(saved);
    draft = valid ? saved : structuredClone(initial);
    for (const row of draft.rows) {
      if (row.example !== undefined || !/^sample-\d+$/.test(row.id)) continue;
      // Earlier drafts had no example marker. Keep any customized sample row,
      // including a price entered in the shopper's other currency.
      const prices = Object.entries(row.prices);
      if (prices.length !== 1) continue;
      const [[code, price]] = prices;
      const sample = c.exampleRows[code]?.[Number(row.id.slice(7))];
      row.example = !!sample && row.name === sample[0] && row.qty === sample[1] && price === sample[2];
    }
    return valid;
  }
  function persist() {
    const store = saveDraft(tripKey, draft);
    setText(storageNote, store === 'localStorage' ? c.storage : store === 'sessionStorage' ? c.temporary : c.unsaved);
  }
  function appendRow(entry) {
    const row = section.querySelector('[data-row-template]').content.firstElementChild.cloneNode(true);
    entry.fieldNumber ??= ++lastId;
    const nextId = String(entry.fieldNumber);
    row.dataset.rowId = entry.id;
    for (const node of row.querySelectorAll('[id], [for], [aria-describedby]')) {
      for (const attr of ['id', 'for', 'aria-describedby']) {
        if (node.hasAttribute(attr)) node.setAttribute(attr, node.getAttribute(attr).replaceAll('-new-', '-' + nextId + '-'));
      }
    }
    row.querySelector('[data-item]').value = entry.name;
    row.querySelector('[data-qty]').value = entry.qty;
    row.querySelector('[data-price]').value = entry.prices[draft.currency] ?? '';
    row.querySelector('[data-code]').textContent = draft.currency;
    showPriceBasis(row, entry);
    list.append(row);
    return row;
  }
  function showPriceBasis(row, entry) {
    const controls = row.querySelector('[data-source-controls]');
    controls.hidden = entry.sourceQty === undefined || scaled(entry.sourceQty, 6) > 0n;
    if (controls.hidden) return;
    const basis = worksheetPriceBasis(entry.sourceQty);
    const confirmed = basis && entry.priceBasis === basis.unit;
    const unit = basis ? c.units[basis.unit] : '';
    const original = c.sourceQty + ' · ' + (entry.sourceQty || c.emptyQty);
    const help = basis ? c.quantityReview : c.unknownUnit;
    setText(row.querySelector('[data-source-qty]'), confirmed ? original : original + '. ' + help);
    setText(row.querySelector('[data-price-label]'), confirmed ? c.unitPrice.replace('{unit}', unit) : c.price);
    const button = row.querySelector('[data-price-basis]');
    button.hidden = !basis;
    if (basis) setText(button, confirmed ? c.otherUnit : c.confirmUnit.replace('{unit}', unit));
  }
  function showDraft() {
    currency.value = draft.currency;
    limit.value = draft.limits[draft.currency] ?? '';
    list.replaceChildren();
    // Keep saved field anchors across deletion, translation, and reload.
    const used = new Set();
    lastId = 0;
    for (const entry of draft.rows) {
      if (!Number.isSafeInteger(entry.fieldNumber) || entry.fieldNumber < 1 || used.has(entry.fieldNumber)) {
        delete entry.fieldNumber;
      } else {
        used.add(entry.fieldNumber);
        lastId = Math.max(lastId, entry.fieldNumber);
      }
    }
    for (const entry of draft.rows) appendRow(entry);
    for (const label of section.querySelectorAll('[data-code]')) label.textContent = draft.currency;
    render();
  }
  function render() {
    const rows = getRows();
    const values = rows.map(row => ({
      name: row.querySelector('[data-item]').value.trim(),
      qty: row.querySelector('[data-qty]').value,
      price: row.querySelector('[data-price]').value,
    }));
    const result = estimateTrip(values, limit.value);
    const missing = [], incomplete = [];
    const printRows = document.createDocumentFragment();
    for (const [i, row] of rows.entries()) {
      const { name, qty } = values[i];
      const { validQuantity, unitPrice, invalidPrice, cents } = result.lines[i];
      const id = c.item + ' ' + (i + 1);
      const label = name || id;
      const pendingSource = !qty && !row.querySelector('[data-source-controls]').hidden;
      const quantityMessage = pendingSource ? c.pendingQty : c.invalidQty;
      const lineTotal = cents !== null ? format(cents) : unitPrice === null ? c.unpriced : quantityMessage;
      if (unitPrice === null) missing.push({label, field: row.querySelector('[data-price]')});
      if (!validQuantity) incomplete.push({label, field: row.querySelector('[data-qty]')});
      markError(row.querySelector('[data-price]'), invalidPrice ? c.priceError : '');
      markError(row.querySelector('[data-qty]'), validQuantity || pendingSource ? '' : c.qtyError);
      row.querySelector('legend').textContent = id;
      row.querySelector('[data-remove]').setAttribute('aria-label', c.remove + ' ' + label);
      row.querySelector('[data-line-total]').textContent = lineTotal;

      const tr = document.createElement('tr');
      const original = row.querySelector('[data-source-controls]');
      const printQty = original.hidden ? (qty || '—') : (qty || '—') + ' (' + (draft.rows[i].sourceQty || c.emptyQty) + ')';
      const unitLabel = row.querySelector('[data-price-label]').textContent;
      let printPrice = unitPrice === null ? c.unpriced : format(unitPrice);
      if (unitPrice !== null && unitLabel !== c.price) printPrice = unitLabel + ' · ' + printPrice;
      for (const [col, value] of [label, printQty, printPrice, lineTotal].entries()) {
        const cell = document.createElement(col === 0 ? 'th' : 'td');
        if (col === 0) cell.scope = 'row';
        cell.textContent = value;
        tr.append(cell);
      }
      printRows.append(tr);
    }
    const invalidLimit = result.cap === null && limit.value.trim() !== '';
    markError(limit, invalidLimit ? c.priceError : '');
    const under = result.balance === null || result.balance >= 0n;
    const balanceKey = under ? 'available' : 'over';
    let label = c[balanceKey];
    if (result.balance !== null && (missing.length || incomplete.length)) {
      label = under && !missing.length ? c.beforeIncomplete : c[balanceKey + 'Partial'];
    }
    const balance = result.balance === null ? (invalidLimit ? '—' : c.noLimit) : format(under ? result.balance : -result.balance);
    const shownLimit = result.cap === null ? (invalidLimit ? '—' : c.noLimit) : format(result.cap);
    setText(section.querySelector('[data-summary-limit]'), shownLimit);
    setText(section.querySelector('[data-subtotal]'), format(result.subtotal));
    setText(section.querySelector('[data-editor-subtotal]'), format(result.subtotal));
    setText(section.querySelector('[data-balance-label]'), label);
    setText(section.querySelector('[data-balance]'), balance);
    const messages = document.createDocumentFragment();
    function appendFields(message, fields) {
      messages.append(message + ' (');
      for (const [i, item] of fields.entries()) {
        if (i) messages.append(', ');
        const link = document.createElement('a');
        link.href = '#' + item.field.id;
        link.textContent = item.label;
        link.setAttribute('aria-label', message + ' · ' + item.label);
        messages.append(link);
      }
      messages.append(').');
    }
    if (missing.length) {
      const message = missing.length === 1 ? c.missingOne : c.missingMany.replace('{n}', missing.length);
      appendFields(message, missing);
    }
    if (incomplete.length) {
      if (missing.length) messages.append(' ');
      appendFields(c.incomplete, incomplete);
    }
    if (!messages.hasChildNodes()) messages.append(rows.length ? c.complete : c.noItems);
    missingNote.replaceChildren(messages);
    const next = missing[0] || incomplete[0];
    firstUnresolved.hidden = !next;
    if (next) {
      firstUnresolved.href = '#' + next.field.id;
      setText(firstUnresolved, missing.length ? c.reviewPrices : c.reviewQuantity);
    }
    const detail = missingNote.textContent;
    const summary = [c.known + ' ' + format(result.subtotal), label + ' ' + balance, detail].join('. ');
    clearTimeout(announcement);
    if (!status.textContent) setText(status, summary);
    else if (status.textContent !== summary) announcement = setTimeout(() => setText(status, summary), 350);
    printed.querySelector('tbody').replaceChildren(printRows);
    printed.querySelector('[data-print-limit]').textContent = shownLimit;
  }
  form.addEventListener('submit', (event) => { event.preventDefault(); render(); });
  section.querySelector('.te-result').addEventListener('click', event => {
    const link = event.target.closest('a[href^="#trip-"]');
    if (!link || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
    const field = document.getElementById(link.hash.slice(1));
    if (!field || !list.contains(field)) return;
    event.preventDefault();
    if (location.hash !== link.hash) history.pushState(history.state, '', link.hash);
    field.focus();
  });
  section.addEventListener('input', ({ target }) => {
    if (target === currency) return;
    if (target === limit) draft.limits[draft.currency] = target.value;
    else {
      const entry = draft.rows.find(row => row.id === target.closest('[data-trip-row]')?.dataset.rowId);
      if (!entry) return;
      if (entry.example) entry.example = false;
      if (target.matches('[data-item]')) entry.name = target.value;
      if (target.matches('[data-qty]')) entry.qty = target.value;
      if (target.matches('[data-price]')) entry.prices[draft.currency] = target.value;
    }
    setText(note, c.entered);
    persist();
    render();
  });
  currency.addEventListener('change', () => {
    draft.currency = currency.value;
    limit.value = draft.limits[draft.currency] ?? '';
    getRows().forEach((row, i) => { row.querySelector('[data-price]').value = draft.rows[i].prices[draft.currency] ?? ''; });
    section.querySelectorAll('[data-code]').forEach(el => { el.textContent = draft.currency; });
    setText(note, c.enterCurrency.replace('{code}', draft.currency));
    persist();
    render();
  });
  add.addEventListener('click', () => {
    const entry = {id: crypto.randomUUID(), name: '', qty: '1', prices: {}};
    draft.rows.push(entry);
    const row = appendRow(entry);
    setText(note, c.entered);
    persist();
    render();
    row.querySelector('[data-item]').focus();
  });
  list.addEventListener('click', ({ target }) => {
    const basisButton = target.closest('[data-price-basis]');
    if (basisButton) {
      const row = basisButton.closest('[data-trip-row]');
      const entry = draft.rows.find(item => item.id === row.dataset.rowId);
      const basis = worksheetPriceBasis(entry.sourceQty);
      const confirmed = entry.priceBasis === basis.unit;
      // A price entered for a different pack size cannot be reused for this unit.
      if (confirmed || entry.qty) entry.prices = {};
      entry.qty = confirmed ? '' : basis.qty;
      if (confirmed) delete entry.priceBasis;
      else entry.priceBasis = basis.unit;
      row.querySelector('[data-qty]').value = entry.qty;
      row.querySelector('[data-price]').value = entry.prices[draft.currency] ?? '';
      showPriceBasis(row, entry);
      persist();
      render();
      row.querySelector(confirmed ? '[data-qty]' : '[data-price]').focus();
      return;
    }
    const remove = target.closest('[data-remove]');
    if (!remove) return;
    const row = remove.closest('[data-trip-row]');
    const next = row.nextElementSibling || row.previousElementSibling;
    draft.rows = draft.rows.filter(entry => entry.id !== row.dataset.rowId);
    row.remove();
    setText(note, c.entered);
    persist();
    render();
    (next?.querySelector('[data-remove]') || add).focus();
  });
  form.querySelector('[data-trip-reset]').addEventListener('click', () => {
    if (!window.confirm(c.resetConfirm)) return;
    clearDraft(tripKey);
    restore();
    setText(note, c.example);
    showDraft();
  });
  function refresh() {
    const saved = restore();
    setText(note, saved ? c.entered : c.example);
    showDraft();
  }
  window.addEventListener('storage', event => { if (event.key === tripKey || event.key === null) refresh(); });
  window.addEventListener('pageshow', event => { if (event.persisted) refresh(); });
  form.querySelector('[data-print-trip]').addEventListener('click', () => window.print());
  const saved = restore();
  if (saved) setText(note, c.entered);
  const url = new URL(location.href);
  if (url.searchParams.get('from') === 'checklist') {
    const sheet = readDraft(worksheetKey('list'));
    if (validSheet(sheet, 'list')) {
      draft.rows = mergeWorksheet(saved ? draft.rows : [], sheet.rows);
      if (!saved) draft.limits = {};
      persist();
      setText(note, c.imported);
    }
    url.searchParams.delete('from');
    history.replaceState(history.state, '', url);
  }
  showDraft();
  form.inert = false;
  section.querySelector('.te-settings').inert = false;
  firstUnresolved.inert = false;
  section.dataset.enhanced = 'true';
  const linkedField = document.getElementById(location.hash.slice(1));
  if (linkedField && list.contains(linkedField)) linkedField.focus();
}

if (typeof document !== 'undefined') document.querySelectorAll('#trip-estimator').forEach(enhanceEstimate);
