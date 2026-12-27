// Cliente del worker de PostgreSQL + corrector de ejercicios de SQL.
import { BASES } from '../contenido/bd-datos.js';
const TIEMPO_MAX = 10000;

export class Motor {
  #w = null; #listo = null; #n = 0; #pend = new Map(); #cola = Promise.resolve();
  #arrancar() {
    this.#w = new Worker(new URL('./sql-worker.js', import.meta.url), { type: 'module' });
    this.#listo = new Promise((ok, no) => {
      this.#w.onmessage = ({ data: m }) => { if (m.listo) return ok(); const p = this.#pend.get(m.id); this.#pend.delete(m.id); if (p) m.falla ? p.no(new Error(m.falla)) : p.ok(m.r); };
      this.#w.onerror = e => no(new Error(e.message || 'No pude iniciar PostgreSQL'));
    });
  }
  matar() { this.#w?.terminate(); this.#w = null; }
  get vivo() { return !!this.#w; }
  // Las tareas van en fila: hay una sola conexión.
  pedir(pasos) { const r = this.#cola.then(() => this.#pedir(pasos)); this.#cola = r.catch(() => {}); return r; }
  async #pedir(pasos) {
    if (!this.#w) this.#arrancar();
    try { await this.#listo; } catch (e) { this.matar(); throw e; }
    const id = ++this.#n;
    return new Promise((ok, no) => {
      const reloj = setTimeout(() => { this.#pend.delete(id); this.matar(); no(new Error('TIEMPO')); }, TIEMPO_MAX);
      this.#pend.set(id, { ok: x => { clearTimeout(reloj); ok(x); }, no: e => { clearTimeout(reloj); no(e); } });
      this.#w.postMessage({ id, pasos });
    });
  }
}
export const motor = new Motor();
export const msgTiempo = 'La consulta tardó más de 10 segundos y la corté. ¿Falta la condición de un JOIN o es una recursión sin fin?';

export async function ejecutar(sql, { ds = 'vacia', antes = '', despues = '' } = {}) {
  const pasos = [{ reset: BASES[ds].sql + '\n' + antes }, { sql }];
  if (despues) pasos.push({ rollback: true }, { sql: despues });
  const r = await motor.pedir(pasos);
  return [...r[1], ...(despues ? r[3] : [])];
}

const norm = v => v === null ? '∅' : typeof v === 'boolean' ? (v ? 't' : 'f') : /^-?\d+(\.\d+)?$/.test(String(v)) ? String(Math.round(Number(v) * 100) / 100) : String(v);
const fila = f => f.map(norm).join(' ¦ ');
const linda = s => '(' + s.split(' ¦ ').map(x => x === '∅' ? 'NULL' : x).join(', ') + ')';

function comparar(tuyo, esp, ordenada) {
  if (!tuyo || !tuyo.columnas.length) return 'Tu script no termina en una consulta que devuelva filas (SELECT).';
  if (tuyo.columnas.length !== esp.columnas.length) return `Tu resultado tiene ${tuyo.columnas.length} columna(s) y se piden ${esp.columnas.length}.`;
  const a = tuyo.filas.map(fila), b = esp.filas.map(fila), resto = [...b], sobran = [];
  for (const x of a) { const i = resto.indexOf(x); i < 0 ? sobran.push(x) : resto.splice(i, 1); }
  if (sobran.length || resto.length) return [`Devolviste ${a.length} fila(s) y se esperaban ${b.length}.`, resto.length ? 'Falta, por ejemplo: ' + linda(resto[0]) : '', sobran.length ? 'Sobra, por ejemplo: ' + linda(sobran[0]) : ''].filter(Boolean).join('\n');
  if (ordenada && a.join('\n') !== b.join('\n')) return 'Las filas son las correctas, pero no están en el orden pedido.';
  return null;
}
const sinComentarios = s => s.replace(/--.*$/gm, '').replace(/\/\*[\s\S]*?\*\//g, '');

export async function corregir(t, codigo) {
  if (!sinComentarios(codigo).trim()) return { ok: false, msg: 'Todavía no escribiste nada.' };
  const faltas = [...(t.need || []).filter(([re]) => !new RegExp(re, 'i').test(sinComentarios(codigo))), ...(t.no || []).filter(([re]) => new RegExp(re, 'i').test(sinComentarios(codigo)))].map(x => x[1]);
  let muestra = null;
  // Dos vueltas: con los datos visibles y con una variante. El que "adivina" el resultado falla en la segunda.
  for (const variante of ['', BASES[t.ds].variante].filter((v, i) => i === 0 || v)) {
    const ini = { reset: BASES[t.ds].sql + '\n' + variante + '\n' + (t.antes || '') };
    const probar = c => [ini, { sql: c }, { rollback: true }, ...(t.probe || []).map(sql => ({ sql })), ...(t.plan ? [{ sql: t.plan.sql }] : [])];
    const mio = await motor.pedir(probar(codigo)), bien = await motor.pedir(probar(t.solution));
    muestra ??= mio[1];
    const err = mio[1].find(x => x.error); if (err) return { ok: false, res: mio[1] };
    const pre = variante ? 'Con los datos que ves da bien, pero al cambiar los datos deja de funcionar.\n' : '';
    if (t.plan) { const plan = mio.at(-1)[0].filas.map(f => f[0]).join('\n'); if (plan.includes(t.plan.no)) return { ok: false, res: mio[1], msg: t.plan.msg + '\n' + plan }; }
    else if (t.probe) for (let i = 0; i < t.probe.length; i++) {
      const a = mio[3 + i][0], b = bien[3 + i][0], q = 'Prueba: ' + t.probe[i] + '\n';
      if (a.error && !b.error) return { ok: false, res: mio[1], msg: pre + q + 'Tendría que funcionar, pero da error: ' + a.error.msg };
      if (!a.error && b.error) return { ok: false, res: mio[1], msg: pre + q + 'La base tendría que rechazarlo, y lo dejó pasar.' };
      if (!a.error && b.columnas.length) { const d = comparar(a, b, false); if (d) return { ok: false, res: mio[1], msg: pre + q + d }; }
    } else { const d = comparar(mio[1].at(-1), bien[1].at(-1), t.ordered); if (d) return { ok: false, res: muestra, msg: pre + d }; }
  }
  return { ok: !faltas.length, faltas, res: muestra };
}

const AYUDA = { '42P01': 'Esa tabla no existe en esta base. Revisá el nombre en el esquema.', '42703': 'Esa columna no existe. ¿Está bien escrita? Los textos van entre comillas simples; las dobles son para nombres.', '42601': 'Error de sintaxis. Suele estar justo antes del lugar marcado: una coma de más, un paréntesis sin cerrar o las cláusulas en otro orden.', '42803': 'Agrupaste, y esa columna no está en el GROUP BY ni dentro de una agregación. O usaste una agregación en el WHERE: eso va en HAVING.', '42702': 'Ese nombre está en más de una tabla: ponele el alias adelante (e.nombre).', '21000': 'La subconsulta devolvió varias filas donde se esperaba un solo valor. ¿Querías IN?', '23505': 'Ese valor ya existe y la columna es PRIMARY KEY o UNIQUE.', '23503': 'Clave foránea: apunta a algo que no existe, o querés borrar algo que otros referencian.', '23502': 'La columna es NOT NULL y no recibió valor.', '23514': 'Una restricción CHECK rechazó el valor.', '25P02': 'La transacción ya falló y está abortada. Hasta que hagas ROLLBACK, rechaza todo.', '42883': 'No existe esa función u operador para esos tipos.', '42P07': 'Ya existe una tabla o índice con ese nombre.', '42723': 'Ya existe una función con ese nombre: usá CREATE OR REPLACE.', '22P02': 'El texto no se puede convertir al tipo de la columna.', '42804': 'Los tipos no coinciden.', 'P0001': 'Lo lanzó un RAISE EXCEPTION.', '2F005': 'La función terminó sin ejecutar un RETURN.', '22012': 'División por cero.', '2BP01': 'Otros objetos dependen de este. Con CASCADE se borran también esas dependencias.' };
export const ayudaError = c => AYUDA[c] || '';
