// CHOQUES: qué pasa cuando dos cosas se tocan. La física avisa dónde y con cuánta fuerza pegó; acá se reparte el golpe:
// abolladura en los dos vehículos, empujón según el peso de cada uno, restos, sonido, árboles que ceden y el piloto que vuela.
import * as T from 'three';
import {FisAuto, chocar} from './fisica.js';
import {Dano} from './dano.js';
import {groundY} from './world.js';
import {U} from './render.js';

const V = (x, y, z) => new T.Vector3(x, y, z),
  lim = (x, a, b) => Math.min(b, Math.max(a, x));
export const VIDRIO = [
    [0.5, 0.56, 0.56],
    [0.62, 0.68, 0.68],
    [0.36, 0.42, 0.42],
  ],
  PLAST = [
    [0.012, 0.012, 0.013],
    [0.03, 0.03, 0.032],
  ];
// Un auto estacionado: hasta que alguien lo toca es una foto fija; si lo chocan se mueve, y si te subís se convierte en un auto entero
export class Estacionado {
  constructor(d) {
    Object.assign(this, d);
    this.f = new FisAuto(this.dim, this.fisica);
    this.f.poner(this.x, this.z, this.r);
    this.f.yo = this.box;
    this.box.due = this;
    this.p = V(this.x, 0, this.z);
    this.dano = new Dano([this.body], null);
    this.y0 = this.g.position.y - this.f.Z;
    this.alarma = 0;
  }
  soltar() {
    if (this.libre) return false;
    this.libre = true;
    this.g.traverse(o => {
      if (o.isMesh) {
        o.userData.st = 0;
        o.castShadow = true;
      }
    });
    return true;
  }
  sinc() {
    const f = this.f,
      g = this.g;
    g.position.set(f.x, f.Z + this.y0, f.z);
    g.rotation.set(f.pi, f.yaw, f.ro, 'YXZ');
    this.p.set(f.x, 0, f.z);
    const s = Math.abs(Math.sin(f.yaw)),
      c = Math.abs(Math.cos(f.yaw)),
      hx = s * this.largo + c * this.ancho,
      hz = c * this.largo + s * this.ancho;
    Object.assign(this.box, {x0: f.x - hx, x1: f.x + hx, z0: f.z - hz, z1: f.z + hz});
  }
  update(dt) {
    if (this.alarma > 0) {
      this.alarma -= dt;
      const k = this.alarma > 0 && (U.uTime.value * 2.4) % 1 < 0.5 ? 1 : 0;
      this.uni.uTurn.value.set(k, k);
      this.uni.uHead.value = k * 2;
    }
    if (!this.f.suelto) return;
    this.f.arrastre(dt);
    this.sinc();
  }
}
// pasa un golpe del mundo a las coordenadas del vehículo y lo aplica
export function abollar(o, x, z, nx, nz, v, ancho, y = 0.58) {
  const f = o.f,
    s = Math.sin(f.yaw),
    c = Math.cos(f.yaw),
    dx = x - f.x,
    dz = z - f.z,
    L = o.ficha?.largo ?? o.largo,
    A = o.ficha?.ancho ?? o.ancho,
    p = V(lim(c * dx - s * dz, -A, A), y, lim(s * dx + c * dz, -L, L)),
    d = V(c * nx - s * nz, 0, s * nx + c * nz);
  o.dano.golpe(p, d, v, ancho);
}

// El piloto en el aire: vuela como un proyectil, rebota, se arrastra y frena por rozamiento. Lleva casco: se levanta siempre
export class Vuelo {
  constructor(p, vx, vz, vy, yaw) {
    Object.assign(this, {
      p: p.clone(),
      vx,
      vz,
      vy,
      yaw,
      t: 0,
      giro: 0,
      w: -4.6 - Math.random() * 2.4,
      piso: 0,
      quieto: 0,
      x: p.x,
      z: p.z,
    });
    this.ro = (Math.random() - 0.5) * 2.4;
    this.lado = 0;
  }
  update(dt, golpe) {
    this.t += dt;
    const n = Math.max(1, Math.ceil(dt / 0.008)),
      d = dt / n;
    for (let i = 0; i < n; i++) {
      this.vy -= 9.81 * d;
      this.p.x += this.vx * d;
      this.p.y += this.vy * d;
      this.p.z += this.vz * d;
      const s = groundY(this.p.x, this.p.z) + 0.2;
      if (this.p.y < 1.35 && this.t > 0.32) {
        const [a, b] = chocar(this.p.x, this.p.z, 0.32);
        if (a || b) {
          const l = Math.hypot(a, b),
            vn = (this.vx * a + this.vz * b) / l;
          this.p.x += a;
          this.p.z += b;
          if (vn < 0) {
            this.vx -= (a / l) * vn * 1.25;
            this.vz -= (b / l) * vn * 1.25;
            if (vn < -2) golpe(lim(-vn / 9, 0.2, 0.8));
          }
        }
      }
      if (this.p.y < s) {
        if (this.vy < -1.6) golpe(lim(-this.vy / 8, 0.15, 0.8));
        this.p.y = s;
        this.vy = this.vy < -1.2 ? -this.vy * 0.24 : 0;
        this.piso = 1;
        const v = Math.hypot(this.vx, this.vz),
          k = Math.max(0, v - 6.2 * d) / (v || 1);
        this.vx *= k;
        this.vz *= k;
      }
      if (!this.piso) {
        this.giro += this.w * d;
        this.lado += this.ro * d;
      } else {
        // en el piso termina boca arriba
        const o = Math.round((this.giro + Math.PI / 2) / (2 * Math.PI)) * 2 * Math.PI - Math.PI / 2;
        this.giro += (o - this.giro) * Math.min(1, d * 5);
        this.lado *= 1 - Math.min(1, d * 4);
      }
    }
    this.x = this.p.x;
    this.z = this.p.z;
    if (this.piso && Math.hypot(this.vx, this.vz) < 0.15) this.quieto += dt;
    return this.quieto > 1.5 || this.t > 9;
  }
}
