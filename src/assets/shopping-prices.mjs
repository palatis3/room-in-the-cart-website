import {itemKey, packageName} from './list-quantities.mjs';
import {entryPurchase, isShelfPack, listPackNeed, purchaseAmounts, wholePackCount} from './pack-amounts.mjs';
import {foodPriceOption, scaled, worksheetPriceBasis} from './worksheet-quantity.mjs';

// Keep the checkout quantity separate from the ingredient amount (e.g. 2 × 12 oz).
const currencyCodes = ['USD', 'MXN'];
const validCount = value => typeof value === 'string' && value.length <= 24 && /^(?:\d+(?:\.\d{0,6})?|\.\d{1,6})$/.test(value) && Number(value) > 0;
const validPrice = value => typeof value === 'string' && (value === '' || /^(?:\d+(?:\.\d{0,2})?|\.\d{1,2})$/.test(value));
const validPrices = prices => prices && typeof prices === 'object' && !Array.isArray(prices) &&
  Object.entries(prices).every(([currency, price]) => currencyCodes.includes(currency) && validPrice(price));

// Generated metric prices keep the same symbol in either language. Only
// offer a conversion if the exact amount fits the six-place quantity field.
const metricSymbols = {g:'g', kg:'kg', ml:'mL', l:'L'};
export function priceOptions(quantity) {
  const basis = worksheetPriceBasis(quantity) || foodPriceOption(quantity);
  if (!basis) return [];
  const symbol = metricSymbols[basis.unit];
  if (!symbol) return [basis];
  const options = [{...basis, symbol}];
  if (basis.unit !== 'g' && basis.unit !== 'ml') return options;
  const amount = scaled(basis.qty, 6);
  if (amount % 1000n) return options;
  const converted = amount / 1000n;
  const scale = 1_000_000n;
  const fraction = String(converted % scale).padStart(6, '0').replace(/0+$/, '');
  const qty = String(converted / scale) + (fraction ? '.' + fraction : '');
  const unit = basis.unit === 'g' ? 'kg' : 'l';
  if (scaled(qty, 6) !== null) options.push({unit, symbol:metricSymbols[unit], qty});
  return options;
}

export function confirmedMetricPrice(entry, options = priceOptions(entry.sourceQty)) {
  if (!entry.id.startsWith('sheet:') || entry.checkoutPack || entry.packSource ||
      entry.sheetPricing?.planSource || entry.sheetPricing?.purchase) return;
  const label = entry.basisLabel || entry.unitLabel;
  if (!label) return;
  // Older drafts saved a translated word like “liter”. Require the original
  // button choice as well, so a custom label is never translated as a unit.
  return options.find(option => option.symbol && (option.symbol === label ||
    (entry.priceBasis === option.unit && entry.unitLabel === label && worksheetPriceBasis('1 ' + label)?.unit === option.unit)));
}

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

// A similar name can justify a warning, never an inferred pack count.
export function packOverlaps(sheet, entry) {
  const source = entry?.packSource;
  if (!sheet || sheet.sampleOnly || !source || !source.basisLabel) return [];
  const corrected = entryPurchase(entry)?.correctedProduct;
  if (!corrected && (entry.name !== source.name || !entry.name.endsWith(' · ' + source.basisLabel))) return [];
  const name = packageName(corrected || entry.name.slice(0, -source.basisLabel.length - 3));
  if (!name) return [];
  return sheet.rows.filter(row => {
    if (row.id === 'estimate:' + entry.id) return false;
    const saved = sheetPricing(row);
    if (source.purchase?.mix && source.purchase.mix === saved?.purchase?.mix &&
        source.purchase.need === saved.purchase.need && source.purchase.needUnit === saved.purchase.needUnit) return false;
    const prior = row.values[0].trim();
    const plain = saved?.basisLabel && prior.endsWith(' · ' + saved.basisLabel)
      ? prior.slice(0, -saved.basisLabel.length - 3) : prior;
    return packageName(plain) === name;
  });
}

// Only suggest unpicked groceries with an explicit, compatible quantity.
export function packTargets(rows, entry) {
  const purchase = entry.packSource && entryPurchase(entry);
  const product = purchase?.correctedProduct || purchase?.product;
  if (purchase?.mix || !product || entry.listReturn && !entry.listReturn.rowId) return [];
  return rows.filter(row => !row.checked && !row.picked && !row.partial &&
    itemKey(row.values[0]) === itemKey(product) &&
    listPackNeed(row.values[1], purchase));
}

// A price entered outside the list may be attached to a single matching
// grocery only after review. Require the exact name and plain item count.
// No cross-unit, pack, recipe, duplicate, or already priced guesses.
export function priceOnlyMatches(sheet, trip, packTargets = new Map()) {
  const matches = new Map();
  if (!sheet || sheet.sampleOnly) return matches;
  const key = name => name.trim().normalize('NFC').toLowerCase();
  const assigned = new Set(packTargets.values());
  const byName = new Map();
  for (const row of sheet.rows) {
    const name = key(row.values[0]);
    byName.set(name, byName.has(name) ? null : row);
  }
  const unique = new Set(), duplicates = new Set();
  const ids = new Set([...trip.rows, ...(Array.isArray(trip.earlier) ? trip.earlier : [])].map(row => row.id));
  for (const entry of trip.rows) {
    const name = key(entry.name);
    if (unique.has(name)) duplicates.add(name);
    unique.add(name);
  }
  for (const entry of trip.rows) {
    const name = key(entry.name), row = byName.get(name);
    const price = entry.prices[trip.currency];
    if (!row || !name || duplicates.has(name) || !price || !validPrice(price) ||
        row.checked || row.recipeSource || row.combined || row.id.startsWith('estimate:') ||
        assigned.has(row.id) || ids.has('sheet:' + row.id) ||
        entry.example || entry.reviewHold || entry.packSource || entry.listReturn ||
        entry.basisLabel || entry.priceBasis || entry.unitLabel || entry.checkoutPack ||
        entry.id.startsWith('sheet:') || entry.sourceName !== undefined ||
        !/^[1-9]\d*$/.test(entry.qty) || entry.qty !== row.values[1].trim()) continue;
    const old = sheetPricing(row);
    if (row.pricing && (!old || old.purchase || old.planSource || old.checkoutPack || old.basisLabel ||
        old.count !== entry.qty || old.prices[trip.currency])) continue;
    matches.set(entry.id,{...entry, id:'sheet:' + row.id, name:row.values[0].trim(),
      sourceName:row.values[0].trim(), sourceQty:row.values[1].trim()});
  }
  return matches;
}

export function returnEstimate(existing, trip, eachLabel, targets = new Map()) {
  const draft = existing && (existing.sampleOnly !== true || trip.rows.some(entry => entry.id.startsWith('sheet:'))) ? structuredClone(existing) :
    {...existing, rows:[], sampleOnly:false, lastPick:null};
  const included = [], skipped = [], cartConflicts = [], skipReasons = [];
  const skip = (name,reason) => { skipped.push(name); skipReasons.push(reason); };
  const assigned = new Set(targets.values());
  for (const entry of trip.rows) {
    if (entry.example || !entry.name.trim() || entry.reviewHold) continue;
    const fromSheet = entry.id.startsWith('sheet:');
    const separateId = fromSheet ? entry.id.slice(6) : 'estimate:' + entry.id;
    if (fromSheet && assigned.has(separateId)) continue;
    const target = targets.get(entry.id);
    const matched = target && packTargets(draft.rows, entry).find(item => item.id === target);
    if (target && !matched) {
      skip(entry.name.trim(), 'changed');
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
      skip([name, row?.values[0], row?.values[1]].filter(Boolean).filter((v,i,a) => a.indexOf(v) === i).join(' · '),
        row?.checked ? 'checked' : 'changed');
      continue;
    }
    const currency = trip.currency;
    const price = entry.prices[currency] ?? '';
    if ((entry.qty && !validCount(entry.qty)) || !validPrice(price) ||
        (isShelfPack(entry) && !wholePackCount(entry.qty))) {
      skip(name,'invalid');
      continue;
    }
    const old = row && sheetPricing(row);
    const basisLabel = entry.basisLabel || entry.unitLabel || (entry.priceBasis || '');
    const qty = entry.qty.trim();
    // Typing 0.750 kg still means the original 750 g, including any partial pickup.
    // If the amount really changed, keep it measurable on the list (e.g. 0.5 kg).
    const metric = confirmedMetricPrice(entry);
    const sameMeasure = metric && qty && scaled(qty, 6) === scaled(metric.qty, 6);
    const unchangedCount = entry.sheetPricing ? qty === entry.sheetPricing.count :
      fromSheet && (qty === entry.sourceQty || qty === '' || entry.sourceCount === qty);
    const dinnerNeed = row?.recipeSource?.recipeKey?.startsWith('dinner:') === true;
    const editedQuantity = basisLabel && qty ? qty + (metric ? ' ' + metric.symbol : ' × ' + basisLabel) : qty;
    const quantity = (dinnerNeed || keepRequest) ? row.values[1].trim() :
      fromSheet && (unchangedCount || sameMeasure) ? entry.sourceQty : editedQuantity;
    if (!row && draft.rows.some(item => item.values[0].trim().toLowerCase() === name.toLowerCase())) {
      skip(name,'duplicate');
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
        skip(name + ' · ' + next.values[1], 'picked');
        cartConflicts.push(next.values[0]);
        continue;
      }
    } else {
      if (next.values[0].trim() !== name) next.values[0] = name;
      if (next.values[1].trim() !== quantity) next.values[1] = quantity;
    }
    const sameBasis = old?.basisLabel === basisLabel;
    next.pricing = {name, quantity, count:qty, basisLabel, prices:{...(sameBasis ? old.prices : {}), [currency]:price}};
    const source = entryPurchase(entry);
    if (source) {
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
  return {draft, included, skipped, cartConflicts, skipReasons};
}

