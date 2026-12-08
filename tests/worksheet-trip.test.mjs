import test from 'node:test';
import assert from 'node:assert/strict';
import { mergeWorksheet, worksheetPriceBasis } from '../src/assets/trip-estimator.mjs';

const sheetRow = (id, name, qty, checked = false) => ({id, values:[name, qty, ''], checked});

test('worksheet imports keep unrelated trip entries and prices for the same product', () => {
  const manual = {id:'manual', name:'Tea', qty:'1', prices:{USD:'4.50'}};
  const source = [sheetRow('beans', 'Beans', '2'), sheetRow('corn', 'Corn', '1 ear')];
  const [beans, corn] = mergeWorksheet([manual], source);
  beans.prices = {USD:'1.20', MXN:'22'};
  corn.qty = '1';
  corn.prices = {USD:'0.80'};
  const unchanged = mergeWorksheet([beans, corn, manual], source);
  assert.deepEqual(unchanged, [beans, corn, manual]);
  const updated = mergeWorksheet(unchanged, [sheetRow('beans', 'Beans', '3'), sheetRow('corn', 'Corn', '1 ear', true)]);
  assert.deepEqual(updated, [{...beans, qty:'3', sourceQty:'3'}, manual]);
  const renamed = mergeWorksheet(updated, [sheetRow('beans', 'Cornmeal', '2 bags')]);
  assert.deepEqual(renamed[0], {
    id:'sheet:beans', name:'Cornmeal', qty:'', prices:{}, sourceName:'Cornmeal', sourceQty:'2 bags',
  });
});

test('imported units wait for a shopper to confirm the shelf price basis', () => {
  const amounts = ['1.50','3 cans','½ kilo','0','','-1'];
  const rows = mergeWorksheet([], amounts.map((qty, i) => sheetRow(String(i), 'Groceries ' + i, qty)));
  assert.deepEqual(rows.map(row => row.qty), ['1.50','','','','','']);
  assert.deepEqual(rows.map(row => row.sourceQty), amounts);
});

test('imports drop untouched examples and retain edited samples, personal items and existing field anchors', () => {
  const untouched = {id:'sample-0',example:true,name:'Beans',qty:'2',prices:{USD:'1.25'}};
  const edited = {id:'sample-1',example:false,name:'My tortillas',qty:'1',prices:{USD:'3.50'}};
  const manual = {id:'manual',name:'Tea',qty:'1',prices:{USD:'2.10'}};
  const [milk] = mergeWorksheet([], [sheetRow('milk','Milk','1')]);
  milk.fieldNumber = 7;
  milk.prices = {USD:'2',MXN:'30'};
  assert.deepEqual(mergeWorksheet([untouched,edited,manual,milk],[sheetRow('milk','Milk','2')]),
    [{...milk,qty:'2',sourceQty:'2'},edited,manual]);
});

test('only complete supported quantities offer a matching shelf price unit', () => {
  for (const [source, qty, unit] of [
    ['3 cans', '3', 'can'], ['3 latas', '3', 'can'], ['½ kilo', '0.5', 'kg'],
    ['1 litro', '1', 'l'], ['1 1/2 kilos', '1.5', 'kg'], ['1½ kg', '1.5', 'kg'],
    ['3/4 l', '0.75', 'l'], ['2 bolsas', '2', 'bag'],
  ]) assert.deepEqual(worksheetPriceBasis(source), {qty, unit});
  for (const source of ['3', '3 × 12 cans', '1 box of 4', 'a few', '0 cans', '1/0 kilos', '½'])
    assert.equal(worksheetPriceBasis(source), null);
});

test('reimport updates a confirmed amount only when the shelf price unit still matches', () => {
  const [beans] = mergeWorksheet([], [sheetRow('b', 'Beans', '3 cans')]);
  Object.assign(beans, {qty:'3', priceBasis:'can', prices:{USD:'1.25', MXN:'18'}});
  const [more] = mergeWorksheet([beans], [sheetRow('b', 'Beans', '4 cans')]);
  assert.deepEqual(more, {...beans, qty:'4', sourceQty:'4 cans'});
  const [newSize] = mergeWorksheet([more], [sheetRow('b', 'Beans', '1 pack')]);
  assert.equal(newSize.sourceQty, '1 pack');
  assert.equal(newSize.priceBasis, undefined);
  assert.equal(newSize.qty, '');
  assert.deepEqual(newSize.prices, {});
});
