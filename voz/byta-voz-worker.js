/* =====================================================================
   La voz real de Byta: "Daniela" (español de Argentina), hecha con Piper.
   Corre en este Web Worker (un hilo aparte) para que la página no se trabe.

   Cómo funciona, en dos pasos:
   1) piper_phonemize (eSpeak NG compilado a WebAssembly) pasa el texto a
      FONEMAS, los sonidos del idioma: "hola" → o l a, y cada uno es un número.
   2) onnxruntime-web ejecuta la red neuronal de la voz (un modelo VITS en
      formato ONNX): recibe esos números y devuelve el audio, muestra por muestra.

   El modelo (114 MB) se baja UNA vez de Hugging Face, en una versión fija,
   se comprueba su huella SHA-256 (si no coincide, no se usa) y queda guardado
   en el navegador (Cache API) para las próximas veces.
   Licencias: Piper y sus librerías MIT; la voz Daniela CC BY-SA 4.0
   (dataset OpenSLR 61, entrenada por larcanio). Ver DANIELA_MODEL_CARD.txt.
   ===================================================================== */
importScripts('ort.wasm.min.js', 'piper_phonemize.js');

const BASE = self.location.href.replace(/[^/]*$/, '');
const MODEL = {
  url: 'https://huggingface.co/rhasspy/piper-voices/resolve/58a8b9408e89ae616f72cdef2df05ebce43aa58d/es/es_AR/daniela/high/es_AR-daniela-high.onnx',
  sha256: '7ceb1fc0dab349418c5b54a639ae9ee595212d7c9ea422220d8419163d5cc985',
  size: 114199011
};
const CACHE = 'byta-voz-daniela-v1';
let session = null, cfg = null, phData = null, phWasm = null, loading = null;

const post = (m, tr) => self.postMessage(m, tr || []);
const hex = buf => Array.from(new Uint8Array(buf), b => b.toString(16).padStart(2, '0')).join('');

async function fetchModel(url, expectSha) {
  // 1) ¿ya está guardado?
  let cache = null;
  try { cache = await caches.open(CACHE); } catch (e) { }
  if (cache) {
    const hit = await cache.match(MODEL.url);
    if (hit) {
      const buf = await hit.arrayBuffer();
      if (hex(await crypto.subtle.digest('SHA-256', buf)) === expectSha) { post({ type: 'progress', phase: 'cache', loaded: 1, total: 1 }); return buf; }
      await cache.delete(MODEL.url);   // guardado roto: lo bajo de nuevo
    }
  }
  // 2) bajarlo mostrando el progreso
  const res = await fetch(url);
  if (!res.ok) throw new Error('No pude bajar la voz (HTTP ' + res.status + ')');
  const total = +res.headers.get('content-length') || MODEL.size;
  const reader = res.body.getReader(); const parts = []; let loaded = 0, last = 0;
  for (;;) {
    const { done, value } = await reader.read(); if (done) break;
    parts.push(value); loaded += value.length;
    if (loaded - last > 1500000) { last = loaded; post({ type: 'progress', phase: 'download', loaded, total }); }
  }
  const buf = new Uint8Array(loaded); let o = 0; for (const p of parts) { buf.set(p, o); o += p.length; }
  // 3) comprobar la huella: si alguien lo hubiera cambiado, no coincide
  post({ type: 'progress', phase: 'verify', loaded, total });
  const got = hex(await crypto.subtle.digest('SHA-256', buf.buffer));
  if (got !== expectSha) throw new Error('La voz descargada no coincide con la original (SHA-256 distinto): no la uso.');
  if (cache) { try { await cache.put(MODEL.url, new Response(buf.buffer.slice(0), { headers: { 'content-type': 'application/octet-stream' } })); } catch (e) { } }
  return buf.buffer;
}

async function init(opts) {
  if (session) return;
  if (loading) return loading;
  loading = (async () => {
    cfg = await (await fetch(BASE + 'daniela.json')).json();
    [phWasm, phData] = await Promise.all([
      fetch(BASE + 'piper_phonemize.wasm').then(r => r.arrayBuffer()),
      fetch(BASE + 'piper_phonemize.data').then(r => r.arrayBuffer())
    ]);
    const model = await fetchModel(opts.modelUrl || MODEL.url, MODEL.sha256);
    post({ type: 'progress', phase: 'start', loaded: 1, total: 1 });
    ort.env.wasm.numThreads = 1;              // GitHub Pages no permite hilos compartidos
    ort.env.wasm.wasmPaths = BASE;
    session = await ort.InferenceSession.create(model, { executionProviders: ['wasm'] });
  })();
  try { await loading; } catch (e) { loading = null; throw e; }
}

// texto → números de fonemas (eSpeak NG con la variante latinoamericana "es-419")
function phonemize(text) {
  return new Promise((resolve, reject) => {
    let out = null;
    createPiperPhonemize({
      print: d => { try { out = JSON.parse(d).phoneme_ids; } catch (e) { } },
      printErr: m => { },
      wasmBinary: phWasm,
      getPreloadedPackage: () => phData.slice(0),
      locateFile: u => BASE + u
    }).then(mod => {
      mod.callMain(['-l', cfg.espeak.voice, '--input', JSON.stringify([{ text }]), '--espeak_data', '/espeak-ng-data']);
      out ? resolve(out) : reject(new Error('No pude pasar el texto a fonemas'));
    }, reject);
  });
}

async function speak(text, lengthScale) {
  const ids = await phonemize(text);
  const inf = cfg.inference;
  const feeds = {
    input: new ort.Tensor('int64', BigInt64Array.from(ids, BigInt), [1, ids.length]),
    input_lengths: new ort.Tensor('int64', BigInt64Array.from([BigInt(ids.length)]), [1]),
    scales: new ort.Tensor('float32', Float32Array.from([inf.noise_scale, lengthScale || inf.length_scale, inf.noise_w]), [3])
  };
  const r = await session.run(feeds);
  return new Float32Array(r.output.data);
}

self.onmessage = async e => {
  const m = e.data || {};
  try {
    if (m.type === 'init') { await init(m); post({ type: 'ready', sampleRate: cfg.audio.sample_rate }); }
    else if (m.type === 'speak') {
      await init(m);
      const t0 = Date.now(); const pcm = await speak(m.text, m.lengthScale);
      post({ type: 'audio', id: m.id, pcm, sampleRate: cfg.audio.sample_rate, ms: Date.now() - t0 }, [pcm.buffer]);
    }
  } catch (err) { post({ type: 'error', id: m.id, message: String(err && err.message || err) }); }
};
