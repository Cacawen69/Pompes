// chaque push affiche une notification, que l'application soit ouverte ou non
self.addEventListener('install', () => self.skipWaiting());
self.addEventListener('activate', e => e.waitUntil(clients.claim()));
self.addEventListener('push', e => {
  const d = e.data?.json() || {};
  e.waitUntil(self.registration.showNotification(d.title || 'Pompes 2027', { body: d.body, tag: d.tag, data: { go: d.go } }));
});
self.addEventListener('notificationclick', e => {
  e.notification.close();
  const go = e.notification.data?.go || 'amis';
  e.waitUntil((async () => {
    // on note la destination au cas où iOS relance l'appli sur sa page d'accueil
    try { await (await caches.open('pompes-go')).put('./go', new Response(JSON.stringify({ go, t: Date.now() }))); } catch {}
    const l = await clients.matchAll({ type: 'window', includeUncontrolled: true });
    if (l[0]) { l[0].postMessage({ go }); return l[0].focus(); }
    return clients.openWindow('./?n=' + encodeURIComponent(go));
  })());
});
