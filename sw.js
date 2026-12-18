// Hebrew Calendar service worker: keeps the calendar available offline.
// After changing any file, change VERSION so that installed copies update.
const VERSION = 35;
const CACHE = 'hc-' + VERSION;
const FILES = ['./', 'index.html', 'help.html', 'about.html', 'shell.js', 'fonts/TaameyD.ttf', 'cal.css', 'cal.js', 'app.js', 'manifest.webmanifest',
  'fonts/FrankRuhlLibre.ttf', 'fonts/STIXTwoText.ttf', 'fonts/STIXTwoText-Italic.ttf', 'fonts/LICENSES.txt',
  'icons/apple-touch-icon.png', 'icons/icon-192.png', 'icons/icon-512.png', 'icons/icon-maskable-512.png', 'icons/logo.png'];

self.addEventListener('install', e => {
  e.waitUntil(caches.open(CACHE).then(c => c.addAll(FILES.map(f => new Request(f, {cache: 'reload'})))).then(() => self.skipWaiting()));
});
self.addEventListener('activate', e => {
  e.waitUntil(caches.keys()
    .then(keys => Promise.all(keys.filter(k => k.startsWith('hc-') && k !== CACHE).map(k => caches.delete(k))))
    .then(() => self.clients.claim()));
});
self.addEventListener('fetch', e => {
  const req = e.request;
  if (req.method !== 'GET' || new URL(req.url).origin !== location.origin) return;
  e.respondWith(caches.open(CACHE).then(c => c.match(req, {ignoreSearch: true}).then(hit => hit || fetch(req).then(res => {
    if (res.ok) c.put(req, res.clone());
    return res;
  }))));
});
