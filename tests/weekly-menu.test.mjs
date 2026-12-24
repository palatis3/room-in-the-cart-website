import assert from 'node:assert/strict';
import test from 'node:test';
import {initialState, shoppingList} from '../src/assets/weekly-menu.js';
import {quantity, listQuantity} from '../src/assets/weekly-menu-recipe.mjs';
import {pickupBasis, worksheetPriceBasis} from '../src/assets/worksheet-quantity.mjs';

test('generated weekly amounts stay measurable without accepting ambiguous manual separators', () => {
  for (const locale of ['en-US', 'es-MX']) {
    assert.equal(quantity(locale, 1200, 'g'), '1,200 g');
    assert.equal(pickupBasis('1,200 g'), null);
    assert.equal(worksheetPriceBasis('1,200 g'), null);
    assert.deepEqual(pickupBasis(listQuantity(locale, 1200, 'g')), {total:1200, unit:'g', whole:false});
    assert.deepEqual(worksheetPriceBasis(listQuantity(locale, 1250.5, 'ml')), {qty:'1250.5', unit:'ml'});
    assert.equal(listQuantity(locale, 1, 'bag'), locale === 'es-MX' ? '1 bolsa' : '1 bag');
  }
});

test('Mexican week combines tortillas, protects lunch and rounds the remaining quantity to packs', () => {
  const state = initialState('es-MX');
  const tortillas = () => shoppingList(state).find(item => item.name === 'Tortillas de maíz');
  let row = tortillas();
  assert.deepEqual([row.needed, row.available, row.short, row.buy, row.cost], [26, 6, 20, 24, 36]);
  state.nights[0].servings = 4;
  row = tortillas();
  assert.deepEqual([row.needed, row.short, row.buy, row.cost], [32, 26, 36, 54]);
});

test('loose groceries use their actual shortage, and blank prices stay unknown', () => {
  const state = initialState('en-US');
  const rows = shoppingList(state);
  const chicken = rows.find(row => row.name === 'Boneless chicken thighs');
  assert.deepEqual([chicken.buy, chicken.cost], [1.5, 5.25]);
  assert.equal(rows.find(row => row.name === 'Frozen corn').cost, null);
  assert.equal(rows.reduce((sum, row) => sum + Math.round((row.cost ?? 0) * 100), 0), 2685);
  state.items[chicken.key].stock = 3;
  state.items[chicken.key].reserved = 1.5;
  assert.equal(shoppingList(state).find(row => row.key === chicken.key).buy, 0);
});

test('extras aggregate by name and unit, even without a scheduled meal', () => {
  const state = initialState('es-MX');
  for (const night of state.nights) night.ingredients = [];
  const key = 'g|jitomate';
  state.items[key].extra = 20;
  const night = state.nights[0];
  night.ingredients = [
    {name:' JITOMATE ', unit:'g', amount:80},
    {name:'Jitomate', unit:'each', amount:1}
  ];
  let rows = shoppingList(state);
  assert.equal(rows.length, 2);
  assert.deepEqual([rows[0].buy, rows[0].cost], [100, 3]);
  assert.deepEqual([rows[1].buy, rows[1].cost], [1, null]);
  night.servings = 1;
  rows = shoppingList(state);
  assert.deepEqual([rows[1].short, rows[1].buy], [.5, 1]);
  night.ingredients = [];
  rows = shoppingList(state);
  assert.equal(rows.length, 1);
  assert.equal(rows[0].short, 20);
  assert.equal(rows[0].cost, .6);
});

test('a positive fractional shortage still needs one large pack', () => {
  const state = initialState('es-MX');
  state.nights.forEach(night => {night.ingredients = [];});
  state.nights[0].servings = 1;
  state.nights[0].ingredients = [{name:'Arroz crudo', unit:'g', amount:.001}];
  Object.assign(state.items['g|arroz crudo'], {basis:10000, stock:0, reserved:0});
  const [rice] = shoppingList(state);
  assert.equal(rice.short, .0005);
  assert.equal(rice.count, 1);
});

test('three usable pantry amounts produce two localized recipes with specific shortages', async () => {
  const {starterFoods, matchDinners} = await import('../src/assets/weekly-menu-matches.js');
  const en = matchDinners('en-US', starterFoods('en-US'));
  assert.deepEqual(en.map(meal => [meal.id, meal.missing]), [
    ['quesadillas', [['cheddar', 3]]],
    ['rice-bowls', [['corn', 6], ['cheddar', 2]]]
  ]);
  const es = matchDinners('es-MX', starterFoods('es-MX'));
  assert.deepEqual(es.map(meal => [meal.id, meal.missing]), [
    ['enfrijoladas', [['frijol', 300]]],
    ['tacos', [['calabacita', 300], ['queso', 20]]]
  ]);
});

test('matching counts repeated foods once per quantity and scales the recipe to the chosen night', async () => {
  const {matchDinners} = await import('../src/assets/weekly-menu-matches.js');
  const matches = matchDinners('en-US', [['beans', 1], ['beans', .5], ['tortilla', 6]], 4);
  assert.deepEqual(matches[0].missing, [['beans', .5], ['tortilla', 2], ['cheddar', 6]]);
  assert.deepEqual(matchDinners('en-US', [['beans', 0], ['rice', ''], ['corn', 0]]), []);
});
