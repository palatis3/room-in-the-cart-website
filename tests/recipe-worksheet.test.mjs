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
