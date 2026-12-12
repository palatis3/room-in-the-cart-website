import test from 'node:test';
import assert from 'node:assert/strict';
import {mergeWorksheet} from '../src/assets/trip-estimator.mjs';
import {returnEstimate, sheetPricing} from '../src/assets/shopping-prices.mjs';

test('a price-only return preserves the exact grocery text for both complete and partial picks', () => {
  const values = [' Beans ', '3 cans ', 'A4'];
  for (const pick of [{picked:true}, {partial:{quantity:values[1], amount:2}}]) {
    const list = {rows:[{id:'beans', values, ...pick}]};
    const [row] = mergeWorksheet([], list.rows);
    Object.assign(row, {qty:'3', sourceCount:'3', priceBasis:'can', prices:{USD:'1.25'}});
    const result = returnEstimate(list, {currency:'USD', rows:[row]}, 'unit');
    assert.deepEqual(result.cartConflicts, []);
    assert.deepEqual(result.draft.rows[0].values, values);
    assert.equal(sheetPricing(result.draft.rows[0]).prices.USD, '1.25');
    const changed = returnEstimate(list, {currency:'USD', rows:[{...row, qty:'4'}]}, 'unit');
    assert.deepEqual(changed.draft, list);
    assert.equal(changed.cartConflicts.length, 1);
  }
});

test('a second currency follows only the same reviewed purchase on first reimport', () => {
  const list = {rows:[{id:'fruit', values:['Papaya', '2', 'A4']}]};
  const [item] = mergeWorksheet([], list.rows);
  item.prices = {USD:'1.50', MXN:'8.01'};
  const result = returnEstimate(list, {currency:'USD', rows:[item]}, 'unit');
  item.listReturn = result.included[0].baseline;
  const [saved] = result.draft.rows;
  assert.deepEqual(saved.pricing.prices, {USD:'1.50'});
  const [same] = mergeWorksheet([item], [saved]);
  assert.deepEqual(same.prices, item.prices);
  for (const change of [{name:'Pear'}, {quantity:'3', count:'3'}, {basisLabel:'bag'}]) {
    const pricing = {...saved.pricing, ...change};
    const revised = {...saved, pricing, values:[pricing.name, pricing.quantity, 'A4']};
    const [updated] = mergeWorksheet([item], [revised]);
    assert.deepEqual(updated.prices, pricing.prices);
  }
});
