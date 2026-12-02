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
  const error = document.getElementById(input.getAttribute('aria-describedby'));
  if (message) input.setAttribute('aria-invalid', 'true');
  else input.removeAttribute('aria-invalid');
  error.textContent = message;
}

export function enhanceEstimate(section) {
  const c = JSON.parse(section.querySelector('[data-trip-copy]').textContent);
  const form = section.querySelector('form');
  const list = form.querySelector('[data-trip-rows]');
  const limit = form.querySelector('#trip-limit');
  const currency = form.querySelector('#trip-currency');
  const getRows = () => [...list.querySelectorAll('[data-trip-row]')];
  const note = section.querySelector('[data-entry-note]');
  const printed = section.querySelector('[data-trip-static]');
  const add = form.querySelector('[data-add]');
  const format = (cents) => money(cents, currency.value, section.dataset.locale);
  let lastId = getRows().length;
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
      const lineTotal = cents !== null ? format(cents) : unitPrice === null ? c.unpriced : c.invalidQty;
      if (unitPrice === null) missing.push(label);
      if (!validQuantity) incomplete.push(label);
      markError(row.querySelector('[data-price]'), invalidPrice ? c.priceError : '');
      markError(row.querySelector('[data-qty]'), validQuantity ? '' : c.qtyError);
      row.querySelector('legend').textContent = id;
      row.querySelector('[data-remove]').setAttribute('aria-label', c.remove + ' ' + label);
      row.querySelector('[data-line-total]').textContent = lineTotal;

      const tr = document.createElement('tr');
      for (const [col, value] of [label, qty || '—', unitPrice === null ? c.unpriced : format(unitPrice), lineTotal].entries()) {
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
    const balance = result.balance === null ? (invalidLimit ? '—' : c.noLimit) : format(under ? result.balance : -result.balance);
    section.querySelector('[data-subtotal]').textContent = format(result.subtotal);
    section.querySelector('[data-balance-label]').textContent = under ? c.available : c.over;
    section.querySelector('[data-balance]').textContent = balance;
    const messages = [];
    if (missing.length) {
      const message = missing.length === 1 ? c.missingOne : c.missingMany.replace('{n}', missing.length);
      messages.push(message + ' (' + missing.join(', ') + ').');
    }
    if (incomplete.length) messages.push(c.incomplete + ' ' + incomplete.join(', ') + '.');
    section.querySelector('[data-missing]').textContent = messages.join(' ') || (rows.length ? c.complete : c.noItems);
    printed.querySelector('tbody').replaceChildren(printRows);
    printed.querySelector('[data-print-limit]').textContent = result.cap === null ? (invalidLimit ? '—' : c.noLimit) : format(result.cap);
  }
  form.addEventListener('submit', (event) => { event.preventDefault(); render(); });
  form.addEventListener('input', ({ target }) => {
    if (target === currency) return;
    note.textContent = c.entered;
    render();
  });
  currency.addEventListener('change', () => {
    limit.value = '';
    for (const price of list.querySelectorAll('[data-price]')) price.value = '';
    form.querySelectorAll('[data-code]').forEach(el => { el.textContent = currency.value; });
    note.textContent = c.enterCurrency.replace('{code}', currency.value);
    render();
  });
  add.addEventListener('click', () => {
    const row = section.querySelector('[data-row-template]').content.firstElementChild.cloneNode(true);
    const nextId = String(++lastId);
    for (const node of row.querySelectorAll('[id], [for], [aria-describedby]')) {
      for (const attr of ['id', 'for', 'aria-describedby']) {
        if (node.hasAttribute(attr)) node.setAttribute(attr, node.getAttribute(attr).replace('-new-', '-' + nextId + '-'));
      }
    }
    row.querySelector('[data-code]').textContent = currency.value;
    list.append(row);
    note.textContent = c.entered;
    render();
    row.querySelector('[data-item]').focus();
  });
  list.addEventListener('click', ({ target }) => {
    const remove = target.closest('[data-remove]');
    if (!remove) return;
    const row = remove.closest('[data-trip-row]');
    const next = row.nextElementSibling || row.previousElementSibling;
    row.remove();
    note.textContent = c.entered;
    render();
    (next?.querySelector('[data-remove]') || add).focus();
  });
  form.querySelector('[data-print-trip]').addEventListener('click', () => window.print());
  render();
  form.hidden = false;
  section.dataset.enhanced = 'true';
}

if (typeof document !== 'undefined') document.querySelectorAll('#trip-estimator').forEach(enhanceEstimate);
