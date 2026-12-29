// BARRIO: lo que rodea a la cuadra. La vuelta del final, la plaza larga, la avenida, el club y los fondos de las casas.
import * as T from 'three';
import {MAT, CAMPO, TEX, patch} from './mats.js';
import {U} from './render.js';
import {grassMeshes} from './plants.js';

const ss = (a, b, x) => {
    x = Math.min(1, Math.max(0, (x - a) / (b - a)));
    return x * x * (3 - 2 * x);
  },
  I4 = new T.Matrix4();

// ---------- la vuelta: círculo de 16,3 m con un cuello que se abre desde la cuadra ----------
export const VU = {x: -0.5, z: 155.8, r: 8.15};
// distancia al cordón: negativa adentro de la calzada, positiva en el pasto
export function distVuelta(x, z) {
  const d = Math.hypot(x - VU.x, z - VU.z) - VU.r;
  if (z >= 150) return d;
  const s = ss(143, 149.2, z);
  return Math.min(d, Math.abs(x + 0.5 * s) - (3.6 + 1.05 * s));
}
const lado = (sg, z) => {
  const s = ss(143, 149.2, z);
  return [-0.5 * s + sg * (3.6 + 1.05 * s), z];
};
function contorno() {
  const p = [];
  for (const z of [139.5, 141, 143, 144, 145, 146, 147, 148, 149.05]) p.push(lado(-1, z));
  const a0 = Math.atan2(149.05 - VU.z, -5.15 - VU.x),
    a1 = Math.atan2(149.05 - VU.z, 4.15 - VU.x);
  const A = a0 + 2 * Math.PI;
  for (let i = 1; i < 56; i++) {
    const a = A + ((a1 - A) * i) / 56;
    p.push([VU.x + Math.cos(a) * VU.r, VU.z + Math.sin(a) * VU.r]);
  }
  for (const z of [149.05, 148, 147, 146, 145, 144, 143, 141, 138.8]) p.push(lado(1, z));
  return p;
}
// cordón de la avenida del lado de la plaza: viene de la esquina, dobla y termina en el supermercado
const CORDON_PLAZA = [
  [29.8, -63.6],
  [51.6, -63.6],
  ...[0.25, 0.5, 0.75].map(t => {
    const a = (t * Math.PI) / 2;
    return [51.6 + Math.sin(a) * 3.5, -60.1 - Math.cos(a) * 3.5];
  }),
  [55.1, -60.1],
  [55.1, -20],
  [55.1, 30],
  [55.1, 80],
  [55.1, 130],
  [55.1, 156],
  [54.7, 159.2],
  [53.4, 162.4],
  [51.2, 165.3],
  [48.3, 168.2],
  [44.2, 171.1],
];
const FONDO = [
  [62, 224.4],
  [20, 224.4],
  [-20, 224.4],
  [-62.5, 224.4],
];

export function construirBarrio(scene, K) {
  const {B, C, hx, rr, R, pick, lot, casa, floor, lawns, col, groundY, basis, trees, palms} = K,
    out = {};
  const caja = (x0, x1, z0, z1) =>
      col.b.push({x0: Math.min(x0, x1), x1: Math.max(x0, x1), z0: Math.min(z0, z1), z1: Math.max(z0, z1)}),
    poste = (x, z, r) => col.c.push({x, z, r});
  const en = (x, z) => B.at(I4, K.clave(x, z));
  const normales = p =>
    p.map((q, i) => {
      const a = p[Math.max(0, i - 1)],
        b = p[Math.min(p.length - 1, i + 1)],
        dx = b[0] - a[0],
        dz = b[1] - a[1],
        l = Math.hypot(dx, dz);
      return [-dz / l, dx / l];
    });
  // franja paralela a una línea: de la distancia o0 (altura y0) a la distancia o1 (altura y1)
  const faja = (mat, p, o0, y0, o1, y1, c = [1, 1, 1], lim) => {
    const n = normales(p),
      Q = (i, o, y) => [p[i][0] + n[i][0] * o, y, p[i][1] + n[i][1] * o];
    for (let i = 0; i < p.length - 1; i++) {
      if (lim && !lim(i)) continue;
      en((p[i][0] + p[i + 1][0]) / 2, (p[i][1] + p[i + 1][1]) / 2);
      B.quad(mat, Q(i + 1, o0, y0), Q(i, o0, y0), Q(i, o1, y1), Q(i + 1, o1, y1), c);
    }
  };
  const cordon = (p, c = [1.12, 1.08, 1.0]) => {
    faja('concrete', p, 0, 0, 0.035, 0.125, c);
    faja('concrete', p, 0.035, 0.125, 0.07, 0.152, c);
    faja('concrete', p, 0.07, 0.152, 0.17, 0.158, c);
  };
  const partir = (p, paso = 1.2) => {
    const o = [];
    for (let i = 0; i < p.length - 1; i++) {
      const [a, b] = p[i],
        [c, d] = p[i + 1],
        n = Math.max(1, Math.ceil(Math.hypot(c - a, d - b) / paso));
      for (let k = 0; k < n; k++) o.push([a + ((c - a) * k) / n, b + ((d - b) * k) / n]);
    }
    o.push(p.at(-1));
    return o;
  };
  // sendero de hormigón apoyado en el terreno
  const cinta = (mat, pp, w, c, dy = 0.014, uvs) => {
    const p = partir(pp),
      n = normales(p),
      P = (i, s) => {
        const x = p[i][0] + (n[i][0] * s * w) / 2,
          z = p[i][1] + (n[i][1] * s * w) / 2;
        return [x, groundY(x, z) + dy, z];
      };
    for (let i = 0; i < p.length - 1; i++) {
      en(p[i][0], p[i][1]);
      const k = 0.94 + 0.1 * R();
      B.quad(
        mat,
        P(i + 1, -1),
        P(i, -1),
        P(i, 1),
        P(i + 1, 1),
        c.map(v => v * k),
      );
    }
  };

  // --- calzada de la vuelta ---
  const con = contorno();
  {
    const pol = con.filter(p => p[1] >= 143).map(p => new T.Vector2(p[0], p[1])),
      f = T.ShapeUtils.triangulateShape(pol, []),
      g = new T.BufferGeometry(),
      P = [],
      I = [];
    for (const p of pol) P.push(p.x, 0, p.y);
    for (const [a, b, c] of f) I.push(a, c, b);
    g.setAttribute('position', new T.Float32BufferAttribute(P, 3));
    g.setAttribute(
      'normal',
      new T.Float32BufferAttribute(
        pol.flatMap(() => [0, 1, 0]),
        3,
      ),
    );
    g.setAttribute(
      'uv',
      new T.Float32BufferAttribute(
        pol.flatMap(p => [p.x / 1.7, p.y / 1.7]),
        2,
      ),
    );
    g.setIndex(I);
    const ix = g.index.array,
      v = new T.Vector3(),
      w = new T.Vector3();
    for (let i = 0; i < ix.length; i += 3) {
      v.set(P[ix[i + 1] * 3] - P[ix[i] * 3], 0, P[ix[i + 1] * 3 + 2] - P[ix[i] * 3 + 2]);
      w.set(P[ix[i + 2] * 3] - P[ix[i] * 3], 0, P[ix[i + 2] * 3 + 2] - P[ix[i] * 3 + 2]);
      if (v.cross(w).y < 0) {
        const t = ix[i + 1];
        ix[i + 1] = ix[i + 2];
        ix[i + 2] = t;
      }
    }
    const m = new T.Mesh(g, MAT.vuelta);
    m.receiveShadow = true;
    m.userData.piso = 1;
    scene.add(m);
  }
  cordon(con);
  // vereda y cantero de los dos últimos lotes, que acompañan la curva
  for (const [sg, z0, z1, cc] of [
    [-1, 139.5, 149.3, [1.2, 1.04, 0.86]],
    [1, 138.8, 150, [1.0, 0.97, 0.92]],
  ]) {
    const n = 14;
    for (let i = 0; i < n; i++) {
      const a = z0 + ((z1 - z0) * i) / n,
        b = z0 + ((z1 - z0) * (i + 1)) / n,
        k = z =>
          (z < 149.05 ? Math.abs(lado(sg, z)[0]) : Math.abs(VU.x + sg * Math.sqrt(VU.r ** 2 - (z - VU.z) ** 2))) + 0.17,
        y = 0.158;
      en(sg * 6, a);
      const q = (m, x0, x1, x2, x3, yy, c) => {
        const A = [sg * x0, yy, a],
          BB = [sg * x1, yy, b],
          CC = [sg * x2, yy, b],
          D = [sg * x3, yy, a];
        sg > 0 ? B.quad(m, A, BB, CC, D, c) : B.quad(m, D, CC, BB, A, c);
      };
      q('concrete', 5.9, 5.9, 7.5, 7.5, 0.176, cc);
      const ka = Math.min(5.88, k(a)),
        kb = Math.min(5.88, k(b)),
        dr = sg < 0 ? a > 139.4 && b < 142.4 : a > 139 && b < 142;
      if (dr) q('concrete', ka, kb, 5.9, 5.9, 0.16, [1, 0.97, 0.92]);
      else {
        q('grass', ka, kb, 5.9, 5.9, 0.158);
        if (Math.max(ka, kb) < 5.6)
          lawns.push({
            a: new T.Vector3(sg * Math.max(ka, kb), 0.158, a),
            b: new T.Vector3(sg * 5.9, 0.158, b),
            key: B.key,
            verge: 1,
          });
      }
    }
  }

  // --- terreno: pasto de plaza en una sola superficie, con el contorno exacto de calles y cordones ---
  const R4 = 12.3,
    arc = [];
  {
    const zi = 149.35,
      zd = 150.02,
      a0 = Math.PI * 2 - Math.asin((VU.z - zi) / R4) - Math.PI,
      a = Math.PI + Math.asin((VU.z - zi) / R4),
      b = -Math.asin((VU.z - zd) / R4);
    for (let i = 0; i <= 60; i++) {
      const t = a + ((b - a) * i) / 60;
      arc.push([VU.x + Math.cos(t) * R4, VU.z + Math.sin(t) * R4]);
    }
  }
  const cp = CORDON_PLAZA,
    cn = normales(cp),
    cp4 = cp.map((p, i) => [p[0] + cn[i][0] * 4, p[1] + cn[i][1] * 4]);
  const pol = [
    [-62.5, 149.35],
    ...arc,
    [29.8, 150.02],
    [29.8, -59.6],
    ...cp4.slice(1, -1),
    [40.2, 171.3],
    [40.2, 211.6],
    [44, 211.6],
    [62, 211.6],
    [62, 220.4],
    [-62.5, 220.4],
  ];
  {
    const v = pol.map(p => new T.Vector2(p[0], p[1])),
      f = T.ShapeUtils.triangulateShape(v, []);
    B.at(I4, 'C_campo');
    const g = B.buf('campo'),
      b0 = g.p.length / 3;
    for (const p of v) {
      g.p.push(p.x, 0.198, p.y);
      g.n.push(0, 1, 0);
      g.u.push(p.x / 1.9, p.y / 1.9);
      g.c.push(1, 1, 1);
    }
    for (const [a, b, c] of f) {
      const s = (v[b].x - v[a].x) * (v[c].y - v[a].y) - (v[b].y - v[a].y) * (v[c].x - v[a].x);
      s < 0 ? g.i.push(b0 + a, b0 + b, b0 + c) : g.i.push(b0 + a, b0 + c, b0 + b);
    }
    // anillo de pasto que sube desde el cordón de la vuelta
    for (let i = 0; i < 96; i++) {
      const A = t => {
          const a = Math.PI * 1.5 - (t * Math.PI * 2) / 96;
          return a;
        },
        P = (t, r) => {
          const a = A(t),
            sn = Math.sin(a),
            l = sn < 0 ? Math.min(r, (VU.z - (Math.cos(a) > 0 ? 150.02 : 149.35)) / -sn) : r;
          return l < 8.32
            ? null
            : [VU.x + Math.cos(a) * l, 0.158 + Math.min(1, (l - 8.32) / 3.9) * 0.04, VU.z + sn * l];
        };
      let p = [8.32, 9.6, R4];
      for (let k = 0; k < 2; k++) {
        const a = P(i, p[k]),
          b = P(i + 1, p[k]),
          c = P(i + 1, p[k + 1]),
          d = P(i, p[k + 1]);
        if (a && b && c && d) B.quad('campo', b, a, d, c);
      }
    }
  }
  cordon(cp);
  faja('campo', cp, 0.17, 0.158, 1.4, 0.172);
  faja('campo', cp, 1.4, 0.172, 4, 0.198);
  cordon(FONDO);
  faja('campo', FONDO, 0.17, 0.158, 4, 0.198);
  {
    const f = (x0, x1, z0, z1, m) => {
      const g = new T.PlaneGeometry(x1 - x0, z1 - z0).rotateX(-Math.PI / 2).translate((x0 + x1) / 2, 0, (z0 + z1) / 2),
        o = new T.Mesh(g, m);
      o.receiveShadow = true;
      o.userData.piso = 1;
      scene.add(o);
    };
    f(-64, 68, 224.4, 232.1, MAT.playon);
  } // calle del fondo

  // --- senderos, mojones, farol y caño azul de la vuelta ---
  const H = [1.05, 1.02, 0.96],
    SEND = {
      ne: [
        [7.62, 155.3],
        [11.5, 156.35],
        [18.7, 158.3],
        [29, 164.4],
        [40.2, 171.0],
      ],
      se: [
        [-0.55, 164.15],
        [-3.2, 171.6],
        [-19.4, 217.6],
        [-21.4, 224.2],
      ],
      so: [
        [-8.6, 152.62],
        [-20, 152.3],
        [-46, 151.5],
        [-62, 151.2],
      ],
      ver: [
        [6.7, 149.8],
        [7.9, 152.2],
        [8.9, 154.1],
        [9.6, 155.9],
      ],
    };
  cinta('concrete', SEND.ne, 0.75, H);
  cinta('concrete', SEND.se, 0.8, H);
  cinta('concrete', SEND.so, 0.9, H);
  cinta('concrete', SEND.ver, 1.25, [1, 0.97, 0.92], 0.012);
  cinta(
    'concrete',
    [
      [-6.7, 149.2],
      [-7.6, 150.7],
      [-9.6, 152.5],
    ],
    1.2,
    [1.15, 1.0, 0.84],
    0.012,
  );
  const mojon = (x, z) => {
    en(x, z);
    const h = rr(0.38, 0.5),
      l = [(R() - 0.5) * 0.1, (R() - 0.5) * 0.1],
      y = groundY(x, z) - 0.02,
      c = [0.86 + 0.2 * R(), 0.82 + 0.2 * R(), 0.74 + 0.2 * R()];
    B.cyl('concrete', x, z, y, y + h, 0.1, 0.088, c, 10, l);
    B.cyl(
      'concrete',
      x + l[0],
      z + l[1],
      y + h,
      y + h + 0.045,
      0.088,
      0.045,
      c.map(v => v * 0.92),
      10,
    );
    poste(x, z, 0.12);
  };
  for (let i = 0; i < 30; i++) {
    const a = ((-34 + i * 14.6) * Math.PI) / 180,
      x = VU.x + Math.cos(a) * 9.35,
      z = VU.z + Math.sin(a) * 9.35;
    if (
      z < 151.2 ||
      Math.abs((a * 180) / Math.PI + 3) < 8 ||
      Math.abs((a * 180) / Math.PI - 90) < 6 ||
      a > Math.PI * 1.13 ||
      Math.abs((a * 180) / Math.PI - 199) < 9
    )
      continue;
    mojon(x + rr(-0.12, 0.12), z + rr(-0.12, 0.12));
  }
  {
    const x = -0.3,
      z = 168,
      ox = [0.33, 0.19, 0.12];
    en(x, z);
    B.cyl('metal', x, z, 0.1, 6.2, 0.085, 0.075, ox, 10);
    B.cyl('metal', x, z, 6.2, 10.0, 0.055, 0.045, ox, 10);
    const art = (y, sx, sz, l) => {
      const p = [];
      for (let i = 0; i <= 6; i++) {
        const t = i / 6;
        p.push([x + sx * l * t, y + Math.sin(t * 1.5) * 0.55, z + sz * l * t]);
      }
      B.tube('metal', p, 0.026, ox, 6);
      const e = p.at(-1);
      en(x, z);
      B.box(
        'metal',
        e[0] - 0.13,
        e[0] + 0.13,
        e[1] - 0.1,
        e[1] + 0.03,
        -e[2] - 0.24,
        -e[2] + 0.24,
        [0.52, 0.52, 0.5],
        'fblrt',
      );
      B.box('lamp', e[0] - 0.1, e[0] + 0.1, e[1] - 0.12, e[1] - 0.1, -e[2] - 0.2, -e[2] + 0.2, [1, 1, 1], 'fblru');
      K.lamps.push(new T.Vector3(e[0], e[1] - 0.2, e[2]));
    };
    art(9.9, 0.35, -0.94, 1.7);
    art(8.0, -0.5, -0.86, 1.2);
    poste(x, z, 0.13);
    B.cyl('metal', -0.75, 166.4, 0.1, 2.7, 0.045, 0.045, [0.02, 0.06, 0.36], 8, [0.42, 0.3]);
    poste(-0.7, 166.5, 0.1);
  }

  // --- reja del club: base de hormigón, pilares, barrotes y ligustro detrás ---
  const reja = (a, b, seto) => {
    const L = Math.hypot(b[0] - a[0], b[1] - a[1]),
      t = [(b[0] - a[0]) / L, (b[1] - a[1]) / L],
      m = new T.Matrix4()
        .makeBasis(new T.Vector3(t[0], 0, t[1]), new T.Vector3(0, 1, 0), new T.Vector3(-t[1], 0, t[0]))
        .setPosition(a[0], 0, a[1]);
    const n = Math.round(L / 5.5),
      pw = L / n;
    for (let i = 0; i < n; i++) {
      const u = i * pw,
        cx = a[0] + t[0] * (u + pw / 2),
        cz = a[1] + t[1] * (u + pw / 2);
      B.at(m, K.clave(cx, cz));
      B.box('concrete', u, u + pw, 0.1, 0.76, -0.11, 0.11, [0.92, 0.89, 0.82], 'fbt');
      K.bars(u + 0.2, u + pw - 0.2, 0.76, 2.05, 0, [0.02, 0.022, 0.022], 0.13, 0.008);
      B.box('concrete', u - 0.17, u + 0.17, 0.1, 2.18, -0.17, 0.17, [0.95, 0.92, 0.86], 'fblrt');
      for (let k = 0; k < 5; k++)
        if (seto && R() < 0.93)
          K.bushes.push({
            p: new T.Vector3(
              cx + (t[0] * (k - 2) * pw) / 5 - seto * t[1] * 0.75,
              0.2,
              cz + (t[1] * (k - 2) * pw) / 5 + seto * t[0] * 0.75,
            ),
            s: [0.75, rr(1.7, 2.15), 0.62],
            kind: 'hedge',
            key: B.key,
          });
      for (let k = 0; k < 3; k++) {
        const x = a[0] + t[0] * (u + (pw * (k + 0.5)) / 3),
          z = a[1] + t[1] * (u + (pw * (k + 0.5)) / 3),
          w = pw / 6 + 0.05;
        caja(
          x - Math.abs(t[0]) * w - 0.12,
          x + Math.abs(t[0]) * w + 0.12,
          z - Math.abs(t[1]) * w - 0.12,
          z + Math.abs(t[1]) * w + 0.12,
        );
      }
    }
  };
  reja([-15.6, 159.5], [-19.7, 221], 1);
  reja([-15.6, 159.5], [-62.7, 158.6], -1);
  reja([-19.7, 221], [-62.5, 221], -1);
  // pileta del club
  {
    en(-54, 190);
    const y = 0.215,
      q = (m, x0, x1, z0, z1, yy, c) => B.quad(m, [x0, yy, z1], [x1, yy, z1], [x1, yy, z0], [x0, yy, z0], c);
    q('concrete', -61.5, -39, 178, 203, y, [1.35, 1.3, 1.18]);
    const agua = new T.MeshStandardMaterial({color: 0x0c5f66, roughness: 0.05, envMapIntensity: 1.3});
    patch(agua, 'agua', {
      normal: `{ vec2 q=vWP.xz; float a=texture2D(uNoise,q*.22+uTime*.012).r-.5,b=texture2D(uNoise,q.yx*.31-uTime*.015).g-.5; normal=normalize(normal+vec3(a,0.,b)*.22); }`,
      map: `{ float a=texture2D(uNoise,vWP.xz*.35+uTime*.02).r; diffuseColor.rgb*=.8+.5*a; }`,
    });
    const pl = (x0, x1, z0, z1) => {
      const m = new T.Mesh(
        new T.PlaneGeometry(x1 - x0, z1 - z0).rotateX(-Math.PI / 2).translate((x0 + x1) / 2, y + 0.012, (z0 + z1) / 2),
        agua,
      );
      m.receiveShadow = true;
      scene.add(m);
    };
    pl(-59, -49, 181, 199);
    pl(-46.5, -41, 181, 190);
    pl(-46.5, -41, 193, 199);
    caja(-59, -49, 181, 199);
    caja(-46.5, -41, 181, 190);
    caja(-46.5, -41, 193, 199);
  }

  // --- fondos de las casas: medianeras y paredón hacia la plaza, cada tramo con su material ---
  const muros = (lotes, z0, s, dir) => {
    let z = z0;
    for (const [w] of lotes) {
      const a = z,
        b = z + dir * w,
        m = [Math.min(a, b), Math.max(a, b)],
        mia = lotes[0] && Math.abs(m[0] + 0.4) < 0.2 && s < 0;
      const h = mia ? 2.2 : rr(2.05, 2.55),
        mt = pick(['plaster', 'plaster', 'brick', 'concrete', 'brickw']),
        c =
          mt === 'brick'
            ? [0.9, 0.85, 0.8]
            : mt === 'concrete'
              ? [0.9, 0.88, 0.84]
              : C(pick(['#c9b9a0', '#d8d2c4', '#b9a890', '#cfc8ba', '#c2a78c'])),
        X = s * 29.8;
      en(X, (a + b) / 2);
      const q = x => -m[1];
      B.box(mt, Math.min(X, X - s * 0.18), Math.max(X, X - s * 0.18), 0.1, h, -m[1], -m[0], c, 'fblr');
      B.box(
        'concrete',
        Math.min(X + s * 0.03, X - s * 0.21),
        Math.max(X + s * 0.03, X - s * 0.21),
        h,
        h + 0.05,
        -m[1],
        -m[0],
        [1, 0.98, 0.92],
        'fblrt',
      );
      caja(X - s * 0.18, X, m[0], m[1]);
      en(s * 21, b);
      const x0 = s * 13.2,
        x1 = s * 29.7;
      B.box(
        'plaster',
        Math.min(x0, x1),
        Math.max(x0, x1),
        0.1,
        rr(1.8, 2.1),
        -b - 0.07,
        -b + 0.07,
        C(pick(['#cfc6b4', '#bfb49e', '#d9d4c8', '#b8a68a'])),
        'fbt',
      );
      caja(x0, x1, b - 0.08, b + 0.08);
      z = b;
      // quinchos y galpones: asoman por arriba del paredón
      if (!mia && R() < 0.42) {
        const zc = (a + b) / 2 + rr(-2, 2),
          x = s * rr(24.5, 27),
          hh = rr(2.5, 3.1),
          c2 = C(pick(WALL));
        en(x, zc);
        B.box('plaster', x - 1.9, x + 1.9, 0.1, hh, -zc - 1.6, -zc + 1.6, c2, 'fblr');
        B.box(
          'metal',
          x - 2.1,
          x + 2.1,
          hh,
          hh + 0.1,
          -zc - 1.8,
          -zc + 1.8,
          R() < 0.5 ? [0.42, 0.2, 0.14] : [0.45, 0.46, 0.47],
          'fblrt',
        );
      }
    }
    return z;
  };
  const WALL = ['#d8d2c2', '#c9b48e', '#e6e2d8', '#b9a184', '#c8c9c4'];
  let z = muros(K.SO, 79.3, -1, -1);
  muros(K.SO2, 79.3, -1, 1);
  z = muros(K.NE, -59.7, 1, 1);
  muros(K.NE2, z, 1, 1);
  for (const s of [-1, 1]) {
    en(s * 24, 40);
    for (let k = 0; k < 11; k++) {
      const a = -59.7 + k * 19.06,
        b = a + 19.06,
        x0 = Math.min(s * 12.5, s * 29.8),
        x1 = Math.max(s * 12.5, s * 29.8);
      en(s * 24, (a + b) / 2);
      B.quad('grass', [x0, 0.165, b], [x1, 0.165, b], [x1, 0.165, a], [x0, 0.165, a], [0.95, 0.95, 0.9]);
    }
  }

  // --- la avenida: casas del otro lado de la plaza, postes y cables ---
  {
    let q = -59.7;
    while (q < 208) {
      const w = rr(9, 10.4);
      lot('toW', [66, q], w, casa);
      q += w;
    }
    const P = [];
    for (let i = 0; i < 9; i++) P.push(K.pole(63.4, -52 + i * 32, 7.8, i % 2 ? -1 : 0));
    for (let i = 1; i < P.length; i++)
      for (const [o, y, r] of [
        [-0.65, -0.3, 0.012],
        [-0.2, -0.3, 0.01],
        [0.3, -0.3, 0.01],
        [0, -1.5, 0.022],
      ])
        K.cable(
          P[i - 1].clone().add(new T.Vector3(o, y, 0)),
          P[i].clone().add(new T.Vector3(o, y, 0)),
          rr(0.5, 0.9),
          r,
        );
  }
  // la manzana de atrás, para que del patio se vean techos y no vacío
  {
    let q = -57;
    while (q < 148) {
      const w = rr(9.2, 10.6);
      lot('toW', [-52, q], w, casa, {}, true);
      q += w;
    }
  }
  // calle del fondo
  for (let i = 0; i < 13; i++) lot('toN', [64 - i * 9.6, 236], 9.6, casa);

  // --- plaza larga: juegos, arcos, cestos y faroles ---
  const ROJO = C('#b3261c'),
    AMA = C('#d9a218'),
    VER = C('#1f7a3c'),
    GRIS = [0.42, 0.43, 0.44],
    T_ = (p, r, c, s = 8) => {
      en(p[0][0], p[0][2]);
      B.tube('metal', p, r, c, s);
    };
  const arco = (x, z, a) => {
    const c = Math.cos(a),
      s = Math.sin(a),
      q = (u, y, d) => [x + c * u + s * d, y, z - s * u + c * d];
    T_([q(-1.5, 0.15, 0), q(-1.5, 2.0, 0), q(1.5, 2.0, 0), q(1.5, 0.15, 0)], 0.045, ROJO);
    T_([q(-1.5, 2, 0), q(-1.5, 0.2, 0.8)], 0.03, ROJO);
    T_([q(1.5, 2, 0), q(1.5, 0.2, 0.8)], 0.03, ROJO);
    for (const u of [-1.5, 1.5]) poste(...[0, 2].map(i => q(u, 0, 0)[i]), 0.09);
  };
  arco(46.7, 149.5, 0.02);
  arco(46.7, 133, Math.PI);
  {
    const x = 47.2,
      z = 158.4;
    for (const s of [-1, 1]) {
      T_(
        [
          [x + s * 1.9, 0.15, z - 0.75],
          [x + s * 1.75, 2.3, z],
        ],
        0.038,
        s < 0 ? ROJO : VER,
      );
      T_(
        [
          [x + s * 1.9, 0.15, z + 0.75],
          [x + s * 1.75, 2.3, z],
        ],
        0.038,
        s < 0 ? AMA : ROJO,
      );
      poste(x + s * 1.8, z, 0.25);
    }
    T_(
      [
        [x - 1.85, 2.3, z],
        [x + 1.85, 2.3, z],
      ],
      0.04,
      AMA,
    );
    for (const u of [-0.75, 0.75]) {
      for (const e of [-0.22, 0.22])
        T_(
          [
            [x + u + e, 2.28, z],
            [x + u + e, 0.62, z + 0.05],
          ],
          0.006,
          GRIS,
          4,
        );
      en(x, z);
      B.box('wood', x + u - 0.25, x + u + 0.25, 0.58, 0.62, -z - 0.13, -z + 0.03, [0.5, 0.32, 0.2], 'fblrtu');
    }
  }
  {
    const x = 43.5,
      z = 136;
    en(x, z);
    T_(
      [
        [x - 1.7, 0.52, z],
        [x + 1.7, 0.42, z],
      ],
      0.05,
      ROJO,
    );
    T_(
      [
        [x, 0.15, z - 0.25],
        [x, 0.46, z],
      ],
      0.04,
      ROJO,
    );
    T_(
      [
        [x, 0.15, z + 0.25],
        [x, 0.46, z],
      ],
      0.04,
      ROJO,
    );
    for (const s of [-1, 1]) {
      en(x, z);
      B.box(
        'wood',
        x + s * 1.55 - 0.2,
        x + s * 1.55 + 0.2,
        0.47 - s * 0.04,
        0.52 - s * 0.04,
        -z - 0.16,
        -z + 0.16,
        ROJO.map(v => v * 1.2),
        'fblrtu',
      );
      B.box(
        'wood',
        x + s * 1.78 - 0.03,
        x + s * 1.78 + 0.03,
        0.5 - s * 0.04,
        0.98 - s * 0.04,
        -z - 0.16,
        -z + 0.16,
        ROJO.map(v => v * 1.2),
        'fblrt',
      );
      T_(
        [
          [x + s * 1.2, 0.5, z - 0.15],
          [x + s * 1.2, 0.86, z - 0.15],
          [x + s * 1.2, 0.86, z + 0.15],
          [x + s * 1.2, 0.5, z + 0.15],
        ],
        0.014,
        GRIS,
        5,
      );
    }
    caja(x - 1.8, x + 1.8, z - 0.3, z + 0.3);
  }
  {
    const x = 39,
      z = 163;
    for (const s of [-0.35, 0.35]) {
      const p = [];
      for (let i = 0; i <= 12; i++) {
        const a = (i / 12) * Math.PI;
        p.push([x - Math.cos(a) * 1.5, 0.15 + Math.sin(a) * 1.75, z + s]);
      }
      T_(p, 0.026, s < 0 ? VER : AMA);
    }
    for (let i = 1; i < 12; i++) {
      const a = (i / 12) * Math.PI;
      T_(
        [
          [x - Math.cos(a) * 1.5, 0.15 + Math.sin(a) * 1.75, z - 0.35],
          [x - Math.cos(a) * 1.5, 0.15 + Math.sin(a) * 1.75, z + 0.35],
        ],
        0.018,
        i % 2 ? ROJO : AMA,
        6,
      );
    }
    for (const s of [-1.5, 1.5]) poste(x + s, z, 0.4);
  }
  const cesto = (x, z) => {
    en(x, z);
    const v = C('#1d6b45');
    B.cyl('metal', x, z, 0.35, 0.95, 0.2, 0.24, v, 14);
    B.cyl('metal', x - 0.28, z, 0.1, 1.0, 0.025, 0.025, v, 6);
    B.cyl('metal', x + 0.28, z, 0.1, 1.0, 0.025, 0.025, v, 6);
    poste(x, z, 0.27);
  };
  for (const [x, z] of [
    [50.5, 150],
    [44, 160.5],
    [38, 150],
    [49, 120],
    [50.5, 88],
    [49.8, 52],
    [51, 8],
    [41, -30],
    [36.5, 158.8],
  ])
    cesto(x, z);
  const farola = (x, z) => {
    en(x, z);
    const v = C('#23402f');
    B.cyl('metal', x, z, 0.1, 4.3, 0.055, 0.04, v, 8);
    B.cyl('metal', x, z, 0.1, 0.55, 0.1, 0.08, v, 8);
    B.tube(
      'metal',
      [
        [x, 4.3, z],
        [x + 0.5, 4.75, z],
        [x + 1.0, 4.7, z],
      ],
      0.028,
      v,
      6,
    );
    B.box('metal', x + 0.85, x + 1.35, 4.62, 4.74, -z - 0.12, -z + 0.12, [0.5, 0.5, 0.5], 'fblrt');
    B.box('lamp', x + 0.9, x + 1.3, 4.6, 4.62, -z - 0.09, -z + 0.09, [1, 1, 1], 'fblru');
    K.lamps.push(new T.Vector3(x + 1.1, 4.5, z));
    poste(x, z, 0.1);
  };
  for (const q of [-42, -8, 26, 58, 92, 126, 158]) farola(44.6, q);
  // rincón deportivo cercado de la esquina con la esquina
  {
    const x0 = 45,
      x1 = 53,
      z0 = -53,
      z1 = -40,
      az = C('#4f7f8c');
    const lados = [
      [
        [x0, z0],
        [x1, z0],
      ],
      [
        [x1, z0],
        [x1, z1],
      ],
      [
        [x1, z1],
        [x0 + 2.2, z1],
      ],
      [
        [x0, z1],
        [x0, z0],
      ],
    ];
    for (const [a, b] of lados) {
      const L = Math.hypot(b[0] - a[0], b[1] - a[1]),
        t = [(b[0] - a[0]) / L, (b[1] - a[1]) / L],
        m = new T.Matrix4()
          .makeBasis(new T.Vector3(t[0], 0, t[1]), new T.Vector3(0, 1, 0), new T.Vector3(-t[1], 0, t[0]))
          .setPosition(a[0], 0, a[1]);
      B.at(m, K.clave(50, -45));
      B.box('concrete', 0, L, 0.1, 0.75, -0.1, 0.1, [0.95, 0.92, 0.86], 'fblrt');
      const n = Math.round(L / 2);
      for (let i = 0; i <= n; i++)
        B.box('metal', (L * i) / n - 0.04, (L * i) / n + 0.04, 0.7, 3.1, -0.04, 0.04, az, 'fblrt');
      for (const y of [0.8, 1.9, 3.05]) B.box('metal', 0, L, y, y + 0.04, -0.02, 0.02, az, 'fbtu');
      for (let u = 0.1; u < L; u += 0.14)
        B.box('metal', u - 0.003, u + 0.003, 0.8, 3.05, -0.003, 0.003, [0.35, 0.38, 0.38], 'fb');
      caja(a[0] - 0.1, b[0] + 0.1, a[1] - 0.1, b[1] + 0.1);
    }
    for (let i = 0; i < 4; i++) {
      const x = 46.6 + i * 1.7;
      T_(
        [
          [x, 0.15, -51],
          [x, 2.0, -51],
          [x, 2.0, -49.2],
          [x, 0.15, -49.2],
        ],
        0.035,
        AMA,
      );
      T_(
        [
          [x - 0.4, 1.1, -46],
          [x - 0.4, 1.1, -43],
        ],
        0.035,
        AMA,
      );
      T_(
        [
          [x - 0.4, 0.15, -46],
          [x - 0.4, 1.1, -46],
        ],
        0.035,
        AMA,
      );
      T_(
        [
          [x - 0.4, 0.15, -43],
          [x - 0.4, 1.1, -43],
        ],
        0.035,
        AMA,
      );
    }
  }

  // --- árboles medidos en las fotos: [tipo, x, z, escala, giro, tinte] ---
  const EU = [0.8, 0.86, 0.66],
    EU2 = [0.92, 0.92, 0.62];
  trees.push(
    ['grande', 11.1, 157.8, 1.28, 0.5, [1.15, 1.28, 0.62]],
    ['sauce', 9.4, 158.9, 0.8, 2.2, [1.05, 1.1, 0.62]],
    ['grande', 19.1, 154.3, 1.18, 2.1, [1.12, 1.25, 0.6]],
    ['grande', 4.1, 167.2, 0.95, 1.2, [1.2, 1.32, 0.62]],
    ['sauce', -9.4, 163.8, 0.9, 0.6, [0.95, 1.05, 0.62]],
    ['sauce', -5, 95.5, 1.12, 1.0, [1.08, 1.06, 0.6]],
    ['fresno', -5, 117.5, 0.8, 2.3, [1.95, 1.5, 0.58]],
    ['fresno', -5, 130.5, 0.95, 0.4, [1.95, 1.52, 0.62]],
    ['fresno', -5, 134.6, 0.95, 3.1, [1.35, 1.2, 0.58]],
    ['horqueta', -4.8, 143.4, 0.7, 1.4, [1.1, 1.02, 0.52]],
    ['fresno', -5, 109.6, 1.05, 5, [1.05, 1.25, 0.62]],
    ['joven', 4.9, 83.5, 1.0, 0.6, [1.35, 1.02, 0.52]],
    ['fresno', 5, 88.2, 1.06, 2, [1.02, 1.25, 0.58]],
    ['grande', 5.1, 126, 0.82, 3.3, [0.78, 0.95, 0.52]],
    ['pelado', 5, 134.4, 1.15, 0.8, [1.0, 1.0, 0.6]],
    ['pelado', 5.0, 137.0, 1.05, 2.4, [1.0, 1.0, 0.6]],
    ['joven', 4.9, 142.2, 0.95, 1.9, [1.25, 1.05, 0.55]],
    ['grande', 51.6, 161, 1.55, 1, [0.95, 1.05, 0.55]],
    ['grande', 53.0, 155.4, 1.45, 2.5, [0.9, 1.0, 0.52]],
    ['grande', 52.4, 143.4, 1.15, 0.8, [0.9, 1.02, 0.55]],
    ['fresno', 42, 168.4, 0.95, 3, [0.95, 1.05, 0.58]],
    ['fresno', 36.3, 156.4, 0.8, 1.7, [1.0, 1.1, 0.6]],
    ['euca', 35.3, 131.5, 1.39, 0.3, EU],
    ['euca', 34, 124, 1.48, 1.9, EU],
    ['euca', 35.5, 117, 1.32, 3.3, EU2],
    ['euca', 47, 113, 1.56, 4.2, EU2],
    ['conifera', 47.5, 141.5, 0.95, 0.9, [0.55, 0.7, 0.48]],
    ['fresno', 50.2, 131, 0.72, 4, [0.85, 0.98, 0.58]],
    ['joven', 52, 108, 0.62, 1, [0.8, 0.95, 0.55]],
    ['fresno', 40, 100.5, 0.92, 0.2, [1.02, 1.12, 0.58]],
    ['fresno', 43.4, 103.6, 0.8, 2.9, [1.02, 1.12, 0.58]],
    ['grande', 51.8, 97, 1.45, 1.1, [0.62, 0.75, 0.5]],
    ['grande', 40.6, 84, 1.7, 2.7, [0.62, 0.72, 0.56]],
    ['fresno', 36, 75.4, 1.5, 0.9, [1.22, 1.22, 0.52]],
    ['pelado', 35.6, 69.6, 1.9, 2, [0.9, 0.9, 0.6]],
    ['horqueta', 42.4, 66.4, 1.05, 1.5, [1.0, 1.05, 0.55]],
    ['grande', 52, 62.6, 1.35, 3.8, [0.72, 0.9, 0.5]],
    ['euca', 43, 45, 1.08, 0.7, EU],
    ['euca', 42.4, 41.4, 0.92, 2.4, EU2],
    ['euca', 47.6, 29.5, 1.16, 5, EU],
    ['horqueta', 37, 35.6, 1.0, 0.6, [0.95, 1.05, 0.55]],
    ['grande', 52.8, 19, 1.4, 4.4, [0.7, 0.85, 0.52]],
    ['euca', 36.2, 4, 1.25, 1.2, EU],
    ['fresno', 38.4, -7, 1.0, 3.6, [1.25, 1.15, 0.52]],
    ['grande', 37, -13.4, 0.92, 0.4, [0.58, 0.78, 0.46]],
    ['horqueta', 53, 0, 1.05, 2.2, [1.0, 1.0, 0.55]],
    ['grande', 35.2, -34, 1.5, 1.8, [0.66, 0.82, 0.5]],
    ['grande', 51.6, -29, 1.35, 5.2, [0.72, 0.88, 0.52]],
    ['grande', 40.6, -55, 1.3, 0.9, [0.66, 0.8, 0.5]],
    ['fresno', 34.6, -55.5, 0.85, 2, [1.65, 0.72, 0.95]],
    ['grande', -22.5, 170, 1.25, 2, [0.55, 0.66, 0.44]],
    ['conifera', -26.5, 181, 1.35, 0.5, [0.48, 0.6, 0.44]],
    ['grande', -31, 166, 1.1, 4, [0.62, 0.74, 0.46]],
    ['grande', -40, 170, 1.35, 1, [0.95, 1.1, 0.55]],
    ['fresno', -24.5, 200, 1.2, 3, [1.2, 1.05, 0.52]],
    ['grande', -28.5, 211, 1.3, 5, [0.6, 0.7, 0.45]],
    ['conifera', -50, 168, 1.2, 2, [0.5, 0.62, 0.45]],
    ['grande', -9.8, 205, 1.2, 2.2, [0.8, 0.95, 0.55]],
    ['euca', 4, 214, 1.52, 1, EU],
    ['fresno', -3.6, 190, 1.0, 0.8, [1.05, 1.1, 0.58]],
    ['grande', 9, 196, 1.05, 3, [0.8, 0.92, 0.55]],
    ['conifera', -55.6, 154.4, 1.0, 0.1, [0.5, 0.62, 0.45]],
    ['grande', -41, 154.6, 0.9, 2, [0.8, 0.92, 0.55]],
    ['fresno', 63.7, -44, 0.8, 1, [0.9, 1, 0.58]],
    ['horqueta', 63.6, -22, 0.9, 2, [1, 1, 0.55]],
    ['fresno', 63.7, 6, 0.95, 3, [0.8, 0.95, 0.55]],
    ['joven', 63.6, 24, 0.9, 1, [0.8, 0.95, 0.55]],
    ['fresno', 63.7, 49, 0.9, 4, [1.1, 1.1, 0.55]],
    ['horqueta', 63.6, 71, 1.0, 5, [0.95, 1, 0.55]],
    ['fresno', 63.7, 94, 0.85, 0, [0.85, 1, 0.55]],
    ['joven', 63.6, 118, 1, 2, [0.9, 1, 0.55]],
    ['fresno', 63.6, 146, 0.95, 2, [1.0, 1.1, 0.55]],
    ['horqueta', 63.7, 178, 0.9, 1, [0.95, 1, 0.55]],
  );
  palms.push(['pindo', 64.0, 134.5, 1.25, 6.2], ['pindo', 64.2, 137.5, 1.1, 5.2], ['fenix', 24, 216, 1.1, 3.4]);
  palmaBotella(scene, 52, 54.6, K);

  // --- pintura del plano de pastos ---
  {
    const c = document.createElement('canvas'),
      k = 4;
    c.width = CAMPO.w * k;
    c.height = CAMPO.h * k;
    const x = c.getContext('2d', {willReadFrequently: true}),
      X = v => (v - CAMPO.x0) * k,
      Y = v => (v - CAMPO.z0) * k,
      P = (p, f) => {
        x.fillStyle = f;
        x.beginPath();
        p.forEach((q, i) => (i ? x.lineTo(X(q[0]), Y(q[1])) : x.moveTo(X(q[0]), Y(q[1]))));
        x.closePath();
        x.fill();
      },
      L = (p, w, f) => {
        x.strokeStyle = f;
        x.lineWidth = w * k;
        x.lineJoin = x.lineCap = 'round';
        x.beginPath();
        p.forEach((q, i) => (i ? x.lineTo(X(q[0]), Y(q[1])) : x.moveTo(X(q[0]), Y(q[1]))));
        x.stroke();
      },
      O = (a, b, r, ry = r, n = 5) => {
        for (let i = 0; i < n; i++) {
          const t = 1 - i / n;
          x.fillStyle = `rgba(255,150,0,${0.16 + 0.13 * i})`;
          x.beginPath();
          x.ellipse(X(a), Y(b), r * t * k, ry * t * k, 0, 0, 7);
          x.fill();
        }
      },
      S = (p, w, n = 4) => {
        for (let i = 0; i < n; i++) L(p, w * (1.25 - i * 0.22), `rgba(255,140,0,${0.3 + 0.18 * i})`);
      };
    x.fillStyle = '#000';
    x.fillRect(0, 0, c.width, c.height);
    P(
      [
        [-62.5, 149.4],
        [-10, 149.4],
        [-10, 152],
        [9, 152],
        [9, 150.1],
        [29.8, 150.1],
        [29.8, -59.6],
        [54.8, -63.2],
        [54.9, 157],
        [53.2, 162.2],
        [48, 168],
        [44, 170.9],
        [40, 171.2],
        [40, 211.6],
        [62, 211.6],
        [62, 224],
        [-62.5, 224],
      ],
      'rgb(0,66,255)',
    );
    x.fillStyle = '#000';
    x.fillRect(X(17.2), Y(171.0), 27 * k, 40.8 * k);
    x.fillRect(X(3.2), Y(188.8), 16 * k, 23 * k); // el supermercado no tiene pasto adentro
    // la vuelta: anillo con pasto hasta el cordón
    x.fillStyle = 'rgb(0,66,255)';
    x.beginPath();
    x.arc(X(VU.x), Y(VU.z), 14 * k, 0, 7);
    x.fill();
    x.fillStyle = '#000';
    x.beginPath();
    x.arc(X(VU.x), Y(VU.z), 8.36 * k, 0, 7);
    x.fill();
    x.fillRect(X(-7.6), Y(130), 15.2 * k, 19.9 * k);
    x.fillRect(X(-62), Y(130), 52 * k, 19.4 * k);
    x.fillRect(X(7.4), Y(130), 22.4 * k, 20 * k);
    // plaza larga, reseca por el sol de enero
    const gr = x.createLinearGradient(X(24), 0, X(34), 0);
    gr.addColorStop(0, 'rgba(0,178,255,0)');
    gr.addColorStop(1, 'rgba(0,178,255,1)');
    x.save();
    x.beginPath();
    x.rect(X(29.9), Y(-59.5), 26 * k, 231 * k);
    x.clip();
    x.globalCompositeOperation = 'source-atop';
    x.fillStyle = 'rgba(0,206,255,1)';
    x.fillRect(X(29.9), Y(-59.5), 25 * k, 226 * k);
    x.fillStyle = '#000';
    x.fillRect(X(55.0), Y(-64), 3 * k, 240 * k);
    x.restore();
    const sen = [];
    for (let q = -60; q <= 170; q += 4)
      sen.push([41.8 + Math.sin(q * 0.045) * 1.3 + Math.sin(q * 0.13) * 0.5 - (q > 140 ? (q - 140) * 0.05 : 0), q]);
    S(sen, 1.35);
    S(
      [
        [41, 168],
        [36, 160],
        [30, 158],
        [19, 158.9],
        [12, 160.5],
      ],
      0.8,
      2,
    );
    S(
      [
        [45, 166],
        [47.5, 152],
        [46.6, 141],
        [47, 128],
      ],
      1.0,
      2,
    );
    S(
      [
        [-1.5, 166.5],
        [6, 163],
        [14, 166],
        [30, 172.6],
      ],
      0.7,
      2,
    );
    S(
      [
        [42, 20],
        [50, 34],
        [54.6, 40],
      ],
      0.8,
      2,
    );
    O(47.2, 158.4, 2.6, 1.5);
    O(43.5, 136, 2.4, 1.4);
    O(39, 163, 2.3, 1.4);
    O(46.7, 147.6, 2.2, 1.5);
    O(46.7, 134.6, 2.2, 1.5);
    O(49, -46.5, 5, 7);
    O(46.5, 145, 5.5, 9, 3);
    O(43, 152, 4, 7, 3);
    O(38.5, 160, 5, 4, 3);
    O(45, 60, 3, 6, 2);
    O(47, 110, 4, 7, 2);
    for (const t of trees) if (t[1] > 29 || t[2] > 151) O(t[1], t[2], 1.25 * t[3] ** 0.5, 1.1 * t[3] ** 0.5, 4);
    for (const [p, w] of [
      [SEND.ne, 0.95],
      [SEND.se, 1.0],
      [SEND.so, 1.1],
      [SEND.ver, 1.4],
    ]) {
      L(p, w + 0.5, 'rgba(120,120,60,.35)');
      L(p, w, 'rgb(90,120,0)');
    }
    const t = new T.CanvasTexture(c);
    t.flipY = false;
    t.anisotropy = 8;
    t.generateMipmaps = true;
    CAMPO.uMask.value = t;
  }
  pastoVivo(scene);
  // --- murales propios sobre las paredes que dan al verde ---
  const mural = (s, x, z, w, h, ry, y = 0.25) => {
    const m = new T.Mesh(
      new T.PlaneGeometry(w, h),
      new T.MeshStandardMaterial({
        map: pintarMural(s, w / h),
        transparent: true,
        roughness: 0.85,
        polygonOffset: true,
        polygonOffsetFactor: -2,
      }),
    );
    m.position.set(x, y + h / 2, z);
    m.rotation.y = ry;
    m.receiveShadow = true;
    m.renderOrder = 1;
    scene.add(m);
  };
  const N = Math.PI;
  mural(1, -17, 149.42, 9.5, 1.9, 0);
  mural(2, -34, 149.42, 12, 1.8, 0);
  mural(16, 13.4, 150.03, 10.5, 1.95, 0);
  mural(4, 23, 150.03, 7, 1.6, 0);
  mural(20, 17.36, 178.4, 14.5, 2.1, -N / 2);
  mural(5, 10.4, 188.96, 12.6, 1.8, N);
  mural(15, 28, 171.16, 9, 1.7, N);
  [
    [5, 120],
    [6, 108],
    [7, 140],
    [8, 88],
    [9, 66],
    [10, 38],
    [11, 18],
    [12, -8],
    [13, -30],
    [14, -48],
  ].forEach(([s, q]) => mural(s, 29.83, q, rr(8, 11), rr(1.6, 1.9), N / 2));
  caja(-61, -7.5, 148.9, 149.32);
  caja(7.5, 29.8, 149.6, 150.0);
  return out;
}

// --- palo borracho: tronco de botella, corteza con verdín ---
function palmaBotella(scene, x, z, K) {
  const p = [];
  for (let i = 0; i <= 14; i++) {
    const t = i / 14;
    p.push(
      new T.Vector2(
        0.34 + 0.3 * Math.exp(-(((t - 0.34) / 0.22) ** 2)) - 0.14 * t + (t < 0.08 ? 0.22 * (1 - t / 0.08) : 0),
        t * 4.2,
      ),
    );
  }
  const g = new T.LatheGeometry(p, 18),
    q = g.attributes.position;
  for (let i = 0; i < q.count; i++) {
    const a = Math.atan2(q.getZ(i), q.getX(i)),
      r = 1 + 0.05 * Math.sin(a * 5 + q.getY(i) * 2);
    q.setX(i, q.getX(i) * r + q.getY(i) * 0.05);
    q.setZ(i, q.getZ(i) * r);
  }
  g.computeVertexNormals();
  const m = new T.Mesh(g, MAT.bark);
  m.position.set(x, 0.1, z);
  m.castShadow = m.receiveShadow = true;
  m.userData.st = 1;
  scene.add(m);
  K.col.c.push({x, z, r: 0.62});
  K.trees.push(['grande', x + 0.2, z, 1.0, 1.1, [0.8, 1.0, 0.52], 2.2]);
}

// --- pintura mural: formas propias, sin letras ---
function pintarMural(s, asp) {
  let r = s * 7919;
  const R = () => {
      r = (r * 16807) % 2147483647;
      return r / 2147483647;
    },
    c = document.createElement('canvas');
  c.height = 256;
  c.width = Math.round(256 * Math.min(8, asp));
  const x = c.getContext('2d'),
    W = c.width,
    H = 256,
    PAL = [
      ['#1f6fb0', '#5fd0c8', '#f2c53a', '#0f1720', '#f4f1e8'],
      ['#b3352b', '#f0a43a', '#2a7d5a', '#141414', '#f3e9d6'],
      ['#6b3fa0', '#e25b8a', '#46b6d8', '#10121a', '#f5f2ee'],
      ['#22774a', '#a8cf45', '#e8682c', '#121814', '#f2efe2'],
      ['#3a4756', '#9db3c4', '#e0b04a', '#14181c', '#f0efec'],
    ][s % 5];
  const base = x.createLinearGradient(0, 0, 0, H);
  base.addColorStop(0, 'rgba(0,0,0,0)');
  base.addColorStop(0.16, PAL[4] + 'd8');
  base.addColorStop(1, PAL[s % 2 ? 0 : 4] + 'e8');
  x.fillStyle = base;
  x.fillRect(W * 0.02, 0, W * 0.96, H);
  if (s % 3 === 0) {
    x.fillStyle = PAL[0] + 'dd';
    x.fillRect(W * 0.02, H * 0.62, W * 0.96, H * 0.38);
  }
  const hoja = (px, py, l, a, col) => {
    x.save();
    x.translate(px, py);
    x.rotate(a);
    x.beginPath();
    x.moveTo(0, 0);
    x.bezierCurveTo(l * 0.3, -l * 0.42, l * 0.8, -l * 0.3, l, 0);
    x.bezierCurveTo(l * 0.7, l * 0.16, l * 0.3, l * 0.26, 0, 0);
    x.fillStyle = col;
    x.fill();
    x.lineWidth = 7;
    x.strokeStyle = PAL[3];
    x.stroke();
    x.lineWidth = 3;
    x.strokeStyle = PAL[4];
    x.beginPath();
    x.moveTo(l * 0.1, 0);
    x.quadraticCurveTo(l * 0.5, -l * 0.1, l * 0.9, 0);
    x.stroke();
    x.restore();
  };
  for (let i = 0; i < Math.round(asp * 3.2); i++) {
    const px = W * (0.06 + 0.86 * R()),
      py = H * (0.35 + 0.5 * R()),
      k = R();
    if (k < 0.55)
      for (let j = 0; j < 3 + R() * 3; j++) hoja(px, py, H * (0.3 + 0.28 * R()), R() * 6.28, PAL[(R() * 3) | 0]);
    else if (k < 0.8) {
      for (let j = 4; j > 0; j--) {
        x.beginPath();
        x.arc(px, py, H * 0.07 * j, 0, 7);
        x.fillStyle = PAL[j % 3];
        x.fill();
        x.lineWidth = 5;
        x.strokeStyle = PAL[3];
        x.stroke();
      }
    } else {
      x.lineWidth = 16;
      x.lineCap = 'round';
      for (let j = 0; j < 4; j++) {
        x.strokeStyle = PAL[j % 3];
        x.beginPath();
        x.moveTo(px - H * 0.8, py + j * 17 - 20);
        x.bezierCurveTo(
          px - H * 0.3,
          py - H * 0.4 + j * 17,
          px + H * 0.3,
          py + H * 0.4 + j * 17,
          px + H * 0.8,
          py + j * 17 - 10,
        );
        x.stroke();
      }
    }
  }
  // chorreadas y desgaste: la pared vieja asoma por debajo
  for (let i = 0; i < 60; i++) {
    x.strokeStyle = PAL[(R() * 4) | 0] + '90';
    x.lineWidth = 1.5 + R() * 2;
    const px = R() * W,
      py = H * (0.4 + 0.4 * R());
    x.beginPath();
    x.moveTo(px, py);
    x.lineTo(px, py + H * 0.3 * R());
    x.stroke();
  }
  x.globalCompositeOperation = 'destination-out';
  for (let i = 0; i < W * 1.6; i++) {
    const e = R();
    x.fillStyle = `rgba(0,0,0,${0.15 + 0.6 * R()})`;
    x.beginPath();
    x.arc(R() * W, H * (1 - e * e), 1 + R() * R() * 9, 0, 7);
    x.fill();
  }
  const t = new T.CanvasTexture(c);
  t.colorSpace = T.SRGBColorSpace;
  t.anisotropy = 8;
  return t;
}

// --- pasto de las plazas: 26.000 matas alrededor tuyo que "caminan" con vos ---
// Cada mata tiene un lugar fijo dentro de un cuadrado de 30 m; el shader elige la copia más cercana a la cámara. Así una plaza enorme cuesta lo mismo que un patio.
function pastoVivo(scene) {
  const L = 30,
    N = 26000,
    g = new T.InstancedBufferGeometry(),
    P = [],
    Nn = [],
    C = [],
    I = [];
  let r = 77;
  const R = () => {
      r = (r * 16807) % 2147483647;
      return r / 2147483647;
    },
    rr = (a, b) => a + (b - a) * R();
  for (let b = 0; b < 9; b++) {
    const a = R() * 6.28,
      q = Math.sqrt(R()) * 0.13,
      x = Math.cos(a) * q,
      z = Math.sin(a) * q,
      h = rr(0.5, 1.1),
      y = R() * 6.28,
      w = rr(0.004, 0.007),
      lx = Math.cos(y + 1.57) * h * rr(0.02, 0.07),
      lz = Math.sin(y + 1.57) * h * rr(0.02, 0.07),
      b0 = P.length / 3,
      cx = Math.cos(y) * w,
      cz = Math.sin(y) * w;
    P.push(
      x - cx,
      0,
      z - cz,
      x + cx,
      0,
      z + cz,
      x - cx * 0.7 + lx * 0.3,
      h * 0.55,
      z - cz * 0.7 + lz * 0.3,
      x + cx * 0.7 + lx * 0.3,
      h * 0.55,
      z + cz * 0.7 + lz * 0.3,
      x + lx,
      h,
      z + lz,
    );
    const t = R();
    for (let i = 0; i < 5; i++) {
      Nn.push(lx * 4, 1, lz * 4);
      C.push([0, 0, 0.55, 0.55, 1][i], t, 0);
    }
    I.push(b0, b0 + 1, b0 + 2, b0 + 1, b0 + 3, b0 + 2, b0 + 2, b0 + 3, b0 + 4);
  }
  g.setAttribute('position', new T.Float32BufferAttribute(P, 3));
  g.setAttribute('normal', new T.Float32BufferAttribute(Nn, 3));
  g.setAttribute('aK', new T.Float32BufferAttribute(C, 3));
  g.setIndex(I);
  const A = new Float32Array(N * 4);
  for (let i = 0; i < N; i++) {
    A[i * 4] = R() * L;
    A[i * 4 + 1] = R() * L;
    A[i * 4 + 2] = R() * 6.2832;
    A[i * 4 + 3] = R();
  }
  g.setAttribute('aB', new T.InstancedBufferAttribute(A, 4));
  g.instanceCount = N;
  const mat = patch(new T.MeshStandardMaterial({side: T.DoubleSide, roughness: 0.72, color: 0xffffff}), 'pastov', {
    uni: {uMask: CAMPO.uMask},
    vert: 'attribute vec3 aK; attribute vec4 aB; varying vec3 vK; varying float vDry;',
    begin: `vK=aK; vec2 cm=cameraPosition.xz, wz=aB.xy+${L}.*floor((cm-aB.xy)/${L}.+.5); vec4 k=texture2D(uMask,(wz-vec2(${CAMPO.x0}.,${CAMPO.z0}.))/vec2(${CAMPO.w}.,${CAMPO.h}.)); float dl=distance(wz,cm); float ok=step(.55,k.b)*(1.-smoothstep(9.5,14.6,dl))*step(k.r*1.5,aB.w+.12);
      float ca=cos(aB.z),sa=sin(aB.z); transformed.xz=mat2(ca,sa,-sa,ca)*transformed.xz*(1.+.5*aB.w)*ok; transformed.y*=mix(.045,.105,aB.w*aB.w)*mix(1.15,.80,k.g)*ok; float gu=sin(uTime*1.6+wz.x*.9+wz.y*.6)*.5+sin(uTime*3.1+wz.x*3.+wz.y*2.)*.25; transformed.xz+=wz+vec2(gu*.012*aK.x*aK.x*ok,gu*.008*aK.x*aK.x*ok); transformed.y+=.190-.03*(1.-ok); vDry=clamp(k.g*1.2-.10+(fract(aB.w*7.31)-.5)*.6,0.,1.);`,
    map: `vec3 gA=mix(vec3(.062,.078,.026),vec3(.158,.172,.066),vK.y); vec3 gD=mix(vec3(.27,.215,.105),vec3(.42,.35,.19),vK.y); diffuseColor.rgb=mix(gA,gD,vDry)*(.42+.85*vK.x);`,
    noflip: true,
    end: `{ vec3 sv=normalize((viewMatrix*vec4(uSunDir,0.)).xyz); float back=saturate(dot(-geometryNormal,sv)*.6+.4)*pow(saturate(dot(-geometryViewDir,sv)*.5+.5),2.); reflectedLight.directDiffuse+=gSunVis*uSunCol*diffuseColor.rgb*vec3(1.25,1.15,.38)*back*.6; reflectedLight.indirectSpecular*=.3; reflectedLight.directSpecular*=.3; }`,
  });
  const o = mat.onBeforeCompile;
  mat.onBeforeCompile = s => {
    o(s);
    s.fragmentShader =
      'varying vec3 vK; varying float vDry;\n' + s.fragmentShader.replace('#include <color_fragment>', '');
  };
  const m = new T.Mesh(g, mat);
  m.frustumCulled = false;
  m.receiveShadow = true;
  m.boundingSphere = new T.Sphere(new T.Vector3(0, 0, 80), 1e4);
  m.userData.grass = 1;
  Object.defineProperty(m, 'count', {
    get: () => g.instanceCount,
    set: v => {
      g.instanceCount = v;
    },
  });
  scene.add(m);
  grassMeshes.push(m);
}
