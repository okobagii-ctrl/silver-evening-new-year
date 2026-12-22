/* Мөнгөн үдэш — the site works without internet once opened: every file is kept on the device,
   so a slow or dropped connection never makes pages, music or the draw stall. */
const CACHE = 'mu26-v35';
const FILES = ['./', 'index.html', 'assets/base.css', 'assets/site.css', 'assets/fonts.css', 'assets/fx.js', 'assets/sound.js',
  'assets/plan.js', 'assets/vault.js', 'assets/backend.js', 'assets/app.js', 'assets/qrcode.js', 'assets/logo.png', 'assets/logo-silver.png', 'assets/card-front.webp', 'assets/card-back-bg.webp', 'assets/logo-graphite.webp', 'assets/script-logo.webp', 'assets/fonts/badscript-cyr.woff2', 'assets/title-2.webp', 'assets/silver.webp', 'assets/countdown.mp3', 'assets/draw.mp3', 'assets/mp4-muxer.js', 'manifest.webmanifest', 'assets/icon-192.png', 'assets/icon-512.png', 'assets/guests.enc.json', 'assets/admin.enc.json'];
self.addEventListener('install', e => {
  // 'reload' asks the server for fresh copies while installing, so a new version is never mixed with an old one
  e.waitUntil(caches.open(CACHE).then(c => c.addAll(FILES.map(u => new Request(u, { cache: 'reload' })))).then(() => self.skipWaiting()));
});
self.addEventListener('activate', e => {
  e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k !== CACHE).map(k => caches.delete(k)))).then(() => self.clients.claim()));
});
// Cache first: the device answers at once from its own copy. The network is only asked in the background,
// to pick up a new version for the next visit.
async function serve(e) {
  const c = await caches.open(CACHE);
  const hit = await c.match(e.request, { ignoreSearch: true });
  const net = fetch(e.request.url, { cache: 'no-cache', credentials: 'same-origin' })
    .then(r => { if (r.ok) c.put(e.request, r.clone()); return r; })
    .catch(() => null);
  if (hit) { e.waitUntil(net); return hit; }
  return (await net) || (await c.match('index.html'));
}
self.addEventListener('fetch', e => {
  if (e.request.method !== 'GET' || new URL(e.request.url).origin !== location.origin) return;
  e.respondWith(serve(e));
});
