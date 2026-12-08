import test from 'node:test';
import assert from 'node:assert/strict';
import { mergeWorksheet } from '../src/assets/trip-estimator.mjs';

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

test('worksheet quantities requiring a unit or clarified wording remain open for review', () => {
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
