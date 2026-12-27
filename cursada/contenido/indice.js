// Une todo el contenido y arma el índice de tareas que usan el repaso y el simulacro.
import u1a from './prog2-u1a.js';
import u1b from './prog2-u1b.js';
import u23 from './prog2-u2u3.js';
import u4, { SIM as SIM_P2 } from './prog2-u4.js';
import * as bd from './bd.js';
import { PASOS } from './pasos.js';
import { VIDA } from './vida.js';
import { EXTRAS } from './extras.js';

const p2 = Object.fromEntries([...u1a, ...u1b, ...u23, ...u4].map(l => [l.id, l]));
const b = Object.fromEntries(bd.LECCIONES.map(l => [l.id, l]));
const L = (o, ...ids) => ids.map(i => o[i]);

export const MATERIAS = {
  p2: { id:'p2', nombre:'Programación II', corto:'Prog. II', lenguaje:'C#', unidades:[
    { n:1, nombre:'Programación orientada a objetos', lecciones:L(p2,'cs1','cs2','cs3','cs4','cs5','cs6','cs7','cs8') },
    { n:2, nombre:'Principios SOLID', lecciones:L(p2,'cs9','cs10') },
    { n:3, nombre:'Estructuras de datos', lecciones:L(p2,'cs11','cs12') },
    { n:4, nombre:'Patrones de diseño', lecciones:L(p2,'cs13','cs14') },
    { n:5, nombre:'Proyecto integrador', lecciones:L(p2,'cs15') } ] },
  bd: { id:'bd', nombre:'Base de Datos I', corto:'BD I', lenguaje:'PostgreSQL', unidades:[
    { n:1, nombre:'Introducción', lecciones:L(b,'bd1') },
    { n:2, nombre:'Consultas', lecciones:L(b,'bd2','bd3','bd4','bd5') },
    { n:3, nombre:'Diseño de tablas', lecciones:L(b,'bd6','bd7','bd8') },
    { n:4, nombre:'Transacciones', lecciones:L(b,'bd9') },
    { n:5, nombre:'Programar en la base', lecciones:L(b,'bd10') },
    { n:6, nombre:'Rendimiento', lecciones:L(b,'bd11') },
    { n:7, nombre:'Caso integrador', lecciones:L(b,'bd12') } ] }
};

// Temas que se desbloquean al terminar materias ("requiere")
Object.assign(MATERIAS, EXTRAS);

export const LECCIONES = {};   // id -> lección
export const TAREAS = {};      // id -> tarea
const uDeSimBD = n => MATERIAS.bd.unidades.find(u => u.lecciones.some(l => l.id === 'bd' + n)).n;

for (const m of Object.values(MATERIAS)) for (const u of m.unidades) for (const l of u.lecciones) {
  const v = VIDA[l.id]; if (v) { l.body = [...l.body, ...v.body]; l.tasks = [...l.tasks, ...v.tasks.map(t => ({ ...t, vida:true }))]; }
  Object.assign(l, { materia:m.id, unidad:u.n }); LECCIONES[l.id] = l;
  l.tasks.forEach((t, i) => { Object.assign(t, { id:l.id + '.' + i, leccion:l.id, materia:m.id, unidad:u.n, hints:t.hints || (t.hint ? [t.hint] : []), pasos:t.pasos || PASOS[l.id + '.' + i] || [] }); TAREAS[t.id] = t; });
}
const vf = (t, id, materia, unidad) => {
  const r = { ...t, t:'mcq', vf:t.t === 'vf', opts:t.t === 'vf' ? ['Verdadero','Falso'] : t.opts, id, materia, unidad, hints:[], sim:true };
  if (r.vf) r.q = r.q.replace(/^Verdadero o Falso:\s*/, '');
  TAREAS[id] = r;
};
SIM_P2.forEach((t, i) => vf(t, 'sp.' + i, 'p2', t.u));
bd.SIM.forEach((t, i) => vf(t, 'sb.' + i, 'bd', uDeSimBD(t.u)));
export const leccionesDe = m => MATERIAS[m].unidades.flatMap(u => u.lecciones);
