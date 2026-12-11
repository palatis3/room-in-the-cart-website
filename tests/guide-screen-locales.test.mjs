import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';

const manifest = JSON.parse(readFileSync(new URL('../qa/native-capture-provenance.json', import.meta.url)));
const screens = new URL('../src/media/screens/', import.meta.url);

// The saved meal names are inside the image. Check thumbnails as well as zoom
// against the reviewed captures so an older mixed-language image cannot return.
test('pickup and batch guide images match their reviewed local-language examples', () => {
  const captures = manifest.localizedGuideCaptures.screens;
  const variants = {
    'en-US/batch-reserved-rice-full': [
      'batch-reserved-rice-full', 'batch-reserved-rice',
      ...[320, 560, 720].map(width => 'batch-reserved-rice-' + width),
    ],
    'es-MX/pickup-arrival': ['pickup-arrival', ...[320, 560, 720].map(width => 'pickup-arrival-' + width)],
    'es-MX/pickup-allocation': [
      'pickup-allocation', ...[320, 560, 720].map(width => 'pickup-allocation-' + width),
      ...[360, 720].map(width => 'pickup-allocation-detail-' + width),
    ],
  };
  for (const [key, stems] of Object.entries(variants)) {
    const [locale, name] = key.split('/');
    const capture = captures.find(item => item.locale === locale && item.screen === name);
    assert.ok(capture, key);
    for (const stem of stems) {
      const filename = stem + '.webp';
      const bytes = readFileSync(new URL(locale + '/' + filename, screens));
      assert.equal(createHash('sha256').update(bytes).digest('hex'), capture.assetsSHA256[filename], filename);
    }
  }
});

test('both local recipes keep their approved before and after images at every size', () => {
  const { captures } = JSON.parse(readFileSync(new URL('../qa/recipe-list-captures.json', import.meta.url)));
  assert.equal(captures.length, 4);
  for (const locale of ['en-US', 'es-MX']) {
    for (const step of ['shopping-review', 'shopping-confirm']) {
      const capture = captures.find(item => item.locale === locale && item.screen === step);
      assert.ok(capture, locale + ' ' + step);
      for (const width of [360, 720, 1000]) {
        const path = locale + '/' + step + '-' + width + '.webp';
        const digest = createHash('sha256').update(readFileSync(new URL(path, screens))).digest('hex');
        assert.equal(digest, capture.variants[width], path);
      }
    }
  }
});

test('Free and Household use the reviewed iPhone captures in both languages', () => {
  const {captures} = JSON.parse(readFileSync(new URL('../qa/plan-captures.json', import.meta.url)));
  assert.equal(captures.length, 8);
  for (const locale of ['en-US','es-MX']) {
    for (const screen of ['plan-list','plan-copy','plan-soup','plan-invitation']) {
      const item = captures.find(row => row.locale === locale && row.screen === screen);
      assert.ok(item, locale + '/' + screen);
      for (const size of ['', '-320', '-560', '-720']) {
        const file = screen + size + '.webp';
        const bytes = readFileSync(new URL(locale + '/' + file, screens));
        assert.equal(createHash('sha256').update(bytes).digest('hex'), item.assetsSHA256[file], file);
      }
    }
  }
});
