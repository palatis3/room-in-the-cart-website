import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readdirSync,readFileSync} from 'node:fs';

// Count actual shipped bytes, including layers revealed only by changing a control.
test('The Blender scenes and chef pear fit the mobile media budget', () => {
  const dir = new URL('../src/media/kitchen/',import.meta.url);
  const pieces = ['cart','pair-1','pair-2','plate','beans','garnish','shelf','jar-1','jar-2','jar-3','basket','coins','pear','pear-chef'];
  assert.deepEqual(readdirSync(dir).sort(), pieces.map(key=>key+'.webp').sort());
  let total = 0;
  for (const piece of pieces) {
    const bytes = readFileSync(new URL(piece+'.webp',dir));
    assert.equal(bytes.toString('ascii',8,12),'WEBP',piece);
    assert.ok(bytes.length < 19000,piece);
    if (piece === 'pear-chef') assert.ok(bytes.length <= 5000, 'Homepage pear exceeds 5 KB');
    total += bytes.length;
  }
  assert.ok(total <= 100000, 'Combined artwork bytes: ' + total);
});
