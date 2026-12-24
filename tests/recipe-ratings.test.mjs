import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { readFile } from 'node:fs/promises';
import { DatabaseSync } from 'node:sqlite';
import test from 'node:test';
import prelaunch from '../hosting/_worker.js';

const origin = 'https://roominthecart.com';
const path = '/_ratings/tomato-eggs';
const token = 'ab'.repeat(32);
const schema = await readFile(new URL('../hosting/recipe-ratings.sql', import.meta.url), 'utf8');
const source = await readFile(new URL('../hosting/_worker.js', import.meta.url), 'utf8');
const released = source.replace('const publicIndexing = false;', 'const publicIndexing = true;');
const { default: worker } = await import('data:text/javascript;base64,' + Buffer.from(released).toString('base64'));

// Use SQLite for the actual worker queries, with the D1 binding's batch semantics.
function database(t) {
  const db = new DatabaseSync(':memory:');
  t.after(() => db.close());
  db.exec(schema);
  const env = { PACK_USAGE: {
    prepare(sql) {
      return { bind(...args) {
        const stmt = db.prepare(sql);
        return {
          first: () => stmt.get(...args),
          run: () => stmt.columns().length ? { results: stmt.all(...args) } : { meta: stmt.run(...args) },
        };
      } };
    },
    batch(statements) {
      db.exec('BEGIN');
      try {
        const results = statements.map(statement => statement.run());
        db.exec('COMMIT');
        return results;
      } catch (error) {
        db.exec('ROLLBACK');
        throw error;
      }
    },
  } };
  return { db, env };
}

function post(data, headers = {}, url = origin + path) {
  const body = typeof data === 'string' || data instanceof ReadableStream ? data : JSON.stringify(data);
  return new Request(url, {
    method: 'POST', body, duplex: 'half',
    headers: { Origin: origin, 'Sec-Fetch-Site': 'same-origin', 'Content-Type': 'application/json', ...headers },
  });
}

async function summary(env, expected, request = new Request(origin + path)) {
  const response = await worker.fetch(request, env);
  assert.equal(response.status, 200);
  assert.equal(response.headers.get('Cache-Control'), 'no-store');
  assert.match(response.headers.get('X-Robots-Tag'), /noindex/);
  assert.equal(response.headers.has('Set-Cookie'), false);
  assert.deepEqual(await response.json(), expected);
}

test('both translations share one changeable, removable vote per browser digest, starting empty', async t => {
  const { db, env } = database(t);
  await summary(env, { count: 0, sum: 0 });
  await summary(env, { count: 1, sum: 4 }, post({ token, rating: 4 }, { 'Content-Type': 'application/json; charset=utf-8' }));
  db.exec(schema); // A repeated migration preserves the vote.
  const row = db.prepare('SELECT * FROM recipe_ratings').get();
  assert.deepEqual({ ...row, token_hash: Buffer.from(row.token_hash) }, {
    recipe: 'tomato-eggs', token_hash: createHash('sha256').update(token).digest(), rating: 4,
  });
  const other = '10'.repeat(32);
  await summary(env, { count: 2, sum: 5 }, post({ token: other, rating: 1 }));
  await summary(env, { count: 2, sum: 6 }, post({ token, rating: 5 }));
  await summary(env, { count: 2, sum: 6 }, post({ token, rating: 5 }));
  await summary(env, { count: 2, sum: 6 });
  await summary(env, { count: 1, sum: 1 }, post({ token, rating: null }));
  await summary(env, { count: 1, sum: 1 }, post({ token, rating: null }));
  await summary(env, { count: 0, sum: 0 }, post({ token: other, rating: null }));
  assert.equal(db.prepare('SELECT * FROM recipe_ratings').all().length, 0);
});

test('aggregate reads use only a single primary-key lookup regardless of vote count', async t => {
  const { db, env } = database(t);
  db.exec(`
    WITH RECURSIVE votes(n) AS (VALUES(1) UNION ALL SELECT n + 1 FROM votes WHERE n < 1000)
    INSERT INTO recipe_ratings (recipe, token_hash, rating)
    SELECT 'tomato-eggs', CAST(printf('%032d', n) AS BLOB), 1 + n % 5 FROM votes;
    INSERT INTO recipe_rating_totals VALUES ('other', 0, 0);
    INSERT INTO recipe_ratings VALUES ('other', zeroblob(32), 5);
  `);
  const plans = [];
  const { prepare } = env.PACK_USAGE;
  env.PACK_USAGE.prepare = sql => {
    plans.push(...db.prepare('EXPLAIN QUERY PLAN ' + sql).all('tomato-eggs'));
    return prepare(sql);
  };
  await summary(env, { count: 1000, sum: 3000 });
  assert.equal(plans.length, 1);
  assert.match(plans[0].detail, /SEARCH recipe_rating_totals USING PRIMARY KEY/);
});

test('invalid totals roll back a change and reapplying the migration restores exact counts', async t => {
  const { db, env } = database(t);
  await summary(env, { count: 1, sum: 4 }, post({ token, rating: 4 }));
  assert.throws(() => db.exec('UPDATE recipe_rating_totals SET rating_count = -1'), /CHECK/);
  assert.throws(() => db.exec('UPDATE recipe_rating_totals SET rating_sum = 1.5'), /CHECK/);
  assert.throws(() => db.exec('UPDATE recipe_rating_totals SET rating_sum = 6'), /CHECK/);
  assert.throws(() => db.exec("UPDATE recipe_ratings SET recipe = 'other'"), /Cannot move/);
  db.exec('UPDATE recipe_rating_totals SET rating_count = 0, rating_sum = 0');
  const result = await worker.fetch(post({ token, rating: 1 }), env);
  assert.equal(result.status, 503);
  assert.equal(db.prepare('SELECT rating FROM recipe_ratings').get().rating, 4);
  assert.equal(db.prepare('SELECT submissions FROM recipe_rating_limits').get().submissions, 1);
  db.exec(schema);
  await summary(env, { count: 1, sum: 4 });
  await summary(env, { count: 0, sum: 0 }, post({ token, rating: null }));
  db.exec(schema);
  await summary(env, { count: 0, sum: 0 });
});

test('burst limits use one shared minute counter and never block a withdrawal', async t => {
  const { db, env } = database(t);
  let now = 120;
  db.function('unixepoch', () => now);
  const attempts = Array.from({ length: 32 }, (_, i) =>
    worker.fetch(post({ token: i.toString(16).padStart(64, '0'), rating: 3 }), env));
  const results = await Promise.all(attempts);
  assert.equal(results.filter(r => r.status === 200).length, 30);
  assert.equal(results.filter(r => r.status === 429 && r.headers.get('Retry-After') === '60').length, 2);
  await summary(env, { count: 30, sum: 90 });
  const saved = results.findIndex(r => r.ok).toString(16).padStart(64, '0');
  assert.equal((await worker.fetch(post({ token: saved, rating: 5 }), env)).status, 429);
  await summary(env, { count: 29, sum: 87 }, post({ token: saved, rating: null }));
  now += 60;
  await summary(env, { count: 30, sum: 92 }, post({ token: saved, rating: 5 }));
  assert.deepEqual({ ...db.prepare('SELECT * FROM recipe_rating_limits').get() },
    { recipe: 'tomato-eggs', minute: 3, submissions: 1 });
});

test('untrusted requests, invalid votes and oversized streams never reach the database', async () => {
  let queries = 0;
  const env = { PACK_USAGE: { prepare() { queries++; throw new Error('unexpected query'); } } };
  const valid = { token, rating: 5 };
  const noOrigin = post(valid);
  noOrigin.headers.delete('Origin');
  const noSite = post(valid);
  noSite.headers.delete('Sec-Fetch-Site');
  let cancelled = false;
  const large = new ReadableStream({
    start(controller) {
      controller.enqueue(new TextEncoder().encode(JSON.stringify(valid)));
      controller.enqueue(new Uint8Array(256).fill(32));
      controller.enqueue(new Uint8Array(256).fill(32)); // A trailing chunk must be cancelled unread.
      controller.close();
    },
    cancel() { cancelled = true; },
  });
  for (const [request, expected] of [
    [new Request(origin + path, { method: 'OPTIONS' }), 405],
    [new Request(origin + path, { headers: { Origin: 'https://example.org' } }), 403],
    [post(valid, {}, origin + path + '?data=private'), 400],
    [post(valid, {}, origin + path + '/extra'), 404],
    [post(valid, { Origin: 'https://example.org' }), 403],
    [post(valid, { 'Sec-Fetch-Site': 'same-site' }), 403],
    [noOrigin, 403], [noSite, 403],
    [post(valid, { 'Content-Type': 'text/plain' }), 415],
    [post(valid, { 'Content-Length': '257' }), 413],
    [post(large), 413],
    [post('{'), 400], [post('null'), 400], [post({ token }), 400],
    [post({ ...valid, email: 'extra' }), 400],
    ...[0, 6, -1, '5', 1.5, false, {}].map(rating => [post({ token, rating }), 400]),
    ...['', token.toUpperCase(), [token], token + 'a', 'g'.repeat(64)].map(token => [post({ token, rating: 3 }), 400]),
  ]) {
    const result = await worker.fetch(request, env);
    assert.equal(result.status, expected);
    assert.equal(result.headers.get('Cache-Control'), 'no-store');
    assert.match(result.headers.get('X-Robots-Tag'), /noindex/);
    assert.equal(await result.text(), '');
  }
  assert.equal(queries, 0);
  assert.ok(cancelled);
});

test('preview, disabled or unavailable storage never exposes or fabricates ratings', async t => {
  const { db, env } = database(t);
  for (const make of [url => new Request(url), url => post({ token, rating: 1 }, {}, url)]) {
    for (const host of ['http://roominthecart.com', 'https://www.roominthecart.com', 'https://preview.pages.dev']) {
      assert.equal((await worker.fetch(make(host + path), env)).status, 404);
    }
    assert.equal((await prelaunch.fetch(make(origin + path), env)).status, 404);
    assert.equal((await worker.fetch(make(origin + path), {})).status, 404);
  }
  assert.equal(db.prepare('SELECT * FROM recipe_ratings').all().length, 0);
  db.exec('DELETE FROM recipe_rating_totals');
  assert.equal((await worker.fetch(new Request(origin + path), env)).status, 503);
  assert.equal((await worker.fetch(post({ token, rating: 4 }), env)).status, 503);
  assert.equal(db.prepare('SELECT * FROM recipe_ratings').all().length, 0);
  db.exec('DROP TABLE recipe_rating_totals');
  for (const request of [new Request(origin + path), post({ token, rating: 4 })]) {
    const result = await worker.fetch(request, env);
    assert.equal(result.status, 503);
    assert.equal(await result.text(), '');
  }
});
