import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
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

const aliases = ['http://roominthecart.com', 'https://www.roominthecart.com', 'https://room-in-the-cart-public.pages.dev'];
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
