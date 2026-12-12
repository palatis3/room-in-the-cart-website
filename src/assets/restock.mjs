import {reviewRecipeImport} from './list-import.mjs';
import { readDraft, saveDraft } from './shopping-drafts.mjs';

const counts = ['minimum', 'shelf', 'held', 'incoming'];
const fields = ['food', ...counts];

function wholePacks(value) {
  const text = String(value ?? '').trim();
  if (!/^\d{1,15}$/.test(text)) return null;
  return Number(text);
}

export function calculateRestock(row) {
  const numbers = Object.fromEntries(counts.map(field => [field, wholePacks(row[field])]));
  const missing = counts.filter(field => numbers[field] === null);
  if (missing.length) return {error:'whole', fields:missing};
  const {minimum, shelf, held, incoming} = numbers;
  if (held > shelf) return {error:'held', fields:['held']};
  const available = shelf - held;
  return {available, buy:Math.max(0, minimum - available - incoming)};
}

function validDraft(data) {
  return Array.isArray(data) && data.length === 3 && data.every(row =>
    fields.every(field => typeof row?.[field] === 'string' &&
      row[field].length <= (field === 'food' ? 100 : 15)));
}

function setText(element, value) {
  if (element.textContent !== value) element.textContent = value;
}

function initRestock(root) {
  const copy = JSON.parse(root.querySelector('[data-restock-copy]').textContent);
  const key = 'roominthecart:restock:v1:' + root.dataset.restockLocale;
  const editor = root.querySelector('[data-restock-editor]');
  const cards = Array.from(editor.querySelectorAll('[data-restock-row]'));
  const summaries = Array.from(root.querySelectorAll('[data-restock-result]'));
  const storageHint = root.querySelector('[data-restock-storage]');
  const status = root.querySelector('[data-restock-status]');
  let announcement;
  const print = root.querySelector('[data-restock-print]');
  const add = root.querySelector('[data-restock-add]');
  const feedback = root.querySelector('[data-restock-feedback]');
  const start = root.querySelector('[data-restock-start]');
  const readCard = card => Object.fromEntries(fields.map(field => [field, card.elements.namedItem(field).value]));
  const defaults = cards.map(readCard);
  // Older drafts had no per-row marker. Only changes to the original values are knowable.
  const reviewed = (row, i) => row.reviewed === true || fields.some(field => row[field] !== defaults[i][field]);
  const currentRows = () => cards.map(card => ({...readCard(card), reviewed:card.hasAttribute('data-reviewed')}));
  function latestRows() {
    const latest = readDraft(key);
    return validDraft(latest) ? latest : currentRows();
  }

  const shelfView = root.querySelector('.restock-snapshot');
  const jars = shelfView.querySelectorAll('.k-shelf i');
  function display(rows, editedIndex, received = false) {
    const example = !rows.some(reviewed);
    const mixed = !example && !rows.every(reviewed);
    setText(root.querySelector('#restock-edit-title'), example ? copy.exampleCounts : copy.yourCounts);
    setText(root.querySelector('#restock-result-title'), example ? copy.exampleList : copy.yourList);
    setText(add, (example ? copy.addExamples : copy.add) + '\u00a0→');
    root.querySelector('[data-restock-scope]').hidden = !mixed;
    root.querySelector('[data-restock-sample-count]').hidden = !mixed;
    let stocked = 0;
    let considered = 0;
    let complete = true;
    rows.forEach((row, i) => {
      const card = cards[i];
      const summary = summaries[i];
      const name = row.food.trim();
      const included = reviewed(row, i);
      card.toggleAttribute('data-reviewed', included);
      const rowLabel = (included ? copy.unnamed : copy.example) + ' ' + (i + 1);
      setText(card.querySelector('[data-row-label]'), rowLabel);
      setText(card.querySelector('[data-row-name]'), name);
      const omitted = mixed && !included;
      summary.toggleAttribute('data-omitted', omitted);
      const result = name ? calculateRestock(row) : {error:'name', fields:['food']};
      const offerExample = omitted && result.buy > 0;
      summary.querySelector('[data-restock-quantity]').hidden = offerExample;
      setText(summary.querySelector('[data-quantity-label]'), omitted ? copy.example + ' ·' : copy.buy);
      summary.querySelector('[data-restock-use]').hidden = !offerExample;
      // Incoming packs count toward the shopping list, never the shelf.
      if (result.error) complete = false;
      if (!omitted) considered++;
      jars[i].hidden = omitted || !(result.available > 0);
      if (!jars[i].hidden) stocked++;
      fields.forEach(field => {
        const input = card.elements.namedItem(field);
        if (input.value !== row[field]) input.value = row[field];
        if (result.fields?.includes(field)) input.setAttribute('aria-invalid', 'true');
        else input.removeAttribute('aria-invalid');
      });
      setText(card.querySelector('[data-row-error]'), result.error ? copy[result.error] : '');
      const unit = name === defaults[i].food
        ? (result.buy === 1 ? card.dataset.unitOne : card.dataset.unitMany)
        : (result.buy === 1 ? copy.pack : copy.packs);
      const answer = result.error ? copy.pending : copy.buy + ' · ' + result.buy + '\u00a0' + unit;
      setText(card.querySelector('[data-row-answer]'), answer);
      const math = card.querySelector('[data-restock-math]');
      const incoming = wholePacks(row.incoming);
      const shelf = wholePacks(row.shelf);
      setText(math, result.error ? '' : copy.equation.replace('{shelf}', shelf).replace('{held}', wholePacks(row.held))
        .replace('{incoming}', incoming).replace('{covered}', result.available + incoming)
        .replace('{minimum}', wholePacks(row.minimum)));
      const receive = card.querySelector('[data-restock-receive]');
      const receivedUnit = name === defaults[i].food ? card.dataset.unitOne : copy.pack;
      const receiveLabel = copy.receive.replace('{unit}', receivedUnit);
      setText(receive, receiveLabel);
      receive.setAttribute('aria-label', receiveLabel + '. ' + copy.shelfAction);
      receive.hidden = Boolean(result.error) || !incoming || String(shelf + 1).length > 15;
      if (i === editedIndex && received && receive.hidden) card.elements.namedItem('incoming').focus();
      setText(summary.querySelector('[data-result-name]'), name || rowLabel);
      if (i === editedIndex) {
        clearTimeout(announcement);
        const moved = received ? copy.received.replace('{shelf}', shelf).replace('{incoming}', incoming) + ' ' : '';
        announcement = setTimeout(() => setText(status, (name || rowLabel) + '. ' + moved +
          (result.error ? copy[result.error] : answer)), 300);
      }
      setText(summary.querySelector('[data-result-buy]'), result.error ? copy.pending : String(result.buy));
      setText(summary.querySelector('[data-result-unit]'), result.error ? '' : unit);
      for (const field of counts) {
        setText(summary.querySelector('[data-amount="' + field + '"]'), row[field].trim() || '—');
      }
      setText(summary.querySelector('[data-amount="available"]'), result.error ? '—' : String(result.available));
    });
    shelfView.hidden = !complete;
    setText(shelfView.querySelector('[data-available-foods]'), stocked + ' / ' + considered);
  }

  const saved = readDraft(key);
  display(validDraft(saved) ? saved : defaults);
  editor.hidden = false;
  const breakdown = root.querySelector('[data-restock-breakdown]');
  const ledger = root.querySelector('#restock-ledger');
  ledger.dataset.compact = '';
  breakdown.hidden = false;
  breakdown.addEventListener('click', () => {
    const compact = ledger.toggleAttribute('data-compact');
    breakdown.setAttribute('aria-expanded', String(!compact));
    setText(breakdown, compact ? copy.showCounts : copy.hideCounts);
  });
  print.hidden = false;
  add.hidden = false;
  summaries.forEach((summary, index) => {
    summary.querySelector('[data-restock-use]').addEventListener('click', () => {
      saveCounts(latestRows(), index);
      summary.querySelector('.stock-edit').focus();
    });
  });
  add.addEventListener('click', async () => {
    const lines = [];
    const rows = currentRows();
    const example = !rows.some(reviewed);
    for (const [index, row] of rows.entries()) {
      if (!example && !reviewed(row, index)) continue;
      const name = row.food.trim();
      const result = calculateRestock(row);
      if (!name || result.error) {
        setText(feedback, copy.fixRows);
        cards[index].querySelector('[aria-invalid=true]')?.focus();
        return;
      }
      if (result.buy) lines.push({
        id:'restock:' + root.dataset.restockLocale + ':' + index,
        name, quantity:String(result.buy),
        unitLabel:name === defaults[index].food ? cards[index].dataset.unitMany : copy.packs,
      });
    }
    // The worksheet's source-aware merge also handles changes to a shelf count.
    // Each shelf has its own ID even when two foods have the same label.
    const saved = await reviewRecipeImport(lines, {
      recipeKey:'restock:' + root.dataset.restockLocale, locale:root.dataset.restockLocale, ingredients:[],
    }, add);
    if (saved === 'cancelled') return;
    if (saved === 'unchanged') setText(feedback, copy.noShortage);
    else if (!saved) setText(feedback, copy.transferError);
    else window.location.assign(add.dataset.listUrl);
  });
  root.querySelector('[data-restock-review]').hidden = false;
  start.href = '#restock-1-food';
  setText(start, copy.edit);

  function saveCounts(rows, cardIndex, received = false) {
    setText(feedback, '');
    rows[cardIndex].reviewed = true;
    const store = saveDraft(key, rows);
    display(rows, cardIndex, received);
    const sessionMessage = copy.session + ' ' + copy.saved;
    setText(storageHint, store === 'localStorage' ? copy.saved : store === 'sessionStorage' ? sessionMessage : copy.unsaved);
  }

  editor.addEventListener('click', event => {
    const button = event.target.closest('[data-restock-receive]');
    if (!button) return;
    const index = cards.indexOf(button.closest('[data-restock-row]'));
    const rows = latestRows();
    const row = rows[index];
    const incoming = wholePacks(row.incoming);
    const shelf = wholePacks(row.shelf);
    if (calculateRestock(row).error || !incoming || String(shelf + 1).length > 15) return display(rows);
    // One save keeps a delivery from counting toward both shelf and incoming stock.
    row.shelf = String(shelf + 1);
    row.incoming = String(incoming - 1);
    saveCounts(rows, index, true);
  });

  // Long package names wrap, but each card still names just one item.
  editor.addEventListener('beforeinput', event => {
    if (event.target.name === 'food' && event.inputType === 'insertLineBreak') event.preventDefault();
  });
  editor.addEventListener('input', event => {
    const cardIndex = cards.indexOf(event.target.closest('[data-restock-row]'));
    const field = event.target.name;
    if (cardIndex < 0 || !fields.includes(field)) return;
    const rows = latestRows();
    if (field === 'food' && /[\r\n]/.test(event.target.value)) {
      event.target.value = event.target.value.replace(/[\r\n]+/g,' ');
    }
    rows[cardIndex][field] = event.target.value;
    saveCounts(rows, cardIndex);
  });

  function reload() {
    const stored = readDraft(key);
    if (validDraft(stored)) display(stored);
    else if (stored === null) display(defaults);
  }
  window.addEventListener('storage', event => { if (event.key === key || event.key === null) reload(); });
  window.addEventListener('pageshow', event => { if (event.persisted) reload(); });
  print.addEventListener('click', () => window.print());
}

if (typeof document !== 'undefined') {
  document.querySelectorAll('[data-restock-locale]').forEach(initRestock);
}
