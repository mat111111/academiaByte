/* SERVICE WORKER — un programa que vive al lado de la página.
   Hace dos cosas: guarda los archivos para que la app abra sin internet,
   y recibe las notificaciones aunque la app esté cerrada. */
const VERSION = 'rumbo-4001402d';   // huella del contenido: cambia sola al publicar
const ARCHIVOS = ['./', 'index.html', 'estilos.css', 'manifest.webmanifest', 'js/contenido.js', 'js/cultura.js', 'js/nucleo.js', 'js/cursos.js', 'js/pasos.js', 'js/avanzados.js', 'js/taller.js', 'js/extra.js', 'js/sql-asm.js', 'js/avisos.js', 'js/graficos.js', 'js/vistas.js', 'js/app.js', 'iconos/icono-180.png', 'iconos/icono-192.png', 'iconos/icono-512.png'];

self.addEventListener('install', ev => { ev.waitUntil(caches.open(VERSION).then(c => c.addAll(ARCHIVOS)).then(() => self.skipWaiting())); });
self.addEventListener('activate', ev => { ev.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k !== VERSION && k.startsWith('rumbo-')).map(k => caches.delete(k)))).then(() => self.clients.claim())); });
self.addEventListener('fetch', ev => {
  const u = new URL(ev.request.url);
  if (ev.request.method !== 'GET' || u.origin !== location.origin || u.pathname.includes('/api/')) return;
  ev.respondWith(caches.open(VERSION).then(c => c.match(ev.request, {ignoreSearch: true})).then(r => r || fetch(ev.request)));
});

self.addEventListener('push', ev => {
  let d = {}; try { d = ev.data.json(); } catch {}
  ev.waitUntil(self.registration.showNotification(d.titulo || 'Rumbo', {body: d.cuerpo || '', icon: 'iconos/icono-192.png', tag: d.id || 'rumbo'}));
});
self.addEventListener('notificationclick', ev => {
  ev.notification.close();
  const destino = (ev.notification.tag || '').startsWith('foco') ? './#foco' : (ev.notification.tag || '').startsWith('tarea') ? './#tareas' : './#hoy';
  ev.waitUntil(self.clients.matchAll({type: 'window'}).then(cs => cs[0] ? cs[0].focus().then(c => c.navigate(destino)) : self.clients.openWindow(destino)));
});
