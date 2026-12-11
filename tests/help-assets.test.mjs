import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { readdirSync, readFileSync } from 'node:fs';

const help = new URL('../help-site/public/', import.meta.url);
const examples = new URL('examples/', help);
const { captures } = JSON.parse(readFileSync(new URL('../qa/help-captures.json', import.meta.url)));

// Read the canvas from the three WebP headers without a native image dependency.
function webpSize(bytes) {
  assert.equal(bytes.toString('ascii', 0, 4), 'RIFF');
  assert.equal(bytes.readUInt32LE(4) + 8, bytes.length);
  assert.equal(bytes.toString('ascii', 8, 12), 'WEBP');
  switch (bytes.toString('ascii', 12, 16)) {
    case 'VP8X': return [bytes.readUIntLE(24, 3) + 1, bytes.readUIntLE(27, 3) + 1];
    case 'VP8 ': return [bytes.readUInt16LE(26) & 0x3fff, bytes.readUInt16LE(28) & 0x3fff];
    case 'VP8L': {
      const dimensions = bytes.readUInt32LE(21);
      return [(dimensions & 0x3fff) + 1, ((dimensions >>> 14) & 0x3fff) + 1];
    }
    default: assert.fail('Unknown WebP header');
  }
}

test('Help shows each reviewed iPhone example in both languages and sizes', () => {
  const topics = ['restore', 'receipt-photo', 'receipt-draft', 'share-list', 'recovery'];
  const expected = [];
  let total = 0;
  assert.equal(captures.length, 2 * topics.length);
  assert.equal(new Set(captures.map(c => c.originalSHA256)).size, captures.length);
  for (const [lang, locale] of Object.entries({ en: 'en-US', es: 'es-MX' })) {
    for (const topic of topics) {
      const id = topic + '-' + lang;
      const item = captures.find(c => c.topic === topic && c.locale === locale);
      assert.equal(item?.lang, lang, id);
      assert.match(item.originalSHA256, /^[a-f0-9]{64}$/, id);
      const [width, height] = item.sourceSize;
      const [left, top, right, bottom] = item.crop;
      assert.ok([...item.sourceSize, ...item.crop].every(Number.isInteger), id);
      assert.ok(0 <= left && left < right && right <= width, id);
      assert.ok(0 <= top && top < bottom && bottom <= height, id);
      const large = Math.min(900, right - left);
      assert.ok(large > 300, id);
      const files = [300, large].map(w => id + '-' + w + '.webp');
      assert.deepEqual(Object.keys(item.sizes).sort(), files, id);
      assert.deepEqual(Object.keys(item.assetsSHA256).sort(), files, id);
      for (const w of [300, large]) {
        const name = id + '-' + w + '.webp';
        const bytes = readFileSync(new URL(name, examples));
        const size = [w, Math.round(w * (bottom - top) / (right - left))];
        assert.deepEqual(item.sizes[name], size, name);
        assert.deepEqual(webpSize(bytes), size, name);
        assert.equal(createHash('sha256').update(bytes).digest('hex'), item.assetsSHA256[name], name);
        assert.ok(bytes.length <= (w === 300 ? 20_000 : 80_000), name);
        total += bytes.length;
        expected.push(name);
      }
    }
  }
  assert.deepEqual(readdirSync(examples).sort(), expected.sort());
  assert.ok(total <= 500_000, 'Help screenshots exceed 500 KB');
});

test('Help and Contact use compact transparent pears and the same letter artwork', () => {
  for (const name of ['pear-help.webp', 'pear-letter.webp']) {
    const bytes = readFileSync(new URL(name, help));
    assert.deepEqual(webpSize(bytes), [480, 480], name);
    assert.equal(bytes.toString('ascii', 12, 16), 'VP8X', name);
    assert.ok(bytes[20] & 0x10, name + ' needs transparency');
    assert.ok(bytes.length < 20_000, name);
  }
  assert.deepEqual(readFileSync(new URL('pear-letter.webp', help)),
    readFileSync(new URL('../src/media/pear-letter.webp', import.meta.url)));
});
