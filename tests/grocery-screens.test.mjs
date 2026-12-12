import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { readFileSync, readdirSync } from 'node:fs';
import { test } from 'node:test';

const read = file => JSON.parse(readFileSync(new URL(file, import.meta.url), 'utf8'));
const { captures } = read('../src/grocery-screens.json');
const keys = ['list', 'shopping', 'shared', 'restock', 'estimate', 'pantry'];

test('Grocery examples have a distinct original for each page and locale', () => {
  const previous = new Set(read('../src/webtool-screens.json').captures.map(c => c.originalSHA256));
  assert.equal(captures.length, keys.length * 2);
  for (const c of captures) {
    const label = c.locale + '/' + c.key;
    assert.match(c.originalSHA256, /^[a-f0-9]{64}$/, label);
    assert.ok(!previous.has(c.originalSHA256), 'Repeated capture for ' + label);
    previous.add(c.originalSHA256);
    assert.ok(c.alt.trim() && c.caption.trim(), label);
    assert.ok([...c.sourceSize, ...c.crop].every(Number.isInteger), label);
    const [left, top, right, bottom] = c.crop;
    assert.ok(left >= 0 && right - left >= 900 && right <= c.sourceSize[0], label);
    assert.ok(top >= 0 && top < bottom && bottom <= c.sourceSize[1], label);
  }
});

for (const locale of ['en-US', 'es-MX']) {
  test('Grocery previews and enlarged views match the reviewed crops in ' + locale, () => {
    const dir = new URL('../src/media/screens/' + locale + '/', import.meta.url);
    const expected = [];
    for (const key of keys) {
      const capture = captures.find(c => c.key === key && c.locale === locale);
      assert.ok(capture, key);
      const [left, top, right, bottom] = capture.crop;
      for (const [asset, width, limit] of [[capture.preview, 350, 20_000], [capture.large, 900, 80_000]]) {
        const name = 'grocery-' + key + '-' + width + '.webp';
        expected.push(name);
        const bytes = readFileSync(new URL(name, dir));
        const height = Math.round((bottom - top) * width / (right - left));
        assert.equal(asset.path, '/assets/screens/' + locale + '/' + name);
        assert.deepEqual([asset.width, asset.height], [width, height], name);
        assert.equal(bytes.toString('ascii', 0, 4), 'RIFF', name);
        assert.equal(bytes.readUInt32LE(4) + 8, bytes.length, name);
        assert.equal(bytes.toString('ascii', 8, 16), 'WEBPVP8 ', name);
        assert.equal(bytes.readUInt16LE(26) & 0x3fff, width, name);
        assert.equal(bytes.readUInt16LE(28) & 0x3fff, height, name);
        assert.equal(createHash('sha256').update(bytes).digest('hex'), asset.sha256, name);
        assert.ok(bytes.length <= limit, name);
      }
    }
    assert.deepEqual(readdirSync(dir).filter(f => f.startsWith('grocery-')).sort(), expected.sort());
  });
}
