// Piezas de interfaz compartidas: editores, tablas de resultados, consola y bloques de lección.
import * as CS from './motores/cs.js';
import * as SQL from './motores/sql.js';
import { SESIONES } from './contenido/sesiones.js';
import { explicarPre, explicarEditor, explicarEn } from './explicador.js';
import { WEB, TACTIL, editorSimple } from './web.js';

export const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
export const el = (html) => { const t = document.createElement('template'); t.innerHTML = html.trim(); return t.content.firstElementChild; };
export const barajar = a => { a = [...a]; for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
let ra; export function aviso(t) { const a = document.getElementById('aviso'); a.textContent = t; a.classList.add('ver'); clearTimeout(ra); ra = setTimeout(() => a.classList.remove('ver'), 3200); }

// ---------- Monaco ----------
export const monacoListo = new Promise((ok, no) => {
  window.MonacoEnvironment = { getWorkerUrl: () => new URL('vendor/monaco/vs/base/worker/workerMain.js', location.href).href };
  window.require.config({ paths: { vs: 'vendor/monaco/vs' }, 'vs/nls': { availableLanguages: { '*': 'es' } } });
  window.require(['vs/editor/editor.main'], () => {
    const tema = (base, c, r) => ({ base, inherit: true, rules: r, colors: c });
    monaco.editor.defineTheme('cursada-claro', tema('vs', { 'editor.background': '#F8FAFC', 'editor.foreground': '#17202E', 'editorLineNumber.foreground': '#7A8799', 'editor.lineHighlightBackground': '#EEF2F7', 'editorGutter.background': '#F8FAFC' },
      [{ token: 'comment', foreground: '4F6B57' }, { token: 'keyword', foreground: '2B4FB3' }, { token: 'string', foreground: '9A3B12' }, { token: 'string.sql', foreground: '9A3B12' }, { token: 'number', foreground: '0B6B66' }, { token: 'predefined.sql', foreground: '7A3E9D' }, { token: 'operator.sql', foreground: '3B4A5E' }]));
    monaco.editor.defineTheme('cursada-oscuro', tema('vs-dark', { 'editor.background': '#151B24', 'editor.foreground': '#E6EBF2', 'editorLineNumber.foreground': '#76859A', 'editor.lineHighlightBackground': '#1C2430', 'editorGutter.background': '#151B24' },
      [{ token: 'comment', foreground: '8FB39A' }, { token: 'keyword', foreground: '94B4FF' }, { token: 'string', foreground: 'F0A987' }, { token: 'string.sql', foreground: 'F0A987' }, { token: 'number', foreground: '6FD3C8' }, { token: 'predefined.sql', foreground: 'D0A6EA' }, { token: 'operator.sql', foreground: 'C3CEDC' }]));
    window.aplicarTema(); ok(monaco);
  }, no);
});
const vivos = new Set();
export function soltarEditores() { for (const e of vivos) { e.getModel()?.dispose(); e.dispose(); } vivos.clear(); }

let nm = 0;
export async function editor(cont, { codigo, lenguaje, alCorrer, alCambiar, fijo = false, min = 3, max = 30, explica = true }) {
  if (WEB && lenguaje === 'cs') CS.estado();   // en la web el compilador se baja recién cuando hace falta
  if (WEB && TACTIL) {
    if (!fijo) return editorSimple(cont, { codigo, lenguaje, alCorrer, alCambiar, min, max: Math.min(max, 26), explicarLinea: explica && ((src, i, b) => explicarEn(src, lenguaje, i, b)) });
    const p = el('<pre class="cod"></pre>'); cont.replaceWith(p); p.textContent = codigo; colorear(p, codigo, lenguaje); explicarPre(p, codigo, lenguaje); return null;
  }
  await monacoListo; await document.fonts.ready;
  if (!cont.isConnected) return null;
  const modelo = monaco.editor.createModel(codigo, lenguaje === 'cs' ? 'csharp' : 'sql', monaco.Uri.parse('file:///ed' + (++nm) + (lenguaje === 'cs' ? '.cs' : '.sql')));
  const ed = monaco.editor.create(cont, { model: modelo, automaticLayout: true, fontFamily: '"JetBrains Mono", Consolas, monospace', fontSize: 14, lineHeight: 21, fontLigatures: false, minimap: { enabled: false }, scrollBeyondLastLine: false, tabSize: lenguaje === 'cs' ? 4 : 2, readOnly: fijo,
    lineNumbersMinChars: 3, folding: false, renderLineHighlight: fijo ? 'none' : 'line', overviewRulerLanes: 0, padding: { top: 10, bottom: 10 }, scrollbar: { alwaysConsumeMouseWheel: false, verticalScrollbarSize: 10 }, fixedOverflowWidgets: true, contextmenu: false, wordWrap: 'on', wrappingIndent: 'indent', stickyScroll: { enabled: false }, bracketPairColorization: { enabled: false }, unicodeHighlight: { ambiguousCharacters: false }, ariaLabel: lenguaje === 'cs' ? 'Código C#' : 'Código SQL', tabFocusMode: false });
  vivos.add(ed); if (explica) explicarEditor(ed, lenguaje);
  const alto = () => { cont.style.height = Math.min(max * 21 + 20, Math.max(min * 21 + 20, ed.getContentHeight())) + 'px'; };
  ed.onDidContentSizeChange(alto); alto();
  if (alCambiar) modelo.onDidChangeContent(() => alCambiar(modelo.getValue()));
  if (lenguaje === 'cs' && !fijo) subrayar(modelo);
  // onKeyDown y no addCommand: con varios editores en pantalla, addCommand dispara siempre el último.
  if (alCorrer) ed.onKeyDown(e => { if ((e.ctrlKey || e.metaKey) && e.keyCode === monaco.KeyCode.Enter) { e.preventDefault(); e.stopPropagation(); alCorrer(); } });
  return ed;
}
// Subraya los errores mientras escribís: le pregunta al compilador cuando frenás casi un segundo.
function subrayar(modelo) {
  let r; modelo.onDidChangeContent(() => { clearTimeout(r); r = setTimeout(async () => {
    if (modelo.isDisposed()) return;
    const v = modelo.getVersionId(); let e; try { e = await CS.revisar(modelo.getValue()); } catch { return; }
    if (!e || modelo.isDisposed() || modelo.getVersionId() !== v) return;
    const m = (x, severity) => ({ severity, message: x.msg + (CS.ayudaError(x.codigo) ? '\n' + CS.ayudaError(x.codigo) : ''), code: x.codigo, startLineNumber: x.linea, startColumn: x.col, endLineNumber: x.linea2, endColumn: Math.max(x.col2, x.linea === x.linea2 ? x.col + 1 : 1) });
    monaco.editor.setModelMarkers(modelo, 'cs', [...e.errores.map(x => m(x, 8)), ...e.avisos.map(x => m(x, 4))]);
  }, 800); });
}
export async function colorear(pre, codigo, lang) { await monacoListo; const h = await monaco.editor.colorize(codigo, lang === 'sql' ? 'sql' : 'csharp', { tabSize: 4 }); pre.innerHTML = h; }

// ---------- Salidas ----------
export function tablaHTML(r, tope = 200) {
  if (!r.columnas.length) return `<p class="cmd">${esc(r.cmd)}${/INSERT|UPDATE|DELETE/.test(r.cmd) ? `: ${r.afectadas} fila(s)` : ' ✓'}</p>`;
  if (r.columnas.length === 1 && r.columnas[0] === 'QUERY PLAN') return `<pre class="plan">${esc(r.filas.map(f => f[0]).join('\n'))}</pre>`;
  return `<div class="desliza"><table class="res"><thead><tr>${r.columnas.map(c => `<th>${esc(c)}</th>`).join('')}</tr></thead><tbody>${r.filas.slice(0, tope).map(f => `<tr>${f.map(v => v === null ? '<td class="nulo">NULL</td>' : `<td${/^-?\d+(\.\d+)?$/.test(v) ? ' class="num"' : ''}>${esc(v)}</td>`).join('')}</tr>`).join('')}</tbody></table></div><p class="cant">${r.filas.length} fila${r.filas.length === 1 ? '' : 's'}${r.filas.length > tope ? ` (se muestran ${tope})` : ''}</p>`;
}
export function sqlHTML(res) {
  return res.map(r => r.error ? `<div class="err"><b>Error en la línea ${r.error.linea}:</b> ${esc(r.error.msg)}${r.error.detalle ? '<br>' + esc(r.error.detalle) : ''}${SQL.ayudaError(r.error.codigo) ? `<p>${SQL.ayudaError(r.error.codigo)}</p>` : ''}</div>` : tablaHTML(r)).join('');
}
export const csErroresHTML = es => `<div class="err"><b>No compila.</b><ul>${es.slice(0, 6).map(e => `<li>Línea ${e.linea}: ${esc(e.msg)}${CS.ayudaError(e.codigo) ? `<br><i>${CS.ayudaError(e.codigo)}</i>` : ''}</li>`).join('')}</ul></div>`;
// Qué mostrar si falta el .NET SDK (en la web: si no se pudo bajar el compilador)
export const SIN_SDK = WEB ? '<div class="nota warn"><b>No pude abrir el compilador de C#</b><div><p>La primera vez se baja de internet (unos 7 MB). Revisá la conexión y probá de nuevo. Necesita Safari 16.4 o más nuevo.</p><button class="mini buscar-sdk">Probar de nuevo</button></div></div>' : `<div class="nota warn"><b>Falta el .NET SDK</b><div><p>Para ejecutar C# hace falta el compilador oficial de Microsoft. Es gratis, lo vas a usar también para cursar, y se instala una sola vez.</p><ol><li><a href="https://dotnet.microsoft.com/es-es/download" target="_blank">Abrí la página de descarga</a> y bajá el <b>SDK de .NET</b> para Windows x64 (no el "Runtime").</li><li>Instalalo con las opciones que vienen puestas.</li><li>Volvé acá y tocá el botón.</li></ol><button class="mini buscar-sdk">Ya lo instalé, buscarlo</button></div></div>`;
document.addEventListener('click', async e => { const b = e.target.closest('.buscar-sdk'); if (!b) return; b.disabled = true; b.textContent = 'Buscando…'; const x = await CS.estado(true); if (x.ok) { b.closest('.nota').outerHTML = `<p class="bien">Listo: .NET ${esc(x.version)}. Ya podés ejecutar C#.</p>`; } else { b.disabled = false; b.textContent = WEB ? 'Probar de nuevo' : 'Ya lo instalé, buscarlo'; aviso(x.motivo || 'Todavía no lo encuentro'); } });
export function csHTML(r) {
  if (r.sinSDK) return SIN_SDK;
  if (r.errores.length) return csErroresHTML(r.errores);
  return (r.salida ? `<pre class="cons">${esc(r.salida.replace(/\n$/, ''))}</pre>` : r.falla || r.msg ? '' : '<p class="cmd">Terminó sin imprimir nada.</p>') + (r.falla ? `<div class="err"><b>Excepción sin atrapar.</b> ${esc(r.falla)}</div>` : '') + (r.msg ? `<div class="err">${esc(r.msg)}</div>` : '');
}
export async function correrEn(sal, lenguaje, codigo, op) {
  sal.hidden = false; sal.innerHTML = '<p class="cmd">Ejecutando…</p>';
  try { sal.innerHTML = lenguaje === 'cs' ? csHTML(await CS.ejecutar(codigo)) : sqlHTML(await SQL.ejecutar(codigo, op)); }
  catch (e) { sal.innerHTML = `<div class="err">${esc(e.message === 'TIEMPO' ? SQL.msgTiempo : e.message)}</div>`; }
}

// ---------- Bloques de lección ----------
export function bloque(b) {
  const [t, a, c, d] = b;
  if (t === 'p') return el(`<p>${a}</p>`);
  if (t === 'h') return el(`<h2>${a}</h2>`);
  if (t === 'ul' || t === 'ol') return el(`<${t}>${a.map(x => `<li>${x}</li>`).join('')}</${t}>`);
  if (['key', 'warn', 'tip', 'info'].includes(t)) return el(`<aside class="nota ${t}"><b>${{ key: 'La idea clave', warn: 'Cuidado', tip: 'Consejo', info: 'Para saber' }[t]}</b><div>${a}</div></aside>`);
  if (t === 'table') return el(`<div class="desliza"><table class="info"><thead><tr>${a.map(x => `<th>${x}</th>`).join('')}</tr></thead><tbody>${c.map(f => `<tr>${f.map(x => `<td>${x}</td>`).join('')}</tr>`).join('')}</tbody></table></div>`);
  if (t === 'code') return a === 'sql' || a === 'cs' ? codigoVivo(a, c, d || {}) : codigoFijo(a, c, d || {});
  if (t === 'armar') return el(`<div class="armar" data-taller="${a}"></div>`);   // lo completa app.js
  if (t === 'etapas') return etapas(a, c);
  if (t === 'lista') return listaPasos(a);
  if (t === 'sesiones') return sesiones();
  return el('<div></div>');
}

function codigoFijo(lang, codigo, op) { const n = el(`<figure class="vivo"><figcaption><span>${op.title || ''}</span></figcaption><pre class="cod"></pre></figure>`), p = n.querySelector('pre'); p.textContent = codigo; explicarPre(p, codigo, lang); return n; }
function codigoVivo(lang, codigo, op) {
  const l = lang === 'sql' ? 'sql' : 'cs';
  const n = el(`<figure class="vivo"><figcaption><span>${op.title || ''}</span>${op.run ? '<button class="mini reset" hidden>Volver al original</button><button class="mini correr">Ejecutar</button>' : ''}</figcaption><div class="ed"></div><div class="sal" hidden aria-live="polite"></div></figure>`);
  const sal = n.querySelector('.sal'); let ed = null, valor = codigo;
  const correr = () => correrEn(sal, l, valor, { ds: op.ds, despues: op.despues });
  queueMicrotask(async () => { ed = await editor(n.querySelector('.ed'), { codigo, lenguaje: l, alCorrer: correr, fijo: !op.run, max: 60, alCambiar: v => { valor = v; if (op.run) n.querySelector('.reset').hidden = v === codigo; } }); });
  if (op.run) { n.querySelector('.correr').onclick = correr; n.querySelector('.reset').onclick = () => { ed?.setValue(codigo); sal.hidden = true; }; }
  return n;
}

function pasos(n, total, dibujar) {
  let i = 0; const at = n.querySelector('.atras'), ad = n.querySelector('.adelante');
  const ir = k => { i = Math.max(0, Math.min(total - 1, k)); at.disabled = i === 0; ad.disabled = i === total - 1; n.querySelector('.cual').textContent = (i + 1) + ' de ' + total; dibujar(i); };
  at.onclick = () => ir(i - 1); ad.onclick = () => ir(i + 1); ir(0);
}
const mandos = '<div class="mandos"><button class="mini atras">Anterior</button><span class="cual"></span><button class="mini adelante">Siguiente</button></div>';

function etapas(ds, xs) {
  const n = el(`<figure class="etapas"><div class="solapas" role="tablist">${xs.map((x, i) => `<button role="tab" data-i="${i}">${x[0]}</button>`).join('')}</div><p class="txt"></p><pre class="cod"></pre><div class="sal"></div></figure>`);
  const ir = async i => {
    n.querySelectorAll('[role=tab]').forEach((b, k) => b.setAttribute('aria-selected', k === i));
    n.querySelector('.txt').textContent = xs[i][1]; const pre = n.querySelector('.cod'); pre.textContent = xs[i][2]; colorear(pre, xs[i][2], 'sql');
    const mia = n.dataset.i = String(i), h = sqlHTML(await SQL.ejecutar(xs[i][2], { ds })); if (n.dataset.i === mia) n.querySelector('.sal').innerHTML = h;
  };
  n.querySelectorAll('[role=tab]').forEach(b => b.onclick = () => ir(+b.dataset.i)); ir(0).catch(() => {}); return n;
}

function listaPasos(xs) {
  const n = el(`<figure class="listap"><div class="dib"></div><p class="txt" aria-live="polite"></p>${mandos}</figure>`);
  pasos(n, xs.length, i => {
    const p = xs[i], punt = k => Object.entries(p.ptr).filter(([, v]) => v === k).map(([nom]) => `<span class="pt">${nom}</span>`).join('');
    n.querySelector('.txt').textContent = p.txt;
    n.querySelector('.dib').innerHTML = [...p.nodos, null].map((v, k) => `<div class="nd"><div class="pts">${punt(k)}</div>${v === null ? '<div class="nul">null</div>' : `<div class="caja"><b>${v}</b><i>sig</i></div>`}</div>${v === null ? '' : '<div class="fl" aria-hidden="true">→</div>'}`).join('') + (p.suelto !== undefined ? `<div class="nd suelto"><div class="pts"><span class="pt">nuevo</span></div><div class="caja"><b>${p.suelto}</b><i>sig</i></div></div>` : '');
  });
  return n;
}

export function sesiones() {
  const n = el(`<figure class="ses"><label>Escenario <select>${SESIONES.map((s, i) => `<option value="${i}">${s.titulo}</option>`).join('')}</select></label><p class="txt"></p><div class="dos"><div class="cab">Sesión A</div><div class="cab">Sesión B</div></div><div class="preg"></div><div class="mandos"><button class="mini reini">Reiniciar</button><button class="mini adelante">Siguiente paso</button></div></figure>`);
  const dos = n.querySelector('.dos'), preg = n.querySelector('.preg'), sig = n.querySelector('.adelante'); let s, i;
  const sal = p => p.err ? `<div class="err">${esc(p.err)}</div>` : p.espera ? '<div class="esp">Esperando a la otra sesión…</div>' : `<div class="ok">${esc(p.out)}</div>`;
  const poner = (p, conSalida) => { const c = el(`<div class="celda ${p.s}"><code>${esc(p.sql)}</code><div class="o">${conSalida ? sal(p) : ''}</div></div>`); dos.append(c); c.scrollIntoView({ block: 'nearest' }); return c; };
  const cerrar = (p, c) => { c.querySelector('.o').innerHTML = sal(p); if (p.destraba) { const w = [...dos.querySelectorAll('.celda.' + p.destraba.s)].reverse().find(x => x.querySelector('.esp')); if (w) w.querySelector('.o').innerHTML = `<div class="ok">Se destrabó: ${esc(p.destraba.out || p.destraba.err)}</div>`; } i++; sig.disabled = i >= s.pasos.length; };
  const avanzar = () => {
    preg.innerHTML = ''; const p = s.pasos[i]; const c = poner(p, false);
    if (!p.q) return cerrar(p, c);
    sig.disabled = true;
    preg.innerHTML = `<p><b>${p.q}</b></p><div class="ops">${p.opts.map((o, k) => `<button class="mini" data-k="${k}">${esc(o)}</button>`).join('')}</div>`;
    preg.querySelectorAll('button').forEach(b => b.onclick = () => { const bien = +b.dataset.k === p.a; preg.innerHTML = `<p class="${bien ? 'bien' : 'mal'}"><b>${bien ? 'Exacto.' : 'No: la respuesta es "' + esc(p.opts[p.a]) + '".'}</b> ${esc(p.why)}</p>`; cerrar(p, c); });
  };
  const ini = () => { s = SESIONES[+n.querySelector('select').value]; i = 0; dos.querySelectorAll('.celda').forEach(x => x.remove()); preg.innerHTML = ''; n.querySelector('.txt').textContent = s.intro; sig.disabled = false; };
  n.querySelector('select').onchange = ini; n.querySelector('.reini').onclick = ini; sig.onclick = avanzar; ini(); return n;
}
