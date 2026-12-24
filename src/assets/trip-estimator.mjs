import {sheetPricing, validTrip, returnEstimate, packTargets, packOverlaps, priceOnlyMatches} from './shopping-prices.mjs';
import {bothPackPrices, dinnerPackNotice, proposedDinnerPacks, displayPack, entryPurchase, isShelfPack, orderKey, purchaseCoverage, purchaseGap, purchaseText, wholePackCount} from './pack-amounts.mjs';
import {foodPriceOption, scaled, worksheetPriceBasis} from './worksheet-quantity.mjs';
import { clearDraft, existingDraft, listTransferReceipt, readDraft, saveDraft, tripKey, validSheet, worksheetKey } from './shopping-drafts.mjs';
export {worksheetPriceBasis};

// Quantities have six decimal places. Round each purchased line to the nearest cent.
const quantityScale = 1_000_000n;

function priceOptions(quantity) {
  const basis = worksheetPriceBasis(quantity) || foodPriceOption(quantity);
  if (!basis) return [];
  if (basis.unit !== 'g' && basis.unit !== 'ml') return [basis];
  // A shelf price per kg or L is optional. Only offer an exact conversion
  // that fits the quantity field, without rounding the shopper's request.
  const amount = scaled(basis.qty, 6);
  if (amount % 1000n) return [basis];
  const converted = amount / 1000n;
  const fraction = String(converted % quantityScale).padStart(6, '0').replace(/0+$/, '');
  const qty = String(converted / quantityScale) + (fraction ? '.' + fraction : '');
  if (scaled(qty, 6) === null) return [basis];
  return [basis, basis.unit === 'g' ? {unit:'kg', symbol:'kg', qty} : {unit:'l', symbol:'L', qty}];
}

export function estimateTrip(rows, limit) {
  const lines = rows.map(({ qty, price, shelfPack }) => {
    const quantity = scaled(qty, 6);
    const unitPrice = scaled(price, 2);
    const validQuantity = quantity !== null && quantity > 0n && (!shelfPack || wholePackCount(qty));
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

// Keep the earlier estimate accessible without charging a different list for it.
// Joining by the stable source ID keeps independent purchases and both currencies intact.
function earlierRows(draft) {
  return validTrip({...draft, rows:draft.earlier}) ? draft.earlier : [];
}

export function scopeWorksheet(draft, rows) {
  const pool = new Map([...earlierRows(draft), ...draft.rows].map(item => [item.id,item]));
  const previous = [...pool.values()].map(({earlierItem, ...row}) => row);
  const imported = new Set(mergeWorksheet([], rows).map(item => item.id));
  const current = [], earlier = [];
  const merged = mergeWorksheet(previous, rows);
  for (const entry of merged) {
    // Duplicate names and changed packs already have an individual review step.
    if (imported.has(entry.id) || entry.reviewHold) current.push(entry);
    else if (entry.name.trim() || Object.values(entry.prices).some(Boolean)) earlier.push(entry);
  }
  // A replaced grocery list may itself have been priced. Preserve those prices
  // for the next visit without reviving items marked as already at home.
  const sheetIds = new Set(rows.map(row => 'sheet:' + row.id));
  for (const entry of previous) {
    if (entry.id.startsWith('sheet:') && !sheetIds.has(entry.id) && !imported.has(entry.id)
        && entry.name.trim() && Object.values(entry.prices).some(Boolean)) earlier.push(entry);
  }
  return {...draft, rows:current, earlier};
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

// Keep manual rows and reuse the shopper's confirmed quantity and prices on repeat imports.
export function mergeWorksheet(previous, worksheetRows) {
  const prior = new Map(previous.map(row => [row.id, row]));
  const retained = [];
  const reservedIds = new Set(worksheetRows.filter(row => row.id.startsWith('estimate:')).map(row => row.id.slice(9)));
  const transferred = worksheetRows.filter(row => !row.checked && row.values[0].trim()).map(row => {
    const pricing = sheetPricing(row);
    const packId = pricing?.purchase?.entryId;
    const id = row.id.startsWith('estimate:') ? row.id.slice(9) : packId && !reservedIds.has(packId) ? packId : 'sheet:' + row.id;
    reservedIds.add(id);
    const name = row.values[0].trim();
    const originalQty = row.values[1].trim();
    const dinnerNeed = row.recipeSource?.recipeKey?.startsWith('dinner:') === true;
    const parsed = scaled(originalQty, 6);
    const qty = parsed !== null && parsed > 0n ? originalQty : '';
    const old = prior.get(id);
    const baseline = old?.sheetPricing;
    const replacedBasis = baseline && (name !== old.sourceName || baseline.basisLabel !== pricing?.basisLabel);
    if (replacedBasis && (old.name !== old.sourceName || old.qty !== baseline.count ||
        Object.entries(old.prices).some(([code,value]) => value !== baseline.prices[code]))) {
      const separateId = 'prior:' + JSON.stringify([id, old.sourceName, baseline.basisLabel]);
      if (!prior.has(separateId)) retained.push({...old, id:separateId, fieldNumber:undefined,
        sourceName:undefined, sourceQty:undefined, sheetPricing:undefined, listReturn:undefined,
        reviewHold:true, replacedBasis:true});
    }
    if (pricing) {
      // A first save records the reviewed price on listReturn. The estimator can still
      // hold a second currency for that purchase, even before it has a basisLabel.
      const returned = old?.listReturn;
      const sameReturn = returned && returned.name === name && returned.quantity === originalQty &&
        returned.count === pricing.count && returned.basisLabel === pricing.basisLabel &&
        old.name.trim() === name && old.qty.trim() === pricing.count &&
        (old.basisLabel || old.unitLabel || old.priceBasis || '') === pricing.basisLabel;
      const previousPricing = sameReturn ? returned : old?.sheetPricing;
      const sameBasis = !replacedBasis && (old?.basisLabel === pricing.basisLabel || sameReturn);
      const prices = sameBasis ? {...old.prices} : {};
      for (const [code, price] of Object.entries(pricing.prices)) {
        if (!sameBasis || prices[code] === undefined || prices[code] === previousPricing?.prices[code]) prices[code] = price;
      }
      const editedQty = sameBasis && previousPricing && old.qty.trim() && old.qty !== previousPricing.count;
      return {...old, id, name:!replacedBasis && old && old.sourceName && old.name !== old.sourceName ? old.name : name,
        qty:editedQty ? old.qty : pricing.count, prices, basisLabel:pricing.basisLabel, sheetPricing:pricing,
        sourceName:name, sourceQty:originalQty, listReturn:pricing.purchase?.entryId && !row.id.startsWith('estimate:') ? {...pricing,rowId:row.id} : undefined, reviewHold:false,
        ...(dinnerNeed ? {dinnerNeed:true, checkoutPack:pricing.checkoutPack === true} : {})};
    }
    if (old?.sourceName === name && old.sourceQty === originalQty && !old.sheetPricing) {
      return dinnerNeed && !old.dinnerNeed ? {...old, dinnerNeed:true} : old;
    }
    const sameUnit = old?.sourceName === name && qty && scaled(old.sourceQty, 6) !== null;
    const entry = {id, name, qty, prices: sameUnit ? old.prices : {}, sourceName: name, sourceQty: originalQty};
    if (dinnerNeed) entry.dinnerNeed = true;
    if (old?.sourceName === name && old.priceBasis) {
      const basis = priceOptions(originalQty).find(option => option.unit === old.priceBasis);
      if (basis) {
        entry.priceBasis = basis.unit;
        if (old.unitLabel) entry.unitLabel = old.unitLabel;
        if (old.sourceCount) entry.sourceCount = basis.qty;
        entry.qty = basis.qty;
        entry.prices = old.prices;
      }
    }
    if (old?.fieldNumber) entry.fieldNumber = old.fieldNumber;
    return entry;
  });
  const imported = new Set(transferred.map(row => row.id));
  const matched = new Set(worksheetRows.map(row => row.values[0].trim().toLocaleLowerCase()).filter(Boolean));
  const manual = previous.filter(row => !row.id.startsWith('sheet:') && !row.example && !imported.has(row.id)).map(row => {
    const key = row.name.trim().toLocaleLowerCase();
    if (row.replacedBasis) return row;
    if (key && matched.has(key) && row.reviewDecision !== key) return {...row, reviewHold:true};
    return row.reviewHold ? {...row, reviewHold:false} : row;
  });
  return [...transferred, ...manual, ...retained];
}

function setText(element, text) {
  if (element.textContent !== text) element.textContent = text;
}

// Keep cents together. Very large totals can wrap between thousands groups.
function setSummaryAmount(element, text) {
  if (element.textContent === text) return;
  const parts = text.split(/(?<=,)/);
  element.replaceChildren();
  for (const [index, part] of parts.entries()) {
    if (index) element.append(document.createElement('wbr'));
    element.append(part);
  }
}

// Keep a no-op return from attaching new provenance to a previous purchase that can still be undone.
function sameReturnedPurchase(before, after) {
  if (!before || before.values[0] !== after.values[0] || before.values[1] !== after.values[1]) return false;
  const prior = sheetPricing(before);
  const next = sheetPricing(after);
  if (!next) return !prior;
  if (!prior) {
    const implicitCount = next.count === '' || next.count === before.values[1].trim();
    return implicitCount && !next.basisLabel && !next.checkoutPack && !Object.values(next.prices).some(Boolean);
  }
  return JSON.stringify(prior.purchase) === JSON.stringify(next.purchase) && prior.count === next.count && prior.basisLabel === next.basisLabel && !!prior.checkoutPack === !!next.checkoutPack &&
    ['USD','MXN'].every(code => (prior.prices[code] || '') === (next.prices[code] || ''));
}

export function enhanceEstimate(section) {
  const c = JSON.parse(section.querySelector('[data-trip-copy]').textContent);
  const packSize = basis => basis && basis !== 'pack' ? c.packSize + ' · ' + basis : c.unknownSize;
  const form = section.querySelector('form');
  const list = form.querySelector('[data-trip-rows]');
  const limit = section.querySelector('#trip-limit');
  const currency = section.querySelector('#trip-currency');
  const getRows = () => [...list.querySelectorAll('[data-trip-row]')];
  const note = section.querySelector('[data-entry-note]');
  const returnReview = section.querySelector('[data-return-review]');
  const nameLink = section.querySelector('[data-confirm-name]');
  const jump = section.querySelector('[data-import-price]');
  const useList = section.querySelector('[data-use-checklist]');
  let personalImport = false;
  function offerSavedList() {
    // A direct visit keeps the active estimate intact. Import only after a
    // deliberate choice, through the same path as the grocery list itself.
    const saved = readDraft(worksheetKey('list'));
    useList.hidden = personalImport || !validSheet(saved,'list') || saved.sampleOnly !== false ||
      !saved.rows.some(row => !row.checked && row.values[0].trim());
    if (!useList.hidden) useList.href = location.pathname + '?from=checklist';
  }
  const returnPanel = section.querySelector('[data-return-panel]');
  const returnSave = section.querySelector('[data-return-save]');
  const listKey = worksheetKey('list');
  let reviewedSheet;
  let lastEditedRow;
  let packChoices = new Map();
  const applyPrices = new Set();
  let savedPrices = new Map();
  // A count applies to all currencies. Clearing it cannot invalidate a price
  // already attached to the list or entered in a different currency.
  function missingCount(entry) {
    if (entry.qty.trim()) return false;
    const rowId = entry.listReturn?.rowId || (entry.id.startsWith('sheet:') ? entry.id.slice(6) : 'estimate:' + entry.id);
    return [entry.prices, entry.listReturn?.prices, entry.sheetPricing?.prices, entry.packPrices, savedPrices.get(rowId)]
      .some(prices => prices && Object.values(prices).some(price => typeof price === 'string' && price.trim()));
  }
  function reviewedReturn(sheet) {
    const matches = priceOnlyMatches(sheet, draft, packChoices);
    const rows = draft.rows.filter(entry => !missingCount(entry)).map(entry =>
      applyPrices.has(entry.id) && matches.has(entry.id) ? matches.get(entry.id) : entry);
    return {...returnEstimate(sheet, {...draft, rows}, c.each, packChoices), matches};
  }
  function previewReturn(message = '', changedChoice = '') {
    if (!changedChoice) {
      reviewedSheet = existingDraft(listKey, data => validSheet(data, 'list'));
      savedPrices = new Map((reviewedSheet?.rows || []).map(row => [row.id, sheetPricing(row)?.prices]));
      packChoices = new Map();
      applyPrices.clear();
    }
    const candidates = new Map();
    for (const entry of draft.rows) {
      if (missingCount(entry)) continue;
      const options = packTargets(reviewedSheet && !reviewedSheet.sampleOnly ? reviewedSheet.rows : [], entry);
      if (!options.length) continue;
      candidates.set(entry.id,options);
      const prior = options.find(row => row.id === entry.listReturn?.rowId);
      const suggested = prior || (options.length === 1 && options[0]);
      if (!packChoices.has(entry.id) && suggested && ![...packChoices.values()].includes(suggested.id))
        packChoices.set(entry.id, suggested.id);
    }
    const result = reviewedSheet === undefined ? null : reviewedReturn(reviewedSheet);
    const lines = result?.included || [];
    const entries = new Map(draft.rows.map(entry => [entry.id,entry]));
    // A price-only choice refreshes the preview. Keep approvals for this same
    // snapshot only. Reopening it or finding a newer list clears them.
    const confirmed = new Set(changedChoice
      ? [...returnPanel.querySelectorAll('[data-extra-pack]:checked')].map(box => box.dataset.extraPack)
      : []);
    function allowSave() {
      returnSave.disabled = !lines.length || !!returnPanel.querySelector('[data-extra-pack]:not(:checked)');
    }
    const selection = result?.draft.rows.map(sheetPricing).filter(Boolean) || [];
    const included = new Set(lines.map(line => line.id));
    const shown = new Set();
    const items = lines.map(line => {
      const li = document.createElement('li');
      const unit = line.checkoutPack ? c.units.pack : line.basisLabel;
      const price = line.price === '' ? c.unpriced : money(scaled(line.price, 2), line.currency, section.dataset.locale) + ' / ' + unit;
      const amounts = line.dinnerNeed ? [c.dinnerNeed + ' · ' + line.quantity, c.checkoutQty + ' · ' + (line.count || '—')] : [c.qty + ' · ' + (line.quantity || '—')];
      const name = document.createElement('strong');
      const display = displayPack(line,section.dataset.locale);
      name.textContent = display.name;
      li.append(name);
      if (line.checkoutPack) amounts.push(packSize(line.basisLabel));
      const gap = line.dinnerNeed && line.checkoutPack && dinnerPackNotice(line.quantity,line.basisLabel,line.count,section.dataset.locale);
      const details = line.purchase ? [line.count + ' × ' + display.basisLabel] : [...amounts, price];
      if (gap) details.push(gap.message);
      for (const detail of details.filter(Boolean)) {
        const part = document.createElement('span');
        part.textContent = detail;
        li.append(' ', part);
      }
      if (line.purchase) {
        const receipt = document.createElement('span');
        // The estimate can omit a size that is still on the saved list.
        // Explain that difference before reporting the list's combined total.
        const key = orderKey(line.purchase);
        const firstSize = key && !shown.has(key);
        if (firstSize) {
          for (const row of result.draft.rows) {
            const saved = sheetPricing(row);
            if (orderKey(saved?.purchase) !== key || included.has(saved.purchase.entryId) || !wholePackCount(saved.count)) continue;
            const es = section.dataset.locale === 'es-MX';
            const label = row.picked ? (es ? 'Ya en tu carrito' : 'Already in your cart')
              : row.checked ? (es ? 'Ya en casa' : 'Already at home') : (es ? 'Ya en tu lista' : 'Already on your list');
            const retained = document.createElement('span');
            retained.textContent = label + ' · ' + saved.count + ' × ' + displayPack(saved,section.dataset.locale).basisLabel;
            li.append(retained);
          }
        }
        receipt.textContent = purchaseText(line.purchase,line.count,line.price,line.currency,section.dataset.locale,selection,shown);
        li.append(receipt);
        if (firstSize && shown.has(key)) {
          const pairCost = bothPackPrices(line.purchase, selection, line.currency);
          if (pairCost !== null) {
            const total = document.createElement('span');
            total.dataset.bothSizes = '';
            total.textContent = (section.dataset.locale === 'es-MX'
              ? 'Costo de los dos tamaños en la lista · ' : 'Cost of both sizes on your list · ') +
              money(pairCost, line.currency, section.dataset.locale);
            li.append(total);
          }
        }
      }
      const entry = entries.get(line.id);
      // If there is no reliable purchase target, show similar package rows
      // before putting an additional pack on the existing list.
      if (!candidates.has(line.id) && !entry?.listReturn) {
        const similar = packOverlaps(reviewedSheet, entry);
        if (similar.length) {
          const es = section.dataset.locale === 'es-MX';
          const box = document.createElement('div');
          box.className = 'te-existing';
          const note = document.createElement('strong');
          note.textContent = es ? 'Revisa lo que ya tienes en la lista' : 'Check what’s already on the list';
          box.append(note);
          for (const row of similar) {
            const saved = document.createElement('p');
            saved.textContent = row.values.slice(0,2).filter(Boolean).join(' · ');
            box.append(saved);
          }
          const label = document.createElement('label');
          const check = document.createElement('input');
          check.type = 'checkbox';
          check.dataset.extraPack = line.id;
          check.checked = confirmed.has(line.id);
          check.addEventListener('change', allowSave);
          label.append(check, es ? 'Sí, también necesito estos paquetes de ' + line.name : 'I also need these packs of ' + line.name);
          box.append(label);
          li.append(box);
        }
      }
      if (candidates.has(line.id)) {
        const es = section.dataset.locale === 'es-MX';
        const choices = document.createElement('fieldset');
        choices.dataset.packTarget = line.id;
        const legend = document.createElement('legend');
        legend.textContent = es ? 'Destino en tu lista' : 'Where to save this pack';
        choices.append(legend);
        const options = candidates.get(line.id).map(row => ({
          value:row.id, text:(es ? 'Usar este paquete para ' : 'Use this pack for ') + row.values.filter(Boolean).join(' · '),
        }));
        options.push({value:'',text:es ? 'Agregar un producto por separado' : 'Add a separate item'});
        for (const {value,text} of options) {
          const label = document.createElement('label');
          const radio = document.createElement('input');
          radio.type = 'radio';
          radio.name = 'pack-target-' + line.id;
          radio.value = value;
          radio.checked = (packChoices.get(line.id) || '') === value;
          radio.disabled = !!value && [...packChoices].some(([id,target]) => id !== line.id && target === value);
          radio.addEventListener('change', () => {
            packChoices.set(line.id,value);
            previewReturn('',line.id);
          });
          label.append(radio, ' ' + text);
          choices.append(label);
        }
        li.append(choices);
      }
      return li;
    });
    returnPanel.querySelector('[data-return-lines]').replaceChildren(...items);
    const skipped = result?.skipped || [];
    const skipCopy = section.dataset.locale === 'es-MX' ? {
      duplicate:'Ya está en tu lista. En tu lista del súper, elige «Calcular el costo de esta lista» para revisar el precio.',
      changed:'La lista cambió. Vuelve a calcular el costo desde tu lista actual.',
      invalid:'Revisa la cantidad y el precio.', checked:'Ya está marcado en la lista.',
      picked:'Conservamos lo que ya llevas en el carrito.',
    } : {
      duplicate:'Already on your list. To price it, start an estimate from that list.',
      changed:'The list changed. Estimate again from your current list.',
      invalid:'Check the quantity and price.', checked:'Already checked off on the list.',
      picked:'We kept the amount you already picked.',
    };
    const priceOptions = returnPanel.querySelector('[data-return-prices]');
    priceOptions.replaceChildren();
    const eligible = new Set();
    for (const [id,entry] of result?.matches || []) {
      const es = section.dataset.locale === 'es-MX';
      const label = document.createElement('label');
      const check = document.createElement('input');
      check.type = 'checkbox';
      check.checked = applyPrices.has(id);
      check.dataset.priceOnly = id;
      const amount = format(scaled(entry.prices[draft.currency], 2));
      const product = entry.qty + ' × ' + entry.name;
      const text = es ? 'Guardar solo el precio de ' + product + ' · ' + amount + ' por unidad. Se conserva lo que ya llevas.'
        : 'Save only the price for ' + product + ' · ' + amount + ' each. Keep the amount already picked.';
      check.addEventListener('change', () => {
        if (check.checked) applyPrices.add(id);
        else applyPrices.delete(id);
        previewReturn('', id);
      });
      eligible.add(entry.name.toLowerCase());
      label.append(check, text);
      priceOptions.append(label);
    }
    const reasons = [], existing = [];
    for (const [i,name] of skipped.entries()) {
      if (eligible.has(name.toLowerCase())) existing.push(name);
      else reasons.push(name + ' — ' + skipCopy[result.skipReasons[i]]);
    }
    const messages = [];
    if (reasons.length) messages.push(c.returnSkip + ' · ' + reasons.join(' '));
    if (existing.length) {
      const title = section.dataset.locale === 'es-MX'
        ? (existing.length === 1 ? 'Ya está en tu lista' : 'Ya están en tu lista')
        : 'Already on your list';
      messages.push(title + ' · ' + existing.join(', '));
    }
    setText(returnPanel.querySelector('[data-return-skipped]'), messages.join(' '));
    const cartNote = returnPanel.querySelector('[data-return-cart]');
    if (cartNote) {
      const conflicts = result?.cartConflicts || [];
      cartNote.hidden = !conflicts.length;
      setText(cartNote.querySelector('strong'), conflicts.join(', '));
    }
    const pending = returnPanel.querySelector('[data-return-pending]');
    pending.replaceChildren();
    for (const [i, entry] of draft.rows.entries()) {
      if (entry.example || entry.reviewHold || !entry.name.trim() || !missingCount(entry)) continue;
      const link = document.createElement('a');
      link.href = '#' + list.children[i].querySelector('[data-qty]').id;
      link.textContent = c.missingCount + ' · ' + entry.name;
      pending.append(link);
    }
    const empty = !lines.length && !pending.childElementCount && !skipped.length;
    setText(returnPanel.querySelector('[data-return-message]'), message || (!result ? c.returnError : empty ? c.returnNone : ''));
    allowSave();
    returnPanel.hidden = false;
    returnReview.setAttribute('aria-expanded', 'true');
    if (changedChoice) {
      [...returnPanel.querySelectorAll('[data-price-only]')].find(el => el.dataset.priceOnly === changedChoice)?.focus({preventScroll:true});
      [...returnPanel.querySelectorAll('[data-pack-target]')].find(el => el.dataset.packTarget === changedChoice)?.querySelector(':checked')?.focus({preventScroll:true});
      return;
    }
    returnPanel.querySelector('h3').focus({preventScroll:true});
    returnPanel.scrollIntoView({block:'start'});
  }
  returnReview.addEventListener('click', () => previewReturn());
  returnPanel.querySelector('[data-return-cancel]').addEventListener('click', () => {
    returnPanel.hidden = true;
    returnReview.setAttribute('aria-expanded', 'false');
    const firstPersonal = draft.rows.findIndex(entry => !entry.example && entry.name.trim() && !entry.reviewHold);
    const row = lastEditedRow?.isConnected ? lastEditedRow : getRows()[firstPersonal];
    const target = row?.querySelector('[data-price]') || returnReview;
    target.focus({preventScroll:true});
    target.scrollIntoView({block:'center'});
  });
  function saveReturn() {
    if (returnPanel.hidden || returnSave.disabled) return;
    const current = existingDraft(listKey, data => validSheet(data, 'list'));
    if (current === undefined || JSON.stringify(current) !== JSON.stringify(reviewedSheet)) {
      previewReturn(c.returnChanged);
      return;
    }
    const result = reviewedReturn(current);
    if (result.included.length) {
      const prior = new Map((current?.rows || []).map(row => [row.id,row]));
      result.draft.rows = result.draft.rows.map(row => sameReturnedPurchase(prior.get(row.id),row) ? prior.get(row.id) : row);
      delete result.draft.planReview;
      result.draft.importReceipt = listTransferReceipt(current,result.draft,'estimate',section.dataset.locale,result.skipped);
      if (result.skipReasons.includes('duplicate')) result.draft.importReceipt.skippedExisting = true;
    }
    if (result.included.length && saveDraft(listKey, result.draft)) {
      // Bind the estimator row to the list only after the reviewed save
      // succeeded. Repeat estimates reuse this row instead of charging twice.
      draft.rows = draft.rows.map(row => applyPrices.has(row.id) && result.matches.has(row.id)
        ? result.matches.get(row.id) : row);
      const byId = new Map(draft.rows.map(row => [row.id,row]));
      for (const {id,baseline} of result.included) byId.get(id).listReturn = baseline;
      persist();
      location.assign(returnSave.dataset.listUrl);
    } else setText(returnPanel.querySelector('[data-return-message]'), c.returnError);
  }
  returnSave.addEventListener('click', () => {
    if (navigator.locks) navigator.locks.request(listKey, saveReturn);
    else saveReturn();
  });
  const printed = section.querySelector('[data-trip-static]');
  const add = form.querySelector('[data-add]');
  const format = (cents) => money(cents, currency.value, section.dataset.locale);
  const status = section.querySelector('#trip-announcement');
  status.setAttribute('role', 'status');
  status.setAttribute('data-trip-status', '');
  const missingNote = section.querySelector('[data-missing]');
  const firstUnresolved = section.querySelector('[data-first-unresolved]');
  const storageNote = section.querySelector('[data-storage-note]');
  const defaultCode = currency.value;
  const comparisonLink = section.closest('.trip-page').querySelector('[data-second-store]');
  const exampleLinkLabel = comparisonLink.firstElementChild.textContent;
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
  // Translate only the comparison's generated size. The draft and its
  // source name stay in the original language for price and edit checks.
  function packDisplay(entry) {
    const {name, basisLabel, sourceQty, sheetPricing, packSource} = entry;
    const purchase = sheetPricing?.purchase ?? (packSource?.purchase && {...packSource.purchase,entryId:entry.id});
    if (!purchase) return {name, basisLabel, quantity:sourceQty};
    const source = sheetPricing?.purchase ? entry.sourceName : packSource.name;
    const view = displayPack({name:source, basisLabel, purchase}, section.dataset.locale, sourceQty);
    if (name !== source) view.name = name;
    else if (source === purchase.product + ' · ' + basisLabel) view.name = purchase.product + ' · ' + view.basisLabel;
    return view;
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
    row.querySelector('[data-item]').value = packDisplay(entry).name;
    row.querySelector('[data-qty]').value = entry.qty;
    row.querySelector('[data-known-pack-size]').value = entry.checkoutPack && entry.basisLabel !== 'pack' ? entry.basisLabel || '' : '';
    row.querySelector('[data-price]').value = entry.prices[draft.currency] ?? '';
    row.querySelector('[data-code]').textContent = draft.currency;
    showPriceBasis(row, entry);
    list.append(row);
    return row;
  }
  function showPriceBasis(row, entry) {
    const review = row.querySelector('[data-row-review]');
    review.hidden = !entry.reviewHold;
    setText(review.querySelector('p'), entry.replacedBasis ? c.changedBasis : c.extra);
    const controls = row.querySelector('[data-source-controls]');
    const pack = row.querySelector('[data-checkout-pack]');
    const sourceLabel = entry.dinnerNeed ? c.dinnerNeed : c.sourceQty;
    const options = priceOptions(entry.sourceQty);
    const [basis, metric] = options;
    const selected = options.find(option => option.unit === entry.priceBasis);
    const converted = metric && !entry.checkoutPack && (entry.basisLabel
      ? entry.basisLabel === metric.symbol : selected === metric);
    const qtyLabel = entry.dinnerNeed ? c.checkoutQty : c.qty;
    setText(row.querySelector('label[for$="-qty"]'), converted ? qtyLabel + ' (' + metric.symbol + ')' : qtyLabel);
    const metricButton = row.querySelector('[data-metric-price]');
    metricButton.hidden = !metric || !!selected || !!entry.basisLabel || !!entry.checkoutPack;
    if (!metricButton.hidden) setText(metricButton, c.confirmUnit.replace('{unit}', c.units[metric.unit]));
    pack.hidden = !entry.dinnerNeed;
    row.querySelector('[data-pack-size-field]').hidden = !entry.checkoutPack;
    if (!pack.hidden) {
      pack.setAttribute('aria-pressed', String(!!entry.checkoutPack));
      setText(pack, c.packChoice);
    }
    if (entry.basisLabel || entry.checkoutPack) {
      controls.hidden = false;
      const view = packDisplay(entry);
      const label = c.unitPrice.replace('{unit}', entry.checkoutPack ? c.units.pack : converted ? c.units[metric.unit] : view.basisLabel);
      setText(row.querySelector('[data-source-qty]'), (view.quantity ? sourceLabel + ' · ' + view.quantity + '. ' : '') + (entry.checkoutPack ? packSize(entry.basisLabel) : label));
      setText(row.querySelector('[data-price-label]'), label);
      row.querySelector('[data-price-basis]').hidden = true;
      return;
    }
    controls.hidden = entry.sourceQty === undefined || (!entry.dinnerNeed && scaled(entry.sourceQty, 6) > 0n);
    if (controls.hidden) return;
    const unit = basis ? c.units[(selected || basis).unit] : '';
    const original = sourceLabel + ' · ' + (entry.sourceQty || c.emptyQty) +
      (metric && (!selected || converted) ? ' = ' + metric.qty + ' ' + metric.symbol : '');
    const help = metric ? c.metricReview : basis ? c.quantityReview.replace('{unit}', unit).replace('{qty}', basis.qty) : c.unknownUnit;
    setText(row.querySelector('[data-source-qty]'), selected ? original : original + '. ' + help);
    setText(row.querySelector('[data-price-label]'), selected ? c.unitPrice.replace('{unit}', unit) : c.price);
    const button = row.querySelector('[data-price-basis]');
    button.hidden = !basis;
    if (basis) setText(button, selected ? c.otherUnit : c.confirmUnit.replace('{unit}', unit));
  }
  const parked = section.querySelector('[data-earlier]');
  const switchScope = parked.querySelector('button');
  function showScope() {
    const extras = earlierRows(draft).filter(row => !draft.rows.some(active => active.id === row.id));
    const included = draft.rows.filter(row => row.earlierItem);
    const items = [...included,...extras];
    parked.hidden = !items.length;
    if (!items.length) return;
    const together = !!included.length;
    const totals = estimateTrip(items.map(row => ({qty:row.qty, price:row.prices[draft.currency], shelfPack:isShelfPack(row)})), '');
    setText(parked.querySelector('strong'), together ? c.combined : c.thisList);
    setText(switchScope, together ? c.excludeEarlier : c.includeEarlier);
    setText(parked.querySelector('summary'), c.earlier + ' · ' + format(totals.subtotal) +
      (totals.lines.some(line => line.cents === null) ? ' · ' + c.partial : ''));
    parked.querySelector('ul').replaceChildren(...items.map((entry,i) => {
      const item = document.createElement('li');
      const cents = totals.lines[i].cents;
      item.textContent = [entry.name || c.item, entry.qty, entry.basisLabel, cents === null ? c.unpriced : format(cents)].filter(Boolean).join(' · ');
      return item;
    }));
  }
  switchScope.addEventListener('click', () => {
    const included = draft.rows.filter(row => row.earlierItem);
    if (included.length) {
      draft.earlier = included.map(({earlierItem, ...entry}) => entry);
      draft.rows = draft.rows.filter(row => !row.earlierItem);
    } else {
      draft.rows.push(...earlierRows(draft).filter(row => !draft.rows.some(active => active.id === row.id))
        .map(entry => ({...entry, earlierItem:true})));
      draft.earlier = [];
    }
    lastEditedRow = null;
    showDraft();
    persist();
  });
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
    render(true);
  }
  function render(announceNow = false) {
    showScope();
    returnReview.hidden = !draft.rows.some(entry => !entry.example && entry.name.trim());
    returnPanel.hidden = true;
    returnReview.setAttribute('aria-expanded', 'false');
    const rows = getRows();
    const values = rows.map((row,i) => ({
      shelfPack: isShelfPack(draft.rows[i]),
      name: row.querySelector('[data-item]').value.trim(),
      qty: row.querySelector('[data-qty]').value,
      price: row.querySelector('[data-price]').value,
    }));
    const result = estimateTrip(values.map((value,i) => draft.rows[i].reviewHold ? {...value, price:''} : value), limit.value);
    const mixed = draft.rows.some(entry => entry.example) && draft.rows.some(entry => !entry.example && !entry.reviewHold);
    const sampleAmount = result.lines.reduce((sum,line,i) => sum + (draft.rows[i].example ? line.cents ?? 0n : 0n),0n);
    const exampleNote = mixed ? c.sampleAmount.replace('{amount}', format(sampleAmount)) : '';
    const exampleShare = returnPanel.querySelector('[data-example-share]');
    exampleShare.hidden = !mixed;
    setText(exampleShare,exampleNote);
    const selection = draft.rows.map((entry,i) => {
      const source = entry.sheetPricing?.purchase || entry.packSource?.purchase;
      const confirmed = entryPurchase(entry);
      const pendingName = !!source && !confirmed && !entry.reviewHold;
      return {pendingName, count:values[i].qty, purchase:entry.reviewHold ? null :
        confirmed || (source ? {...source,entryId:entry.id} : null)};
    });
    const firstChange = selection.findIndex(item => item.pendingName);
    returnReview.disabled = firstChange !== -1;
    nameLink.hidden = firstChange === -1;
    if (!nameLink.hidden) nameLink.href = '#' + rows[firstChange].querySelector('[data-item]').id;
    const missing = [], incomplete = [], short = [];
    let proposal;
    const warned = new Set();
    const printedOrders = new Set();
    const printRows = document.createDocumentFragment();
    const priced = document.createDocumentFragment();
    for (const [i, row] of rows.entries()) {
      const { name, qty } = values[i];
      const warning = row.querySelector('[data-pack-gap]');
      warning.hidden = true;
      const offer = row.querySelector('[data-proposed-packs]');
      offer.hidden = true;
      offer.dataset.proposedPacks = '';
      const question = row.querySelector('[data-pack-name]');
      const nameField = row.querySelector('[data-item]');
      question.hidden = !selection[i].pendingName;
      if (question.hidden) nameField.removeAttribute('aria-describedby');
      else {
        // A renamed pack can be the same purchase. Until the shopper
        // decides, keep the original need visible and block a false surplus.
        const entry = draft.rows[i];
        const origin = entry.sheetPricing?.purchase ? entry.sourceName : entry.packSource.name;
        const prompt = question.querySelector('p');
        setText(prompt, c.renamePack.replace('{pack}', () => origin));
        nameField.setAttribute('aria-describedby', prompt.id);
        question.querySelector('[data-keep-pack]').disabled = !name;
        question.querySelector('[data-different-pack]').disabled = !name;
        short.push({label:(name || origin) + ' · ' + c.checkName, field:nameField});
      }
      if (draft.rows[i].reviewHold) {
        row.querySelector('legend').textContent = c.item + ' ' + (i + 1);
        row.querySelector('[data-line-total]').textContent = c.excluded;
        row.querySelector('[data-remove]').setAttribute('aria-label', c.remove + ' ' + name);
        continue;
      }
      const { validQuantity, unitPrice, invalidPrice, cents } = result.lines[i];
      const id = c.item + ' ' + (i + 1) + (draft.rows[i].earlierItem ? ' · ' + c.earlier : '') +
        (mixed && draft.rows[i].example ? ' · ' + c.sampleMark : '');
      const label = name || id;
      const marked = mixed && draft.rows[i].example ? label + ' · ' + c.sampleMark : label;
      const pendingSource = !qty && !row.querySelector('[data-source-controls]').hidden;
      const invalidPack = values[i].shelfPack && qty.trim() !== '' && !validQuantity;
      const quantityMessage = pendingSource ? c.pendingQty : c.invalidQty;
      const lineTotal = cents !== null ? format(cents) : unitPrice === null ? c.unpriced : quantityMessage;
      if (unitPrice === null) missing.push({label, field: row.querySelector('[data-price]')});
      if (!validQuantity) incomplete.push({label, field: row.querySelector('[data-qty]')});
      markError(row.querySelector('[data-price]'), invalidPrice ? c.priceError : '');
      const needsCount = pendingSource && unitPrice !== null;
      markError(row.querySelector('[data-qty]'), invalidPack ? c.wholePack : needsCount ? c.needsQty : validQuantity || pendingSource ? '' : c.qtyError);
      row.querySelector('legend').textContent = id;
      row.querySelector('[data-remove]').setAttribute('aria-label', c.remove + ' ' + label);
      row.querySelector('[data-line-total]').textContent = lineTotal;
      if (cents !== null) {
        const item = document.createElement('li');
        const title = document.createElement('span');
        const calculation = document.createElement('b');
        title.textContent = marked;
        const exact = scaled(qty, 6) * unitPrice % quantityScale === 0n;
        calculation.textContent = qty.trim() + ' × ' + format(unitPrice) + (exact ? ' = ' : ' ≈ ') + lineTotal;
        item.append(title, ' ', calculation);
        priced.append(item);
      }

      const tr = document.createElement('tr');
      const original = row.querySelector('[data-source-controls]');
      const entry = draft.rows[i];
      const purchase = selection[i].purchase;
      const mix = purchase?.mix;
      if (entry.dinnerNeed && entry.checkoutPack && !qty.trim() && !entry.reviewHold && !selection[i].pendingName) {
        const packs = proposedDinnerPacks(entry.sourceQty, entry.basisLabel);
        if (packs && packs.length <= row.querySelector('[data-qty]').maxLength) {
          const cost = unitPrice === null ? null : unitPrice * BigInt(packs);
          const es = section.dataset.locale === 'es-MX';
          const unit = packs === '1' ? (es ? ' paquete' : ' pack') : (es ? ' paquetes' : ' packs');
          const label = (es ? 'Usar ' : 'Use ') + packs + unit + (cost === null ? '' : ' · ' + format(cost));
          offer.dataset.proposedPacks = packs;
          offer.hidden = false;
          setText(offer, label);
          proposal = {offer, cost, label};
        }
      }
      const measuredGap = entry.dinnerNeed && entry.checkoutPack
        ? dinnerPackNotice(entry.sourceQty, entry.basisLabel, qty, section.dataset.locale)
        : purchaseGap(purchase,qty,section.dataset.locale,selection);
      // Keep the cost of a real short order, but never display a fractional
      // sealed pack as money spent. A correction always needs an explicit tap.
      const gap = invalidPack ? {message:c.wholePack, total:measuredGap?.total} : measuredGap;
      if (gap) {
        const es = section.dataset.locale === 'es-MX';
        const fix = warning.querySelector('button');
        const field = row.querySelector(gap.total ? '[data-qty]' : '[data-known-pack-size]');
        warning.hidden = false;
        const correction = section.dataset.locale === 'es-MX'
          ? 'Para cubrir lo que necesitas' : 'To cover the amount you need';
        setText(warning.querySelector('p'), invalidPack ? correction : gap.message);
        if (invalidPack && !gap.total) warning.hidden = true;
        fix.hidden = !gap.total || gap.total.length > field.maxLength;
        fix.dataset.coverDinner = gap.total || '';
        if (!fix.hidden) {
          const cost = unitPrice === null ? '' : ' · ' + (mix ? (es ? 'Este tamaño ' : 'This size ') : '') + format(unitPrice * BigInt(gap.total));
          setText(fix, (es ? 'Usar ' : 'Use ') + gap.total +
            (gap.total === '1' ? (es ? ' paquete' : ' pack') : (es ? ' paquetes' : ' packs')) + cost);
        }
        if (invalidPack || !mix || !warned.has(mix)) {
          short.push({label: label + ' · ' + gap.message.replace(/\.$/, ''), field:invalidPack ? row.querySelector('[data-qty]') : field});
          if (mix && !invalidPack) warned.add(mix);
        }
      }
      const printQty = entry.dinnerNeed ? [c.dinnerNeed + ' · ' + (entry.sourceQty || c.emptyQty), c.checkoutQty + ' · ' + (qty || '—'),
        entry.checkoutPack ? packSize(entry.basisLabel) : '',gap?.message].filter(Boolean).join(' / ') : original.hidden ? (qty || '—') : (qty || '—') + ' (' + (draft.rows[i].sourceQty || c.emptyQty) + ')';
      // A direct comparison has purchase measurements, not a typed list
      // quantity. Keep the count per size and show shared coverage once.
      const display = displayPack({name:purchase ? entry.name : marked, purchase, basisLabel:entry.basisLabel},section.dataset.locale);
      const printedCount = purchase && validQuantity
        ? [qty + ' × ' + display.basisLabel, purchaseCoverage(purchase,qty,section.dataset.locale,selection,printedOrders),
            selection[i].pendingName ? c.checkName : ''].filter(Boolean).join(' / ')
        : entry.dinnerNeed || !gap ? printQty : printQty + ' / ' + gap.message;
      const unitLabel = row.querySelector('[data-price-label]').textContent;
      let printPrice = unitPrice === null ? c.unpriced : format(unitPrice);
      if (unitPrice !== null && unitLabel !== c.price) {
        const caption = purchase && validQuantity ? c.unitPrice.replace('{unit}', c.units.pack) : unitLabel;
        printPrice = caption + ' · ' + printPrice;
      }
      for (const [col, value] of [display.name, printedCount, printPrice, lineTotal].entries()) {
        const cell = document.createElement(col === 0 ? 'th' : 'td');
        if (col === 0) cell.scope = 'row';
        cell.textContent = value;
        tr.append(cell);
      }
      printRows.append(tr);
    }
    const count = priced.childElementCount;
    const total = printRows.childElementCount;
    // Transfer only a fully priced, identified list; held rows need a decision first.
    const completeList = total > 0 && count === total && draft.rows.every(row => row.name.trim() && !row.reviewHold)
      && draft.rows.some(row => !row.example);
    const amount = (result.subtotal / 100n) + '.' + String(result.subtotal % 100n).padStart(2, '0');
    const sameCurrency = draft.currency === defaultCode;
    const canCompare = completeList && !short.length && sameCurrency && amount.length <= 24;
    comparisonLink.hash = canCompare ? 'estimate=' + draft.currency + ',' + amount + (mixed ? ',sample' : '') : 'worked-example';
    const linkLabel = canCompare ? comparisonLink.dataset.compare.replace('{amount}', format(result.subtotal))
      : sameCurrency ? exampleLinkLabel : comparisonLink.dataset.currencyNote.replace('{code}', draft.currency);
    setText(comparisonLink.firstElementChild, canCompare && mixed ? c.sampleMark + ' · ' + linkLabel : linkLabel);
    const included = !count ? c.noneIncluded : total === 1 ? c.includedOne
      : c.included.replace('{count}', count).replace('{total}', total);
    const details = section.querySelector('[data-priced-details]');
    details.hidden = !count;
    section.querySelector('[data-none-included]').hidden = Boolean(count || incomplete.length);
    setText(details.querySelector('[data-included]'), included);
    details.querySelector('[data-priced-lines]').replaceChildren(priced);
    // Quote a projected budget only if the proposed pack is the last
    // unresolved line. The displayed subtotal still uses confirmed counts.
    if (proposal && proposal.cost !== null && result.balance !== null && incomplete.length === 1 &&
        !missing.length && !short.length && !mixed && !draft.rows.some(entry => entry.reviewHold || entry.example)) {
      const remaining = result.balance - proposal.cost;
      const caption = remaining >= 0n ? c.available : c.over;
      setText(proposal.offer, proposal.label + ' · ' + caption + ' ' + format(remaining >= 0n ? remaining : -remaining));
    }
    const invalidLimit = result.cap === null && limit.value.trim() !== '';
    markError(limit, invalidLimit ? c.priceError : '');
    const under = result.balance === null || result.balance >= 0n;
    section.querySelector('#trip-total').toggleAttribute('data-over-budget', !under);
    // The visual gauge mirrors the exact amounts below. A zero limit has no ratio.
    const spent = section.querySelector('.te-spent');
    section.querySelector('#trip-total').toggleAttribute('data-short-pack', short.length > 0);
    spent.hidden = !result.cap || !!short.length;
    if (result.cap) {
      spent.max = Number(result.cap);
      spent.value = Number(under ? result.subtotal : result.cap);
    }
    const balanceKey = under ? 'available' : 'over';
    let label = c[balanceKey];
    if (result.balance !== null && (missing.length || incomplete.length)) {
      label = under && !missing.length ? c.beforeIncomplete : c[balanceKey + 'Partial'];
    }
    const balance = result.balance === null ? '' : format(under ? result.balance : -result.balance);
    const shownLimit = result.cap === null ? (invalidLimit ? '—' : c.noLimit) : format(result.cap);
    setSummaryAmount(section.querySelector('[data-summary-limit]'), shownLimit);
    setSummaryAmount(section.querySelector('[data-subtotal]'), format(result.subtotal));
    setSummaryAmount(section.querySelector('[data-editor-subtotal]'), format(result.subtotal));
    setSummaryAmount(section.querySelector('[data-entry-subtotal]'), format(result.subtotal));
    // An unconfirmed purchase is different from a confirmed free item.
    const pending = !count && incomplete.length > 0 &&
      (missing.length < total || list.querySelector('[data-price-basis]:not([hidden])') !== null);
    for (const field of section.querySelectorAll('[data-cost-label]')) {
      setText(field, pending ? c.pendingSubtotal : field.tagName === 'DT' ? c.known : 'Subtotal');
    }
    for (const amount of section.querySelectorAll('[data-subtotal], [data-editor-subtotal], [data-entry-subtotal]')) {
      amount.hidden = pending;
    }
    if (pending) spent.hidden = true;
    setText(section.querySelector('#trip-summary-heading'), result.cap === null ? c.costHeading : c.summaryHeading);
    section.querySelector('[data-budget-balance]').hidden = result.balance === null || (short.length > 0 && under);
    setText(section.querySelector('[data-balance-label]'), label);
    setSummaryAmount(section.querySelector('[data-balance]'), balance);
    const messages = document.createDocumentFragment();
    function appendFields(message, fields, direct = false) {
      messages.append(message + (direct ? ' ' : ' ('));
      for (const [i, item] of fields.entries()) {
        if (i) messages.append(', ');
        const link = document.createElement('a');
        link.href = '#' + item.field.id;
        link.textContent = item.label;
        link.setAttribute('aria-label', message + ' · ' + item.label);
        messages.append(link);
      }
      messages.append(direct ? '.' : ').');
    }
    const message = missing.length === 1 ? c.missingOne : c.missingMany.replace('{n}', missing.length);
    const packNote = section.dataset.locale === 'es-MX' ? 'Revisa los paquetes.' : 'Check pack quantities.';
    // The origin of a price is independent of whether a price is missing.
    for (const sample of section.querySelectorAll('[data-subtotal-example]')) {
      sample.hidden = !mixed;
      setText(sample, mixed ? (section.dataset.locale === 'es-MX' ? 'Ejemplos incluidos · ' : 'Examples included · ') + format(sampleAmount) : '');
    }
    const subtotalNote = [missing.length ? message : '', short.length ? packNote : ''].filter(Boolean).join(' ');
    for (const note of section.querySelectorAll('[data-subtotal-missing]')) {
      note.hidden = !subtotalNote;
      setText(note, subtotalNote);
    }
    if (missing.length) {
      appendFields(message, missing);
    }
    if (incomplete.length) {
      if (missing.length) messages.append(' ');
      appendFields(c.incomplete, incomplete, true);
    }
    if (short.length) {
      if (messages.hasChildNodes()) messages.append(' ');
      appendFields(section.dataset.locale === 'es-MX' ? 'Revisa los paquetes de' : 'Check packs for', short, true);
    }
    if (mixed) messages.append((messages.hasChildNodes() ? ' ' : '') + exampleNote);
    if (!messages.hasChildNodes()) messages.append(total ? c.complete : c.noItems);
    missingNote.replaceChildren(messages);
    const next = missing[0] || incomplete[0] || short[0];
    const price = missing[0]?.field || rows[0]?.querySelector('[data-price]');
    jump.hidden = !personalImport || !price;
    if (!jump.hidden) jump.href = '#' + price.id;
    firstUnresolved.hidden = !next;
    if (next) {
      firstUnresolved.href = '#' + next.field.id;
      setText(firstUnresolved, missing.length ? c.reviewPrices : c.reviewQuantity);
    }
    const detail = missingNote.textContent;
    const budget = result.balance === null ? (invalidLimit ? c.priceError : c.noLimit) :
      short.length && under ? shownLimit : label + ' ' + balance;
    const summary = pending ? [c.pendingSubtotal, budget, detail].join('. ')
      : [c.known + ' ' + format(result.subtotal), budget, included, detail].join('. ');
    clearTimeout(announcement);
    if (announceNow || !status.textContent) setText(status, summary);
    else if (status.textContent !== summary) announcement = setTimeout(() => setText(status, summary), 350);
    printed.querySelector('tbody').replaceChildren(printRows);
    printed.querySelector('[data-print-limit]').textContent = shownLimit;
  }
  form.addEventListener('submit', (event) => { event.preventDefault(); render(); });
  section.addEventListener('click', event => {
    if (!event.target.closest('.te-result, [data-import-price], [data-confirm-name]')) return;
    const link = event.target.closest('a[href^="#trip-"]');
    if (!link || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
    const field = document.getElementById(link.hash.slice(1));
    if (!field || !list.contains(field)) return;
    event.preventDefault();
    if (location.hash !== link.hash) history.pushState(history.state, '', link.hash);
    field.focus();
    if (event.target.closest('[data-import-price], [data-confirm-name]'))
      field.scrollIntoView({block:'center',behavior:'instant'});
  });
  section.addEventListener('input', ({ target }) => {
    if (target === currency) return;
    // A single comma with one or two trailing digits is an unambiguous
    // decimal price. Never interpret a thousands separator as a decimal.
    if ((target === limit || target.matches('[data-price]')) && /^\d+,\d{1,2}$/.test(target.value)) {
      const caret = target.selectionStart;
      target.value = target.value.replace(',', '.');
      target.setSelectionRange(caret, caret);
    }
    if (target === limit) draft.limits[draft.currency] = target.value;
    else {
      const entry = draft.rows.find(row => row.id === target.closest('[data-trip-row]')?.dataset.rowId);
      if (!entry) return;
      lastEditedRow = target.closest('[data-trip-row]');
      if (entry.example) entry.example = false;
      if (target.matches('[data-item]')) entry.name = target.value;
      if (target.matches('[data-qty]')) entry.qty = target.value;
      if (target.matches('[data-price]')) entry.prices[draft.currency] = target.value;
      if (target.matches('[data-known-pack-size]')) {
        const size = target.value.trim() || 'pack';
        if (entry.basisLabel !== size) {
          // Only the current currency’s shelf price is being described in this editor.
          entry.prices = {[draft.currency]:entry.prices[draft.currency] ?? ''};
          entry.basisLabel = size;
          showPriceBasis(target.closest('[data-trip-row]'), entry);
        }
      }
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
    if (target.closest('[data-pack-name] button')) {
      const row = target.closest('[data-trip-row]');
      const index = draft.rows.findIndex(item => item.id === row.dataset.rowId);
      const entry = draft.rows[index];
      if (!entry || row.querySelector('[data-pack-name]').hidden) return;
      if (target.matches('[data-undo-name]')) {
        entry.name = entry.sheetPricing?.purchase ? entry.sourceName : entry.packSource.name;
        row.querySelector('[data-item]').value = packDisplay(entry).name;
        delete entry.keepPackName;
      } else if (target.matches('[data-keep-pack]')) {
        entry.keepPackName = entry.name;
      } else if (target.matches('[data-different-pack]')) {
        // A different grocery must not overwrite the old list item or
        // inherit its shelf price, size or price in the other currency.
        draft.rows[index] = {id:crypto.randomUUID(),fieldNumber:entry.fieldNumber,name:entry.name,qty:'',prices:{}};
        persist();
        showDraft();
        getRows()[index].querySelector('[data-qty]').focus();
        return;
      }
      persist();
      render();
      row.querySelector('[data-item]').focus();
      return;
    }
    const cover = target.closest('[data-cover-dinner], [data-proposed-packs]');
    const proposed = cover?.dataset.coverDinner || cover?.dataset.proposedPacks;
    if (cover && !cover.hidden && proposed) {
      const quantity = cover.closest('[data-trip-row]').querySelector('[data-qty]');
      quantity.value = proposed;
      quantity.dispatchEvent(new Event('input',{bubbles:true}));
      quantity.focus({preventScroll:true});
      return;
    }
    const keep = target.closest('[data-include-separate]');
    if (keep) {
      const row = keep.closest('[data-trip-row]');
      const entry = draft.rows.find(item => item.id === row.dataset.rowId);
      entry.reviewDecision = entry.name.trim().toLocaleLowerCase();
      entry.reviewHold = false;
      showPriceBasis(row, entry);
      persist();
      render();
      row.querySelector('[data-item]').focus();
      return;
    }
    const pack = target.closest('[data-checkout-pack]');
    if (pack) {
      const row = pack.closest('[data-trip-row]');
      const entry = draft.rows.find(item => item.id === row.dataset.rowId);
      if (entry.priceBasis || entry.basisLabel || entry.checkoutPack) {
        entry.prices = {};
        entry.qty = '';
      }
      row.querySelector('[data-known-pack-size]').value = '';
      entry.checkoutPack = !entry.checkoutPack;
      entry.basisLabel = entry.checkoutPack ? 'pack' : '';
      delete entry.priceBasis;
      delete entry.unitLabel;
      delete entry.sourceCount;
      row.querySelector('[data-qty]').value = entry.qty;
      row.querySelector('[data-price]').value = entry.prices[draft.currency] ?? '';
      showPriceBasis(row, entry);
      persist();
      render();
      row.querySelector('[data-qty]').focus();
      return;
    }
    const basisButton = target.closest('[data-price-basis], [data-metric-price]');
    if (basisButton) {
      const row = basisButton.closest('[data-trip-row]');
      const entry = draft.rows.find(item => item.id === row.dataset.rowId);
      const options = priceOptions(entry.sourceQty);
      const basis = options[basisButton.matches('[data-metric-price]') ? 1 : 0];
      if (!basis) return;
      const confirmed = options.some(option => option.unit === entry.priceBasis);
      // A price entered for a different pack size cannot be reused for this unit.
      if (confirmed || entry.qty) entry.prices = {};
      entry.qty = confirmed ? '' : basis.qty;
      if (confirmed) delete entry.priceBasis;
      else entry.priceBasis = basis.unit;
      entry.unitLabel = confirmed ? '' : basis.symbol || c.units[basis.unit];
      entry.sourceCount = confirmed ? '' : basis.qty;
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
  window.addEventListener('storage', event => {
    if (event.key === tripKey || event.key === null) refresh();
    if (event.key === listKey || event.key === null) offerSavedList();
  });
  window.addEventListener('pageshow', event => { if (event.persisted) refresh(); });
  form.querySelector('[data-print-trip]').addEventListener('click', () => window.print());
  const saved = restore();
  if (saved) setText(note, c.entered);
  const url = new URL(location.href);
  if (url.searchParams.get('from') === 'checklist') {
    const sheet = readDraft(worksheetKey('list'));
    if (validSheet(sheet, 'list')) {
      personalImport = !sheet.sampleOnly;
      draft = scopeWorksheet(saved ? draft : {...draft, rows:[]}, sheet.rows);
      if (!saved) {
        draft.limits = {};
        const codes = [...new Set(sheet.rows.flatMap(row => Object.keys(sheetPricing(row)?.prices || {})))];
        if (codes.length === 1) draft.currency = codes[0];
      }
      persist();
      setText(note, (sheet.sampleOnly ? c.importedSample : c.imported) + (draft.rows.some(row => row.reviewHold) ? ' ' + c.reviewExtra : ''));
    }
    url.searchParams.delete('from');
    history.replaceState(history.state, '', url);
  }
  showDraft();
  offerSavedList();
  form.inert = false;
  section.querySelector('.te-settings').inert = false;
  firstUnresolved.inert = false;
  section.dataset.enhanced = 'true';
  const linkedField = document.getElementById(location.hash.slice(1));
  if (linkedField && list.contains(linkedField)) linkedField.focus();
}

if (typeof document !== 'undefined') document.querySelectorAll('#trip-estimator').forEach(enhanceEstimate);
