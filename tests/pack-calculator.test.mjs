import assert from 'node:assert/strict';
import test from 'node:test';
import {
  compareOffers,
  comparisonView,
  compatibleUnits,
  comparePacks,
  examples,
  defaultCurrency,
  formatComparison,
} from '../src/assets/pack-calculator.mjs';
import { packCalculator } from '../src/pack-calculator.mjs';

const eggs = (locale = 'en-US', changes = {}) => ({ ...examples[locale], unit: 'egg', ...changes });
const clean = (s) => s.replace(/\s+/g, ' ');

for (const [locale, amount, small, dozen] of [
  ['en-US', '1.20', '0.40', '0.30'],
  ['es-MX', '16.00', '5.33', '4.00'],
]) {
  const code = defaultCurrency[locale];
  test(locale + ' six eggs favor the small pack and twelve favor the dozen', () => {
    const result = (n) => comparisonView(compareOffers(eggs(locale, { need: n })), locale, code);
    const six = result('6'),
      twelve = result('12');
    assert.equal(six.winner, 'A');
    assert.equal(twelve.winner, 'B');
    assert.ok(clean(six.summary).includes(code + ' ' + amount));
    assert.equal(six.A.packs, '1');
    assert.equal(six.B.left, locale === 'en-US' ? '6 eggs' : '6 huevos');
    assert.equal(clean(six.A.rate), code + ' ' + small);
    assert.equal(clean(six.B.rate), code + ' ' + dozen);
    assert.equal(twelve.A.packs, '2');
    assert.equal(twelve.B.packs, '1');
  });
  test(locale + ' unit-only comparison ignores an empty required amount', () => {
    const value = comparisonView(compareOffers(eggs(locale, { need: '', mode: 'unit' })), locale, code);
    assert.equal(value.winner, 'B');
    assert.equal(clean(value.B.rate), code + ' ' + dozen);
    assert.equal(value.A.packs, undefined);
  });
  test(locale + ' mixes cartons for 18 eggs and keeps the two single-size totals visible', () => {
    const result = compareOffers(eggs(locale, { need: '18' }));
    const view = comparisonView(result, locale, code);
    assert.deepEqual([result.mix.countA, result.mix.countB, result.mix.remaining.top], [1n, 1n, 0n]);
    assert.equal(result.mix.cents, locale === 'en-US' ? 600n : 8000n);
    assert.equal(result.mix.saving, locale === 'en-US' ? 120n : 1600n);
    assert.equal(view.winner, 'mix');
    assert.ok(clean(view.summary).includes(locale === 'en-US' ? 'USD 6.00' : 'MXN 80.00'));
    assert.ok(clean(view.detail).includes(locale === 'en-US' ? 'USD 1.20' : 'MXN 16.00'));
    assert.equal(view.A.cost, view.B.cost);
  });
  test(locale + ' server HTML contains the complete worked example without JavaScript', () => {
    const html = packCalculator(locale);
    for (const bit of [
      'id="pack-calculator"',
      'data-value="rate"',
      'data-offer="A"',
      'data-offer="B"',
      '<noscript>',
      '<form inert',
      'role="status"',
      'id="pack-mode-unit"',
      'id="pack-unitA"',
      'id="pack-unitB"',
      'data-pack-print',
    ])
      assert.ok(html.includes(bit), bit);
    const sample = locale === 'es-MX'
      ? ['MXN 12.00', 'MXN 80.00', 'MXN 70.00', 'MXN 40.00', 'MXN 28.00', '400 g (Paquete B)']
      : ['USD ' + amount, 'USD ' + small, '6 eggs (Pack A)'];
    for (const value of sample) assert.ok(clean(html).includes(value), value);
  });
}
test('ounces against pounds and grams against kilograms convert without floating point drift', () => {
  const base = {
    need: '1',
    unit: 'lb',
    unitA: 'oz',
    sizeA: '16',
    priceA: '3.20',
    unitB: 'g',
    sizeB: '453.59237',
    priceB: '3.20',
  };
  const result = compareOffers(base);
  assert.equal(result.A.packs, 1n);
  assert.equal(result.B.packs, 1n);
  assert.equal(result.B.remaining.top, 0n);
  const view = comparisonView(result, 'en-US', 'USD');
  assert.equal(view.winner, null);
  assert.equal(clean(view.B.rate), 'USD 3.20');
  const rice = comparisonView(
    compareOffers({
      ...base,
      unit: 'kg',
      unitA: 'g',
      sizeA: '750',
      priceA: '36',
      unitB: 'kg',
      sizeB: '1',
      priceB: '50',
    }),
    'es-MX',
    'MXN',
  );
  assert.equal(clean(rice.A.rate), 'MXN 48.00');
  assert.equal(clean(rice.A.cost), 'MXN 72.00');
  assert.equal(rice.A.left, '0.5 kg');
});
test('US liquid ounces have an exact conversion and cannot be compared directly with weight', () => {
  const values = {
    need: '1',
    unit: 'L',
    unitA: 'fl-oz',
    sizeA: '32',
    priceA: '1',
    unitB: 'mL',
    sizeB: '1000',
    priceB: '2',
  };
  assert.equal(compareOffers(values).A.packs, 2n);
  assert.equal(compareOffers({ ...values, unit: 'mL', need: '29.573529', sizeA: '1' }).A.packs, 1n);
  assert.equal(compareOffers({ ...values, unit: 'mL', need: '29.573530', sizeA: '1' }).A.packs, 2n);
  assert.deepEqual(compareOffers({ ...values, unitA: 'oz' }).errors, { unitA: 'unitError' });
  assert.deepEqual(compatibleUnits('fl-oz'), ['mL', 'L', 'fl-oz']);
});
test('rate winner is exact even for prices equal to cent precision', () => {
  const v = comparisonView(
    compareOffers(eggs('en-US', { mode: 'unit', priceA: '1', sizeA: '1000', priceB: '1', sizeB: '1001' })),
    'en-US',
    'USD',
  );
  assert.equal(v.winner, 'B');
  assert.notEqual(v.A.rate, v.B.rate);
});
test('mixing uses exact weights, breaks price ties by excess and handles very large counts', () => {
  const tied = compareOffers({ unit: 'kg', need: '1', unitA: 'g', sizeA: '400', priceA: '5',
    unitB: 'kg', sizeB: '0.6', priceB: '5' });
  assert.deepEqual([tied.mix.countA, tied.mix.countB, tied.mix.cents, tied.mix.saving, tied.mix.remaining.top],
    [1n, 1n, 1000n, 0n, 0n]);
  assert.match(comparisonView(tied, 'en-US', 'USD').detail, /same.*less left over/);
  const noImprovement = compareOffers(eggs('en-US', {need: '12', priceB: '4.80'}));
  assert.equal(noImprovement.mix, null);
  assert.equal(comparisonView(noImprovement, 'en-US', 'USD').winner, null);
  const huge = compareOffers(eggs('en-US', {need:'180000000000000000000006'}));
  assert.deepEqual([huge.mix.countA, huge.mix.countB, huge.mix.remaining.top], [1n, 15000000000000000000000n, 0n]);
});

test('the optimized two-size result agrees with an exhaustive small shopping basket', () => {
  for (const [priceA, priceB] of [[0, 0], [0, 3], [3, 0], [2, 2], [2, 3], [7, 2]]) {
    for (let sizeA = 1; sizeA <= 8; sizeA++) {
      for (let sizeB = 1; sizeB <= 8; sizeB++) {
        for (let need = 0; need <= 25; need++) {
          const result = compareOffers({sizeA, sizeB, priceA, priceB, need});
          let expectedCost = Infinity, expectedExcess = Infinity;
          for (let a = 0; a <= Math.ceil(need / sizeA); a++) {
            const b = Math.max(0, Math.ceil((need - a * sizeA) / sizeB));
            const cost = a * priceA + b * priceB, excess = a * sizeA + b * sizeB - need;
            if (cost < expectedCost || (cost === expectedCost && excess < expectedExcess)) {
              expectedCost = cost;
              expectedExcess = excess;
            }
          }
          const options = result.mix ? [result.mix] : [result.A, result.B];
          assert.ok(options.some(x => x.cents === BigInt(expectedCost) * 100n &&
            x.remaining.top === BigInt(expectedExcess) * x.remaining.bottom),
          JSON.stringify({sizeA, sizeB, priceA, priceB, need}));
        }
      }
    }
  }
});
test('a free pack and zero remaining need are valid', () => {
  const zero = comparisonView(compareOffers(eggs('en-US', { need: '0', priceA: '0' })), 'en-US', 'USD');
  assert.equal(zero.A.packs, '0');
  assert.equal(zero.B.packs, '0');
  assert.equal(zero.A.left, '0 eggs');
  assert.equal(zero.winner, null);
  assert.equal(zero.summary, 'You already have enough. You need 0 packs.');
  assert.equal(clean(zero.A.rate), 'USD 0.00');
});
test('a missing price and an invalid quantity return field-specific errors', () => {
  assert.deepEqual(
    compareOffers(
      eggs('en-US', { need: '-1', sizeA: '0', priceA: '', sizeB: '.0000001', priceB: '2.701' }),
    ),
    {
      errors: {
        need: 'needError',
        sizeA: 'sizeError',
        priceA: 'priceError',
        sizeB: 'sizeError',
        priceB: 'priceError',
      },
    },
  );
  for (const invalid of ['NaN', 'Infinity', '0x10', '2e2', '1,200', '$2.70', '2/3'])
    assert.deepEqual(compareOffers(eggs('en-US', { need: invalid })).errors, { need: 'needError' });
  assert.deepEqual(compareOffers(eggs('en-US', { priceA: '1'.repeat(25) })).errors, {
    priceA: 'lengthError',
  });
});
test('retains exact legacy whole-pack quantities and large currency amounts', () => {
  const values = { need: '.30', sizeA: '.1', priceA: '.1', sizeB: '.300001', priceB: '.30' };
  assert.deepEqual(comparePacks(values), {
    A: { packs: 3n, cents: 30n, leftover: 0n },
    B: { packs: 1n, cents: 30n, leftover: 1n },
  });
  assert.deepEqual(comparePacks({ ...values, need: '.300001' }).A, {
    packs: 4n,
    cents: 40n,
    leftover: 99_999n,
  });
  assert.equal(formatComparison(comparePacks(values), 'es-MX', 'kg', 'MXN').B[2], '0.000001 kg');
  const big = comparePacks({ ...values, need: '1', sizeA: '1', priceA: '9007199254740993.01' });
  assert.equal(clean(formatComparison(big, 'en-US', 'g', 'USD').A[1]), 'USD 9,007,199,254,740,993.01');
});
