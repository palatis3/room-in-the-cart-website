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
  const match = /^(.*?)\s+([a-z]+)$/i.exec(source.trim());
  if (!match) return null;
  const unit = Object.keys(units).find(key => units[key].includes(match[2].toLowerCase()));
  if (!unit) return null;
  let qty = match[1];
  const fraction = /^(?:(\d+)\s*)?([¼½¾])$|^(?:(\d+)\s+)?(1\/4|1\/2|3\/4)$/.exec(qty);
  if (fraction) qty = (fraction[1] || fraction[3] || '0') + fractions[fraction[2] || fraction[4]];
  return scaled(qty, 6) > 0n ? {unit, qty} : null;
}

export function worksheetPriceBasis(source) {
  return explicitBasis(source, priceUnits);
}

const pickupUnits = {
  ...priceUnits,
  piece: [...priceUnits.piece, 'pza', 'pzas', 'each'],
  oz: ['oz', 'ounce', 'ounces', 'onza', 'onzas'],
  lb: ['lb', 'lbs', 'pound', 'pounds', 'libra', 'libras'],
};
const countLabels = {
  can: [['can', 'cans'], ['lata', 'latas']],
  bag: [['bag', 'bags'], ['bolsa', 'bolsas']],
  box: [['box', 'boxes'], ['caja', 'cajas']],
  pack: [['pack', 'packs'], ['paquete', 'paquetes']],
  tub: [['tub', 'tubs'], ['bote', 'botes']],
  piece: [['piece', 'pieces'], ['pieza', 'piezas']],
};

// Partially picked quantities use the same explicit units as shelf prices.
export function pickupBasis(quantity) {
  const text = quantity.trim();
  const basis = /^\d+$/.test(text) ? {qty:text, unit:''} : explicitBasis(text, pickupUnits);
  if (!basis) return null;
  const total = Number(basis.qty);
  const whole = !basis.unit || Object.hasOwn(countLabels, basis.unit);
  if (total <= 0 || !Number.isSafeInteger(Math.round(total * 1e6)) ||
      (whole && (!Number.isInteger(total) || total < 2))) return null;
  return {total, unit:basis.unit, whole};
}

export function pickupLabel(number, unit, locale) {
  const value = number.toLocaleString(locale, {maximumFractionDigits:6, useGrouping:false});
  if (!unit) return value;
  const count = countLabels[unit];
  const label = count ? count[locale === 'es-MX' ? 1 : 0][number === 1 ? 0 : 1] : ({l:'L', ml:'mL'}[unit] || unit);
  return value + ' ' + label;
}
