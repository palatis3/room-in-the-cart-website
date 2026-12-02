const canonicalHost = "roominthecart.com";
const robots = "noindex, follow";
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
  "/", "/es/", "/contact/", "/es/contacto/",
  "/tools/grocery-cost-estimator/", "/es/herramientas/calcular-gasto-del-super/",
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

    const asset = await env.ASSETS.fetch(request);
    const headers = new Headers(asset.headers);
    headers.set("X-Robots-Tag", robots);
    return new Response(asset.body, {
      status: asset.status,
      statusText: asset.statusText,
      headers,
    });
  },
};
