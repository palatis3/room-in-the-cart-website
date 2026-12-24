import { packEstimateChoices, packEstimateLines } from './pack-estimate-transfer.mjs';
import { startPackCounts } from './pack-usage.mjs';

import {amountLabel, measures} from './pack-amounts.mjs';

const scale = 1_000_000n;
export const units = Object.keys(measures);
export const numericKeys = ['need', 'sizeA', 'priceA', 'sizeB', 'priceB'];
export const example = { need: '6', sizeA: '6', priceA: '2.40', sizeB: '12', priceB: '3.60' };
export const examples = { 'en-US': example, 'es-MX': { ...example, priceA: '32', priceB: '48' } };
export const defaultCurrency = { 'en-US': 'USD', 'es-MX': 'MXN' };
export function riceInputs(currency) {
  return {
    need: '400', needUnit: 'g', unit: 'kg', sizeA: '250', unitA: 'g', sizeB: '400', unitB: 'g',
    ...(currency === 'MXN' ? { priceA: '20', priceB: '28' } : { priceA: '1.50', priceB: '2.00' }),
  };
}

function unitPriceSample(locale, currency) {
  if (locale === 'es-MX') {
    return { need: '500', needUnit: 'mL', unit: 'L', sizeA: '500', unitA: 'mL', sizeB: '1', unitB: 'L',
      priceA: currency === 'MXN' ? '16' : '1.60', priceB: currency === 'MXN' ? '28' : '2.80' };
  }
  return { need: '12', needUnit: 'oz', unit: 'oz', sizeA: '12', unitA: 'oz', sizeB: '20', unitB: 'oz',
    priceA: currency === 'USD' ? '3.00' : '30', priceB: currency === 'USD' ? '4.00' : '40' };
}

export const copy = {
  'en-US': {
    heading: 'Your results',
    tryExamples: 'Try an example',
    riceButton: 'Rice by weight',
    unitPriceButton: 'Oats by ounce',
    bestRate: 'Best unit price',
    both: 'Both packs',
    riceExample: 'Example prices for 250 g and 400 g bags of rice. You need 400 g.',
    checkout: (n, cost) => 'Buy ' + n + (n === '1' ? ' pack' : ' packs') + ' for ' + cost + '.',
    lowerRate: (p, u, rate) => 'Pack ' + p + ' has the lower price per ' + u + ' at ' + rate + '.',
    equalRate: (u, rate) => 'Both packs cost ' + rate + ' per ' + u + '.',
    example:
      'Example · You need 6 eggs for dinner.',
    sample: 'Example prices. Enter the prices from your shelf.',
    scope: 'Use the price you’d pay for each pack. A mixed total assumes both sizes are available at the same store. Add any extra tax or fees separately.',
    mode: 'What do you want to compare?',
    whole: 'Whole packs',
    unitMode: 'Unit prices',
    need: 'Amount you need',
    needUnit: 'Unit needed',
    common: 'Compare prices per',
    currency: 'Currency',
    currencies: { USD: 'USD · US dollars', MXN: 'MXN · Mexican pesos' },
    pack: 'Pack',
    size: 'Pack size',
    sizeUnit: 'Pack unit',
    price: 'Price',
    compare: 'Compare packs',
    modes: {
      whole: 'See how many packs to buy, including a mix of sizes if it costs less.',
      unit: 'See which pack costs less for the same amount, such as one egg or one pound.',
    },
    units: [
      'Egg',
      'Piece',
      'Gram (g)',
      'Kilogram (kg)',
      'oz (weight)',
      'Pound (lb)',
      'Milliliter (mL)',
      'Liter (L)',
      'US fl oz',
    ],
    short: ['egg', 'piece', 'g', 'kg', 'oz', 'lb', 'mL', 'L', 'US fl oz'],
    plurals: ['eggs', 'pieces'],
    rate: (u) => 'Price per ' + u,
    amount: 'What you’d pay',
    left: 'Left over',
    packs: 'Packs to buy',
    caption: 'Buying only pack A or only pack B',
    mixCaption: 'At checkout with A, B or a mix of both',
    compareTrip: 'Different stores? Include the extra trip',
    tripTotals: 'Use these totals to compare two stores',
    tripPath: '/tools/second-store-trip-calculator/',
    unitCaption: 'Price per unit for each pack',
    mixed: (a, b, cost) => a === '1' && b === '1'
      ? 'Buy one of each for ' + cost + '.'
      : 'Buy ' + a + ' of pack A and ' + b + ' of pack B for ' + cost + '.',
    mixSaves: saving => 'You save ' + saving + ' compared with the lowest total for one size.',
    mixTies: 'You pay the same as the cheapest single-size option and have less left over.',
    mixLeft: left => left ? 'You’d have ' + left + ' left.' : 'You’d have exactly what you need.',
    print: 'Print comparison',
    productName: 'Item name (optional)',
    restoreLast: 'Continue my comparison',
    addEstimate: 'Add packs to my trip estimate',
    addTiedPack: id => 'Add pack ' + id + ' to my trip estimate',
    estimateTooLarge: 'This pack count is too large for the trip estimate. You can print the comparison.',
    estimateFailed: 'Your packs could not be saved to the estimate. You can still print this comparison.',
    estimatePath: '/tools/grocery-cost-estimator/',
    preset: (n) => n + ' eggs',
    cheaper: (p, s) => 'Pack ' + p + ' costs ' + s + ' less.',
    tie: (c) => 'Both options cost ' + c + '.',
    unitWin: (p, u) => 'Pack ' + p + ' costs less per ' + u + '.',
    unitTie: (u) => 'Both packs cost the same per ' + u + '.',
    zero: 'You already have enough. You need 0 packs.',
    pending: 'Compare again to see your updated results.',
    invalid: 'Check the marked fields to compare the packs.',
    enterPrices: (c) => 'Enter both pack prices in ' + c + ' to compare again.',
    needError: 'Enter 0 or more, with up to 6 decimal places.',
    sizeError: 'Enter a quantity above 0, with up to 6 decimal places.',
    priceError: 'Enter a price of 0 or more, with up to 2 decimal places.',
    decimalPoint: 'Use a decimal point, as in 30.50.',
    lengthError: 'Use at most 24 characters.',
    unitError: 'Choose units of the same type, such as grams and pounds.',
    newMeasure: 'Enter the quantities using the new units.',
    changed: 'Using your entries.',
    fallback: 'This example is available to read or print. Turn on JavaScript to enter your own prices.',
    volumeQuestion: 'How do I compare the price per liter or per 100 g?',
    volumeAnswer: 'For milk, divide the price by liters. Half a liter for $1.60 works out to $3.20 per liter. For a 400 g bag of rice, divide the price by 4. At $2 a bag, that’s 50¢ per 100 g.',
    bulkQuestion: 'Is buying in bulk cheaper?',
    bulkAnswer: 'It depends on how much you’ll use. Six eggs for $2.40 cost 40¢ each. A dozen for $3.60 cost 30¢ each. If you only need six, the smaller carton saves $1.20 today. If you’ll use all twelve, one dozen saves $1.20 over two small cartons.',
    rateQuestion: 'How do I calculate the price per ounce?',
    rateAnswer:
      'Divide the pack price by its weight in ounces. For example, 12 oz of oats for USD 3.60 costs USD 0.30 per ounce. For the price per pound, multiply by 16. That’s USD 4.80 per pound. Choose “oz (weight)” for food sold by weight. For a liquid measured in US fluid ounces, choose “US fl oz”.',
  },
  'es-MX': {
    heading: 'Resultado',
    tryExamples: 'Prueba un ejemplo',
    riceButton: 'Arroz por kilo',
    unitPriceButton: 'Leche por litro',
    bestRate: 'Mejor precio unitario',
    both: 'Ambos paquetes',
    riceExample: 'Ejemplo con 400\u00a0g de arroz.',
    checkout: (n, cost) => 'Compra ' + n + (n === '1' ? ' paquete' : ' paquetes') + ' por ' + cost + '.',
    lowerRate: (p, u, rate) => 'Por ' + u + ' conviene el paquete ' + p + ' (' + rate + ').',
    equalRate: (u, rate) => 'Ambos paquetes cuestan ' + rate + ' por ' + u + '.',
    example:
      'Ejemplo · Necesitas 6 huevos para la cena.',
    scope:
      'Anota el precio que pagarías por cada paquete. Para combinarlos, los dos tamaños deben estar disponibles en la misma tienda. Suma aparte los impuestos o cargos que falten.',
    sample: 'Precios de ejemplo. Puedes cambiarlos por los de tu tienda.',
    mode: '¿Qué quieres comparar?',
    whole: 'Paquetes completos',
    unitMode: 'Precios por unidad',
    need: 'Cantidad que necesitas',
    needUnit: 'Unidad que necesitas',
    common: 'Comparar el precio por',
    currency: 'Moneda',
    currencies: { USD: 'USD · Dólares', MXN: 'MXN · Pesos mexicanos' },
    pack: 'Paquete',
    size: 'Contenido',
    sizeUnit: 'Unidad',
    price: 'Precio',
    compare: 'Comparar paquetes',
    modes: {
      whole: 'Verás cuántos paquetes llevar y si ahorras al combinar los dos tamaños.',
      unit: 'Compara lo que cuesta la misma cantidad en cada paquete, por ejemplo, un huevo o un kilo.',
    },
    units: [
      'Huevo',
      'Pieza',
      'Gramo (g)',
      'Kilogramo (kg)',
      'oz (peso)',
      'Libra (lb)',
      'Mililitro (mL)',
      'Litro (L)',
      'fl oz (EUA)',
    ],
    short: ['huevo', 'pieza', 'g', 'kg', 'oz', 'lb', 'mL', 'L', 'fl oz de EE. UU.'],
    plurals: ['huevos', 'piezas'],
    rate: (u) => 'Precio por ' + u,
    amount: 'Total a pagar',
    left: 'Sobra',
    packs: 'Paquetes que compras',
    caption: 'Cuánto pagas si llevas solo A o solo B',
    mixCaption: 'Cuánto pagas por A, B o una combinación',
    compareTrip: '¿Son tiendas distintas? Suma el costo del viaje',
    tripTotals: 'Usar estos totales para comparar tiendas',
    tripPath: '/es/herramientas/conviene-ir-a-otra-tienda/',
    unitCaption: 'Precio por unidad de cada paquete',
    mixed: (a, b, cost) => a === '1' && b === '1'
      ? 'Lleva uno de cada tamaño por ' + cost + '.'
      : 'Con ' + a + ' del paquete A y ' + b + ' del B pagas ' + cost + '.',
    mixSaves: saving => 'Ahorras ' + saving + ' frente a la mejor opción de un solo tamaño.',
    mixTies: 'Pagas lo mismo que con la mejor opción de un solo tamaño y te sobra menos.',
    mixLeft: left => left ? 'Te llevas ' + left + ' de más.' : 'Te llevas justo lo que necesitas.',
    print: 'Imprimir comparación',
    productName: 'Producto (opcional)',
    restoreLast: 'Continuar mi comparación',
    addEstimate: 'Agregar los paquetes al cálculo del gasto',
    addTiedPack: id => 'Agregar el paquete ' + id + ' al cálculo del gasto',
    estimateTooLarge: 'La cantidad de paquetes es demasiado grande para el cálculo del gasto. Puedes imprimir la comparación.',
    estimateFailed: 'No se pudieron guardar los paquetes en el cálculo del gasto. Aún puedes imprimir esta comparación.',
    estimatePath: '/es/herramientas/calcular-gasto-del-super/',
    preset: (n) => n + ' huevos',
    cheaper: (p, s) => 'El paquete ' + p + ' cuesta ' + s + ' menos.',
    tie: (c) => 'Ambas opciones cuestan ' + c + '.',
    unitWin: (p, u) => 'El paquete ' + p + ' cuesta menos por ' + u + '.',
    unitTie: (u) => 'Ambos paquetes cuestan lo mismo por ' + u + '.',
    zero: 'Ya tienes suficiente. Necesitas 0 paquetes.',
    pending: 'Vuelve a comparar para ver los resultados actualizados.',
    invalid: 'Revisa los campos señalados para comparar los paquetes.',
    enterPrices: (c) => 'Ingresa ambos precios en ' + c + ' para volver a comparar.',
    needError: 'Ingresa 0 o más, con hasta 6 decimales.',
    sizeError: 'Ingresa una cantidad mayor que 0, con hasta 6 decimales.',
    priceError: 'Ingresa un precio de 0 o más, con hasta 2 decimales.',
    decimalPoint: 'Usa punto decimal, por ejemplo 30.50.',
    lengthError: 'Usa un máximo de 24 caracteres.',
    unitError: 'Elige unidades del mismo tipo, como gramos y libras.',
    newMeasure: 'Anota las cantidades con las nuevas unidades.',
    changed: 'Cálculo con los datos que ingresaste.',
    fallback: 'Puedes leer o imprimir este ejemplo. Activa JavaScript para ingresar tus propios precios.',
    volumeQuestion: '¿Cómo calculo el precio por litro?',
    volumeAnswer: 'Divide el precio entre los litros. Si 500 mL de leche cuestan 16 pesos, divide 16 entre 0.5. El litro sale en 32 pesos. Si el envase de un litro cuesta 28 pesos, ahorras 4 pesos por litro. Para el arroz, si una bolsa de 400 g cuesta 28 pesos, cada 100 g cuestan 7 pesos.',
    bulkQuestion: '¿Conviene comprar el paquete grande?',
    bulkAnswer: 'Depende de cuánto vayas a usar. Si solo necesitas seis huevos, pagar 32 pesos por seis te ahorra 16 pesos frente a la docena de 48. Si vas a usar los doce, la docena cuesta 16 pesos menos que dos cartones chicos.',
    rateQuestion: '¿Cuánto cuesta por kilo o por 100 g?',
    rateAnswer:
      'Divide el precio entre el peso en kilos. Por ejemplo, 250 g son 0.25 kg. Una bolsa de MXN 20 sale en MXN 80 por kilo (20 ÷ 0.25). Una bolsa de 400 g a MXN 28 sale en MXN 70 por kilo (28 ÷ 0.4). Para obtener el precio por 100 g, divide el precio por kilo entre 10. Para calcular el precio por gramo, divide el precio de la bolsa entre los gramos. La de 400 g sale en 7 centavos por gramo. Las bolsas cuestan MXN 8 y MXN 7 por 100 g, respectivamente. Si necesitas 400 g, con una bolsa grande pagas MXN 28. Con dos chicas pagarías MXN 40.',
  },
};
export function compatibleUnits(unit) {
  return units.filter((other) => measures[other][0] === measures[unit]?.[0]);
}
function readAmount(input, places) {
  if (!/^(?:\d+(?:\.\d*)?|\.\d+)$/.test(input)) return null;
  const [integer, fraction = ''] = input.split('.');
  return fraction.length > places ? null : BigInt(integer + fraction.padEnd(places, '0'));
}

// Find an integer x in [0, last] minimizing step*x + jump*floor((rise*x + offset)/run).
// After removing whole steps, the floor rises by zero or one. Between rises the cost
// is linear, so only an endpoint or the position just before/after a rise can win.
function cheapestStep(last, step, jump, rise, offset, run) {
  step += jump * (rise / run);
  rise %= run;
  offset %= run;
  if (step >= 0n && step + jump >= 0n) return 0n;
  if (step <= 0n && step + jump <= 0n) return last;

  const rises = (rise * last + offset) / run;
  const increasingBetweenRises = step > 0n;
  const endpoint = increasingBetweenRises ? 0n : last;
  if (rises === 0n) return endpoint;

  // Number rises from zero. The first x after rise i is
  // ceil(((i+1)*run - offset)/rise). Reverse the two axes to find the best rise.
  // The new divisor is the old remainder, as in Euclid’s algorithm.
  const boundary = run - offset - 1n + (increasingBetweenRises ? rise : 0n);
  const i = cheapestStep(rises - 1n, jump, step, run, boundary, rise);
  const candidate = (run * i + boundary) / rise;
  const cost = x => step * x + jump * ((rise * x + offset) / run);
  return cost(candidate) < cost(endpoint) ? candidate : endpoint;
}

function bestMix(A, B, need) {
  if (need === 0n) return null;
  const a = A.commonSize.top, b = B.commonSize.top;
  const solo = A.cents < B.cents || (A.cents === B.cents && A.remaining.top <= B.remaining.top) ? A : B;
  if (solo.cents === 0n && solo.remaining.top === 0n) return null;

  // For each possible number of A packs, take just enough B packs to finish.
  // The excess is always smaller than a pack. This weight ranks every lower
  // price first and uses the smaller excess to break equal-price ties.
  const weight = a > b ? a : b;
  const rankA = A.price * weight + a, rankB = B.price * weight + b;
  const countA = cheapestStep((need - 1n) / a, rankA, -rankB, a, B.remaining.top, b);
  const countB = (need - countA * a + b - 1n) / b;
  if (!countA || !countB) return null;
  const cents = countA * A.price + countB * B.price;
  const remaining = { top: countA * a + countB * b - need, bottom: A.remaining.bottom };
  if (cents > solo.cents || (cents === solo.cents && remaining.top >= solo.remaining.top)) return null;
  return { countA, countB, cents, remaining, saving: solo.cents - cents };
}

export function compareOffers(values) {
  const { unit = 'piece', needUnit = unit, unitA = unit, unitB = unit, mode = 'whole' } = values;
  const errors = {},
    amounts = {};
  for (const key of numericKeys) {
    if (key === 'need' && mode === 'unit') continue;
    const text = String(values[key] ?? '').trim();
    const price = key.startsWith('price');
    const amount = text.length <= 24 ? readAmount(text, price ? 2 : 6) : null;
    if (text.length > 24) errors[key] = 'lengthError';
    else if (amount === null || (key.startsWith('size') && amount === 0n))
      errors[key] = price ? 'priceError' : key === 'need' ? 'needError' : 'sizeError';
    else amounts[key] = amount;
  }
  if (!units.includes(unit)) errors.unit = 'unitError';
  for (const [key, value] of Object.entries({ unitA, unitB })) {
    if (!compatibleUnits(unit).includes(value)) errors[key] = 'unitError';
  }
  if (mode === 'whole' && !compatibleUnits(unit).includes(needUnit)) errors.needUnit = 'unitError';
  if (Object.keys(errors).length) return { errors };
  const neededInBase = mode === 'whole' ? amounts.need * measures[needUnit][1] : 0n;
  const unitFactor = measures[unit][1];
  function offer(size, price, packUnit) {
    const sizeInBase = size * measures[packUnit][1];
    const rate = { top: price * scale * unitFactor, bottom: 100n * sizeInBase };
    const commonSize = { top: sizeInBase, bottom: scale * unitFactor };
    if (mode === 'unit') return { rate, commonSize, price, size, packUnit };
    const packs = (neededInBase + sizeInBase - 1n) / sizeInBase;
    return {
      rate, commonSize, price, size, packUnit,
      packs,
      cents: packs * price,
      remaining: { top: packs * sizeInBase - neededInBase, bottom: scale * unitFactor },
    };
  }
  const A = offer(amounts.sizeA, amounts.priceA, unitA);
  const B = offer(amounts.sizeB, amounts.priceB, unitB);
  return { A, B, mode, unit, needUnit, neededInBase, need:values.need, sizeA:values.sizeA, sizeB:values.sizeB, mix: mode === 'whole' ? bestMix(A, B, neededInBase) : null };
}
function roundRatio({ top, bottom }, digits) {
  return (top * 10n ** BigInt(digits) * 2n + bottom) / (2n * bottom);
}
function decimal(value, digits, locale, trim = false) {
  const s = 10n ** BigInt(digits);
  const whole = new Intl.NumberFormat(locale).format(value / s);
  let frac = (value % s).toString().padStart(digits, '0');
  if (trim) frac = frac.replace(/0+$/, '');
  return digits && frac ? whole + '.' + frac : whole;
}
const money = (cents, locale, code) => code + '\u00a0' + decimal(cents, 2, locale);
export function comparisonView(result, locale, code) {
  const c = copy[locale],
    { A, B, unit, mode } = result;
  const needLabel = value => amountLabel(value,scale * measures[result.needUnit][1],result.needUnit,locale);
  const unitLabel = c.short[units.indexOf(unit)];
  const diff = A.rate.top * B.rate.bottom - B.rate.top * A.rate.bottom;
  // Add decimals when cent rounding would hide a positive rate or make distinct offers look tied.
  let digits = 2;
  while (
    digits < 64 &&
    ((diff !== 0n && roundRatio(A.rate, digits) === roundRatio(B.rate, digits)) ||
      [A, B].some((x) => x.rate.top > 0n && roundRatio(x.rate, digits) === 0n))
  )
    digits++;
  const rateDigits = (rate) => code + '\u00a0' + decimal(roundRatio(rate, digits), digits, locale);
  const rateWinner = diff === 0n ? null : diff < 0n ? 'A' : 'B';
  const unitSummary = rateWinner ? c.unitWin(rateWinner, unitLabel) : c.unitTie(unitLabel);
  const out = { summary: unitSummary, winner: rateWinner, rateLabel: c.rate(unitLabel) };
  for (const [letter, item] of Object.entries({ A, B })) {
    const i = units.indexOf(item.packUnit);
    const sizeUnit = i < 2 && item.size !== scale ? c.plurals[i] : c.short[i];
    const label = decimal(item.size, 6, locale, true) + ' ' + sizeUnit + ' (' + c.pack + ' ' + letter + ')';
    const cells = { label, rate: rateDigits(item.rate) };
    if (mode === 'whole') {
      cells.packs = new Intl.NumberFormat(locale).format(item.packs);
      cells.cost = money(item.cents, locale, code);
      cells.left = needLabel(item.remaining.top);
    }
    out[letter] = cells;
  }
  if (mode === 'unit' && rateWinner) {
    out.summary = out[rateWinner].label + ' · ' + out[rateWinner].rate + '/' + unitLabel;
  }
  if (mode === 'whole') {
    const delta = A.cents - B.cents;
    out.winner = delta === 0n ? null : delta < 0n ? 'A' : 'B';
    out.summary =
      A.packs === 0n && B.packs === 0n
        ? c.zero
        : out.winner
          ? out[out.winner].label + ' · ' + money(delta < 0n ? -delta : delta, locale, code) +
            (locale === 'es-MX' ? ' menos en caja.' : ' less at checkout.')
          : c.tie(money(A.cents, locale, code));
  }
  if (mode === 'whole' && !result.mix && (A.packs > 1n || B.packs > 1n)) {
    // Whole amounts can omit trailing zeros in the two short checkout equations.
    const price = cents => money(cents, locale, code).replace(/\.00$/, '');
    out.checkoutMath = ['A', 'B'].map(id =>
      id + ' · ' + out[id].packs + ' × ' + price(result[id].price) + ' = ' + price(result[id].cents)
    ).join('\n');
  }
  const rateDetail = rateWinner ? c.lowerRate(rateWinner, unitLabel, out[rateWinner].rate) : c.equalRate(unitLabel, out.A.rate);
  out.bestRate = (rateWinner ? c.pack + ' ' + rateWinner : c.both) + ' · ' + out[rateWinner ?? 'A'].rate + '/' + unitLabel;
  const checkout = mode === 'whole' && out.winner ? c.checkout(out[out.winner].packs, out[out.winner].cost) : '';
  out.detail = [checkout, rateDetail].filter(Boolean).join(' ');
  if (mode === 'whole' && !result.mix && out.winner && rateWinner && out.winner !== rateWinner) {
    const extra = out[rateWinner].left;
    out.detail = locale === 'es-MX'
      ? 'El paquete ' + rateWinner + ' cuesta menos por ' + unitLabel + ' e incluye ' + extra + ' de más' +
        '. Con el ' + out.winner + ' pagas menos en caja.'
      : 'Pack ' + rateWinner + ' costs less per ' + unitLabel + ' but leaves ' + extra +
        ' extra. Pack ' + out.winner + ' costs less at checkout.';
  }
  if (result.mix) {
    const { countA, countB, cents, remaining, saving } = result.mix;
    const count = new Intl.NumberFormat(locale);
    out.winner = 'mix';
    const size = countA * A.commonSize.top + countB * B.commonSize.top;
    out.mix = {
      label:(locale === 'es-MX' ? 'Combinación' : 'Mix') + ' · ' + count.format(countA) + ' A + ' + count.format(countB) + ' B',
      rate:rateDigits({top:cents * A.commonSize.bottom, bottom:100n * size}),
      cost:money(cents, locale, code), packs:count.format(countA + countB), left:needLabel(remaining.top),
    };
    out.summary = c.mixed(count.format(countA), count.format(countB), money(cents, locale, code));
    const left = remaining.top ? needLabel(remaining.top) : null;
    out.detail = [saving ? c.mixSaves(money(saving, locale, code)) : c.mixTies, c.mixLeft(left), rateDetail].join(' ');
  }
  if (mode === 'whole') {
    const es = locale === 'es-MX';
    const decision = remaining => [(es ? 'Necesitas ' : 'Requested ') + needLabel(result.neededInBase),
      (es ? 'Compras ' : 'Buying ') + needLabel(result.neededInBase + remaining.top),
      (es ? 'Sobrante ' : 'Left over ') + needLabel(remaining.top)].join(' · ');
    out.quantities = out.winner === null && A.remaining.top !== B.remaining.top
      ? ['A', 'B'].map(id => c.pack + ' ' + id + ' · ' + decision(result[id].remaining)).join('\n')
      : decision((result.mix || result[out.winner || 'A']).remaining);
  }
  const preferred = out.winner === 'B' ? out.B : out.A;
  out.metric = mode === 'whole'
    ? (result.mix ? money(result.mix.cents, locale, code) : preferred.cost)
    : preferred.rate;
  out.metricLabel = mode === 'whole'
    ? (locale === 'es-MX' ? 'Menor total en caja' : 'Lowest checkout total')
    : out.rateLabel;
  if (mode === 'unit' || ['kg', 'g', 'oz', 'L'].includes(unit)) {
    out.division = ['A', 'B'].map((id) => {
      const item = result[id];
      const size = roundRatio(item.commonSize, 9);
      const exact = size * item.commonSize.bottom === item.commonSize.top * 1_000_000_000n;
      const exactRate = roundRatio(item.rate, digits) * item.rate.bottom === item.rate.top * 10n ** BigInt(digits);
      return c.pack + ' ' + id + ' · ' + money(item.price, locale, code) + ' ÷ ' +
        decimal(size, 9, locale, true) + ' ' + unitLabel + (exact && exactRate ? ' = ' : ' ≈ ') + out[id].rate + '/' + unitLabel;
    }).join('. ') + '.';
  }
  return out;
}
// Keep the original like-unit arithmetic interface for callers using micro-units and cents.
export function comparePacks(values) {
  const result = compareOffers({ ...values, unit: 'piece', unitA: 'piece', unitB: 'piece', mode: 'whole' });
  if (result.errors) return result;
  const original = (x) => ({
    packs: x.packs,
    cents: x.cents,
    leftover: (x.remaining.top * scale) / x.remaining.bottom,
  });
  return { A: original(result.A), B: original(result.B) };
}
export function formatComparison(result, locale, unit, currencyCode = 'USD') {
  const c = copy[locale],
    diff = result.A.cents - result.B.cents;
  const cells = (x) => [
    new Intl.NumberFormat(locale).format(x.packs),
    money(x.cents, locale, currencyCode),
    decimal(x.leftover, 6, locale, true) +
      ' ' +
      (measures[unit][0] === 'count' && x.leftover !== scale
        ? c.plurals[units.indexOf(unit)]
        : c.short[units.indexOf(unit)]),
  ];
  return {
    summary:
      diff === 0n
        ? c.tie(money(result.A.cents, locale, currencyCode))
        : c.cheaper(diff < 0n ? 'A' : 'B', money(diff < 0n ? -diff : diff, locale, currencyCode)),
    A: cells(result.A),
    B: cells(result.B),
  };
}
export function enhanceCalculator(section) {
  const locale = section.dataset.locale,
    c = copy[locale];
  const form = section.querySelector('form'),
    status = section.querySelector('[data-status]');
  const results = section.querySelector('[data-pack-results]'),
    print = section.querySelector('[data-pack-print]');
  const transfer = section.querySelector('[data-pack-transfer]');
  const detours = section.querySelectorAll('[data-trip-compare], [data-trip-outcome]');
  let storePrices;
  // Only the three checkout totals cross pages. Item names and amounts
  // stay out of URLs, and the receiving calculator checks the currency.
  for (const detour of detours) detour.addEventListener('click', event => {
    if (!storePrices || event.defaultPrevented || event.button !== 0 ||
        event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return;
    try {
      sessionStorage.setItem('roominthecart:compare-stops:v1', JSON.stringify(storePrices));
    } catch { /* The destination also allows manual amounts. */ }
  });
  const product = transfer.querySelector('input');
  const buttons = transfer.querySelector('[data-transfer-actions]');
  const transferNote = transfer.querySelector('[data-transfer-note]');
  const newComparisonId = () => Array.from(crypto.getRandomValues(new Uint8Array(16)),
    byte => byte.toString(16).padStart(2, '0')).join('');
  let comparisonId = newComparisonId();
  let savedProduct = null;
  function startPurchase(name = '') {
    comparisonId = newComparisonId();
    savedProduct = null;
    product.value = name;
  }
  function changedProduct() {
    return savedProduct !== null && savedProduct.toLocaleLowerCase() !== product.value.trim().toLocaleLowerCase();
  }
  const lastComparisonKey = 'roominthecart:last-pack-comparison:v1';
  const restoreButton = section.querySelector('[data-pack-restore]');
  const resumeLink = document.querySelector('[data-resume-comparison]');
  const bookTrial = section.querySelector('[data-book-example]');
  function showBookTrial(active) {
    bookTrial.hidden = !active;
    section.querySelector('[data-example]').hidden = active;
  }
  bookTrial.querySelector('[data-book-own]').addEventListener('click', () => {
    showBookTrial(false);
    for (const key of ['priceA', 'priceB']) {
      fields[key].value = '';
      clearError(key);
    }
    section.querySelector('[data-example]').textContent = c.changed;
    markStale('currency');
    syncPresets();
    remember();
    fields.priceA.focus();
  });
  function showResume(visible) {
    restoreButton.hidden = !visible;
    if (resumeLink) {
      resumeLink.hidden = !visible;
      resumeLink.parentElement.querySelector('[href="#pack-priceA"]')?.classList.toggle('button', !visible);
    }
  }
  let checkout = null;
  let saving = false;
  const fields = Object.fromEntries(
    [...numericKeys, 'unit', 'needUnit', 'unitA', 'unitB', 'currency'].map((k) => [k, form.elements.namedItem(k)]),
  );
  const mode = () => form.elements.namedItem('mode').value;
  let countFirstComparison;
  let currency = defaultCurrency[locale],
    state = 'ready';
  function clearError(key) {
    fields[key].removeAttribute('aria-invalid');
    const element = section.querySelector('#pack-' + key + '-error');
    if (element) element.textContent = '';
  }
  function markStale(next = 'pending') {
    state = next;
    checkout = null;
    transfer.hidden = true;
    section.querySelector('[data-result-detail]').hidden = true;
    section.querySelector('[data-division]').hidden = true;
    status.parentElement.dataset.stale = 'true';
    section.querySelector('[data-checkout-math]').hidden = true;
    section.querySelector('[data-pack-quantities]').hidden = true;
    section.querySelector('[data-mix-scope]').hidden = true;
    for (const detour of detours) detour.hidden = true;
    storePrices = null;
    section.querySelector('[data-pack-metric]').hidden = true;
    section.querySelector('[data-rate-summary]').hidden = true;
    results.hidden = true;
    print.hidden = true;
    const text = next === 'currency' ? c.enterPrices(currency)
      : next === 'measure' ? c.newMeasure : next === 'invalid' ? c.invalid : c.pending;
    if (status.textContent !== text) status.textContent = text;
  }
  function setCurrency() {
    if (currency === fields.currency.value) return;
    currency = fields.currency.value;
    for (const key of ['priceA', 'priceB']) {
      fields[key].value = '';
      clearError(key);
    }
    section.querySelectorAll('[data-currency-code]').forEach((el) => {
      el.textContent = currency;
    });
    section.querySelector('[data-example]').textContent = c.changed;
    markStale('currency');
  }
  function restrictOfferUnits() {
    for (const key of ['needUnit', 'unitA', 'unitB']) {
      const selected = fields[key].value,
        allowed = compatibleUnits(fields.unit.value);
      fields[key].replaceChildren(...allowed.map((u) => new Option(c.units[units.indexOf(u)], u)));
      fields[key].value = allowed.includes(selected) ? selected : fields.unit.value;
    }
  }
  function setMode() {
    const unitOnly = mode() === 'unit';
    section.querySelectorAll('[data-whole]').forEach((el) => {
      el.hidden = unitOnly;
    });
    fields.need.disabled = unitOnly;
    fields.needUnit.disabled = unitOnly;
    if (unitOnly) clearError('need');
    section.querySelector('[data-comparison-caption]').textContent = unitOnly ? c.unitCaption : c.caption;
    section.querySelector('[data-mode-help]').textContent = c.modes[mode()];
  }
  function comparisonInput() {
    return { ...Object.fromEntries(Object.entries(fields).map(([key, field]) => [key, field.value])), mode: mode() };
  }
  function showTransfer(input, result, view) {
    const choices = packEstimateChoices(result, view);
    checkout = choices.length ? { choices, result, view, signature: JSON.stringify(input) } : null;
    transfer.hidden = !checkout;
    transferNote.textContent = '';
    if (!checkout) return;
    buttons.replaceChildren(...choices.map((choice, index) => {
      const button = document.createElement('button');
      button.type = 'button';
      button.className = 'pc-submit';
      button.dataset.transferChoice = String(index);
      button.textContent = choices.length > 1 ? c.addTiedPack(Object.keys(choice)[0]) : c.addEstimate;
      return button;
    }));
  }
  buttons.addEventListener('click', async event => {
    const choice = event.target.closest('button')?.dataset.transferChoice;
    if (choice === undefined || saving || !checkout) return;
    const displayed = checkout;
    if (JSON.stringify(comparisonInput()) !== displayed.signature) {
      render(true);
      return;
    }
    const name = product.value.trim();
    // Naming a previously unnamed pack still updates that purchase.
    const transferId = savedProduct && changedProduct() ? newComparisonId() : comparisonId;
    const lines = packEstimateLines(displayed.choices[Number(choice)], displayed.result, displayed.view,
      transferId, name, currency);
    if (lines.some(line => line.count.length > 24)) {
      transferNote.textContent = c.estimateTooLarge;
      return;
    }
    saving = true;
    try {
      const { addPacksToEstimate } = await import('./shopping-drafts.mjs');
      if (checkout !== displayed || JSON.stringify(comparisonInput()) !== displayed.signature) return;
      if (addPacksToEstimate(lines)) {
        comparisonId = transferId;
        savedProduct = name;
        saveLastComparison();
        remember();
        location.assign(c.estimatePath + '#trip-estimator');
      } else transferNote.textContent = c.estimateFailed;
    } catch {
      transferNote.textContent = c.estimateFailed;
    } finally {
      saving = false;
    }
  });
  function render(focusError, editing = false) {
    if (currency !== fields.currency.value) {
      setCurrency();
      if (focusError) fields.priceA.focus();
      return;
    }
    const input = comparisonInput();
    const result = compareOffers(input);
    if (editing && result.errors) {
      markStale();
      return;
    }
    let first = null;
    for (const key of [...numericKeys, 'unit', 'needUnit', 'unitA', 'unitB']) {
      clearError(key);
      if (result.errors?.[key]) {
        first ??= fields[key];
        fields[key].setAttribute('aria-invalid', 'true');
        const decimalComma = result.errors[key] === 'priceError' && /^\d+,\d{1,2}$/.test(fields[key].value.trim());
        section.querySelector('#pack-' + key + '-error').textContent = decimalComma ? c.decimalPoint : c[result.errors[key]];
      }
    }
    if (first) {
      markStale('invalid');
      if (focusError) first.focus();
      return;
    }
    const view = comparisonView(result, locale, currency);
    showTransfer(input, result, view);
    section.querySelectorAll('[data-rate-label]').forEach((el) => {
      el.textContent = view.rateLabel;
    });
    section.querySelector('[data-mix-scope]').hidden = !view.mix;
    section.querySelector('[data-comparison-caption]').textContent = view.mix ? c.mixCaption :
      result.mode === 'unit' ? c.unitCaption : c.caption;
    const tripAmounts = view.mix && [result.A, result.B, result.mix].map(({cents}) =>
      String(cents / 100n) + '.' + String(cents % 100n).padStart(2, '0'));
    const market = currency === 'MXN' ? 'es-MX' : 'en-US';
    storePrices = null;
    if (tripAmounts && tripAmounts.every(price => price.length <= 24)) {
      const local = market === locale ? view : comparisonView(result, market, currency);
      storePrices = {currency, amounts:tripAmounts, leftovers:[local.A.left, local.B.left, local.mix.left]};
    }
    for (const detour of detours) {
      detour.hidden = !storePrices;
      if (!storePrices) continue;
      const language = locale === market ? '' : market === 'es-MX' ? ' · En español' : ' · In English';
      detour.textContent = (detour.hasAttribute('data-trip-outcome') ? c.tripTotals : c.compareTrip) + language;
      detour.href = copy[market].tripPath + '#compare-packs';
      detour.hreflang = market;
    }
    section.querySelector('[data-offer="mix"]')?.remove();
    if (view.mix) {
      const first = section.querySelector('[data-offer="A"]');
      const mix = first.cloneNode(true);
      mix.dataset.offer = 'mix';
      first.before(mix);
    }
    for (const id of view.mix ? ['mix', 'A', 'B'] : ['A', 'B']) {
      const row = section.querySelector('[data-offer="' + id + '"]');
      row.dataset.winner = String(view.winner === id);
      row.querySelectorAll('[data-value]').forEach((el) => {
        el.textContent = view[id][el.dataset.value] ?? '';
      });
    }
    results.hidden = false;
    print.hidden = false;
    state = 'ready';
    status.textContent = view.summary;
    const checkoutMath = section.querySelector('[data-checkout-math]');
    checkoutMath.textContent = view.checkoutMath ?? '';
    checkoutMath.hidden = !view.checkoutMath;
    const quantities = section.querySelector('[data-pack-quantities]');
    quantities.hidden = !view.quantities;
    quantities.textContent = view.quantities || '';
    status.parentElement.dataset.stale = 'false';
    section.querySelector('[data-metric-label]').textContent = view.metricLabel;
    section.querySelector('[data-metric-value]').textContent = view.metric;
    section.querySelector('[data-pack-metric]').hidden = false;
    section.querySelector('[data-best-rate]').textContent = view.bestRate;
    section.querySelector('[data-rate-summary]').hidden = result.mode !== 'whole';
    const detail = section.querySelector('[data-result-detail]');
    detail.textContent = view.detail;
    detail.hidden = false;
    const division = section.querySelector('[data-division]');
    division.textContent = view.division ?? '';
    division.hidden = !view.division;
    return true;
  }
  function matchesSample(values) {
    return Object.entries(values).every(([key, value]) => fields[key].value === value);
  }
  function syncPresets() {
    for (const button of form.querySelectorAll('[data-need]')) {
      const selected = mode() === 'whole' && fields.unit.value === 'egg' && button.dataset.need === fields.need.value;
      button.setAttribute('aria-pressed', String(selected));
    }
    for (const button of form.querySelectorAll('[data-sample]')) {
      const sample = button.dataset.sample === 'rice' ? riceInputs(currency) : unitPriceSample(locale, currency);
      const selected = mode() === 'whole' && matchesSample(sample);
      button.setAttribute('aria-pressed', String(selected));
    }
  }
  function preview() {
    section.querySelector('[data-example]').textContent = c.changed;
    syncPresets();
    render(false, true);
  }
  form.addEventListener('input', ({ target }) => {
    if (!numericKeys.includes(target.name)) return;
    clearError(target.name);
    preview();
  });
  form.addEventListener('change', ({ target }) => {
    const key = target.name;
    if (key === 'mode') {
      setMode();
      syncPresets();
      render(false);
    } else if (key === 'currency') {
      setCurrency();
      syncPresets();
    } else if (['unit', 'needUnit', 'unitA', 'unitB'].includes(key)) {
      if (key === 'unit') {
        const changedFamily = !compatibleUnits(target.value).includes(fields.unitA.value);
        restrictOfferUnits();
        if (changedFamily) {
          // Switching from weight to eggs before tapping a carton preset
          // must not replace a saved bag. Keep a newly typed product name.
          if (savedProduct !== null) startPurchase(changedProduct() ? product.value : '');
          // A quantity in ounces by weight cannot be reused as a fluid volume.
          for (const field of ['sizeA', 'sizeB', 'need']) {
            fields[field].value = '';
            clearError(field);
          }
          section.querySelector('[data-example]').textContent = c.changed;
          syncPresets();
          markStale('measure');
          return;
        }
      }
      preview();
    }
  });
  form.addEventListener('submit', (event) => {
    event.preventDefault();
    if (render(true)) {
      countFirstComparison?.();
      saveLastComparison();
      status.parentElement.focus();
    }
  });
  function loadSample(button) {
    showBookTrial(false);
    const sample = button.dataset.sample;
    form.elements.namedItem('mode').value = 'whole';
    // The egg quantity shortcuts also work with the shopper's own egg prices.
    const exampleNote = section.querySelector('[data-example]');
    const wasExample = exampleNote.textContent !== c.changed;
    const loadPacks = sample || fields.unit.value !== 'egg' ||
      (!fields.priceA.value && !fields.priceB.value) || (!fields.sizeA.value && !fields.sizeB.value);
    if (loadPacks) {
      const values = sample === 'rice' ? riceInputs(currency)
        : sample === 'unit-price' ? unitPriceSample(locale, currency)
        : { ...examples[currency === 'MXN' ? 'es-MX' : 'en-US'], unit: 'egg', needUnit: 'egg', unitA: 'egg', unitB: 'egg' };
      // A different example is a separate purchase, even without a product
      // name. Keep the current purchase for egg counts or the active example.
      if (sample ? !matchesSample(values) : fields.unit.value !== 'egg') {
        startPurchase();
      }
      fields.unit.value = values.unit;
      restrictOfferUnits();
      for (const [key, value] of Object.entries(values)) fields[key].value = value;
    }
    if (!sample) fields.need.value = button.dataset.need;
    exampleNote.textContent = sample === 'rice' ? c.riceExample : loadPacks || wasExample ? c.sample : c.changed;
    setMode();
    syncPresets();
    render(true);
  }
  for (const button of form.querySelectorAll('[data-need], [data-sample]')) {
    button.addEventListener('click', () => loadSample(button));
  }
  print.addEventListener('click', () => window.print());
  const numericDraft = value => {
    const text = typeof value === 'string' ? value.trim() : '';
    return /^[0-9.]{0,24}$/.test(text) ? text : '';
  };
  const transferKey = 'pack-calculator-language';
  const pairedPath = locale === 'en-US' ? '/es/herramientas/comparar-paquetes/' : '/tools/pack-calculator/';
  function currentDraft() {
    return {
      comparisonId, product: product.value, savedProduct,
      values: Object.fromEntries(numericKeys.map(key => [key, numericDraft(fields[key].value)])),
      unit: fields.unit.value, needUnit: fields.needUnit.value,
      unitA: fields.unitA.value, unitB: fields.unitB.value,
      ...(!bookTrial.hidden && {bookTrial: true}),
      currency, mode: mode(), state, usingExample: section.querySelector('[data-example]').textContent !== c.changed,
    };
  }
  function saveLastComparison() {
    if (!bookTrial.hidden) return;
    try {
      const saved = JSON.stringify(currentDraft());
      try {
        localStorage.setItem(lastComparisonKey, saved);
        sessionStorage.removeItem(lastComparisonKey);
      } catch { sessionStorage.setItem(lastComparisonKey, saved); }
      showResume(false);
    } catch { /* A confirmed calculation still works without tab storage. */ }
  }
  // WebKit can discard history.state on Back. The navigation entry key survives that traversal
  // and changes for a new visit to the same URL, keeping the local market's default intact.
  function entryDraftKey() {
    const key = window.navigation?.currentEntry?.key;
    return key && 'pack-comparison:' + key;
  }
  function remember() {
    const draft = currentDraft();
    const key = entryDraftKey();
    try {
      if (key) {
        sessionStorage.setItem(key, JSON.stringify(draft));
        return;
      }
    } catch {
      /* Fall back to the browser's history entry when tab storage is restricted. */
    }
    try {
      history.replaceState({ ...history.state, packComparison: draft }, '');
    } catch {
      /* The calculator still works without storage. */
    }
  }
  form.addEventListener('change', remember);
  form.addEventListener('submit', remember);
  form.addEventListener('click', event => {
    if (event.target.closest('[data-need], [data-sample]')) remember();
  });
  window.addEventListener('pagehide', remember);

  for (const link of document.querySelectorAll('a[href]')) {
    if (link.origin !== location.origin || link.pathname !== pairedPath) continue;
    link.addEventListener('click', (e) => {
      if (e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
      setCurrency();
      remember();
      try {
        sessionStorage.setItem(transferKey, JSON.stringify({ ...currentDraft(), destination: pairedPath }));
        link.hash = 'pack-calculator';
      } catch {
        /* A language link still works when tab storage is disabled. */
      }
    });
  }
  let draft = history.state?.packComparison;
  try {
    const key = entryDraftKey();
    if (key) draft = JSON.parse(sessionStorage.getItem(key)) ?? draft;
    const transfer = JSON.parse(sessionStorage.getItem(transferKey));
    if (transfer?.destination === location.pathname && location.hash === '#pack-calculator') draft = transfer;
    sessionStorage.removeItem(transferKey);
  } catch {
    /* Use the locale example. */
  }
  function validDraft(item) {
    return item?.values && units.includes(item.unit) && Object.hasOwn(c.currencies, item.currency ?? 'USD');
  }
  function applyDraft(draft) {
    showBookTrial(draft.bookTrial === true);
    if (typeof draft.comparisonId === 'string' && /^[a-f0-9]{32}$/i.test(draft.comparisonId)) comparisonId = draft.comparisonId;
    product.value = typeof draft.product === 'string' ? draft.product.slice(0, 100) : '';
    // The editable name may have changed since the last transfer. Only
    // older drafts use the visible name as their starting point.
    savedProduct = draft.savedProduct === null ? null : typeof draft.savedProduct === 'string'
      ? draft.savedProduct.slice(0, 100).trim() : product.value.trim();
    currency = draft.currency ?? 'USD';
    fields.currency.value = currency;
    for (const key of numericKeys) fields[key].value = numericDraft(draft.values[key]);
    fields.unit.value = draft.unit;
    restrictOfferUnits();
    for (const key of ['needUnit', 'unitA', 'unitB'])
      fields[key].value = compatibleUnits(draft.unit).includes(draft[key]) ? draft[key] : draft.unit;
    form.querySelector('#pack-mode-' + (draft.mode === 'unit' ? 'unit' : 'whole')).checked = true;
    section.querySelectorAll('[data-currency-code]').forEach((el) => {
      el.textContent = currency;
    });
    section.querySelector('[data-example]').textContent = draft.usingExample === true ? c.sample : c.changed;
    state = draft.state ?? (draft.enteringPrices ? 'currency' : draft.pending ? 'pending' : 'ready');
  }
  let last;
  try { last = JSON.parse(sessionStorage.getItem(lastComparisonKey)); } catch { /* Storage is optional. */ }
  if (!validDraft(last)) {
    try { last = JSON.parse(localStorage.getItem(lastComparisonKey)); } catch { /* Storage is optional. */ }
  }
  const explicitShelf = document.getElementById(location.hash.slice(1))?.hasAttribute('data-shelf-preset');
  const continuing = !validDraft(draft) && !explicitShelf && validDraft(last);
  if (continuing) draft = last;
  if (validDraft(draft)) {
    applyDraft(draft);
  } else {
    // Each challenge link opens a fresh tab with a fixed, public shelf example.
    const shelf = document.getElementById(location.hash.slice(1));
    if (shelf?.hasAttribute('data-shelf-preset') && section.contains(shelf)) {
      showBookTrial(shelf.hasAttribute('data-book-pack'));
      const preset = JSON.parse(shelf.dataset.shelfPreset);
      fields.unit.value = preset.unit;
      restrictOfferUnits();
      fields.needUnit.value = preset.needUnit ?? preset.unit;
      for (const key of [...numericKeys, 'unitA', 'unitB']) fields[key].value = preset[key];
      form.querySelector('#pack-mode-' + preset.mode).checked = true;
      section.querySelector('[data-example]').textContent = shelf.dataset.shelfTitle + ' · ' + c.sample;
    } else restrictOfferUnits();
  }
  setMode();
  syncPresets();
  if (['currency', 'measure', 'pending'].includes(state)) markStale(state);
  else render(false);
  if (draft) remember();
  try {
    if (validDraft(last) && (continuing || last.comparisonId !== comparisonId)) {
      restoreButton.textContent = c.restoreLast + ' · ' + [last.product, last.currency].filter(Boolean).join(' · ');
      showResume(true);
      if (resumeLink) {
        resumeLink.textContent = c.restoreLast;
        resumeLink.addEventListener('click', event => {
          event.preventDefault();
          restoreButton.click();
          status.parentElement.scrollIntoView({block:'center'});
        });
      }
      restoreButton.addEventListener('click', () => {
        applyDraft(last);
        setMode();
        syncPresets();
        render(true);
        remember();
        showResume(false);
        status.parentElement.focus();
      });
    }
  } catch { /* A new visit always starts with its local example. */ }
  form.inert = false;
  countFirstComparison = startPackCounts(section);
}
if (typeof document !== 'undefined')
  document.querySelectorAll('.pack-calculator').forEach(enhanceCalculator);
