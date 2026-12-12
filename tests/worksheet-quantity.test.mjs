import test from 'node:test';
import assert from 'node:assert/strict';
import {pickupBasis, pickupLabel, worksheetPriceBasis} from '../src/assets/worksheet-quantity.mjs';

test('explicit food counts keep their own unit in either language without implying a shelf price', () => {
  const foods = [
    ['egg', 'egg', 'eggs', 'huevo', 'huevos'],
    ['tomato', 'tomato', 'tomatoes', 'jitomate', 'jitomates'],
    ['tortilla', 'tortilla', 'tortillas', 'tortilla', 'tortillas'],
    ['lime', 'lime', 'limes', 'limón', 'limones'],
  ];
  for (const [unit, one, many, uno, varios] of foods) {
    for (const label of [one, many, uno, varios]) {
      const quantity = '3 ' + label;
      assert.deepEqual(pickupBasis(quantity), {total:3, unit, whole:true});
      assert.equal(worksheetPriceBasis(quantity), null);
    }
    assert.equal(pickupLabel(1, unit, 'en-US'), '1 ' + one);
    assert.equal(pickupLabel(2, unit, 'en-US'), '2 ' + many);
    assert.equal(pickupLabel(1, unit, 'es-MX'), '1 ' + uno);
    assert.equal(pickupLabel(2, unit, 'es-MX'), '2 ' + varios);
  }
  for (const quantity of ['1 egg', '1½ tomatoes', '0 huevos', '2 cartons of eggs', '2-3 eggs', '3 cups', '3 handfuls']) {
    assert.equal(pickupBasis(quantity), null, quantity);
  }
});

test('partial purchases count packages and preserve the size and label on the remainder', () => {
  for (const source of ['3 bags of 500 g','3 bolsas de 500 g','3 × 500 g (Paquete A)','3 × 500 g (Pack A)']) {
    const basis = pickupBasis(source);
    assert.equal(basis.total,3);
    assert.equal(basis.whole,true);
    assert.equal(pickupLabel(1,basis,'es-MX'), source.includes('×') ? '1 × 500 g (Paquete A)' : '1 bolsa de 500 g');
    assert.equal(pickupLabel(2,basis,'en-US'), source.includes('×') ? '2 × 500 g (Pack A)' : '2 bags of 500 g');
  }
  assert.notEqual(pickupBasis('3 bags of 250 g').packKey,pickupBasis('3 bags of 500 g').packKey);
  assert.equal(pickupLabel(1, pickupBasis('3 latas de 15 oz'), 'en-US'), '1 can of 15 oz');
  for (const ambiguous of ['2-3 bags of 500 g','3 bags of flour','1.5 bags of 500 g','3 bags of 0 g',
      '3 × 4', '3 × 4 inches', '3 x 2 x 500 g','4 oz of 5 g','3 x 1,000 g','3 x 4 g or 5 g']) {
    assert.equal(pickupBasis(ambiguous),null,ambiguous);
  }
});
