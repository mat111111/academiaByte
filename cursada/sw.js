/* Service worker de Cursada web. Guarda lo que vas abriendo, así también anda sin internet.
   VERSION la pone herramientas/armar_web.sh. La versión nueva entra al cerrar y volver a abrir: no mezcla archivos viejos con nuevos. */
const CACHE = 'cursada-4bf1440f95';
self.addEventListener('activate', e => e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k.startsWith('cursada-') && k !== CACHE && k !== 'cursada-cs').map(k => caches.delete(k))))));
self.addEventListener('fetch', e => {
  const u = new URL(e.request.url); if (e.request.method !== 'GET' || u.origin !== location.origin || u.pathname.endsWith('.pak')) return;   // el compilador se guarda aparte
  e.respondWith(caches.open(CACHE).then(async c => { const r = await c.match(e.request, { ignoreSearch: true }); if (r) return r; const n = await fetch(e.request); if (n.ok && n.status === 200) c.put(e.request, n.clone()); return n; }));
});
