const cacheName = 'atmosphere-shell-v2';
const files = ['./', './index.html', './shell.js', './runtime.html', './app.webmanifest', './icon.png'];
self.addEventListener('install', event => {
  event.waitUntil(caches.open(cacheName).then(cache => cache.addAll(files)));
});
self.addEventListener('fetch', event => {
  if (event.request.method === 'GET' && files.some(file => new URL(file, self.registration.scope).href === event.request.url)) {
    event.respondWith(caches.open(cacheName).then(async cache => (await cache.match(event.request)) ?? fetch(event.request)));
  }
});
