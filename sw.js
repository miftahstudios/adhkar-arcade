/* Adhkar Arcade — service worker.
   Caches the app shell with relative URLs so the app works from any subpath
   (e.g. https://user.github.io/repo/). Scope is the worker's own directory. */
'use strict';

// All Miftah games share one address, so only ever touch caches that start with PREFIX.
var PREFIX = 'adhkar-arcade-';
var CACHE = PREFIX + 'v34';
var SHELL = [
  './',
  'index.html',
  'styles.css',
  'app.js',
  'js/onboarding.js',
  'js/buddy-art.js',
  'js/companion.js',
  'js/arcade-art.js',
  'js/arcade-fx.js',
  'js/games/sprout.js',
  'js/games/flip.js',
  'js/games/firefly.js',
  'js/games/vine.js',
  'js/games/bloom.js',
  'js/games/brick-levels.js',
  'js/games/brick.js',
  'js/games/blockdrop.js',
  'content/data.js',
  'manifest.webmanifest',
  'icons/icon-192.png',
  'icons/icon-512.png',
  'icons/icon-maskable-512.png',
  'icons/apple-touch-icon.png',
  'arcade-header.jpg',
  'char-sprout.png',
  'char-flip.png',
  'buddy.png',
  'hat.png',
  'audio/ya-hayyu-ya-qayyum.mp3',
  'audio/ayat-al-kursi.mp3',
  'audio/hasbiyallah.mp3',
  'audio/muawwidhat-ikhlas.mp3',
  'audio/muawwidhat-falaq.mp3',
  'audio/muawwidhat-nas.mp3',
  'audio/la-ilaha-wahdahu.mp3',
  'audio/ushhiduk.mp3',
  'audio/alim-al-ghayb.mp3',
  'audio/sayyid-istighfar.mp3',
  'audio/bismillahil-ladhi.mp3'
];

self.addEventListener('install', function (event) {
  event.waitUntil(
    caches.open(CACHE).then(function (cache) {
      // addAll is all-or-nothing per batch; add individually so one missing
      // file (e.g. content/data.js not yet written) can't fail the install.
      return Promise.all(SHELL.map(function (url) {
        return cache.add(url).catch(function () { /* tolerate missing */ });
      }));
    }).then(function () { return self.skipWaiting(); })
  );
});

self.addEventListener('activate', function (event) {
  event.waitUntil(
    caches.keys().then(function (keys) {
      return Promise.all(keys.map(function (k) {
        if (k.indexOf(PREFIX) === 0 && k !== CACHE) return caches.delete(k);
        return null;
      }));
    }).then(function () { return self.clients.claim(); })
  );
});

self.addEventListener('fetch', function (event) {
  var req = event.request;
  if (req.method !== 'GET') return;
  var url = new URL(req.url);
  // cache-first for same-origin requests only (fonts stay network)
  if (url.origin !== self.location.origin) return;
  event.respondWith(
    caches.open(CACHE).then(function (cache) {
      return cache.match(req, { ignoreSearch: false });
    }).then(function (hit) {
      if (hit) return hit;
      return fetch(req).then(function (res) {
        // opportunistically cache successful same-origin GETs
        if (res && res.ok) {
          var copy = res.clone();
          caches.open(CACHE).then(function (cache) { cache.put(req, copy); }).catch(function () {});
        }
        return res;
      }).catch(function () {
        // offline + not cached: fall back to the shell for navigations
        if (req.mode === 'navigate') return caches.open(CACHE).then(function (cache) { return cache.match('index.html'); });
        return new Response('', { status: 504, statusText: 'offline' });
      });
    })
  );
});
