// Offline play. `vite.config.ts` fills in the version and the list of files when the game is built.
// Pages come from the network first; everything else has a name or a mark that changes with its contents, so the cache can be trusted.
// A new version waits until the old one is closed: nobody loses a file in the middle of a game.
const CACHE = 'tuga-mash-__BUILD__', FILES = __FILES__;
self.addEventListener('install', (e) => e.waitUntil(caches.open(CACHE).then((c) => c.addAll(FILES))));
self.addEventListener('activate', (e) => e.waitUntil((async () => {
  const now = await caches.open(CACHE);
  for (const k of await caches.keys()) {
    if (!k.startsWith('tuga-mash-') || k === CACHE) continue;
    // Voices that have not changed are carried over instead of being downloaded again.
    const old = await caches.open(k); for (const r of await old.keys()) if (r.url.includes('/voice/') && r.url.includes('?')) { const v = await old.match(r); if (v) await now.put(r, v); }
    await caches.delete(k);
  }
  await self.clients.claim();
})()));
self.addEventListener('message', (e) => {
  const list = (e.data?.keep ?? []).filter((u) => u.startsWith(self.registration.scope)), want = new Set(list);
  e.waitUntil(caches.open(CACHE).then(async (c) => {
    for (const r of await c.keys()) if (r.url.includes('.mp3') && !want.has(r.url)) await c.delete(r);
    for (const u of list) if (!(await c.match(u))) await c.add(u).catch(() => {});
  }));
});
self.addEventListener('fetch', (e) => {
  const u = new URL(e.request.url); if (e.request.method !== 'GET' || u.origin !== location.origin) return;
  const store = (r) => { if (r.ok && r.status === 200) { const c = r.clone(); caches.open(CACHE).then((k) => k.put(e.request, c)); } return r; };
  if (e.request.mode === 'navigate' || u.pathname.endsWith('/index.json')) e.respondWith(fetch(e.request).then(store).catch(() => caches.match(e.request).then((r) => r ?? caches.match('./'))));
  else e.respondWith(caches.match(e.request).then((r) => r ?? fetch(e.request).then(store)));
});
