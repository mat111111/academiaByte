// FORMAS: caja de herramientas para construir piezas con código (las usan la cabina, la moto y el piloto).
import * as T from 'three';
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js';
import {RoundedBoxGeometry} from 'three/addons/geometries/RoundedBoxGeometry.js';

export const V = (x, y, z) => new T.Vector3(x, y, z);
// sección: [z, centro y, medio ancho, alto hacia arriba, alto hacia abajo, exponente (2=óvalo, 4=casi rectángulo)]
export function loft(S, n = 36, m = 6, cap = true) {
  const P = [],
    I = [];
  const at = t => {
    const k = Math.min(S.length - 2, Math.floor(t)),
      f = t - k,
      a = S[Math.max(0, k - 1)],
      b = S[k],
      c = S[k + 1],
      d = S[Math.min(S.length - 1, k + 2)];
    return b.map(
      (_, i) =>
        0.5 *
        (2 * b[i] +
          (c[i] - a[i]) * f +
          (2 * a[i] - 5 * b[i] + 4 * c[i] - d[i]) * f * f +
          (3 * b[i] - a[i] - 3 * c[i] + d[i]) * f * f * f),
    );
  };
  const N = (S.length - 1) * m;
  for (let j = 0; j <= N; j++) {
    const [z, cy, w, u, l, e] = at(j / m);
    for (let i = 0; i <= n; i++) {
      const a = (i / n) * 6.283185,
        c = Math.cos(a),
        s = Math.sin(a),
        q = 2 / e;
      P.push(
        Math.sign(c) * Math.pow(Math.abs(c), q) * w,
        cy + Math.sign(s) * Math.pow(Math.abs(s), q) * (s > 0 ? u : l),
        z,
      );
    }
  }
  for (let j = 0; j < N; j++)
    for (let i = 0; i < n; i++) {
      const a = j * (n + 1) + i,
        b = a + n + 1;
      I.push(a, a + 1, b, a + 1, b + 1, b);
    }
  if (cap)
    for (const j of [0, N]) {
      const [z, cy] = at(j / m),
        o = P.length / 3;
      P.push(0, cy, z);
      for (let i = 0; i < n; i++) {
        const a = j * (n + 1) + i;
        j ? I.push(o, a, a + 1) : I.push(o, a + 1, a);
      }
    }
  const g = new T.BufferGeometry();
  g.setAttribute('position', new T.Float32BufferAttribute(P, 3));
  g.setIndex(I);
  g.computeVertexNormals();
  const no = g.attributes.normal;
  for (let j = 0; j <= N; j++) {
    const a = j * (n + 1),
      b = a + n,
      v = V(0, 0, 0)
        .fromBufferAttribute(no, a)
        .add(V(0, 0, 0).fromBufferAttribute(no, b))
        .normalize();
    no.setXYZ(a, v.x, v.y, v.z);
    no.setXYZ(b, v.x, v.y, v.z);
  }
  // si quedó al revés (secciones de adelante hacia atrás), se da vuelta
  if (S[0][0] > S.at(-1)[0]) {
    const ix = g.index.array;
    for (let i = 0; i < ix.length; i += 3) {
      const t = ix[i];
      ix[i] = ix[i + 1];
      ix[i + 1] = t;
    }
    for (let i = 0; i < no.array.length; i++) no.array[i] *= -1;
  }
  return g;
}
export const tube = (p, r, s = 24, q = 10) => new T.TubeGeometry(new T.CatmullRomCurve3(p.map(a => V(...a))), s, r, q);
export const cyl = (a, b, r0, r1 = r0, n = 20) => {
  const A = V(...a),
    B = V(...b),
    d = B.clone().sub(A),
    g = new T.CylinderGeometry(r1, r0, d.length(), n);
  g.applyQuaternion(new T.Quaternion().setFromUnitVectors(V(0, 1, 0), d.normalize()));
  g.translate((A.x + B.x) / 2, (A.y + B.y) / 2, (A.z + B.z) / 2);
  return g;
};
export const box = (c, s, r = 0.008, e = [0, 0, 0]) => {
  const g = new RoundedBoxGeometry(...s, 3, r);
  g.applyMatrix4(new T.Matrix4().compose(V(...c), new T.Quaternion().setFromEuler(new T.Euler(...e)), V(1, 1, 1)));
  return g;
};
export const lathe = (p, n = 40) =>
  new T.LatheGeometry(
    p.map(a => new T.Vector2(...a)),
    n,
  );
export const mv = (g, p, r = [0, 0, 0], s = [1, 1, 1]) =>
  g.applyMatrix4(new T.Matrix4().compose(V(...p), new T.Quaternion().setFromEuler(new T.Euler(...r)), V(...s)));

// superficie paramétrica: fn(u,v) devuelve el punto; nu y nv son las divisiones. "luz" invierte la cara visible
export function malla(fn, nu, nv, inv = false) {
  const P = [],
    UV = [],
    I = [];
  for (let j = 0; j <= nv; j++)
    for (let i = 0; i <= nu; i++) {
      const p = fn(i / nu, j / nv);
      P.push(p[0], p[1], p[2]);
      UV.push(i / nu, j / nv);
    }
  for (let j = 0; j < nv; j++)
    for (let i = 0; i < nu; i++) {
      const a = j * (nu + 1) + i,
        b = a + nu + 1;
      inv ? I.push(a, b, a + 1, a + 1, b, b + 1) : I.push(a, a + 1, b, a + 1, b + 1, b);
    }
  const g = new T.BufferGeometry();
  g.setAttribute('position', new T.Float32BufferAttribute(P, 3));
  g.setAttribute('uv', new T.Float32BufferAttribute(UV, 2));
  g.setIndex(I);
  g.computeVertexNormals();
  return g;
}
// almohadón: un cubo redondeado (norma de orden n) que después se deforma con "def": sirve para asientos, volante y apoyabrazos
export function almohadon(w, h, d, def, seg = [22, 22, 8], n = 7) {
  const g = new T.BoxGeometry(2, 2, 2, ...seg),
    p = g.attributes.position,
    q = new T.Vector3();
  for (let i = 0; i < p.count; i++) {
    q.fromBufferAttribute(p, i);
    const m = Math.max(Math.abs(q.x), Math.abs(q.y), Math.abs(q.z)),
      l = Math.pow(Math.pow(Math.abs(q.x), n) + Math.pow(Math.abs(q.y), n) + Math.pow(Math.abs(q.z), n), 1 / n);
    q.multiplyScalar(m / l);
    let v = [(q.x * w) / 2, (q.y * h) / 2, (q.z * d) / 2];
    if (def) v = def(v[0], v[1], v[2], q);
    p.setXYZ(i, ...v);
  }
  // BoxGeometry separa las caras: se sueldan las normales en los bordes para que la superficie sea continua
  g.computeVertexNormals();
  const nn = g.attributes.normal,
    m = new Map(),
    t = new T.Vector3();
  for (let i = 0; i < p.count; i++) {
    const k = Math.round(p.getX(i) * 2e4) + '_' + Math.round(p.getY(i) * 2e4) + '_' + Math.round(p.getZ(i) * 2e4);
    (m.get(k) || m.set(k, []).get(k)).push(i);
  }
  for (const a of m.values())
    if (a.length > 1) {
      t.set(0, 0, 0);
      for (const i of a) t.add(new T.Vector3().fromBufferAttribute(nn, i));
      t.normalize();
      for (const i of a) nn.setXYZ(i, t.x, t.y, t.z);
    }
  return g;
}
// rectángulo de esquinas redondas con su textura de 0 a 1: espejos y pantallas
export function lamina(w, h, r, skew = 0) {
  const s = new T.Shape(),
    a = w / 2,
    b = h / 2;
  s.moveTo(-a + r, -b);
  s.lineTo(a - r, -b);
  s.quadraticCurveTo(a, -b, a, -b + r);
  s.lineTo(a, b - r);
  s.quadraticCurveTo(a, b, a - r, b);
  s.lineTo(-a + r, b);
  s.quadraticCurveTo(-a, b, -a, b - r);
  s.lineTo(-a, -b + r);
  s.quadraticCurveTo(-a, -b, -a + r, -b);
  const g = new T.ShapeGeometry(s, 10),
    p = g.attributes.position,
    u = g.attributes.uv;
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i) + skew * p.getY(i);
    p.setX(i, x);
    u.setXY(i, x / w + 0.5, p.getY(i) / h + 0.5);
  }
  return g;
}
// costura: puntadas de hilo a lo largo de una curva
export function costura(p, paso = 0.0085, r = 0.0011) {
  const c = new T.CatmullRomCurve3(p.map(a => V(...a))),
    L = c.getLength(),
    n = Math.max(2, Math.floor(L / paso)),
    out = [];
  for (let i = 0; i < n; i++) {
    const a = c.getPointAt((i + 0.18) / n),
      b = c.getPointAt((i + 0.78) / n);
    out.push(cyl(a.toArray(), b.toArray(), r, r, 5));
  }
  return mergeGeometries(out);
}
// Lote: junta muchas piezas por grupo y material, así la placa de video recibe pocos paquetes
export class Lote {
  constructor() {
    this.g = {};
  }
  put(grupo, mat, g, c = [1, 1, 1]) {
    const q = g.index ? g.toNonIndexed() : g,
      n = q.attributes.position.count,
      a = new Float32Array(n * 3);
    const p = q.attributes.position;
    // "c" puede ser un color fijo o una función del punto (se evalúa por triángulo, así el límite entre colores queda recto)
    if (typeof c === 'function') {
      for (let i = 0; i < n; i += 3) {
        const k = c(
          (p.getX(i) + p.getX(i + 1) + p.getX(i + 2)) / 3,
          (p.getY(i) + p.getY(i + 1) + p.getY(i + 2)) / 3,
          (p.getZ(i) + p.getZ(i + 1) + p.getZ(i + 2)) / 3,
        );
        for (let j = 0; j < 9; j++) a[i * 3 + j] = k[j % 3];
      }
    } else for (let i = 0; i < a.length; i++) a[i] = c[i % 3];
    q.setAttribute('color', new T.BufferAttribute(a, 3));
    if (!q.attributes.uv) q.setAttribute('uv', new T.BufferAttribute(new Float32Array(n * 2), 2));
    for (const k of Object.keys(q.attributes)) if (!/^(position|normal|uv|color)$/.test(k)) q.deleteAttribute(k);
    q.morphAttributes = {};
    ((this.g[grupo] ??= {})[mat] ??= []).push(q);
  }
  montar(grupo, M, padre, o = {}) {
    const out = {};
    for (const k in this.g[grupo] || {}) {
      const m = new T.Mesh(mergeGeometries(this.g[grupo][k]), M[k]);
      m.castShadow = !(o.sinSombra || []).includes(k);
      m.receiveShadow = true;
      m.name = k;
      if ((o.ultimo || []).includes(k)) m.renderOrder = 6;
      padre.add(m);
      out[k] = m;
    }
    return out;
  }
}
