const CACHE_NAME = 'bettersiquijor-v2';

const PRECACHE_URLS = [
  '/',
  '/manifest.webmanifest',
  '/better-siquijor.svg',
  '/better-siquijor.png',
  '/locales/en/common.json',
  '/locales/ceb/common.json',
  '/data/emergency-hotlines.json',
  '/data/census.json',
  '/data/community.json',
  '/data/facilities.json',
  '/data/offices.json',
];

self.addEventListener('install', event => {
  event.waitUntil(
    caches
      .open(CACHE_NAME)
      .then(cache =>
        Promise.allSettled(
          PRECACHE_URLS.map(url =>
            cache.add(new Request(url, { cache: 'reload' }))
          )
        )
      )
      .then(() => self.skipWaiting())
  );
});

self.addEventListener('activate', event => {
  event.waitUntil(
    caches
      .keys()
      .then(keys =>
        Promise.all(
          keys.filter(key => key !== CACHE_NAME).map(key => caches.delete(key))
        )
      )
      .then(() => self.clients.claim())
  );
});

self.addEventListener('fetch', event => {
  const { request } = event;
  if (request.method !== 'GET') return;
  if (request.headers.has('range')) return;

  const url = new URL(request.url);
  if (url.origin !== self.location.origin) return;

  // Navigation requests: network-first with cached app shell fallback
  if (request.mode === 'navigate') {
    event.respondWith(
      fetch(request)
        .then(response => {
          if (response.ok) {
            const copy = response.clone();
            caches.open(CACHE_NAME).then(cache => cache.put(request, copy));
          }
          return response;
        })
        .catch(async () => {
          const cached = await caches.match(request);
          if (cached) return cached;
          const root = await caches.match('/');
          return (
            root ||
            new Response(
              'Offline — open BetterSiquijor once online to cache.',
              {
                status: 503,
                headers: { 'Content-Type': 'text/plain; charset=utf-8' },
              }
            )
          );
        })
    );
    return;
  }

  // Same-origin assets, locales, and data: stale-while-revalidate
  event.respondWith(
    caches.match(request).then(cached => {
      const networkFetch = fetch(request)
        .then(response => {
          if (response.ok) {
            const copy = response.clone();
            caches.open(CACHE_NAME).then(cache => cache.put(request, copy));
          }
          return response;
        })
        .catch(() => cached);

      return cached || networkFetch;
    })
  );
});
