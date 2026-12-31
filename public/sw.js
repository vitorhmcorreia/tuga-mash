// Offline play. Pages come from the network first; everything else comes from the cache first and is kept.
const CACHE = 'tuga-mash-1';
self.addEventListener('install', (e) => { self.skipWaiting(); e.waitUntil(caches.open(CACHE).then((c) => c.addAll(['./', './manifest.webmanifest', './icon.svg']))); });
self.addEventListener('activate', (e) => e.waitUntil(caches.keys().then((l) => Promise.all(l.filter((k) => k.startsWith('tuga-mash-') && k !== CACHE).map((k) => caches.delete(k)))).then(() => self.clients.claim())));
self.addEventListener('message', (e) => {
  const list = (e.data?.keep ?? []).filter((u) => u.startsWith(self.registration.scope));
  e.waitUntil(caches.open(CACHE).then(async (c) => {
    // Files from older versions of the game are named after their contents: drop those this version does not use.
    const now = new Set(list); for (const r of await c.keys()) if (r.url.includes('/assets/') && !now.has(r.url)) await c.delete(r);
    for (const u of list) if (!(await c.match(u))) await c.add(u).catch(() => {});
  }));
});
self.addEventListener('fetch', (e) => {
  const u = new URL(e.request.url); if (e.request.method !== 'GET' || u.origin !== location.origin) return;
  const store = (r) => { if (r.ok && r.status === 200) { const c = r.clone(); caches.open(CACHE).then((k) => k.put(e.request, c)); } return r; };
  if (e.request.mode === 'navigate' || u.pathname.endsWith('/index.json')) e.respondWith(fetch(e.request).then(store).catch(() => caches.match(e.request).then((r) => r ?? caches.match('./'))));
  else e.respondWith(caches.match(e.request).then((r) => r ?? fetch(e.request).then(store)));
});
