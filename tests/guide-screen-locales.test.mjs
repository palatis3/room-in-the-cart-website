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
