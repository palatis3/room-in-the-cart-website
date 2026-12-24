import assert from 'node:assert/strict';
import {afterEach, beforeEach, test} from 'node:test';
import {addRecipeShortages, worksheetKey} from '../src/assets/shopping-drafts.mjs';

class Storage {
  values = new Map();
  getItem(key) { return this.values.get(key) ?? null; }
  setItem(key, value) { this.values.set(key, value); }
  removeItem(key) { this.values.delete(key); }
}

const key = worksheetKey('list');
const preservedWindow = globalThis.window;
const groceries = [
  {id:'en-US:eggs', name:'Eggs', quantity:'4', aisle:'Dairy & eggs'},
  {id:'en-US:oregano', name:'Oregano', quantity:'3/4 tsp'},
];
const saved = () => JSON.parse(window.localStorage.getItem(key));
const put = value => window.localStorage.setItem(key, JSON.stringify(value));
beforeEach(() => { globalThis.window = {localStorage:new Storage(),sessionStorage:new Storage()}; });
afterEach(() => { if (preservedWindow === undefined) delete globalThis.window; else globalThis.window = preservedWindow; });

test('known recipe quantities create only their rows on a fresh or merely viewed sample sheet', () => {
  for (const starter of [null, {sampleOnly:true, rows:[{id:'example-1',values:['Limes','2','Produce']}]}]) {
    if (starter) put(starter);
    assert.equal(addRecipeShortages(groceries), 'localStorage');
    assert.deepEqual(saved().rows.map(row => row.values), [['Eggs','4','Dairy & eggs'], ['Oregano','3/4 tsp','']]);
    assert.equal(saved().sampleOnly, false);
  }
});

test('repeat transfers preserve legacy groceries, personal name, quantity, aisle and shopping state', () => {
  const legacy = {id:'legacy-staple',values:['Flour','500 g','Baking'],checked:true};
  put({rows:[legacy]});
  addRecipeShortages(groceries);
  const draft = saved();
  const eggs = draft.rows[1];
  Object.assign(eggs, {values:['Local eggs','6','Aisle four'],checked:false,picked:true,edited:true});
  const herb = draft.rows[2];
  herb.checked = true;
  draft.lastPick = {id:eggs.id,before:false};
  put(draft);
  addRecipeShortages(groceries);
  assert.deepEqual(saved(),draft);
  addRecipeShortages([{...groceries[0],name:'Brown eggs',quantity:'8'}, {...groceries[1],quantity:'1 tsp'}]);
  const after = saved();
  assert.deepEqual(after.rows[0], legacy);
  assert.deepEqual(after.rows[1].values,['Local eggs','6','Aisle four']);
  assert.equal(after.rows[1].picked,true);
  assert.deepEqual(after.lastPick, draft.lastPick);
  assert.deepEqual(after.rows[2].values,['Oregano','1 tsp','']);
  assert.equal(after.rows[2].checked,false);
});

test('unreadable or unrecognized saved records and invalid transfers are left untouched', () => {
  for (const raw of ['{incomplete', '{"newVersion":2}', '{"rows":[{"invalid":true}]}']) {
    window.localStorage.setItem(key,raw);
    assert.equal(addRecipeShortages(groceries),null);
    assert.equal(window.localStorage.getItem(key),raw);
  }
  window.localStorage.removeItem(key);
  assert.equal(addRecipeShortages([]),null);
  assert.equal(addRecipeShortages([groceries[0],groceries[0]]),null);
  assert.equal(window.localStorage.getItem(key),null);
});

test('resending the same recipe reconciles shortages, including an entirely stocked recipe', () => {
  const eggs = {id:'en-US:eggs', name:'Eggs', quantity:'2 eggs'};
  const tomato = {id:'en-US:tomato', name:'Tomatoes', quantity:'1½ tomatoes'};
  const dish = {locale:'en-US', name:'Tomato eggs', ingredients:[{id:'eggs', name:'Eggs'}, {id:'tomato', name:'Tomatoes'}]};
  const otherDish = {...dish, name:'Egg salad'};
  addRecipeShortages([eggs], otherDish);
  addRecipeShortages([eggs,tomato], dish);
  addRecipeShortages([{...tomato, quantity:'1 tomato'}], dish);
  assert.deepEqual(saved().rows.map(row => row.values), [['Eggs','2 eggs','Dairy & eggs'], ['Tomatoes','1 tomato','Produce']]);
  addRecipeShortages([], dish);
  addRecipeShortages([], dish);
  assert.deepEqual(saved().rows.map(row => row.values), [['Eggs','2 eggs','Dairy & eggs']]);
});

test('a blank count protects previous recipe amounts until stock is measured, including combined purchases', () => {
  const line = {id:'en-US:beans', name:'Beans', quantity:'2 cans'};
  const ingredient = {id:'beans', name:'Beans', have:'0', taste:false};
  const recipe = {recipeKey:'breakfast',locale:'en-US',name:'Breakfast',ingredients:[ingredient]};
  const send = lines => addRecipeShortages(lines, recipe, new Map());
  send([line]);
  const items = saved().rows;
  ingredient.have = '   ';
  send([]);
  assert.deepEqual(saved().rows, items);
  ingredient.have = '4';
  send([]);
  assert.deepEqual(saved().rows, []);

  put({rows:[{id:'my-beans',values:['Beans','4 cans','Canned']}]});
  ingredient.have = '0';
  assert.equal(addRecipeShortages([line],recipe,new Map([[line.id,{combine:'my-beans'}]])), 'localStorage');
  const combined = saved().rows;
  assert.equal(combined[0].values[1], '6 cans');
  ingredient.have = '';
  send([]);
  assert.deepEqual(saved().rows, combined);
  ingredient.have = '4';
  send([]);
  assert.deepEqual(saved().rows[0].values, ['Beans','4 cans','Canned']);
});

test('reconciliation migrates recognizable legacy rows and preserves shopper changes and other items', () => {
  const recipe = {locale:'en-US',name:'Dinner',ingredients:[{id:'eggs',name:'Eggs'}, {id:'oregano',name:'Oregano'}]};
  addRecipeShortages(groceries);
  const old = saved();
  old.rows[0].values = ['Eggs for baking','6','Dairy'];
  old.rows[0].edited = true;
  old.rows[0].picked = true;
  old.lastPick = {id:old.rows[0].id,before:false};
  old.rows.push({id:'recipe:es-MX:eggs',values:['Huevos','2',''],recipeSource:{name:'Huevos',quantity:'2'}});
  put(old);
  addRecipeShortages([], recipe);
  const current = saved();
  assert.deepEqual(current.rows.map(row => row.values), [['Eggs for baking','6','Dairy'],['Huevos','2','']]);
  assert.equal(current.rows[0].picked,true);
  assert.equal(current.rows[0].id,old.rows[0].id);
  assert.equal(current.lastPick.id,current.rows[0].id);
});

test('zero shortages keep a fresh or viewed example worksheet untouched', () => {
  const recipe = {locale:'es-MX',name:'Huevos',ingredients:[{id:'eggs',name:'Huevos'}]};
  assert.ok(addRecipeShortages([], recipe));
  assert.equal(saved(),null);
  const example = {sampleOnly:true,rows:[{id:'example-0',values:['Limones','3','Frutas']}]};
  put(example);
  assert.ok(addRecipeShortages([], recipe));
  assert.deepEqual(saved(),example);
});

test('default aisles leave unfamiliar groceries unassigned and preserve a cleared aisle on resending', () => {
  const recipe = {locale:'es-MX', name:'Mi cena', ingredients:[]};
  const beans = {id:'frijoles', name:'Frijoles negros (latas)', quantity:'2'};
  const custom = {id:'custom', name:'Producto de la abuela', quantity:'1'};
  addRecipeShortages([beans, custom], recipe);
  const draft = saved();
  assert.deepEqual(draft.rows.map(row => row.values[2]), ['Abarrotes', '']);
  draft.rows[0].values[2] = '';
  draft.rows[0].edited = true;
  put(draft);
  addRecipeShortages([beans, custom], recipe);
  assert.deepEqual(saved().rows.map(row => row.values[2]), ['', '']);
});
