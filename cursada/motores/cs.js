// Cliente del motor de C#. El trabajo lo hace motor/Motor.dll con el compilador Roslyn del .NET SDK;
// principal.cjs lo abre como proceso aparte y lo corta si se cuelga.
// En la versión web no está ese puente: el mismo trabajo lo hace cs-navegador.js con .NET en WebAssembly.
const p = window.cursada ?? await import('./cs-navegador.js');
export const estado = (otraVez = false) => p.csEstado(otraVez);
const pedir = x => p.csPedir(x);
const TIEMPO = 'Lo corté porque no terminaba: parece un bucle infinito. ¿La condición cambia en cada vuelta?';
const MUERTE = 'El programa se cerró de golpe. Casi siempre es una recursión que no termina (StackOverflow): revisá el caso base, o una propiedad que se llama a sí misma.';
const problema = r => r.tiempo ? TIEMPO : r.murio ? MUERTE : r.interno || null;

export async function revisar(codigo) { const r = await pedir({ op: 'revisar', codigo }); return r.errores ? r : null; }
export async function ejecutar(codigo) {
  const r = await pedir({ op: 'ejecutar', codigo }); if (r.sinSDK) return r;
  return { errores: r.errores || [], salida: r.salida || '', falla: r.falla, msg: problema(r) || r.sinCaso };
}
const sinComentarios = s => s.replace(/\/\*[\s\S]*?\*\//g, '').replace(/\/\/.*$/gm, '');
export async function corregir(t, codigo) {
  const r = await pedir({ op: 'ejecutar', codigo, extra: t.extra || '', casos: t.casos.map(c => c[0]) }); if (r.sinSDK) return { ok: false, sinSDK: true };
  const m = problema(r); if (m) return { ok: false, msg: m };
  if (r.errores.length) return { ok: false, errores: r.errores };
  if (r.sinCaso) return { ok: false, msg: 'Tu código compila, pero las pruebas no lo pueden usar. Revisá que los nombres, los parámetros y el public sean los que pide el enunciado.\n' + r.sinCaso };
  if (!r.casos) return { ok: false, msg: r.falla };
  const casos = t.casos.map(([llamada, esperado], i) => ({ llamada, esperado, obtuvo: r.casos[i].err ?? r.casos[i].v, ok: !r.casos[i].err && r.casos[i].v === esperado }));
  const limpio = sinComentarios(codigo), faltas = [...(t.need || []).filter(([re]) => !new RegExp(re).test(limpio)), ...(t.no || []).filter(([re]) => new RegExp(re).test(limpio))].map(x => x[1]);
  return { ok: casos.every(x => x.ok) && !faltas.length, casos, faltas, salida: r.salida };
}
const AYUDA = { CS0029: 'El valor no es del tipo que declaraste.', CS0266: 'Puede perder datos: convertilo a propósito, por ejemplo (int)x.', CS0103: 'Ese nombre no existe acá: ¿está bien escrito, está declarado?', CS1061: 'Ese tipo no tiene ese miembro. Fijate en las mayúsculas: C# las distingue.', CS0120: 'Desde un método static no hay objeto: creá uno con new, o hacé static lo que usás.', CS0122: 'Es private o protected: no se ve desde acá.', CS0272: 'El set no es público.', CS0200: 'Es de solo lectura: se asigna en el constructor.', CS0144: 'No se puede hacer new de una clase abstracta ni de una interfaz.', CS0534: 'Falta implementar un método abstracto con override.', CS0535: 'La clase no cumple la interfaz: falta un método, o la firma no coincide.', CS0737: 'Lo que cumple una interfaz tiene que ser public.', CS0506: 'Para usar override, el método de la madre tiene que ser virtual o abstract.', CS0115: 'No hay en la madre un método con esa firma para redefinir.', CS7036: 'Falta pasar un argumento. Si es un constructor de la madre, usá : base(...).', CS1501: 'La cantidad de argumentos no coincide.', CS1503: 'El argumento no es del tipo que espera.', CS0161: 'Hay un camino que no devuelve nada.', CS1002: 'Falta un punto y coma.', CS1513: 'Falta cerrar una llave.', CS1026: 'Falta cerrar un paréntesis.', CS0246: 'Ese tipo no existe: ¿está bien escrito, está definida la clase?', CS0160: 'Un catch anterior ya atrapa esa excepción: poné primero la más específica.', CS8803: 'Las instrucciones sueltas van arriba, antes de las clases.', CS0108: 'Tapás un miembro de la madre: ¿querías override?', CS0114: 'Tapás un método virtual: agregale override.', CS1717: 'Asignás una variable a sí misma: ¿falta this?', CS0165: 'Usás una variable sin haberle dado valor.', CS0128: 'Ya hay una variable con ese nombre.', CS0111: 'Ya hay un método con ese nombre y esos parámetros.', CS5001: 'Falta el punto de entrada: instrucciones sueltas o un Main.' };
export const ayudaError = c => AYUDA[c] || '';
