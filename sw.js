/**
 * SkyLite service worker.
 * App shell: stale-while-revalidate. Weather API: network-first with cached
 * fallback. Bump VERSION when the worker changes or old caches must be evicted.
 */

const VERSION = "v18";
const SHELL_CACHE = `skylite-shell-${VERSION}`;
const API_CACHE = `skylite-api-${VERSION}`;
const API_CACHE_LIMIT = 60;

const INDEX_URL = new URL("./index.html", self.location.href).href;

const SHELL_ASSETS = [
  "./",
  "./index.html",
  "./styles.css",
  "./js/app.js",
  "./js/glass.js",
  "./js/api.js",
  "./js/sources.js",
  "./js/i18n.js",
  "./js/weather.js",
  "./js/icons.js",
  "./js/store.js",
  "./js/place.js",
  "./js/vendor/liquid-glass/element.mjs",
  "./js/vendor/liquid-glass/engine.mjs",
  "./js/vendor/liquid-glass/material.mjs",
  "./js/vendor/liquid-glass/optics.mjs",
  "./js/vendor/liquid-glass/canvaskit.mjs",
  "./js/vendor/liquid-glass/vendor/skia/interaction.mjs",
  "./manifest.webmanifest",
  "./icons/icon-192.png",
  "./icons/icon-512.png",
  "./icons/icon-maskable-512.png",
  "./icons/apple-touch-icon.png",
  "./icons/favicon.svg",
];

const API_HOSTS = new Set([
  "api.open-meteo.com",
  "geocoding-api.open-meteo.com",
  "api.bigdatacloud.net",
  "photon.komoot.io",
]);

/*
 * These hosts receive API keys or tokens. Let the browser fetch them directly
 * so credentials never end up in the Cache Storage keys.
 */
const NO_CACHE_HOSTS = new Set([
  "api.caiyunapp.com",
  "weather.googleapis.com",
  "devapi.qweather.com",
  "api.qweather.com",
  "geoapi.qweather.com",
]);

function isNoCacheHost(hostname) {
  return (
    NO_CACHE_HOSTS.has(hostname) || hostname.endsWith(".qweatherapi.com")
  );
}

self.addEventListener("install", (event) => {
  event.waitUntil(
    (async () => {
      const cache = await caches.open(SHELL_CACHE);
      // Bypass the HTTP cache so a new worker can never seed its cache with a
      // stale shell asset (new HTML pairing with old JS blanks the app).
      await cache.addAll(
        SHELL_ASSETS.map((url) => new Request(url, { cache: "reload" }))
      );
      // Take over immediately. If this worker stayed waiting while an older
      // worker kept serving stale assets, open pages would stay broken until
      // every tab was closed. The page reloads itself on controllerchange.
      await self.skipWaiting();
    })()
  );
});

self.addEventListener("message", (event) => {
  if (event.data?.type === "SKIP_WAITING") {
    self.skipWaiting();
  }
});

self.addEventListener("activate", (event) => {
  event.waitUntil(
    (async () => {
      const keys = await caches.keys();
      await Promise.all(
        keys
          .filter(
            (key) =>
              key.startsWith("skylite-") &&
              key !== SHELL_CACHE &&
              key !== API_CACHE
          )
          .map((key) => caches.delete(key))
      );
      await self.clients.claim();
    })()
  );
});

self.addEventListener("fetch", (event) => {
  const { request } = event;
  if (request.method !== "GET") return;

  const url = new URL(request.url);

  if (request.mode === "navigate") {
    event.respondWith(navigationHandler(request));
    return;
  }

  if (isNoCacheHost(url.hostname)) return;

  if (API_HOSTS.has(url.hostname)) {
    event.respondWith(networkFirst(request));
    return;
  }

  if (url.origin === self.location.origin) {
    event.respondWith(staleWhileRevalidate(event));
  }
});

async function navigationHandler(request) {
  try {
    return await fetch(request, { cache: "no-store" });
  } catch {
    const cached = await caches.match(INDEX_URL);
    return cached || Response.error();
  }
}

function staleWhileRevalidate(event) {
  const { request } = event;
  const cachePromise = caches.open(SHELL_CACHE);

  // Start the revalidation immediately and keep the worker alive while it
  // runs. waitUntil() must be called synchronously during event dispatch.
  const network = cachePromise
    .then((cache) =>
      fetch(request, { cache: "no-store" }).then((response) => {
        if (response.ok) {
          cache.put(request, response.clone()).catch(() => {
            /* Cache writes are best-effort. */
          });
        }
        return response;
      })
    )
    .catch(() => null);

  try {
    event.waitUntil(network.then(() => undefined).catch(() => undefined));
  } catch {
    /* The event may no longer be active. */
  }

  return cachePromise
    .then((cache) => cache.match(request))
    .then((cached) => cached || network)
    .then((response) => response || Response.error());
}

function fromCache(cached) {
  const headers = new Headers(cached.headers);
  headers.set("X-Skylite-Cached", "1");

  return new Response(cached.body, {
    status: cached.status,
    statusText: cached.statusText,
    headers,
  });
}

function apiCacheKey(request) {
  const url = new URL(request.url);
  url.searchParams.delete("_skylite");
  return new Request(url.href, { method: "GET" });
}

async function networkFirst(request) {
  const cacheKey = apiCacheKey(request);

  try {
    const response = await fetch(request, { cache: "no-store" });
    if (response.ok) {
      try {
        const cache = await caches.open(API_CACHE);
        await cache.put(cacheKey, response.clone());
        await trimCache(cache, API_CACHE_LIMIT);
      } catch {
        /* Cache writes are best-effort. */
      }
      return response;
    }

    // Server-side failures are worth papering over with the last good data.
    if (response.status >= 500) {
      const cache = await caches.open(API_CACHE);
      const cached = await cache.match(cacheKey);
      if (cached) return fromCache(cached);
    }

    return response;
  } catch {
    const cache = await caches.open(API_CACHE);
    const cached = await cache.match(cacheKey);
    if (!cached) throw new Error("Offline and no cached response");
    return fromCache(cached);
  }
}

async function trimCache(cache, maxEntries) {
  const keys = await cache.keys();
  if (keys.length <= maxEntries) return;

  const overflow = keys.slice(0, keys.length - maxEntries);
  await Promise.all(overflow.map((key) => cache.delete(key)));
}
