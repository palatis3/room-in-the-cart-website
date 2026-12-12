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

// Allow a decimal measurement of loose food, but never charge for part of
// a sealed pack. Accept whole counts written with trailing zeros.
export function wholePackCount(value) {
  const count = scaled(value,6);
  return count > 0n && count % 1_000_000n === 0n;
}

export function isShelfPack(entry) {
  return Boolean(entry.checkoutPack || entry.packSource || entry.sheetPricing?.purchase);
}

export function entryPurchase(entry) {
  if (entry.sheetPricing?.purchase && entry.name === entry.sourceName) return entry.sheetPricing.purchase;
  const source = entry.packSource;
  if (!source?.purchase || source.name !== entry.name) return null;
  return {...source.purchase, entryId:entry.id};
}

export function purchaseAmounts(purchase, count, locale, selection = []) {
  if (!purchase) return null;
  const {needUnit, packUnit} = purchase;
  if (!Object.hasOwn(measures, needUnit) || !Object.hasOwn(measures, packUnit) || measures[needUnit][0] !== measures[packUnit][0]) return null;
  const size = scaled(purchase.size,6), packs = scaled(count,6), need = scaled(purchase.need,6);
  if (!size || !packs || need === null) return null;
  const bottom = 1_000_000_000_000n * measures[needUnit][1];
  // A mixed order has one target. Only add the other size from that exact
  // comparison. A similarly named grocery is never assumed to be part of it.
  let other = 0n;
  if (purchase.mix && purchase.entryId) {
    for (const part of selection) {
      const p = part?.purchase;
      if (p?.mix !== purchase.mix || !p.entryId || p.entryId === purchase.entryId ||
          p.need !== purchase.need || p.needUnit !== needUnit || p.product !== purchase.product ||
          measures[p.packUnit]?.[0] !== measures[packUnit][0] || !wholePackCount(part.count)) continue;
      const amount = scaled(p.size,6);
      if (amount) other += amount * scaled(part.count,6) * measures[p.packUnit][1];
    }
  }
  const perPack = size * measures[packUnit][1] * 1_000_000n;
  const bought = other + size * packs * measures[packUnit][1];
  const requested = need * 1_000_000n * measures[needUnit][1];
  const format = value => amountLabel(value,bottom,needUnit,locale);
  const short = bought < requested;
  const total = short ? String((requested - other + perPack - 1n) / perPack) : null;
  return {requested:format(requested), bought:format(bought), left:format(short ? requested - bought : bought - requested), short, total};
}

export function purchaseGap(purchase,count,locale,selection) {
  if (!purchase) return null;
  const amounts = purchaseAmounts(purchase,count,locale,selection);
  if (!amounts?.short) return null;
  return {message:(locale === 'es-MX' ? 'Falta comprar ' : 'Still needed ') + amounts.left + '.', total:amounts.total};
}

export function purchaseText(purchase, count, price, currency, locale, selection) {
  const amounts = purchaseAmounts(purchase,count,locale,selection);
  if (!amounts) return '';
  const es = locale === 'es-MX';
  const cents = scaled(price,2);
  const total = cents === null ? null : (cents * scaled(count,6) + 500_000n) / 1_000_000n;
  const cash = total === null ? (es ? 'Falta el precio' : 'Price needed') : currency + ' ' + new Intl.NumberFormat(locale).format(total / 100n) + '.' + String(total % 100n).padStart(2,'0');
  const bought = purchase.mix ? (es ? 'Total de la compra ' : 'Total amount ') : (es ? 'Compras ' : 'Buying ');
  const charge = purchase.mix ? (es ? 'Este tamaño ' : 'This size ') : (es ? 'Total en caja ' : 'Checkout ');
  return [(es ? 'Necesitas ' : 'Requested ') + amounts.requested, bought + amounts.bought,
    charge + cash, (amounts.short ? (es ? 'Falta comprar ' : 'Still needed ') : (es ? 'Sobrante ' : 'Left over ')) + amounts.left].join(' · ');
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
