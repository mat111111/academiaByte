/* NÚCLEO — utilidades, datos y sincronización.
   Todo lo que anotás es un "registro" con una clave tipo.id (por ejemplo "tarea.k3f9" o "dia.2026-12-21").
   Cada registro lleva _m: la hora de su último cambio. Con eso se decide quién gana al sincronizar. */

const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => [...r.querySelectorAll(s)];
/* Todo texto que venga de afuera (tuyo, de la nube, de Claude) pasa por acá antes de entrar al HTML. */
const e = t => String(t ?? '').replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const nid = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 6);
const dec = (n, d = 1) => Number(n).toLocaleString('es-AR', {maximumFractionDigits: d});
const plural = (n, uno, varios) => `${dec(n)} ${n === 1 ? uno : varios}`;

/* ——— fechas ——— siempre locales: nunca toISOString, que pasa a horario de Londres */
const dos = n => String(n).padStart(2, '0');
const iso = d => `${d.getFullYear()}-${dos(d.getMonth() + 1)}-${dos(d.getDate())}`;
const deIso = s => { const [a, m, d] = s.split('-').map(Number); return new Date(a, m - 1, d); };
const sumarDias = (s, n) => { const d = deIso(s); d.setDate(d.getDate() + n); return iso(d); };
const diasEntre = (a, b) => Math.round((deIso(b) - deIso(a)) / 864e5);
const CORTE = 3;   // el día cambia a las 3 de la mañana: si te quedás hasta la 1, sigue siendo "hoy"
const hoy = () => iso(new Date(Date.now() - CORTE * 36e5));
const DIAS = ['domingo','lunes','martes','miércoles','jueves','viernes','sábado'];
const MESES = ['enero','febrero','marzo','abril','mayo','junio','julio','agosto','septiembre','octubre','noviembre','diciembre'];
const fechaLarga = s => { const d = deIso(s); return `${DIAS[d.getDay()]} ${d.getDate()} de ${MESES[d.getMonth()]}`; };
const fechaCorta = s => { const d = deIso(s); return `${d.getDate()} ${MESES[d.getMonth()].slice(0, 3)}`; };
function fechaRel(s) {
  const n = diasEntre(hoy(), s);
  if (n === 0) return 'Hoy'; if (n === 1) return 'Mañana'; if (n === -1) return 'Ayer';
  if (n > 1 && n < 7) { const t = DIAS[deIso(s).getDay()]; return t[0].toUpperCase() + t.slice(1); }
  return fechaCorta(s) + (deIso(s).getFullYear() !== deIso(hoy()).getFullYear() ? ' ' + deIso(s).getFullYear() : '');
}
const lunesDe = s => sumarDias(s, -((deIso(s).getDay() + 6) % 7));
const mayus = t => t[0].toUpperCase() + t.slice(1);

/* ——— datos ——— */
const LLAVE = 'rumbo.v1';
const S = {recs: {}, nube: 'local', cambiado: 0};

function sembrar() {
  // Contenido inicial con _m = 0: se ve en pantalla, pero nunca se sube ni pisa nada tuyo.
  const pone = (t, o, extra) => { const k = `${t}.${o.id}`; if (!S.recs[k]) S.recs[k] = {...o, ...extra, _m: 0}; };
  HABITOS.forEach((h, i) => pone('habito', h, {orden: i}));
  OBJETIVOS.forEach((o, i) => pone('meta', {...o, hitos: o.hitos.map((n, j) => ({id: 'h' + j, n, ok: ''}))}, {orden: i}));
  PROYECTOS.forEach((p, i) => pone('proyecto', p, {orden: i, est: 'sin'}));
}
function cargar() {
  try { S.recs = JSON.parse(localStorage.getItem(LLAVE) || '{}'); } catch { S.recs = {}; }
  sembrar();
}
let tGuardar;
function persistir(clave) {
  clearTimeout(tGuardar);
  tGuardar = setTimeout(() => {
    const propios = Object.fromEntries(Object.entries(S.recs).filter(([, r]) => r._m));
    try { localStorage.setItem(LLAVE, JSON.stringify(propios)); } catch {}
  }, 60);
  if (clave) Nube.encolar(clave);
}
const uno = (tipo, id) => { const r = S.recs[`${tipo}.${id}`]; return r && !r._del ? r : null; };
const todos = tipo => Object.entries(S.recs).filter(([k, r]) => k.startsWith(tipo + '.') && !r._del).map(([, r]) => r);
function guardar(tipo, id, cambios, {callado} = {}) {
  const clave = `${tipo}.${id}`, base = S.recs[clave];
  S.recs[clave] = {...(base?._del ? {} : base), ...cambios, id, _del: false, _m: Date.now()};
  S.cambiado++; persistir(clave);
  if (!callado) pintar();
  return S.recs[clave];
}
function borrar(tipo, id) {
  // No se elimina: se marca. Si lo eliminara, el otro teléfono lo volvería a subir creyendo que falta.
  const clave = `${tipo}.${id}`, viejo = S.recs[clave];
  S.recs[clave] = {id, _del: true, _m: Date.now()}; S.cambiado++; persistir(clave); pintar();
  return () => { S.recs[clave] = {...viejo, _m: Date.now()}; S.cambiado++; persistir(clave); pintar(); };
}
const cfg = () => ({kmDia: 40, tema: 'auto', nombre: '', sonido: true, ...(uno('cfg', 'app') || {})});
const guardarCfg = (c, o) => guardar('cfg', 'app', c, o);

/* ——— un día ——— */
const DIA0 = {animo: 0, tags: [], hab: {}, sueno: 0, foco: [], tareas: {}, buenas: ['', '', ''], nota: '', caps: {}, quiz: [0, 0], calma: 0, hitos: {}, gente: {}, liviano: false, meta: 0, revision: null};
const dia = f => ({...DIA0, ...(uno('dia', f) || {}), id: f});
const guardarDia = (f, c, o) => guardar('dia', f, c, o);

const habitos = () => todos('habito').filter(h => h.activo).sort((a, b) => a.orden - b.orden);
const focoMin = (d, area) => d.foco.reduce((s, x) => s + (!area || x.a === area ? x.m : 0), 0);
function habHecho(h, d) {
  if (d.hab[h.id] === -1) return false;
  if (h.tipo === 'cuenta') return (d.hab[h.id] || 0) >= h.meta;
  if (h.tipo === 'sueno') return d.sueno >= h.meta;
  if (h.tipo === 'foco') return !!d.hab[h.id] || focoMin(d, h.area) >= h.meta;
  return !!d.hab[h.id];
}
/* Los puntos no se acumulan en un contador: se calculan desde lo que hiciste.
   Así, si desmarcás algo, el número siempre cierra. */
function kmDe(d) {
  let k = 0;
  if (d.animo) k += 3;
  for (const h of todos('habito')) if (habHecho(h, d)) k += 4;
  for (const v of Object.values(d.tareas)) k += v;
  k += Math.floor(focoMin(d) / 5);
  if (d.buenas.some(Boolean) || d.nota) k += 3;
  k += Object.keys(d.caps).length * 2 + Math.min(d.quiz[0], 15);
  if (d.calma) k += 2;
  k += Object.keys(d.hitos).length * 20 + Object.keys(d.gente).length * 4;
  if (d.revision) k += 15;
  return k;
}
const metaKm = d => d.liviano ? 12 : d.meta || cfg().kmDia;   // d.meta: la que regía ese día, si después la cambiaste
const kmTotal = () => todos('dia').reduce((s, d) => s + kmDe({...DIA0, ...d}), 0);
function racha(h, f = hoy(), n = 7) {   // cuántos de los últimos n días: no se rompe por faltar uno
  let c = 0; for (let i = 0; i < n; i++) if (habHecho(h, dia(sumarDias(f, -i)))) c++; return c;
}
const rango = (n, fin = hoy()) => Array.from({length: n}, (_, i) => dia(sumarDias(fin, i - n + 1)));
const semanaPlan = () => Math.floor(diasEntre(PLAN_INICIO, hoy()) / 7);

/* ——— tareas ——— */
const listas = () => [...LISTAS, ...todos('lista').sort((a, b) => a._m - b._m)];
const listaDe = id => listas().find(l => l.id === id) || LISTAS[4];
const pendientes = () => todos('tarea').filter(t => !t.ok).sort((a, b) =>
  (a.fecha || '9999').localeCompare(b.fecha || '9999') || (a.hora || '99').localeCompare(b.hora || '99') || (b.alta ? 1 : 0) - (a.alta ? 1 : 0) || a.creada - b.creada);
const vencida = t => t.fecha && (t.fecha < hoy() || (t.fecha === iso(new Date()) && t.hora && t.hora < `${dos(new Date().getHours())}:${dos(new Date().getMinutes())}`));
const REPITE = {'': 'No se repite', dia: 'Todos los días', habiles: 'Lunes a viernes', semana: 'Cada semana', mes: 'Cada mes', anio: 'Cada año'};
function siguiente(f, rep) {
  const base = f && f > hoy() ? f : hoy(); let s = f || base;
  const paso = x => {
    if (rep === 'dia') return sumarDias(x, 1);
    if (rep === 'habiles') { do x = sumarDias(x, 1); while ([0, 6].includes(deIso(x).getDay())); return x; }
    if (rep === 'semana') return sumarDias(x, 7);
    const d = deIso(x), quiere = deIso(f || x).getDate();
    if (rep === 'mes') { d.setDate(1); d.setMonth(d.getMonth() + 1); d.setDate(Math.min(quiere, new Date(d.getFullYear(), d.getMonth() + 1, 0).getDate())); return iso(d); }
    d.setFullYear(d.getFullYear() + 1); return iso(d);
  };
  do s = paso(s); while (s <= hoy());
  return s;
}

/* Entiende "mañana 18:30 estudiar JOIN cada lunes ! #facultad" */
function entender(txt) {
  let t = ' ' + txt.trim() + ' ', r = {fecha: '', hora: '', rep: '', alta: false, lista: ''};
  const saca = (re, fn) => { t = t.replace(re, (...m) => { const v = fn(m); return v === false ? m[0] : ' '; }); };
  const D = '(domingo|lunes|martes|mi[eé]rcoles|jueves|viernes|s[aá]bado)s?';
  const nd = x => DIAS.findIndex(d => d.normalize('NFD').slice(0, 3) === x.toLowerCase().normalize('NFD').slice(0, 3));
  const prox = n => { const h = deIso(hoy()).getDay(); return sumarDias(hoy(), (n - h + 7) % 7 || 7); };
  saca(/\s#([\p{L}\d-]+)(?=\s)/iu, m => { const l = listas().find(l => l.n.toLowerCase().startsWith(m[1].toLowerCase())); if (!l) return false; r.lista = l.id; });
  saca(/\s!+(?=\s)/, () => { r.alta = true; });
  saca(/\s(?:todos los d[ií]as|cada d[ií]a|diariamente)(?=\s)/i, () => { r.rep = 'dia'; r.fecha = hoy(); });
  saca(/\s(?:de )?lunes a viernes(?=\s)/i, () => { r.rep = 'habiles'; r.fecha = [0, 6].includes(deIso(hoy()).getDay()) ? prox(1) : hoy(); });
  saca(new RegExp(`\\s(?:todos los|cada) ${D}(?=\\s)`, 'i'), m => { r.rep = 'semana'; const n = nd(m[1]); r.fecha = n === deIso(hoy()).getDay() ? hoy() : prox(n); });
  saca(/\s(?:cada|todos los) mes(?:es)?(?=\s)/i, () => { r.rep = 'mes'; });
  saca(/\spasado ma[nñ]ana(?=\s)/i, () => { r.fecha = sumarDias(hoy(), 2); });
  saca(/\s(?:a la|a las|las)?\s*(\d{1,2})(?:[:.](\d{2}))?\s*(hs|h|horas|am|pm)(?=[\s,])/i, m => {
    let h = +m[1]; const u = m[3].toLowerCase(); if (h > 24 || +(m[2] || 0) > 59) return false;
    if (u === 'pm' && h < 12) h += 12; if (u === 'am' && h === 12) h = 0; r.hora = `${dos(h % 24)}:${m[2] || '00'}`; });
  if (!r.hora) saca(/\s(?:a la|a las|las)?\s*(\d{1,2}):(\d{2})(?=[\s,])/i, m => { if (+m[1] > 23 || +m[2] > 59) return false; r.hora = `${dos(m[1])}:${m[2]}`; });
  if (!r.hora) saca(/\sa las? (\d{1,2})(?=[\s,])/i, m => { if (+m[1] > 23) return false; r.hora = `${dos(m[1])}:00`; });
  saca(/\s(?:a la|de la|por la) ma[nñ]ana(?=\s)/i, () => { if (!r.hora) r.hora = '09:00'; });
  saca(/\s(?:a la|de la|por la) (tarde|noche)(?=\s)/i, m => { const n = m[1].toLowerCase() === 'noche'; if (!r.hora) r.hora = n ? '21:00' : '16:00'; else if (+r.hora.slice(0, 2) < 12) r.hora = dos(+r.hora.slice(0, 2) + 12) + r.hora.slice(2); });
  saca(/\sma[nñ]ana(?=[\s,])/i, () => { if (!r.fecha) r.fecha = sumarDias(hoy(), 1); });
  saca(/\shoy(?=[\s,])/i, () => { r.fecha = hoy(); });
  saca(/\s(?:el )?(\d{1,2})[/-](\d{1,2})(?:[/-](\d{2,4}))?(?=[\s,])/i, m => {
    const a = m[3] ? (m[3].length === 2 ? 2000 + +m[3] : +m[3]) : deIso(hoy()).getFullYear(); let d = new Date(a, m[2] - 1, m[1]);
    if (+m[2] > 12 || d.getDate() !== +m[1]) return false; if (!m[3] && iso(d) < hoy()) d = new Date(a + 1, m[2] - 1, m[1]); r.fecha = iso(d); });
  saca(new RegExp(`\\s(?:el )?(\\d{1,2}) de (${MESES.join('|')})(?=[\\s,])`, 'i'), m => {
    const a = deIso(hoy()).getFullYear(), k = MESES.indexOf(m[2].toLowerCase()); let d = new Date(a, k, m[1]); if (iso(d) < hoy()) d = new Date(a + 1, k, m[1]); r.fecha = iso(d); });
  if (!r.fecha) saca(/\sel (?:d[ií]a )?(\d{1,2})(?=\s*$|,)/i, m => { const n = +m[1]; if (n < 1 || n > 31) return false; let f = hoy(); for (let i = 0; i < 62 && deIso(f).getDate() !== n; i++) f = sumarDias(f, 1); r.fecha = f; });
  if (!r.fecha) saca(new RegExp(`\\s(?:el |este |pr[oó]ximo )?${D}(?=[\\s,])`, 'i'), m => { r.fecha = prox(nd(m[1])); });
  if (r.hora && !r.fecha) { const a = new Date(); r.fecha = r.hora > `${dos(a.getHours())}:${dos(a.getMinutes())}` || a.getHours() < CORTE ? iso(a) : sumarDias(iso(a), 1); }
  t = t.replace(/\s+/g, ' ').replace(/\s,/g, ',').trim().replace(/^[,.-]+\s*|\s*[,-]+$/g, '');
  return {...r, titulo: t ? mayus(t) : ''};
}

/* ——— nube ——— sólo existe cuando la app se abre dentro de Claude. Afuera, todo queda en el teléfono. */
const Nube = {
  col: null, listo: false, cola: new Set(), enviando: false, t: 0,
  encolar(clave) { if (!this.col) return; this.cola.add(clave); clearTimeout(this.t); this.t = setTimeout(() => this.vaciar(), 700); },
  async vaciar() {
    if (this.enviando || !this.listo) return;
    this.enviando = true;
    for (const clave of [...this.cola]) {
      const r = S.recs[clave]; this.cola.delete(clave);
      if (!r?._m) continue;
      try { await this.col.doc(clave).set({...r, _k: clave}); this.fallos = 0; }
      catch (err) {
        if (err?.code === 'unavailable' && (this.fallos = (this.fallos || 0) + 1) < 4) { this.cola.add(clave); clearTimeout(this.t); this.t = setTimeout(() => this.vaciar(), 2500 * this.fallos + Math.random() * 800); }
        else { S.nube = 'error'; }
        break;
      }
    }
    this.enviando = false;
    if (this.cola.size && !this.fallos) this.vaciar();
  },
  async conectar() {
    if (!window.claude?.use) return;
    S.nube = 'conectando';
    try {
      const [db, user] = await Promise.all([claude.use('db'), claude.use('user')]);
      const yo = await user?.id?.();
      if (!db || !yo) { S.nube = 'local'; return pintarSiSePuede(); }
      this.col = db.collection('data/users/' + yo);   // espacio privado: nadie más lo puede leer
      const aviso = setTimeout(() => { if (!this.listo) { S.nube = 'demora'; pintarSiSePuede(); } }, 10000);
      this.col.onSnapshot(snap => {
        let hubo = false; const vistos = new Set();
        for (const d of snap.docs) {
          const r = d.data(), clave = r?._k; if (!clave || typeof r._m !== 'number') continue;
          vistos.add(clave);
          const local = S.recs[clave];
          if (!local || r._m > local._m) { const {_k, ...limpio} = r; S.recs[clave] = structuredClone(limpio); hubo = true; }
          else if (local._m > r._m) this.encolar(clave);
        }
        if (!snap.metadata.fromCache) {
          clearTimeout(aviso);
          const primera = !this.listo; this.listo = true; if (S.nube !== 'ok') { S.nube = 'ok'; hubo = true; }
          if (primera) for (const [k, r] of Object.entries(S.recs)) if (r._m && !vistos.has(k)) this.encolar(k);
          if (this.cola.size) this.encolar([...this.cola][0]);
        }
        if (hubo) { S.cambiado++; ui.ult = null; persistir(); aplicarTema(); pintarSiSePuede(); }
      }, () => { clearTimeout(aviso); S.nube = 'error'; this.col = null; pintarSiSePuede(); });
    } catch { S.nube = 'local'; }
  },
};
const NUBE_TXT = {local: 'Guardado en este teléfono', conectando: 'Conectando con tu cuenta', demora: 'Sin conexión: se guarda acá y se sube después', ok: 'Guardado en tu cuenta de Claude', error: 'No se pudo subir: queda guardado acá'};

/* ——— repaso espaciado (cajas de Leitner) ——— */
const ESPERA = [0, 1, 3, 7, 16, 35];
function responderCarta(id, bien) {
  const c = uno('carta', id) || {caja: 0}, caja = bien ? Math.min(c.caja + 1, 5) : 0;
  guardar('carta', id, {caja, vuelve: sumarDias(hoy(), ESPERA[caja]), n: (c.n || 0) + 1}, {callado: true});
  const d = dia(hoy()); guardarDia(hoy(), {quiz: [d.quiz[0] + (bien ? 1 : 0), d.quiz[1] + 1]}, {callado: true});
  return caja;
}
const tocaRepasar = () => todos('carta').filter(c => c.vuelve <= hoy());
const capsulaDelDia = (f = hoy()) => CAPSULAS[((diasEntre('2026-12-21', f) * 7) % CAPSULAS.length + CAPSULAS.length) % CAPSULAS.length];
function mezclar(a, semilla = Math.random()) {
  const r = [...a]; let s = Math.floor(semilla * 2147483646) + 1;
  for (let i = r.length - 1; i > 0; i--) { s = (s * 48271) % 2147483647; const j = s % (i + 1); [r[i], r[j]] = [r[j], r[i]]; }
  return r;
}
