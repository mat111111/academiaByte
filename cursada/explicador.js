// Explicaciones al pasar el mouse: cada línea de código, los pasos de cada ejercicio y los términos técnicos.
import { CX } from './cx.js';
import { csMas, sqlMas } from './reglas.js';
const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c])), C = s => `<code>${esc(s)}</code>`;
let prendido = true; try { prendido = localStorage.getItem('explicar') !== '0'; } catch {}
export const explicando = v => { if (v !== undefined) { prendido = v; try { localStorage.setItem('explicar', v ? '1' : '0'); } catch {} ocultar(); } return prendido; };

// ---------- Reglas propias, antes de las generales ----------
const TIPOS = { int: 'número entero', long: 'entero grande', double: 'número con decimales', decimal: 'número exacto, para plata', string: 'texto', bool: 'verdadero o falso', char: 'una letra', object: 'cualquier cosa', void: 'nada' };
const tipo = t => { t = t.trim(); if (TIPOS[t]) return `${C(t)} (${TIPOS[t]})`; const m = t.match(/^(\w+)<(.+)>$/), n = { List: 'una lista', Dictionary: 'un diccionario clave → valor', HashSet: 'un conjunto sin repetidos', Stack: 'una pila', Queue: 'una cola', SortedSet: 'un conjunto ordenado' }; return m && n[m[1]] ? `${C(t)} (${n[m[1]]})` : t.endsWith('[]') ? `${C(t)} (un arreglo)` : C(t); };
const VIS = { public: 'se puede usar desde cualquier lado', private: 'solo se ve adentro de esta clase', protected: 'se ve acá y en las clases hijas' };
const vis = m => { const v = Object.keys(VIS).find(k => m.includes(k)); return (v ? ` ${C(v)}: ${VIS[v]}.` : '') + (m.includes('static') ? ` ${C('static')}: hay uno solo, de la clase, no de cada objeto.` : '') + (m.includes('readonly') ? ` ${C('readonly')}: se le da valor en el constructor y no cambia más.` : ''); };
const MOD = '((?:(?:public|private|protected|static|readonly|virtual|override|abstract|new)\\s+)*)', TIP = '([\\w.]+(?:<[^;=(){}]*>)?(?:\\[\\])?)';
function cs(t, lineas, i) {
  let m; const r = csMas(t, { C, tipo, vis }); if (r) return r;
  const clase = (() => { for (let k = i; k >= 0; k--) { const x = lineas[k].match(/\b(?:class|struct)\s+(\w+)/); if (x) return x[1]; } })();
  if (/^get\b/.test(t)) return /^get\s*;/.test(t) ? 'Permite <b>leer</b> la propiedad.' : `Qué pasa cuando alguien <b>lee</b> la propiedad: ejecuta ${C(t.replace(/^get\s*/, ''))}.`;
  if ((m = t.match(/^(private\s+|protected\s+)?set\b\s*(.*)$/))) return `Qué pasa cuando alguien le <b>asigna</b> un valor. Adentro, ${C('value')} es lo que asignaron.` + (m[1] ? ` Como es ${C(m[1].trim())}, no se puede desde cualquier lado.` : '') + (/value/.test(m[2]) ? ` Acá hace: ${C(m[2])}.` : '');
  if ((m = t.match(/^(?:public\s+)?interface\s+(\w+(?:<\w+>)?)\s*(\{.*\})?/))) return `Declara la <b>interfaz</b> ${C(m[1])}: un contrato. Dice qué tiene que saber hacer quien la firme, sin decir cómo.` + (m[2] ? ` Pide: ${C(m[2].replace(/^\{\s*|\s*\}$/g, ''))}` : '');
  if ((m = t.match(/^(?:(?:public|private|static|abstract|sealed)\s+)*(class|struct|record)\s+(\w+(?:<\w+>)?)(\([^)]*\))?\s*(?::\s*([\w<>, ]+?))?(\s+where[^{]*)?\s*(\{.*\}|;)?$/)) && (m[1] !== 'class' || m[3] || m[4] || m[6])) {
    const p = (m[4] || '').split(',').map(x => x.trim()).filter(Boolean), ifs = p.filter(x => /^I[A-Z]/.test(x)), ma = p.filter(x => !/^I[A-Z]/.test(x));
    return `${m[1] === 'struct' ? 'Un <b>struct</b>: como una clase, pero se copia entero al asignarlo.' : m[1] === 'record' ? 'Un <b>record</b>: una clase corta que solo guarda datos.' : 'Declara la clase'} ${C(m[2])}` + (/\babstract\b/.test(t) ? ', que es <b>abstracta</b>: no se puede hacer new de ella' : '') + (ma.length ? `, que <b>hereda</b> de ${ma.map(C).join(', ')}` : '') + (ifs.length ? `, y <b>cumple</b> el contrato de ${ifs.map(C).join(' y ')}` : '') + '.' + (m[3] ? ` Recibe ${C(m[3])} al crearse.` : '') + (m[6] && m[6].length > 3 ? ` Todo su contenido está en esta línea: ${C(m[6].replace(/^\{\s*|\s*\}$/g, ''))}` : '');
  }
  if (clase && (m = t.match(new RegExp('^(?:(public|private|protected)\\s+)?' + clase + '\\s*\\(([^)]*)\\)\\s*(?::\\s*(base|this)\\(([^)]*)\\))?\\s*(.*)$'))) && !/^new\b|;$/.test(t.replace(/\{.*\}/, ''))) return `El <b>constructor</b> de ${C(clase)}: corre solo al hacer ${C('new ' + clase + '(…)')}.` + (m[2] ? ` Recibe ${C(m[2])}.` : '') + (m[3] ? ` Antes de su cuerpo llama al ${m[3] === 'base' ? 'constructor de la <b>madre</b>' : 'otro constructor de esta misma clase'}${m[4] ? `, y le pasa ${C(m[4])}` : ''}.` : '') + (/^\{.*\S.*\}$/.test(m[5]) ? ` Después hace: ${C(m[5].slice(1, -1).trim())}` : '');
  if ((m = t.match(new RegExp('^' + MOD + TIP + '\\s+(\\w+)\\s*\\{\\s*get;\\s*(?:(private|protected)?\\s*(set|init);)?\\s*\\}\\s*(?:=\\s*(.+);)?$')))) return `La <b>propiedad</b> ${C(m[3])}, de tipo ${tipo(m[2])}. Se puede leer` + (!m[5] ? ', pero solo se le da valor en el constructor.' : m[4] ? `, pero solo se modifica ${m[4] === 'private' ? 'desde esta clase' : 'desde esta clase y sus hijas'}.` : ' y modificar.') + (m[6] ? ` Arranca en ${C(m[6])}.` : '');
  if ((m = t.match(new RegExp('^' + MOD + TIP + '\\s+(\\w+)$'))) && lineas.slice(i + 1, i + 4).some(x => /^\s*(get|set)\b/.test(x))) return `La <b>propiedad</b> ${C(m[3])}, de tipo ${tipo(m[2])}. Se usa como un dato, pero por abajo ejecuta el get o el set.` + vis(m[1]);
  if ((m = t.match(new RegExp('^' + MOD + TIP + '\\s+(\\w+(?:\\s*,\\s*\\w+)*)\\s*(?:=\\s*(.+))?;$'))) && m[1].trim() && !/^(return|throw|using|await|yield)$/.test(m[2])) return `${/,/.test(m[3]) ? 'Los <b>campos</b>' : 'El <b>campo</b>'} ${C(m[3])}, de tipo ${tipo(m[2])}: ${m[1].includes('static') ? 'un dato compartido por todos los objetos' : 'un dato que guarda cada objeto'}.` + (m[4] ? ` Arranca con ${C(m[4])}.` : '') + vis(m[1].replace('static', ''));
  if ((m = t.match(/^\[(.+)\]\s*=\s*(.+?),?$/))) return `Carga una pareja en el diccionario: la clave ${C(m[1])} lleva a ${C(m[2])}.`;
  if ((m = t.match(/^while\s*\((.+)\)\s*\{\s*(.+?)\s*\}$/)) || (m = t.match(/^while\s*\(((?:[^()]|\([^()]*\))+)\)\s*([^{\s].*)$/))) return `<b>Repite</b> mientras se cumpla ${C(m[1])}. En cada vuelta hace: ${C(m[2])}`;
  if ((m = t.match(/^(\w+)\.(\w+)\((.*?)\);\s*\w+\.\w+\(/))) return `Varias instrucciones en una línea, de izquierda a derecha. La primera llama a ${C(m[2])} de ${C(m[1])}.`;
  return '';
}
function sql(t) {
  let m; const r = sqlMas(t, { C }); if (r) return r;
  if (/^UNION ALL/i.test(t)) return '<b>UNION ALL</b> pega las filas de las dos consultas, con repetidos.';
  if (/^UNION/i.test(t)) return '<b>UNION</b> pega las filas de las dos consultas y saca las repetidas.';
  if ((m = t.match(/^SAVEPOINT\s+(\w+)/i))) return `Marca un punto de guardado, ${C(m[1])}: se puede volver hasta acá sin perder todo.`;
  if ((m = t.match(/^WITH\s+(\w+)\s+AS/i))) return `<b>WITH</b> le pone nombre a una consulta (${C(m[1])}) para usarla abajo como si fuera una tabla.`;
  if (/^DECLARE/i.test(t)) return 'Acá se declaran las <b>variables</b> que usa la función.';
  if (/^\$\$\s*LANGUAGE/i.test(t)) return 'Termina el cuerpo de la función y dice en qué lenguaje está: <b>plpgsql</b>, el SQL con variables y condiciones.';
  if ((m = t.match(/^(BEFORE|AFTER)\s+(.+?)\s+ON\s+(\w+)/i))) return `El trigger corre <b>${/before/i.test(m[1]) ? 'antes' : 'después'}</b> de ${C(m[2])} en ${C(m[3])}.`;
  if ((m = t.match(/^FOR EACH ROW EXECUTE FUNCTION\s+(\w+)/i))) return `Una vez <b>por cada fila</b> afectada, llama a la función ${C(m[1])}.`;
  if ((m = t.match(/^(NEW|OLD)\.(\w+)\s*:=\s*(.+?);?$/i))) return `Cambia ${C(m[2])} de la fila que se está por guardar: pasa a valer ${C(m[3])}.`;
  if ((m = t.match(/^PRIMARY KEY\s*\((.+)\)/i))) return `La clave primaria es ${/,/.test(m[1]) ? 'la <b>combinación</b> de' : ''} ${C(m[1])}: no se puede repetir.`;
  if ((m = t.match(/^(\w+)\s+((?:VARCHAR|DECIMAL|NUMERIC)\s*\([\d, ]+\)|INTEGER|INT|TEXT|DATE|BOOLEAN|TIMESTAMP|NUMERIC)(?!\w)(.*?),?$/i)) && !/^(select|from|where|and|or|set)$/i.test(m[1])) {
    const r = m[3], x = []; if (/PRIMARY KEY/i.test(r)) x.push('es la <b>clave primaria</b>'); if (/NOT NULL/i.test(r)) x.push('es obligatoria'); if (/UNIQUE/i.test(r)) x.push('no se puede repetir'); const f = r.match(/REFERENCES\s+(\w+)/i); if (f) x.push(`apunta a la tabla ${C(f[1])} (clave foránea)`); const k = r.match(/CHECK\s*\((.+?)\)/i); if (k) x.push(`tiene que cumplir ${C(k[1])}`); const d = r.match(/DEFAULT\s+(\S+)/i); if (d) x.push(`si no la mandás, vale ${C(d[1])}`); if (/ON DELETE CASCADE/i.test(r)) x.push('si se borra el dueño, se borra esta fila');
    return `La columna ${C(m[1])}, de tipo ${C(m[2])}${x.length ? ': ' + x.join('; ') : ''}.`;
  }
  return '';
}
const DK = { FROM: 'De qué imagen se parte. <code>AS</code> le pone nombre a la etapa.', WORKDIR: 'La carpeta de trabajo adentro del contenedor: lo que sigue pasa ahí.', COPY: 'Copia archivos adentro de la imagen: primero el origen, después el destino. <code>--from</code> los trae de otra etapa.', RUN: 'Ejecuta un comando <b>al construir</b> la imagen y guarda el resultado como una capa.', EXPOSE: 'Anota qué puerto usa el programa. No lo publica: eso lo hace <code>-p</code>.', ENTRYPOINT: 'Lo que se ejecuta <b>al arrancar</b> el contenedor.', ENV: 'Define una variable de entorno.' };
const YM = { services: 'Empieza la lista de servicios: cada uno será un contenedor.', build: 'Construye la imagen con el Dockerfile de esa carpeta. El punto es la actual.', image: 'Usa una imagen ya hecha, bajada de Docker Hub.', ports: 'Puertos que se publican en tu PC, como afuera:adentro.', environment: 'Variables de entorno que recibe el contenedor.', volumes: 'Discos que sobreviven aunque se borre el contenedor.', depends_on: 'Qué servicios arrancan antes que este.' };
export function explicar(src, lang, i) {
  const lineas = src.split('\n'), l = lineas[i] || '', t = l.trim(); if (!t) return '';
  const sinCom = t.replace(/\s*\/\/(?=(?:[^"]*"[^"]*")*[^"]*$).*$/, ''), com = t.slice(sinCom.length).replace(/^\s*\/\/\s*/, '');
  if (lang === 'cs' && sinCom) { const r = cs(sinCom, lineas, i); if (r) return r + (com ? ` <i>${esc(com)}</i>` : ''); }
  if (lang === 'sql') { const r = sql(t); if (r) return r; }
  if (lang === 'docker') { const m = t.match(/^([A-Z]+)\s/); return m && DK[m[1]] ? DK[m[1]] : t[0] === '#' ? 'Un comentario: está para que lo lea una persona.' : ''; }
  if (lang === 'yaml') { const m = t.match(/^(\w+):\s*(.*)$/); return m && YM[m[1]] ? YM[m[1]] : m && !m[2] ? `El servicio o disco llamado ${C(m[1])}.` : m ? `${C(m[1])} vale ${C(m[2])}.` : t[0] === '-' ? `Un elemento de la lista: ${C(t.slice(1).trim())}` : ''; }
  if (['txt', 'html'].includes(lang)) return '';
  if (lang === 'sh' && /^docker /.test(t)) return `Un comando de Docker para escribir en la terminal.` + (/#/.test(t) ? ` <i>${esc(t.split('#')[1].trim())}</i>` : '');
  return CX.explainLine(l, lang, CX.context(src, lang), i) || '';
}
const palabra = (src, lang, i, col) => { const x = CX.context(src, lang), t = CX.tokenAt(x.lines[i] || '', col); return t ? CX.explainToken(t, lang, x, i) || '' : ''; };

// ---------- Globo ----------
const globo = document.createElement('div'); globo.id = 'globo'; globo.setAttribute('role', 'tooltip'); globo.hidden = true; document.body.append(globo);
let rel, dueno = null;
export function ocultar(ms = 0) { clearTimeout(rel); rel = setTimeout(() => { globo.hidden = true; dueno = null; }, ms); }
function mostrar(html, x, y, abajo) {
  clearTimeout(rel); globo.innerHTML = html; globo.hidden = false;
  const w = globo.offsetWidth, h = globo.offsetHeight; globo.style.left = Math.max(8, Math.min(x, innerWidth - w - 8)) + 'px';
  globo.style.top = (abajo + h + 8 < innerHeight ? abajo + 6 : Math.max(8, y - h - 6)) + 'px';
}
globo.addEventListener('mouseenter', () => clearTimeout(rel)); globo.addEventListener('mouseleave', () => ocultar(200));
document.addEventListener('scroll', () => ocultar(), true); document.addEventListener('keydown', e => { if (e.key === 'Escape') ocultar(); }); addEventListener('hashchange', () => ocultar());
const deLinea = (src, lang, i, col) => { const a = explicar(src, lang, i), b = lang === 'cs' || lang === 'sql' || lang === 'js' ? palabra(src, lang, i, col) : ''; return a || b ? `<div class="g1">Línea ${i + 1}</div>${a ? `<div>${a}</div>` : ''}${b ? `<div class="g2">${b}</div>` : ''}` : ''; };

// Código fijo (pre). Con el teclado: Tab hasta el código y flechas.
export function explicarPre(pre, src, lang) {
  pre.tabIndex = 0; pre.classList.add('expl'); let r, k = -1;
  const lugar = (x, y) => { const c = document.caretPositionFromPoint?.(x, y); if (c) return c; const q = document.caretRangeFromPoint?.(x, y); return q && { offsetNode: q.startContainer, offset: q.startOffset }; };   // la segunda es la de Safari
  const punto = (x, y) => { const cs = getComputedStyle(pre), c = lugar(x, y); let n = 0; if (!c || !pre.contains(c.offsetNode)) return null; const w = document.createTreeWalker(pre, NodeFilter.SHOW_TEXT | NodeFilter.SHOW_ELEMENT); while (w.nextNode()) { const q = w.currentNode; if (q === c.offsetNode) { if (q.nodeType === 3) n += c.offset; break; } if (q.nodeType === 3) n += q.length; else if (q.tagName === 'BR') n++; } const a = src.slice(0, n).split('\n'); return { i: a.length - 1, col: a.at(-1).length, alto: parseFloat(cs.lineHeight) || 21 }; };
  pre.addEventListener('mousemove', e => { if (!prendido) return; clearTimeout(r); const { clientX: x, clientY: y } = e; r = setTimeout(() => { const p = punto(x, y); const h = p && deLinea(src, lang, p.i, p.col); h ? mostrar(h, x + 12, y - 12, y + 12) : ocultar(); }, globo.hidden ? 260 : 60); });
  pre.addEventListener('click', e => { if (!prendido || !getSelection().isCollapsed) return; clearTimeout(r); const p = punto(e.clientX, e.clientY), h = p && deLinea(src, lang, p.i, p.col); if (h) mostrar(h, e.clientX - 20, e.clientY - 14, e.clientY + 16); });
  pre.addEventListener('mouseleave', () => { clearTimeout(r); ocultar(250); });
  pre.addEventListener('keydown', e => { if (!['ArrowDown', 'ArrowUp'].includes(e.key)) return; e.preventDefault(); const L = src.split('\n'); do k += e.key === 'ArrowDown' ? 1 : -1; while (L[k] !== undefined && !L[k].trim()); k = Math.max(0, Math.min(L.length - 1, k)); const b = pre.getBoundingClientRect(), a = parseFloat(getComputedStyle(pre).lineHeight) || 21; const h = deLinea(src, lang, k, -1); if (h) mostrar(h, b.left + 40, b.top + a * k, b.top + a * (k + 1) + 12); });
  pre.addEventListener('blur', () => { k = -1; ocultar(150); });
}
export function explicarEn(src, lang, i, b) { const h = deLinea(src, lang, i, -1); mostrar(h || '<div>Poné el cursor en una línea con código.</div>', b.left, b.top, b.bottom); }
// Editor de Monaco. No tapa el mensaje cuando la línea tiene un error marcado.
export function explicarEditor(ed, lang) {
  let r; const m = ed.getModel();
  ed.onMouseMove(e => { clearTimeout(r); const p = e.target.position; if (!prendido || !p || e.target.type !== 6) return ocultar(200); const { posx, posy } = e.event; const x = posx - scrollX, y = posy - scrollY;
    r = setTimeout(() => { if (m.isDisposed() || monaco.editor.getModelMarkers({ resource: m.uri }).some(k => k.startLineNumber <= p.lineNumber && k.endLineNumber >= p.lineNumber)) return ocultar(); const h = deLinea(m.getValue(), lang, p.lineNumber - 1, p.column - 1); h ? mostrar(h, x + 12, y - 14, y + 14) : ocultar(); }, globo.hidden ? 320 : 80); });
  ed.onMouseLeave(() => { clearTimeout(r); ocultar(250); }); m.onDidChangeContent(() => { clearTimeout(r); ocultar(); });
  ed.onKeyDown(e => { if (e.altKey && e.keyCode === monaco.KeyCode.KeyE) { e.preventDefault(); const p = ed.getPosition(), b = ed.getDomNode().getBoundingClientRect(), v = ed.getScrolledVisiblePosition(p); const h = deLinea(m.getValue(), lang, p.lineNumber - 1, p.column - 1); if (h) mostrar(h, b.left + v.left, b.top + v.top, b.top + v.top + v.height); } });
}

// Los números de "Paso a paso" de un ejercicio
export function tiraPasos(pasos) {
  const n = document.createElement('div'); n.className = 'tira';
  n.innerHTML = `<span>Paso a paso</span>${pasos.map((_, i) => `<button type="button" data-i="${i}" aria-label="Paso ${i + 1}">${i + 1}</button>`).join('')}<button type="button" class="todos">Ver todos</button><ol hidden>${pasos.map(p => `<li>${p}</li>`).join('')}</ol>`;
  const ver = b => { const c = b.getBoundingClientRect(), i = +b.dataset.i; dueno = b; mostrar(`<div class="g1">Paso ${i + 1} de ${pasos.length}</div><div>${pasos[i]}</div>`, c.left - 12, c.top, c.bottom); b.classList.add('visto'); };
  n.querySelectorAll('[data-i]').forEach(b => { b.onmouseenter = b.onfocus = b.onclick = () => ver(b); b.onmouseleave = b.onblur = () => ocultar(250); });
  const t = n.querySelector('.todos'), o = n.querySelector('ol'); t.onclick = () => { o.hidden = !o.hidden; t.textContent = o.hidden ? 'Ver todos' : 'Esconder'; };
  return n;
}

// ---------- Términos ----------
const TERMINOS = [
 ['virtual', 'Marca un método que las clases hijas pueden redefinir con override.'], ['override', 'Reemplaza la versión de la madre. Decide el objeto real, no la variable.'], ['polimorfismo', 'El mismo pedido, respondido distinto según el objeto real.'], ['encapsulamiento', 'Esconder los datos y dejar tocarlos solo por métodos que cuidan las reglas.'],
 ['herencia', 'Una clase "es un" caso de otra, y recibe todo lo que tiene.'], ['composición', 'El todo crea sus partes, y sin él no existen.'], ['agregación', 'El todo usa partes que existen por su cuenta.'], ['clases? abstractas?', 'No se puede crear con new: es la base para sus hijas, y puede dejar métodos sin código.'], ['interfaz|interfaces', 'Un contrato: qué métodos hay que tener, sin decir cómo.'],
 ['constructor(?:es)?', 'El método que corre al hacer new y deja el objeto listo.'], ['instancias?', 'Un objeto concreto, creado a partir de una clase.'], ['referencias?', 'La "flecha" hacia un objeto. Copiarla no copia el objeto.'], ['Stack(?! *<)', 'Memoria ordenada de las llamadas: variables locales que desaparecen al salir de la función.'], ['Heap', 'Memoria donde viven los objetos creados con new.'], ['recolector(?: de basura)?', 'Libera solo los objetos que ya nadie usa.'],
 ['SRP|responsabilidad única', 'Una clase, un solo motivo para cambiar.'], ['abierto/cerrado', 'Agregar cosas nuevas sin modificar lo que ya anda.'], ['Liskov', 'Una hija tiene que poder reemplazar a su madre sin sorpresas.'], ['segregación de interfaces', 'Muchas interfaces chicas en lugar de una enorme.'], ['inversión de dependencias', 'Depender de una interfaz, no de una clase concreta.'], ['inyección de dependencias', 'Recibir de afuera lo que se necesita, en lugar de crearlo adentro.'],
 ['Strategy', 'Un algoritmo que se cambia por otro, como un objeto intercambiable.'], ['Observer', 'Uno cambia y avisa a todos los suscriptos.'], ['Adapter', 'Traduce entre dos interfaces que no encajan.'], ['Decorator', 'Envuelve a un objeto y le agrega algo, sin cambiar su interfaz.'], ['Composite', 'Trata igual a una pieza y a un grupo de piezas.'], ['Singleton', 'Garantiza un único objeto de esa clase.'], ['Builder', 'Arma un objeto complejo paso a paso.'], ['Template Method', 'La madre fija los pasos y las hijas completan algunos.'], ['Chain of Responsibility', 'El pedido pasa de uno a otro hasta que alguien lo resuelve.'], ['Factory(?: Method)?', 'Un lugar que decide qué objeto crear.'],
 ['clave primaria|PRIMARY KEY', 'La columna, o columnas, que identifica a cada fila. No se repite ni puede ser NULL.'], ['claves? foráneas?', 'Una columna que apunta a la clave de otra tabla.'], ['superclave', 'Columnas que identifican una fila, aunque sobre alguna.'], ['clave candidata|candidatas?', 'Una superclave a la que no le sobra nada.'], ['NULL', 'Valor desconocido. No es 0 ni un texto vacío, y comparar con él nunca da verdadero.'], ['subconsultas?', 'Una consulta adentro de otra.'], ['correlacionada', 'Subconsulta que mira la fila de afuera y se calcula para cada una.'], ['CTE', 'Una consulta con nombre (WITH), usable como si fuera una tabla.'],
 ['1FN', 'Primera forma normal: un solo valor por celda.'], ['2FN', 'Segunda forma normal: nada depende de una parte de la clave.'], ['3FN', 'Tercera forma normal: nada depende de una columna que no es clave.'], ['BCNF', 'Todo lo que determina a otra cosa es clave candidata.'], ['4FN', 'Sin dos listas independientes en la misma tabla.'], ['transacci(?:ón|ones)', 'Un grupo de cambios que se guardan todos o ninguno.'], ['atomicidad', 'Todo o nada.'], ['consistencia', 'Los datos cumplen siempre las reglas.'], ['triggers?', 'Una función que la base ejecuta sola cuando cambia una tabla.'], ['índices? parcial', 'Un índice que solo guarda algunas filas.'], ['Seq Scan', 'Leer la tabla entera, fila por fila.'], ['optimizador', 'La parte de la base que elige el plan más barato.'],
 ['Read committed', 'Cada consulta ve lo último confirmado. Es el nivel normal de PostgreSQL.'], ['Repeatable read', 'Toda la transacción ve la misma foto.'], ['Serializable', 'El resultado es como si las transacciones fueran de a una.'], ['fantasmas?', 'Aparecen filas nuevas al repetir la consulta.'], ['máscara', 'Dice qué parte de la IP es la red.'], ['DHCP', 'El servicio que reparte las IP solo.'], ['hash', 'Un cálculo de ida: del resultado no se vuelve al original.'], ['contenedor(?:es)?', 'Un programa corriendo aislado, con todo lo que necesita.'],
].map(([r, d]) => [new RegExp(`(^|[^\\p{L}\\p{N}_])(${r})(?![\\p{L}\\p{N}_])`, 'iu'), d]);
export function terminos(raiz) {
  const usados = new Set(), w = document.createTreeWalker(raiz, NodeFilter.SHOW_TEXT), ns = []; while (w.nextNode()) if (!w.currentNode.parentElement.closest('pre,button,.tm,a')) ns.push(w.currentNode);
  for (let n of ns) for (let i = 0; i < TERMINOS.length; i++) {
    if (usados.has(i)) continue; const m = n.data.match(TERMINOS[i][0]); if (!m) continue; usados.add(i);
    const ini = n.splitText(m.index + m[1].length); ini.splitText(m[2].length); const s = document.createElement('span'); s.className = 'tm'; s.dataset.t = i; ini.replaceWith(s); s.textContent = m[2];
  }
}
const abrirTermino = e => { const s = e.target.closest?.('.tm'); if (!s) { if (e.type === 'click' && !e.target.closest?.('#globo,.expl,.tira,.simb')) ocultar(); return; } if (!prendido) return; const b = s.getBoundingClientRect(); dueno = s; mostrar(`<div class="g1">${esc(s.textContent)}</div><div>${esc(TERMINOS[+s.dataset.t][1])}</div>`, b.left, b.top, b.bottom); };
document.addEventListener('mouseover', abrirTermino); document.addEventListener('click', abrirTermino);
document.addEventListener('mouseout', e => { if (e.target.closest?.('.tm')) ocultar(200); });
export const _terminos = TERMINOS;
