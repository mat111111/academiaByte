// Corre C# de verdad en el navegador: .NET en WebAssembly + Roslyn. Va en un worker para que un bucle infinito
// no congele la página: si no contesta, la página lo cierra y abre otro.
import { dotnet } from './dotnet.js'; import { VERSION, PESO } from './version.js';
const K = [], H0 = []; { let n = 2, i = 0; const f = x => (x - Math.floor(x)) * 4294967296 | 0; while (i < 64) { let p = 1; for (let d = 2; d * d <= n; d++) if (n % d === 0) { p = 0; break; } if (p) { if (i < 8) H0[i] = f(n ** .5); K[i++] = f(Math.cbrt(n)); } n++; } }
const W = new Int32Array(64);
function bloque(h, b, o) {   // una vuelta de SHA-256
  for (let i = 0; i < 16; i++) W[i] = b[o + i * 4] << 24 | b[o + i * 4 + 1] << 16 | b[o + i * 4 + 2] << 8 | b[o + i * 4 + 3];
  for (let i = 16; i < 64; i++) { const x = W[i - 15], y = W[i - 2]; W[i] = W[i - 16] + ((x >>> 7 | x << 25) ^ (x >>> 18 | x << 14) ^ x >>> 3) + W[i - 7] + ((y >>> 17 | y << 15) ^ (y >>> 19 | y << 13) ^ y >>> 10) | 0; }
  let [a, c, d, e, f, g, k, l] = h;
  for (let i = 0; i < 64; i++) { const t = l + ((f >>> 6 | f << 26) ^ (f >>> 11 | f << 21) ^ (f >>> 25 | f << 7)) + (f & g ^ ~f & k) + K[i] + W[i] | 0, u = ((a >>> 2 | a << 30) ^ (a >>> 13 | a << 19) ^ (a >>> 22 | a << 10)) + (a & c ^ a & d ^ c & d) | 0; l = k; k = g; g = f; f = e + t | 0; e = d; d = c; c = a; a = t + u | 0; }
  h[0] += a; h[1] += c; h[2] += d; h[3] += e; h[4] += f; h[5] += g; h[6] += k; h[7] += l;
}
function sha(d, h = Int32Array.from(H0), antes = 0) { const n = d.length, b = new Uint8Array((n + 72) >> 6 << 6); b.set(d); b[n] = 128; new DataView(b.buffer).setUint32(b.length - 4, (n + antes) * 8); for (let o = 0; o < b.length; o += 64) bloque(h, b, o); const r = new Uint8Array(32), v = new DataView(r.buffer); h.forEach((x, i) => v.setInt32(i * 4, x)); return r; }
globalThis.cursadaSha256 = d => sha(Uint8Array.from(d));
globalThis.cursadaAzar = n => crypto.getRandomValues(new Uint8Array(n));
globalThis.cursadaPbkdf2 = (clave, sal, vueltas, largo) => {
  clave = Uint8Array.from(clave); if (clave.length > 64) clave = sha(clave); const ini = x => { const p = new Uint8Array(64).fill(x); clave.forEach((c, i) => p[i] ^= c); const h = Int32Array.from(H0); bloque(h, p, 0); return h; }, A = ini(0x36), B = ini(0x5c), mac = d => sha(sha(d, A.slice(), 64), B.slice(), 64), r = [];
  for (let n = 1; r.length < largo; n++) { let u = mac(Uint8Array.from([...sal, n >>> 24, n >>> 16 & 255, n >>> 8 & 255, n & 255])); const t = u.slice(); for (let i = 1; i < vueltas; i++) { u = mac(u); for (let k = 0; k < 32; k++) t[k] ^= u[k]; } r.push(...t); }
  return Uint8Array.from(r.slice(0, largo));
};

const avisar = (parte, texto) => postMessage({ avance: parte, texto });
async function bajar() {   // el paquete se guarda en el navegador: la segunda vez abre sin internet
  const url = new URL('./motor.pak?v=' + VERSION, import.meta.url).href; let c = null, r = null; try { c = await caches.open('cursada-cs'); r = await c.match(url); } catch {}
  if (!r) {
    const q = await fetch(url); if (!q.ok) throw new Error('No se pudo bajar el compilador (' + q.status + ')'); const partes = [], l = q.body.getReader(); let n = 0;
    for (let x; !(x = await l.read()).done;) { partes.push(x.value); n += x.value.length; avisar(Math.min(n / PESO, 1), 'Bajando el compilador de C#'); }
    const b = new Blob(partes); r = new Response(b); try { for (const k of await c.keys()) await c.delete(k); await c.put(url, new Response(b)); } catch {}
  }
  return new Uint8Array(await new Response(r.body.pipeThrough(new DecompressionStream('gzip'))).arrayBuffer());
}
let M; const listo = (async () => {
  const p = await bajar(); avisar(1, 'Preparando el compilador de C#'); const n = new DataView(p.buffer).getUint32(0, true), ind = JSON.parse(new TextDecoder().decode(p.subarray(4, 4 + n))), leer = f => { const [o, l] = ind[f]; return p.subarray(4 + n + o, 4 + n + o + l); };
  const rt = await dotnet.withResourceLoader((tipo, nombre) => { const f = nombre in ind ? nombre : Object.keys(ind).find(k => k.endsWith('/' + nombre)); return f ? Promise.resolve(new Response(leer(f), { headers: { 'content-type': f.endsWith('.wasm') ? 'application/wasm' : 'application/octet-stream' } })) : undefined; }).withApplicationCulture('es').create();
  await rt.INTERNAL?.loadSatelliteAssemblies?.(['es']); M = (await rt.getAssemblyExports('MotorWeb')).MotorWeb; const t = f => new TextDecoder().decode(leer(f));
  for (const f of Object.keys(ind)) if (f.endsWith('.dll') && !f.includes('/') && !/^(MotorWeb|Microsoft\.|System\.Numerics\.Vectors|System\.Runtime\.Intrinsics)/.test(f)) M.Referencia(leer(f)); M.Preparar(t('Fuente.cs'), t('textos.txt'));
})();
listo.then(() => postMessage({ listo: true }), e => postMessage({ mal: String(e?.message || e) }));
onmessage = async ({ data: d }) => {
  try { await listo; postMessage({ id: d.id, empezo: true }); const r = JSON.parse(await M.Pedir(d.op, d.codigo, d.casos ? d.casos.join('\u0001') : null, d.extra || '')); postMessage({ id: d.id, r }); }
  catch (e) { postMessage({ id: d.id, r: { errores: [], murio: true, detalle: String(e?.message || e) } }); }
};
