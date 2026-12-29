// CAMIONETA: une carrocería (suv.js), cabina (cabina.js), ruedas y física (fisica.js).
import * as T from 'three';
import {TEX, patch} from './mats.js';
import {U} from './render.js';
import {buildSUV, DIM} from './suv.js';
import {buildCabina, OJO} from './cabina.js';
import {FisAuto, simular} from './fisica.js';

export const PAINTS = {
  carbon: ['Negro metalizado', [0.008, 0.009, 0.011], 0.5],
  azul: ['Azul noche', [0.006, 0.022, 0.08], 0.55],
  blanco: ['Blanco perlado', [0.72, 0.72, 0.7], 0.12],
  gris: ['Gris grafito', [0.1, 0.105, 0.11], 0.85],
  rojo: ['Rojo cereza', [0.3, 0.01, 0.014], 0.7],
};
export {OJO};

export class Car {
  constructor(gltf, scene) {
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
    this.suv = buildSUV(M, plate());
    this.body.add(this.suv.G);
    this.cab = buildCabina(this.body, M.Mirror);
    const find = n => gltf.scene.getObjectByName(n),
      k = DIM.r / 0.43,
      setup = o =>
        o.traverse(m => {
          if (!m.isMesh) return;
          m.material = M[m.material.name] || M.Plastic;
          m.castShadow = m.receiveShadow = true;
        });
    for (const e of ['Front', 'Rear'])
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
        this.wheels.push({piv, spin, front: e === 'Front', x: s * DIM.track, z: e === 'Front' ? DIM.front : DIM.rear});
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
      new T.PlaneGeometry(2.75, 5.8).rotateX(-Math.PI / 2),
      new T.MeshBasicMaterial({map: ct, transparent: true, opacity: 0.7, depthWrite: false, color: 0}),
    );
    this.shadow.renderOrder = 1;
    g.add(this.shadow);
    this.heads = [-0.7, 0.7].map(x => {
      const l = new T.SpotLight(0xf4f1ea, 0, 70, 0.5, 0.75, 1.0);
      l.position.set(x, 0.9, 2.38);
      l.target.position.set(x * 1.6, -0.2, 17);
      this.body.add(l, l.target);
      return l;
    });
    this.espejos = [
      [this.suv.espejos[1], 0.212, 0.136, 0.58],
      [this.suv.espejos[0], 0.212, 0.136, 0.5],
      [this.cab.espejo, 0.232, 0.058, 1],
    ]; // izquierdo, derecho e interior: ancho, alto y curvatura
    this.f = new FisAuto(DIM);
    this.p = new T.Vector3();
    this.box = {x0: 0, x1: 0, z0: 0, z1: 0};
    this.f.yo = this.box;
    this.paint('azul');
    this.reset();
    this.tp = 0;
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
    this.body.position.y = f.Z + vib;
    this.body.rotation.set(f.pi, 0, f.ro);
    this.wheels.forEach((w, i) => {
      w.piv.position.set(w.x, DIM.r + f.hr[i], w.z);
      w.piv.rotation.y = w.front ? f.st : 0;
      w.spin.rotation.x = f.giroR;
    });
    const h = f.hr;
    this.shadow.position.y = (h[0] + h[1] + h[2] + h[3]) / 4 + 0.02;
    this.shadow.rotation.set((h[2] + h[3] - h[0] - h[1]) / 2 / 3, 0, (h[0] + h[2] - h[1] - h[3]) / 2 / 1.72);
    this.cab.giro.rotation.z = f.st * 13.2;
    const ti = (t * 1.45) % 1 < 0.5 ? 1 : 0;
    this.suv.uni.uTurn.value.set(this.gi ? ti : 0, this.gd ? ti : 0);
    this.suv.uni.uTail.value = this.freno ? 3.4 : this.lightsOn ? 1.15 : 0.24;
    const s = Math.abs(Math.sin(f.yaw)),
      c = Math.abs(Math.cos(f.yaw)),
      hx = s * 2.46 + c * 1.0,
      hz = c * 2.46 + s * 1.0;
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
