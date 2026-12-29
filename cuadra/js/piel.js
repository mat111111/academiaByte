// PIEL: superficies de carrocería calculadas, sin archivos de modelo.
// Igual que un barco: se definen "cuadernas" (curvas medidas en metros) y se tiende una piel suave entre ellas.
// Cada vértice guarda además dos datos (aP): en qué parte de la sección está. El shader los usa para pintar
// vidrios, juntas y luces con borde nítido a cualquier distancia, algo que una textura no puede dar.
import * as T from 'three';

// interpola suave una tabla [[z,valor],...] (Catmull-Rom monótona simple)
export const tab = t => x => {
  if (x <= t[0][0]) return t[0][1];
  const n = t.length;
  if (x >= t[n - 1][0]) return t[n - 1][1];
  let i = 1;
  while (t[i][0] < x) i++;
  const [x0, y0] = t[i - 1],
    [x1, y1] = t[i],
    h = x1 - x0,
    k = (x - x0) / h,
    m = (a, b, c) => {
      if (!a || !c) return 0;
      const d1 = (b[1] - a[1]) / (b[0] - a[0]),
        d2 = (c[1] - b[1]) / (c[0] - b[0]);
      return d1 * d2 <= 0 ? 0 : (2 * d1 * d2) / (d1 + d2);
    };
  const s0 = (y1 - y0) / h,
    m0 = i > 1 ? m(t[i - 2], t[i - 1], t[i]) : s0,
    m1 = i < n - 1 ? m(t[i - 1], t[i], t[i + 1]) : s0,
    k2 = k * k,
    k3 = k2 * k;
  return (2 * k3 - 3 * k2 + 1) * y0 + (k3 - 2 * k2 + k) * h * m0 + (-2 * k3 + 3 * k2) * y1 + (k3 - k2) * h * m1;
};
export const ss = (a, b, x) => {
    x = Math.min(1, Math.max(0, (x - a) / (b - a)));
    return x * x * (3 - 2 * x);
  },
  g2 = (x, c, w) => Math.exp(-(((x - c) / w) ** 2));
const CP = [
  [0, 1, 0],
  [0.34, 1, -0.006],
  [0.62, 1, -0.045],
  [0.83, 1, -0.17],
  [0.945, 1, -0.42],
  [0.985, 1, -0.85],
  [1, 0, 0.35],
  [1, 0, -0.55],
  [0.992, -1, 0.95],
  [0.968, -1, 0.48],
  [0.895, -1, 0.18],
  [0.7, -1, 0.045],
  [0.38, -1, 0.008],
  [0, -1, 0],
]; // [x/ancho, extremo, desplazamiento]
function outline(v, n, {wid, fr, re}) {
  const W = wid(v),
    F = fr(v),
    R = re(v),
    P = CP.map(([x, e, d]) => new T.Vector2(x * W, e > 0 ? F + d * (1 + 0.0 * v) : e < 0 ? R + d : d));
  P.unshift(new T.Vector2(-P[1].x, P[1].y));
  P.push(new T.Vector2(-P[P.length - 2].x, P[P.length - 2].y));
  const out = [];
  const m = P.length - 3;
  for (let i = 0; i <= n; i++) {
    const t = (i / n) * m,
      k = Math.min(m - 1, Math.floor(t)),
      f = t - k,
      a = P[k],
      b = P[k + 1],
      c = P[k + 2],
      d = P[k + 3];
    const h = (p0, p1, p2, p3) =>
      0.5 *
      (2 * p1 + (-p0 + p2) * f + (2 * p0 - 5 * p1 + 4 * p2 - p3) * f * f + (-p0 + 3 * p1 - 3 * p2 + p3) * f * f * f);
    out.push([Math.max(0, h(a.x, b.x, c.x, d.x)), h(a.y, b.y, c.y, d.y)]);
  }
  return out;
}

export function shell(Q) {
  const {belt, top, cantX, cantY, wid, sculpt, NS, NV, NU, y0: Y0} = Q;
  const pos = [],
    prm = [],
    idx = [];
  const rings = [];
  for (let j = 0; j <= NV; j++) rings.push(outline(Math.pow(j / NV, 0.92), NS, Q));
  const add = (x, y, z, a, b) => {
    pos.push(x, y, z);
    prm.push(a, b);
    return pos.length / 3 - 1;
  };
  for (const s of [1, -1]) {
    const low = [];
    for (let j = 0; j <= NV; j++) {
      const v = Math.pow(j / NV, 0.92),
        row = [];
      for (let i = 0; i <= NS; i++) {
        let [x, z] = rings[j][i];
        const y0 = Y0(z),
          y = y0 + (belt(z) - y0) * v;
        const side = ss(0.55, 0.9, x / wid(v));
        let zz;
        [x, zz] = sculpt(x, y, z, v, side);
        row.push(add(s * x, y, zz, 0, v));
      }
      low.push(row);
    }
    const up = [low[NV]];
    const xb = rings[NV];
    for (let k = 1; k <= NU; k++) {
      const u = k / NU,
        row = [];
      for (let i = 0; i <= NS; i++) {
        const z = xb[i][1],
          Xb = xb[i][0],
          Yb = belt(z),
          Xr = Math.min(cantX(z), Xb * 0.985),
          Yr = Math.max(cantY(z), Yb + 0.004),
          Yc = Math.max(top(z), Yr + 0.002);
        let x, y;
        // costado hasta el borde del techo, redondeo, y techo bombeado hasta el centro
        const A = [Xb, Yb],
          B = [Xr, Yr],
          hgt = Yr - Yb,
          c = Math.min(0.055, hgt * 0.35);
        const L = Math.hypot(Xb - Xr, hgt) || 1,
          e1 = [B[0] + ((A[0] - B[0]) / L) * c, B[1] + ((A[1] - B[1]) / L) * c],
          roof = q => [Xr * (1 - q), Yr + (Yc - Yr) * (1 - Math.pow(1 - q, 2.3))],
          qe = Math.min(0.12, 0.075 / Math.max(0.1, Xr)),
          e2 = roof(qe);
        if (u <= 0.42) {
          const t = u / 0.42;
          x = A[0] + (e1[0] - A[0]) * t + 0.02 * Math.sin(t * 3.14159) * ss(0.1, 0.4, hgt);
          y = A[1] + (e1[1] - A[1]) * t;
        } else if (u <= 0.54) {
          const t = (u - 0.42) / 0.12;
          x = (1 - t) ** 2 * e1[0] + 2 * t * (1 - t) * B[0] + t * t * e2[0];
          y = (1 - t) ** 2 * e1[1] + 2 * t * (1 - t) * (B[1] + 0.004) + t * t * e2[1];
        } else {
          const t = (u - 0.54) / 0.46;
          [x, y] = roof(qe + (1 - qe) * t);
        }
        if (Q.hood) y += Q.hood(x, z); // nervios del capó
        row.push(add(s * x, y, z + (u > 0.5 ? 0 : 0), u, 2));
      }
      up.push(row);
    }
    const face = (A, B) => {
      for (let i = 0; i < NS; i++) {
        const a = A[i],
          b = A[i + 1],
          c = B[i + 1],
          d = B[i];
        s > 0 ? idx.push(a, b, c, a, c, d) : idx.push(a, c, b, a, d, c);
      }
    };
    for (let j = 0; j < NV; j++) face(low[j], low[j + 1]);
    for (let k = 0; k < NU; k++) face(up[k], up[k + 1]);
  }
  let g = new T.BufferGeometry();
  g.setAttribute('position', new T.Float32BufferAttribute(pos, 3));
  g.setAttribute('aP', new T.Float32BufferAttribute(prm, 2));
  g.setIndex(idx);
  // normales soldando los vértices que coinciden (centro del auto y unión cintura)
  g.computeVertexNormals();
  const n = g.attributes.normal,
    p = g.attributes.position,
    m = new Map(),
    v = new T.Vector3();
  for (let i = 0; i < p.count; i++) {
    const k = Math.round(p.getX(i) * 4000) + '_' + Math.round(p.getY(i) * 4000) + '_' + Math.round(p.getZ(i) * 4000);
    (m.get(k) || m.set(k, []).get(k)).push(i);
  }
  for (const a of m.values())
    if (a.length > 1) {
      v.set(0, 0, 0);
      for (const i of a) v.add(new T.Vector3().fromBufferAttribute(n, i));
      v.normalize();
      for (const i of a) n.setXYZ(i, v.x, v.y, v.z);
    }
  return g;
}
