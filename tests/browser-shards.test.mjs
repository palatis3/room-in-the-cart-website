import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import test from 'node:test';
import { fileURLToPath } from 'node:url';

test('CI shard lists run each discovered project and test exactly once', t => {
  const directory = mkdtempSync(join(tmpdir(), 'website-browser-shards-'));
  t.after(() => rmSync(directory, { recursive: true, force: true }));
  const cli = fileURLToPath(new URL('../node_modules/playwright/cli.js', import.meta.url));
  function list(...args) {
    return execFileSync(process.execPath, [cli, 'test', '--list', ...args], {
      cwd: new URL('../', import.meta.url),
      // Other builds on this Mac can be collecting the same test files.
      // Keep source locations stable across this comparison's six listings.
      env: {
        ...process.env, RUNNER_TEMP: directory, FORCE_COLOR: '0',
        PLAYWRIGHT_TRANSFORM_CACHE_DIR: join(directory, 'transforms'),
      },
      encoding: 'utf8',
    }).split('\n').map(line => line.trim()).filter(line => line.startsWith('['));
  }

  const full = list('--reporter=list');
  assert.ok(full.length > 0);
  list('--reporter=./tools/browser-shards.mjs');
  const selected = [];
  for (let i = 1; i <= 4; i++) {
    const cases = list('--reporter=list', '--test-list', join(directory, `browser-shard-${i}.txt`));
    assert.ok(cases.length > 0, `Shard ${i} has browser tests`);
    selected.push(...cases);
  }
  assert.deepEqual(selected.sort(), full.sort());
});
