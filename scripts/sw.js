// Service worker template. scripts/swPlugin.ts fills in the two constants at build time.
const VERSION = '__VERSION__';
const FILES = __FILES__;

// The prefix matters: every site of the same GitHub Pages user shares one cache storage.
const APP_PREFIX = 'do-assist-app-';
const APP_CACHE = APP_PREFIX + VERSION;
const IBGE_CACHE = 'do-assist-ibge';
const IBGE_URL = 'https://servicodados.ibge.gov.br/api/v1/localidades/';

const absolute = (path) => new URL(path, self.location.href).href;

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(APP_CACHE).then((cache) =>
      // 'reload' skips the HTTP cache, which may still hold the previous deploy
      cache.addAll(FILES.map((file) => new Request(absolute(file), { cache: 'reload' }))),
    ),
  );
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches
      .keys()
      .then((keys) =>
        Promise.all(
          keys
            .filter((key) => key.startsWith(APP_PREFIX) && key !== APP_CACHE)
            .map((key) => caches.delete(key)),
        ),
      )
      .then(() => self.clients.claim()),
  );
});

// A new version waits until the person asks for it, so a form being filled is never reloaded.
self.addEventListener('message', (event) => {
  if (event.data === 'skip-waiting') self.skipWaiting();
});

self.addEventListener('fetch', (event) => {
  const { request } = event;
  if (request.method !== 'GET') return;
  if (request.url.startsWith(IBGE_URL)) event.respondWith(networkFirst(request));
  else if (request.url.startsWith(absolute('./'))) event.respondWith(cacheFirst(request));
});

/** The app's own files: one consistent set per version. */
async function cacheFirst(request) {
  const cache = await caches.open(APP_CACHE);
  const cached = await cache.match(request, {
    ignoreVary: true,
    ignoreSearch: request.mode === 'navigate',
  });
  return cached ?? fetch(request);
}

/** Municipality lists: fresh when online, the last copy of that UF otherwise. */
async function networkFirst(request) {
  const cache = await caches.open(IBGE_CACHE);
  const lastCopy = () => cache.match(request, { ignoreVary: true });
  try {
    const response = await fetch(request);
    if (!response.ok) return (await lastCopy()) ?? response;
    await cache.put(request, response.clone()).catch(() => {});
    return response;
  } catch (error) {
    const cached = await lastCopy();
    if (cached) return cached;
    throw error;
  }
}
