/* Mode hors ligne : garde tous les fichiers du jeu en cache.
   VERSION suit le numéro de build : écrite par jeux-thea/tools/build.py, jamais à la main. */
const VERSION = 'potager-20261215-0013-0edfd5';
const FILES = [
  './', './index.html', './style.css', './content.js', './peint.js', './art.js', './gestes.js', './game.js', './thea-kit.js',
  './vendor/gsap.min.js', './vendor/Draggable.min.js', './vendor/MotionPathPlugin.min.js', './vendor/howler.core.min.js', './vendor/confetti.browser.js',
  './sounds/pop.wav', './sounds/ding.wav', './sounds/non.wav', './sounds/pelle.wav', './sounds/graine.wav', './sounds/terre.wav',
  './sounds/eau.wav', './sounds/glouglou.wav', './sounds/vent.wav', './sounds/pousse.wav', './sounds/arrache.wav', './sounds/panier.wav',
  './sounds/croque.wav', './sounds/couic.wav',
  './art/radis.webp', './art/carotte.webp', './art/tomate.webp', './art/fraise.webp', './art/salade.webp', './art/pelle.webp', './art/sachet.webp', './art/arrosoir.webp', './art/panier.webp', './art/nuage.webp', './art/limace.webp', './art/herbe.webp', './art/germe.webp', './art/fanes-radis.webp', './art/fanes-carotte.webp', './art/salade-jeune.webp', './art/tomate-jeune.webp', './art/tomate-fleurs.webp', './art/tomate-pied.webp', './art/fraise-pied.webp', './art/fraise-fleurs.webp', './art/tas.webp', './art/motte.webp', './art/tonneau.webp', './art/herisson-corps.webp', './art/herisson-tete.webp', './art/herisson-dort.webp', './art/herisson-croque.webp', './art/fond-l.webp', './art/fond-p.webp',
  './art/courgette.webp', './art/courgette-pied.webp', './art/courgette-fleur.webp', './art/patate.webp', './art/patate-fanes.webp', './art/cosse.webp', './art/cosse-ouverte.webp', './art/pois-plante.webp', './art/abeille.webp', './art/oiseau.webp', './art/oiseau-vol.webp', './art/epouvantail.webp', './art/chenille.webp', './art/coccinelle.webp', './art/papillon.webp', './art/nuage-pluie.webp', './art/feuille-chou.webp', './art/pois.webp',
  './icons/icon-192.png', './icons/icon-512.png', './icons/apple-touch-icon.png',
];

self.addEventListener('install', e => {
  e.waitUntil(caches.open(VERSION).then(c => c.addAll(FILES)).then(() => self.skipWaiting()));
});

self.addEventListener('activate', e => {
  // seulement les caches de CE jeu (« <jeu>-<build> ») : tous les jeux partagent l'origine thea.montaigu.org (14/12/2026)
  e.waitUntil(caches.keys()
    .then(keys => Promise.all(keys.filter(k => k !== VERSION && k.split('-')[0] === VERSION.split('-')[0]).map(k => caches.delete(k))))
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
