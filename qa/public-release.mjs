// Exercise the alternate release exactly as packaged, without contacting any origin.
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { createHash, randomBytes } from 'node:crypto';
import { mkdtemp, readFile, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';

async function loadPackagedWorker(archive) {
  const file = new URL('../hosting/' + archive, import.meta.url);
  const script = execFileSync('python3', ['-c',
    "import sys,zipfile; sys.stdout.buffer.write(zipfile.ZipFile(sys.argv[1]).read('_worker.js'))", fileURLToPath(file)]);
  const module = await import('data:text/javascript;base64,' + script.toString('base64'));
  return module.default;
}

// CI exercises the real packager with an ephemeral ownership proof. To
// check a release artifact, specify its name and the matching local file.
const name = process.argv.find(arg => arg.startsWith('--name='))?.slice(7) || 'ci-public';
assert.match(name, /^[a-zA-Z0-9_-]+$/);
const liveProof = process.argv.find(arg => arg.startsWith('--indexnow-key-file='))?.split('=').slice(1).join('=');
let proof = liveProof ? (await readFile(liveProof, 'utf8')).trim() : '';
if (process.argv.includes('--package')) {
  assert.equal(name, 'ci-public');
  assert.ok(!liveProof);
  const dir = await mkdtemp(join(tmpdir(), 'indexing-'));
  const file = join(dir, 'proof.txt');
  const pack = (...flags) => execFileSync('python3', ['hosting/package.py',name,'--indexnow-key-file',file,...flags],
    {cwd:fileURLToPath(new URL('../',import.meta.url)), stdio:'pipe'});
  try {
    await writeFile(file, 'bad value');
    assert.throws(() => pack('--indexing', 'public'), /32-character lowercase hex/);
    proof = randomBytes(16).toString('hex');
    await writeFile(file, proof + '\n');
    assert.throws(() => pack(), /requires the public indexing mode/);
    process.stdout.write(pack('--indexing', 'public'));
  } finally {
    await rm(dir, {recursive:true, force:true});
  }
}
const worker = await loadPackagedWorker(name + '.zip');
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
const releaseConfig = ['_headers', '_worker.js', '_routes.json', '_redirects'];

async function checkStaticRecovery(name, prelaunch) {
  const file = fileURLToPath(new URL('../hosting/' + name + '.zip', import.meta.url));
  const read = [
    'import sys, json, zipfile',
    'z = zipfile.ZipFile(sys.argv[1])',
    'print(json.dumps([z.read(key).decode() for key in sys.argv[2:]]))',
  ].join('\n');
  const [headers, routes, redirects] = JSON.parse(execFileSync('python3', [
    '-c', read, file, '_headers', '_routes.json', '_redirects',
  ]));
  const inventory = JSON.parse(await readFile(new URL('../hosting/' + name + '-manifest.json', import.meta.url)));
  const versioned = Object.keys(inventory).filter(path => path.startsWith('assets/v/'));
  const prefix = '/' + versioned[0].split('/').slice(0, 3).join('/') + '/*';
  assert.match(prefix, /^\/assets\/v\/[a-f0-9]{24}\/\*$/);
  assert.ok(versioned.every(path => ('/' + path).startsWith(prefix.slice(0, -1))));
  assert.ok(versioned.some(path => path.endsWith('/site.css')));
  assert.deepEqual(JSON.parse(routes), {version: 1, include: ['/*'], exclude: [prefix, '/assets/favicon.png']});
  const blocks = headers.trim().split('\n\n');
  assert.ok(blocks.length <= 100 && headers.split('\n').every(line => line.length <= 2000));
  assert.equal(blocks.shift(), '/*\n  X-Robots-Tag: noindex, follow');
  assert.equal(blocks.shift(), prefix + '\n  Cache-Control: public, max-age=31536000, immutable');
  // An additional wildcard could admit an error document, an unpublished
  // deployment or a noncanonical hostname while the worker is unavailable.
  const publicPaths = prelaunch ? [] : [...paths, prefix, '/assets/favicon.png', '/robots.txt', '/sitemap.xml'];
  assert.deepEqual(blocks.sort(), publicPaths.map(path =>
    apex + path + '\n  ! X-Robots-Tag\n  X-Robots-Tag: index, follow').sort());
  const expected = [];
  for (const pair of guidePairs) for (const {old, path} of Object.values(pair)) {
    if (old) expected.push(old.slice(0, -1) + ' ' + path + ' 301', old + ' ' + path + ' 301');
  }
  assert.equal(expected.length, 24);
  for (const path of ['/support', '/privacy', '/es/soporte', '/es/privacidad']) {
    const target = path.startsWith('/es/') ? '/es/contacto/' : '/contact/';
    expected.push(path + ' ' + target + ' 200', path + '/ ' + target + ' 200');
  }
  assert.deepEqual(redirects.trim().split('\n').sort(), expected.sort());
  for (const line of expected) {
    const path = line.split(' ')[1];
    assert.ok(inventory[path.slice(1) + 'index.html'], 'missing recovery destination ' + path);
  }
}

await checkStaticRecovery(name, false);

async function checkProof(candidate, host, verifier, enabled) {
  for (const method of ['GET', 'HEAD']) {
    const response = await candidate.fetch(new Request(host + '/' + verifier + '.txt', {method}), { ASSETS });
    assert.equal(response.status, enabled ? 200 : 404);
    assert.equal(response.headers.get('X-Robots-Tag'), exclude);
    if (enabled) {
      assert.match(response.headers.get('Content-Type'), /^text\/plain; charset=utf-8$/);
      assert.equal(response.headers.get('Cache-Control'), 'no-store');
      assert.ok((await response.text()) === (method === 'GET' ? verifier : ''), 'ownership proof mismatch');
    }
  }
}
if (proof) {
  await checkProof(worker, apex, proof, true);
  await checkProof(worker, preview, proof, false);
}
await checkProof(worker, apex, randomBytes(16).toString('hex'), false);
for (const host of [apex, preview]) {
  const previewed = host === preview;
  for (const path of paths) {
    const url = host + path;
    const result = await worker.fetch(new Request(url, { headers: { 'If-None-Match': '"artifact"' } }), { ASSETS });
    assert.equal(result.status, 200, url);
    assert.equal(result.headers.get('X-Robots-Tag'), previewed ? exclude : index, url);
    const html = await result.text();
    assert.ok(html.includes('<link rel="icon" type="image/png" sizes="64x64" href="/assets/favicon.png">'), url);
    assert.ok(html.includes(`<meta name="robots" content="${previewed ? 'noindex' : 'index'},follow">`), url);
    assert.equal(result.headers.get('ETag'), previewed ? null : '"artifact"', url);
  }
  for (const language of ['en-US', 'es-MX']) {
    const path = '/assets/cooking/tomato-eggs-' + language + '.mp4';
    const url = host + path;
    const movie = await worker.fetch(new Request(url), {ASSETS});
    assert.equal(movie.status, 200);
    assert.equal(movie.headers.get('Accept-Ranges'), 'bytes');
    assert.match(movie.headers.get('Cache-Control'), /must-revalidate/);
    const content = Buffer.from(await movie.arrayBuffer());
    assert.equal(content.toString('ascii',4,8), 'ftyp');
    assert.ok(content.length < 4 * 1024 * 1024, 'Keep the cooking demo small for phones and range responses');
    for (const [range, start, end] of [['0-1',0,1], ['160-231',160,231], ['-44',content.length-44,content.length-1],
      [(content.length-10) + '-',content.length-10,content.length-1], ['0-' + content.length,0,content.length-1]]) {
      const part = await worker.fetch(new Request(url, {headers:{Range:'bytes=' + range}}), {ASSETS});
      assert.equal(part.status, 206, url);
      assert.equal(part.headers.get('X-Robots-Tag'), previewed ? exclude : index);
      assert.equal(part.headers.get('Content-Range'), 'bytes ' + start + '-' + end + '/' + content.length);
      assert.deepEqual(Buffer.from(await part.arrayBuffer()), content.subarray(start, end + 1));
    }
    const outside = await worker.fetch(new Request(url, {headers:{Range:'bytes=' + content.length + '-'}}), {ASSETS});
    assert.equal(outside.status, 416);
    assert.equal(outside.headers.get('Content-Range'), 'bytes */' + content.length);
    const stale = await worker.fetch(new Request(url, {headers:{Range:'bytes=0-1','If-Range':'"old"'}}), {ASSETS});
    assert.equal(stale.status, 200);
    const head = await worker.fetch(new Request(url, {method:'HEAD',headers:{Range:'bytes=0-1'}}), {ASSETS});
    assert.equal(head.status, 200);
    assert.equal(await head.text(), '');
  }
  for (const path of [current + 'favicon.png', '/assets/favicon.png', '/sitemap.xml', '/robots.txt']) {
    const response = await worker.fetch(new Request(host + path), { ASSETS });
    assert.equal(response.status, 200, path);
    assert.equal(response.headers.get('X-Robots-Tag'), previewed ? exclude : index, path);
    if (path === '/robots.txt') assert.equal((await response.text()).includes('Sitemap: ' + apex + '/sitemap.xml'), !previewed);
    if (path.startsWith(current)) assert.match(response.headers.get('Cache-Control'), /immutable/);
    if (path === '/assets/favicon.png') {
      assert.match(response.headers.get('Cache-Control'), /must-revalidate/);
      const png = Buffer.from(await response.arrayBuffer());
      assert.equal(png.toString('ascii', 12, 16), 'IHDR');
      assert.equal(png.readUInt32BE(16), 64);
      assert.equal(png.readUInt32BE(20), 64);
    }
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
  await checkStaticRecovery('ci', true);
  const prelaunchWorker = await loadPackagedWorker('ci.zip');
  if (proof) await checkProof(prelaunchWorker, apex, proof, false);
  const inventory = JSON.parse(await readFile(defaultManifest, 'utf8'));
  for (const [path, expected] of Object.entries(inventory)) {
    if (releaseConfig.includes(path)) continue;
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
