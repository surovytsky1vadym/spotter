// Offline app shell. Bump VERSION on every release so phones pick up new files.
const VERSION = 'spotter-v2';
const SHELL = [
  './', 'index.html', 'styles.css', 'manifest.webmanifest', 'fonts/fonts.css',
  'fonts/onest-cyrillic.woff2', 'fonts/onest-cyrillic-ext.woff2', 'fonts/onest-latin.woff2', 'fonts/onest-latin-ext.woff2',
  'fonts/unbounded-cyrillic.woff2', 'fonts/unbounded-cyrillic-ext.woff2', 'fonts/unbounded-latin.woff2', 'fonts/unbounded-latin-ext.woff2',
  'js/app.js', 'js/ui.js', 'js/state.js', 'js/events.js', 'js/config.js', 'js/splits.js', 'js/plan.js', 'js/labels.js', 'js/exercises.js',
  'icons/icon.svg', 'icons/icon-192.png', 'icons/apple-touch-icon.png',
];

self.addEventListener('install', e => {
  e.waitUntil(caches.open(VERSION).then(c => c.addAll(SHELL)).then(() => self.skipWaiting()));
});

self.addEventListener('activate', e => {
  e.waitUntil(caches.keys().then(keys => Promise.all(keys.filter(k => k !== VERSION).map(k => caches.delete(k)))).then(() => self.clients.claim()));
});

self.addEventListener('fetch', e => {
  const url = new URL(e.request.url);
  if (e.request.method !== 'GET' || url.origin !== location.origin) return;
  if (/(dashboard\.html|dashboard\.js|metrics\.js|demo-events\.js)$/.test(url.pathname)) return;
  // Stale-while-revalidate for same-origin files.
  e.respondWith(caches.open(VERSION).then(async cache => {
    const hit = await cache.match(e.request, { ignoreSearch: true });
    const net = fetch(e.request).then(res => { if (res.ok) cache.put(e.request, res.clone()); return res; }).catch(() => hit);
    return hit || net;
  }));
});
