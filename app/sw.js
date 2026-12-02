const VERSION = 'v3';
const CACHE = 'lager-' + VERSION;
const FILES = [
  './',
  './icons/icon-180.png',
  './icons/icon-192.png',
  './icons/icon-512.png',
  './index.html',
  './js/code128.js',
  './js/counting.js',
  './js/data.js',
  './js/export.js',
  './js/main.js',
  './js/scanlogin.js',
  './js/store.js',
  './js/ui/count.js',
  './js/ui/drinks.js',
  './js/ui/home.js',
  './js/ui/label.js',
  './js/ui/login.js',
  './js/ui/summary.js',
  './js/ui/util.js',
  './manifest.webmanifest',
  './styles.css'
];

self.addEventListener('install', e => {
  e.waitUntil(caches.open(CACHE).then(c => c.addAll(FILES.map(u => new Request(u, { cache: 'reload' })))).then(() => self.skipWaiting()));
});

self.addEventListener('activate', e => {
  e.waitUntil(caches.keys()
    .then(keys => Promise.all(keys.filter(k => k.startsWith('lager-') && k !== CACHE).map(k => caches.delete(k))))
    .then(() => self.clients.claim()));
});

self.addEventListener('fetch', e => {
  const req = e.request;
  if (req.method !== 'GET' || new URL(req.url).origin !== location.origin) return;
  e.respondWith(
    caches.match(req, { ignoreSearch: true }).then(hit => hit || fetch(req).then(res => {
      if (res.ok) { const copy = res.clone(); caches.open(CACHE).then(c => c.put(req, copy)); }
      return res;
    }).catch(() => caches.match('./')))
  );
});
