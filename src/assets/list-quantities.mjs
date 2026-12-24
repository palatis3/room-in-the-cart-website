import {worksheetPriceBasis, pickupLabel, scaled} from './worksheet-quantity.mjs';

const normalize = value => value.trim().normalize('NFC').toLowerCase().replace(/\s+/g, ' ');
// These labels suggest a possible overlap. A can size, preparation or language never authorizes merging amounts.
const groceryNames = [
  ['egg', 'eggs', 'huevo', 'huevos'],
  ['lime', 'limes', 'limón', 'limones'],
  ['tomato', 'tomatoes', 'fresh tomato', 'fresh tomatoes', 'jitomate', 'jitomates', 'jitomate por pieza', 'tomate rojo', 'tomates rojos'],
  ['spinach', 'fresh spinach', 'espinaca', 'espinacas', 'espinacas frescas'],
  ['black beans', 'black beans (15 oz can)', 'black beans (15 oz cans)', 'frijoles negros', 'frijoles negros (latas)'],
];
const equivalents = new Map(groceryNames.flatMap(group => group.map(name => [name, group[0]])));
export const itemKey = name => equivalents.get(normalize(name)) || normalize(name);

// This key can only ask for a review. Leave amounts, names and package
// sizes intact. An uncertain match must never enable a combined purchase.
export function packageName(name) {
  const part = /^([^()]+)\(([^()]+)\)\s*$/u.exec(name);
  if (!part || !/\b(?:bags?|boxes|box|packs?|cartons?|cans?|bottles?|bolsas?|cajas?|paquetes?|latas?|botellas?|kg|g|ml|l|lb|oz)\b/i.test(part[2])) return itemKey(name);
  return itemKey(part[1]);
}

function baseContribution(row) {
  const source = row.recipeSource;
  const combo = row.combined;
  if (!combo || !source?.recipeKey || source.name !== combo.name || source.quantity !== combo.base) return null;
  return {base:true, key:source.recipeKey, id:source.ingredientId, name:source.name, quantity:combo.base,
    unitLabel:source.unitLabel, locale:combo.parts[0]?.locale};
}
export function contribution(row, key, id) {
  const base = baseContribution(row);
  if (base?.key === key && base.id === id) return base;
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
  if (itemKey(row.values[0]) !== itemKey(line.name) || row.checked || row.picked || row.partial || !priceBasis(row,line,locale)) return null;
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
  const part = {key, id:line.id, name:line.name, quantity:line.quantity, unitLabel:line.unitLabel, mealTitle:line.mealTitle, mealServings:line.mealServings, locale};
  const previous = combo.parts.findIndex(p => p.key === key && p.id === line.id);
  if (contribution(row,key,line.id)?.base) {
    combo.base = line.quantity;
    row.recipeSource.quantity = line.quantity;
    row.recipeSource.unitLabel = line.unitLabel;
    row.recipeSource.mealServings = line.mealServings;
  } else if (previous < 0) combo.parts.push(part);
  else combo.parts[previous] = part;
  combo.total = result.label;
  row.combined = combo;
  row.values[1] = result.label;
  if (row.pricing) Object.assign(row.pricing,{quantity:result.label, count:result.count});
  return true;
}

// Use the same IDs for the review and the saved list. A blank stock count
// cannot tell us whether an earlier purchase is still needed.
export function retainedIngredientIds(lines, recipe) {
  const ids = new Set(lines.map(line => line.id));
  for (const item of recipe.ingredients) {
    if (item.taste || (typeof item.have === 'string' && !item.have.trim())) {
      ids.add(recipe.locale + ':' + item.id);
    }
  }
  return ids;
}

export function obsoleteParts(rows, key, wanted) {
  return rows.flatMap(row => [baseContribution(row), ...(row.combined?.parts || [])].filter(part =>
    part && part.key === key && !part.id.startsWith('retained:') && !wanted.has(part.id)).map(part => ({row,part})));
}

export function remainingQuantity(row, part) {
  const combo = row.combined;
  if (row.checked || row.picked || row.partial || combo.name !== row.values[0] || combo.total !== row.values[1]) return null;
  const total = quantityBasis(row.values[0],row.values[1],row.recipeSource?.unitLabel);
  const dropped = quantityBasis(part.name,part.quantity,part.unitLabel);
  if (!total || !dropped || total.unit !== dropped.unit) return null;
  const left = scaled(total.qty,6) - scaled(dropped.qty,6);
  if (left <= 0n) return null;
  const number = Number(left) / 1e6;
  const lastQuantity = part.base ? combo.parts[0].quantity : combo.base;
  const label = combo.parts.length === 1 ? lastQuantity : pickupLabel(number,total.unit,part.locale);
  const basis = row.pricing && worksheetPriceBasis(row.pricing.basisLabel);
  if (row.pricing && (!basis || basis.unit !== total.unit)) return null;
  return {label, count:basis ? String(number / Number(basis.qty)) : null};
}

export function removeContribution(row, part) {
  const next = remainingQuantity(row,part);
  if (!next) return false;
  row.values[1] = next.label;
  if (part.base) {
    // The remaining source inherits the same worksheet row ID and shopping history.
    const promoted = row.combined.parts.shift();
    Object.assign(row.recipeSource,{recipeKey:promoted.key, ingredientId:promoted.id, name:promoted.name,
      quantity:promoted.quantity, unitLabel:promoted.unitLabel, mealTitle:promoted.mealTitle, mealServings:promoted.mealServings});
    row.values[0] = promoted.name;
    row.combined.base = promoted.quantity;
    row.combined.name = promoted.name;
  } else row.combined.parts = row.combined.parts.filter(p => p !== part);
  if (row.combined.parts.length) row.combined.total = next.label;
  else delete row.combined;
  if (row.pricing) Object.assign(row.pricing,{quantity:next.label,count:next.count});
  return true;
}
