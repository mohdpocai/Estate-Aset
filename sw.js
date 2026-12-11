/* Offline: keeps the app files on the phone so it opens with no signal.
   Data offline is handled by Firestore's own cache; photos by IndexedDB (js/photos.js). */
const CACHE = 'estate-aset-v2';
const FILES = ['./', 'index.html', 'qr.html', 'css/app.css', 'lib/qrcode.js', 'icon.svg', 'manifest.json',
  'js/app.js', 'js/config.js', 'js/db.js', 'js/fb.js', 'js/demo.js', 'js/types.js', 'js/util.js', 'js/photos.js',
  'js/store.js', 'js/views.js', 'js/inspect.js', 'js/pelan.js', 'js/lagi.js', 'js/qrprint.js', 'js/qr.js',
  'js/i18n.js', 'js/icons.js', 'js/brand.js', 'js/report.js'];
const FB = 'https://www.gstatic.com/firebasejs/';

self.addEventListener('install', e => e.waitUntil(caches.open(CACHE).then(c => c.addAll(FILES)).then(() => self.skipWaiting())));
self.addEventListener('activate', e => e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k !== CACHE).map(k => caches.delete(k)))).then(() => self.clients.claim())));

self.addEventListener('fetch', e => {
  const u = e.request.url;
  if (e.request.method !== 'GET') return;
  const mine = u.startsWith(self.registration.scope), lib = u.startsWith(FB);
  if (!mine && !lib) return;               // Firestore, Drive, Apps Script: always network
  // stale-while-revalidate: show the saved copy at once, fetch a fresh one for next time
  e.respondWith(caches.open(CACHE).then(async c => {
    const hit = await c.match(e.request, { ignoreSearch: mine });
    const net = fetch(e.request).then(r => { if (r.ok) c.put(mine ? e.request.url.split('?')[0] : e.request, r.clone()); return r; }).catch(() => hit);
    return hit || net;
  }));
});
