import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { DatabaseSync } from 'node:sqlite';
import test from 'node:test';
import worker from '../hosting/_worker.js';

const origin = 'https://roominthecart.com';
const schema = await readFile(new URL('../hosting/pack-counts.sql', import.meta.url), 'utf8');

function send(path, options = {}, env = {}) {
  const request = new Request(origin + path, {
    method: 'POST',
    ...options,
    headers: { 'Sec-Fetch-Site': 'same-origin', 'X-Pack-Count': '1', ...options.headers },
  });
  return worker.fetch(request, env);
}

test('the aggregate counter stores one UTC row per locale, including concurrent increments', async () => {
  const db = new DatabaseSync(':memory:');
  try {
    db.exec(schema);
    const env = { PACK_USAGE: { prepare(sql) {
      return { bind(...args) { return { run() { db.prepare(sql).run(...args); } }; } };
    } } };
    const paths = ['en-US/ready', 'en-US/completed', 'es-MX/ready', 'en-US/ready'];
    const emptyPost = {
      body: new ReadableStream({ start(controller) { controller.close(); } }),
      duplex: 'half', headers: { 'Content-Length': '0' },
    };
    const results = await Promise.all(paths.map((path, index) =>
      send('/_counts/pack/' + path, index === 0 ? emptyPost : {}, env)));
    assert.deepEqual(results.map((r) => r.status), [204, 204, 204, 204]);
    const rows = db.prepare('SELECT * FROM pack_counts ORDER BY locale').all().map((row) => ({...row}));
    const day = db.prepare("SELECT date('now') AS day").get().day;
    assert.deepEqual(rows, [
      { day, locale: 'en-US', ready: 2, completed: 1 },
      { day, locale: 'es-MX', ready: 1, completed: 0 },
    ]);
  } finally { db.close(); }
});

test('invalid, disabled, cross-site and opted-out requests never write counts', async () => {
  const env = { PACK_USAGE: { prepare() { assert.fail('unexpected write'); } } };
  const path = '/_counts/pack/es-MX/ready';
  for (const [suffix, options, expected] of [
    ['', { method: 'GET' }, 405],
    ['', { body: 'private input' }, 400],
    ['', { body: 'x', headers: { 'Content-Length': '1', DNT: '1' } }, 400],
    ['?q=something', {}, 400],
    ['', { headers: { 'Sec-Fetch-Site': 'cross-site' } }, 400],
    ['', { headers: { 'X-Pack-Count': '' } }, 400],
    ['/extra', {}, 404],
    ['', { headers: { DNT: '1' } }, 204],
    ['', {
      body: new ReadableStream({ start(controller) { controller.close(); } }),
      duplex: 'half', headers: { DNT: '1', 'Content-Length': '0' },
    }, 204],
    ['', { headers: { 'Sec-GPC': '1' } }, 204],
  ]) {
    const result = await send(path + suffix, options, env);
    assert.equal(result.status, expected);
    assert.equal(result.headers.get('cache-control'), 'no-store');
    assert.match(result.headers.get('x-robots-tag'), /noindex/);
  }
  assert.equal((await send(path)).status, 404);
  assert.equal((await send('/_counts/pack/fr/ready', {}, env)).status, 404);
  assert.equal((await send('/_counts/pack/es-MX/print', {}, env)).status, 404);
  assert.equal((await worker.fetch(new Request('https://preview.pages.dev' + path), env)).status, 404);
  const failed = await send(path, {}, { PACK_USAGE: { prepare() { throw new Error('Unavailable'); } } });
  assert.equal(failed.status, 503);
});

test('a successful production pack HTML advertises the store only with its binding and permission', async () => {
  const paths = [
    [origin + '/tools/pack-calculator/', {}, true],
    [origin + '/es/herramientas/comparar-paquetes/', {}, true],
    [origin + '/tools/grocery-cost-estimator/', {}, false],
    [origin + '/tools/pack-calculator/', { DNT: '1' }, false],
    [origin + '/tools/pack-calculator/', { 'Sec-GPC': '1' }, false],
    ['https://preview.room-in-the-cart-public.pages.dev/tools/pack-calculator/', {}, false],
  ];
  const ASSETS = { fetch: () => new Response('page', { headers: { 'Content-Type': 'text/html' } }) };
  for (const [url, headers, enabled] of paths) {
    const response = await worker.fetch(new Request(url, { headers }), { ASSETS, PACK_USAGE: {} });
    assert.equal(response.headers.get('Server-Timing')?.includes('pack-counts') || false, enabled);
  }
  assert.equal((await worker.fetch(new Request(paths[0][0]), { ASSETS })).headers.has('Server-Timing'), false);
});
