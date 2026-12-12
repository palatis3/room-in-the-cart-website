import {itemKey} from './list-quantities.mjs';
import {listPackNeed, purchaseAmounts} from './pack-amounts.mjs';

// Keep the checkout quantity separate from the ingredient amount (e.g. 2 × 12 oz).
const currencyCodes = ['USD', 'MXN'];
const validCount = value => typeof value === 'string' && value.length <= 24 && /^(?:\d+(?:\.\d{0,6})?|\.\d{1,6})$/.test(value) && Number(value) > 0;
const validPrice = value => typeof value === 'string' && (value === '' || /^(?:\d+(?:\.\d{0,2})?|\.\d{1,2})$/.test(value));
const validPrices = prices => prices && typeof prices === 'object' && !Array.isArray(prices) &&
  Object.entries(prices).every(([currency, price]) => currencyCodes.includes(currency) && validPrice(price));

export function sheetPricing(row) {
  const p = row.pricing;
  return p && p.name === row.values[0].trim() && p.quantity === row.values[1].trim() &&
    (p.count === '' || validCount(p.count)) && typeof p.basisLabel === 'string' && validPrices(p.prices) ? p : null;
}

export function syncPlanPricing(row, line) {
  const s = line.pricing;
  if (!s || !validCount(s.count) || !validPrice(s.price) || !currencyCodes.includes(s.currency) ||
      typeof s.basisLabel !== 'string' || row.values[0].trim() !== line.name || row.values[1].trim() !== line.quantity) return;
  const old = row.pricing;
  const sameBasis = old?.name === line.name && old.basisLabel === s.basisLabel;
  const prices = sameBasis ? {...old.prices} : {};
  // A later estimate can override a weekly shelf price, including clearing it.
  if (!sameBasis || prices[s.currency] === undefined || prices[s.currency] === old.planSource?.price) prices[s.currency] = s.price;
  const count = sameBasis && old.planSource && old.count !== old.planSource.count ? old.count : s.count;
  row.pricing = {name:line.name, quantity:line.quantity, count, basisLabel:s.basisLabel, prices, planSource:{...s}};
}

export function validTrip(draft) {
  return currencyCodes.includes(draft?.currency) && draft.limits &&
    Array.isArray(draft.rows) && new Set(draft.rows.map(r => r?.id)).size === draft.rows.length &&
    draft.rows.every(r => typeof r?.id === 'string' && typeof r.name === 'string' && typeof r.qty === 'string' &&
      r.prices && currencyCodes.every(code => r.prices[code] === undefined || typeof r.prices[code] === 'string')) &&
    currencyCodes.every(code => draft.limits[code] === undefined || typeof draft.limits[code] === 'string');
}

export function mergePackEstimate(previous, lines) {
  if (!Array.isArray(lines) || !lines.length || new Set(lines.map(s => s.id)).size !== lines.length ||
      lines.some(s => typeof s.id !== 'string' || !s.id || typeof s.name !== 'string' || !s.name.trim() ||
        typeof s.basisLabel !== 'string' || !s.basisLabel.trim() || !/^[1-9]\d{0,23}$/.test(String(s.count)) ||
        !currencyCodes.includes(s.currency) || s.currency !== lines[0].currency || !validPrice(String(s.price)) || String(s.price) === '' || String(s.price).length > 24)) return null;
  const currency = lines[0].currency;
  const comparison = lines[0].comparisonId;
  const sources = new Set(lines.map(s => 'pack:' + s.id));
  const rows = (previous?.rows || []).filter(row => !row.example && (!comparison || row.packSource?.comparisonId !== comparison ||
    sources.has(row.id) || isEditedPack(row)));
  for (const s of lines) {
    const id = 'pack:' + s.id;
    const next = {name:s.name.trim(), count:String(s.count), price:String(s.price), basisLabel:s.basisLabel, currency, basisKey:s.basisKey || s.basisLabel, comparisonId:s.comparisonId, purchase:s.purchase};
    const index = rows.findIndex(row => row.id === id);
    const old = rows[index];
    const sameBasis = old?.packSource?.basisKey === next.basisKey;
    if (old && (!old.packSource || (!sameBasis && isEditedPack(old)))) continue;
    const prices = sameBasis ? {...old.prices} : {};
    const packPrices = sameBasis ? {...old.packPrices} : {};
    if (prices[currency] === undefined || prices[currency] === packPrices[currency]) prices[currency] = next.price;
    packPrices[currency] = next.price;
    const name = old && old.name !== old.packSource.name ? old.name : next.name;
    const qty = old && old.qty !== old.packSource.count ? old.qty : next.count;
    const row = {...old, id, name, qty, prices, basisLabel:next.basisLabel, packSource:next, packPrices};
    if (index < 0) rows.push(row);
    else rows[index] = row;
  }
  return {...previous, currency, limits:previous?.limits || {}, rows};
}

function isEditedPack(row) {
  const s = row.packSource;
  return row.name !== s.name || row.qty !== s.count ||
    Object.entries(row.prices).some(([code, price]) => price !== row.packPrices?.[code]);
}

// Only suggest unpicked groceries with an explicit, compatible quantity.
export function packTargets(rows, entry) {
  const purchase = entry.packSource?.purchase;
  if (!purchase?.product || entry.name !== entry.packSource.name || entry.listReturn && !entry.listReturn.rowId) return [];
  return rows.filter(row => !row.checked && !row.picked && !row.partial &&
    itemKey(row.values[0]) === itemKey(purchase.product) &&
    listPackNeed(row.values[1], purchase));
}

export function returnEstimate(existing, trip, eachLabel, targets = new Map()) {
  const draft = existing && (existing.sampleOnly !== true || trip.rows.some(entry => entry.id.startsWith('sheet:'))) ? structuredClone(existing) :
    {...existing, rows:[], sampleOnly:false, lastPick:null};
  const included = [], skipped = [], cartConflicts = [];
  const assigned = new Set(targets.values());
  for (const entry of trip.rows) {
    if (entry.example || !entry.name.trim() || entry.reviewHold) continue;
    const fromSheet = entry.id.startsWith('sheet:');
    const separateId = fromSheet ? entry.id.slice(6) : 'estimate:' + entry.id;
    if (fromSheet && assigned.has(separateId)) continue;
    const target = targets.get(entry.id);
    const matched = target && packTargets(draft.rows, entry).find(item => item.id === target);
    if (target && !matched) {
      skipped.push(entry.name.trim());
      continue;
    }
    const priorTarget = targets.has(entry.id) ? undefined : entry.listReturn?.rowId;
    const id = matched?.id || priorTarget || separateId;
    const row = draft.rows.find(item => item.id === id);
    const keepRequest = Boolean(matched || priorTarget);
    const name = keepRequest && row ? row.values[0].trim() : entry.name.trim();
    // The last imported or deliberately returned values survive even when an edit
    // invalidates the pack price. An unrelated worksheet change always wins.
    const baseline = entry.listReturn || (entry.sourceName !== undefined
      ? {name:entry.sourceName, quantity:entry.sourceQty} : row?.estimateSource || row?.pricing);
    const independent = row && !matched && (!baseline || row.values[0].trim() !== baseline.name ||
      row.values[1].trim() !== baseline.quantity);
    const currentPrice = row && sheetPricing(row);
    const priorPrice = entry.listReturn || entry.sheetPricing;
    const code = trip.currency;
    const changedPrice = currentPrice && priorPrice?.prices && (
      priorPrice.basisLabel !== currentPrice.basisLabel || priorPrice.count !== currentPrice.count ||
      (currentPrice.prices[code] !== priorPrice.prices[code] && currentPrice.prices[code] !== entry.prices[code]));
    if (row?.checked || independent || changedPrice || (!row && (fromSheet || entry.listReturn && !targets.has(entry.id)))) {
      skipped.push([name, row?.values[0], row?.values[1]].filter(Boolean).filter((v,i,a) => a.indexOf(v) === i).join(' · '));
      continue;
    }
    const currency = trip.currency;
    const price = entry.prices[currency] ?? '';
    if ((entry.qty && !validCount(entry.qty)) || !validPrice(price)) {
      skipped.push(name);
      continue;
    }
    const old = row && sheetPricing(row);
    const basisLabel = entry.basisLabel || entry.unitLabel || (entry.priceBasis || '');
    const qty = entry.qty.trim();
    const unchangedCount = entry.sheetPricing ? qty === entry.sheetPricing.count :
      fromSheet && (qty === entry.sourceQty || qty === '' || entry.sourceCount === qty);
    const dinnerNeed = row?.recipeSource?.recipeKey?.startsWith('dinner:') === true;
    const quantity = (dinnerNeed || keepRequest) ? row.values[1].trim() : fromSheet && unchangedCount ? entry.sourceQty : basisLabel && qty ? qty + ' × ' + basisLabel : qty;
    if (!row && draft.rows.some(item => item.values[0].trim().toLowerCase() === name.toLowerCase())) {
      skipped.push(name);
      continue;
    }
    const next = row || {id, values:[name, quantity, ''], checked:false};
    if (!row) {
      const blank = draft.rows.findIndex(item => !item.checked && !item.picked && item.values.every(value => !value.trim()));
      draft.rows.splice(blank < 0 ? draft.rows.length : blank, 0, next);
    }
    if (next.partial || next.picked) {
      // The estimate trims both fields, but restoring a partial pick requires the exact list text.
      if (next.values[0].trim() !== name || next.values[1].trim() !== quantity) {
        skipped.push(name + ' · ' + next.values[1]);
        cartConflicts.push(next.values[0]);
        continue;
      }
    } else {
      next.values[0] = name;
      next.values[1] = quantity;
    }
    const sameBasis = old?.basisLabel === basisLabel;
    next.pricing = {name, quantity, count:qty, basisLabel, prices:{...(sameBasis ? old.prices : {}), [currency]:price}};
    const source = entry.packSource?.purchase || entry.sheetPricing?.purchase;
    if (source && (!entry.packSource || entry.name === entry.packSource.name || entry.sheetPricing?.purchase && entry.name === entry.sourceName)) {
      const need = keepRequest && listPackNeed(quantity,source);
      const purchase = {...source,...need,entryId:entry.id,currency};
      if (purchaseAmounts(purchase,qty,'en-US')) next.pricing.purchase = purchase;
    }
    if (entry.checkoutPack && dinnerNeed) next.pricing.checkoutPack = true;
    if (sameBasis && old.planSource) next.pricing.planSource = old.planSource;
    next.estimateSource = {name, quantity};
    included.push({id:entry.id, name, quantity, count:qty, dinnerNeed, checkoutPack:entry.checkoutPack, basisLabel:basisLabel || eachLabel, price, currency, purchase:next.pricing.purchase, baseline:{...next.pricing,...(keepRequest ? {rowId:id} : {})}});
  }
  if (included.length) draft.sampleOnly = false;
  return {draft, included, skipped, cartConflicts};
}

