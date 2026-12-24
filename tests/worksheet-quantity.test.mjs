import test from 'node:test';
import assert from 'node:assert/strict';
import {entrySuggestion, packMeasureBasis, pickupBasis, pickupLabel, worksheetPriceBasis} from '../src/assets/worksheet-quantity.mjs';

test('compact metric amounts keep their spelling and match the same explicit quantity with a space', () => {
  for (const [quantity, label, unit, qty] of [
    ['500', 'g', 'g', '500'], ['1.25', 'kg', 'kg', '1.25'], ['250', 'mL', 'ml', '250'],
    ['2', 'L', 'l', '2'], ['½', 'kg', 'kg', '0.5'], ['1/2', 'l', 'l', '0.5'],
    ['1 1/2', 'kg', 'kg', '1.5'], ['250', 'gramos', 'g', '250'], ['3', 'liters', 'l', '3'],
    ['1½', 'L', 'l', '1.5'],
  ]) {
    const compact = quantity + label;
    const spaced = quantity + ' ' + label;
    assert.deepEqual(worksheetPriceBasis(compact), {unit, qty});
    assert.deepEqual(packMeasureBasis(compact), packMeasureBasis(spaced));
    assert.deepEqual(pickupBasis(compact), {unit, total:Number(qty), whole:false});
    for (const [suffix, name] of [[' rice', 'rice'], [' de arroz', 'arroz']]) {
      assert.deepEqual(entrySuggestion(compact + suffix), {name, quantity:compact});
    }
  }
  assert.deepEqual(pickupBasis('2×500g'), pickupBasis('2 × 500 g'));
  assert.equal(worksheetPriceBasis('2×500g'), null);
  assert.deepEqual(entrySuggestion('2 bolsas de 500g de arroz'), {name:'arroz', quantity:'2 bolsas de 500g'});
});

test('compact spelling does not guess separators, counts, units or compound measurements', () => {
  for (const amount of ['0g', '-5g', '1.kg', '0,5kg', '1,000g', '2-3kg', '1/3L', '500mg', '500gr',
    '2cans', '3huevos', '2oz', '1kg 500g', '0.1234567kg', '2kg/l', '500g+10g']) {
    assert.equal(worksheetPriceBasis(amount), null, amount);
    assert.equal(packMeasureBasis(amount), null, amount);
    assert.equal(pickupBasis(amount), null, amount);
    assert.equal(entrySuggestion(amount + ' rice'), null, amount);
  }
  for (const phrase of ['500g x 2', '500g x2 rice', '500g o 1kg de arroz', '500g or 1kg rice']) {
    assert.equal(entrySuggestion(phrase), null, phrase);
  }
});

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
