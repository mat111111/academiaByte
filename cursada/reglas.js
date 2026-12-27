// Más reglas del explicador: condiciones, bucles, métodos cortos y sentencias sueltas de SQL.
import { CX } from './cx.js';

// Separa "if (condición) lo que sigue" contando paréntesis, aunque haya otros adentro
export function partir(t) {
  const a = t.indexOf('('); let n = 0, q = null;
  for (let k = a; k < t.length; k++) {
    const c = t[k];
    if (q) { if (c === '\\') k++; else if (c === q) q = null; continue; }
    if (c === '"' || c === "'") q = c; else if (c === '(') n++; else if (c === ')' && --n === 0) return [t.slice(a + 1, k), t.slice(k + 1).trim()];
  }
  return [t.slice(a + 1), ''];
}

export function csMas(t, { C, tipo, vis }) {
  let m;
  const accion = x => {
    x = x.replace(/^\{\s*|\s*\}$/g, '').trim(); const l = x.match(/^throw new (\w+)\((.*)\);$/);
    if (l) return `corta y <b>lanza</b> ${C(l[1])}${l[2] ? ` con ${C(l[2])}` : ''}`;
    if (/^return;$/.test(x)) return 'termina el método';
    if (/^return [^;]+;$/.test(x)) return `termina y devuelve ${C(x.slice(7, -1))}`;
    return `ejecuta ${C(x)}`;
  };
  const sigue = (x, pre) => x && x !== '{' ? ` ${pre} ${accion(x)}.` : '';
  if (/^(else )?if\s*\(/.test(t)) { const [c, x] = partir(t); return `${/^else/.test(t) ? 'Si lo anterior no se cumplió, <b>pregunta</b>' : '<b>Pregunta</b>'}: ¿se cumple ${C(c)}?` + (sigue(x, 'Si es así,') || ' Si es así, entra a lo que sigue abajo.'); }
  if ((m = t.match(/^foreach\s*\(\s*(.+?)\s+in\s+/))) { const [c, x] = partir(t); const v = m[1].replace(/^(var|[\w<>[\]]+)\s+/, ''); return `<b>Recorre</b> ${C(c.slice(c.indexOf(' in ') + 4))}: en cada vuelta, ${C(v)} es un elemento.` + sigue(x, 'En cada una,'); }
  if (/^for\s*\(/.test(t)) { const [c, x] = partir(t), p = c.split(';').map(y => y.trim()); if (p.length === 3) return `<b>Repite</b>: empieza con ${C(p[0] || 'nada')}, sigue mientras ${C(p[1])}, y después de cada vuelta hace ${C(p[2])}.` + sigue(x, 'En cada una,'); }
  if (/^while\s*\(/.test(t)) { const [c, x] = partir(t); return `<b>Repite</b> mientras se cumpla ${C(c)}.` + sigue(x, 'En cada vuelta,'); }
  if ((m = t.match(/^throw new (\w+)\((.*)\);$/))) return `Corta acá y <b>lanza</b> una excepción ${C(m[1])}${m[2] ? ` con ${C(m[2])}` : ''}. La atrapa el primer catch que sirva, subiendo por quienes llamaron.`;
  if ((m = t.match(/^((?:(?:public|private|protected|static|virtual|override|abstract|new)\s+)*)([\w.]+(?:<.+?>)?(?:\[\])?)\s+(\w+)\((.*?)\)\s*=>\s*(.+?);?$/)) && !/^(return|new|await)$/.test(m[2]))
    return `El método ${C(m[3])}${m[4] ? `, que recibe ${C(m[4])}` : ''}${m[2] === 'void' ? '. Ejecuta' : `, devuelve ${tipo(m[2])}. La flecha es un <b>return</b> corto: da`} ${C(m[5])}.` + (/override/.test(m[1]) ? ' <code>override</code>: reemplaza la versión de la madre.' : '') + (/virtual/.test(m[1]) ? ' <code>virtual</code>: las hijas lo pueden redefinir.' : '') + vis(m[1]);
  if ((m = t.match(/^(?:\w+\s+)*?static\s+readonly\s+(\w+<.+>)\s+(\w+)\s*=\s*new/))) return `Un dato compartido por toda la clase: ${C(m[2])}, de tipo ${tipo(m[1])}. Se carga una vez y no se reemplaza.`;
  if ((m = t.match(/^public static (\w+) (\w+)\((params .+)\)$/))) return `Declara el método ${C(m[2])}, que devuelve ${tipo(m[1])}. Con ${C('params')} recibe <b>la cantidad de datos que quieras</b>, separados por comas.`;
  if ((m = t.match(/^new\s+(\w+)\(.*\)\.(\w+)\(.*\);$/))) return `Crea un objeto ${C(m[1])} y, sin guardarlo en ninguna variable, llama a ${C(m[2])}.`;
  if ((m = t.match(/^new\s+(\w+)\(.*\);$/))) return `Crea un objeto ${C(m[1])}. No se guarda, pero su constructor corre igual.`;
  if ((m = t.match(/^app\.(MapGet|MapPost)\("([^"]+)"/))) return `Cuando llega un pedido <b>${m[1] === 'MapGet' ? 'GET' : 'POST'}</b> a ${C(m[2])}, ejecuta lo que sigue y contesta con el resultado, en JSON.`;
  if (/^app\.Use\(/.test(t)) return 'Agrega un <b>filtro</b> por el que pasan todos los pedidos.';
  if ((m = t.match(/^(\w+\[.+?\]+)\s*=\s*(.+?)\s+\?\s+(.+?)\s+:\s+(.+);$/))) return `Le guarda a ${C(m[1])}: si se cumple ${C(m[2])}, ${C(m[3])}; si no, ${C(m[4])}.`;
  if (/^\("/.test(t)) return 'Los datos: cada paréntesis es un elemento con varios valores juntos (una <b>tupla</b>).';
  if ((m = t.match(/^(private|public)\s+[\w<>[\]]+\s+\w+(\s*=[^;]+)?;\s*(private|public)\s/))) return `Varios <b>campos</b> en una sola línea: ${t.split(';').filter(x => x.trim()).map(x => C(x.trim().replace(/^(private|public)\s+/, ''))).join(', ')}.` + (m[1] === 'private' ? ' Solo se ven adentro de esta clase.' : '');
  if (/^(\w+\([^()]*\);\s*){2,}$/.test(t)) return 'Varias llamadas en una línea. Se ejecutan de izquierda a derecha.';
  if ((m = t.match(/^public override \w+ (\w+)\s*\{ set \{ (.+) \} \}$/))) return `Redefine la propiedad ${C(m[1])}: al asignarle un valor ejecuta ${C(m[2])}.`;
  if (/^"""\);?$/.test(t)) return 'Termina el texto de varias líneas y la llamada.';
  if (/^\+ /.test(t)) return 'Sigue la línea de arriba: agrega otro pedazo de texto.';
  if (/^(SELECT|FROM|(LEFT )?JOIN|WHERE|GROUP BY|ORDER BY|LIMIT)\b/.test(t)) return CX.explainLine(t, 'sql', CX.context(t, 'sql'), 0) || 'Parte de la consulta SQL.';
  return '';
}

export function sqlMas(t, { C }) {
  let m;
  if ((m = t.match(/^INSERT\s+(OR IGNORE\s+)?INTO\s+(\w+)\s*\((.+)\)\s*VALUES$/i))) return `Agrega filas a ${C(m[2])}, dando valor a ${C(m[3])}.` + (m[1] ? ' <code>OR IGNORE</code>: si una ya existe, la saltea sin fallar.' : '') + ' Abajo va una fila por paréntesis.';
  if (/^\(.+\)[,;]$/.test(t) && !/^\(\s*SELECT/i.test(t)) return 'Una fila: los valores van en el mismo orden que las columnas.';
  if ((m = t.match(/^PREPARE\s+(\w+)/i))) return `Prepara una consulta con nombre, ${C(m[1])}. Los datos van aparte, donde dice <code>$1</code>, <code>$2</code>…`;
  if (/^FOR EACH ROW$/i.test(t)) return 'El trigger corre una vez <b>por cada fila</b> afectada.';
  if ((m = t.match(/^EXECUTE FUNCTION\s+(\w+)/i))) return `Llama a la función ${C(m[1])}.`;
  if ((m = t.match(/^EXECUTE\s+(\w+)\((.*)\)/i))) return `Ejecuta la consulta preparada ${C(m[1])} con ${C(m[2])}. Pase lo que pase, eso se trata como un <b>dato</b>.`;
  if ((m = t.match(/^ANALYZE\s+(\w+)/i))) return `Actualiza las estadísticas de ${C(m[1])}, para que el optimizador elija bien.`;
  if ((m = t.match(/^\),\s*(\w+)\s+AS/i))) return `Termina la consulta anterior y empieza otra con nombre: ${C(m[1])}.`;
  if ((m = t.match(/^UNIQUE\s*\((.+)\)/i))) return `La combinación de ${C(m[1])} no se puede repetir.`;
  if ((m = t.match(/^(.+?)\s+AS\s+(\w+)\s*[,;]?$/i)) && !/^(SELECT|CREATE|FROM|WITH|LEFT|JOIN|PREPARE)\b/i.test(t)) return `Una columna calculada: ${C(m[1])}. <code>AS</code> le pone de nombre ${C(m[2])}.`;
  return '';
}
