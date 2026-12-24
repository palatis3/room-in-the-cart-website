import {showDinnerSteps} from './weekly-menu-recipe.mjs';
import {defaultGroceryAisle} from './grocery-aisles.mjs';
import {combinationLabel, refreshHandoffSummary, showImportReceipt} from './list-import.mjs';
import {dinnerPackNotice, displayPack, orderKey, purchaseGap, purchaseText, wholePackCount} from './pack-amounts.mjs';
import {sheetPricing} from './shopping-prices.mjs';
import { affectedGroceryIds, clearDraft, listTransferReceipt, readDraft, saveDraft, validSheet, worksheetKey } from './shopping-drafts.mjs';

import { entrySuggestion, pickupBasis, pickupLabel, quantityBasis } from './worksheet-quantity.mjs';
import { refreshBeanChoice } from './bean-preparation.mjs';
import { pantryLocations } from './pantry-locations.mjs';

const worksheet = document.getElementById('worksheet');
if (worksheet) {
  const kind = worksheet.dataset.kind;
  const key = worksheetKey(kind);
  const spanish = document.documentElement.lang === 'es-MX';
  const t = (en, es) => spanish ? es : en;
  const template = worksheet.querySelector('[data-sheet-template]');
  const rows = worksheet.querySelector('tbody');
  const add = worksheet.querySelector('[data-add-line]');
  const reset = worksheet.querySelector('[data-reset-sheet]');
  const status = worksheet.querySelector('[data-sheet-status]');
  const quickEntry = worksheet.querySelector('[data-quick-grocery]');
  const quickButton = quickEntry?.querySelector('[type=submit]');
  const startLabel = quickButton?.textContent;
  const fields = row => [...row.querySelectorAll('input[type=text]')];
  const pendingEdits = new WeakMap();
  const savedValue = field => pendingEdits.get(field) ?? field.value;
  const pantry = kind === 'pantry' ? pantryLocations(worksheet, rows, fields, t) : null;
  const initial = [...rows.rows].map((row, i) => ({
    id: 'example-' + i, values: fields(row).map(f => f.value), checked: false,
  }));
  const localHint = t('Edits are saved in this browser.', 'Tus cambios se guardan en este navegador.');
  const sessionHint = t('Edits last in this tab. Print a copy to keep them.', 'Los cambios duran en esta pestaña. Imprime una copia para conservarlos.');
  const noStorageHint = t('This browser cannot save these edits. Print a copy to keep them.', 'Este navegador no puede guardar tus cambios. Imprime una copia para conservarlos.');

  const sheetTitle = worksheet.querySelector('#worksheet-title');
  const exampleTitle = sheetTitle.textContent;
  let memoryDraft = null;
  let sampleOnly = true;
  let lastPick = null;
  let previousLists = [];
  const previousButton = worksheet.querySelector('[data-previous-sheet]');
  let refreshStore = () => {};
  let placeListActions = () => {};
  function updatePantryActions() {
    pantry.updateCount();
    const counted = [...rows.rows].some(row => {
      const [, amount, , reserved] = fields(row);
      return !row.hidden && (amount.value.trim() || reserved.value.trim());
    });
    // A location sheet can also be printed blank and filled in by hand.
    worksheet.querySelector('[data-count-actions]').hidden = !counted && !pantry.currentPlace();
  }
  if (pantry) {
    worksheet.querySelector('#pantry-place').addEventListener('change', updatePantryActions);
    rows.addEventListener('change', updatePantryActions);
    window.addEventListener('hashchange', updatePantryActions);
  }
  function displayTitle() {
    if (pantry) {
      updatePantryActions();
      return;
    }
    worksheet.querySelector('[data-sheet-example]').hidden = !sampleOnly;
    const actionLabel = sampleOnly ? startLabel : t('Add item', 'Agregar');
    if (quickButton.textContent !== actionLabel) quickButton.textContent = actionLabel;
    previousButton.hidden = !previousLists.length;
    const named = [...rows.rows].filter(row => fields(row)[0].value.trim());
    showDinnerSteps(worksheet.querySelector('[data-saved-dinner]'), named, document.documentElement.lang);
    const recovery = worksheet.querySelector('[data-list-recovery]');
    recovery.hidden = sampleOnly || !named.length;
    const blank = worksheet.querySelector('[data-blank-sheet]');
    if (recovery.hidden) blank.removeAttribute('aria-describedby');
    else blank.setAttribute('aria-describedby', recovery.id);
    const only = named.length === 1 ? named[0].dataset.id : '';
    let heading = sampleOnly ? exampleTitle : t('Your grocery list', 'Tu lista del súper');
    if (only === 'taco-demo') heading = t('Taco night shopping list', 'Lista para la cena de tacos');
    if (only === 'pickup-wraps') heading = t('Wraps for the next two dinners', 'Tortillas para las próximas dos cenas');
    if (sheetTitle.textContent !== heading) sheetTitle.textContent = heading;
  }
  const dinnerRow = row => row.dataset.recipeKey?.startsWith('dinner:');
  const dinnerLabel = t('Needed for dinner', 'Cantidad para la cena');
  function wrapAdvice(row) {
    if (row.dataset.id !== 'pickup-wraps' || !row.dataset.demoAmount || row.dataset.picked === 'true') return '';
    const amount = quantityBasis(savedValue(fields(row)[1]));
    if (!amount || amount.unit) return '';
    const left = amount.total - Number(row.dataset.partial || 0);
    if (!Number.isInteger(left) || left <= 0) return '';
    const packs = Math.ceil(left / 4);
    return t('If sold in packs of 4, buy ', 'Si vienen de 4 en 4, compra ') + packs +
      (packs === 1 ? t(' pack.', ' paquete.') : t(' packs.', ' paquetes.'));
  }
  function updatePackAdvice(row) {
    const quantity = fields(row)[1];
    const saved = row.querySelector('[data-edit-picked]');
    const partial = row.dataset.partial && pickupBasis(savedValue(quantity));
    if (partial) {
      const label = saved || document.createElement('small');
      const amount = Number(row.dataset.partial);
      const show = n => pickupLabel(n, partial, document.documentElement.lang);
      label.dataset.editPicked = '';
      label.textContent = t('In cart: ', 'En el carrito: ') + show(amount) +
        t(' · Left: ', ' · Falta: ') + show(partial.total - amount);
      if (!saved) quantity.parentElement.append(label);
    } else saved?.remove();
    const help = row.querySelector('[data-wrap-packs]');
    const text = wrapAdvice(row);
    if (!text) { help?.remove(); return; }
    const tip = help || document.createElement('small');
    tip.dataset.wrapPacks = '';
    tip.textContent = text;
    if (!help) fields(row)[1].parentElement.append(tip);
  }
  function displayRow(record, number) {
    const row = template.content.querySelector('tr').cloneNode(true);
    row.dataset.id = record.id;
    if (record.demoAmount) row.dataset.demoAmount = record.demoAmount;
    if (record.edited) row.dataset.edited = 'true';
    if (record.picked === true) row.dataset.picked = 'true';
    else if (!record.checked && record.partial?.quantity === record.values[1]) {
      const basis = pickupBasis(record.values[1]);
      const amount = record.partial.amount;
      if (basis && Number.isFinite(amount) && amount > 0 && amount < basis.total &&
          (!basis.whole || Number.isInteger(amount))) row.dataset.partial = String(amount);
    }
    if (typeof record.recipeSource?.name === 'string' && typeof record.recipeSource?.quantity === 'string') {
      row.dataset.recipeName = record.recipeSource.name;
      if (record.recipeSource.locale) row.dataset.recipeLocale = record.recipeSource.locale;
      row.dataset.recipeQuantity = record.recipeSource.quantity;
      if (record.recipeSource.unitLabel) row.dataset.sourceUnit = record.recipeSource.unitLabel;
      if (record.recipeSource.mealTitle) row.dataset.mealTitle = record.recipeSource.mealTitle;
      if (record.recipeSource.mealServings) row.dataset.mealServings = String(record.recipeSource.mealServings);
      if (record.recipeSource.aisle !== undefined) row.dataset.recipeAisle = record.recipeSource.aisle;
      if (record.recipeSource.recipeKey && record.recipeSource.ingredientId) {
        row.dataset.recipeKey = record.recipeSource.recipeKey;
        row.dataset.ingredientId = record.recipeSource.ingredientId;
      }
    }
    if (Array.isArray(record.combined?.parts) && record.combined.parts.length) {
      row.dataset.combined = JSON.stringify(record.combined);
      const origin = document.createElement('small');
      origin.dataset.combinedOrigin = '';
      origin.textContent = combinationLabel(record);
      fields(row)[1].parentNode.append(origin);
    }
    const checkbox = row.querySelector('input[type=checkbox]');
    if (checkbox) checkbox.checked = Boolean(record.checked);
    for (const input of row.querySelectorAll('input')) {
      input.setAttribute('aria-label', input.getAttribute('aria-label').replace('__row__', String(number)));
    }
    fields(row).forEach((field, i) => {
      field.value = record.values[i];
      field.nextElementSibling.textContent = field.value;
    });
    if (pantry) {
      const sample = record.id.startsWith('example-') && !record.edited;
      refreshBeanChoice(row, document.documentElement.lang, record.beanForm, sample ? undefined : record.foodForm);
      if (record.id === 'example-0') {
        fields(row)[1].placeholder = t('e.g. 8', 'Ej. 8');
        fields(row)[3].placeholder = t('e.g. 2 for lunch', 'Ej. 2 para mañana');
      }
    }
    if (dinnerRow(row)) {
      const quantity = fields(row)[1];
      quantity.parentElement.querySelector('.fg-cell-name').textContent = dinnerLabel;
      const required = document.createElement('small');
      required.className = 'fg-dinner-label';
      required.textContent = dinnerLabel;
      quantity.before(required);
    }
    if (record.estimateSource) row.dataset.estimateSource = JSON.stringify(record.estimateSource);
    if (kind === 'list') updatePackAdvice(row);
    if (kind === 'list' && sheetPricing(record)) {
      row.dataset.pricing = JSON.stringify(record.pricing);
      const price = document.createElement('small');
      price.dataset.savedPricing = '';
      price.textContent = priceText(record.pricing, dinnerRow(row));
      fields(row)[1].parentElement.append(price);
    }
    return row;
  }
  function clearPricing(row) {
    delete row.dataset.pricing;
    row.querySelector('[data-saved-pricing]')?.remove();
  }
  function savedPackWarning(pricing) {
    // Preserve older drafts for repair without presenting a fractional
    // shelf pack as an amount the store will charge.
    if (pricing.count && (pricing.checkoutPack || pricing.purchase) && !wholePackCount(pricing.count)) {
      return t('Check the number of whole packs in your estimate.', 'Revisa la cantidad de paquetes completos en tu cálculo.');
    }
    return '';
  }
  function priceText(pricing, dinner, selection, shownAmount, shownOrders) {
    const warning = savedPackWarning(pricing);
    if (warning) return warning;
    const prices = Object.entries(pricing.prices).filter(([,value]) => value !== '').map(([code,value]) =>
      code + ' ' + (value.split('.')[0] || '0') + '.' + (value.split('.')[1] || '').padEnd(2, '0'));
    const unit = pricing.checkoutPack ? t('pack', 'paquete') : pricing.basisLabel || t('unit', 'unidad');
    const price = (prices.length ? prices.join(' · ') : t('Price needed', 'Falta el precio')) + ' / ' + unit;
    if (pricing.purchase) {
      const currency = pricing.purchase.currency;
      const decision = purchaseText(pricing.purchase,pricing.count,pricing.prices[currency],currency,document.documentElement.lang,selection,shownOrders);
      if (decision) {
        const packs = pricing.count + ' × ' + displayPack(pricing, document.documentElement.lang).basisLabel;
        return packs === shownAmount ? decision : packs + '\n' + decision;
      }
    }
    // Older comparisons saved the quantity and letter without a target.
    // Let the whole label wrap below the single-line field on small screens.
    if (!dinner) return quantityBasis(pricing.quantity)?.packSize ? pricing.quantity + '\n' + price : price;
    const count = t('Checkout quantity', 'Cantidad a comprar') + ' · ' + (pricing.count || '—');
    const size = pricing.checkoutPack && (pricing.basisLabel !== 'pack' && pricing.basisLabel
      ? t('Pack size', 'Tamaño del paquete') + ' · ' + pricing.basisLabel : t('Pack size unknown.', 'Tamaño del paquete sin especificar.'));
    const gap = pricing.checkoutPack && dinnerPackNotice(pricing.quantity, pricing.basisLabel, pricing.count, document.documentElement.lang);
    return [count, price, size, gap?.message].filter(Boolean).join('\n');
  }
  let importReceipt;
  const receiptHost = document.createElement('div');
  const receiptLink = document.createElement('a');
  receiptLink.dataset.receiptRow = '';
  let receiptTarget = null;
  receiptLink.addEventListener('click', event => {
    if (!receiptTarget || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
    event.preventDefault();
    receiptTarget.focus({preventScroll:true});
    receiptTarget.scrollIntoView({block:'center'});
  });
  function refreshSkippedDinners() {
    rows.querySelector('[data-use-dinner-total]')?.remove();
    if (receiptHost.hidden || !Array.isArray(importReceipt?.skippedDinners)) return;
    receiptHost.querySelectorAll('[data-skipped-dinner]').forEach(note => note.remove());
    for (const item of importReceipt.skippedDinners) {
      const row = [...rows.rows].find(entry => entry.dataset.id === item.id);
      if (!row) continue;
      const [name, quantity] = fields(row);
      if (!name.value.trim() || quantity.value.trim() === item.quantity) continue;
      const note = document.createElement('div');
      note.dataset.skippedDinner = '';
      const total = name.value + t(' · Dinner shortfall · ', ' · Faltante de la cena · ') + item.quantity;
      let current = t('On your list', 'En tu lista') + ' · ' + (quantity.value || '—');
      const basis = row.dataset.partial && pickupBasis(quantity.value);
      if (basis) {
        const left = pickupLabel(basis.total - Number(row.dataset.partial), basis, document.documentElement.lang);
        current += t(' · Still needed ', ' · Falta comprar ') + left;
      }
      note.textContent = total + '\n' + current;
      const edit = document.createElement('button');
      edit.type = 'button';
      edit.dataset.reviewQuantity = '';
      edit.textContent = t('Review quantity', 'Revisar cantidad');
      edit.setAttribute('aria-label', edit.textContent + ' · ' + name.value);
      edit.addEventListener('click', () => {
        worksheet.querySelector('[data-list-view="edit"]').click();
        // Keep the reviewed amount beside the field when its receipt scrolls
        // out of sight. Only an explicit choice changes the saved total.
        rows.querySelector('[data-use-dinner-total]')?.remove();
        const use = document.createElement('button');
        use.type = 'button';
        use.dataset.useDinnerTotal = '';
        use.textContent = t('Use ', 'Usar ') + item.quantity + t(' total', ' en total');
        use.addEventListener('click', () => {
          quantity.value = item.quantity;
          editField(quantity, true);
          quantity.focus({preventScroll:true});
        });
        quantity.nextElementSibling.after(use);
        quantity.focus({preventScroll:true});
        quantity.scrollIntoView({block:'center'});
      });
      note.append(edit);
      receiptHost.querySelector('p').after(note);
    }
  }
  function refreshReceiptLink() {
    refreshSkippedDinners();
    if (!receiptHost.contains(receiptLink)) return;
    const storeView = worksheet.dataset.view === 'store';
    const ids = affectedGroceryIds(importReceipt);
    const boxes = storeView ? new Map([...worksheet.querySelectorAll('[data-store-id]')].map(box => [box.dataset.storeId, box])) : null;
    const current = new Map([...rows.rows].map(row => [row.dataset.id, fields(row)[0]]));
    if (importReceipt.demoAmount) {
      const handoff = importReceipt.changes.find(change => change.after);
      refreshHandoffSummary(receiptHost, importReceipt, current.get(handoff?.id)?.closest('tr'));
    }
    receiptTarget = null;
    for (const id of ids) {
      const field = current.get(id);
      const target = storeView ? boxes.get(id) : field;
      if (!target || !field?.value.trim()) continue;
      receiptTarget = target;
      target.id = 'grocery-' + (storeView ? 'store-' : 'edit-') + id;
      receiptLink.href = '#' + encodeURIComponent(target.id);
      const name = field.value.trim();
      receiptLink.textContent = t('See ', 'Ver ') + (importReceipt.demoAmount ? name.toLocaleLowerCase(document.documentElement.lang) : name);
      receiptLink.setAttribute('aria-label', t('See ', 'Ver ') + name + t(' in my list', ' en mi lista'));
      break;
    }
    receiptLink.hidden = !receiptTarget;
    if (!receiptTarget) receiptLink.removeAttribute('href');
  }
  if (kind === 'list') {
    receiptHost.dataset.importReceipt = '';
    receiptHost.className = 'fg-import-receipt';
    receiptHost.hidden = true;
    sheetTitle.parentElement.after(receiptHost);
  }
  let renderedReceipt;
  let lastImport;
  function refreshReceipt() {
    if (renderedReceipt !== importReceipt?.id) {
      renderedReceipt = importReceipt?.id;
      const seenKey = key + ':last-viewed-import';
      lastImport = !!renderedReceipt && readDraft(seenKey) === renderedReceipt;
      if (renderedReceipt && !lastImport) saveDraft(seenKey,renderedReceipt);
    }
    receiptHost.toggleAttribute('data-last-import', !!lastImport);
    showImportReceipt(receiptHost, importReceipt, result => {
      memoryDraft = null;
      restore();
      status.textContent = result.preserved
        ? t('Import undone. Groceries changed afterward were kept.', 'Se deshizo la importación. Se conservaron los productos que modificaste después.')
        : t('Import undone.', 'Se deshizo la importación.');
      status.tabIndex = -1;
      status.focus();
    }, receiptLink, lastImport);
    refreshReceiptLink();
    placeListActions();
  }
  function restore(saved = memoryDraft || readDraft(key)) {
    const valid = validSheet(saved, kind);
    // Re-localize only a pristine sample. A real grocery list can contain names
    // from either language and must always round-trip exactly as written.
    const translatedSample = valid && kind === 'list' && saved.sampleOnly === true &&
      saved.sampleLocale && saved.sampleLocale !== document.documentElement.lang &&
      !saved.lastPick && !saved.importReceipt && saved.rows.every(row =>
        /^example-\d+$/.test(row.id) && !row.edited && !row.checked && !row.picked &&
        !row.partial && !row.pricing && !row.recipeSource && !row.estimateSource);
    const data = valid && !translatedSample && (!saved.sampleOnly || saved.rows.length) ? saved.rows : initial;
    if (kind === 'list') importReceipt = valid ? saved.importReceipt : null;
    previousLists = valid && Array.isArray(saved.previousLists) ? saved.previousLists.filter(list => validSheet(list, kind)) : [];
    sampleOnly = !valid || saved.sampleOnly === true;
    lastPick = valid && typeof saved.lastPick?.before === 'boolean' ? saved.lastPick : null;
    rows.replaceChildren(...data.map((record, i) => displayRow(record, i + 1)));
    pantry?.refresh();
    displayTitle();
    if (kind === 'list') refreshReceipt();
    refreshStore();
  }
  function currentList() {
    const records = [...rows.rows].map(row => ({
      id: row.dataset.id, values: fields(row).map(savedValue),
      checked: !!row.querySelector('input[type=checkbox]')?.checked, edited: !!row.dataset.edited,
      beanForm: pantry ? row.querySelector('[data-bean-choice] select')?.value || undefined : undefined,
      foodForm: pantry ? row.querySelector('[data-preparation]:not([data-bean-choice]) select')?.value || undefined : undefined,
      demoAmount: row.dataset.demoAmount,
      estimateSource: row.dataset.estimateSource ? JSON.parse(row.dataset.estimateSource) : undefined,
      combined: row.dataset.combined ? JSON.parse(row.dataset.combined) : undefined,
      pricing: row.dataset.pricing ? JSON.parse(row.dataset.pricing) : undefined,
      picked: row.dataset.picked === 'true' || undefined,
      partial: row.dataset.partial ? {amount:Number(row.dataset.partial), quantity:savedValue(fields(row)[1])} : undefined,
      recipeSource: row.dataset.recipeName ? {
        name:row.dataset.recipeName, quantity:row.dataset.recipeQuantity, locale:row.dataset.recipeLocale,
        recipeKey:row.dataset.recipeKey, ingredientId:row.dataset.ingredientId, aisle:row.dataset.recipeAisle, mealTitle:row.dataset.mealTitle,
        mealServings:Number(row.dataset.mealServings) || undefined, unitLabel:row.dataset.sourceUnit,
      } : undefined,
    }));
    const draft = {rows: records};
    if (kind === 'list') {
      Object.assign(draft, {sampleOnly, lastPick, importReceipt});
      if (sampleOnly) draft.sampleLocale = document.documentElement.lang;
    }
    return draft;
  }
  function persist({addedName} = {}) {
    displayTitle();
    const draft = currentList();
    if (previousLists.length) draft.previousLists = previousLists;
    const store = saveDraft(key, draft);
    memoryDraft = store ? null : draft;
    const hint = store === 'localStorage' ? localHint : store === 'sessionStorage' ? sessionHint : noStorageHint;
    let message = hint;
    if (addedName) {
      const saved = store === 'localStorage' ? t('List saved.', 'Lista guardada.') : hint;
      message = t('Added ', 'Agregaste ') + addedName + '. ' + saved;
    } else if (status.parentElement === quickEntry) placeListActions();
    if (status.textContent !== message) status.textContent = message;
    return store;
  }
  restore();
  status.textContent = sampleOnly
    ? t('Edits stay in this browser when storage is available.', 'Si el navegador permite guardar datos, tus cambios se quedan aquí.')
    : t('Saved in this browser.', 'Guardada en este navegador.');
  function showPlanReview() {
    const review = readDraft(key)?.planReview;
    if (Array.isArray(review) && review.length && importReceipt?.skippedDinners?.length !== review.length) {
      status.textContent = t('Kept your existing entries. Compare them with the plan’s amounts below.', 'Se conservaron tus productos. Compara sus cantidades con las del plan.') + ' ' + review.join(' / ');
    }
  }
  showPlanReview();
  worksheet.dataset.printValues = '';
  // During typing, “6 oz” may briefly be empty, “6” or “6 o”. Keep the last
  // accepted amount and its cart/price state until the complete edit is known.
  function acceptQuantity(row, field, committing) {
    const previous = pendingEdits.get(field) ?? field.nextElementSibling.textContent;
    const value = field.value.trim();
    const prior = quantityBasis(previous);
    const next = quantityBasis(value);
    const sameUnit = prior && next && prior.unit === next.unit && prior.packKey === next.packKey;
    const pricing = row.dataset.pricing && JSON.parse(row.dataset.pricing);
    const pack = pricing?.checkoutPack && pickupBasis(pricing.basisLabel);
    const unchanged = previous.trim() === value;
    const keepPrice = unchanged || (dinnerRow(row) && sameUnit && pack && pack.unit === next.unit &&
      pack.total * Number(pricing.count) >= next.total);
    // A tick means the accepted target was picked, never the new target.
    const complete = row.dataset.picked === 'true';
    const picked = complete ? prior?.total : Number(row.dataset.partial || 0);
    const losePick = (complete || picked) && !unchanged && (!sameUnit || picked > next.total);
    const losePrice = pricing && !keepPrice;
    if (losePick || (losePrice && (pricing.checkoutPack || Object.values(pricing.prices).some(Boolean)))) {
      if (!committing) {
        pendingEdits.set(field, previous);
        return false;
      }
      const losses = [];
      if (losePick) losses.push(t('the amount in your cart', 'la cantidad que llevas'));
      if (losePrice) losses.push(pricing.checkoutPack
        ? t('the saved price, pack size and checkout quantity', 'el precio, el tamaño del paquete y la cantidad de compra guardados')
        : t('the saved price and checkout quantity', 'el precio y la cantidad de compra guardados'));
      const warning = t('Changing this quantity will clear ', 'Al guardar este cambio perderás ') +
        losses.join(t(' and ', ' y ')) + t('. Save the change?', '. ¿Guardar el cambio?');
      if (!window.confirm(warning)) {
        field.value = previous;
        pendingEdits.delete(field);
        return false;
      }
    }
    pendingEdits.delete(field);
    if (losePrice) clearPricing(row);
    else if (pricing) row.dataset.pricing = JSON.stringify({...pricing, quantity:value});
    if (losePick) {
      delete row.dataset.partial;
      delete row.dataset.picked;
    } else if (picked && sameUnit) {
      row.dataset.picked = String(picked === next.total);
      if (picked === next.total) delete row.dataset.partial;
      else row.dataset.partial = String(picked);
    }
    if (lastPick?.id === row.dataset.id && !unchanged) {
      const before = lastPick.before ? prior?.total : lastPick.beforePartial || 0;
      if (!sameUnit || losePick || before > next.total) lastPick = null;
      else {
        lastPick.before = before === next.total;
        lastPick.beforePartial = lastPick.before ? 0 : before;
      }
    }
    return true;
  }
  // A spelling correction shouldn't silently lose the shopper’s picks. Hold
  // the saved row steady until the shopper distinguishes a rename from a
  // replacement. Escape and reload leave the old grocery untouched.
  function confirmGroceryEdit(row, field, previous) {
    const proposed = field.value.trim();
    field.value = previous;
    pendingEdits.delete(field);
    const dialog = document.createElement('dialog');
    dialog.className = 'fg-name-choice';
    dialog.setAttribute('aria-labelledby','fg-choice-title');
    dialog.setAttribute('aria-describedby','fg-choice-change fg-choice-count');
    const add = (tag, id, text) => {
      const element = document.createElement(tag);
      element.id = id;
      element.textContent = text;
      dialog.append(element);
      return element;
    };
    add('h2', 'fg-choice-title', proposed ? t('Same grocery?', '¿Es el mismo producto?') : t('Clear this name?', '¿Borrar el nombre?'));
    add('p', 'fg-choice-change', previous + (proposed ? ' → ' + proposed : ''));
    const count = row.dataset.partial;
    const quantity = savedValue(fields(row)[1]);
    const basis = count && pickupBasis(quantity);
    const state = basis ? t('In your cart · ', 'En el carrito · ') + pickupLabel(Number(count),basis,document.documentElement.lang)
      : row.dataset.picked === 'true' ? t('In your cart · ', 'En el carrito · ') + quantity : t('Marked as already at home.', 'Marcado como «Ya tengo».');
    add('p', 'fg-choice-count', state + ' ' + t('A different item keeps the amount and aisle, but clears the checkmark and price.',
      'Si cambias de producto, se conservan la cantidad y el pasillo. Se borran la marca y el precio.'));
    const choice = (value, label) => {
      const button = add('button','fg-choice-' + value,label);
      button.type = 'button';
      button.addEventListener('click', () => dialog.close(value));
    };
    if (proposed) choice('keep', t('Rename and keep progress', 'Cambiar nombre y conservar lo que llevo'));
    choice('cancel', t('Cancel', 'Cancelar'));
    choice('replace', proposed ? t('Different item · start fresh', 'Producto distinto · empezar de cero')
      : t('Clear name and progress', 'Borrar el nombre y lo que llevo'));
    dialog.addEventListener('close', () => {
      dialog.remove();
      if (!row.isConnected) return;
      if (dialog.returnValue === 'keep') {
        field.value = proposed;
        field.nextElementSibling.textContent = proposed;
        if (row.dataset.pricing) {
          const pricing = JSON.parse(row.dataset.pricing);
          row.dataset.pricing = JSON.stringify({...pricing, name: proposed});
        }
        row.dataset.edited = 'true';
        if (row.dataset.demoAmount) delete row.dataset.demoAmount;
        updatePackAdvice(row);
      } else if (dialog.returnValue === 'replace') {
        if (lastPick?.id === row.dataset.id) lastPick = null;
        const values = fields(row).map(savedValue);
        values[0] = proposed;
        const replacement = displayRow({id:crypto.randomUUID(), values, checked:false, edited:true}, row.sectionRowIndex+1);
        row.replaceWith(replacement);
        field = fields(replacement)[0];
      } else {
        field.focus({preventScroll:true});
        return;
      }
      sampleOnly = false;
      persist();
      refreshStore();
      field.focus({preventScroll:true});
    }, {once:true});
    document.body.append(dialog);
    dialog.showModal();
  }
  function editField(target, committing = false, saveOptions) {
    const row = target.closest('tr');
    const [name, quantity] = fields(row);
    if (kind === 'list' && target === quantity && !acceptQuantity(row, target, committing)) return;
    if (kind === 'list' && target === name && (row.dataset.picked === 'true' || row.dataset.partial || row.querySelector('[type=checkbox]')?.checked)) {
      const old = pendingEdits.get(target) ?? target.nextElementSibling.textContent;
      if (old.trim() && old.trim() !== target.value.trim()) {
        if (committing) confirmGroceryEdit(row,target,old);
        else pendingEdits.set(target,old);
        return;
      }
      pendingEdits.delete(target);
      if (old.trim()) {
        target.nextElementSibling.textContent = target.value;
        persist();
        return;
      }
    }
    if (target.type === 'text') target.nextElementSibling.textContent = target.value;
    if (row.dataset.pricing && target === name) clearPricing(row);
    if (kind === 'list' && (target === name || (target.type === 'checkbox' && target.checked))) {
      delete row.dataset.partial;
      delete row.dataset.picked;
      if (lastPick?.id === row.dataset.id) lastPick = null;
    }
    if (pantry && target === fields(row)[0]) refreshBeanChoice(row, document.documentElement.lang);
    if (row.dataset.demoAmount && target === fields(row)[0]) {
      row.dataset.id = crypto.randomUUID();
      delete row.dataset.demoAmount;
    }
    if (target.type === 'checkbox' && target.checked) {
      delete row.dataset.picked;
      if (lastPick?.id === row.dataset.id) lastPick = null;
    }
    row.dataset.edited = 'true';
    if (kind === 'list') updatePackAdvice(row);
    sampleOnly = false;
    persist(saveOptions);
    refreshStore();
  }
  rows.addEventListener('input', ({target}) => editField(target));
  rows.addEventListener('change', ({target}) => {
    if (pendingEdits.has(target)) editField(target, true);
  });
  function printRemainder(row) {
    if (!row.dataset.partial) return;
    const quantity = fields(row)[1];
    const basis = pickupBasis(quantity.value);
    if (basis) {
      const left = pickupLabel(basis.total - Number(row.dataset.partial), basis, document.documentElement.lang);
      quantity.nextElementSibling.textContent = dinnerRow(row) ? quantity.value + ' · ' + t('Left to buy', 'Falta comprar') + ' · ' + left : left;
    }
  }
  window.addEventListener('beforeprint', () => {
    for (const row of rows.rows) {
      for (const field of fields(row)) field.nextElementSibling.textContent = savedValue(field);
      if (worksheet.hasAttribute('data-print-pending')) printRemainder(row);
    }
  });
  window.addEventListener('storage', event => { if (event.key === key || event.key === null) restore(); });
  window.addEventListener('pageshow', event => { if (event.persisted) restore(); });
  add.hidden = reset.hidden = false;
  add.addEventListener('click', () => {
    const data = {id: crypto.randomUUID(), values: initial[0].values.map(() => '')};
    if (pantry) data.values[2] = pantry.currentPlace();
    const row = displayRow(data, rows.rows.length + 1);
    rows.append(row);
    fields(row)[0].focus();
    sampleOnly = false;
    persist();
  });
  reset.addEventListener('click', () => {
    if (kind === 'list') return;
    if (!window.confirm(t('Replace your pantry counts with the original example foods?', '¿Quieres reemplazar tus cantidades por los alimentos de ejemplo?'))) return;
    clearDraft(key);
    memoryDraft = null;
    restore();
    status.textContent = t('Example foods restored.', 'Volvimos a los alimentos de ejemplo.');
  });
  if (kind === 'list') {
    worksheet.querySelector('[data-list-starters]').hidden = false;
    const blank = worksheet.querySelector('[data-blank-sheet]');
    blank.hidden = false;
    const groceryName = quickEntry.elements.grocery;
    const groceryAmount = quickEntry.elements.amount;
    const suggestion = quickEntry.querySelector('[data-split-entry]');
    function suggestAmount() {
      const split = !groceryAmount.value.trim() && entrySuggestion(groceryName.value);
      suggestion.hidden = !split;
      if (split) suggestion.textContent = t('Separate name and amount', 'Separar producto y cantidad') + ' · ' + split.name + ' · ' + split.quantity;
    }
    quickEntry.addEventListener('input', suggestAmount);
    suggestion.addEventListener('click', () => {
      const split = entrySuggestion(groceryName.value);
      if (!split || groceryAmount.value.trim()) return;
      groceryName.value = split.name;
      groceryAmount.value = split.quantity;
      suggestion.hidden = true;
      groceryAmount.focus();
    });
    quickEntry.addEventListener('submit', event => {
      event.preventDefault();
      const name = groceryName.value.trim();
      if (!name) {
        groceryName.value = '';
        groceryName.reportValidity();
        return;
      }
      if (sampleOnly) {
        rows.replaceChildren();
        lastPick = null;
        importReceipt = null;
        refreshReceipt();
      }
      // A blank printable sheet has empty lines ready to use. Keep any line
      // with shopping history, including an edited item whose name was erased.
      let row = [...rows.rows].find(row => Object.keys(row.dataset).every(key => key === 'id')
        && !row.querySelector('[type=checkbox]').checked && fields(row).every(field => field.value === ''));
      if (!row) {
        row = displayRow({id:crypto.randomUUID(), values:['', '', '']}, rows.rows.length + 1);
        rows.append(row);
      }
      const item = fields(row)[0];
      item.value = name;
      const amount = fields(row)[1];
      amount.value = groceryAmount.value.trim();
      amount.nextElementSibling.textContent = amount.value;
      suggestion.hidden = true;
      if (status.parentElement !== quickEntry) quickEntry.querySelector('.fg-quick-fields').before(status);
      editField(item, false, {addedName:name});
      quickEntry.reset();
      groceryName.focus();
    });
    const focusTitle = () => {
      sheetTitle.tabIndex = -1;
      sheetTitle.focus();
    };
    function changeList(next, restoring = false) {
      const current = currentList();
      const savedLists = [...previousLists];
      if (restoring) savedLists.shift();
      if (!current.sampleOnly && current.rows.some(row => row.checked || row.picked || row.values.some(value => value.trim()))) {
        if (restoring) savedLists.push(current);
        else savedLists.unshift(current);
      }
      restore({...next, previousLists:savedLists});
      persist();
      if (next.sampleOnly || restoring) focusTitle();
      else fields(rows.rows[0])[0].focus();
    }
    blank.addEventListener('click', () => changeList({sampleOnly:false, rows:initial.map(() => ({
      id:crypto.randomUUID(), values:['', '', ''], checked:false,
    }))}));
    reset.addEventListener('click', () => changeList({sampleOnly:true, rows:initial}));
    previousButton.addEventListener('click', () => changeList(previousLists[0], true));
    worksheet.addEventListener('plan-transfer', () => {
      memoryDraft = null;
      restore();
      switchView('edit', true);
      status.textContent = t('Your plan is on the checklist.', 'Tu lista ya incluye las cantidades del plan.');
      showPlanReview();
      focusTitle();
    });
    const printPending = worksheet.querySelector('[data-print-pending]');
    // Checking the last planned bag means it is in the cart. It doesn't
    // guarantee that the requested weight or dinner amount is covered.
    function packNotices(prices) {
      const alerts = new Map();
      for (const [row, price] of prices) {
        if (checkFor(row).checked) continue;
        const locale = document.documentElement.lang;
        const invalid = savedPackWarning(price);
        const gap = invalid ? {message:invalid} : price.checkoutPack
          ? dinnerPackNotice(price.quantity,price.basisLabel,price.count,locale)
          : purchaseGap(price.purchase,price.count,locale,prices.values());
        if (!gap) continue;
        const key = orderKey(price.purchase) || row.dataset.id;
        const name = price.purchase?.correctedProduct || price.purchase?.product || price.name;
        // Export only the missing quantity, never a proposed pack, the
        // amount already picked, a price, an aisle or a private note.
        const missing = gap.left ? t('Still needed ', 'Falta comprar ') + gap.left :
          price.purchase && !invalid ? gap.message.replace(/\.$/,'') : t('Check amount', 'Revisa la cantidad');
        const extra = price.purchase && !invalid
          ? missing + t(' beyond the listed packs', ' aparte de los paquetes de la lista') : missing;
        alerts.set(row, {key, text:name + ' · ' + gap.message, remainder:name + ' · ' + missing, extra});
      }
      return alerts;
    }
    function packWarnings(notices) {
      // A mixed purchase has a row per size but only one shopping goal.
      const alerts = new Map();
      for (const {key,text} of notices.values()) alerts.set(key, text);
      return [...alerts.values()].join(' ');
    }
    function pickedShortfalls(notices) {
      // A size still on the shopping list already carries its own warning.
      // Only add a separate line when every listed size has been picked.
      const picked = new Map(), pending = new Set();
      for (const [row, {key,remainder}] of notices) {
        if (row.dataset.picked === 'true') picked.set(key, remainder);
        else pending.add(key);
      }
      for (const key of pending) picked.delete(key);
      return [...picked.values()];
    }
    const paperNeeds = worksheet.querySelector('[data-unmet-packs]');
    const currentPrices = () => new Map([...rows.rows].filter(row => row.dataset.pricing)
      .map(row => [row,JSON.parse(row.dataset.pricing)]));
    // Print values are read-only copies. Keep the editable list unchanged,
    // including its original wording for a subsequent price import.
    const paperLabels = new Map();
    window.addEventListener('beforeprint', () => {
      const prices = currentPrices(), shown = new Set();
      for (const [row,price] of prices) {
        if (!price.purchase || (worksheet.hasAttribute('data-print-pending') && row.hasAttribute('data-skip-pending'))) continue;
        const [nameField,amountField] = fields(row);
        const name = nameField.nextElementSibling, amount = amountField.nextElementSibling;
        const display = displayPack(price,document.documentElement.lang,amount.textContent);
        name.textContent = display.name;
        amount.textContent = display.quantity;
        const label = row.querySelector('[data-saved-pricing]');
        if (!paperLabels.has(label)) paperLabels.set(label,label.textContent);
        // When a partial pick changes the displayed amount, retain the
        // original count for the price, but do not print the same size twice.
        label.textContent = priceText(price,dinnerRow(row),prices.values(),display.quantity,shown);
      }
    });
    printPending.hidden = false;
    const shortcuts = worksheet.querySelector('[data-trip-tools]');
    shortcuts.hidden = false;
    shortcuts.querySelector('[data-quick-pending]').addEventListener('click', () => printPending.click());
    printPending.addEventListener('click', () => {
      let count = 0;
      for (const row of rows.rows) {
        const pending = fields(row)[0].value.trim() && !row.querySelector('[type=checkbox]').checked && row.dataset.picked !== 'true';
        row.toggleAttribute('data-skip-pending', !pending);
        if (pending) {
          printRemainder(row);
          count++;
        }
      }
      const missing = pickedShortfalls(packNotices(currentPrices()));
      if (!count) {
        status.textContent = missing.join(' · ') || t('Nothing left to buy on this list.', 'Ya no queda nada por comprar en esta lista.');
        if (!missing.length) {
          status.scrollIntoView({block:'nearest'});
          return;
        }
      }
      paperNeeds.textContent = missing.join('\n');
      worksheet.dataset.printPending = count ? '' : 'shortages-only';
      window.print();
    });
    const fullPrint = () => {
      delete worksheet.dataset.printPending;
      paperNeeds.textContent = '';
      for (const [label,text] of paperLabels) label.textContent = text;
      paperLabels.clear();
      for (const row of rows.rows) fields(row)[1].nextElementSibling.textContent = fields(row)[1].value;
    };
    window.addEventListener('afterprint', fullPrint);
    worksheet.querySelector('[data-print-guide]').addEventListener('click', fullPrint, {capture:true});
    const url = new URL(location.href);
    let handoff;
    const quantities = url.searchParams.getAll('tortillas');
    const pickup = url.searchParams.getAll('pickup');
    if (quantities.length === 1 && ['2', '4'].includes(quantities[0]) && !pickup.length) {
      const amount = quantities[0];
      handoff = {id:'taco-demo', key:'tortillas', name:'Tortillas', amount,
        added:t('Added ' + amount + ' tortillas to buy for taco night.', 'Se agregaron ' + amount + ' tortillas para la cena.'),
        existing:t('The tortillas for this dinner are already on your list.', 'Las tortillas para esta cena ya están en tu lista.')};
    } else if (pickup.length === 1 && pickup[0] === 'wraps' && !quantities.length) {
      handoff = {id:'pickup-wraps', key:'pickup', name:t('Wraps', 'Tortillas'), amount:'6',
        added:t('Added 6 wraps for Tuesday and Wednesday.', 'Se agregaron 6 tortillas para el martes y el miércoles.'),
        existing:t('The wraps for these dinners are already on your list.', 'Las tortillas para estas cenas ya están en tu lista.')};
    }
    function applyHandoff(separateFrom = null) {
      const before = currentList();
      // A story creates only its shortage. Older saved drafts have no sampleOnly
      // flag and always retain their groceries.
      if (sampleOnly) {
        rows.replaceChildren();
        lastPick = null;
        sampleOnly = false;
      }
      // Stable IDs let both the estimator and Undo keep the shopper's original row.
      let revision = 0;
      let demo = null;
      for (const row of rows.rows) {
        const id = row.dataset.id;
        const version = id === handoff.id ? 1 : id.startsWith(handoff.id + ':') ? Number(id.split(':')[1]) : 0;
        if (row.dataset.demoAmount && Number.isSafeInteger(version) && version > revision) {
          demo = row;
          revision = version;
        }
      }
      if (demo && demo.dataset.demoAmount !== handoff.amount &&
          (demo.dataset.partial || fields(demo)[1].value !== demo.dataset.demoAmount)) {
        if (demo !== separateFrom) {
          reviewTortillas(demo);
          return;
        }
        demo = null;
      }
      if (!demo && !revision && handoff.id === 'taco-demo') {
        demo = [...rows.rows].find(row => row.dataset.id.startsWith('example-') && !row.dataset.edited &&
          row.dataset.picked !== 'true' && !row.dataset.partial && !row.querySelector('input[type=checkbox]').checked && fields(row)[0].value === handoff.name);
      }
      if (!demo) {
        const id = revision ? handoff.id + ':' + (revision + 1) : handoff.id;
        const aisle = separateFrom ? fields(separateFrom)[2].value : t('Bakery', 'Tortillería');
        demo = displayRow({id, values:[handoff.name, '', aisle]}, rows.rows.length + 1);
        rows.append(demo);
      } else if (!demo.dataset.demoAmount) demo.dataset.id = handoff.id;
      if (demo.dataset.demoAmount !== handoff.amount) {
        const quantity = fields(demo)[1];
        clearPricing(demo);
        quantity.value = handoff.amount;
        quantity.nextElementSibling.textContent = handoff.amount;
        demo.dataset.demoAmount = handoff.amount;
        demo.querySelector('input[type=checkbox]').checked = false;
        delete demo.dataset.picked;
        delete demo.dataset.partial;
        if (lastPick?.id === demo.dataset.id) lastPick = null;
      }
      updatePackAdvice(demo);
      const source = handoff.id === 'pickup-wraps' ? 'pickup' : 'taco';
      importReceipt = listTransferReceipt(before,currentList(),source,document.documentElement.lang);
      const changed = importReceipt.added || importReceipt.updated || importReceipt.removed;
      if (changed) importReceipt.demoAmount = handoff.amount;
      const store = persist();
      if (store === 'localStorage') status.textContent = t('Saved in this browser.', 'Guardada en este navegador.');
      if (!store) status.textContent = (changed ? handoff.added : handoff.existing) + ' ' + status.textContent;
      if (store) refreshReceipt();
      else { receiptHost.replaceChildren(); receiptHost.hidden = true; }
      refreshStore();
    }
    function reviewTortillas(row) {
      const dialog = document.createElement('dialog');
      dialog.className = 'fg-taco-review';
      dialog.setAttribute('aria-labelledby', 'fg-taco-title');
      dialog.setAttribute('aria-describedby', 'fg-taco-existing');
      const heading = document.createElement('h3');
      heading.id = 'fg-taco-title';
      heading.textContent = t('Tortillas are already on your list', 'Ya tienes tortillas en tu lista');
      const existing = document.createElement('p');
      existing.id = 'fg-taco-existing';
      const [, quantity, aisle] = fields(row);
      const picked = row.dataset.partial && pickupBasis(quantity.value);
      existing.textContent = [
        t('Your list', 'Tu lista'), quantity.value, aisle.value,
        picked && t('In cart', 'En el carrito') + ' · ' + pickupLabel(Number(row.dataset.partial), picked, document.documentElement.lang),
      ].filter(Boolean).join(' · ');
      const form = document.createElement('form');
      form.method = 'dialog';
      const keep = document.createElement('button');
      keep.value = 'keep';
      keep.autofocus = true;
      keep.textContent = t('Keep my row and review it', 'Conservar y revisar mi renglón');
      const separate = document.createElement('button');
      separate.value = 'separate';
      separate.textContent = t('Add ' + handoff.amount + ' tortillas separately', 'Agregar ' + handoff.amount + ' tortillas aparte');
      form.append(keep, separate);
      dialog.append(heading, existing, form);
      worksheet.append(dialog);
      dialog.addEventListener('close', () => {
        dialog.remove();
        // A storage event can replace every row during review. Never approve an unseen draft.
        if (!rows.contains(row)) {
          status.textContent = t('Your list changed. Check it before adding tortillas.', 'Tu lista cambió. Revísala antes de agregar tortillas.');
          focusTitle();
        } else if (dialog.returnValue === 'separate') {
          applyHandoff(row);
          focusTitle();
        } else {
          status.textContent = t('Kept your list. No tortillas added.', 'Conservaste tu lista. No se agregaron tortillas.');
          quantity.focus();
        }
      }, {once:true});
      dialog.showModal();
      // The initial #worksheet navigation can take focus after showModal().
      window.addEventListener('pageshow', () => requestAnimationFrame(() => {
        if (dialog.open && !dialog.contains(document.activeElement)) keep.focus();
      }), {once:true});
    }
    if (handoff) {
      url.searchParams.delete(handoff.key);
      history.replaceState(history.state, '', url);
      applyHandoff();
    }
    const panel = worksheet.querySelector('#store-mode');
    const viewSwitch = worksheet.querySelector('[data-list-views]');
    const progress = panel.querySelector('[data-store-progress]');
    const undo = panel.querySelector('[data-store-undo]');
    const groups = panel.querySelector('[data-store-groups]');
    const toolbar = viewSwitch.parentElement;
    const printControls = toolbar.querySelector('.fg-list-print-controls');
    const printAll = printControls.querySelector('.fg-sheet-print');
    const printScope = worksheet.querySelector('.fg-print-scope');
    const viewKey = key + ':view';
    const sheetRow = id => [...rows.rows].find(row => row.dataset.id === id);
    const checkFor = row => row?.querySelector('input[type=checkbox]');

    const previewButton = panel.querySelector('[data-show-pending]');
    const preview = panel.querySelector('[data-pending-preview]');
    const copyButton = preview.querySelector('[data-copy-pending]');
    const copyText = preview.querySelector('textarea');
    const copyStatus = preview.querySelector('[role=status]');
    function remainingLines(notices = packNotices(currentPrices())) {
      // A pack order can fall short even before pickup. Include its gap
      // once, next to a pending size. A fully picked order has no such line.
      const shown = new Set();
      return [...groups.querySelectorAll('[data-store-id]:not(:checked)')].map(box => {
        const row = sheetRow(box.dataset.storeId);
        const [name, quantity] = fields(row).map(field => savedValue(field).trim());
        const basis = row.dataset.partial && pickupBasis(quantity);
        const amount = basis ? pickupLabel(basis.total - Number(row.dataset.partial), basis, document.documentElement.lang) : quantity;
        if (row.dataset.pricing) {
          const price = JSON.parse(row.dataset.pricing);
          if (price.purchase && amount) {
            const display = displayPack(price,document.documentElement.lang,amount);
            // If no food name was entered, the size is already the whole description.
            const text = price.name === price.basisLabel && display.quantity.endsWith(display.basisLabel)
              ? display.quantity : display.name + ' · ' + display.quantity;
            const gap = notices.get(row);
            if (!gap || shown.has(gap.key)) return text;
            shown.add(gap.key);
            return text + ' · ' + gap.extra;
          }
        }
        return amount ? name + ' (' + amount + ')' : name;
      }).concat(pickedShortfalls(notices));
    }
    function closePreview() {
      preview.hidden = true;
      previewButton.setAttribute('aria-expanded', 'false');
      copyStatus.textContent = '';
      copyText.value = '';
    }
    function showPreviewArea() {
      // Include the copy and close actions in the reveal. At large text sizes
      // keep the focused message on screen if the whole card cannot fit.
      const root = document.documentElement;
      const style = getComputedStyle(root);
      const space = root.clientHeight - (parseFloat(style.scrollPaddingTop) || 0)
        - (parseFloat(style.scrollPaddingBottom) || 0);
      const actions = preview.querySelector('[data-preview-actions]');
      const afterCopy = !!copyStatus.textContent;
      const target = preview.offsetHeight <= space ? preview
        : !afterCopy && actions.offsetHeight <= space ? actions
        : afterCopy && document.activeElement === copyButton ? copyStatus : copyText;
      target.scrollIntoView({block:'nearest', behavior:'instant'});
    }
    previewButton.addEventListener('click', () => {
      if (!preview.hidden) return closePreview();
      const lines = remainingLines();
      copyText.value = lines.join('\n');
      copyText.rows = Math.min(4, Math.max(2, lines.length));
      const note = preview.querySelector('#remaining-size');
      const count = lines.length;
      const title = t(count === 1 ? '1 item' : count + ' items', count === 1 ? '1 producto' : count + ' productos');
      note.textContent = (sampleOnly ? t('Example · ', 'Ejemplo · ') : '') + title;
      previewButton.setAttribute('aria-expanded', 'true');
      preview.hidden = false;
      // Assigning value places the caret at the end. Start the review on the
      // first line even when a previous visit scrolled all the way down.
      copyText.setSelectionRange(0, 0);
      if (copyText.scrollHeight > copyText.clientHeight + 1) {
        note.textContent += t(' · Scroll to see the full list.', ' · Desliza para ver la lista completa.');
      }
      copyText.focus({preventScroll:true});
      copyText.scrollTop = 0;
      showPreviewArea();
    });
    function cancelPreview() {
      closePreview();
      previewButton.focus({preventScroll:true});
      previewButton.scrollIntoView({block:'nearest', behavior:'instant'});
    }
    preview.querySelector('[data-cancel-pending]').addEventListener('click', cancelPreview);
    preview.addEventListener('keydown', e => { if (e.key === 'Escape') cancelPreview(); });
    copyButton.addEventListener('click', async () => {
      const text = copyText.value;
      if (preview.hidden || !text || text !== remainingLines().join('\n')) return;
      // WebKit can put focus on <main> after a touch instead of the button.
      copyButton.focus({preventScroll:true});
      try {
        await navigator.clipboard.writeText(text);
        if (text !== copyText.value) return;
        copyStatus.textContent = t('Copied. Paste it into a message.', 'Listo. Pega la lista en un mensaje.');
      } catch {
        if (text !== copyText.value) return;
        copyText.focus({preventScroll:true});
        copyText.select();
        copyStatus.textContent = t('Use Copy on the selected text.', 'Elige Copiar en el texto seleccionado.');
      }
      if (preview.contains(document.activeElement)) showPreviewArea();
    });
    function updateProgress(notices) {
      closePreview();
      const named = [...groups.querySelectorAll('[data-store-id]')];
      const checked = named.filter(box => box.checked).length;
      const left = named.length - checked;
      const meter = panel.querySelector('[data-cart-meter]');
      // Checking off every planned bag can still leave a shortage. Keep
      // the pick, show what is missing and offer a way back to the estimate.
      const affected = [...notices.keys()];
      const missing = pickedShortfalls(notices);
      previewButton.hidden = !left && !missing.length;
      const warning = named.length && !left ? packWarnings(notices) : missing.join(' · ');
      panel.toggleAttribute('data-check-packs', Boolean(warning));
      panel.querySelector('[data-picked-pack-hint]').hidden = !affected.some(row => row.dataset.picked === 'true');
      panel.querySelector('[data-review-packs]').hidden = !affected.some(row => row.dataset.picked !== 'true');
      meter.hidden = !named.length || Boolean(warning);
      meter.max = named.length || 1;
      meter.value = checked;
      panel.toggleAttribute('data-trip-complete', named.length > 0 && !left && !warning);
      const count = spanish ? checked + ' de ' + named.length + ' en el carrito' : checked + ' of ' + named.length + ' in cart';
      const rest = spanish ? left + (left === 1 ? ' pendiente' : ' pendientes') : left + ' left';
      const partialCount = named.filter(box => sheetRow(box.dataset.storeId).dataset.partial).length;
      const label = panel.querySelector('[data-cart-label]');
      label.hidden = !partialCount;
      label.textContent = partialCount ? meter.getAttribute('aria-label') + ' · ' + checked + '/' + named.length : '';
      if (partialCount && left <= 3) {
        const remaining = remainingLines(notices);
        progress.textContent = t('Still needed', 'Falta comprar') + ' · ' + remaining.join(' · ');
      } else if (partialCount) {
        progress.textContent = [rest, t('Partly picked: ', 'Con compra parcial: ') + partialCount, warning].filter(Boolean).join(' · ');
      } else if (named.length) {
        progress.textContent = warning
          ? (left ? count + ' · ' : '') + warning
          : count + ' · ' + rest;
      }
      else if ([...rows.rows].some(row => fields(row)[0].value.trim())) {
        progress.textContent = t('You already have everything on this list at home.', 'Ya tienes en casa todos los productos de esta lista.');
      } else {
        progress.textContent = t('Add a grocery in Edit list to start shopping.', 'Agrega un producto en Editar lista para empezar tu compra.');
      }
      const previous = lastPick && sheetRow(lastPick.id);
      undo.disabled = !previous || checkFor(previous).checked ||
        ((previous.dataset.picked === 'true') === lastPick.before && Number(previous.dataset.partial || 0) === (lastPick.beforePartial || 0));
    }
    function groupRows(forEditing) {
      const aisles = new Map();
      const unassigned = [];
      for (const row of rows.rows) {
        const [name, quantity, aisle] = fields(row).map(input => input.value.trim());
        if (!forEditing && (!name || checkFor(row).checked)) continue;
        const item = {row, name, quantity};
        if (!aisle) { unassigned.push(item); continue; }
        const aisleKey = aisle.replace(/\s+/g, ' ').toLocaleLowerCase(document.documentElement.lang);
        if (!aisles.has(aisleKey)) aisles.set(aisleKey, {name: aisle, items: []});
        aisles.get(aisleKey).items.push(item);
      }
      const sections = [...aisles.values()];
      if (unassigned.length) sections.push({name:t('Other groceries', 'Otros productos'), items:unassigned});
      return sections;
    }
    // Return may save the whole phrase before the shopper notices the
    // suggested split. Keep the literal entry until they accept it here.
    const splitNames = new WeakMap();
    function offerSplit(item, row, name, quantity) {
      if (row.dataset.pricing || row.dataset.recipeName || row.dataset.estimateSource ||
          row.dataset.combined || row.dataset.partial || row.dataset.picked === 'true') return;
      const prior = splitNames.get(row);
      const undo = prior && prior.name === name && prior.quantity === quantity;
      const split = !quantity && entrySuggestion(name);
      if (!undo && !split) return;
      const button = document.createElement('button');
      button.type = 'button';
      button.className = 'fg-pick-amount';
      button.dataset.storeSplit = row.dataset.id;
      button.textContent = undo ? t('Undo split', 'Deshacer separación') :
        t('Use as amount', 'Usar como cantidad') + ' · ' + split.quantity;
      button.setAttribute('aria-label', button.textContent + ' · ' + name);
      item.append(button);
      button.addEventListener('click', () => {
        const [label, amount] = fields(row);
        if (undo) splitNames.delete(row);
        else splitNames.set(row, {...split, original:name});
        label.value = undo ? prior.original : split.name;
        amount.value = undo ? '' : split.quantity;
        amount.nextElementSibling.textContent = amount.value;
        editField(label);
        const next = [...groups.querySelectorAll('[data-store-split], [data-partial-for]')].find(el =>
          (el.dataset.partialFor || el.dataset.storeSplit) === row.dataset.id);
        next?.focus({preventScroll:true});
      });
    }
    const groupButton = worksheet.querySelector('[data-group-aisles]');
    const suggestButton = worksheet.querySelector('[data-suggest-aisles]');
    function suggestedAisles() {
      const suggestions = [];
      if (sampleOnly) return suggestions;
      for (const row of rows.rows) {
        const [name, , aisle] = fields(row);
        // Pricing a manual row also sets estimateSource. Only new estimator rows get the estimate: prefix.
        if (aisle.value || checkFor(row).checked || row.dataset.recipeName ||
            row.dataset.combined || row.dataset.id.startsWith('estimate:') || row.dataset.demoAmount) continue;
        const label = defaultGroceryAisle(document.documentElement.lang, savedValue(name));
        if (label) suggestions.push({aisle, label});
      }
      return suggestions;
    }
    suggestButton.addEventListener('click', () => {
      const changes = suggestedAisles();
      if (!changes.length) return;
      // Update only aisle fields, once. Group by aisle is a separate choice.
      for (const {aisle, label} of changes) {
        aisle.value = label;
        aisle.nextElementSibling.textContent = label;
      }
      persist();
      refreshStore();
      status.textContent = t('Aisles added. You can change them in Edit list. ',
        'Agregamos los pasillos sugeridos. Puedes cambiarlos en «Editar lista». ') + status.textContent;
      if (panel.hidden) groupButton.focus();
      else {
        const first = groups.querySelector('h3');
        first.tabIndex = -1;
        first.focus();
      }
    });
    groupButton.hidden = false;
    groupButton.addEventListener('click', () => {
      if (!suggestButton.hidden && ![...rows.rows].some(row => fields(row)[2].value.trim())) {
        status.textContent = t('No aisles to group yet. Use the suggestions or enter your own.',
          'Aún no hay pasillos para agrupar. Usa las sugerencias o anota los tuyos.');
        suggestButton.focus();
        return;
      }
      const ordered = groupRows(true).flatMap(section => section.items.map(item => item.row));
      rows.replaceChildren(...ordered);
      ordered.forEach((row, index) => {
        for (const field of row.querySelectorAll('input')) {
          field.setAttribute('aria-label', field.getAttribute('aria-label').replace(/\d+$/, String(index + 1)));
        }
      });
      persist();
      status.textContent = t('Rows grouped by aisle. ', 'Se agruparon los renglones por pasillo. ') + status.textContent;
    });
    const recap = worksheet.querySelector('[data-partial-recap]');
    function updateRecap() {
      const partials = [...rows.rows].filter(row => row.dataset.partial && row.querySelector('[data-edit-picked]'));
      recap.hidden = !panel.hidden || !partials.length;
      if (recap.hidden) {
        recap.textContent = '';
        return;
      }
      const first = partials[0];
      const name = savedValue(fields(first)[0]).trim();
      // Use the same, accepted quantity as the row. Long names, more than
      // one partial item and priced packs need the full in-store breakdown.
      const summary = partials.length === 1 && name.length <= 35 && !first.dataset.pricing
        ? name + ' · ' + first.querySelector('[data-edit-picked]').textContent
        : t('Partly picked items in Store mode: ', 'Productos con compra parcial en «En la tienda»: ') + partials.length;
      // Join numbers to their unit here without changing copy or storage.
      const line = summary.replace(/(\d) (?=\p{L})/gu, '$1\u00a0');
      if (recap.textContent !== line) recap.textContent = line;
    }
    refreshStore = function () {
      updateRecap();
      const count = suggestedAisles().length;
      suggestButton.hidden = count === 0;
      if (count) suggestButton.textContent = t('Use suggested aisles', 'Usar pasillos sugeridos') + ' (' + count + ')';
      const prices = currentPrices();
      // Removing or replacing one size changes the quantity covered by the
      // remaining size, including while still in Edit list.
      const editOrders = new Set();
      for (const [row,price] of prices) {
        if (price.purchase?.mix) row.querySelector('[data-saved-pricing]').textContent =
          priceText(price,dinnerRow(row),prices.values(),null,editOrders);
      }
      if (panel.hidden) {refreshReceiptLink(); return;}
      const sections = groupRows(false);
      const notices = packNotices(prices);
      const storeOrders = new Set();
      const content = document.createDocumentFragment();
      for (const [index, aisle] of sections.entries()) {
        const section = document.createElement('section');
        const heading = document.createElement('h3');
        heading.id = 'fg-store-aisle-' + index;
        heading.textContent = aisle.name;
        section.setAttribute('aria-labelledby', heading.id);
        const list = document.createElement('ul');
        for (const {row, name, quantity} of aisle.items) {
          const item = document.createElement('li');
          const label = document.createElement('label');
          const box = document.createElement('input');
          box.type = 'checkbox';
          box.dataset.storeId = row.dataset.id;
          box.checked = row.dataset.picked === 'true';
          const product = document.createElement('span');
          product.className = 'fg-store-name';
          // Only cross out the grocery, never its amount or an unresolved warning.
          const title = document.createElement('span');
          title.className = 'fg-store-title';
          const saved = prices.get(row);
          const display = saved?.purchase ? displayPack(saved,document.documentElement.lang,quantity) : {name,quantity};
          title.textContent = display.name;
          product.append(title);
          if (row.dataset.demoAmount || row.dataset.recipeName) {
            const source = document.createElement('small');
            if (row.dataset.id === 'pickup-wraps') source.textContent = t('For Tuesday and Wednesday', 'Para el martes y el miércoles') + ' · ' + (wrapAdvice(row) || t('Wraps', 'Tortillas'));
            else if (row.dataset.id.startsWith('taco-demo:')) source.textContent = t('Added separately for taco night', 'Agregadas aparte para la cena de tacos');
            else if (row.dataset.recipeKey?.startsWith('monthly:')) source.textContent = t('From the monthly pantry plan', 'De tu despensa mensual');
            else if (row.dataset.mealTitle) source.textContent = t('For ', 'Para ') + row.dataset.mealTitle;
            else if (row.dataset.recipeKey?.startsWith('weekly:')) source.textContent = t('From your weekly menu', 'De tu menú semanal');
            else if (row.dataset.recipeKey?.startsWith('restock:')) source.textContent = t('From your pantry count', 'De tu cuenta de la despensa');
            else source.textContent = row.dataset.recipeName ? t('From your recipe', 'De tu receta') : t('For taco night', 'Para la cena de tacos');
            product.append(source);
          }
          if (dinnerRow(row)) {
            const need = document.createElement('small');
            need.textContent = dinnerLabel + ' · ' + quantity;
            product.append(need);
          }
          if (row.dataset.pricing) {
            const price = document.createElement('small');
            price.className = 'fg-store-price';
            price.toggleAttribute('data-check-pack', notices.has(row));
            // Full pack quantities also have a dedicated amount on the store row.
            // Retain the whole target when that amount shows a partial pickup.
            const shownAmount = !dinnerRow(row) && !row.dataset.partial ? display.quantity : '';
            price.textContent = priceText(prices.get(row), dinnerRow(row), prices.values(), shownAmount, storeOrders);
            product.append(price);
          }
          const amount = document.createElement('span');
          amount.className = 'fg-store-amount';
          const basis = pickupBasis(quantity);
          const picked = Number(row.dataset.partial || 0);
          amount.textContent = dinnerRow(row) ? '' : display.quantity;
          if (basis && picked) {
            label.className = 'fg-partly-picked';
            const format = number => {
              const text = pickupLabel(number, basis, document.documentElement.lang);
              return saved?.purchase ? displayPack(saved,document.documentElement.lang,text).quantity : text;
            };
            amount.textContent = t('In cart: ', 'En el carrito: ') + format(picked) +
              t(' · Left: ', ' · Falta: ') + format(basis.total - picked);
          }
          label.append(box, product, amount);
          item.append(label);
          if (basis) {
            const edit = document.createElement('button');
            edit.type = 'button';
            edit.className = 'fg-pick-amount';
            edit.dataset.partialFor = row.dataset.id;
            edit.textContent = picked ? t('Change amount', 'Cambiar cantidad') : t('Enter amount picked', 'Anotar cuánto llevas');
            edit.setAttribute('aria-label', edit.textContent + ' · ' + name);
            edit.setAttribute('aria-expanded', 'false');
            item.append(edit);
          }
          offerSplit(item, row, name, quantity);
          list.append(item);
        }
        section.append(heading, list);
        content.append(section);
      }
      groups.replaceChildren(content);
      refreshReceiptLink();
      updateProgress(notices);
    };

    // Put the imported groceries in reach before secondary list and print actions.
    const starters = worksheet.querySelector('.fg-list-starters');
    placeListActions = () => {
      if (receiptHost.hidden) {
        viewSwitch.after(blank);
        toolbar.before(quickEntry);
      } else {
        reset.before(blank);
        rows.closest('table').after(quickEntry);
      }
      quickEntry.hidden = !panel.hidden;
      if (panel.hidden && receiptHost.hidden) toolbar.append(printAll);
      else printControls.prepend(printAll);
      if (!panel.hidden) panel.after(printControls, printScope, status);
      else {
        toolbar.after(status);
        starters.before(printControls, printScope);
      }
    };
    function switchView(mode, remember) {
      const store = mode === 'store';
      worksheet.dataset.view = mode;
      if (store) groups.before(suggestButton);
      else groupButton.before(suggestButton);
      const exampleLabel = worksheet.querySelector('[data-sheet-example]');
      if (store) panel.before(exampleLabel);
      else rows.closest('table').before(exampleLabel);
      panel.hidden = !store;
      placeListActions();
      for (const button of viewSwitch.querySelectorAll('button')) {
        button.setAttribute('aria-pressed', String(button.dataset.listView === mode));
      }
      if (remember) {
        saveDraft(viewKey, {mode});
        if (store && sampleOnly) persist();
      }
      refreshStore();
    }
    const sampleTip = worksheet.querySelector('[data-list-hint]');
    sampleTip.textContent = sampleTip.dataset.listHint;
    printScope.hidden = false;
    worksheet.querySelector('#fg-have-help').hidden = false;
    viewSwitch.hidden = false;
    for (const button of viewSwitch.querySelectorAll('button')) {
      button.addEventListener('click', () => {
        const mode = button.dataset.listView;
        switchView(mode, true);
        // A collapsing editor can leave the mode switch behind the sticky header.
        if (sheetTitle.getBoundingClientRect().top < document.querySelector('.site-header').getBoundingClientRect().bottom) {
          worksheet.scrollIntoView({block:'start', behavior:'instant'});
        }
        // At large text sizes an import receipt can fill the space below the title.
        if (document.activeElement === button) {
          button.scrollIntoView({block:'nearest', behavior:'instant'});
        }
        const url = new URL(location.href);
        url.hash = mode === 'store' ? 'store-mode' : 'worksheet';
        if (url.href !== location.href) {
          history.replaceState(history.state, '', url);
          window.dispatchEvent(new Event('hashchange'));
        }
      });
    }
    const rememberedView = () => readDraft(viewKey)?.mode === 'store' ? 'store' : 'edit';
    function requestedView() {
      if (location.hash === '#store-mode') return 'store';
      if (location.hash === '#worksheet') return 'edit';
      return rememberedView();
    }
    switchView(requestedView(), ['#store-mode', '#worksheet'].includes(location.hash));
    // The store fragment is below the title and mode switch. Let the browser's
    // sticky-header scroll padding account for the header exactly once.
    if (location.hash === '#store-mode') {
      const alignStore = () => {
        const space = panel.getBoundingClientRect().top - worksheet.getBoundingClientRect().top;
        panel.style.scrollMarginTop = (space + 8) + 'px';
      };
      alignStore();
      const pending = new AbortController();
      for (const event of ['pointerdown','wheel','keydown','touchstart','hashchange','pagehide']) {
        window.addEventListener(event, () => pending.abort(), {passive:true, signal:pending.signal});
      }
      window.addEventListener('pageshow', async event => {
        await document.fonts.ready;
        // Wait for the browser to restore the old scroll offset and for the
        // sticky header to measure the final type before correcting overlap.
        await new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve)));
        if (!event.persisted && !pending.signal.aborted && location.hash === '#store-mode') {
          alignStore();
          const top = sheetTitle.getBoundingClientRect().top;
          const header = document.querySelector('.site-header').getBoundingClientRect();
          if (top < header.bottom && sheetTitle.getBoundingClientRect().bottom > 0) {
            worksheet.scrollIntoView({block:'start', behavior:'instant'});
          }
        }
        pending.abort();
      }, {once:true, signal:pending.signal});
    }
    window.addEventListener('hashchange', () => {
      const mode = location.hash === '#store-mode' ? 'store' : location.hash === '#worksheet' ? 'edit' : null;
      if (mode && mode !== worksheet.dataset.view) switchView(mode, true);
    });
    window.addEventListener('pageshow', event => {
      if (event.persisted) switchView(requestedView(), false);
    });
    function writePick(row, full, partial) {
      splitNames.delete(row);
      row.dataset.picked = String(full);
      if (partial) row.dataset.partial = String(partial);
      else delete row.dataset.partial;
      updatePackAdvice(row);
      sampleOnly = false;
      persist();
      refreshStore();
      const active = [...groups.querySelectorAll('[data-store-id]')].find(box => box.dataset.storeId === row.dataset.id);
      if (!active) return;
      active.focus({preventScroll:true});
      const rect = active.getBoundingClientRect();
      if (rect.top < document.querySelector('.site-header').getBoundingClientRect().bottom ||
          rect.bottom > document.documentElement.clientHeight) {
        active.scrollIntoView({block:'center', behavior:'instant'});
      }
    }

    function rememberPick(row) {
      lastPick = {id:row.dataset.id, before:row.dataset.picked === 'true', beforePartial:Number(row.dataset.partial || 0)};
    }

    groups.addEventListener('change', event => {
      const box = event.target.closest('input[data-store-id]');
      if (!box) return;
      const row = sheetRow(box.dataset.storeId);
      rememberPick(row);
      writePick(row, box.checked, 0);
    });

    const editorTemplate = panel.querySelector('[data-pick-template]');
    groups.addEventListener('click', event => {
      const button = event.target.closest('[data-partial-for]');
      if (!button) return;
      const open = groups.querySelector('[data-pick-editor]');
      if (open) {
        const trigger = open.previousElementSibling;
        trigger.setAttribute('aria-expanded', 'false');
        open.remove();
        if (trigger === button) return;
      }
      const row = sheetRow(button.dataset.partialFor);
      const [name, quantity] = fields(row).map(input => input.value);
      const basis = pickupBasis(quantity);
      if (!basis) return;
      const form = editorTemplate.content.firstElementChild.cloneNode(true);
      const input = form.querySelector('input');
      const total = pickupLabel(basis.total, basis, document.documentElement.lang);
      const dinnerPack = dinnerRow(row) && row.dataset.pricing && JSON.parse(row.dataset.pricing).checkoutPack;
      const label = form.querySelector('[data-pick-label]');
      label.textContent = (dinnerPack ? t('Amount for dinner', 'Cantidad para la cena') + ' · '
        : t('Total in cart for ', 'Total en el carrito de ')) + name + t(' (of ', ' (de ') + total + ')';
      if (dinnerPack) {
        const hint = document.createElement('p');
        hint.id = 'fg-pack-hint';
        hint.textContent = t(
          'If the pack covers all ' + total + ', check the item. Enter an amount only if you found less.',
          'Si el paquete cubre lo que necesitas (' + total + '), marca el producto. Anota una cantidad solo si encontraste menos.');
        form.prepend(hint);
        input.setAttribute('aria-describedby', hint.id + ' fg-pick-error');
      }
      input.max = String(basis.total);
      input.step = basis.whole ? '1' : '0.000001';
      input.inputMode = basis.whole ? 'numeric' : 'decimal';
      input.value = row.dataset.picked === 'true' ? String(basis.total) : row.dataset.partial || '';
      const error = form.querySelector('#fg-pick-error');
      input.addEventListener('invalid', event => {
        event.preventDefault();
        const guidance = basis.whole
          ? t(`Enter a whole number from 0 to ${total}.`, `Anota una cantidad entera entre 0 y ${total}.`)
          : t(`Enter an amount from 0 to ${total} using up to 6 decimal places.`,
              `Anota una cantidad entre 0 y ${total}, con un máximo de 6 decimales.`);
        input.setAttribute('aria-invalid', 'true');
        error.textContent = dinnerPack && input.validity.rangeOverflow
          ? t('Dinner needs ' + total + '. Check the item if you have that much or more.',
              'Necesitas ' + total + ' para la cena. Marca el producto si ya tienes esa cantidad o más.')
          : guidance;
        input.focus();
      });
      input.addEventListener('input', () => {
        if (input.validity.valid && input.hasAttribute('aria-invalid')) {
          input.removeAttribute('aria-invalid');
          error.textContent = '';
        }
      });
      button.after(form);
      button.setAttribute('aria-expanded', 'true');
      input.focus();
      const cancel = () => {
        form.remove();
        button.setAttribute('aria-expanded', 'false');
        button.focus();
      };
      form.querySelector('[data-pick-cancel]').addEventListener('click', cancel);
      form.addEventListener('keydown', key => { if (key.key === 'Escape') { key.preventDefault(); cancel(); } });
      form.addEventListener('submit', submission => {
        submission.preventDefault();
        const amount = input.valueAsNumber;
        const full = amount === basis.total;
        const partial = full ? 0 : amount;
        if (full === (row.dataset.picked === 'true') && partial === Number(row.dataset.partial || 0)) {
          cancel();
          return;
        }
        rememberPick(row);
        writePick(row, full, partial);
      });
    });
    undo.addEventListener('click', () => {
      if (!lastPick || undo.disabled) return;
      const row = sheetRow(lastPick.id);
      if (!row) return;
      const {before, beforePartial} = lastPick;
      lastPick = null;
      writePick(row, before, beforePartial || 0);
    });
    // On Back, WebKit may jump to #worksheet instead of the link the shopper
    // followed several screens below it. Keep the return target on this entry.
    const relatedLinks = [...document.querySelectorAll('.fg-list .fg-related-link')];
    for (const link of relatedLinks) {
      link.addEventListener('click', event => {
        if (event.defaultPrevented || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey || event.button) return;
        history.replaceState({...history.state, groceryReturn:link.pathname}, '');
      });
    }
    window.addEventListener('pageshow', async event => {
      const target = relatedLinks.find(link => link.pathname === history.state?.groceryReturn);
      if (!target) return;
      const {groceryReturn, ...rest} = history.state;
      history.replaceState(rest, '');
      if (!event.persisted && performance.getEntriesByType('navigation')[0]?.type !== 'back_forward') return;
      const pending = new AbortController();
      for (const type of ['pointerdown','touchstart','wheel','keydown','hashchange','pagehide']) {
        window.addEventListener(type, () => pending.abort(), {passive:true, signal:pending.signal});
      }
      await document.fonts.ready;
      await new Promise(done => requestAnimationFrame(() => requestAnimationFrame(done)));
      if (!pending.signal.aborted && target.getClientRects().length) {
        target.focus({preventScroll:true});
        target.scrollIntoView({block:'center',behavior:'instant'});
      }
      pending.abort();
    });
    worksheet.querySelector('[data-estimate-next]').hidden = false;
    const estimatePath = worksheet.dataset.estimateUrl;
    const links = document.querySelectorAll('main a[href="' + estimatePath + '"]');
    for (const link of links) {
      if (!link.matches('[data-sheet-estimate], [data-quick-estimate], [data-review-packs], .fg-related-link')) continue;
      link.href = estimatePath + '?from=checklist' + (link.hasAttribute('data-review-packs') ? '#trip-total' : '');
      link.addEventListener('contextmenu', persist);
      link.addEventListener('auxclick', persist);
      link.addEventListener('click', event => {
        if (!persist()) {
          event.preventDefault();
          status.textContent = t('Enable browser storage to send this list, or print a copy.', 'Activa el almacenamiento del navegador para enviar la lista o imprime una copia.');
          status.scrollIntoView({block: 'nearest'});
        }
      });
    }
  }
}

const choices = document.querySelector('[data-monthly-choices]');
if (choices) {
  const trip = document.querySelector('[data-trip-worksheet]');
  const monthly = document.querySelector('[data-month-planner]');
  function chooseWorksheet(hash) {
    const target = document.getElementById(hash.slice(1));
    const showMonthly = target !== null && monthly.contains(target);
    trip.hidden = showMonthly;
    monthly.hidden = !showMonthly;
    for (const link of choices.querySelectorAll('a')) {
      if ((link.hash === '#' + monthly.id) === showMonthly) link.setAttribute('aria-current', 'true');
      else link.removeAttribute('aria-current');
    }
  }
  function selectSheet(event) {
    const link = event.target.closest('a');
    if (link && !event.metaKey && !event.ctrlKey && !event.shiftKey && !event.altKey) chooseWorksheet(link.hash);
  }
  choices.addEventListener('click', selectSheet);
  trip.querySelector('[data-quick-month]').addEventListener('click', selectSheet);
  window.addEventListener('hashchange', () => chooseWorksheet(location.hash));
  chooseWorksheet(location.hash);
}

const repeat = document.querySelector('[data-repeat-recipe]');
if (repeat) {
  const es = document.documentElement.lang === 'es-MX';
  const toggle = repeat.querySelector('input');
  const servings = document.querySelector('[data-recipe-servings]');
  const planServings = document.querySelector('[data-recipe-plan-servings]');
  const adjustment = document.querySelector('[data-recipe-adjustment]');
  const original = adjustment.textContent;
  function showRecipeList() {
    const twice = toggle.checked;
    const url = new URL(servings.href);
    if (twice) url.searchParams.set('repeat', '1');
    else url.searchParams.delete('repeat');
    servings.href = url.href;
    if (planServings) planServings.href = servings.href;
    adjustment.textContent = twice
      ? (es ? 'La receta original rinde dos porciones. La calculadora abre con cuatro, dos para hoy y dos para mañana.'
        : 'The original recipe serves two. The calculator opens with four servings, two for today and two for tomorrow.')
      : original;
    document.querySelector('[data-recipe-once]').hidden = twice;
    document.querySelector('[data-recipe-twice]').hidden = !twice;
    document.querySelector('[data-recipe-total]').textContent = es
      ? (twice ? '8 huevos y 2 jitomates' : '4 huevos y 1 jitomate')
      : (twice ? '8 eggs and 2 tomatoes' : '4 eggs and 1 tomato');
    document.querySelector('[data-recipe-buy]').textContent = es
      ? (twice ? '4 huevos y 2 jitomates' : '1 jitomate')
      : (twice ? '4 eggs and 2 tomatoes' : '1 tomato');
  }
  // WebKit can discard the checkbox when returning from the serving calculator.
  // Keep the choice on this history entry only, including visits via #recipe-card.
  function rememberRepeat() {
    try {
      const address = new URL(location.href);
      address.searchParams.delete('repeat');
      history.replaceState({...history.state, repeatRecipe:toggle.checked}, '', address);
    } catch { /* The link already carries the choice when history is unavailable. */ }
  }
  function restoreRepeat() {
    if (typeof history.state?.repeatRecipe === 'boolean') toggle.checked = history.state.repeatRecipe;
    showRecipeList();
  }
  // A language switch carries tomorrow's dinner once. Subsequent visits to
  // the original recipe and links copied from it still start at two servings.
  if (new URL(location.href).searchParams.get('repeat') === '1') {
    toggle.checked = true;
    rememberRepeat();
  }
  toggle.addEventListener('change', () => { showRecipeList(); rememberRepeat(); });
  servings.addEventListener('click', rememberRepeat);
  planServings?.addEventListener('click', rememberRepeat);
  window.addEventListener('pageshow', restoreRepeat);
  restoreRepeat();
  repeat.hidden = false;
}

const copyButton = document.querySelector('[data-copy-recipe]');
if (copyButton) {
  const spanish = document.documentElement.lang === 'es-MX';
  const status = document.querySelector('[data-copy-result]');
  const address = document.querySelector('[data-recipe-address]');
  copyButton.hidden = false;
  address.hidden = true;
  copyButton.addEventListener('click', async () => {
    try {
      await navigator.clipboard.writeText(copyButton.dataset.copyRecipe);
      status.textContent = spanish ? 'Enlace copiado.' : 'Link copied.';
      address.hidden = true;
    } catch {
      address.hidden = false;
      address.textContent = copyButton.dataset.copyRecipe;
      address.focus();
      status.textContent = spanish ? 'Copia la dirección desde el menú del enlace.' : 'Copy the address from the link’s menu.';
    }
  });
}
