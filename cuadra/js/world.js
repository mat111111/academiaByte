// CUADRA: geometría de la calle y las casas. Todo se arma con cajas y planos medidos en metros,
// y se FUSIONA por material y por tramo, así la placa de video recibe pocos paquetes grandes.
import * as T from 'three';
import {MAT} from './mats.js';
import {CASAS_SO, CASAS_NE, CASAS_ESQUINA} from './casas.js';
import {SO2, NE2} from './casas2.js';
import {construirBarrio, distVuelta} from './barrio.js';
import {construirChino} from './chino.js';
import {construirInterior} from './interior.js';

export const Z2 = -67.2,
  Z3 = 226,
  XA = 58.6; // eje de la calle de la esquina, límite sudeste del mundo y eje de la avenida
export const col = {c: [], b: []}; // obstáculos: círculos (árboles, postes) y cajas (muros, autos)
export const lawns = [],
  bushes = [],
  pots = [],
  climbers = [],
  driveways = [];
let seed = 5;
export const R = () => {
  seed |= 0;
  seed = (seed + 0x6d2b79f5) | 0;
  let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
  t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
};
export const rr = (a, b) => a + (b - a) * R();
const pick = a => a[(R() * a.length) | 0];
const C = h => {
  const c = new T.Color(h);
  return [c.r, c.g, c.b];
}; // hex sRGB -> lineal
const UVS = {
  plaster: 2.4,
  brick: 1,
  wood: 1.25,
  concrete: 2.2,
  tiles: 1.6,
  redtile: 1.6,
  muro: 2.4,
  techo: 2.4,
  ceram: 1.2,
  parq: 1.25,
  playon: 4,
  mueble: 1,
  tela: 1,
  campo: 3,
  piedra: 2.2,
  brickw: 1,
  canto: 1.2,
  grass: 1.9,
  dirt: 3,
  roofFlat: 1,
  metal: 1,
  paint: 1,
  curtain: 1,
  glass: 1,
  dark: 1,
  lamp: 1,
};

// --- Batch: acumula vértices por (tramo, material) ---
const chunks = new Map();
class Batch {
  constructor() {
    this.m = new T.Matrix4();
    this.key = '0';
  }
  at(m, key) {
    this.m = m;
    this.key = key;
    return this;
  }
  buf(mat) {
    let c = chunks.get(this.key);
    if (!c) chunks.set(this.key, (c = {}));
    return (c[mat] ??= {p: [], n: [], u: [], c: [], i: []});
  }
  quad(mat, a, b, c, d, color = [1, 1, 1], uvs) {
    // a,b,c,d antihorario visto de frente
    const g = this.buf(mat),
      v = [a, b, c, d].map(p => new T.Vector3(...p));
    const n = v[1].clone().sub(v[0]).cross(v[3].clone().sub(v[0]));
    if (n.lengthSq() < 1e-12) n.copy(v[2]).sub(v[1]).cross(v[0].clone().sub(v[1]));
    n.normalize();
    const s = 1 / (UVS[mat] || 1),
      ax = Math.abs(n.x),
      ay = Math.abs(n.y),
      az = Math.abs(n.z);
    const uv =
      uvs || v.map(p => (ay > ax && ay > az ? [p.x * s, p.z * s] : ax > az ? [p.z * s, p.y * s] : [p.x * s, p.y * s]));
    const nn = n.clone().transformDirection(this.m),
      b0 = g.p.length / 3;
    v.forEach((p, i) => {
      p.applyMatrix4(this.m);
      g.p.push(p.x, p.y, p.z);
      g.n.push(nn.x, nn.y, nn.z);
      g.u.push(...uv[i]);
      g.c.push(...color);
    });
    g.i.push(b0, b0 + 1, b0 + 2, b0, b0 + 2, b0 + 3);
  }
  // caja en coordenadas del lote: u=a lo largo del frente, y=altura, d=profundidad desde la línea municipal
  box(mat, u0, u1, y0, y1, d0, d1, color, f = 'fbtlr') {
    const z0 = -d1,
      z1 = -d0,
      q = (a, b, c, d) => this.quad(mat, a, b, c, d, color);
    if (f.includes('f')) q([u0, y0, z1], [u1, y0, z1], [u1, y1, z1], [u0, y1, z1]);
    if (f.includes('b')) q([u1, y0, z0], [u0, y0, z0], [u0, y1, z0], [u1, y1, z0]);
    if (f.includes('t')) q([u0, y1, z1], [u1, y1, z1], [u1, y1, z0], [u0, y1, z0]);
    if (f.includes('u')) q([u0, y0, z0], [u1, y0, z0], [u1, y0, z1], [u0, y0, z1]);
    if (f.includes('l')) q([u0, y0, z0], [u0, y0, z1], [u0, y1, z1], [u0, y1, z0]);
    if (f.includes('r')) q([u1, y0, z1], [u1, y0, z0], [u1, y1, z0], [u1, y1, z1]);
  }
  cyl(mat, x, z, y0, y1, r0, r1, color, seg = 10, lean = [0, 0]) {
    const g = this.buf(mat),
      b0 = g.p.length / 3,
      v = new T.Vector3(),
      n = new T.Vector3();
    for (let k = 0; k < 2; k++)
      for (let i = 0; i <= seg; i++) {
        const a = (i / seg) * Math.PI * 2,
          r = k ? r1 : r0;
        v.set(
          x + Math.cos(a) * r + (k ? lean[0] : 0),
          k ? y1 : y0,
          z + Math.sin(a) * r + (k ? lean[1] : 0),
        ).applyMatrix4(this.m);
        n.set(Math.cos(a), (r0 - r1) / (y1 - y0), Math.sin(a))
          .normalize()
          .transformDirection(this.m);
        g.p.push(v.x, v.y, v.z);
        g.n.push(n.x, n.y, n.z);
        g.u.push(
          (i / seg) * (mat === 'pole' ? 0.16 : 2) + (mat === 'pole' ? 0.2 : 0),
          (k ? y1 : y0) * (mat === 'pole' ? 0.35 : 1),
        );
        g.c.push(...color);
      }
    for (let i = 0; i < seg; i++)
      g.i.push(b0 + i, b0 + i + seg + 1, b0 + i + 1, b0 + i + 1, b0 + i + seg + 1, b0 + i + seg + 2);
    if (r1 > 0.02) {
      const c0 = g.p.length / 3;
      v.set(x + lean[0], y1, z + lean[1]).applyMatrix4(this.m);
      g.p.push(v.x, v.y, v.z);
      g.n.push(0, 1, 0);
      g.u.push(0.5, 0.5);
      g.c.push(...color);
      for (let i = 0; i <= seg; i++) {
        const a = (i / seg) * Math.PI * 2;
        v.set(x + Math.cos(a) * r1 + lean[0], y1, z + Math.sin(a) * r1 + lean[1]).applyMatrix4(this.m);
        g.p.push(v.x, v.y, v.z);
        g.n.push(0, 1, 0);
        g.u.push(0.5 + Math.cos(a) * 0.2, 0.5 + Math.sin(a) * 0.2);
        g.c.push(...color);
      }
      for (let i = 0; i < seg; i++) g.i.push(c0, c0 + i + 2, c0 + i + 1);
    }
  }
  tube(mat, pts, r, color, seg = 4) {
    for (let i = 1; i < pts.length; i++) {
      const a = new T.Vector3(...pts[i - 1]),
        b = new T.Vector3(...pts[i]),
        d = b.clone().sub(a).normalize(),
        x = new T.Vector3(0, 1, 0).cross(d);
      if (x.length() < 0.1) x.set(1, 0, 0);
      x.normalize();
      const y = d.clone().cross(x);
      const g = this.buf(mat),
        b0 = g.p.length / 3;
      for (const p of [a, b])
        for (let s = 0; s <= seg; s++) {
          const t = (s / seg) * Math.PI * 2,
            n = x.clone().multiplyScalar(Math.cos(t)).addScaledVector(y, Math.sin(t)),
            q = p.clone().addScaledVector(n, r).applyMatrix4(this.m);
          n.transformDirection(this.m);
          g.p.push(q.x, q.y, q.z);
          g.n.push(n.x, n.y, n.z);
          g.u.push(0, 0);
          g.c.push(...color);
        }
      for (let s = 0; s < seg; s++)
        g.i.push(b0 + s, b0 + s + 1, b0 + s + seg + 1, b0 + s + 1, b0 + s + seg + 2, b0 + s + seg + 1);
    }
  }
}
const B = new Batch();

// --- Tejas: cada teja colonial es una pieza real (cobija + canal), dibujada con instancing ---
const tiles = new Map();
const tileGeo = (() => {
  const P = [],
    Nn = [],
    U = [],
    I = [];
  const prof = [];
  for (let i = 0; i <= 5; i++) {
    const a = Math.PI * (1 - i / 5);
    prof.push([Math.cos(a) * 0.064, Math.sin(a) * 0.066 + 0.012]);
  }
  prof.push([0.082, -0.004], [0.118, -0.004], [0.136, 0.012]);
  const hz = 0.205;
  prof.forEach((p, i) => {
    for (const [z, k, l] of [
      [hz, 1.06, 0.026],
      [-hz, 0.92, 0.0],
    ]) {
      const x = i <= 5 ? p[0] * k : p[0],
        q = prof[Math.max(0, i - 1)],
        r = prof[Math.min(prof.length - 1, i + 1)];
      P.push(x - 0.02, p[1] + l, z);
      const t = new T.Vector2(-(r[1] - q[1]), r[0] - q[0]).normalize();
      Nn.push(t.x, t.y, 0.06);
      U.push((x + 0.1) * 2.2, z * 2.2);
    }
  });
  for (let i = 0; i < prof.length - 1; i++) {
    const a = i * 2;
    I.push(a, a + 2, a + 1, a + 2, a + 3, a + 1);
  }
  const b = P.length / 3;
  for (let i = 0; i <= 5; i++) {
    const p = prof[i];
    P.push(p[0] * 1.06 - 0.02, p[1] + 0.026, hz, p[0] * 0.86 - 0.02, p[1] * 0.8 + 0.008, hz - 0.012);
    Nn.push(0, 0, 1, 0, 0, 1);
    U.push(i * 0.1, 0, i * 0.1, 0.05);
  }
  for (let i = 0; i < 5; i++) {
    const a = b + i * 2;
    I.push(a, a + 1, a + 2, a + 2, a + 1, a + 3);
  }
  const g = new T.BufferGeometry();
  g.setAttribute('position', new T.Float32BufferAttribute(P, 3));
  g.setAttribute('normal', new T.Float32BufferAttribute(Nn, 3));
  g.setAttribute('uv', new T.Float32BufferAttribute(U, 2));
  g.setIndex(I);
  return g;
})();
const _c = new T.Color(),
  _m = new T.Matrix4(),
  _q = new T.Quaternion(),
  _e = new T.Euler(),
  _v = new T.Vector3(),
  _s = new T.Vector3(1, 1, 1);
function roofPlane(F, w, len, hue = 0.045, lum = 0.4, sat = 0.46) {
  // F: matriz del faldón (x a lo largo, y normal, z cuesta abajo; origen en el alero izquierdo)
  lum *= 0.8;
  sat *= 1.04;
  const keep = B.m;
  B.m = keep.clone().multiply(F);
  const M = B.m;
  const c = new T.Color().setHSL(hue, sat, lum);
  const f = [c.r * 1.9, c.g * 2.3, c.b * 2.4];
  B.quad('roofFlat', [0, -0.02, 0.1], [w, -0.02, 0.1], [w, -0.02, -len], [0, -0.02, -len], f, [
    [0, 0],
    [w, 0],
    [w, len],
    [0, len],
  ]);
  B.quad('wood', [w, -0.07, 0.1], [0, -0.07, 0.1], [0, -0.07, -len], [w, -0.07, -len], [0.3, 0.2, 0.13]);
  B.quad('paint', [0, -0.2, 0.1], [w, -0.2, 0.1], [w, -0.01, 0.1], [0, -0.01, 0.1], [0.35, 0.2, 0.12]);
  let g = tiles.get(B.key);
  if (!g) tiles.set(B.key, (g = {m: [], c: []}));
  const nx = Math.round(w / 0.2),
    nz = Math.ceil(len / 0.365),
    px = w / nx;
  const wx = 0.5 * (R() - 0.5);
  for (let j = 0; j < nz; j++)
    for (let i = 0; i < nx; i++) {
      _e.set((R() - 0.5) * 0.035, (R() - 0.5) * 0.05, (R() - 0.5) * 0.05);
      _q.setFromEuler(_e);
      _v.set(
        (i + 0.5) * px + (R() - 0.5) * 0.012,
        0.012 + (R() - 0.5) * 0.01 + Math.sin(i * 0.11 + j * 0.23 + wx * 9) * 0.012,
        -j * 0.365 - 0.1 + (R() - 0.5) * 0.02,
      );
      _m.compose(_v, _q, _s).premultiply(M);
      g.m.push(..._m.elements);
      const r = R();
      _c.setHSL(
        hue + (R() - 0.5) * 0.022,
        sat * (0.75 + 0.45 * R()),
        lum * (r < 0.08 ? 0.55 : r > 0.94 ? 1.35 : 0.82 + 0.36 * R()),
      );
      g.c.push(_c.r, _c.g, _c.b);
    }
  B.m = keep;
}
function ridge(p0, p1, hue = 0.045) {
  const a = new T.Vector3(...p0),
    b = new T.Vector3(...p1),
    n = Math.round(a.distanceTo(b) / 0.36),
    z = a.clone().sub(b).normalize(),
    x = new T.Vector3(0, 1, 0).cross(z).normalize(),
    y = z.clone().cross(x);
  let g = tiles.get(B.key);
  if (!g) tiles.set(B.key, (g = {m: [], c: []}));
  for (let i = 0; i < n; i++) {
    const p = b.clone().lerp(a, (i + 0.5) / n);
    _m.makeBasis(x.clone().multiplyScalar(1.75), y.clone().multiplyScalar(1.5), z).setPosition(p).premultiply(B.m);
    g.m.push(..._m.elements);
    _c.setHSL(hue, 0.46, 0.23 + 0.12 * R());
    g.c.push(_c.r, _c.g, _c.b);
  }
}
const basis = (x, y, z, o) =>
  new T.Matrix4().makeBasis(new T.Vector3(...x), new T.Vector3(...y), new T.Vector3(...z)).setPosition(...o);
// faldón que baja hacia la calle
function roofFront(u0, u1, d0, y0, run, p = 0.42, o = {}) {
  const s = Math.sin(p),
    c = Math.cos(p),
    L = run / c;
  roofPlane(basis([1, 0, 0], [0, c, s], [0, -s, c], [u0, y0, -d0]), u1 - u0, L, o.hue, o.lum, o.sat);
  const y1 = y0 + run * Math.tan(p),
    d1 = d0 + run;
  B.quad('roofFlat', [u1, y1, -d1], [u0, y1, -d1], [u0, y0, -d1 - run], [u1, y0, -d1 - run], [0.8, 0.8, 0.8]);
  ridge([u0, y1 + 0.02, -d1], [u1, y1 + 0.02, -d1], o.hue);
  return [y1, d1];
}
// techo a dos aguas con el frontón mirando a la calle
function roofGable(u0, u1, d0, dep, y0, p = 0.4, o = {}) {
  const s = Math.sin(p),
    c = Math.cos(p),
    hw = (u1 - u0) / 2,
    L = hw / c;
  roofPlane(basis([0, 0, 1], [-s, c, 0], [-c, -s, 0], [u0, y0, -d0 - dep]), dep, L, o.hue, o.lum, o.sat);
  roofPlane(basis([0, 0, -1], [s, c, 0], [c, -s, 0], [u1, y0, -d0]), dep, L, o.hue, o.lum, o.sat);
  const y1 = y0 + hw * Math.tan(p);
  ridge([(u0 + u1) / 2, y1 + 0.03, -d0 - dep], [(u0 + u1) / 2, y1 + 0.03, -d0], o.hue);
  return y1;
}

// pared con agujeros reales para puertas y ventanas (se ve el espesor del muro)
function wall(mat, u0, u1, y0, y1, d, ops, color, th = 0.16, base) {
  const us = [...new Set([u0, u1, ...ops.flatMap(o => [o.u, o.u + o.w])])]
      .filter(x => x >= u0 - 1e-6 && x <= u1 + 1e-6)
      .sort((a, b) => a - b),
    ys = [...new Set([y0, y1, ...ops.flatMap(o => [o.y, o.y + o.h]), ...(base ? [base.h] : [])])].sort((a, b) => a - b);
  for (let i = 0; i < us.length - 1; i++)
    for (let j = 0; j < ys.length - 1; j++) {
      const cu = (us[i] + us[i + 1]) / 2,
        cy = (ys[j] + ys[j + 1]) / 2;
      if (ops.some(o => cu > o.u && cu < o.u + o.w && cy > o.y && cy < o.y + o.h)) continue;
      const z = base && cy < base.h;
      B.quad(
        z ? base.mat : mat,
        [us[i], ys[j], -d + (z ? 0.025 : 0)],
        [us[i + 1], ys[j], -d + (z ? 0.025 : 0)],
        [us[i + 1], ys[j + 1], -d + (z ? 0.025 : 0)],
        [us[i], ys[j + 1], -d + (z ? 0.025 : 0)],
        z ? base.color : color,
      );
    }
  for (const o of ops) {
    const a = o.u,
      b = o.u + o.w,
      y = o.y,
      t = o.y + o.h,
      z = -d,
      k = -d - th;
    B.quad(mat, [a, y, z], [a, y, k], [a, t, k], [a, t, z], color);
    B.quad(mat, [b, y, k], [b, y, z], [b, t, z], [b, t, k], color);
    B.quad(mat, [a, t, z], [a, t, k], [b, t, k], [b, t, z], color);
    B.quad('concrete', [a, y, k], [a, y, z], [b, y, z], [b, y, k], [0.8, 0.8, 0.78]);
  }
}
const WHITE = C('#e9e6dd'),
  BLACK = [0.018, 0.018, 0.02],
  GREEN = C('#2c3f33');
function bars(u0, u1, y0, y1, d, color = BLACK, step = 0.115, r = 0.009) {
  const n = Math.max(1, Math.round((u1 - u0) / step));
  for (let i = 0; i <= n; i++) {
    const u = u0 + ((u1 - u0) * i) / n;
    B.box('metal', u - r, u + r, y0, y1, d - r, d + r, color, 'flrb');
  }
  for (const y of [y0 + 0.1, y1 - 0.12])
    B.box('metal', u0, u1, y - 0.014, y + 0.014, d - 0.013, d + 0.013, color, 'fbtu');
}
function gwindow(o, d, th = 0.16) {
  // ventana: marco, hojas, vidrio, cortina, persiana, reja
  const {u, y, w, h} = o,
    k = d + th - 0.05,
    fr = o.fr || WHITE,
    f = 0.05;
  B.box('paint', u, u + f, y, y + h, k - 0.03, k + 0.03, fr, 'flr');
  B.box('paint', u + w - f, u + w, y, y + h, k - 0.03, k + 0.03, fr, 'flr');
  B.box('paint', u, u + w, y + h - f, y + h, k - 0.03, k + 0.03, fr, 'fu');
  B.box('paint', u, u + w, y, y + f, k - 0.03, k + 0.03, fr, 'ft');
  const nl = o.leaves || 2;
  for (let i = 1; i < nl; i++)
    B.box('paint', u + (w * i) / nl - 0.035, u + (w * i) / nl + 0.035, y, y + h, k - 0.035, k + 0.03, fr, 'flr');
  if (o.grid)
    for (let i = 1; i < o.grid; i++)
      B.box(
        'paint',
        u,
        u + w,
        y + (h * i) / o.grid - 0.012,
        y + (h * i) / o.grid + 0.012,
        k - 0.02,
        k + 0.01,
        fr,
        'ftu',
      );
  if (!o.sinv) B.quad('glass', [u, y, -k], [u + w, y, -k], [u + w, y + h, -k], [u, y + h, -k]);
  const cc = pick([C('#d8cfbd'), C('#e8e4da'), C('#b9ac98'), C('#c7b8a4')]);
  const op = o.open ?? rr(0.1, 0.6);
  if (!o.hueca)
    B.quad('dark', [u, y, -k - 0.35], [u + w, y, -k - 0.35], [u + w, y + h, -k - 0.35], [u, y + h, -k - 0.35]);
  const cw = (w * (1 - op)) / 2;
  if (!o.hueca)
    for (const a of [
      [u, u + cw],
      [u + w - cw, u + w],
    ])
      B.quad(
        'curtain',
        [a[0], y, -k - 0.12],
        [a[1], y, -k - 0.12],
        [a[1], y + h, -k - 0.12],
        [a[0], y + h, -k - 0.12],
        cc,
      );
  if (o.roll > 0) {
    const yb = y + h * (1 - o.roll);
    for (let q = y + h; q > yb; q -= 0.052)
      B.box('paint', u + 0.02, u + w - 0.02, q - 0.046, q, d + 0.03, d + 0.055, o.rollC || WHITE, 'fu');
  }
  if (o.sill !== false)
    B.box('concrete', u - 0.08, u + w + 0.08, y - 0.07, y, d - 0.06, d + th, [1.25, 1.2, 1.12], 'ftlru');
  if (o.shut) {
    for (const s of [-1, 1]) {
      const a = s < 0 ? u - w * 0.42 : u + w + 0.02,
        b = s < 0 ? u - 0.02 : u + w * 1.42;
      B.box('paint', a, b, y, y + h, d - 0.045, d - 0.005, fr, 'flrtu');
      for (let q = y + 0.12; q < y + h - 0.12; q += 0.055)
        B.box(
          'paint',
          a + 0.05,
          b - 0.05,
          q,
          q + 0.03,
          d - 0.062,
          d - 0.045,
          [fr[0] * 0.92, fr[1] * 0.92, fr[2] * 0.92],
          'ftu',
        );
    }
  }
  if (o.rej) {
    bars(u - 0.03, u + w + 0.03, y - 0.04, y + h + 0.04, d - 0.07, o.rejC || BLACK, 0.125, 0.007);
    B.box(
      'metal',
      u - 0.03,
      u + w + 0.03,
      y + h * 0.5 - 0.012,
      y + h * 0.5 + 0.012,
      d - 0.08,
      d - 0.06,
      o.rejC || BLACK,
      'ftu',
    );
  }
}
function gdoor(u, w, h, d, color, glass) {
  B.box('wood', u, u + w, 0.2, 0.2 + h, d + 0.08, d + 0.12, color, 'f');
  for (const a of [
    [0.1, 0.45],
    [0.55, 0.92],
  ])
    B.box(
      'wood',
      u + w * 0.16,
      u + w * 0.84,
      0.2 + h * a[0],
      0.2 + h * a[1],
      d + 0.065,
      d + 0.08,
      color.map(x => x * 0.88),
      'ftlru',
    );
  B.box('metal', u + w * 0.86, u + w * 0.9, 1.15, 1.32, d + 0.03, d + 0.08, [0.5, 0.42, 0.25], 'flrtu');
}
function garageDoor(u, w, y0, h, d, kind, color) {
  if (kind === 'slat') {
    B.box('wood', u, u + w, y0, y0 + h, d, d + 0.05, color, 'f');
    const n = Math.round(w / 0.11);
    for (let i = 0; i <= n; i++) {
      const x = u + (w * i) / n;
      B.box(
        'paint',
        x - 0.012,
        x + 0.012,
        y0,
        y0 + h,
        d - 0.014,
        d,
        color.map(c => c * 0.7),
        'flr',
      );
    }
    for (const p of [0.24, 0.72]) {
      B.box('paint', u + w * p, u + w * p + 0.17, y0 + 0.12, y0 + h - 0.1, d - 0.02, d, [0.03, 0.028, 0.025], 'flrtu');
      for (let k = 0; k < 7; k++)
        B.box(
          'glass',
          u + w * p + 0.025,
          u + w * p + 0.145,
          y0 + 0.18 + (k * (h - 0.35)) / 7,
          y0 + 0.18 + ((k + 0.86) * (h - 0.35)) / 7,
          d - 0.028,
          d - 0.02,
          [1, 1, 1],
          'f',
        );
    }
    for (const x of [u + w * 0.5, u + w * 0.23, u + w * 0.79])
      B.box('paint', x - 0.008, x + 0.008, y0, y0 + h, d - 0.022, d, [0.05, 0.04, 0.03], 'f');
    B.box(
      'metal',
      u + w * 0.52,
      u + w * 0.55,
      y0 + h * 0.45,
      y0 + h * 0.53,
      d - 0.06,
      d - 0.02,
      [0.45, 0.4, 0.3],
      'flrtu',
    );
  } else if (kind === 'panel') {
    const pm = color[0] > color[1] * 1.6 ? 'wood' : 'paint';
    if (pm === 'wood') color = color.map(c => c * 1.35);
    B.box(pm, u, u + w, y0, y0 + h, d, d + 0.05, color, 'f');
    for (let i = 0; i < 4; i++)
      for (let j = 0; j < 4; j++)
        B.box(
          pm,
          u + (w * (j + 0.08)) / 4,
          u + (w * (j + 0.92)) / 4,
          y0 + (h * (i + 0.1)) / 4,
          y0 + (h * (i + 0.9)) / 4,
          d - 0.02,
          d,
          color.map(c => c * 0.95),
          'ftlru',
        );
  } else {
    B.box('metal', u, u + w, y0, y0 + h, d, d + 0.05, color, 'f');
    for (let y = y0; y < y0 + h; y += 0.09) B.box('metal', u, u + w, y, y + 0.055, d - 0.02, d, color, 'ftu');
  }
}
const solid = (key, u0, u1, d0, d1) => {
  const a = new T.Vector3(u0, 0, -d0).applyMatrix4(B.m),
    b = new T.Vector3(u1, 0, -d1).applyMatrix4(B.m);
  col.b.push({x0: Math.min(a.x, b.x), x1: Math.max(a.x, b.x), z0: Math.min(a.z, b.z), z1: Math.max(a.z, b.z)});
};
const wp = (u, y, d) => new T.Vector3(u, y, -d).applyMatrix4(B.m);
const lawn = (u0, u1, d0, d1, y = 0.2, o = {}) => {
  if (u1 - u0 < 0.15 || d1 - d0 < 0.15) return;
  B.quad('grass', [u0, y, -d0], [u1, y, -d0], [u1, y, -d1], [u0, y, -d1]);
  lawns.push({a: wp(u0, y, d0), b: wp(u1, y, d1), key: B.key, ...o});
};
const floor = (mat, u0, u1, d0, d1, y0, y1, c = [1, 1, 1]) =>
  B.quad(mat, [u0, y0, -d0], [u1, y0, -d0], [u1, y1, -d1], [u0, y1, -d1], c);
const bush = (u, d, rx, ry, rz, kind = 'hedge', y = 0.2) =>
  bushes.push({p: wp(u, y, d), s: [rx, ry, rz], kind, key: B.key});
const pot = (u, d, s = 1, y = 0.2, fl = 0) => pots.push({p: wp(u, y, d), s, fl, key: B.key});
function tank(u, d, y) {
  for (const a of [-0.45, 0.45])
    for (const b of [-0.45, 0.45]) B.cyl('metal', u + a, -d + b, y - 1.2, y, 0.03, 0.03, [0.3, 0.3, 0.3], 5);
  B.box('concrete', u - 0.6, u + 0.6, y, y + 0.07, d - 0.6, d + 0.6, [0.9, 0.9, 0.9], 'fblrtu');
  B.cyl(
    'paint',
    u,
    -d,
    y + 0.07,
    y + 0.95,
    0.5,
    0.5,
    C('#3d6f9e').map((x, i) => x * (R() < 2 ? 1 : 1)),
    18,
  );
  B.cyl('paint', u, -d, y + 0.95, y + 1.25, 0.5, 0.17, C('#3d6f9e'), 18);
  B.cyl('paint', u, -d, y + 1.25, y + 1.33, 0.2, 0.2, C('#2b4f73'), 12);
}
function chimney(u, d, y0, y1, c) {
  B.box('plaster', u - 0.28, u + 0.28, y0, y1, d - 0.22, d + 0.22, c, 'fblr');
  B.box('concrete', u - 0.36, u + 0.36, y1, y1 + 0.07, d - 0.3, d + 0.3, [0.9, 0.9, 0.9], 'fblrtu');
  for (const a of [-0.2, 0.2])
    B.box('concrete', u + a - 0.05, u + a + 0.05, y1 + 0.07, y1 + 0.25, d - 0.18, d + 0.18, [0.8, 0.8, 0.8], 'fblr');
  B.box('concrete', u - 0.38, u + 0.38, y1 + 0.25, y1 + 0.31, d - 0.3, d + 0.3, [0.9, 0.9, 0.9], 'fblrtu');
}
function antenna(u, d, y) {
  B.cyl('metal', u, -d, y, y + 2.6, 0.016, 0.014, [0.4, 0.4, 0.42], 5);
  for (let i = 0; i < 7; i++)
    B.box(
      'metal',
      u - 0.45 + i * 0.02,
      u + 0.45 - i * 0.02,
      y + 2.2 + i * 0.0,
      y + 2.21,
      d - 0.6 + i * 0.16,
      d - 0.59 + i * 0.16,
      [0.5, 0.5, 0.5],
      'fbt',
    );
  B.box('metal', u - 0.01, u + 0.01, y + 2.195, y + 2.215, d - 0.65, d + 0.45, [0.5, 0.5, 0.5], 'lrt');
}
function dish(u, d, y) {
  const g = new T.Matrix4().makeRotationX(-0.9);
  for (let i = 0; i < 12; i++) {
    const a = (i / 12) * 6.283,
      b = ((i + 1) / 12) * 6.283,
      r = 0.33;
    const P = (t, k) => {
      const v = new T.Vector3(Math.cos(t) * r * k, Math.sin(t) * r * k, (k * k - 1) * 0.09).applyMatrix4(
        new T.Matrix4().makeRotationX(-0.55),
      );
      return [u + v.x, y + v.y, -d + v.z];
    };
    B.quad('paint', P(a, 0.02), P(a, 1), P(b, 1), P(b, 0.02), [0.55, 0.56, 0.58]);
    B.quad('paint', P(b, 0.02), P(b, 1), P(a, 1), P(a, 0.02), [0.4, 0.4, 0.42]);
  }
  B.cyl('metal', u, -d - 0.1, y - 0.5, y, 0.02, 0.02, [0.4, 0.4, 0.4], 5);
}
// caja con luz y gas en la línea municipal
const meters = (u, d, y = 1.05) => {
  for (const k of [0, 0.22]) {
    B.box('paint', u + k, u + k + 0.17, y, y + 0.24, d - 0.012, d, [0.16, 0.15, 0.14], 'flrtu');
    B.box('glass', u + k + 0.025, u + k + 0.145, y + 0.09, y + 0.21, d - 0.02, d - 0.012, [1, 1, 1], 'f');
  }
};

// medianera (muro lateral), cuerpo de la casa y frontones laterales
function body(w, set, dep, h, c, o = {}) {
  B.box('plaster', 0, w, 0.1, h, set + 0.3, set + dep, c, o.f || 'lrb');
  solid('', 0, w, set, set + dep);
}
function sideGables(u0, u1, d0, run, y0, p, c) {
  const y1 = y0 + run * Math.tan(p);
  for (const [u, s] of [
    [u0, 1],
    [u1, -1],
  ]) {
    const a = [u, y0 - 0.05, -d0],
      b = [u, y0 - 0.05, -d0 - 2 * run],
      t = [u, y1 - 0.05, -d0 - run];
    s > 0 ? B.quad('plaster', b, a, t, t, c) : B.quad('plaster', a, b, t, t, c);
  }
}

// ============ CASAS REALES ============
// Cada casa es un objeto de datos (ver casas.js). Esta función lo lee y levanta paredes, techos, rejas y pisos.
const _h = {};
const hx = c => {
  if (typeof c !== 'string') return c;
  const k = new T.Color(c);
  k.getHSL(_h);
  k.setHSL(_h.h, _h.s * 0.8, _h.l * 0.95);
  return [k.r, k.g, k.b];
};
function roofMetal(u0, u1, d0, y0, run, p = 0.3, c = '#23262a', fas = '#e8e6e0') {
  const L = run / Math.cos(p),
    y1 = y0 + run * Math.tan(p),
    k = hx(c),
    f = hx(fas);
  B.quad('metal', [u0, y0, -d0], [u1, y0, -d0], [u1, y1, -d0 - run], [u0, y1, -d0 - run], k);
  B.quad('metal', [u1, y1, -d0 - run], [u0, y1, -d0 - run], [u0, y0, -d0 - 2 * run], [u1, y0, -d0 - 2 * run], k);
  B.quad('dark', [u1, y0 - 0.05, -d0], [u0, y0 - 0.05, -d0], [u0, y1 - 0.05, -d0 - run], [u1, y1 - 0.05, -d0 - run]);
  const s = Math.sin(p),
    q = Math.cos(p),
    n = Math.round((u1 - u0) / 0.24);
  for (let i = 0; i <= n; i++) {
    const u = u0 + ((u1 - u0) * i) / n,
      w = 0.016,
      h = 0.028;
    const A = [u - w, y0 + 0.002, -d0],
      D = [u + w, y0 + 0.002, -d0],
      E = [u - w, y1 + 0.002, -d0 - run],
      F = [u + w, y1 + 0.002, -d0 - run],
      up = v => [v[0], v[1] + h * q, v[2] + h * s];
    B.quad('metal', up(A), up(D), up(F), up(E), k);
    B.quad('metal', A, up(A), up(E), E, k);
    B.quad('metal', up(D), D, F, up(F), k);
  }
  B.box('paint', u0, u1, y0 - 0.16, y0 + 0.02, d0 - 0.02, d0 + 0.01, f, 'fub');
  return y1;
}
function gableM(u0, u1, d0, dep, y0, p, c, fas) {
  const hw = (u1 - u0) / 2,
    y1 = y0 + hw * Math.tan(p),
    m = (u0 + u1) / 2,
    k = hx(c),
    f = hx(fas);
  B.quad('metal', [u0, y0, -d0 - dep], [u0, y0, -d0], [m, y1, -d0], [m, y1, -d0 - dep], k);
  B.quad('metal', [u1, y0, -d0], [u1, y0, -d0 - dep], [m, y1, -d0 - dep], [m, y1, -d0], k);
  for (const [a, b] of [
    [
      [u0, y0],
      [m, y1],
    ],
    [
      [m, y1],
      [u1, y0],
    ],
  ])
    B.quad(
      'paint',
      [a[0], a[1] - 0.17, -d0 + 0.01],
      [b[0], b[1] - 0.17, -d0 + 0.01],
      [b[0], b[1] + 0.02, -d0 + 0.01],
      [a[0], a[1] + 0.02, -d0 + 0.01],
      f,
    );
  return y1;
}
// "altillo": la torrecita con dos ventanitas que tienen casi todas las casas del barrio
function altillo(a, b, d, y, c = '#e4e2da', dark) {
  const k = hx(c),
    y1 = y + 1.25,
    ww = (b - a - 0.55) / 2;
  wall(
    'plaster',
    a,
    b,
    y - 1.4,
    y1,
    d,
    [
      {u: a + 0.2, y: y + 0.5, w: ww, h: 0.48},
      {u: b - 0.2 - ww, y: y + 0.5, w: ww, h: 0.48},
    ],
    k,
    0.12,
  );
  B.box('plaster', a, b, y - 1.4, y1, d + 0.15, d + 1.9, k, 'lrb');
  for (const u of [a + 0.2, b - 0.2 - ww]) {
    B.box('dark', u, u + ww, y + 0.5, y + 0.98, d + 0.1, d + 0.12, [1, 1, 1], 'f');
    B.box('paint', u, u + ww, y + 0.72, y + 0.75, d + 0.04, d + 0.08, [0.5, 0.5, 0.48], 'ftu');
  }
  dark
    ? roofMetal(a - 0.25, b + 0.25, d - 0.35, y1, 1.3, 0.22, '#1c1e21', '#1c1e21')
    : roofFront(a - 0.22, b + 0.22, d - 0.32, y1, 1.25, 0.3, {lum: 0.36});
}
// tramos de reja: qué pedazo de la malla de metal ocupa cada uno y qué caja lo hace sólido (los usa rejas.js)
const TRAMOS = [];
function tramo(a, b, d, H, lo, dibuja) {
  const g = B.buf('metal'),
    v0 = g.p.length / 3,
    i0 = g.i.length;
  dibuja();
  solids(a, b, d, d + 0.25);
  TRAMOS.push({
    key: B.key,
    v0,
    v1: g.p.length / 3,
    i0,
    i1: g.i.length,
    box: col.b.at(-1),
    lo,
    y0: 0.2,
    alto: H,
    tope: lo > 0.15 ? 1.2 : 1.52,
  });
}
function solids(u0, u1, d0, d1) {
  solid('', u0, u1, d0, d1);
}
export function real(w, s) {
  for (const q of s.parts) {
    const [a, b] = q.u,
      d = q.set,
      h = q.h || 2.72,
      m = q.m || 'plaster',
      c = hx(q.c),
      dep = q.dep || 8,
      ops = (q.ops || []).map(o => ({k: o[0], u: o[1], y: o[2], w: o[3], h: o[4], ...(o[5] || {})}));
    const y0 = q.y0 ?? 0.18;
    if (!s.hueca)
      B.box(
        m === 'piedra' || m === 'brick' || m === 'brickw' ? 'plaster' : m,
        a,
        b,
        y0,
        h,
        d + 0.3,
        d + dep,
        hx(q.side || q.c),
        q.f || 'lrb',
      );
    wall(m, a, b, y0, h, d, ops, c, 0.18, q.base ? {h: q.base[0], mat: q.base[1], color: hx(q.base[2])} : null);
    for (const [u, x] of [
      [a, 'l'],
      [b - 0.01, 'r'],
    ])
      B.box(m, u, u + 0.01, y0, h, d, d + 0.32, c, x);
    if ((!y0 || y0 < 1) && !s.hueca) solids(a, b, d, d + dep);
    for (const o of ops) {
      if (o.fr) o.fr = hx(o.fr);
      if (o.rollC) o.rollC = hx(o.rollC);
      if (o.rejC) o.rejC = hx(o.rejC);
      o.hueca ??= s.hueca;
      if (o.k === 'win') gwindow(o, d, 0.18);
      else if (o.k === 'door') gdoor(o.u, o.w, o.h, d, hx(o.c || '#6b4020'));
      else if (o.k === 'gar' && !s.hueca) garageDoor(o.u, o.w, o.y, o.h, d + 0.1, o.t || 'slat', hx(o.c || '#7a5430'));
      else if (o.k === 'hole') {
        const e = o.dp || 3.2,
          k = hx(o.c || '#8d8678').map(x => x * 0.34);
        B.quad(
          'plaster',
          [o.u, o.y, -d - e],
          [o.u + o.w, o.y, -d - e],
          [o.u + o.w, o.y + o.h, -d - e],
          [o.u, o.y + o.h, -d - e],
          k,
        );
        B.quad('plaster', [o.u, o.y, -d], [o.u, o.y, -d - e], [o.u, o.y + o.h, -d - e], [o.u, o.y + o.h, -d], k);
        B.quad(
          'plaster',
          [o.u + o.w, o.y, -d - e],
          [o.u + o.w, o.y, -d],
          [o.u + o.w, o.y + o.h, -d],
          [o.u + o.w, o.y + o.h, -d - e],
          k,
        );
        B.quad(
          'plaster',
          [o.u, o.y + o.h, -d],
          [o.u, o.y + o.h, -d - e],
          [o.u + o.w, o.y + o.h, -d - e],
          [o.u + o.w, o.y + o.h, -d],
          k,
        );
        B.quad(
          'concrete',
          [o.u, o.y + 0.005, -d],
          [o.u + o.w, o.y + 0.005, -d],
          [o.u + o.w, o.y + 0.005, -d - e],
          [o.u, o.y + 0.005, -d - e],
          [0.45, 0.43, 0.4],
        );
        if (o.in)
          B.box(
            'wood',
            o.u + 0.15,
            o.u + o.w - 0.15,
            o.y,
            o.y + Math.min(2.1, o.h),
            d + e - 0.06,
            d + e - 0.02,
            hx(o.in),
            'f',
          );
      }
    }
    const r = q.roof;
    if (r) {
      const o = r[1] || {},
        ov = o.ov ?? 0.55,
        p = o.p ?? 0.38,
        run = o.run ?? dep / 2 + ov * 0.4,
        e = o.e ?? 0.04;
      if (r[0] === 'front') {
        roofFront(a - e, b + e, d - ov, h, run, p, o);
        if (!o.noside) sideGables(a, b, d - ov + 0.25, run - 0.2, h, p, hx(q.side || q.c));
        if (o.beam) B.box('wood', a, b, h - 0.17, h, d - ov + 0.08, d - ov + 0.22, hx(o.beam), 'fub');
      } else if (r[0] === 'gable') {
        const y1 = roofGable(a - 0.25, b + 0.25, d - ov, o.dep || dep, h, p, o),
          mm = (a + b) / 2,
          z = -(d - 0.02);
        const gm = o.gm || m,
          gc = hx(o.gc || q.c);
        B.quad(gm, [a - 0.05, h - 0.02, z], [b + 0.05, h - 0.02, z], [mm, y1 - 0.12, z], [mm, y1 - 0.12, z], gc);
        if (o.fas) {
          const f = hx(o.fas);
          for (const [x, y] of [
            [
              [a - 0.25, h],
              [mm, y1],
            ],
            [
              [mm, y1],
              [b + 0.25, h],
            ],
          ])
            B.quad(
              'paint',
              [x[0], x[1] - 0.2, -(d - ov) + 0.02],
              [y[0], y[1] - 0.2, -(d - ov) + 0.02],
              [y[0], y[1] - 0.02, -(d - ov) + 0.02],
              [x[0], x[1] - 0.02, -(d - ov) + 0.02],
              f,
            );
        }
      } else if (r[0] === 'metal') roofMetal(a - 0.1, b + 0.1, d - ov, h, run, o.p ?? 0.3, o.c, o.fas);
      else if (r[0] === 'gablem')
        (gableM(a - 0.2, b + 0.2, d - ov, o.dep || dep, h, o.p ?? 0.3, o.c || '#23262a', o.fas || '#e8e6e0'),
          B.quad(
            m,
            [a, h - 0.02, -d + 0.02],
            [b, h - 0.02, -d + 0.02],
            [(a + b) / 2, h + ((b - a) / 2) * Math.tan(o.p ?? 0.3) - 0.08, -d + 0.02],
            [(a + b) / 2, h + ((b - a) / 2) * Math.tan(o.p ?? 0.3) - 0.08, -d + 0.02],
            c,
          ));
      else if (r[0] === 'flat') {
        B.box(
          o.mat || 'concrete',
          a - 0.06,
          b + 0.06,
          h - 0.02,
          h + (o.h || 0.14),
          d - (o.ov ?? 0.12),
          d + dep,
          hx(o.c || '#b9b6ac'),
          'fblrtu',
        );
        if (o.edge) roofFront(a - 0.12, b + 0.12, d - 0.3, h + 0.1, 0.55, 0.5, {lum: 0.4});
      }
    }
  }
  for (const a of s.alt || []) altillo(...a);
  for (const f of s.f || []) {
    const [t, a, b, o = {}] = f,
      d = o.d ?? 0,
      k = hx(o.c || '#0f0f10'),
      H = o.h || 1.6,
      lo = o.lo ?? 0.4;
    if (lo && t !== 'gate') B.box(o.lm || 'plaster', a, b, 0.1, lo + 0.1, d, d + 0.2, hx(o.lc || '#c9c5b8'), 'ftlrb');
    if (t === 'bars' || t === 'gate') {
      const y = t === 'gate' ? 0.24 : lo ? lo + 0.1 : 0.2;
      const n = Math.max(1, Math.round((b - a) / (o.pp || 2.4)));
      // cada paño entre dos parantes es un tramo aparte: se puede romper sin tirar los demás
      for (let i = 0; i < n; i++) {
        const u0 = a + ((b - a) * i) / n,
          u1 = a + ((b - a) * (i + 1)) / n,
          q = o.pr || 0.038;
        tramo(u0, u1, d, H, t === 'gate' ? 0 : lo, () => {
          bars(u0, u1, y, H, d + 0.1, k, o.st || 0.125, o.r || 0.009);
          for (const u of i === n - 1 ? [u0, u1] : [u0])
            B.box('metal', u - q, u + q, 0.1, H + 0.12, d + 0.1 - q, d + 0.1 + q, k, 'fblrt');
        });
      }
      continue;
    }
    if (t === 'rail') {
      for (let i = 0; i < 6; i++) {
        const y = lo + 0.25 + (i * (H - lo - 0.3)) / 5;
        B.box('metal', a, b, y, y + 0.03, d + 0.08, d + 0.12, k, 'fbtu');
      }
      const n = Math.round((b - a) / 2.2);
      for (let i = 0; i <= n; i++) {
        const u = a + ((b - a) * i) / n;
        B.box('metal', u - 0.045, u + 0.045, 0.1, H, d + 0.05, d + 0.14, k, 'fblrt');
      }
    }
    if (t === 'mesh') {
      for (let u = a; u < b; u += 0.06) B.box('metal', u - 0.002, u + 0.002, 0.25, H, d + 0.09, d + 0.1, k, 'f');
      for (let y = 0.3; y < H; y += 0.06) B.box('metal', a, b, y - 0.002, y + 0.002, d + 0.09, d + 0.1, k, 'f');
      const n = Math.round((b - a) / 2);
      for (let i = 0; i <= n; i++) {
        const u = a + ((b - a) * i) / n;
        B.box('metal', u - 0.03, u + 0.03, 0.1, H + 0.05, d + 0.07, d + 0.13, k, 'fblrt');
      }
      for (const y of [0.25, H]) B.box('metal', a, b, y - 0.025, y + 0.025, d + 0.07, d + 0.13, k, 'fbtu');
    }
    if (t === 'wall') {
      B.box('concrete', a - 0.03, b + 0.03, lo + 0.1, lo + 0.16, d - 0.03, d + 0.23, [1.1, 1.1, 1.05], 'ftlrbu');
    }
    solids(a, b, d, d + 0.25);
  }
  for (const [u, wd, h, c, o = {}] of s.p || []) {
    const d = o.d ?? -0.02;
    B.box(o.m || 'plaster', u, u + wd, 0.1, h, d, d + (o.dp || 0.45), hx(c), 'fblr');
    B.box(
      'concrete',
      u - 0.03,
      u + wd + 0.03,
      h,
      h + 0.06,
      d - 0.03,
      d + (o.dp || 0.45) + 0.03,
      [1.2, 1.2, 1.15],
      'fblrtu',
    );
    if (o.met) meters(u + wd / 2 - 0.19, d, o.met === true ? 1.3 : o.met);
    if (o.box)
      B.box('metal', u + wd / 2 - 0.16, u + wd / 2 + 0.16, 0.75, 1.2, d - 0.012, d, [0.05, 0.05, 0.055], 'flrtu');
    solids(u, u + wd, d, d + 0.45);
  }
  for (const [mt, a, b, d0, d1, c, y] of s.floor || [])
    floor(mt, a, b, d0, d1, y || 0.2, (y || 0.2) + 0.01, c || [1, 1, 1]);
  for (const [a, b, d0, d1] of s.lawn || []) lawn(a, b, d0, d1, 0.195, {lush: 1});
  for (const [u0, u1, d0, d1, h, c, m] of s.walls || []) {
    B.box(m || 'plaster', u0, u1, 0.1, h, d0, d1, hx(c), 'fblrt');
    solids(u0, u1, d0, d1);
  }
  for (const [u, d, rx, ry, rz, k] of s.bush || []) bush(u, d, rx, ry, rz, k || 'hedge');
  for (const [a, b, d, h, r] of s.hedge || [])
    for (let u = a + 0.3; u < b; u += 0.5) bush(u, d, 0.42, h, r || 0.4, 'hedge');
  for (const [u, d, k, f] of s.pots || []) pot(u, d, k || 0.8, 0.2, f || 0);
  for (const [u, d, h, r, f] of s.climb || []) climbers.push({a: wp(u, 0.2, d), h, r, key: B.key, fl: f});
  for (const [t, u, d, k, h] of s.palm || []) {
    const p = wp(u, 0.2, d);
    palms.push([t, p.x, p.z, k || 1, h || 2]);
  }
  for (const [u, d] of s.tank || []) tank(u, d, s.ty || 4.6);
  for (const [u, d] of s.ant || []) antenna(u, d, 4.1);
  for (const [u, d] of s.dish || []) dish(u, d, 3.9);
  for (const [u, d, y0, y1, c] of s.chim || []) chimney(u, d, y0, y1, hx(c));
  s.extra?.(B, {hx, bars, wall, gwindow, roofFront, roofGable, floor, wp, lawn, meters});
  return {
    drive: s.drive,
    drive2: s.drive2,
    dm: s.dm || 'concrete',
    walk: s.walk || 'concrete',
    wc: s.wc || [1.1, 1.05, 0.97],
    verge: s.verge,
  };
}
export const palms = [];

// ============ GENERADOR para el resto ============
const WALLS = [
  '#d8d2c2',
  '#c9b48e',
  '#e6e2d8',
  '#b9a184',
  '#c8c9c4',
  '#d6b98c',
  '#a9b3ad',
  '#e0d6c0',
  '#bf9a6b',
  '#cfc6b8',
  '#9fae9f',
  '#d9cbb4',
];
function casa(w, o = {}) {
  const c = C(o.wall || pick(WALLS)),
    set = o.set || rr(3.8, 5.0),
    h = o.h || rr(2.65, 2.9),
    kind = o.kind || pick(['front', 'front', 'front', 'gable', 'flat', 'two']),
    mat = R() < 0.25 ? 'brick' : 'plaster',
    wc = mat === 'brick' ? [1, 0.95, 0.9] : c,
    hue = rr(0.036, 0.055),
    lum = rr(0.31, 0.42),
    fr = pick([WHITE, WHITE, C('#6b4426'), C('#2f2f30')]);
  const gRight = o.gRight ?? R() < 0.6,
    gw = rr(2.5, 2.9),
    gu = gRight ? w - gw - 0.25 : 0.25,
    bw = w - gw - 0.6,
    b0 = gRight ? 0.3 : gw + 0.45;
  const door = b0 + (gRight ? bw - 1.15 : 0.15),
    wx = gRight ? b0 + 0.45 : b0 + 1.55,
    ww = bw - 2.1;
  const ops = [
    {u: gu, y: 0.2, w: gw, h: 2.2},
    {u: door, y: 0.2, w: 0.95, h: 2.1},
    {u: wx, y: 0.9, w: ww, h: 1.35},
  ];
  const two = kind === 'two',
    H = two ? 5.4 : kind === 'flat' ? 3.2 : h;
  if (two) ops.push({u: wx, y: 3.4, w: ww, h: 1.25}, {u: gu + 0.5, y: 3.4, w: gw - 1, h: 1.25});
  body(w, set, 8.5, H, c);
  wall(
    mat,
    0,
    w,
    0.18,
    H,
    set,
    ops,
    wc,
    0.18,
    R() < 0.55
      ? {
          h: 0.7,
          mat: pick(['plaster', 'brick', 'concrete']),
          color: pick([[0.62, 0.6, 0.56], [0.9, 0.8, 0.75], c.map(x => x * 0.6)]),
        }
      : null,
  );
  gwindow(
    {
      u: wx,
      y: 0.9,
      w: ww,
      h: 1.35,
      roll: R() < 0.75 ? rr(0.2, 0.95) : 0,
      rej: R() < 0.8,
      fr,
      rollC: pick([WHITE, C('#8d6a48'), C('#cfcabd')]),
    },
    set,
    0.18,
  );
  if (two) {
    gwindow({u: wx, y: 3.4, w: ww, h: 1.25, roll: rr(0, 0.8), fr}, set, 0.18);
    gwindow({u: gu + 0.5, y: 3.4, w: gw - 1, h: 1.25, roll: rr(0, 0.8), fr}, set, 0.18);
    if (R() < 0.6) {
      B.box('concrete', wx - 0.3, wx + ww + 0.3, 3.05, 3.2, set - 1, set, [1.2, 1.2, 1.15], 'flrtu');
      bars(wx - 0.3, wx + ww + 0.3, 3.2, 4.1, set - 0.95);
    }
  }
  gdoor(door, 0.95, 2.1, set, pick([C('#6b4020'), C('#4a2f1c'), C('#d8d4c8'), C('#3a4a44')]));
  garageDoor(
    gu,
    gw,
    0.2,
    2.2,
    set + 0.1,
    pick(['slat', 'panel', 'roll']),
    pick([C('#7a5430'), C('#d5d2c6'), C('#5a4a3c'), C('#8c8f8c')]),
  );
  if (kind === 'front') {
    roofFront(-0.05, w + 0.05, set - rr(0.5, 0.9), h, 4.6, 0.4, {hue, lum});
    sideGables(0, w, set - 0.3, 4.3, h, 0.4, c);
  } else if (kind === 'gable') {
    const a = gRight ? -0.1 : gw,
      b = gRight ? w - gw : w + 0.1;
    const y1 = roofGable(a, b, set - 0.7, 8, h, 0.4, {hue, lum});
    const m = (a + b) / 2,
      z = -(set - 0.02);
    B.quad(mat, [a + 0.05, h - 0.02, z], [b - 0.05, h - 0.02, z], [m, y1 - 0.1, z], [m, y1 - 0.1, z], wc);
    const c0 = gRight ? b - 0.1 : -0.05,
      c1 = gRight ? w + 0.05 : a + 0.1;
    roofFront(c0, c1, set - 0.5, h, 4.2, 0.36, {hue, lum});
  } else {
    B.box('concrete', -0.02, w + 0.02, H - 0.02, H + 0.12, set - 0.12, set + 8.5, [1.1, 1.08, 1.02], 'fblrtu');
    if (two && R() < 0.7) roofFront(-0.05, w + 0.05, set - 0.6, H + 0.05, 4.5, 0.38, {hue, lum});
    if (!two) roofFront(gu - 0.2, gu + gw + 0.2, set - 0.95, 2.62, 1.0, 0.45, {hue, lum});
  }
  const top = kind === 'flat' ? H + 0.6 : two ? H + 1.7 : h + 1.6;
  if (R() < 0.5) tank(gRight ? w - 1.6 : 1.6, set + 6.5, top + 0.6);
  if (R() < 0.5) chimney(rr(1, w - 1), set + rr(4, 6), h + 0.6, top + 1.0, c);
  if (R() < 0.6) antenna(rr(1, w - 1), set + 4.6, top);
  if (R() < 0.4) dish(rr(1, w - 1), set + 2, h + 1.3);
  // frente: rejas, murete, madera o cerco vivo
  const f = o.fence || pick(['bars', 'bars', 'bars', 'low', 'wood', 'hedge', 'wall', 'open']),
    cc = pick([BLACK, BLACK, GREEN, C('#d8d8d2')]),
    a0 = gRight ? 0 : gw + 0.45,
    a1 = gRight ? w - gw - 0.4 : w,
    lc = pick([c, c.map(x => x * 0.8), C('#c9c4b8')]);
  if (f === 'bars') {
    B.box(pick(['plaster', 'brick', 'concrete']), a0, a1, 0.1, 0.5, 0, 0.2, lc, 'ftlrb');
    bars(a0, a1, 0.5, 1.65, 0.1, cc, 0.125);
    for (let u = a0; u <= a1 + 0.01; u += (a1 - a0) / 3)
      B.box('metal', u - 0.04, u + 0.04, 0.1, 1.8, 0.06, 0.14, cc, 'fblrt');
    bars(gu, gu + gw, 0.24, 1.7, 0.1, cc, 0.12);
  }
  if (f === 'low') B.box(pick(['brick', 'plaster']), a0, a1, 0.1, 0.8, 0, 0.22, lc, 'ftlrb');
  if (f === 'wall') {
    B.box('plaster', a0, a1, 0.1, 1.9, 0, 0.18, lc, 'ftlrb');
    B.box('concrete', a0 - 0.03, a1 + 0.03, 1.9, 1.96, -0.04, 0.22, [1.1, 1.1, 1.05], 'ftlrbu');
    garageDoor(gu, gw, 0.24, 1.75, 0.08, 'roll', C('#4b4a46'));
  }
  if (f === 'wood') {
    B.box('wood', a0, a1, 0.2, 1.75, 0.03, 0.08, C('#7a4a2a'), 'ftb');
    for (let u = a0; u <= a1; u += (a1 - a0) / 4)
      B.box('wood', u - 0.05, u + 0.05, 0.1, 1.85, 0.08, 0.17, C('#5a3520'), 'fblrt');
    garageDoor(gu, gw, 0.24, 1.55, 0.05, 'slat', C('#7a4a2a'));
  }
  if (f === 'hedge') for (let u = a0 + 0.35; u < a1; u += 0.55) bush(u, 0.4, 0.48, rr(1.0, 1.25), 0.42, 'hedge');
  if (f !== 'open') solid('', a0, a1, 0, 0.3);
  if (['bars', 'wall', 'wood'].includes(f)) solid('', gu, gu + gw, 0, 0.2);
  if (f !== 'open') {
    B.box('plaster', gRight ? a1 : a0 - 0.45, gRight ? a1 + 0.42 : a0, 0.1, 1.75, -0.01, 0.4, lc, 'fblrt');
    meters(gRight ? a1 + 0.03 : a0 - 0.42, -0.01);
  }
  const gm = pick(['concrete', 'tiles', 'redtile', 'concrete']);
  floor(gm, gu - 0.1, gu + gw + 0.1, 0, set, 0.2, 0.21);
  lawn(a0, door - 0.1, 0.22, set, 0.2);
  lawn(door + 1.05, a1, 0.22, set, 0.2);
  floor('tiles', door - 0.1, door + 1.05, 0.0, set, 0.205, 0.215);
  B.box('plaster', -0.08, 0.08, 0.1, rr(1.2, 1.9), 0.2, set, lc, 'flrt');
  for (let i = 0; i < 3; i++)
    if (R() < 0.6)
      bush(
        rr(a0 + 0.4, a1 - 0.4),
        rr(set - 0.7, set - 0.4),
        rr(0.35, 0.7),
        rr(0.4, 1.1),
        rr(0.3, 0.5),
        pick(['hedge', 'geranio', 'fern']),
      );
  if (R() < 0.5) pot(door - 0.25, set - 0.3, rr(0.7, 1.1), 0.2, R() < 0.6 ? 1 : 0);
  return {
    drive: [gu, gu + gw],
    dm: pick(['concrete', 'tiles', 'concrete']),
    walk: pick(['tiles', 'tiles', 'concrete', 'redtile']),
    wc: pick([
      [1, 1, 1],
      [1.2, 1.12, 1.0],
      [0.9, 0.92, 0.95],
      [1.1, 1.0, 0.9],
    ]),
  };
}

// vereda + cantero + cordón frente a un lote
const SW = 1.6,
  VE = 3.75,
  CU = 3.9; // distancias desde la línea municipal
function strip(w, s) {
  const ds = [s.drive, s.drive2].filter(Boolean).sort((a, b) => a[0] - b[0]);
  let u = 0;
  const seg = [];
  for (const d of ds) {
    seg.push([u, d[0], 0]);
    seg.push([d[0], d[1], 1]);
    u = d[1];
  }
  seg.push([u, w, 0]);
  floor(
    s.walk === 'redtile' ? 'tiles' : s.walk,
    0,
    w,
    -SW,
    0,
    0.17,
    0.2,
    s.walk === 'redtile' ? [1.34, 1.09, 0.9] : s.wc,
  );
  for (const [a, b, dr] of seg) {
    if (b - a < 0.02) continue;
    const cc = [1.12, 1.08, 1.0];
    if (!dr) {
      if (s.verge) floor(s.verge, a, b, -VE, -SW, 0.158, 0.165, s.vc || [1, 0.98, 0.95]);
      else lawn(a, b, -VE, -SW, 0.158, {verge: 1});
      B.quad('concrete', [a, 0, CU], [b, 0, CU], [b, 0.125, CU - 0.035], [a, 0.125, CU - 0.035], cc);
      B.quad(
        'concrete',
        [a, 0.125, CU - 0.035],
        [b, 0.125, CU - 0.035],
        [b, 0.152, CU - 0.07],
        [a, 0.152, CU - 0.07],
        cc,
      );
      B.quad('concrete', [a, 0.152, CU - 0.07], [b, 0.152, CU - 0.07], [b, 0.158, VE], [a, 0.158, VE], cc);
      B.box('concrete', a, a + 0.06, -0.02, 0.166, -CU + 0.04, -SW, [1, 0.97, 0.9], 'lrt');
      B.box('concrete', b - 0.06, b, -0.02, 0.166, -CU + 0.04, -SW, [1, 0.97, 0.9], 'lrt');
    } else {
      const rt = s.dm === 'redtile',
        dm = rt ? 'tiles' : s.dm,
        dc = rt ? [1.42, 1.0, 0.82] : [1, 0.98, 0.94];
      B.quad('concrete', [a, 0, CU], [b, 0, CU], [b, 0.04, CU - 0.05], [a, 0.04, CU - 0.05], cc);
      floor(dm, a, b, -CU + 0.05, -2.6, 0.04, 0.165, dc);
      floor(dm, a, b, -2.6, -SW, 0.165, 0.17, dc);
    }
  }
}
const FR = {
  SW: z => basis([0, 0, -1], [0, 1, 0], [1, 0, 0], [-7.5, 0, z]),
  NE: z => basis([0, 0, 1], [0, 1, 0], [-1, 0, 0], [7.5, 0, z]),
  toS: p => basis([1, 0, 0], [0, 1, 0], [0, 0, 1], [p[0], 0, p[1]]),
  toN: p => basis([-1, 0, 0], [0, 1, 0], [0, 0, -1], [p[0], 0, p[1]]),
  toE: p => basis([0, 0, -1], [0, 1, 0], [1, 0, 0], [p[0], 0, p[1]]),
  toW: p => basis([0, 0, 1], [0, 1, 0], [-1, 0, 0], [p[0], 0, p[1]]),
};
const frame = (kind, z0) => FR[kind](z0);
const clave = (x, z) => {
  const c = x < -26 ? 'a' : x < 0 ? 'b' : x < 26 ? 'c' : x < 48 ? 'd' : 'e';
  return (c === 'a' || c === 'e' ? 'L' + Math.floor((z + 130) / 50) : Math.floor((z + 130) / 20)) + '_' + c;
};
const ck = (m, w) => {
  const v = new T.Vector3(w / 2, 0, -4).applyMatrix4(m);
  return clave(v.x, v.z);
};
export const K = {},
  extra = []; // K: caja de herramientas que usan barrio.js, chino.js e interior.js
function lot(kind, z0, w, fn, o, sinVereda) {
  const m = frame(kind, z0);
  B.at(m, ck(m, w));
  floor('dirt', 0, w, 0.0, 9.5, 0.15, 0.165, [0.78, 0.76, 0.7]);
  const v = fn(w, o || {});
  if (!sinVereda) strip(w, v);
  // plano para la pantalla de la camioneta
  const a = new T.Vector3(0.3, 0, -4).applyMatrix4(m),
    b = new T.Vector3(w - 0.3, 0, -13).applyMatrix4(m),
    mia = o === CASAS_SO.find(q => q[1].mia)?.[1];
  (K.plano ??= []).push({
    x: Math.min(a.x, b.x),
    z: Math.min(a.z, b.z),
    w: Math.abs(a.x - b.x),
    h: Math.abs(a.z - b.z),
    c: mia ? '#c08a35' : '#2a323c',
  });
  return v;
}
function sideWall(kind, z0, w, c, h = 1.9) {
  const m = frame(kind, z0);
  B.at(m, ck(m, w));
  B.box('plaster', 0, w, 0.1, h, 0, 0.18, c, 'ftlrb');
  B.box('concrete', -0.02, w + 0.02, h, h + 0.06, -0.04, 0.22, [1.1, 1.1, 1.05], 'ftlrbu');
  solid('', 0, w, 0, 0.3);
  strip(w, {walk: 'concrete', wc: [1.1, 1.05, 0.98]});
}

function corner(x, z, sx, sz) {
  // ochava redondeada
  B.at(new T.Matrix4(), Math.floor((z + 130) / 20) + '_' + (x < 0 ? 'b' : 'c'));
  const Rr = 2.7,
    k = CU - Rr,
    pts = [[CU, 0]];
  for (let i = 0; i <= 8; i++) {
    const a = ((i / 8) * Math.PI) / 2;
    pts.push([k + Math.cos(a) * Rr, k + Math.sin(a) * Rr]);
  }
  pts.push([0, CU]);
  const f = sx * sz > 0;
  const P = (p, y, o = 0) => {
    const l = Math.hypot(p[0] - k * 0, p[1]);
    return [x + sx * p[0] * (1 - o / (l || 1)), y, z + sz * p[1] * (1 - o / (l || 1))];
  };
  const q = (a, b, c, d, m, col) => (f ? B.quad(m, d, c, b, a, col) : B.quad(m, a, b, c, d, col));
  for (let i = 0; i < pts.length - 1; i++) {
    const a = pts[i],
      b = pts[i + 1];
    q(
      P([0.001, 0.001], 0.2),
      P(a, 0.158, 0.15),
      P(b, 0.158, 0.15),
      P([0.001, 0.001], 0.2),
      'concrete',
      [1.12, 1.06, 0.98],
    );
    q(P(b, 0.0), P(b, 0.15, 0.06), P(a, 0.15, 0.06), P(a, 0.0), 'concrete', [1.12, 1.08, 1.0]);
    q(P(b, 0.15, 0.06), P(b, 0.158, 0.15), P(a, 0.158, 0.15), P(a, 0.15, 0.06), 'concrete', [1.12, 1.08, 1.0]);
  }
}

function pole(x, z, h = 7.6, lampSide = 0, wood = true) {
  B.at(new T.Matrix4(), Math.floor((z + 130) / 20) + '_' + (x < 0 ? 'b' : 'c'));
  const c = wood ? [0.42, 0.31, 0.22] : [0.9, 0.9, 0.88],
    l = [(R() - 0.5) * 0.25, (R() - 0.5) * 0.25];
  B.cyl(wood ? 'pole' : 'concrete', x, z, 0, h, 0.13, 0.09, c, 10, l);
  const X = x + l[0],
    Zz = z + l[1];
  B.box('wood', X - 0.75, X + 0.75, h - 0.55, h - 0.45, -Zz - 0.045, -Zz + 0.045, [0.35, 0.26, 0.18], 'fblrtu');
  for (const a of [-0.65, -0.25, 0.25, 0.65])
    B.cyl('paint', X + a, Zz, h - 0.45, h - 0.32, 0.035, 0.025, [0.55, 0.5, 0.42], 7);
  col.c.push({x, z, r: 0.16});
  if (lampSide) {
    const e = X + lampSide * 1.9;
    B.tube(
      'metal',
      [
        [X, h - 1.3, Zz],
        [X + lampSide * 0.9, h - 0.75, Zz],
        [e, h - 0.6, Zz],
      ],
      0.028,
      [0.45, 0.46, 0.47],
      6,
    );
    B.box(
      'metal',
      Math.min(e, e + lampSide * 0.55),
      Math.max(e, e + lampSide * 0.55),
      h - 0.66,
      h - 0.54,
      -Zz - 0.12,
      -Zz + 0.12,
      [0.5, 0.51, 0.52],
      'fblrt',
    );
    B.box(
      'lamp',
      Math.min(e, e + lampSide * 0.5),
      Math.max(e, e + lampSide * 0.5),
      h - 0.68,
      h - 0.66,
      -Zz - 0.1,
      -Zz + 0.1,
      [1, 1, 1],
      'fblru',
    );
    lamps.push(new T.Vector3(e + lampSide * 0.25, h - 0.7, Zz));
  }
  return new T.Vector3(X, h, Zz);
}
export const lamps = [];
function cable(a, b, sag, r = 0.011, c = [0.02, 0.02, 0.022]) {
  const n = 14,
    p = [];
  for (let i = 0; i <= n; i++) {
    const t = i / n;
    p.push([a.x + (b.x - a.x) * t, a.y + (b.y - a.y) * t - sag * 4 * t * (1 - t), a.z + (b.z - a.z) * t]);
  }
  B.at(new T.Matrix4(), 'w' + Math.floor((a.z + 130) / 40));
  B.tube('metal', p, r, c, 3);
}
function basket(x, z) {
  B.at(new T.Matrix4(), Math.floor((z + 130) / 20) + '_' + (x < 0 ? 'b' : 'c'));
  B.cyl('metal', x, z, 0.1, 1.05, 0.03, 0.03, BLACK, 7);
  const y = 1.05;
  for (const k of [0, 0.16, 0.32])
    for (const [a, b] of [
      [
        [-0.45, -0.2],
        [0.45, -0.2],
      ],
      [
        [0.45, -0.2],
        [0.45, 0.2],
      ],
      [
        [0.45, 0.2],
        [-0.45, 0.2],
      ],
      [
        [-0.45, 0.2],
        [-0.45, -0.2],
      ],
    ])
      B.tube(
        'metal',
        [
          [x + a[1], y + k, z + a[0]],
          [x + b[1], y + k, z + b[0]],
        ],
        0.009,
        BLACK,
        4,
      );
  for (let i = 0; i <= 8; i++)
    for (const s of [-0.2, 0.2])
      B.tube(
        'metal',
        [
          [x + s, y, z - 0.45 + i * 0.1125],
          [x + s, y + 0.32, z - 0.45 + i * 0.1125],
        ],
        0.006,
        BLACK,
        3,
      );
  for (let i = 0; i <= 8; i++)
    B.tube(
      'metal',
      [
        [x - 0.2, y, z - 0.45 + i * 0.1125],
        [x + 0.2, y, z - 0.45 + i * 0.1125],
      ],
      0.006,
      BLACK,
      3,
    );
  col.c.push({x, z, r: 0.12});
}
function sign(x, z, rot) {
  const m = new T.Matrix4().makeRotationY(rot).setPosition(x, 0, z);
  B.at(m, Math.floor((z + 130) / 20) + '_' + (x < 0 ? 'b' : 'c'));
  B.cyl('metal', 0, 0, 0.1, 2.55, 0.03, 0.03, [0.35, 0.36, 0.37], 8);
  signs.push({m});
  col.c.push({x, z, r: 0.1});
}
export const signs = [];

export function buildWorld(scene) {
  // --- calzadas ---
  const road = (mat, x0, x1, z0, z1) => {
    const g = new T.PlaneGeometry(x1 - x0, z1 - z0, 2, Math.ceil(Math.abs(z1 - z0) / 8));
    g.rotateX(-Math.PI / 2);
    g.translate((x0 + x1) / 2, 0, (z0 + z1) / 2);
    const uv = g.attributes.uv,
      p = g.attributes.position;
    for (let i = 0; i < uv.count; i++) uv.setXY(i, p.getX(i) / 1.7, p.getZ(i) / 1.7);
    const m = new T.Mesh(g, mat);
    m.receiveShadow = true;
    m.userData.piso = 1;
    scene.add(m);
    return m;
  };
  road(MAT.asphalt, -CU - 0.02, CU + 0.02, Z2 - 3.92, 143);
  road(MAT.cross2, -42.12, -CU, Z2 - CU, Z2 + CU);
  road(MAT.cross2, CU, XA - 3.5, Z2 - CU, Z2 + CU);
  road(MAT.avenida, XA - 3.5, XA + 3.5, Z2 - CU, 165);
  {
    const m = road(MAT.asphalt, -7.6, 7.6, Z2 - 3.9, Z2 + 7.6);
    m.position.y = -0.005;
  } // relleno bajo las ochavas
  const g0 = new T.Mesh(new T.PlaneGeometry(460, 560).rotateX(-Math.PI / 2).translate(0, -0.03, 60), MAT.dirt.clone());
  g0.material.vertexColors = false;
  g0.material.color.set(0x5a5648);
  g0.receiveShadow = true;
  scene.add(g0);
  // --- la cuadra, casa por casa: 13 + 7 de un lado y 14 + 7 enfrente (casas.js y casas2.js) ---
  let z = 79.3;
  for (const [wd, s] of CASAS_SO) {
    lot('SW', z, wd, real, s);
    z -= wd;
  }
  z = -59.7;
  for (const [wd, s] of CASAS_NE) {
    lot('NE', z, wd, real, s);
    z += wd;
  }
  z = 79.3;
  SO2.forEach(([wd, s], i) => {
    z += wd;
    lot('SW', z, wd, real, s, i === 6);
  });
  z = 79.3;
  NE2.forEach(([wd, s], i) => {
    lot('NE', z, wd, real, s, i === 6);
    z += wd;
  });
  for (const [x, wd, s] of CASAS_ESQUINA) if (x < 46) lot('toS', [x, Z2 - 7.5], wd, s ? real : casa, s || {});
  sideWall('toN', [-7.5, Z2 + 7.5], 22.3, C('#d2aa5c'));
  sideWall('toN', [29.8, Z2 + 7.5], 22.3, C('#8a6a55')); // costados de las casas de la esquina
  for (let i = 0; i < 2; i++) lot('toN', [-29.8 - i * 8, Z2 + 7.5], 8, casa);
  for (let i = 0; i < 3; i++) lot('toS', [45.4 + i * 8.6, Z2 - 7.5], 8.6, casa);
  lot('toE', [-46, Z2 + 8.65], 8.65, casa);
  lot('toE', [-46, Z2], 8.65, casa);
  corner(-7.5, Z2 + 7.5, 1, -1);
  corner(7.5, Z2 + 7.5, -1, -1);
  corner(-7.5, Z2 - 7.5, 1, 1);
  corner(7.5, Z2 - 7.5, -1, 1);
  Object.assign(K, {
    B,
    C,
    hx,
    rr,
    R,
    pick,
    lot,
    strip,
    real,
    casa,
    floor,
    lawn,
    wall,
    solid,
    bars,
    gwindow,
    gdoor,
    garageDoor,
    roofFront,
    roofGable,
    roofPlane,
    sideWall,
    pole,
    cable,
    basket,
    tank,
    bush,
    pot,
    frame,
    ck,
    clave,
    basis,
    wp,
    groundY,
    lamps,
    lawns,
    trees: extra,
    col,
    palms,
    bushes,
    chimney,
    antenna,
    Z2,
    XA,
    CU,
    SO: CASAS_SO,
    NE: CASAS_NE,
    SO2,
    NE2,
  });
  const barrio = construirBarrio(scene, K),
    chino = construirChino(scene, K),
    casaInt = construirInterior(scene, K);
  // --- postes (posición real) y cables ---
  const PL = [
      [139, 1],
      [108.8, 1],
      [90, 0],
      [79.7, 0],
      [58.9, 1],
      [37.5, 0],
      [28.8, 0],
      [9.1, 1],
      [-20.7, 0],
      [-39.9, 1],
      [-54.5, 0],
    ],
    PR = [
      [139.4, 1],
      [128.6, 0],
      [112.6, 1],
      [99, 0],
      [78.6, 1],
      [68.8, 0],
      [49.3, 1],
      [16.5, 0],
      [7.4, 1],
      [-1.9, 0],
      [-30.6, 1],
      [-41, 0],
      [-50.7, 1],
    ];
  const L = PL.map(([q, l], i) => pole(-4.75, q, 7.6 + (i % 3) * 0.25, l)),
    Rr = PR.map(([q, l], i) => pole(4.7, q, 7.5 + (i % 3) * 0.25, -l));
  for (const A of [L, Rr])
    for (let i = 1; i < A.length; i++)
      for (const [o, y, r] of [
        [-0.65, -0.3, 0.012],
        [-0.25, -0.3, 0.01],
        [0.25, -0.3, 0.01],
        [0.65, -0.3, 0.012],
        [0, -1.5, 0.022],
        [0.1, -1.9, 0.013],
      ])
        cable(
          A[i - 1].clone().add(new T.Vector3(o, y, 0)),
          A[i].clone().add(new T.Vector3(o, y, 0)),
          A[i - 1].distanceTo(A[i]) * rr(0.016, 0.03),
          r,
        );
  for (const [i, j] of [
    [0, 0],
    [1, 2],
    [4, 5],
    [5, 6],
    [7, 8],
    [8, 10],
    [9, 11],
    [10, 12],
  ])
    cable(L[i].clone().add(new T.Vector3(0.2, -0.7, 0)), Rr[j].clone().add(new T.Vector3(-0.2, -0.9, 0)), 0.45, 0.01);
  for (const p of L)
    for (const e of [-3.5, 3])
      cable(p.clone().add(new T.Vector3(0, -0.9, 0)), new T.Vector3(-11.2, 3.5, p.z + e), 0.35, 0.008);
  for (const p of Rr)
    for (const e of [-3, 4])
      cable(p.clone().add(new T.Vector3(0, -0.9, 0)), new T.Vector3(11.2, 3.5, p.z + e), 0.35, 0.008);
  basket(-4.7, -4.9);
  basket(4.85, -14.6);
  basket(4.9, 8.3);
  basket(-4.75, 9.4);
  basket(-4.8, -14.4);
  basket(4.9, -31.2);
  basket(4.9, -44.5);
  basket(-4.8, 57.6);
  basket(-4.8, 38.6);
  basket(4.9, 30.6);
  basket(-4.7, -41.6);
  basket(4.9, 18.4);
  sign(-6.9, -59.4, Math.PI);
  // --- fusionar y mandar a la escena ---
  const tileGroups = [],
    meshes = [];
  for (const [k, ms] of chunks)
    for (const n in ms) {
      const g = ms[n],
        q = new T.BufferGeometry();
      q.setAttribute('position', new T.Float32BufferAttribute(g.p, 3));
      q.setAttribute('normal', new T.Float32BufferAttribute(g.n, 3));
      q.setAttribute('uv', new T.Float32BufferAttribute(g.u, 2));
      q.setAttribute('color', new T.Float32BufferAttribute(g.c, 3));
      q.setIndex(g.i);
      const m = new T.Mesh(q, MAT[n]);
      m.castShadow =
        !['glass', 'curtain', 'dark', 'grass', 'campo', 'techo'].includes(n) || (n === 'curtain' && k.startsWith('L_'));
      m.receiveShadow = true;
      m.userData.st = 1;
      m.userData.mat = n;
      if (n === 'metal') for (const r of TRAMOS) if (r.key === k) r.malla = m;
      q.computeBoundingSphere();
      if (n === 'glass') m.renderOrder = 3;
      scene.add(m);
      meshes.push(m);
    }
  for (const [k, g] of tiles) {
    const n = g.m.length / 16,
      m = new T.InstancedMesh(tileGeo, MAT.teja, n);
    m.instanceMatrix.array.set(g.m);
    m.instanceColor = new T.InstancedBufferAttribute(new Float32Array(g.c), 3);
    m.castShadow = true;
    m.receiveShadow = true;
    m.computeBoundingSphere();
    scene.add(m);
    tileGroups.push(m);
  }
  for (const s of signs) {
    const c = document.createElement('canvas');
    c.width = 512;
    c.height = 150;
    const x = c.getContext('2d');
    x.fillStyle = '#12243f';
    x.fillRect(0, 0, 512, 150);
    x.strokeStyle = '#e8e8e8';
    x.lineWidth = 5;
    x.strokeRect(9, 9, 494, 132);
    x.fillStyle = '#f2f2f2';
    x.textAlign = 'center';
    x.font = '700 66px "Barlow Condensed",Arial Narrow,sans-serif';
    x.fillText('BYTE', 256, 82);
    x.font = '500 34px "Barlow Condensed",Arial Narrow,sans-serif';
    x.fillText('100', 256, 124);
    const t = new T.CanvasTexture(c);
    t.colorSpace = T.SRGBColorSpace;
    t.anisotropy = 8;
    const m = new T.Mesh(
      new T.BoxGeometry(0.95, 0.28, 0.012),
      new T.MeshStandardMaterial({map: t, roughness: 0.4, metalness: 0.1}),
    );
    m.applyMatrix4(
      s.m
        .clone()
        .multiply(new T.Matrix4().makeTranslation(0, 2.4, 0).multiply(new T.Matrix4().makeRotationY(Math.PI / 2))),
    );
    m.castShadow = true;
    scene.add(m);
  }
  return {tileGroups, barrio, chino, casa: casaInt, plano: K.plano, chunks: meshes, rejas: TRAMOS};
}
// altura del piso en (x,z): la usan las ruedas, los pies y el pasto. Es la distancia al cordón más cercano convertida en escalón
const escalon = d => {
  if (d < 0.0) return 0;
  const t = Math.min(1, d / 0.17);
  return 0.155 * t * t * (3 - 2 * t) + (d > 0.17 ? Math.min(0.045, (d - 0.17) * 0.012) : 0);
};
export function groundY(x, z) {
  const m = z < 143 ? Math.abs(x) - 3.6 : distVuelta(x, z),
    p = x < XA + 3.5 ? Math.abs(z - Z2) - 3.6 : 9,
    a = z < 165 ? Math.abs(x - XA) - 3.5 : Math.max(x - 62, z - 211, 44 - x - Math.max(0, 171 - z) * 1.05);
  return escalon(Math.min(m, p, a));
}
