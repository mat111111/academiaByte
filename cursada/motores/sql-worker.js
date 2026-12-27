// PostgreSQL compilado a WebAssembly (PGlite) corriendo en un worker aparte:
// si una consulta se cuelga, se mata el worker y la app sigue viva.
import { PGlite } from '../vendor/pglite/index.js';
const texto = v => v;
const parsers = { 1082: texto, 1083: texto, 1114: texto, 1184: texto, 1186: texto, 20: texto, 114: texto, 3802: texto };
const db = await PGlite.create({ parsers });

// Separa un script en sentencias respetando comillas, $$ y comentarios.
export function separar(s) {
  const r = []; let ini = 0, i = 0;
  const cerrar = fin => { const t = s.slice(ini, fin); if (t.replace(/--.*$/gm, '').replace(/\/\*[\s\S]*?\*\//g, '').trim()) r.push({ sql: t, pos: ini }); };
  while (i < s.length) {
    const c = s[i];
    if (c === '-' && s[i + 1] === '-') { while (i < s.length && s[i] !== '\n') i++; continue; }
    if (c === '/' && s[i + 1] === '*') { const f = s.indexOf('*/', i + 2); i = f < 0 ? s.length : f + 2; continue; }
    if (c === "'" || c === '"') { i++; while (i < s.length) { if (s[i] === c) { if (s[i + 1] === c) { i += 2; continue; } break; } i++; } i++; continue; }
    if (c === '$') { const m = /^\$\w*\$/.exec(s.slice(i, i + 40)); if (m) { const f = s.indexOf(m[0], i + m[0].length); i = f < 0 ? s.length : f + m[0].length; continue; } }
    if (c === ';') { cerrar(i); ini = i + 1; }
    i++;
  }
  cerrar(s.length); return r;
}
const valor = v => v === null || v === undefined ? null : Array.isArray(v) ? '{' + v.join(',') + '}' : typeof v === 'object' ? JSON.stringify(v) : v;

async function script(sql) {
  const res = [];
  for (const { sql: st, pos } of separar(sql)) {
    const limpio = st.replace(/^(\s|--.*(\n|$)|\/\*[\s\S]*?\*\/)+/, ''), cmd = (/^[a-z]+(\s+(table|function|trigger|index|or\s+replace\s+function|view|schema))?/i.exec(limpio)?.[0] || '').toUpperCase();
    try {
      const x = (await db.exec(st, { rowMode: 'array', parsers })).at(-1);
      res.push({ cmd, columnas: x?.fields?.map(f => f.name) || [], filas: (x?.rows || []).map(f => f.map(valor)), afectadas: x?.affectedRows ?? 0 });
    } catch (e) {
      const p = e.position ? pos + Number(e.position) - 1 : pos + st.length - limpio.length;
      res.push({ cmd, error: { msg: e.message, codigo: e.code || '', detalle: e.detail || '', pista: e.hint || '', linea: sql.slice(0, p).split('\n').length } });
      return res;
    }
  }
  return res;
}
const limpiar = async () => { await db.exec('ROLLBACK'); await db.exec('RESET ALL; DEALLOCATE ALL; DROP SCHEMA public CASCADE; CREATE SCHEMA public;'); };

onmessage = async ({ data: { id, pasos } }) => {
  const r = [];
  try {
    for (const p of pasos) {
      if (p.reset !== undefined) { await limpiar(); if (p.reset) await db.exec(p.reset); r.push(null); }
      else if (p.rollback) { await db.exec('ROLLBACK'); r.push(null); }
      else r.push(await script(p.sql));
    }
    postMessage({ id, r });
  } catch (e) { postMessage({ id, falla: e.message }); }
};
postMessage({ listo: true });
