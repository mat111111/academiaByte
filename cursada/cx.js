// Explicador de código línea por línea (viene de Academia Byte). Las reglas propias de Cursada están en explicador.js.
export const CX = (function(){
  const esc = s => String(s).replace(/[&<>"]/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
  const C = s => '<code>' + esc(s.length > 60 ? s.slice(0, 57) + '…' : s) + '</code>';
  const FAM = {js:'c', javascript:'c', ts:'c', typescript:'c', java:'c', csharp:'c', cs:'c', 'c#':'c', cpp:'c', c:'c', kotlin:'c', go:'c', rust:'c', swift:'c', dart:'c', php:'c',
               python:'py', py:'py', sql:'sql', bash:'sh', sh:'sh', shell:'sh', zsh:'sh', powershell:'sh'};
  const fam = l => FAM[String(l || '').toLowerCase()] || 'other';

  /* ---------- utilidades de texto ---------- */
  // separa el código del comentario final (sin confundir // o # dentro de un texto entre comillas)
  function splitComment(line, f){
    let q = null;
    for(let i = 0; i < line.length; i++){
      const ch = line[i];
      if(q){ if(ch === '\\'){ i++; continue; } if(ch === q) q = null; continue; }
      if(ch === '"' || ch === "'" || ch === '`'){ q = ch; continue; }
      if(f === 'c' && ch === '/' && line[i+1] === '/') return [line.slice(0, i), line.slice(i + 2).trim()];
      if(f === 'c' && ch === '/' && line[i+1] === '*'){ const e = line.indexOf('*/', i + 2); const cm = line.slice(i + 2, e < 0 ? undefined : e).replace(/^\*+/, '').trim(); return [line.slice(0, i) + (e < 0 ? '' : line.slice(e + 2)), cm]; }
      if((f === 'py' || f === 'sh') && ch === '#' && !(f === 'sh' && line[i+1] === '!')) return [line.slice(0, i), line.slice(i + 1).trim()];
      if(f === 'sql' && ch === '-' && line[i+1] === '-') return [line.slice(0, i), line.slice(i + 2).trim()];
    }
    return [line, ''];
  }
  const codeOnly = (line, f) => splitComment(line, f)[0].replace(/(["'`])(?:\\.|(?!\1).)*\1/g, '""');
  function params(p){
    p = (p || '').trim(); if(!p) return [];
    const out = []; let depth = 0, cur = '';
    for(const ch of p){ if('<([{'.includes(ch)) depth++; if('>)]}'.includes(ch)) depth--; if(ch === ',' && depth === 0){ out.push(cur); cur = ''; } else cur += ch; }
    if(cur.trim()) out.push(cur);
    return out.map(x => x.trim()).filter(Boolean).map(x => {
      let m = x.match(/^(?:(?:public|private|protected|readonly|override)\s+)*(\.\.\.)?(\w+)(\?)?\s*:\s*([^=]+?)\s*(?:=\s*(.+))?$/);           // TS: x: number = 1
      if(m) return {name: m[2], type: m[4], opt: !!m[3] || m[5] != null, def: m[5], prop: /^(public|private|protected|readonly)\b/.test(x), rest: !!m[1]};
      m = x.match(/^(?:(?:const|final|ref|out|in|params)\s+)*([\w:<>\[\],*&? ]+?)\s+[&*]?(\w+)\s*(?:=\s*(.+))?$/);                            // C#/Java/C++: int x = 1
      if(m && !/^(self|cls)$/.test(m[2])) return {name: m[2], type: m[1], def: m[3], opt: m[3] != null};
      m = x.match(/^\*{0,2}(\w+)\s*(?::\s*([^=]+?))?\s*(?:=\s*(.+))?$/);                                                                  // Python / JS: x=1
      if(m) return {name: m[1], type: m[2], def: m[3], opt: m[3] != null};
      return {name: x};
    }).filter(p => p.name !== 'self' && p.name !== 'cls');
  }
  function paramList(ps){
    if(!ps.length) return 'no recibe nada';
    return 'recibe ' + ps.map(p => C(p.name) + (p.type ? ' (' + esc(p.type.trim()) + ')' : '') + (p.opt ? (p.def != null ? ' que vale ' + C(p.def) + ' si no se la pasan' : ' opcional') : '')).join(', ');
  }
  const TYPEW = {number:'un número', string:'un texto', boolean:'verdadero o falso', void:'nada', int:'un número entero', double:'un número con decimales', float:'un número con decimales', bool:'verdadero o falso', char:'un carácter', str:'un texto', None:'nada', any:'cualquier cosa', unknown:'algo de tipo desconocido', never:'nunca termina normalmente'};
  const TYPEN = {number:'número', string:'texto', boolean:'verdadero/falso', int:'número entero', long:'número entero grande', double:'número con decimales', float:'número con decimales', decimal:'número decimal exacto', bool:'verdadero/falso', char:'carácter', str:'texto', String:'texto', i32:'número entero', u32:'número entero sin signo', f64:'número con decimales', usize:'número entero sin signo'};
  const typeOf = t => { t = (t || '').trim(); return TYPEN[t] ? TYPEN[t] + ' (' + C(t) + ')' : typeWord(t); };
  const typeWord = t => { t = (t || '').trim(); if(TYPEW[t]) return TYPEW[t] + ' (' + C(t) + ')';
    let m = t.match(/^Promise<(.+)>$/); if(m) return 'una promesa que más tarde da ' + typeWord(m[1]);
    m = t.match(/^(.+)\[\]$/); if(m) return 'un arreglo de ' + typeWord(m[1]);
    m = t.match(/^(List|ArrayList|IEnumerable|vector|Array)<(.+)>$/); if(m) return 'una lista de ' + typeWord(m[2]);
    if(/\|/.test(t)) return 'uno de estos tipos: ' + C(t);
    return C(t); };

  /* ---------- métodos y funciones conocidos ---------- */
  const M = {
    push:'agrega {a} al final de {o}', pop:'saca el último elemento de {o}', shift:'saca el primer elemento de {o}', unshift:'agrega {a} al principio de {o}',
    splice:'saca (y/o inserta) elementos de {o}, modificándolo', slice:'copia una parte de {o} (sin modificarlo)', concat:'une {o} con {a} en uno nuevo',
    map:'crea uno nuevo aplicando una función a cada elemento de {o}', filter:'se queda solo con los elementos de {o} que cumplen la condición',
    reduce:'junta todos los elementos de {o} en un solo valor (por ejemplo, los suma)', forEach:'ejecuta una función para cada elemento de {o}',
    find:'busca el primer elemento de {o} que cumple la condición (o undefined)', findIndex:'busca la posición del primero de {o} que cumple la condición (o -1)',
    some:'pregunta si AL MENOS UNO de {o} cumple la condición', every:'pregunta si TODOS los de {o} cumplen la condición', includes:'pregunta si {o} contiene {a}',
    indexOf:'busca en qué posición de {o} está {a} (-1 si no está)', join:'une los elementos de {o} en un solo texto, separados por {a}', split:'corta el texto {o} en partes, usando {a} como separador',
    sort:'ordena {o} (¡modifica el original!)', reverse:'da vuelta el orden de {o}', toUpperCase:'pasa {o} a MAYÚSCULAS', toLowerCase:'pasa {o} a minúsculas', trim:'le saca los espacios de los costados a {o}',
    toFixed:'redondea {o} a {a} decimales y lo pasa a texto', toString:'convierte {o} en texto', set:'guarda en {o} el par clave → valor {a}', get:'busca en {o} el valor guardado con la clave {a}',
    has:'pregunta si {o} tiene {a}', delete:'borra {a} de {o}', add:'agrega {a} a {o}', clear:'vacía {o}', then:'cuando la promesa {o} termine, ejecuta la función que le pasás',
    catch:'si la promesa {o} falla, ejecuta la función que le pasás', json:'lee el cuerpo de la respuesta {o} como JSON (devuelve una promesa)', keys:'da las claves de {o}', values:'da los valores de {o}', entries:'da los pares [clave, valor] de {o}',
    floor:'redondea {a} hacia abajo', ceil:'redondea {a} hacia arriba', round:'redondea {a} al entero más cercano', trunc:'le corta los decimales a {a}', max:'da el mayor de {a}', min:'da el menor de {a}', abs:'da el valor sin signo de {a}', random:'da un número al azar entre 0 y 1', sqrt:'calcula la raíz cuadrada de {a}', pow:'calcula una potencia',
    stringify:'convierte {a} en texto JSON (para guardar o enviar)', parse:'convierte el texto JSON {a} en un objeto', isArray:'pregunta si {a} es un arreglo', from:'crea un arreglo a partir de {a}', resolve:'crea una promesa que ya terminó bien', all:'espera a que terminen TODAS las promesas de {a}', allSettled:'espera a todas las promesas de {a} y cuenta cómo le fue a cada una',
    append:'agrega {a} al final de la lista {o}', extend:'agrega todos los elementos de {a} a {o}', insert:'inserta un elemento en {o}', remove:'saca {a} de {o}', items:'da los pares (clave, valor) del diccionario {o}', update:'actualiza {o} con {a}', strip:'le saca los espacios de los costados a {o}', upper:'pasa {o} a MAYÚSCULAS', lower:'pasa {o} a minúsculas', format:'arma un texto reemplazando las {} por valores',
    Add:'agrega {a} a {o}', Remove:'saca {a} de {o}', Contains:'pregunta si {o} contiene {a}', ContainsKey:'pregunta si {o} tiene la clave {a}', ToString:'convierte {o} en texto', ToUpper:'pasa {o} a MAYÚSCULAS', Count:'cuenta elementos de {o}', Where:'filtra {o}', Select:'transforma cada elemento de {o}', ToList:'convierte {o} en una lista', Sum:'suma los elementos de {o}', First:'da el primer elemento de {o}', OrderBy:'ordena {o}',
    push_back:'agrega {a} al final del vector {o}', pop_back:'saca el último elemento del vector {o}', size:'da cuántos elementos tiene {o}', length:'da el largo de {o}', begin:'da un iterador al principio de {o}', end:'da un iterador al final de {o}', at:'da el elemento de {o} en la posición {a}', substr:'saca un pedazo del texto {o}', empty:'pregunta si {o} está vacío',
    fetch:'le pide datos a una dirección de internet ({a}) y devuelve una promesa con la respuesta'
  };
  const FN = {console:1, len:'cuenta cuántos elementos (o letras) tiene {a}', range:'genera los números {a} (sin incluir el último)', print:1, input:'le pide al usuario que escriba algo (con el mensaje {a})', int:'convierte {a} en número entero', str:'convierte {a} en texto', float:'convierte {a} en número con decimales', sorted:'devuelve una copia ordenada de {a}', enumerate:'recorre {a} dando también la posición de cada elemento', zip:'junta {a} de a pares', sum:'suma los elementos de {a}', abs:'da el valor sin signo de {a}', open:'abre el archivo {a}', type:'dice de qué tipo es {a}', isinstance:'pregunta si {a} es del tipo indicado', list:'convierte {a} en lista', dict:'crea un diccionario', set:'crea un conjunto (sin repetidos)', Number:'convierte {a} en número', String:'convierte {a} en texto', parseInt:'convierte el texto {a} en número entero', parseFloat:'convierte el texto {a} en número con decimales', setTimeout:'programa una función para que se ejecute más tarde (después de los milisegundos indicados)', setInterval:'ejecuta una función cada tantos milisegundos', fetch:M.fetch, require:'trae un módulo', super:'llama al constructor de la clase madre con {a}', Boolean:'convierte {a} en verdadero/falso'};
  function splitCall(e){
    // "a.b.c(args)" → {obj:'a.b', meth:'c', args}: busca la ÚLTIMA llamada de la cadena
    e = e.trim().replace(/;$/, '').replace(/^await\s+/, '');
    if(!e.endsWith(')')) return null;
    let depth = 0, k = e.length - 1, q = null;
    for(; k >= 0; k--){ const ch = e[k]; if(q){ if(ch === q) q = null; continue; } if(ch === '"' || ch === "'" || ch === '`'){ q = ch; continue; } if(ch === ')') depth++; else if(ch === '('){ depth--; if(depth === 0) break; } }
    if(k <= 0) return null;
    const args = e.slice(k + 1, -1); let before = e.slice(0, k).replace(/<[^()]*>$/, '').replace(/!$/, '');
    const mm = before.match(/([\w$]+)\s*$/); if(!mm) return null;
    const meth = mm[1]; const obj = before.slice(0, before.length - mm[0].length).replace(/\??\.$/, '').replace(/::$/, '');
    if(/[\s=+]/.test(obj.replace(/\([^()]*\)|"[^"]*"|'[^']*'/g, ''))) return null;
    return {obj, meth, args};
  }
  function callPhrase(e, ctx){
    const k = splitCall(e); if(!k) return '';
    const {obj, meth} = k; let args = k.args.trim();
    const a = args ? C(args) : '';
    if(/^(console\.(log|info|warn|error)|print|System\.out\.print(ln)?|Console\.Write(Line)?|fmt\.Print(ln|f)?|printf|puts|echo)$/.test((obj ? obj + '.' : '') + meth))
      return 'muestra en pantalla ' + (args ? describeArgs(args) : 'una línea vacía');
    if(obj){
      if(meth === 'json' && args) return 'manda ' + a + ' como respuesta, en formato JSON';
      const t = M[meth];
      if(t) return t.replace('{o}', C(obj)).replace('{a}', a || 'algo');
      const decl = ctx && findDecl(meth, ctx);
      return 'llama al método ' + C(meth) + ' del objeto ' + C(obj) + (args ? ', pasándole ' + a : '') + (decl ? ' (el método está escrito en la línea ' + decl.line + ')' : '');
    }
    if(FN[meth] && FN[meth] !== 1) return FN[meth].replace('{a}', a || 'algo').replace('{o}', '');
    const decl = ctx && findDecl(meth, ctx);
    if(decl && decl.kind === 'class') return 'crea un objeto de la clase ' + C(meth);
    return 'llama a la función ' + C(meth) + (args ? ' pasándole ' + a : ' sin pasarle nada') + (decl ? ' (está escrita en la línea ' + decl.line + ')' : '');
  }
  function describeArgs(args){
    const parts = params.length ? args : args;
    if(/^`/.test(args)) return 'un texto armado con valores (los <code>${…}</code> se reemplazan por lo que valen)';
    if(/^(["'])[^"']*\1$/.test(args)) return 'el texto ' + C(args);
    if(/\+/.test(args) && /["']/.test(args)) return 'el texto que se arma uniendo ' + C(args) + ' (el + pega textos)';
    if(/,/.test(args) && !/[({[]/.test(args)) return 'esos valores separados por un espacio: ' + C(args);
    return C(args);
  }
  function describeExpr(e, ctx, f){
    e = e.trim().replace(/;$/, '');
    let m;
    if((m = e.match(/^await\s+(.+)$/s))) return 'el resultado de esperar (await) a que termine ' + (describeExpr(m[1], ctx, f) || C(m[1]));
    if((m = e.match(/^new\s+([\w.]+)\s*(?:<[^>]*>)?\s*\((.*)\)$/s))) return 'un objeto nuevo de la clase ' + C(m[1]) + (m[2].trim() ? ' (creado con ' + C(m[2].trim()) + ')' : '');
    if((m = e.match(/^new\s+([\w.]+)\s*\[(.*)\]/))) return 'un arreglo nuevo de ' + C(m[1]) + ' con lugar para ' + C(m[2]) + ' elementos';
    if(/^\[/.test(e)){ if(/^\[\s*\]$/.test(e)) return f === 'py' ? 'una lista vacía' : 'un arreglo vacío'; if(/\bfor\b.+\bin\b/.test(e) && f === 'py') return 'una lista nueva armada con un for (lista por comprensión)'; return (f === 'py' ? 'una lista' : 'un arreglo (lista)') + ' con ' + C(e); }
    if(/^\{/.test(e)) return /^\{\s*\}$/.test(e) ? (f === 'py' ? 'un diccionario vacío' : 'un objeto vacío') : (f === 'py' ? 'un diccionario (pares clave: valor)' : 'un objeto con las propiedades ' + C(e));
    if(/^(async\s+)?(\([^)]*\)|\w+)\s*(:\s*[^=]+)?=>/.test(e) || /^(async\s+)?function\b/.test(e)) return 'una función (escrita como flecha =>: los parámetros a la izquierda y lo que hace a la derecha)';
    if(/^lambda\b/.test(e)) return 'una función cortita sin nombre (lambda)';
    if(/^(["'])(?:\\.|(?!\1).)*\1$/.test(e)) return 'el texto ' + C(e);
    if(/^`/.test(e)) return 'un texto armado con valores (template string: cada <code>${…}</code> se reemplaza por su valor)';
    if(/^f["']/.test(e)) return 'un texto armado con valores (f-string: cada {…} se reemplaza por su valor)';
    if(/^-?\d+(\.\d+)?[fdLm]?$/.test(e)) return 'el número ' + C(e);
    if(/^(true|false|True|False)$/.test(e)) return 'el valor ' + C(e) + (/^t/i.test(e) ? ' (verdadero)' : ' (falso)');
    if(/^(null|undefined|None|nullptr|nil)$/.test(e)) return C(e) + ' (nada, todavía sin valor)';
    if((m = e.match(/^(.+?)\s*\?\?\s*(.+)$/))) return C(m[1]) + ', o ' + C(m[2]) + ' si eso es null/undefined';
    if((m = e.match(/^([^?]+?)\s*\?\s*([^:]+?)\s*:\s*(.+)$/))) return C(m[2]) + ' si se cumple ' + C(m[1]) + ', y si no ' + C(m[3]);
    if((m = e.match(/^(.+?)\s+if\s+(.+?)\s+else\s+(.+)$/)) && f === 'py') return C(m[1]) + ' si se cumple ' + C(m[2]) + ', y si no ' + C(m[3]);
    if(/^[\w$.]+\s*(?:<[^()]*>)?\(.*\)$/s.test(e) || /^[\w$.\[\]"']+\.\w+\(.*\)$/s.test(e)){ const p = callPhrase(e, ctx); if(p) return 'lo que da esto: ' + p; }
    if(/^[\w$.]+(\[[^\]]+\])?$/.test(e)) return 'el valor de ' + C(e);
    if(/\+/.test(e) && /["'`]/.test(e) && !/[=<>!&|]/.test(e)) return 'el texto que se arma uniendo ' + C(e) + ' (el + pega los pedazos)';
    if(/[+\-*\/%]/.test(e) && !/[=<>!&|]/.test(e)) return 'el resultado de la cuenta ' + C(e);
    if(/(===|!==|==|!=|<=|>=|<|>|&&|\|\|| and | or |\bnot\b)/.test(e)) return 'verdadero o falso según ' + C(e);
    return C(e);
  }

  /* ---------- contexto: dónde se declaró cada nombre, en qué bloque estoy ---------- */
  function findDecl(name, ctx){
    if(!name || !ctx || !ctx.lines) return null;
    const n = name.replace(/[$]/g, '\\$');
    const pats = [
      [new RegExp('\\b(class|interface|enum|struct|record|type)\\s+' + n + '\\b'), 'class'],
      [new RegExp('\\b(function|def|fn|func)\\s+' + n + '\\b'), 'func'],
      [new RegExp('\\b(const|let|var|val)\\s+(\\[[^\\]]*\\b' + n + '\\b|\\{[^}]*\\b' + n + '\\b|' + n + '\\b)'), 'var'],
      [new RegExp('^\\s*(?:(?:public|private|protected|static|async|override|abstract|virtual|get|set|readonly)\\s+)*' + n + '\\s*(?:<[^>]*>)?\\s*\\([^)]*\\)\\s*(?::[^={;]+)?\\s*\\{'), 'method'],
      [new RegExp('^\\s*(?:(?:public|private|protected|static|readonly|override)\\s+)*#?' + n + '\\s*[?!]?\\s*[:=]'), 'field'],
      [new RegExp('^\\s*' + n + '\\s*=(?!=)'), 'var'],
      [new RegExp('\\b(?:int|double|float|bool|string|char|auto|long|var|String|List<[^>]*>|vector<[^>]*>)\\s+' + n + '\\b'), 'var']
    ];
    for(const [re, kind] of pats) for(let i = 0; i < ctx.lines.length; i++){ const L = codeOnly(ctx.lines[i], ctx.f); if(re.test(L)) return {line: i + 1, kind, text: ctx.lines[i].trim()}; }
    // ¿es parámetro de alguna función?
    for(let i = 0; i < ctx.lines.length; i++){ const L = codeOnly(ctx.lines[i], ctx.f); const m = L.match(/\(([^()]*)\)\s*(?::[^{=]+)?\s*(\{|=>|:\s*$)/); if(m && params(m[1]).some(p => p.name === name)) return {line: i + 1, kind: 'param', text: ctx.lines[i].trim()}; }
    return null;
  }
  // abre/cierra llaves para saber dentro de qué estoy (clase, interfaz, enum, función…)
  function enclosing(ctx, idx){
    const stack = [];
    for(let i = 0; i < idx; i++){
      const L = codeOnly(ctx.lines[i], ctx.f);
      for(const ch of L){ if(ch === '{') stack.push(i); else if(ch === '}') stack.pop(); }
    }
    if(!stack.length) return null;
    const li = stack[stack.length - 1], t = codeOnly(ctx.lines[li], ctx.f).trim();
    let kind = 'block';
    if(/\b(class|struct|record)\b/.test(t)) kind = 'class';
    else if(/\binterface\b/.test(t)) kind = 'interface';
    else if(/\benum\b/.test(t)) kind = 'enum';
    else if(/=\s*\{$|\(\s*\{$|,\s*\{$|^\{$|:\s*\{$|return\s*\{$/.test(t)) kind = 'object';
    else if(/^type\s+\w+.*=\s*\{/.test(t)) kind = 'interface';
    return {line: li + 1, kind, text: t};
  }
  function opener(ctx, idx){
    // la línea que abrió el bloque que cierra la línea idx
    let depth = 0;
    const closeL = codeOnly(ctx.lines[idx], ctx.f);
    for(const ch of closeL){ if(ch === '}' || ch === ')' || ch === ']') { depth++; break; } }
    for(let i = idx - 1; i >= 0; i--){
      const L = codeOnly(ctx.lines[i], ctx.f);
      for(let k = L.length - 1; k >= 0; k--){ const ch = L[k]; if('})]'.includes(ch)) depth++; else if('{(['.includes(ch)){ depth--; if(depth === 0) return {line: i + 1, text: ctx.lines[i].trim()}; } }
    }
    return null;
  }

  /* ---------- reglas por tipo de línea: familia C (TS/JS, C#, Java, C++, Go, Rust…) ---------- */
  const KW = /^(return|if|for|foreach|while|switch|catch|new|throw|await|else|case|typeof|delete|yield|do|try|using|lock|goto|break|continue|echo|print)\b/;
  const MODS = {public:'cualquiera la puede usar', private:'solo se usa adentro de esta clase', protected:'la usan esta clase y sus hijas', static:'es de la clase, no de cada objeto', readonly:'no se puede cambiar después de asignarla', abstract:'no tiene código acá: cada clase hija lo escribe', override:'reemplaza la versión de la clase madre', virtual:'las clases hijas lo pueden reemplazar (override)', async:'trabaja con promesas: devuelve una Promise y adentro puede usar await', internal:'se usa dentro del mismo proyecto', sealed:'nadie puede heredar de ella', final:'no se puede cambiar/heredar', const:'es una constante'};
  function modsText(mods){ const ms = (mods || '').trim().split(/\s+/).filter(m => MODS[m]); return ms.length ? ' ' + ms.map(m => C(m) + ': ' + MODS[m]).join('; ') + '.' : ''; }

  function ruleC(t, ctx, idx, lang){
    let m;
    const enc = () => enclosing(ctx, idx);
    // cierres de bloque
    if(/^[}\])]+\s*[;,)]*\s*$/.test(t)){
      const op = opener(ctx, idx);
      return 'Cierra el bloque' + (op ? ' que se abrió en la línea ' + op.line + ' (' + C(op.text) + ')' : '') + '. Todo lo que está entre la apertura y este cierre pertenece a ese bloque.';
    }
    if((m = t.match(/^}\s*(else|catch|finally)\b(.*)$/))){ const r = ruleC(m[1] + m[2], ctx, idx, lang); return 'Termina el bloque anterior. ' + r; }
    if((m = t.match(/^}\s*\)\s*;?$/)) || (m = t.match(/^}\s*,?$/))) return 'Cierra el bloque o el objeto que se abrió más arriba.';
    if(t === '{'){ const pv = (() => { for(let i = idx - 1; i >= 0; i--) if(ctx.lines[i].trim()) return {line: i + 1, text: ctx.lines[i].trim()}; return null; })();
      return 'Abre el bloque de código' + (pv ? ' de la línea de arriba (' + C(pv.text) + ')' : '') + ': todo lo que sigue, hasta la } que le corresponde, pertenece a eso.'; }
    if((m = t.match(/^(public|private|protected)\s*:$/))) return 'En C++: todo lo que sigue en la clase es ' + C(m[1]) + ' (' + MODS[m[1]] + ').';
    if(/^package\s+\w+/.test(t)) return 'Dice a qué <b>paquete</b> pertenece este archivo' + (/main/.test(t) ? ' (' + C('main') + ' es el del programa que se ejecuta)' : '') + '.';
    if((m = t.match(/^(\w+(?:\s*,\s*\w+)*)\s*:=\s*(.+?);?$/))) return 'Crea ' + (m[1].includes(',') ? 'las variables ' + m[1].split(',').map(x => C(x.trim())).join(', ') : 'la variable ' + C(m[1])) + ' y le guarda ' + describeExpr(m[2], ctx, 'c') + '. En Go, ' + C(':=') + ' declara y asigna a la vez (el tipo lo deduce solo).';
    if((m = t.match(/^for\s+(\w+)\s*:=\s*([^;]+);\s*([^;]+);\s*([^{]+)\{?$/))) return '<b>Repite</b> el bloque: arranca con ' + C(m[1] + ' = ' + m[2].trim()) + ', sigue mientras se cumpla ' + C(m[3].trim()) + ' y después de cada vuelta hace ' + C(m[4].trim()) + '.';
    if((m = t.match(/^for\s+(?:_|\w+)\s*,\s*(\w+)\s*:=\s*range\s+(.+?)\s*\{?$/))) return '<b>Recorre</b> cada elemento de ' + C(m[2]) + ': en cada vuelta ' + C(m[1]) + ' es uno de ellos (con range).';
    if((m = t.match(/^for\s+(\w+)\s+in\s+(.+?)\s*\{$/))) return '<b>Recorre</b> ' + C(m[2]) + ': en cada vuelta ' + C(m[1]) + ' es uno de sus elementos.';
    if((m = t.match(/^(?:if|while)\s+(?!\()(.+?)\s*\{$/))) return (/^if/.test(t) ? '<b>Pregunta</b> si se cumple ' : '<b>Repite</b> mientras se cumpla ') + C(m[1]) + (/^if/.test(t) ? '. Si es verdadero, ejecuta el bloque.' : '.');
    if((m = t.match(/^(?:print|println|eprintln|format|panic)!\((.*)\);?$/))) return /^panic/.test(t) ? '<b>Corta el programa</b> con un error (' + C(m[1]) + ').' : '<b>Muestra en pantalla</b> ' + C(m[1]) + ' (cada ' + C('{}') + ' se reemplaza por el valor siguiente).';
    if((m = t.match(/^let\s+(mut\s+)?(\w+)\s*(?::\s*([^=]+?))?\s*(?:=\s*(.+?))?;$/)) && lang === 'rust') return 'Crea la variable ' + C(m[2]) + (m[3] ? ' de tipo ' + typeOf(m[3]) : '') + (m[4] ? ' y le guarda ' + describeExpr(m[4], ctx, 'c') : '') + '. ' + (m[1] ? 'Con ' + C('mut') + ' se puede cambiar después.' : 'En Rust, sin ' + C('mut') + ' <b>no se puede cambiar</b>.');
    if((m = t.match(/^(?:pub\s+)?fn\s+(\w+)\s*(<[^>(]*>)?\(([^)]*)\)\s*(?:->\s*([^{]+?))?\s*\{?$/))) return m[1] === 'main' ? 'Es la función ' + C('main') + ': <b>el punto de entrada</b> del programa.' : 'Declara la función ' + C(m[1]) + ': ' + paramList(params(m[3].replace(/&?(mut\s+)?self\s*,?/, ''))) + (m[4] ? ' y devuelve ' + typeOf(m[4]) : '') + '.' + (/self/.test(m[3]) ? ' Como recibe ' + C('self') + ', es un método del struct.' : '');
    if((m = t.match(/^func\s+(?:\([^)]*\)\s*)?(\w+)\s*\(([^)]*)\)\s*([^{]*)\{?$/))) return m[1] === 'main' ? 'Es la función ' + C('main') + ': <b>el punto de entrada</b> del programa.' : 'Declara la función ' + C(m[1]) + ': ' + paramList(params(m[2].split(',').map(x => { const w = x.trim().split(/\s+/); return w.length === 2 ? w[0] + ': ' + w[1] : x; }).join(','))) + (m[3].trim() ? ' y devuelve ' + C(m[3].trim()) : '') + '.';
    if((m = t.match(/^(?:fun)\s+(\w+)\s*\(([^)]*)\)\s*(?::\s*([^={]+?))?\s*[={]/))) return 'Declara la función ' + C(m[1]) + ': ' + paramList(params(m[2])) + (m[3] ? ' y devuelve ' + typeOf(m[3]) : '') + '.';
    if((m = t.match(/^delete(\[\])?\s+(\w+);$/))) return '<b>Libera la memoria</b> que se había pedido con ' + C('new') + ' para ' + C(m[2]) + '. En C++ hay que hacerlo a mano.';
    if((m = t.match(/^\*(\w+)\s*=\s*(.+);$/))) return 'Guarda ' + C(m[2]) + ' en el lugar de memoria al que <b>apunta</b> el puntero ' + C(m[1]) + ' (cambia la variable original).';
    if((m = t.match(/^(\w+)\s*->\s*(.+?),?$/)) || (m = t.match(/^(else)\s*->\s*(.+?),?$/))) return 'Caso del ' + C('when') + ': si el valor es ' + C(m[1]) + ', el resultado es ' + C(m[2]) + '.';
    // importar / espacio de nombres
    if(/^(import|using|#include|package|namespace|use|extern crate|from\s+\S+\s+import)\b/.test(t)){
      if(/^#include/.test(t)) return 'Incluye la librería ' + C(t.replace(/^#include\s*/, '')) + ': trae código ya hecho (por ejemplo, para leer y escribir en pantalla) para poder usarlo.';
      if(/^namespace/.test(t)) return 'Declara un espacio de nombres: una "carpeta" lógica que agrupa clases para que sus nombres no choquen con otros.';
      if(/^using\s+namespace/.test(t)) return 'Permite escribir los nombres de esa librería sin el prefijo (por ejemplo ' + C('cout') + ' en vez de ' + C('std::cout') + ').';
      return 'Trae código de otro archivo o librería (' + C(t.replace(/;$/, '')) + ') para poder usarlo acá.';
    }
    if(/^@\w+/.test(t)) return 'Es una anotación o decorador: le agrega información o comportamiento extra a lo que viene en la línea de abajo.';
    if(/^#(define|ifndef|endif|pragma)/.test(t)) return 'Es una instrucción para el preprocesador de C/C++: se resuelve antes de compilar.';
    // clase, interfaz, enum, type, struct
    if((m = t.match(/^(?:export\s+)?(?:default\s+)?((?:public|private|protected|internal|abstract|sealed|static|data|open|final|partial)\s+)*(class|struct|record)\s+(\w+)\s*(<[^>{]*>)?\s*(?:\(([^)]*)\))?\s*(?:extends\s+([\w.<>]+))?\s*(?::\s*([\w.<>, ]+?))?\s*(?:implements\s+([\w.<>, ]+?))?\s*\{?\s*\}?$/))){
      const [, mods, kw, name, gen, ctorp, ext, colon, impl] = m;
      let s = (kw === 'struct' ? 'Declara la estructura ' : 'Declara la clase ') + C(name) + ': un molde para crear objetos que tienen los mismos datos (atributos) y las mismas acciones (métodos).';
      if(gen) s += ' ' + C(gen) + ' es un tipo comodín (genérico) que se elige al usarla.';
      if(ext) s += ' <b>Hereda</b> de ' + C(ext) + ': recibe todo lo que tiene esa clase y puede agregar o cambiar cosas.';
      if(colon) s += ' Los dos puntos significan que hereda de ' + C(colon.trim()) + ' (o que cumple esa interfaz, si es una interfaz).';
      if(impl) s += ' <b>Implementa</b> ' + C(impl.trim()) + ': promete tener todo lo que pide esa interfaz.';
      if(/abstract/.test(mods || '')) s += ' Es <b>abstracta</b>: no se puede hacer ' + C('new ' + name + '()') + '; solo sirve de base para otras clases.';
      return s;
    }
    if((m = t.match(/^(?:export\s+)?(?:public\s+)?interface\s+(\w+)\s*(<[^>{]*>)?\s*(?:extends\s+([\w.<>, ]+?))?\s*\{/)))
      return 'Declara la interfaz ' + C(m[1]) + ': un contrato que dice qué propiedades y métodos tiene que tener algo, sin escribir el código.' + (m[3] ? ' Además incluye todo lo que pide ' + C(m[3]) + '.' : '') + (/\}\s*$/.test(t) ? ' Lo que está entre llaves es lo que exige.' : '');
    if((m = t.match(/^(?:export\s+)?(?:public\s+)?(?:const\s+)?enum\s+(?:class\s+)?(\w+)\s*\{?(.*?)\}?\s*;?$/))){
      const vals = m[2].split(',').map(x => x.trim()).filter(Boolean);
      return 'Declara el enum ' + C(m[1]) + ': una lista fija de valores con nombre' + (vals.length ? ' (' + vals.map(v => C(v)).join(', ') + ')' : '') + '. Se usan como ' + C(m[1] + '.' + ((vals[0] || 'Valor').split('=')[0].trim())) + '.' + (vals.length && !vals.some(v => v.includes('=')) ? ' Si no les ponés valor, valen 0, 1, 2… en orden.' : '');
    }
    if((m = t.match(/^(?:export\s+)?type\s+(\w+)\s*(<[^>=]*>)?\s*=\s*(.+?);?$/)))
      return 'Crea un alias de tipo: ' + C(m[1]) + ' es otro nombre para ' + C(m[3]) + '.' + (/\|/.test(m[3]) ? ' La barra | significa "o": puede ser cualquiera de esas opciones.' : '');
    // constructor
    if((m = t.match(/^(?:(?:public|private|protected)\s+)?(?:constructor|(\w+)(?=\s*\())\s*\(([^)]*)\)\s*(?::\s*(?:base|this)\s*\(([^)]*)\))?\s*\{/)) && (/^(public |private |protected )?constructor/.test(t) || (m[1] && /^[A-Z]/.test(m[1]) && (enc() || {}).kind === 'class' && new RegExp('\\b(class|struct)\\s+' + m[1] + '\\b').test(ctx.src)))){
      const ps = params(m[2]); const props = ps.filter(p => p.prop);
      let s = 'Es el <b>constructor</b>: se ejecuta solo, una vez, cuando creás un objeto con ' + C('new') + '. Prepara el objeto: ' + paramList(ps) + '.';
      if(props.length) s += ' Los parámetros con ' + C('public') + ', ' + C('private') + ' o ' + C('protected') + ' adelante se guardan solos como atributos (' + props.map(p => C('this.' + p.name)).join(', ') + ').';
      if(m[3] != null) s += ' Antes de su código, llama al constructor de la clase madre con ' + C(m[3]) + '.';
      return s;
    }
    if((m = t.match(/^super\s*\((.*)\)\s*;?$/))) return 'Llama al <b>constructor de la clase madre</b> pasándole ' + (m[1].trim() ? C(m[1]) : 'nada') + '. Tiene que ir antes de usar ' + C('this') + ': primero se arma la parte de la madre.';
    if((m = t.match(/^super\.(\w+)\((.*)\)/))) return 'Llama a la versión de ' + C(m[1]) + ' que escribió la <b>clase madre</b> (no la de esta clase).';
    // función suelta
    if((m = t.match(/^(?:export\s+)?(?:default\s+)?(async\s+)?function\s*\*?\s*(\w*)\s*(<[^>(]*>)?\s*\(([^)]*)\)\s*(?::\s*([^{]+?))?\s*\{?\s*\}?$/))){
      let s = 'Declara la función ' + (m[2] ? C(m[2]) : 'sin nombre') + ': ' + paramList(params(m[4])) + (m[5] ? ' y devuelve ' + typeWord(m[5]) : '') + '. Su código está entre las llaves; no se ejecuta hasta que alguien la llame.';
      if(m[1]) s += ' Es ' + C('async') + ': adentro puede usar ' + C('await') + ' y devuelve una promesa.';
      if(m[3]) s += ' ' + C(m[3]) + ' es un tipo comodín (genérico).';
      return s;
    }
    // método de una clase (TS/JS: nombre(params) { ; C#/Java/C++: tipo nombre(params) {)
    const inClass = (() => { const e = enc(); return e && (e.kind === 'class' || e.kind === 'interface'); })();
    if(!KW.test(t) && (m = t.match(/^((?:(?:public|private|protected|static|async|override|abstract|virtual|readonly|internal|sealed|final|export)\s+)*)(get\s+|set\s+)?(#?\w+)\s*(<[^>(]*>)?\s*\(([^)]*)\)\s*(?::\s*([^{;=]+?))?\s*(\{.*\}?|;|=>.*)?\s*$/)) && (inClass || /[{;]\s*\}?$/.test(t)) && !/^(function|if|for|while|switch|catch)$/.test(m[3]) && (m[7] && m[7] !== ';' || /abstract/.test(m[1]) || (enc() || {}).kind === 'interface')){
      const [, mods, acc, name, gen, ps, ret, body] = m;
      if(acc && acc.trim() === 'get') return 'Es un <b>getter</b>: se usa como si fuera un atributo, ' + C('obj.' + name) + ' (sin paréntesis), pero en realidad ejecuta este código y devuelve su resultado' + (ret ? ' (' + typeWord(ret) + ')' : '') + '.' + modsText(mods);
      if(acc && acc.trim() === 'set') return 'Es un <b>setter</b>: se ejecuta cuando alguien hace ' + C('obj.' + name + ' = valor') + '. Sirve para controlar o validar lo que se guarda.' + modsText(mods);
      let s = ((enc() || {}).kind === 'interface' ? 'En la interfaz: exige un método ' : 'Declara el método ') + C(name) + ': una acción que pueden hacer los objetos de esta clase. ' + paramList(params(ps)).replace(/^./, c => c.toUpperCase()) + (ret ? ' y devuelve ' + typeWord(ret) : '') + '.';
      if(body === ';' && /abstract/.test(mods)) s = 'Declara el método <b>abstracto</b> ' + C(name) + ': acá solo se dice cómo se llama y qué devuelve' + (ret ? ' (' + typeWord(ret) + ')' : '') + '; cada clase hija está obligada a escribir su código.';
      return s + modsText((mods || '').replace(/\babstract\b/, ''));
    }
    // C#/Java/C++: tipo nombre(params) {
    if(!KW.test(t) && (m = t.match(/^((?:(?:public|private|protected|static|async|override|abstract|virtual|internal|sealed|final|inline|extern|unsafe)\s+)*)([\w:<>\[\],?*& ]+?)\s+[*&]?(\w+)\s*\(([^)]*)\)\s*(?:const\s*)?(\{.*|;|=>.*)?\s*$/)) && !/^(return|new|else|throw|await|delete|case|using|var|let|const)$/.test(m[2].trim()) && (m[5] || /^\s*(public|private|protected|static)/.test(t) || inClass)){
      const [, mods, ret, name, ps, body] = m;
      if(name === 'main' || name === 'Main') return 'Es la función ' + C(name) + ': <b>el punto de entrada</b>. Cuando ejecutás el programa, arranca acá.';
      let s = 'Declara ' + (inClass ? 'el método ' : 'la función ') + C(name) + ': ' + paramList(params(ps)) + ' y devuelve ' + typeWord(ret) + '.' + (body === ';' ? ' Termina en ; : acá solo se anuncia; el código está en otro lado.' : ' Su código está entre las llaves.');
      return s + modsText(mods);
    }
    // propiedad C# { get; set; }
    if((m = t.match(/^((?:(?:public|private|protected|static|virtual|override|required)\s+)*)([\w<>\[\],? ]+?)\s+(\w+)\s*\{\s*(get;?\s*)?((?:private\s+)?set;?|init;?)?\s*\}\s*(=\s*(.+?);)?$/)))
      return 'Declara la <b>propiedad</b> ' + C(m[3]) + ' de tipo ' + typeOf(m[2]) + ': se usa como un atributo (' + C('obj.' + m[3]) + ').' + (m[4] ? ' ' + C('get') + ' permite leerla' : '') + (m[5] ? (/private/.test(m[5]) ? ', y solo esta clase la puede cambiar' : /init/.test(m[5]) ? ', y solo se asigna al crear el objeto' : ' y ' + C('set') + ' permite cambiarla') : ' (solo lectura)') + '.' + (m[7] ? ' Arranca valiendo ' + C(m[7]) + '.' : '') + modsText(m[1]);
    // miembro de interfaz / atributo de clase (TS)
    const e0 = enc();
    if(e0 && (e0.kind === 'class' || e0.kind === 'interface') && (m = t.match(/^((?:(?:public|private|protected|static|readonly|declare|override|abstract)\s+)*)(#?\w+)\s*([?!])?\s*(?::\s*([^=;]+?))?\s*(?:=\s*(.+?))?\s*[;,]?$/)) && (m[4] || m[5] != null)){
      const [, mods, name, q, type, val] = m;
      if(e0.kind === 'interface') return 'En la interfaz: tiene que haber una propiedad ' + C(name) + (type ? ' de tipo ' + typeOf(type) : '') + (q === '?' ? '. El ? la hace <b>opcional</b>: puede faltar' : '') + '.' + (/readonly/.test(mods) ? ' ' + C('readonly') + ': no se puede cambiar.' : '');
      return 'Declara el <b>atributo</b> ' + C(name) + (type ? ' de tipo ' + typeOf(type) : '') + ': un dato que va a tener cada objeto' + (/static/.test(mods) ? ' (en realidad uno solo, compartido por toda la clase, porque es static)' : '') + '.' + (val != null ? ' Arranca valiendo ' + describeExpr(val, ctx, 'c') + '.' : '') + (name[0] === '#' ? ' El ' + C('#') + ' lo hace privado de verdad (nadie de afuera lo puede leer).' : '') + (q === '?' ? ' El ? lo hace opcional.' : '') + modsText(mods);
    }
    if(e0 && e0.kind === 'enum' && (m = t.match(/^(\w+)\s*(?:=\s*(.+?))?\s*,?$/)))
      return 'Uno de los valores del enum: ' + C(m[1]) + (m[2] ? ' vale ' + C(m[2]) : ' (si no tiene valor, vale el anterior + 1)') + '.';
    if(e0 && e0.kind === 'object' && (m = t.match(/^["']?([\w-]+)["']?\s*:\s*(.+?),?$/)))
      return 'Propiedad ' + C(m[1]) + ' del objeto, con valor ' + describeExpr(m[2].replace(/,$/, ''), ctx, 'c') + '.';
    // variables
    if((m = t.match(/^(?:export\s+)?(const|let|var|val)\s+(\[[^\]]*\]|\{[^}]*\}|[\w$]+)\s*(?::\s*([^=]+?))?\s*(?:=\s*(.+?))?;?$/))){
      const [, kw, name, type, val] = m;
      let s;
      if(name[0] === '[') s = '<b>Desarma</b> un arreglo: ' + name.slice(1, -1).split(',').map((x, i) => C(x.trim()) + ' toma el elemento ' + i).join(', ');
      else if(name[0] === '{') s = '<b>Saca</b> las propiedades ' + name.slice(1, -1).split(',').map(x => C(x.trim())).join(', ') + ' del objeto y crea una variable con cada una';
      else s = 'Crea la ' + (kw === 'const' || kw === 'val' ? '<b>constante</b> ' : 'variable ') + C(name) + (type ? ' de tipo ' + typeOf(type) : '');
      if(val != null) s += (name[0] === '[' || name[0] === '{' ? ', a partir de ' : ' y le guarda ') + describeExpr(val, ctx, 'c');
      s += '.';
      if(kw === 'const') s += ' Con ' + C('const') + ' no se puede volver a asignar.'; else if(kw === 'let') s += ' Con ' + C('let') + ' se puede cambiar después.';
      if(!type && val != null && kw !== 'var' && /^(let|const)$/.test(kw) && lang === 'ts') s += ' El tipo no está escrito: TypeScript lo deduce solo.';
      return s;
    }
    // for
    if((m = t.match(/^for\s*\(\s*(?:let|var|int|auto|size_t|long)?\s*(\w+)\s*=\s*([^;]+);\s*([^;]+);\s*([^)]+)\)\s*\{?/)))
      return '<b>Repite</b> el bloque: arranca con ' + C(m[1] + ' = ' + m[2].trim()) + ', sigue mientras se cumpla ' + C(m[3].trim()) + ', y al terminar cada vuelta hace ' + C(m[4].trim()) + '.';
    if((m = t.match(/^for\s*\(\s*(?:const|let|var|auto&?|final)?\s*(\[[^\]]*\]|\{[^}]*\}|[\w$&]+)\s+(of|in)\s+(.+?)\)\s*\{?/)))
      return m[2] === 'of' ? '<b>Recorre</b> cada elemento de ' + C(m[3]) + ': en cada vuelta, ' + C(m[1]) + ' es uno de ellos (el primero, el segundo…).' : '<b>Recorre las claves</b> (nombres de propiedades o posiciones) de ' + C(m[3]) + '; en cada vuelta ' + C(m[1]) + ' es una clave.';
    if((m = t.match(/^for\s*\(\s*(?:const\s+)?(?:[\w<>&]+\s+)?(\w+)\s*:\s*(.+?)\)\s*\{?/)))
      return '<b>Recorre</b> cada elemento de ' + C(m[2]) + ': en cada vuelta ' + C(m[1]) + ' es uno de ellos.';
    if((m = t.match(/^foreach\s*\(\s*(?:var|[\w<>]+)\s+(\w+)\s+in\s+(.+?)\)\s*\{?/)))
      return '<b>Recorre</b> cada elemento de ' + C(m[2]) + ': en cada vuelta ' + C(m[1]) + ' es uno de ellos.';
    if((m = t.match(/^while\s*\((.+)\)\s*\{?$/))) return '<b>Repite</b> el bloque mientras se cumpla ' + C(m[1]) + '. Si nunca deja de cumplirse, no termina nunca (bucle infinito).';
    if(/^do\s*\{?$/.test(t)) return 'Arranca un <b>do…while</b>: ejecuta el bloque al menos una vez y después repite mientras se cumpla la condición del final.';
    if((m = t.match(/^\}?\s*while\s*\((.+)\)\s*;$/))) return 'Final del do…while: vuelve a repetir mientras se cumpla ' + C(m[1]) + '.';
    // if / else / switch
    if((m = t.match(/^if\s*\((.+)\)\s*(\{?)(.*)$/))) return '<b>Pregunta</b> si se cumple ' + C(m[1]) + '. Si es verdadero, ejecuta ' + (m[3] && m[3].trim() && m[3].trim() !== '}' ? C(m[3].trim().replace(/^\{|\}$/g, '').trim()) : 'el bloque que sigue') + '; si no, lo salta.';
    if((m = t.match(/^else\s+if\s*\((.+)\)\s*\{?(.*)$/))) return 'Si lo anterior no se cumplió, <b>pregunta</b> ahora si se cumple ' + C(m[1]) + '.';
    if(/^else\b/.test(t)) return '<b>Si no</b>: se ejecuta solo cuando ninguna de las condiciones anteriores se cumplió.';
    if((m = t.match(/^switch\s*\((.+)\)\s*\{?/))) return '<b>Elige</b> qué hacer según el valor de ' + C(m[1]) + ': salta al ' + C('case') + ' que coincida.';
    if((m = t.match(/^case\s+(.+?)\s*:(.*)$/))) return 'Si el valor del switch es ' + C(m[1]) + ', se ejecuta desde acá' + (m[2].trim() ? ': ' + C(m[2].trim()) : '') + '.' + (/return|break/.test(m[2]) ? '' : ' (Sigue de largo hasta un ' + C('break') + ' o ' + C('return') + ').');
    if(/^default\s*:/.test(t)) return 'Caso <b>por defecto</b> del switch: se ejecuta si el valor no coincidió con ningún case.';
    if(/^break\s*;?$/.test(t)) return C('break') + ' <b>corta</b>: sale del switch o del bucle en el que está.';
    if(/^continue\s*;?$/.test(t)) return C('continue') + ' salta lo que queda de esta vuelta y <b>pasa a la siguiente</b> vuelta del bucle.';
    // try / catch / finally / throw
    if(/^try\s*\{?/.test(t)) return '<b>Intenta</b> ejecutar el bloque. Si algo adentro lanza un error, no se corta el programa: salta al ' + C('catch') + '.';
    if((m = t.match(/^catch\s*(?:\(([^)]*)\))?\s*\{?/))) return '<b>Atrapa</b> el error que se lanzó en el try' + (m[1] ? ': ' + C(m[1].split(':')[0].trim()) + ' es ese error (tiene, por ejemplo, ' + C('.message') + ')' : '') + '. Acá decidís qué hacer cuando algo falló.';
    if(/^finally\s*\{?/.test(t)) return C('finally') + ' se ejecuta <b>siempre</b>, haya habido error o no (incluso después de un return).';
    if((m = t.match(/^throw\s+(.+?);?$/))) return '<b>Lanza un error</b> (' + C(m[1]) + '): corta lo que se estaba haciendo y el error sube hasta el primer ' + C('catch') + ' que lo atrape.';
    // return
    if(/^return\s*;?$/.test(t)) return C('return') + ' <b>termina</b> la función ahí mismo, sin devolver nada.';
    if((m = t.match(/^return\s+(.+?);?$/s))) return '<b>Termina</b> la función y <b>devuelve</b> ' + describeExpr(m[1], ctx, 'c') + '. Lo que viene después de un return no se ejecuta.';
    // salidas por pantalla
    if((m = t.match(/^(?:std::)?cout\s*<<\s*(.+?);?$/))) return '<b>Muestra en pantalla</b> ' + m[1].split('<<').map(x => x.trim()).filter(x => !/^(std::)?endl$/.test(x)).map(x => C(x)).join(', ') + (/endl/.test(m[1]) ? ' y después salta de línea (' + C('endl') + ')' : '') + '.';
    if((m = t.match(/^(?:std::)?cin\s*>>\s*(.+?);?$/))) return '<b>Lee</b> lo que escribe el usuario con el teclado y lo guarda en ' + m[1].split('>>').map(x => C(x.trim())).join(', ') + '.';
    // asignaciones
    if((m = t.match(/^(\+\+|--)\s*([\w.$\[\]]+)\s*;?$/)) || (m = t.match(/^([\w.$\[\]]+)\s*(\+\+|--)\s*;?$/))){ const v = /\+|-/.test(m[1][0]) && m[1].length === 2 ? m[2] : m[1]; return (/\+\+/.test(t) ? '<b>Suma 1</b> a ' : '<b>Resta 1</b> a ') + C(v) + '.'; }
    if((m = t.match(/^([\w.$\[\]"'#>-]+)\s*([+\-*\/%]|\?\?|\|\||&&)=\s*(.+?);?$/))) return ({'+':'<b>Suma</b> ', '-':'<b>Resta</b> ', '*':'<b>Multiplica</b> por ', '/':'<b>Divide</b> por ', '%':'Se queda con el resto de dividir por ', '??':'Si está vacío (null/undefined), le guarda ', '||':'Si es falso, le guarda ', '&&':'Si es verdadero, le guarda '}[m[2]]) + C(m[3]) + (/[+\-]/.test(m[2]) ? (m[2] === '+' ? ' a ' : ' a ') : ' ') + C(m[1]) + ' (es lo mismo que ' + C(m[1] + ' = ' + m[1] + ' ' + m[2] + ' ' + m[3]) + ').';
    if((m = t.match(/^(?:this\.|self\.)(#?\w+)\s*=\s*(.+?);?$/))) return 'Guarda ' + describeExpr(m[2], ctx, 'c') + ' en el atributo ' + C(m[1]) + ' de <b>este objeto</b> (' + C('this') + ' es el objeto que se está usando).';
    if((m = t.match(/^((?:[\w$]+)(?:\.[\w$#]+|\[[^\]]+\])+)\s*=(?!=)\s*(.+?);?$/))) return 'Cambia ' + C(m[1]) + ': le guarda ' + describeExpr(m[2], ctx, 'c') + '.';
    if((m = t.match(/^(?:const\s+|final\s+|static\s+)*([A-Za-z_][\w:<>,\[\]*&? ]*?)\s+[*&]?([A-Za-z_]\w*)\s*(?:=\s*(.+?)|\{(.*)\}|\[(\w*)\](?:\s*=\s*(.+?))?)?\s*;$/)) && !/^(return|throw|delete|await|yield|case|goto|else|new|typeof|break|continue|using|import|echo|print)$/.test(m[1].trim()))
      return 'Crea la variable ' + C(m[2]) + ' de tipo ' + typeOf(m[1]) + (m[1].trim() === 'var' || m[1].trim() === 'auto' ? ' (el tipo lo deduce el compilador)' : '') + (m[3] != null ? ' y le guarda ' + describeExpr(m[3], ctx, 'c') : m[4] != null ? ' con el valor ' + C(m[4]) : m[5] != null ? ', que es un arreglo de ' + (m[5] ? C(m[5]) + ' elementos' : 'elementos') + (m[6] ? ' con ' + C(m[6]) : '') : ' (todavía sin valor)') + '.';
    if((m = t.match(/^([\w$]+)\s*=(?!=)\s*(.+?);?$/))){ const d = findDecl(m[1], ctx); return 'Le guarda a ' + C(m[1]) + ' ' + describeExpr(m[2], ctx, 'c') + '. El valor que tenía antes se pierde.' + (d && d.line - 1 !== idx ? ' (La variable se creó en la línea ' + d.line + ').' : ''); }
    // llamadas sueltas
    if((m = t.match(/^await\s+(.+?);?$/))) return '<b>Espera</b> (await) a que termine ' + (callPhrase(m[1], ctx) || C(m[1])) + ', y recién después sigue con la línea de abajo.';
    if(/^[\w$.\[\]"'()?!]+\s*(<[^()]*>)?\(.*\)\s*;?$/.test(t) || /^[\w$]+(\.[\w$]+)*\(.*\)(\.\w+\(.*\))*;?$/.test(t)){ const p = callPhrase(t.replace(/;$/, ''), ctx); if(p) return p.charAt(0).toUpperCase() + p.slice(1) + '.'; }
    if(/^\.\w+\(/.test(t)){ const p = callPhrase('x' + t.replace(/;$/, ''), ctx); return 'Sigue la cadena de la línea de arriba: ' + (p ? p.replace(C('x'), 'lo anterior') : 'llama a otro método sobre el resultado anterior') + '.'; }
    return '';
  }

  /* ---------- Python ---------- */
  function rulePy(t, ctx, idx){
    let m;
    if((m = t.match(/^(?:from\s+(\S+)\s+)?import\s+(.+)$/))) return 'Trae ' + C(m[2]) + (m[1] ? ' del módulo ' + C(m[1]) : '') + ' para poder usarlo acá.';
    if((m = t.match(/^class\s+(\w+)\s*(?:\((.*)\))?\s*:/))) return 'Declara la clase ' + C(m[1]) + ': un molde para crear objetos.' + (m[2] && m[2].trim() ? ' <b>Hereda</b> de ' + C(m[2]) + ': recibe todo lo que tiene y puede agregar o cambiar cosas.' : '');
    if((m = t.match(/^(async\s+)?def\s+(\w+)\s*\(([^)]*)\)\s*(?:->\s*(.+?))?\s*:/))){
      if(m[2] === '__init__') return 'Es el <b>constructor</b> (' + C('__init__') + '): se ejecuta solo cuando creás un objeto, y prepara sus atributos. ' + paramList(params(m[3])).replace(/^./, c => c.toUpperCase()) + '. (' + C('self') + ' es el objeto que se está creando).';
      if(/^__\w+__$/.test(m[2])) return 'Declara el método especial ' + C(m[2]) + ': Python lo llama solo en cierto momento (por ejemplo ' + C('__str__') + ' cuando hacés print del objeto).';
      const inClass = /^\s+/.test(ctx.lines[idx]) && /\bself\b/.test(m[3]);
      return 'Declara ' + (inClass ? 'el método ' : 'la función ') + C(m[2]) + ': ' + paramList(params(m[3])) + (m[4] ? ' y devuelve ' + typeWord(m[4]) : '') + '. Su código es lo que está más adentro (con sangría) abajo.' + (inClass ? ' ' + C('self') + ' es el objeto sobre el que se llama.' : '');
    }
    if((m = t.match(/^if\s+(.+):\s*(.*)$/))) return '<b>Pregunta</b> si se cumple ' + C(m[1]) + '. Si es verdadero, ejecuta ' + (m[2] ? C(m[2]) : 'lo que está con sangría abajo') + '.';
    if((m = t.match(/^elif\s+(.+):/))) return 'Si lo anterior no se cumplió, <b>pregunta</b> ahora si se cumple ' + C(m[1]) + ' (elif = "else if").';
    if(/^else\s*:/.test(t)) return '<b>Si no</b>: se ejecuta cuando ninguna condición anterior se cumplió.';
    if((m = t.match(/^for\s+(.+?)\s+in\s+(.+):/))){ const r = m[2].match(/^range\((.*)\)$/); return '<b>Recorre</b> ' + (r ? 'los números de ' + C(m[2]) + ' (sin incluir el último)' : 'cada elemento de ' + C(m[2])) + ': en cada vuelta ' + C(m[1]) + ' es uno de ellos.'; }
    if((m = t.match(/^while\s+(.+):/))) return '<b>Repite</b> lo que está con sangría abajo mientras se cumpla ' + C(m[1]) + '.';
    if(/^try\s*:/.test(t)) return '<b>Intenta</b> ejecutar lo de abajo; si lanza un error, salta al ' + C('except') + '.';
    if((m = t.match(/^except\s*(.*?)(?:\s+as\s+(\w+))?\s*:/))) return '<b>Atrapa</b> el error' + (m[1] ? ' de tipo ' + C(m[1]) : '') + (m[2] ? '; ' + C(m[2]) + ' es ese error' : '') + '.';
    if(/^finally\s*:/.test(t)) return C('finally') + ' se ejecuta <b>siempre</b>, haya error o no.';
    if((m = t.match(/^raise\s+(.+)$/))) return '<b>Lanza un error</b> (' + C(m[1]) + '): corta todo y sube hasta un ' + C('except') + '.';
    if((m = t.match(/^with\s+(.+?)\s+as\s+(\w+)\s*:/))) return 'Abre ' + C(m[1]) + ' y lo llama ' + C(m[2]) + '. Al terminar el bloque lo cierra solo (aunque haya un error).';
    if(/^return\s*$/.test(t)) return C('return') + ' termina la función sin devolver nada.';
    if((m = t.match(/^return\s+(.+)$/))) return '<b>Termina</b> la función y <b>devuelve</b> ' + describeExpr(m[1], ctx, 'py') + '.';
    if((m = t.match(/^assert\s+(.+)$/))) return '<b>Comprueba</b> que se cumpla ' + C(m[1]) + '. Si no se cumple, lanza un error (en un test, el test <b>falla</b>).';
    if((m = t.match(/^with\s+pytest\.raises\((\w+)/))) return 'Comprueba que el código de adentro <b>lance</b> un error ' + C(m[1]) + '. Si no lo lanza, el test falla.';
    if(/^[)\]}]+,?$/.test(t)) return 'Cierra la lista, el diccionario o los paréntesis que se abrieron más arriba.';
    if(/^pass$/.test(t)) return C('pass') + ' no hace nada: se pone cuando Python exige un bloque pero todavía no hay código.';
    if(/^break$/.test(t)) return C('break') + ' <b>corta</b> el bucle.';
    if(/^continue$/.test(t)) return C('continue') + ' pasa a la <b>siguiente vuelta</b> del bucle.';
    if((m = t.match(/^print\((.*)\)$/))) return '<b>Muestra en pantalla</b> ' + (m[1] ? describeArgs(m[1]) : 'una línea vacía') + '.';
    if(/^@\w+/.test(t)) return 'Es un decorador: le agrega comportamiento a la función de abajo.';
    if((m = t.match(/^self\.(\w+)\s*=\s*(.+)$/))) return 'Guarda ' + describeExpr(m[2], ctx, 'py') + ' en el atributo ' + C(m[1]) + ' de <b>este objeto</b> (' + C('self') + ').';
    if((m = t.match(/^([\w.\[\]'"]+)\s*([+\-*\/%]|\/\/|\*\*)=\s*(.+)$/))) return ({'+':'<b>Suma</b> ', '-':'<b>Resta</b> ', '*':'<b>Multiplica</b> por ', '/':'<b>Divide</b> por ', '//':'Divide (división entera) por ', '%':'Se queda con el resto de dividir por ', '**':'Eleva a la potencia '}[m[2]]) + C(m[3]) + ' a ' + C(m[1]) + '.';
    if((m = t.match(/^([\w, ]+)\s*=\s*(.+)$/)) && !/==/.test(t.slice(0, t.indexOf('=') + 2))){
      if(m[1].includes(',')) return 'Asigna varios a la vez: ' + m[1].split(',').map(x => C(x.trim())).join(', ') + ' reciben, en orden, los valores de ' + C(m[2]) + '.';
      return 'Guarda en ' + C(m[1].trim()) + ' ' + describeExpr(m[2], ctx, 'py') + '. Si ' + C(m[1].trim()) + ' no existía, se crea.';
    }
    if((m = t.match(/^([\w.\[\]'"]+)\s*=\s*(.+)$/))) return 'Cambia ' + C(m[1]) + ': le guarda ' + describeExpr(m[2], ctx, 'py') + '.';
    if(/^[\w.\[\]'"]+\(.*\)$/.test(t)){ const p = callPhrase(t, ctx); if(p) return p.charAt(0).toUpperCase() + p.slice(1) + '.'; }
    return '';
  }

  /* ---------- SQL ---------- */
  function ruleSql(t){
    const u = t.toUpperCase(); let m;
    if((m = t.match(/^SELECT\s+(DISTINCT\s+)?(.*?),?$/i))) return '<b>SELECT</b> elige qué columnas mostrar' + (m[2] ? ': ' + C(m[2]) : '') + (m[2] === '*' ? ' (el * significa "todas")' : '') + (m[1] ? '. DISTINCT saca las filas repetidas' : '') + '.';
    if((m = t.match(/^FROM\s+(\w+)(?:\s+(?:AS\s+)?(\w+))?/i))) return '<b>FROM</b> dice de qué tabla salen los datos: ' + C(m[1]) + (m[2] && !/^(WHERE|JOIN|INNER|LEFT|ORDER|GROUP)$/i.test(m[2]) ? ' (apodada ' + C(m[2]) + ')' : '') + '.';
    if((m = t.match(/^WHERE\s+(.+)/i))) return '<b>WHERE</b> filtra: solo se quedan las filas donde se cumple ' + C(m[1]) + '.';
    if((m = t.match(/^(AND|OR)\s+(.+)/i))) return (m[1].toUpperCase() === 'AND' ? '<b>Y además</b> tiene que cumplirse ' : '<b>O</b> alcanza con que se cumpla ') + C(m[2]) + '.';
    if((m = t.match(/^(INNER\s+|LEFT\s+(?:OUTER\s+)?|RIGHT\s+|FULL\s+)?JOIN\s+(\w+)(?:\s+(?:AS\s+)?(\w+))?(?:\s+ON\s+(.+))?/i))) return '<b>JOIN</b> une con la tabla ' + C(m[2]) + (m[4] ? ', emparejando las filas donde ' + C(m[4]) : '') + '.' + (/LEFT/i.test(m[1] || '') ? ' LEFT: se quedan todas las filas de la tabla de la izquierda aunque no tengan pareja (con NULL).' : ' INNER: solo quedan las filas que tienen pareja en las dos tablas.');
    if((m = t.match(/^ON\s+(.+)/i))) return '<b>ON</b> dice cómo se emparejan las filas de las dos tablas: ' + C(m[1]) + '.';
    if((m = t.match(/^GROUP\s+BY\s+(.+)/i))) return '<b>GROUP BY</b> junta las filas que tienen el mismo ' + C(m[1]) + ' en un solo grupo, para calcular COUNT, SUM, AVG… por grupo.';
    if((m = t.match(/^HAVING\s+(.+)/i))) return '<b>HAVING</b> filtra los grupos (después de agrupar): se quedan los que cumplen ' + C(m[1]) + '.';
    if((m = t.match(/^ORDER\s+BY\s+(.+)/i))) return '<b>ORDER BY</b> ordena el resultado por ' + C(m[1]) + (/DESC/i.test(m[1]) ? ' (DESC: de mayor a menor)' : ' (de menor a mayor, salvo que diga DESC)') + '.';
    if((m = t.match(/^LIMIT\s+(\d+)/i))) return '<b>LIMIT</b> muestra como mucho ' + m[1] + ' filas.';
    if((m = t.match(/^INSERT\s+INTO\s+(\w+)\s*(\(.*\))?/i))) return '<b>INSERT</b> agrega una fila nueva a la tabla ' + C(m[1]) + (m[2] ? ', completando las columnas ' + C(m[2]) : '') + '.';
    if((m = t.match(/^VALUES\s*(.*)/i))) return '<b>VALUES</b> son los datos de la fila nueva, en el mismo orden que las columnas: ' + C(m[1]) + '.';
    if((m = t.match(/^UPDATE\s+(\w+)/i))) return '<b>UPDATE</b> modifica filas que ya existen en ' + C(m[1]) + ' (¡ojo, sin WHERE las cambia todas!).';
    if((m = t.match(/^SET\s+(.+)/i))) return '<b>SET</b> dice qué columnas cambiar y a qué valor: ' + C(m[1]) + '.';
    if((m = t.match(/^DELETE\s+FROM\s+(\w+)/i))) return '<b>DELETE</b> borra filas de ' + C(m[1]) + ' (¡sin WHERE las borra todas!).';
    if((m = t.match(/^CREATE\s+TABLE\s+(?:IF\s+NOT\s+EXISTS\s+)?(\w+)/i))) return '<b>CREATE TABLE</b> crea la tabla ' + C(m[1]) + '. Adentro de los paréntesis van sus columnas.';
    if((m = t.match(/^(DROP|ALTER)\s+TABLE\s+(\w+)/i))) return (m[1].toUpperCase() === 'DROP' ? '<b>DROP TABLE</b> borra la tabla ' : '<b>ALTER TABLE</b> cambia la estructura de la tabla ') + C(m[2]) + '.';
    if((m = t.match(/^(?:PRIMARY KEY|FOREIGN KEY)\s*\((\w+)\)(?:\s+REFERENCES\s+(\w+)\s*\((\w+)\))?/i))) return /^PRIMARY/i.test(t) ? '<b>Clave primaria</b>: ' + C(m[1]) + ' identifica cada fila (no se repite).' : '<b>Clave foránea</b>: ' + C(m[1]) + ' tiene que existir en ' + C(m[2] + '.' + m[3]) + '. Así se relacionan las tablas.';
    if((m = t.match(/^(\w+)\s+(INTEGER|BIGINT|SMALLINT|INT|TEXT|VARCHAR\(\d+\)|REAL|DECIMAL[^,\s]*|DATE|BOOLEAN|SERIAL|NUMERIC[^,\s]*|CHAR\(\d+\)|FLOAT|DATETIME|TIMESTAMP)\b(.*?),?$/i))){
      let s = 'Columna ' + C(m[1]) + ' de tipo ' + C(m[2]) + '.';
      if(/PRIMARY KEY/i.test(m[3])) s += ' Es la <b>clave primaria</b>: identifica cada fila, no se repite.';
      if(/NOT NULL/i.test(m[3])) s += ' NOT NULL: no puede quedar vacía.';
      if(/UNIQUE/i.test(m[3])) s += ' UNIQUE: no se puede repetir.';
      if(/REFERENCES\s+(\w+)/i.test(m[3])) s += ' REFERENCES: se relaciona con otra tabla (clave foránea).';
      if(/DEFAULT\s+(\S+)/i.test(m[3])) s += ' Si no le ponés valor, usa ' + C(m[3].match(/DEFAULT\s+([^,\s]+)/i)[1]) + '.';
      if(/AUTOINCREMENT|SERIAL|IDENTITY/i.test(m[3] + m[2])) s += ' El número se pone solo (1, 2, 3…).';
      return s;
    }
    if(/^\)\s*;?$/.test(t)) return 'Cierra la lista de columnas.';
    if(/^BEGIN(\s+TRAN(SACTION)?|\s+ISOLATION.*)?\s*;?$/i.test(t)) return '<b>Empieza una transacción</b>: lo que sigue se hace "todo o nada" hasta un COMMIT o un ROLLBACK.' + (/ISOLATION/i.test(t) ? ' El nivel de aislamiento dice cuánto se ven los cambios de otras transacciones.' : '');
    if(/^COMMIT\b/i.test(t)) return '<b>COMMIT</b>: confirma la transacción; los cambios quedan guardados.';
    if(/^ROLLBACK\b/i.test(t)) return '<b>ROLLBACK</b>: deshace todo lo que se hizo en la transacción.';
    if((m = t.match(/^CHECK\s*\((.+)\)/i))) return '<b>CHECK</b>: la base de datos solo acepta filas donde se cumpla ' + C(m[1]) + '.';
    if((m = t.match(/^CREATE\s+(?:UNIQUE\s+)?INDEX\s+(\w+)\s+ON\s+(\w+)/i))) return '<b>Crea un índice</b> (' + C(m[1]) + ') sobre ' + C(m[2]) + ': como el índice de un libro, hace que las búsquedas por esas columnas sean mucho más rápidas.';
    if(/^EXPLAIN/i.test(t)) return '<b>EXPLAIN</b> no ejecuta la consulta: muestra cómo la va a resolver la base de datos (si usa índices, etc.).';
    if(/^CREATE\s+(OR\s+REPLACE\s+)?(FUNCTION|PROCEDURE|TRIGGER)/i.test(t)) return 'Crea ' + (/TRIGGER/i.test(t) ? 'un <b>trigger</b>: código que se ejecuta solo cuando pasa algo en una tabla' : 'una <b>función/procedimiento</b> guardado en la base de datos') + '.';
    if(/^(IF|END IF|END|RETURN|RAISE)\b/i.test(t)) return 'Parte de una función de la base de datos: ' + C(t) + ' funciona como en cualquier lenguaje (condición, fin de bloque, devolver o lanzar un error).';
    if(/;\s*$/.test(t) && u.length < 3) return 'El ; termina la consulta.';
    return '';
  }

  /* ---------- terminal (bash) ---------- */
  const SH = {ls:'lista los archivos de la carpeta', cd:'entra a la carpeta', pwd:'muestra en qué carpeta estás', mkdir:'crea la carpeta', rm:'borra (¡sin papelera!)', cp:'copia', mv:'mueve o renombra', cat:'muestra el contenido del archivo', touch:'crea un archivo vacío', echo:'escribe el texto', grep:'busca las líneas que contienen un texto', chmod:'cambia los permisos', chown:'cambia el dueño', sudo:'ejecuta lo que sigue como administrador', apt:'instala o actualiza programas (Debian/Ubuntu)', 'apt-get':'instala o actualiza programas', git:'usa Git (control de versiones)', docker:'usa Docker (contenedores)', npm:'usa npm (paquetes de JavaScript)', pip:'instala paquetes de Python', python:'ejecuta Python', python3:'ejecuta Python', node:'ejecuta JavaScript con Node', curl:'hace un pedido a una dirección de internet', wget:'descarga un archivo', ssh:'se conecta a otra compu', ps:'lista los procesos', kill:'termina un proceso', top:'muestra los procesos en vivo', find:'busca archivos', head:'muestra el principio', tail:'muestra el final', man:'abre el manual', export:'define una variable de entorno', systemctl:'maneja servicios del sistema', ping:'prueba si responde otra compu', tar:'empaqueta o desempaqueta archivos', ssh_keygen:'crea claves', nano:'abre el editor nano', vim:'abre el editor vim', less:'muestra de a una pantalla', wc:'cuenta líneas/palabras', sort:'ordena las líneas', uniq:'saca repetidos seguidos', chmodx:'', kubectl:'maneja Kubernetes', ip:'muestra la red', ifconfig:'muestra la red', df:'muestra el espacio en disco', du:'muestra cuánto ocupa', history:'muestra los comandos anteriores', alias:'crea un atajo', source:'carga un archivo de configuración', clear:'limpia la pantalla', exit:'cierra la terminal', whoami:'dice qué usuario sos', ln:'crea un acceso directo', diff:'compara archivos', awk:'procesa columnas de texto', sed:'reemplaza texto', xargs:'pasa la salida como argumentos', nc:'abre conexiones de red', nmap:'escanea puertos'};
  const GIT = {init:'crea un repositorio nuevo', clone:'copia un repositorio', add:'prepara cambios para guardarlos', commit:'guarda una "foto" de los cambios', push:'sube los commits al servidor', pull:'baja los cambios del servidor', status:'muestra qué cambió', log:'muestra el historial', branch:'maneja ramas', checkout:'cambia de rama', switch:'cambia de rama', merge:'une otra rama con esta', diff:'muestra las diferencias', stash:'guarda cambios a un costado', remote:'maneja los servidores remotos', fetch:'baja los cambios sin mezclarlos', rebase:'reacomoda los commits', reset:'deshace cambios', revert:'deshace un commit con otro commit', tag:'marca una versión'};
  const DOCKER = {FROM:'elige la imagen base de la que parte el contenedor', RUN:'ejecuta un comando mientras se arma la imagen', COPY:'copia archivos de tu compu adentro de la imagen', ADD:'copia archivos adentro de la imagen', WORKDIR:'elige la carpeta de trabajo dentro del contenedor', EXPOSE:'anota qué puerto usa la aplicación', CMD:'el comando que se ejecuta al arrancar el contenedor', ENTRYPOINT:'el programa principal del contenedor', ENV:'define una variable de entorno', ARG:'define un valor que se pasa al construir', USER:'elige con qué usuario corre', VOLUME:'marca una carpeta para guardar datos afuera del contenedor', HEALTHCHECK:'cómo saber si el contenedor está sano'};
  function ruleSh(t){
    if(/^#!/.test(t)) return 'El <b>shebang</b>: le dice al sistema con qué programa ejecutar este archivo (' + C(t.slice(2)) + ').';
    let mm;
    if((mm = t.match(/^([A-Z]+)\s/)) && DOCKER[mm[1]]) return 'En un Dockerfile, ' + C(mm[1]) + ' ' + DOCKER[mm[1]] + '.';
    if((mm = t.match(/^if\s+\[\[?\s*(.+?)\s*\]\]?\s*;\s*then$/))) return '<b>Pregunta</b> si se cumple ' + C(mm[1]) + (/-d/.test(mm[1]) ? ' (' + C('-d') + ': ¿existe la carpeta?)' : /-f/.test(mm[1]) ? ' (' + C('-f') + ': ¿existe el archivo?)' : '') + (/!/.test(mm[1]) ? '; el ' + C('!') + ' lo niega' : '') + '. Si es verdadero, ejecuta lo que sigue hasta ' + C('fi') + '.';
    if(/^fi$/.test(t)) return C('fi') + ' cierra el ' + C('if') + ' (es "if" al revés).';
    if((mm = t.match(/^for\s+(\w+)\s+in\s+(.+?);\s*do$/))) return '<b>Recorre</b> ' + C(mm[2]) + ': en cada vuelta ' + C('$' + mm[1]) + ' es uno de los elementos.';
    if(/^done$/.test(t)) return C('done') + ' cierra el bucle (for/while).';
    if(/^(else|then|do)$/.test(t)) return C(t) + ': parte de un if o un bucle de la terminal.';
    if(/^\$\s+/.test(t)) t = t.replace(/^\$\s+/, '');
    const parts = t.split(/\s*\|\s*/), out = [];
    for(const p of parts){
      const w = p.trim().split(/\s+/); let i = 0; let pre = '';
      if(w[0] === 'sudo'){ pre = 'como administrador (sudo), '; i = 1; }
      const cmd = w[i]; if(!cmd) continue;
      if(cmd === 'git' && GIT[w[i+1]]) out.push(pre + C('git ' + w[i+1]) + ' ' + GIT[w[i+1]]);
      else if(SH[cmd]) out.push(pre + C(cmd) + ' ' + SH[cmd] + (w.length === i + 2 && !/^-/.test(w[i+1]) && cmd !== 'echo' ? ' (' + C(w[i+1]) + ')' : ''));
      else if(/^\w+=/.test(cmd)) out.push('guarda un valor en la variable ' + C(cmd.split('=')[0]));
    }
    if(!out.length) return '';
    let s = out.map((x, k) => k ? 'y le pasa el resultado (con la tubería ' + C('|') + ') a ' + x : x).join(', ');
    s = s.charAt(0).toUpperCase() + s.slice(1) + '.';
    const flags = (t.match(/\s(-{1,2}[\w-]+)/g) || []).map(x => x.trim());
    if(flags.length) s += ' Las opciones con guion (' + flags.slice(0, 4).map(f => C(f)).join(', ') + ') cambian cómo funciona el comando.';
    if(/\s>>\s*\S/.test(t)) s += ' ' + C('>>') + ' agrega la salida al final de un archivo.'; else if(/\s>\s*\S/.test(t)) s += ' ' + C('>') + ' guarda la salida en un archivo (lo pisa).';
    if(/&&/.test(t)) s += ' ' + C('&&') + ': ejecuta lo siguiente solo si lo anterior salió bien.';
    return s;
  }

  /* ---------- diccionario de palabras y símbolos ---------- */
  const TK = {
    c: {
      'class':'Define una <b>clase</b>: un molde para crear objetos.', 'extends':'<b>Hereda</b>: la clase recibe todo lo de la clase madre.', 'implements':'<b>Implementa</b> una interfaz: promete tener todo lo que ella pide.', 'interface':'Un <b>contrato</b>: lista lo que algo tiene que tener, sin código.', 'enum':'Una lista fija de valores con nombre.', 'type':'Crea un alias: un nombre nuevo para un tipo.',
      'constructor':'El método que se ejecuta solo al crear el objeto con new.', 'super':'La <b>clase madre</b>: super(...) llama a su constructor y super.metodo() a su versión del método.', 'this':'<b>Este objeto</b>: el objeto sobre el que se está ejecutando el método.', 'new':'<b>Crea un objeto</b> nuevo de una clase (llama al constructor).',
      'return':'Termina la función y devuelve un valor.', 'const':'Variable que <b>no se puede reasignar</b>.', 'let':'Variable que <b>puede cambiar</b> su valor.', 'var':'Variable (forma vieja en JS; en C# deja que el compilador deduzca el tipo).', 'function':'Declara una función: un bloque de código con nombre que se ejecuta cuando la llamás.',
      'async':'La función trabaja con promesas: devuelve una Promise y adentro puede usar await.', 'await':'<b>Espera</b> a que termine una promesa y te da su resultado (solo dentro de funciones async).', 'if':'<b>Si</b> se cumple la condición, ejecuta el bloque.', 'else':'<b>Si no</b> se cumplió la condición anterior.', 'for':'Un <b>bucle</b>: repite un bloque varias veces.', 'of':'En un for…of: recorre los <b>elementos</b>.', 'in':'En un for…in: recorre las <b>claves</b> (en C#, foreach…in recorre elementos).', 'while':'Repite <b>mientras</b> se cumpla la condición.', 'do':'Empieza un do…while: se ejecuta al menos una vez.',
      'switch':'Elige un camino según el valor de algo.', 'case':'Un caso del switch.', 'default':'El caso del switch cuando ninguno coincide.', 'break':'Corta el bucle o el switch.', 'continue':'Salta a la siguiente vuelta del bucle.', 'try':'Intenta ejecutar código que puede fallar.', 'catch':'Atrapa el error lanzado en el try.', 'finally':'Se ejecuta siempre, haya error o no.', 'throw':'<b>Lanza un error</b> (una excepción).',
      'public':'Visible desde cualquier lado.', 'private':'Solo se puede usar adentro de la misma clase.', 'protected':'Lo usan la clase y sus hijas.', 'readonly':'No se puede cambiar después de asignarlo.', 'static':'Es de la <b>clase</b>, no de cada objeto: se usa como Clase.algo.', 'abstract':'Incompleto a propósito: las hijas lo completan; una clase abstracta no se puede instanciar.', 'override':'<b>Reemplaza</b> el método de la clase madre.', 'virtual':'Permite que las clases hijas lo reemplacen.', 'get':'Getter: se lee como atributo pero ejecuta código.', 'set':'Setter: se ejecuta al asignar un valor.',
      'import':'Trae código de otro archivo o librería.', 'export':'Permite que otros archivos usen esto.', 'null':'"Nada": la variable no apunta a ningún objeto.', 'undefined':'"Sin definir": todavía no tiene valor.', 'true':'Verdadero.', 'false':'Falso.', 'typeof':'Dice qué tipo de valor es (number, string, object…).', 'instanceof':'Pregunta si un objeto fue creado con cierta clase (o una hija).', 'void':'No devuelve nada.', 'never':'Algo que no puede pasar (por ejemplo, una función que siempre lanza un error).', 'any':'Cualquier tipo: el compilador deja de controlar.', 'unknown':'Tipo desconocido: hay que comprobarlo antes de usarlo.',
      'number':'Tipo número (enteros y con decimales).', 'string':'Tipo texto.', 'boolean':'Tipo verdadero/falso.', 'int':'Número entero.', 'double':'Número con decimales.', 'float':'Número con decimales (menos preciso).', 'bool':'Verdadero o falso.', 'char':'Un solo carácter.', 'auto':'El compilador deduce el tipo.', 'Promise':'Una <b>promesa</b>: un resultado que llega más tarde.', 'Map':'Un diccionario clave → valor.', 'Set':'Un conjunto: valores sin repetir.', 'Array':'Un arreglo (lista).',
      'console':'La consola del navegador/Node: sirve para mostrar mensajes.', 'log':'console.log muestra algo en la consola.', 'length':'Cuántos elementos (o letras) tiene.', 'Math':'Funciones matemáticas (floor, round, max, random…).', 'JSON':'Para convertir objetos a texto JSON y al revés.', 'fetch':'Le pide datos a una dirección web y devuelve una promesa con la respuesta.', 'then':'Qué hacer cuando la promesa termine bien.', 'Console':'La consola de C#.', 'WriteLine':'Console.WriteLine muestra un texto y salta de línea.', 'foreach':'Recorre cada elemento de una colección.', 'base':'En C#, la clase madre (como super).', 'using':'Trae un espacio de nombres (o asegura que algo se cierre).', 'namespace':'Agrupa clases con un nombre.', 'List':'Una lista que crece sola.', 'Dictionary':'Un diccionario clave → valor.', 'out':'Parámetro por el que la función devuelve un valor.', 'ref':'Pasa la variable por referencia: la función puede cambiarla.',
      'cout':'Salida por pantalla en C++ (se usa con <<).', 'cin':'Entrada por teclado en C++ (se usa con >>).', 'endl':'Salto de línea.', 'std':'La librería estándar de C++.', 'vector':'Un arreglo que puede crecer.', 'struct':'Agrupa varios datos en uno (como una clase simple).', 'nullptr':'Puntero que no apunta a nada.', 'main':'La función donde arranca el programa.', 'include':'Incluye una librería.', 'sizeof':'Cuántos bytes ocupa algo.',
      'fn':'Declara una función (Rust).', 'mut':'La variable se puede modificar (Rust).', 'func':'Declara una función (Go).', 'package':'El paquete al que pertenece el archivo.', 'val':'Constante (Kotlin).', 'fun':'Declara una función (Kotlin).'
    },
    py: {
      'def':'Declara una <b>función</b> (o método, si está adentro de una clase).', 'class':'Define una <b>clase</b>: un molde para crear objetos.', 'self':'<b>Este objeto</b>: el objeto sobre el que se ejecuta el método (como this).', '__init__':'El <b>constructor</b>: se ejecuta al crear el objeto.', 'return':'Termina la función y devuelve un valor.', 'if':'<b>Si</b> se cumple la condición…', 'elif':'"Si no, si…": otra condición.', 'else':'<b>Si no</b>.', 'for':'Recorre cada elemento.', 'in':'"Dentro de": en un for, de dónde salen los elementos; en una condición, pregunta si algo está adentro.', 'while':'Repite mientras se cumpla.',
      'import':'Trae un módulo.', 'from':'De qué módulo traer algo.', 'as':'Le pone otro nombre.', 'try':'Intenta código que puede fallar.', 'except':'Atrapa el error.', 'finally':'Se ejecuta siempre.', 'raise':'Lanza un error.', 'with':'Abre algo y lo cierra solo al terminar.', 'lambda':'Una función cortita sin nombre.', 'None':'"Nada": sin valor.', 'True':'Verdadero.', 'False':'Falso.', 'and':'Y: las dos condiciones.', 'or':'O: alcanza con una.', 'not':'Niega: da vuelta verdadero/falso.', 'is':'Pregunta si es el mismo objeto.', 'pass':'No hace nada.', 'break':'Corta el bucle.', 'continue':'Pasa a la siguiente vuelta.', 'yield':'Devuelve un valor y pausa la función (generador).', 'global':'Usa la variable de afuera de la función.',
      'print':'Muestra en pantalla.', 'len':'Cuántos elementos (o letras) tiene.', 'range':'Genera una serie de números.', 'input':'Le pide al usuario que escriba algo.', 'int':'Número entero (o convierte a entero).', 'str':'Texto (o convierte a texto).', 'float':'Número con decimales.', 'list':'Lista.', 'dict':'Diccionario clave: valor.', 'append':'Agrega al final de la lista.', 'super':'La clase madre.', 'enumerate':'Recorre dando también la posición.'
    },
    sql: {SELECT:'Elige qué columnas mostrar.', FROM:'De qué tabla.', WHERE:'Filtra filas.', JOIN:'Une tablas.', ON:'Cómo se emparejan las filas al unir.', GROUP:'GROUP BY: agrupa filas iguales.', BY:'Parte de GROUP BY / ORDER BY.', ORDER:'ORDER BY: ordena.', HAVING:'Filtra grupos.', INSERT:'Agrega filas.', INTO:'En qué tabla insertar.', VALUES:'Los datos a insertar.', UPDATE:'Modifica filas.', SET:'Qué columnas cambiar.', DELETE:'Borra filas.', CREATE:'Crea algo (una tabla).', TABLE:'Una tabla.', PRIMARY:'PRIMARY KEY: identifica cada fila.', KEY:'Clave.', FOREIGN:'FOREIGN KEY: relaciona con otra tabla.', REFERENCES:'A qué tabla y columna apunta la clave foránea.', NULL:'Sin valor.', NOT:'Negación (NOT NULL: obligatorio).', AND:'Y.', OR:'O.', COUNT:'Cuenta filas.', SUM:'Suma.', AVG:'Promedio.', MAX:'Máximo.', MIN:'Mínimo.', AS:'Le pone un apodo.', DISTINCT:'Sin repetidos.', LIMIT:'Cuántas filas como máximo.', ASC:'De menor a mayor.', DESC:'De mayor a menor.', LEFT:'LEFT JOIN: incluye filas sin pareja.', INNER:'INNER JOIN: solo filas con pareja.', LIKE:'Compara con un patrón (% = cualquier cosa).', IN:'Está en esta lista.', BETWEEN:'Entre dos valores.', INTEGER:'Número entero.', TEXT:'Texto.', VARCHAR:'Texto con largo máximo.'},
    sh: {}
  };
  const SYM = [
    ['===', 'Compara si son <b>iguales en valor y tipo</b> (la forma correcta en JS/TS).'], ['!==', '¿Son <b>distintos</b>? (en valor o tipo).'], ['==', '¿Son iguales? (en JS convierte tipos antes de comparar: preferí ===).'], ['!=', '¿Son distintos?'],
    ['=>', 'Función flecha: a la izquierda los parámetros, a la derecha lo que hace o devuelve.'], ['??', 'Usa lo de la derecha solo si lo de la izquierda es null o undefined.'], ['?.', 'Encadenamiento opcional: si lo de la izquierda es null/undefined, da undefined en vez de explotar.'], ['...', 'Spread: "desparrama" los elementos (copia un arreglo u objeto, o pasa varios argumentos).'],
    ['&&', '<b>Y</b>: verdadero solo si las dos cosas son verdaderas.'], ['||', '<b>O</b>: verdadero si al menos una lo es (también se usa como "valor por defecto").'], ['++', 'Suma 1.'], ['--', 'Resta 1.'], ['+=', 'Suma y guarda.'], ['-=', 'Resta y guarda.'], ['<<', 'En C++, manda a la pantalla (cout << …).'], ['>>', 'En C++, lee del teclado (cin >> …).'], ['->', 'En C++, usa un miembro a través de un puntero; en Python, indica el tipo que devuelve.'], ['::', 'Accede a algo dentro de un espacio de nombres o clase (std::cout).'],
    ['<=', '¿Es menor o igual?'], ['>=', '¿Es mayor o igual?'], ['%', 'Resto de la división (7 % 2 da 1).'], ['=', '<b>Asigna</b>: guarda lo de la derecha en lo de la izquierda (no compara).'], ['!', 'Niega: da vuelta verdadero/falso. Pegado al final de un nombre (x!), le dice a TypeScript "confiá, no es null".'], ['?', 'Después de un nombre: opcional. En a ? b : c, "si a, entonces b, si no c".'], [':', 'En TS, separa el nombre de su tipo (edad: number). En Python, abre un bloque.'],
    ['{', 'Abre un bloque de código (o un objeto).'], ['}', 'Cierra un bloque de código (o un objeto).'], ['(', 'Paréntesis: agrupan, o encierran los argumentos de una llamada.'], [')', 'Cierra los paréntesis.'], ['[', 'Corchetes: un arreglo, o el acceso a una posición (xs[0] es el primero).'], [']', 'Cierra los corchetes.'], [';', 'Termina una instrucción.'], [',', 'Separa elementos o argumentos.'], ['.', 'Accede a algo de un objeto: obj.nombre.'], ['<', '¿Es menor? (En List<int> o Pila<T>, encierra un tipo).'], ['>', '¿Es mayor? (o cierra un tipo genérico).'], ['+', 'Suma; con textos, los pega.'], ['-', 'Resta.'], ['*', 'Multiplica (en C++, también punteros).'], ['/', 'Divide.'], ['#', 'En TS/JS, campo privado real (#saldo). En Python, comentario. En C++, directiva (#include).'], ['@', 'Decorador o anotación.'], ['|', 'En TS, "o" entre tipos (number | string). En la terminal, pasa la salida de un comando al siguiente.'], ['&', 'En C++, referencia (o "y" a nivel de bits).'], ['$', 'En la terminal, el valor de una variable. Dentro de `…${x}…`, inserta un valor en un texto.']
  ];
  function explainToken(tok, lang, ctx, idx){
    const f = fam(lang); if(!tok) return '';
    if(/^\s+$/.test(tok)) return '';
    const isWord = /^[A-Za-z_$#][\w$]*$/.test(tok);
    if(isWord){
      const t = tok.replace(/^#/, '');
      const d = (TK[f] && (TK[f][tok] || TK[f][t] || (f === 'sql' && TK.sql[t.toUpperCase()]))) || (f === 'sh' && (SH[t] || GIT[t])) || (f === 'c' && M[t] ? 'Método ' + C(t) + ': ' + M[t].replace(/\{o\}/g, 'el objeto').replace(/\{a\}/g, 'lo que le pases') + '.' : '') || (f === 'py' && (M[t] || FN[t]) && typeof (M[t] || FN[t]) === 'string' ? C(t) + ': ' + (M[t] || FN[t]).replace(/\{o\}/g, 'el objeto').replace(/\{a\}/g, 'lo que le pases') + '.' : '');
      if(d) return C(tok) + ' → ' + d;
      if(/^\d/.test(t)) return '';
      const decl = findDecl(t, ctx);
      if(decl && decl.kind === 'method'){
        const re = new RegExp('^\\s*(?:(?:public|private|protected|static|async|override|abstract|virtual|get|set)\\s+)*' + t + '\\s*\\(');
        const lines = ctx.lines.map((l, i) => re.test(l) ? i + 1 : 0).filter(Boolean);
        if(lines.length > 1) return C(t) + ' → un método que está escrito en <b>varias clases</b> (líneas ' + lines.join(', ') + '). Cuando lo llamás, se ejecuta la versión de la clase del <b>objeto real</b>: eso es <b>polimorfismo</b>.';
      }
      if(decl){
        const kinds = {class:'una clase (o tipo)', func:'una función', var:'una variable', method:'un método', field:'un atributo', param:'un parámetro'};
        return C(t) + ' → es un nombre que eligió quien escribió el código: ' + kinds[decl.kind] + (decl.line - 1 === idx ? ' que se declara en esta misma línea.' : ' que se declara en la línea ' + decl.line + ' (' + C(decl.text) + ').');
      }
      return C(t) + ' → es un nombre (de una variable, función o propiedad). Buscá dónde aparece por primera vez para ver qué guarda.';
    }
    for(const [s, d] of SYM) if(tok === s) return C(s) + ' → ' + d;
    if(/^-?\d/.test(tok)) return C(tok) + ' → un número.';
    if(/^`/.test(tok)) return 'Un <b>texto armado</b> (template string, entre acentos graves): cada <code>${…}</code> se reemplaza por el valor de lo que está adentro.';
    if(/^f["']/.test(tok)) return 'Un <b>f-string</b> de Python: cada {…} se reemplaza por su valor.';
    if(/^["']/.test(tok)) return 'Un <b>texto</b> (string): ' + C(tok) + '. Lo que está entre comillas se usa tal cual, no es código.';
    return '';
  }

  const lc = r => r.replace(/^((?:<[^>]+>)*)(.)/, (m, a, b) => a + b.toLowerCase());
  // "metodo(): T { return x; }" o "for (...) algo;": explica también lo que hay adentro
  function inner(t, ctx, idx, lang){
    let m = t.match(/\{\s*(.+?);?\s*\}\s*;?$/);
    if(m && !/^\{/.test(t) && /\)\s*(?::\s*[^{]+)?\s*\{/.test(t) && !/=\s*\{/.test(t.slice(0, t.indexOf('{') + 1))){
      const parts = m[1].split(/;\s*/).filter(Boolean);
      if(parts.length === 1){ const r = ruleC(parts[0].trim(), ctx, idx, lang); if(r) return ' <span class="cx-in">Adentro: ' + lc(r) + '</span>'; }
    }
    m = t.match(/^(?:for|while|if)\s*\((?:[^()]|\([^()]*\))*\)\s*([^{\s].*)$/);
    if(m){ const r = ruleC(m[1].trim(), ctx, idx, lang); if(r) return ' <span class="cx-in">En cada vez: ' + lc(r) + '</span>'; }
    return '';
  }
  function explainLine(line, lang, ctx, idx){
    const f = fam(lang);
    const [code, cm] = splitComment(line, f);
    const t = code.trim();
    let r = '';
    if(!t && !cm) return '';
    if(!t && cm) return 'Es un <b>comentario</b>: la computadora lo ignora; está para que lo lea una persona.' + (cm.length > 2 ? ' Dice: «' + esc(cm) + '».' : '');
    try{
      if(f === 'c'){ r = ruleC(t, ctx, idx, String(lang).toLowerCase()); if(r && !/^(if|else)\b/.test(t)) r += inner(t, ctx, idx, String(lang).toLowerCase()); }
      else if(f === 'py') r = rulePy(t, ctx, idx);
      else if(f === 'sql') r = ruleSql(t);
      else if(f === 'sh') r = ruleSh(t);
    }catch(e){ r = ''; }
    if(cm && cm.length > 2) r += (r ? ' ' : '') + '<span class="cx-cm">El comentario agrega: «' + esc(cm) + '».</span>';
    return r;
  }
  // de dónde sacar la palabra que está debajo del mouse: letras/números o un símbolo de 1-3 caracteres
  function tokenAt(line, col){
    if(col < 0 || col >= line.length) return '';
    { let q = null, st = -1; for(let i = 0; i < line.length; i++){ const ch = line[i]; if(q){ if(ch === '\\'){ i++; continue; } if(ch === q){ if(col >= st && col <= i) return line.slice(st, i + 1); q = null; } continue; } if(ch === '"' || ch === "'" || ch === '`'){ q = ch; st = i; } } }
    const ch = line[col];
    if(/[\w$#]/.test(ch)){ let a = col, b = col; while(a > 0 && /[\w$#]/.test(line[a-1])) a--; while(b < line.length - 1 && /[\w$]/.test(line[b+1])) b++; return line.slice(a, b + 1); }
    if(ch === '"' || ch === "'" || ch === '`') return ch;
    for(const [s] of SYM){ for(let k = 0; k < s.length; k++){ if(line.substr(col - k, s.length) === s) return s; } }
    return '';
  }
  function context(src, lang){ return {src, lines: String(src).split('\n'), f: fam(lang), lang}; }
  return {explainLine, explainToken, tokenAt, context, fam};
})();

