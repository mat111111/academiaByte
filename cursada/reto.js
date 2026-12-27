// El reto semanal: 7 días cumplidos = una recompensa. Cada día perdido baja un escalón y suma una multa.
// La app no cobra nada: solo lleva la cuenta de lo que te comprometiste a pagar.
import * as P from './progreso.js';
export const PREMIOS = [
 { n: 'Primera llama', color: '#C2410C', per: 'Una tarde libre, sin culpa y sin abrir la compu.' },
 { n: 'Mente de acero', color: '#475569', per: 'Elegís la película, y nadie discute.' },
 { n: 'Cazador de bugs', color: '#15803D', per: 'Una hora de tu juego preferido, con el celular en silencio.' },
 { n: 'Arquitecto', color: '#7C3AED', per: 'Dormís una hora más el domingo.' },
 { n: 'Guardián de datos', color: '#0E7490', per: 'Una salida a tomar aire por un lugar que no conozcas.' },
 { n: 'Medianoche', color: '#1E3A8A', per: 'Empezás esa serie que venís guardando.' },
 { n: 'Frambuesa', color: '#BE185D', per: 'Un día entero sin decir "tendría que estar estudiando".' },
 { n: 'Mes completo y más', color: '#A16207', per: 'Un regalo para vos, con lo que no pagaste en multas.' },
 { n: 'Bosque', color: '#166534', per: 'Una juntada con amigos: hoy no se estudia.' },
 { n: 'Coral', color: '#B91C1C', per: 'Aprendés algo que no tenga nada que ver con la carrera.' },
 { n: 'Ultravioleta', color: '#6D28D9', per: 'Una noche de música, sin pantallas.' },
 { n: 'Leyenda', color: '#0F766E', per: 'Le enseñás un tema a alguien: ya podés.' },
];
export const META = 7;
const dia = f => { const [a, m, d] = f.split('-').map(Number); return new Date(a, m - 1, d, 12); };
export const mas = (f, n) => { const d = dia(f); d.setDate(d.getDate() + n); return P.hoy(d); };
export const pesos = n => '$' + Math.round(n).toLocaleString('es-AR');
export const estado = () => P.datos().reto;
const nuevo = c => ({ meta: c.meta, monto: c.monto, destino: c.destino, inicio: P.hoy(), visto: mas(P.hoy(), -1), nivel: 0, semanas: 0, deuda: 0, pagado: 0, dias: {}, pagos: [], premios: [] });
export function empezar(c) { P.datos().reto = nuevo(c); P.guardarYa(); revisarHoy(); }
export function terminarReto() { const r = estado(); if (r) { r.fin = P.hoy(); P.guardarYa(); } }
export function configurar(c) { Object.assign(estado(), c); P.guardarYa(); }

// Repasa los días que pasaron desde la última vez, hasta ayer. Devuelve los perdidos, para avisar.
export function ponerAlDia(hoy = P.hoy()) {
  const r = estado(); if (!r || r.fin) return []; const perdidos = [];
  for (let f = mas(r.visto, 1); f < hoy; f = mas(f, 1)) {
    if (r.dias[f] !== 1) { r.dias[f] = -1; r.nivel = Math.max(0, r.nivel - 1); r.deuda += r.monto; perdidos.push(f); }
    r.visto = f;
  }
  if (perdidos.length) P.guardarYa(); return perdidos;
}
// Se llama después de cada ejercicio. Devuelve el premio si con el de hoy se llegó a 7.
export function revisarHoy(hoy = P.hoy()) {
  const r = estado(); if (!r || r.fin) return null; ponerAlDia(hoy);
  if (hoy <= r.visto || r.dias[hoy] === 1 || (P.datos().dias[hoy] || 0) < r.meta) return null;
  r.dias[hoy] = 1; r.nivel++; let p = null;
  if (r.nivel >= META) { p = r.semanas % PREMIOS.length; r.premios.push({ i: p, f: hoy }); r.semanas++; r.nivel = 0; }
  P.guardarYa(); return p === null ? { dia: true } : { premio: PREMIOS[p] };
}
export function pagar() { const r = estado(); if (!r?.deuda) return; r.pagos.unshift({ f: P.hoy(), m: r.deuda }); r.pagado += r.deuda; r.deuda = 0; P.guardarYa(); }
export const faltanHoy = () => { const r = estado(); return r && !r.fin ? Math.max(0, r.meta - (P.datos().dias[P.hoy()] || 0)) : 0; };
export const barraReto = r => `<div class="reto7" role="img" aria-label="${r.nivel} de 7 días">${Array.from({ length: META }, (_, i) => `<i class="${i < r.nivel ? 'si' : ''}"></i>`).join('')}<b aria-hidden="true">★</b></div>`;
