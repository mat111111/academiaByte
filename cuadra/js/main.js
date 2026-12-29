// MAIN: carga, bucle principal, cámaras, controles y menú.
// Mapa del código:
//   render.js    cielo, sol, sombras, luz calculada y el "ojo" (exposición, enfoque y estela)
//   mats.js      materiales. formas.js y piel.js: herramientas para modelar con código
//   world.js     la cuadra. casas.js y casas2.js: medidas de cada casa. barrio.js: la vuelta, las plazas y la avenida
//   interior.js  la casa por dentro. chino.js: el supermercado
//   fisica.js    fuerzas de los vehículos. suv.js, cabina.js y car.js: la camioneta. moto.js: la moto
//   piloto.js    el cuerpo del conductor. people.js: vecinas. plants.js: árboles y pasto. sound.js: sonido
import * as T from 'three';
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js';
import {MeshoptDecoder} from 'three/addons/libs/meshopt_decoder.module.js';
import {Stage, U, HOURS, loadGI, giLista, useGI} from './render.js';
import {loadTextures, makeMaterials, MAT} from './mats.js';
import {buildWorld, col, lamps, Z2, Z3, groundY} from './world.js';
import {buildPlants, grassMeshes, detalle, detalleTotal} from './plants.js';
import {Car, PAINTS, OJO} from './car.js';
import {parkCars, parked} from './autos.js';
import {Moto} from './moto.js';
import {cargarPiloto} from './piloto.js';
import {Sound} from './sound.js';
import {loadPeople} from './people.js';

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
  car,
  piloto,
  world,
  plants,
  people = [],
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
const vista = {pie: 0, auto: 0, moto: 0},
  VISTAS = {
    pie: [['ojo', 'Tus ojos']],
    auto: [
      ['ojo', 'Conductor'],
      ['atras', 'De atrás'],
      ['capo', 'Capó'],
      ['libre', 'Libre'],
    ],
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
const CASA = {auto: [-2.5, -5.3, 0], moto: [-9.35, 1.62, Math.PI / 2 + 0.05], pie: [-1.0, 5.6, -1.8]}; // dónde queda cada cosa frente a la casa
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
  const lu = lightsManual ?? h !== 'dia';
  car.lights(lu);
  moto.lights(lu);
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
  for (const p of parked) for (const m of p.mats) m.envMap = S.near(p.x, p.z);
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
  for (const v of [car, moto]) if (v !== activo()) v.setEnv(S.near(v.p.x, v.p.z));
}
const ocultos = () => [car.g, moto.g, piloto.w, piloto.casco, ...people.map(p => p.w), ...grassMeshes],
  activo = () => (jugando() ? veh() : car);
let probeAll = true;
const lampL = [];

// La sombra de todo el barrio se dibuja una única vez por "hora"; después solo se actualizan las de lo que se mueve.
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
  mv.forEach(o => (o.castShadow = false));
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
const total = 48,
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
    car = new Car(suv, S.scene);
    car.cab.casas(world.plano || []);
    car.paint(store.get('color', 'azul') in PAINTS ? store.get('color', 'azul') : 'azul');
    car.f.poner(...CASA.auto);
    car.sinc(0);
    tick();
    moto = new Moto(S.scene);
    col.b.push(car.box, moto.box);
    tick();
    await diga('Llegan los vecinos…');
    [people, piloto] = await Promise.all([loadPeople(L, S.scene, tick), cargarPiloto(L, S.scene, tick)]);
    const caja = (o, h, y) => ({o, h: new T.Vector3(...h), c: new T.Matrix4().makeTranslation(0, -y, 0)});
    S.dyn = [
      caja(car.g, [1.25, 0.93, 2.75], 0.97),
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
    startCine(true);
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
  KeyC: () => nextCam(),
  KeyT: () => nextHour(),
  KeyL: () => toggleLights(),
  KeyR: () => alInicio(),
  KeyV: () => (mode === 'cine' ? setMode('drive') : startCine()),
  KeyE: () => usar(),
  KeyM: () => mouseLibre(),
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
function ojosPie(dt) {
  const c = S.cam,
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
  c.up.set(0, 1, 0);
  c.position.set(pie.x + co * bx, pie.y + 1.66 + by, pie.z - s * bx);
  const D = lim(S.r ? 7 : 7, 3, 9);
  c.lookAt(pie.x + s * cp * D, pie.y + 1.66 + sp * D + Math.sin(t * 1.45 + 0.6) * 0.01, pie.z + co * cp * D);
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
  if (ctl === 'pie') return ojosPie(dt);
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
          ? v1.set(OJO.x + cab.x, OJO.y + cab.y + Math.sin(U.uTime.value * 1.5) * 0.002, OJO.z + cab.z)
          : v1.set(0, 1.46, 1.02),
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
    p: (c, f) => v1.copy(OJO).applyMatrix4(car.body.matrixWorld),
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
  const a = dist(car),
    b = dist(moto);
  return Math.min(a, b) > 1.25 ? null : a < b ? 'auto' : 'moto';
};
function ir(c) {
  const v = veh();
  if (ctl === 'moto' && c !== 'moto') moto.montada = 0;
  if (ctl === 'auto' && c !== 'auto') car.f.gas = 0;
  ctl = c;
  if (c === 'moto') moto.montada = 1;
  if (c !== 'pie') veh().setEnv(S.near(veh().p.x, veh().p.z));
  probeAll = true;
  const lu = lightsManual ?? hour !== 'dia';
  car.lights(lu);
  moto.lights(lu);
  snap = true;
  orb.a = orb.b = 0;
  fade = 0;
  S.cut();
  ui();
}
function usar() {
  if (!jugando()) return;
  if (ctl === 'pie') {
    const c = cerca();
    if (c) {
      snd.puerta(true);
      ir(c);
      say(
        c === 'auto'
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
  car.f.poner(...CASA.auto);
  car.sinc(0);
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
  pie: '<b>W A S D</b> caminar, <b>Shift</b> correr, <b>arrastrá</b> para mirar (<b>M</b>: mouse libre), <b>E</b> subir',
  auto: '<b>W A S D</b> o flechas para manejar, <b>Espacio</b> freno de mano, <b>C</b> vista, <b>E</b> bajar',
  moto: '<b>W A S D</b> o flechas para manejar, <b>C</b> vista, <b>E</b> bajar',
};
function setMode(m) {
  if (mode === 'cine' && m === 'drive' && antes) {
    car.f.poner(...antes.auto);
    car.sinc(0);
    antes = null;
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
    p = ctl === 'pie';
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
  car.lights(lightsManual);
  moto.lights(lightsManual);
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
    ['auto', 'Camioneta'],
    ['moto', 'Moto'],
  ],
  k => {
    if (mode === 'cine') setMode('drive');
    if (k === ctl) return;
    if (k === 'pie') {
      veh().f.u = 0;
      usar();
    } else {
      if (ctl !== 'pie') veh().f.u = 0;
      ir(k);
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
  ].map(([k, c]) => [k, PAINTS[k][0], 'background-color:' + c]),
  k => {
    car.paint(k);
    store.set('color', k);
    syncUI();
  },
);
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
  press('sUso', ctl);
  press('sCol', car.color);
  press('sQ', auto ? 'auto' : quality);
  $('sLuz').setAttribute('aria-pressed', !!car.lightsOn);
  $('sSon').setAttribute('aria-pressed', snd.on || !snd.c);
}
const empezar = c => {
  snd.start();
  alInicio();
  if (c !== 'pie') ir(c);
  setMode('drive');
  cv.focus({preventScroll: true});
};
$('bPie').onclick = () => empezar('pie');
$('bDrive').onclick = () => {
  empezar('auto');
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
for (const b of document.querySelectorAll('#bar button,#menu button,#uso')) b.addEventListener('click', () => b.blur());
let usoTxt = '';
function avisoUso() {
  let t = '';
  if (jugando()) {
    if (ctl === 'pie') {
      const c = cerca();
      t = c === 'auto' ? 'Subir a la camioneta' : c === 'moto' ? 'Subir a la moto' : '';
    } else if (Math.abs(veh().v) < 0.6) t = 'Bajar';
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
    L = people.map(q => q.w);
  if (enPie()) {
    yo.position.set(pie.x, pie.y, pie.z);
    L.push(yo);
  }
  L.sort((a, b) => a.position.distanceToSquared(p) - b.position.distanceToSquared(p));
  for (let i = 0; i < 3; i++) S.followPerson(i, L[i].position);
  S.followCar(car.p);
  S.followMoto(moto.p, moto.montada ? 1.6 : 1.45, moto.montada ? 1.0 : 0.85);
}
let nf = 0,
  banio = null;
const NADA = {gas: 0, brake: 0, steer: 0, hand: false};
function frame(dt) {
  U.uTime.value += dt;
  const v = veh();
  if (jugando() && ctl !== 'pie') {
    inp.gas = key.KeyW || key.ArrowUp || tch.g ? 1 : 0;
    inp.brake = key.KeyS || key.ArrowDown || tch.b ? 1 : 0;
    inp.steer = (key.KeyA || key.ArrowLeft || tch.l ? 1 : 0) - (key.KeyD || key.ArrowRight || tch.r ? 1 : 0);
    inp.hand = !!key.Space;
  } else if (!jugando()) autopilot();
  const usaAuto = !jugando() || ctl === 'auto';
  if (usaAuto) car.update(dt, inp);
  else if (Math.abs(car.v) > 0.02) car.update(dt, {...NADA, brake: 1});
  else car.sinc(dt);
  if (jugando() && ctl === 'moto') moto.update(dt, inp);
  else if (Math.abs(moto.v) > 0.02) moto.update(dt, {...NADA, brake: 1});
  else moto.sinc(dt);
  if (enPie()) andar(dt);
  const P = enPie() ? pie : v ? v.p : car.p;
  const obs = [
    {x: car.p.x, z: car.p.z, v: car.v, w: 2.0, l: 4.6},
    {x: moto.p.x, z: moto.p.z, v: moto.v, w: 1.0, l: 3.2},
  ];
  if (enPie()) obs.push({x: pie.x, z: pie.z, v: 0, w: 0.55, l: 1.25});
  people.forEach(p => p.update(dt, obs));
  world.casa.update(dt, enPie() || (ctl === 'moto' && jugando() && Math.abs(moto.v) < 3) ? P : {x: 1e4, z: 1e4}, ab =>
    snd.puerta(ab),
  );
  // el cuerpo: piloto, conductor o (a pie) solo su sombra
  const ojo = fp();
  piloto.ver(true);
  if (jugando() && ctl === 'moto') {
    piloto.cuerpo(true);
    piloto.cabeza(!ojo);
    piloto.enMoto(moto, U.uTime.value, ojo ? 0 : orb.a * 0.4);
  } else if (usaAuto) {
    piloto.cuerpo(true);
    piloto.cabeza(!(ojo || (mode !== 'drive' && SHOTS[shot].in)));
    piloto.enAuto(car);
    piloto.casco.visible = false;
  } else {
    piloto.cuerpo(false);
    piloto.cabeza(false);
    piloto.aPie(pie.x, pie.y, pie.z, pie.yaw, pie.v, dt);
  }
  if (v && v.hit > 0.12 && U.uTime.value - lastHit > 0.4) {
    lastHit = U.uTime.value;
    snd.thud(v.hit);
    shake = v.hit;
  }
  camera(dt);
  sombras();
  lod();
  avisoUso();
  const kh = v ? Math.abs(v.v) * 3.6 : 0;
  $('kmh').textContent = Math.round(kh);
  car.tablero(HORA[hour], (ojo && ctl === 'auto') || !jugando());
  moto.tablero(HORA[hour], jugando() && ctl === 'moto');
  const techo = enPie() ? (world.casa.ambiente(pie) ? 'casa' : world.chino.adentro(pie) ? 'chino' : null) : null,
    vol = q => 1 / (1 + Math.max(0, S.cam.position.distanceTo(q.p) - 3) * 0.25);
  snd.update({
    auto: {rpm: car.f.rpm, gas: car.f.gas, on: usaAuto, vol: vol(car)},
    moto: {rpm: moto.f.rpm, gas: moto.f.gas, on: jugando() && ctl === 'moto', vol: vol(moto)},
    v: v ? v.v : mode === 'drive' ? 0 : car.v,
    tipo: jugando() ? ctl : 'auto',
    cabina: (ojo && ctl === 'auto') || (!jugando() && SHOTS[shot].in) ? 1 : 0,
    techo,
    derrape: v && ctl === 'auto' ? sm(Math.abs(car.f.v), 1.0, 3.2) + (inp.hand && Math.abs(car.v) > 4 ? 0.7 : 0) : 0,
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
