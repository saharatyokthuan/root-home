const CACHE_NAME = 'timeplan-v2';
const ASSETS = [
  './index.html',
  './css/style.css',
  './js/app.js',
  './manifest.json'
];

self.addEventListener('install', event => {
  event.waitUntil(
    caches.open(CACHE_NAME)
      .then(cache => cache.addAll(ASSETS))
      .then(() => self.skipWaiting())
  );
});

self.addEventListener('activate', event => {
  event.waitUntil(
    caches.keys()
      .then(keys => Promise.all(
        keys.filter(key => key !== CACHE_NAME)
          .map(key => caches.delete(key))
      ))
      .then(() => self.clients.claim())
  );
});

self.addEventListener('fetch', event => {
  const req = event.request;
  // network-first so a deploy reaches an already-installed PWA; cache is the offline fallback
  if (req.method !== 'GET' || new URL(req.url).origin !== self.location.origin) return;

  event.respondWith(
    fetch(req)
      .then(response => {
        if (response.ok) {
          const copy = response.clone();
          event.waitUntil(caches.open(CACHE_NAME).then(cache => cache.put(req, copy)));
        }
        return response;
      })
      .catch(() => caches.match(req).then(response => {
        if (response) return response;
        // navigation requests offline → fallback to app shell (index.html)
        if (req.mode === 'navigate') return caches.match('./index.html');
        // asset requests offline → fail gracefully, do not return HTML
        return new Response('', { status: 404, statusText: 'Not Found' });
      }))
  );
});