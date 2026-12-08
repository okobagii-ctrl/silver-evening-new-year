/* Мөнгөн үдэш — keeps the board, attendance and draw pages working without internet once opened. */
const CACHE = 'mu26-v1';
const FILES = ['./', 'index.html', 'invite.html', 'board.html', 'attendance.html', 'draw.html',
  'assets/base.css', 'assets/fonts.css', 'assets/fx.js', 'assets/plan.js', 'assets/store.js', 'assets/qrcode.js', 'assets/logo.png'];
self.addEventListener('install', e => {
  e.waitUntil(caches.open(CACHE).then(c => c.addAll(FILES)).then(() => self.skipWaiting()));
});
self.addEventListener('activate', e => {
  e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k !== CACHE).map(k => caches.delete(k)))).then(() => self.clients.claim()));
});
// Network first (so updates show), cache as fallback when offline.
self.addEventListener('fetch', e => {
  if (e.request.method !== 'GET' || new URL(e.request.url).origin !== location.origin) return;
  e.respondWith(fetch(e.request).then(r => {
    const copy = r.clone(); caches.open(CACHE).then(c => c.put(e.request, copy)); return r;
  }).catch(() => caches.match(e.request, { ignoreSearch: true }).then(r => r || caches.match('board.html'))));
});
