/* Мөнгөн үдэш — keeps the site (and the entrance board) working without internet once opened. */
const CACHE = 'mu26-v26';
const FILES = ['./', 'index.html', 'assets/base.css', 'assets/site.css', 'assets/fonts.css', 'assets/fx.js', 'assets/sound.js',
  'assets/plan.js', 'assets/vault.js', 'assets/backend.js', 'assets/app.js', 'assets/qrcode.js', 'assets/logo.png', 'assets/logo-silver.png', 'assets/card-front.webp', 'assets/card-back-bg.webp', 'assets/logo-graphite.webp', 'assets/script-logo.webp', 'assets/fonts/badscript-cyr.woff2', 'assets/title-2.webp', 'assets/silver.webp', 'assets/countdown.mp3', 'manifest.webmanifest', 'assets/icon-192.png', 'assets/icon-512.png', 'assets/guests.enc.json', 'assets/admin.enc.json'];
self.addEventListener('install', e => { e.waitUntil(caches.open(CACHE).then(c => c.addAll(FILES)).then(() => self.skipWaiting())); });
self.addEventListener('activate', e => {
  e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k !== CACHE).map(k => caches.delete(k)))).then(() => self.clients.claim()));
});
// Network first so updates show at once; the cache answers only when offline.
self.addEventListener('fetch', e => {
  if (e.request.method !== 'GET' || new URL(e.request.url).origin !== location.origin) return;
  // cache:'no-cache' asks GitHub every time whether a file changed, so a new version is never hidden by the browser's own copy.
  e.respondWith(fetch(e.request.url, { cache: 'no-cache', credentials: 'same-origin' }).then(r => { const copy = r.clone(); caches.open(CACHE).then(c => c.put(e.request, copy)); return r; })
    .catch(() => caches.match(e.request, { ignoreSearch: true }).then(r => r || caches.match('index.html'))));
});
