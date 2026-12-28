// chaque push affiche une notification, que l'application soit ouverte ou non
self.addEventListener('push', e => {
  const d = e.data?.json() || {};
  e.waitUntil(self.registration.showNotification(d.title || 'Pompes 2027', { body: d.body, tag: d.tag, data: { go: d.go } }));
});
self.addEventListener('notificationclick', e => {
  e.notification.close();
  const go = e.notification.data?.go || 'amis';
  e.waitUntil(clients.matchAll({ type: 'window', includeUncontrolled: true }).then(l => {
    if (l[0]) { l[0].postMessage({ go }); return l[0].focus(); }
    return clients.openWindow('./?n=' + encodeURIComponent(go));
  }));
});
