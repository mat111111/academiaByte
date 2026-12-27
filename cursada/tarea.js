// Un ejercicio en pantalla. Sirve para lección, repaso y simulacro.
import * as CS from './motores/cs.js';
import * as SQL from './motores/sql.js';
import * as P from './progreso.js';
import { el, esc, barajar, editor, colorear, correrEn, sqlHTML, csErroresHTML, SIN_SDK } from './ui.js';
import { TACTIL, CORRER } from './web.js';
import { explicarPre, tiraPasos, terminos } from './explicador.js';

const TIPO = { mcq: 'Elegí', predict: 'Seguí el código', val: 'Seguí la consulta', cs: 'Escribí C#', sql: 'Escribí SQL', cmd: 'Escribí el comando' };
export const lenguajeDe = t => t.t === 'sql' || t.t === 'val' ? 'sql' : 'cs';
const lineas = s => s.trim().split('\n').map(x => x.trimEnd());

// modo: 'leccion' | 'repaso' | 'examen'. alTerminar(bienALaPrimera) se llama una sola vez.
export function tarea(t, { modo = 'leccion', numero = '', alTerminar = () => {}, alResponder = () => {} } = {}) {
  const examen = modo === 'examen';
  const n = el(`<section class="tarea" data-id="${t.id}"><header><span class="tipo">${numero ? numero + '. ' : ''}${t.vf ? 'Verdadero o falso' : TIPO[t.t]}${t.vida ? ' <i class="vida">vida cotidiana</i>' : ''}</span><span class="est"></span></header><div class="q">${t.q}</div><div class="zona"></div><div class="fb" aria-live="polite"></div></section>`);
  const zona = n.querySelector('.zona'), fb = n.querySelector('.fb'), est = n.querySelector('.est');
  let fallos = 0, cerrada = false, pista = 0, vioSol = false;
  if (modo === 'leccion' && P.hecha(t.id)) est.textContent = 'Resuelto';
  if (!examen) { terminos(n.querySelector('.q')); if (t.pasos?.length) zona.append(tiraPasos(t.pasos)); }

  const terminar = bien => {
    if (cerrada) return; cerrada = true;
    const primera = bien && fallos === 0 && !vioSol;
    P.anotar(t.id, primera); P.resolver(t.id, primera);
    est.textContent = primera ? 'Bien a la primera' : 'Resuelto'; n.classList.add('hecha');
    alTerminar(primera);
  };
  // Primero te hace pensar el porqué; después lo comparás con la explicación.
  const porque = directo => {
    if (directo) return `<div class="why">${t.why}</div>`;
    setTimeout(() => { const b = fb.querySelector('.verwhy'); if (b) b.onclick = () => b.replaceWith(el(`<div class="why">${t.why}</div>`)); });
    return '<button class="mini verwhy">¿Por qué funciona? Pensalo y compará</button>';
  };
  const darPista = () => pista < t.hints.length ? `<div class="pista"><b>Pista${t.hints.length > 1 ? ' ' + (pista + 1) : ''}:</b> ${esc(t.hints[pista++])}</div>` : '';

  if (t.code) { const pre = el('<pre class="cod"></pre>'); pre.textContent = t.code; zona.append(pre); colorear(pre, t.code, lenguajeDe(t)); if (!examen) explicarPre(pre, t.code, lenguajeDe(t)); }

  if (t.t === 'mcq') {
    const orden = t.vf ? [0, 1] : barajar(t.opts.map((_, i) => i));
    const g = el(`<div class="ops" role="radiogroup">${orden.map(i => `<label><input type="radio" name="o-${t.id}" value="${i}"><span>${t.vf || /<(code|b)>/.test(t.opts[i]) ? t.opts[i] : esc(t.opts[i])}</span></label>`).join('')}</div>`);
    zona.append(g);
    if (examen) { g.onchange = e => alResponder(+e.target.value); return n; }
    const b = el('<button class="pri" disabled>Comprobar</button>'); zona.append(b); g.onchange = () => { b.disabled = false; };
    b.onclick = () => {
      const x = g.querySelector(':checked'), i = +x.value, bien = i === t.a;
      x.closest('label').classList.add(bien ? 'bien' : 'mal');
      if (bien || t.vf || fallos >= 1) {
        if (!bien) { fallos++; g.querySelector(`[value="${t.a}"]`).closest('label').classList.add('bien'); }
        g.querySelectorAll('input').forEach(q => q.disabled = true); b.remove();
        fb.innerHTML = `<p class="${bien ? 'bien' : 'mal'}">${bien ? 'Correcto.' : 'No era esa.'}</p>` + porque(true); terminar(bien);
      } else { fallos++; x.disabled = true; x.checked = false; b.disabled = true; fb.innerHTML = '<p class="mal">Esa no es. Probá una vez más.</p>' + darPista(); }
    };
    return n;
  }

  if (t.t === 'cmd') {
    const i = el('<input class="resp ancha" autocomplete="off" spellcheck="false" aria-label="El comando" placeholder="Escribí el comando">'), b = el('<button class="pri">Comprobar</button>'); zona.append(i, b);
    i.onkeydown = e => { if (e.key === 'Enter') b.click(); };
    b.onclick = () => {
      if (!i.value.trim()) return i.focus();
      if (acierta(t, i.value)) { b.remove(); i.readOnly = true; fb.innerHTML = '<p class="bien">Correcto.</p>' + porque(false); terminar(true); return; }
      fallos++; fb.innerHTML = '<p class="mal">Todavía no. Mirá el paso a paso.</p>';
      if (fallos >= 2) { const v = el('<button class="mini">Ver la respuesta</button>'); fb.append(v); v.onclick = () => { vioSol = true; b.remove(); i.readOnly = true; fb.innerHTML = `<p>Era <code>${esc(t.a)}</code></p>` + porque(true); terminar(false); }; }
    };
    return n;
  }

  if (t.t === 'predict' || t.t === 'val') {
    const val = t.t === 'val';
    const i = val ? el('<input class="resp" autocomplete="off" spellcheck="false" aria-label="Tu respuesta" placeholder="Tu respuesta">') : el(`<textarea class="resp" rows="3" spellcheck="false" aria-label="Lo que imprime" placeholder="Escribí lo que imprime, línea por línea"></textarea>`);
    if (val && t.filas) i.placeholder = 'Cantidad de filas';
    zona.append(i); if (examen) { i.oninput = () => alResponder(i.value); return n; }
    const b = el('<button class="pri">Comprobar</button>'); zona.append(b);
    const correr = () => { const s = el('<div class="sal"></div>'); fb.append(s); correrEn(s, lenguajeDe(t), t.code, { ds: t.ds }); };
    b.onclick = () => {
      if (!i.value.trim()) return i.focus();
      if (acierta(t, i.value)) { b.remove(); i.readOnly = true; fb.innerHTML = '<p class="bien">Correcto.</p>' + porque(false); terminar(true); return; }
      fallos++;
      let donde = '';
      if (!val) { const a = lineas(i.value), e = lineas(t.a[0]), k = e.findIndex((x, j) => a[j] !== x); donde = k < 0 ? ' Escribiste líneas de más.' : k > 0 ? ` Hasta la línea ${k} vas bien; mirá la ${k + 1}.` : ' Empezá por la primera línea.'; }
      fb.innerHTML = `<p class="mal">Todavía no.${donde}</p>` + darPista();
      if (fallos >= 2) { const v = el('<button class="mini">Ejecutar y ver la respuesta</button>'); fb.append(v); v.onclick = () => { vioSol = true; b.remove(); i.readOnly = true; fb.innerHTML = porque(true); correr(); terminar(false); }; }
    };
    if (val) i.onkeydown = e => { if (e.key === 'Enter') b.click(); };
    return n;
  }

  // --- Escribir código ---
  const l = lenguajeDe(t); let valor = (!examen && modo === 'leccion' && P.borrador(t.id)) || t.starter || '';
  const e = el('<div class="ed"></div>'), bar = el(`<div class="barra"><button class="pri">${examen ? 'Probar' : 'Corregir'}</button>${examen ? '' : `${t.hints.length ? '<button class="mini pis">Pista</button>' : ''}<button class="mini sol" hidden>Ver una solución</button><button class="mini rei">Empezar de nuevo</button>`}<span class="tecla">${TACTIL ? '' : CORRER}</span></div>`);
  if (t.ds && t.ds !== 'vacia') zona.append(esquema(t.ds));
  zona.append(e, bar);
  let ed; const btn = bar.querySelector('.pri');
  const probar = async () => {
    if (btn.disabled) return; btn.disabled = true; fb.innerHTML = '<p class="cmd">Corrigiendo…</p>';
    let r; try { r = await corregirCodigo(t, valor); } catch (x) { r = { ok: false, msg: x.message === 'TIEMPO' ? SQL.msgTiempo : x.message }; }
    btn.disabled = false;
    if (examen) { fb.innerHTML = salidaExamen(r); return; }
    const antes = cerrada;
    fb.innerHTML = informe(t, r);
    if (r.ok) { fb.append(el('<div class="masw">' + porque(false) + '</div>')); terminar(true); }
    else if (!antes && !r.sinSDK) { fallos++; if (fallos >= 2) bar.querySelector('.sol').hidden = false; }
  };
  btn.onclick = probar;
  queueMicrotask(async () => { ed = await editor(e, { codigo: valor, lenguaje: l, min: 5, max: 34, explica: !examen, alCorrer: probar, alCambiar: v => { valor = v; if (examen) alResponder(v); else if (modo === 'leccion') P.borrador(t.id, v); } }); });
  if (!examen) {
    const pis = bar.querySelector('.pis'); if (pis) pis.onclick = () => { fb.insertAdjacentHTML('beforeend', darPista()); if (pista >= t.hints.length) pis.disabled = true; };
    bar.querySelector('.rei').onclick = () => { ed?.setValue(t.starter || ''); fb.innerHTML = ''; };
    bar.querySelector('.sol').onclick = ev => { vioSol = true; ev.target.hidden = true; const p = el(`<div class="solu"><p><b>Una solución posible.</b> Leela, cerrala y escribila vos: copiarla no enseña.</p><pre class="cod"></pre><div class="why">${t.why}</div></div>`); p.querySelector('pre').textContent = t.solution; fb.append(p); colorear(p.querySelector('pre'), t.solution, l); explicarPre(p.querySelector('pre'), t.solution, l); };
  }
  return n;
}

export const acierta = (t, r) => t.t === 'mcq' ? r === t.a : t.t === 'cmd' ? t.acepta.some(x => new RegExp(x, 'i').test(String(r).trim().replace(/\s+/g, ' '))) : t.t === 'val' ? String(r).trim().replace(',', '.') === t.a : t.a.some(a => lineas(a).join('\n') === lineas(String(r)).join('\n'));
export const corregirCodigo = (t, codigo) => t.t === 'sql' ? SQL.corregir(t, codigo) : CS.corregir(t, codigo);

function informe(t, r) {
  if (r.sinSDK) return SIN_SDK;
  let h = '';
  if (r.errores) h += csErroresHTML(r.errores);
  if (r.msg) h += `<div class="mal"><pre class="msg">${esc(r.msg)}</pre></div>`;
  if (r.faltas?.length) h += r.faltas.map(f => `<p class="mal">${esc(f)}</p>`).join('');
  if (r.casos) h += `<table class="casos"><thead><tr><th>Prueba</th><th>Esperado</th><th>Tu código</th></tr></thead><tbody>${r.casos.map(c => `<tr class="${c.ok ? 'bien' : 'mal'}"><td><code>${esc(c.llamada)}</code></td><td><code>${esc(c.esperado)}</code></td><td><code>${c.ok ? '✓ ' : '✗ '}${esc(c.obtuvo)}</code></td></tr>`).join('')}</tbody></table>`;
  if (r.salida) h += `<pre class="cons">${esc(r.salida)}</pre>`;
  if (r.res && !r.ok) h += `<div class="sal">${sqlHTML(r.res)}</div>`;
  if (r.ok) h = '<p class="bien">Correcto. Pasó todas las pruebas.</p>' + (r.res ? `<div class="sal">${sqlHTML(r.res.filter(x => x.columnas?.length))}</div>` : '') + h;
  return h;
}
const salidaExamen = r => r.sinSDK ? SIN_SDK : r.errores ? csErroresHTML(r.errores) : r.res ? `<div class="sal">${sqlHTML(r.res)}</div><p class="cmd">Se ejecutó. La corrección aparece al entregar.</p>` : r.casos ? '<p class="cmd">Compila y se ejecuta. La corrección aparece al entregar.</p>' : `<p class="cmd">${esc(r.msg || '')}</p>`;

// Esquema desplegable de la base que usa el ejercicio
const cache = {};
export function esquema(ds) {
  const d = el('<details class="esq"><summary>Ver las tablas de esta base</summary><div></div></details>');
  d.ontoggle = async () => { if (!d.open) return; d.lastElementChild.innerHTML = cache[ds] ??= await tablasHTML(ds); }; return d;
}
async function tablasHTML(ds) {
  const [r] = await SQL.ejecutar("SELECT table_name FROM information_schema.tables WHERE table_schema='public' ORDER BY 1", { ds });
  const x = await SQL.ejecutar(r.filas.map(f => `SELECT * FROM ${f[0]}`).join(';'), { ds });
  return r.filas.map((f, i) => `<div class="tb"><b>${f[0]}</b>${sqlHTML([x[i]])}</div>`).join('');
}
