/* AVISOS — tres caminos para que el iPhone te avise, del más simple al más completo:
   1) Calendario: se genera un archivo .ics con alarmas. Suena con la app cerrada y sin internet.
   2) Banner dentro de la app, cuando la tenés abierta.
   3) Push de verdad: sólo si la app corre desde tu servidor (carpeta "servidor") y está instalada en el inicio. */

const RITUALES = [
  {id:'arranque', n:'Arranque del día', hora:'08:45', txt:'¿Cómo venís hoy? Elegí una sola cosa.', dias:null},
  {id:'pausa', n:'Pausa, agua y mirar lejos', hora:'16:10', txt:'Parate cinco minutos.', dias:[1,2,3,4,5]},
  {id:'estudio', n:'Bloque de estudio', hora:'19:40', txt:'25 minutos. Después seguís o cortás.', dias:[1,2,3,4]},
  {id:'cierre', n:'Cerrar el día', hora:'22:45', txt:'Tres cosas que salieron bien y a dormir.', dias:null},
  {id:'semana', n:'Revisión de la semana', hora:'19:10', txt:'Diez minutos para mirar cómo vino la semana.', dias:[0]},
];
const rituales = () => RITUALES.map(r => ({on: ['arranque','cierre'].includes(r.id), ...r, ...(uno('aviso', r.id) || {})}));
const ANTES = {'': 'Sin aviso', '0': 'A la hora justa', '10': '10 minutos antes', '30': '30 minutos antes', '60': '1 hora antes', '1440': '1 día antes'};

/* Lista única de cosas que tienen aviso, sirva para calendario, banner o push */
function fuentes() {
  const r = [];
  for (const t of pendientes()) if (t.fecha && t.antes !== '' && t.antes != null)
    r.push({uid: 'tarea-' + t.id, titulo: t.t, nota: t.nota || '', fecha: t.fecha, hora: t.hora || '', antes: +t.antes, rep: t.rep || '', firma: [t.t, t.fecha, t.hora, t.rep, t.antes].join('|')});
  for (const a of rituales()) if (a.on)
    r.push({uid: 'ritual-' + a.id, titulo: a.n, nota: a.txt, fecha: primerDia(a.dias), hora: a.hora, antes: 0, dias: a.dias || 'todos', firma: [a.n, a.hora].join('|')});
  for (const h of habitos()) if (h.hora)
    r.push({uid: 'habito-' + h.id, titulo: h.n, nota: 'Versión mínima: ' + (h.min || 'lo que puedas'), fecha: hoy(), hora: h.hora, antes: 0, dias: 'todos', firma: [h.n, h.hora].join('|')});
  return r;
}
const primerDia = dias => { let f = hoy(); if (Array.isArray(dias)) while (!dias.includes(deIso(f).getDay())) f = sumarDias(f, 1); return f; };
const sinPasar = () => { const p = uno('cfg', 'calendario')?.pasados || {}; return fuentes().filter(f => p[f.uid] !== f.firma); };

/* ——— 1) archivo .ics (norma RFC 5545) ——— */
const icsTxt = t => String(t).replace(/\\/g, '\\\\').replace(/;/g, '\\;').replace(/,/g, '\\,').replace(/\r?\n/g, '\\n');
function icsLinea(l) {   // ninguna línea puede pasar los 75 bytes: se corta y se sigue con un espacio adelante
  const cod = new TextEncoder(); let out = '', act = '', n = 0;
  for (const c of l) { const b = cod.encode(c).length; if (n + b > 73) { out += act + '\r\n '; act = ''; n = 1; } act += c; n += b; }
  return out + act;
}
function crearIcs(items) {
  const DI = ['SU','MO','TU','WE','TH','FR','SA'], ahora = new Date().toISOString().replace(/[-:]|\.\d+/g, '');
  const L = ['BEGIN:VCALENDAR','VERSION:2.0','PRODID:-//Rumbo//ES','CALSCALE:GREGORIAN','METHOD:PUBLISH','X-WR-CALNAME:Rumbo'];
  for (const i of items) {
    const f = i.fecha.replace(/-/g, '');
    L.push('BEGIN:VEVENT', `UID:${i.uid}@rumbo`, `DTSTAMP:${ahora}`, `SEQUENCE:${Math.floor(Date.now() / 1000) % 1e8}`, `SUMMARY:${icsTxt(i.titulo)}`);
    if (i.nota) L.push(`DESCRIPTION:${icsTxt(i.nota)}`);
    if (i.hora) L.push(`DTSTART:${f}T${i.hora.replace(':', '')}00`, 'DURATION:PT15M');
    else L.push(`DTSTART;VALUE=DATE:${f}`, `DTEND;VALUE=DATE:${sumarDias(i.fecha, 1).replace(/-/g, '')}`);
    const regla = i.dias === 'todos' || i.rep === 'dia' ? 'FREQ=DAILY' : Array.isArray(i.dias) ? 'FREQ=WEEKLY;BYDAY=' + i.dias.map(d => DI[d]).join(',')
      : {habiles: 'FREQ=WEEKLY;BYDAY=MO,TU,WE,TH,FR', semana: 'FREQ=WEEKLY', mes: 'FREQ=MONTHLY', anio: 'FREQ=YEARLY'}[i.rep];
    if (regla) L.push('RRULE:' + regla);
    // Sin hora: que avise a las 9 de la mañana de ese día (o del día anterior)
    const disparo = i.hora ? (i.antes ? `-PT${i.antes}M` : 'PT0M') : (i.antes >= 1440 ? '-PT15H' : 'PT9H');
    L.push('TRANSP:TRANSPARENT', 'BEGIN:VALARM', 'ACTION:DISPLAY', `DESCRIPTION:${icsTxt(i.titulo)}`, `TRIGGER:${disparo}`, 'END:VALARM', 'END:VEVENT');
  }
  L.push('END:VCALENDAR');
  return L.map(icsLinea).join('\r\n') + '\r\n';
}
/* Entrega un archivo según dónde esté corriendo la app */
async function entregar(nombre, texto, tipo) {
  const blob = new Blob([texto], {type: tipo});
  if (window.claude?.use) {
    const d = await claude.use('downloads'); if (!d) throw {code: 'no'};
    await d.save({filename: nombre, data: blob}); return;
  }
  const file = new File([blob], nombre, {type: tipo});
  if (navigator.standalone && navigator.canShare?.({files: [file]})) { await navigator.share({files: [file]}); return; }
  const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = nombre; document.body.append(a); a.click(); a.remove();
  setTimeout(() => URL.revokeObjectURL(a.href), 30000);
}
async function alCalendario(items) {
  if (!items.length) return cartel('No hay avisos nuevos para pasar');
  try {
    await entregar(items.length === 1 ? 'recordatorio.ics' : 'avisos-rumbo.ics', crearIcs(items), 'text/calendar');
    const p = {...(uno('cfg', 'calendario')?.pasados || {})}; items.forEach(i => p[i.uid] = i.firma);
    guardar('cfg', 'calendario', {pasados: p});
    cartel('Abrí el archivo y tocá Agregar');
  } catch (err) { if (err?.name !== 'AbortError' && err?.code !== 'declined') cartel('No se pudo entregar el archivo acá. Probá desde Safari'); }
}
/* Alternativa de un evento: enlace a Google Calendar */
function enlaceGoogle(t) {
  const f = t.fecha.replace(/-/g, ''); let fechas;
  if (t.hora) { const [h, m] = t.hora.split(':').map(Number), fin = new Date(2000, 0, 1, h, m + 15); fechas = `${f}T${t.hora.replace(':', '')}00/${fin.getDate() > 1 ? sumarDias(t.fecha, 1).replace(/-/g, '') : f}T${dos(fin.getHours())}${dos(fin.getMinutes())}00`; }
  else fechas = `${f}/${sumarDias(t.fecha, 1).replace(/-/g, '')}`;
  return 'https://calendar.google.com/calendar/render?action=TEMPLATE&text=' + encodeURIComponent(t.t) + '&dates=' + fechas;
}

/* ——— próximas ocurrencias: las usan el banner y el servidor ——— */
function ocurrencias(diasAdelante) {
  const r = [], ahora = Date.now(), tope = ahora + diasAdelante * 864e5;
  for (const i of fuentes()) {
    let f = i.fecha, vueltas = 0;
    while (vueltas++ < 400) {
      const d = deIso(f); if (i.hora) { const [h, m] = i.hora.split(':'); d.setHours(+h, +m); } else d.setHours(9);
      const t = d.getTime() - (i.hora ? i.antes * 60000 : (i.antes >= 1440 ? 864e5 : 0));
      if (t > tope) break;
      const vale = !Array.isArray(i.dias) || i.dias.includes(deIso(f).getDay());
      if (vale && t > ahora - 60000) r.push({id: i.uid + '@' + f, t, titulo: i.titulo, cuerpo: i.antes && i.hora ? `A las ${i.hora}` : i.nota});
      if (i.dias) f = sumarDias(f, 1);
      else if (!i.rep) break;
      else { const d2 = deIso(f); if (i.rep === 'dia') f = sumarDias(f, 1); else if (i.rep === 'semana') f = sumarDias(f, 7); else if (i.rep === 'habiles') { do f = sumarDias(f, 1); while ([0, 6].includes(deIso(f).getDay())); } else if (i.rep === 'mes') { const q = deIso(i.fecha).getDate(); d2.setDate(1); d2.setMonth(d2.getMonth() + 1); d2.setDate(Math.min(q, new Date(d2.getFullYear(), d2.getMonth() + 1, 0).getDate())); f = iso(d2); } else break; }
    }
  }
  return r.sort((a, b) => a.t - b.t);
}

/* ——— 2) banner dentro de la app ——— */
const avisados = new Set();
function revisarAvisos() {
  const ahora = Date.now();
  for (const o of ocurrencias(1)) if (o.t <= ahora + 1000 && o.t > ahora - 60000 && !avisados.has(o.id)) { avisados.add(o.id); banner(o.titulo, o.cuerpo); if (cfg().sonido) campana(); if (!Push.activo) notificar(o.titulo, o.cuerpo); }
}
let tBanner;
function banner(titulo, cuerpo = '') {
  const b = $('#banner'); b.innerHTML = `<span class="ic g" style="--c:var(--sol)">${ico('campana')}</span><div><b></b><small></small></div>`;
  $('b', b).textContent = titulo; $('small', b).textContent = cuerpo; b.hidden = true; void b.offsetWidth; b.hidden = false;
  clearTimeout(tBanner); tBanner = setTimeout(() => b.hidden = true, 7000); b.onclick = () => b.hidden = true;
}
async function notificar(titulo, cuerpo) {
  if (!('Notification' in window) || Notification.permission !== 'granted') return;
  try { const r = await navigator.serviceWorker?.ready; await r?.showNotification(titulo, {body: cuerpo, icon: 'iconos/icono-192.png', tag: titulo}); } catch {}
}

/* ——— 3) push desde tu servidor ——— */
const Push = {
  hay: false, activo: false, t: 0,
  async mirar() {
    if (window.claude?.use || !location.protocol.startsWith('http')) return;
    try { const r = await fetch('api/estado', {cache: 'no-store'}); const j = r.ok && r.headers.get('content-type')?.includes('json') ? await r.json() : null; this.hay = !!j?.rumbo; this.clavePublica = j?.clavePublica; } catch {}
    try { const reg = await navigator.serviceWorker?.getRegistration(); this.activo = this.hay && !!(await reg?.pushManager?.getSubscription()); } catch {}
    if (this.activo) this.sincronizar();
    pintarSiSePuede();
  },
  cab() { let c = ''; try { c = localStorage.getItem('rumbo.clave') || ''; } catch {} return {'content-type': 'application/json', 'x-clave': c}; },
  async activar(clave) {   // tiene que llamarse desde un toque: iOS lo exige
    if (clave) try { localStorage.setItem('rumbo.clave', clave); } catch {}
    if (!('PushManager' in window)) return cartel('Primero agregá Rumbo a la pantalla de inicio');
    if (await Notification.requestPermission() !== 'granted') return cartel('El permiso quedó desactivado. Se cambia en Ajustes del iPhone');
    const reg = await navigator.serviceWorker.ready;
    const bytes = Uint8Array.from(atob(this.clavePublica.replace(/-/g, '+').replace(/_/g, '/')), c => c.charCodeAt(0));
    const sub = await reg.pushManager.subscribe({userVisibleOnly: true, applicationServerKey: bytes});
    const r = await fetch('api/suscribir', {method: 'POST', headers: this.cab(), body: JSON.stringify({sub})});
    if (!r.ok) { await sub.unsubscribe(); return cartel(r.status === 401 ? 'La clave del servidor no coincide' : 'El servidor no respondió'); }
    this.activo = true; await this.sincronizar(); await fetch('api/probar', {method: 'POST', headers: this.cab()});
    cartel('Listo. Te mandé un aviso de prueba'); pintar();
  },
  programar() { if (!this.activo) return; clearTimeout(this.t); this.t = setTimeout(() => this.sincronizar(), 1500); },
  async sincronizar() {
    const avisos = ocurrencias(30).slice(0, 400);
    if (typeof reloj === 'object' && reloj.fin) avisos.push({id: 'foco@' + reloj.fin, t: reloj.fin, titulo: reloj.modo === 'foco' ? 'Terminó el bloque' : 'Terminó el descanso', cuerpo: reloj.modo === 'foco' ? 'Parate, estirate, agua.' : 'Cuando quieras, arrancá otro.'});
    try { await fetch('api/avisos', {method: 'POST', headers: this.cab(), body: JSON.stringify({avisos})}); } catch {}
  },
};

/* ——— sonidos hechos con código, sin archivos ——— */
let audio, ruido;
const ctxAudio = () => { audio ||= new (window.AudioContext || window.webkitAudioContext)(); if (audio.state === 'suspended') audio.resume(); return audio; };
function campana() {
  try { const c = ctxAudio(), t = c.currentTime;
    [[659, 0], [880, .16], [1319, .32]].forEach(([f, d]) => { const o = c.createOscillator(), g = c.createGain(); o.type = 'sine'; o.frequency.value = f; g.gain.setValueAtTime(0, t + d); g.gain.linearRampToValueAtTime(.22, t + d + .02); g.gain.exponentialRampToValueAtTime(.001, t + d + 1.3); o.connect(g).connect(c.destination); o.start(t + d); o.stop(t + d + 1.4); });
  } catch {}
}
const AMBIENTES = {no: 'Silencio', lluvia: 'Lluvia', marron: 'Ruido grave', ruta: 'Viento en ruta'};
function ambiente(tipo) {
  try { ruido?.parar(); } catch {} ruido = null; if (!tipo || tipo === 'no') return;
  try {
    const c = ctxAudio(), n = c.sampleRate * 8, buf = c.createBuffer(1, n, c.sampleRate), d = buf.getChannelData(0); let u = 0;
    for (let i = 0; i < n; i++) { const b = Math.random() * 2 - 1; if (tipo === 'lluvia') d[i] = b * .5; else { u = (u + .02 * b) / 1.02; d[i] = u * 3.2; } }
    for (let i = 0; i < 4000; i++) { const k = i / 4000; d[i] = d[i] * k + d[n - 4000 + i] * (1 - k); }   // empalme sin clic
    const s = c.createBufferSource(), f = c.createBiquadFilter(), g = c.createGain(); s.buffer = buf; s.loop = true; s.loopEnd = (n - 4000) / c.sampleRate;
    f.type = tipo === 'lluvia' ? 'bandpass' : 'lowpass'; f.frequency.value = tipo === 'lluvia' ? 2600 : tipo === 'ruta' ? 420 : 700; f.Q.value = .4;
    let lfo; if (tipo === 'ruta') { lfo = c.createOscillator(); const lg = c.createGain(); lfo.frequency.value = .11; lg.gain.value = 190; lfo.connect(lg).connect(f.frequency); lfo.start(); }
    g.gain.setValueAtTime(0, c.currentTime); g.gain.linearRampToValueAtTime(tipo === 'lluvia' ? .22 : .5, c.currentTime + 1.5);
    s.connect(f).connect(g).connect(c.destination); s.start();
    ruido = {parar() { g.gain.linearRampToValueAtTime(0, c.currentTime + .5); s.stop(c.currentTime + .6); lfo?.stop(c.currentTime + .6); }};
  } catch {}
}
