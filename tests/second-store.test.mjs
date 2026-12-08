import assert from 'node:assert/strict';
import test from 'node:test';
import {compareTrips, formatMoney} from '../src/assets/second-store.mjs';

const us = {one:'62', split:'54', distance:'6', rate:'.50', fees:'1', minutes:'15', hourly:'12', complete:true, countTime:true};

test('compares the same basket once, adds the already round-trip detour once, and separates time', () => {
  assert.deepEqual(compareTrips(us), {oneStop:6200n, twoStops:5800n, grocery:800n, driving:300n, travel:400n, cash:400n, time:300n, net:100n, allowance:700n, errors:{}});
  const mx = {...us, one:'780', split:'690', distance:'8', rate:'3,50', fees:'12', hourly:'120'};
  assert.deepEqual(compareTrips(mx), {oneStop:78000n, twoStops:73000n, grocery:9000n, driving:2800n, travel:4000n, cash:5000n, time:3000n, net:2000n, allowance:7800n, errors:{}});
});

test('distinguishes cash tie, time-adjusted loss, and a split that costs more before driving', () => {
  const tie = compareTrips({...us, fees:'5'});
  assert.equal(tie.cash, 0n);
  assert.equal(tie.net, -300n);
  const loss = compareTrips({...us, split:'65', distance:'0'});
  assert.equal(loss.allowance, -400n);
  assert.equal(loss.cash, -400n);
  assert.equal(compareTrips({...us, fees:'8', distance:'0'}).allowance, 0n);
});

test('unknowns suppress only dependent estimates and explicit zeros are valid', () => {
  for (const input of [{complete:false}, {one:''}, {split:' ' }]) {
    const result = compareTrips({...us, ...input});
    assert.equal(result.cash, null);
    assert.equal(result.grocery, null);
    assert.equal(result.allowance, null);
    assert.equal(result.travel, 400n);
  }
  assert.equal(compareTrips({...us, complete:false}).twoStops, null);
  assert.equal(compareTrips({...us, fees:''}).twoStops, null);
  assert.equal(compareTrips({...us, fees:''}).oneStop, 6200n);
  assert.equal(compareTrips({...us, fees:''}).grocery, 800n);
  assert.equal(compareTrips({...us, distance:''}).travel, null);
  const missingTime = compareTrips({...us, minutes:''});
  assert.equal(missingTime.cash, 400n);
  assert.equal(missingTime.net, null);
  const noTime = compareTrips({...us, countTime:false, minutes:'x', hourly:''});
  assert.equal(noTime.net, 400n);
  assert.deepEqual(noTime.errors, {});
  const zero = compareTrips({...us, one:'0', split:'0', fees:'0', distance:'0', rate:'0', hourly:'0', minutes:'0'});
  assert.equal(zero.net, 0n);
  assert.deepEqual(zero.errors, {});
});

test('rounds half cents upward once per driving and time component using exact decimal inputs', () => {
  assert.equal(compareTrips({...us, distance:'0,125', rate:'0.0400'}).driving, 1n);
  assert.equal(compareTrips({...us, distance:'0.1249', rate:'0,04'}).driving, 0n);
  assert.equal(compareTrips({...us, minutes:'1.50', hourly:'0.20'}).time, 1n);
  assert.equal(compareTrips({...us, minutes:'1.49', hourly:'0.20'}).time, 0n);
});

test('rejects ambiguous grouping, unsupported precision, negative amounts and exponents', () => {
  for (const invalid of ['1,234.00','1.234,00','1,2,3','1e2','-3','1.001','Infinity','.','1 000','1'.repeat(25)]) {
    assert.equal(compareTrips({...us, one:invalid}).errors.one, 'invalid', invalid);
  }
  assert.equal(compareTrips({...us, rate:'0.12345'}).errors.rate, 'invalid');
  assert.equal(compareTrips({...us, fees:''}).errors.fees, 'missing');
  assert.equal(compareTrips({...us, one:' ,25 '}).grocery, -5375n);
});

test('formats cents, negative differences and large values without floating point conversion', () => {
  assert.equal(formatMoney(-1n,'USD','en-US'),'−USD\u00a00.01');
  assert.equal(formatMoney(2000n,'MXN','es-MX'),'MXN\u00a020.00');
  assert.equal(formatMoney(900719925474099311n,'USD','en-US'),'USD\u00a09,007,199,254,740,993.11');
});
