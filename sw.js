// Yeni sürüm yayınlarken VERSION'ı artır.
const VERSION = 'ajanda-3';
const FILES = ['./', 'index.html', 'app.css', 'theme.js', 'app.js', 'ui.js', 'forms.js', 'views.js', 'life.js', 'store.js', 'lib.js', 'timer.js', 'quotes.js', 'foods.js', 'fonts/fonts.css', 'fonts/barlow-400-latin-ext.woff2', 'fonts/barlow-400-latin.woff2', 'fonts/barlow-500-latin-ext.woff2', 'fonts/barlow-500-latin.woff2', 'fonts/barlow-600-latin-ext.woff2', 'fonts/barlow-600-latin.woff2', 'fonts/barlowcondensed-500-latin-ext.woff2', 'fonts/barlowcondensed-500-latin.woff2', 'fonts/barlowcondensed-600-latin-ext.woff2', 'fonts/barlowcondensed-600-latin.woff2', 'manifest.webmanifest', 'icons/icon.svg', 'icons/192.png', 'icons/512.png', 'icons/apple.png'];
self.addEventListener('install', e => e.waitUntil(caches.open(VERSION).then(c => c.addAll(FILES.map(f => new Request(f, { cache: 'reload' }))))));
self.addEventListener('activate', e => e.waitUntil(caches.keys().then(k => Promise.all(k.filter(x => x.startsWith('ajanda-') && x !== VERSION).map(x => caches.delete(x)))).then(() => clients.claim())));
self.addEventListener('message', e => { if (e.data === 'skip') self.skipWaiting(); });
self.addEventListener('fetch', e => {
  const u = new URL(e.request.url);
  if (e.request.method !== 'GET' || u.origin !== location.origin || !u.href.startsWith(registration.scope)) return;
  e.respondWith(caches.open(VERSION).then(c => c.match(e.request, { ignoreSearch: true })).then(r => r || fetch(e.request)));
});
