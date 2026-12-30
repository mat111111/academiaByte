// HISTORIA: silbarle a la rubia y todo lo que viene después. Es un guion: una lista de escenas, y cada una sabe cuándo termina.
//   silbido -> besos al aire -> EL beso (beso.js, con cámara de cine) y el sape -> compromiso -> carteles (pasan 18 años)
//   -> Benjamín y Sofi estacionan en lo del viejo -> corrida -> fin -> la vida en casa (familia.js)
import * as T from 'three';
import {Person} from './people.js';
import {Piloto} from './piloto.js';
import {Vecino} from './vecino.js';
import {posarBeso, DURA, SAPE} from './beso.js';
import {chocar} from './fisica.js';
import {col} from './world.js';

const V = (x, y, z) => new T.Vector3(x, y, z),
  lim = (x, a, b) => Math.min(b, Math.max(a, x)),
  sua = (a, b, x) => {
    x = lim((x - a) / (b - a), 0, 1);
    return x * x * (3 - 2 * x);
  };
const CARTELES = [
  ['💍', 'Se comprometieron', 2.6],
  ['👶', 'Se casaron, y la cigüeña les trajo a Benjamín', 3.2],
  ['👧', '9 años después la cigüeña volvió a pasar: Sofi', 3],
  ['⏳', 'Y 9 años más tarde…', 2.2],
  ['🚗', 'Benjamín sacó el registro, y Sofi va de copiloto. ¿Dónde estacionan?', 3.6],
];
const PARA = -35.6; // donde frena, justo frente a la casa blanca

// el hijo ya grande: camina, espera y corre
export class Hijo extends Person {
  constructor(gltf, tex, scene, o) {
    for (const a of gltf.animations) {
      const tr = /walk|corre/.test(a.name) && a.tracks.find(t => /^Bip01\.position/.test(t.name));
      if (!tr) continue;
      const n = tr.times.length,
        D = tr.times[n - 1] - tr.times[0],
        q = [0, 1, 2].map(i => tr.values[(n - 1) * 3 + i] - tr.values[i]);
      for (let i = 0; i < n; i++)
        for (let j = 0; j < 3; j++) tr.values[i * 3 + j] -= (q[j] * (tr.times[i] - tr.times[0])) / D;
    }
    super(gltf, tex, scene, {h: 1.78, paso: 1.585, x: 0, z: 0, still: 0, ...o});
    this.trote = this.mix.clipAction(gltf.animations.find(a => a.name === 'corre')).play();
    this.trote.setEffectiveWeight(0);
    this.vc = (this.v * (2.112 / 0.7333)) / (1.585 / 1.0667);
    this.kc = this.kcT = this.sp = 0;
    this.guardar();
  }
  guardar() {
    this.dentro = true;
    this.w.visible = false;
    this.c.x = this.c.z = 1e4;
  }
  aparecer(x, z, yaw) {
    Object.assign(this, {dentro: false, x, z, yaw, sp: 0, arr: 0, vx: 0, vz: 0, y: 0, alto: 1.35});
    this.w.visible = true;
  }
  update(dt, obs) {
    if (this.enCasa) return this.enCasa.posar(this, dt);
    if (this.dentro || !this.trote) return;
    this.kc += (this.kcT - this.kc) * Math.min(1, dt * 7);
    const y = this.yaw;
    super.update(dt, obs); // still está definido: solo anima en el lugar
    this.yaw = y;
    const k = sua(0.08, 0.55, this.sp);
    this.trote.setEffectiveWeight(k * this.kc);
    this.trote.setEffectiveTimeScale(Math.max(0.5, (this.sp * this.v) / this.vc));
    this.walk.setEffectiveWeight(k * (1 - this.kc));
  }
}
for (const m of ['mirar', 'sp0', 'trotar']) Hijo.prototype[m] = Vecino.prototype[m];

// la hermana: nueve años, rubia y con colita. Mismo mecanismo que el hermano con sus propios pasos, que son más cortos
export class Hija extends Hijo {
  constructor(gltf, tex, scene, o) {
    super(gltf, tex, scene, {h: 1.33, paso: 1.187, ...o});
    this.vc = (this.v * (1.728 / 0.7667)) / (1.187 / 1.2);
    this.c.r = 0.24;
    this.c.nena = 1; // la pelota del vecino la ignora (ver fisica.js) y él nunca la corre: solo busca a "presa"
    this.saluda = 0;
  }
  update(dt, obs) {
    super.update(dt, obs);
    if (this.dentro || this.enCasa || !(this.saluda > 0)) return;
    // la manito en alto, de lado a lado
    this.saluda -= dt;
    const a = this.act,
      w = sua(0, 0.3, this.saluda);
    a.empezar();
    a.ejes(this.yaw);
    const h = a.pos('R_Hand'),
      m = a
        .pos('Head')
        .addScaledVector(a.X, -0.24 + Math.sin(this.saluda * 11) * 0.09)
        .addScaledVector(a.Z, 0.1)
        .add(V(0, 0.17, 0));
    a.dos(
      'R_UpperArm',
      'R_Forearm',
      'R_Hand',
      h.lerp(m, w),
      a.X.clone()
        .multiplyScalar(-1)
        .add(V(0, -0.5, 0)),
    );
    a.apunta(
      a.B.R_Hand,
      a.B.R_Finger2,
      a
        .pos('R_Hand')
        .add(V(0, 0.1, 0))
        .addScaledVector(a.X, -Math.sin(this.saluda * 11) * 0.04),
    );
  }
}

// gestos con las manos de una de las chicas: se calculan encima de su animación
class Gestos {
  constructor(q) {
    this.q = q;
    this.B = {};
    q.g.traverse(b => {
      if (/^Bip01/.test(b.name)) this.B[b.name.replace(/^Bip01_?/, '')] = b;
    });
  }
  // k: 0 mano en la boca, 1 brazo estirado hacia vos; w: cuánto pesa el gesto sobre la animación
  beso(k, w, manos = 1) {
    const {q} = this,
      s = Math.sin(q.yaw),
      c = Math.cos(q.yaw);
    q.w.updateMatrixWorld(true);
    const b = this.pos('MUpperLip', V(0, 0, 0));
    for (const [L, g] of manos > 1
      ? [
          ['R', -1],
          ['L', 1],
        ]
      : [['R', -1]]) {
      const boca = b.clone().add(V(s * 0.075 + c * g * 0.045 * manos, -0.135, c * 0.075 - s * g * 0.045 * manos)),
        lejos = b.clone().add(V(s * 0.52 + c * g * 0.14, -0.2, c * 0.52 - s * g * 0.14)),
        h = this.pos(L + '_Hand', V(0, 0, 0));
      this.dos(
        L + '_UpperArm',
        L + '_Forearm',
        L + '_Hand',
        h.lerp(boca.lerp(lejos, k), w),
        V(c * g * 0.8, -0.8, -s * g * 0.8).normalize(),
      );
      // la palma mira hacia arriba y los dedos hacia la boca
      const m = this.B[L + '_Hand'],
        p = this.pos(L + '_Hand', V(0, 0, 0)),
        d = this.pos(L + '_Finger2', V(0, 0, 0))
          .sub(p)
          .normalize(),
        o = V(s * k, 1 - 0.55 * k, c * k).normalize(),
        r = new T.Quaternion().setFromUnitVectors(d, o);
      this.giro(m, new T.Quaternion().slerp(r, w));
    }
  }
}
for (const m of ['pos', 'giro', 'eje', 'apunta', 'dos']) Gestos.prototype[m] = Piloto.prototype[m];

class Corazones {
  constructor(scene) {
    const f = new T.Shape();
    f.moveTo(0, -0.5);
    f.bezierCurveTo(-0.75, 0, -0.5, 0.55, -0.2, 0.5);
    f.bezierCurveTo(-0.05, 0.47, 0, 0.36, 0, 0.27);
    f.bezierCurveTo(0, 0.36, 0.05, 0.47, 0.2, 0.5);
    f.bezierCurveTo(0.5, 0.55, 0.75, 0, 0, -0.5);
    this.n = 60;
    this.m = new T.InstancedMesh(
      new T.ShapeGeometry(f, 10),
      new T.MeshBasicMaterial({color: 0xffffff, side: T.DoubleSide, fog: false}),
      this.n,
    );
    this.m.frustumCulled = false;
    this.L = [];
    this.i = 0;
    this.m.setColorAt(0, new T.Color());
    this.m.visible = false;
    scene.add(this.m);
  }
  tirar(p, v, n = 1, ab = 0.2, tam = 1) {
    for (let i = 0; i < n; i++) {
      const r = () => Math.random() - 0.5;
      this.L[this.i] = {
        p: p.clone().add(V(r() * ab, r() * ab, r() * ab)),
        v: v.clone().add(V(r() * ab * 3, r() * ab * 2, r() * ab * 3)),
        t: -i * 0.03,
        d: 1.8 + Math.random(),
        s: (0.07 + Math.random() * 0.06) * tam,
        f: Math.random() * 6,
      };
      this.m.setColorAt(this.i, new T.Color(0.8, 0.008 + Math.random() * 0.03, 0.02 + Math.random() * 0.05));
      this.i = (this.i + 1) % this.n;
    }
    this.m.instanceColor.needsUpdate = true;
    this.m.visible = true;
  }
  update(dt, cam) {
    if (!this.m.visible) return;
    const M = new T.Matrix4(),
      e = V(0, 0, 0);
    let viva = 0;
    for (let i = 0; i < this.n; i++) {
      const q = this.L[i];
      let s = 0;
      if (q && q.t < q.d) {
        viva++;
        q.t += dt;
        if (q.t > 0) {
          q.p.addScaledVector(q.v, dt);
          q.v.multiplyScalar(Math.max(0, 1 - dt * 0.8));
          q.v.y += dt * 0.25;
          s = q.s * sua(0, 0.2, q.t) * (1 - sua(q.d - 0.5, q.d, q.t)) * (1 + 0.12 * Math.sin(q.t * 9 + q.f));
        }
      }
      M.compose(q ? q.p : e, cam.quaternion, V(s, s, s));
      this.m.setMatrixAt(i, M);
    }
    this.m.instanceMatrix.needsUpdate = true;
    if (!viva) this.m.visible = false;
  }
}

// ---------- cámara de cine para el beso ----------
// cada toma: [desde, hasta, lado (1: a la derecha de él), ángulo de a a b, distancia de a a b, altura respecto de los labios, dónde mira, lente]
const TOMAS = [
  [0, 1.95, 1, [0.42, 0.14], [2.5, 1.95], [-0.16, -0.06], [-0.2, -0.1], 36],
  [1.95, 4.4, 1, [-0.2, 0.24], [1.16, 1.02], [0.05, 0.02], [0, 0], 29],
  [4.4, 6.2, -1, [0.22, -0.2], [1.16, 1.06], [0.03, 0.06], [0, 0], 29],
  [6.2, DURA, 1, [0.34, 0.1], [2.3, 2.05], [-0.1, -0.12], [-0.22, -0.2], 36],
];
// cuánto lugar libre hay desde P en una dirección, hasta R metros
function libre(P, a, R, yo) {
  const s = Math.sin(a),
    c = Math.cos(a);
  for (let r = 0.55; r < R; r += 0.1) {
    const [x, z] = chocar(P.x + s * r, P.z + c * r, 0.13, yo);
    if (x || z) return r - 0.1;
  }
  return R;
}

export class Historia {
  // al: lo que necesita del juego (pie, say, snd, adoptar, flota, moto, parados, vecino, soltar)
  constructor(scene, chicas, hijo, nena, familia, al) {
    Object.assign(this, {chicas, hijo, nena, familia, al});
    this.cor = new Corazones(scene);
    this.est = 'nada';
    this.t = 0;
    this.pausa = 0;
    const d = (this.div = document.createElement('div'));
    d.style.cssText =
      'position:fixed;inset:0;z-index:4;background:#000;color:#fff;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:18px;padding:24px;text-align:center;opacity:0;pointer-events:none;transition:opacity .6s;font-weight:600;font-size:clamp(20px,3.4vw,40px);line-height:1.25';
    this.ico = document.createElement('div');
    this.ico.style.fontSize = '1.9em';
    this.txt = document.createElement('div');
    d.append(this.ico, this.txt);
    // franjas negras de cine, con los subtítulos en la de abajo
    this.franjas = [0, 1].map(i => {
      const f = document.createElement('div');
      f.style.cssText = `position:fixed;left:0;right:0;${i ? 'bottom' : 'top'}:0;height:0;z-index:3;background:#000;color:#fff;overflow:hidden;pointer-events:none;transition:height .5s ease;display:flex;align-items:center;justify-content:center;text-align:center;padding:0 16px;font-weight:600;font-size:clamp(16px,2.3vw,26px);line-height:1.2`;
      document.body.append(f);
      return f;
    });
    document.body.append(d);
  }
  get activa() {
    return this.est !== 'nada';
  }
  get quieto() {
    return this.est === 'beso' || this.est === 'negro' || this.est === 'fin';
  } // durante el beso y los carteles no te movés
  // a quién corre el viejo: a Benjamín, cuando está abajo del auto. A Sofi, nunca
  get presa() {
    return /baja|huye|sube/.test(this.est) && !this.hijo.dentro ? this.hijo : null;
  }
  pasar(e) {
    this.est = e;
    this.t = 0;
    this.n = 0;
  }
  // la chica más cercana que tenés adelante
  aQuien(p) {
    if (this.est !== 'nada' || this.pausa > 0) return null;
    let q = null,
      m = 13;
    for (const c of this.chicas) {
      if (c.enCasa) continue;
      const dx = c.x - p.x,
        dz = c.z - p.z,
        d = Math.hypot(dx, dz);
      if (d < m && (dx * Math.sin(p.yaw) + dz * Math.cos(p.yaw)) / d > 0.72) [q, m] = [c, d];
    }
    return q;
  }
  // qué se puede hacer ahora con ella, si está al alcance de la mano y no hay una reja en el medio
  accion(p) {
    const e = this.est,
      c = this.ella;
    if (e !== 'espera' && e !== 'anillo') return null;
    const y = Math.atan2(c.x - p.x, c.z - p.z),
      d = Math.hypot(c.x - p.x, c.z - p.z);
    if (d > 3.2 || libre(p, y, d - 0.3, c.c) < d - 0.45) return null;
    return e === 'espera'
      ? {t: 'Darle un beso', f: () => this.besar()}
      : {t: 'Pedirle casamiento', f: () => this.pedir()};
  }
  di(q, txt, ms) {
    const nena = q === this.nena,
      n = q === this.hijo ? 'Benjamín' : nena ? 'Sofi' : 'Rubia';
    q.cara.habla = 0.4 + txt.length * 0.055;
    if (this.est === 'beso') this.franjas[1].textContent = `${n}: ${txt}`;
    else this.al.say(`${n}: ${txt}`, ms ?? 1400 + txt.length * 45);
    this.al.snd.voz(txt, 0.95, q === this.hijo ? 1.05 : nena ? 1.75 : 1.2, q !== this.hijo);
  }
  silbar(c) {
    this.al.snd.silbido();
    if (this.familia.hay) return this.caradura(c);
    this.ella = c;
    this.gestos = c.gestos ??= new Gestos(c);
    this.pasar('besa');
  }
  // casado y silbando por ahí
  caradura(c) {
    const {al, familia} = this;
    this.pausa = 9;
    c.mira = al.pie;
    setTimeout(() => {
      al.say('Rubia: ¿Y ese anillo? ¡Caradura!', 2400);
      c.cara.enojo = 0.8;
      c.cara.habla = 1.6;
      al.snd.voz('¿Y ese anillo? ¡Caradura!', 0.95, 1.2, true);
    }, 1300);
    setTimeout(() => {
      al.say('Tu señora, desde la ventana: ¡¡TE ESTOY VIENDO, EH!!', 3200);
      al.snd.voz('¡Te estoy viendo, eh!', 0.8, 1.1, true);
      c.mira = null;
      c.cara.enojo = 0;
    }, 4300);
    familia.vio = 1;
  }
  // ---------- el beso ----------
  besar() {
    const {al, ella} = this,
      p = al.pie,
      y0 = Math.atan2(ella.x - p.x, ella.z - p.z);
    // se elige cómo pararse: lo más parecido a como estaban, pero con lugar para la cámara a los dos lados
    let m = null;
    for (let i = 0; i < 19; i++) {
      const g = Math.ceil(i / 2) * (i % 2 ? 1 : -1) * 0.349,
        y = y0 + g,
        s = Math.sin(y),
        c = Math.cos(y),
        P = V(ella.x - s * 0.475, ella.w.position.y, ella.z - c * 0.475),
        [a, b] = chocar(ella.x - s * 0.95, ella.z - c * 0.95, 0.26, ella.c);
      if (a || b) continue;
      const der = y - Math.PI / 2, // la derecha de él
        L1 = Math.min(...[-0.2, 0.1, 0.4].map(q => libre(P, der + q, 2.6, ella.c))),
        L2 = Math.min(...[-0.2, 0.2].map(q => libre(P, der + Math.PI + q, 1.3, ella.c))),
        n = L1 / 2.6 + (0.5 * L2) / 1.3 - Math.abs(g) * 0.07;
      if (!m || n > m.n) m = {n, y, P, d: V(s, 0, c), L: {1: L1, [-1]: L2}};
    }
    if (!m) {
      al.say('Acá no hay lugar. Esperá que camine unos pasos.', 2200);
      return;
    }
    this.b = {...m, toma: null, M: V(m.P.x, m.P.y + 1.55, m.P.z)};
    Object.assign(p, {vx: 0, vz: 0, v: 0, to: null});
    ella.mira = {x: m.P.x - m.d.x * 3, z: m.P.z - m.d.z * 3};
    if (ella.anteojos) ella.anteojos.visible = false;
    if (ella.phone) ella.phone.visible = false;
    this.franjas.forEach(f => (f.style.height = '11%'));
    this.franjas[1].textContent = '';
    al.snd.musica();
    al.cine(true);
    this.pasar('beso');
  }
  // los dos cuerpos, después de que sus animaciones los movieron
  posar(pil, dt) {
    const {b, ella} = this;
    b.M = posarBeso(pil.act, ella.act, b.P, b.d, this.t);
    pil.cara.update(dt);
    ella.cara.update(0);
  }
  camara(cam, dt) {
    if (this.est !== 'beso') return false;
    const {b, t} = this,
      q = TOMAS.find(q => t < q[1]) ?? TOMAS.at(-1),
      [t0, t1, lado, A, D, H, Y, f] = q,
      u = lim((t - t0) / (t1 - t0), 0, 1),
      k = u * u * (3 - 2 * u) * 0.5 + u * 0.5,
      z = L => L[0] + (L[1] - L[0]) * k,
      // si no entra la distancia ideal, se acerca y abre la lente para que el cuadro quede igual
      cabe = Math.min(1, b.L[lado] / Math.max(...D)),
      a = b.y - (Math.PI / 2) * lado + z(A) * lado,
      r = z(D) * cabe,
      as = innerWidth / innerHeight,
      an = as < 1.25 ? 1.25 / as : 1;
    if (b.toma !== q) {
      b.toma = q;
      this.al.corte();
      b.L0 = b.M.clone();
    }
    // respira como una cámara en mano, apenas; y sigue a los labios con un poco de retraso
    b.L0.lerp(b.M, 1 - Math.exp(-dt * 6));
    cam.up.set(0, 1, 0);
    cam.position.set(
      b.P.x + Math.sin(a) * r + Math.sin(t * 0.9) * 0.006,
      b.M.y + z(H) + Math.sin(t * 1.3 + 1) * 0.004,
      b.P.z + Math.cos(a) * r,
    );
    cam.lookAt(b.P.x + (b.L0.x - b.P.x) * 0.5, b.L0.y + z(Y), b.P.z + (b.L0.z - b.P.z) * 0.5);
    const fv = Math.min(84, (2 * Math.atan((Math.tan((f * Math.PI) / 360) * an) / cabe) * 180) / Math.PI);
    if (Math.abs(cam.fov - fv) > 0.01) {
      cam.fov = fv;
      cam.updateProjectionMatrix();
    }
    this.al.lente(6, r);
    return true;
  }
  finBeso() {
    const {al, ella, b} = this,
      p = al.pie;
    al.lente(1, 0);
    al.cine(false);
    this.franjas.forEach(f => (f.style.height = 0));
    this.franjas[1].textContent = '';
    if (ella.anteojos) ella.anteojos.visible = true;
    if (ella.phone) ella.phone.visible = true;
    Object.assign(ella.cara, {parpado: 0, trompa: 0, boca: 0, sorpresa: 0, enojo: 0, sonrisa: 0.35});
    Object.assign(p, {x: b.P.x - b.d.x * 0.52, z: b.P.z - b.d.z * 0.52, yaw: b.y, my: b.y, pit: -0.03, mp: -0.03});
    Object.assign(ella, {x: b.P.x + b.d.x * 0.34, z: b.P.z + b.d.z * 0.34, yaw: b.y + Math.PI});
    ella.act.limpiar();
    ella.w.rotation.set(0, ella.yaw, 0);
    ella.mira = p;
    this.b = null;
    al.corte();
  }
  pedir() {
    this.al.snd.campanas();
    this.di(this.ella, '¡¡Sí, quiero!!', 2600);
    this.ella.cara.sonrisa = 1;
    this.cor.tirar(this.cara(), V(0, 0.9, 0), 46, 0.9);
    this.pasar('acepta');
  }
  cara() {
    return V(this.ella.x, this.ella.w.position.y + 1.5, this.ella.z);
  }
  cartel(q) {
    if (!q) return (this.div.style.opacity = 0);
    this.ico.textContent = q[0];
    this.txt.textContent = q[1];
    this.div.style.opacity = 1;
  }
  // mientras la pantalla está en negro se arma la escena: vos y ella enfrente, y el auto en la esquina
  preparar() {
    const {al, ella, hijo} = this,
      p = al.pie;
    al.despejar();
    const e = al.parados.filter(q => !q.adoptado && q.tipo === 'hatch').sort((a, b) => b.z - a.z)[0];
    this.auto = e ? al.adoptar(e) : (al.flota.find(c => c !== al.auto()) ?? al.flota[1]);
    this.auto.piloteado = {gas: 0, brake: 0, steer: 0, hand: false};
    this.auto.f.poner(1.5, -9, Math.PI);
    this.auto.sinc(0);
    Object.assign(p, {x: -1.5, z: -28.6, yaw: 2.5, my: 2.5, pit: -0.02, mp: -0.02, vx: 0, vz: 0, to: null});
    Object.assign(ella, {x: -2.1, z: -30.2, yaw: 2.2, sp: 0});
    ella.mira = this.auto.p;
    ella.cara.sonrisa = 0.3;
    this.casados = true;
    hijo.guardar();
    this.nena.guardar();
  }
  terminar() {
    const {al} = this;
    if (this.auto) {
      this.auto.piloteado = null;
      this.auto.manejado = 0;
      this.auto.f.poner(...this.auto.casa);
      this.auto.sinc(0);
      this.auto = null;
    }
    if (this.b) this.finBeso();
    al.snd.callar();
    if (this.ella) {
      this.ella.mira = null;
      this.ella.cara.sonrisa = 0;
    }
    this.hijo.guardar();
    this.nena.guardar();
    // si llegaron a casarse, ella y Sofi se quedan a vivir en la casa
    if (this.casados) this.familia.casar(this.ella);
    this.casados = false;
    this.cartel(null);
    this.pausa = 6;
    this.pasar('nada');
    al.listo();
  }
  update(dt, cam) {
    this.cor.update(dt, cam);
    this.pausa = Math.max(0, this.pausa - dt);
    if (this.est === 'nada') return;
    const {al, ella, hijo, nena} = this,
      t0 = this.t,
      pie = al.pie;
    this.t += dt;
    const pasa = q => t0 < q && this.t >= q;
    if (this.est === 'besa') {
      if (pasa(0.55)) ella.mira = pie;
      if (pasa(1.5)) this.di(ella, '¡Ay, qué atrevido! Muac, muac…', 2600);
      // cada beso dura 1,2 s: mano a la boca, y lo sopla
      const u = this.t - 1.6,
        i = Math.floor(u / 1.2);
      if (u > 0 && i < 4) {
        const f = u - i * 1.2,
          w = (i ? 1 : sua(0, 0.3, u)) * (i === 3 ? 1 - sua(0.85, 1.2, f) : 1);
        this.g = [sua(0.48, 0.75, f) * (1 - sua(0.95, 1.2, f)), w, 1];
        if (this.n === i && f > 0.52) {
          this.n++;
          al.snd.beso();
          const c = this.cara();
          this.cor.tirar(
            c,
            V(pie.x, pie.y + 1.6, pie.z)
              .sub(c)
              .multiplyScalar(0.62),
            5,
            0.12,
          );
        }
      }
      if (this.t > 6.5) {
        ella.cara.sonrisa = 0.6;
        this.di(ella, 'Vení, dame uno de verdad.', 2400);
        setTimeout(() => this.est === 'espera' && al.say('Acercate y apretá E para darle un beso.', 4600), 2500);
        this.pasar('espera');
      }
    } else if (this.est === 'espera' || this.est === 'anillo') {
      if (this.t > 40 || Math.hypot(ella.x - pie.x, ella.z - pie.z) > 25) {
        this.di(ella, 'Bueno… vos te lo perdés.', 2600);
        this.terminar();
      }
    } else if (this.est === 'beso') {
      const M = this.b.M;
      for (const q of [2.02, 3.1, 4.95, 5.8]) if (pasa(q)) al.snd.beso(q === 2.02 ? 0.8 : 0.45);
      for (const q of [2.4, 3.3, 5.1, 5.9])
        if (pasa(q)) this.cor.tirar(M.clone().add(V(0, 0.2, 0)), V(0, 0.3, 0), 3, 0.34, 0.3);
      // la mano empieza a bajar y…
      if (pasa(7.25)) al.snd.rayon();
      if (pasa(SAPE)) {
        al.snd.sape();
        al.sacudir(0.35);
      }
      if (pasa(SAPE + 0.55)) this.di(ella, '¡Epa! Esa mano, campeón… primero el anillo.');
      if (this.t > DURA) {
        this.finBeso();
        this.pasar('anillo');
        al.say('Ya la escuchaste. E para pedirle casamiento.', 5000);
      }
    } else if (this.est === 'acepta') {
      this.g = [0, sua(0, 0.3, this.t), 2]; // las dos manos a la cara
      if (pasa(1)) this.cor.tirar(this.cara(), V(0, 1.1, 0), 14, 1.2);
      if (this.t > 2.6) this.pasar('negro');
    } else if (this.est === 'negro') {
      let a = 0;
      for (const [i, q] of CARTELES.entries()) {
        if (t0 <= a && this.t > a) {
          this.cartel(q);
          if (i === 1) al.snd.llanto();
          if (i === 2) this.armar = this.t + 0.8;
        }
        a += q[2];
      }
      if (this.armar && this.t > this.armar) {
        this.armar = 0;
        this.preparar();
      }
      if (this.t > a) {
        this.cartel(null);
        this.di(ella, '¡Mirá, ahí vienen Benja y Sofi con el auto!', 3000);
        this.pasar('llega');
      }
    } else if (this.est === 'llega') this.llega(dt);
    else if (this.est === 'baja') {
      if (pasa(0.6)) {
        const p = this.auto.p;
        al.snd.puerta(true);
        hijo.aparecer(p.x - 1.6, p.z, -Math.PI / 2);
        ella.mira = hijo;
      }
      if (pasa(1)) {
        const p = this.auto.p;
        nena.aparecer(p.x + 1.55, p.z + 0.2, Math.PI / 2);
        nena.cara.sonrisa = 0.8;
        this.pn = 0;
      }
      if (this.t > 1.1) this.sigue(nena, this.vuelta(), dt, 1.9, () => this.quietita(dt));
      if (pasa(4.6)) {
        nena.saluda = 2.6;
        this.di(nena, '¡Hola, pa! ¡Hola, ma!', 1900);
      }
      if (this.t > 0.7) {
        if (!this.lejos) {
          const d = Math.hypot(0.3 - hijo.x, -32.6 - hijo.z);
          if (d > 0.4 && this.t < 5) hijo.trotar(0.3, -32.6, dt, 1.45);
          else this.lejos = true;
        } else this.freno(dt);
        if (this.lejos)
          hijo.mirar(
            al.vecino.dentro ? pie.x - hijo.x : al.vecino.x - hijo.x,
            al.vecino.dentro ? pie.z - hijo.z : al.vecino.z - hijo.z,
            dt,
          );
      }
      if (pasa(1.4)) this.di(hijo, '¡Hola, viejos! Lo dejo acá un toque, ¿eh?', 2800);
      if (al.vecino.est === 'corre' || this.t > 32) {
        this.di(hijo, '¡Uy, no! ¡Pará, abuelo, pará!', 2300);
        this.lejos = false;
        nena.saluda = 0;
        this.pasar('huye');
      }
    } else if (this.est === 'huye') {
      // da vueltas por la calle con el viejo atrás, hasta que puede volver al auto
      const R = [
          [0.9, -43],
          [-0.6, -42],
          [-0.4, -32],
          [1.2, -31.4],
        ],
        q = R[this.n % 4];
      if (hijo.trotar(q[0], q[1], dt, 4.1) < 0.7) this.n++;
      this.escolta(dt);
      if (pasa(2.4)) this.di(nena, '¡Corré, Benja, corré! ¡Ja, ja, ja!', 2200);
      if (pasa(7.6)) this.di(nena, '¡No nos agarra! ¡No nos agarra!', 2200);
      if (this.t > 13) {
        this.pn = 0;
        this.pasar('sube');
      }
    } else if (this.est === 'sube') {
      const p = this.auto.p;
      if (!nena.dentro)
        this.sigue(
          nena,
          this.vuelta()
            .reverse()
            .concat([[p.x + 1.5, p.z]]),
          dt,
          4.6,
          () => {
            al.snd.puerta(false);
            nena.guardar();
          },
        );
      if (!hijo.dentro && hijo.trotar(p.x - 1.5, p.z, dt, 4.3) < 0.6) {
        al.snd.puerta(false);
        hijo.guardar();
      }
      if ((hijo.dentro && nena.dentro) || this.t > 9) {
        hijo.guardar();
        nena.guardar();
        ella.mira = this.auto.p;
        this.di(ella, 'Igualitos al padre…', 3000);
        this.auto.piloteado = {gas: 0, brake: 0, steer: 0, hand: false};
        al.listo();
        this.pasar('raja');
      }
    } else if (this.est === 'raja') {
      const i = (this.auto.piloteado ??= {gas: 0, brake: 0, steer: 0, hand: false});
      i.gas = this.t > 0.5 && Math.abs(this.auto.v) < 9 ? 1 : 0;
      this.timon(1.1, i);
      if (this.t > 3.4 || this.auto.p.z < -52) {
        this.auto.piloteado = null;
        this.auto.f.u = 0;
        this.cartel(['🏁', 'Y así Benjamín aprendió a estacionar en otra cuadra. Ella y Sofi ya están en casa.', 0]);
        this.pasar('fin');
      }
    } else if (this.est === 'fin') {
      if (this.t > 4) {
        this.terminar();
        al.aCasa();
      }
    }
  }
  // el camino de Sofi para rodear el auto por atrás, de la puerta del acompañante a la vereda de enfrente
  vuelta() {
    const p = this.auto.p;
    return [
      [p.x + 1.45, p.z + 3],
      [p.x - 0.9, p.z + 3.3],
      [1.35, -31.6],
    ];
  }
  // recorre una lista de puntos; al llegar al último, fin()
  sigue(q, L, dt, vel, fin) {
    const w = L[this.pn];
    if (!w) return fin();
    if (q.trotar(w[0], w[1], dt, vel) < (this.pn === L.length - 1 ? 0.45 : 0.6)) this.pn++;
  }
  // en la corrida Sofi va siempre del otro lado: con el hermano en el medio, el viejo ni se le acerca
  escolta(dt) {
    const {nena: q, hijo: h, al} = this,
      v = al.vecino,
      ux = h.x - v.x,
      uz = h.z - v.z,
      l = Math.hypot(ux, uz) || 1,
      s = Math.sin(0.55),
      c = Math.cos(0.55),
      x = h.x + ((ux * c - uz * s) / l) * 1.9,
      z = h.z + ((ux * s + uz * c) / l) * 1.9,
      d = Math.hypot(x - q.x, z - q.z);
    if (q.dentro) return;
    if (d > 0.4) q.trotar(x, z, dt, Math.min(5.3, 1.2 + d * 2.6));
    else this.quietita(dt);
  }
  // Sofi parada al lado del hermano, mirando a los padres (o al viejo, si salió)
  quietita(dt) {
    const {nena: q, al} = this,
      o = al.vecino.dentro || q.saluda > 0 ? al.pie : al.vecino;
    q.sp *= Math.exp(-dt * 9);
    q.arr = 0;
    q.kcT = 0;
    q.mirar(o.x - q.x, o.z - q.z, dt);
  }
  freno(dt) {
    this.hijo.sp *= Math.exp(-dt * 9);
    this.hijo.arr = 0;
    this.hijo.kcT = 0;
  }
  timon(tx, i) {
    const a = this.auto;
    let e = Math.atan2(tx - a.p.x, -6) - a.f.yaw;
    e = Math.atan2(Math.sin(e), Math.cos(e));
    i.steer = lim(e * 3, -1, 1);
  }
  // maneja solo: esquiva lo estacionado y se arrima al frente del viejo
  llega(dt) {
    const a = this.auto,
      i = a.piloteado,
      f = a.p.z - PARA;
    let x = f < 11 ? 3.05 : 1.5;
    for (const b of col.b) {
      if (b === a.box || b.z1 < a.p.z - 9 || b.z0 > a.p.z + 3 || b.z1 < PARA - 2.6) continue;
      const m = (b.x0 + b.x1) / 2;
      if (Math.abs(m) > 3.6) continue;
      x = m > 0 ? Math.min(x, b.x0 - 1.4) : Math.max(x, b.x1 + 1.4);
    }
    this.timon(x, i);
    const v = Math.min(6.5, Math.sqrt(Math.max(0, 2 * 1.9 * (f - 0.1))));
    i.gas = a.v < v - 0.2 ? Math.min(1, (v - a.v) * 0.6 + 0.1) : 0;
    i.brake = a.v > v + 0.25 || f < 0.3 ? 0.5 : 0;
    if ((f < 0.5 && Math.abs(a.v) < 0.25) || this.t > 16) {
      a.piloteado = null; // queda estacionado de verdad (con el freno apretado y parado, el auto entendería marcha atrás)
      a.f.u = a.f.v = a.f.r = 0;
      a.manejado = 1;
      this.lejos = false;
      this.al.listo(); // ya quieto, su sombra pasa a la fija
      this.pasar('baja');
    }
  }
  // después de que las animaciones movieron a la gente
  gesto() {
    if (!this.ella || !this.g) return;
    if (this.est === 'besa' || this.est === 'acepta') this.gestos.beso(...this.g);
    else this.g = null;
  }
}
