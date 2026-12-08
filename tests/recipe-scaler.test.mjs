import test from 'node:test';
import assert from 'node:assert/strict';
import { dinnerPreset, parseQuantity, formatQuantity, scaleRecipe } from '../src/assets/recipe-scaler.mjs';

function dish(overrides = {}) {
  return { name: 'Eggs', original: '2', dinner: '2', lunch: '1', ingredients: [
    { name: 'Eggs', amount: '4', unit: 'eggs', have: '4', taste: false },
    { name: 'Tomatoes', amount: '1', unit: 'tomatoes', have: '0', taste: false },
    { name: 'Oregano', amount: '', unit: '', have: '', taste: true },
  ], ...overrides };
}

test('accepts common kitchen quantities, including mixed numbers and decimal commas', () => {
  for (const input of ['1 1/2', '1-1/2', '1 ½', '1½', '1.5', '1,50', '3⁄2']) {
    assert.deepEqual(parseQuantity(input), { n: 3n, d: 2n }, input);
    assert.equal(formatQuantity(parseQuantity(input)), '1½');
  }
  assert.equal(formatQuantity(parseQuantity('1 5/12')), '1 5/12');
  assert.equal(formatQuantity(parseQuantity('.125')), '⅛');
  assert.equal(formatQuantity(parseQuantity('0.01')), '0.01');
  assert.equal(formatQuantity(parseQuantity('1.2345')), '1.2345');
  assert.equal(formatQuantity(parseQuantity('1.')), '1');
  assert.equal(formatQuantity(parseQuantity('0')), '0');
  for (const input of ['', '-1', '1/0', 'bowl', '1/2 tbsp', 'Infinity', '1,2,3']) assert.equal(parseQuantity(input), null);
});

test('lunch servings contribute to the exact amounts and pantry gaps', () => {
  const { rows, total, factor, errors } = scaleRecipe(dish());
  assert.equal(errors.size, 0);
  assert.equal(formatQuantity(total), '3');
  assert.equal(formatQuantity(factor), '1½');
  assert.equal(formatQuantity(rows[0].scaled), '6');
  assert.equal(formatQuantity(rows[0].gap), '2');
  assert.equal(formatQuantity(rows[1].scaled), '1½');
  assert.equal(formatQuantity(rows[1].gap), '1½');
  assert.deepEqual(rows[2], { taste: true });
});

test('retains exact sevenths and thirds without rounding a pantry subtraction', () => {
  const item = { name: 'Flour', amount: '1/3', unit: 'cup', have: '1/7', taste: false };
  const data = scaleRecipe(dish({ original: '1', dinner: '1', lunch: '', ingredients: [item] }));
  assert.equal(data.errors.size, 0);
  assert.equal(formatQuantity(data.rows[0].gap), '4/21');
  assert.equal(data.rows[0].hasStock, true);
});

test('blank pantry means unknown, zero is measured, excess does not produce negative shortages', () => {
  const row = dish().ingredients[0];
  for (const [have, expected] of [['', null], ['0', '6'], ['10', '0']]) {
    const { rows } = scaleRecipe(dish({ ingredients: [{ ...row, have }] }));
    assert.equal(rows[0].hasStock, have !== '');
    assert.equal(rows[0].gap === null ? null : formatQuantity(rows[0].gap), expected);
  }
});

test('invalid input stays local to the field; dinner can be zero when lunch is positive', () => {
  assert.equal(scaleRecipe(dish({ dinner: '0', lunch: '½' })).errors.size, 0);
  assert.equal(scaleRecipe(dish({ original: '0' })).errors.get('original'), 'errorPositive');
  assert.equal(scaleRecipe(dish({ dinner: '0', lunch: '' })).errors.get('dinner'), 'errorTotal');
  const ingredients = dish().ingredients;
  ingredients[0].have = 'bad';
  ingredients[1].amount = '0';
  const data = scaleRecipe(dish({ ingredients }));
  assert.equal(data.errors.get('0.have'), 'errorZero');
  assert.equal(data.rows[0].gap, null);
  assert.equal(data.errors.get('1.amount'), 'errorPositive');
  assert.equal(data.rows[1].scaled, null);
  assert.equal(scaleRecipe(dish({ ingredients: [] })).errors.get('rows'), 'errorRows');
});

test('half and double always use the original yield and keep exact fractional servings', () => {
  for (const [input, half, double] of [['1 1/2', '¾', '3'], ['⅓', '⅙', '⅔'], ['3,5', '1¾', '7']]) {
    assert.equal(dinnerPreset(input, 'half'), half);
    assert.equal(dinnerPreset(input, 'double'), double);
  }
  for (const input of ['0', '', 'two', '1/0']) assert.equal(dinnerPreset(input, 'half'), null);
  assert.equal(dinnerPreset('9'.repeat(32), 'double'), null);
});
