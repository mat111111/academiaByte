// MAIN: carga, bucle principal, cámaras, controles y menú.
// Mapa del código:
//   render.js    cielo, sol, sombras, luz calculada y el "ojo" (exposición, enfoque y estela)
//   mats.js      materiales. formas.js y piel.js: herramientas para modelar con código
//   world.js     la cuadra. casas.js y casas2.js: medidas de cada casa. barrio.js: la vuelta, las plazas y la avenida
//   interior.js  la casa por dentro. chino.js: el supermercado
//   fisica.js    fuerzas de los vehículos. suv.js, sedan.js y pickup.js: carrocerías. cabina.js y car.js: el resto. moto.js: la moto
//   detalles.js  lo que hace que la calle parezca usada: mugre, hojas, basura, papeles, palomas y aires acondicionados
//   choques.js   golpes entre cosas. dano.js: la chapa que se abolla. efectos.js: chispas, humo, restos y árboles que se quiebran
//   tuning.js    opciones de taller. tokio.js y galpon.js: el auto escondido
//   vecino.js    el señor de la casa blanca y su pelota
//   rejas.js     rejas que se tuercen y se caen a golpes
//   pieza.js     la ventana de la persiana: habitación, nene y computadora
//   perro.js     el caniche
//   historia.js  la rubia, el beso, el compromiso, Benjamín y Sofi. beso.js: la coreografía. cara.js: los gestos
//   familia.js   la vida en casa: el sillón, la tele y la hora de dormir
//   incendio.js  el motor que recalienta de tanto tirar cortes
//   piloto.js    el cuerpo del conductor. people.js: vecinas. plants.js: árboles y pasto. sound.js: sonido
import * as T from 'three';
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js';
import {MeshoptDecoder} from 'three/addons/libs/meshopt_decoder.module.js';
import {Stage, U, HOURS, loadGI, giLista, useGI} from './render.js';
import {loadTextures, makeMaterials, MAT} from './mats.js';
import {buildWorld, col, lamps, Z2, Z3, groundY} from './world.js';
import {buildPlants, grassMeshes, detalle, detalleTotal} from './plants.js';
import {Car, PAINTS, FICHAS} from './car.js';
import {detalles} from './detalles.js';
import {parkCars, parked, spec} from './autos.js';
import {Estacionado, Vuelo, abollar, VIDRIO, PLAST} from './choques.js';
import {chocar} from './fisica.js';
import {Dano} from './dano.js';
import {Efectos} from './efectos.js';
import {OPC, DE_FABRICA} from './tuning.js';
import {galpon, LUGAR} from './galpon.js';
import {Moto} from './moto.js';
import {cargarPiloto} from './piloto.js';
import {Sound} from './sound.js';
import {loadPeople} from './people.js';
import {Vecino, enSuFrente} from './vecino.js';
import {Rejas, GOLPES} from './rejas.js';
import {Pieza, Nene} from './pieza.js';
import {Perro} from './perro.js';
import {Historia, Hijo, Hija} from './historia.js';
import {Actor} from './beso.js';
import {Familia, clipsSentada} from './familia.js';
import {Incendio} from './incendio.js';

const $ = i => document.getElementById(i),
  store = {
    get(k, d) {
      try {
        return localStorage.getItem('cuadra_' + k) ?? d;
      } catch {
        return d;
      }
    },
    set(k, v) {
      try {
        localStorage.setItem('cuadra_' + k, v);
      } catch {}
    },
  };
const Q = {
  baja: {pr: 0.66, msaa: 0, ao: false, ojo: false, refl: 0, esp: 4, grass: 0.22, leaf: 0.7, tile: 26, fino: 45},
  media: {pr: 0.85, msaa: 0, ao: true, ojo: true, refl: 3, esp: 2, grass: 0.6, leaf: 0.9, tile: 42, fino: 80},
  alta: {pr: 1, msaa: 2, ao: true, ojo: true, refl: 1, esp: 1, grass: 1, leaf: 1, tile: 62, fino: 120},
};
const FAIL =
  'No se pudo abrir la escena 3D en este navegador. Probá con Chrome, Edge o Safari actualizados y con la aceleración por hardware activada.';
const touch = matchMedia('(pointer:coarse)').matches;
let S;
try {
  S = new Stage($('c'), touch);
} catch (e) {
  console.error(e);
  $('lt').textContent = FAIL;
}
const snd = new Sound(),
  sm = T.MathUtils.smoothstep,
  lim = (x, a, b) => Math.min(b, Math.max(a, x));
let moto,
  car, // el vehículo de cuatro ruedas en uso, o el último que usaste
  flota = [], // los tres: camioneta, sedán y pickup
  calle,
  parados = [], // los autos estacionados, hasta que alguien se sube
  efe,
  escondite,
  vuelo = null, // el piloto en el aire después de un choque en moto
  sombraPend = false,
  petardos = [],
  piloto,
  world,
  plants,
  people = [],
  vecino,
  rejas,
  pieza,
  perro,
  historia,
  familia,
  incendio,
  quality = 'media',
  auto = true,
  mode = 'intro',
  hour = 'dia',
  lightsManual = null,
  t0 = 0,
  fade = 0,
  dynPr = 1;
// qué estás usando (a pie, camioneta o moto) y con qué vista. La vista 0 siempre es primera persona
let ctl = 'pie';
const vista = {pie: 0, auto: 0, moto: 0, vuelo: 0},
  VISTAS = {
    pie: [['ojo', 'Tus ojos']],
    auto: [
      ['ojo', 'Conductor'],
      ['atras', 'De atrás'],
      ['capo', 'Capó'],
      ['libre', 'Libre'],
    ],
    vuelo: [['atras', 'De atrás']],
    moto: [
      ['ojo', 'Piloto'],
      ['atras', 'De atrás'],
      ['libre', 'Libre'],
    ],
  };
const cam = () => VISTAS[ctl][vista[ctl]][0],
  veh = () => (ctl === 'auto' ? car : ctl === 'moto' ? moto : null),
  jugando = () => mode === 'drive',
  fp = () => jugando() && cam() === 'ojo',
  enPie = () => jugando() && ctl === 'pie';
const CASA = {
  suv: [-2.5, -5.3, 0],
  sedan: [-2.55, 7.0, 0],
  pickup: [2.5, 4.2, Math.PI],
  tokio: [LUGAR.x, LUGAR.z, LUGAR.yaw],
  moto: [-9.35, 1.62, Math.PI / 2 + 0.05],
  pie: [-0.6, 1.3, -1.66],
}; // dónde queda cada cosa frente a la casa
document.body.classList.toggle('touch', touch);
window.__g = {
  S,
  U,
  T,
  lamps,
  get world() {
    return world;
  },
  get moto() {
    return moto;
  },
  get snd() {
    return snd;
  },
  get piloto() {
    return piloto;
  },
  localEnv: () => localEnv(),
  get people() {
    return people;
  },
  get car() {
    return car;
  },
  get flota() {
    return flota;
  },
  get calle() {
    return calle;
  },
  elegir: k => elegir(k),
  get parados() {
    return parados;
  },
  get vecino() {
    return vecino;
  },
  get mas() {
    return {rejas, pieza, perro, historia, familia, incendio, accion, fijar};
  },
  get efe() {
    return efe;
  },
  get vuelo() {
    return vuelo;
  },
  adoptar: e => adoptar(e),
  subir: e => ir('auto', e.adoptado ?? (e.f && e.g && e.dano && !e.cab ? adoptar(e) : e)),
  col,
  setHour: h => setHour(h),
};

function gpuGuess() {
  try {
    const g = S.r.getContext(),
      e = g.getExtension('WEBGL_debug_renderer_info'),
      n = e ? g.getParameter(e.UNMASKED_RENDERER_WEBGL) : '';
    if (touch) return /Apple/.test(n) ? 'media' : 'baja';
    if (/SwiftShader|Basic Render|llvmpipe/i.test(n)) return 'baja';
    if (/RTX|GTX 1[06]|RX [5-9]\d\d\d|Apple M|Apple A1[7-9]|Arc/i.test(n)) return 'alta';
    return 'media';
  } catch {
    return 'media';
  }
}
function setQuality(k) {
  quality = k;
  const q = Q[k];
  Object.assign(S.q, {ao: q.ao, bloom: true, ojo: q.ojo, msaa: q.msaa, pr: q.pr * dynPr});
  S.size(innerWidth, innerHeight);
  for (const m of grassMeshes) m.userData.n ??= m.count;
  syncUI();
}
// cielo y luz calculada cambian en el mismo cuadro: primero se baja la grilla de esa hora, recién después se cambia todo
function setHour(h) {
  hour = h;
  syncUI();
  const g = giLista(h);
  if (g) ponerHora(h, g);
  else
    loadGI(h)
      .catch(() => null)
      .then(g => {
        if (hour === h) ponerHora(h, g);
      });
}
function ponerHora(h, g) {
  S.setHour(h);
  useGI(g);
  S.cut();
  locDirty = true;
  const n = U.uNight.value > 0.5;
  for (const l of lampL) l.visible = n;
  MAT.lamp.emissiveIntensity = n ? 14 : 0;
  MAT.curtain.emissiveIntensity = n ? 0.55 : 0;
  world.casa.luces(h);
  familia?.hora(h);
  const lu = lightsManual ?? h !== 'dia';
  luces(lu);
  snd.night = n;
  bakeShadows();
  probeAll = true;
  warm = 60;
  fr = acc = 0;
  syncUI();
}
// a cada auto estacionado y a cada ventana le toca el reflejo tomado en su tramo de calle
let locDirty = true;
const glassOf = new Map();
function localEnv() {
  locDirty = false;
  S.locals(
    [
      [0, -56],
      [0, -34],
      [0, -12],
      [0, 8],
      [0, 28],
      [0, 50],
      [0, 76],
      [0, 100],
      [0, 126],
      [-0.5, 155],
      [58.6, -30],
      [58.6, 40],
      [58.6, 110],
      [53, 188],
    ],
    ocultos(),
  );
  for (const p of parados) for (const m of p.mats) m.envMap = S.near(p.p.x, p.p.z);
  S.scene.traverse(o => {
    if (!o.isMesh) return;
    if (o.material === MAT.glass) {
      const g = o.material.clone();
      g.onBeforeCompile = MAT.glass.onBeforeCompile;
      g.customProgramCacheKey = MAT.glass.customProgramCacheKey;
      o.geometry.computeBoundingSphere();
      glassOf.set(o, o.geometry.boundingSphere.center.clone().applyMatrix4(o.matrixWorld));
      o.material = g;
    }
  });
  for (const [o, c] of glassOf) o.material.envMap = S.near(c.x, c.z);
  for (const v of [...flota, moto]) if (v !== activo()) v.setEnv(S.near(v.p.x, v.p.z));
}
const ocultos = () => [
    ...flota.map(c => c.g),
    moto.g,
    piloto.w,
    piloto.casco,
    ...people.map(p => p.w),
    ...grassMeshes,
    efe.hu.m,
    efe.ch.m,
    efe.ll.m,
    efe.pe.m,
    efe.fu.m,
  ],
  activo = () => (jugando() ? veh() : car);
let probeAll = true;
const lampL = [];

// La sombra de todo el barrio se dibuja una única vez por "hora"; después solo se actualizan las de lo que se mueve.
const usando = () => !jugando() || ctl === 'auto',
  luces = lu => {
    for (const c of flota) if (c !== car) c.lights(false);
    car.lights(lu && usando());
    car.lightsOn = lu;
    moto.lights(lu);
  };
// cambia cuál de los tres es "el auto"
function elegir(k) {
  const c = typeof k === 'string' ? flota.find(f => f.tipo === k) : k;
  if (c === car) return;
  car.v = 0;
  car.f.gas = 0;
  car = c;
  car.tomarFaros();
  car.f.suelto = false;
  snd.usar(car.ficha.son, jugando());
  segTun();
  if (S.dyn[0]) {
    S.dyn[0].o = car.g;
    S.dyn[0].p = undefined;
    S.dyn[0].h.z = car.ficha.largo + 0.3;
  }
  if (car.tipo in CASA) store.set('auto', car.tipo);
}
function bakeShadows() {
  const st = [],
    mv = [],
    din = [S.sunCar, S.sunMoto, ...S.sunP];
  S.scene.traverse(o => {
    if (!o.isMesh) return;
    if (o.userData.st) {
      o.userData.cs ??= o.castShadow;
      st.push(o);
    } else if (o.castShadow) mv.push(o);
  });
  const oc = [world.chino.grupo, world.casa.grupo, ...world.chunks],
    vi = oc.map(o => o.visible);
  oc.forEach(o => (o.visible = true));
  st.forEach(o => {
    o.castShadow = o.userData.cs;
    if (o.userData.tapa) o.visible = true;
  });
  // los vehículos estacionados entran en esta sombra fija; el que está en marcha tiene la suya
  const quietos = new Set();
  for (const c of flota) if (!(c === car && usando()) && !c.piloteado) c.g.traverse(o => quietos.add(o));
  for (const p of parados) if (p.libre && !p.adoptado) p.g.traverse(o => quietos.add(o));
  mv.forEach(o => (o.castShadow = quietos.has(o)));
  world.tileGroups.forEach(o => (o.visible = true));
  detalleTotal();
  S.sun.shadow.needsUpdate = true;
  din.forEach(l => (l.shadow.autoUpdate = false));
  S.followCar(car.p);
  S.r.setRenderTarget(S.rt);
  S.r.render(S.scene, S.cam);
  st.forEach(o => {
    o.castShadow = false;
    if (o.userData.tapa) o.visible = false;
  });
  mv.forEach(o => (o.castShadow = true));
  oc.forEach((o, i) => (o.visible = vi[i]));
  din.forEach(l => (l.shadow.autoUpdate = true));
}

// ---------- carga ----------
let done = 0;
const total = 50,
  tick = () => {
    done++;
    $('lb').style.width = Math.min(100, (done / total) * 100) + '%';
  };
async function boot() {
  try {
    const L = new GLTFLoader().setMeshoptDecoder(MeshoptDecoder);
    const model = async n => {
      const t = atob((await import('../a/' + n + '.js')).default),
        b = new Uint8Array(t.length);
      for (let i = 0; i < t.length; i++) b[i] = t.charCodeAt(i);
      const g = await L.parseAsync(b.buffer, '');
      tick();
      return g;
    };
    const [, suv, trees] = await Promise.all([
      loadTextures('a/', tick),
      model('suv'),
      model('trees'),
      document.fonts?.load('700 60px "Barlow Condensed"').catch(() => 0),
    ]);
    const pause = () => new Promise(r => setTimeout(r, 16)),
      diga = async t => {
        $('lt').textContent = t;
        await pause();
      };
    await diga('Levantando las casas…');
    makeMaterials();
    world = buildWorld(S.scene);
    tick();
    await diga('Plantando los árboles…');
    plants = buildPlants(S.scene, trees, {grass: touch ? 20 : 46, leaf: 1});
    tick();
    await diga('Estacionando los autos…');
    parkCars(S.scene);
    for (const k of Object.keys(FICHAS)) {
      if (!(k in CASA)) continue;
      const c = new Car(suv, S.scene, k, flota[0]);
      flota.push(c);
      const p = store.get('color_' + k, k === 'suv' ? store.get('color', '') : '');
      if (p in PAINTS) c.paint(p);
      c.casa = CASA[k];
      try {
        const t = JSON.parse(store.get('tun_' + k, 'null'));
        if (t) c.tun.poner(t);
      } catch {}
      c.f.poner(...CASA[k]);
      c.sinc(0);
      await pause();
    }
    car = flota[0];
    escondite = galpon(S.scene);
    const DE = {hatch: FICHAS.hatch, sedan: FICHAS.sedan2};
    parados = parked.map(
      p =>
        new Estacionado({
          ...p,
          dim: DE[p.tipo].mod.DIM,
          fisica: DE[p.tipo].fisica,
          ficha2: p.tipo === 'hatch' ? 'hatch' : 'sedan2',
        }),
    );
    efe = new Efectos(S.scene, null, () => (sombraPend = true));
    for (const c of flota) preparaChoque(c);
    car.cab.casas(world.plano || []);
    tick();
    await diga('Ensuciando un poco la calle…');
    calle = detalles(S.scene);
    moto = new Moto(S.scene);
    col.b.push(...flota.map(c => c.box), moto.box);
    moto.box.due = moto;
    moto.f.empujar = (vx, vz) => !moto.montada && moto.caer(vx, vz, Math.min(4.2, 0.6 + Math.hypot(vx, vz) * 0.3));
    tick();
    await diga('Llegan los vecinos…');
    let sentadas;
    [people, piloto, sentadas] = await Promise.all([
      loadPeople(L, S.scene, tick, [
        ['p5', {hombre: 1}, Vecino],
        ['p7', {hombre: 1}, Hijo],
        ['p8', {hombre: 1}, Hija],
        ['p6', {hombre: 1, h: 1.27}, Nene],
      ]),
      cargarPiloto(L, S.scene, tick),
      clipsSentada().finally(tick),
    ]);
    piloto.act = new Actor(piloto.w, piloto.g, piloto.B, piloto.cara);
    const nene = people.pop();
    vecino = people[3];
    rejas = new Rejas(S.scene, world.rejas);
    pieza = new Pieza(S.scene, nene);
    perro = new Perro(S.scene);
    col.c.push(perro.c);
    familia = new Familia(S.scene, world.casa, sentadas, people[5], {
      pie,
      say,
      snd,
      fijar,
      cartel: q => historia.cartel(q),
      amanecer() {
        setHour('dia');
        store.set('hora', 'dia');
      },
      // el casamiento queda guardado: la próxima vez que abras la página ya vive con vos
      guardar(q) {
        store.set('casado', q ? people.indexOf(q) : '');
        $('sSolt').hidden = !q;
      },
    });
    historia = new Historia(S.scene, people.slice(0, 3), people[4], people[5], familia, {
      pie,
      say,
      snd,
      corte: () => S.cut(),
      cine: on => ($('hud').style.visibility = on ? 'hidden' : ''),
      // cámara de cine: desenfoca el fondo, afloja la oclusión (tan de cerca manchaba las caras) y prende la luz de relleno
      lente(abre, foco) {
        S.lente = {abre, foco, ao: foco ? 0.4 : 1};
        U.uRell.value = foco ? S.hour.ref : 0;
      },
      sacudir: k => (shake = Math.max(shake, k)),
      aCasa,
      flota,
      parados,
      vecino,
      adoptar,
      auto: () => car,
      // saca lo que haya quedado frente a la casa blanca y en el camino
      despejar() {
        vecino.reiniciar();
        for (const c of flota)
          if (c.p.x > -1 && c.p.x < 9 && c.p.z < 0 && c.p.z > -46) {
            c.f.poner(...c.casa);
            c.sinc(0);
          }
        for (const c of [...flota, moto]) c.manejado = 0;
        if (moto.p.x > -1 && moto.p.x < 9 && moto.p.z < 0 && moto.p.z > -46) moto.estacionar(...CASA.moto);
        sombraPend = true;
        S.cut();
      },
      listo: () => (sombraPend = true),
    });
    incendio = new Incendio(efe, snd, {
      say,
      noticia: () => (familia.tele.fuego = true),
      protesta(c) {
        if (Math.hypot(c.p.x - 7, c.p.z + 35) > 60) return;
        ALVEC.decir('¡Cortala con los cortes, che! ¡Hay gente durmiendo la siesta!', vecino.w.position);
      },
      saltar() {
        car.v = 0;
        usar();
        say('¡Saltaste justo a tiempo! Alejate, que explota.', 3200);
      },
      onda,
    });
    const caja = (o, h, y) => ({o, h: new T.Vector3(...h), c: new T.Matrix4().makeTranslation(0, -y, 0)});
    S.dyn = [
      caja(car.g, [1.25, 0.97, 2.75], 0.97),
      caja(moto.incl, [0.6, 0.95, 1.3], 0.9),
      ...people.map(p => caja(p.w, [0.6, 0.93, 0.6], 0.96)),
    ];
    for (let i = 0; i < 4; i++) {
      const l = new T.SpotLight(0xffcf94, 105, 30, 1.2, 0.8, 1.7);
      l.visible = false;
      S.scene.add(l, l.target);
      lampL.push(l);
    }
    S.initProbe(ocultos());
    const sq = store.get('q', 'auto');
    auto = !(sq in Q);
    setQuality(auto ? new URLSearchParams(location.search).get('q') || gpuGuess() : sq);
    await diga('Encendiendo el sol…');
    const sh = store.get('hora', 'dia'),
      h0 = sh in HOURS ? sh : 'dia';
    await loadGI(h0).catch(() => 0);
    tick();
    Object.assign(pie, {x: CASA.pie[0], z: CASA.pie[1], yaw: CASA.pie[2]});
    setHour(h0);
    await S.r.compileAsync?.(S.scene, S.cam).catch(() => 0);
    tick();
    Object.assign(window, {__pie: pie, __ir: ir, __modo: () => ({mode, ctl, vista: cam()})});
    const ca = store.get('casado', '');
    if (/^[012]$/.test(ca)) familia.casar(people[+ca]);
    elegir(store.get('auto', 'suv') in CASA && store.get('auto') !== 'tokio' ? store.get('auto', 'suv') : 'suv');
    segTun();
    startCine(true);
    bakeShadows();
    $('load').hidden = true;
    $('go').hidden = false;
    requestAnimationFrame(loop);
    window.__ready = 1;
  } catch (e) {
    console.error(e);
    $('lt').textContent = FAIL;
  }
}

// ---------- entrada ----------
const key = {},
  inp = {gas: 0, brake: 0, steer: 0, hand: false},
  tch = {};
const act = {
  KeyC: () => (pie.fijo && familia.modo === 'tele' ? familia.tele.cambiar() : nextCam()),
  KeyT: () => nextHour(),
  KeyL: () => toggleLights(),
  KeyR: () => alInicio(),
  KeyV: () => (mode === 'cine' ? setMode('drive') : startCine()),
  KeyE: () => usar(),
  KeyM: () => mouseLibre(),
  KeyF: () => repararTodo(true),
};
addEventListener('keydown', e => {
  if (e.repeat && act[e.code]) return;
  if (mode === 'intro') return;
  if (/Arrow|Space/.test(e.code) && e.target.tagName !== 'BUTTON') e.preventDefault();
  key[e.code] = 1;
  act[e.code]?.();
  if (e.code === 'KeyH' && ctl !== 'pie') snd.horn(true, ctl === 'moto');
  if (/Key[WASD]|Arrow/.test(e.code) && mode === 'cine') setMode('drive');
});
addEventListener('keyup', e => {
  key[e.code] = 0;
  if (e.code === 'KeyH') snd.horn(false);
});
addEventListener('blur', () => {
  for (const k in key) key[k] = 0;
  snd.horn(false);
});
for (const [i, k] of [
  ['tL', 'l'],
  ['tR', 'r'],
  ['tG', 'g'],
  ['tB', 'b'],
]) {
  const b = $(i),
    set = v => e => {
      e.preventDefault();
      tch[k] = v;
      b.classList.toggle('on', !!v);
    };
  b.addEventListener('pointerdown', e => {
    b.setPointerCapture(e.pointerId);
    set(1)(e);
    if (mode === 'cine') setMode('drive');
  });
  b.addEventListener('pointerup', set(0));
  b.addEventListener('pointercancel', set(0));
  b.addEventListener('contextmenu', e => e.preventDefault());
}
// mirar: arrastrando, o con el mouse suelto (tecla M) como en un juego en primera persona
let drag = null,
  moved = 0,
  orb = {a: 0, b: 0, t: 9};
const cv = $('c');
const mirar = (dx, dy) => {
  const k = ((S.cam.fov / innerHeight) * Math.PI) / 180;
  if (enPie()) {
    pie.my += dx * k;
    pie.mp = lim(pie.mp + dy * k, -1.35, 1.35);
    return;
  }
  orb.a -= dx * (fp() ? -k : 0.0055);
  orb.b = lim(orb.b + dy * (fp() ? -k : 0.004), -0.8, 0.9);
  if (fp()) orb.a = lim(orb.a, -2.5, 2.5);
  orb.t = 0;
};
cv.addEventListener('pointerdown', e => {
  drag = [e.clientX, e.clientY];
  moved = 0;
  try {
    cv.setPointerCapture(e.pointerId);
  } catch {}
  $('menu').hidden = true;
  $('hMenu').setAttribute('aria-expanded', 'false');
});
cv.addEventListener('pointermove', e => {
  if (document.pointerLockElement === cv) {
    mirar(-e.movementX, -e.movementY);
    return;
  }
  if (!drag) return;
  moved += Math.abs(e.clientX - drag[0]) + Math.abs(e.clientY - drag[1]);
  mirar(e.clientX - drag[0], e.clientY - drag[1]);
  drag = [e.clientX, e.clientY];
});
for (const n of ['pointerup', 'pointercancel'])
  cv.addEventListener(n, e => {
    if (n === 'pointerup' && drag && moved < 8 && enPie() && document.pointerLockElement !== cv) {
      const r = new T.Vector3((e.clientX / innerWidth) * 2 - 1, 1 - (e.clientY / innerHeight) * 2, 0.5)
        .unproject(S.cam)
        .sub(S.cam.position)
        .normalize();
      let d = r.y < -0.02 ? Math.min(14, -1.66 / r.y) : 10;
      const h = Math.hypot(r.x, r.z);
      d *= h;
      pie.to = {x: pie.x + (r.x / h) * d, z: pie.z + (r.z / h) * d, t: 0};
    }
    drag = null;
  });
cv.addEventListener(
  'wheel',
  e => {
    if (!fp()) return;
    e.preventDefault();
    pie.f = lim(pie.f * (1 + Math.sign(e.deltaY) * 0.08), 26, 78);
  },
  {passive: false},
);
function mouseLibre() {
  if (document.pointerLockElement === cv) {
    document.exitPointerLock();
    return;
  }
  try {
    cv.requestPointerLock?.()?.catch?.(() => say('Este navegador no deja soltar el mouse acá. Arrastrá para mirar.'));
  } catch {
    say('Arrastrá para mirar.');
  }
}

// ---------- a pie ----------
// Tus ojos van a 1,66 m. El cuerpo tiene peso: arranca y frena de a poco, cada paso sube y baja 2 cm, y la vista compensa ese vaivén
// mirando siempre al mismo punto lejano (es lo que hace el cerebro; sin eso marea).
const pie = {x: 0, z: 0, yaw: 0, pit: 0, my: 0, mp: 0, vx: 0, vz: 0, y: 0.2, fase: 0, f: 58, to: null, v: 0, res: 0};
const pisoDe = (x, z) => {
  const a = world.casa.ambiente(pie);
  if (a) return /living|pieza|matri/.test(a) ? 'madera' : 'ceramica';
  if (world.chino.adentro(pie)) return 'ceramica';
  const g = groundY(x, z);
  if (g < 0.05) return 'asfalto';
  const ax = Math.abs(x);
  if (z < 150 && ax < 30) return ax > 3.75 && ax < 5.9 ? 'pasto' : 'cemento';
  return 'pasto';
};
function chocaPie(r = 0.28) {
  for (let n = 0; n < 2; n++) {
    for (const o of col.c) {
      const a = pie.x - o.x,
        b = pie.z - o.z,
        d = Math.hypot(a, b),
        q = o.r + r;
      if (d < q && d > 1e-4) {
        pie.x += (a / d) * (q - d);
        pie.z += (b / d) * (q - d);
      }
    }
    for (const b of col.b) {
      const nx = lim(pie.x, b.x0, b.x1),
        nz = lim(pie.z, b.z0, b.z1),
        a = pie.x - nx,
        e = pie.z - nz,
        d = Math.hypot(a, e);
      if (d < r) {
        if (d > 1e-4) {
          pie.x += (a / d) * (r - d);
          pie.z += (e / d) * (r - d);
        } else {
          const L = [pie.x - b.x0, b.x1 - pie.x, pie.z - b.z0, b.z1 - pie.z],
            i = L.indexOf(Math.min(...L));
          if (i < 2) pie.x += i ? L[1] + r : -L[0] - r;
          else pie.z += i === 3 ? L[3] + r : -L[2] - r;
        }
      }
    }
  }
}
function andar(dt) {
  const k = key,
    go = (k.KeyW || k.ArrowUp || tch.g ? 1 : 0) - (k.KeyS || k.ArrowDown || tch.b ? 1 : 0),
    la = (k.KeyA ? 1 : 0) - (k.KeyD ? 1 : 0),
    gi = (k.ArrowLeft || tch.l ? 1 : 0) - (k.ArrowRight || tch.r ? 1 : 0),
    corre = k.ShiftLeft || k.ShiftRight;
  pie.my += gi * dt * 1.9;
  const e = 1 - Math.exp(-dt * 24);
  pie.yaw += (pie.my - pie.yaw) * e;
  pie.pit += (pie.mp - pie.pit) * e;
  if (pie.fijo) {
    // sentado o acostado: solo movés la cabeza; si querés caminar, te parás
    pie.v = 0;
    pie.y = 0.215;
    if ((go || la) && !familia.sue) fijar(null);
    return;
  }
  const s = Math.sin(pie.yaw),
    c = Math.cos(pie.yaw);
  let tx = 0,
    tz = 0;
  if (go || la) {
    pie.to = null;
    const l = Math.hypot(go, la),
      v = (corre ? 4.8 : 2.0) * (go < 0 ? 0.7 : 1);
    tx = ((s * go + c * la) / l) * v;
    tz = ((c * go - s * la) / l) * v;
  } else if (pie.to) {
    const dx = pie.to.x - pie.x,
      dz = pie.to.z - pie.z,
      l = Math.hypot(dx, dz);
    pie.to.t += dt;
    if (l < 0.12 || pie.to.t > 8) pie.to = null;
    else {
      const v = Math.min(3.1, l * 2.2);
      tx = (dx / l) * v;
      tz = (dz / l) * v;
    }
  }
  const ac = 1 - Math.exp(-dt * (tx || tz ? 6.5 : 9));
  pie.vx += (tx - pie.vx) * ac;
  pie.vz += (tz - pie.vz) * ac;
  const x0 = pie.x,
    z0 = pie.z,
    n = Math.max(1, Math.ceil((Math.hypot(pie.vx, pie.vz) * dt) / 0.12));
  for (let i = 0; i < n; i++) {
    pie.x += (pie.vx * dt) / n;
    pie.z += (pie.vz * dt) / n;
    chocaPie();
  }
  pie.x = lim(pie.x, -61, 72);
  pie.z = lim(pie.z, Z2 - 6, Z3);
  const vr = Math.hypot(pie.x - x0, pie.z - z0) / dt;
  pie.v += (Math.min(vr, 6) - pie.v) * Math.min(1, dt * 10);
  if (pie.to && vr < 0.15 && pie.to.t > 0.7) pie.to = null;
  const suelo = Math.max(
    groundY(pie.x, pie.z),
    world.casa.ambiente(pie) ? 0.215 : 0,
    world.chino.adentro(pie) ? 0.21 : 0,
  );
  pie.y += (suelo - pie.y) * (1 - Math.exp(-dt * 11));
  // zancada: a más velocidad, pasos más largos y más seguidos
  const largo = 0.62 + 0.17 * Math.min(pie.v, 5),
    f0 = Math.floor(pie.fase);
  pie.fase += (pie.v * dt) / largo;
  if (Math.floor(pie.fase) !== f0 && pie.v > 0.35) snd.paso(pisoDe(pie.x, pie.z), corre ? 1.5 : 1);
}
// te deja quieto en un lugar (sillón, cama) o te para al lado. o: {x, z, y: altura de los ojos desde el piso, yaw, pit, up, sale}
function fijar(o, sale = pie.fijo?.sale) {
  const antes = pie.fijo;
  pie.fijo = o;
  // sentado frente a la tele se mira más de cerca; al pararte, la vista vuelve a como la tenías
  if (o?.f) [pie.f0, pie.f] = [pie.f, o.f];
  else if (antes?.f) pie.f = pie.f0;
  const q = o
    ? {x: o.x, z: o.z, my: o.yaw, yaw: o.yaw, mp: o.pit, pit: o.pit}
    : antes && sale
      ? {x: sale[0], z: sale[1], my: sale[2], yaw: sale[2], mp: -0.04, pit: -0.04}
      : {};
  Object.assign(pie, q, {vx: 0, vz: 0, v: 0, to: null});
  snap = true;
  S.cut();
}
// el final de la historia: te despertás a la realidad en el living, con la familia (o en la pieza, si es de noche)
function aCasa() {
  const n = hour === 'noche';
  Object.assign(pie, n ? {x: -20.1, z: 6.95, yaw: 0.12, my: 0.12} : {x: -15.6, z: 4.15, yaw: 0.93, my: 0.93}, {
    pit: n ? -0.32 : -0.12,
    mp: n ? -0.32 : -0.12,
    vx: 0,
    vz: 0,
    v: 0,
    y: 0.215,
    to: null,
    fijo: null,
  });
  if (ctl !== 'pie') ir('pie');
  snap = true;
  S.cut();
}
function ojosPie(dt) {
  const c = S.cam,
    alto = pie.fijo?.y ?? 1.66,
    t = U.uTime.value,
    w = Math.min(1, pie.v / 1.8),
    fa = pie.fase * Math.PI,
    amp = w * (1 + (0.5 * Math.max(0, pie.v - 2)) / 3);
  const by = Math.cos(fa * 2) * 0.019 * amp + Math.sin(t * 1.45) * 0.0045,
    bx = Math.sin(fa) * 0.013 * amp + Math.sin(t * 0.53) * 0.0032,
    s = Math.sin(pie.yaw),
    co = Math.cos(pie.yaw),
    cp = Math.cos(pie.pit),
    sp = Math.sin(pie.pit);
  c.up.copy(pie.fijo?.up ?? UP);
  c.position.set(pie.x + co * bx, pie.y + alto + by, pie.z - s * bx);
  const D = lim(S.r ? 7 : 7, 3, 9);
  c.lookAt(pie.x + s * cp * D, pie.y + alto + sp * D + Math.sin(t * 1.45 + 0.6) * 0.01, pie.z + co * cp * D);
  c.rotateZ(Math.sin(fa) * 0.0035 * amp);
  fov(pie.f, dt);
  near(0.07);
  snap = false;
}

// ---------- cámaras de los vehículos ----------
const cp = new T.Vector3(),
  ct = new T.Vector3(),
  v1 = new T.Vector3(),
  v2 = new T.Vector3(),
  UP = new T.Vector3(0, 1, 0);
let camYaw = Math.PI,
  snap = true,
  shake = 0;
const cab = {x: 0, y: 0, z: 0, vx: 0, vy: 0, vz: 0};
function blocked(p) {
  for (const b of col.b)
    if (
      b !== car.box &&
      b !== moto.box &&
      p.x > b.x0 - 0.25 &&
      p.x < b.x1 + 0.25 &&
      p.z > b.z0 - 0.25 &&
      p.z < b.z1 + 0.25
    )
      return true;
  return false;
}
function camera(dt) {
  const c = S.cam;
  orb.t += dt;
  if (mode === 'cine' || mode === 'intro') return cine(dt);
  if (ctl === 'pie') return historia.camara(c, dt) || ojosPie(dt);
  if (ctl === 'vuelo') return camVuelo(dt);
  const v = veh(),
    f = v.fwd(),
    k_ = cam(),
    V = Math.abs(v.v);
  if (!drag && document.pointerLockElement !== cv && orb.t > 1.6 && k_ !== 'libre' && V > 1) {
    orb.a *= 1 - Math.min(1, dt * 2.5);
    orb.b *= 1 - Math.min(1, dt * 2.5);
  }
  if (k_ === 'atras' || k_ === 'libre') {
    c.up.copy(UP);
    const lib = k_ === 'libre',
      h0 = ctl === 'moto' ? 1.55 : 1.75,
      D0 = ctl === 'moto' ? 3.9 : 5.9;
    let d = v.yaw + (v.v < -1.2 ? Math.PI : 0) - camYaw;
    d = Math.atan2(Math.sin(d), Math.cos(d));
    camYaw += d * Math.min(1, dt * (lib ? 0 : 3.2 + V * 0.12));
    if (snap) camYaw = v.yaw;
    const a = camYaw + orb.a,
      h = h0 + orb.b * 4.2;
    let D = lib ? D0 + 0.5 : D0 + V * 0.07;
    const o = v1.set(-Math.sin(a), 0, -Math.cos(a));
    let k = 1;
    for (; k > 0.35; k -= 0.07) {
      v2.copy(v.p).addScaledVector(o, D * k);
      if (!blocked(v2)) break;
    }
    cp.copy(v.p).addScaledVector(o, D * k * Math.cos(orb.b * 0.8));
    cp.y = Math.max(0.35, h + v.y * 0.6 + (1 - k) * 1.2);
    ct.copy(v.p).addScaledVector(f, lib ? 0 : ctl === 'moto' ? 0.9 : 1.3);
    ct.y = (ctl === 'moto' ? 0.95 : 1.05) + v.y * 0.6;
    c.position.lerp(cp, snap ? 1 : 1 - Math.exp(-dt * 14));
    c.lookAt(ct);
    fov(50 + V * 0.55, dt);
    near(0.12);
  } else if (ctl === 'auto') {
    const F = car.f,
      B = car.body.matrixWorld;
    car.body.updateWorldMatrix(true, false);
    // la cabeza cuelga de un resorte: en la frenada va hacia adelante, en la curva hacia afuera (unos 2 a 4 cm)
    const obj = [-F.ay * 0.0052, 0, -F.ax * 0.006];
    ['x', 'y', 'z'].forEach((q, i) => {
      cab['v' + q] += ((obj[i] - cab[q]) * 95 - cab['v' + q] * 15) * Math.min(dt, 0.03);
      cab[q] = lim(cab[q] + cab['v' + q] * Math.min(dt, 0.03), -0.06, 0.06);
    });
    const p =
        k_ === 'ojo'
          ? v1.set(car.ojo.x + cab.x, car.ojo.y + cab.y + Math.sin(U.uTime.value * 1.5) * 0.002, car.ojo.z + cab.z)
          : v1.set(0, car.ficha.capo, 1.02),
      a = orb.a * (k_ === 'ojo' ? 1 : 1) + F.st * 0.42 * (1 - sm(V, 3, 12)),
      b = -0.085 + (k_ === 'ojo' ? orb.b : -orb.b * 0.6);
    c.up.set(0, 1, 0).transformDirection(B).lerp(UP, 0.5).normalize();
    v2.set(
      p.x + Math.sin(a) * Math.cos(b) * 10,
      p.y + Math.sin(b) * 10,
      p.z + Math.cos(a) * Math.cos(b) * 10,
    ).applyMatrix4(B);
    c.position.copy(p).applyMatrix4(B);
    c.lookAt(v2);
    fov(k_ === 'ojo' ? pie.f : 56, dt);
    near(0.05);
  } else {
    const F = moto.f,
      y = F.yaw + orb.a + F.in * 0.2 + F.man * 0.25 * (1 - sm(V, 2, 7)),
      b = -0.3 + orb.b - lim(F.ax, -9, 5) * -0.004,
      dir = v2.set(Math.sin(y) * Math.cos(b), Math.sin(b), Math.cos(y) * Math.cos(b));
    const g = v1.set(Math.sin(F.yaw), 0, Math.cos(F.yaw));
    c.position.copy(piloto.ojos).addScaledVector(g, -0.1);
    c.position.y -= 0.095;
    c.position.y += (Math.random() - 0.5) * 0.001 * sm(V, 8, 30);
    c.up.copy(UP).applyAxisAngle(g, -F.in * 0.46); // la cabeza acompaña la mitad de la inclinación: el cuello busca el horizonte
    c.lookAt(cp.copy(c.position).addScaledVector(dir, 10));
    fov(pie.f + 6, dt);
    near(0.05);
  }
  if (shake > 0.01) {
    c.position.y += (Math.random() - 0.5) * shake * 0.1;
    c.position.x += (Math.random() - 0.5) * shake * 0.1;
    shake *= 1 - dt * 7;
  }
  snap = false;
}
let cf = 50,
  cn = 0.12;
const fov = (x, dt) => {
    cf = snap ? x : cf + (x - cf) * Math.min(1, dt * 6);
    const as = innerWidth / innerHeight,
      q = as < 1 ? Math.min(82, cf * 1.32) : cf;
    if (Math.abs(S.cam.fov - q) > 0.01) {
      S.cam.fov = q;
      S.cam.updateProjectionMatrix();
    }
  },
  near = n => {
    if (cn !== n) {
      cn = n;
      S.cam.near = n;
      S.cam.updateProjectionMatrix();
    }
  };

// mientras volás la cámara te sigue desde atrás y de costado, sin girar con vos
let cvu = null;
function camVuelo(dt) {
  const c = S.cam,
    p = vuelo.p,
    l = Math.hypot(vuelo.vx, vuelo.vz);
  if (snap || !cvu) {
    const s = Math.sin(vuelo.yaw),
      o = Math.cos(vuelo.yaw);
    cvu = [-s * 4.6 + o * 2.6, -o * 4.6 - s * 2.6];
  }
  const k = 1 - 0.32 * Math.min(1, vuelo.quieto);
  cp.set(p.x + cvu[0] * k, Math.max(0.9, p.y * 0.55 + 1.1), p.z + cvu[1] * k);
  c.up.copy(UP);
  c.position.lerp(cp, snap ? 1 : 1 - Math.exp(-dt * 5));
  c.lookAt(ct.set(p.x, Math.max(0.4, p.y), p.z));
  fov(52 + l * 0.5, dt);
  near(0.12);
  snap = false;
}

// --- paseo de cine: piloto automático + tomas con cortes ---
const SHOTS = [
  {
    n: 7,
    f: 46,
    p: (c, f, r, t) =>
      v1
        .copy(c)
        .addScaledVector(f, 6.2 - t * 0.1)
        .addScaledVector(r, -2.5)
        .setY(0.62 + t * 0.03),
    l: (c, f) => v2.copy(c).addScaledVector(f, 0.4).setY(0.95),
  },
  {
    n: 6,
    f: 34,
    fix: 1,
    p: (c, f, r) =>
      v1
        .copy(c)
        .addScaledVector(f, 17)
        .add({x: -c.x - 0.4, y: 0, z: 0})
        .setY(1.35),
    l: c => v2.copy(c).setY(0.9),
  },
  {
    n: 6,
    f: 52,
    p: (c, f, r, t) =>
      v1
        .copy(c)
        .addScaledVector(f, -6.6)
        .addScaledVector(r, 0.7)
        .setY(5.4 - t * 0.55),
    l: (c, f) => v2.copy(c).addScaledVector(f, 5).setY(1.0),
  },
  {
    n: 5,
    f: 42,
    p: (c, f, r, t) =>
      v1
        .copy(c)
        .addScaledVector(r, -3.1)
        .addScaledVector(f, 1.9 - t * 0.45)
        .setY(0.55),
    l: (c, f) => v2.copy(c).addScaledVector(f, 1.1).setY(0.62),
  },
  {
    n: 7,
    f: 44,
    p: (c, f, r, t) =>
      v1
        .copy(c)
        .addScaledVector(f, -5.4)
        .addScaledVector(r, -1.6 + t * 0.25)
        .setY(1.25),
    l: (c, f) => v2.copy(c).addScaledVector(f, 3).setY(1.15),
  },
  {
    n: 6,
    f: 60,
    p: (c, f) => v1.copy(car.ojo).applyMatrix4(car.body.matrixWorld),
    l: (c, f) => v2.copy(c).addScaledVector(f, 12).setY(0.95),
    in: 1,
  },
];
let shot = 0,
  st = 0,
  fixP = null,
  antes = null;
function startCine(intro) {
  if (!intro) antes = {auto: [car.f.x, car.f.z, car.f.yaw]};
  mode = intro ? 'intro' : 'cine';
  car.reset(intro ? 26 : 136, intro ? 0.6 : 1.0);
  car.v = 5;
  if (!intro) {
    luces(lightsManual ?? hour !== 'dia');
    bakeShadows();
  }
  shot = intro ? 0 : 1;
  st = 0;
  fixP = null;
  fade = 0;
  snap = true;
  ui();
  if (!intro) say('Paseo de cine: tocá cualquier flecha para volver');
}
function autopilot() {
  const la = 7,
    z = car.p.z - la;
  let x = 0.9;
  for (const b of col.b) {
    if (b === car.box || b.z1 < z - 6 || b.z0 > car.p.z + 4) continue;
    if (Math.abs(b.x0 + b.x1) / 2 > 3.2) continue;
    if (b.x0 + b.x1 > 0) x = Math.min(x, b.x0 - 1.45);
    else x = Math.max(x, b.x1 + 1.45);
  }
  let e = Math.atan2(x - car.p.x, z - car.p.z) - car.yaw;
  e = Math.atan2(Math.sin(e), Math.cos(e));
  inp.steer = lim(e * 3.2, -1, 1);
  const v = 6.1;
  inp.gas = car.v < v ? Math.min(1, (v - car.v) * 0.8 + 0.12) : 0;
  inp.brake = 0;
  inp.hand = false;
  if (car.p.z < Z2 + 12 || car.hit > 0.3) {
    car.reset(136, 1);
    car.v = 6;
    st = 0;
    fade = 0;
    fixP = null;
    snap = true;
  }
}
function cine(dt) {
  st += dt;
  let s = SHOTS[shot];
  if (st > s.n) {
    st = 0;
    shot = (shot + 1) % SHOTS.length;
    s = SHOTS[shot];
    fixP = null;
    snap = true;
  }
  car.body.updateWorldMatrix(true, false);
  const f = car.fwd(),
    r = new T.Vector3(-f.z, 0, f.x),
    c = car.p;
  S.cam.up.copy(UP);
  if (s.fix) {
    fixP ??= s.p(c, f, r, 0).clone();
    S.cam.position.copy(fixP);
  } else S.cam.position.copy(s.p(c, f, r, st));
  S.cam.lookAt(s.l(c, f));
  fov(s.f, dt);
  near(s.in ? 0.05 : 0.12);
  snap = false;
}

// ---------- subir y bajar ----------
const dist = v => {
  const b = v.box,
    dx = pie.x - lim(pie.x, b.x0, b.x1),
    dz = pie.z - lim(pie.z, b.z0, b.z1);
  return Math.hypot(dx, dz);
};
const cerca = () => {
  if (!enPie()) return null;
  const L = [...flota, ...parados, moto]
    .filter(v => !v.adoptado)
    .map(v => [dist(v), v])
    .sort((a, b) => a[0] - b[0])[0];
  return L[0] > 1.25 ? null : L[1];
};
// ---------- choques ----------
const _w = new T.Vector3();
function preparaChoque(c) {
  c.f.rompe = (o, dx, dz, v) => {
    if (!jugando()) return;
    efe.romper(o, dx, dz, v);
    snd.arbol();
  };
  c.dano.soltar = (q, d, v) => {
    const s = Math.sin(c.f.yaw),
      o = Math.cos(c.f.yaw);
    efe.soltar(q, _w.set(o * d.x + s * d.z, 0, -s * d.x + o * d.z).multiplyScalar(Math.min(5, v * 0.35)));
  };
}
const pintura = c => {
  const p = (c.suv?.uni ?? c.uni).uPaint.value;
  return [
    [p.r, p.g, p.b],
    [p.r * 0.7, p.g * 0.7, p.b * 0.7],
  ];
};
// la física dejó anotado un golpe: se ve, se oye y deja marca
function golpear(c, e, propio) {
  if (e.o?.persona) return;
  if (e.o?.reja && e.v > 2) golpeReja(e.o.reja, c.f.x, c.f.z, e.v * 0.45);
  const v = e.v,
    k = Math.min(1, v / 15),
    p = _w.set(e.x, 0.55, e.z).clone(),
    d = {x: e.nx, z: e.nz},
    due = e.o?.due,
    chico = e.o && e.o.r !== undefined; // árbol o poste: hunde angosto y profundo
  if (c.dano) {
    abollar(c, e.x, e.z, e.nx, e.nz, v, chico ? 0.72 : due ? 1.35 : 1.8);
    c.f.averia = Math.min(0.85, c.dano.motor * 0.9);
    c.f.chueco = e.nx * Math.cos(c.f.yaw) - e.nz * Math.sin(c.f.yaw) > 0 ? 1 : -1;
  }
  if (due && due !== moto && due.dano) {
    abollar(due, e.x, e.z, -e.nx, -e.nz, v, 1.35);
    if (due.soltar?.()) sombraPend = true;
    if (v > 2.5 && due !== car) due.alarma = 9;
  }
  if (v > 2.2) {
    efe.chispas(p, d, Math.round(8 + 60 * k), 3 + v * 0.5);
    efe.pedazos(
      p,
      d,
      Math.round(5 + 34 * k),
      [...(c.suv ? pintura(c) : [[0.155, 0.006, 0.008]]), ...PLAST],
      2 + v * 0.35,
      [0.012, 0.03 + 0.045 * k],
    );
    if (due?.uni || due?.suv)
      efe.pedazos(p, {x: -d.x, z: -d.z}, Math.round(3 + 16 * k), [...pintura(due), ...PLAST], 2 + v * 0.3);
    if (v > 6) efe.pedazos(p.clone().setY(0.95), d, Math.round(50 * k), VIDRIO, 2 + v * 0.3, [0.006, 0.02]);
    for (let i = 0; i < 2 + 7 * k; i++)
      efe.humo(p, new T.Vector3((Math.random() - 0.5) * 2 + d.x, Math.random(), (Math.random() - 0.5) * 2 + d.z), {
        c: 0.42,
        vida: 1.1,
        op: 0.28,
        r1: 1.2,
      });
  }
  if (e.quiebra) {
    snd.choque(k * 0.7);
  } else if (v > 1.5) snd.choque(Math.max(0.12, k) * (propio ? 1 : 0.6));
  if (propio) shake = Math.max(shake, 0.25 + k * 1.1);
}
// ---------- el vecino y su pelota ----------
// el golpe en primera persona: sacudón y los bordes de la vista en rojo un instante
const rojo = document.createElement('div');
rojo.style.cssText =
  'position:fixed;inset:0;pointer-events:none;opacity:0;z-index:3;background:radial-gradient(ellipse at center,transparent 42%,rgba(150,8,8,.72) 100%)';
document.body.append(rojo);
function golpeado(k) {
  shake = Math.max(shake, 1.5 * k);
  rojo.animate([{opacity: k}, {opacity: 0}], {duration: 650, easing: 'ease-out'});
}
const oye = p => 1 / (1 + Math.max(0, S.cam.position.distanceTo(p) - 3) * 0.12);
const ALVEC = {
  decir(t, p) {
    if (S.cam.position.distanceTo(p) > 45) return;
    say('Vecino: ' + t, 2900);
    snd.voz(t, oye(p));
  },
  puerta: (ab, q) => snd.golpecito(ab ? 420 : 210, 1.4, 0.45 * oye(q.w.position), ab ? 0.12 : 0.2, ab ? 0 : 82),
  tiro: p => snd.golpecito(900, 0.7, 0.12 * oye(p), 0.2),
  pique: (p, v) => snd.golpecito(330, 1.6, Math.min(0.4, v * 0.07) * oye(p), 0.09, 150),
  patada: (p, v) => snd.golpecito(380, 1.3, Math.min(0.5, v * 0.13), 0.1, 130),
  golpe(b, o, v, nx, nz) {
    const c = o?.due,
      k = oye(b.p);
    if (v < 1) return;
    snd.golpecito(c ? 300 : 420, 1.5, Math.min(0.9, v * 0.08) * k, c ? 0.24 : 0.1, c ? 92 : 140);
    if (!c || b.pego || b.t > 1.6 || v < 5) return;
    b.pego = true;
    if (c === moto) {
      if (!moto.montada && !moto.cae) moto.caer(-nx * 0.9, -nz * 0.9, 0.5);
      return;
    }
    // un pelotazo hunde apenas la chapa y puede rajar la ventanilla (F repara)
    if (c.dano && (c.cab || c.adoptado)) abollar(c, b.p.x, b.p.z, nx, nz, 2.5, 0.5, Math.min(1, b.p.y));
    if (c === car && ctl === 'auto') {
      shake = Math.max(shake, 0.5);
      snd.thud(0.6);
    } else c.alarma = 5;
  },
  // un golpe del vecino: a vos te sacude y te empuja; al vehículo le hunde la puerta
  pina(o, q) {
    const s = Math.sin(q.yaw),
      c = Math.cos(q.yaw);
    snd.thud(0.8);
    snd.golpecito(o.auto ? 210 : 260, 1.2, 0.8, o.auto ? 0.22 : 0.1, o.auto ? 88 : 110);
    if (o.vos && historia.presa) {
      historia.hijo.x += s * 0.35;
      historia.hijo.z += c * 0.35;
      say('Benjamín: ¡Ay! ¡Aflojá, abuelo!', 1500);
      return;
    }
    if (o.vos) {
      pie.vx += s * 3.4;
      pie.vz += c * 3.4;
      pie.to = null;
      pie.yaw += q.lado * 0.2;
      pie.pit += 0.13;
      golpeado(1);
      return;
    }
    const a = o.auto;
    if (a === moto) {
      if (ctl === 'moto') golpeado(1);
      else if (!moto.cae) moto.caer(s, c, 0.6);
      return;
    }
    if (a.dano && (a.cab || a.adoptado)) abollar(a, q.x + s * 0.5, q.z + c * 0.5, -s, -c, 2.4, 0.45, 0.95);
    if (a === car && ctl === 'auto') golpeado(0.55);
    else a.alarma = 5;
  },
  pelotazo(b) {
    if (historia.presa) {
      snd.golpecito(330, 1.5, 0.5, 0.12, 130);
      say('Benjamín: ¡Auch! ¿Y ese pelotazo?', 1800);
      return;
    }
    shake = Math.max(shake, 0.9);
    snd.thud(0.7);
    snd.golpecito(330, 1.5, 0.6, 0.12, 130);
    setTimeout(() => say('¡Pelotazo! Corré el vehículo del frente de la casa blanca.', 2600), 900);
  },
};
function volar(e) {
  const f = moto.f,
    s = Math.sin(e.yaw),
    c = Math.cos(e.yaw),
    v = e.v;
  vuelo = new Vuelo(new T.Vector3(f.x, 1.25, f.z), s * v * 0.56, c * v * 0.56, 2.5 + v * 0.12, e.yaw);
  moto.caer(
    -e.nx * -1 * v * 0.12 + (Math.random() - 0.5) * 2,
    e.nz * v * 0.12 + (Math.random() - 0.5) * 2,
    1.2 + v * 0.09,
  );
  ir('vuelo');
  fade = 1;
  say('¡Volaste! Menos mal que tenías casco.', 2600);
}
function terminaVuelo() {
  const p = vuelo.p;
  Object.assign(pie, {
    x: p.x,
    z: p.z,
    yaw: vuelo.yaw,
    my: vuelo.yaw,
    pit: 0,
    mp: 0,
    vx: 0,
    vz: 0,
    v: 0,
    to: null,
    y: groundY(p.x, p.z),
  });
  chocaPie();
  vuelo = null;
  cvu = null;
  ir('pie');
  say('Estás entero. La moto quedó tirada: acercate y apretá E para levantarla.', 4200);
}
function repararTodo(aviso) {
  familia.tele.fuego = false;
  for (const c of flota) {
    incendio.arreglar(c);
    c.dano.reparar();
    c.f.averia = 0;
    c.alarma = 0;
    c.tun.poner(c.tun.c);
  }
  for (const p of parados) {
    if (p.adoptado) continue;
    p.dano.reparar();
    p.alarma = 0;
    p.f.poner(p.x, p.z, p.r);
    if (p.libre) p.sinc();
  }
  efe.replantar();
  rejas.reparar();
  moto.levantar();
  sombraPend = true;
  if (aviso) say('Todo como nuevo: chapa, vidrios y árboles');
}
// la explosión: a pie te empuja; a los autos de alrededor les salta la alarma
function onda(c) {
  const dx = pie.x - c.p.x,
    dz = pie.z - c.p.z,
    d = Math.hypot(dx, dz) || 1;
  shake = Math.max(shake, 2.4 / (1 + S.cam.position.distanceTo(c.p) * 0.08));
  if (enPie() && d < 9 && !pie.fijo) {
    const k = 1 - d / 9;
    pie.vx += (dx / d) * 9 * k;
    pie.vz += (dz / d) * 9 * k;
    pie.pit += 0.2 * k;
    golpeado(0.35 + 0.6 * k);
  }
  for (const q of [...flota, ...parados]) if (q !== c && !q.adoptado && q.p.distanceTo(c.p) < 18) q.alarma = 9;
  sombraPend = true;
  setTimeout(() => say('Todo por tirar cortes… F lo deja como nuevo.', 4200), 1600);
}
// subirse a un auto ajeno: recién ahí se arma el auto completo, con cabina, espejos y motor. Se lleva puestos los golpes que tenía
function adoptar(e) {
  if (e.adoptado) return e.adoptado;
  const ge = e.body.geometry,
    c = new Car(null, S.scene, e.ficha2, flota[0], {
      c: e.c,
      met: e.met,
      dust: e.dust,
      placa: e.placa,
      geo: ge,
      bits: e.bits,
      mb: e.mb,
      w: e.w,
    });
  if (e.dano.propia)
    Object.assign(c.dano, {
      propia: true,
      geo: ge,
      tmp: e.dano.tmp,
      cruda: e.dano.cruda,
      nivel: e.dano.nivel,
      motor: e.dano.motor,
    });
  c.f.averia = Math.min(0.85, c.dano.motor * 0.9);
  c.f.poner(e.f.x, e.f.z, e.f.yaw);
  c.casa = [e.x, e.z, e.r];
  c.sinc(0);
  c.cab.noche(U.uNight.value > 0.5);
  c.setEnv(S.near(e.f.x, e.f.z));
  const i = col.b.indexOf(e.box);
  col.b[i] = c.box;
  S.scene.remove(e.g);
  e.adoptado = c;
  flota.push(c);
  preparaChoque(c);
  return c;
}
// humo del capó, gomas que chillan, marcas en el piso y el escape que petardea
let gasAnt = 0,
  marchaAnt = 1,
  tHumo = 0;
const rAnt = [];
function escena(dt) {
  const f = car.f,
    B = car.body.matrixWorld;
  tHumo -= dt;
  if (tHumo <= 0) {
    tHumo = 0.09;
    for (const c of flota) {
      if (c.dano.motor < 0.42 || c.p.distanceTo(S.cam.position) > 45) continue;
      const q = c.dano.motor;
      efe.humo(
        new T.Vector3((Math.random() - 0.5) * 0.7, c.ficha.capo - 0.18, c.ficha.largo - 0.75).applyMatrix4(
          c.body.matrixWorld,
        ),
        new T.Vector3((Math.random() - 0.5) * 0.4, 0.9, (Math.random() - 0.5) * 0.4),
        {c: q > 0.75 ? 0.12 : 0.6, vida: 2.6, op: 0.2 + 0.35 * q, r1: 1.7, sube: 0.7},
      );
    }
  }
  const usa = jugando() && ctl === 'auto';
  // patinada: deriva de costado, freno de mano o demasiado motor en las ruedas de atrás
  const V_ = Math.abs(f.u),
    pat = usa
      ? Math.max(
          sm(Math.abs(f.v), 1.1, 3),
          inp.hand && V_ > 3 ? 1 : 0,
          f.tf < 0.5 && inp.gas && V_ < 9 && V_ > 0.4 && f.ks * f.tq > 1.2 ? 0.75 : 0,
        )
      : 0;
  if (usa) {
    const W = f.ruedas();
    for (const i of [2, 3]) {
      const a = rAnt[i],
        b = {x: W[i][0], z: W[i][1]};
      if (pat > 0.35 && a) {
        efe.goma(a, b, 0.21);
        if (Math.random() < pat * dt * 26)
          efe.humo(
            new T.Vector3(b.x, 0.15, b.z),
            new T.Vector3((Math.random() - 0.5) * 0.8, 0.35, (Math.random() - 0.5) * 0.8),
            {c: 0.72, vida: 2.1, op: 0.34 * pat, r1: 2, sube: 0.25},
          );
      }
      if (!a || Math.hypot(a.x - b.x, a.z - b.z) > 0.07) rAnt[i] = b;
    }
  }
  // escape de carrera: al soltar el acelerador entra nafta sin quemar al caño caliente y explota
  const z = f.rpm / (6500 * f.ks),
    loco = car.ficha.loco;
  if (usa && car.corsa) {
    const cola = (n, a, b) => {
      let t = 0;
      for (let i = 0; i < n; i++) {
        t += a + Math.random() * (b - a);
        petardos.push({t, k: (0.55 + 0.45 * Math.random()) * (1 - (i / n) * 0.45)});
      }
    };
    if (gasAnt > 0.55 && f.gas < 0.5 && !inp.gas && z > 0.42) {
      cola(loco ? 9 + ((Math.random() * 7) | 0) : 3 + ((Math.random() * 4) | 0), 0.035, loco ? 0.1 : 0.15);
      gasAnt = 0;
    }
    if (f.marcha > marchaAnt && f.gas > 0.6) cola(loco ? 3 : 1, 0.02, 0.06);
    if (f.larga && f.rpm > 4300 * f.ks && Math.random() < dt * (loco ? 17 : 9))
      petardos.push({t: 0, k: 0.8 + 0.3 * Math.random()});
    if (loco && !inp.gas && z > 0.3 && V_ > 3 && Math.random() < dt * 7)
      petardos.push({t: 0, k: 0.45 + 0.3 * Math.random()});
  }
  if (inp.gas && f.gas > gasAnt) gasAnt = f.gas;
  marchaAnt = f.marcha;
  if (petardos.length) {
    for (const p of petardos) p.t -= dt;
    for (const p of petardos.filter(p => p.t <= 0)) {
      snd.petardo(p.k * (loco ? 1 : 0.75), fp() ? 1 : 0);
      for (const e of car.tun.salidas) {
        const a = new T.Vector3(e[0], e[1], e[2] - 0.02).applyMatrix4(B),
          d = new T.Vector3(0, 0.05, -1).transformDirection(B);
        efe.llama(a, d, p.k * (loco ? 1.35 : 0.9), new T.Vector3(Math.sin(f.yaw) * f.u, 0, Math.cos(f.yaw) * f.u));
        if (Math.random() < 0.5)
          efe.humo(a, d.clone().multiplyScalar(1.4), {c: 0.3, vida: 0.7, op: 0.2, r0: 0.08, r1: 0.5});
      }
    }
    petardos = petardos.filter(p => p.t > 0);
  }
  return pat;
}
function ir(c, k) {
  const v = veh();
  petardos = [];
  rAnt.length = 0;
  if (c !== 'vuelo') vuelo = null;
  if (c === 'moto' && moto.cae) moto.levantar();
  if (ctl === 'moto' && c !== 'moto') moto.montada = 0;
  if (ctl === 'auto' && c !== 'auto') car.f.gas = 0;
  if (k) elegir(k);
  ctl = c;
  if (c === 'moto') moto.montada = 1;
  if (veh()) veh().setEnv(S.near(veh().p.x, veh().p.z));
  probeAll = true;
  const lu = lightsManual ?? hour !== 'dia';
  luces(lu);
  bakeShadows();
  snap = true;
  orb.a = orb.b = 0;
  fade = 0;
  S.cut();
  ui();
}
// qué se puede hacer con E en este momento estando a pie: la primera que se cumple
function accion() {
  if (historia.quieto || familia.sue) return null;
  if (pie.fijo) return {t: 'Pararte', f: () => fijar(null)};
  const h = historia.accion(pie);
  if (h) return h;
  if (cerca()) return null; // un vehículo al lado: subir
  if (pieza.cerca(pie)) return {t: 'Forzar la persiana', f: forzarPersiana};
  const r = rejas.cerca(pie);
  if (r) return {t: `Patear la reja (${Math.floor(r.dano)}/${GOLPES})`, f: () => patearReja(r)};
  const q = familia.accion(pie);
  if (q) return q;
  const c = world.casa.ambiente(pie) ? null : historia.aQuien(pie);
  if (c) return {t: 'Silbarle', f: () => historia.silbar(c)};
  return null;
}
let tAccion = -9;
function forzarPersiana() {
  if (U.uTime.value - tAccion < 0.16) return;
  tAccion = U.uTime.value;
  const ya = pieza.forzar();
  shake = Math.max(shake, 0.35);
  snd.persiana(ya);
  if (ya) say('La persiana quedó trabada arriba.', 1800);
}
function patearReja(r) {
  if (U.uTime.value - tAccion < 0.42) return;
  tAccion = U.uTime.value;
  pie.pit -= 0.07;
  golpeReja(r, pie.x, pie.z, 1);
}
function golpeReja(r, x, z, f) {
  const cae = rejas.golpe(r, x, z, f),
    b = r.box0,
    p = new T.Vector3(lim(x, b.x0, b.x1), 0.85, lim(z, b.z0, b.z1));
  snd.reja(Math.min(1, 0.5 + f * 0.3));
  shake = Math.max(shake, 0.5);
  efe.chispas(p, {x: 0, z: 0}, cae ? 26 : 8, 2);
  sombraPend = true;
  if (cae && Math.hypot(p.x - 7, p.z + 35) < 16) vecino.enojar('reja');
}
function usar() {
  if (!jugando() || ctl === 'vuelo') return;
  if (ctl === 'pie') {
    const a = accion();
    if (a) return a.f();
    if (historia.quieto || familia.sue) return;
    const c = cerca();
    if (c && (c.fuego || c.quemado)) {
      say(c.fuego ? '¡Ni loco! ¡Está prendido fuego!' : 'Quedó hecho carbón. Con F lo dejás como nuevo.', 2600);
      return;
    }
    if (c) {
      snd.puerta(true);
      if (c === moto && moto.cae) say('La levantaste');
      c === moto ? ir('moto') : ir('auto', c.cab ? c : adoptar(c));
      say(
        c !== moto
          ? 'E para bajar. C cambia la vista.'
          : 'E para bajar. C cambia la vista. Doblá con tiempo: se inclina.',
        3000,
      );
    }
    return;
  }
  const v = veh();
  if (Math.abs(v.v) > 1.2) {
    say('Frená antes de bajar');
    return;
  }
  // se baja por la izquierda; si hay una pared o un auto, por la derecha
  const s = Math.sin(v.yaw),
    c = Math.cos(v.yaw),
    l = ctl === 'auto' ? 1.45 : 0.85,
    libre = q => {
      const x = v.p.x + c * q * l,
        z = v.p.z - s * q * l;
      for (const b of col.b)
        if (b !== v.box && x > b.x0 - 0.3 && x < b.x1 + 0.3 && z > b.z0 - 0.3 && z < b.z1 + 0.3) return null;
      for (const o of col.c) if (Math.hypot(x - o.x, z - o.z) < o.r + 0.3) return null;
      return [x, z];
    },
    p = libre(1) || libre(-1) || [v.p.x + c * l, v.p.z - s * l];
  Object.assign(pie, {x: p[0], z: p[1], my: v.yaw, yaw: v.yaw, mp: -0.03, pit: -0.03, vx: 0, vz: 0, v: 0, to: null});
  pie.y = groundY(...p);
  v.f.u = 0;
  snd.puerta(false);
  ir('pie');
}
function alInicio() {
  if (historia.activa) historia.terminar();
  if (pie.fijo) fijar(null);
  familia.sue = null;
  historia.cartel(null);
  vecino.reiniciar();
  pieza.reiniciar();
  perro.guardar();
  for (const c of [...flota, moto]) c.manejado = 0;
  for (const c of flota) {
    c.f.poner(...c.casa);
    c.sinc(0);
  }
  repararTodo();
  moto.estacionar(...CASA.moto);
  Object.assign(pie, {
    x: CASA.pie[0],
    z: CASA.pie[1],
    yaw: CASA.pie[2],
    my: CASA.pie[2],
    pit: 0,
    mp: 0,
    vx: 0,
    vz: 0,
    to: null,
  });
  if (!jugando()) mode = 'drive';
  ir('pie');
  say('Estás frente a la casa. El portón se abre solo cuando te acercás.', 4200);
}

// ---------- UI ----------
const AYUDA = {
  vuelo: '',
  pie: '<b>W A S D</b> caminar, <b>Shift</b> correr, <b>arrastrá</b> para mirar (<b>M</b>: mouse libre), <b>E</b> subir, patear, silbar, besar',
  auto: '<b>W A S D</b> o flechas para manejar, <b>Espacio</b> freno de mano (parado y acelerando: largada), <b>C</b> vista, <b>F</b> reparar, <b>E</b> bajar',
  moto: '<b>W A S D</b> o flechas para manejar, <b>C</b> vista, <b>E</b> bajar',
};
function setMode(m) {
  if (mode === 'cine' && m === 'drive' && antes) {
    car.f.poner(...antes.auto);
    car.sinc(0);
    antes = null;
    setTimeout(bakeShadows, 0);
  }
  mode = m;
  if (m === 'drive') {
    snap = true;
    inp.steer = inp.gas = 0;
    fade = 0;
    S.cut();
  }
  ui();
}
function ui() {
  const g = mode !== 'intro',
    p = ctl === 'pie' || ctl === 'vuelo';
  $('hud').hidden = !g;
  $('start').style.opacity = g ? 0 : 1;
  $('start').style.pointerEvents = g ? 'none' : '';
  if (g)
    setTimeout(() => {
      $('start').hidden = mode !== 'intro';
    }, 500);
  $('touch').hidden = !touch;
  $('hCine').textContent = mode === 'cine' ? 'Volver' : 'Cine';
  $('spd').hidden = mode === 'cine' || p || cam() === 'ojo';
  $('hCam').hidden = p && mode !== 'cine';
  $('tG').textContent = p ? 'Avanzar' : 'Acelerar';
  $('tB').textContent = p ? 'Atrás' : 'Freno';
  $('keys').innerHTML = AYUDA[ctl];
  $('keys').style.opacity = mode === 'cine' ? 0 : 1;
  clearTimeout(ui.t);
  ui.t = setTimeout(() => ($('keys').style.opacity = 0), 9000);
  segCam();
  $('sCam').previousElementSibling.hidden = $('sCam').hidden = p;
  syncUI();
}
let mt;
function say(s, ms = 2600) {
  $('msg').textContent = s;
  $('msg').classList.add('on');
  clearTimeout(mt);
  mt = setTimeout(() => $('msg').classList.remove('on'), ms);
}
const HORA = {dia: '13:05', tarde: '19:40', noche: '22:30'},
  HN = {dia: 'Mediodía', tarde: 'Atardecer', noche: 'Noche'};
function nextCam(i = (vista[ctl] + 1) % VISTAS[ctl].length) {
  if (mode === 'cine') {
    setMode('drive');
    return;
  }
  vista[ctl] = i;
  snap = true;
  S.cut();
  orb.a = orb.b = 0;
  if (ctl !== 'pie') say('Vista: ' + VISTAS[ctl][i][1], 1300);
  ui();
}
function nextHour(h) {
  const k = Object.keys(HN);
  h ??= k[(k.indexOf(hour) + 1) % 3];
  setHour(h);
  store.set('hora', h);
  say(HN[h], 1300);
}
function toggleLights() {
  lightsManual = !car.lightsOn;
  luces(lightsManual);
  syncUI();
}
function seg(id, items, cb) {
  $(id).innerHTML = items
    .map(
      ([k, l, st]) =>
        `<button data-k="${k}" ${st ? `style="${st}" aria-label="${l}" title="${l}"` : ''}>${st ? '' : l}</button>`,
    )
    .join('');
  $(id).onclick = e => {
    const b = e.target.closest('button');
    if (b) {
      cb(b.dataset.k);
      b.blur();
    }
  };
}
const segCam = () =>
  seg(
    'sCam',
    VISTAS[ctl].map((c, i) => [i, c[1]]),
    k => nextCam(+k),
  );
seg('sHora', Object.entries(HN), k => nextHour(k));
seg(
  'sUso',
  [
    ['pie', 'A pie'],
    ['suv', 'Camioneta'],
    ['sedan', 'Sedán'],
    ['pickup', 'Pickup'],
    ['moto', 'Moto'],
  ],
  k => {
    if (mode === 'cine') setMode('drive');
    if (k === ctl || (ctl === 'auto' && k === car.tipo)) return;
    if (ctl === 'vuelo') return;
    if (k === 'pie') {
      veh().f.u = 0;
      usar();
    } else {
      if (veh()) veh().f.u = 0;
      k === 'moto' ? ir(k) : ir('auto', k);
    }
  },
);
seg(
  'sCol',
  [
    ['carbon', '#17181b'],
    ['azul', '#12305f'],
    ['blanco', '#e9e8e4'],
    ['gris', '#6a6d72'],
    ['rojo', '#8c1a20'],
    ['verde', '#0f4a33'],
    ['acero', '#2c5282'],
    ['naranja', '#cf6312'],
    ['uva', '#4a1f7a'],
  ].map(([k, c]) => [k, PAINTS[k][0], 'background-color:' + c]),
  k => {
    car.paint(k);
    if (car.tipo in CASA) store.set('color_' + car.tipo, k);
    syncUI();
  },
);
// taller: una fila de botones por opción; cada vehículo recuerda lo suyo
const TIT = {
  llanta: 'Llantas',
  alto: 'Altura',
  neon: 'Neón',
  vidrio: 'Vidrios',
  escape: 'Escape',
  vinilo: 'Vinilo',
  kit: 'Kit',
};
function segTun() {
  if (!car?.tun) return;
  $('sTun').innerHTML = Object.entries(OPC)
    .map(
      ([o, v]) =>
        `<h3>${TIT[o]}</h3><div class="seg" data-o="${o}">${Object.entries(v)
          .map(([k, d]) => `<button data-k="${k}" aria-pressed="${car.tun.c[o] === k}">${d[0]}</button>`)
          .join('')}</div>`,
    )
    .join('');
}
$('sTun').onclick = e => {
  const b = e.target.closest('button');
  if (!b) return;
  const o = b.parentElement.dataset.o;
  car.tun.poner({...car.tun.c, [o]: b.dataset.k});
  if (car.tipo in CASA) store.set('tun_' + car.tipo, JSON.stringify(car.tun.c));
  b.blur();
  segTun();
};
$('sRep').onclick = () => repararTodo(true);
seg(
  'sQ',
  [
    ['auto', 'Auto'],
    ['baja', 'Baja'],
    ['media', 'Media'],
    ['alta', 'Alta'],
  ],
  k => {
    store.set('q', k);
    dynPr = 1;
    if (k === 'auto') {
      auto = true;
      setQuality(gpuGuess());
    } else {
      auto = false;
      setQuality(k);
    }
  },
);
function press(id, k) {
  for (const b of $(id).children) b.setAttribute('aria-pressed', b.dataset.k === String(k));
}
function syncUI() {
  if (!car) return;
  press('sHora', hour);
  press('sCam', vista[ctl]);
  press('sUso', ctl === 'auto' ? car.tipo : ctl);
  $('tCol').textContent = 'Color: ' + car.ficha.nombre.toLowerCase();
  $('tTun').textContent = 'Taller: ' + car.ficha.nombre.toLowerCase();
  press('sCol', car.color);
  press('sQ', auto ? 'auto' : quality);
  $('sLuz').setAttribute('aria-pressed', !!car.lightsOn);
  $('sSon').setAttribute('aria-pressed', snd.on || !snd.c);
}
const empezar = (c, k) => {
  snd.start();
  alInicio();
  if (c !== 'pie') ir(c, k);
  setMode('drive');
  cv.focus({preventScroll: true});
};
$('bPie').onclick = () => empezar('pie');
for (const [b, k] of [
  ['bDrive', 'suv'],
  ['bSedan', 'sedan'],
  ['bPick', 'pickup'],
])
  $(b).onclick = () => {
    empezar('auto', k);
    say('Estás frente a la casa. Acelerá con W o la flecha de arriba.', 3200);
  };
$('bMoto').onclick = () => {
  empezar('moto');
  say('Salí despacio por la entrada roja.', 3200);
};
$('bCine').onclick = () => {
  snd.start();
  startCine();
};
$('hCam').onclick = () => nextCam();
$('hHora').onclick = () => nextHour();
$('hCine').onclick = () => (mode === 'cine' ? setMode('drive') : startCine());
$('hMenu').onclick = () => {
  const m = $('menu');
  m.hidden = !m.hidden;
  $('hMenu').setAttribute('aria-expanded', !m.hidden);
};
$('uso').onclick = () => usar();
$('sLuz').onclick = toggleLights;
$('sSon').onclick = () => {
  snd.c ? snd.mute() : snd.start();
  syncUI();
};
$('sVol').onclick = () => alInicio();
$('sSolt').onclick = () => {
  if (historia.activa) historia.terminar();
  if (pie.fijo) fijar(null);
  familia.separar();
  say('Volviste a la soltería. Las tres rubias andan otra vez por la vereda.', 3600);
};
for (const b of document.querySelectorAll('#bar button,#menu button,#uso')) b.addEventListener('click', () => b.blur());
let usoTxt = '';
function avisoUso() {
  let t = '';
  if (jugando()) {
    if (ctl === 'pie') {
      const c = cerca(),
        a = accion();
      t = a
        ? a.t
        : !c
          ? ''
          : c === moto
            ? moto.cae
              ? 'Levantar la moto'
              : 'Subir a la moto'
            : (c.ficha ?? FICHAS[c.ficha2]).subir;
    } else if (veh() && Math.abs(veh().v) < 0.6) t = 'Bajar';
  }
  if (t !== usoTxt) {
    usoTxt = t;
    $('uso').hidden = !t;
    $('usoT').textContent = t;
  }
}

// ---------- bucle ----------
let fr = 0,
  acc = 0,
  lastHit = 0,
  warm = 80;
function adapt(ms) {
  if (warm-- > 0) return;
  acc += ms;
  if (++fr < 50) return;
  const a = acc / fr;
  fr = acc = 0;
  if (!auto || document.hidden) return;
  if (a > 25) {
    if (dynPr > 0.62) {
      dynPr *= 0.86;
      setQuality(quality);
    } else if (quality !== 'baja') {
      dynPr = 1;
      setQuality(quality === 'alta' ? 'media' : 'baja');
    }
  } else if (a < 13 && dynPr < 1) {
    dynPr = Math.min(1, dynPr * 1.12);
    setQuality(quality);
  }
}
const FINO = new Set(['metal', 'glass', 'curtain', 'dark', 'lamp', 'calido', 'plafon', 'tubo', 'mueble', 'tela']);
function lod() {
  const p = S.cam.position,
    q = Q[quality],
    lejos = (m, d) => {
      const s = m.boundingSphere || m.geometry.boundingSphere;
      return s.center.distanceTo(p) - s.radius > d;
    };
  for (const m of world.tileGroups) m.visible = !lejos(m, q.tile);
  detalle(p, q);
  for (const m of grassMeshes) {
    const s = m.boundingSphere,
      d = s.radius > 1e3 ? 0 : Math.max(0, s.center.distanceTo(p) - s.radius);
    m.visible = d < 45;
    m.count = Math.max(1, Math.floor(m.userData.n * q.grass * (d < 9 ? 1 : d < 22 ? 0.62 : 0.34)));
  }
  for (const m of world.chunks) if (FINO.has(m.userData.mat)) m.visible = !lejos(m, q.fino);
  for (const c of flota) {
    c.cab.grupo.visible = c === car || c.p.distanceTo(p) < 26;
    c.g.visible = c === car || c.p.distanceTo(p) < 170;
  }
  calle.lod(p, q.grass);
  world.chino.grupo.visible = world.chino.cerca(p);
  world.casa.grupo.visible = world.casa.cerca(p);
  if (U.uNight.value > 0.5) {
    const n = [...lamps].sort((a, b) => a.distanceToSquared(p) - b.distanceToSquared(p));
    lampL.forEach((l, i) => {
      const q = n[i];
      if (q) {
        l.position.copy(q);
        l.target.position.set(q.x * (Math.abs(q.x) < 8 ? 0.7 : 1), 0, q.z);
        l.target.updateMatrixWorld();
      }
    });
  }
}
// los tres mapas de sombra de personas van para las más cercanas (vos incluido, si estás a pie)
const yo = {position: new T.Vector3()};
function sombras() {
  const p = S.cam.position,
    L = people.filter(q => !q.dentro).map(q => q.w);
  if (enPie()) {
    yo.position.set(pie.x, pie.y, pie.z);
    L.push(yo);
  }
  L.sort((a, b) => a.position.distanceToSquared(p) - b.position.distanceToSquared(p));
  for (let i = 0; i < 3; i++) S.followPerson(i, L[i].position);
  // la sombra móvil de auto es para el tuyo; mientras Benjamín maneja y vos mirás, para el de él
  S.followCar(historia.auto?.piloteado && enPie() ? historia.auto.p : car.p);
  if (vuelo) S.followPerson(2, vuelo.p);
  S.followMoto(moto.p, moto.montada ? 1.6 : 1.45, moto.montada ? 1.0 : 0.85);
}
// de noche, el fuego se queda con uno de los cuatro faroles que se van moviendo: así ilumina la calle sin sumar una luz nueva
function farolFuego() {
  const l = lampL[3],
    f = incendio.foco;
  if (!l.visible || (!f && !l.prestado)) return;
  l.prestado = !!f;
  l.color.set(f ? 0xff7420 : 0xffcf94);
  l.intensity = f ? 260 * f.k * (0.65 + 0.5 * Math.random()) : 105;
  if (!f) return;
  l.position.set(f.p.x, 3.4, f.p.z);
  l.target.position.set(f.p.x, 0, f.p.z);
  l.target.updateMatrixWorld();
}
let nf = 0,
  banio = null;
const NADA = {gas: 0, brake: 0, steer: 0, hand: false};
function frame(dt) {
  U.uTime.value += dt;
  if (sombraPend) {
    sombraPend = false;
    bakeShadows();
  }
  if (vuelo) {
    if (vuelo.update(dt, k => (snd.thud(k), (shake = Math.max(shake, k))))) terminaVuelo();
  }
  const v = veh();
  if (jugando() && ctl !== 'pie') {
    inp.gas = key.KeyW || key.ArrowUp || tch.g ? 1 : 0;
    inp.brake = key.KeyS || key.ArrowDown || tch.b ? 1 : 0;
    inp.steer = (key.KeyA || key.ArrowLeft || tch.l ? 1 : 0) - (key.KeyD || key.ArrowRight || tch.r ? 1 : 0);
    inp.hand = !!key.Space;
  } else if (!jugando()) autopilot();
  const usaAuto = !jugando() || ctl === 'auto';
  if (usaAuto && car.muerto) {
    // motor fundido: no hay nafta que valga
    inp.gas = 0;
    car.f.rpm *= Math.exp(-dt * 3);
  }
  if (usaAuto) car.update(dt, inp);
  else if (car.f.suelto) (car.f.arrastre(dt), car.sinc(dt));
  else if (Math.abs(car.v) > 0.02) car.update(dt, {...NADA, brake: 1});
  else car.sinc(dt);
  if (moto.tirada) {
    moto.rodar(dt, chocar, k => snd.choque(k * 0.6));
    if (moto.raspa && Math.random() < dt * 40)
      efe.chispas(new T.Vector3(moto.f.x, 0.06, moto.f.z), {x: moto.tirada.vx * 0.12, z: moto.tirada.vz * 0.12}, 3, 2);
  } else if (jugando() && ctl === 'moto') moto.update(dt, inp);
  else if (Math.abs(moto.v) > 0.02) moto.update(dt, {...NADA, brake: 1});
  else moto.sinc(dt);
  if (enPie() && !historia.quieto) andar(dt);
  const P = enPie() ? pie : vuelo ? vuelo.p : veh() ? veh().p : car.p;
  for (const c of flota) {
    if (c === car) continue;
    if (c.f.suelto) {
      c.f.arrastre(dt);
      if (!c.f.suelto) sombraPend = true;
    }
    if (c.piloteado) {
      c.update(dt, c.piloteado); // lo maneja Benjamín
      continue;
    }
    c.sinc(dt);
  }
  for (const p of parados) {
    if (p.adoptado) continue;
    p.update(dt);
    if (p.f.frenado) {
      p.f.frenado = false;
      sombraPend = true;
    }
  }
  // golpes que dejó anotados la física en este cuadro
  if (jugando()) {
    for (const c of [...flota, ...parados]) {
      const e = c.f.ev;
      if (!e) continue;
      c.f.ev = null;
      if (!c.adoptado) golpear(c, e, c === car && ctl === 'auto');
    }
    const e = moto.f.ev;
    moto.f.ev = null;
    if (e && ctl === 'moto' && !e.o?.persona) {
      golpear(moto, e, true);
      if (e.v > 5.2) volar(e);
    }
  } else for (const c of flota) c.f.ev = null;
  const pat = escena(dt);
  efe.update(dt, S.cam, q => snd.arbol(q));
  let si = 0;
  for (const c of [...flota, ...parados])
    if (c.alarma > 0 && !c.adoptado) si = Math.max(si, 0.05 / (1 + S.cam.position.distanceTo(c.p) * 0.06));
  snd.sirena(si);
  if (escondite.update(dt, enPie() ? pie : v ? v.p : car.p, () => snd.golpecito(700, 1.2, 0.3, 0.9))) {
    if (jugando()) say('Encontraste el auto escondido. Subite, soltá el acelerador de golpe y escuchá.', 5200);
  }
  calle.update(dt, [P, ...flota.map(c => ({x: c.p.x, z: c.p.z, v: c.v}))]);
  const obs = [
    ...flota.map(c => ({x: c.p.x, z: c.p.z, v: c.v, w: 2.0, l: 4.6})),
    {x: moto.p.x, z: moto.p.z, v: moto.v, w: 1.0, l: 3.2},
  ];
  if (enPie()) obs.push({x: pie.x, z: pie.z, v: 0, w: 0.55, l: 1.25});
  if (!vecino.dentro) obs.push({x: vecino.x, z: vecino.z, v: 0, w: 0.6, l: 1.3});
  // el señor de la casa blanca: solo le molesta lo que estacionaste vos
  if (v && jugando() && Math.abs(v.v) > 1.5) v.manejado = 1;
  vecino.pensar(dt, {
    ...ALVEC,
    moto: moto.box,
    mal: jugando() ? [...flota, moto].find(c => c.manejado && Math.abs(c.v) < 0.5 && enSuFrente(c.p)) : null,
    pie: historia.presa ?? (enPie() && !historia.activa ? Object.assign(pie, {alto: pie.y + 1.35}) : null),
  });
  if (!historia.hijo.dentro) obs.push({x: historia.hijo.x, z: historia.hijo.z, v: 0, w: 0.6, l: 1.3});
  const sofi = historia.nena;
  if (!sofi.dentro && !sofi.enCasa) obs.push({x: sofi.x, z: sofi.z, v: 0, w: 0.6, l: 1.3});
  if (historia.est === 'beso' && !enPie()) historia.terminar();
  historia.update(dt, S.cam);
  familia.update(dt, S.cam, enPie());
  people.forEach(p => p.update(dt, obs));
  historia.gesto();
  incendio.update(dt, flota, jugando() && ctl === 'auto' ? car : null, S.cam);
  pieza.update(dt, P, S.cam.position, U.uNight.value, U.uTime.value, {
    nene() {
      say('Nene: ¡Abueeelo! ¡Hay alguien en la ventana!', 2600);
      snd.voz('¡Abueeelo! ¡Hay alguien en la ventana!', 0.9, 1.7);
    },
    perro: () => perro.salir(),
    abuelo: () => vecino.enojar('ventana'),
  });
  perro.update(dt, P, p => snd.ladrido(oye(p)));
  rejas.update(dt, (r, w) => {
    snd.reja(Math.min(1, w * 0.4));
    sombraPend = true;
  });
  world.casa.update(dt, enPie() || (ctl === 'moto' && jugando() && Math.abs(moto.v) < 3) ? P : {x: 1e4, z: 1e4}, ab =>
    snd.puerta(ab),
  );
  // el cuerpo: piloto, conductor o (a pie) solo su sombra
  const ojo = fp();
  piloto.ver(true);
  if (historia.est === 'beso') {
    // la única vez que te ves de afuera estando a pie
    piloto.cuerpo(true);
    piloto.cabeza(true);
    piloto.aPie(pie.x, pie.y, pie.z, pie.yaw, 0, dt);
    historia.posar(piloto, dt);
  } else if (vuelo) {
    piloto.cuerpo(true);
    piloto.cabeza(true);
    piloto.enVuelo(vuelo);
  } else if (jugando() && ctl === 'moto') {
    piloto.cuerpo(true);
    piloto.cabeza(!ojo);
    piloto.enMoto(moto, U.uTime.value, ojo ? 0 : orb.a * 0.4);
  } else if (usaAuto) {
    piloto.cuerpo(true);
    piloto.cabeza(!(ojo || (mode !== 'drive' && SHOTS[shot].in)));
    piloto.enAuto(car);
    piloto.sinCasco();
  } else {
    piloto.cuerpo(false);
    piloto.cabeza(false);
    piloto.aPie(pie.x, pie.y, pie.z, pie.yaw, pie.v, dt);
    if (pie.fijo) piloto.ver(false); // la sombra de alguien parado arriba del sillón quedaría rara
  }
  if (v && v.hit > 0.12 && U.uTime.value - lastHit > 0.4) {
    lastHit = U.uTime.value;
    shake = Math.max(shake, v.hit);
  }
  camera(dt);
  sombras();
  lod();
  farolFuego();
  avisoUso();
  const kh = v ? Math.abs(v.v) * 3.6 : 0;
  $('kmh').textContent = Math.round(kh);
  car.tablero(HORA[hour], (ojo && ctl === 'auto') || !jugando());
  moto.tablero(HORA[hour], jugando() && ctl === 'moto');
  const techo = enPie() ? (world.casa.ambiente(pie) ? 'casa' : world.chino.adentro(pie) ? 'chino' : null) : null,
    vol = q => 1 / (1 + Math.max(0, S.cam.position.distanceTo(q.p) - 3) * 0.25);
  snd.update({
    fuego: incendio.ruido,
    tele: familia.vol,
    auto: {
      rpm: car.f.rpm,
      gas: car.f.larga ? 0.9 : car.f.gas,
      on: usaAuto && !car.muerto,
      vol: vol(car),
      abierto: car.corsa,
    },
    moto: {rpm: moto.f.rpm, gas: moto.f.gas, on: jugando() && ctl === 'moto', vol: vol(moto)},
    v: v ? v.v : mode === 'drive' ? 0 : car.v,
    tipo: jugando() ? ctl : 'auto',
    cabina: (ojo && ctl === 'auto') || (!jugando() && SHOTS[shot].in) ? 1 : 0,
    techo,
    derrape: pat,
  });
  // espejos: los del vehículo en uso, o el del baño si estás adentro
  const b = enPie() && world.casa.ambiente(pie) === 'banio';
  if (b)
    banio ??= [
      Object.assign(S.mirror(world.casa.espejo, 0.64, 0.69, 384), {
        pre() {
          piloto.cuerpo(true);
          piloto.cabeza(true);
          piloto.w.visible = true;
        },
        post() {
          piloto.cuerpo(false);
          piloto.cabeza(false);
        },
      }),
    ];
  const conCabeza = {
    pre() {
      piloto.cabeza(true);
    },
    post() {
      piloto.cabeza(false);
    },
  };
  S.useMirrors(
    ojo && ctl === 'auto'
      ? (car.esp ??= car.espejos.map(([m, w, h, k]) =>
          Object.assign(S.mirror(m, w, h, w > 0.21 ? 512 : 320, k), conCabeza),
        ))
      : ojo && ctl === 'moto'
        ? (moto.esp ??= moto.espejos.map(([m, w, h, k]) => Object.assign(S.mirror(m, w, h, 288, k), conCabeza)))
        : b
          ? banio
          : null,
  );
  if (nf % Q[quality].esp === 0) S.tickMirrors();
  if (locDirty) localEnv();
  const A = activo(),
    rf = Q[quality].refl;
  if (A && (probeAll || (rf && nf % rf === 0))) {
    const t = S.probe(A.p, probeAll);
    if (t && A.env !== t) {
      A.setEnv(t);
      A.env = t;
    }
    probeAll = false;
  }
  nf++;
  fade = Math.min(1, fade + dt * 2.4);
  S.render(fade, dt);
}
function loop(t) {
  requestAnimationFrame(loop);
  const ms = Math.min(200, t - t0);
  t0 = t;
  if (window.__hold) return;
  adapt(ms);
  frame(Math.max(0.001, Math.min(0.05, ms / 1000)));
}
window.__frame = frame;
addEventListener('resize', () => {
  S.size(innerWidth, innerHeight);
});
$('c').addEventListener('webglcontextlost', e => {
  e.preventDefault();
  $('hud').hidden = false;
  say('La placa de video cortó la escena. Recargá la página para seguir.', 60000);
});
if (S) boot();

// METAS: cuando el juego está embebido (Academia Byte), le cuenta a la página que lo contiene cada lugar al que llegás.
// Se revisa dos veces por segundo: alcanza de sobra para alguien que camina y no le roba tiempo al dibujo.
if (window.parent !== window) {
  const posicion = () => (enPie() ? pie : activo().p);
  const METAS = {
    casa: () => enPie() && !!world.casa.ambiente(pie),
    vuelta: () => Math.hypot(posicion().x + 0.5, posicion().z - 155.8) < 8.5,
    chino: () => enPie() && world.chino.adentro(pie),
  };
  const avisadas = new Set();
  const reloj = setInterval(() => {
    if (mode !== 'drive') return;
    for (const m in METAS) {
      if (avisadas.has(m) || !METAS[m]()) continue;
      avisadas.add(m);
      window.parent.postMessage({juego: 'cuadra', meta: m}, location.origin);
    }
    if (avisadas.size === 3) clearInterval(reloj);
  }, 500);
}
