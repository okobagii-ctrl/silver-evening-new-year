/* Мөнгөн үдэш — keeps the site (and the entrance board) working without internet once opened. */
const CACHE = 'mu26-v13';
const FILES = ['./', 'index.html', 'assets/base.css', 'assets/site.css', 'assets/fonts.css', 'assets/fx.js', 'assets/sound.js',
  'assets/plan.js', 'assets/vault.js', 'assets/backend.js', 'assets/app.js', 'assets/qrcode.js', 'assets/logo.png', 'assets/title.webp', 'assets/silver.webp', 'assets/guests.enc.json', 'assets/admin.enc.json'];
self.addEventListener('install', e => { e.waitUntil(caches.open(CACHE).then(c => c.addAll(FILES)).then(() => self.skipWaiting())); });
self.addEventListener('activate', e => {
  e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k !== CACHE).map(k => caches.delete(k)))).then(() => self.clients.claim()));
});
// Network first so updates show at once; the cache answers only when offline.
self.addEventListener('fetch', e => {
  if (e.request.method !== 'GET' || new URL(e.request.url).origin !== location.origin) return;
  e.respondWith(fetch(e.request).then(r => { const copy = r.clone(); caches.open(CACHE).then(c => c.put(e.request, copy)); return r; })
    .catch(() => caches.match(e.request, { ignoreSearch: true }).then(r => r || caches.match('index.html'))));
});
