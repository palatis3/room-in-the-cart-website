import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { readFileSync, readdirSync } from 'node:fs';
import { test } from 'node:test';

const { captures } = JSON.parse(readFileSync(new URL('../src/webtool-screens.json', import.meta.url)));
const tools = ['meals', 'pantry', 'calculator', 'estimate', 'list', 'restock', 'secondstore', 'scaler', 'recipes'];

// Verify actual canvas dimensions without installing a native decoder in CI.
function webpSize(bytes) {
  assert.equal(bytes.toString('ascii', 0, 4), 'RIFF');
  assert.equal(bytes.readUInt32LE(4) + 8, bytes.length);
  assert.equal(bytes.toString('ascii', 8, 12), 'WEBP');
  switch (bytes.toString('ascii', 12, 16)) {
    case 'VP8 ': return [bytes.readUInt16LE(26) & 0x3fff, bytes.readUInt16LE(28) & 0x3fff];
    case 'VP8X': return [bytes.readUIntLE(24, 3) + 1, bytes.readUIntLE(27, 3) + 1];
    case 'VP8L': {
      const bits = bytes.readUInt32LE(21);
      return [(bits & 0x3fff) + 1, ((bits >>> 14) & 0x3fff) + 1];
    }
    default: assert.fail('Unrecognized WebP format');
  }
}

test('Each free tool has distinct US English and Mexican Spanish iPhone evidence', () => {
  assert.equal(captures.length, tools.length * 2);
  assert.equal(new Set(captures.map(c => c.originalSHA256)).size, captures.length);
  assert.equal(new Set(captures.map(c => c.alt)).size, captures.length);
  for (const item of captures) {
    assert.match(item.originalSHA256, /^[a-f0-9]{64}$/);
    assert.ok(item.alt.trim() && item.caption.trim(), item.key);
    assert.ok([...item.sourceSize, ...item.crop].every(Number.isInteger), item.key);
    const [width, height] = item.sourceSize;
    const [left, top, right, bottom] = item.crop;
    assert.ok(left >= 0 && right <= width && right - left >= 900, item.key);
    assert.ok(top >= 0 && bottom > top && bottom <= height, item.key);
  }
});

for (const locale of ['en-US', 'es-MX']) {
  test('Free tool screenshots retain their approved crops, pixels and mobile budgets in ' + locale, () => {
    const dir = new URL('../src/media/screens/' + locale + '/', import.meta.url);
    const expected = [];
    for (const key of tools) {
      const item = captures.find(c => c.key === key && c.locale === locale);
      assert.ok(item, key);
      const [left, top, right, bottom] = item.crop;
      for (const [file, width, budget] of [[item.preview, 350, 20_000], [item.large, 900, 80_000]]) {
        const name = 'webtool-' + key + '-' + width + '.webp';
        expected.push(name);
        assert.equal(file.path, '/assets/screens/' + locale + '/' + name);
        const bytes = readFileSync(new URL(name, dir));
        const size = [width, Math.round(width * (bottom - top) / (right - left))];
        assert.deepEqual([file.width, file.height], size, name);
        assert.deepEqual(webpSize(bytes), size, name);
        assert.equal(createHash('sha256').update(bytes).digest('hex'), file.sha256, name);
        assert.ok(bytes.length <= budget, name);
      }
    }
    assert.deepEqual(readdirSync(dir).filter(name => name.startsWith('webtool-')).sort(), expected.sort());
  });
}
