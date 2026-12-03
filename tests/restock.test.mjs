import assert from 'node:assert/strict';
import {test} from 'node:test';
import {calculateRestock} from '../src/assets/restock.mjs';

const beans = {minimum:'4', shelf:'3', held:'1', incoming:'1'};

test('protects dinner, then credits only the packs that are still on the way', () => {
  assert.deepEqual(calculateRestock(beans), {available:2, buy:1});
  assert.deepEqual(calculateRestock({...beans, incoming:'0'}), {available:2, buy:2});
  assert.deepEqual(calculateRestock({...beans, shelf:'4', incoming:'0'}), {available:3, buy:1});
});

test('keeps arriving packs separate from food available now and never reports negative shopping', () => {
  assert.deepEqual(calculateRestock({...beans, shelf:'1', held:'1', incoming:'6'}), {available:0, buy:0});
  assert.deepEqual(calculateRestock({...beans, minimum:'0', shelf:'0', held:'0', incoming:'0'}), {available:0, buy:0});
});

test('unknown counts, invalid pack amounts and impossible reservations suppress the buying result', () => {
  for (const incoming of ['', '-1', '1.5', '2e2', '2 boxes', '1,000']) {
    assert.deepEqual(calculateRestock({...beans, incoming}), {error:'whole', fields:['incoming']});
  }
  assert.deepEqual(calculateRestock({...beans, shelf:'', minimum:''}), {error:'whole', fields:['minimum','shelf']});
  assert.deepEqual(calculateRestock({...beans, held:'4'}), {error:'held', fields:['held']});
});
