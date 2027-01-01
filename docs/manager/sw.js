const CACHE_NAME = 'idrisco-manager-ota-v140';
self.addEventListener('install', (e) => { self.skipWaiting(); });
self.addEventListener('activate', (e) => {
  e.waitUntil(
    caches.keys().then(keys => Promise.all(keys.filter(k => k !== CACHE_NAME).map(k => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});
self.addEventListener('fetch', (e) => {
  const req = e.request;
  if (req.method !== 'GET') return;
  let url;
  try { url = new URL(req.url); } catch (err) { return; }
  if (url.origin !== self.location.origin) return;
  e.respondWith((async () => {
    const ctrl = (typeof AbortController !== 'undefined') ? new AbortController() : null;
    const t = ctrl ? setTimeout(() => { try { ctrl.abort(); } catch (err) {} }, 4000) : null;
    try {
      const fresh = await fetch(req, ctrl ? { cache: 'no-store', signal: ctrl.signal } : { cache: 'no-store' });
      if (t) clearTimeout(t);
      if (fresh && fresh.ok) {
        const clone = fresh.clone();
        caches.open(CACHE_NAME).then(c => c.put(req, clone)).catch(() => {});
      }
      return fresh;
    } catch (err) {
      if (t) clearTimeout(t);
      const cached = await caches.match(req);
      return cached || Response.error();
    }
  })());
});
