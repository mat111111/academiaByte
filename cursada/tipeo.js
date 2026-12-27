// Proyecto guiado: se tipea línea por línea sobre el código en gris. Tab completa la palabra que sigue.
import * as P from './progreso.js';
import * as CS from './motores/cs.js';
import { el, esc, aviso, colorear, SIN_SDK } from './ui.js';
import { TALLERES, lineasDe, textoDe } from './contenido/taller.js';
import { explicar, explicarPre } from './explicador.js';
import { WEB, TACTIL, NET, proyectoWeb } from './web.js';
const p = window.cursada ?? { proyecto: proyectoWeb };
const LENG = { cs: 'C#', sql: 'SQL', js: 'JavaScript', docker: 'Dockerfile', yaml: 'YAML', html: 'HTML', sh: 'Configuración' };
const pintar = (pre, t, lang) => { pre.textContent = t; if (lang === 'cs' || lang === 'sql') colorear(pre, t, lang); };
const erroresHTML = r => r.sinSDK ? SIN_SDK : `<div class="err"><b>No salió.</b>${r.errores?.length ? `<ul>${r.errores.slice(0, 6).map(e => `<li>${esc(e.archivo)}, línea ${e.linea}: ${esc(e.msg)}</li>`).join('')}</ul>` : `<pre class="msg">${esc(r.msg || 'Error desconocido')}</pre>`}</div>`;

export function taller(id, { alCambiar = () => {} } = {}) {
  const T = TALLERES[id], S = P.datos().talleres[id] ??= { paso: 0, linea: 0, oculto: false }; let ver = Math.min(S.paso, T.pasos.length - 1), v = '8';
  const n = el(`<section class="taller"><nav class="arch" aria-label="Archivos del proyecto"></nav><div class="tcab"></div><div class="tcod"></div><div class="tpie" aria-live="polite"></div></section>`);
  const cod = n.querySelector('.tcod'), pie = n.querySelector('.tpie'), cab = n.querySelector('.tcab');
  const total = T.pasos.reduce((a, x) => a + lineasDe(x).length, 0), hechas = () => T.pasos.slice(0, S.paso).reduce((a, x) => a + lineasDe(x).length, 0) + S.linea;
  const guardar = () => { P.guardar(); alCambiar(hechas(), total); };
  const archivos = () => Object.fromEntries(T.pasos.slice(0, S.paso).map(x => [x.archivo, textoDe(x, v)]));
  const listo = () => S.paso >= T.pasos.length;

  function dibujar() {
    n.querySelector('.arch').innerHTML = T.pasos.map((x, i) => `<button data-i="${i}" ${i > S.paso ? 'disabled' : ''} aria-current="${i === ver}" class="${i < S.paso ? 'ok' : ''}">${i < S.paso ? '✓ ' : ''}${esc(x.archivo.replace('wwwroot/', ''))}</button>`).join('') + (id === 'app' ? `<button data-i="fin" ${listo() ? '' : 'disabled'} aria-current="${ver === T.pasos.length}">Ejecutar</button>` : '');
    n.querySelectorAll('.arch button').forEach(b => b.onclick = () => { ver = b.dataset.i === 'fin' ? T.pasos.length : +b.dataset.i; dibujar(); });
    pie.innerHTML = ''; cod.innerHTML = '';
    if (ver >= T.pasos.length) return final();
    const x = T.pasos[ver]; cab.innerHTML = `<h2>${ver + 1}. ${x.titulo}</h2><p class="baj"><b>${esc(x.archivo)}</b> · ${LENG[x.lang]} · Usa: ${x.tema}</p><p>${x.intro}</p>`;
    if (ver < S.paso) { const pre = el('<pre class="cod"></pre>'), t = textoDe(x, v).trimEnd(); cod.append(pre); pintar(pre, t, x.lang); explicarPre(pre, t, x.lang); return cierre(x); }
    tipear(x);
  }

  function tipear(x) {
    const L = lineasDe(x, v), previo = el('<pre class="cod hecho" hidden></pre>'); cod.append(previo);
    const zona = el('<div class="zt"></div>'); cod.append(zona);
    let pre = previo;
    const sigue = () => {
      while (S.linea < L.length && !L[S.linea].t.trim()) S.linea++;
      pre = (() => { const t = L.slice(0, S.linea).map((l, i) => (l.primera && i && x.lang !== 'yaml' ? '\n' : '') + l.t).join('\n'); const q = el('<pre class="cod hecho"></pre>'); q.hidden = !t; pre.replaceWith(q); if (t) { pintar(q, t, x.lang); explicarPre(q, t, x.lang); } return q; })();
      if (S.linea >= L.length) { S.paso++; S.linea = 0; P.sumarActividad(); guardar(); ver = S.paso - 1; dibujar(); n.scrollIntoView({ block: 'start' }); return; }
      const l = L[S.linea]; guardar(); if (l.primera && S.leida !== ver + '.' + l.parte) return presentar(l);
      linea(l);
    };
    const presentar = l => {
      const N = x.partes.length, cu = L.filter(q => q.parte === l.parte);
      zona.innerHTML = `<div class="nota key"><b>Parte ${l.parte + 1} de ${N}</b><div>${l.ex}</div></div><button class="pri">Entendido, a tipear ${cu.length === 1 ? 'la línea' : `las ${cu.filter(q => q.t.trim()).length} líneas`}</button>`;
      const b = zona.querySelector('button'); b.onclick = () => { S.leida = ver + '.' + l.parte; sigue(); }; if (document.activeElement !== document.body || S.linea) b.focus({ preventScroll: true });
    };
    const linea = l => {
      const esp = l.t.match(/^\s*/)[0], meta = l.t.slice(esp.length), resto = L.slice(S.linea + 1).filter(q => q.parte === l.parte), src = textoDe(x, v), idx = src.split('\n').findIndex((q, k) => q === l.t && k >= S.linea);
      const e = explicar(src, x.lang, Math.max(0, idx));
      zona.innerHTML = `<div class="nota key"><b>Parte ${l.parte + 1} de ${x.partes.length}</b><div>${l.ex}</div></div>
      <div class="tl"><div class="caj"><span class="esp">${esp}</span><span class="cel"><span class="cap" aria-hidden="true"></span><input spellcheck="false" autocomplete="off" autocapitalize="off" aria-label="Escribí esta línea: ${esc(meta)}" style="width:${meta.length + 2}ch"></span></div>${S.oculto ? '' : `<pre class="lueg" aria-hidden="true">${esc(resto.map(q => q.t).join('\n'))}</pre>`}</div>
      <p class="expli">${e || ''}</p><div class="barra"><button class="mini ay">Escribir la próxima palabra${TACTIL ? '' : ' <kbd>Tab</kbd>'}</button><button class="mini oc">${S.oculto ? 'Mostrar el código' : 'Más difícil: esconder el código'}</button><span class="tecla">Enter pasa a la línea siguiente</span></div>`;
      const i = zona.querySelector('input'), cap = zona.querySelector('.cap');
      const igual = t => x.lang === 'yaml' || x.lang === 'sh' ? t.trimEnd() === meta : t.replace(/\s+/g, '') === meta.replace(/\s+/g, '');
      const capa = () => { const t = i.value; let h = ''; for (let k = 0; k < t.length; k++) h += t[k] === meta[k] ? esc(t[k]) : `<u>${esc(t[k])}</u>`; cap.innerHTML = h + (S.oculto ? '' : `<s>${esc(meta.slice(t.length))}</s>`); i.style.width = Math.max(meta.length, t.length) + 2 + 'ch'; zona.querySelector('.caj').classList.toggle('ok', igual(t)); };
      const ayuda = () => { let k = 0; while (k < i.value.length && i.value[k] === meta[k]) k++; const m = meta.slice(k).match(/^(\s*(?:[\p{L}\p{N}_@$]+|[^\p{L}\p{N}_\s]))/u); i.value = meta.slice(0, k) + (m ? m[1] : ''); i.oninput(); i.focus(); };
      i.oninput = () => { const q = zona.querySelector('.expli'); if (q.classList.contains('mal')) { q.className = 'expli'; q.innerHTML = e || ''; } capa(); }; i.onpaste = ev => { ev.preventDefault(); aviso('Tipealo: es lo que hace que quede'); };
      i.onkeydown = ev => {
        if (ev.key === 'Tab' && !ev.shiftKey) { if (i.value !== meta) { ev.preventDefault(); ayuda(); } return; }
        if (ev.key !== 'Enter') return; ev.preventDefault();
        if (igual(i.value)) { S.linea++; sigue(); return; }
        let k = 0; while (k < meta.length && i.value[k] === meta[k]) k++;
        zona.querySelector('.expli').innerHTML = k >= i.value.length ? `Vas bien, pero falta: seguí con <code>${esc(meta.slice(k, k + 14).trim())}</code>.` : `Revisá desde el carácter ${k + 1}: escribiste <code>${esc(i.value.slice(k, k + 8))}</code>. Las mayúsculas y los símbolos importan.`; zona.querySelector('.expli').className = 'expli mal';
      };
      zona.querySelector('.ay').onclick = ayuda; zona.querySelector('.oc').onclick = () => { S.oculto = !S.oculto; guardar(); linea(l); };
      capa(); i.focus({ preventScroll: true }); zona.querySelector('.caj').scrollIntoView({ block: 'nearest' });
    };
    sigue();
  }

  function cierre(x) {
    const ult = ver === T.pasos.length - 1, puede = id === 'app' && x.lang === 'cs' && x.archivo !== 'Program.cs';
    pie.innerHTML = `<div class="nota tip"><b>Archivo terminado</b><div>${x.cierre || (TACTIL ? 'Tocá' : 'Pasá el mouse por') + ' el código para repasar cada línea.'}</div></div><div class="barra">${ult ? (id === 'app' ? '<button class="pri sig">Ejecutar mi aplicación</button>' : WEB ? '<button class="pri gua">Descargar el proyecto</button>' : '<button class="pri gua">Guardar en mi PC</button><button class="mini carp">Abrir la carpeta</button>') : '<button class="pri sig">Siguiente archivo</button>'}${puede ? '<button class="mini comp">Compilar lo que llevo</button>' : ''}</div><div class="res"></div>`;
    const res = pie.querySelector('.res'), b = s => pie.querySelector(s);
    if (b('.sig')) b('.sig').onclick = () => { ver++; dibujar(); n.scrollIntoView({ block: 'start' }); };
    if (b('.comp')) b('.comp').onclick = async ev => { ev.target.disabled = true; res.innerHTML = '<p class="cmd">Compilando. La primera vez puede tardar medio minuto.</p>'; const r = await llamar('compilar', Object.fromEntries(T.pasos.slice(0, Math.min(S.paso, 6)).filter(q => q.archivo !== 'Program.cs').map(q => [q.archivo, textoDe(q, v)]))); ev.target.disabled = false; res.innerHTML = r.ok ? '<p class="bien">Compila: hasta acá, todo encaja.</p>' : erroresHTML(r); };
    if (b('.gua')) b('.gua').onclick = async () => { const r = await llamar('guardar', archivos()); res.innerHTML = r.ok ? `<p class="bien">Guardado en ${esc(r.carpeta)}</p>` : erroresHTML(r); };
    if (b('.carp')) b('.carp').onclick = async () => { const r = await llamar('carpeta'); if (!r.ok) aviso('Primero guardá el proyecto'); };
  }
  const llamar = async (op, a) => { if (!p?.proyecto) return { ok: false, msg: 'Esto funciona en la app instalada, no en el navegador.' }; try { return await p.proyecto(op, id, a); } catch (e) { return { ok: false, msg: e.message }; } };

  function finalWeb() {
    cab.innerHTML = '<h2>Tu aplicación está completa</h2><p>Escribiste la base de datos, las clases, el servidor y la pantalla. Tu kiosco es un servidor de verdad, y un navegador no puede ser servidor: se ejecuta en una computadora con .NET, y funciona igual en Mac, Windows y Linux.</p>';
    pie.innerHTML = `<div class="barra"><button class="pri baj">Descargar MiKiosco.zip</button></div><div class="res"></div><h2>Cómo ejecutarla en la Mac</h2><ol class="lista"><li>Instalá el <b>SDK de .NET</b> para macOS desde <a href="https://dotnet.microsoft.com/es-es/download" target="_blank" rel="noopener">la página de Microsoft</a>. Es gratis y se hace una sola vez.</li><li>Abrí el archivo descargado con doble clic: queda la carpeta <code>MiKiosco</code>.</li><li>Abrí la app <b>Terminal</b>, copiá esto y apretá Enter:<pre class="cod">cd ~/Downloads/MiKiosco\ndotnet run --urls http://localhost:5080</pre>La primera vez tarda un poco. Está lista cuando dice <code>Now listening on</code>.</li><li>Entrá a <a href="http://localhost:5080" target="_blank" rel="noopener">localhost:5080</a>. Para apagarla: Control + C en la Terminal.</li></ol><div class="nota tip"><b>Probala</b><div><ol><li>Vendé 3 alfajores con 2x1: ¿cobra 1800?</li><li>Vendé 99 gaseosas: ¿qué contesta?</li><li>Creá un producto llamado <code>&lt;b>hola&lt;/b></code>: se ve como texto, porque usaste textContent.</li><li>Apagala y volvé a ejecutarla: las ventas siguen ahí, en <code>kiosco.db</code>.</li></ol></div></div>${S.corrio ? '' : '<button class="mini ya">Ya la vi funcionando</button>'}`;
    pie.querySelector('.baj').onclick = async () => { const r = await llamar('guardar', archivos()); pie.querySelector('.res').innerHTML = r.ok ? `<p class="bien">Listo: ${esc(r.carpeta)}</p>` : erroresHTML(r); };
    const ya = pie.querySelector('.ya'); if (ya) ya.onclick = () => { S.corrio = P.hoy(); P.sumarActividad(); guardar(); ya.remove(); alCambiar(total, total, true); };
  }
  function final() {
    if (WEB) return finalWeb();
    cab.innerHTML = '<h2>Tu aplicación está completa</h2><p>Escribiste la base de datos, las clases, el servidor y la pantalla. Al ejecutarla se guarda en <b>Documentos\\Cursada\\MiKiosco</b>, se compila y se abre en su propia ventana. Lo que vendas queda guardado en <code>kiosco.db</code>.</p>';
    pie.innerHTML = '<div class="barra"><button class="pri ej">Ejecutar</button><button class="mini nav">Abrir en el navegador</button><button class="mini carp">Abrir la carpeta</button></div><div class="res"></div><div class="nota tip"><b>Probala</b><div><ol><li>Vendé 3 alfajores con 2x1: ¿cobra 1800?</li><li>Vendé 99 gaseosas: ¿qué contesta?</li><li>Creá un producto llamado <code>&lt;b>hola&lt;/b></code>: se ve como texto, porque usaste textContent.</li><li>Cerrala y volvé a ejecutarla: las ventas siguen ahí.</li></ol></div></div><div class="nota key"><b>Hacela tuya</b><div>Abrí la carpeta con Visual Studio y agregá una promo "3x2": una clase nueva en Promos.cs, una línea en la fábrica y una opción en index.html. Si tuviste que tocar la caja, algo se escapó. Si después volvés a ejecutarla desde acá, Cursada repone sus archivos y guarda los tuyos con el final <code>.anterior</code>.</div></div>';
    const res = pie.querySelector('.res'), b = pie.querySelector('.ej');
    b.onclick = async () => { b.disabled = true; res.innerHTML = '<p class="cmd">Compilando y arrancando el servidor. La primera vez puede tardar un minuto.</p>'; const r = await llamar('ejecutar', archivos()); b.disabled = false; if (!r.ok) { res.innerHTML = erroresHTML(r); return; } res.innerHTML = `<p class="bien">Funcionando en ${esc(r.url)}</p>`; if (!S.corrio) { S.corrio = P.hoy(); P.sumarActividad(); guardar(); alCambiar(total, total, true); } };
    pie.querySelector('.nav').onclick = async () => { const r = await llamar('navegador'); if (!r.ok) aviso('Primero ejecutala'); }; pie.querySelector('.carp').onclick = async () => { const r = await llamar('carpeta'); if (!r.ok) aviso('Se crea la primera vez que la ejecutás'); };
  }
  if (WEB) { v = NET; queueMicrotask(dibujar); } else CS.estado().then(x => { if (x.ok) v = x.version.split('.')[0]; }).finally(dibujar); setTimeout(() => alCambiar(hechas(), total)); return n;
}
export const avanceTaller = id => { const T = TALLERES[id], S = P.datos().talleres[id]; const n = T.pasos.reduce((a, x) => a + lineasDe(x).length, 0); return { n, h: S ? T.pasos.slice(0, S.paso).reduce((a, x) => a + lineasDe(x).length, 0) + S.linea : 0, corrio: !!S?.corrio }; };
