/* MADA Service Worker: Web Push + cache strategy (docs/CACHE-STRATEGY.md).
   HARD RULE: money/subscriptions/points/gifts/AI-credit, every non-GET and
   every /api/ or Supabase REST/Auth/Realtime request is network-only and is
   never read from or written to any cache. Only fingerprinted static assets
   (cache-first) and public images (stale-while-revalidate) are cached. */
const views = new Map();
self.addEventListener('install', () => self.skipWaiting());
const ASSETS = 'mada-assets-v1', IMAGES = 'mada-images-v1', PAGES = 'mada-pages-v1';
self.addEventListener('activate', e => e.waitUntil((async () => {
  const keep = [ASSETS, IMAGES, PAGES];
  (await caches.keys()).forEach(k => { if (!keep.includes(k)) caches.delete(k); });
  await self.clients.claim();
})()));
async function trim(name, max) {
  const c = await caches.open(name), keys = await c.keys();
  for (let i = 0; i < keys.length - max; i++) await c.delete(keys[i]);
}
async function cacheFirst(req, name) {
  const c = await caches.open(name), hit = await c.match(req);
  if (hit) return hit;
  const res = await fetch(req);
  if (res.ok) c.put(req, res.clone());
  return res;
}
async function swr(req, name, max) {
  const c = await caches.open(name), hit = await c.match(req);
  const net = fetch(req).then(res => {
    if (res.ok || res.type === 'opaque') { c.put(req, res.clone()).then(() => trim(name, max)); }
    return res;
  }).catch(() => hit);
  return hit || net;
}
self.addEventListener('fetch', e => {
  const req = e.request;
  if (req.method !== 'GET') return; /* transactions: network-only */
  const u = new URL(req.url);
  if (u.pathname.startsWith('/api/')) return; /* sensitive API: network-only */
  if (u.hostname.endsWith('.supabase.co')) {
    /* public storage images only; REST/Auth/Realtime/functions network-only */
    if (u.pathname.startsWith('/storage/v1/object/public/') && req.destination === 'image')
      e.respondWith(swr(req, IMAGES, 300));
    return;
  }
  if (u.origin !== self.location.origin) {
    if (req.destination === 'image' || req.destination === 'font') e.respondWith(swr(req, IMAGES, 300));
    return;
  }
  if (req.mode === 'navigate') {
    /* no-store: first refresh after a deploy always gets the new HTML,
       never an HTTP-cache copy; cached page is offline fallback only. */
    e.respondWith(fetch(req.url, { cache: 'no-store', credentials: 'same-origin' }).then(res => {
      const copy = res.clone();
      caches.open(PAGES).then(c => c.put('/', copy));
      return res;
    }).catch(async () => (await caches.match('/')) || Response.error()));
    return;
  }
  if (u.pathname.startsWith('/src/') && u.search.includes('v=')) { e.respondWith(cacheFirst(req, ASSETS)); return; }
  /* Avatar media is unversioned: network-first so a replaced avatar shows
     on first open after deploy; cache is offline fallback only. */
  if (u.pathname.startsWith('/assets/avatar/')) {
    e.respondWith(fetch(req).then(res => {
      if (res.ok) caches.open(IMAGES).then(c => c.put(req, res.clone()));
      return res;
    }).catch(async () => (await caches.match(req)) || Response.error()));
    return;
  }
  if (req.destination === 'image') { e.respondWith(swr(req, IMAGES, 300)); return; }
  if (/\.(?:png|jpe?g|webp|svg|ico|woff2?)$/.test(u.pathname)) e.respondWith(swr(req, ASSETS, 120));
});
self.addEventListener('message', e => {
  const d = e.data || {};
  if (d.t === 'mada-view' && e.source) views.set(e.source.id, d.chat || null);
});
self.addEventListener('push', e => {
  e.waitUntil((async () => {
    let d = {};
    try { d = e.data ? e.data.json() : {}; } catch (_) {}
    const dt = d.data || {};
    const wins = await self.clients.matchAll({ type: 'window', includeUncontrolled: true });
    if (dt.type === 'chat' && wins.some(c => c.visibilityState === 'visible' && views.get(c.id) === dt.cid)) return;
    await self.registration.showNotification(d.title || 'MADA', {
      body: d.body || '',
      icon: d.icon || '/icon-192.png',
      badge: '/icon-192.png',
      tag: d.tag || undefined,
      renotify: !!d.tag,
      dir: 'rtl',
      lang: 'ar',
      data: dt
    });
  })());
});
self.addEventListener('notificationclick', e => {
  e.notification.close();
  const dt = e.notification.data || {};
  e.waitUntil((async () => {
    const wins = await self.clients.matchAll({ type: 'window', includeUncontrolled: true });
    const w = wins.find(c => c.visibilityState === 'visible') || wins[0];
    if (w) {
      try { await w.focus(); } catch (_) {}
      w.postMessage({ t: 'mada-open', dt });
      return;
    }
    const o = dt.type === 'chat' ? 'chat.' + dt.cid + '.' + dt.peer
      : dt.type === 'profile' ? 'profile.' + dt.uid
      : dt.type === 'post' ? 'post.' + (dt.pid || '') : 'notif';
    await self.clients.openWindow('/?o=' + encodeURIComponent(o));
  })());
});
