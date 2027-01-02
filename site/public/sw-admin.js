// NUTYBLISS Admin app: shows order alerts and keeps the app installable. It owns /admin only;
// the shop has its own worker (sw.js). Admin pages and data are never cached.
self.addEventListener('install', () => self.skipWaiting());
self.addEventListener('activate', e => e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k.startsWith('nb-admin')).map(k => caches.delete(k)))).then(() => self.clients.claim())));
self.addEventListener('fetch', e => {
  if (e.request.mode === 'navigate') e.respondWith(fetch(e.request).catch(() => new Response('<meta name="viewport" content="width=device-width"><body style="font:17px system-ui;padding:40px 24px"><h1>No internet</h1><p>Connect to the internet, then open the admin again.</p>', { headers: { 'Content-Type': 'text/html' } })));
});
self.addEventListener('push', e => {
  let m = {}; try { m = e.data.json(); } catch (_) {}
  e.waitUntil(Promise.all([
    self.registration.showNotification(m.title || 'New order', { body: m.body || 'Open the admin to see it.', tag: m.tag || 'order', renotify: true, requireInteraction: true, vibrate: [200, 90, 200, 90, 320], icon: '/images/icon-admin-192.png', badge: '/images/badge.png', data: { url: m.url || '/admin.html' } }),
    self.clients.matchAll({ type: 'window' }).then(cs => cs.forEach(c => c.postMessage({ type: 'order' }))) // an open admin refreshes itself
  ]));
});
self.addEventListener('notificationclick', e => {
  e.notification.close(); const url = e.notification.data.url;
  e.waitUntil(self.clients.matchAll({ type: 'window' }).then(async cs => { const c = cs.find(x => new URL(x.url).pathname === '/admin.html'); if (!c) return self.clients.openWindow(url); await c.focus(); c.postMessage({ type: 'open', url }); }));
});
