import test from 'node:test';
import assert from 'node:assert/strict';
import {mergeWorksheet} from '../src/assets/trip-estimator.mjs';
import {confirmedMetricPrice, returnEstimate, sheetPricing} from '../src/assets/shopping-prices.mjs';

test('only a confirmed metric price can reinterpret an older localized unit label', () => {
  const list = {rows:[{id:'milk', values:['Milk', '1.5 L', 'Dairy'], partial:{amount:.25,quantity:'1.5 L'}}]};
  const [item] = mergeWorksheet([], list.rows);
  Object.assign(item, {qty:'1.50', sourceCount:'1.5', priceBasis:'l', unitLabel:'liter', prices:{USD:'2.20'}});
  assert.equal(confirmedMetricPrice(item).symbol, 'L');
  const trip = {rows:[item], currency:'USD'};
  const same = returnEstimate(list,trip,'unit');
  assert.deepEqual(same.cartConflicts, []);
  assert.deepEqual(same.draft.rows[0].partial,list.rows[0].partial);
  item.qty = '1.6';
  assert.deepEqual(returnEstimate(list,trip,'unit').cartConflicts,['Milk']);
  delete list.rows[0].partial;
  assert.equal(returnEstimate(list,trip,'unit').draft.rows[0].values[1],'1.6 L');
  for (const change of [
    {priceBasis:undefined, basisLabel:'liter'}, {basisLabel:'liter bottle'}, {sourceQty:'1.5 kg'},
    {checkoutPack:true, basisLabel:'L'}, {sheetPricing:{planSource:{}}, basisLabel:'L'},
    {basisLabel:'L', packSource:{}}, {sourceQty:'2 × 1.5 L'},
  ]) assert.equal(confirmedMetricPrice({...item, ...change}), undefined);
});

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

test('a known-size pack must cover the dinner need, without guessing incompatible or absent units', async () => {
  const {dinnerPackGap} = await import('../src/assets/pack-amounts.mjs');
  for (const [need, pack, count, packs, left] of [
    ['3 oz', '2 oz', '1', '2', '1 oz'],
    ['3 oz', '2 ounces', '1', '2', '1 oz'],
    ['3 onzas', '2 onzas', '1', '2', '1 oz'],
    ['2 pounds', '8 ounces', '1', '4', '1.5 lb'],
    ['60 g','30 gramos','1','2','30 g'],
    ['60 g', '25 g', '2', '3', '10 g'],
    ['500 g','0.2 kg','1','3','300 g'],
    ['2 L','750 ml','2','3','0.5 L'],
    ['1 lb','6 oz','2','3','0.25 lb'],
    ['4 eggs','3 eggs','1','2','1 egg'],
  ]) {
    const gap = dinnerPackGap(need,pack,count,'en-US');
    assert.equal(gap.total,packs);
    assert.equal(gap.left,left);
    assert.equal(dinnerPackGap(need,pack,packs,'en-US'),null);
  }
  for (const pair of [['60 g','330 ml'],['1 lb','pack'],['2 eggs','1'],['5 oz','0 oz'],['23 g','some'],['4 oz','2 bags'],['about 8','3 pieces']]) {
    assert.equal(dinnerPackGap(...pair,'1','es-MX'),null);
  }
});

test('unknown dinner coverage never invents a pack count or approves a purchase', async () => {
  const {dinnerPackNotice} = await import('../src/assets/pack-amounts.mjs');
  for (const [need,size] of [['3 oz','2 L'],['60 g','pack'],['3 oz',''],['60 g','aprox. 2 kg'],
    ['3 oz','0 oz'],['3 oz','2 fl oz'],['3 oz','2 bags of 500 g'],['3 eggs','3 pieces']]) {
    const unknown = dinnerPackNotice(need, size, '1', 'es-MX');
    assert.equal(unknown.total, null);
    assert.match(unknown.message, /No podemos comparar/);
    assert.ok(!unknown.left);
  }
  assert.equal(dinnerPackNotice('3 oz', '2 ounces', '2', 'en-US'), null);
});

test('only an explicit, unambiguous per-item price can be offered on an existing row', async () => {
  const {priceOnlyMatches} = await import('../src/assets/shopping-prices.mjs');
  const lime = {id:'fruit',values:[' Limes','4 ','Fruit'],checked:false,partial:{amount:2,quantity:'4 '}};
  const price = {id:'from-another-trip',name:'limes',qty:'4',prices:{USD:'0.25'}};
  const trip = {currency:'USD',rows:[price]};
  const list = {rows:[lime]};
  const offered = priceOnlyMatches(list,trip).get(price.id);
  assert.deepEqual(returnEstimate(list,trip,'item').skipped,['limes']);
  const saved = returnEstimate(list,{...trip,rows:[offered]},'item').draft;
  assert.equal(saved.rows.length,1);
  assert.deepEqual(saved.rows[0].values,lime.values);
  assert.deepEqual(saved.rows[0].partial,lime.partial);
  assert.equal(saved.rows[0].pricing.prices.USD,'0.25');
  assert.equal(priceOnlyMatches(saved,trip).size,0);
  for (const other of [
    {...lime,checked:true}, {...lime,values:['Limes','4 kg','']}, {...lime,values:['Limes','3','']},
    {...lime,values:['Lime','4','']}, {...lime,recipeSource:{recipeKey:'dinner:lime'}},
    {...lime,pricing:{name:'Limes',quantity:'4',count:'4',basisLabel:'bunch',prices:{MXN:'20'}}},
  ]) assert.equal(priceOnlyMatches({rows:[other]},trip).size,0);
  for (const other of [{...price,priceBasis:'kg'},{...price,packSource:{}},{...price,prices:{USD:''}},
      {...price,prices:{USD:'broken'}},{...price,sourceName:'Limes'}]) {
    assert.equal(priceOnlyMatches(list,{...trip,rows:[other]}).size,0);
  }
  assert.equal(priceOnlyMatches({rows:[lime,{...lime,id:'second'}]},trip).size,0);
  assert.equal(priceOnlyMatches(list,{...trip,rows:[price,{...price,id:'second'}]}).size,0);
  assert.equal(priceOnlyMatches(list,trip,new Map([['first','fruit']])).size,0);
  assert.equal(priceOnlyMatches(list,{...trip,earlier:[{id:'sheet:fruit'}]}).size,0);
});
