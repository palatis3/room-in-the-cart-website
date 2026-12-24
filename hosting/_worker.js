const canonicalHost = "roominthecart.com";
const robots = "noindex, follow";
const publicIndexing = false; // Set only by the validated public packager.
const indexNowKey = ""; // Populated only when packaging a public release.
const fingerprinted = /^\/assets\/v\/[0-9a-f]{24}\/(.+)$/;
const revalidate = "public, max-age=0, must-revalidate";
const immutable = "public, max-age=31536000, immutable";
const publicAlias = "room-in-the-cart-public.pages.dev";
const legacyGuides = new Map([
  ["/guides/grocery-budget", "/tools/pack-calculator/"],
  ["/es/guias/presupuesto-del-super", "/es/herramientas/comparar-paquetes/"],
  ["/guides/grocery-list-in-store", "/grocery-list/"],
  ["/es/guias/lista-del-super-en-tienda", "/es/lista-del-super/"],
  ["/guides/pantry-inventory", "/pantry-inventory/"],
  ["/es/guias/inventario-de-despensa", "/es/inventario-de-despensa/"],
  ["/guides/pantry-to-dinner", "/meal-planner/"],
  ["/es/guias/de-la-despensa-a-la-cena", "/es/plan-de-comidas/"],
  ["/guides/save-recipes", "/recipes/"],
  ["/es/guias/guardar-recetas", "/es/recetas/"],
  ["/guides/receipt-to-pantry", "/receipt-to-pantry/"],
  ["/es/guias/del-ticket-a-la-despensa", "/es/del-ticket-a-la-despensa/"],
]);
const pagePaths = new Set([
  "/tools/pantry-restock-checklist/", "/es/herramientas/que-falta-en-la-despensa/",
  "/tools/second-store-trip-calculator/", "/es/herramientas/conviene-ir-a-otra-tienda/",
  "/", "/es/", "/contact/", "/es/contacto/",
  "/tools/grocery-cost-estimator/", "/es/herramientas/calcular-gasto-del-super/",
  "/tools/recipe-scaler/", "/es/herramientas/calculadora-de-porciones/",
  "/grocery-pickup-shortages/", "/es/compra-del-super-incompleta/",
  "/features/", "/es/funciones/",
  "/free/", "/es/plan-gratis/",
  "/household/", "/es/plan-hogar/",
  "/iphone/food-inventory/", "/es/iphone/inventario-de-alimentos/",
  "/iphone/recipe-organizer/", "/es/iphone/organizador-de-recetas/",
  "/iphone/grocery-shopping/", "/es/iphone/compras-del-super/",
  "/iphone/batch-cooking-planner/", "/es/iphone/plan-de-cocina-por-lotes/",
  "/iphone/grocery-price-book/", "/es/iphone/historial-de-precios-del-super/",
  "/iphone/weekly-grocery-budget/", "/es/iphone/presupuesto-semanal-del-super/",
  "/iphone/shared-grocery-list/", "/es/iphone/lista-del-super-compartida/",
  ...legacyGuides.values(),
]);
const helpPaths = new Map([
  ["/privacy", "/privacy"],
  ["/support", "/support"],
  ["/es/privacidad", "/privacy"],
  ["/es/soporte", "/support"],
]);

function helpDestination(url) {
  const path = url.pathname.replace(/\/$/, "");
  const document = helpPaths.get(path);
  if (!document) return;
  const target = new URL(document, "https://help.roominthecart.com");
  const language = url.searchParams.get("lang")?.toLowerCase();
  if (path.startsWith("/es/") || language === "es" || language === "es-mx") {
    target.searchParams.set("lang", "es");
    target.hash = "es";
  } else if (language === "en" || language === "en-us") {
    target.searchParams.set("lang", "en");
  }
  return target;
}

function redirect(url, status) {
  return new Response(null, {
    status,
    headers: { Location: url.href, "X-Robots-Tag": robots },
  });
}

export default {
  async fetch(request, env) {
    const url = new URL(request.url);
    if (url.pathname.startsWith("/_ratings/")) return recipeRatings(request, env, url);
    if (url.pathname.startsWith("/_counts/pack/")) return recordPackCount(request, env, url);
    if (request.method !== "GET" && request.method !== "HEAD") {
      return new Response("Method not allowed", {
        status: 405,
        headers: { Allow: "GET, HEAD", "X-Robots-Tag": robots },
      });
    }
    const help = helpDestination(url);
    if (help) return redirect(help, 308);

    const publicHost = url.hostname === canonicalHost ||
      url.hostname === "www." + canonicalHost || url.hostname === publicAlias;
    const path = url.pathname.replace(/\/index\.html$/, "").replace(/\/$/, "");
    const moved = legacyGuides.get(path);
    const canonicalPath = moved || (pagePaths.has(path + "/") ? path + "/" : url.pathname);
    if (publicHost) {
      url.protocol = "https:";
      url.host = canonicalHost;
    }
    url.pathname = canonicalPath;
    if (url.href !== request.url) return redirect(url, moved ? 301 : 308);

    const preview = url.hostname !== canonicalHost;
    // Serve one root-level ownership proof, never an arbitrary key from the request.
    if (publicIndexing && !preview && indexNowKey && url.pathname === "/" + indexNowKey + ".txt") {
      return new Response(request.method === "HEAD" ? null : indexNowKey, {
        headers: { "Content-Type": "text/plain; charset=utf-8", "X-Robots-Tag": robots, "Cache-Control": "no-store" },
      });
    }
    if (publicIndexing && preview && url.pathname === "/robots.txt") {
      return new Response(request.method === "HEAD" ? null : "User-agent: *\nAllow: /\n", {
        headers: { "Content-Type": "text/plain; charset=utf-8", "X-Robots-Tag": robots, "Cache-Control": revalidate },
      });
    }

    const previewDocument = publicIndexing && preview && pagePaths.has(url.pathname);
    let assetRequest = request;
    if (previewDocument) {
      // The release's public pages have different bytes under a preview hostname.
      const requestHeaders = new Headers(request.headers);
      for (const name of ["If-None-Match", "If-Modified-Since", "Range", "If-Range"]) requestHeaders.delete(name);
      assetRequest = new Request(request, { headers: requestHeaders });
    }
    const asset = await env.ASSETS.fetch(assetRequest);
    const versioned = url.pathname.match(fingerprinted);
    if (versioned && asset.status === 404) {
      // An open tab can request a lazy resource for the first time after deployment.
      // A temporary redirect lets it recover without caching new bytes at the old URL.
      const stable = new URL(url);
      stable.pathname = "/assets/" + versioned[1];
      const previous = await env.ASSETS.fetch(new Request(stable, { method: "HEAD" }));
      if (previous.status === 200) {
        return new Response(null, { status: 307, headers: {
          Location: stable.href, "Cache-Control": "no-store", "X-Robots-Tag": robots,
        } });
      }
    }

    const headers = new Headers(asset.headers);
    const success = asset.ok || asset.status === 304;
    const searchResource = pagePaths.has(url.pathname) || url.pathname.startsWith("/assets/") ||
      url.pathname === "/robots.txt" || url.pathname === "/sitemap.xml";
    headers.set("X-Robots-Tag", publicIndexing && !preview && success && searchResource ? "index, follow" : robots);
    headers.set("Cache-Control", success ? (versioned ? immutable : revalidate) : "no-store");
    const packPage = url.pathname === "/tools/pack-calculator/" || url.pathname === "/es/herramientas/comparar-paquetes/";
    if (env.PACK_USAGE && !preview && packPage && request.method === "GET" && asset.status === 200 &&
        request.headers.get("DNT") !== "1" && request.headers.get("Sec-GPC") !== "1" &&
        headers.get("Content-Type")?.includes("text/html")) {
      headers.append("Server-Timing", 'pack-counts;desc="available"');
    }
    // Pages can return the entire movie even for a two-byte browser probe.
    // Forward native 206 responses unchanged. Supply ranges for our two small
    // static movies when the assets binding ignores a single-range request.
    if (asset.status === 200 && /^\/assets\/cooking\/tomato-eggs-(en-US|es-MX)\.mp4$/.test(url.pathname)) {
      headers.set('Accept-Ranges', 'bytes');
      const range = request.headers.get('Range');
      const validator = request.headers.get('If-Range');
      const current = !validator || (validator === headers.get('ETag') && !validator.startsWith('W/')) ||
        validator === headers.get('Last-Modified');
      const match = range?.match(/^bytes=(\d*)-(\d*)$/i);
      if (request.method === 'GET' && current && match && (match[1] || match[2])) {
        return movieRange(asset, headers, match[1], match[2]);
      }
    }
    let body = asset.body;
    if (previewDocument && asset.status === 200) {
      for (const name of ["ETag", "Content-Length", "Content-Encoding", "Last-Modified"]) headers.delete(name);
      if (request.method === "GET") {
        body = (await asset.text()).replace('<meta name="robots" content="index,follow">',
          '<meta name="robots" content="noindex,follow">');
      }
    }
    return new Response(body, {
      status: asset.status,
      statusText: asset.statusText,
      headers,
    });
  },
};

async function movieRange(asset, headers, from, to) {
  const movie = await asset.arrayBuffer();
  const size = movie.byteLength;
  const start = from ? Number(from) : Math.max(0, size - Number(to));
  const end = from && to ? Math.min(Number(to), size - 1) : size - 1;
  if (start > end || start >= size) {
    headers.set('Content-Range', 'bytes */' + size);
    headers.set('Content-Length', '0');
    headers.set('Cache-Control', 'no-store');
    headers.set('X-Robots-Tag', robots);
    return new Response(null, {status:416, headers});
  }
  headers.set('Content-Range', 'bytes ' + start + '-' + end + '/' + size);
  headers.set('Content-Length', String(end - start + 1));
  return new Response(movie.slice(start, end + 1), {status:206, headers});
}

// Bound the stream itself, including requests with no declared content length.
async function readRating(request) {
  const limit = 256;
  const length = request.headers.get('Content-Length');
  if (length !== null && !/^\d+$/.test(length)) return { error: 400 };
  if (Number(length) > limit) return { error: 413 };
  if (!request.body) return { error: 400 };
  try {
    const bytes = new Uint8Array(limit);
    const reader = request.body.getReader();
    let size = 0;
    while (true) {
      const { done, value } = await reader.read();
      if (done) break;
      if (size + value.byteLength > limit) {
        await reader.cancel();
        return { error: 413 };
      }
      bytes.set(value, size);
      size += value.byteLength;
    }
    const payload = JSON.parse(new TextDecoder().decode(bytes.subarray(0, size)));
    const { token, rating } = payload;
    if (Object.keys(payload).length !== 2 || typeof token !== 'string' || !/^[0-9a-f]{64}$/.test(token) ||
        (rating !== null && (!Number.isInteger(rating) || rating < 1 || rating > 5))) return { error: 400 };
    return { token, rating };
  } catch {
    return { error: 400 };
  }
}

async function recipeRatings(request, env, url) {
  const headers = { 'Cache-Control': 'no-store', 'X-Robots-Tag': 'noindex, nofollow' };
  const fail = (status, extra) => new Response(null, { status, headers: { ...headers, ...extra } });
  const recipe = 'tomato-eggs'; // Both translations share the same votes.
  const db = env.PACK_USAGE;
  if (!publicIndexing || !db || url.origin !== 'https://' + canonicalHost || url.pathname !== '/_ratings/' + recipe) {
    return fail(404);
  }
  if (request.method !== 'GET' && request.method !== 'POST') return fail(405, { Allow: 'GET, POST' });
  if (url.search) return fail(400);
  const origin = request.headers.get('Origin');
  const site = request.headers.get('Sec-Fetch-Site');
  if ((origin !== null && origin !== url.origin) || (site !== null && site !== 'same-origin')) return fail(403);
  let vote;
  if (request.method === 'POST') {
    if (!origin || !site) return fail(403);
    if (!/^application\/json(?:\s*;\s*charset=utf-8)?$/i.test(request.headers.get('Content-Type'))) return fail(415);
    vote = await readRating(request);
    if (vote.error) return fail(vote.error);
  }
  try {
    const totals = db.prepare(
      'SELECT rating_count AS count, rating_sum AS sum FROM recipe_rating_totals WHERE recipe = ?'
    ).bind(recipe);
    const respond = row => row ? Response.json(row, { headers }) : fail(503);
    if (!vote) return respond(await totals.first());

    const hash = new Uint8Array(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(vote.token)));
    if (vote.rating === null) {
      const remove = db.prepare('DELETE FROM recipe_ratings WHERE recipe = ? AND token_hash = ?').bind(recipe, hash);
      const [, summary] = await db.batch([remove, totals]);
      return respond(summary.results[0]);
    }

    // One shared bucket, with no per-visitor tracking. The first excess request
    // closes the bucket until the next minute. Withdrawals always bypass it.
    const limit = 30;
    const bucket = db.prepare(
      `INSERT INTO recipe_rating_limits (recipe, minute, submissions) VALUES (?, unixepoch() / 60, 1)
       ON CONFLICT(recipe) DO UPDATE SET minute = excluded.minute,
         submissions = CASE WHEN minute = excluded.minute THEN submissions + 1 ELSE 1 END
       WHERE minute <> excluded.minute OR submissions <= ?`
    ).bind(recipe, limit);
    const save = db.prepare(
      `INSERT INTO recipe_ratings (recipe, token_hash, rating)
       SELECT recipe, ?, ? FROM recipe_rating_limits WHERE recipe = ? AND submissions <= ?
       ON CONFLICT(recipe, token_hash) DO UPDATE SET rating = excluded.rating`
    ).bind(hash, vote.rating, recipe, limit);
    // Check the bucket in the same transaction, independently of trigger writes.
    const usage = db.prepare('SELECT submissions FROM recipe_rating_limits WHERE recipe = ?').bind(recipe);
    const [, , current, summary] = await db.batch([bucket, save, usage, totals]);
    if (current.results[0].submissions > limit) return fail(429, { 'Retry-After': '60' });
    return respond(summary.results[0]);
  } catch {
    return fail(503);
  }
}

// These two counts share one aggregate row for each UTC date and interface language.
async function recordPackCount(request, env, url) {
  const headers = { 'Cache-Control': 'no-store', 'X-Robots-Tag': 'noindex, nofollow' };
  const match = /^\/_counts\/pack\/(en-US|es-MX)\/(ready|completed)$/.exec(url.pathname);
  if (!match || url.origin !== 'https://roominthecart.com' || !env.PACK_USAGE) {
    return new Response(null, { status: 404, headers });
  }
  if (request.method !== 'POST') {
    return new Response(null, { status: 405, headers: { ...headers, Allow: 'POST' } });
  }
  if (url.search || request.headers.get('Sec-Fetch-Site') !== 'same-origin' ||
      request.headers.get('X-Pack-Count') !== '1') {
    return new Response(null, { status: 400, headers });
  }
  const length = request.headers.get('Content-Length');
  if (length !== null && length !== '0') return new Response(null, { status: 400, headers });
  // Pages can supply an empty stream for a browser's zero-byte POST. Probe once;
  // cancel a payload at its first chunk without buffering or decoding its contents.
  if (request.body) {
    const reader = request.body.getReader();
    if (!(await reader.read()).done) {
      await reader.cancel();
      return new Response(null, { status: 400, headers });
    }
  }
  if (request.headers.get('DNT') === '1' || request.headers.get('Sec-GPC') === '1') {
    return new Response(null, { status: 204, headers });
  }
  const [, locale, action] = match;
  try {
    await env.PACK_USAGE.prepare(
      `INSERT INTO pack_counts (day, locale, ready, completed) VALUES (date('now'), ?, ?, ?)
       ON CONFLICT(day, locale) DO UPDATE SET ready = ready + excluded.ready,
                                             completed = completed + excluded.completed`
    ).bind(locale, Number(action === 'ready'), Number(action === 'completed')).run();
    return new Response(null, { status: 204, headers });
  } catch {
    return new Response(null, { status: 503, headers });
  }
}
