// VEHÍCULOS DE CUATRO RUEDAS: la misma clase arma la camioneta (suv.js), el sedán (sedan.js) y la pickup (pickup.js).
// Lo único que cambia entre ellos es la ficha de abajo: carrocería, cabina, medidas y datos para la física.
import * as T from 'three';
import {TEX, patch} from './mats.js';
import {U} from './render.js';
import * as SUV from './suv.js';
import * as SED from './sedan.js';
import * as PIC from './pickup.js';
import * as TOK from './tokio.js';
import {spec, buildAutito, wheel} from './autos.js';
import {deformable, preparar, Dano} from './dano.js';
import {Tuning} from './tuning.js';
import {buildCabina, adaptarCabina, OJO} from './cabina.js';
import {FisAuto, simular} from './fisica.js';

export const PAINTS = {
  carbon: ['Negro metalizado', [0.008, 0.009, 0.011], 0.5],
  azul: ['Azul noche', [0.006, 0.022, 0.08], 0.55],
  blanco: ['Blanco perlado', [0.72, 0.72, 0.7], 0.12],
  gris: ['Gris grafito', [0.1, 0.105, 0.11], 0.85],
  rojo: ['Rojo cereza', [0.3, 0.01, 0.014], 0.7],
  verde: ['Verde inglés', [0.003, 0.03, 0.016], 0.6],
  acero: ['Azul acero', [0.012, 0.035, 0.075], 0.6],
  naranja: ['Naranja fuego', [0.62, 0.13, 0.008], 0.35],
  uva: ['Violeta', [0.075, 0.012, 0.19], 0.7],
};
const autito = (nombre, subir, k, DIM, cabina, fisica, x) => ({
  nombre,
  subir,
  mod: {DIM, Q: spec(k)},
  armar: (M, placa, d) => buildAutito(k, M, d),
  color: null,
  tono: 1,
  son: 'l4',
  cabina,
  fisica,
  ...x,
});
// fisica: m masa (kg), Iz inercia de giro, a y b distancia del centro de masa a cada eje, h su altura, tq fuerza del motor,
// ks hasta dónde estira las vueltas, P potencia (W), tf parte de la tracción que va adelante, ag agarre de las cubiertas
export const FICHAS = {
  suv: {
    nombre: 'Camioneta',
    subir: 'Subir a la camioneta',
    mod: SUV,
    armar: SUV.buildSUV,
    ojo: OJO,
    color: 'azul',
    esp: [0.212, 0.136],
    luz: [0.7, 0.9, 2.38],
    largo: 2.46,
    ancho: 1.0,
    capo: 1.46,
    tono: 1,
    son: 'l6',
    escapes: [
      [-0.66, 0.42, -2.49],
      [0.66, 0.42, -2.49],
    ],
    taller: {llanta: 'negro', alto: 'baja', vidrio: 'polar', escape: 'corsa', kit: 'si'},
    fisica: {},
  },
  sedan: {
    nombre: 'Sedán',
    subir: 'Subir al sedán',
    mod: SED,
    armar: SED.buildSedan,
    ojo: SED.OJO,
    color: 'verde',
    esp: [0.19, 0.108],
    luz: [0.7, 0.7, 2.26],
    largo: 2.44,
    ancho: 0.94,
    capo: 1.2,
    baja: -0.028,
    tono: 1.22,
    son: 'l6t',
    escapes: [
      [-0.62, 0.293, -2.42],
      [0.62, 0.293, -2.42],
    ],
    taller: {
      llanta: 'oro',
      alto: 'baja',
      neon: 'violeta',
      vidrio: 'polar',
      escape: 'corsa',
      vinilo: 'franjas',
      kit: 'si',
    },
    vinC: [0.75, 0.6, 0.3],
    via: 0.795,
    cabina: {k: [0.96, 0.865, 0.97], y: -0.055, atras: 0.93, techo: [-0.92, 0.17]},
    fisica: {
      m: 1750,
      Iz: 2900,
      a: 1.36,
      b: 1.5,
      h: 0.5,
      tq: 1.22,
      ks: 1.1,
      P: 370e3,
      tf: 0,
      ag: 1.1,
      M: 1520,
      k: 44e3,
      c: 4.7e3,
      tope: [1.42, 0.95],
    },
  },
  pickup: {
    nombre: 'Pickup',
    subir: 'Subir a la pickup',
    mod: PIC,
    armar: PIC.buildPickup,
    ojo: PIC.OJO,
    color: 'acero',
    esp: [0.205, 0.165],
    luz: [0.75, 0.93, 2.6],
    largo: 2.8,
    ancho: 0.97,
    capo: 1.55,
    tono: 0.82,
    son: 'diesel',
    escapes: [[-0.62, 0.44, -2.74]],
    trabajo: true,
    taller: {llanta: 'negro', alto: 'alta', vidrio: 'polar', escape: 'corsa', kit: 'si'},
    vinC: [0.5, 0.5, 0.52],
    via: 0.82,
    cabina: {k: [0.95, 1.03, 1], y: 0.02, atras: 0.67, corte: -1.05, flanco: -0.9},
    fisica: {
      m: 2150,
      Iz: 4900,
      a: 1.58,
      b: 1.69,
      h: 0.74,
      tq: 1.02,
      ks: 0.68,
      P: 150e3,
      tf: 0,
      ag: 0.94,
      M: 1900,
      k: 36e3,
      c: 4.3e3,
      tope: [1.72, 0.96],
    },
  },
  tokio: {
    nombre: 'El escondido',
    subir: 'Subir al escondido',
    mod: TOK,
    armar: TOK.buildTokio,
    ojo: TOK.OJO,
    color: 'uva',
    esp: [0.19, 0.108],
    luz: [0.68, 0.62, 2.14],
    largo: 2.28,
    ancho: 0.96,
    capo: 1.12,
    tono: 1.15,
    son: 'l4t',
    via: 0.83,
    escapes: [[-0.52, 0.27, -2.29]],
    rCano: 0.066,
    loco: true, // petardea todo el tiempo
    vinC: [0.05, 0.75, 0.95],
    taller: {llanta: 'blanco', alto: 'baja', neon: 'azul', vidrio: 'polar', escape: 'corsa', vinilo: 'onda', kit: 'si'},
    cabina: {k: [0.94, 0.8, 0.93], y: -0.114, atras: 0.8, techo: [-0.8, 0.1], corte: -1.12},
    fisica: {
      m: 1290,
      Iz: 2050,
      a: 1.26,
      b: 1.34,
      h: 0.44,
      tq: 1.12,
      ks: 1.32,
      P: 385e3,
      tf: 0.12,
      ag: 1.17,
      M: 1120,
      k: 40e3,
      c: 4e3,
      tope: [1.3, 0.93],
    },
  },
  hatch: autito(
    'Auto estacionado',
    'Subir a este auto',
    'hatch',
    {front: 1.22, rear: -1.25, track: 0.725, r: 0.3},
    {k: [0.85, 0.92, 0.9], y: -0.124, atras: 0.82, techo: [-1.4, 0.02]},
    {
      m: 1080,
      Iz: 1650,
      a: 1.08,
      b: 1.39,
      h: 0.53,
      tq: 0.3,
      ks: 1.02,
      P: 66e3,
      tf: 1,
      ag: 0.92,
      M: 940,
      k: 23e3,
      c: 2.5e3,
      tope: [1.14, 0.84],
    },
    {
      ojo: new T.Vector3(0.327, 1.187, -0.18),
      esp: [0.155, 0.098],
      luz: [0.58, 0.64, 1.9],
      largo: 1.98,
      ancho: 0.84,
      capo: 1.18,
      escapes: [[0.42, 0.262, -1.88]],
      rCano: 0.022,
      vinC: [0.6, 0.6, 0.62],
    },
  ),
  sedan2: autito(
    'Auto estacionado',
    'Subir a este auto',
    'sedan',
    {front: 1.31, rear: -1.29, track: 0.745, r: 0.315},
    {k: [0.86, 0.856, 0.97], y: -0.04, atras: 0.86, techo: [-0.9, 0.12]},
    {
      m: 1230,
      Iz: 2100,
      a: 1.14,
      b: 1.46,
      h: 0.53,
      tq: 0.36,
      ks: 1.02,
      P: 85e3,
      tf: 1,
      ag: 0.94,
      M: 1070,
      k: 26e3,
      c: 2.8e3,
      tope: [1.3, 0.86],
    },
    {
      ojo: new T.Vector3(0.331, 1.18, -0.194),
      esp: [0.155, 0.098],
      luz: [0.6, 0.64, 2.02],
      largo: 2.2,
      ancho: 0.86,
      capo: 1.16,
      escapes: [[0.42, 0.262, -2.14]],
      rCano: 0.024,
      vinC: [0.6, 0.6, 0.62],
    },
  ),
};
export {OJO};

export class Car {
  constructor(gltf, scene, tipo = 'suv', base, d) {
    const F = (this.ficha = FICHAS[tipo]),
      DIM = (this.dim = F.mod.DIM);
    this.tipo = tipo;
    this.ojo = F.ojo;
    const g = (this.g = new T.Group());
    this.body = new T.Group();
    g.add(this.body);
    scene.add(g);
    this.wheels = [];
    const S = o => new T.MeshStandardMaterial(o);
    // metales de la llanta: rugosidad que varía y rayones finos, para que no parezcan de plástico
    const ray = (m, k) =>
      patch(m, k, {
        vert: 'varying vec3 vO;',
        frag: 'varying vec3 vO;',
        begin: 'vO=position;',
        rough: `{ float r1=texture2D(uNoise,vec2(length(vO.yz)*38.,atan(vO.z,vO.y)*.5)).r,r2=texture2D(uNoise,vO.yz*3.1).g; roughnessFactor=clamp(roughnessFactor*(.75+.55*r1+.35*r2),.06,1.); }`,
        map: `{ float p=texture2D(uNoise,vO.yz*4.+vO.x*3.).r; diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.13,.115,.095),.05+.10*p*p); }`,
      });
    const M = (this.mats = {
      Mirror: S({color: 0xe8ebee, roughness: 0.02, metalness: 1}),
      Rim1: ray(S({color: 0x2a2c30, roughness: 0.3, metalness: 0.92}), 'rim1'),
      Rim2: ray(S({color: 0x9a9da3, roughness: 0.24, metalness: 1}), 'rim2'),
      Caliper: S({color: 0x15181d, roughness: 0.42, metalness: 0.3}),
      Disc: ray(S({color: 0x6d6b68, roughness: 0.38, metalness: 1}), 'disco'),
      Tireside: S({color: 0x131313, roughness: 0.84}),
      Tiretread: S({color: 0x0f0f0f, roughness: 0.93, normalMap: TEX.tread_n}),
      Plastic: S({color: 0x0b0b0c, roughness: 0.75}),
      Hardware: S({color: 0x77787a, roughness: 0.4, metalness: 1}),
      Mechanical: S({color: 0x101011, roughness: 0.7, metalness: 0.3}),
    });
    TEX.tread_n.repeat.set(1, 4);
    this.chapa = d ? d.placa : base ? base.chapa : plate();
    if (d) d.ojo = F.ojo;
    this.suv = F.armar(M, this.chapa, d);
    if (!this.suv.listo) {
      // la chapa, el vidrio, el forro y hasta la sombra se deforman juntos
      const q = this.suv,
        vin = (q.vin = {uVin: {value: 0}, uVinC: {value: new T.Color(...(F.vinC || [0.6, 0.6, 0.62]))}});
      q.pol = {value: 0};
      preparar(q.body.geometry);
      deformable(q.m, 'chapa', vin);
      deformable(q.gm, 'vidrio', {uPol: q.pol});
      deformable(q.inner.material, 'forro');
      deformable(q.body.customDepthMaterial, 'sombra');
    } else this.suv.vin.uVinC.value.setRGB(...F.vinC);
    this.suv.G.position.y = F.baja ?? 0;
    this.body.add(this.suv.G);
    if (!F.cabina) {
      const c = new T.Group();
      this.body.add(c);
      this.cab = Object.assign(buildCabina(c, M.Mirror), {grupo: c});
    } else
      this.cab = adaptarCabina(base.cab, base.cab.grupo, this.body, M.Mirror, {...F.cabina, Q: F.mod.Q, ojo: F.ojo});
    this.aros = [M.Rim1, M.Rim2];
    if (d) this.ruedasPropias(d, F, DIM);
    const find = n => gltf.scene.getObjectByName(n),
      k = DIM.r / 0.43,
      setup = o =>
        o.traverse(m => {
          if (!m.isMesh) return;
          m.material = M[m.material.name] || M.Plastic;
          m.castShadow = m.receiveShadow = true;
        });
    for (const e of d ? [] : ['Front', 'Rear'])
      for (const s of [1, -1]) {
        const w = find('Wheel' + e + 'L').clone(true),
          p = find('Wheel' + e + 'L_Pad').clone(true);
        setup(w);
        setup(p);
        for (const o of [w, p]) o.scale.multiply(new T.Vector3(k * s, k, k)); // la rueda derecha es el espejo de la izquierda
        const piv = new T.Group(),
          spin = new T.Group();
        spin.add(w);
        piv.add(spin, p);
        g.add(piv);
        this.wheels.push({
          piv,
          spin,
          front: e === 'Front',
          x: s * (F.via ?? DIM.track),
          z: e === 'Front' ? DIM.front : DIM.rear,
        });
      }
    // sombra de contacto: bajo el auto casi no entra luz del cielo
    const c = document.createElement('canvas');
    c.width = 128;
    c.height = 256;
    const x = c.getContext('2d');
    x.filter = 'blur(11px)';
    x.fillStyle = '#000';
    x.fillRect(24, 22, 80, 212);
    const ct = new T.CanvasTexture(c);
    this.shadow = new T.Mesh(
      new T.PlaneGeometry(2.75 * F.ancho, 2.36 * F.largo).rotateX(-Math.PI / 2),
      new T.MeshBasicMaterial({map: ct, transparent: true, opacity: 0.7, depthWrite: false, color: 0}),
    );
    this.shadow.renderOrder = 1;
    g.add(this.shadow);
    // un solo par de faros para todos: se muda al vehículo en uso (cada luz de más obliga a recompilar todos los materiales)
    this.heads = base ? base.heads : [-1, 1].map(() => new T.SpotLight(0xf4f1ea, 0, 70, 0.5, 0.75, 1.0));
    if (!base) this.tomarFaros();
    this.espejos = [
      [this.suv.espejos[1], ...F.esp, 0.58],
      [this.suv.espejos[0], ...F.esp, 0.5],
      [this.cab.espejo, 0.232, 0.058, 1],
    ]; // izquierdo, derecho e interior: ancho, alto y curvatura
    this.f = new FisAuto(DIM, F.fisica);
    this.p = new T.Vector3();
    this.box = {x0: 0, x1: 0, z0: 0, z1: 0};
    this.f.yo = this.box;
    this.box.due = this;
    this.alto = 0;
    this.escala = 1;
    this.dano = new Dano([this.suv.body, this.suv.inner, this.suv.vid], this.suv.parts);
    if (F.color) this.paint(F.color);
    this.tun = new Tuning(this);
    this.tun.poner(F.taller);
    this.reset();
    this.tp = 0;
  }
  tomarFaros() {
    const L = this.ficha.luz;
    this.heads.forEach((l, i) => {
      const x = i ? L[0] : -L[0];
      l.position.set(x, L[1], L[2]);
      l.target.position.set(x * 1.6, -0.2, 17);
      this.body.add(l, l.target);
    });
  }
  // los autos comunes traen sus llantas y cubiertas de serie
  ruedasPropias(d, F, DIM) {
    const mt = new T.MeshStandardMaterial({vertexColors: true, roughness: 0.36, metalness: 0.75, color: 0xffffff});
    this.aros = [mt];
    this.propias = true;
    for (const z of [DIM.front, DIM.rear])
      for (const s of [1, -1]) {
        const piv = new T.Group(),
          spin = new T.Group();
        for (const [g, m] of [
          [d.w.rubber, d.mb],
          [d.w.metal, mt],
        ]) {
          const q = new T.Mesh(g, m);
          if (s < 0) q.rotation.y = Math.PI;
          q.castShadow = q.receiveShadow = true;
          spin.add(q);
        }
        piv.add(spin);
        this.g.add(piv);
        this.wheels.push({piv, spin, front: z > 0, x: s * DIM.track, z});
      }
  }
  paint(k) {
    const p = PAINTS[k];
    this.color = k;
    this.suv.uni.uPaint.value.setRGB(...p[1]);
    this.suv.uni.uPM.value = p[2];
    const m = this.suv.paint;
    m.color.setRGB(...p[1]);
    m.metalness = p[2];
  }
  setEnv(t) {
    this.suv.m.envMap = this.suv.gm.envMap = this.suv.paint.envMap = t;
    for (const k of ['Mirror', 'Rim1', 'Rim2', 'Disc']) this.mats[k].envMap = t;
    for (const m of this.aros) m.envMap = t;
    this.tun.crom.envMap = t;
  }
  lights(on) {
    this.lightsOn = on;
    const n = U.uNight.value > 0.5;
    for (const l of this.heads) {
      l.visible = n;
      l.intensity = on && n ? 30 : 0;
    }
    this.suv.uni.uHead.value = on ? 4.5 : 1.0;
    this.cab.noche(n);
  }
  reset(z = 22, x = 1.7, yaw = Math.PI) {
    this.f.poner(x, z, yaw);
    this.sinc(0);
  }
  // compatibilidad con cámaras y sonido
  get yaw() {
    return this.f.yaw;
  }
  set yaw(v) {
    this.f.yaw = v;
  }
  get v() {
    return this.f.u;
  }
  set v(v) {
    this.f.u = v;
  }
  get st() {
    return this.f.st;
  }
  get hit() {
    return this.f.golpe;
  }
  get y() {
    return this.f.Z;
  }
  update(dt, e) {
    simular(this.f, dt, e);
    this.f.suelto = false;
    this.freno = (e.brake > 0 && !this.f.rev) || e.hand;
    this.gi = e.steer > 0.5 && Math.abs(this.v) < 9;
    this.gd = e.steer < -0.5 && Math.abs(this.v) < 9;
    this.sinc(dt);
  }
  sinc(dt) {
    const f = this.f,
      g = this.g,
      t = U.uTime.value;
    this.p.set(f.x, 0, f.z);
    g.position.set(f.x, 0, f.z);
    g.rotation.y = f.yaw;
    const vib = Math.sin(t * 61) * 0.00035 * (1 + f.gas); // el motor en marcha se siente, casi no se ve
    this.body.position.y = f.Z + vib + this.alto;
    this.body.rotation.set(f.pi, 0, f.ro);
    this.wheels.forEach((w, i) => {
      w.piv.position.set(w.x, this.dim.r * this.escala + f.hr[i], w.z);
      w.piv.rotation.set(0, w.front ? f.st : 0, w.caida || 0);
      w.spin.rotation.x = f.giroR;
    });
    const h = f.hr;
    this.shadow.position.y = (h[0] + h[1] + h[2] + h[3]) / 4 + 0.02;
    this.shadow.rotation.set((h[2] + h[3] - h[0] - h[1]) / 2 / 3, 0, (h[0] + h[2] - h[1] - h[3]) / 2 / 1.72);
    this.cab.giro.rotation.z = f.st * 13.2;
    const ti = (t * 1.45) % 1 < 0.5 ? 1 : 0;
    if (this.alarma > 0) this.alarma -= dt;
    const al = this.alarma > 0 ? ti : 0;
    this.suv.uni.uTurn.value.set(this.gi ? ti : al, this.gd ? ti : al);
    this.tun.update(this.lightsOn);
    this.suv.uni.uTail.value = this.freno ? 3.4 : this.lightsOn ? 1.15 : 0.24;
    const s = Math.abs(Math.sin(f.yaw)),
      c = Math.abs(Math.cos(f.yaw)),
      {largo: l, ancho: w} = this.ficha,
      hx = s * l + c * w,
      hz = c * l + s * w;
    Object.assign(this.box, {x0: f.x - hx, x1: f.x + hx, z0: f.z - hz, z1: f.z + hz});
  }
  // los tableros se redibujan 12 veces por segundo: alcanza para el ojo y no ocupa la placa
  tablero(hora, dentro, ya) {
    const t = U.uTime.value;
    if (!ya && ((!dentro && t - this.tp < 1) || t - this.tp < 0.08)) return;
    this.tp = t;
    const f = this.f;
    this.cab.dibujar({
      kmh: Math.abs(f.u) * 3.6,
      rpm: f.rpm,
      marcha: f.rev ? 'R' : Math.abs(f.u) < 0.05 && f.gas < 0.02 ? 'P' : 'D' + f.marcha,
      hora,
      luces: this.lightsOn,
      freno: this.freno,
      gi: this.gi && (t * 1.45) % 1 < 0.5,
      gd: this.gd && (t * 1.45) % 1 < 0.5,
      x: f.x,
      z: f.z,
      yaw: f.yaw,
    });
  }
  fwd() {
    return new T.Vector3(Math.sin(this.f.yaw), 0, Math.cos(this.f.yaw));
  }
}
function plate() {
  const c = document.createElement('canvas');
  c.width = 512;
  c.height = 160;
  const x = c.getContext('2d');
  x.fillStyle = '#e6e6e2';
  x.fillRect(0, 0, 512, 160);
  x.fillStyle = '#1d3f8f';
  x.fillRect(0, 0, 512, 34);
  x.strokeStyle = '#222';
  x.lineWidth = 5;
  x.strokeRect(5, 5, 502, 150);
  x.fillStyle = '#111';
  x.font = '700 104px "Barlow Condensed",Arial Narrow,sans-serif';
  x.textAlign = 'center';
  x.fillText('AB 101 YT', 256, 134);
  const t = new T.CanvasTexture(c);
  t.colorSpace = T.SRGBColorSpace;
  t.flipY = false;
  t.anisotropy = 8;
  return t;
}
