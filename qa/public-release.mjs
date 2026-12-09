// Exercise the alternate release exactly as packaged, without contacting any origin.
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { readFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';

async function loadPackagedWorker(archive) {
  const file = new URL('../hosting/' + archive, import.meta.url);
  const script = execFileSync('python3', ['-c',
    "import sys,zipfile; sys.stdout.buffer.write(zipfile.ZipFile(sys.argv[1]).read('_worker.js'))", fileURLToPath(file)]);
  const module = await import('data:text/javascript;base64,' + script.toString('base64'));
  return module.default;
}

const worker = await loadPackagedWorker('ci-public.zip');
const publicDir = new URL('../dist-public/', import.meta.url);
const apex = 'https://roominthecart.com';
const preview = 'https://branch.room-in-the-cart-public.pages.dev';
const index = 'index, follow';
const exclude = 'noindex, follow';
const ASSETS = { async fetch(request) {
  const url = new URL(request.url);
  let path = url.pathname.slice(1);
  if (!path || path.endsWith('/')) path += 'index.html';
  let body;
  let status = 200;
  try { body = await readFile(new URL(path, publicDir)); }
  catch {
    const missing = path.startsWith('es/') ? 'es/404.html' : '404.html';
    body = await readFile(new URL(missing, publicDir));
    status = 404;
  }
  return new Response(request.method === 'HEAD' ? null : body, {
    status, headers: { 'ETag': '"artifact"', 'X-Robots-Tag': exclude },
  });
} };
const current = (await readFile(new URL('index.html', publicDir), 'utf8')).match(/\/assets\/v\/[0-9a-f]{24}\//)[0];
const guidePairs = JSON.parse(await readFile(new URL('../tests/guide-routes.json', import.meta.url), 'utf8'));
const paths = ['/', '/es/', '/contact/', '/es/contacto/', ...guidePairs.flatMap(pair => Object.values(pair).map(route => route.path))];
for (const host of [apex, preview]) {
  const previewed = host === preview;
  for (const path of paths) {
    const url = host + path;
    const result = await worker.fetch(new Request(url, { headers: { 'If-None-Match': '"artifact"' } }), { ASSETS });
    assert.equal(result.status, 200, url);
    assert.equal(result.headers.get('X-Robots-Tag'), previewed ? exclude : index, url);
    assert.ok((await result.text()).includes(`<meta name="robots" content="${previewed ? 'noindex' : 'index'},follow">`), url);
    assert.equal(result.headers.get('ETag'), previewed ? null : '"artifact"', url);
  }
  for (const path of [current + 'favicon.png', '/sitemap.xml', '/robots.txt']) {
    const response = await worker.fetch(new Request(host + path), { ASSETS });
    assert.equal(response.status, 200, path);
    assert.equal(response.headers.get('X-Robots-Tag'), previewed ? exclude : index, path);
    if (path === '/robots.txt') assert.equal((await response.text()).includes('Sitemap: ' + apex + '/sitemap.xml'), !previewed);
    if (path.startsWith('/assets/')) assert.match(response.headers.get('Cache-Control'), /immutable/);
  }
  for (const [home, lang] of [['/', 'en-US'], ['/es/', 'es-MX']]) {
    for (const [path, status] of [[home + 'missing/nested/', 404], [home + '404.html', 200]]) {
      const response = await worker.fetch(new Request(host + path), { ASSETS });
      assert.equal(response.status, status, path);
      assert.equal(response.headers.get('X-Robots-Tag'), exclude, path);
      const html = await response.text();
      assert.ok(html.includes('<html lang="' + lang + '">'), path);
      assert.match(html, /<meta name="robots" content="noindex,follow">/);
      const directory = lang === 'es-MX' ? '/es/funciones/' : '/features/';
      assert.ok(html.includes('href="' + directory + '"'), path);
    }
  }
  const redirect = await worker.fetch(new Request(host + '/guides/pantry-inventory?x=1'), { ASSETS });
  assert.equal(redirect.status, 301);
  assert.equal(redirect.headers.get('X-Robots-Tag'), exclude);
}
console.log('Public release verified offline across its canonical and preview hosts, including images and errors.');

// The normal verify pipeline packages prelaunch first. Its output must survive the public build.
const defaultManifest = new URL('../hosting/ci-manifest.json', import.meta.url);
if (process.argv.includes('--check-prelaunch')) {
  const prelaunchWorker = await loadPackagedWorker('ci.zip');
  const inventory = JSON.parse(await readFile(defaultManifest, 'utf8'));
  for (const [path, expected] of Object.entries(inventory)) {
    if (path === '_headers' || path === '_worker.js') continue;
    const bytes = await readFile(new URL('../dist/' + path, import.meta.url));
    assert.equal(createHash('sha256').update(bytes).digest('hex'), expected.sha256, 'prelaunch output changed: ' + path);
    if (path.endsWith('.html')) {
      const url = apex + '/' + path.replace(/index\.html$/, '');
      const response = await prelaunchWorker.fetch(new Request(url), {
        ASSETS: { fetch: async () => new Response(bytes, { headers: { 'Content-Type': 'text/html' } }) },
      });
      assert.equal(response.status, 200, url);
      assert.equal(response.headers.get('X-Robots-Tag'), exclude, url);
      assert.match(await response.text(), /<meta name="robots" content="noindex,follow">/, url);
    }
  }
  console.log('Default dist/ still matches its prelaunch manifest after building the public candidate.');
}
