// C# en la versión web: abre el motor en un worker, lo corta si se cuelga y vuelve a abrir otro.
let w = null, abierto = null, n = 0; const espera = new Map(); export let avance = { parte: 0, texto: '' };
const URL_MOTOR = new URL('../cs/trabajador.js', import.meta.url);
function abrir() {
  return abierto ??= new Promise((ok, mal) => {
    const falla = m => { cerrar(); mal(new Error(m || 'El navegador no pudo abrir el compilador')); };
    try { w = new Worker(URL_MOTOR, { type: 'module' }); } catch (e) { return falla(e.message); }
    w.onerror = e => { e.preventDefault?.(); falla(e.message); };
    w.onmessage = ({ data: d }) => {
      if ('avance' in d) { avance = { parte: d.avance, texto: d.texto }; dispatchEvent(new CustomEvent('cs-avance', { detail: avance })); }
      else if (d.listo) { dispatchEvent(new CustomEvent('cs-avance', { detail: { listo: true } })); ok(); } else if (d.mal) falla(d.mal); else espera.get(d.id)?.(d);
    };
  });
}
function cerrar() { w?.terminate(); w = null; abierto = null; for (const f of espera.values()) f({ r: { errores: [], murio: true } }); espera.clear(); dispatchEvent(new CustomEvent('cs-avance', { detail: { listo: true } })); }
export const csEstado = () => abrir().then(() => ({ ok: true, version: 'web' }), e => ({ ok: false, motivo: e.message }));
export async function csPedir(x) {
  try { await abrir(); } catch (e) { return { errores: [], sinSDK: true, motivo: e.message }; }
  return new Promise(ok => {
    const id = ++n; let reloj; const fin = r => { clearTimeout(reloj); espera.delete(id); ok(r); };
    espera.set(id, d => { if (d.empezo) { reloj = setTimeout(() => { espera.delete(id); cerrar(); ok({ errores: [], tiempo: true }); abrir().catch(() => {}); }, 8000); return; } fin(d.r); if (d.r.murio && w) { cerrar(); abrir().catch(() => {}); } });
    w.postMessage({ ...x, id });
  });
}
