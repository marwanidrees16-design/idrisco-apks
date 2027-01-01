const CACHE_NAME = 'idrisco-mandoub-ota-v122';
const CORE_ASSETS = ['./', './index.html'];

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(CACHE_NAME).then((cache) => cache.addAll(CORE_ASSETS)).then(() => self.skipWaiting()).catch(() => self.skipWaiting())
  );
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys().then((keys) =>
      Promise.all(keys.filter((k) => k !== CACHE_NAME).map((k) => caches.delete(k)))
    ).then(() => self.clients.claim())
  );
});

self.addEventListener('fetch', (event) => {
  const req = event.request;
  if (req.method !== 'GET') return;
  let u;
  try { u = new URL(req.url); } catch (e) { return; }
  // NEVER intercept external domains (Firebase, Google Auth, Tailwind CDN, fonts, GitHub API)
  if (u.origin !== self.location.origin) return;

  // Network-first with 4s timeout fallback to cache (prevents hanging on slow 4G / old Galaxy J8)
  event.respondWith(
    (async () => {
      const controller = new AbortController();
      const timer = setTimeout(() => { try { controller.abort(); } catch (e) {} }, 4000);
      try {
        const res = await fetch(req, { cache: 'no-store', signal: controller.signal });
        clearTimeout(timer);
        if (res && res.status === 200) {
          const clone = res.clone();
          caches.open(CACHE_NAME).then((c) => c.put(req, clone)).catch(() => {});
        }
        return res;
      } catch (e) {
        clearTimeout(timer);
        const cached = await caches.match(req);
        return cached || caches.match('./index.html');
      }
    })()
  );
});
