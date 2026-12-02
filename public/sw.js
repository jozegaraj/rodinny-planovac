// Service worker Rodinného plánovača: zobrazuje upozornenia. Nič neukladá do cache.
self.addEventListener('install', () => self.skipWaiting());
self.addEventListener('activate', (e) => e.waitUntil(self.clients.claim()));

self.addEventListener('push', (e) => {
  let d = {};
  try { const j = e.data ? e.data.json() : {}; d = j.data || j.notification || j; } catch { d = { body: e.data && e.data.text() }; }
  const title = d.title || 'Rodinný plánovač';
  e.waitUntil(self.registration.showNotification(title, {
    body: d.body || '',
    icon: 'icon-192.png',
    tag: d.tag || undefined,
    renotify: Boolean(d.tag),
    data: { url: d.url || './' },
  }));
});

self.addEventListener('notificationclick', (e) => {
  e.notification.close();
  const url = new URL(e.notification.data?.url || './', self.registration.scope);
  const den = url.searchParams.get('den');
  e.waitUntil((async () => {
    const all = await self.clients.matchAll({ type: 'window', includeUncontrolled: true });
    const open = all.find((c) => c.url.startsWith(self.registration.scope));
    if (open) {
      // aplikácia je otvorená: povieme jej, ktorý deň ukázať
      if (den) open.postMessage({ type: 'otvor-den', den });
      return open.focus();
    }
    return self.clients.openWindow(url.href);
  })());
});
