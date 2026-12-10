// Locket service worker: shows plant-ready and chat notifications, and opens the app (at that chat) when one is tapped.
// It caches nothing, so a new version of the app is always picked up straight away.
self.addEventListener('install', () => self.skipWaiting());
self.addEventListener('activate', (e) => e.waitUntil(self.clients.claim()));
self.addEventListener('fetch', () => {}); // lets the app be installed (PWABuilder, Android) without caching

self.addEventListener('push', (e) => {
  let msg = { title: 'Locket', body: 'Your plants are ready to harvest' };
  try { msg = { ...msg, ...e.data.json() }; } catch { /* plain text or empty */ }
  // one notification per chat (a newer message replaces the older one), and the chat to open when it's tapped
  e.waitUntil(self.registration.showNotification(msg.title, { body: msg.body, icon: 'icons/icon-192.png', badge: 'icons/icon-192.png', tag: msg.tag || 'plants-ready', renotify: !!msg.tag, data: { open: msg.open || '' } }));
});

self.addEventListener('notificationclick', (e) => {
  e.notification.close();
  e.waitUntil((async () => {
    const all = await self.clients.matchAll({ type: 'window', includeUncontrolled: true });
    const where = e.notification.data && e.notification.data.open;
    const open = all.find((c) => c.url.startsWith(self.registration.scope));
    if (open) { if (where) open.postMessage({ open: where }); return open.focus(); }
    return self.clients.openWindow(self.registration.scope + (where ? `?open=${encodeURIComponent(where)}` : ''));
  })());
});
