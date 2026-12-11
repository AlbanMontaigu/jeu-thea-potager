/* Mode hors ligne : garde tous les fichiers du jeu en cache.
   VERSION suit le numéro de build : écrite par jeux-thea/tools/build.py, jamais à la main. */
const VERSION = 'potager-20261211-0317-a3c25b';
const FILES = [
  './', './index.html', './style.css', './content.js', './art.js', './gestes.js', './game.js', './thea-kit.js',
  './vendor/gsap.min.js', './vendor/Draggable.min.js', './vendor/MotionPathPlugin.min.js', './vendor/howler.core.min.js', './vendor/confetti.browser.js',
  './sounds/pop.wav', './sounds/ding.wav', './sounds/non.wav', './sounds/pelle.wav', './sounds/graine.wav', './sounds/terre.wav',
  './sounds/eau.wav', './sounds/robinet.wav', './sounds/vent.wav', './sounds/pousse.wav', './sounds/arrache.wav', './sounds/panier.wav',
  './sounds/croque.wav', './sounds/couic.wav',
  './manifest.json', './icons/icon-192.png', './icons/icon-512.png', './icons/apple-touch-icon.png',
];

self.addEventListener('install', e => {
  e.waitUntil(caches.open(VERSION).then(c => c.addAll(FILES)).then(() => self.skipWaiting()));
});

self.addEventListener('activate', e => {
  e.waitUntil(caches.keys()
    .then(keys => Promise.all(keys.filter(k => k !== VERSION).map(k => caches.delete(k))))
    .then(() => self.clients.claim()));
});

// D'abord le réseau (dernière version), sinon le cache (hors ligne). Seulement nos propres fichiers.
self.addEventListener('fetch', e => {
  if (e.request.method !== 'GET' || new URL(e.request.url).origin !== self.location.origin) return;
  e.respondWith(
    fetch(e.request)
      .then(res => { const copy = res.clone(); caches.open(VERSION).then(c => c.put(e.request, copy)); return res; })
      .catch(() => caches.match(e.request, { ignoreSearch: true }))
  );
});
