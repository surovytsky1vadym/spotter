// Offline app shell. Bump VERSION on every release so phones pick up new files.
// Exercise images (img/ex/*) are NOT precached: the fetch handler caches them lazily on first view.
// SHELL is generated from the file tree (see PROGRESS.md); dashboard files are never cached.
const VERSION = 'spotter-v38';
const SHELL = ['./', 'index.html', 'manifest.webmanifest', 'css/base.css', 'css/components.css', 'css/home.css', 'css/library.css', 'css/onboarding.css', 'css/profile.css', 'css/progress.css', 'css/system.css', 'css/tokens.css', 'css/workout.css', 'fonts2/fonts.css', 'fonts2/manrope-normal-cyrillic-ext.woff2', 'fonts2/manrope-normal-cyrillic.woff2', 'fonts2/manrope-normal-latin-ext.woff2', 'fonts2/manrope-normal-latin.woff2', 'fonts2/sofia-sans-extra-condensed-italic-cyrillic-ext.woff2', 'fonts2/sofia-sans-extra-condensed-italic-cyrillic.woff2', 'fonts2/sofia-sans-extra-condensed-italic-latin-ext.woff2', 'fonts2/sofia-sans-extra-condensed-italic-latin.woff2', 'fonts2/sofia-sans-extra-condensed-normal-cyrillic-ext.woff2', 'fonts2/sofia-sans-extra-condensed-normal-cyrillic.woff2', 'fonts2/sofia-sans-extra-condensed-normal-latin-ext.woff2', 'fonts2/sofia-sans-extra-condensed-normal-latin.woff2', 'js/app.js', 'js/core/backup.js', 'js/core/config.js', 'js/core/events.js', 'js/core/format.js', 'js/core/motion.js', 'js/core/router.js', 'js/core/session.js', 'js/core/state.js', 'js/core/theme.js', 'js/data/ex-images.js', 'js/data/exercises.js', 'js/data/exload.js', 'js/data/exmeta.js', 'js/data/labels.js', 'js/data/machines.js', 'js/data/photos.js', 'js/data/splits.js', 'js/domain/barbell.js', 'js/domain/calendar.js', 'js/domain/gym-audit.js', 'js/domain/history.js', 'js/domain/loads.js', 'js/domain/missed.js', 'js/domain/pain.js', 'js/domain/plan.js', 'js/domain/prescribe.js', 'js/domain/progression.js', 'js/domain/progress.js', 'js/domain/recovery.js', 'js/domain/suggest.js', 'js/domain/stress.js', 'js/domain/swapmemory.js', 'js/domain/volume.js', 'js/domain/warmup.js', 'js/ui/bodymap-paths.js', 'js/ui/bodymap.js', 'js/ui/charts.js', 'js/ui/components.js', 'js/ui/dom.js', 'js/ui/gym-picker.js', 'js/ui/loads-form.js', 'js/ui/safety.js', 'js/ui/icons.js', 'js/views/calendar.js', 'js/views/checkin.js', 'js/views/exercise-info.js', 'js/views/finish.js', 'js/views/history.js', 'js/views/home.js', 'js/views/library.js', 'js/views/missed.js', 'js/views/plan-edit.js', 'js/views/onboarding.js', 'js/views/preview.js', 'js/views/profile.js', 'js/views/progress.js', 'js/views/quiz.js', 'js/views/routine.js', 'js/views/settings.js', 'js/views/workout.js', 'img/photos/day-arms.jpg', 'img/photos/day-chest_back.jpg', 'img/photos/day-core.jpg', 'img/photos/day-full.jpg', 'img/photos/day-legs.jpg', 'img/photos/day-lower.jpg', 'img/photos/day-pull.jpg', 'img/photos/day-push.jpg', 'img/photos/day-shoulders.jpg', 'img/photos/day-upper.jpg', 'img/photos/empty-gym.jpg', 'img/photos/goal-cut.jpg', 'img/photos/goal-gain.jpg', 'img/photos/goal-maintain.jpg', 'img/photos/loc-both.jpg', 'img/photos/loc-gym.jpg', 'img/photos/loc-home.jpg', 'img/photos/onb-1.jpg', 'img/photos/onb-2.jpg', 'img/photos/onb-3.jpg', 'icons/icon.svg', 'icons/favicon.svg', 'icons/favicon-32.png', 'icons/icon-192.png', 'icons/apple-touch-icon.png'];

self.addEventListener('install', e => {
  e.waitUntil(caches.open(VERSION).then(c => c.addAll(SHELL.map(u => new Request(u, { cache: 'reload' })))).then(() => self.skipWaiting()));
});

self.addEventListener('activate', e => {
  e.waitUntil(caches.keys().then(keys => Promise.all(keys.filter(k => k !== VERSION && !k.startsWith('spotter-a4-') && !k.startsWith('spotter-test-')).map(k => caches.delete(k)))).then(() => self.clients.claim()));
});

self.addEventListener('fetch', e => {
  const url = new URL(e.request.url);
  if (e.request.method !== 'GET' || url.origin !== location.origin) return;
  if (/(dashboard\.html|dashboard\.js|metrics\.js|demo-events\.js)$/.test(url.pathname)) return;
  if (url.pathname.includes('/team/')) return; // password-locked dev hub: always fresh, never cached
  if (url.pathname.includes('/a4/') || url.pathname.includes('/test/')) return; // frozen A4 demo and tester version have their own service workers and caches
  // Stale-while-revalidate for same-origin files.
  e.respondWith(caches.open(VERSION).then(async cache => {
    const hit = await cache.match(e.request, { ignoreSearch: true });
    const net = fetch(e.request, { cache: 'no-cache' }).then(res => { if (res.ok) cache.put(e.request, res.clone()); return res; }).catch(() => hit);
    return hit || net;
  }));
});
