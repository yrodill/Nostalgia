// Nostalgia 1.29 : le jeu fonctionne sans réseau une fois ouvert une fois.
// Stratégie : on sert la copie en cache tout de suite, et on la met à jour en
// arrière-plan quand le réseau répond (la nouvelle version sert au chargement suivant).
const CACHE = 'nostalgia-129-v1';
const FILES = ['./', './index.html', './manifest.webmanifest', './icon-192.png', './icon-512.png'];
// Le navigateur range les caches par site, pas par dossier : sur yrodill.github.io, Nostalgia les
// partage avec les autres jeux publiés à la même adresse (Gemling Towers). Au ménage, on ne supprime
// donc que nos propres anciens caches, jamais ceux d'un voisin.
const PREFIX = 'nostalgia-';

self.addEventListener('install', (e) => {
  e.waitUntil(caches.open(CACHE).then((c) => c.addAll(FILES).catch(() => undefined)));
  self.skipWaiting();
});

self.addEventListener('activate', (e) => {
  const stale = (k) => k.startsWith(PREFIX) && k !== CACHE;
  e.waitUntil(caches.keys().then((keys) => Promise.all(keys.filter(stale).map((k) => caches.delete(k)))));
  self.clients.claim();
});

self.addEventListener('fetch', (e) => {
  if (e.request.method !== 'GET' || new URL(e.request.url).origin !== location.origin) return;
  e.respondWith(
    caches.open(CACHE).then(async (cache) => {
      const hit = await cache.match(e.request, { ignoreSearch: true });
      const net = fetch(e.request)
        .then((res) => {
          if (res.ok) cache.put(e.request, res.clone());
          return res;
        })
        .catch(() => hit);
      return hit ?? net;
    }),
  );
});
