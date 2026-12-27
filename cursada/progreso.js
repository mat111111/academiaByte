// Progreso del alumno. En la app de Windows se guarda en un archivo (ver principal.cjs);
// abierto en un navegador, en localStorage.
const VACIO = { v: 1, tareas: {}, cartas: {}, borradores: {}, examenes: [], dias: {}, talleres: {}, reto: null, festejos: {}, color: '' };
let P = structuredClone(VACIO), reloj = null;
const puente = window.cursada;

export async function cargar() {
  let t = null;
  try { t = puente ? await puente.leer() : localStorage.getItem('progreso'); } catch {}
  if (t) try { P = { ...structuredClone(VACIO), ...JSON.parse(t) }; } catch {}
}
const texto = () => JSON.stringify(P);
export function guardarYa() { clearTimeout(reloj); reloj = null; try { puente ? puente.guardar(texto()) : localStorage.setItem('progreso', texto()); } catch {} }
export const guardar = () => { clearTimeout(reloj); reloj = setTimeout(guardarYa, 400); };
addEventListener('pagehide', guardarYa);

export const datos = () => P;
export const exportar = () => JSON.stringify(P, null, 1);
export function importar(t) { const x = JSON.parse(t); if (!x || typeof x.tareas !== 'object' || typeof x.cartas !== 'object') throw new Error('No es un respaldo de Cursada'); P = { ...structuredClone(VACIO), ...x }; guardarYa(); }
export function borrarTodo() { P = structuredClone(VACIO); guardarYa(); }

export const hoy = (d = new Date()) => d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0');
const sumar = n => { const d = new Date(); d.setDate(d.getDate() + n); return hoy(d); };

// --- Repaso espaciado (cajas de Leitner): cada acierto agranda el intervalo; un error vuelve a empezar ---
const DIAS = [1, 3, 7, 16, 35, 75];
export function anotar(id, bien) {
  const c = P.cartas[id];
  // Acertar algo que no tocaba repasar no adelanta la caja: lo que fija es recordarlo después de un tiempo.
  if (!c) P.cartas[id] = bien ? { caja: 1, toca: sumar(DIAS[1]), b: 1, m: 0 } : { caja: 0, toca: sumar(DIAS[0]), b: 0, m: 1 };
  else if (!bien) { c.caja = 0; c.toca = sumar(DIAS[0]); c.m++; }
  else { c.b++; if (c.toca <= hoy()) { c.caja = Math.min(c.caja + 1, DIAS.length - 1); c.toca = sumar(DIAS[c.caja]); } }
  sumarActividad();
}
// Un ejercicio, o un archivo terminado del proyecto. Es lo que cuenta para el reto.
export function sumarActividad() { P.dias[hoy()] = (P.dias[hoy()] || 0) + 1; guardar(); dispatchEvent(new Event('actividad')); }
export const pendientes = () => Object.entries(P.cartas).filter(([, c]) => c.toca <= hoy()).sort((a, b) => a[1].caja - b[1].caja || (a[1].toca < b[1].toca ? -1 : 1)).map(x => x[0]);

export function resolver(id, primera) { P.tareas[id] ??= { primera, f: hoy() }; guardar(); }
export const hecha = id => P.tareas[id];
export const borrador = (id, t) => { if (t === undefined) return P.borradores[id]; if (t === null) delete P.borradores[id]; else P.borradores[id] = t; guardar(); };
export function sumarExamen(e) { P.examenes.unshift(e); P.examenes.length = Math.min(P.examenes.length, 60); guardar(); }
export function estadoLeccion(l) { const n = l.tasks.length, h = l.tasks.filter(t => P.tareas[t.id]).length; return { n, h, lista: h === n, primera: l.tasks.filter(t => P.tareas[t.id]?.primera).length }; }
