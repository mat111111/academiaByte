// PERRO: un caniche toy blanco hecho con código. El pelo enrulado son esferas con cientos de "rulitos" (bultos redondos) encima.
import * as T from 'three';
import {patch} from './mats.js';
import {groundY} from './world.js';
import {Vecino} from './vecino.js';

const V = (x, y, z) => new T.Vector3(x, y, z),
  sua = (a, b, x) => {
    x = Math.min(1, Math.max(0, (x - a) / (b - a)));
    return x * x * (3 - 2 * x);
  };
// esfera estirada cubierta de rulos: reparte n centros parejos (espiral de Fibonacci) y levanta un bulto sobre cada uno
function lana(rx, ry, rz, n, alto, seg = 40) {
  const g = new T.SphereGeometry(1, seg, Math.round(seg * 0.65)),
    p = g.attributes.position,
    C = [],
    col = new Float32Array(p.count * 3),
    R = 2.35 / Math.sqrt(n);
  for (let i = 0; i < n; i++) {
    const y = 1 - (2 * (i + 0.5)) / n,
      r = Math.sqrt(1 - y * y),
      a = i * 2.39996 + 0.35 * Math.sin(i * 12.9);
    C.push(V(Math.cos(a) * r, y, Math.sin(a) * r));
  }
  const v = V(0, 0, 0);
  for (let i = 0; i < p.count; i++) {
    v.fromBufferAttribute(p, i).normalize();
    let b = 0;
    for (const c of C) {
      const d = v.distanceTo(c) / R;
      if (d < 1) b = Math.max(b, Math.sqrt(1 - d * d));
    }
    const k = 1 + alto * (b - 0.6),
      s = 0.62 + 0.38 * b;
    p.setXYZ(i, v.x * rx * k, v.y * ry * k, v.z * rz * k);
    col.set([s, s * (0.985 - 0.03 * (1 - b)), s * (0.96 - 0.07 * (1 - b))], i * 3);
  }
  g.setAttribute('color', new T.BufferAttribute(col, 3));
  g.computeVertexNormals();
  return g;
}
export class Perro {
  constructor(scene) {
    const pelo = patch(new T.MeshStandardMaterial({color: 0xf3efe8, vertexColors: true, roughness: 0.95}), 'caniche', {
        map: `{ float n=texture2D(uNoise,vWP.xz*9.+vWP.y*7.).r; float f=texture2D(uNoise,vWP.zy*31.+vWP.x*27.).r; diffuseColor.rgb*=(.86+.28*n)*(.8+.4*f); }`,
      }),
      negro = patch(new T.MeshStandardMaterial({color: 0x070606, roughness: 0.16}), 'canichen', {}),
      rosa = patch(new T.MeshStandardMaterial({color: 0xc4555c, roughness: 0.5}), 'canicher', {}),
      rojo = patch(new T.MeshStandardMaterial({color: 0xa80f14, roughness: 0.5}), 'canichec', {}),
      bola = (r, n = 14) => new T.SphereGeometry(r, n, n),
      pon = (g, geo, m, x, y, z, rx = 0, rz = 0) => {
        if (m === pelo && !geo.attributes.color)
          geo.setAttribute(
            'color',
            new T.BufferAttribute(new Float32Array(geo.attributes.position.count * 3).fill(0.85), 3),
          );
        const q = new T.Mesh(geo, m);
        q.position.set(x, y, z);
        q.rotation.set(rx, 0, rz);
        q.castShadow = q.receiveShadow = true;
        g.add(q);
        return q;
      },
      grupo = (p, x, y, z) => {
        const g = new T.Group();
        g.position.set(x, y, z);
        p.add(g);
        return g;
      };
    this.w = new T.Group();
    const b = (this.b = grupo(this.w, 0, 0, 0));
    this.w.scale.setScalar(1.12);
    pon(b, lana(0.074, 0.078, 0.13, 150, 0.2, 60), pelo, 0, 0.215, -0.015);
    pon(b, lana(0.08, 0.088, 0.078, 90, 0.22, 48), pelo, 0, 0.23, 0.08);
    pon(b, lana(0.052, 0.075, 0.052, 60, 0.22), pelo, 0, 0.305, 0.115, 0.35);
    pon(b, new T.TorusGeometry(0.052, 0.006, 8, 30).rotateX(Math.PI / 2), rojo, 0, 0.33, 0.125, 0.35);
    // patas: cada una gira desde el hombro o la cadera
    this.patas = [
      [-1, 0.085],
      [1, 0.085],
      [-1, -0.095],
      [1, -0.095],
    ].map(([s, z]) => {
      const g = grupo(b, s * 0.043, 0.19, z);
      pon(g, lana(0.036, 0.062, 0.041, 45, 0.22, 28), pelo, 0, -0.035, 0);
      pon(g, new T.CylinderGeometry(0.012, 0.011, 0.09, 10), pelo, 0, -0.1, 0);
      pon(g, lana(0.032, 0.04, 0.034, 40, 0.25, 28), pelo, 0, -0.127, 0);
      pon(g, lana(0.018, 0.013, 0.026, 14, 0.1, 18), pelo, 0, -0.177, 0.01);
      return g;
    });
    const h = (this.h = grupo(b, 0, 0.355, 0.135));
    pon(h, lana(0.054, 0.052, 0.054, 70, 0.16), pelo, 0, 0.01, 0.005);
    pon(h, lana(0.062, 0.052, 0.056, 85, 0.24, 48), pelo, 0, 0.056, -0.006);
    pon(h, lana(0.0235, 0.0185, 0.045, 40, 0.07, 30), pelo, 0, -0.004, 0.062);
    pon(h, bola(0.0105), negro, 0, 0.006, 0.105).scale.set(1.15, 0.85, 0.8);
    for (const s of [-1, 1]) {
      pon(h, bola(0.0092), negro, s * 0.0245, 0.018, 0.05);
      pon(h, bola(0.0021, 8), new T.MeshBasicMaterial({color: 0xffffff}), s * 0.0225, 0.022, 0.0585);
      const o = grupo(h, s * 0.05, 0.022, -0.004);
      pon(o, lana(0.02, 0.058, 0.034, 60, 0.26), pelo, s * 0.008, -0.045, 0);
      (this.orejas ??= []).push(o);
    }
    this.boca = grupo(h, 0, -0.018, 0.03);
    pon(this.boca, lana(0.017, 0.0075, 0.034, 16, 0.06, 20), pelo, 0, -0.003, 0.033);
    pon(this.boca, new T.SphereGeometry(1, 14, 10).scale(0.0105, 0.0026, 0.026), rosa, 0, 0.004, 0.034);
    this.cola = grupo(b, 0, 0.265, -0.125);
    pon(this.cola, new T.CylinderGeometry(0.009, 0.012, 0.07, 10), pelo, 0, 0.035, 0);
    pon(this.cola, lana(0.036, 0.038, 0.036, 55, 0.25, 32), pelo, 0, 0.085, 0);
    scene.add(this.w);
    this.v = 2.2;
    this.c = {x: 1e4, z: 1e4, r: 0.12, persona: 1};
    this.guardar();
  }
  guardar() {
    Object.assign(this, {
      est: 'dentro',
      t: 0,
      x: 8.3,
      z: -32.2,
      y: 1,
      yaw: -Math.PI / 2,
      sp: 0,
      fase: 0,
      ladra: 0,
      prox: 0,
      kcT: 0,
    });
    this.w.visible = false;
  }
  get dentro() {
    return this.est === 'dentro';
  }
  salir() {
    if (!this.dentro) return;
    this.est = 'sube';
    this.t = 0;
    this.w.visible = true;
  }
  // P: a quién le ladra; guau(k): sonido
  update(dt, P, guau) {
    if (this.dentro) return;
    this.t += dt;
    this.ladra = Math.max(0, this.ladra - dt);
    this.sp *= Math.exp(-dt * 8);
    let quiere = 0;
    const d = Math.hypot(P.x - this.x, P.z - this.z);
    if (this.est === 'sube') {
      // del piso de la pieza al alféizar
      const k = sua(0, 0.3, this.t);
      this.x = 8.4 + (7.62 - 8.4) * k;
      this.y = 0.55 + 0.47 * k + Math.sin(k * Math.PI) * 0.2;
      this.mirar(P.x - this.x, P.z - this.z, dt, 9);
      quiere = this.t > 0.35 ? 1 : 0;
      if (this.t > 1.9) {
        this.est = 'salta';
        this.t = 0;
        this.d0 = [this.x, this.y, this.z];
      }
    } else if (this.est === 'salta') {
      const k = Math.min(1, this.t / 0.42),
        g = groundY(6.5, this.z);
      this.x = this.d0[0] + (6.5 - this.d0[0]) * k;
      this.y = this.d0[1] + (g - this.d0[1]) * k + 0.28 * Math.sin(k * Math.PI);
      if (k === 1) {
        this.est = 'suelto';
        this.t = 0;
      }
    } else if (this.est === 'suelto') {
      this.y = groundY(this.x, this.z);
      // te sigue y se planta cerca, dando saltitos de costado; si te alejás mucho o se aburre, vuelve
      if (d > 1.35) this.trotar(P.x, P.z, dt, Math.min(5.2, 1 + d * 1.6));
      else {
        this.mirar(P.x - this.x, P.z - this.z, dt, 9);
        if (d < 0.75) {
          this.x -= ((P.x - this.x) / (d || 1)) * dt * 1.8;
          this.z -= ((P.z - this.z) / (d || 1)) * dt * 1.8;
          this.sp = 0.7;
        }
      }
      quiere = d < 7 ? 1 : 0;
      if (this.t > 30 || Math.hypot(P.x - 7, P.z + 32.2) > 26) {
        this.est = 'vuelve';
        this.t = 0;
      }
    } else if (this.est === 'vuelve') {
      this.y = groundY(this.x, this.z);
      if (this.trotar(6.6, -32.2, dt, 3.4) < 0.35 || this.t > 25) {
        this.est = 'entra';
        this.t = 0;
        this.d0 = [this.x, this.y, this.z];
      }
    } else if (this.est === 'entra') {
      const k = Math.min(1, this.t / 0.5);
      this.mirar(1, 0, dt, 12);
      this.x = this.d0[0] + (8.2 - this.d0[0]) * k;
      this.y = this.d0[1] + (0.75 - this.d0[1]) * k + 0.75 * Math.sin(k * Math.PI);
      this.z += (-32.2 - this.z) * k;
      if (k === 1) return this.guardar();
    }
    if (quiere) {
      this.prox -= dt;
      if (this.prox <= 0) {
        this.ladra = 0.2;
        this.prox = Math.random() < 0.3 ? 0.75 + Math.random() * 0.5 : 0.26 + Math.random() * 0.14;
        guau(this.w.position);
      }
    }
    this.pose(dt, P, d);
  }
  pose(dt, P, d) {
    const v = this.sp * this.v,
      aire = this.est === 'salta' || this.est === 'entra' || (this.est === 'sube' && this.t < 0.3),
      l = this.ladra > 0 ? Math.sin((1 - this.ladra / 0.2) * Math.PI) : 0,
      k = Math.min(1, v / 0.6);
    this.fase += dt * (5 + v * 5.2);
    const f = this.fase,
      galope = sua(2.2, 3.4, v);
    this.w.position.set(this.x, this.y + (this.est === 'suelto' ? l * 0.035 : 0), this.z);
    this.w.rotation.y = this.yaw;
    this.b.rotation.x = -l * 0.1 + galope * Math.sin(f) * 0.14 - (aire ? 0.25 : 0);
    this.b.position.y = k * Math.abs(Math.sin(f)) * 0.018;
    this.patas.forEach((p, i) => {
      const paso = i === 0 || i === 3 ? 0 : Math.PI,
        tr = Math.sin(f + paso),
        ga = Math.sin(f + (i > 1 ? 2.4 : 0) + (i % 2) * 0.35);
      p.rotation.x = aire
        ? i < 2
          ? -0.9
          : 0.9
        : k * (tr * (1 - galope) * 0.55 + ga * galope * 0.85) - (i < 2 ? l * 0.12 : 0);
    });
    const alza = this.est === 'suelto' && d < 3 ? 0.42 : 0.12; // te mira desde abajo
    this.h.rotation.x = -alza - l * 0.3;
    this.h.rotation.z = Math.sin(this.t * 1.7) * 0.06;
    this.boca.rotation.x = 0.1 + l * 0.75;
    this.orejas.forEach((o, i) => (o.rotation.z = (i ? 1 : -1) * (0.1 + l * 0.35 + k * Math.abs(Math.sin(f)) * 0.3)));
    this.cola.rotation.set(-0.35, 0, Math.sin(this.t * 17) * 0.4);
  }
}
for (const m of ['mirar', 'sp0', 'trotar']) Perro.prototype[m] = Vecino.prototype[m];
