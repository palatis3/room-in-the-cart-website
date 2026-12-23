import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { readFileSync, readdirSync } from 'node:fs';
import test from 'node:test';

const base = new URL('../src/media/screens/', import.meta.url);
const { assets } = JSON.parse(readFileSync(new URL('../qa/screen-review.json', import.meta.url)));

// Header dimensions let CI catch a bad export without installing an image decoder.
function dimensions(bytes) {
  if (bytes.toString('ascii', 8, 12) === 'WEBP') {
    switch (bytes.toString('ascii', 12, 16)) {
      case 'VP8 ': return [bytes.readUInt16LE(26) & 16383, bytes.readUInt16LE(28) & 16383];
      case 'VP8X': return [1 + bytes.readUIntLE(24, 3), 1 + bytes.readUIntLE(27, 3)];
      case 'VP8L': {
        const pixels = bytes.readUInt32LE(21);
        return [1 + (pixels & 16383), 1 + ((pixels >>> 14) & 16383)];
      }
    }
  }
  if (bytes.readUInt16BE() === 0xffd8) {
    for (let offset = 2; offset + 9 < bytes.length; ) {
      const marker = bytes.readUInt16BE(offset);
      if (marker === 0xffc0 || marker === 0xffc2) {
        return [bytes.readUInt16BE(offset + 7), bytes.readUInt16BE(offset + 5)];
      }
      if (marker === 0xffda) break;
      offset += 2 + bytes.readUInt16BE(offset + 2);
    }
  }
  if (bytes.toString('ascii', 1, 4) === 'PNG') return [bytes.readUInt32BE(16), bytes.readUInt32BE(20)];
  if (bytes.toString('ascii', 8, 12) === 'avif') {
    const box = bytes.indexOf('ispe');
    assert.ok(box > 0, 'missing AVIF image size');
    return [bytes.readUInt32BE(box + 8), bytes.readUInt32BE(box + 12)];
  }
  assert.fail('Missing screen dimensions');
}

test('every reviewed thumbnail and zoom keeps its native crop, language and proportions', () => {
  const locales = new Map();
  const shipped = ['en-US', 'es-MX'].flatMap(locale =>
    readdirSync(new URL(locale + '/', base)).map(name => locale + '/' + name));
  assert.deepEqual(Object.keys(assets).sort(), shipped.sort());
  assert.ok(Object.keys(assets).length >= 350);
  for (const locale of ['en-US','es-MX']) {
    const menu = assets[locale + '/09-three-dinners.webp'];
    for (const size of ['320', '560', '720','home-360','home-720','home-1080']) {
      const shot = assets[locale + '/09-three-dinners-' + size + '.webp'];
      assert.equal(shot.sourceSha256, menu.sourceSha256);
      if (size.startsWith('home-')) {
        assert.ok(shot.bounds[1] > menu.bounds[1] && shot.bounds[3] <= menu.bounds[3]);
      } else assert.deepEqual(shot.bounds, menu.bounds);
    }
    const full = assets[locale + '/pickup-allocation.webp'];
    assert.deepEqual(full.pixels,[1240,690]);
    for (const size of ['320','560','720','detail-360','detail-720']) {
      const detail = assets[locale + '/pickup-allocation-' + size + '.webp'];
      assert.equal(detail.sourceSha256,full.sourceSha256);
      assert.deepEqual(detail.bounds,full.bounds);
    }
  }
  for (const [name, data] of Object.entries(assets)) {
    assert.match(name, /^(?:en-US|es-MX)\/[a-z0-9.-]+\.(?:jpg|webp|avif|png)$/);
    const [locale] = name.split('/');
    const bytes = readFileSync(new URL(name, base));
    const digest = createHash('sha256').update(bytes).digest('hex');
    assert.equal(digest, data.sha256, name);
    assert.deepEqual(dimensions(bytes), data.pixels, name);
    assert.match(data.sourceSha256, /^[a-f0-9]{64}$/);
    // Reuse of one photo is fine within a language. English and Spanish
    // screenshots must show the corresponding localized iPhone controls.
    for (const key of [digest, data.sourceSha256]) {
      assert.equal(locales.get(key) || locale, locale, name);
      locales.set(key, locale);
    }
    assert.ok(data.source.startsWith('Build 15 simulator'), name);
    assert.match(data.source, locale === 'en-US' ? /· en-/ : /· (?:es|mx)-/, name);
    const [w,h] = data.pixels;
    const [left,top,right,bottom] = data.bounds;
    const [width,height] = data.sourcePixels;
    assert.ok(left >= 0 && left < right && right <= width, name);
    assert.ok(top >= 0 && top < bottom && bottom <= height, name);
    assert.ok(Math.abs(h - w * (bottom - top) / (right - left)) <= 0.51, name);
  }
});
