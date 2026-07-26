// Offline support for Jäätelötutka.
//
// The point is the car: mobile coverage on the west coast is patchy, and the whole
// dataset is already local, so the only thing standing between the app and working
// offline is the map tiles. App shell is precached; tiles are cached as you browse
// them, which means the areas you looked at before leaving stay available.
//
// Bump CACHE_VERSION whenever a precached file changes.

const CACHE_VERSION = "v2";
const SHELL_CACHE = `jaatelotutka-shell-${CACHE_VERSION}`;
const TILE_CACHE = `jaatelotutka-tiles-${CACHE_VERSION}`;

// Roughly a few regions' worth of tiles. Beyond this the oldest entries go.
const TILE_CACHE_LIMIT = 900;

const SHELL_ASSETS = [
  "./",
  "./index.html",
  "./styles.css",
  "./app.js",
  "./data/kiosks.js",
  "./data/municipalities.js",
  "./manifest.webmanifest",
  "./icon.svg",
  "./icon-192.png",
  "./icon-512.png",
  "https://unpkg.com/maplibre-gl@5.16.0/dist/maplibre-gl.js",
  "https://unpkg.com/maplibre-gl@5.16.0/dist/maplibre-gl.css",
];

// data/highways.js is deliberately not precached: it is ~1 MB and nothing loads it
// until route mode ships.

self.addEventListener("install", (event) => {
  event.waitUntil(
    (async () => {
      const cache = await caches.open(SHELL_CACHE);
      // Individually, so one failed CDN asset cannot abort the whole install.
      await Promise.all(
        SHELL_ASSETS.map((url) =>
          cache.add(new Request(url, { cache: "reload" })).catch(() => null),
        ),
      );
      self.skipWaiting();
    })(),
  );
});

self.addEventListener("activate", (event) => {
  event.waitUntil(
    (async () => {
      const keys = await caches.keys();
      await Promise.all(
        keys
          .filter((key) => key.startsWith("jaatelotutka-") && key !== SHELL_CACHE && key !== TILE_CACHE)
          .map((key) => caches.delete(key)),
      );
      await self.clients.claim();
    })(),
  );
});

async function trimCache(cacheName, limit) {
  const cache = await caches.open(cacheName);
  const keys = await cache.keys();
  if (keys.length <= limit) return;
  // Cache keys are insertion-ordered, so the front is the oldest.
  await Promise.all(keys.slice(0, keys.length - limit).map((key) => cache.delete(key)));
}

function isTileRequest(url) {
  return (
    url.hostname === "tiles.openfreemap.org" ||
    /\.(pbf|mvt)$/.test(url.pathname) ||
    /\/(fonts|sprites?)\//.test(url.pathname)
  );
}

// Cache-first: tiles and glyphs are immutable enough that freshness never matters
// more than having them at all.
async function cacheFirst(request, cacheName, limit) {
  const cache = await caches.open(cacheName);
  const hit = await cache.match(request);
  if (hit) return hit;

  const response = await fetch(request);
  if (response.ok) {
    cache.put(request, response.clone());
    if (limit) trimCache(cacheName, limit);
  }
  return response;
}

// Network-first with a cached fallback, so a deploy is picked up when online but
// the app still opens in a dead zone.
async function networkFirst(request, cacheName) {
  const cache = await caches.open(cacheName);
  try {
    const response = await fetch(request);
    if (response.ok) cache.put(request, response.clone());
    return response;
  } catch (error) {
    const hit = await cache.match(request);
    if (hit) return hit;
    if (request.mode === "navigate") {
      const shell = await cache.match("./index.html");
      if (shell) return shell;
    }
    throw error;
  }
}

self.addEventListener("fetch", (event) => {
  const { request } = event;
  if (request.method !== "GET") return;

  const url = new URL(request.url);
  if (url.protocol !== "http:" && url.protocol !== "https:") return;

  if (isTileRequest(url)) {
    event.respondWith(
      cacheFirst(request, TILE_CACHE, TILE_CACHE_LIMIT).catch(() => Response.error()),
    );
    return;
  }

  if (request.mode === "navigate") {
    event.respondWith(networkFirst(request, SHELL_CACHE));
    return;
  }

  if (url.origin === self.location.origin || url.hostname === "unpkg.com") {
    event.respondWith(cacheFirst(request, SHELL_CACHE).catch(() => networkFirst(request, SHELL_CACHE)));
  }
});
