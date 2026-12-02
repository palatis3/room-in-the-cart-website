import assert from 'node:assert/strict';
import test from 'node:test';
import { estimateTrip } from '../src/assets/trip-estimator.mjs';

test('localized examples exclude the unpriced line and report the known balance', () => {
  for (const [prices, limit, known, left] of [
    [['1.25', '2.40', ''], '10', 490n, 510n],
    [['18', '22', ''], '100', 5800n, 4200n],
  ]) {
    const rows = prices.map((price, index) => ({ qty: index === 0 ? '2' : '1', price }));
    const trip = estimateTrip(rows, limit);
    assert.equal(trip.subtotal, known);
    assert.equal(trip.balance, left);
    assert.equal(trip.lines[2].cents, null);
  }
});

test('rounds each fractional line once and handles zero entered prices and a zero limit', () => {
  const result = estimateTrip([{ qty: '.5', price: '1.01' }, { qty: '1.25', price: '0' }], '0.00');
  assert.deepEqual(result.lines.map(x => x.cents), [51n, 0n]);
  assert.equal(result.balance, -51n);
});

test('missing or invalid quantities and prices stay out of known totals', () => {
  for (const qty of ['0', '', '-1', '1e3', '.1234567']) {
    const result = estimateTrip([{ qty, price: '4.50' }], '');
    assert.equal(result.lines[0].validQuantity, false);
    assert.equal(result.lines[0].cents, null);
    assert.equal(result.balance, null);
  }
  for (const price of ['1e3', '-1', '$2', '3.009']) {
    const result = estimateTrip([{ qty: '3', price }], '5');
    assert.equal(result.lines[0].invalidPrice, true);
    assert.equal(result.balance, 500n);
  }
});

test('large valid prices retain cent accuracy and empty carts are valid', () => {
  assert.equal(estimateTrip([{ qty: '2', price: '9007199254740993.01' }], '').subtotal, 1801439850948198602n);
  assert.equal(estimateTrip([], '4').balance, 400n);
  assert.equal(estimateTrip([], '-4').cap, null);
});
