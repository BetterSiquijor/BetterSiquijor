// The production build replaces both placeholders in scripts/spa-pages.mjs.
const CACHE_NAME = 'bettersiquijor-__VERSION__';
const PRECACHE_URLS = '__ASSETS__';

self.addEventListener('install', event => {
  // A partial install must never replace the last usable offline copy.
  event.waitUntil(
    caches
      .open(CACHE_NAME)
      .then(cache =>
        cache.addAll(
          PRECACHE_URLS.map(url => new Request(url, { cache: 'reload' }))
        )
      )
  );
});

self.addEventListener('activate', event => {
  event.waitUntil(
    (async () => {
      const keys = await caches.keys();
      await Promise.all(
        keys
          .filter(
            key => key.startsWith('bettersiquijor-') && key !== CACHE_NAME
          )
          .map(key => caches.delete(key))
      );
      await self.clients.claim();
    })()
  );
});

self.addEventListener('fetch', event => {
  const { request } = event;
  const url = new URL(request.url);
  if (
    request.method !== 'GET' ||
    request.headers.has('range') ||
    url.origin !== self.location.origin
  )
    return;

  if (request.mode === 'navigate') {
    // Reuse the installed shell for deep links, without storing search terms.
    event.respondWith(
      fetch(request).catch(async () => {
        const cache = await caches.open(CACHE_NAME);
        return (
          (await cache.match(request)) ||
          (!url.pathname.includes('.') && (await cache.match('/'))) ||
          new Response('Offline · Walay koneksyon', { status: 503 })
        );
      })
    );
    return;
  }

  const immutable = url.pathname.startsWith('/assets/');
  event.respondWith(
    (async () => {
      const cache = await caches.open(CACHE_NAME);
      // Static same-origin files can have Vary: Origin. Module requests
      // and the install fetch can send different Origin headers.
      const cached = await cache.match(request, {
        ignoreVary: immutable || url.pathname.startsWith('/locales/'),
      });
      if (immutable && cached) return cached;
      try {
        const response = await fetch(request);
        if (
          response.ok &&
          (immutable ||
            cached ||
            url.pathname.startsWith('/data/') ||
            url.pathname.startsWith('/siquijor-beach-'))
        ) {
          await cache.put(request, response.clone()).catch(() => {});
        }
        return response;
      } catch {
        if (!cached && url.pathname === '/siquijor-beach-1800.webp') {
          return (
            (await cache.match('/siquijor-beach-900.webp')) || Response.error()
          );
        }
        return cached || Response.error();
      }
    })()
  );
});
