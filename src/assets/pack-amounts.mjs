import {scaled, packMeasureBasis} from './worksheet-quantity.mjs';

// Each family uses one integer scale, including the exact US customary conversions.
export const measures = {
  egg: ['count', 1n], piece: ['count', 1n],
  g: ['mass', 10_000_000_000n], kg: ['mass', 10_000_000_000_000n],
  oz: ['mass', 283_495_231_250n], lb: ['mass', 4_535_923_700_000n],
  mL: ['volume', 10_000_000_000n], L: ['volume', 10_000_000_000_000n],
  'fl-oz': ['volume', 295_735_295_625n],
};

export function amountLabel(top, bottom, unit, locale) {
  const precision = 1_000_000n;
  const rounded = (top * precision * 2n + bottom) / (2n * bottom);
  const fraction = String(rounded % precision).padStart(6, '0').replace(/0+$/, '');
  const value = new Intl.NumberFormat(locale).format(rounded / precision) + (fraction ? '.' + fraction : '');
  const es = locale === 'es-MX';
  const labels = {egg:es ? 'huevo' : 'egg', piece:es ? 'pieza' : 'piece'};
  const label = labels[unit] ? labels[unit] + (top === bottom ? '' : 's') : unit === 'fl-oz' ? (es ? 'fl oz de EE. UU.' : 'US fl oz') : unit;
  return (rounded * bottom === top * precision ? '' : '≈ ') + value + ' ' + label;
}

const aliases = {eggs:'egg', huevo:'egg', huevos:'egg', pieces:'piece', pieza:'piece', piezas:'piece', ml:'mL', l:'L', 'us fl oz':'fl-oz', 'fl oz':'fl-oz'};
export function listPackNeed(quantity, purchase) {
  const measured = packMeasureBasis(quantity);
  if (measured) {
    const unit = aliases[measured.unit] || measured.unit;
    if (Object.hasOwn(measures,unit) && measures[unit][0] === measures[purchase.packUnit]?.[0])
      return {need:measured.qty, needUnit:unit};
  }
  const match = /^(\d+(?:\.\d{1,6})?|\.\d{1,6})\s*([a-z -]+)?$/i.exec(quantity.trim());
  if (!match) return null;
  const token = (match[2] || '').trim().toLowerCase();
  const unit = aliases[token] || token || (measures[purchase.needUnit]?.[0] === 'count' && purchase.needUnit);
  if (!Object.hasOwn(measures,unit) || measures[unit][0] !== measures[purchase.packUnit]?.[0]) return null;
  return {need:match[1], needUnit:unit};
}

export function purchaseAmounts(purchase, count, locale) {
  if (!purchase) return null;
  const {needUnit, packUnit} = purchase;
  if (!Object.hasOwn(measures, needUnit) || !Object.hasOwn(measures, packUnit) || measures[needUnit][0] !== measures[packUnit][0]) return null;
  const size = scaled(purchase.size,6), packs = scaled(count,6), need = scaled(purchase.need,6);
  if (!size || !packs || need === null) return null;
  const bottom = 1_000_000_000_000n * measures[needUnit][1];
  const bought = size * packs * measures[packUnit][1];
  const requested = need * 1_000_000n * measures[needUnit][1];
  const format = value => amountLabel(value,bottom,needUnit,locale);
  return {requested:format(requested), bought:format(bought), left:format(bought < requested ? requested - bought : bought - requested), short:bought < requested};
}

export function purchaseText(purchase, count, price, currency, locale) {
  const amounts = purchaseAmounts(purchase,count,locale);
  if (!amounts) return '';
  const es = locale === 'es-MX';
  const cents = scaled(price,2);
  const total = cents === null ? null : (cents * scaled(count,6) + 500_000n) / 1_000_000n;
  const cash = total === null ? (es ? 'Falta el precio' : 'Price needed') : currency + ' ' + new Intl.NumberFormat(locale).format(total / 100n) + '.' + String(total % 100n).padStart(2,'0');
  return [(es ? 'Necesitas ' : 'Requested ') + amounts.requested, (es ? 'Compras ' : 'Buying ') + amounts.bought,
    (es ? 'Total en caja ' : 'Checkout ') + cash, (amounts.short ? (es ? 'Falta comprar ' : 'Still needed ') : (es ? 'Sobrante ' : 'Left over ')) + amounts.left].join(' · ');
}

// Shelf-pack counts and recipe quantities are different. Compare them only
// when both measurements have an explicit unit from the same family.
export function dinnerPackNotice(required, sizeText, countText, locale) {
  const message = locale === 'es-MX'
    ? 'No podemos comparar el paquete con lo que pide la cena. Revisa el tamaño y la unidad.'
    : 'We can’t compare this pack with the dinner amount. Check its size and unit.';
  return dinnerPackGap(required, sizeText, countText, locale, {message, total:null});
}

// The arithmetic API returns a gap only for a measured shortage. The trip
// editor also needs to distinguish an unknown size from enough food.
export function dinnerPackGap(required, sizeText, countText, locale, unknown = null) {
  if (!required || !sizeText || !/\p{L}/u.test(required) || !/\p{L}/u.test(sizeText)) return unknown;
  const packs = scaled(countText, 6);
  if (!packs || packs < 0n) return null;
  for (const family of ['g', 'mL', 'piece']) {
    const need = listPackNeed(required, {packUnit:family});
    const size = listPackNeed(sizeText, {packUnit:family});
    if (!need || !size) continue;
    if (family === 'piece' && need.needUnit !== size.needUnit) return unknown;
    const unit = measures[need.needUnit][1];
    const needAmount = scaled(need.need,6);
    const packAmount = scaled(size.need,6);
    if (!needAmount || !packAmount) return unknown;
    const requested = needAmount * unit;
    const perPack = packAmount * measures[size.needUnit][1];
    const missing = requested * 1_000_000n - perPack * packs;
    if (missing <= 0n) return null;
    const total = String((requested + perPack - 1n) / perPack);
    const left = amountLabel(missing, unit * 1_000_000_000_000n, need.needUnit, locale);
    const message = locale === 'es-MX'
      ? 'Falta para la cena · ' + left + '. Necesitas ' + total + (total === '1' ? ' paquete.' : ' paquetes en total.')
      : 'Still short for dinner · ' + left + '. You need ' + total + (total === '1' ? ' pack.' : ' packs in all.');
    return {message, total, left};
  }
  return unknown;
}
