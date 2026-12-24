export function scaled(input, places) {
  const text = String(input ?? '').trim();
  if (text.length > 24 || !/^(?:\d+(?:\.\d*)?|\.\d+)$/.test(text)) return null;
  const [integer, fraction = ''] = text.split('.');
  if (fraction.length > places) return null;
  return BigInt(integer + fraction.padEnd(places, '0'));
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

function explicitBasis(source, units) {
  if (typeof source !== 'string') return null;
  const text = source.trim().normalize('NFC');
  const spaced = /^(.*?)\s+(\p{L}+)$/u.exec(text);
  // Read "500g" like "500 g" without rewriting the list or loosening counts.
  const match = spaced || /^(.*[\d¼½¾])(\p{L}+)$/u.exec(text);
  if (!match) return null;
  const unit = Object.keys(units).find(key => units[key].includes(match[2].toLowerCase()));
  if (!unit || (!spaced && !['g', 'kg', 'ml', 'l'].includes(unit))) return null;
  let qty = match[1];
  const fraction = /^(?:(\d+)\s*)?([¼½¾])$|^(?:(\d+)\s+)?(1\/4|1\/2|3\/4)$/.exec(qty);
  if (fraction) qty = (fraction[1] || fraction[3] || '0') + fractions[fraction[2] || fraction[4]];
  return scaled(qty, 6) > 0n ? {unit, qty} : null;
}

export function worksheetPriceBasis(source) {
  return explicitBasis(source, priceUnits);
}

// An explicit food count can be picked individually, regardless of the shelf pack size.
const foodCounts = {
  egg: [['egg', 'eggs'], ['huevo', 'huevos']],
  tomato: [['tomato', 'tomatoes'], ['jitomate', 'jitomates']],
  tortilla: [['tortilla', 'tortillas'], ['tortilla', 'tortillas']],
  lime: [['lime', 'limes'], ['limón', 'limones']],
};
const foodUnits = Object.fromEntries(Object.entries(foodCounts).map(([unit, labels]) => [unit, labels.flat()]));

// Per-item pricing is an option even for one item. It still needs confirmation.
export function foodPriceOption(quantity) {
  const basis = explicitBasis(quantity, foodUnits);
  return basis && scaled(basis.qty, 6) % 1_000_000n === 0n ? basis : null;
}

const pickupUnits = {
  ...foodUnits,
  ...priceUnits,
  piece: [...priceUnits.piece, 'pza', 'pzas', 'each'],
  oz: ['oz', 'ounce', 'ounces', 'onza', 'onzas'],
  lb: ['lb', 'lbs', 'pound', 'pounds', 'libra', 'libras'],
};
// Read written-out units for pack coverage without treating a recipe
// weight as a checkout count or inferring a unit price.
export function packMeasureBasis(text) {
  return explicitBasis(text, pickupUnits);
}

const countLabels = {
  ...foodCounts,
  can: [['can', 'cans'], ['lata', 'latas']],
  bag: [['bag', 'bags'], ['bolsa', 'bolsas']],
  box: [['box', 'boxes'], ['caja', 'cajas']],
  pack: [['pack', 'packs'], ['paquete', 'paquetes']],
  tub: [['tub', 'tubs'], ['bote', 'botes']],
  piece: [['piece', 'pieces'], ['pieza', 'piezas']],
};

// In "3 bags of 500 g" the shopper picks bags, never 1,500 individual grams.
// Keep the size and pack letter for the remaining-list copy and receipt.
function packagedCount(text) {
  const parts = /^(\d+)\s*(?:(?:([a-z]+)\s+(?:of|de)\s+)|([×x])\s*)(\d+(?:[.,]\d{1,6})?)\s*([\p{L}]+)(?:\s*\((?:pack|paquete)\s+([ab])\))?$/iu.exec(text);
  if (!parts) return null;
  const [, count, kind, times, value, label, letter] = parts;
  const total = Number(count);
  const container = times ? 'pack' : ['can','bag','box','pack','tub'].find(unit => pickupUnits[unit].includes(kind.toLowerCase()));
  if (!container || !total || !Number.isSafeInteger(total * 1e6) || /,\d{3,}/.test(value)) return null;
  const size = explicitBasis(value.replace(',', '.') + ' ' + label, pickupUnits);
  if (!size || Object.hasOwn(countLabels,size.unit) &&
      (!['piece','egg'].includes(size.unit) || !Number.isInteger(Number(size.qty)))) return null;
  const tag = letter?.toUpperCase() || '';
  return {total, unit:container, whole:true, packSize:size, packTag:tag, times:!!times,
    packKey:[size.unit, scaled(size.qty, 6), tag].join(':')};
}

// Counted units need at least two whole items to allow a partial pickup.
export function pickupBasis(quantity) {
  const basis = quantityBasis(quantity);
  return basis?.whole && basis.total < 2 ? null : basis;
}

// A fully picked singleton still has a quantity if the target is later increased.
export function quantityBasis(quantity) {
  const text = quantity.trim();
  const packages = packagedCount(text);
  if (packages) return packages;
  const basis = /^\d+$/.test(text) ? {qty:text, unit:''} : explicitBasis(text, pickupUnits);
  if (!basis) return null;
  const total = Number(basis.qty);
  const whole = !basis.unit || Object.hasOwn(countLabels, basis.unit);
  if (total <= 0 || !Number.isSafeInteger(Math.round(total * 1e6)) ||
      (whole && !Number.isInteger(total))) return null;
  return {total, unit:basis.unit, whole};
}

// Offer a split only for a leading number, a supported unit and a named item.
// Keep the original text unless the shopper explicitly accepts the suggestion.
export function entrySuggestion(text) {
  const value = text.trim();
  // Take the longest supported amount first. Strip a connector only after
  // splitting, so "of 500 g" cannot backtrack into the grocery name.
  const packed = /^(\d+\s*(?:\p{L}+\s+(?:de|of)\s+|[×x]\s*)\d+(?:[.,]\d+)?\s*\p{L}+)\s+(.+)$/iu.exec(value);
  const parsed = packed || /^((?:\d+(?:\.\d+)?|\d*[¼½¾]|[13]\/[24]|\d+\s+[13]\/[24])\s*\p{L}+)\s+(.+)$/iu.exec(value);
  if (!parsed || !quantityBasis(parsed[1])?.unit) return null;
  const name = parsed[2].replace(/^(?:of|de)\s+/i,'');
  if (!/^\p{L}/u.test(name) || /^(?:of|de)(?:\s|$)/i.test(name)) return null;
  // "500g x 2" and "500g o 1kg" describe quantities, not a product.
  if (/^(?:x\s*|(?:or|o|and|y)\s+)[\d¼½¾]/i.test(name)) return null;
  return {quantity:parsed[1], name};
}

export function pickupLabel(number, basis, locale) {
  const unit = typeof basis === 'string' ? basis : basis.unit;
  if (basis.packSize) {
    const es = locale === 'es-MX';
    const size = pickupLabel(Number(basis.packSize.qty), basis.packSize.unit, locale);
    const tag = basis.packTag ? (es ? ' (Paquete ' : ' (Pack ') + basis.packTag + ')' : '';
    const lead = basis.times ? number + ' × ' : pickupLabel(number, unit, locale) + (es ? ' de ' : ' of ');
    return lead + size + tag;
  }
  const value = number.toLocaleString(locale, {maximumFractionDigits:6, useGrouping:false});
  if (!unit) return value;
  const count = countLabels[unit];
  const label = count ? count[locale === 'es-MX' ? 1 : 0][number === 1 ? 0 : 1] : ({l:'L', ml:'mL'}[unit] || unit);
  return value + ' ' + label;
}
