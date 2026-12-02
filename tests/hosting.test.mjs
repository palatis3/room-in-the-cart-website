import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { readFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import test from 'node:test';
import worker from '../hosting/_worker.js';

const origin = 'https://roominthecart.com';
const robots = 'noindex, follow';

test('public help shortcuts reach the official localized documents', async () => {
  const help = 'https://help.roominthecart.com';
  for (const [path, destination] of [
    ['/privacy', '/privacy'],
    ['/support/', '/support'],
    ['/privacy?lang=es', '/privacy?lang=es#es'],
    ['/support?lang=es-MX', '/support?lang=es#es'],
    ['/privacy/?lang=en-US', '/privacy?lang=en'],
    ['/es/privacidad/', '/privacy?lang=es#es'],
    ['/es/soporte', '/support?lang=es#es'],
    ['/support?email=private&lang=es&next=https://example.org', '/support?lang=es#es'],
  ]) {
    const response = await worker.fetch(new Request(origin + path), {});
    assert.equal(response.status, 308, path);
    assert.equal(response.headers.get('Location'), help + destination, path);
    assert.equal(response.headers.get('X-Robots-Tag'), robots, path);
  }
});

test('static fallback headers exclude every path from indexing', async () => {
  const rules = await readFile(new URL('../hosting/_headers', import.meta.url), 'utf8');
  assert.match(rules, /^\/\*\r?\n[ \t]+X-Robots-Tag: noindex, follow\s*$/im);
});

for (const [path, status] of [['/es/', 200], ['/assets/site.css', 200], ['/missing', 404]]) {
  test(`asset binding preserves ${status} and sends noindex for ${path}`, async () => {
    const request = new Request(origin + path);
    const ASSETS = { fetch: async (received) => {
      assert.equal(received, request);
      return new Response('asset', { status, headers: { 'X-Test': 'preserved' } });
    } };
    const response = await worker.fetch(request, { ASSETS });
    assert.equal(response.status, status);
    assert.equal(response.headers.get('X-Robots-Tag'), robots);
    assert.equal(response.headers.get('X-Test'), 'preserved');
    assert.equal(await response.text(), 'asset');
  });
}

const aliases = ['http://roominthecart.com', 'http://www.roominthecart.com', 'https://www.roominthecart.com', 'https://room-in-the-cart-public.pages.dev'];
const guidePairs = JSON.parse(await readFile(new URL('./guide-routes.json', import.meta.url)));

for (const { old, path } of guidePairs.flatMap(Object.values).filter(route => route.old)) {
  test(`legacy guide ${old} redirects directly to ${path}`, async () => {
    for (const host of [origin, ...aliases]) {
      for (const variant of [old, old.slice(0, -1), old + 'index.html']) {
        const response = await worker.fetch(new Request(host + variant + '?lang=es'), {});
        assert.equal(response.status, 301);
        assert.equal(response.headers.get('Location'), origin + path + '?lang=es');
        assert.equal(response.headers.get('X-Robots-Tag'), robots);
      }
    }
  });
}

test('preview redirects stay on the preview origin', async () => {
  const preview = 'https://branch.room-in-the-cart-public.pages.dev';
  const response = await worker.fetch(new Request(preview + '/guides/grocery-budget'), {});
  assert.equal(response.headers.get('Location'), preview + '/tools/pack-calculator/');
  assert.equal(response.headers.get('X-Robots-Tag'), robots);
});

test('unsupported methods return 405 and stay excluded from indexing', async () => {
  const response = await worker.fetch(new Request(origin + '/', { method: 'POST' }), {});
  assert.equal(response.status, 405);
  assert.equal(response.headers.get('Allow'), 'GET, HEAD');
  assert.equal(response.headers.get('X-Robots-Tag'), robots);
});

for (const host of aliases) {
  test(`${host} redirects to the canonical host with the path and query`, async () => {
    const path = '/es/herramientas/comparar-paquetes/?lang=es';
    const response = await worker.fetch(new Request(host + path), {});
    assert.equal(response.status, 308);
    assert.equal(response.headers.get('Location'), origin + path);
    assert.equal(response.headers.get('X-Robots-Tag'), robots);
  });
}

test('canonical page variants converge in one hop', async () => {
  for (const path of ['/contact/', '/es/', '/es/contacto/', ...guidePairs.flatMap(Object.values).map(route => route.path)]) {
    for (const host of [origin, ...aliases]) {
      for (const variant of [path.slice(0, -1), path + 'index.html']) {
        const response = await worker.fetch(new Request(host + variant + '?source=share', { method: 'HEAD' }), {});
        assert.equal(response.status, 308, host + variant);
        assert.equal(response.headers.get('Location'), origin + path + '?source=share');
        assert.equal(response.headers.get('X-Robots-Tag'), robots);
      }
    }
  }
});

const version = '890123456789abcdef012345';
const versionPrefix = '/assets/v/' + version + '/';
const existingAsset = (status = 200) => ({ ASSETS: { fetch() {
  return new Response(null, { status, headers: { 'Cache-Control': 'max-age=17' } });
} } });

test('published fingerprinted GET, partial and conditional responses are immutable', async () => {
  for (const status of [200, 206, 304]) {
    const result = await worker.fetch(new Request(origin + versionPrefix + 'site.css'), existingAsset(status));
    assert.equal(result.status, status);
    assert.equal(result.headers.get('Cache-Control'), 'public, max-age=31536000, immutable');
    assert.equal(result.headers.get('X-Robots-Tag'), robots);
  }
});

test('HTML, discovery and stable compatibility assets revalidate', async () => {
  for (const path of ['/', '/es/', '/sitemap.xml', '/robots.txt', '/assets/site.css']) {
    const result = await worker.fetch(new Request(origin + path), existingAsset());
    assert.equal(result.headers.get('Cache-Control'), 'public, max-age=0, must-revalidate', path);
  }
});

test('an old asset URL only redirects to a real current file, without caching different bytes', async () => {
  const stable = '/assets/fonts/example.woff2';
  const requests = [];
  const ASSETS = { fetch(request) {
    requests.push([request.method, new URL(request.url).pathname]);
    return new Response(null, { status: new URL(request.url).pathname === stable ? 200 : 404 });
  } };
  const response = await worker.fetch(new Request(origin + versionPrefix + 'fonts/example.woff2?x=1'), { ASSETS });
  assert.equal(response.status, 307);
  assert.equal(response.headers.get('Location'), origin + stable + '?x=1');
  assert.equal(response.headers.get('Cache-Control'), 'no-store');
  assert.deepEqual(requests, [['GET', versionPrefix + 'fonts/example.woff2'], ['HEAD', stable]]);
  for (const path of [versionPrefix + 'gone.webp', '/assets/v/invalid/gone.webp', '/assets/gone.webp']) {
    const missing = await worker.fetch(new Request(origin + path), { ASSETS });
    assert.equal(missing.status, 404);
    assert.equal(missing.headers.get('Location'), null);
    assert.equal(missing.headers.get('Cache-Control'), 'no-store');
    assert.equal(missing.headers.get('X-Robots-Tag'), robots);
  }
});

test('every offline HTTP edge rule goes straight to the worker’s canonical destination', async () => {
  const csv = execFileSync('python3', [fileURLToPath(new URL('../hosting/http_redirects.py', import.meta.url))], {encoding:'utf8'});
  const rows = csv.trim().split('\n').map(line => line.split(','));
  const canonicalPaths = ['/', '/es/', '/contact/', '/es/contacto/', ...guidePairs.flatMap(Object.values).map(r => r.path)];
  const legacyPaths = guidePairs.flatMap(Object.values).flatMap(r => r.old ? [r.old] : []);
  const paths = [...canonicalPaths, ...legacyPaths].flatMap(p => [...new Set([p, p.slice(0, -1) || '/', p + 'index.html'])]);
  const expectedSources = ['http://roominthecart.com', 'http://www.roominthecart.com'].flatMap(h => paths.map(p => h + p));
  assert.deepEqual(rows.map(r => r[0]).sort(), expectedSources.sort());
  for (const [source, destination, status, ...flags] of rows) {
    assert.deepEqual(flags, ['TRUE', 'FALSE', 'FALSE', 'FALSE']); // Keep query, exact host and path.
    const reply = await worker.fetch(new Request(source + '?q=one&q=two'), {});
    assert.equal(reply.status, Number(status), source);
    assert.equal(reply.headers.get('Location'), destination + '?q=one&q=two', source);
  }
});
