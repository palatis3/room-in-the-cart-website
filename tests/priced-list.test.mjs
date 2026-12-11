import test from 'node:test';
import assert from 'node:assert/strict';
import {mergeWorksheet} from '../src/assets/trip-estimator.mjs';
import {returnEstimate, syncPlanPricing} from '../src/assets/shopping-prices.mjs';

function weeklyRow() {
  const sheet = {id:'broccoli', values:['Broccoli','2 × 12 oz','Frozen']};
  const line = {name:'Broccoli', quantity:'2 × 12 oz', pricing:{currency:'USD', count:'2', basisLabel:'12 oz', price:'3.50'}};
  syncPlanPricing(sheet,line);
  return {sheet,line};
}

test('updating a weekly shelf price preserves deliberate estimate overrides, including zero and unknowns', () => {
  const {sheet,line} = weeklyRow();
  const rows = mergeWorksheet([], [sheet]);
  rows[0].prices.USD = '0.00';
  rows[0].prices.MXN = '20.50';
  line.pricing.price = '4.00';
  syncPlanPricing(sheet,line);
  const updated = mergeWorksheet(rows, [sheet]);
  assert.deepEqual(updated[0].prices, {USD:'0.00', MXN:'20.50'});
  updated[0].prices.USD = '';
  assert.equal(mergeWorksheet(updated,[sheet])[0].prices.USD, '');
});

test('returning a stale estimate leaves an independent weekly price or list quantity intact', () => {
  const {sheet,line} = weeklyRow();
  const trip = {rows:mergeWorksheet([], [sheet]), currency:'USD'};
  line.pricing.price = '4.50';
  syncPlanPricing(sheet,line);
  const first = returnEstimate({rows:[sheet]},trip,'unit');
  assert.equal(first.included.length,0);
  assert.equal(first.draft.rows[0].pricing.prices.USD,'4.50');
  sheet.values[1] = '3 bags';
  delete sheet.pricing;
  const second = returnEstimate({rows:[sheet]},trip,'unit');
  assert.equal(second.included.length,0);
  assert.deepEqual(second.skipped,['Broccoli · 3 bags']);
});

test('returning only the selected currency preserves an earlier price in the other currency', () => {
  const {sheet} = weeklyRow();
  const trip = {rows:mergeWorksheet([], [sheet]), currency:'MXN'};
  trip.rows[0].prices.MXN = '25.00';
  const first = returnEstimate({rows:[sheet]},trip,'unit');
  assert.deepEqual(first.draft.rows[0].pricing.prices,{USD:'3.50',MXN:'25.00'});
  assert.deepEqual(returnEstimate(first.draft,trip,'unit').draft,first.draft);
});

test('changing the price basis retains an independently priced pack outside the new subtotal exactly once', () => {
  const {sheet,line} = weeklyRow();
  const previous = mergeWorksheet([], [sheet]);
  previous[0].prices.USD = '8.00';
  sheet.values[1] = line.quantity = '2 × 16 oz';
  Object.assign(line.pricing, {basisLabel:'16 oz', price:'4.25'});
  syncPlanPricing(sheet,line);
  const rows = mergeWorksheet(previous, [sheet]);
  assert.equal(rows.length,2);
  assert.equal(rows[0].basisLabel,'16 oz');
  assert.equal(rows[0].prices.USD,'4.25');
  assert.equal(rows[1].basisLabel,'12 oz');
  assert.equal(rows[1].prices.USD,'8.00');
  assert.equal(rows[1].reviewHold,true);
  assert.deepEqual(mergeWorksheet(rows,[sheet]),rows);
});

test('returning a corrected pack count prices the actual purchase against the aisle request', () => {
  const sheet = {rows:[{id:'rice',values:['Arroz','0.6 kg','Abarrotes']}]};
  const purchase = {product:'Arroz',need:'600',needUnit:'g',size:'750',packUnit:'g'};
  const name = 'Arroz · 750 g (Paquete B)';
  const entry = {id:'pack:comparison:B',name,qty:'2',prices:{MXN:'52'},basisLabel:'750 g (Paquete B)', packSource:{name,purchase}};
  const trip = {currency:'MXN',rows:[entry]};
  const transfer = returnEstimate(sheet,trip,'unidad',new Map([[entry.id,'rice']]));
  assert.equal(transfer.draft.rows.length,1);
  const row = transfer.draft.rows[0];
  assert.deepEqual(row.values,sheet.rows[0].values);
  assert.deepEqual([row.pricing.purchase.need, row.pricing.purchase.needUnit,row.pricing.count,row.pricing.prices.MXN],['0.6','kg','2','52']);
  const imported = mergeWorksheet([{...entry,listReturn:transfer.included[0].baseline}],transfer.draft.rows);
  assert.equal(imported.length,1);
  const returned = returnEstimate(transfer.draft,{currency:'MXN',rows:imported},'unidad');
  assert.equal(returned.draft.rows.length,1);
  assert.deepEqual(returned.draft.rows[0].pricing,row.pricing);
});
