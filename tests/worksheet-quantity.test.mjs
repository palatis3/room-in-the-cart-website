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
