const CACHE_NAME = 'italiano-practice-v12';
const FILES_TO_CACHE = [
  './index.html',
  './styles.css',
  './app.js',
  './data.js',
  './manifest.json'
];

self.addEventListener('install', event => {
  event.waitUntil(caches.open(CACHE_NAME).then(cache =>
    cache.addAll(FILES_TO_CACHE.map(path => new Request(path, { cache: 'reload' })))
  ));
});

self.addEventListener('activate', event => {
  event.waitUntil(caches.keys().then(keys => Promise.all(keys
    .filter(key => key.startsWith('italiano-practice-') && key !== CACHE_NAME)
    .map(key => caches.delete(key))
  )).then(() => self.clients.claim()));
});

self.addEventListener('fetch', event => {
  if (event.request.method !== 'GET' || new URL(event.request.url).origin !== self.location.origin) return;
  event.respondWith(caches.open(CACHE_NAME).then(cache => {
    if (event.request.mode === 'navigate') {
      return fetch(event.request).catch(() => cache.match('./index.html'));
    }
    return cache.match(event.request).then(response => response || fetch(event.request));
  }));
});
