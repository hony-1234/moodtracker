// Self-unregistering service worker to retire legacy GitHub Pages deployment
const TARGET_URL = "https://moodtracker-app-d6b42.web.app/";

self.addEventListener('install', () => {
  self.skipWaiting();
});

self.addEventListener('activate', (event) => {
  event.waitUntil((async () => {
    try {
      if (self.caches && caches.keys) {
        const keys = await caches.keys();
        await Promise.all(keys.map((k) => caches.delete(k)));
      }
    } catch (e) {}
    try {
      await self.registration.unregister();
    } catch (e) {}
    try {
      const windowClients = await self.clients.matchAll({ type: 'window', includeUncontrolled: true });
      for (const client of windowClients) {
        if (client.navigate) {
          client.navigate(TARGET_URL).catch(() => {});
        }
      }
    } catch (e) {}
  })());
});
