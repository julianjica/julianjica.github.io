// Offline support: each version is one complete set of files, fetched fresh at install and
// served from cache until the next version replaces it. Files are never updated one by one,
// so the app can't end up running a mix of old and new modules.
const CACHE = 'keyed-v19';
const FILES = [
  './', 'index.html', 'manifest.webmanifest', 'css/app.css', 'lib/vexflow.js',
  'fonts/atkinson-400.woff2', 'fonts/atkinson-700.woff2', 'icons/icon.svg', 'icons/icon-192.png', 'icons/icon-512.png',
  'js/app.js', 'js/audio.js', 'js/course.js', 'js/curriculum.js', 'js/exercise.js', 'js/fingering.js', 'js/musicxml.js', 'js/generators.js', 'js/input.js',
  'js/keyboard.js', 'js/notation.js', 'js/pieces.js', 'js/planner.js', 'js/player.js', 'js/session.js', 'js/srs.js',
  'js/store.js', 'js/figkit.js', 'js/figures.js', 'js/lesson-figs.js', 'js/figs/levels-1-4.js', 'js/figs/levels-5-7.js', 'js/figs/levels-8-10.js', 'js/tempo-help.js', 'js/timing-check.js', 'js/theory.js', 'js/ui.js', 'js/views/drills.js', 'js/views/play.js', 'js/views/screens.js',
];

self.addEventListener('install', (e) => {
  e.waitUntil(caches.open(CACHE).then((c) => c.addAll(FILES.map((f) => new Request(f, { cache: 'reload' })))).then(() => self.skipWaiting()));
});
self.addEventListener('activate', (e) => {
  e.waitUntil(caches.keys().then((ks) => Promise.all(ks.filter((k) => k !== CACHE).map((k) => caches.delete(k)))).then(() => self.clients.claim()));
});
self.addEventListener('fetch', (e) => {
  if (e.request.method !== 'GET' || new URL(e.request.url).origin !== location.origin) return;
  e.respondWith(caches.open(CACHE).then(async (c) => {
    const hit = await c.match(e.request, { ignoreSearch: true });
    return hit || fetch(e.request);
  }));
});
