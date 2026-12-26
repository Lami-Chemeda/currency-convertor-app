// Lets the installed app open without a connection. Exchange rates are never
// cached here, so the app can tell when it is offline and say so.
const CACHE = 'currency-converter-v1';

// Built files have a content hash in their name, so a cached copy never goes stale.
function isBuiltAsset(url) {
  return (
    url.origin === self.location.origin &&
    !url.search &&
    (url.pathname.startsWith('/_expo/static/') || url.pathname.startsWith('/assets/'))
  );
}

// The site answers unknown paths with index.html, which must not be stored as an asset.
function isCacheable(response) {
  return response.ok && !(response.headers.get('content-type') || '').includes('text/html');
}

async function cacheAsset(cache, url) {
  if (await cache.match(url)) return;
  const response = await fetch(url);
  if (isCacheable(response)) await cache.put(url, response);
}

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches
      .open(CACHE)
      .then((cache) => cache.add('/'))
      .then(() => self.skipWaiting())
  );
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches
      .keys()
      .then((keys) => Promise.all(keys.filter((key) => key !== CACHE).map((key) => caches.delete(key))))
      .then(() => self.clients.claim())
  );
});

self.addEventListener('message', (event) => {
  if (!event.data || event.data.type !== 'CACHE_ASSETS') return;
  const urls = event.data.urls.filter((url) => isBuiltAsset(new URL(url)));
  event.waitUntil(
    caches.open(CACHE).then(async (cache) => {
      await Promise.allSettled(urls.map((url) => cacheAsset(cache, url)));
      // Drop scripts left over from earlier versions of the app.
      const scripts = urls.filter((url) => url.endsWith('.js'));
      if (!scripts.length) return;
      const cached = await cache.keys();
      await Promise.all(
        cached
          .filter(({ url }) => url.endsWith('.js') && !scripts.includes(url))
          .map((request) => cache.delete(request))
      );
    })
  );
});

self.addEventListener('fetch', (event) => {
  const { request } = event;
  if (request.method !== 'GET') return;
  const url = new URL(request.url);

  // Pages: always try the network first so new versions show up straight away.
  if (request.mode === 'navigate' && url.origin === self.location.origin) {
    event.respondWith(
      fetch(request)
        .then((response) => {
          if (response.ok && url.pathname === '/') {
            const copy = response.clone();
            event.waitUntil(caches.open(CACHE).then((cache) => cache.put('/', copy)));
          }
          return response;
        })
        .catch(async () => (await caches.match('/')) || Response.error())
    );
    return;
  }

  if (isBuiltAsset(url)) {
    event.respondWith(
      caches.match(request).then(
        (cached) =>
          cached ||
          fetch(request).then((response) => {
            if (isCacheable(response)) {
              const copy = response.clone();
              event.waitUntil(caches.open(CACHE).then((cache) => cache.put(request, copy)));
            }
            return response;
          })
      )
    );
  }
});
