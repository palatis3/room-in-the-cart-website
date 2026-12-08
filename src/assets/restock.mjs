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

  function display(rows, editedIndex) {
    rows.forEach((row, i) => {
      const card = cards[i];
      const summary = summaries[i];
      const name = row.food.trim();
      const rowLabel = copy.unnamed + ' ' + (i + 1);
      setText(card.querySelector('legend'), name ? rowLabel + ' · ' + name : rowLabel);
      const result = name ? calculateRestock(row) : {error:'name', fields:['food']};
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
      const answer = result.error ? copy.pending : copy.buy + ' · ' + result.buy + ' ' + unit;
      setText(card.querySelector('[data-row-answer]'), answer);
      setText(summary.querySelector('[data-result-name]'), name || rowLabel);
      if (i === editedIndex) {
        clearTimeout(announcement);
        announcement = setTimeout(() => setText(status, (name || rowLabel) + '. ' +
          (result.error ? copy[result.error] : answer)), 300);
      }
      setText(summary.querySelector('[data-result-buy]'), result.error ? copy.pending : String(result.buy));
      setText(summary.querySelector('[data-result-unit]'), result.error ? '' : unit);
      for (const field of counts) {
        setText(summary.querySelector('[data-amount="' + field + '"]'), row[field].trim() || '—');
      }
      setText(summary.querySelector('[data-amount="available"]'), result.error ? '—' : String(result.available));
    });
  }

  const saved = readDraft(key);
  display(validDraft(saved) ? saved : defaults);
  delete root.dataset.restoring;
  editor.hidden = false;
  print.hidden = false;
  add.hidden = false;
  add.addEventListener('click', async () => {
    const lines = [];
    const rows = cards.map(readCard);
    for (const [index, row] of rows.entries()) {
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

  editor.addEventListener('input', event => {
    const cardIndex = cards.indexOf(event.target.closest('[data-restock-row]'));
    const field = event.target.name;
    if (cardIndex < 0 || !fields.includes(field)) return;
    setText(feedback, '');
    const latest = readDraft(key);
    const rows = validDraft(latest) ? latest : cards.map(readCard);
    rows[cardIndex][field] = event.target.value;
    const store = saveDraft(key, rows);
    display(rows, cardIndex);
    const sessionMessage = copy.session + ' ' + copy.saved;
    setText(storageHint, store === 'localStorage' ? copy.saved : store === 'sessionStorage' ? sessionMessage : copy.unsaved);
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
