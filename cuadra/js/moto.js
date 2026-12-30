// MOTO NAKED de media cilindrada: diseño propio, sin marca. Todo es geometría calculada.
// Está partida en grupos que se mueven de verdad: chasis, dirección, horquilla, rueda delantera, basculante y rueda trasera.
import * as T from 'three';
import {V, loft, tube, cyl, box, lathe, mv, malla, almohadon, lamina, Lote} from './formas.js';
import {patch} from './mats.js';
import {U} from './render.js';
import {plateTex} from './autos.js';
import {FisMoto, simular} from './fisica.js';

const fz = 0.725,
  fr = 0.298,
  rz = -0.69,
  rr = 0.314; // ejes y radios de las ruedas, en metros
const EJE = V(0, 0.7, -0.318).normalize(),
  PIV = V(0, 0.9665, 0.376); // eje de dirección: inclinado 24 grados, como en una moto real
export const OJO_MOTO = V(0, 1.56, -0.1);

export class Moto {
  constructor(scene) {
    // las piezas se dibujan con la cadena en -x; al final se espeja todo para que quede del lado izquierdo (+x), donde va
    const L = new Lote(),
      put = (G, m, g, c = [1, 1, 1]) => L.put(G, m, g, c);
    const RED = [0.155, 0.006, 0.008],
      GR = [0.02, 0.021, 0.024],
      SIL = [0.42, 0.43, 0.45],
      GUN = [0.075, 0.078, 0.085],
      MATE = [0.028, 0.029, 0.032];
    // --- ruedas ---
    for (const [az, r, w] of [
      [fz, fr, 0.06],
      [rz, rr, 0.084],
    ]) {
      const ri = 0.222,
        tr = [];
      for (let i = 0; i <= 20; i++) {
        const a = -1.45 + (i / 20) * 2.9;
        tr.push([
          ri + (r - ri) * Math.pow(Math.max(0, Math.cos(a)), 0.62) * 1.0 + (i === 0 || i === 20 ? 0 : 0),
          Math.sin(a) * w * 1.02,
        ]);
      }
      put(
        az > 0 ? 'rdel' : 'rtra',
        'rubber',
        mv(lathe([[ri - 0.004, -w * 0.86], ...tr, [ri - 0.004, w * 0.86]], 64).rotateZ(Math.PI / 2), [0, r, az]),
        [0.018, 0.018, 0.018],
      );
      // dibujo de la cubierta: canales en V
      for (let i = 0; i < 22; i++)
        for (const s of [-1, 1]) {
          const a = (i / 22) * 6.283 + (s > 0 ? 0.14 : 0),
            g = new T.BoxGeometry(w * 0.62, 0.003, 0.006, 4, 1, 1),
            p = g.attributes.position;
          for (let k = 0; k < p.count; k++) {
            const X = p.getX(k) / (w * 0.62) + 0.5,
              ang = X * 1.02;
            const R_ = ri + (r - ri) * Math.pow(Math.cos(ang), 0.62) + 0.0006;
            const th = a + X * 0.2;
            const rad = R_ + p.getY(k) * 0.4;
            p.setXYZ(
              k,
              s * Math.sin(ang) * w * 1.02,
              rad * Math.cos(th + p.getZ(k) / r),
              rad * Math.sin(th + p.getZ(k) / r),
            );
          }
          g.computeVertexNormals();
          put(az > 0 ? 'rdel' : 'rtra', 'rubber', mv(g, [0, r, az]), [0.004, 0.004, 0.004]);
        }
      const h = w * 0.8;
      put(
        az > 0 ? 'rdel' : 'rtra',
        'black',
        mv(
          lathe(
            [
              [ri + 0.004, -h],
              [ri + 0.006, -h * 0.9],
              [ri - 0.012, -h * 0.8],
              [ri - 0.022, -h * 0.35],
              [ri - 0.024, 0],
              [ri - 0.022, h * 0.35],
              [ri - 0.012, h * 0.8],
              [ri + 0.006, h * 0.9],
              [ri + 0.004, h],
            ],
            64,
          ).rotateZ(Math.PI / 2),
          [0, r, az],
        ),
        GUN,
      );
      put(
        az > 0 ? 'rdel' : 'rtra',
        'black',
        mv(
          lathe(
            [
              [ri - 0.012, h * 0.8],
              [ri - 0.03, h * 0.2],
              [ri - 0.03, -h * 0.2],
              [ri - 0.012, -h * 0.8],
            ],
            64,
          ).rotateZ(Math.PI / 2),
          [0, r, az],
        ),
        GUN,
      );
      for (const s of [-1, 1])
        put(
          az > 0 ? 'rdel' : 'rtra',
          'paint',
          mv(new T.TorusGeometry(ri - 0.003, 0.0022, 6, 64).rotateY(Math.PI / 2), [s * h * 0.86, r, az]),
          [0.3, 0.012, 0.012],
        );
      for (let i = 0; i < 5; i++)
        for (const e of [-1, 1]) {
          const g = new T.BoxGeometry(0.02, 1, 0.024, 1, 6, 1),
            p = g.attributes.position;
          for (let k = 0; k < p.count; k++) {
            const t = p.getY(k) + 0.5;
            const R_ = 0.036 + t * (ri - 0.06);
            const off = e * (0.01 + 0.045 * t * t);
            p.setXYZ(k, p.getX(k) * (1.5 - 0.5 * t), R_, p.getZ(k) * (1.15 - 0.35 * t) + off);
          }
          g.computeVertexNormals();
          put(az > 0 ? 'rdel' : 'rtra', 'black', mv(g, [0, r, az], [(i / 5) * 6.283 + 0.3, 0, 0]), GUN);
        }
      put(
        az > 0 ? 'rdel' : 'rtra',
        'black',
        mv(new T.CylinderGeometry(0.043, 0.043, az > 0 ? 0.1 : 0.13, 28).rotateZ(Math.PI / 2), [0, r, az]),
        GUN,
      );
      put(
        az > 0 ? 'hor' : 'bas',
        'chrome',
        mv(new T.CylinderGeometry(0.011, 0.011, az > 0 ? 0.26 : 0.3, 16).rotateZ(Math.PI / 2), [0, r, az]),
        SIL,
      );
    }
    // --- discos ondulados y perforados, con centro flotante; mordazas radiales de cuatro pistones ---
    const disc = (R0, R1, th, onda = 0, n = 10) => {
      const s = new T.Shape();
      for (let i = 0; i <= 160; i++) {
        const a = (i / 160) * 6.28319,
          r = R1 * (1 - onda * (0.5 + 0.5 * Math.cos(a * n)));
        i ? s.lineTo(Math.cos(a) * r, Math.sin(a) * r) : s.moveTo(Math.cos(a) * r, Math.sin(a) * r);
      }
      const h = new T.Path();
      h.absarc(0, 0, R0, 0, 6.2832, true);
      s.holes.push(h);
      if (onda)
        for (let i = 0; i < n * 3; i++) {
          const a = ((i + 0.5) / (n * 3)) * 6.2832,
            k = i % 3,
            q = R0 + (R1 - R0) * [0.26, 0.5, 0.72][k],
            c = new T.Path();
          c.absarc(Math.cos(a) * q, Math.sin(a) * q, 0.0046, 0, 6.2832, true);
          s.holes.push(c);
        }
      return new T.ExtrudeGeometry(s, {depth: th, bevelEnabled: false, curveSegments: 40}).rotateY(Math.PI / 2);
    };
    for (const s of [-1, 1]) {
      put('rdel', 'disc', mv(disc(0.108, 0.152, 0.005, 0.055), [s * 0.066 - 0.0025, fr, fz]));
      for (let i = 0; i < 8; i++) {
        const a = (i / 8) * 6.283;
        put(
          'rdel',
          'black',
          cyl(
            [s * 0.06, fr + Math.cos(a) * 0.04, fz + Math.sin(a) * 0.04],
            [s * 0.064, fr + Math.cos(a + 0.22) * 0.112, fz + Math.sin(a + 0.22) * 0.112],
            0.006,
          ),
          GR,
        );
        put(
          'rdel',
          'chrome',
          mv(new T.CylinderGeometry(0.0085, 0.0085, 0.01, 12).rotateZ(Math.PI / 2), [
            s * 0.066,
            fr + Math.cos(a + 0.22) * 0.11,
            fz + Math.sin(a + 0.22) * 0.11,
          ]),
          [0.3, 0.28, 0.24],
        );
      }
      const m = new T.Matrix4().compose(
          V(s * 0.084, fr + 0.098, fz - 0.106),
          new T.Quaternion().setFromEuler(new T.Euler(-0.72, 0, 0)),
          V(1, 1, 1),
        ),
        C = (g, k, c) => put('hor', k, g.applyMatrix4(m), c);
      C(box([0, 0, 0], [0.05, 0.116, 0.046], 0.013), 'cast', [0.2, 0.165, 0.085]);
      C(box([s * 0.026, 0, 0], [0.012, 0.092, 0.03], 0.005), 'cast', [0.13, 0.105, 0.055]);
      for (const y of [-0.028, 0.028]) {
        C(
          mv(new T.CylinderGeometry(0.0165, 0.0165, 0.008, 20).rotateZ(Math.PI / 2), [s * 0.03, y, 0]),
          'chrome',
          [0.34, 0.33, 0.31],
        );
        C(mv(new T.CylinderGeometry(0.0085, 0.0085, 0.011, 6).rotateZ(Math.PI / 2), [s * 0.032, y, 0]), 'black', GR);
      }
      for (const y of [-0.066, 0.066]) C(cyl([0, y, -0.02], [0, y, 0.03], 0.0058, 0.0058, 10), 'chrome', SIL);
      C(box([0, 0, 0.028], [0.03, 0.05, 0.012], 0.003), 'cast', [0.1, 0.085, 0.05]);
    }
    put('rtra', 'disc', mv(disc(0.074, 0.112, 0.005, 0.06, 9), [0.088, rr, rz]));
    put(
      'bas',
      'cast',
      box([0.095, rr + 0.092, rz + 0.045], [0.04, 0.044, 0.078], 0.01, [-0.5, 0, 0]),
      [0.2, 0.165, 0.085],
    );
    // --- horquilla telescópica: botella fija abajo, barra cromada que se hunde ---
    const rk = [0, 0.7, -0.318],
      up = (s, t, dx = 0.098) => [s * dx, fr + rk[1] * t, fz - 0.012 + rk[2] * t];
    for (const s of [-1, 1]) {
      put('dir', 'cast', cyl(up(s, 0.5), up(s, 1.0), 0.0268), [0.24, 0.17, 0.065]);
      put('dir', 'cast', cyl(up(s, 0.495), up(s, 0.53), 0.0292), [0.05, 0.05, 0.05]);
      put('hor', 'chrome', cyl(up(s, 0.1), up(s, 0.62), 0.0205), [0.6, 0.61, 0.63]);
      put('hor', 'cast', cyl(up(s, 0.01), up(s, 0.13), 0.0255, 0.0235), [0.1, 0.103, 0.11]);
      put('hor', 'cast', box([s * 0.098, fr + 0.004, fz - 0.004], [0.04, 0.078, 0.062], 0.014), [0.1, 0.103, 0.11]);
      put('dir', 'chrome', cyl(up(s, 1.0), up(s, 1.024), 0.0215, 0.019), [0.3, 0.05, 0.045]);
      put('dir', 'chrome', cyl(up(s, 1.024), up(s, 1.034), 0.0075), SIL);
    }
    for (const t of [0.735, 0.955]) {
      put(
        'dir',
        'cast',
        box([0, fr + rk[1] * t, fz + 0.01 + rk[2] * t], [0.262, 0.03, 0.078], 0.012, [-0.425, 0, 0]),
        [0.085, 0.087, 0.093],
      );
      for (const s of [-1, 1])
        put(
          'dir',
          'chrome',
          mv(new T.CylinderGeometry(0.005, 0.005, 0.008, 6), [s * 0.12, fr + rk[1] * t + 0.002, fz + 0.04 + rk[2] * t]),
          SIL,
        );
    }
    put(
      'dir',
      'chrome',
      mv(
        lathe(
          [
            [0, 0.01],
            [0.013, 0.01],
            [0.017, 0.004],
            [0.017, -0.01],
          ],
          6,
        ),
        [0, fr + rk[1] * 0.955 + 0.018, fz - 0.045 + rk[2] * 0.955],
        [-0.425, 0, 0],
      ),
      SIL,
    );
    {
      put(
        'hor',
        'plas',
        malla(
          (u, v) => {
            const a = -0.86 + v * 1.72,
              b = (u - 0.5) * 2,
              wd = 0.074 * (1 - 0.3 * Math.pow(Math.abs(v - 0.42) * 1.8, 3)),
              R_ = fr + 0.024 - Math.pow(Math.abs(b), 3) * 0.052 + (Math.abs(b) < 0.16 ? 0.004 : 0);
            return [b * wd, fr + R_ * Math.cos(a), fz + R_ * Math.sin(a)];
          },
          22,
          38,
          true,
        ),
        GR,
      );
      for (const s of [-1, 1])
        put('hor', 'plas', box([s * 0.084, fr + 0.24, fz - 0.078], [0.014, 0.05, 0.115], 0.006, [-0.36, 0, 0]), GR);
    }
    // --- chasis de doble viga y basculante ---
    for (const s of [-1, 1]) {
      const beam = (G_, p, w, h, to, c) => {
        const cu = new T.CatmullRomCurve3(p.map(a => V(s * a[0], a[1], a[2]))),
          n = 26,
          rows = [];
        for (let i = 0; i <= n; i++) {
          const t = i / n,
            o = cu.getPoint(t),
            d = cu.getTangent(t),
            u = V(0, 1, 0).addScaledVector(d, -d.y).normalize(),
            sd = d.clone().cross(u);
          const hh = (typeof h === 'function' ? h(t) : h) / 2,
            ww = w / 2;
          rows.push(
            [
              [-1, -0.72],
              [-0.62, -1],
              [0.62, -1],
              [1, -0.72],
              [1, 0.72],
              [0.62, 1],
              [-0.62, 1],
              [-1, 0.72],
            ].map(([a, b]) =>
              o
                .clone()
                .addScaledVector(sd, a * ww)
                .addScaledVector(u, b * hh),
            ),
          );
        }
        const P = [],
          I = [];
        for (let k = 0; k < 8; k++) {
          const b0 = P.length / 3;
          for (let i = 0; i <= n; i++) {
            P.push(...rows[i][k], ...rows[i][(k + 1) % 8]);
          }
          for (let i = 0; i < n; i++) {
            const a = b0 + i * 2;
            I.push(a, a + 2, a + 1, a + 1, a + 2, a + 3);
          }
        }
        for (const j of [0, n]) {
          const b0 = P.length / 3;
          for (const v of rows[j]) P.push(...v);
          for (let k = 1; k < 7; k++) j ? I.push(b0, b0 + k, b0 + k + 1) : I.push(b0, b0 + k + 1, b0 + k);
        }
        const q = new T.BufferGeometry();
        q.setAttribute('position', new T.Float32BufferAttribute(P, 3));
        q.setIndex(I);
        q.computeVertexNormals();
        put(G_, to, q, c);
      };
      beam(
        'chas',
        [
          [0.045, 0.9, 0.395],
          [0.125, 0.845, 0.26],
          [0.165, 0.755, 0.06],
          [0.155, 0.62, -0.13],
          [0.135, 0.47, -0.235],
        ],
        0.034,
        t => 0.085 + 0.03 * Math.sin(t * 3.14),
        'alu',
        [0.25, 0.253, 0.26],
      );
      beam(
        'bas',
        [
          [0.115, 0.455, -0.225],
          [0.128, 0.43, -0.4],
          [0.122, 0.355, -0.6],
          [0.12, rr, rz - 0.03],
        ],
        0.032,
        t => 0.078 - 0.022 * t,
        'alu',
        [0.22, 0.223, 0.23],
      );
      put('bas', 'cast', box([s * 0.12, rr, rz - 0.01], [0.04, 0.06, 0.11], 0.01), [0.12, 0.12, 0.125]);
      put(
        'bas',
        'chrome',
        mv(new T.CylinderGeometry(0.018, 0.018, 0.022, 6).rotateZ(Math.PI / 2), [s * 0.146, rr, rz]),
        SIL,
      );
      // subchasis, estribos, pedales
      put(
        'chas',
        'black',
        tube(
          [
            [s * 0.105, 0.7, -0.12],
            [s * 0.11, 0.76, -0.38],
            [s * 0.085, 0.845, -0.7],
          ],
          0.0115,
        ),
        GR,
      );
      put(
        'chas',
        'black',
        tube(
          [
            [s * 0.12, 0.52, -0.24],
            [s * 0.115, 0.66, -0.42],
            [s * 0.095, 0.8, -0.6],
          ],
          0.0105,
        ),
        GR,
      );
      put(
        'chas',
        'alu',
        box([s * 0.15, 0.445, -0.265], [0.012, 0.13, 0.075], 0.005, [0.25, 0, 0]),
        [0.34, 0.345, 0.35],
      );
      put('chas', 'rubber', cyl([s * 0.158, 0.405, -0.275], [s * 0.25, 0.405, -0.285], 0.0115), [0.03, 0.03, 0.03]);
      put(
        'chas',
        'alu',
        tube(
          [
            [s * 0.155, 0.41, -0.24],
            [s * 0.172, 0.385, -0.17],
            [s * 0.176, 0.392, -0.105],
          ],
          0.0065,
        ),
        [0.3, 0.3, 0.31],
      );
      put('chas', 'rubber', cyl([s * 0.16, 0.395, -0.1], [s * 0.215, 0.395, -0.1], 0.0085), [0.03, 0.03, 0.03]);
      put(
        'chas',
        'alu',
        tube(
          [
            [s * 0.135, 0.46, -0.29],
            [s * 0.15, 0.5, -0.42],
            [s * 0.152, 0.57, -0.5],
          ],
          0.01,
        ),
        [0.3, 0.3, 0.31],
      );
      put('chas', 'rubber', cyl([s * 0.15, 0.57, -0.505], [s * 0.215, 0.59, -0.545], 0.0105), [0.03, 0.03, 0.03]);
    }
    put('chas', 'cast', cyl([-0.13, 0.455, -0.225], [0.13, 0.455, -0.225], 0.03), [0.1, 0.1, 0.105]);
    put('chas', 'black', box([0, 0.4, -0.46], [0.18, 0.03, 0.1], 0.01), GR);
    put('chas', 'red', cyl([0, 0.66, -0.2], [0, 0.42, -0.33], 0.03), [0.1, 0.012, 0.01]);
    for (let i = 0; i < 8; i++)
      put(
        'chas',
        'red',
        mv(
          new T.TorusGeometry(0.036, 0.0055, 8, 22).rotateX(Math.PI / 2),
          [0, 0.645 - i * 0.025, -0.208 - i * 0.0135],
          [0.5, 0, 0],
        ),
        [0.2, 0.012, 0.01],
      );
    // --- motor: cárter, cilindros aletados, tapas y radiador ---
    const CI = [0.145, 0.147, 0.152];
    put('chas', 'cast', box([0, 0.395, 0.055], [0.235, 0.2, 0.35], 0.04), CI);
    for (const s of [-1, 1])
      for (let i = 0; i < 4; i++)
        put(
          'chas',
          'cast',
          box([s * 0.119, 0.335 + i * 0.04, 0.02], [0.012, 0.006, 0.29], 0.002),
          [0.11, 0.112, 0.116],
        );
    put('chas', 'cast', box([0, 0.5, -0.07], [0.215, 0.14, 0.19], 0.034), CI);
    put('chas', 'cast', box([0, 0.295, 0.075], [0.205, 0.085, 0.235], 0.026), [0.11, 0.112, 0.116]);
    for (let i = 0; i < 9; i++)
      put(
        'chas',
        'cast',
        box([0, 0.505 + i * 0.0165, 0.175 + i * 0.005], [0.345, 0.0075, 0.205], 0.003, [-0.3, 0, 0]),
        [0.12, 0.122, 0.127],
      );
    put('chas', 'cast', box([0, 0.565, 0.19], [0.31, 0.17, 0.165], 0.012, [-0.3, 0, 0]), [0.085, 0.087, 0.092]);
    put('chas', 'cast', box([0, 0.69, 0.225], [0.355, 0.07, 0.19], 0.022, [-0.3, 0, 0]), [0.15, 0.152, 0.158]);
    put('chas', 'cast', box([0, 0.735, 0.24], [0.33, 0.034, 0.165], 0.014, [-0.3, 0, 0]), [0.055, 0.056, 0.06]);
    for (const s of [-1, 1]) {
      const R1 = s > 0 ? 0.094 : 0.082,
        zc = s > 0 ? -0.035 : 0.085,
        yc = s > 0 ? 0.405 : 0.385;
      put(
        'chas',
        'cast',
        mv(
          lathe(
            [
              [0, 0.034],
              [R1 * 0.5, 0.034],
              [R1 * 0.62, 0.029],
              [R1 * 0.86, 0.022],
              [R1 * 0.97, 0.012],
              [R1, 0],
              [R1, -0.05],
            ],
            40,
          ).rotateZ((-s * Math.PI) / 2),
          [s * 0.13, yc, zc],
        ),
        s > 0 ? [0.155, 0.157, 0.163] : [0.135, 0.137, 0.143],
      );
      for (let i = 0; i < 8; i++) {
        const a = (i / 8) * 6.283 + 0.2;
        put(
          'chas',
          'chrome',
          mv(new T.CylinderGeometry(0.0052, 0.0052, 0.01, 6).rotateZ(Math.PI / 2), [
            s * 0.144,
            yc + Math.cos(a) * R1 * 0.9,
            zc + Math.sin(a) * R1 * 0.9,
          ]),
          SIL,
        );
      }
      put(
        'chas',
        'cast',
        mv(
          lathe(
            [
              [0, 0.02],
              [0.036, 0.018],
              [0.046, 0.01],
              [0.048, -0.02],
            ],
            28,
          ).rotateZ((-s * Math.PI) / 2),
          [s * 0.126, 0.44, s > 0 ? 0.15 : -0.115],
        ),
        [0.12, 0.122, 0.128],
      );
    }
    put('chas', 'black', box([0, 0.61, 0.44], [0.33, 0.265, 0.03], 0.006, [-0.18, 0, 0]), [0.014, 0.014, 0.015]);
    for (let i = 0; i < 34; i++)
      put(
        'chas',
        'cast',
        box([0, 0.488 + i * 0.0074, 0.4565 - i * 0.00134], [0.3, 0.0014, 0.004], 0.0004, [-0.18, 0, 0]),
        [0.055, 0.056, 0.058],
      );
    for (const s of [-1, 1]) {
      put(
        'chas',
        'cast',
        box([s * 0.158, 0.61, 0.442], [0.022, 0.255, 0.036], 0.008, [-0.18, 0, 0]),
        [0.09, 0.09, 0.095],
      );
      put(
        'chas',
        'rubber',
        tube(
          [
            [s * 0.15, 0.72, 0.425],
            [s * 0.165, 0.755, 0.34],
            [s * 0.12, 0.745, 0.25],
          ],
          0.0145,
        ),
        [0.02, 0.02, 0.02],
      );
    }
    // carburadores / filtro y mangueras
    put('chas', 'black', box([0, 0.735, 0.06], [0.285, 0.12, 0.19], 0.03), [0.018, 0.018, 0.019]);
    for (const s of [-1, 1])
      put(
        'hor',
        'rubber',
        tube(
          [
            [s * 0.07, 0.78, 0.44],
            [s * 0.105, 0.66, 0.52],
            [s * 0.095, 0.54, 0.6],
            [s * 0.085, 0.42, 0.63],
          ],
          0.0045,
        ),
        [0.015, 0.015, 0.015],
      );
    // --- escape corto: cuatro caños que se juntan bajo el motor y terminan en un silenciador chico, delante de la rueda ---
    const ST = [0.3, 0.262, 0.205];
    [-0.132, -0.045, 0.045, 0.132].forEach((q, i) => {
      put(
        'chas',
        'chrome',
        tube(
          [
            [q, 0.6, 0.29],
            [q * 1.02, 0.56, 0.372],
            [q * 0.98, 0.44, 0.392],
            [q * 0.78, 0.285, 0.3],
            [q * 0.42 + 0.02, 0.215, 0.15],
            [0.045 + q * 0.18, 0.205, -0.02],
          ],
          0.0175,
          44,
          16,
        ),
        ST.map(v => v * (0.92 + 0.05 * i)),
      );
      put('chas', 'cast', cyl([q, 0.606, 0.282], [q, 0.585, 0.33], 0.027), [0.16, 0.16, 0.165]);
    });
    put(
      'chas',
      'chrome',
      tube(
        [
          [0.045, 0.205, -0.02],
          [0.062, 0.205, -0.1],
          [0.09, 0.212, -0.17],
        ],
        0.029,
        20,
        20,
      ),
      ST,
    );
    {
      const S_ = [
          [0.03, 0.0, 0.0],
          [0.05, 0.03, 0.012],
          [0.062, 0.052, 0.04],
          [0.064, 0.055, 0.075],
          [0.064, 0.055, 0.265],
          [0.06, 0.05, 0.3],
          [0.048, 0.036, 0.318],
        ],
        a = V(0.092, 0.214, -0.165),
        b = V(0.158, 0.292, -0.47),
        d = b.clone().sub(a),
        l = d.length(),
        q = new T.Quaternion().setFromUnitVectors(V(0, 0, -1), d.clone().normalize());
      const g = loft(
        S_.map(([w, h, t], i) => [-t, 0, i ? w * 0.82 : 0.03, i ? w : 0.03, i ? w : 0.03, i ? 3.2 : 2]),
        36,
        5,
        false,
      );
      g.applyQuaternion(q);
      g.translate(a.x, a.y, a.z);
      put('chas', 'plas', g, [0.052, 0.054, 0.058]);
      for (const [t, w] of [
        [0.08, 0.0655],
        [0.255, 0.0655],
      ]) {
        const h = loft(
          [
            [-t, 0, w * 0.83, w, w, 3.2],
            [-t - 0.008, 0, w * 0.83, w, w, 3.2],
          ],
          36,
          1,
          false,
        );
        h.applyQuaternion(q);
        h.translate(a.x, a.y, a.z);
        put('chas', 'chrome', h, [0.34, 0.34, 0.35]);
      }
      const tp = mv(
        lathe(
          [
            [0.03, 0.0],
            [0.026, 0.004],
            [0.022, -0.004],
            [0.022, -0.07],
            [0, -0.07],
          ],
          26,
        ).rotateX(-Math.PI / 2),
        [0, 0.004, -0.322],
      );
      tp.applyQuaternion(q);
      tp.translate(a.x, a.y, a.z);
      put('chas', 'black', tp, [0.012, 0.011, 0.01]);
      put('chas', 'black', box([0.15, 0.33, -0.3], [0.012, 0.09, 0.035], 0.004, [-0.2, 0, 0]), GR);
    }
    // quilla bajo el motor
    put(
      'chas',
      'plas',
      malla(
        (u, v) => {
          const a = (u - 0.5) * 2.4,
            z = 0.3 - v * 0.42,
            w = 0.118 - 0.03 * v,
            h = 0.135 - 0.055 * v;
          return [Math.sin(a) * w, 0.19 + 0.03 * v + (1 - Math.cos(a)) * h * 1.05, z];
        },
        22,
        14,
      ),
      GR,
    );
    // --- cadena, piñón y corona (lado izquierdo) ---
    put('rtra', 'chrome', mv(disc(0.05, 0.098, 0.006), [-0.098, rr, rz]), [0.28, 0.27, 0.25]);
    {
      const p = [],
        r1 = 0.099,
        r2 = 0.038,
        c2 = [0.475, -0.15];
      for (let i = 0; i <= 14; i++) {
        const a = Math.PI * 0.5 + (i / 14) * Math.PI;
        p.push([rr + Math.sin(a) * r1, rz + Math.cos(a) * r1]);
      }
      for (let i = 0; i <= 8; i++) {
        const a = Math.PI * 1.5 + (i / 8) * Math.PI;
        p.push([c2[0] + Math.sin(a) * r2, c2[1] + Math.cos(a) * r2]);
      }
      const cu = new T.CatmullRomCurve3(
        p.map(a => V(-0.095, a[0], a[1])),
        true,
        'catmullrom',
        0.05,
      );
      const n = 108;
      for (let i = 0; i < n; i++) {
        const o = cu.getPointAt(i / n),
          d = cu.getTangentAt(i / n);
        const g = new T.BoxGeometry(i % 2 ? 0.016 : 0.011, 0.0125, 0.0165);
        g.rotateX(-Math.atan2(d.y, d.z));
        g.translate(o.x, o.y, o.z);
        put('bas', 'chrome', g, i % 2 ? [0.15, 0.14, 0.125] : [0.22, 0.21, 0.19]);
      }
      put('bas', 'black', box([-0.1, 0.445, -0.42], [0.034, 0.006, 0.46], 0.003, [-0.27, 0, 0]), GR);
    }
    // --- tanque: hombros anchos, cintura angosta donde aprietan las rodillas y una arista que corre a lo largo ---
    {
      const g = loft(
          [
            [0.385, 0.905, 0.045, 0.03, 0.035, 2.4],
            [0.36, 0.916, 0.108, 0.068, 0.062, 2.7],
            [0.29, 0.926, 0.162, 0.098, 0.105, 2.9],
            [0.18, 0.922, 0.176, 0.112, 0.13, 3.0],
            [0.06, 0.902, 0.16, 0.106, 0.128, 2.8],
            [-0.05, 0.866, 0.116, 0.084, 0.1, 2.5],
            [-0.14, 0.832, 0.08, 0.052, 0.07, 2.3],
            [-0.19, 0.816, 0.044, 0.02, 0.03, 2.1],
          ],
          72,
          10,
        ),
        p = g.attributes.position;
      for (let i = 0; i < p.count; i++) {
        let X = p.getX(i),
          Y = p.getY(i),
          Z = p.getZ(i);
        const s = Math.sign(X) || 1,
          A = Math.abs(X),
          k = Math.exp(-(((Z + 0.035) / 0.115) ** 2)) * Math.exp(-(((Y - 0.848) / 0.062) ** 2));
        X *= 1 - 0.3 * k;
        const ar = Math.exp(-(((Y - (0.968 + 0.1 * Z)) / 0.013) ** 2)) * T.MathUtils.smoothstep(Z, -0.12, 0.05);
        X += s * ar * 0.0075;
        Y += 0.012 * Math.exp(-((A / 0.035) ** 2)) * T.MathUtils.smoothstep(Z, -0.02, 0.16);
        p.setXYZ(i, X, Y, Z);
      }
      g.computeVertexNormals();
      put('chas', 'tanque', g, [1, 1, 1]);
      put(
        'chas',
        'chrome',
        mv(
          lathe(
            [
              [0, 0.01],
              [0.03, 0.01],
              [0.036, 0.006],
              [0.038, -0.004],
            ],
            36,
          ),
          [0, 1.0385, 0.165],
          [-0.05, 0, 0],
        ),
        [0.1, 0.1, 0.105],
      );
      put(
        'chas',
        'black',
        mv(
          lathe(
            [
              [0.038, 0.002],
              [0.05, 0.001],
              [0.053, -0.008],
            ],
            36,
          ),
          [0, 1.0385, 0.165],
          [-0.05, 0, 0],
        ),
        GR,
      );
      for (let i = 0; i < 6; i++) {
        const a = i * 1.047;
        put(
          'chas',
          'chrome',
          mv(new T.CylinderGeometry(0.0036, 0.0036, 0.004, 6), [
            Math.cos(a) * 0.0445,
            1.041 - Math.sin(a) * 0.0022,
            0.165 + Math.sin(a) * 0.0445,
          ]),
          SIL,
        );
      }
      put(
        'chas',
        'black',
        mv(box([0, 0, 0], [0.016, 0.002, 0.004], 0.001), [0, 1.0492, 0.165], [-0.05, 0.3, 0]),
        [0.05, 0.05, 0.05],
      );
    }
    // tomas de aire laterales: cáscara que nace en el radiador y muere en la rodilla, con boca oscura y rejilla
    for (const s of [-1, 1]) {
      const F = (u, v, o) => {
        const c = Math.sin(3.1416 * (0.16 + 0.66 * v)),
          z = 0.47 + 0.035 * Math.sin(3.1416 * v) - 0.425 * u - 0.05 * v * (1 - u),
          top = 0.958 - 0.022 * u,
          bot = 0.716 + 0.13 * Math.pow(u, 1.2),
          y = top + (bot - top) * v,
          x =
            0.166 +
            0.066 * Math.pow(1 - u, 1.4) * c -
            0.018 * u +
            0.012 * Math.exp(-(((v - 0.38) / 0.045) ** 2)) * (1 - u * 0.8);
        return [s * (x - o), y, z];
      };
      put(
        'chas',
        'plas',
        malla((u, v) => F(u, v, 0), 26, 20, s < 0),
        MATE,
      );
      put(
        'chas',
        'plas',
        malla((u, v) => F(u * 0.9, v, 0.007), 20, 14, s > 0),
        [0.008, 0.008, 0.009],
      );
      put(
        'chas',
        'plas',
        malla(
          (u, v) => {
            const a = F(0, v, 0),
              b = F(0.0, v, 0.007);
            return u < 0.5 ? a : b;
          },
          1,
          20,
          s > 0,
        ),
        MATE,
      );
      put(
        'chas',
        'plas',
        malla(
          (u, v) => {
            const a = F(0.1, v, 0.004);
            return [a[0] + (s * 0.126 - a[0]) * u, a[1], a[2] + 0.01];
          },
          10,
          14,
          s < 0,
        ),
        [0.006, 0.006, 0.007],
      );
      for (let i = 0; i < 7; i++) {
        const v = 0.14 + i * 0.12,
          a = F(0.06, v, 0.004);
        put(
          'chas',
          'plas',
          box([(a[0] + s * 0.13) / 2, a[1], a[2] + 0.012], [Math.abs(a[0] - s * 0.13), 0.0035, 0.01], 0.001, [
            0,
            0,
            s * 0.1,
          ]),
          [0.03, 0.031, 0.034],
        );
      }
    }
    // --- asiento en dos niveles, con costura; colín afilado y luz trasera de LED ---
    put(
      'chas',
      'seat',
      loft(
        [
          [-0.14, 0.812, 0.07, 0.028, 0.03, 2.6],
          [-0.185, 0.806, 0.112, 0.032, 0.04, 3],
          [-0.27, 0.797, 0.14, 0.03, 0.04, 3.2],
          [-0.36, 0.803, 0.146, 0.034, 0.04, 3.2],
          [-0.425, 0.826, 0.134, 0.044, 0.04, 3],
        ],
        40,
        7,
      ),
      [0.022, 0.022, 0.023],
    );
    put(
      'chas',
      'seat',
      loft(
        [
          [-0.418, 0.868, 0.094, 0.026, 0.05, 3],
          [-0.465, 0.89, 0.122, 0.03, 0.05, 3],
          [-0.57, 0.911, 0.112, 0.03, 0.04, 3],
          [-0.675, 0.932, 0.086, 0.026, 0.03, 2.8],
          [-0.715, 0.94, 0.05, 0.01, 0.02, 2.4],
        ],
        40,
        7,
      ),
      [0.022, 0.022, 0.023],
    );
    {
      const g = loft(
          [
            [-0.17, 0.772, 0.106, 0.02, 0.05, 3],
            [-0.3, 0.776, 0.146, 0.02, 0.06, 3.2],
            [-0.44, 0.806, 0.144, 0.044, 0.062, 3.0],
            [-0.6, 0.862, 0.116, 0.046, 0.05, 2.7],
            [-0.75, 0.912, 0.08, 0.034, 0.034, 2.5],
            [-0.87, 0.946, 0.048, 0.02, 0.02, 2.3],
            [-0.918, 0.956, 0.018, 0.006, 0.006, 2],
          ],
          44,
          9,
        ),
        p = g.attributes.position;
      for (let i = 0; i < p.count; i++) {
        const X = p.getX(i),
          Y = p.getY(i),
          Z = p.getZ(i),
          l = 0.8 - (Z + 0.44) * 0.24;
        const c = Math.exp(-(((Y - l) / 0.014) ** 2)) * T.MathUtils.smoothstep(-Z, 0.22, 0.4);
        p.setX(i, X + Math.sign(X) * c * 0.007);
      }
      g.computeVertexNormals();
      put('chas', 'plas', g, (x, y, z) => (y > 0.806 - (z + 0.44) * 0.235 && z < -0.26 ? RED : MATE));
    }
    for (const s of [-1, 1])
      for (const [a, b] of [
        [0.0, 0.01],
        [0.017, 0.01],
      ])
        put(
          'chas',
          'luzT',
          tube(
            [
              [s * 0.0465, 0.945 - a, -0.872],
              [s * 0.066, 0.934 - a, -0.815],
              [s * 0.08, 0.918 - a, -0.76],
            ].map(q => [q[0] + s * 0.0022, q[1], q[2]]),
            0.0034,
            14,
            6,
          ),
          [1, 1, 1],
        );
    put('chas', 'luzT', box([0, 0.9445, -0.893], [0.05, 0.0055, 0.01], 0.002), [1, 1, 1]);
    put('chas', 'luzT', box([0, 0.9275, -0.884], [0.062, 0.005, 0.01], 0.002), [1, 1, 1]);
    put('chas', 'black', box([0, 0.665, -0.3], [0.172, 0.2, 0.23], 0.02), [0.012, 0.012, 0.013]);
    for (const s of [-1, 1]) {
      const sh = new T.Shape();
      sh.moveTo(-0.085, 0.78);
      sh.lineTo(-0.43, 0.792);
      sh.lineTo(-0.33, 0.64);
      sh.lineTo(-0.185, 0.598);
      sh.closePath();
      const g = new T.ExtrudeGeometry(sh, {
        depth: 0.008,
        bevelEnabled: true,
        bevelThickness: 0.005,
        bevelSize: 0.005,
        bevelSegments: 3,
      });
      g.rotateY(-Math.PI / 2);
      const p = g.attributes.position;
      for (let i = 0; i < p.count; i++) p.setX(i, p.getX(i) + 0.004 + s * (0.128 - 0.35 * (0.79 - p.getY(i)) * 0.35));
      g.computeVertexNormals();
      put('chas', 'plas', g, MATE);
    }
    // portapatente, giros
    put(
      'chas',
      'black',
      tube(
        [
          [0, 0.8, -0.56],
          [0, 0.735, -0.76],
          [0, 0.69, -0.93],
        ],
        0.013,
        16,
        8,
      ),
      GR,
    );
    put('chas', 'black', box([0, 0.64, -0.985], [0.15, 0.13, 0.008], 0.004, [-0.46, 0, 0]), GR);
    put('chas', 'luzT', box([0, 0.722, -0.952], [0.05, 0.012, 0.01], 0.003), [0.6, 0.6, 0.6]);
    for (const s of [-1, 1]) {
      put('chas', 'black', cyl([0, 0.725, -0.925], [s * 0.14, 0.728, -0.93], 0.005), GR);
      put(
        'chas',
        'giroT' + (s < 0 ? 'I' : 'D'),
        mv(new T.SphereGeometry(1, 16, 10), [s * 0.158, 0.729, -0.93], [0, s * 0.3, 0], [0.03, 0.01, 0.013]),
        [1, 1, 1],
      );
    }
    // ---------- dirección: todo esto gira con el manubrio ----------
    // óptica: máscara de seis lados, proyector único y dos corchetes de LED
    {
      const g = loft(
          [
            [0.668, 0.858, 0.04, 0.04, 0.05, 3.2],
            [0.662, 0.86, 0.074, 0.062, 0.078, 3.6],
            [0.64, 0.868, 0.104, 0.08, 0.096, 4.0],
            [0.585, 0.886, 0.122, 0.09, 0.1, 4.2],
            [0.505, 0.91, 0.118, 0.078, 0.084, 4.0],
            [0.45, 0.924, 0.094, 0.056, 0.06, 3.4],
          ],
          72,
          9,
          false,
        ),
        p = g.attributes.position;
      for (let i = 0; i < p.count; i++) {
        let X = p.getX(i),
          Y = p.getY(i),
          Z = p.getZ(i);
        const b = Math.max(0, (0.88 - Y) / 0.11),
          t = Math.max(0, (Y - 0.88) / 0.09);
        X *= 1 - 0.46 * Math.pow(b, 1.2) - 0.1 * t;
        Z -= 0.055 * t * t + 0.02 * b * b;
        const pom = Math.exp(-(((Y - (0.905 - 0.1 * (Z - 0.6))) / 0.012) ** 2));
        X += Math.sign(X) * pom * 0.006 * T.MathUtils.smoothstep(Math.abs(X), 0.05, 0.09);
        p.setXYZ(i, X, Y, Z);
      }
      g.computeVertexNormals();
      put('dir', 'plas', g, MATE);
    }
    put(
      'dir',
      'plas',
      malla(
        (u, v) => {
          const a = (u - 0.5) * 2,
            z = 0.606 - 0.17 * v,
            y = 0.95 + 0.15 * v - 0.022 * a * a * (1 + v),
            w = 0.092 - 0.018 * v;
          return [a * w, y, z - 0.035 * a * a];
        },
        18,
        12,
        true,
      ),
      RED,
    );
    put(
      'dir',
      'black',
      mv(
        loft(
          [
            [0, 0, 0.04, 0.034, 0.044, 2.6],
            [0.012, 0, 0.078, 0.058, 0.074, 2.7],
          ],
          40,
          3,
          false,
        ),
        [0, 0.862, 0.642],
      ),
      [0.006, 0.006, 0.007],
    );
    put(
      'dir',
      'chrome',
      mv(
        lathe(
          [
            [0, 0.0],
            [0.02, 0.003],
            [0.032, 0.012],
            [0.035, 0.022],
            [0.0375, 0.022],
          ],
          34,
        ).rotateX(Math.PI / 2),
        [0, 0.862, 0.636],
      ),
      [0.5, 0.51, 0.53],
    );
    put(
      'dir',
      'faro',
      mv(new T.SphereGeometry(1, 26, 16), [0, 0.862, 0.643], [0, 0, 0], [0.0265, 0.0265, 0.012]),
      [1, 1, 1],
    );
    for (const s of [-1, 1]) {
      put(
        'dir',
        'drl',
        tube(
          [
            [s * 0.05, 0.914, 0.657],
            [s * 0.0705, 0.893, 0.655],
            [s * 0.0665, 0.862, 0.66],
            [s * 0.043, 0.822, 0.663],
          ],
          0.005,
          24,
          8,
        ),
        [1, 1, 1],
      );
    }
    put('dir', 'glass', mv(new T.SphereGeometry(1, 34, 20), [0, 0.862, 0.65], [0.1, 0, 0], [0.08, 0.066, 0.018]));
    for (const s of [-1, 1]) {
      put(
        'dir',
        'black',
        tube(
          [
            [s * 0.098, 0.905, 0.445],
            [s * 0.11, 0.9, 0.5],
            [s * 0.1, 0.888, 0.56],
          ],
          0.0065,
        ),
        GR,
      );
      put('dir', 'black', cyl([s * 0.105, 0.86, 0.47], [s * 0.18, 0.862, 0.48], 0.0052), GR);
      put(
        'dir',
        'giroD' + (s < 0 ? 'I' : 'D'),
        mv(new T.SphereGeometry(1, 16, 10), [s * 0.198, 0.862, 0.484], [0, s * -0.3, 0], [0.03, 0.01, 0.013]),
        [1, 1, 1],
      );
    }
    // manubrio ancho sobre dos torretas, puños, comandos, manetas y bombas
    put(
      'dir',
      'bar',
      tube(
        [
          [-0.392, 1.072, 0.222],
          [-0.27, 1.092, 0.285],
          [-0.165, 1.092, 0.322],
          [-0.08, 1.06, 0.334],
          [0, 1.056, 0.335],
          [0.08, 1.06, 0.334],
          [0.165, 1.092, 0.322],
          [0.27, 1.092, 0.285],
          [0.392, 1.072, 0.222],
        ],
        0.0118,
        90,
        16,
      ),
      [0.055, 0.056, 0.06],
    );
    for (const s of [-1, 1]) {
      put(
        'dir',
        'cast',
        box([s * 0.052, 1.03, 0.345], [0.04, 0.052, 0.046], 0.008, [-0.3, 0, 0]),
        [0.085, 0.087, 0.093],
      );
      put(
        'dir',
        'cast',
        box([s * 0.052, 1.064, 0.334], [0.04, 0.022, 0.044], 0.006, [-0.3, 0, 0]),
        [0.1, 0.102, 0.108],
      );
      for (const e of [-0.014, 0.014])
        put('dir', 'chrome', cyl([s * 0.052, 1.074, 0.334 + e], [s * 0.052, 1.08, 0.333 + e], 0.0042, 0.0042, 6), SIL);
      const g0 = V(s * 0.262, 1.0905, 0.288),
        g1 = V(s * 0.392, 1.072, 0.222),
        d = g1.clone().sub(g0).normalize(),
        en = (t, r) => g0.clone().addScaledVector(d, t).toArray();
      put('dir', 'rubber', cyl(en(0, 0), en(0.14, 0), 0.0168, 0.0168, 26), [0.02, 0.02, 0.021]);
      for (let i = 0; i < 11; i++)
        put(
          'dir',
          'rubber',
          cyl(en(0.012 + i * 0.0112), en(0.012 + i * 0.0112 + 0.0055), 0.0177, 0.0177, 22),
          [0.026, 0.026, 0.027],
        );
      put('dir', 'rubber', cyl(en(-0.006), en(0.004), 0.0215, 0.0215, 24), [0.022, 0.022, 0.022]);
      put('dir', 'cast', cyl(en(0.142), en(0.166), 0.0175, 0.015, 22), [0.16, 0.16, 0.165]);
      const c0 = en(-0.04),
        cm = new T.Matrix4().compose(V(...c0), new T.Quaternion().setFromUnitVectors(V(s, 0, 0), d), V(1, 1, 1)),
        C = (k, g, c) => put('dir', k, g.applyMatrix4(cm), c);
      C('black', box([0, 0, 0], [0.056, 0.04, 0.042], 0.01), [0.03, 0.03, 0.032]);
      if (s < 0) {
        C('red', box([0.008, 0.012, -0.021], [0.013, 0.009, 0.006], 0.002), [0.5, 0.02, 0.015]);
        C('black', box([-0.012, 0.006, -0.022], [0.012, 0.016, 0.007], 0.003), [0.05, 0.05, 0.053]);
      } else {
        C('chrome', box([-0.006, 0.01, -0.022], [0.02, 0.007, 0.007], 0.002), [0.1, 0.1, 0.1]);
        C('amber', box([0.012, -0.006, -0.022], [0.01, 0.008, 0.006], 0.002), [0.7, 0.45, 0.05]);
        C('black', box([-0.012, -0.008, -0.022], [0.012, 0.009, 0.007], 0.002), [0.06, 0.06, 0.063]);
      }
      C('cast', box([-0.05 * 1, 0.004, 0.016], [0.04, 0.03, 0.036], 0.007), [0.06, 0.061, 0.065]);
      C(
        'black',
        mv(new T.CylinderGeometry(0.0175, 0.0165, 0.03, 22), [-0.05, 0.04, 0.02], [0.25, 0, 0]),
        s < 0 ? [0.05, 0.05, 0.052] : [0.036, 0.036, 0.038],
      );
      C('black', mv(new T.CylinderGeometry(0.0182, 0.0182, 0.006, 22), [-0.05, 0.057, 0.0245], [0.25, 0, 0]), GR);
      C(
        'alu',
        tube(
          [
            [-0.034, 0.0, 0.034],
            [0.01, -0.002, 0.052],
            [0.07, -0.004, 0.052],
            [0.14, -0.004, 0.036],
            [0.172, -0.002, 0.034],
          ],
          0.0062,
          30,
          10,
        ),
        [0.17, 0.17, 0.18],
      );
      C('alu', mv(new T.SphereGeometry(0.0085, 12, 8), [0.174, -0.002, 0.034]), [0.17, 0.17, 0.18]);
      put(
        'dir',
        'rubber',
        tube(
          [
            en(-0.09).map((v, i) => v + [0, -0.004, 0.03][i]),
            [s * 0.115, 1.085, 0.44],
            [s * 0.06, 0.985, 0.47],
            [s * 0.075, 0.8, 0.44],
          ],
          0.0046,
          30,
          8,
        ),
        [0.014, 0.014, 0.014],
      );
      put(
        'dir',
        'rubber',
        tube(
          [
            en(-0.05).map((v, i) => v + [0, -0.014, 0.01][i]),
            [s * 0.1, 1.05, 0.4],
            [s * 0.05, 0.96, 0.42],
            [s * 0.04, 0.86, 0.35],
          ],
          0.004,
          26,
          7,
        ),
        [0.014, 0.014, 0.014],
      );
      // espejos
      put(
        'dir',
        'black',
        tube(
          [
            en(-0.05).map((v, i) => v + [0, 0.03, 0.012][i]),
            [s * 0.262, 1.16, 0.33],
            [s * 0.322, 1.2, 0.352],
            [s * 0.374, 1.23, 0.336],
          ],
          0.0058,
          26,
          9,
        ),
        GR,
      );
    }
    // tablero: caja facetada con visera; la pantalla se dibuja aparte
    put(
      'dir',
      'plas',
      mv(
        almohadon(0.166, 0.1, 0.03, (x, y, z, q) => [x * (1 + 0.05 * q.y), y, z], [14, 10, 5], 6),
        [0, 1.118, 0.418],
        [0.72, 0, 0],
      ),
      [0.016, 0.016, 0.017],
    );
    put('dir', 'plas', mv(almohadon(0.174, 0.012, 0.062, null, [12, 4, 6], 5), [0, 1.166, 0.44], [0.3, 0, 0]), MATE);
    for (const s of [-1, 1]) put('dir', 'black', cyl([s * 0.04, 1.09, 0.43], [s * 0.04, 1.0, 0.385], 0.007), GR);
    // --- muleta lateral ---
    put('pata', 'black', cyl([-0.12, 0.33, -0.02], [-0.235, 0.028, 0.04], 0.011, 0.0095), GR);
    put('pata', 'black', box([-0.24, 0.014, 0.045], [0.06, 0.008, 0.05], 0.003, [0, 0.2, 0]), GR);

    // ---------- materiales ----------
    const S = o => new T.MeshStandardMaterial({vertexColors: true, ...o}),
      dust = `{ float n=texture2D(uNoise,vec2(vO.z*1.3+vO.x,vO.y)*1.1).g; diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.20,.17,.13),(1.-smoothstep(.12,.62,vO.y))*(.02+.10*n)); }`;
    const P = (m, k, x = {}) =>
      patch(m, k, {vert: 'varying vec3 vO;', frag: 'varying vec3 vO;', begin: 'vO=position;', map: dust, ...x});
    // los metales no tienen un brillo parejo: el ruido estirado hace de cepillado y las rayitas finas cortan el reflejo
    const ray = `{ float r1=texture2D(uNoise,vO.yz*vec2(3.,34.)+vO.x*7.).r,r2=smoothstep(.60,.74,texture2D(uNoise,vec2(dot(vO.yz,vec2(.8,.6))*60.,dot(vO.yz,vec2(-.6,.8))*4.)+vO.x).g); roughnessFactor=clamp(roughnessFactor*(.72+.56*r1)+.10*r2,.05,1.); }`;
    const rug = `{ float r1=texture2D(uNoise,vO.yz*2.3+vO.x*3.).r,r2=texture2D(uNoise,vO.zy*19.+vO.x*11.).g; roughnessFactor=clamp(roughnessFactor*(.80+.30*r1)+.14*(r2-.5),.08,1.); }`;
    const M = (this.M = {
      tanque: P(
        new T.MeshPhysicalMaterial({
          vertexColors: true,
          roughness: 0.36,
          metalness: 0.45,
          clearcoat: 1,
          clearcoatRoughness: 0.025,
        }),
        'mtan',
        {
          map: `{ float A=abs(vO.x),lim=.906+.085*vO.z+.02*smoothstep(.1,-.12,vO.z),d=vO.y-lim,w=max(fwidth(d),.0003); vec3 rojo=vec3(.155,.006,.008),gris=vec3(.020,.021,.024); vec3 k=mix(gris,rojo,smoothstep(-w,w,d)); k=mix(k,vec3(.46,.45,.42),(1.-smoothstep(.0016,.0016+w,abs(d+.0085)))*smoothstep(.36,.30,vO.z)); diffuseColor.rgb*=k; }`,
        },
      ),
      plas: P(
        new T.MeshPhysicalMaterial({
          vertexColors: true,
          roughness: 0.4,
          metalness: 0.25,
          clearcoat: 0.65,
          clearcoatRoughness: 0.12,
          side: T.DoubleSide,
        }),
        'mplas',
      ),
      alu: P(S({roughness: 0.42, metalness: 0.9}), 'malu', {rough: rug}),
      cast: P(S({roughness: 0.5, metalness: 0.7}), 'mcast', {rough: rug}),
      black: P(S({roughness: 0.42, metalness: 0.15, side: T.DoubleSide}), 'mblk'),
      bar: P(S({roughness: 0.46, metalness: 0.5}), 'mbar'),
      rubber: P(S({roughness: 0.86}), 'mrub'),
      chrome: P(S({roughness: 0.17, metalness: 1}), 'mchr', {rough: ray}),
      glass: new T.MeshPhysicalMaterial({
        color: 0x0a0c10,
        roughness: 0.03,
        transparent: true,
        opacity: 0.2,
        side: T.DoubleSide,
        depthWrite: false,
      }),
      red: S({roughness: 0.16}),
      amber: S({roughness: 0.2}),
      paint: P(S({roughness: 0.4, metalness: 0.2}), 'mpt'),
      disc: patch(new T.MeshStandardMaterial({color: 0x8f8d89, roughness: 0.3, metalness: 1}), 'mdisc', {
        vert: 'varying vec3 vO;',
        frag: 'varying vec3 vO;',
        begin: 'vO=position;',
        rough: `{ float r=length(vec2(vO.y-(vO.z>0.?${fr}:${rr}),vO.z-(vO.z>0.?${fz}:${rz}))); float a=texture2D(uNoise,vec2(r*240.,.3)).r,b=texture2D(uNoise,vec2(r*90.,.7)).g; roughnessFactor=.20+.24*a+.10*b; diffuseColor.rgb*=.80+.30*b; }`,
      }),
      seat: P(S({roughness: 0.66}), 'mseat', {
        normal: `{ vec3 q=vO*330.,b=floor(q),f=fract(q),g=vec3(0.); float m1=9.; for(int i=0;i<27;i++){ vec3 o=vec3(float(i%3)-1.,float((i/3)%3)-1.,float(i/9)-1.),h=fract(sin(vec3(dot(b+o,vec3(127.1,311.7,74.7)),dot(b+o,vec3(269.5,183.3,246.1)),dot(b+o,vec3(113.5,271.9,124.6))))*43758.5453); vec3 r=o+h-f; float d=dot(r,r); if(d<m1){ m1=d; g=r; } } float lej=1.-smoothstep(.25,1.1,fwidth(q.x)+fwidth(q.y)+fwidth(q.z)); normal=normalize(normal-mat3(viewMatrix)*g*.12*lej); }`,
        map:
          dust +
          `{ float c=1.-smoothstep(.0010,.0022,abs(abs(vO.x)-(.098-.10*max(0.,-vO.z-.42)))); diffuseColor.rgb*=1.-.6*c; }`,
      }),
    });
    const luz = (c, k) =>
      new T.MeshStandardMaterial({
        color: new T.Color(...c).multiplyScalar(0.35),
        roughness: 0.25,
        emissive: new T.Color(...c),
        emissiveIntensity: k,
      });
    M.faro = luz([1, 0.97, 0.92], 2);
    M.drl = luz([0.9, 0.95, 1], 3);
    M.luzT = luz([1, 0.02, 0.012], 1.2);
    for (const k of ['giroTI', 'giroTD', 'giroDI', 'giroDD']) M[k] = luz([1, 0.42, 0.02], 0);
    // ---------- montaje: cada grupo cuelga del anterior ----------
    const g = (this.g = new T.Group());
    g.name = 'moto';
    scene.add(g);
    const incl = (this.incl = new T.Group()),
      chas = (this.chas = new T.Group());
    g.add(incl);
    incl.add(chas);
    const nodo = (padre, p) => {
      const a = new T.Group(),
        b = new T.Group();
      a.position.copy(p);
      b.position.copy(p).negate();
      a.add(b);
      padre.add(a);
      return [a, b];
    };
    const [dirA, dir] = nodo(chas, PIV),
      hor = new T.Group();
    dir.add(hor);
    const [rdA, rd] = nodo(hor, V(0, fr, fz)),
      [baA, ba] = nodo(chas, V(0, 0.455, -0.225)),
      [rtA, rt] = nodo(ba, V(0, rr, rz)),
      [paA, pa] = nodo(chas, V(0, 0.33, -0.02));
    Object.assign(this, {dirA, dir, hor, rdA, baA, rtA, paA});
    const espejar = o =>
      o.traverse(m => {
        if (!m.isMesh || m.userData.esp) return;
        m.userData.esp = 1;
        const q = m.geometry;
        q.scale(-1, 1, 1);
        for (const n of Object.keys(q.attributes)) {
          const a = q.attributes[n],
            s = a.itemSize,
            v = a.array;
          for (let i = 0; i < a.count; i += 3)
            for (let j = 0; j < s; j++) {
              const t = v[(i + 1) * s + j];
              v[(i + 1) * s + j] = v[(i + 2) * s + j];
              v[(i + 2) * s + j] = t;
            }
        }
      });
    for (const [k, n] of [
      ['chas', chas],
      ['dir', dir],
      ['hor', hor],
      ['rdel', rd],
      ['bas', ba],
      ['rtra', rt],
      ['pata', pa],
    ]) {
      const ms = L.montar(k, M, n, {sinSombra: ['glass', 'drl', 'faro', 'luzT'], ultimo: ['glass']});
      for (const q in ms) espejar(ms[q]);
    }
    // tablero digital/analógico
    const c = document.createElement('canvas');
    c.width = 960;
    c.height = 576;
    this.pt = new T.CanvasTexture(c);
    this.pt.colorSpace = T.SRGBColorSpace;
    this.pt.anisotropy = 8;
    this.px = c.getContext('2d');
    this.pm = new T.MeshStandardMaterial({
      color: 0x020203,
      roughness: 0.12,
      emissive: 0xffffff,
      emissiveMap: this.pt,
      emissiveIntensity: 0.9,
      envMapIntensity: 0.5,
    });
    const pan = new T.Mesh(new T.PlaneGeometry(0.15, 0.09), this.pm);
    pan.position.set(0, 1.1285, 0.4055);
    pan.rotation.set(0.72 + Math.PI, 0, Math.PI);
    pan.receiveShadow = true;
    dir.add(pan);
    // espejos: plano real, orientado con la bisectriz entre el ojo del piloto y lo que queda atrás
    const me = new T.MeshStandardMaterial({color: 0xe8ebee, roughness: 0.02, metalness: 1});
    this.M.espejo = me;
    this.espejos = [];
    for (const s of [1, -1]) {
      const p = V(s * 0.385, 1.242, 0.312),
        n = OJO_MOTO.clone()
          .sub(p)
          .normalize()
          .add(V(s * 0.14, -0.055, -1).normalize())
          .normalize(),
        h = new T.Group();
      h.position.copy(p);
      h.lookAt(p.clone().add(n));
      dir.add(h);
      const LE = new Lote();
      LE.put(
        'e',
        'plas',
        mv(
          almohadon(
            0.15,
            0.086,
            0.034,
            (x, y, z, q) => [
              x + (s > 0 ? -1 : 1) * 0.012 * q.y,
              y * (1 - 0.14 * (s > 0 ? -1 : 1) * q.x),
              z - (z > 0 ? 0.01 : 0) - 0.006 * (1 - q.x * q.x) * (q.z < 0 ? 1 : 0),
            ],
            [20, 12, 6],
            3.6,
          ),
          [0, 0, -0.004],
        ),
        MATE,
      );
      LE.montar('e', M, h); // el cristal se afina hacia un lado igual que su carcasa
      const gl = lamina(0.126, 0.066, 0.024, s * -0.28),
        pg = gl.attributes.position,
        uv = gl.attributes.uv;
      for (let i = 0; i < pg.count; i++) {
        const y = pg.getY(i) * (1 - (0.16 * (s > 0 ? -1 : 1) * pg.getX(i)) / 0.075) * 0.95;
        pg.setY(i, y);
        uv.setXY(i, pg.getX(i) / 0.128 + 0.5, y / 0.068 + 0.5);
      }
      const e = new T.Mesh(gl, me);
      e.position.z = 0.0036;
      h.add(e);
      this.espejos.push([e, 0.128, 0.068, 0.55]);
    }
    // patente
    {
      const pl = new T.Mesh(
        new T.PlaneGeometry(0.14, 0.118),
        new T.MeshStandardMaterial({map: plateTex('A 129 KDR'), roughness: 0.45}),
      );
      pl.material.map.flipY = true;
      pl.position.set(0, 0.64, -0.9905);
      pl.rotation.set(-0.46, Math.PI, 0, 'YXZ');
      pl.castShadow = pl.receiveShadow = true;
      chas.add(pl);
    }
    // luces y sombra de contacto
    this.foco = new T.SpotLight(0xf4f1ea, 0, 60, 0.46, 0.8, 1.0);
    this.foco.position.set(0, 0.862, 0.66);
    this.foco.target.position.set(0, 0.05, 12);
    dir.add(this.foco, this.foco.target);
    {
      const q = document.createElement('canvas');
      q.width = 64;
      q.height = 256;
      const x = q.getContext('2d');
      for (let i = 9; i > 0; i--) {
        x.fillStyle = `rgba(0,0,0,${0.13})`;
        x.beginPath();
        x.ellipse(32, 128, 3 + i * 2.7, 60 + i * 7, 0, 0, 7);
        x.fill();
      }
      this.som = new T.Mesh(
        new T.PlaneGeometry(0.62, 2.35).rotateX(-Math.PI / 2),
        new T.MeshBasicMaterial({
          map: new T.CanvasTexture(q),
          transparent: true,
          opacity: 0.72,
          depthWrite: false,
          color: 0,
        }),
      );
      this.som.renderOrder = 1;
      g.add(this.som);
    }
    this.f = new FisMoto({fz, rz, rr});
    this.p = new T.Vector3();
    this.box = {x0: 0, x1: 0, z0: 0, z1: 0};
    this.f.yo = this.box;
    this.tp = -9;
    this.estacionar(-9.35, 1.62, Math.PI / 2 + 0.05);
  }
  get yaw() {
    return this.f.yaw;
  }
  get v() {
    return this.f.u;
  }
  get hit() {
    return this.f.golpe;
  }
  get y() {
    return (this.f.hf + this.f.hr) / 2;
  }
  // el golpe la tira: se arrastra de costado hasta que frena. Queda tirada hasta que alguien la levanta
  caer(vx, vz, vy = 1.2) {
    this.tirada = {vx, vz, vy, y: 0, w: (Math.random() - 0.5) * 5, sola: 0};
    this.lado = Math.random() < 0.5 ? 1 : -1;
    this.montada = 0;
    this.f.u = 0;
    this.f.in = this.f.inv = 0;
  }
  levantar() {
    this.tirada = null;
    this.cae = 0;
    this.f.poner(this.f.x, this.f.z, this.f.yaw);
    this.sinc(0);
  }
  rodar(dt, chocar, golpe) {
    const t = this.tirada,
      f = this.f;
    this.cae = Math.min(1, (this.cae || 0) + dt * 2.6);
    const v = Math.hypot(t.vx, t.vz),
      aire = t.y > 0.01,
      k = Math.max(0, v - (aire ? 0.2 : 5.4) * dt) / (v || 1);
    t.vx *= k;
    t.vz *= k;
    t.vy -= 9.81 * dt;
    t.y = Math.max(0, t.y + t.vy * dt);
    if (t.y === 0) {
      if (t.vy < -1.5) golpe(Math.min(0.7, -t.vy / 7));
      t.vy = t.vy < -1.5 ? -t.vy * 0.25 : 0;
      t.w *= 1 - Math.min(1, dt * 2.4);
    }
    f.x += t.vx * dt;
    f.z += t.vz * dt;
    f.yaw += t.w * dt * Math.min(1, v * 0.4);
    const [a, b] = chocar(f.x, f.z, 0.62, this.box);
    if (a || b) {
      const l = Math.hypot(a, b),
        q = (t.vx * a + t.vz * b) / l;
      f.x += a;
      f.z += b;
      if (q < 0) {
        t.vx -= (a / l) * q * 1.3;
        t.vz -= (b / l) * q * 1.3;
      }
    }
    this.raspa = !aire && v > 1;
    this.sinc(dt);
    if (!aire && v < 0.05 && this.cae >= 1) t.sola += dt;
  }
  estacionar(x, z, yaw) {
    this.tirada = null;
    this.cae = 0;
    this.f.poner(x, z, yaw);
    this.montada = 0;
    this.pie = 1;
    this.sinc(0);
  } // quieta sobre la muleta
  setEnv(t) {
    for (const k in this.M) if (this.M[k].isMeshStandardMaterial) this.M[k].envMap = t;
  }
  lights(on) {
    this.on = on;
    const n = U.uNight.value > 0.5;
    this.foco.visible = n;
    this.foco.intensity = on && n && this.montada ? 34 : 0;
    this.M.faro.emissiveIntensity = this.montada || on ? (n ? 9 : 4) : 0.15;
    this.M.drl.emissiveIntensity = this.montada || on ? 4.5 : 0.12;
    this.pm.emissiveIntensity = n ? 0.16 : 0.9;
  }
  update(dt, e) {
    simular(this.f, dt, e);
    const V_ = Math.abs(this.f.u);
    this.gi = e.steer > 0.5 && V_ < 8;
    this.gd = e.steer < -0.5 && V_ < 8;
    this.freno = e.brake > 0;
    this.sinc(dt);
  }
  sinc(dt) {
    const f = this.f,
      g = this.g,
      t = U.uTime.value,
      L_ = fz - rz;
    this.p.set(f.x, 0, f.z);
    g.position.set(f.x, 0, f.z);
    g.rotation.y = f.yaw;
    // la muleta sube al montarla; parada sin piloto queda apoyada a la izquierda, con la dirección volcada
    this.pie += ((this.montada ? 0 : 1) - this.pie) * Math.min(1, dt * 3.5);
    const pie = dt ? this.pie : (this.pie = this.montada ? 0 : 1),
      quieta = this.montada ? f.parada * 0.035 : 0;
    this.incl.position.y = (f.hf * -rz + f.hr * fz) / L_;
    const ca = this.cae || 0;
    this.incl.position.y += (this.tirada?.y || 0) + 0.07 * ca;
    this.incl.rotation.set(
      -(f.hf - f.hr) / L_,
      0,
      -(f.in + (pie * 0.165 + quieta) * (1 - ca)) - (this.lado || 1) * 1.36 * ca * ca,
    );
    const vib = this.montada ? Math.sin(t * 88) * 0.00028 * (1 + f.gas) : 0;
    this.chas.position.y = f.xr + (-rz / L_) * (f.xf - f.xr) + vib;
    this.chas.rotation.x = -(f.xf - f.xr) / L_;
    this.dirA.quaternion.setFromAxisAngle(EJE, f.man * (1 - pie) + pie * 0.42);
    this.hor.position.copy(EJE).multiplyScalar(-f.xf / EJE.y);
    this.rdA.rotation.x = f.giroR * (rr / fr);
    this.baA.rotation.x = -f.xr / 0.465;
    this.rtA.rotation.x = f.giroR;
    this.paA.rotation.x = (1 - pie) * 1.42;
    const ti = (t * 1.45) % 1 < 0.5 ? 1 : 0,
      M = this.M;
    M.giroTI.emissiveIntensity = M.giroDI.emissiveIntensity = this.gd ? ti * 5 : 0;
    M.giroTD.emissiveIntensity = M.giroDD.emissiveIntensity = this.gi ? ti * 5 : 0;
    M.luzT.emissiveIntensity = this.montada ? (this.freno ? 6 : 1.3) : 0.08;
    this.som.position.y = this.incl.position.y + 0.016;
    this.som.material.opacity = 0.72 - 0.25 * Math.abs(f.in);
    const s = Math.abs(Math.sin(f.yaw)),
      c = Math.abs(Math.cos(f.yaw)),
      hx = s * 1.0 + c * 0.36,
      hz = c * 1.0 + s * 0.36;
    Object.assign(this.box, {x0: f.x - hx, x1: f.x + hx, z0: f.z - hz, z1: f.z + hz});
  }
  fwd() {
    return new T.Vector3(Math.sin(this.f.yaw), 0, Math.cos(this.f.yaw));
  }
  tablero(hora, dentro, ya) {
    const t = U.uTime.value;
    if (!ya && ((!dentro && t - this.tp < 1) || t - this.tp < 0.06)) return;
    this.tp = t;
    const f = this.f,
      x = this.px,
      W = 960,
      H = 576,
      F = '"Barlow Condensed","Arial Narrow",sans-serif',
      on = this.montada;
    x.fillStyle = '#07080a';
    x.fillRect(0, 0, W, H);
    // cuentavueltas de aguja a la izquierda; pantalla digital a la derecha
    const cx = 300,
      cy = 300,
      R = 238,
      ang = v => 2.36 + (v / 14) * 4.35;
    x.lineCap = 'butt';
    for (let i = 0; i <= 56; i++) {
      const v = i / 4,
        a = ang(v),
        g = i % 4 === 0,
        l = g ? 40 : 20;
      x.strokeStyle = v >= 12 ? '#ff4a32' : '#e8ebef';
      x.lineWidth = g ? 7 : 3;
      x.beginPath();
      x.moveTo(cx + Math.cos(a) * R, cy + Math.sin(a) * R);
      x.lineTo(cx + Math.cos(a) * (R - l), cy + Math.sin(a) * (R - l));
      x.stroke();
      if (g && i <= 56) {
        x.fillStyle = v >= 12 ? '#ff4a32' : '#f2f4f6';
        x.font = '600 46px ' + F;
        x.textAlign = 'center';
        x.fillText(v, cx + Math.cos(a) * (R - 74), cy + Math.sin(a) * (R - 74) + 16);
      }
    }
    x.strokeStyle = '#ff4a32';
    x.lineWidth = 12;
    x.beginPath();
    x.arc(cx, cy, R + 12, ang(12), ang(14));
    x.stroke();
    x.fillStyle = '#8a94a0';
    x.font = '500 28px ' + F;
    x.fillText('x1000 r/min', cx, cy + 96);
    const a = ang((on ? f.rpm : 0) / 1000);
    x.strokeStyle = '#ff5a1f';
    x.lineWidth = 9;
    x.beginPath();
    x.moveTo(cx - Math.cos(a) * 36, cy - Math.sin(a) * 36);
    x.lineTo(cx + Math.cos(a) * (R - 16), cy + Math.sin(a) * (R - 16));
    x.stroke();
    x.fillStyle = '#1b1e22';
    x.beginPath();
    x.arc(cx, cy, 30, 0, 7);
    x.fill();
    x.fillStyle = '#2c3036';
    x.beginPath();
    x.arc(cx, cy, 14, 0, 7);
    x.fill();
    x.fillStyle = on ? '#c9d6cf' : '#12161a';
    x.beginPath();
    x.roundRect(588, 96, 340, 384, 18);
    x.fill();
    if (on) {
      x.fillStyle = '#0c1210';
      x.textAlign = 'right';
      x.font = '700 190px ' + F;
      x.fillText(Math.round(Math.max(0, f.u) * 3.6), 846, 270);
      x.font = '600 40px ' + F;
      x.fillText('km/h', 908, 270);
      x.textAlign = 'left';
      x.font = '700 120px ' + F;
      x.fillText(f.u < 0.3 && f.gas < 0.02 ? 'N' : f.marcha, 616, 444);
      x.font = '600 34px ' + F;
      x.fillText('MARCHA', 616, 338);
      x.textAlign = 'right';
      x.font = '600 60px ' + F;
      x.fillText(hora, 904, 380);
      x.font = '600 40px ' + F;
      x.fillText('88 °C', 904, 440);
      x.lineWidth = 5;
      x.strokeStyle = '#0c1210';
      x.beginPath();
      x.moveTo(604, 292);
      x.lineTo(912, 292);
      x.stroke();
      for (let i = 0; i < 8; i++) {
        x.fillStyle = i < 6 ? '#0c1210' : '#a9b6af';
        x.fillRect(720 + i * 24, 456, 18, 12);
      }
    }
    const ti = (t * 1.45) % 1 < 0.5;
    for (const [s, q] of [
      [-1, this.gi],
      [1, this.gd],
    ]) {
      x.fillStyle = on && q && ti ? '#35e06a' : '#14191d';
      const X = 758 + s * 110;
      x.beginPath();
      x.moveTo(X + s * 30, 52);
      x.lineTo(X, 28);
      x.lineTo(X, 76);
      x.fill();
    }
    x.fillStyle = on && f.u < 0.3 ? '#35e06a' : '#14191d';
    x.beginPath();
    x.arc(758, 52, 13, 0, 7);
    x.fill();
    x.fillStyle = on ? '#3f8cff' : '#14191d';
    x.beginPath();
    x.arc(700, 528, 11, 0, 7);
    x.fill();
    this.pt.needsUpdate = true;
  }
}
