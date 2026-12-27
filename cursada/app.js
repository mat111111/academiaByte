// Pantallas y navegación.
import { MATERIAS, LECCIONES, TAREAS, leccionesDe } from './contenido/indice.js';
import { BASES } from './contenido/bd-datos.js';
import * as P from './progreso.js';
import * as CS from './motores/cs.js';
import * as SQL from './motores/sql.js';
import { el, esc, barajar, aviso, bloque, editor, soltarEditores, correrEn, sqlHTML, SIN_SDK, sesiones } from './ui.js';
import { tarea, acierta, corregirCodigo } from './tarea.js';
import { explicando } from './explicador.js';
import * as R from './reto.js';
import { cuadro } from './festejo.js';
import { taller, avanceTaller } from './tipeo.js';
import { WEB, TACTIL, CORRER, bajar } from './web.js';

const vista = document.getElementById('vista'), lado = document.getElementById('lado');
let salir = null;   // función que pregunta si se puede abandonar la pantalla (simulacro)
const NUM = 20, MINUTOS = 60, APRUEBA = 60;

function menu(act) {
  const n = P.pendientes().filter(id => TAREAS[id]).length;
  const it = (h, t, x = '') => `<a href="#/${h}"${act === h ? ' aria-current="page"' : ''}>${t}${x}</a>`;
  const r = R.estado(), am = m => { const a = avance(m.id), ab = abierta(m.id), p = Math.floor(a.h / a.n * 100); return `<a class="mat" data-mat="${m.id}" href="#/materia/${m.id}"${act === m.id ? ' aria-current="page"' : ''}><span>${m.nombre}</span>${ab ? `<small>${p}%</small>${barra(a.h, a.n)}` : '<small>bloqueada</small>'}</a>`; }, ap = avanceTaller('app');
  lado.innerHTML = `<div class="marca">Cursada</div>${it('hoy', 'Hoy')}${it('reto', 'Reto semanal', r && !r.fin ? `<small>${r.nivel}/7</small>` : '')}<div class="sep">Materias</div>${CURSO.map(am).join('')}<div class="sep">Se desbloquean</div>${EXTRA.map(am).join('')}<a class="mat" data-mat="app" href="#/proyecto"${act === 'proyecto' ? ' aria-current="page"' : ''}><span>Mi aplicación</span>${abiertaApp() ? `<small>${Math.floor(ap.h / ap.n * 100)}%</small>${barra(ap.h, ap.n)}` : '<small>bloqueada</small>'}</a><div class="sep">Practicar</div>${it('repaso', 'Repaso', n ? `<span class="n">${n}</span>` : '')}${it('simulacro', 'Simulacro')}${it('lab', 'Laboratorio')}<div class="fin">${it('ajustes', 'Ajustes')}</div>`;
}
const barra = (h, n) => `<div class="prog" role="img" aria-label="${h} de ${n}"><i style="width:${n ? h / n * 100 : 0}%"></i></div>`;
const avance = m => leccionesDe(m).reduce((a, l) => { const e = P.estadoLeccion(l); return { h: a.h + e.h, n: a.n + e.n, l: a.l + e.lista }; }, { h: 0, n: 0, l: 0 });
const CURSO = Object.values(MATERIAS).filter(m => !m.extra), EXTRA = Object.values(MATERIAS).filter(m => m.extra);
const completa = m => { const a = avance(m); return a.h === a.n; };
// Una vez desbloqueado, queda desbloqueado: si una versión nueva agrega ejercicios, no se vuelve a cerrar.
const abrio = (k, ok) => { const f = P.datos().festejos; if (ok && !f['abre-' + k]) { f['abre-' + k] = P.hoy(); P.guardar(); } return !!f['abre-' + k]; };
const abierta = m => !MATERIAS[m].extra || abrio(m, MATERIAS[m].requiere.every(completa));
const abiertaApp = () => abrio('app', Object.keys(MATERIAS).every(completa));
const proxima = m => leccionesDe(m).find(l => !P.estadoLeccion(l).lista);
const pintar = (html, mat = '') => { vista.dataset.mat = mat; vista.innerHTML = html; vista.scrollTop = 0; };

// ---------- Hoy ----------
function hoy() {
  menu('hoy');
  const pend = P.pendientes().filter(id => TAREAS[id]);
  // Alterna materias: propone primero la que hace más que no tocás.
  const ult = m => Object.entries(P.datos().tareas).filter(([id]) => TAREAS[id]?.materia === m).map(([, x]) => x.f).sort().at(-1) || '';
  const orden = Object.keys(MATERIAS).filter(m => abierta(m)).sort((a, b) => ult(a) < ult(b) ? -1 : ult(a) > ult(b) ? 1 : 0);
  const sig = orden.map(proxima).filter(Boolean);
  const pasos = [];
  if (pend.length) pasos.push(`<a class="paso" href="#/repaso"><span>Repasá</span><b>${pend.length} ${pend.length === 1 ? 'ejercicio que toca' : 'ejercicios que tocan'} hoy</b><small>Recordar justo antes de olvidarte es lo que fija.</small></a>`);
  sig.forEach(l => { const e = P.estadoLeccion(l); pasos.push(`<a class="paso" data-mat="${l.materia}" href="#/leccion/${l.id}"><span>${e.h ? 'Seguí con' : 'Empezá'} · ${MATERIAS[l.materia].corto}</span><b>${l.title}</b><small>${e.h ? `${e.h} de ${e.n} ejercicios` : `Unos ${l.mins} minutos`}</small></a>`); });
  if (abiertaApp() && !avanceTaller('app').corrio) pasos.unshift('<a class="paso" data-mat="app" href="#/proyecto"><span>Lo que falta</span><b>Construí tu propia aplicación</b><small>Tipeándola paso a paso, hasta verla funcionar.</small></a>');
  if (!sig.length && !pasos.length) pasos.push('<a class="paso" href="#/simulacro"><span>Terminaste las lecciones</span><b>Hacé un simulacro integrador</b></a>');
  const d = new Date(), lunes = (d.getDay() + 6) % 7, sem = 'LMMJVSD'.split('').map((x, i) => { const f = new Date(d); f.setDate(d.getDate() - lunes + i); const k = P.datos().dias[P.hoy(f)]; return `<li class="${k ? 'si' : ''}${i === lunes ? ' hoy' : ''}"><span>${x}</span><b>${k || '·'}</b></li>`; }).join('');
  pintar(`<div class="ancho"><h1>Hoy</h1>${tarjetaReto()}<div class="pasos">${pasos.join('')}</div>
  <h2>Tu avance</h2><div class="avs">${[...CURSO, ...EXTRA.filter(m => abierta(m.id))].map(m => { const a = avance(m.id); return `<a class="av" data-mat="${m.id}" href="#/materia/${m.id}"><b>${m.nombre}</b><small>${m.lenguaje}</small>${barra(a.h, a.n)}<small>${a.l} de ${leccionesDe(m.id).length} lecciones · ${a.h} de ${a.n} ejercicios</small></a>`; }).join('')}</div>
  <h2>Ejercicios de esta semana</h2><ol class="sem">${sem}</ol></div>`);
}

// ---------- Reto semanal ----------
function tarjetaReto() {
  const r = R.estado();
  if (!r || r.fin) return '<a class="reto" href="#/reto"><div><b>Reto semanal</b><small>Siete días cumplidos y ganás una recompensa. Si faltás, baja la barra y pagás una multa.</small></div><span class="mini">Ver cómo es</span></a>';
  const f = R.faltanHoy(), q = R.META - r.nivel;
  return `<a class="reto" href="#/reto"><div><b>${r.nivel} de 7 días</b>${R.barraReto(r)}<small>${f ? `Hoy te ${f === 1 ? 'falta 1 ejercicio' : `faltan ${f} ejercicios`} para sumar el día.` : q === R.META ? '¡Semana completa! Mañana empieza otra.' : `Hoy ya cumpliste. Te ${q === 1 ? 'falta 1 día' : `faltan ${q} días`} para la recompensa.`}</small></div>${r.deuda ? `<span class="deuda">Debés ${R.pesos(r.deuda)}</span>` : ''}</a>`;
}
function reto() {
  menu('reto'); const r = R.estado(), c = r || { meta: 3, monto: 30000, destino: '' };
  const campos = `<label>Ejercicios por día <select name="meta">${[1, 2, 3, 5, 8, 10].map(x => `<option${x === c.meta ? ' selected' : ''}>${x}</option>`).join('')}</select></label><label>Multa por día perdido, en pesos <input name="monto" type="number" min="0" step="1000" value="${c.monto}"></label><label>A quién o a qué le pagás <input name="destino" maxlength="60" value="${esc(c.destino)}" placeholder="Por ejemplo: a un ahorro, a un amigo"></label>`;
  const leer = f => ({ meta: +f.meta.value, monto: Math.max(0, Math.round(+f.monto.value || 0)), destino: f.destino.value.trim() });
  if (!r || r.fin) {
    pintar(`<div class="ancho"><h1>Reto semanal</h1><p class="baj">Un compromiso con vos: estudiar un poco todos los días.</p>${r?.fin && r.deuda ? `<p class="deuda">Del reto anterior quedaron ${R.pesos(r.deuda)} sin pagar.</p>` : ''}
    <ol class="reglas"><li>Cada día que cumplís la meta, la barra sube un escalón.</li><li>Al llegar a 7 ganás una <b>recompensa</b>, y la barra vuelve a empezar.</li><li>Cada día que faltás, la barra <b>baja</b> un escalón y se suma la <b>multa</b>.</li></ol>
    <form class="conf fr">${campos}<p class="nota warn"><b>Antes de aceptar</b> <span>Los días se cuentan aunque no abras la app: con la multa en $30.000, una semana entera sin estudiar son $210.000. Cursada <b>no cobra nada</b>: lleva la cuenta y vos la pagás donde decidas. Podés cambiar el monto o terminar el reto cuando quieras.</span></p><button class="pri">Acepto, empezar hoy</button></form></div>`);
    vista.querySelector('form').onsubmit = e => { e.preventDefault(); R.empezar(leer(e.target)); aviso('El reto empezó hoy'); reto(); }; return;
  }
  const h = P.hoy(), dias = Array.from({ length: 28 }, (_, i) => R.mas(h, i - 27));
  pintar(`<div class="ancho"><h1>Reto semanal</h1><p class="baj">${r.meta} ${r.meta === 1 ? 'ejercicio' : 'ejercicios'} por día.</p><div class="rgr"><section><b class="gr">${r.nivel} de 7</b>${R.barraReto(r)}<p>${R.faltanHoy() ? `Hoy te ${R.faltanHoy() === 1 ? 'falta 1' : 'faltan ' + R.faltanHoy()}.` : 'Hoy ya cumpliste.'} Próxima recompensa: <b>${R.PREMIOS[r.semanas % R.PREMIOS.length].n}</b>.</p></section>
  <section class="${r.deuda ? 'debe' : ''}"><b class="gr">${R.pesos(r.deuda)}</b><p>${r.deuda ? `${r.deuda >= r.monto && r.monto ? 'Es lo que debés' : 'Pendiente'}${r.destino ? ' (' + esc(r.destino) + ')' : ''}. Pagalo por tu cuenta y marcalo acá.` : 'No debés nada.'}${r.pagado ? ` Ya pagaste ${R.pesos(r.pagado)}.` : ''}</p>${r.deuda ? '<button class="mini pag">Ya lo pagué</button>' : ''}</section></div>
  <h2>Últimas 4 semanas</h2><ol class="cal">${dias.map(f => `<li class="${r.dias[f] === 1 ? 'si' : r.dias[f] === -1 ? 'no' : ''}${f === h ? ' hoy' : ''}" title="${f.split('-').reverse().join('/')}${r.dias[f] === 1 ? ': cumplido' : r.dias[f] === -1 ? ': perdido' : ''}">${+f.slice(8)}</li>`).join('')}</ol>
  <h2>Recompensas</h2><p class="baj">Cada una trae un permiso para vos y un color para la app.</p><div class="prem">${R.PREMIOS.map((p, i) => { const g = r.premios.some(x => x.i === i); return `<div class="${g ? 'gan' : ''}" style="--sello:${p.color}"><span class="sello">${g ? '★' : '?'}</span><b>${p.n}</b><small>${g ? p.per : `Semana ${i + 1}`}</small>${g ? `<button class="mini" data-c="${p.color}">${P.datos().color === p.color ? 'Sacar el color' : 'Usar el color'}</button>` : ''}</div>`; }).join('')}</div>
  <h2>Cambiar el reto</h2><form class="conf fr">${campos}<div class="barra"><button class="pri suave">Guardar cambios</button><button type="button" class="mini fin">Terminar el reto</button></div></form></div>`);
  const pg = vista.querySelector('.pag'); if (pg) pg.onclick = () => { if (confirm(`¿Ya pagaste ${R.pesos(r.deuda)}? La deuda vuelve a cero.`)) { R.pagar(); reto(); } };
  vista.querySelectorAll('[data-c]').forEach(b => b.onclick = () => { const d = P.datos(); d.color = d.color === b.dataset.c ? '' : b.dataset.c; P.guardar(); ponerColor(); reto(); });
  vista.querySelector('form').onsubmit = e => { e.preventDefault(); R.configurar(leer(e.target)); R.revisarHoy(); aviso('Guardado. Vale desde hoy: lo que ya debías no cambia'); reto(); };
  vista.querySelector('.fin').onclick = () => { if (confirm('Se corta la cuenta de días. Lo que ya debés queda anotado hasta que empieces otro reto. ¿Terminar?')) { R.terminarReto(); reto(); } };
}
const ponerColor = () => { const c = P.datos().color; c ? document.documentElement.style.setProperty('--premio', c) : document.documentElement.style.removeProperty('--premio'); document.documentElement.toggleAttribute('data-premio', !!c); };
function avisarPerdidos() {
  const x = R.ponerAlDia(); if (!x.length) return; const r = R.estado();
  cuadro({ sello: '−' + x.length, color: '#A8322A', fiesta: false, titulo: x.length === 1 ? 'Ayer se perdió un día' : `Se perdieron ${x.length} días`, cuerpo: `<p>La barra quedó en <b>${r.nivel} de 7</b>, y se ${r.monto * x.length === r.deuda ? 'anotaron' : 'sumaron'} <b>${R.pesos(r.monto * x.length)}</b>. En total debés <b>${R.pesos(r.deuda)}</b>.</p><p>Lo que cuenta es lo que hacés hoy: con ${r.meta} ${r.meta === 1 ? 'ejercicio' : 'ejercicios'} volvés a subir.</p>`, botones: [['Empezar ahora', '#/hoy'], ['Ver el reto', '#/reto']] });
}
addEventListener('actividad', () => { const x = R.revisarHoy(); if (!x) return; if (!x.premio) return aviso(`Día cumplido: ${R.estado().nivel} de 7`); festejar({ sello: '★', color: x.premio.color, titulo: `Semana completa: ${x.premio.n}`, cuerpo: `<p>Siete días cumplidos. Tu recompensa:</p><p class="permiso">${x.premio.per}</p><p>También desbloqueaste un color nuevo para la app.</p>`, botones: [['Ver mis recompensas', '#/reto'], ['Seguir', null]] }); });
const cola = []; function festejar(x) { cola.push(x); setTimeout(proxFest, 500); }
function proxFest() { if (!cola.length || document.querySelector('dialog.fest') || salir) return; cuadro(cola.shift()).addEventListener('close', () => setTimeout(proxFest, 250)); }

// ---------- Fin de una materia ----------
const FRASES = { p2: 'Hace un tiempo, <code>virtual</code> y <code>override</code> eran dos palabras raras. Hoy diseñás clases que otros podrían usar.', bd: 'Ya no guardás datos: los modelás, los cruzás y los protegés. Eso hace una persona que trabaja con bases de datos.', red: 'La próxima vez que algo "no ande", vos vas a saber dónde mirar.', seg: 'Ahora pensás como quien defiende. Ese hábito vale más que cualquier herramienta.', dk: 'Lo que hacés ya puede correr en cualquier lado, no solo en tu máquina.' };
function festejarMateria(m) {
  const f = P.datos().festejos; if (f[m] || !completa(m)) return; f[m] = P.hoy(); P.guardarYa(); const M = MATERIAS[m], a = avance(m), ls = leccionesDe(m), pr = Math.round(ls.reduce((s, l) => s + P.estadoLeccion(l).primera, 0) / a.n * 100);
  const abre = EXTRA.filter(x => x.requiere.includes(m) && abierta(x.id)), ap = abiertaApp(), falta = CURSO.find(x => !completa(x.id));
  festejar({ sello: '✓', color: `var(--${m})`, titulo: `¡Terminaste ${M.nombre}!`, cuerpo: `<p>${FRASES[m]}</p><dl class="cifras"><div><dt>Lecciones</dt><dd>${ls.length}</dd></div><div><dt>Ejercicios</dt><dd>${a.n}</dd></div><div><dt>A la primera</dt><dd>${pr}%</dd></div></dl>${abre.length ? `<p><b>Se desbloqueó:</b> ${abre.map(x => x.nombre).join(' y ')}.</p>` : ''}${ap ? '<p><b>Se desbloqueó tu aplicación.</b> Llegó el momento de construir algo tuyo.</p>' : `<p>${falta ? `Queda ${falta.nombre}. Ya sabés que podés: vas por más.` : 'No aflojes ahora: cada tema que sumás es una pieza de tu aplicación final.'}</p>`}`, botones: ap ? [['Construir mi aplicación', '#/proyecto'], ['Después', null]] : abre.length ? [[`Empezar ${abre[0].nombre}`, '#/materia/' + abre[0].id], ['Quedarme acá', null]] : [['Ir por más', '#/hoy'], ['Quedarme acá', null]] });
}

// ---------- Bloqueado ----------
function bloqueada(titulo, act, req, texto) {
  menu(act); pintar(`<div class="ancho"><h1>${titulo}</h1><p class="baj">${texto}</p><h2>Para desbloquearlo, terminá</h2><div class="avs">${req.map(k => { const a = avance(k), m = MATERIAS[k]; return `<a class="av" data-mat="${k}" href="#/materia/${k}"><b>${m.nombre}</b>${barra(a.h, a.n)}<small>${a.h === a.n ? 'Terminada' : `Te faltan ${a.n - a.h} ejercicios`}</small></a>`; }).join('')}</div></div>`);
}
const PROMESA = { red: 'Cómo viajan los datos: IP, puertos, DNS y HTTP, y un método para encontrar por qué no anda internet.', seg: 'Contraseñas, inyección SQL, permisos y engaños: cómo se defiende una aplicación y cómo te defendés vos.', dk: 'Imágenes, contenedores y Compose. Termina con un proyecto que armás tipeando, archivo por archivo.' };
function proyecto() {
  if (!abiertaApp()) return bloqueada('Mi aplicación', 'proyecto', Object.keys(MATERIAS), 'El cierre de todo: una aplicación web con base de datos, que vas a tipear línea por línea con ayuda. Al final se compila y se abre en tu PC.');
  menu('proyecto'); pintar('<div class="ancho lectura"><h1>Mi Kiosco</h1><p class="baj">Una aplicación web de verdad, con su base de datos. Usa todo lo que aprendiste. Se guarda sola: podés seguir otro día.</p><div class="avt"></div><div class="tz"></div></div>', 'app');
  vista.querySelector('.tz').append(taller('app', { alCambiar: (h, n, fin) => { const x = vista.querySelector('.avt'); if (x) x.innerHTML = barra(h, n) + `<small>${h} de ${n} líneas</small>`; menu('proyecto'); if (fin) festejar({ sello: '▶', color: 'var(--app)', titulo: '¡Tu aplicación está funcionando!', cuerpo: '<p>Tiene base de datos, reglas propias, promociones, un servidor y una pantalla, y la tipeaste vos, línea por línea.</p><p>Lo que sigue ya no es un ejercicio: cambiala, rompela y arreglala. Así se aprende de verdad.</p>', botones: [['¡Vamos!', null]] }); } }));
}

// ---------- Materia ----------
function materia(id) {
  const m = MATERIAS[id]; if (!abierta(id)) return bloqueada(m.nombre, id, m.requiere, PROMESA[id]);
  menu(id); const px = proxima(id), av = avance(id);
  pintar(`<div class="ancho"><h1>${m.nombre}</h1><p class="baj">Con ${m.lenguaje}. Podés entrar a cualquier lección, pero cada una usa lo de las anteriores.</p><div class="avm">${barra(av.h, av.n)}<small>${av.h} de ${av.n} ejercicios · ${Math.floor(av.h / av.n * 100)}%</small></div>
  ${m.unidades.map(u => `<section class="uni">${m.extra ? '' : `<h2><span>Unidad ${u.n}</span> ${u.nombre}</h2>`}${u.lecciones.map(l => { const e = P.estadoLeccion(l); return `<a class="lec${l === px ? ' prox' : ''}" href="#/leccion/${l.id}"><b>${l.title}</b><small>${l.level} · ${l.mins} min</small><span class="es">${e.lista ? `Lista · ${Math.round(e.primera / e.n * 100)}% a la primera` : e.h ? `${e.h} de ${e.n}` : l === px ? 'Seguí por acá' : ''}</span></a>`; }).join('')}</section>`).join('')}</div>`, id);
}

// ---------- Lección ----------
function leccion(id) {
  const l = LECCIONES[id]; if (!l) return ir('hoy'); if (!abierta(l.materia)) return ir('materia/' + l.materia); menu(l.materia);
  const u = MATERIAS[l.materia].unidades.find(x => x.n === l.unidad), todas = leccionesDe(l.materia), sig = todas[todas.indexOf(l) + 1];
  pintar(`<article class="ancho lectura"><a class="volver" href="#/materia/${l.materia}">${MATERIAS[l.materia].extra ? u.nombre : `Unidad ${u.n}: ${u.nombre}`}</a><h1>${l.title}</h1><p class="baj">${l.goal}</p><div class="cuerpo"></div><h2 class="prac">Practicá</h2><p class="baj">Intentá antes de pedir pistas. ${TACTIL ? "Tocá" : "Pasá el mouse por"} los números del <b>paso a paso</b>, por el código o por las palabras subrayadas, y te las explico. Lo que falles vuelve mañana en Repaso.</p><div class="ts"></div>
  <section class="rec"><h2>Para llevarte</h2><div><div><h3>Recordá</h3><ul>${l.recap.remember.map(x => `<li>${esc(x)}</li>`).join('')}</ul></div><div><h3>Errores típicos</h3><ul>${l.recap.pitfalls.map(x => `<li>${esc(x)}</li>`).join('')}</ul></div></div></section>
  <div class="pie"></div></article>`, l.materia);
  const c = vista.querySelector('.cuerpo'); l.body.forEach(b => c.append(bloque(b))); c.querySelectorAll('.armar').forEach(x => x.append(taller(x.dataset.taller)));
  const pie = () => { const e = P.estadoLeccion(l); vista.querySelector('.pie').innerHTML = `<p>${e.lista ? `Lección completa: ${e.primera} de ${e.n} bien a la primera.` : `Llevás ${e.h} de ${e.n} ejercicios.`}</p>${barra(e.h, e.n)}${sig ? `<a class="pri${e.lista ? '' : ' suave'}" href="#/leccion/${sig.id}">Siguiente: ${sig.title}</a>` : `<a class="pri suave" href="#/materia/${l.materia}">Volver a ${MATERIAS[l.materia].nombre}</a>`}`; };
  l.tasks.forEach((t, i) => vista.querySelector('.ts').append(tarea(t, { numero: i + 1, alTerminar: () => { pie(); menu(l.materia); festejarMateria(l.materia); } }))); pie();
}

// ---------- Repaso ----------
function repaso() {
  menu('repaso'); let cola = P.pendientes().filter(id => TAREAS[id]);
  if (!cola.length) {
    const c = Object.values(P.datos().cartas), prox = c.map(x => x.toca).sort()[0];
    pintar(`<div class="ancho"><h1>Repaso</h1><p class="baj">${prox ? `Estás al día. El próximo repaso es el ${prox.split('-').reverse().join('/')}.` : 'Todavía no hay nada para repasar. A medida que resuelvas ejercicios, van a volver acá a los 1, 3, 7, 16, 35 y 75 días.'}</p>${c.length ? '<button class="pri adel">Practicar 10 igual</button>' : '<a class="pri" href="#/hoy">Ir a la primera lección</a>'}</div>`);
    const b = vista.querySelector('.adel'); if (b) b.onclick = () => jugar(barajar(Object.keys(P.datos().cartas).filter(id => TAREAS[id])).slice(0, 10)); return;
  }
  // Mezcla materias: cuesta más, pero obliga a elegir la herramienta (práctica intercalada).
  jugar(barajar(cola.slice(0, 15)));
}
function jugar(cola) {
  let i = 0, bien = 0; const total = cola.length;
  const paso = () => {
    soltarEditores();
    if (i >= total) { menu('repaso'); pintar(`<div class="ancho"><h1>Repaso terminado</h1><p class="baj">${bien} de ${total} bien a la primera. Los que fallaste vuelven mañana.</p><a class="pri" href="#/hoy">Volver a Hoy</a> ${P.pendientes().some(id => TAREAS[id]) ? '<button class="mini mas">Seguir con más</button>' : ''}</div>`); const m = vista.querySelector('.mas'); if (m) m.onclick = repaso; return; }
    const t = TAREAS[cola[i]], l = LECCIONES[t.leccion];
    pintar(`<div class="ancho lectura"><h1>Repaso</h1><p class="baj">${i + 1} de ${total} · ${MATERIAS[t.materia].corto}${l ? ` · <a href="#/leccion/${l.id}">${l.title}</a>` : ''}</p>${barra(i, total)}<div class="ts"></div><div class="pie"><button class="mini sal">Saltear</button></div></div>`, t.materia);
    const s = vista.querySelector('.sal'); s.onclick = () => { i++; paso(); };
    vista.querySelector('.ts').append(tarea(t, { modo: 'repaso', alTerminar: p => { bien += p; s.textContent = i + 1 < total ? 'Siguiente' : 'Terminar'; s.className = 'pri'; menu('repaso'); } }));
  };
  paso();
}

// ---------- Simulacro ----------
function simulacro() {
  menu('simulacro'); const ex = P.datos().examenes; let m = 'p2';
  const dib = () => {
    const us = MATERIAS[m].unidades.filter(u => Object.values(TAREAS).some(t => t.materia === m && t.unidad === u.n && t.t === 'mcq'));
    pintar(`<div class="ancho"><h1>Simulacro</h1><p class="baj">${NUM} preguntas en ${MINUTOS} minutos. No hay pistas, y el resultado aparece recién al entregar. Se aprueba con ${APRUEBA}%.</p>
    <form class="conf"><fieldset><legend>Materia</legend>${CURSO.map(x => `<label><input type="radio" name="m" value="${x.id}"${x.id === m ? ' checked' : ''}> ${x.nombre}</label>`).join('')}</fieldset>
    <fieldset><legend>Unidades</legend>${us.map(u => `<label><input type="checkbox" name="u" value="${u.n}" checked> ${u.n}. ${u.nombre}</label>`).join('')}</fieldset>
    <label class="sw"><input type="checkbox" name="cod" checked> Incluir 2 ejercicios de escribir ${m === 'p2' ? 'C#' : 'SQL'}</label><button class="pri">Empezar</button></form>
    ${ex.length ? `<h2>Anteriores</h2><table class="info"><thead><tr><th>Fecha</th><th>Materia</th><th>Resultado</th><th>Tiempo</th></tr></thead><tbody>${ex.map(e => `<tr><td>${e.f.split('-').reverse().join('/')}</td><td>${MATERIAS[e.m].nombre}</td><td><b class="${e.p >= APRUEBA ? 'bien' : 'mal'}">${e.p}%</b></td><td>${e.min} min</td></tr>`).join('')}</tbody></table>` : ''}</div>`, m);
    const f = vista.querySelector('form'); f.onchange = e => { if (e.target.name === 'm') { m = e.target.value; dib(); } };
    f.onsubmit = e => { e.preventDefault(); const u = [...f.querySelectorAll('[name=u]:checked')].map(x => +x.value); if (!u.length) return aviso('Elegí al menos una unidad'); rendir(m, u, f.cod.checked); };
  }; dib();
}
function rendir(m, us, cod) {
  soltarEditores();
  const pool = Object.values(TAREAS).filter(t => t.materia === m && us.includes(t.unidad));
  const code = cod ? barajar(pool.filter(t => t.t === 'cs' || t.t === 'sql')).slice(0, 2) : [], teo = pool.filter(t => !['cs', 'sql'].includes(t.t));
  // Reparte entre unidades para que ninguna quede afuera
  const por = us.map(u => barajar(teo.filter(t => t.unidad === u))), eleg = [];
  while (eleg.length < NUM - code.length && por.some(x => x.length)) for (const x of por) if (x.length && eleg.length < NUM - code.length) eleg.push(x.pop());
  const qs = [...barajar(eleg), ...code], resp = new Map(), t0 = Date.now(), fin = t0 + MINUTOS * 60000;
  pintar(`<div class="ancho lectura examen"><div class="reloj"><b>${MATERIAS[m].nombre}</b><span class="cta"></span><span class="t"></span><button class="pri ent">Entregar</button></div><div class="ts"></div><div class="pie"><button class="pri ent">Entregar</button></div></div>`, m);
  const cont = () => { vista.querySelector('.cta').textContent = `${resp.size} de ${qs.length} respondidas`; };
  qs.forEach((t, i) => vista.querySelector('.ts').append(tarea(t, { modo: 'examen', numero: i + 1, alResponder: r => { r === '' ? resp.delete(t.id) : resp.set(t.id, r); cont(); } }))); cont();
  const tic = () => { const s = Math.max(0, Math.round((fin - Date.now()) / 1000)), x = vista.querySelector('.t'); if (!x) return; x.textContent = Math.floor(s / 60) + ':' + String(s % 60).padStart(2, '0'); x.classList.toggle('mal', s < 300); if (!s) entregar(); };
  const rel = setInterval(tic, 1000); tic(); let ya = false;
  salir = () => confirm('Si salís, el simulacro se pierde. ¿Salir igual?') && (clearInterval(rel), true);
  const entregar = async () => {
    if (ya) return; ya = true; clearInterval(rel); vista.querySelectorAll('.ent').forEach(b => { b.disabled = true; b.textContent = 'Corrigiendo…'; });
    const r = [];
    for (const t of qs) { const x = resp.get(t.id); let ok = false; if (x !== undefined) try { ok = ['cs', 'sql'].includes(t.t) ? (await corregirCodigo(t, x)).ok : acierta(t, x); } catch {} r.push({ t, x, ok }); P.anotar(t.id, ok); }
    salir = null; const b = r.filter(x => x.ok).length, p = Math.round(b / qs.length * 100), min = Math.max(1, Math.round((Date.now() - t0) / 60000));
    P.sumarExamen({ f: P.hoy(), m, p, min }); soltarEditores(); menu('simulacro');
    const flojas = us.map(u => { const y = r.filter(x => x.t.unidad === u); return { u: MATERIAS[m].unidades.find(z => z.n === u), b: y.filter(x => x.ok).length, n: y.length }; }).filter(x => x.n && x.b / x.n < .7).sort((a, c) => a.b / a.n - c.b / c.n);
    const mostrar = (t, x) => x === undefined ? '<i>Sin responder</i>' : t.t === 'mcq' ? t.opts[x] : `<pre class="cod">${esc(x)}</pre>`;
    const bien = t => t.t === 'mcq' ? t.opts[t.a] : `<pre class="cod">${esc(t.t === 'val' ? t.a : t.solution || t.a[0])}</pre>`;
    pintar(`<div class="ancho lectura"><h1>${p >= APRUEBA ? 'Aprobado' : 'Todavía no'}: ${p}%</h1><p class="baj">${b} de ${qs.length} correctas en ${min} minuto${min === 1 ? '' : 's'}. Las que fallaste ya están en Repaso para mañana.</p>
    ${flojas.length ? `<h2>Por dónde seguir</h2><ul class="flo">${flojas.map(x => `<li><b>Unidad ${x.u.n}: ${x.u.nombre}</b> (${x.b} de ${x.n})<br>${x.u.lecciones.map(l => `<a href="#/leccion/${l.id}">${l.title}</a>`).join(' · ')}</li>`).join('')}</ul>` : ''}
    <h2>Corrección</h2>${r.map(({ t, x, ok }, i) => `<section class="tarea corr"><header><span class="tipo">${i + 1}. Unidad ${t.unidad}</span><span class="est ${ok ? 'bien' : 'mal'}">${ok ? 'Bien' : 'Mal'}</span></header><div class="q">${t.q}</div>${t.code ? `<pre class="cod">${esc(t.code)}</pre>` : ''}<p><b>Tu respuesta:</b></p><div>${mostrar(t, x)}</div>${ok ? '' : `<p><b>Correcta:</b></p><div>${bien(t)}</div>`}<div class="why">${t.why}</div></section>`).join('')}</div>`, m);
  };
  vista.querySelectorAll('.ent').forEach(b => b.onclick = () => { const f = qs.length - resp.size; if (!f || confirm(`Te faltan ${f} sin responder. ¿Entregar igual?`)) entregar(); });
}

// ---------- Laboratorio ----------
const labSQL = new SQL.Motor(); let labDs = null;
function lab(sol = 'cs') {
  menu('lab');
  pintar(`<div class="ancho lab"><h1>Laboratorio</h1><div class="solapas">${[['cs', 'C#'], ['sql', 'SQL'], ['dos', 'Dos sesiones']].map(([k, n]) => `<a href="#/lab/${k}"${k === sol ? ' aria-current="true"' : ''}>${n}</a>`).join('')}</div><div class="cl"></div></div>`, sol === 'cs' ? 'p2' : 'bd');
  const c = vista.querySelector('.cl');
  if (sol === 'dos') { c.append(el('<p class="baj">Seis situaciones de concurrencia, grabadas con dos conexiones reales. Predecí cada resultado antes de verlo.</p>'), sesiones()); return; }
  if (sol === 'cs') {
    let v = P.borrador('lab.cs') ?? '// Escribí lo que quieras y ejecutalo.\nvar s = new Saludo("Cursada");\nConsole.WriteLine(s.Decir());\n\nclass Saludo\n{\n    private string nombre;\n    public Saludo(string nombre) { this.nombre = nombre; }\n    public string Decir() => $"Hola, {nombre}";\n}\n';
    c.innerHTML = '<div class="ed"></div><div class="barra"><button class="pri">Ejecutar</button><span class="tecla">' + (TACTIL ? '' : CORRER) + '</span></div><div class="sal" hidden></div>' + (WEB ? '<p class="baj">En el navegador, C# corre sin hilos (Thread) ni JsonSerializer, y los archivos que crees duran hasta cerrar la página.</p>' : '');
    const co = () => correrEn(c.querySelector('.sal'), 'cs', v); c.querySelector('.pri').onclick = co;
    editor(c.querySelector('.ed'), { codigo: v, lenguaje: 'cs', min: 16, max: 26, alCorrer: co, alCambiar: x => { v = x; P.borrador('lab.cs', x); } }); return;
  }
  let v = P.borrador('lab.sql') ?? 'SELECT * FROM empleados;\n', ed;
  c.innerHTML = `<div class="labsql"><aside><label>Base <select>${Object.entries(BASES).map(([k, b]) => `<option value="${k}">${b.nombre}</option>`).join('')}</select></label><p class="desc"></p><div class="arb"></div><button class="mini rst">Restaurar la base</button></aside><div><div class="ed"></div><div class="barra"><button class="pri">Ejecutar</button><button class="mini exp">Explicar el plan</button><span class="tecla">${TACTIL ? '' : CORRER + ' · '}ejecuta la selección si hay</span></div><div class="sal" hidden aria-live="polite"></div></div></div>`;
  const sel = c.querySelector('select'), sal = c.querySelector('.sal'); 
  const arbol = async () => { const [r] = await labSQL.pedir([{ sql: "SELECT t.table_name, string_agg(c.column_name || '|' || c.data_type, ',' ORDER BY c.ordinal_position) FROM information_schema.tables t JOIN information_schema.columns c USING (table_schema, table_name) WHERE table_schema = 'public' GROUP BY 1 ORDER BY 1" }]); if (!r[0].filas) return; const a = c.querySelector('.arb'); a.innerHTML = r[0].filas.map(f => `<details open><summary>${esc(f[0])}</summary><ul>${f[1].split(',').map(x => { const [n, t] = x.split('|'); return `<li>${esc(n)} <i>${esc(t.replace('character varying', 'varchar'))}</i></li>`; }).join('')}</ul></details>`).join('') || '<p class="cmd">Sin tablas todavía.</p>'; };
  const abrir = async (ds, forzar) => { sel.value = ds; c.querySelector('.desc').textContent = BASES[ds].desc; if (forzar || labDs !== ds || !labSQL.vivo) { labDs = ds; await labSQL.pedir([{ reset: BASES[ds].sql }]); } await arbol(); };
  const co = async pre => {
    const s = ed && !ed.getSelection().isEmpty() ? ed.getModel().getValueInRange(ed.getSelection()) : v; sal.hidden = false; sal.innerHTML = '<p class="cmd">Ejecutando…</p>';
    try { const [r] = await labSQL.pedir([{ sql: (pre === 'EXPLAIN' ? 'EXPLAIN ' : '') + s }]); sal.innerHTML = sqlHTML(r) || '<p class="cmd">No hay nada para ejecutar.</p>'; await arbol(); }
    catch (e) { sal.innerHTML = `<div class="err">${esc(e.message === 'TIEMPO' ? SQL.msgTiempo + ' La base se restauró.' : e.message)}</div>`; if (!labSQL.vivo) abrir(labDs, true); }
  };
  sel.onchange = () => abrir(sel.value, true); c.querySelector('.rst').onclick = () => abrir(sel.value, true).then(() => aviso('Base restaurada'));
  c.querySelector('.pri').onclick = co; c.querySelector('.exp').onclick = () => co('EXPLAIN');
  editor(c.querySelector('.ed'), { codigo: v, lenguaje: 'sql', min: 9, max: 18, alCorrer: () => co(), alCambiar: x => { v = x; P.borrador('lab.sql', x); } }).then(e => ed = e);
  abrir(labDs || 'empresa').catch(e => { sal.hidden = false; sal.innerHTML = `<div class="err">${esc(e.message)}</div>`; });
}

// ---------- Ajustes ----------
function ajustes() {
  menu('ajustes'); const t = window.aplicarTema();
  pintar(`<div class="ancho"><h1>Ajustes</h1><h2>Apariencia</h2><div class="conf"><fieldset><legend>Tema</legend>${[['sistema', WEB ? 'Como el dispositivo' : 'Como Windows'], ['claro', 'Claro'], ['oscuro', 'Oscuro']].map(([k, n]) => `<label><input type="radio" name="tema" value="${k}"${t === k ? ' checked' : ''}> ${n}</label>`).join('')}</fieldset></div>${WEB ? '' : '<p class="baj">Ctrl + y Ctrl − cambian el tamaño de todo.</p>'}<h2>Explicaciones</h2><label class="sw"><input type="checkbox" name="exp"${explicando() ? ' checked' : ''}> Explicar el código y los términos al ${TACTIL ? 'tocarlos' : 'pasar el mouse'}</label><p class="baj">${TACTIL ? '' : `En el editor, ${WEB && CORRER[0] === '⌘' ? 'Option' : 'Alt'} + E explica la línea donde está el cursor. `}En el simulacro se apagan solas.</p>
  <h2>Tu progreso</h2><p>${WEB ? 'Se guarda en este navegador. Safari borra los datos de un sitio si lo usás siete días sin entrar acá: agregá Cursada a la pantalla de inicio (iPhone y iPad) o al Dock (Mac) desde el botón Compartir, y guardá un respaldo cada tanto. Con el respaldo también lo pasás a otro dispositivo o a la app de Windows.' : 'Se guarda solo en esta computadora. Con un respaldo lo podés pasar a otra, o a la versión web.'}</p><div class="barra"><button class="mini expo">Guardar un respaldo</button><button class="mini impo">Cargar un respaldo</button><button class="mini borra">Borrar todo el progreso</button><input type="file" accept=".json,application/json" hidden></div>
  <h2>Compilador de C#</h2><div class="motor"><p class="cmd">Buscando…</p></div>
  <h2>Con qué está hecha</h2><p>El editor Monaco y el compilador de C# (Microsoft), PostgreSQL compilado a WebAssembly (PGlite, de ElectricSQL), ${WEB ? '.NET en WebAssembly (del paquete WasmSharp, de Jake Yallop)' : 'Electron'}, y las tipografías Atkinson Hyperlegible y JetBrains Mono.</p></div>`);
  CS.estado().then(x => { const m = vista.querySelector('.motor'); if (m) m.innerHTML = x.ok ? `<p>Funcionando con .NET ${esc(x.version)}.</p>` : SIN_SDK + (x.motivo ? `<p class="cmd">${esc(x.motivo)}</p>` : ''); });
  vista.querySelector('[name=exp]').onchange = e => explicando(e.target.checked);
  vista.querySelectorAll('[name=tema]').forEach(r => r.onchange = () => window.aplicarTema(r.value));
  vista.querySelector('.expo').onclick = () => { bajar(new Blob([P.exportar()], { type: 'application/json' }), 'cursada-respaldo-' + P.hoy() + '.json'); };
  const f = vista.querySelector('[type=file]'); vista.querySelector('.impo').onclick = () => f.click();
  f.onchange = async () => { try { P.importar(await f.files[0].text()); aviso('Respaldo cargado'); ponerColor(); menu('ajustes'); avisarPerdidos(); } catch { aviso('Ese archivo no es un respaldo de Cursada'); } f.value = ''; };
  vista.querySelector('.borra').onclick = () => { if (confirm('Se borran tus respuestas, repasos, simulacros, el reto y lo que tipeaste del proyecto. No se puede deshacer. ¿Borrar?')) { P.borrarTodo(); ponerColor(); aviso('Progreso borrado'); menu('ajustes'); } };
}

// ---------- Navegación ----------
const ir = h => { location.hash = '#/' + h; };
let actual = null;   // null: la primera vez siempre dibuja, aunque la dirección no tenga #/...
function ruta() {
  if (location.hash === actual) return;
  if (salir && !salir()) { history.replaceState(null, '', actual || '#/hoy'); return; }
  salir = null; actual = location.hash; soltarEditores();
  const [a, b] = location.hash.slice(2).split('/');
  if (a === 'materia' && MATERIAS[b]) materia(b); else if (a === 'leccion') leccion(b); else if (a === 'repaso') repaso(); else if (a === 'simulacro') simulacro(); else if (a === 'lab') lab(['cs', 'sql', 'dos'].includes(b) ? b : 'cs'); else if (a === 'ajustes') ajustes(); else if (a === 'reto') reto(); else if (a === 'proyecto') proyecto(); else hoy();
  vista.focus({ preventScroll: true });
}
addEventListener('hashchange', ruta);
// En pantallas angostas el menú se abre con un botón
const bm = document.getElementById('menu'); const abrirMenu = si => { lado.classList.toggle('abierto', si); bm.setAttribute('aria-expanded', si); };
bm.onclick = () => abrirMenu(!lado.classList.contains('abierto')); vista.addEventListener('click', () => abrirMenu(false)); addEventListener('hashchange', () => abrirMenu(false)); lado.addEventListener('click', e => { if (e.target.closest('a')) abrirMenu(false); });
if (WEB) { navigator.storage?.persist?.().catch(() => {}); if ('serviceWorker' in navigator && location.protocol === 'https:') navigator.serviceWorker.register('sw.js').catch(() => {}); }
lado.addEventListener('click', e => { const a = e.target.closest('a'); if (a && a.getAttribute('href') === location.hash) { actual = null; ruta(); } });
await P.cargar(); ponerColor(); ruta(); avisarPerdidos(); if (!WEB) CS.estado();   // arranca el compilador de fondo, así el primer ejercicio no espera
// Si la app queda abierta de un día para el otro
let diaVisto = P.hoy(); setInterval(() => { if (P.hoy() !== diaVisto && !salir) { diaVisto = P.hoy(); avisarPerdidos(); actual = actual === '#/hoy' ? null : actual; ruta(); } }, 60000);
window.__cursada = { P, R, MATERIAS, TAREAS, LECCIONES, CS, SQL, corregirCodigo, acierta };   // lo usan las pruebas automáticas
