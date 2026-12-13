import test from 'node:test';
import assert from 'node:assert/strict';
import {compareOffers,comparisonView} from '../src/assets/pack-calculator.mjs';
import {packEstimateChoices,packEstimateLines} from '../src/assets/pack-estimate-transfer.mjs';
import {bothPackPrices,displayPack,entryPurchase,purchaseAmounts,purchaseCoverage,purchaseGap,purchaseText,wholePackCount,proposedDinnerPacks} from '../src/assets/pack-amounts.mjs';
import {mergePackEstimate,packTargets,returnEstimate,sheetPricing} from '../src/assets/shopping-prices.mjs';
import {estimateTrip,scopeWorksheet} from '../src/assets/trip-estimator.mjs';
import {entrySuggestion} from '../src/assets/worksheet-quantity.mjs';

test('split only complete product phrases with an explicit amount and supported size', () => {
  for (const [raw,quantity,name] of [
    ['3 bags of 500 g rice','3 bags of 500 g','rice'],
    ['3 bolsas de 500 g de arroz','3 bolsas de 500 g','arroz'],
    ['3 bolsas de 0,5 kg de arroz integral','3 bolsas de 0,5 kg','arroz integral'],
    ['2 × 12 oz of beans','2 × 12 oz','beans'],
    ['2 cans of pinto beans','2 cans','pinto beans'],
    ['1/2 kg de arroz','1/2 kg','arroz']
  ]) assert.deepEqual(entrySuggestion(raw),{quantity,name});
  for (const raw of ['3 bags of 500 g','3 bolsas de','3 bags of 2 billion pieces','3 bolsas de 1,000 g de arroz',
    '3 bags of 0 g rice','3 bags of 500','4 oranges','2 cans of','3 bags of 500 g of','3 bags of 5 kg 8 oz rice']) {
    assert.equal(entrySuggestion(raw),null,raw);
  }
});

function bags(id, mix = true) {
  const result = compareOffers({unit:'kg',needUnit:'g',need:'1500',
    sizeA:'500',unitA:'g',priceA:'20',sizeB:'1',unitB:'kg',priceB:mix ? '27' : '41'});
  const view = comparisonView(result,'es-MX','MXN');
  const [choice] = packEstimateChoices(result,view);
  return packEstimateLines(choice,result,view,id,'Arroz','MXN');
}
const prices = rows => rows.map(sheetPricing);
const transfer = rows => returnEstimate(null,{currency:'MXN',rows},'unidad');
const selection = rows => rows.map(entry => ({purchase:entryPurchase(entry), count:entry.qty}));

test('loose food accepts decimals while sealed packages cost a whole number of units', () => {
  for (const qty of ['1','3.0','03.000000','99999999999999999999999']) assert.equal(wholePackCount(qty),true);
  for (const qty of ['0','.5','1.5','1.000001','1.0000001','-1','9999999999999999999999.1','']) {
    assert.equal(wholePackCount(qty),false);
    const trip = estimateTrip([{qty,price:'3',shelfPack:true}],'');
    assert.equal(trip.lines[0].validQuantity,false);
    assert.equal(trip.lines[0].cents,null);
  }
  assert.equal(estimateTrip([{qty:'1.5',price:'3'}],'').subtotal,450n);
  const {rows} = mergePackEstimate(null,bags('a',false));
  rows[0].qty = '1.5';
  assert.deepEqual(transfer(rows).skipReasons,['invalid']);
  const dinner = {id:'cheese',values:['Cheddar','3 oz','Dairy'],recipeSource:{recipeKey:'dinner:cheddar'}};
  const trip = {currency:'USD',rows:[{id:'sheet:cheese',name:'Cheddar',sourceName:'Cheddar',sourceQty:'3 oz',
    qty:'1.5',prices:{USD:'3'},basisLabel:'2 ounces',dinnerNeed:true,checkoutPack:true}]};
  const saved = returnEstimate({rows:[dinner]},trip,'each');
  assert.deepEqual(saved.skipReasons,['invalid']);
  assert.deepEqual(saved.draft.rows,[dinner]);
});

test('a two-size order meets its target once and never borrows from an unrelated comparison', () => {
  const rows = mergePackEstimate(null,bags('first')).rows;
  assert.equal(rows.length,2);
  const another = mergePackEstimate(null,bags('other')).rows;
  const [small,large] = selection(rows);
  assert.equal(purchaseGap(small.purchase,'1','en-US',[small,large]),null);
  assert.equal(purchaseAmounts(large.purchase,'1','es-MX',[small,large]).bought,'1,500 g');
  assert.equal(purchaseGap(large.purchase,'1','es-MX',[large,...selection(another)]).message,'Falta comprar 500 g.');
  assert.equal(purchaseGap(small.purchase,'1','en-US',[small]).total,'3');
  assert.equal(purchaseGap(large.purchase,'1','en-US',[large]).total,'2');
  // Neither member alone may claim an existing 1.5 kg request.
  for (const entry of rows) assert.deepEqual(packTargets([{id:'a',values:['Arroz','1.5 kg','']}],entry),[]);
  const both = transfer(rows);
  assert.equal(both.included.length,2);
  const saved = prices(both.draft.rows);
  for (const p of saved) {
    assert.equal(purchaseGap(p.purchase,p.count,'es-MX',saved),null);
    assert.match(purchaseText(p.purchase,p.count,p.prices.MXN,'MXN','es-MX',saved),/Sobrante 0 g/);
  }
  const restored = scopeWorksheet({currency:'MXN',limits:{},rows:[]},both.draft.rows);
  assert.equal(restored.rows.length,2);
  const remaining = restored.rows.slice(1);
  const [part] = selection(remaining);
  assert.equal(purchaseGap(part.purchase,part.count,'en-US',selection(remaining)).message,'Still needed 500 g.');
  const repeat = returnEstimate(both.draft,restored,'unidad');
  assert.deepEqual(repeat.draft.rows,both.draft.rows);
});

test('a shared target is counted once per view and a separate request keeps its own total', () => {
  const saved = ['one','two'].flatMap(id => prices(transfer(mergePackEstimate(null,bags(id)).rows).draft.rows));
  for (const locale of ['en-US','es-MX']) {
    const seen = new Set();
    const rows = saved.map(p => purchaseText(p.purchase,p.count,p.prices.MXN,'MXN',locale,saved.values(),seen));
    assert.equal(rows.filter(t => t.includes('1,500 g')).length,2);
    assert.equal(rows.filter(t => t.includes('MXN')).length,4);
    assert.equal(rows.filter(t => t.includes('27.00')).length,2);
    const paper = new Set();
    const text = saved.map(p => purchaseCoverage(p.purchase,p.count,locale,saved,paper));
    assert.deepEqual(text.map(Boolean),[true,false,true,false]);
    const single = purchaseCoverage(saved[1].purchase,'1',locale,[saved[1]],seen);
    assert.match(single,/1,500 g/);
    assert.match(single,/1,000 g/);
    assert.match(single,/ 500 g$/);
  }
});

test('one size preserves the exact unit and never suggests joining another quantity on rename', () => {
  const [row] = mergePackEstimate(null,bags('single',false)).rows;
  const shortage = purchaseGap(entryPurchase(row),'2','es-MX');
  assert.deepEqual(shortage,{message:'Falta comprar 500 g.',total:'3'});
  assert.equal(purchaseGap(entryPurchase(row),'3','es-MX'),null);
  assert.equal(purchaseAmounts(entryPurchase(row),'4','es-MX').left,'500 g');
  row.name = 'Otra compra';
  assert.equal(entryPurchase(row),null);
  assert.equal(transfer([row]).draft.rows[0].pricing.purchase,undefined);
});

test('a generated size localizes without rewriting user-entered text or assigning a new currency', () => {
  const [row] = prices(transfer(mergePackEstimate(null,bags('dinner')).rows).draft.rows);
  const source = structuredClone(row);
  const viewed = displayPack(row,'en-US');
  assert.equal(viewed.name,'Arroz');
  assert.equal(viewed.quantity,'1 × 500 g (Pack A)');
  assert.equal(displayPack({...row,name:'Arroz · 500 g de ayer'},'en-US').name,'Arroz · 500 g de ayer');
  assert.equal(displayPack(row,'en-US','1 bolsa de arroz').quantity,'1 bolsa de arroz');
  assert.deepEqual(row,source);
});

test('dinner proposals round up exact measured packs and decline incompatible or unlabelled sizes', () => {
  for (const [need, size, count] of [
    ['3 oz','8 oz','1'], ['3 oz','2 oz','2'], ['3 oz','1 1/2 oz','2'],
    ['1 lb','8 oz','2'], ['60 gramos','30 g','2'], ['1001 g','0.5 kg','3'],
    ['1 L','250 mL','4'], ['12 eggs','6 eggs','2'], ['2 huevos','2 piezas',null],
    ['1 oz','1 fl oz',null],['3 oz','8',null],['3','8 oz',null],['3 oz','0 oz',null],
    ['3 oz','',null],['3 oz','-8 oz',null],['as needed','1 oz',null],
  ]) assert.equal(proposedDinnerPacks(need,size),count,need + ' / ' + size);
});

test('the review adds both pack prices only for one distinct pair with complete local prices', () => {
  const order = id => prices(transfer(mergePackEstimate(null,bags(id)).rows).draft.rows);
  const [a,b] = order('shared');
  const [other] = order('different');
  const total = pair => bothPackPrices(a.purchase,pair,'MXN');
  assert.equal(total([a,b]),4700n);
  assert.equal(total([other,a,b]),4700n);
  assert.equal(total([{...a,count:'2'},{...b,count:'2'}]),9400n);
  assert.equal(bothPackPrices(a.purchase,[a,b],'USD'),null);
  for (const pair of [[a],[a,a],[a,other],[a,b,b],[a,{...b,count:'1.5'}],
    [a,{...b,prices:{USD:'1.50'}}],[a,{...b,prices:{MXN:''}}]]) assert.equal(total(pair),null);
});
