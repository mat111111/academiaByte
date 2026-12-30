// FAMILIA: la vida después del casamiento. Tu señora y la nena viven en la casa: de día miran la tele en el sillón, de noche duermen.
// Sentarse usa una animación grabada con las piernas corregidas para este sillón; acostarse no tiene animación: la pose se calcula
// hueso por hueso y la manta se "deja caer" encima del cuerpo que quedó.
import * as T from 'three';
import {MAT} from './mats.js';

const V = (x, y, z) => new T.Vector3(x, y, z),
  lim = (x, a, b) => Math.min(b, Math.max(a, x)),
  sua = (a, b, x) => {
    x = lim((x - a) / (b - a), 0, 1);
    return x * x * (3 - 2 * x);
  },
  ARR = V(0, 1, 0);
export const Y0 = 0.215; // piso de la casa

// ---------- gente sentada ----------
// los clips vienen en enteros de 16 bits (ver a/sienta.js): acá vuelven a ser giros de huesos
export async function clipsSentada() {
  const q = (await import('../a/sienta.js')).default,
    s = atob(q.datos),
    b = new Uint8Array(s.length);
  for (let i = 0; i < s.length; i++) b[i] = s.charCodeAt(i);
  const D = new Int16Array(b.buffer),
    C = {};
  for (const n in q.clips)
    C[n] = new T.AnimationClip(
      n,
      -1,
      q.clips[n].map(([h, i, m]) => {
        const v = new Float32Array(m * 4);
        for (let k = 0; k < v.length; k += 4) {
          const x = [0, 1, 2, 3].map(j => D[i * 4 + k + j]),
            l = Math.hypot(...x) || 1;
          x.forEach((e, j) => (v[k + j] = e / l));
        }
        return new T.QuaternionKeyframeTrack(
          'Bip01' + (h ? '_' + h : '') + '.quaternion',
          Array.from({length: m}, (_, k) => k / q.fps),
          v,
        );
      }),
    );
  return C;
}
// a: el cuerpo (Titere), ya con el cuadro de su animación puesto. o: {x, z, y: altura del asiento, yaw, atras, pie, abre, cuelga}
export function sentar(a, o, t = 0) {
  a.w.position.set(o.x, Y0, o.z);
  a.w.rotation.set(0, o.yaw, 0);
  a.empezar();
  a.ejes(o.yaw);
  a.eje(a.B.Pelvis, a.X, -(o.atras ?? 0.16)); // se recuesta en el respaldo
  a.eje(a.B.Spine1, a.X, (o.atras ?? 0.16) * 0.25);
  const p = a.pos('Pelvis');
  a.w.position.add(V(o.x - p.x, o.y + (o.cad ?? 0.1) - p.y, o.z - p.z));
  a.w.updateMatrixWorld(true);
  for (const [L, s] of [
    ['L', 1],
    ['R', -1],
  ]) {
    const m = a.pos(L + '_Thigh'),
      r = a.pos(L + '_Calf'),
      f = a.pos(L + '_Foot'),
      lm = m.distanceTo(r),
      lp = r.distanceTo(f),
      piso = Y0 + a.tobillo;
    let F = V(m.x, piso, m.z)
      .addScaledVector(a.Z, o.pie ?? 0.42)
      .addScaledVector(a.X, s * (o.abre ?? 0.02));
    const K = m
      .clone()
      .addScaledVector(a.Z, lm * 0.985)
      .add(V(0, 0.03, 0)); // la rodilla, apoyada en el borde
    if (o.cuelga || K.y - lp > piso + 0.01) {
      // no llega al piso: las piernas cuelgan y se hamacan
      const h = 0.12 + Math.sin(t * 2.3 + (s > 0 ? 0 : 2.4)) * 0.2 * (0.6 + 0.4 * Math.sin(t * 0.31));
      F = K.clone()
        .addScaledVector(a.Z, Math.sin(h) * lp)
        .add(V(0, -Math.cos(h) * lp * 0.995, 0));
    }
    a.dos(
      L + '_Thigh',
      L + '_Calf',
      L + '_Foot',
      F,
      V(0, 1, 0)
        .addScaledVector(a.Z, 0.75)
        .addScaledVector(a.X, s * 0.12),
    );
    a.apunta(
      a.B[L + '_Foot'],
      a.B[L + '_Toe0'],
      a
        .pos(L + '_Foot')
        .addScaledVector(a.Z, a.largoPie)
        .add(V(0, a.dedo - a.tobillo, 0)),
    );
  }
}

// ---------- gente acostada, de costado ----------
// o: {P: dónde va la cadera (sobre el colchón), u: hacia la cabecera, f: hacia dónde mira, alm: altura a la que queda la cabeza}
export function acostar(a, o) {
  const {u, f} = o,
    X = u.clone().cross(f), // su izquierda: queda para arriba o para abajo
    izqAbajo = X.y < 0,
    s = izqAbajo ? 1 : -1,
    ab = izqAbajo ? 'L' : 'R', // el lado que apoya
    ar = izqAbajo ? 'R' : 'L',
    k = a.alto / 1.52; // proporción respecto de un adulto
  a.reposo();
  a.w.quaternion.setFromRotationMatrix(new T.Matrix4().makeBasis(X, u, f));
  a.w.position.set(0, 0, 0);
  a.w.updateMatrixWorld(true);
  const lleva = () => {
    a.w.position.add(o.P.clone().sub(a.pos('Pelvis')));
    a.w.updateMatrixWorld(true);
  };
  lleva();
  a.lleva = lleva;
  // la espalda se curva apenas, en ovillo; el eje es la vertical del mundo
  const dobla = (h, an) => a.eje(a.B[h], X, an);
  dobla('Spine', 0.1);
  dobla('Spine1', 0.12);
  dobla('Spine2', 0.1);
  dobla('Neck', 0.12);
  // piernas: la de arriba más flexionada y apoyada adelante de la otra
  for (const [L, sube, fl, ro] of [
    [ab, 0, 0.75, 1.15],
    [ar, 1, 1.05, 1.5],
  ]) {
    const m = a.pos(L + '_Thigh'),
      lm = m.distanceTo(a.pos(L + '_Calf')),
      lp = a.pos(L + '_Calf').distanceTo(a.pos(L + '_Foot')),
      d = u.clone().multiplyScalar(-Math.cos(fl)).addScaledVector(f, Math.sin(fl)),
      e = u
        .clone()
        .multiplyScalar(-Math.cos(fl - ro))
        .addScaledVector(f, Math.sin(fl - ro)),
      R = m.clone().addScaledVector(d, lm);
    R.y = o.P.y + (sube ? 0.045 : -0.1) * k;
    const F = R.clone().addScaledVector(e, lp);
    F.y = o.P.y + (sube ? -0.03 : -0.13) * k;
    a.dos(L + '_Thigh', L + '_Calf', L + '_Foot', F, f);
    a.apunta(
      a.B[L + '_Foot'],
      a.B[L + '_Toe0'],
      a
        .pos(L + '_Foot')
        .addScaledVector(e, 0.1)
        .addScaledVector(f, 0.07),
    );
  }
  // la cabeza descansa en la almohada, derecha respecto de la cama y apenas mirando para abajo
  const h = a.pos('Head'),
    n = a.pos('Neck'),
    q = V(h.x, o.alm, h.z);
  a.giro(a.B.Neck, new T.Quaternion().setFromUnitVectors(h.clone().sub(n).normalize(), q.sub(n).normalize()));
  const R = new T.Quaternion()
      .setFromRotationMatrix(new T.Matrix4().makeBasis(X, u, f))
      .multiply(new T.Quaternion().setFromAxisAngle(V(1, 0, 0), 0.14))
      .multiply(new T.Quaternion().setFromAxisAngle(V(0, 0, 1), s * 0.06)),
    H = a.B.Head;
  a.giro(H, R.multiply(a.cab0).multiply(H.getWorldQuaternion(new T.Quaternion()).invert()));
  // brazos: el de abajo doblado con la mano junto a la cara; el de arriba descansa adelante del pecho
  const c = a.pos('Head'),
    p = a.pos('Spine2'),
    brazo = (L, M, polo, dedos, palma) => {
      const g = L === 'L' ? 1 : -1,
        N = palma.clone().normalize(),
        F = dedos.clone().addScaledVector(N, -dedos.dot(N)).normalize();
      a.mano(g, M, F.clone().cross(N).multiplyScalar(g), F, polo.normalize(), 0.3);
    };
  brazo(
    ab,
    c
      .clone()
      .addScaledVector(f, 0.17 * k)
      .addScaledVector(u, -0.02 * k)
      .setY(o.alm - 0.16 * k),
    f.clone().addScaledVector(u, -0.8),
    u.clone().addScaledVector(f, -0.35),
    V(0, 1, 0),
  );
  brazo(
    ar,
    p
      .clone()
      .addScaledVector(f, 0.3 * k)
      .addScaledVector(u, 0.02 * k)
      .setY(o.P.y - 0.085 * k),
    f
      .clone()
      .multiplyScalar(0.5)
      .addScaledVector(u, -0.8)
      .add(V(0, 0.7, 0)),
    f.clone().addScaledVector(u, 0.45),
    V(0, -1, 0),
  );
}

// ---------- la manta ----------
// Se mide la altura del cuerpo en una grilla sobre la cama y se le deja caer una tela encima: queda tirante donde apoya, con pendiente
// limitada donde cuelga, y con arrugas que bajan desde el cuerpo.
// c: {x0, x1, z0, z1: lo que tapa; cab: 'z' o 'x', hacia dónde está la cabecera (siempre lado positivo); y: altura de la manta tendida; hasta}
// c.cae: [lado p menor, lado p mayor] 1 si de ese lado cuelga del borde de la cama, 0 si queda apoyada sobre el colchón
export function manta(a, c, color, sabana) {
  const alo = c.cab === 'x',
    v = V(0, 0, 0),
    // todos los puntos de la piel y la ropa, ya en la pose final: f(ancho, alto, largo)
    cada = f =>
      a.g.traverse(m => {
        if (!m.isSkinnedMesh) return;
        m.skeleton.update();
        for (let i = 0, n = m.geometry.attributes.position.count; i < n; i++) {
          m.getVertexPosition(i, v).applyMatrix4(m.matrixWorld);
          alo ? f(v.z, v.y, v.x) : f(v.x, v.y, v.z);
        }
      });
  a.w.updateMatrixWorld(true);
  // coordenadas de la cama: p a lo ancho, q a lo largo (hacia la cabecera)
  let [p0, p1] = alo ? [c.z0, c.z1] : [c.x0, c.x1];
  const [q0, q1] = alo ? [c.x0, c.x1] : [c.z0, c.z1];
  // el borde suelto llega a donde haga falta para que no quede nada destapado
  if (!(c.cae ?? [1, 1])[0]) cada((p, y, q) => q > q0 && q < q1 - 0.12 && (p0 = Math.min(p0, p - 0.12)));
  const paso = 0.022,
    np = Math.round((p1 - p0) / paso),
    nq = Math.round((q1 - q0) / paso),
    dp = (p1 - p0) / np,
    dq = (q1 - q0) / nq,
    W = np + 1,
    H = new Float32Array(W * (nq + 1)).fill(c.y);
  cada((p, y, q) => {
    const P = (p - p0) / dp,
      Q = (q - q0) / dq;
    if (P < -1 || P > np + 1 || Q < -1 || Q > nq + 1) return;
    for (let j = Math.max(0, Math.round(Q) - 2); j <= Math.min(nq, Math.round(Q) + 2); j++)
      for (let k = Math.max(0, Math.round(P) - 2); k <= Math.min(np, Math.round(P) + 2); k++)
        H[j * W + k] = Math.max(H[j * W + k], y + 0.006);
  });
  const A = H.slice(),
    ondas = (i, j) => Math.sin(i * 0.31 + j * 0.17) * 0.5 + Math.sin(i * 0.13 - j * 0.29 + 2) * 0.5;
  for (let n = 0; n < 26; n++) {
    // la tela no puede bajar más empinada que esto: así hace carpa entre dos apoyos
    const g = 1.05 * paso;
    for (let j = 0; j <= nq; j++)
      for (let i = 0; i <= np; i++) {
        const o = j * W + i;
        let m = A[o];
        if (i) m = Math.max(m, A[o - 1] - g);
        if (i < np) m = Math.max(m, A[o + 1] - g);
        if (j) m = Math.max(m, A[o - W] - g);
        if (j < nq) m = Math.max(m, A[o + W] - g);
        A[o] = m;
      }
  }
  for (let n = 0; n < 5; n++) {
    const C = A.slice();
    for (let j = 0; j <= nq; j++)
      for (let i = 0; i <= np; i++) {
        const o = j * W + i;
        let s = 0,
          w = 0;
        for (let b = -1; b <= 1; b++)
          for (let d = -1; d <= 1; d++) {
            const x = i + d,
              y = j + b;
            if (x < 0 || y < 0 || x > np || y > nq) continue;
            s += C[y * W + x];
            w++;
          }
        A[o] = Math.max(s / w, H[o]);
      }
  }
  const pos = [],
    col = [],
    uv = [],
    idx = [];
  for (let j = 0; j <= nq; j++)
    for (let i = 0; i <= np; i++) {
      const o = j * W + i,
        x = (i / np) * 2 - 1,
        alza = A[o] - c.y,
        cae = (c.cae ?? [1, 1])[x > 0 ? 1 : 0],
        borde = Math.pow(Math.abs(x), 10) * cae,
        ola = cae ? 0 : Math.pow(Math.abs(x), 6) * (Math.sin(j * 0.33) * 0.022 + Math.sin(j * 0.14 + 1) * 0.02),
        pieC = j < 4 ? ((4 - j) / 4) ** 2 * 0.8 : 0,
        doblez = nq - j < 6 ? Math.sin(((nq - j) / 6) * Math.PI) * 0.012 : 0;
      let y =
        A[o] +
        0.017 +
        ondas(i, j) * (0.003 + 0.012 * sua(0.005, 0.06, alza) * (1 - sua(0.1, 0.22, alza))) +
        doblez -
        (borde + pieC) * 0.24;
      const P = p0 + i * dp + x * 0.012 * borde + ola,
        Q = q0 + j * dq + Math.sin(i * 0.5) * 0.008 * (j === nq ? 1 : 0);
      pos.push(alo ? Q : P, y, alo ? P : Q);
      uv.push(i / np, j / nq);
      const b = nq - j < 7;
      col.push(...(b ? sabana : color));
    }
  for (let j = 0; j < nq; j++)
    for (let i = 0; i < np; i++) {
      const o = j * W + i;
      alo ? idx.push(o, o + 1, o + W, o + 1, o + W + 1, o + W) : idx.push(o, o + W, o + 1, o + 1, o + W, o + W + 1);
    }
  const g = new T.BufferGeometry();
  g.setAttribute('position', new T.Float32BufferAttribute(pos, 3));
  g.setAttribute('uv', new T.Float32BufferAttribute(uv, 2));
  g.setAttribute('color', new T.Float32BufferAttribute(col, 3));
  g.setIndex(idx);
  g.computeVertexNormals();
  g.computeBoundingSphere();
  return g;
}

// ---------- la tele ----------
const TV = {x: -13.5, y: 1.175, z: 2.3868, w: 1.19, h: 0.67},
  TW = 480,
  TH = 270,
  PANTALLA = V(TV.x, TV.y, TV.z);
// un muñequito que corre, visto de costado. s: altura en píxeles; f: en qué momento de la zancada está
function corre(x, px, py, s, f, o) {
  const u = s / 10,
    c = Math.sin(f),
    d = Math.cos(f),
    linea = (color, w, L) => {
      x.strokeStyle = color;
      x.lineWidth = u * w;
      x.beginPath();
      L.forEach(([a, b], i) => x[i ? 'lineTo' : 'moveTo'](px + a * u, py - b * u));
      x.stroke();
    };
  x.lineCap = x.lineJoin = 'round';
  for (const g of [-1, 1])
    linea(o.pan, 1.5, [
      [0, 4.6],
      [1.7 * c * g + 0.7, 2.7],
      [2.5 * c * g - 1.5 * Math.max(0, d * g), 0.3 + 1.7 * Math.max(0, d * g)],
    ]);
  linea(o.rem, 1.1, [
    [0.5, 7],
    [0.4 - 1.5 * c, 5.6],
    [1.6 - 1.6 * c, 6],
  ]);
  linea(o.rem, 2.5, [
    [0, 4.9],
    [0.7, 7.1],
  ]);
  x.fillStyle = o.piel;
  x.beginPath();
  x.arc(px + u, py - 9 * u, 1.25 * u, 0, 7);
  x.fill();
  x.fillStyle = o.pelo;
  x.beginPath();
  x.arc(px + 0.85 * u, py - 9.35 * u, 1.3 * u, Math.PI * 0.95, Math.PI * 1.98);
  x.fill();
  if (o.cola)
    linea(o.pelo, 0.9, [
      [-0.2, 9.4],
      [-1.6, 9.3 + 0.7 * d],
      [-2.4, 8.7 + 1.1 * d],
    ]);
  if (o.bigote)
    linea(o.pelo, 0.45, [
      [1.6, 8.6],
      [2.3, 8.5],
    ]);
  linea(o.rem, 1.1, [
    [0.7, 7],
    [0.6 + 1.5 * c, 5.6],
    [2 + 1.7 * c, 6.3],
  ]);
  if (o.puno)
    linea(o.piel, 1.2, [
      [0.8, 7.2],
      [2.4, 8.4],
      [2.2 + 0.5 * d, 10.2],
    ]);
}
const TITULARES = [
  ['ÚLTIMO MOMENTO', 'ABUELO CORRE A UN PIBE POR ESTACIONAR MAL'],
  ['EXCLUSIVO', 'EL CANICHE ROMPIÓ EL SILENCIO: “YO SOLO LADRÉ”'],
  ['ECONOMÍA', 'SUBIÓ LA MEDIALUNA Y HAY TRISTEZA EN EL BARRIO'],
];
const PROGRAMAS = {
  // noticiero: conductora en el estudio y el móvil en vivo con la corrida de la cuadra
  noticias(x, t, tele) {
    const g = x.createLinearGradient(0, 0, 0, TH);
    g.addColorStop(0, '#0c2c52');
    g.addColorStop(1, '#1b6aa5');
    x.fillStyle = g;
    x.fillRect(0, 0, TW, TH);
    x.strokeStyle = 'rgba(255,255,255,.07)';
    x.lineWidth = 2;
    for (let i = 0; i < 9; i++) {
      x.beginPath();
      x.ellipse(90, 105, 120, 12 + i * 14, 0, 0, 7);
      x.stroke();
    }
    // conductora
    const m = Math.sin(t * 1.1) * 3,
      hab = Math.max(0, Math.sin(t * 13) * 0.6 + Math.sin(t * 21) * 0.4);
    x.fillStyle = '#7a1f3d';
    x.beginPath();
    x.moveTo(28, 222);
    x.quadraticCurveTo(36, 150, 82 + m, 146);
    x.quadraticCurveTo(132, 150, 140, 222);
    x.fill();
    x.fillStyle = '#3b2314';
    x.beginPath();
    x.ellipse(84 + m, 104, 36, 46, 0, 0, 7);
    x.fill();
    x.fillStyle = '#e3b08d';
    x.fillRect(75 + m, 126, 18, 26);
    x.beginPath();
    x.ellipse(84 + m, 106, 24, 31, 0, 0, 7);
    x.fill();
    x.fillStyle = '#3b2314';
    x.beginPath();
    x.ellipse(84 + m, 82, 27, 15, 0, Math.PI, 0);
    x.fill();
    x.fillStyle = '#22150e';
    const pe = t % 3.7 < 0.13 ? 0.6 : 3;
    for (const e of [-9, 9]) {
      x.beginPath();
      x.ellipse(84 + m + e, 102, 3, pe, 0, 0, 7);
      x.fill();
    }
    x.fillStyle = '#a3283a';
    x.beginPath();
    x.ellipse(84 + m, 121, 8, 1.6 + 4 * hab, 0, 0, 7);
    x.fill();
    // móvil en vivo
    x.save();
    x.beginPath();
    x.rect(168, 18, 298, 176);
    x.clip();
    x.fillStyle = '#9fd0ee';
    x.fillRect(168, 18, 298, 176);
    const av = (t * 90) % 120;
    for (let i = -1; i < 5; i++) {
      const X = 168 + i * 120 - av,
        C = ['#e8dcc8', '#d9b48c', '#f2f0ea', '#c7d3c0'][(((i + Math.floor((t * 90) / 120)) % 4) + 4) % 4];
      x.fillStyle = C;
      x.fillRect(X, 70, 104, 74);
      x.fillStyle = '#a4502f';
      x.beginPath();
      x.moveTo(X - 6, 72);
      x.lineTo(X + 52, 40);
      x.lineTo(X + 110, 72);
      x.fill();
      x.fillStyle = '#4b3a2e';
      x.fillRect(X + 18, 100, 20, 44);
      x.fillStyle = '#6b93ad';
      x.fillRect(X + 56, 96, 30, 24);
    }
    x.fillStyle = '#b9b2a4';
    x.fillRect(168, 142, 298, 14);
    x.fillStyle = '#4c4e52';
    x.fillRect(168, 156, 298, 40);
    if (tele.fuego) {
      // el auto del que tiró demasiados cortes
      x.fillStyle = '#26282c';
      x.beginPath();
      x.roundRect(236, 134, 130, 32, 9);
      x.fill();
      x.beginPath();
      x.roundRect(266, 114, 66, 26, 9);
      x.fill();
      for (let i = 0; i < 26; i++) {
        const a = Math.random();
        x.fillStyle = `rgba(255,${(90 + 140 * (1 - a)) | 0},30,.75)`;
        x.beginPath();
        x.arc(326 + (Math.random() - 0.5) * 44, 138 - a * 74, 13 * (1 - a) + 3, 0, 7);
        x.fill();
      }
      x.fillStyle = '#111';
      for (const e of [262, 340]) {
        x.beginPath();
        x.arc(e, 168, 12, 0, 7);
        x.fill();
      }
    } else {
      const z = t * 13;
      corre(x, 412 + Math.sin(t * 1.3) * 10, 184, 56, z * 1.15, {
        pan: '#8fb0d8',
        rem: '#d32bb0',
        piel: '#f0c3a2',
        pelo: '#dcb566',
        cola: 1,
      });
      corre(x, 346 + Math.sin(t * 1.7) * 9, 186, 84, z, {
        pan: '#2c3a58',
        rem: '#b8372b',
        piel: '#e0a98a',
        pelo: '#3a2415',
      });
      corre(x, 226 + Math.sin(t * 0.9) * 22, 186, 78, z * 0.9, {
        pan: '#6b6558',
        rem: '#dfe3e6',
        piel: '#dba98c',
        pelo: '#c9c9c9',
        bigote: 1,
        puno: 1,
      });
    }
    x.restore();
    x.strokeStyle = '#fff';
    x.lineWidth = 3;
    x.strokeRect(168, 18, 298, 176);
    x.fillStyle = '#d8152a';
    x.fillRect(176, 26, 84, 20);
    x.fillStyle = '#fff';
    x.font = '700 14px Barlow,sans-serif';
    x.textAlign = 'left';
    x.fillText('● EN VIVO', 183, 41);
    const T_ = tele.fuego
      ? ['INCREÍBLE', 'TIRÓ TANTOS CORTES QUE PRENDIÓ FUEGO EL AUTO']
      : TITULARES[Math.floor(t / 11) % TITULARES.length];
    x.fillStyle = '#c3122a';
    x.fillRect(0, 202, TW, 46);
    x.fillStyle = '#fff';
    x.fillRect(0, 202, 6, 46);
    x.font = '700 13px Barlow,sans-serif';
    x.fillText(T_[0], 16, 217);
    x.font = '700 21px "Barlow Condensed",Barlow,sans-serif';
    x.fillText(T_[1], 16, 239, TW - 28);
    x.fillStyle = '#0a0f18';
    x.fillRect(0, 248, TW, 22);
    x.fillStyle = '#e9edf2';
    x.font = '600 14px Barlow,sans-serif';
    const c =
      'La hermana: “corrimos re rápido”   •   Secuestran una pelota   •   El tiempo: calor, y después más calor   •   Vecinos piden que se deje dormir la siesta   •   ';
    const an = x.measureText(c).width;
    for (let i = 0; i < 3; i++) x.fillText(c, -((t * 62) % an) + i * an, 264);
  },
  // partido visto desde la platea
  futbol(x, t) {
    x.fillStyle = '#1c2733';
    x.fillRect(0, 0, TW, 62);
    for (let i = 0; i < 260; i++) {
      x.fillStyle = ['#c94b3b', '#e8e4da', '#3a6fb0', '#d8b04a', '#7c868f'][(i * 7) % 5];
      const a = (i * 37.7) % TW,
        b = 8 + ((i * 13.3) % 46);
      x.fillRect(a, b + Math.sin(t * 5 + i) * 1.6, 3.4, 4.6);
    }
    x.fillStyle = '#e9e9e9';
    x.fillRect(0, 56, TW, 8);
    const X = (u, v) => TW / 2 + (u - 0.5) * (420 + 330 * v),
      Y = v => 70 + 196 * v ** 1.25;
    for (let i = 0; i < 10; i++) {
      x.fillStyle = i % 2 ? '#3f8a3a' : '#4b9a43';
      x.beginPath();
      x.moveTo(X(i / 10, 0), 64);
      x.lineTo(X((i + 1) / 10, 0), 64);
      x.lineTo(X((i + 1) / 10, 1), TH);
      x.lineTo(X(i / 10, 1), TH);
      x.fill();
    }
    x.strokeStyle = 'rgba(255,255,255,.85)';
    x.lineWidth = 2;
    const raya = L => {
      x.beginPath();
      L.forEach(([u, v], i) => x[i ? 'lineTo' : 'moveTo'](X(u, v), Y(v)));
      x.stroke();
    };
    raya([
      [0.5, 0],
      [0.5, 1],
    ]);
    raya([
      [0.02, 0.03],
      [0.98, 0.03],
    ]);
    for (const s of [0, 1])
      raya([
        [s ? 0.98 : 0.02, 0.24],
        [s ? 0.84 : 0.16, 0.24],
        [s ? 0.84 : 0.16, 0.74],
        [s ? 0.98 : 0.02, 0.74],
      ]);
    x.beginPath();
    x.ellipse(X(0.5, 0.45), Y(0.45), 52, 25, 0, 0, 7);
    x.stroke();
    const w = t * 0.42,
      bu = 0.5 + 0.36 * Math.sin(w) + 0.06 * Math.sin(w * 3.1),
      bv = 0.45 + 0.28 * Math.sin(w * 1.7 + 1),
      J = [];
    for (let i = 0; i < 14; i++) {
      const e = i % 2,
        hu = 0.12 + ((i * 0.37) % 0.78),
        hv = 0.1 + ((i * 0.29) % 0.8),
        k = i === Math.floor(t / 1.6) % 14 ? 0.92 : 0.38;
      J.push([
        hu + (bu - hu) * k + 0.02 * Math.sin(t + i),
        hv + (bv - hv) * k * 0.8 + 0.03 * Math.cos(t * 0.8 + i),
        e,
        i,
      ]);
    }
    J.sort((a, b) => a[1] - b[1]);
    for (const [u, v, e, i] of J)
      corre(x, X(u, v), Y(v) + 6, 24 + 26 * v, t * 11 + i, {
        pan: e ? '#1d2c55' : '#f4f4f4',
        rem: e ? '#e8c23a' : '#c33a5a',
        piel: ['#e6b596', '#9a6a48', '#c98f6c'][i % 3],
        pelo: ['#2a1a10', '#d8b060', '#4a2c18'][(i * 2) % 3],
      });
    x.fillStyle = '#fff';
    x.beginPath();
    x.arc(X(bu, bv) + 9, Y(bv) + 3 - Math.abs(Math.sin(t * 2.4)) * 20, 3 + 2 * bv, 0, 7);
    x.fill();
    x.fillStyle = 'rgba(10,14,20,.85)';
    x.fillRect(14, 12, 206, 26);
    x.fillStyle = '#fff';
    x.font = '700 17px Barlow,sans-serif';
    x.textAlign = 'left';
    const mi = 87 + Math.floor(t / 60),
      gol = t % 34 > 29.5;
    x.fillText(
      `LOC ${2 + Math.floor((t + 4.5) / 34)} - 1 VIS   ${mi}:${String(Math.floor(t % 60)).padStart(2, '0')}`,
      24,
      31,
    );
    if (gol) {
      x.textAlign = 'center';
      x.font = '700 78px "Barlow Condensed",Barlow,sans-serif';
      x.lineWidth = 10;
      x.strokeStyle = '#12161c';
      x.strokeText('¡GOOOL!', TW / 2, 170);
      x.fillStyle = Math.floor(t * 6) % 2 ? '#ffd23f' : '#fff';
      x.fillText('¡GOOOL!', TW / 2, 170);
      x.textAlign = 'left';
    }
  },
  // dibujitos: una medialuna y un mate que bailan
  dibujos(x, t) {
    x.fillStyle = '#ffd9a8';
    x.fillRect(0, 0, TW, TH);
    x.save();
    x.translate(TW / 2, 150);
    x.rotate(t * 0.25);
    for (let i = 0; i < 12; i++) {
      x.fillStyle = i % 2 ? '#ffc27a' : '#ffe6c4';
      x.beginPath();
      x.moveTo(0, 0);
      x.arc(0, 0, 420, (i * Math.PI) / 6, ((i + 1) * Math.PI) / 6);
      x.fill();
    }
    x.restore();
    x.fillStyle = '#7fbf6a';
    x.beginPath();
    x.ellipse(TW / 2, 300, 360, 80, 0, 0, 7);
    x.fill();
    const ojos = (a, b, s) => {
        for (const e of [-1, 1]) {
          x.fillStyle = '#fff';
          x.beginPath();
          x.ellipse(a + e * 11 * s, b, 9 * s, 12 * s, 0, 0, 7);
          x.fill();
          x.fillStyle = '#20140c';
          x.beginPath();
          x.arc(a + e * 11 * s + Math.sin(t * 1.5) * 3, b + 2, 4.6 * s, 0, 7);
          x.fill();
        }
        x.strokeStyle = '#20140c';
        x.lineWidth = 3.5;
        x.beginPath();
        x.arc(a, b + 14 * s, 11 * s, 0.2, Math.PI - 0.2);
        x.stroke();
      },
      patas = (a, b, c, f) => {
        x.strokeStyle = c;
        x.lineWidth = 8;
        x.lineCap = 'round';
        for (const e of [-1, 1]) {
          x.beginPath();
          x.moveTo(a + e * 16, b);
          x.quadraticCurveTo(
            a + e * 26,
            b + 22,
            a + e * 18 + Math.sin(f + e) * 12,
            b + 44 - Math.max(0, Math.sin(f + e * 1.57)) * 16,
          );
          x.stroke();
          x.beginPath();
          x.moveTo(a + e * 44, b - 46);
          x.quadraticCurveTo(a + e * 74, b - 46, a + e * 76, b - 74 - Math.sin(f * 1 + e) * 20);
          x.stroke();
        }
      },
      f = t * 6.4,
      s1 = Math.abs(Math.sin(f / 2)) * 16,
      s2 = Math.abs(Math.cos(f / 2)) * 16;
    // medialuna
    patas(146, 208 - s1, '#8a5524', f);
    x.save();
    x.translate(146, 168 - s1);
    x.rotate(Math.sin(f / 2) * 0.12);
    x.fillStyle = '#d98f3c';
    x.beginPath();
    x.arc(0, 8, 62, Math.PI * 0.93, Math.PI * 2.07);
    x.quadraticCurveTo(38, 22, 0, 22);
    x.quadraticCurveTo(-38, 22, -61, 22);
    x.fill();
    x.strokeStyle = '#a9641f';
    x.lineWidth = 4;
    for (const a of [-0.75, -0.3, 0.3, 0.75]) {
      x.beginPath();
      x.moveTo(Math.sin(a) * 60, 8 - Math.cos(a) * 60);
      x.lineTo(Math.sin(a) * 34, 14 - Math.cos(a) * 26);
      x.stroke();
    }
    ojos(0, -12, 1);
    x.restore();
    // mate con bombilla
    patas(334, 214 - s2, '#5a3a20', f + 2);
    x.save();
    x.translate(334, 172 - s2);
    x.rotate(-Math.sin(f / 2) * 0.12);
    x.strokeStyle = '#c9ccd0';
    x.lineWidth = 7;
    x.beginPath();
    x.moveTo(12, -46);
    x.lineTo(30, -98);
    x.lineTo(48, -100);
    x.stroke();
    x.fillStyle = '#5f8f3f';
    x.beginPath();
    x.ellipse(0, -46, 34, 11, 0, 0, 7);
    x.fill();
    x.fillStyle = '#7b4b28';
    x.beginPath();
    x.moveTo(-36, -46);
    x.quadraticCurveTo(-66, 46, 0, 48);
    x.quadraticCurveTo(66, 46, 36, -46);
    x.quadraticCurveTo(0, -30, -36, -46);
    x.fill();
    x.strokeStyle = '#c9ccd0';
    x.lineWidth = 6;
    x.beginPath();
    x.ellipse(0, -46, 36, 12, 0, 0, Math.PI);
    x.stroke();
    ojos(0, -6, 1.05);
    x.restore();
    x.fillStyle = '#c8452f';
    x.font = '700 30px "Barlow Condensed",Barlow,sans-serif';
    x.textAlign = 'center';
    x.fillText('MEDIALUNA Y MATE', TW / 2, 38 + Math.sin(f / 2) * 2);
    x.textAlign = 'left';
    x.fillStyle = '#7a3fa0';
    for (let i = 0; i < 5; i++) {
      const u = (t * 0.25 + i * 0.2) % 1;
      x.globalAlpha = 1 - u;
      x.fillText(i % 2 ? '♪' : '♫', 216 + Math.sin(i * 9 + t) * 40, 190 - u * 130);
    }
    x.globalAlpha = 1;
  },
};
const CANALES = ['noticias', 'futbol', 'dibujos'];
class Tele {
  constructor(padre) {
    const c = document.createElement('canvas');
    c.width = TW;
    c.height = TH;
    this.x = c.getContext('2d');
    this.tx = new T.CanvasTexture(c);
    this.tx.colorSpace = T.SRGBColorSpace;
    this.tx.anisotropy = 4;
    this.m = new T.Mesh(
      new T.PlaneGeometry(TV.w, TV.h),
      new T.MeshStandardMaterial({
        color: 0x000000,
        roughness: 0.22,
        emissive: 0xffffff,
        emissiveMap: this.tx,
        emissiveIntensity: 0,
      }),
    );
    this.m.position.copy(PANTALLA);
    this.m.userData.pantalla = 1;
    padre.add(this.m);
    this.on = false;
    this.canal = 0;
    this.t = this.prox = this.zap = 0;
  }
  prender(on) {
    this.on = on;
    this.m.material.emissiveIntensity = on ? 0.3 : 0;
    this.prox = 0;
  }
  cambiar() {
    if (!this.on) return this.prender(true);
    this.canal = (this.canal + 1) % CANALES.length;
    this.zap = 0.28;
  }
  // se redibuja doce veces por segundo, y solo si hay alguien cerca para verla
  update(dt, ve) {
    this.t += dt;
    this.prox -= dt;
    if (!this.on || !ve || this.prox > 0) return;
    this.prox = 0.083;
    const x = this.x;
    x.setTransform(1, 0, 0, 1, 0, 0);
    if (this.zap > 0) {
      this.zap -= 0.083;
      x.fillStyle = '#50545a';
      x.fillRect(0, 0, TW, TH);
      for (let i = 0; i < 900; i++) {
        x.fillStyle = Math.random() < 0.5 ? '#c9cdd2' : '#15171a';
        x.fillRect(Math.random() * TW, Math.random() * TH, 7, 3);
      }
    } else PROGRAMAS[CANALES[this.canal]](x, this.t, this);
    this.tx.needsUpdate = true;
  }
}

// ---------- la familia ----------
const SILLON = {
    ella: {x: -13.88, z: 5.86, y: 0.735, yaw: Math.PI, cad: 0.1, pie: 0.5, abre: -0.012},
    nena: {x: -13.3, z: 5.82, y: 0.735, yaw: Math.PI, cad: 0.08, cuelga: 1},
    vos: {x: -12.7, z: 5.74, y: 1.3, yaw: Math.PI + 0.24, pit: -0.05, f: 44, sale: [-12.5, 4.95, Math.PI]},
  },
  CAMA = {
    // en la grande duerme del lado del ropero, mirando para el tuyo; en la chica, mirando para la pieza
    ella: {P: V(-19.81, 0.86, 8.07), u: V(0, 0, 1), f: V(-1, 0, 0), alm: 0.9},
    nena: {P: V(-13.4, 0.8, 8.5), u: V(1, 0, 0), f: V(0, 0, -1), alm: 0.87},
    vos: {x: -20.5, z: 8.62, y: 0.7, yaw: Math.PI / 2, pit: 0, up: V(0, 0.4, 0.92), sale: [-21.24, 7.7, 2.4]},
  },
  SALUDA = [
    '¡Hola, mi amor! Vení, sentate.',
    '¡Llegaste! Sacate las zapatillas, que recién pasé el trapo.',
    '¡Vení, vení, que está buenísimo!',
  ],
  COMENTA = [
    [
      ['ella', '¿Ese no es el viejo de la casa blanca?'],
      ['nena', '¡Ese es Benja! ¡Salió en la tele!'],
      ['ella', 'Qué vergüenza, por favor.'],
    ],
    [
      ['ella', '¿Otra vez fútbol?'],
      ['nena', '¡Pateá! ¡Patealaaa!'],
      ['ella', 'Eso era penal, eh.'],
    ],
    [
      ['nena', '¡Dejá ahí, pa! ¡Dejá ahí!'],
      ['ella', 'Hace tres horas que está con la medialuna esa.'],
      ['nena', '¡Medialuna y maaaate!'],
    ],
  ],
  azar = L => L[(Math.random() * L.length) | 0];

export class Familia {
  // al: lo que necesita del juego (pie, say, snd, fijar, cartel, amanecer, guardar)
  constructor(scene, casa, clips, nena, al) {
    Object.assign(this, {scene, casa, clips, nena, al});
    this.tele = new Tele(casa.grupo);
    this.h = 'dia';
    this.t = 0;
    this.modo = 'nada';
    this.mira = 0;
    this.vio = 0;
    this.charla = 12;
    this.mantas = [];
    nena.nombre = 'Sofi';
    // las zetas del ronquido
    const c = document.createElement('canvas');
    c.width = c.height = 64;
    const x = c.getContext('2d');
    x.font = '700 52px Barlow,sans-serif';
    x.textAlign = 'center';
    x.lineWidth = 7;
    x.strokeStyle = 'rgba(20,24,32,.8)';
    x.strokeText('Z', 32, 50);
    x.fillStyle = '#fff';
    x.fillText('Z', 32, 50);
    const tz = new T.CanvasTexture(c);
    this.zetas = [0, 1, 2].map(() => {
      const m = new T.Mesh(
        new T.PlaneGeometry(1, 1),
        new T.MeshBasicMaterial({map: tz, transparent: true, depthWrite: false, fog: false}),
      );
      m.visible = false;
      m.renderOrder = 8;
      casa.grupo.add(m);
      return m;
    });
  }
  get hay() {
    return !!this.ella;
  }
  // se muda a la casa. Se acomoda sola según la hora
  casar(ella) {
    if (this.ella) this.separar();
    this.ella = ella;
    ella.nombre = 'Tu señora';
    ella.lugar = 'ella';
    this.nena.lugar = 'nena';
    for (const q of [ella, this.nena]) {
      q.enCasa = this;
      q.dentro = false;
      q.mira = null;
      q.sp = 0;
      q.c.x = q.c.z = 1e4; // no estorba: el sillón ya tiene su caja
    }
    if (ella.phone) ella.phone.visible = false;
    this.vio = 0;
    this.acomodar();
    this.al.guardar(ella);
  }
  // soltero otra vez: ella vuelve a la vereda
  separar() {
    const {ella, nena} = this;
    if (!ella) return;
    this.sacarMantas();
    for (const q of [ella, nena]) {
      this.pararse(q);
      q.enCasa = null;
      q.w.visible = true;
      q.walk.play();
      q.idle.play();
      q.trote?.play();
    }
    this.anteojos(ella, true);
    if (ella.phone) ella.phone.visible = true;
    if (ella.still !== undefined) Object.assign(ella, {x: ella.x0, z: ella.zi, yaw: ella.still});
    nena.guardar();
    this.ella = null;
    this.modo = 'nada';
    this.tele.prender(false);
    this.casa.colcha.visible = true;
    this.al.guardar(null);
  }
  pararse(q) {
    q.act.limpiar();
    q.mix.stopAllAction();
    q.act.reposo();
    q.w.rotation.set(0, q.yaw, 0);
    Object.assign(q.cara, {parpado: 0, boca: 0, sonrisa: 0});
  }
  anteojos(q, on) {
    if (q.anteojos) q.anteojos.visible = on;
  }
  sacarMantas() {
    for (const m of this.mantas) {
      this.casa.grupo.remove(m);
      m.geometry.dispose();
    }
    this.mantas = [];
    for (const z of this.zetas) z.visible = false;
  }
  hora(h) {
    this.h = h;
    if (this.ella) this.acomodar();
  }
  acomodar() {
    const duerme = this.h === 'noche',
      {ella, nena, casa} = this;
    this.modo = duerme ? 'duerme' : 'tele';
    this.sacarMantas();
    // en casa se saca los anteojos: adentro reflejarían el cielo de la calle
    this.anteojos(ella, false);
    for (const q of [ella, nena]) {
      this.pararse(q);
      if (duerme) {
        acostar(q.act, CAMA[q.lugar]);
        q.act.empezar();
        q.cara.parpado = 1;
      } else {
        q.sienta = q.mix.clipAction(this.clips[q === ella ? 'sofa' : 'nena']);
        q.sienta.setLoop(T.LoopPingPong);
        q.sienta.reset().play();
        q.sienta.time = 3;
        q.vista = PANTALLA.clone();
      }
    }
    this.tele.prender(!duerme);
    casa.colcha.visible = !duerme;
    if (!duerme) return;
    const mt = (this.tela ??= Object.assign(MAT.tela.clone(), {
        side: T.DoubleSide,
        onBeforeCompile: MAT.tela.onBeforeCompile,
        customProgramCacheKey: () => 'tela2',
      })),
      C = casa.color,
      BL = C('#eceae4');
    for (const [q, c, col] of [
      // la grande: se la llevó toda para su lado
      [ella, {cab: 'z', x0: -20.22, x1: -19.42, z0: 7.05, z1: 8.5, y: 0.7, cae: [0, 1]}, '#8c6a5a'],
      [nena, {cab: 'x', x0: -14.73, x1: -13.2, z0: 8.04, z1: 9.03, y: 0.69, cae: [1, 0]}, '#3f5a78'],
    ]) {
      const m = new T.Mesh(manta(q.act, c, C(col), BL), mt);
      m.receiveShadow = true;
      casa.grupo.add(m);
      this.mantas.push(m);
    }
  }
  di(q, txt) {
    q.cara.habla = 0.4 + txt.length * 0.055;
    this.al.say(`${q.nombre}: ${txt}`, 1500 + txt.length * 45);
    this.al.snd.voz(txt, 0.95, q === this.nena ? 1.75 : 1.15, true);
  }
  // lo llama cada una en su update()
  posar(q, dt) {
    q.w.visible = !!this.ve;
    if (!this.ve) return;
    const a = q.act,
      c = q.cara;
    a.limpiar();
    if (this.modo === 'tele') {
      q.mix.update(dt);
      sentar(a, SILLON[q.lugar], this.t + (q === this.nena ? 3 : 0));
      const te = this.mira > 0 && this.ojos;
      q.vista.lerp(te ? this.ojos : PANTALLA, 1 - Math.exp(-dt * (te ? 5 : 3)));
      a.mirarA(q.vista, 1);
      const gana = te ? 0.75 : this.tele.canal === 2 || q === this.nena ? 0.4 : 0.12;
      c.sonrisa += (gana - c.sonrisa) * Math.min(1, dt * 3);
    } else {
      // respira: el pecho sube y baja, y la que ronca abre la boca
      a.empezar();
      const o = CAMA[q.lugar],
        r = Math.sin((this.t * 2 * Math.PI) / 4.2);
      a.eje(a.B.Spine2, o.u.clone().cross(o.f), 0.014 * r);
      c.parpado = 1;
      c.boca = q === this.ella ? 0.32 + 0.3 * Math.max(0, r) : 0.05;
    }
    c.update(dt);
  }
  update(dt, cam, enPie) {
    this.t += dt;
    const p = cam.position,
      amb = enPie ? this.casa.ambiente(p) : null;
    this.ve = this.hay && Math.hypot(p.x + 14.5, p.z - 5.5) < 17;
    this.tele.update(dt, Math.hypot(p.x - TV.x, p.z - TV.z) < 14);
    this.vol = this.tele.on && /living|cocina|garaje/.test(amb) ? (this.tele.canal === 1 ? 0.03 : 0.006) : 0;
    if (this.sue) this.soniar(dt);
    if (!this.hay) return;
    if (this.modo === 'tele') {
      this.mira = Math.max(0, this.mira - dt);
      this.ojos = p.clone();
      const al = amb === 'living';
      if (al && !this.vio) {
        this.mira = 3.6;
        this.di(this.ella, azar(SALUDA));
        setTimeout(() => this.modo === 'tele' && this.di(this.nena, '¡Hola, pa!'), 2600);
        this.charla = 13;
      }
      this.vio = al ? 1 : Math.hypot(p.x + 13, p.z - 5) > 9 ? 0 : this.vio;
      if (al) this.charla -= dt;
      if (this.charla < 0) {
        this.charla = 11 + Math.random() * 9;
        const L = COMENTA[this.tele.canal],
          [q, txt] = L[(this.n = ((this.n ?? -1) + 1) % L.length)];
        if (Math.random() < 0.4) this.mira = 2.2;
        this.di(this[q], txt);
      }
      return;
    }
    // de noche: el ronquido y sus zetas
    const u = (this.t / 4.2) % 1,
      H = this.ella.act.pos('Head'),
      cerca = 1 / (1 + 0.6 * p.distanceToSquared(H));
    if (this.ve && !this.sue && u < (this.ua ?? 1))
      this.al.snd.ronquido(amb === 'matri' ? Math.min(1, cerca * 2.2) : amb ? 0.09 : 0);
    this.ua = u;
    if (amb === 'matri' && !this.vio && !this.sue) this.al.say('Shhh… está durmiendo. Bueno, roncando.', 2800);
    if (amb === 'pieza' && !this.vio) this.al.say('Shhh… Sofi está durmiendo.', 2400);
    this.vio = amb === 'matri' || amb === 'pieza' ? 1 : amb ? 0 : this.vio;
    this.zetas.forEach((z, i) => {
      const k = (u + 1 - i * 0.16) % 1;
      z.visible = this.ve;
      z.position.set(H.x - 0.12 - 0.1 * Math.sin(k * 5 + i), H.y + 0.16 + k * 0.55, H.z + 0.02 * i);
      z.quaternion.copy(cam.quaternion);
      z.scale.setScalar(0.05 + 0.075 * k);
      z.material.opacity = sua(0, 0.12, k) * (1 - sua(0.55, 0.95, k));
    });
  }
  // lo que se puede hacer con E adentro de casa
  accion(p) {
    if (!this.hay || this.sue) return null;
    const amb = this.casa.ambiente(p);
    if (this.modo === 'tele' && amb === 'living' && Math.hypot(p.x + 13.3, p.z - 5.1) < 1.55)
      return {
        t: 'Sentarte con ellas',
        f: () => {
          this.al.fijar(SILLON.vos);
          this.mira = 2;
          this.al.say('E para pararte. C cambia de canal.', 3600);
        },
      };
    if (this.modo === 'duerme' && amb === 'matri')
      return {
        t: 'Acostarte a dormir',
        f: () => {
          this.sue = {t: 0};
          this.al.fijar(CAMA.vos);
        },
      };
    return null;
  }
  // acostado al lado: la mirás dormir un momento, se hace negro y amanece
  soniar(dt) {
    const s = this.sue,
      a = s.t,
      pasa = q => a < q && s.t >= q,
      {al} = this;
    s.t += dt;
    if (pasa(0.7)) al.say('Ronca como una camioneta… y se quedó con toda la frazada.', 3400);
    for (const q of [0.4, 4.1]) if (pasa(q)) al.snd.ronquido(0.9);
    if (pasa(5)) al.cartel(['😴', 'Zzz…']);
    if (pasa(6.2)) al.amanecer();
    if (pasa(8.4)) {
      al.cartel(null);
      al.fijar(null, CAMA.vos.sale);
      this.sue = null;
      this.vio = 0;
      al.say('Buen día. Ya están las dos en el sillón.', 3400);
    }
  }
}
