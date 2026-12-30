// LA CASA POR DENTRO: diseño propio, con medidas creíbles para el lote.
// Coordenadas del lote: u = metros desde la medianera izquierda mirando la casa, d = profundidad desde la vereda.
import * as T from 'three';
import {MAT, patch} from './mats.js';
import {U} from './render.js';
import {V, loft, tube, cyl, box, lathe, mv, malla, almohadon, costura, Lote} from './formas.js';

const Xd = d => -7.5 - d,
  Zu = u => 9.3 - u,
  Y0 = 0.215,
  YT = 2.72;
export const AMB = {
  // ambientes: x0,x1,z0,z1
  living: [Xd(14.1), Xd(3.9), Zu(7.05), Zu(2.85)],
  pieza: [Xd(8.7), Xd(5.1), Zu(2.7), Zu(0.25)],
  banio: [Xd(10.95), Xd(8.85), Zu(2.7), Zu(0.25)],
  matri: [Xd(14.1), Xd(11.1), Zu(2.7), Zu(0.25)],
  garaje: [Xd(11.2), Xd(5.65), Zu(9.5), Zu(7.2)],
  cocina: [Xd(14.1), Xd(11.35), Zu(9.5), Zu(7.2)],
};
export const PATIO = [Xd(22.1), Xd(14.35), -0.25, 9.1];

export function construirInterior(scene, K) {
  const {B, C, hx, col, frame, wall} = K,
    key = 'casa_int',
    I4 = new T.Matrix4(),
    caja = (x0, x1, z0, z1) => {
      const o = {x0: Math.min(x0, x1), x1: Math.max(x0, x1), z0: Math.min(z0, z1), z1: Math.max(z0, z1)};
      col.b.push(o);
      return o;
    };
  const MARFIL = [1.12, 1.09, 1.02],
    GRISC = [0.98, 1.0, 1.02],
    VERDEA = [0.8, 0.88, 0.82],
    BLANCO = C('#eceae4');
  // cara interior de una pared, de A a B (A a la izquierda de quien la mira); "ops" son huecos [desde, y, ancho, alto]
  const cara = (ax, az, bx, bz, ops = [], c = MARFIL, mat = 'muro', y0 = Y0, y1 = YT, th = 0.005) => {
    const L = Math.hypot(bx - ax, bz - az),
      X = new T.Vector3((bx - ax) / L, 0, (bz - az) / L),
      Z = X.clone().cross(new T.Vector3(0, 1, 0));
    B.at(new T.Matrix4().makeBasis(X, new T.Vector3(0, 1, 0), Z).setPosition(ax, 0, az), key);
    wall(
      mat,
      0,
      L,
      y0,
      y1,
      0,
      ops.map(o => ({u: o[0], y: o[1], w: o[2], h: o[3]})),
      c,
      th,
    );
    if (mat === 'muro') {
      let u = 0;
      const h = [...ops].filter(o => o[1] < 0.5).sort((a, b) => a[0] - b[0]);
      const zo = (a, b) => b - a > 0.02 && B.box('mueble', a, b, y0, y0 + 0.075, -0.012, 0, [0.52, 0.5, 0.46], 'ft');
      for (const o of h) {
        zo(u, o[0]);
        u = o[0] + o[2];
      }
      zo(u, L);
      if (y1 === YT) B.box('mueble', 0, L, YT - 0.04, YT, -0.03, 0, [0.74, 0.73, 0.7], 'fu');
    }
  }; // zócalo abajo, moldura de yeso arriba
  // las cuatro paredes de un ambiente. Huecos por lado, en metros desde la esquina izquierda vista desde adentro
  const cuarto = (n, piso, cp, h = {}, c = MARFIL, mat = 'muro') => {
    const [x0, x1, z0, z1] = AMB[n];
    B.at(I4, key);
    B.quad(piso, [x0, Y0, z1], [x1, Y0, z1], [x1, Y0, z0], [x0, Y0, z0], cp);
    B.quad('techo', [x0, YT, z0], [x1, YT, z0], [x1, YT, z1], [x0, YT, z1], [0.72, 0.71, 0.68]);
    cara(x1, z0, x1, z1, h.frente, c, mat);
    cara(x0, z1, x0, z0, h.fondo, c, mat);
    cara(x1, z1, x0, z1, h.izq, c, mat);
    cara(x0, z0, x1, z0, h.der, c, mat);
  };
  // frente = pared de la calle (mirando a la calle: izquierda es z menor) · fondo = pared del patio · izq = medianera z mayor · der = z menor
  const vF = Zu(5.85),
    PH = 2.05,
    yP = Y0 - 0.004;
  const P = {
    gl: [Xd(9.45), Xd(8.6)],
    ld: [Xd(8.2), Xd(7.4)],
    lb: [Xd(10.1), Xd(9.4)],
    l2: [Xd(13.0), Xd(12.2)],
    arco: [Xd(13.85), Xd(11.6)],
    fondo: [Zu(6.85), Zu(6.0)],
  };
  const L = AMB.living,
    D = AMB.pieza,
    BN = AMB.banio,
    M2 = AMB.matri,
    G = AMB.garaje,
    CO = AMB.cocina;
  cuarto('living', 'parq', [1, 1, 1], {
    frente: [[vF - L[2], 0.98, 1.5, 1.25]],
    fondo: [
      [L[3] - Zu(3.3), 1.0, 2.0, 1.15],
      [L[3] - P.fondo[1], yP, 0.85, 2.1],
    ],
    izq: [
      [L[1] - P.ld[1], yP, 0.8, PH],
      [L[1] - P.lb[1], yP, 0.7, PH],
      [L[1] - P.l2[1], yP, 0.8, PH],
    ],
    der: [
      [P.arco[0] - L[0], yP, 2.25, 2.15],
      [P.gl[0] - L[0], yP, 0.85, PH],
    ],
  });
  cuarto(
    'pieza',
    'parq',
    [0.92, 0.9, 0.88],
    {frente: [[Zu(1.95) - D[2], 0.95, 1.35, 1.3]], der: [[P.ld[0] - D[0], yP, 0.8, PH]]},
    GRISC,
  );
  cuarto('banio', 'ceram', [0.62, 0.64, 0.65], {der: [[P.lb[0] - BN[0], yP, 0.7, PH]]}, [1.05, 1.08, 1.08]);
  cuarto(
    'matri',
    'parq',
    [0.95, 0.92, 0.88],
    {fondo: [[M2[3] - Zu(0.8), 1.0, 1.4, 1.1]], der: [[P.l2[0] - M2[0], yP, 0.8, PH]]},
    VERDEA,
  );
  cuarto(
    'garaje',
    'concrete',
    [0.95, 0.94, 0.92],
    {frente: [[Zu(9.45) - G[2], yP, 2.2, 2.2]], izq: [[G[1] - P.gl[1], yP, 0.85, PH]]},
    [1.0, 0.98, 0.94],
  );
  cuarto(
    'cocina',
    'ceram',
    [0.66, 0.62, 0.55],
    {fondo: [[CO[3] - Zu(7.6), 1.1, 1.5, 1.05]], izq: [[CO[1] - P.arco[1], yP, 2.25, 2.15]]},
    [1.12, 1.1, 1.04],
  );
  // espesor de los huecos entre ambientes, con marco de madera
  const marco = (x0, x1, za, zb, h, c = C('#6b4426')) => {
    B.at(I4, key);
    B.quad('parq', [x0, Y0, zb], [x1, Y0, zb], [x1, Y0, za], [x0, Y0, za], [0.8, 0.8, 0.8]);
    const y1 = Y0 + h - 0.004;
    for (const [a, b] of [
      [x0, x0 + 0.03],
      [x1 - 0.03, x1],
    ])
      B.box('mueble', a, b, Y0, y1, -zb - 0.02, -za + 0.02, c, 'fblr');
    B.box('mueble', x0, x1, y1 - 0.03, y1, -zb - 0.02, -za + 0.02, c, 'fbu');
  };
  const zi0 = Zu(7.2),
    zi1 = Zu(7.05),
    zq0 = Zu(2.85),
    zq1 = Zu(2.7);
  marco(...P.gl, zi0, zi1, PH);
  marco(...P.ld, zq0, zq1, PH);
  marco(...P.lb, zq0, zq1, PH);
  marco(...P.l2, zq0, zq1, PH);
  marco(...P.arco, zi0, zi1, 2.15, BLANCO);
  // Pantallas invisibles dentro de los muros y arriba del cielorraso: solo hacen sombra. El borde blando de la sombra
  // mide unos 9 cm; con la pared justo detrás de los muebles, por ese margen se filtraba una línea de sol.
  {
    const P = [],
      q = (a, b, c, d) => P.push(...a, ...b, ...c, ...a, ...c, ...d),
      piso = (x0, x1, z0, z1, y) => q([x0, y, z0], [x1, y, z0], [x1, y, z1], [x0, y, z1]),
      alza = (x0, z0, x1, z1, y0, y1) => q([x0, y0, z0], [x1, y0, z1], [x1, y1, z1], [x0, y1, z0]);
    const xb = Xd(14.25);
    piso(xb, Xd(3.78), Zu(7.08), Zu(2.75), 2.87);
    piso(xb, Xd(5.0), Zu(2.75), Zu(0.12), 2.87);
    piso(xb, Xd(5.6), Zu(9.63), Zu(7.08), 2.87);
    alza(xb, Zu(9.61), Xd(5.6), Zu(9.61), 0.1, 2.87);
    alza(Xd(5.6), Zu(7.13), Xd(3.78), Zu(7.13), 0.1, 2.87);
    const frente = (x, za, zb, h) => {
      if (!h) {
        alza(x, za, x, zb, 0.1, 2.87);
        return;
      }
      const [z0, y0, w, H] = h;
      alza(x, za, x, z0, 0.1, 2.87);
      alza(x, z0 + w, x, zb, 0.1, 2.87);
      alza(x, z0, x, z0 + w, 0.1, y0);
      alza(x, z0, x, z0 + w, y0 + H, 2.87);
    };
    frente(Xd(3.79), Zu(7.08), Zu(2.75), [vF, 0.98, 1.5, 1.25]);
    frente(Xd(4.99), Zu(2.75), Zu(0.12), [Zu(1.95), 0.95, 1.35, 1.3]);
    alza(Xd(5.58), Zu(9.63), Xd(5.58), Zu(7.13), 2.42, 2.87);
    const g = new T.BufferGeometry();
    g.setAttribute('position', new T.Float32BufferAttribute(P, 3));
    g.computeVertexNormals();
    const m = new T.Mesh(g, new T.MeshBasicMaterial({colorWrite: false, depthWrite: false, side: T.DoubleSide}));
    m.castShadow = true;
    m.userData = {st: 1, nobake: 1, tapa: 1};
    scene.add(m);
  }
  // --- cáscara exterior: medianeras, fondo con aberturas y losa ---
  {
    const m = frame('SW', 9.3),
      oc = hx('#b98f4a'),
      gr = hx('#cfcabd');
    B.at(m, 'casa_ext');
    B.box('plaster', 0.1, 0.12, 0.1, 2.95, 4.9, 14.3, gr, 'l');
    B.box('plaster', 9.63, 9.65, 0.1, 2.95, 5.5, 14.3, gr, 'r');
    B.box('concrete', 0.06, 7.12, 2.74, 2.93, 5.0, 14.55, [1, 0.98, 0.94], 'bflrt');
    B.box('concrete', 7.12, 9.69, 2.74, 2.93, 5.72, 14.55, [1, 0.98, 0.94], 'bflrt');
    B.quad('plaster', [2.7, 0.18, -3.7], [2.7, 0.18, -5.1], [2.7, 2.74, -5.1], [2.7, 2.74, -3.7], oc);
    B.quad('plaster', [7.1, 0.18, -5.7], [7.1, 0.18, -3.7], [7.1, 2.74, -3.7], [7.1, 2.74, -5.7], oc);
    B.at(
      new T.Matrix4()
        .makeBasis(new T.Vector3(0, 0, 1), new T.Vector3(0, 1, 0), new T.Vector3(-1, 0, 0))
        .setPosition(Xd(14.3), 0, Zu(9.65)),
      'casa_ext',
    );
    wall(
      'plaster',
      0,
      9.55,
      0.1,
      2.76,
      0,
      [
        {u: 9.65 - 9.1, y: 1.1, w: 1.5, h: 1.05},
        {u: 9.65 - 6.85, y: yP, w: 0.85, h: 2.1},
        {u: 9.65 - 5.3, y: 1.0, w: 2.0, h: 1.15},
        {u: 9.65 - 2.2, y: 1.0, w: 1.4, h: 1.1},
      ],
      hx('#c79a55'),
      0.2,
      {h: 0.55, mat: 'plaster', color: hx('#6a5430')},
    );
    for (const [u, y, w, h] of [
      [0.55, 1.1, 1.5, 1.05],
      [4.35, 1.0, 2.0, 1.15],
      [7.45, 1.0, 1.4, 1.1],
    ])
      K.gwindow({u, y, w, h, k: 'win', hueca: 1, fr: hx('#e6e4dc'), leaves: 2}, 0, 0.16);
    B.box('lamp', 2.45, 2.62, 2.0, 2.18, -0.12, 0, [1, 1, 1], 'fblrtu');
  }
  // chapa enlozada con el número, al lado del postigo
  {
    const c = document.createElement('canvas');
    c.width = 256;
    c.height = 136;
    const x = c.getContext('2d');
    x.fillStyle = '#ece7d8';
    x.fillRect(0, 0, 256, 136);
    x.strokeStyle = x.fillStyle = '#1d3a6e';
    x.lineWidth = 7;
    x.strokeRect(10, 10, 236, 116);
    x.font = '700 88px "Barlow Condensed","Arial Narrow",sans-serif';
    x.textAlign = 'center';
    x.textBaseline = 'middle';
    x.fillText('101', 128, 73);
    const t = new T.CanvasTexture(c);
    t.colorSpace = T.SRGBColorSpace;
    t.anisotropy = 8;
    const liso = new T.MeshStandardMaterial({color: 0xcfcabc, roughness: 0.3}),
      m = new T.Mesh(new T.BoxGeometry(0.012, 0.15, 0.28), [
        new T.MeshStandardMaterial({map: t, roughness: 0.22}),
        liso,
        liso,
        liso,
        liso,
        liso,
      ]);
    m.position.set(Xd(3.694), 1.8, Zu(6.83));
    m.castShadow = m.receiveShadow = true;
    m.userData = {st: 1, nobake: 1};
    scene.add(m);
  }
  // colisiones: muros con sus pasos libres
  const muro = (x0, x1, z0, z1, h = [], eje = 'x') => {
    let a = eje === 'x' ? x0 : z0;
    const fin = eje === 'x' ? x1 : z1;
    for (const [p, q] of [...h].sort((m, n) => m[0] - n[0])) {
      if (p > a) eje === 'x' ? caja(a, p, z0, z1) : caja(x0, x1, a, p);
      a = q;
    }
    if (fin > a) eje === 'x' ? caja(a, fin, z0, z1) : caja(x0, x1, a, fin);
  };
  muro(L[0], L[1], zi0, zi1, [P.arco, P.gl]);
  muro(L[0], Xd(5), zq0, zq1, [P.l2, P.lb, P.ld]);
  muro(Xd(14.3), Xd(4.9), Zu(0.25), Zu(0.05));
  muro(Xd(14.3), Xd(5.5), Zu(9.7), Zu(9.5));
  muro(Xd(14.3), Xd(14.1), Zu(9.65), Zu(0.1), [P.fondo], 'z');
  caja(Xd(8.85), Xd(8.7), D[2], D[3]);
  caja(Xd(11.1), Xd(10.95), D[2], D[3]);
  caja(Xd(11.35), Xd(11.2), G[2], G[3]);
  caja(Xd(3.9), Xd(3.7), Zu(7.1), Zu(2.7));
  caja(Xd(5.1), Xd(4.9), Zu(2.8), Zu(0.1));
  caja(Xd(5.65), Xd(3.7), zi0, zi1);
  caja(Xd(5.1), Xd(3.7), zq0, zq1);
  // el frente abierto de la casa: el murete ya choca; la línea del portón se cierra con la propia puerta

  // ============ MUEBLES ============
  const Q = new Lote(),
    MD = C('#7a4a28'),
    MC = C('#b98a56'),
    NG = [0.018, 0.018, 0.02],
    GR = C('#8d9094'),
    ACE = [0.55, 0.56, 0.57],
    TE = C('#6f7a80'),
    TE2 = C('#8c5a3c'),
    CR = C('#d9d2c2');
  const put = (m, g, c) => Q.put('m', m, g, c),
    bx = (m, x0, x1, y0, y1, z0, z1, c, r = 0.006) =>
      put(
        m,
        box(
          [(x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2],
          [Math.abs(x1 - x0), Math.abs(y1 - y0), Math.abs(z1 - z0)],
          Math.min(r, Math.abs(x1 - x0) * 0.45, Math.abs(y1 - y0) * 0.45, Math.abs(z1 - z0) * 0.45),
        ),
        c,
      ),
    y = Y0;
  const alm = (x, yy, z, w, h, d, c, r = [0, 0, 0], n = 5, def) =>
    put('tela', mv(almohadon(w, h, d, def, [12, 8, 10], n), [x, yy, z], r), c);
  // --- living: sillón contra la medianera, mira a la tele ---
  {
    const x = -13.35,
      z = L[3] - 0.5;
    alm(x, y + 0.26, z, 2.16, 0.3, 0.88, TE);
    for (const s of [-0.5, 0.5])
      alm(
        x + s * 1.0,
        y + 0.47,
        z - 0.05,
        0.99,
        0.2,
        0.74,
        TE.map(v => v * 1.08),
        [0, 0, 0],
        4.5,
        (a, b, c, q) => [a, b + 0.018 * (1 - q.x * q.x) * (1 - q.z * q.z) * (q.y > 0 ? 1 : 0), c],
      );
    for (const s of [-0.5, 0.5])
      alm(
        x + s * 1.0,
        y + 0.74,
        z + 0.27,
        0.97,
        0.46,
        0.22,
        TE.map(v => v * 1.03),
        [-0.18, 0, 0],
        4,
      );
    for (const s of [-1, 1])
      alm(
        x + s * 1.13,
        y + 0.36,
        z,
        0.2,
        0.5,
        0.9,
        TE.map(v => v * 0.96),
        [0, 0, 0],
        5,
      );
    alm(x - 0.78, y + 0.74, z + 0.08, 0.44, 0.42, 0.15, TE2, [-0.35, 0.25, 0.1], 3.2);
    alm(x + 0.8, y + 0.73, z + 0.08, 0.42, 0.4, 0.14, CR, [-0.4, -0.3, -0.1], 3.2);
    for (const a of [-1, 1])
      for (const b of [-0.36, 0.36])
        put('mueble', cyl([x + a * 1.05, y, z + b], [x + a * 1.05, y + 0.12, z + b], 0.022, 0.022, 10), MD);
    caja(x - 1.25, x + 1.25, z - 0.45, z + 0.5);
  }
  // mesa ratona, alfombra
  {
    const x = -13.35,
      z = 4.35;
    put('tela', mv(new T.BoxGeometry(2.7, 0.012, 1.75), [x, y + 0.006, z + 0.1]), C('#a98f74'));
    for (const e of [-1.32, 1.32])
      put('tela', mv(new T.BoxGeometry(0.06, 0.014, 1.75), [x + e, y + 0.007, z + 0.1]), C('#5b3a2c'));
    bx('mueble', x - 0.55, x + 0.55, y + 0.36, y + 0.4, z - 0.3, z + 0.3, MC, 0.012);
    bx('mueble', x - 0.5, x + 0.5, y + 0.14, y + 0.16, z - 0.26, z + 0.26, MC);
    for (const a of [-0.5, 0.5])
      for (const b of [-0.25, 0.25])
        put('mueble', cyl([x + a, y, z + b], [x + a, y + 0.37, z + b], 0.018, 0.022, 10), MD);
    put(
      'mueble',
      mv(
        lathe(
          [
            [0, 0],
            [0.045, 0],
            [0.085, 0.03],
            [0.115, 0.06],
            [0.108, 0.062],
            [0.075, 0.035],
            [0, 0.012],
          ],
          24,
        ),
        [x + 0.1, y + 0.4, z],
      ),
      C('#c9c2b0'),
    );
    bx('mueble', x - 0.42, x - 0.2, y + 0.4, y + 0.425, z - 0.1, z + 0.07, C('#9c3b2a'));
    bx('mueble', x - 0.41, x - 0.215, y + 0.425, y + 0.445, z - 0.09, z + 0.05, C('#e5dfd0'));
    put(
      'mueble',
      mv(
        lathe(
          [
            [0, 0],
            [0.034, 0],
            [0.04, 0.085],
            [0.036, 0.085],
            [0.03, 0.008],
            [0, 0.008],
          ],
          18,
        ),
        [x - 0.02, y + 0.4, z + 0.17],
      ),
      C('#7a4a2c'),
    );
    caja(x - 0.56, x + 0.56, z - 0.31, z + 0.31);
  }
  // mueble de la tele
  {
    const x = -13.5,
      z = L[2] + 0.22;
    bx('mueble', x - 0.95, x + 0.95, y + 0.1, y + 0.5, z - 0.2, z + 0.2, C('#d8d5cc'), 0.008);
    for (let i = 0; i < 3; i++)
      bx('mueble', x - 0.93 + i * 0.627, x - 0.32 + i * 0.627, y + 0.13, y + 0.47, z + 0.195, z + 0.212, C('#e6e3da'));
    for (const a of [-0.85, 0.85]) bx('mueble', x + a - 0.03, x + a + 0.03, y, y + 0.1, z - 0.15, z + 0.15, MD);
    bx('plast', x - 0.62, x + 0.62, y + 0.6, y + 1.32, L[2] + 0.1, L[2] + 0.135, NG, 0.008);
    bx('plast', x - 0.1, x + 0.1, y + 0.5, y + 0.62, L[2] + 0.1, L[2] + 0.13, NG);
    bx('plast', x - 0.2, x + 0.2, y + 0.5, y + 0.515, L[2] + 0.05, L[2] + 0.28, NG);
    bx('plast', x + 0.55, x + 0.8, y + 0.5, y + 0.56, z - 0.1, z + 0.08, NG);
    bx('mueble', x - 0.85, x - 0.8, y + 0.5, y + 0.74, z - 0.1, z + 0.08, C('#3f6b8c'));
    bx('mueble', x - 0.8, x - 0.76, y + 0.5, y + 0.7, z - 0.1, z + 0.06, C('#b03a2c'));
    bx('mueble', x - 0.755, x - 0.7, y + 0.5, y + 0.76, z - 0.1, z + 0.09, C('#d9c9a0'));
    caja(x - 0.97, x + 0.97, L[2], z + 0.22);
  }
  // lámpara de pie, planta y cortinas
  {
    const x = -11.85,
      z = 6.02;
    put(
      'mueble',
      mv(
        lathe(
          [
            [0, 0],
            [0.14, 0],
            [0.14, 0.018],
            [0.02, 0.03],
            [0, 0.03],
          ],
          24,
        ),
        [x, y, z],
      ),
      NG,
    );
    put('mueble', cyl([x, y + 0.02, z], [x, y + 1.48, z], 0.011), NG);
    put('calido', mv(new T.CylinderGeometry(0.13, 0.2, 0.28, 28, 1, true), [x, y + 1.58, z]), [1, 1, 1]);
    caja(x - 0.12, x + 0.12, z - 0.12, z + 0.12);
  }
  const cortina = (x, z0, z1, y0, y1, n, c) =>
    put(
      'tela',
      malla(
        (u, v) => {
          const z = z0 + (z1 - z0) * u;
          return [
            x + Math.sin(u * n * 6.283) * 0.028 * (1 + 0.3 * v) + Math.sin(u * n * 2.1) * 0.01,
            y1 - (y1 - y0) * v,
            z,
          ];
        },
        n * 10,
        10,
      ),
      c,
    );
  cortina(L[1] - 0.1, vF - 0.22, vF + 0.18, y + 0.1, 2.45, 5, C('#cfc6b2'));
  cortina(L[1] - 0.1, vF + 1.32, vF + 1.74, y + 0.1, 2.45, 5, C('#cfc6b2'));
  put('mueble', cyl([L[1] - 0.1, 2.47, vF - 0.32], [L[1] - 0.1, 2.47, vF + 1.84], 0.012), MD);
  cortina(L[0] + 0.1, Zu(5.3) - 0.15, Zu(5.3) + 0.22, y + 0.35, 2.42, 4, C('#c9b99a'));
  cortina(L[0] + 0.1, Zu(3.3) - 0.22, Zu(3.3) + 0.12, y + 0.35, 2.42, 4, C('#c9b99a'));
  put('mueble', cyl([L[0] + 0.1, 2.44, Zu(5.3) - 0.25], [L[0] + 0.1, 2.44, Zu(3.3) + 0.22], 0.012), MD);
  // --- comedor ---
  {
    const x = -18.25,
      z = 4.3;
    bx('mueble', x - 0.8, x + 0.8, y + 0.72, y + 0.76, z - 0.46, z + 0.46, MC, 0.012);
    for (const a of [-0.7, 0.7])
      for (const b of [-0.38, 0.38])
        put(
          'mueble',
          cyl([x + a, y, z + b], [x + a, y + 0.72, z + b], 0.024, 0.034, 12),
          MC.map(v => v * 0.8),
        );
    bx(
      'mueble',
      x - 0.72,
      x + 0.72,
      y + 0.62,
      y + 0.72,
      z - 0.4,
      z - 0.37,
      MC.map(v => v * 0.8),
    );
    bx(
      'mueble',
      x - 0.72,
      x + 0.72,
      y + 0.62,
      y + 0.72,
      z + 0.37,
      z + 0.4,
      MC.map(v => v * 0.8),
    );
    const silla = (X, Zz, a) => {
      const S = new Lote(),
        p = (g, c, m = 'mueble') => put(m, mv(g, [X, y, Zz], [0, a, 0]), c);
      p(almohadon(0.42, 0.045, 0.42, null, [8, 4, 8], 5).translate(0, 0.455, 0), C('#c9bda4'), 'tela');
      p(box([0, 0.43, 0], [0.41, 0.03, 0.41], 0.01), MD);
      for (const s of [-0.18, 0.18]) {
        p(cyl([s, 0, 0.18], [s, 0.43, 0.18], 0.014, 0.018, 8), MD);
        p(cyl([s, 0, -0.2], [s, 0.92, -0.23], 0.014, 0.017, 8), MD);
      }
      for (const h of [0.62, 0.74, 0.86]) p(box([0, h, -0.222], [0.38, 0.055, 0.014], 0.006), MD);
      caja(X - 0.19, X + 0.19, Zz - 0.19, Zz + 0.19);
    };
    for (const s of [-0.45, 0.45]) {
      silla(x + s, z - 0.66, 0);
      silla(x + s, z + 0.66, Math.PI);
    }
    silla(x + 1.1, z, -Math.PI / 2);
    put(
      'mueble',
      mv(
        lathe(
          [
            [0, 0.0],
            [0.05, 0],
            [0.1, 0.04],
            [0.145, 0.09],
            [0.138, 0.092],
            [0.09, 0.045],
            [0, 0.015],
          ],
          28,
        ),
        [x, y + 0.76, z],
      ),
      C('#e3ddcf'),
    );
    for (let i = 0; i < 6; i++) {
      const a = i * 1.05;
      put(
        'mueble',
        mv(new T.SphereGeometry(0.036, 14, 10), [
          x + Math.cos(a) * 0.06 * (i ? 1 : 0),
          y + 0.81 + (i > 4 ? 0.045 : 0),
          z + Math.sin(a) * 0.06 * (i ? 1 : 0),
        ]),
        i % 3 === 0 ? C('#d98a1f') : i % 3 === 1 ? C('#b3261c') : C('#8fae33'),
      );
    }
    put('mueble', cyl([x, 2.28, z], [x, YT, z], 0.004, 0.004, 6), NG);
    put(
      'calido',
      mv(
        lathe(
          [
            [0.03, 0.16],
            [0.1, 0.13],
            [0.19, 0.02],
            [0.2, 0],
          ],
          34,
        ),
        [x, 2.12, z],
      ),
      [1, 1, 1],
    );
  }
  // --- biblioteca y cuadros ---
  {
    const x = -16.28,
      z = L[3] - 0.14,
      w = 0.44;
    for (const s of [-w, w]) bx('mueble', x + s - 0.012, x + s + 0.012, y, y + 1.95, z - 0.13, z + 0.13, MD);
    for (let i = 0; i < 6; i++)
      bx('mueble', x - w, x + w, y + 0.06 + i * 0.37, y + 0.08 + i * 0.37, z - 0.13, z + 0.13, MD);
    let r = 5;
    const R = () => {
      r = (r * 16807) % 2147483647;
      return r / 2147483647;
    };
    const PA = ['#8c2f28', '#2f4f6b', '#d9c9a0', '#3f6b4a', '#23252a', '#c98a3a', '#e6e0d2', '#6b3f5c'].map(C);
    for (let i = 0; i < 5; i++) {
      let u = x - w + 0.03;
      while (u < x + w - 0.06) {
        const t = 0.018 + R() * 0.028,
          h = 0.2 + R() * 0.12;
        if (R() < 0.07) {
          u += 0.09;
          continue;
        }
        bx(
          'mueble',
          u,
          u + t,
          y + 0.08 + i * 0.37,
          y + 0.08 + i * 0.37 + h,
          z - 0.1 + R() * 0.03,
          z + 0.1,
          PA[(R() * 8) | 0].map(v => v * (0.7 + 0.5 * R())),
          0.002,
        );
        u += t + 0.002;
      }
    }
    caja(x - w - 0.02, x + w + 0.02, z - 0.14, z + 0.15);
  }
  // --- cocina: bajo mesada en L, heladera, anafe, alacenas ---
  {
    const zf = CO[2],
      xb = CO[0],
      B1 = C('#dcd9d0'),
      MES = [0.035, 0.036, 0.038];
    bx('mueble', xb + 0.02, -19.62, y + 0.1, y + 0.86, zf + 0.02, zf + 0.58, B1, 0.004);
    bx('mueble', xb + 0.02, xb + 0.58, y + 0.1, y + 0.86, zf + 0.58, CO[3] - 0.25, B1, 0.004);
    bx('mueble', xb + 0.06, -19.66, y, y + 0.1, zf + 0.06, zf + 0.52, NG);
    bx('mueble', xb + 0.06, xb + 0.52, y, y + 0.1, zf + 0.5, CO[3] - 0.29, NG);
    bx('piedraN', xb + 0.005, -19.6, y + 0.86, y + 0.895, zf + 0.005, zf + 0.62, MES, 0.004);
    bx('piedraN', xb + 0.005, xb + 0.62, y + 0.86, y + 0.895, zf + 0.6, CO[3] - 0.23, MES, 0.004);
    for (let i = 0; i < 4; i++) {
      const a = xb + 0.62 + i * 0.345;
      bx('mueble', a + 0.004, a + 0.341, y + 0.12, y + 0.84, zf + 0.575, zf + 0.592, C('#e9e6de'), 0.003);
      bx('alu', a + 0.05, a + 0.3, y + 0.8, y + 0.812, zf + 0.592, zf + 0.612, ACE, 0.003);
    }
    for (let i = 0; i < 2; i++) {
      const a = zf + 0.64 + i * 0.62;
      bx('mueble', xb + 0.575, xb + 0.592, y + 0.12, y + 0.84, a + 0.004, a + 0.616, C('#e9e6de'), 0.003);
      bx('alu', xb + 0.592, xb + 0.612, y + 0.8, y + 0.812, a + 0.18, a + 0.44, ACE, 0.003);
    }
    // anafe y horno
    bx('plast', -20.55, -19.98, y + 0.895, y + 0.905, zf + 0.06, zf + 0.56, NG, 0.003);
    for (const a of [-20.42, -20.12])
      for (const b of [0.18, 0.42]) {
        put('plast', mv(new T.TorusGeometry(0.075, 0.006, 6, 24).rotateX(Math.PI / 2), [a, y + 0.925, zf + b]), NG);
        for (let k = 0; k < 4; k++)
          put('plast', mv(new T.BoxGeometry(0.11, 0.007, 0.01), [a, y + 0.925, zf + b], [0, k * 0.785, 0]), NG);
      }
    bx('plast', -20.55, -19.98, y + 0.2, y + 0.76, zf + 0.585, zf + 0.602, NG, 0.004);
    bx('alu', -20.5, -20.03, y + 0.7, y + 0.715, zf + 0.602, zf + 0.628, ACE, 0.004);
    put(
      'alu',
      mv(
        lathe(
          [
            [0, 0],
            [0.1, 0],
            [0.105, 0.01],
            [0.105, 0.15],
            [0.1, 0.15],
            [0.098, 0.012],
            [0, 0.012],
          ],
          26,
        ),
        [-20.42, y + 0.93, zf + 0.42],
      ),
      ACE,
    );
    // pileta bajo la ventana
    bx('alu', xb + 0.1, xb + 0.52, y + 0.888, y + 0.899, zf + 0.95, zf + 1.55, ACE, 0.003);
    bx('plast', xb + 0.14, xb + 0.48, y + 0.8985, y + 0.9, zf + 1.0, zf + 1.5, [0.09, 0.09, 0.09], 0.0004);
    put(
      'alu',
      tube(
        [
          [xb + 0.09, y + 0.9, zf + 1.25],
          [xb + 0.09, y + 1.16, zf + 1.25],
          [xb + 0.16, y + 1.22, zf + 1.25],
          [xb + 0.25, y + 1.19, zf + 1.25],
          [xb + 0.255, y + 1.13, zf + 1.25],
        ],
        0.011,
        22,
        8,
      ),
      ACE,
    );
    // alacenas, campana, azulejos
    for (let i = 0; i < 4; i++) {
      const a = xb + 0.02 + i * 0.48;
      if (i === 2) continue;
      bx('mueble', a + 0.003, a + 0.477, 1.62, 2.35, zf + 0.01, zf + 0.33, C('#e6e3da'), 0.004);
      bx('alu', a + 0.4, a + 0.415, 1.68, 1.85, zf + 0.33, zf + 0.35, ACE, 0.003);
    }
    bx('alu', -20.56, -20.08 + 0.03, 1.7, 1.78, zf + 0.01, zf + 0.45, ACE, 0.004);
    bx('alu', -20.42, -20.18, 1.78, YT - 0.02, zf + 0.01, zf + 0.25, ACE, 0.004);
    // heladera
    bx('heladera', -19.55, -18.9, y + 0.03, y + 1.86, zf + 0.03, zf + 0.66, [0.62, 0.63, 0.64], 0.02);
    bx('plast', -19.55, -18.9, y + 1.27, y + 1.28, zf + 0.655, zf + 0.664, NG, 0.002);
    bx('alu', -19.5, -19.475, y + 0.75, y + 1.22, zf + 0.665, zf + 0.7, ACE, 0.006);
    bx('alu', -19.5, -19.475, y + 1.33, y + 1.62, zf + 0.665, zf + 0.7, ACE, 0.006);
    for (const [a, b, c] of [
      [-19.2, 1.45, '#d9a218'],
      [-19.05, 1.38, '#2f6b9c'],
      [-19.1, 1.55, '#b3261c'],
    ])
      bx('mueble', a, a + 0.05, y + b, y + b + 0.05, zf + 0.66, zf + 0.668, C(c), 0.002);
    // pava, mate, frascos
    put(
      'alu',
      mv(
        lathe(
          [
            [0, 0],
            [0.075, 0],
            [0.085, 0.03],
            [0.075, 0.12],
            [0.04, 0.15],
            [0, 0.155],
          ],
          24,
        ),
        [-20.12, y + 0.93, zf + 0.2],
      ),
      ACE,
    );
    put(
      'mueble',
      mv(
        lathe(
          [
            [0, 0],
            [0.028, 0.004],
            [0.04, 0.035],
            [0.034, 0.07],
            [0.03, 0.07],
            [0.034, 0.036],
            [0, 0.03],
          ],
          18,
        ),
        [xb + 0.4, y + 0.895, zf + 0.8],
      ),
      C('#5a3018'),
    );
    put('alu', cyl([xb + 0.4, y + 0.94, zf + 0.8], [xb + 0.43, y + 1.06, zf + 0.8], 0.003), ACE);
    for (let i = 0; i < 4; i++)
      put(
        'mueble',
        mv(
          lathe(
            [
              [0, 0],
              [0.04, 0],
              [0.042, 0.01],
              [0.042, 0.13],
              [0.03, 0.14],
              [0, 0.14],
            ],
            18,
          ),
          [-21.4 + i * 0.1, y + 0.895, zf + 0.1],
        ),
        [C('#d9d2c2'), C('#a9702c'), C('#4f6b3a'), C('#b3452c')][i],
      );
    caja(xb, -19.6, zf, zf + 0.62);
    caja(xb, xb + 0.62, zf, CO[3] - 0.23);
    caja(-19.58, -18.86, zf, zf + 0.68);
    B.at(I4, key);
    B.quad(
      'azulejo',
      [xb + 0.004, y + 0.895, CO[3]],
      [xb + 0.004, y + 0.895, zf],
      [xb + 0.004, 1.1, zf],
      [xb + 0.004, 1.1, CO[3]],
      [0.86, 0.87, 0.85],
    );
  }
  // --- pieza con escritorio ---
  {
    const zf = D[3];
    const cama = (x0, x1, z0, z1, c, c2, cab) => {
      bx('mueble', x0, x1, y + 0.1, y + 0.28, z0, z1, MD, 0.01);
      const X = (x0 + x1) / 2,
        Zz = (z0 + z1) / 2,
        w = x1 - x0,
        l = z1 - z0;
      alm(X, y + 0.36, Zz, w - 0.04, 0.2, l - 0.04, CR, [0, 0, 0], 8);
      put(
        'tela',
        malla(
          (u, v) => {
            const a = (u - 0.5) * 2,
              b = cab === 'x' ? v : v,
              e = Math.abs(a);
            const s = cab === 'x' ? [x0 + (x1 - x0) * (v * 0.72), 0, 0] : null;
            const px = cab === 'x' ? x0 + (x1 - x0) * v * 0.74 : X + a * (w / 2 + 0.03),
              pz = cab === 'x' ? Zz + a * (l / 2 + 0.03) : z0 + (z1 - z0) * v * 0.7;
            const dr = Math.pow(e, 9);
            return [px, y + 0.475 - dr * 0.24 + Math.sin(px * 13 + pz * 7) * 0.006 + Math.sin(pz * 21) * 0.004, pz];
          },
          26,
          30,
        ),
        c,
      );
      return {X, Zz};
    };
    cama(-14.7, -12.75, 8.08, 9.02, C('#3f5a78'), 0, 'x');
    alm(-12.98, y + 0.54, 8.55, 0.36, 0.13, 0.62, BLANCO, [0, 0, 0.12], 3.4);
    caja(-14.72, -12.7, 8.05, 9.05);
    bx('mueble', -12.74, -12.68, y, y + 0.92, 8.06, 9.04, MD, 0.01);
    // escritorio, monitores, teclado, silla
    bx('mueble', -16.18, -14.9, y + 0.72, y + 0.75, zf - 0.62, zf - 0.02, MC, 0.006);
    for (const a of [-16.14, -14.94]) bx('mueble', a - 0.02, a + 0.02, y, y + 0.72, zf - 0.6, zf - 0.04, NG);
    const mon = (x, a) => {
      const m = new T.Matrix4().compose(
        V(x, y + 1.02, zf - 0.22),
        new T.Quaternion().setFromEuler(new T.Euler(0, Math.PI + a, 0)),
        V(1, 1, 1),
      );
      put('plast', box([0, 0, -0.012], [0.56, 0.335, 0.022], 0.008).applyMatrix4(m), NG);
      put('plast', cyl([x, y + 0.75, zf - 0.2], [x, y + 0.95, zf - 0.2], 0.016), NG);
      put(
        'plast',
        mv(
          lathe(
            [
              [0, 0],
              [0.1, 0],
              [0.1, 0.008],
              [0, 0.012],
            ],
            24,
          ),
          [x, y + 0.75, zf - 0.2],
        ),
        NG,
      );
      return m;
    };
    const m1 = mon(-15.82, -0.16),
      m2 = mon(-15.24, 0.16);
    bx('plast', -15.75, -15.32, y + 0.75, y + 0.768, zf - 0.5, zf - 0.36, NG, 0.004);
    let k = 0;
    for (let j = 0; j < 4; j++)
      for (let i = 0; i < 14; i++)
        bx(
          'plast',
          -15.74 + i * 0.0295,
          -15.74 + i * 0.0295 + 0.024,
          y + 0.768,
          y + 0.775,
          zf - 0.49 + j * 0.031,
          zf - 0.49 + j * 0.031 + 0.025,
          [0.045, 0.046, 0.05],
          0.002,
        );
    put(
      'plast',
      mv(new T.SphereGeometry(1, 16, 10), [-15.2, y + 0.765, zf - 0.42], [0, 0.2, 0], [0.03, 0.018, 0.05]),
      NG,
    );
    bx('plast', -14.88, -14.68, y, y + 0.44, zf - 0.5, zf - 0.06, NG, 0.01);
    bx('led', -14.7, -14.677, y + 0.06, y + 0.38, zf - 0.505, zf - 0.5, [1, 1, 1], 0.001);
    put(
      'mueble',
      mv(
        lathe(
          [
            [0, 0],
            [0.036, 0],
            [0.038, 0.09],
            [0.034, 0.09],
            [0.032, 0.008],
            [0, 0.008],
          ],
          18,
        ),
        [-14.98, y + 0.75, zf - 0.3],
      ),
      C('#c9452c'),
    );
    {
      const X = -15.5,
        Zz = zf - 1.05;
      alm(
        X,
        y + 0.47,
        Zz,
        0.5,
        0.09,
        0.48,
        NG.map(v => v * 1.6),
        [0, 0, 0],
        5,
      );
      alm(
        X,
        y + 0.86,
        Zz - 0.26,
        0.46,
        0.6,
        0.09,
        NG.map(v => v * 1.6),
        [0.12, 0, 0],
        4.5,
      );
      put('plast', cyl([X, y + 0.1, Zz], [X, y + 0.42, Zz], 0.028), NG);
      for (let i = 0; i < 5; i++) {
        const a = i * 1.2566 + 0.3;
        put(
          'plast',
          cyl([X, y + 0.1, Zz], [X + Math.cos(a) * 0.28, y + 0.065, Zz + Math.sin(a) * 0.28], 0.016, 0.012),
          NG,
        );
        put(
          'plast',
          mv(new T.SphereGeometry(0.028, 10, 8), [X + Math.cos(a) * 0.28, y + 0.03, Zz + Math.sin(a) * 0.28]),
          NG,
        );
      }
      caja(X - 0.24, X + 0.24, Zz - 0.28, Zz + 0.24);
    }
    caja(-16.2, -14.66, zf - 0.64, zf);
    bx('mueble', -16.1, -14.95, 1.72, 1.745, zf - 0.22, zf - 0.01, MC);
    let q = 3;
    const R = () => {
      q = (q * 16807) % 2147483647;
      return q / 2147483647;
    };
    for (let u = -16.05; u < -15.2;) {
      const t = 0.02 + R() * 0.03,
        h = 0.17 + R() * 0.09;
      bx(
        'mueble',
        u,
        u + t,
        1.745,
        1.745 + h,
        zf - 0.19,
        zf - 0.03,
        [C('#2f6b9c'), C('#d9c9a0'), C('#b3452c'), C('#23252a'), C('#3f6b4a')][(R() * 5) | 0],
        0.002,
      );
      u += t + 0.002;
    }
    out_mon = [m1, m2];
  }
  // --- pieza matrimonial ---
  let colcha;
  {
    const X = -20.15,
      w = 1.42;
    bx('mueble', X - w / 2, X + w / 2, y + 0.1, y + 0.28, 7.08, 9.0, MD, 0.01);
    bx('mueble', X - w / 2 - 0.03, X + w / 2 + 0.03, y, y + 1.05, 8.98, 9.03, MD, 0.01);
    alm(X, y + 0.37, 8.03, w - 0.04, 0.22, 1.88, CR, [0, 0, 0], 8);
    const cg = malla(
      (u, v) => {
        const a = (u - 0.5) * 2,
          z = 7.06 + v * 1.32,
          dr = Math.pow(Math.abs(a), 10) + (v < 0.04 ? (1 - v / 0.04) ** 2 * 0.8 : 0);
        return [
          X + a * (w / 2 + 0.02),
          y + 0.5 - dr * 0.26 + Math.sin(a * 9 + z * 6) * 0.007 + Math.sin(z * 17 + a * 4) * 0.004,
          z,
        ];
      },
      30,
      30,
      true,
    );
    cg.setAttribute(
      'color',
      new T.Float32BufferAttribute(Array.from({length: cg.attributes.position.count}, () => C('#8c6a5a')).flat(), 3),
    );
    colcha = new T.Mesh(cg, MAT.tela);
    colcha.receiveShadow = true;
    for (const s of [-0.34, 0.34]) alm(X + s, y + 0.56, 8.72, 0.58, 0.14, 0.38, BLANCO, [-0.18, 0, 0], 3.4);
    caja(X - w / 2 - 0.03, X + w / 2 + 0.03, 7.05, 9.05);
    for (const s of [-1, 1]) {
      const x = X + s * 0.98;
      if (x < M2[0] + 0.2) continue;
      bx('mueble', x - 0.2, x + 0.2, y + 0.06, y + 0.5, 8.66, 9.02, MC, 0.006);
      bx(
        'mueble',
        x - 0.18,
        x + 0.18,
        y + 0.28,
        y + 0.46,
        8.645,
        8.662,
        MC.map(v => v * 1.1),
        0.004,
      );
      put(
        'mueble',
        mv(
          lathe(
            [
              [0, 0],
              [0.055, 0],
              [0.06, 0.02],
              [0.02, 0.05],
              [0.018, 0.18],
              [0, 0.18],
            ],
            20,
          ),
          [x, y + 0.5, 8.86],
        ),
        C('#c9bda4'),
      );
      put('calido', mv(new T.CylinderGeometry(0.07, 0.12, 0.17, 24, 1, true), [x, y + 0.76, 8.86]), [1, 1, 1]);
    }
    caja(-19.4, -18.95, 8.64, 9.05);
    bx('mueble', M2[1] - 0.56, M2[1] - 0.01, y + 0.02, 2.35, 6.98, 8.55, C('#cbb392'), 0.006);
    for (let i = 0; i < 3; i++) {
      const a = 7.0 + i * 0.516;
      bx('mueble', M2[1] - 0.575, M2[1] - 0.558, y + 0.06, 2.32, a, a + 0.506, C('#d6bf9e'), 0.004);
      bx('alu', M2[1] - 0.6, M2[1] - 0.578, 1.15, 1.35, a + 0.44, a + 0.455, ACE, 0.004);
    }
    caja(M2[1] - 0.6, M2[1], 6.95, 8.58);
  }
  // --- baño ---
  {
    const x0 = BN[0],
      x1 = BN[1],
      z1 = BN[3],
      LO = [0.8, 0.81, 0.8];
    put(
      'loza',
      mv(
        almohadon(0.4, 0.4, 0.5, (a, b, c, q) => [a * (1 - 0.18 * Math.max(0, -q.y)), b, c], [12, 10, 12], 3.4),
        [x0 + 0.36, y + 0.22, 8.02],
        [0, Math.PI / 2, 0],
      ),
      LO,
    );
    put(
      'loza',
      mv(almohadon(0.4, 0.035, 0.46, null, [12, 3, 12], 3.4), [x0 + 0.38, y + 0.43, 8.02], [0, Math.PI / 2, 0]),
      LO,
    );
    bx('loza', x0 + 0.02, x0 + 0.2, y + 0.4, y + 0.82, 7.82, 8.22, LO, 0.03);
    caja(x0, x0 + 0.62, 7.8, 8.24);
    bx('mueble', x1 - 0.44, x1 - 0.02, y + 0.3, y + 0.8, 7.55, 8.25, C('#e2dfd6'), 0.006);
    bx('loza', x1 - 0.47, x1 - 0.01, y + 0.8, y + 0.86, 7.52, 8.28, LO, 0.02);
    put(
      'loza',
      mv(
        lathe(
          [
            [0, 0.002],
            [0.1, 0.004],
            [0.17, 0.02],
            [0.198, 0.062],
            [0.212, 0.066],
            [0.222, 0.058],
            [0.224, 0.04],
          ],
          34,
        ),
        [x1 - 0.25, y + 0.842, 7.9],
        [0, 0, 0],
        [0.78, 1, 1],
      ),
      LO.map(v => v * 0.97),
    );
    put(
      'alu',
      mv(
        lathe(
          [
            [0, 0.003],
            [0.018, 0.003],
            [0.02, 0],
          ],
          16,
        ),
        [x1 - 0.25, y + 0.846, 7.9],
      ),
      ACE,
    );
    put(
      'alu',
      tube(
        [
          [x1 - 0.07, y + 0.86, 7.9],
          [x1 - 0.07, y + 1.02, 7.9],
          [x1 - 0.14, y + 1.05, 7.9],
          [x1 - 0.18, y + 0.99, 7.9],
        ],
        0.01,
        16,
        8,
      ),
      ACE,
    );
    caja(x1 - 0.48, x1, 7.5, 8.3);
    bx('mueble', x1 - 0.022, x1 - 0.008, 1.35, 2.1, 7.55, 8.25, C('#4a4a48'), 0.004);
    bx('loza', x0 + 0.02, x1 - 0.02, y, y + 0.14, z1 - 0.86, z1 - 0.78, LO, 0.02);
    B.at(I4, key);
    B.quad(
      'ceram',
      [x0, y + 0.012, z1],
      [x1, y + 0.012, z1],
      [x1, y + 0.012, z1 - 0.8],
      [x0, y + 0.012, z1 - 0.8],
      [0.5, 0.52, 0.53],
    );
    put('alu', cyl([x0 + 0.3, 2.05, z1 - 0.02], [x0 + 0.3, 2.05, z1 - 0.3], 0.01), ACE);
    put('alu', mv(new T.CylinderGeometry(0.075, 0.08, 0.02, 24), [x0 + 0.3, 2.03, z1 - 0.3]), ACE);
    put(
      'tela',
      malla((u, v) => [x0 + 0.1 + u * 0.95, 2.0 - v * 1.72, z1 - 0.82 + Math.sin(u * 46) * 0.03], 60, 6),
      C('#d5dcdc'),
    );
    put('mueble', cyl([x0, 2.02, z1 - 0.82], [x1, 2.02, z1 - 0.82], 0.01), ACE);
    put('tela', mv(new T.BoxGeometry(0.55, 0.014, 0.38), [-17.3, y + 0.007, 7.2]), C('#5f7f8c'));
    put('mueble', cyl([x0 + 0.055, 1.62, 7.02], [x0 + 0.055, 1.62, 7.48], 0.008), ACE);
    put(
      'tela',
      malla(
        (u, v) => [x0 + 0.066 + 0.012 * Math.sin(u * 19) * v + 0.01 * v, 1.625 - v * 0.52, 7.06 + u * 0.36],
        14,
        8,
        true,
      ),
      C('#c9bfae'),
    );
    for (const [a, b, c, d] of [
      [x0 + 0.004, z1, x0 + 0.004, BN[2]],
      [x1 - 0.004, BN[2], x1 - 0.004, z1],
      [x1, z1 - 0.004, x0, z1 - 0.004],
    ]) {
      const u = [];
      B.quad('azulejo', [a, y, b], [c, y, d], [c, 2.05, d], [a, 2.05, b], [1, 1, 1]);
    }
  }
  // plafones de techo
  B.at(I4, key);
  for (const [x, z] of [
    [(CO[0] + CO[1]) / 2, (CO[2] + CO[3]) / 2],
    [(BN[0] + BN[1]) / 2, 7.7],
    [-20.1, 7.9],
    [-14.4, 7.8],
    [-15.2, 0.95],
    [-17.6, 0.95],
  ]) {
    B.cyl('mueble', x, z, YT - 0.055, YT, 0.155, 0.165, [0.85, 0.85, 0.84], 22);
    B.box('plafon', x - 0.1, x + 0.1, YT - 0.06, YT - 0.055, -z - 0.1, -z + 0.1, [1, 1, 1], 'u');
  }
  // --- garaje/taller ---
  {
    const x0 = G[0],
      z0 = G[2],
      z1 = G[3];
    for (let i = 0; i < 4; i++)
      bx(
        'mueble',
        x0 + 0.02,
        x0 + 0.42,
        y + 0.25 + i * 0.55,
        y + 0.275 + i * 0.55,
        z0 + 0.05,
        z0 + 1.55,
        MC.map(v => v * 0.8),
      );
    for (const a of [0.05, 0.8, 1.55])
      for (const b of [0.04, 0.4])
        bx(
          'mueble',
          x0 + b - 0.015,
          x0 + b + 0.015,
          y,
          y + 2.0,
          z0 + a - 0.015,
          z0 + a + 0.015,
          MC.map(v => v * 0.6),
        );
    let q = 11;
    const R = () => {
      q = (q * 16807) % 2147483647;
      return q / 2147483647;
    };
    for (let i = 0; i < 4; i++)
      for (let u = 0.12; u < 1.45;) {
        const w = 0.16 + R() * 0.22,
          h = 0.12 + R() * 0.26;
        bx(
          'mueble',
          x0 + 0.07,
          x0 + 0.36,
          y + 0.275 + i * 0.55,
          y + 0.275 + i * 0.55 + h,
          z0 + u,
          z0 + u + w,
          [C('#a98352'), C('#b89562'), C('#3f5a78'), C('#8c2f28'), C('#6f7478'), C('#2a2c2e')][(R() * 6) | 0].map(
            v => v * (0.7 + 0.4 * R()),
          ),
          0.006,
        );
        u += w + 0.04;
      }
    caja(x0, x0 + 0.44, z0, z0 + 1.6);
    // tablero de herramientas y bicicleta
    bx(
      'mueble',
      -16.6,
      -15.1,
      1.25,
      2.05,
      z0 + 0.01,
      z0 + 0.03,
      MC.map(v => v * 0.7),
    );
    for (let i = 0; i < 9; i++) {
      const u = -16.45 + i * 0.15;
      put('plast', cyl([u, 1.45, z0 + 0.045], [u, 1.68, z0 + 0.045], 0.011), [C('#b3261c'), C('#d9a218'), NG][i % 3]);
      put('alu', cyl([u, 1.68, z0 + 0.045], [u, 1.84, z0 + 0.045], 0.006), ACE);
    }
    {
      const X = -15.6,
        Zz = z0 + 0.22,
        Rr = 0.33;
      for (const s of [-0.52, 0.52]) {
        put('plast', mv(new T.TorusGeometry(Rr, 0.019, 8, 48), [X + s, y + 0.35, Zz]), NG);
        put('alu', mv(new T.TorusGeometry(Rr - 0.022, 0.009, 6, 48), [X + s, y + 0.35, Zz]), ACE);
        for (let i = 0; i < 14; i++) {
          const a = (i / 14) * 6.283;
          put(
            'alu',
            cyl(
              [X + s, y + 0.35, Zz],
              [X + s + Math.cos(a) * (Rr - 0.03), y + 0.35 + Math.sin(a) * (Rr - 0.03), Zz],
              0.0012,
              0.0012,
              4,
            ),
            ACE,
          );
        }
      }
      const RJ = C('#1f5f8c'),
        t = (a, b, r = 0.015) => put('heladera', cyl([X + a[0], y + a[1], Zz], [X + b[0], y + b[1], Zz], r), RJ);
      t([0.52, 0.35], [0.34, 0.86]);
      t([0.34, 0.8], [-0.16, 0.74]);
      t([0.36, 0.72], [-0.06, 0.3]);
      t([-0.06, 0.3], [-0.2, 0.84]);
      t([-0.52, 0.35], [-0.06, 0.3], 0.01);
      t([-0.52, 0.35], [-0.17, 0.72], 0.01);
      put(
        'plast',
        tube(
          [
            [X + 0.34, y + 0.93, Zz - 0.27],
            [X + 0.36, y + 0.95, Zz],
            [X + 0.34, y + 0.93, Zz + 0.27],
          ],
          0.012,
          16,
          8,
        ),
        NG,
      );
      put(
        'plast',
        mv(
          almohadon(0.25, 0.045, 0.14, (a, b, c, q) => [a, b, c * (0.45 + 0.55 * Math.max(0, -q.x))], [8, 4, 8], 3),
          [X - 0.21, y + 0.87, Zz],
        ),
        NG,
      );
      put('alu', mv(new T.TorusGeometry(0.09, 0.006, 6, 28), [X - 0.06, y + 0.3, Zz + 0.04]), ACE);
      caja(X - 0.86, X + 0.86, z0, z0 + 0.42);
    }
    bx('mueble', -14.6, -13.4, y + 0.02, y + 0.1, z0 + 0.05, z0 + 0.4, C('#3a3c3e'));
    bx('mueble', -14.3, -13.8, y + 0.1, y + 0.48, z0 + 0.06, z0 + 0.38, C('#a8261c'), 0.02);
    caja(-14.6, -13.4, z0, z0 + 0.42);
  }
  // --- patio: baldosas, pasto, parrilla, mesa, tender ---
  {
    const [x0, x1, z0, z1] = PATIO;
    B.at(I4, 'casa_ext');
    B.quad(
      'tiles',
      [-24.6, 0.195, z1],
      [x1 + 0.05, 0.2, z1],
      [x1 + 0.05, 0.2, z0],
      [-24.6, 0.195, z0],
      [1.0, 0.86, 0.74],
    );
    B.quad('grass', [x0, 0.19, z1], [-24.6, 0.19, z1], [-24.6, 0.19, z0], [x0, 0.19, z0], [1, 1, 1]);
    K.lawns.push({a: new T.Vector3(x0, 0.19, z0), b: new T.Vector3(-24.7, 0.19, z1), key: 'casa_ext', lush: 1});
    B.box('brick', -29.4, -27.7, 0.1, 1.0, -z1 + 0.05, -z1 + 0.95, [0.95, 0.85, 0.78], 'fblrt');
    B.box('concrete', -29.45, -27.65, 1.0, 1.07, -z1 + 0.02, -z1 + 1.0, [0.95, 0.93, 0.9], 'fblrtu');
    B.box('brick', -29.4, -29.2, 1.07, 1.9, -z1 + 0.05, -z1 + 0.95, [0.95, 0.85, 0.78], 'fblr');
    B.box('brick', -27.9, -27.7, 1.07, 1.9, -z1 + 0.05, -z1 + 0.95, [0.95, 0.85, 0.78], 'fblr');
    B.box('brick', -29.4, -27.7, 1.07, 1.9, -z1 + 0.05, -z1 + 0.14, [0.35, 0.3, 0.27], 'fblr');
    B.box('brick', -29.4, -27.7, 1.9, 2.2, -z1 + 0.05, -z1 + 0.95, [0.95, 0.85, 0.78], 'fblrtu');
    B.box('brick', -29.0, -28.1, 2.2, 3.6, -z1 + 0.05, -z1 + 0.5, [0.9, 0.8, 0.74], 'fblr');
    B.box('concrete', -29.05, -28.05, 3.6, 3.68, -z1, -z1 + 0.55, [0.9, 0.9, 0.88], 'fblrtu');
    for (let i = 0; i < 12; i++)
      B.box(
        'metal',
        -29.15 + i * 0.11,
        -29.142 + i * 0.11,
        1.24,
        1.25,
        -z1 + 0.18,
        -z1 + 0.92,
        [0.2, 0.2, 0.2],
        'fbtlr',
      );
    caja(-29.45, -27.65, z1 - 1.0, z1);
    for (const z of [1.2, 4.6]) B.cyl('metal', -27.2, z, 0.1, 2.0, 0.025, 0.025, [0.5, 0.5, 0.5], 8);
    for (const s of [-0.35, 0, 0.35])
      B.tube(
        'metal',
        [
          [-27.2 + s, 1.92, 1.2],
          [-27.2 + s, 1.86, 2.9],
          [-27.2 + s, 1.92, 4.6],
        ],
        0.003,
        [0.7, 0.7, 0.7],
        3,
      );
    for (const z of [1.2, 4.6])
      B.box('metal', -27.6, -26.8, 1.91, 1.94, -z - 0.015, -z + 0.015, [0.5, 0.5, 0.5], 'fblrtu');
    for (const z of [1.2, 4.6]) col.c.push({x: -27.2, z, r: 0.08});
    const ropa = (x, z, w, h, c) =>
      put(
        'tela',
        malla((u, v) => [x + Math.sin(u * 5 + v * 2) * 0.03 * v, 1.88 - v * h, z + (u - 0.5) * w], 10, 8),
        c,
      );
    ropa(-27.55, 2.0, 0.6, 0.7, C('#dfe3e6'));
    ropa(-27.55, 2.75, 0.55, 0.62, C('#3f5a78'));
    ropa(-27.2, 3.4, 0.9, 1.1, C('#d9c9a8'));
    ropa(-26.85, 2.3, 0.5, 0.62, C('#a8322a'));
    ropa(-26.85, 3.1, 0.55, 0.66, C('#2f3338'));
    const X = -23.4,
      Zz = 6.6;
    put('mueble', mv(new T.CylinderGeometry(0.5, 0.5, 0.03, 36), [X, y + 0.7, Zz]), BLANCO);
    put('mueble', cyl([X, y, Zz], [X, y + 0.7, Zz], 0.03), BLANCO);
    put('mueble', mv(new T.CylinderGeometry(0.24, 0.26, 0.03, 24), [X, y + 0.01, Zz]), BLANCO);
    caja(X - 0.42, X + 0.42, Zz - 0.42, Zz + 0.42);
    for (const a of [0.4, 2.5, 4.4]) {
      const sx = X + Math.cos(a) * 0.85,
        sz = Zz + Math.sin(a) * 0.85,
        p = g => put('mueble', mv(g, [sx, y - 0.02, sz], [0, -a + Math.PI / 2, 0]), BLANCO);
      p(almohadon(0.44, 0.035, 0.42, null, [8, 3, 8], 5).translate(0, 0.43, 0));
      for (const s of [-0.19, 0.19]) {
        p(cyl([s, 0, 0.17], [s * 0.95, 0.43, 0.15], 0.015));
        p(cyl([s, 0, -0.2], [s * 0.95, 0.86, -0.24], 0.015));
      }
      for (let i = 0; i < 5; i++) p(box([(i - 2) * 0.085, 0.66, -0.22], [0.055, 0.42, 0.012], 0.004));
      caja(sx - 0.2, sx + 0.2, sz - 0.2, sz + 0.2);
    }
    K.trees.push(['joven', -27.6, -0.0 + 7.0 - 1.2, 0.62, 1.3, [0.75, 1.0, 0.45]]);
    B.at(frame('SW', 9.3), 'casa_ext');
    for (const [u, d, s, f] of [
      [0.6, 14.8, 1.0, 1],
      [0.6, 15.6, 0.8, 1],
      [5.55, 14.7, 0.8, 0],
      [9.1, 15.0, 1.1, 0],
      [9.1, 16.2, 0.9, 1],
    ])
      K.pot(u, d, s, 0.2, f);
    K.bush(8.9, 20.5, 0.8, 1.5, 0.6, 'fern');
    K.bush(8.9, 18.6, 0.6, 1.0, 0.6, 'geranio');
    K.bush(2.6, 21.6, 0.7, 1.3, 0.5, 'fern');
    B.at(frame('SW', 9.3), key);
    K.pot(3.35, 4.35, 1.25, Y0, 0);
    K.pot(6.7, 13.6, 1.1, Y0, 0);
  }
  // ---------- montar ----------
  const S = o => new T.MeshStandardMaterial({vertexColors: true, ...o}),
    MM = {
      tela: MAT.tela,
      mueble: MAT.mueble,
      plast: S({roughness: 0.42}),
      alu: S({roughness: 0.28, metalness: 1}),
      piedraN: S({roughness: 0.12}),
      heladera: S({roughness: 0.26, metalness: 0.35}),
      loza: S({roughness: 0.1}),
      calido: MAT.calido,
      led: new T.MeshStandardMaterial({color: 0x000000, emissive: 0x2f7bff, emissiveIntensity: 1.2}),
    };
  const g = new T.Group();
  g.add(colcha);
  g.name = 'casa';
  scene.add(g);
  const ms = Q.montar('m', MM, g, {sinSombra: ['led', 'calido']});
  for (const k in ms) {
    ms[k].userData.st = 1;
    ms[k].userData.mat = k;
  }
  // espejo del baño, pantallas, cuadros
  const lz = (w, h, fn) => {
    const c = document.createElement('canvas');
    c.width = w;
    c.height = h;
    fn(c.getContext('2d'), w, h);
    const t = new T.CanvasTexture(c);
    t.colorSpace = T.SRGBColorSpace;
    t.anisotropy = 8;
    return t;
  };
  const espejo = new T.Mesh(
    new T.PlaneGeometry(0.64, 0.69),
    new T.MeshStandardMaterial({color: 0xdfe5e6, metalness: 1, roughness: 0.03}),
  );
  espejo.position.set(BN[1] - 0.026, 1.725, 7.9);
  espejo.rotation.y = -Math.PI / 2;
  espejo.receiveShadow = true;
  g.add(espejo);
  const codigo = lz(1024, 612, (x, w, h) => {
    x.fillStyle = '#1b1f27';
    x.fillRect(0, 0, w, h);
    x.fillStyle = '#14171d';
    x.fillRect(0, 0, 190, h);
    x.fillStyle = '#232936';
    x.fillRect(190, 0, w, 34);
    x.font = '20px monospace';
    let r = 7;
    const R = () => {
        r = (r * 16807) % 2147483647;
        return r / 2147483647;
      },
      K_ = ['#7fb4ff', '#e0b060', '#9ad07a', '#c7cdd8', '#d88ad0', '#c7cdd8'];
    for (let i = 0; i < 24; i++) {
      x.fillStyle = '#4a5260';
      x.fillText(String(i + 1).padStart(2), 204, 60 + i * 23);
      let u = 246 + (i % 7 > 1 && i % 7 < 6 ? 32 : 0) + (i % 7 > 2 && i % 7 < 5 ? 32 : 0);
      const n = i % 7 === 6 ? 0 : (2 + R() * 5) | 0;
      for (let j = 0; j < n; j++) {
        const l = 20 + R() * 110;
        x.fillStyle = K_[(R() * 6) | 0];
        x.fillRect(u, 46 + i * 23, l, 10);
        u += l + 12;
      }
    }
    for (let i = 0; i < 14; i++) {
      x.fillStyle = i === 3 ? '#2d3646' : '#14171d';
      x.fillRect(0, 44 + i * 28, 190, 26);
      x.fillStyle = '#8f98a8';
      x.fillRect(24 + (i % 3) * 12, 53 + i * 28, 60 + ((i * 37) % 70), 8);
    }
  });
  const escr = lz(512, 306, (x, w, h) => {
    const q = x.createLinearGradient(0, 0, w, h);
    q.addColorStop(0, '#10324a');
    q.addColorStop(1, '#3a7f8c');
    x.fillStyle = q;
    x.fillRect(0, 0, w, h);
    for (let i = 0; i < 7; i++) {
      x.fillStyle = `rgba(255,255,255,${0.04 + 0.02 * i})`;
      x.beginPath();
      x.moveTo(0, h);
      for (let u = 0; u <= w; u += 16) x.lineTo(u, h * 0.35 + i * 22 + Math.sin(u * 0.012 + i) * 34);
      x.lineTo(w, h);
      x.fill();
    }
    x.fillStyle = 'rgba(8,12,18,.8)';
    x.fillRect(0, h - 22, w, 22);
  });
  out_mon.forEach((m, i) => {
    const p = new T.Mesh(
      new T.PlaneGeometry(0.54, 0.315),
      new T.MeshStandardMaterial({
        color: 0x000000,
        roughness: 0.25,
        emissive: 0xffffff,
        emissiveMap: i ? escr : codigo,
        emissiveIntensity: 0.55,
      }),
    );
    p.applyMatrix4(m.clone().multiply(new T.Matrix4().makeTranslation(0, 0, 0.0005)));
    p.receiveShadow = true;
    g.add(p);
    p.userData.pantalla = 1;
  });
  const cuadro = (x, yy, z, w, h, ry, s) => {
    const t = lz(256, Math.round((256 * h) / w), (c, W, H) => {
      const P = [
        ['#e8dcc4', '#b5563a', '#2f4f5c', '#d9a441'],
        ['#dfe4df', '#3d6b5a', '#c98a3a', '#26323a'],
        ['#efe6d8', '#7a3f5c', '#46799c', '#d9b66a'],
      ][s % 3];
      c.fillStyle = P[0];
      c.fillRect(0, 0, W, H);
      let r = s * 911 + 3;
      const R = () => {
        r = (r * 16807) % 2147483647;
        return r / 2147483647;
      };
      for (let i = 0; i < 7; i++) {
        c.fillStyle = P[1 + (i % 3)];
        c.globalAlpha = 0.85;
        c.beginPath();
        if (i % 2) c.arc(W * R(), H * R(), W * (0.08 + 0.2 * R()), 0, 7);
        else {
          c.moveTo(0, H * R());
          c.quadraticCurveTo(W * 0.5, H * R(), W, H * R());
          c.lineTo(W, H);
          c.lineTo(0, H);
        }
        c.fill();
      }
    });
    const m = new T.Mesh(new T.PlaneGeometry(w, h), new T.MeshStandardMaterial({map: t, roughness: 0.7}));
    m.position.set(x, yy, z);
    m.rotation.y = ry;
    g.add(m);
    m.receiveShadow = true;
    const f = new T.Mesh(new T.BoxGeometry(w + 0.05, h + 0.05, 0.02), MAT.mueble.clone());
    f.material.vertexColors = false;
    f.material.color.setRGB(...MD);
    f.material.onBeforeCompile = MAT.mueble.onBeforeCompile;
    f.material.customProgramCacheKey = () => 'cuadro';
    f.position.set(x - Math.sin(ry) * 0.012, yy, z - Math.cos(ry) * 0.012);
    f.rotation.y = ry;
    f.receiveShadow = true;
    g.add(f);
  };
  cuadro(-13.0, 1.75, L[3] - 0.026, 0.62, 0.8, Math.PI, 1);
  cuadro(-13.75, 1.75, L[3] - 0.026, 0.62, 0.8, Math.PI, 2);
  cuadro(-18.3, 1.7, L[2] + 0.026, 0.9, 0.6, 0, 3);
  cuadro(M2[0] + 0.026 + 0.0, 1.9, 6.95, 0.01, 0.01, 0, 1);
  // ---------- puertas que se abren solas al acercarte ----------
  const puertas = [],
    madera = c =>
      patch(
        new T.MeshStandardMaterial({
          map: MAT.wood.map,
          normalMap: MAT.wood.normalMap,
          roughness: 0.5,
          color: new T.Color(...c),
        }),
        'puerta',
        {
          vert: 'varying vec3 vO;',
          frag: 'varying vec3 vO;',
          begin: 'vO=position;',
          map: `{ float a=texture2D(uNoise,vO.xy*vec2(2.,.35)).r; diffuseColor.rgb*=.75+.5*a; }`,
        },
      ),
    mP = madera([0.62, 0.42, 0.27]),
    mF = madera([0.95, 0.78, 0.58]),
    mB = new T.MeshStandardMaterial({color: 0xe8e5dc, roughness: 0.4}),
    mA = new T.MeshStandardMaterial({color: 0x9a9a98, roughness: 0.3, metalness: 1}),
    mV = new T.MeshStandardMaterial({color: 0x10130f, roughness: 0.08});
  // hoja: bisagra en (x,z); "a0" es el ángulo cerrada; "giro" cuánto abre
  const MP = new Map([
      [mP, 'a'],
      [mF, 'b'],
      [mB, 'c'],
      [mA, 'd'],
      [mV, 'e'],
    ]),
    MK = Object.fromEntries([...MP].map(([m, k]) => [k, m])),
    armar = (o, fn, s = 1) => {
      const L = new Lote();
      fn((g_, m) => L.put('p', MP.get(m), g_));
      const q = L.montar('p', MK, o);
      for (const k in q) q[k].scale.z = s;
    };
  const hoja = (x, z, w, h, a0, giro, mat, det, pas) => {
    const o = new T.Group();
    o.position.set(x, Y0, z);
    o.rotation.y = a0;
    armar(o, add => {
      add(box([w / 2, h / 2, 0], [w - 0.008, h - 0.01, 0.038], 0.003), mat);
      det?.(add);
    });
    scene.add(o);
    const [xa, xb, za, zb] = pas,
      c = caja(xa, xb, za, zb),
      p = {o, a0, giro, k: 0, obj: 0, c, caja: [c.x0, c.x1, c.z0, c.z1], cx: (xa + xb) / 2, cz: (za + zb) / 2};
    puertas.push(p);
    return p;
  };
  const placa = (w, h) => add => {
    for (const [a, b] of [
      [0.08, 0.46],
      [0.54, 0.94],
    ])
      for (const s of [-1, 1]) add(box([w / 2, (h * (a + b)) / 2, s * 0.02], [w * 0.7, h * (b - a), 0.008], 0.003), mP);
    for (const s of [-1, 1]) {
      add(cyl([w - 0.06, 1.0, s * 0.02], [w - 0.06, 1.0, s * 0.055], 0.01), mA);
      add(cyl([w - 0.06, 1.0, s * 0.05], [w - 0.16, 1.0, s * 0.05], 0.008), mA);
    }
  };
  const zm = (zi0 + zi1) / 2,
    zn = (zq0 + zq1) / 2;
  hoja(P.gl[0] + 0.03, zm, 0.79, PH - 0.04, 0, 1.45, mP, placa(0.79, PH - 0.04), [...P.gl, zi0, zi1]);
  hoja(P.ld[0] + 0.03, zn, 0.74, PH - 0.04, 0, -1.5, mP, placa(0.74, PH - 0.04), [...P.ld, zq0, zq1]);
  hoja(P.lb[0] + 0.03, zn, 0.64, PH - 0.04, 0, -1.5, mP, placa(0.64, PH - 0.04), [...P.lb, zq0, zq1]);
  hoja(P.l2[0] + 0.03, zn, 0.74, PH - 0.04, 0, -1.5, mP, placa(0.74, PH - 0.04), [...P.l2, zq0, zq1]);
  hoja(
    Xd(14.2),
    P.fondo[1] - 0.02,
    0.81,
    2.07,
    Math.PI / 2,
    -1.5,
    mB,
    add => {
      add(box([0.405, 1.52, 0], [0.55, 0.8, 0.042], 0.004), mV);
      for (const s of [-1, 1]) add(box([0.405, 0.52, s * 0.02], [0.56, 0.78, 0.01], 0.003), mB);
      for (const s of [-1, 1]) {
        add(cyl([0.74, 1.0, s * 0.02], [0.74, 1.0, s * 0.055], 0.01), mA);
        add(cyl([0.74, 1.0, s * 0.05], [0.64, 1.0, s * 0.05], 0.008), mA);
      }
    },
    [Xd(14.3), Xd(14.1), ...P.fondo],
  );
  // portón de la calle: dos hojas de tablas claras con una franja de vidrio cada una
  const tablas = w => add => {
    const n = Math.round(w / 0.105);
    for (let i = 0; i < n; i++) add(box([(w * (i + 0.5)) / n, 1.08, 0.021], [w / n - 0.01, 2.1, 0.012], 0.003), mF);
    const u = w * 0.47;
    add(box([u, 1.1, 0.03], [0.17, 1.92, 0.014], 0.003), mV);
    for (let i = 0; i < 8; i++) add(box([u, 0.24 + i * 0.245, 0.038], [0.17, 0.018, 0.008], 0.002), mF);
    add(cyl([w - 0.1, 0.92, 0.03], [w - 0.1, 1.22, 0.03], 0.012), mA);
  };
  const zA = Zu(9.45),
    zBb = Zu(7.25),
    xp = Xd(5.62);
  const p1 = hoja(xp, zA + 0.02, 1.085, 2.17, -Math.PI / 2 + Math.PI, 0, mF, null, [
      xp - 0.03,
      xp + 0.05,
      zA,
      zA + 1.1,
    ]),
    p2 = hoja(xp, zBb - 0.02, 1.085, 2.17, Math.PI / 2, 0, mF, null, [xp - 0.03, xp + 0.05, zBb - 1.1, zBb]);
  // p1 nace en z menor y va hacia +z; p2 nace en z mayor y va hacia -z. Las dos abren hacia adentro (-x)
  p1.a0 = -Math.PI / 2;
  p1.giro = -1.42;
  p2.a0 = Math.PI / 2;
  p2.giro = 1.42;
  for (const [p, s] of [
    [p1, -1],
    [p2, 1],
  ]) {
    armar(p.o, tablas(1.085), s);
    p.o.rotation.y = p.a0;
    p.lejos = 2.9;
    p.porton = 1;
  }
  return {
    puertas,
    espejo,
    colcha,
    color: C,
    grupo: g,
    ambiente(p) {
      for (const k in AMB) {
        const a = AMB[k];
        if (p.x > a[0] - 0.1 && p.x < a[1] + 0.1 && p.z > a[2] - 0.1 && p.z < a[3] + 0.1) return k;
      }
      return null;
    },
    cerca: p => Math.hypot(p.x + 17, p.z - 4.5) < 34,
    // luces: de noche y al atardecer, lámparas cálidas; pantallas siempre
    luces(h) {
      const n = h === 'noche' ? 1 : h === 'tarde' ? 0.55 : 0;
      MAT.calido.emissiveIntensity = n * 9;
      MAT.calido.color.setScalar(0.55 + 0.2 * n);
      MAT.plafon.emissiveIntensity = n * 7;
    },
    update(dt, p, ruido) {
      for (const q of puertas) {
        const d = Math.hypot(p.x - q.cx, p.z - q.cz),
          ab = d < (q.lejos || 1.55);
        if (ab !== q.ab) {
          if (q.ab !== undefined && d < 8) ruido?.(ab, q);
          q.ab = ab;
        }
        q.k += ((ab ? 1 : 0) - q.k) * (1 - Math.exp(-dt * (q.porton ? 2.2 : 4.2)));
        if (Math.abs((ab ? 1 : 0) - q.k) < 0.001) q.k = ab ? 1 : 0;
        q.o.rotation.y = q.a0 + q.giro * q.k;
        const c = q.c,
          l = q.k > 0.45;
        c.x0 = l ? 1e6 : q.caja[0];
        c.x1 = l ? 1e6 : q.caja[1];
      }
    },
  };
}
let out_mon = [];
