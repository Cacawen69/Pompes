// notifications push
self.addEventListener('install', () => self.skipWaiting());
self.addEventListener('activate', e => e.waitUntil(clients.claim()));
self.addEventListener('push', e => {
  let d = {};
  try { d = e.data?.json() || {}; } catch {}   // un envoi illisible affiche quand même une notification
  // même tag : la nouvelle remplace l'ancienne, mais le téléphone prévient à nouveau
  // Appli à l'écran : la bulle intégrée suffit. Exception Apple : iOS retire l'autorisation si un push n'affiche rien.
  const apple = /iPhone|iPad|iPod/.test(navigator.userAgent) || (/Macintosh/.test(navigator.userAgent) && !/Chrome|Firefox/.test(navigator.userAgent));
  e.waitUntil((async () => {
    if (!apple) {
      const l = await clients.matchAll({ type: 'window', includeUncontrolled: true });
      if (l.some(c => c.url.startsWith(self.registration.scope) && c.visibilityState === 'visible')) return;
    }
    return self.registration.showNotification(d.title || 'Pompes 2027', { body: d.body, tag: d.tag, renotify: !!d.tag, data: { go: d.go } });
  })());
});
self.addEventListener('notificationclick', e => {
  e.notification.close();
  const go = e.notification.data?.go || 'amis';
  e.waitUntil((async () => {
    // on note la destination au cas où iOS relance l'appli sur sa page d'accueil
    try { await (await caches.open('pompes-go')).put('./go', new Response(JSON.stringify({ go, t: Date.now() }))); } catch {}
    // seulement les fenêtres de cette appli (pas un autre site hébergé à la même adresse)
    const l = (await clients.matchAll({ type: 'window', includeUncontrolled: true })).filter(c => c.url.startsWith(self.registration.scope));
    const w = l.find(c => c.focused) || l.find(c => c.visibilityState === 'visible') || l[0];
    if (w) {
      w.postMessage({ go });
      try { return await w.focus(); } catch {}   // fenêtre fantôme : on en ouvre une nouvelle
    }
    return clients.openWindow('./?n=' + encodeURIComponent(go));
  })());
});
