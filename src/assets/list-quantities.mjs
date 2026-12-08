import {worksheetPriceBasis, pickupLabel, scaled} from './worksheet-quantity.mjs';

export function contribution(row, key, id) {
  return row.combined?.parts.find(part => part.key === key && part.id === id);
}
function quantityBasis(name, amount, unitLabel) {
  // Restock sends the number of packs plus the explicitly displayed shelf unit.
  const unitInName = /\((?:[\d.]+ oz )?(cans?|latas?)\)$/i.exec(name)?.[1];
  const explicit = /^\d+$/.test(amount) && (unitLabel || unitInName) ? amount + ' ' + (unitLabel || unitInName) : amount;
  return worksheetPriceBasis(explicit);
}
function priceBasis(row, line, locale) {
  const a = row.pricing;
  const b = line.pricing;
  const currency = locale === 'es-MX' ? 'MXN' : 'USD';
  const prices = Object.entries(a?.prices || {}).filter(([,value]) => value !== '');
  if (prices.some(([code]) => code !== currency) || b && b.currency !== currency ||
      a?.planSource && a.planSource.currency !== currency) return false;
  if (!prices.length && !b?.price) return true;
  return prices.length === 1 && prices[0][1] === b?.price && a.basisLabel === b.basisLabel;
}
export function combinedQuantity(row, line, key, locale) {
  if (row.checked || row.picked || row.partial || !priceBasis(row,line,locale)) return null;
  if (row.combined && (row.combined.name !== row.values[0] || row.combined.total !== row.values[1])) return null;
  const existingLocale = (row.recipeSource?.ingredientId || '').match(/(?:^|:)(en-US|es-MX)(?:$|:)/)?.[1];
  if (existingLocale && existingLocale !== locale) return null;
  // A stated pack size must agree on both sides. A name match alone is insufficient.
  const size = name => name.toLowerCase().match(/\d+(?:\.\d+)?\s*(?:oz|lb|kg|ml|g|l)\b/)?.[0].replace(/\s/g,'');
  if (size(row.values[0]) !== size(line.name)) return null;
  const a = quantityBasis(row.values[0],row.values[1],row.recipeSource?.unitLabel);
  const b = quantityBasis(line.name,line.quantity,line.unitLabel);
  if (!a || !b || a.unit !== b.unit) return null;
  const prev = contribution(row,key,line.id);
  const prior = prev && quantityBasis(prev.name,prev.quantity,prev.unitLabel);
  if (prev && (!prior || prior.unit !== a.unit)) return null;
  const total = scaled(a.qty,6) + scaled(b.qty,6) - (prior ? scaled(prior.qty,6) : 0n);
  if (total <= 0n || total > BigInt(Number.MAX_SAFE_INTEGER)) return null;
  const number = Number(total) / 1e6;
  if (!['kg','g','ml','l'].includes(a.unit) && !Number.isInteger(number)) return null;
  const basis = row.pricing && worksheetPriceBasis(row.pricing.basisLabel);
  if (row.pricing && (!basis || basis.unit !== a.unit)) return null;
  return {label:pickupLabel(number,a.unit,locale), count:basis ? String(number / Number(basis.qty)) : null};
}
export function applyCombination(row, line, key, locale) {
  const result = combinedQuantity(row,line,key,locale);
  if (!result) return false;
  const combo = row.combined || {base:row.values[1],name:row.values[0],parts:[]};
  const part = {key, id:line.id, name:line.name, quantity:line.quantity, unitLabel:line.unitLabel, locale};
  const previous = combo.parts.findIndex(p => p.key === key && p.id === line.id);
  if (previous < 0) combo.parts.push(part);
  else combo.parts[previous] = part;
  combo.total = result.label;
  row.combined = combo;
  row.values[1] = result.label;
  if (row.pricing) Object.assign(row.pricing,{quantity:result.label, count:result.count});
  return true;
}
