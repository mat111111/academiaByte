/* Service worker de Academia Byte.
   - Páginas (index.html, arena.html…): primero la red, así siempre ves la
     última versión; si no hay internet (o tarda más de 4 s), la copia guardada.
   - Todo lo demás del mismo sitio (imágenes, íconos) y las fuentes de Google:
     se sirve al toque desde la copia guardada y se actualiza en segundo plano
     ("stale-while-revalidate").
   - Nunca guarda las llamadas a Supabase (ranking): esas tienen que ser en vivo. */
const CACHE = 'academia-byte-v4';
const PRECACHE = ['./', './index.html', './manifest.webmanifest', './icons/icon-192.png', './icons/icon-512.png'];

self.addEventListener('install', e => {
  e.waitUntil(caches.open(CACHE).then(c => c.addAll(PRECACHE)).then(() => self.skipWaiting()));
});
self.addEventListener('activate', e => {
  // borra cachés de versiones viejas del service worker (solo las suyas: la voz de Byta
  // se guarda aparte, en "byta-voz-…", y no hay que volver a bajarla)
  e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k.startsWith('academia-byte-') && k !== CACHE).map(k => caches.delete(k))))
    .then(() => self.clients.claim()));
});

function networkFirst(req) {
  return new Promise(resolve => {
    let done = false;
    const fallback = () => caches.match(req, { ignoreSearch: true })
      .then(r => r || caches.match('./index.html'))
      .then(r => { if (!done && r) { done = true; resolve(r); } });
    const timer = setTimeout(fallback, 4000);
    fetch(req).then(res => {
      clearTimeout(timer);
      if (res && res.ok) { const copy = res.clone(); caches.open(CACHE).then(c => c.put(req, copy)); }
      if (!done) { done = true; resolve(res); }
    }).catch(() => { clearTimeout(timer); fallback().then(() => { if (!done) { done = true; resolve(Response.error()); } }); });
  });
}
function staleWhileRevalidate(req) {
  return caches.open(CACHE).then(c => c.match(req).then(hit => {
    const net = fetch(req).then(res => { if (res && (res.ok || res.type === 'opaque')) c.put(req, res.clone()); return res; }).catch(() => hit);
    return hit || net;
  }));
}

self.addEventListener('fetch', e => {
  const req = e.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);
  if (url.origin === location.origin && /\/(cursada|rumbo)\//.test(url.pathname)) return;   // Cursada y Rumbo tienen su propio service worker
  if (url.origin === location.origin && url.pathname.includes('/cuadra/')) return;    // La cuadra 3D: 14 MB, siempre todos sus archivos de la misma versión
  if (/supabase\.co$/.test(url.hostname)) return;                 // ranking: siempre en vivo
  if (req.mode === 'navigate') { e.respondWith(networkFirst(req)); return; }
  if (url.origin === location.origin || /fonts\.(googleapis|gstatic)\.com$/.test(url.hostname)) {
    e.respondWith(staleWhileRevalidate(req));
  }
});
