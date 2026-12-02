// The integer factors below use one scale within each measurement family.
const scale = 1_000_000n;
const measures = {
  egg: ['count', 1n],
  piece: ['count', 1n],
  g: ['mass', 10_000_000_000n],
  kg: ['mass', 10_000_000_000_000n],
  oz: ['mass', 283_495_231_250n],
  lb: ['mass', 4_535_923_700_000n],
  mL: ['volume', 10_000_000_000n],
  L: ['volume', 10_000_000_000_000n],
  'fl-oz': ['volume', 295_735_295_625n],
};
export const units = Object.keys(measures);
export const numericKeys = ['need', 'sizeA', 'priceA', 'sizeB', 'priceB'];
export const example = { need: '6', sizeA: '6', priceA: '2.40', sizeB: '12', priceB: '3.60' };
export const examples = { 'en-US': example, 'es-MX': { ...example, priceA: '32', priceB: '48' } };
export const defaultCurrency = { 'en-US': 'USD', 'es-MX': 'MXN' };
export const copy = {
  'en-US': {
    heading: 'Your pack comparison',
    example:
      'Example prices. A carton of 6 eggs costs USD 2.40. A dozen costs USD 3.60. Dinner needs 6 eggs.',
    sample: 'Fictional egg prices. You can replace them with the prices on your shelf.',
    scope: 'The total uses your pack prices. Count any additional tax or order fees separately.',
    mode: 'What do you want to compare?',
    whole: 'Whole packs',
    unitMode: 'Unit prices',
    need: 'Amount you need',
    common: 'Compare prices per',
    currency: 'Currency',
    currencies: { USD: 'US dollars (USD)', MXN: 'Mexican pesos (MXN)' },
    pack: 'Pack',
    size: 'Amount in one pack',
    sizeUnit: 'Pack unit',
    price: 'Price for one pack',
    compare: 'Compare packs',
    modes: {
      whole: 'Compare what you would pay to bring home enough.',
      unit: 'Compare prices for the same amount of food.',
    },
    units: [
      'Egg',
      'Piece',
      'Gram (g)',
      'Kilogram (kg)',
      'Ounce by weight (oz)',
      'Pound (lb)',
      'Milliliter (mL)',
      'Liter (L)',
      'US fluid ounce (fl oz)',
    ],
    short: ['egg', 'piece', 'g', 'kg', 'oz', 'lb', 'mL', 'L', 'US fl oz'],
    plurals: ['eggs', 'pieces'],
    rate: (u) => 'Price per ' + u,
    amount: 'Amount paid',
    left: 'Left over',
    packs: 'Packs to buy',
    caption: 'Comparison for one grocery item',
    print: 'Print comparison',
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
    lengthError: 'Use at most 24 characters.',
    unitError: 'Choose units of the same type, such as grams and pounds.',
    changed: 'Using your entries.',
    fallback: 'This example is available to read or print. Turn on JavaScript to enter your own prices.',
    rateQuestion: 'How do I calculate the price per ounce?',
    rateAnswer:
      'Divide the pack price by its weight in ounces. For example, 12 oz of oats for USD 3.60 costs USD 0.30 per ounce. Choose “Ounce by weight (oz)” to compare packs labeled in ounces, pounds or grams.',
  },
  'es-MX': {
    heading: 'Compara tus paquetes',
    example:
      'Precios de ejemplo. El paquete de 6 huevos cuesta MXN 32 y la docena cuesta MXN 48. Para la cena necesitas 6 huevos.',
    scope:
      'El total usa los precios que ingresas. Cuenta por separado cualquier impuesto o cargo adicional del pedido.',
    sample: 'Precios de ejemplo del huevo. Puedes cambiarlos por los de tu tienda.',
    mode: '¿Qué quieres comparar?',
    whole: 'Paquetes completos',
    unitMode: 'Precios por unidad',
    need: 'Cantidad que necesitas',
    common: 'Comparar el precio por',
    currency: 'Moneda',
    currencies: { USD: 'Dólares estadounidenses (USD)', MXN: 'Pesos mexicanos (MXN)' },
    pack: 'Paquete',
    size: 'Cantidad por paquete',
    sizeUnit: 'Unidad del paquete',
    price: 'Precio de un paquete',
    compare: 'Comparar paquetes',
    modes: {
      whole: 'Calcula cuánto pagarías para llevarte la cantidad que necesitas.',
      unit: 'Compara los precios de la misma cantidad de alimento.',
    },
    units: [
      'Huevo',
      'Pieza',
      'Gramo (g)',
      'Kilogramo (kg)',
      'Onza de peso (oz)',
      'Libra (lb)',
      'Mililitro (mL)',
      'Litro (L)',
      'Onza líquida de EE. UU. (fl oz)',
    ],
    short: ['huevo', 'pieza', 'g', 'kg', 'oz', 'lb', 'mL', 'L', 'fl oz de EE. UU.'],
    plurals: ['huevos', 'piezas'],
    rate: (u) => 'Precio por ' + u,
    amount: 'Total a pagar',
    left: 'Sobrante',
    packs: 'Paquetes que compras',
    caption: 'Comparación para un producto del súper',
    print: 'Imprimir comparación',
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
    lengthError: 'Usa un máximo de 24 caracteres.',
    unitError: 'Elige unidades del mismo tipo, como gramos y libras.',
    changed: 'Cálculo con los datos que ingresaste.',
    fallback: 'Puedes leer o imprimir este ejemplo. Activa JavaScript para ingresar tus propios precios.',
    rateQuestion: '¿Cómo se calcula el precio por kilo?',
    rateAnswer:
      'Divide el precio entre el peso en kilos. Por ejemplo, 750 g de arroz equivalen a 0.75 kg. Si la bolsa cuesta MXN 36, el kilo sale en MXN 48. Elige “Kilogramo (kg)” para comparar paquetes marcados en gramos o kilos.',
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
export function compareOffers(values) {
  const { unit = 'piece', unitA = unit, unitB = unit, mode = 'whole' } = values;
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
  if (Object.keys(errors).length) return { errors };
  const unitFactor = measures[unit][1];
  function offer(size, price, packUnit) {
    const sizeInBase = size * measures[packUnit][1];
    const rate = { top: price * scale * unitFactor, bottom: 100n * sizeInBase };
    if (mode === 'unit') return { rate };
    const neededInBase = amounts.need * unitFactor;
    const packs = (neededInBase + sizeInBase - 1n) / sizeInBase;
    return {
      rate,
      packs,
      cents: packs * price,
      remaining: { top: packs * sizeInBase - neededInBase, bottom: scale * unitFactor },
    };
  }
  return {
    A: offer(amounts.sizeA, amounts.priceA, unitA),
    B: offer(amounts.sizeB, amounts.priceB, unitB),
    mode,
    unit,
  };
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
    const cells = { rate: rateDigits(item.rate) };
    if (mode === 'whole') {
      const rounded = roundRatio(item.remaining, 6);
      const exact = rounded * item.remaining.bottom === item.remaining.top * scale;
      const label =
        measures[unit][0] === 'count' && item.remaining.top !== item.remaining.bottom
          ? c.plurals[units.indexOf(unit)]
          : unitLabel;
      cells.packs = new Intl.NumberFormat(locale).format(item.packs);
      cells.cost = money(item.cents, locale, code);
      cells.left = (exact ? '' : '≈ ') + decimal(rounded, 6, locale, true) + ' ' + label;
    }
    out[letter] = cells;
  }
  if (mode === 'whole') {
    const delta = A.cents - B.cents;
    out.winner = delta === 0n ? null : delta < 0n ? 'A' : 'B';
    out.summary =
      A.packs === 0n && B.packs === 0n
        ? c.zero
        : out.winner
          ? c.cheaper(out.winner, money(delta < 0n ? -delta : delta, locale, code))
          : c.tie(money(A.cents, locale, code));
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
  const fields = Object.fromEntries(
    [...numericKeys, 'unit', 'unitA', 'unitB', 'currency'].map((k) => [k, form.elements.namedItem(k)]),
  );
  const mode = () => form.elements.namedItem('mode').value;
  let currency = defaultCurrency[locale],
    state = 'ready';
  function clearError(key) {
    fields[key].removeAttribute('aria-invalid');
    const element = section.querySelector('#pack-' + key + '-error');
    if (element) element.textContent = '';
  }
  function markStale(next = 'pending') {
    state = next;
    results.hidden = true;
    print.hidden = true;
    const text = next === 'currency' ? c.enterPrices(currency) : next === 'invalid' ? c.invalid : c.pending;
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
    for (const key of ['unitA', 'unitB']) {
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
    if (unitOnly) clearError('need');
    section.querySelector('[data-presets]').hidden = unitOnly || fields.unit.value !== 'egg';
    section.querySelector('[data-mode-help]').textContent = c.modes[mode()];
  }
  function render(focusError) {
    if (currency !== fields.currency.value) {
      setCurrency();
      if (focusError) fields.priceA.focus();
      return;
    }
    const input = Object.fromEntries(Object.entries(fields).map(([k, el]) => [k, el.value]));
    const result = compareOffers({ ...input, mode: mode() });
    let first = null;
    for (const key of [...numericKeys, 'unit', 'unitA', 'unitB']) {
      clearError(key);
      if (result.errors?.[key]) {
        first ??= fields[key];
        fields[key].setAttribute('aria-invalid', 'true');
        section.querySelector('#pack-' + key + '-error').textContent = c[result.errors[key]];
      }
    }
    if (first) {
      markStale('invalid');
      if (focusError) first.focus();
      return;
    }
    const view = comparisonView(result, locale, currency);
    section.querySelectorAll('[data-rate-label]').forEach((el) => {
      el.textContent = view.rateLabel;
    });
    for (const id of ['A', 'B']) {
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
  }
  function syncPresets() {
    for (const button of form.querySelectorAll('[data-need]')) {
      button.setAttribute('aria-pressed', String(button.dataset.need === fields.need.value));
    }
  }
  form.addEventListener('input', (e) => {
    const key = e.target.name;
    if (!numericKeys.includes(key)) return;
    clearError(key);
    syncPresets();
    section.querySelector('[data-example]').textContent = c.changed;
    markStale();
  });
  form.addEventListener('change', (e) => {
    const key = e.target.name;
    if (key === 'mode') {
      setMode();
      render(false);
      return;
    }
    if (key === 'currency') {
      setCurrency();
      return;
    }
    if (key === 'unit') {
      restrictOfferUnits();
      setMode();
    }
    if (['unit', 'unitA', 'unitB'].includes(key)) {
      section.querySelector('[data-example]').textContent = c.changed;
      markStale();
    }
  });
  form.addEventListener('submit', (e) => {
    e.preventDefault();
    render(true);
  });
  for (const button of form.querySelectorAll('[data-need]')) {
    button.addEventListener('click', () => {
      fields.need.value = button.dataset.need;
      syncPresets();
      section.querySelector('[data-example]').textContent = c.changed;
      render(true);
    });
  }
  print.addEventListener('click', () => window.print());
  const numericDraft = (v) => (typeof v === 'string' && /^[0-9.]{0,24}$/.test(v) ? v : '');
  const transferKey = 'pack-calculator-language';
  const pairedPath = locale === 'en-US' ? '/es/herramientas/comparar-paquetes/' : '/tools/pack-calculator/';
  for (const link of document.querySelectorAll('a[href]')) {
    if (link.origin !== location.origin || link.pathname !== pairedPath) continue;
    link.addEventListener('click', (e) => {
      if (e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
      setCurrency();
      const values = Object.fromEntries(numericKeys.map((k) => [k, numericDraft(fields[k].value)]));
      const usingExample = section.querySelector('[data-example]').textContent !== c.changed;
      try {
        sessionStorage.setItem(
          transferKey,
          JSON.stringify({
            destination: pairedPath,
            values,
            currency,
            unit: fields.unit.value,
            unitA: fields.unitA.value,
            unitB: fields.unitB.value,
            mode: mode(),
            state,
            usingExample,
          }),
        );
        link.hash = 'pack-calculator';
      } catch {
        /* A language link still works when tab storage is disabled. */
      }
    });
  }
  let draft;
  try {
    draft = JSON.parse(sessionStorage.getItem(transferKey));
    sessionStorage.removeItem(transferKey);
  } catch {
    /* Use the locale example. */
  }
  if (
    draft?.destination === location.pathname &&
    location.hash === '#pack-calculator' &&
    draft.values &&
    units.includes(draft.unit) &&
    Object.hasOwn(c.currencies, draft.currency ?? 'USD')
  ) {
    currency = draft.currency ?? 'USD';
    fields.currency.value = currency;
    for (const key of numericKeys) fields[key].value = numericDraft(draft.values[key]);
    fields.unit.value = draft.unit;
    restrictOfferUnits();
    for (const key of ['unitA', 'unitB'])
      fields[key].value = compatibleUnits(draft.unit).includes(draft[key]) ? draft[key] : draft.unit;
    form.querySelector('#pack-mode-' + (draft.mode === 'unit' ? 'unit' : 'whole')).checked = true;
    section.querySelectorAll('[data-currency-code]').forEach((el) => {
      el.textContent = currency;
    });
    section.querySelector('[data-example]').textContent = draft.usingExample === true ? c.sample : c.changed;
    state = draft.state ?? (draft.enteringPrices ? 'currency' : draft.pending ? 'pending' : 'ready');
  } else restrictOfferUnits();
  setMode();
  syncPresets();
  if (state === 'currency' || state === 'pending') markStale(state);
  else render(false);
  form.hidden = false;
}
if (typeof document !== 'undefined')
  document.querySelectorAll('.pack-calculator').forEach(enhanceCalculator);
