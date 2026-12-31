// Service worker réservé à Android / Samsung. L'iPhone ne le charge jamais.
// Il reprend tel quel sw.js (notifications) et ajoute seulement l'ouverture hors connexion.
try { importScripts('./sw.js'); } catch (e) { console.warn('sw.js', e); }

const PAGE_CACHE = 'pompes-android-v1';

// Copie de secours dès l'installation (un échec ne bloque pas le service worker)
self.addEventListener('install', event => event.waitUntil(caches.open(PAGE_CACHE).then(cache => cache.add('./')).catch(() => {})));

// Réseau d'abord : en ligne, c'est toujours la dernière version. La copie ne sert que sans connexion.
self.addEventListener('fetch', event => {
  const request = event.request;
  if (request.mode !== 'navigate') return;
  const root = new URL('./', self.location).pathname, path = new URL(request.url).pathname;
  if (path !== root && path !== root + 'index.html') return;
  event.respondWith((async () => {
    const cache = await caches.open(PAGE_CACHE);
    try {
      const response = await fetch(request);
      if (response.ok) event.waitUntil(cache.put('./', response.clone()));
      return response;
    } catch (error) {
      const saved = await cache.match('./');
      if (saved) return saved;
      throw error;
    }
  })());
});
