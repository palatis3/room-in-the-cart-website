import test from 'node:test';
import assert from 'node:assert/strict';
import {exceedsCount} from '../src/assets/weekly-menu-pantry.js';

test('compares explicit units including zero, metric equivalents and set-asides outside a menu', () => {
  for (const [stock, held] of [
    ['2 bags', '3 bags'], ['2 bolsas', '3 bolsas para mañana'], ['2', '3 for lunch'],
    ['0 eggs', '1 egg'], ['0 g', '1 g'], ['½ kg', '501 g'], ['1 l','1100 ml'],
    ['2 bags of 500 g', '3 bolsas de 500 g'],
  ]) assert.equal(exceedsCount(stock, held), true, stock + ' / ' + held);
  for (const [stock, held] of [
    ['1 kg','1000 g'], ['2 bolsas','3 g'], ['2','3 ml'], ['some','3'], ['','2'],
    ['2 bags of 1000 g','3 bags of 500 g'], ['2 bags of 500 g','3 bags'], ['2','2 for lunch'],
  ]) assert.equal(exceedsCount(stock, held), false, stock + ' / ' + held);
});
