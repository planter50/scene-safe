// Network first, so updates arrive right away. The saved copy is used when offline.
const C = 'scene-safe-3', N = [1, 2, 3, 4, 5, 6, 7, 8];
const FILES = ['./', 'privacy.html', 'css/style.css', 'manifest.webmanifest', 'icons/icon.svg', 'icons/icon-192.png', ...['app', 'views', 'widgets', 'quizui', 'engine', 'data', 'store', 'gen', 'gen2', 'tools', 'sound', 'lab', 'glossary', 'rng', 'parse', 'topics', 'ui', 'native'].map(f => `js/${f}.js`), 'data/ref.txt', 'data/cards.txt', 'data/calls.txt', 'data/glossary.txt', ...N.map(n => `data/lessons/u${n}.txt`), ...[...N, 9].map(n => `data/questions/q${n}.txt`), 'fonts/overpass-latin-wght-normal.woff2', 'fonts/atkinson-hyperlegible-latin-400-normal.woff2', 'fonts/atkinson-hyperlegible-latin-700-normal.woff2', 'fonts/atkinson-hyperlegible-latin-400-italic.woff2'];
self.addEventListener('install', e => { self.skipWaiting(); e.waitUntil(caches.open(C).then(c => c.addAll(FILES.map(f => new Request(f, { cache: 'reload' }))))); });
self.addEventListener('activate', e => e.waitUntil(caches.keys().then(k => Promise.all(k.filter(x => x.startsWith('scene-safe') && x !== C).map(x => caches.delete(x)))).then(() => self.clients.claim())));
self.addEventListener('fetch', e => {
  if (e.request.method !== 'GET' || new URL(e.request.url).origin !== location.origin) return;
  e.respondWith(fetch(e.request, { cache: 'no-cache' }).then(r => { if (r.ok) { const x = r.clone(); caches.open(C).then(c => c.put(e.request, x)); } return r; }).catch(() => caches.match(e.request, { ignoreSearch: true }).then(r => r || (e.request.mode === 'navigate' ? caches.match('./') : Response.error()))));
});
