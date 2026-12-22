/**
 * Service Worker - Stock Opname Gudang (Network-First + Auto Update)
 * Selalu mengambil versi terbaru dari GitHub Pages saat online,
 * dan menyediakan cache offline sebagai cadangan.
 */
const CACHE_NAME = 'stock-opname-cache-v1';
const APP_SHELL = [
  './',
  './index.html',
  './manifest.json',
  './version.json',
  './css/styles.css',
  './js/config.js',
  './js/api.js',
  './js/app.js',
  './icons/icon-192.png',
  './icons/icon-512.png'
];

self.addEventListener('install', function (event) {
  self.skipWaiting();
  event.waitUntil(
    caches.open(CACHE_NAME).then(function (cache) {
      return cache.addAll(APP_SHELL).catch(function () {
        // Abaikan jika ada aset opsional gagal saat install
      });
    })
  );
});

self.addEventListener('activate', function (event) {
  event.waitUntil(
    caches.keys().then(function (keys) {
      return Promise.all(
        keys.map(function (key) {
          if (key !== CACHE_NAME) {
            return caches.delete(key);
          }
        })
      );
    }).then(function () {
      return self.clients.claim();
    })
  );
});

self.addEventListener('fetch', function (event) {
  const req = event.request;
  if (req.method !== 'GET') return;

  const url = new URL(req.url);

  // Jangan pernah cache request ke Google Apps Script / domain eksternal
  if (url.origin !== self.location.origin) {
    return;
  }

  // Untuk cek versi, selalu bypass cache
  if (url.pathname.endsWith('version.json') || req.cache === 'no-store') {
    event.respondWith(fetch(req));
    return;
  }

  // Strategi Network-First: selalu ambil versi terbaru dari server jika online
  event.respondWith(
    fetch(req, { cache: 'no-cache' })
      .then(function (networkRes) {
        if (networkRes && networkRes.status === 200) {
          const clone = networkRes.clone();
          caches.open(CACHE_NAME).then(function (cache) {
            cache.put(req, clone);
          });
        }
        return networkRes;
      })
      .catch(function () {
        return caches.match(req);
      })
  );
});
