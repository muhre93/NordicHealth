// Gør appen installerbar og lader den åbne uden net.
const CACHE = 'nordichealth-v2';
const LIBS = 'nordichealth-libs';
const SHELL = ['./', './manifest.webmanifest', './animations.js', './sync.js', './merge.js', './firebase-config.js',
  './icons/icon-192.png', './icons/icon-512.png', './icons/apple-touch-icon.png'];

self.addEventListener('install', e => {
  e.waitUntil(caches.open(CACHE).then(c => c.addAll(SHELL)).then(() => self.skipWaiting()));
});

self.addEventListener('activate', e => {
  // Ryd kun op i egne filer – andre apps på samme adresse har også filer liggende
  e.waitUntil(caches.keys()
    .then(keys => Promise.all(keys.filter(k => k.startsWith('nordichealth-') && k !== CACHE && k !== LIBS).map(k => caches.delete(k))))
    .then(() => self.clients.claim()));
});

// Nyeste udgave først; den gemte, hvis nettet mangler eller er langsomt
async function fresh(req, key, e) {
  const cache = await caches.open(CACHE);
  const net = fetch(req).then(async res => {
    if (res.ok) await cache.put(key, res.clone());
    return res;
  });
  e.waitUntil(net.catch(() => {}));
  const saved = await cache.match(key);
  if (!saved) return net;
  const res = await Promise.race([net.catch(() => null), new Promise(r => setTimeout(r, 4000, null))]);
  return res && res.ok ? res : saved;
}

self.addEventListener('fetch', e => {
  const req = e.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);
  if (url.origin === location.origin) {
    e.respondWith(fresh(req, req.mode === 'navigate' ? './' : req.url, e));
  } else if (url.hostname === 'www.gstatic.com' && url.pathname.startsWith('/firebasejs/')) {
    e.respondWith(caches.open(LIBS).then(async c => {
      const hit = await c.match(req);
      if (hit) return hit;
      const res = await fetch(req);
      if (res.ok) await c.put(req, res.clone());
      return res;
    }));
  }
  // Login og Firestore går direkte på nettet
});
