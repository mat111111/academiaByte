// Lo que solo hace falta en la versión para navegador: editor simple para pantallas táctiles, descarga de proyectos y avisos.
import * as CS from './motores/cs.js';
export const WEB = !window.cursada, TACTIL = matchMedia('(pointer:coarse)').matches, MAC = /Mac|iPhone|iPad/.test(navigator.platform || navigator.userAgent);
export const CORRER = MAC && WEB ? '⌘ + Enter' : 'Ctrl + Enter';

// ---------- Editor para el dedo ----------
// Monaco está pensado para teclado y mouse. En celular y tablet va un cuadro de texto común, con los símbolos de C# y SQL a mano.
const SIMBOLOS = { cs: ['⇥', '{ }', '( )', '[ ]', ';', '"', '=>', '=', '<', '>', '$', '.', '!', '&&', '||'], sql: ['( )', "'", ',', ';', '*', '=', '<', '>', '.', '_', '%', '--'] };
export function editorSimple(cont, { codigo, lenguaje, alCorrer, alCambiar, min, max, explicarLinea }) {
  cont.classList.add('simple'); cont.style.height = 'auto';
  cont.innerHTML = `<textarea spellcheck="false" autocapitalize="off" autocomplete="off" autocorrect="off" wrap="off" aria-label="${lenguaje === 'cs' ? 'Código C#' : 'Código SQL'}"></textarea><div class="simb">${explicarLinea ? '<button type="button" class="exl">¿Qué hace esta línea?</button>' : ''}${SIMBOLOS[lenguaje].map(s => `<button type="button" data-s="${s.replace('"', '&quot;')}">${s.replace('<', '&lt;')}</button>`).join('')}</div>`;
  const t = cont.querySelector('textarea'); t.value = codigo;
  const alto = () => { t.style.height = Math.min(max, Math.max(min, t.value.split('\n').length + 1)) * 24 + 20 + 'px'; }, cambio = () => { alto(); alCambiar?.(t.value); };
  // execCommand conserva el "deshacer" del sistema; si no está, se inserta a mano
  const poner = (x, atras = 0) => { t.focus(); if (!document.execCommand?.('insertText', false, x)) { t.setRangeText(x, t.selectionStart, t.selectionEnd, 'end'); cambio(); } if (atras) t.selectionStart = t.selectionEnd -= atras; };
  t.oninput = cambio; alto();
  t.onkeydown = e => {
    if ((e.metaKey || e.ctrlKey) && e.key === 'Enter') { e.preventDefault(); return alCorrer?.(); }
    if (e.key === 'Enter') { const l = t.value.slice(0, t.selectionStart).split('\n').at(-1), s = l.match(/^\s*/)[0] + (/[{(]\s*$/.test(l) ? '    ' : ''); if (s) { e.preventDefault(); poner('\n' + s); } }
  };
  cont.querySelector('.simb').onpointerdown = e => { const b = e.target.closest('button'); if (!b) return; e.preventDefault(); if (b.dataset.s) { const s = b.dataset.s; s === '⇥' ? poner('    ') : / /.test(s) ? poner(s.replace(' ', ''), 1) : poner(s); } };
  const ex = cont.querySelector('.exl'); if (ex) ex.onclick = () => { const i = t.value.slice(0, t.selectionStart).split('\n').length - 1; explicarLinea(t.value, i, ex.getBoundingClientRect()); };
  const sel = () => ({ isEmpty: () => t.selectionStart === t.selectionEnd });
  return { setValue: v => { t.value = v; cambio(); }, getValue: () => t.value, getSelection: sel, getModel: () => ({ getValueInRange: () => t.value.slice(t.selectionStart, t.selectionEnd), dispose() {} }), dispose() {} };
}

// ---------- Avance de la descarga del compilador ----------
if (WEB) {
  const c = document.createElement('div'); c.id = 'bajando'; c.hidden = true; c.setAttribute('role', 'status'); document.body.append(c);
  addEventListener('cs-avance', ({ detail: d }) => { c.hidden = !!d.listo; if (!d.listo) c.innerHTML = `<span>${d.texto}${d.parte < 1 ? ` · ${Math.round(d.parte * 100)}%` : '…'}</span><i style="width:${d.parte * 100}%"></i>`; });
}

// ---------- Proyecto guiado ----------
const CRC = Array.from({ length: 256 }, (_, n) => { for (let k = 0; k < 8; k++) n = n & 1 ? n >>> 1 ^ 0xEDB88320 : n >>> 1; return n >>> 0; });
export function zip(archivos) {   // un .zip sin comprimir: alcanza para archivos de texto y no necesita bibliotecas
  const te = new TextEncoder(), partes = [], dir = []; let o = 0;
  for (const [n, t] of Object.entries(archivos)) {
    const nom = te.encode(n), d = te.encode(t); let c = -1; for (const b of d) c = CRC[(c ^ b) & 255] ^ c >>> 8; c = (c ^ -1) >>> 0;
    const cab = [20, 0x800, 0, 0, 0x5A21], h = new DataView(new ArrayBuffer(30)); h.setUint32(0, 0x04034B50, true); cab.forEach((x, i) => h.setUint16(4 + i * 2, x, true)); h.setUint32(14, c, true); h.setUint32(18, d.length, true); h.setUint32(22, d.length, true); h.setUint16(26, nom.length, true);
    const k = new DataView(new ArrayBuffer(46)); k.setUint32(0, 0x02014B50, true); k.setUint16(4, 20, true); cab.forEach((x, i) => k.setUint16(6 + i * 2, x, true)); k.setUint32(16, c, true); k.setUint32(20, d.length, true); k.setUint32(24, d.length, true); k.setUint16(28, nom.length, true); k.setUint32(42, o, true);
    partes.push(h.buffer, nom, d); dir.push(k.buffer, nom); o += 30 + nom.length + d.length;
  }
  const largo = dir.reduce((a, x) => a + (x.byteLength ?? x.length), 0), n = Object.keys(archivos).length, f = new DataView(new ArrayBuffer(22)); f.setUint32(0, 0x06054B50, true); f.setUint16(8, n, true); f.setUint16(10, n, true); f.setUint32(12, largo, true); f.setUint32(16, o, true);
  return new Blob([...partes, ...dir, f.buffer], { type: 'application/zip' });
}
export function bajar(blob, nombre) { const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = nombre; document.body.append(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(a.href), 60000); }
export const NET = '10';
export async function proyectoWeb(op, id, archivos) {
  const nombre = id === 'app' ? 'MiKiosco' : 'MiSitioDocker', todo = {};
  if (op === 'compilar') return compilar(archivos);
  if (id === 'app') {
    for (const f of ['MiKiosco.csproj', 'Base.cs', 'wwwroot/index.html']) { const r = await fetch('proyecto/' + f); if (!r.ok) return { ok: false, msg: 'No pude bajar ' + f + '. ¿Hay internet?' }; todo[f] = (await r.text()).replaceAll('net{V}', 'net' + NET).replace('<UseAppHost>', '<RollForward>Major</RollForward>\n    <UseAppHost>'); }
    todo['.dockerignore'] = todo['.gitignore'] = 'bin/\nobj/\nkiosco.db*\n';
  } else todo['.gitignore'] = '.env\n';
  Object.assign(todo, archivos); bajar(zip(Object.fromEntries(Object.entries(todo).map(([k, v]) => [nombre + '/' + k, v]))), nombre + '.zip'); return { ok: true, carpeta: nombre + '.zip, en tus descargas' };
}
// Revisa las clases juntas con el compilador del navegador. De Base.cs alcanza con saber qué métodos tiene.
async function compilar(archivos) {
  const cs = Object.entries(archivos).filter(([n]) => n.endsWith('.cs')); let todo = '', linea = 0; const desde = [];
  for (const [n, t] of cs) { desde.push([linea, n]); todo += t + '\n'; linea += t.split('\n').length; }
  todo += 'public class Base { public Base(string archivo) { } public List<Dictionary<string, object>> Consultar(string sql, params object[] datos) => null; public int Ejecutar(string sql, params object[] datos) => 0; public int UltimoId() => 0; public T Transaccion<T>(Func<T> trabajo) => trabajo(); }';
  const r = await CS.revisar(todo); if (!r) return { ok: false, sinSDK: true };
  return { ok: !r.errores.length, errores: r.errores.map(e => { const [d, n] = desde.filter(x => x[0] < e.linea).at(-1); return { archivo: n, linea: e.linea - d, msg: e.msg }; }) };
}
