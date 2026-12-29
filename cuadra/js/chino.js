// EL CHINO: supermercado al fondo de la vuelta, por afuera y por adentro. Carteles y productos genéricos, sin marcas.
import * as T from 'three';
import {MAT, patch} from './mats.js';
import {V, loft, cyl, box, lathe, mv, Lote} from './formas.js';

export const CH = {x0: 17.6, x1: 39.8, z0: 171.4, z1: 211.3, y: 0.21, h: 3.95}; // interior: 22 x 40 m
const F = '"Barlow Condensed","Arial Narrow",sans-serif';
// achica la letra hasta que el texto entre en el ancho pedido
const letra = (x, t, peso, px, ancho) => {
  x.font = `${peso} ${px}px ${F}`;
  while (x.measureText(t).width > ancho && px > 12) x.font = `${peso} ${--px}px ${F}`;
  return px;
};
const lienzo = (w, h, fn) => {
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  fn(c.getContext('2d'), w, h);
  const t = new T.CanvasTexture(c);
  t.colorSpace = T.SRGBColorSpace;
  t.anisotropy = 8;
  return t;
};

export function construirChino(scene, K) {
  const {B, C, hx, frame, wall, col, trees} = K,
    grupo = new T.Group();
  grupo.name = 'chino';
  scene.add(grupo);
  const VERDE = C('#2f9e1e'),
    GRIS = C('#8d929e'),
    NEG = [0.012, 0.012, 0.014],
    BL = C('#e9e9e6'),
    AZ = C('#1b2a4a');
  const caja = (x0, x1, z0, z1) =>
      col.b.push({x0: Math.min(x0, x1), x1: Math.max(x0, x1), z0: Math.min(z0, z1), z1: Math.max(z0, z1)}),
    key = 'chino_c',
    I4 = new T.Matrix4();
  // ---------- frente (mira al playón). u = metros desde la esquina sur; d = profundidad hacia adentro ----------
  const m = frame('toE', [40, 211.5]);
  B.at(m, 'chino_f');
  const VANOS = [
    [0.35, 5.5, 'muro', 'ART. DE LIMPIEZA', 'BAZAR · LIBRERÍA'],
    [5.95, 11.4, 'porton', ''],
    [11.95, 17.1, 'muro', 'PANADERÍA'],
    [17.85, 22.9, 'vidrio', 'ALMACÉN', 'FIAMBRERÍA'],
    [23.55, 28.1, 'vidrio', 'VERDULERÍA'],
    [29.15, 33.4, 'entrada', 'BIENVENIDOS'],
    [34.55, 40.0, 'muro', 'CARNICERÍA'],
  ];
  const ops = [];
  for (const [a, b, t] of VANOS) {
    if (t === 'vidrio') ops.push({u: a + 0.05, y: 0.85, w: b - a - 0.1, h: 2.3});
    if (t === 'entrada') ops.push({u: a, y: 0.2, w: b - a, h: 2.95});
  }
  wall('brickw', 0, 40.3, 0.1, 4.0, 0, ops, GRIS, 0.24);
  for (const [a, b] of [
    [0, 0.35],
    [5.5, 5.95],
    [11.4, 11.95],
    [17.1, 17.85],
    [22.9, 23.55],
    [28.1, 29.15],
    [33.4, 34.55],
    [40.0, 40.3],
  ])
    B.box('plaster', a, b, 0.1, 4.0, -0.12, 0.02, VERDE, 'flr');
  B.box('plaster', -0.05, 40.35, 3.95, 4.45, -0.14, 0.3, VERDE, 'ftlru');
  B.box(
    'metal',
    -0.1,
    40.4,
    4.4,
    4.5,
    -0.55,
    0.05,
    VERDE.map(v => v * 0.8),
    'fbtlru',
  );
  for (let u = 0; u < 40; u += 0.35)
    B.box(
      'metal',
      u,
      u + 0.05,
      4.5,
      4.52,
      -0.55,
      0.05,
      VERDE.map(v => v * 0.7),
      'flrt',
    );
  B.box('concrete', 0, 40.3, 0.1, 0.34, -0.03, 0.02, [0.55, 0.55, 0.56], 'ft');
  // vidrieras, portones de chapa y puertas de reja abiertas
  for (const [a, b, t] of VANOS) {
    if (t === 'vidrio') {
      const n = 3;
      for (let i = 0; i <= n; i++) {
        const u = a + 0.05 + ((b - a - 0.1) * i) / n;
        B.box('metal', u - 0.03, u + 0.03, 0.85, 3.15, 0.06, 0.12, [0.1, 0.1, 0.105], 'fblr');
      }
      for (const y of [0.85, 2.55, 3.09])
        B.box('metal', a + 0.05, b - 0.05, y, y + 0.06, 0.06, 0.12, [0.1, 0.1, 0.105], 'fbtu');
      B.quad(
        'glass',
        [a + 0.05, 0.85, -0.09],
        [b - 0.05, 0.85, -0.09],
        [b - 0.05, 3.15, -0.09],
        [a + 0.05, 3.15, -0.09],
      );
    }
    if (t === 'porton') {
      for (let i = 0; i < 4; i++) {
        const u = a + 0.3 + ((b - a - 0.6) * i) / 4,
          w = (b - a - 0.6) / 4;
        B.box('metal', u + 0.02, u + w - 0.02, 0.2, 3.05, -0.03, 0, [0.4, 0.41, 0.43], 'flrt');
        for (let y = 0.4; y < 3; y += 0.12)
          B.box('metal', u + 0.06, u + w - 0.06, y, y + 0.05, -0.042, -0.03, [0.36, 0.37, 0.39], 'ftu');
      }
    }
    if (t === 'entrada') {
      for (const [u0, u1] of [
        [a, a + 0.62],
        [b - 0.62, b],
      ]) {
        for (const u of [u0, u1 - 0.04]) B.box('metal', u, u + 0.04, 0.2, 2.75, 0.02, 0.06, [0.3, 0.31, 0.33], 'fblr');
        for (let y = 0.3; y < 2.75; y += 0.14)
          B.box('metal', u0, u1, y, y + 0.012, 0.03, 0.045, [0.3, 0.31, 0.33], 'fbtu');
        for (let u = u0 + 0.09; u < u1; u += 0.09)
          B.box('metal', u, u + 0.01, 0.2, 2.75, 0.03, 0.045, [0.3, 0.31, 0.33], 'fblr');
      }
      B.box('metal', a, b, 2.95, 3.15, 0.0, 0.12, [0.3, 0.31, 0.33], 'fbtu');
    }
  }
  // costados, fondo y techo
  {
    const g = new T.PlaneGeometry(22.5, 40.2).rotateX(-Math.PI / 2).translate(28.7, 4.22, 191.35),
      t = new T.Mesh(g, new T.MeshBasicMaterial({colorWrite: false, depthWrite: false, side: T.DoubleSide}));
    t.castShadow = true;
    t.userData = {st: 1, nobake: 1, tapa: 1};
    scene.add(t);
  } // pantalla invisible: tapa el sol bajo el techo
  B.at(I4, 'chino_f');
  const q = (mt, a, b, c, d, co) => B.quad(mt, a, b, c, d, co);
  q('plaster', [40, 0.1, 171.2], [17.4, 0.1, 171.2], [17.4, 4.2, 171.2], [40, 4.2, 171.2], GRIS);
  q('plaster', [40, 3.9, 171.18], [17.4, 3.9, 171.18], [17.4, 4.3, 171.18], [40, 4.3, 171.18], VERDE);
  q('plaster', [17.4, 0.1, 171.2], [17.4, 0.1, 189], [17.4, 4.2, 189], [17.4, 4.2, 171.2], C('#d9d6cc'));
  q('plaster', [17.4, 0.1, 189], [3.4, 0.1, 189], [3.4, 3.3, 189], [17.4, 3.3, 189], C('#cfcabd'));
  q('plaster', [3.4, 0.1, 189], [3.4, 0.1, 211.5], [3.4, 3.3, 211.5], [3.4, 3.3, 189], C('#cfcabd'));
  q('plaster', [3.4, 0.1, 211.5], [40, 0.1, 211.5], [40, 4.2, 211.5], [3.4, 4.2, 211.5], GRIS);
  q('roofFlat', [17.4, 4.2, 211.5], [40.2, 4.2, 211.5], [40.2, 4.35, 171.2], [17.4, 4.35, 171.2], [1.0, 0.62, 0.5]);
  q('concrete', [3.4, 3.3, 211.5], [17.4, 3.3, 211.5], [17.4, 3.3, 189], [3.4, 3.3, 189], [0.8, 0.78, 0.74]);
  for (const [a, b, c, d] of [
    [17.2, 40.1, 171.05, 171.42],
    [17.3, 17.62, 171.2, 189.1],
    [3.3, 17.4, 188.9, 189.15],
    [3.3, 3.6, 189, 211.6],
    [3.4, 40.1, 211.3, 211.6],
  ])
    caja(a, b, c, d);
  for (const [a, b] of [
    [0, 29.15],
    [33.4, 40.3],
  ])
    caja(39.72, 40.15, 211.5 - b, 211.5 - a);
  B.at(I4, 'chino_f');
  for (const [x, z] of [
    [22, 176],
    [30, 200],
    [24, 206],
  ]) {
    B.box('metal', x - 0.7, x + 0.7, 4.3, 5.1, -z - 0.5, -z + 0.5, [0.5, 0.51, 0.52], 'fblrt');
  } // equipos de aire del techo
  // vereda y playón de hormigón con cordón
  q('concrete', [40, 0.2, 211.5], [43.9, 0.17, 211.5], [43.9, 0.17, 171.2], [40, 0.2, 171.2], [1.0, 0.97, 0.92]);
  {
    const p = [
      [44, 171.2],
      [44, 180],
      [44, 190],
      [44, 200],
      [44, 211.4],
    ];
    for (let i = 0; i < 4; i++) {
      const [a, b] = [p[i][1], p[i + 1][1]];
      q('concrete', [44, 0, b], [44, 0, a], [43.95, 0.15, a], [43.95, 0.15, b], [1.1, 1.07, 1]);
      q('concrete', [43.95, 0.15, b], [43.95, 0.15, a], [43.85, 0.17, a], [43.85, 0.17, b], [1.1, 1.07, 1]);
    }
  }
  {
    const g = new T.BufferGeometry(),
      s = new T.Shape(
        [
          [62.1, 156.8],
          [62.1, 211.4],
          [44, 211.4],
          [44, 171.2],
          [48.2, 168.2],
          [51.1, 165.4],
          [53.3, 162.4],
          [54.6, 159.2],
          [55.2, 156.8],
        ].map(p => new T.Vector2(...p)),
      ),
      sg = new T.ShapeGeometry(s),
      p = sg.attributes.position,
      P = [],
      N = [],
      U = [];
    for (let i = 0; i < p.count; i++) {
      P.push(p.getX(i), 0.004, p.getY(i));
      N.push(0, 1, 0);
      U.push(p.getX(i) / 4, p.getY(i) / 4);
    }
    const ix = [...sg.index.array];
    for (let i = 0; i < ix.length; i += 3) [ix[i + 1], ix[i + 2]] = [ix[i + 2], ix[i + 1]];
    const area = (a, b, c) =>
      (P[b * 3] - P[a * 3]) * (P[c * 3 + 2] - P[a * 3 + 2]) - (P[c * 3] - P[a * 3]) * (P[b * 3 + 2] - P[a * 3 + 2]);
    if (area(ix[0], ix[1], ix[2]) > 0)
      for (let i = 0; i < ix.length; i += 3) [ix[i + 1], ix[i + 2]] = [ix[i + 2], ix[i + 1]];
    g.setAttribute('position', new T.Float32BufferAttribute(P, 3));
    g.setAttribute('normal', new T.Float32BufferAttribute(N, 3));
    g.setAttribute('uv', new T.Float32BufferAttribute(U, 2));
    g.setIndex(ix);
    const o = new T.Mesh(g, MAT.playon);
    o.receiveShadow = true;
    o.userData.piso = 1;
    scene.add(o);
  }
  {
    const p = [
      [62.1, 211.4],
      [44, 211.4],
    ];
    q('concrete', [44, 0, 211.4], [62.1, 0, 211.4], [62.1, 0.15, 211.45], [44, 0.15, 211.45], [1.1, 1.07, 1]);
  }
  caja(44, 62, 211.4, 211.7);

  // ---------- carteles ----------
  const cartel = (w, h, x, y, z, ry, tex, luz = 0.0) => {
    const mt = new T.MeshStandardMaterial({
        map: tex,
        roughness: 0.55,
        emissive: 0xffffff,
        emissiveMap: tex,
        emissiveIntensity: luz,
      }),
      o = new T.Mesh(new T.BoxGeometry(w, h, 0.06), [MAT.dark, MAT.dark, MAT.dark, MAT.dark, mt, MAT.dark]);
    o.position.set(x, y, z);
    o.rotation.y = ry;
    o.castShadow = o.receiveShadow = true;
    o.userData.st = 1;
    grupo.add(o);
    return o;
  };
  const grande = (a, b, chico) =>
    lienzo(chico ? 768 : 1024, 256, (x, w, h) => {
      const g = x.createLinearGradient(0, 0, 0, h);
      g.addColorStop(0, '#23262b');
      g.addColorStop(1, '#0c0d10');
      x.fillStyle = g;
      x.fillRect(0, 0, w, h);
      x.textAlign = 'center';
      x.fillStyle = '#f4f4f2';
      letra(x, a, 700, chico ? 98 : 128, w * 0.9);
      x.fillText(a, w / 2, chico ? 118 : 132);
      letra(x, b, 600, chico ? 46 : 58, w * 0.72);
      x.fillText(b, w / 2, chico ? 186 : 208);
      x.fillStyle = '#17b04a';
      x.fillRect(w * 0.12, h - 22, w * 0.76, 7);
    });
  cartel(5.5, 1.62, 40.42, 5.24, 180.75, Math.PI / 2, grande('SUPERMERCADO', 'POR MAYOR Y MENOR'));
  cartel(6.1, 1.3, 40.36, 5.08, 174.7, Math.PI / 2, grande('SUPERMERCADO', 'POR MAYOR Y MENOR', 1));
  cartel(3.7, 1.3, 40.36, 5.08, 185.6, Math.PI / 2, grande('SUPERMERCADO', 'MAYOR Y MENOR', 1));
  for (const z of [173, 176.5, 179, 183, 185, 187.5])
    for (const s of [1]) {
      const o = new T.Mesh(new T.BoxGeometry(0.34, 0.14, 0.2), MAT.metal.clone());
      o.material.vertexColors = false;
      o.material.color.set(0x333436);
      o.position.set(40.7, z > 178 && z < 184 ? 6.22 : 5.88, z);
      o.castShadow = true;
      grupo.add(o);
    }
  const banda = (a, b, dib) =>
    lienzo(1024, 160, (x, w, h) => {
      const g = x.createLinearGradient(0, 0, w, 0);
      g.addColorStop(0, '#6b4027');
      g.addColorStop(0.5, '#8d5a38');
      g.addColorStop(1, '#6b4027');
      x.fillStyle = g;
      x.fillRect(0, 0, w, h);
      for (let i = 0; i < 5; i++) {
        x.fillStyle = 'rgba(30,14,6,.35)';
        x.fillRect(0, (i * h) / 5, w, 3);
      }
      dib(x, w, h);
      x.textAlign = 'center';
      x.lineJoin = 'round';
      x.strokeStyle = '#2a1409';
      x.lineWidth = 12;
      x.fillStyle = '#fff6e6';
      for (const [t, y] of b
        ? [
            [a, 72],
            [b, 140],
          ]
        : [[a, 114]]) {
        letra(x, t, 700, b ? 74 : 96, w * 0.52);
        x.strokeText(t, w / 2, y);
        x.fillText(t, w / 2, y);
      }
    });
  const bola = (x, a, b, r, c) => {
    const g = x.createRadialGradient(a - r * 0.3, b - r * 0.35, r * 0.1, a, b, r);
    g.addColorStop(0, '#fff3d0');
    g.addColorStop(0.25, c);
    g.addColorStop(1, '#1c0d06');
    x.fillStyle = g;
    x.beginPath();
    x.arc(a, b, r, 0, 7);
    x.fill();
  };
  const FR = ['#c81f1f', '#e8892a', '#4f9a2c', '#8fbf3a', '#e3c63a', '#7a2454'],
    DIB = {
      verd: (x, w, h) => {
        for (let i = 0; i < 26; i++) {
          const s = i % 2 ? 1 : 0;
          bola(
            x,
            s ? w * (0.8 + 0.19 * (((i * 37) % 50) / 50)) : w * (0.01 + 0.19 * (((i * 53) % 50) / 50)),
            h * (0.35 + 0.6 * (((i * 29) % 40) / 40)),
            h * (0.14 + 0.1 * (((i * 17) % 10) / 10)),
            FR[i % 6],
          );
        }
      },
      pan: (x, w, h) => {
        for (let i = 0; i < 14; i++) {
          const px = (i % 2 ? 0.82 : 0.05) * w + ((i * 41) % 90),
            py = h * (0.3 + 0.55 * (((i * 31) % 40) / 40));
          x.save();
          x.translate(px, py);
          x.rotate(((i % 5) - 2) * 0.3);
          const g = x.createLinearGradient(0, -20, 0, 20);
          g.addColorStop(0, '#f0c98a');
          g.addColorStop(1, '#9a5a22');
          x.fillStyle = g;
          x.beginPath();
          x.ellipse(0, 0, 46, 19, 0, 0, 7);
          x.fill();
          x.strokeStyle = '#7a441a';
          x.lineWidth = 3;
          for (const k of [-20, 0, 20]) {
            x.beginPath();
            x.moveTo(k - 6, -13);
            x.lineTo(k + 6, 8);
            x.stroke();
          }
          x.restore();
        }
      },
      carne: (x, w, h) => {
        for (let i = 0; i < 8; i++) {
          const px = (i % 2 ? 0.83 : 0.04) * w + ((i * 33) % 110),
            py = h * (0.35 + 0.4 * (((i * 31) % 40) / 40));
          x.fillStyle = '#e9c9bb';
          x.beginPath();
          x.ellipse(px, py, 50, 30, ((i % 3) - 1) * 0.4, 0, 7);
          x.fill();
          x.fillStyle = '#a51f27';
          x.beginPath();
          x.ellipse(px + 3, py, 40, 22, ((i % 3) - 1) * 0.4, 0, 7);
          x.fill();
          x.strokeStyle = '#e2a49b';
          x.lineWidth = 3;
          x.beginPath();
          x.moveTo(px - 26, py - 6);
          x.quadraticCurveTo(px, py + 8, px + 26, py - 4);
          x.stroke();
        }
      },
      alm: (x, w, h) => {
        for (let i = 0; i < 9; i++) {
          const px = (i % 2 ? 0.82 : 0.02) * w + ((i * 37) % 120),
            c = FR[i % 6];
          x.fillStyle = c;
          x.fillRect(px, h * 0.28, 34, h * 0.62);
          x.fillStyle = '#fff3dc';
          x.fillRect(px, h * 0.48, 34, h * 0.18);
        }
      },
      nada: () => {},
    };
  const wz = (a, b) => 211.5 - (a + b) / 2;
  for (const [a, b, t, s1, s2] of VANOS)
    if (s1)
      cartel(
        b - a - 0.2,
        t === 'entrada' ? 0.52 : 0.74,
        40.1,
        t === 'entrada' ? 3.42 : 3.58,
        wz(a, b),
        Math.PI / 2,
        t === 'entrada'
          ? lienzo(1024, 128, (x, w, h) => {
              x.fillStyle = '#1a1d22';
              x.fillRect(0, 0, w, h);
              x.fillStyle = '#f4f4f2';
              x.textAlign = 'center';
              letra(x, s1, 700, 92, w * 0.7);
              x.fillText(s1, w / 2, 96);
            })
          : banda(
              s1,
              s2,
              DIB[{VERDULERÍA: 'verd', PANADERÍA: 'pan', CARNICERÍA: 'carne', ALMACÉN: 'alm'}[s1] || 'nada'],
            ),
      );

  // ---------- interior ----------
  const {x0, x1, z0, z1, y, h} = CH;
  B.at(I4, key);
  const cy = C('#dfe0dc');
  q('granito', [x0, y, z1], [x1 + 0.2, y, z1], [x1 + 0.2, y, z0], [x0, y, z0], [1, 1, 1]);
  q('techo', [x0, h, z0], [x1, h, z0], [x1, h, z1], [x0, h, z1], [0.17, 0.175, 0.18]);
  q('muro', [x0, y, z0], [x1, y, z0], [x1, h, z0], [x0, h, z0], cy);
  q('muro', [x1, y, z1], [x0, y, z1], [x0, h, z1], [x1, h, z1], cy);
  q('muro', [x0, y, z1], [x0, y, z0], [x0, h, z0], [x0, h, z1], cy);
  B.at(frame('toW', [x1, z0]), key);
  wall(
    'muro',
    0,
    z1 - z0,
    y,
    h,
    0,
    ops.map(o => ({u: 40.1 - o.u - o.w, y: o.y, w: o.w, h: o.h})),
    cy,
    0.02,
  );
  // friso verde con los rubros y vigas del techo
  B.at(I4, key);
  const fr = x => {};
  q('mueble', [x0 + 0.03, 2.95, z1], [x0 + 0.03, 2.95, z0], [x0 + 0.03, h, z0], [x0 + 0.03, h, z1], VERDE);
  q('mueble', [x0, 2.95, z0 + 0.03], [x1, 2.95, z0 + 0.03], [x1, h, z0 + 0.03], [x0, h, z0 + 0.03], VERDE);
  q('mueble', [x1, 2.95, z1 - 0.03], [x0, 2.95, z1 - 0.03], [x0, h, z1 - 0.03], [x1, h, z1 - 0.03], VERDE);
  for (let z = z0 + 3.3; z < z1; z += 3.6)
    B.box('techo', x0, x1, h - 0.26, h, -z - 0.09, -z + 0.09, [0.2, 0.205, 0.21], 'fbu');
  const COL = [];
  for (const cx of [23.4, 29.2, 35.2])
    for (let z = z0 + 6.9; z < z1 - 3; z += 7.2) {
      COL.push([cx, z]);
      B.box('muro', cx - 0.16, cx + 0.16, y, h, -z - 0.16, -z + 0.16, [1.1, 1.1, 1.08], 'fblr');
      B.box('mueble', cx - 0.17, cx + 0.17, y, y + 0.12, -z - 0.17, -z + 0.17, [0.05, 0.05, 0.055], 'fblr');
      caja(cx - 0.17, cx + 0.17, z - 0.17, z + 0.17);
    }
  for (const tx of [20.4, 26.3, 32.2, 37.4])
    for (let z = z0 + 1.6; z < z1 - 1; z += 2.45) {
      B.box('mueble', tx - 0.1, tx + 0.1, h - 0.36, h - 0.3, -z - 0.72, -z + 0.72, [0.7, 0.7, 0.7], 'fblrt');
      B.box('tubo', tx - 0.08, tx + 0.08, h - 0.385, h - 0.36, -z - 0.7, -z + 0.7, [1, 1, 1], 'fblru');
    }
  const rub = (t, x, z, ry, w = 2.6) =>
    cartel(
      w,
      0.62,
      x,
      3.42,
      z,
      ry,
      lienzo(768, 184, (c, W, H) => {
        c.fillStyle = '#0d7a2b';
        c.fillRect(0, 0, W, H);
        c.strokeStyle = '#f4f4f0';
        c.lineWidth = 6;
        c.strokeRect(10, 10, W - 20, H - 20);
        c.fillStyle = '#fff';
        c.textAlign = 'center';
        letra(c, t, 700, 104, W * 0.86);
        c.fillText(t, W / 2, H * 0.7);
      }),
      0.06,
    );
  rub('CARNICERÍA', 33, z0 + 0.1, 0);
  rub('LÁCTEOS', 22, z0 + 0.1, 0);
  rub('BEBIDAS', x0 + 0.1, 177, Math.PI / 2);
  rub('ALMACÉN', x0 + 0.1, 187, Math.PI / 2);
  rub('PANADERÍA', x0 + 0.1, 197, Math.PI / 2);
  rub('PERFUMERÍA', x0 + 0.1, 206.5, Math.PI / 2);
  rub('LIMPIEZA', 24, z1 - 0.1, Math.PI);
  rub('BAZAR', 33, z1 - 0.1, Math.PI);

  // --- góndolas: base, fondo, cinco estantes y portaprecios ---
  const BLA = [0.62, 0.62, 0.61],
    est = [0.22, 0.56, 0.9, 1.24, 1.58],
    lugares = [];
  // sx,sz: origen; (ax,az): dirección a lo largo; (nx,nz): hacia el cliente
  const cara = (X, Z, ax, az, nx, nz, L, rubro, ys = est, prof = 0.4) =>
    lugares.push({X, Z, ax, az, nx, nz, L, rubro, ys, prof});
  const gondola = (xa, xb, z, ra, rb) => {
    B.at(I4, key);
    B.box('mueble', xa, xb, y, y + 0.2, -z - 0.46, -z + 0.46, [0.32, 0.33, 0.34], 'fblrt');
    B.box('mueble', xa, xb, y, y + 1.92, -z - 0.02, -z + 0.02, BLA, 'fblrt');
    for (const s of [-1, 1])
      for (const e of est.slice(1)) {
        B.box(
          'mueble',
          xa,
          xb,
          y + e - 0.025,
          y + e,
          -z + (s < 0 ? 0.02 : -0.42),
          -z + (s < 0 ? 0.42 : -0.02),
          BLA,
          'fbtlru',
        );
      }
    for (const X of [xa, (xa + xb) / 2, xb])
      B.box('mueble', X - 0.02, X + 0.02, y, y + 1.95, -z - 0.05, -z + 0.05, [0.45, 0.46, 0.47], 'fblrt');
    cara(xa, z + 0.44, 1, 0, 0, 1, xb - xa, ra);
    cara(xa, z - 0.44, 1, 0, 0, -1, xb - xa, rb);
    caja(xa, xb, z - 0.46, z + 0.46);
    // punta de góndola
    B.box('mueble', xb, xb + 0.42, y, y + 0.2, -z - 0.45, -z + 0.45, [0.32, 0.33, 0.34], 'fblrt');
    for (const e of est.slice(1, 4))
      B.box('mueble', xb, xb + 0.4, y + e - 0.025, y + e, -z - 0.44, -z + 0.44, BLA, 'fblrtu');
    B.box('mueble', xb, xb + 0.03, y, y + 1.6, -z - 0.45, -z + 0.45, BLA, 'fblrt');
    cara(xb + 0.4, z - 0.42, 0, 1, 1, 0, 0.84, ra, est.slice(0, 4), 0.36);
    caja(xb, xb + 0.44, z - 0.46, z + 0.46);
  };
  const R_ = ['almacen', 'galletas', 'latas', 'bebidas', 'vinos', 'infusion', 'limpieza', 'papel', 'higiene', 'bazar'];
  [
    [184.3, 'galletas', 'infusion'],
    [187.3, 'almacen', 'galletas'],
    [190.3, 'latas', 'almacen'],
    [193.3, 'infusion', 'latas'],
    [196.3, 'bebidas', 'bebidas'],
    [199.3, 'vinos', 'bebidas'],
    [202.3, 'papel', 'limpieza'],
    [205.3, 'limpieza', 'papel'],
    [208.2, 'higiene', 'higiene'],
  ].forEach(([z, a, b]) => gondola(19.9, 31.2, z, a, b));
  const pared = (X, Z, ax, az, nx, nz, L, r) => {
    B.at(I4, key);
    const X1 = X + ax * L,
      Z1 = Z + az * L,
      w = 0.44,
      bx = (a, b, p) => {
        const xs = [X, X1, X - nx * w, X1 - nx * w],
          zs = [Z, Z1, Z - nz * w, Z1 - nz * w];
        return [Math.min(...xs), Math.max(...xs), a, b, -Math.max(...zs), -Math.min(...zs)];
      };
    B.box('mueble', ...bx(y, y + 0.2), [0.32, 0.33, 0.34], 'fblrt');
    for (const e of [...est.slice(1), 1.92]) B.box('mueble', ...bx(y + e - 0.025, y + e), BLA, 'fblrtu');
    const b = bx(0, 0);
    caja(b[0], b[1], -b[5], -b[4]);
    cara(X, Z, ax, az, nx, nz, L, r, [...est, 1.92]);
  };
  pared(x0 + 0.46, z0 + 4.5, 0, 1, 1, 0, 9.5, 'vinos');
  pared(x0 + 0.46, z0 + 14.5, 0, 1, 1, 0, 10, 'almacen');
  pared(x0 + 0.46, z0 + 25, 0, 1, 1, 0, 14.5, 'higiene');
  pared(x0 + 1, z1 - 0.46, 1, 0, 0, -1, 12, 'limpieza');
  pared(x0 + 13.6, z1 - 0.46, 1, 0, 0, -1, 7.6, 'bazar');
  // --- heladeras de lácteos y bebidas (puertas de vidrio) y mostrador de carnicería ---
  B.at(I4, key);
  for (let i = 0; i < 4; i++) {
    const a = x0 + 0.6 + i * 1.55;
    B.box('mueble', a, a + 1.5, y, y + 2.15, -(z0 + 0.78), -(z0 + 0.02), [0.7, 0.7, 0.71], 'lrtb');
    B.box('tubo', a + 0.1, a + 1.4, y + 1.98, y + 2.03, -(z0 + 0.66), -(z0 + 0.6), [1, 1, 1], 'fu');
    for (const e of [0.12, 0.5, 0.88, 1.26, 1.64])
      B.box('mueble', a + 0.03, a + 1.47, y + e - 0.02, y + e, -(z0 + 0.7), -(z0 + 0.06), [0.75, 0.76, 0.77], 'fbtu');
    B.quad(
      'glass',
      [a + 0.04, y + 0.1, z0 + 0.77],
      [a + 1.46, y + 0.1, z0 + 0.77],
      [a + 1.46, y + 2.0, z0 + 0.77],
      [a + 0.04, y + 2.0, z0 + 0.77],
    );
    B.box('mueble', a + 0.72, a + 0.78, y + 0.1, y + 2.0, -(z0 + 0.8), -(z0 + 0.76), [0.5, 0.51, 0.52], 'flr');
    B.box('mueble', a, a + 1.5, y + 2.0, y + 2.15, -(z0 + 0.8), -(z0 + 0.76), VERDE, 'f');
    cara(a + 0.05, z0 + 0.68, 1, 0, 0, 1, 1.4, i < 2 ? 'lacteos' : 'bebidas', [0.12, 0.5, 0.88, 1.26, 1.64], 0.5);
    caja(a, a + 1.5, z0, z0 + 0.8);
  }
  {
    const a = 26.5,
      b = 38.4,
      zf = z0 + 2.1;
    B.at(I4, key);
    B.box('mueble', a, b, y, y + 0.85, -zf, -(zf - 0.95), [0.72, 0.72, 0.72], 'fblrt');
    B.box('mueble', a, b, y + 0.85, y + 0.88, -zf - 0.02, -(zf - 0.97), [0.3, 0.31, 0.33], 'fblrt');
    B.quad('glass', [a, y + 0.88, zf], [b, y + 0.88, zf], [b, y + 1.34, zf - 0.18], [a, y + 1.34, zf - 0.18]);
    B.box('mueble', a, b, y + 1.33, y + 1.37, -(zf - 0.16), -(zf - 0.8), [0.78, 0.78, 0.78], 'fblrtu');
    B.box('tubo', a + 0.2, b - 0.2, y + 1.31, y + 1.33, -(zf - 0.22), -(zf - 0.26), [1, 1, 1], 'u');
    caja(a, b, zf - 0.97, zf + 0.03);
    B.box('azulejo', a, b, y, y + 2.4, -(z0 + 0.05), -(z0 + 0.02), [0.95, 0.95, 0.94], 'f');
    // bandejas de carne
    const L = new Lote();
    let r = 9;
    const R = () => {
      r = (r * 16807) % 2147483647;
      return r / 2147483647;
    };
    for (let i = 0; i < 13; i++) {
      const X = a + 0.5 + i * 0.9;
      if (X > b - 0.4) break;
      L.put('c', 'm', box([X, y + 0.905, zf - 0.5], [0.78, 0.035, 0.62], 0.01), [0.55, 0.55, 0.54]);
      const k = i % 4;
      for (let j = 0; j < (k === 2 ? 14 : 7); j++) {
        const px = X + (R() - 0.5) * 0.6,
          pz = zf - 0.5 + (R() - 0.5) * 0.44;
        if (k === 2)
          L.put(
            'c',
            'm',
            mv(
              new T.CapsuleGeometry(0.018, 0.11, 4, 8).rotateZ(Math.PI / 2),
              [px, y + 0.945, pz],
              [0, R() * 0.6 - 0.3, 0],
            ),
            [0.42, 0.1, 0.075],
          );
        else {
          const g = new T.SphereGeometry(1, 14, 9);
          L.put(
            'c',
            'm',
            mv(g, [px, y + 0.94, pz], [0, R() * 6, 0], k === 3 ? [0.09, 0.045, 0.06] : [0.1, 0.022, 0.07]),
            k === 3 ? [0.62, 0.47, 0.36] : [0.36 + 0.1 * R(), 0.035, 0.04],
          );
          if (k !== 3)
            L.put(
              'c',
              'm',
              mv(new T.SphereGeometry(1, 10, 6), [px + 0.05, y + 0.948, pz], [0, R() * 6, 0], [0.035, 0.018, 0.05]),
              [0.7, 0.6, 0.52],
            );
        }
      }
    }
    L.montar('c', {m: new T.MeshStandardMaterial({vertexColors: true, roughness: 0.38})}, grupo);
  }
  // --- cajas de cobro azul oscuro ---
  for (const [i, z] of [185.2, 188.0, 190.8].entries()) {
    B.at(I4, key);
    const a = 33.4,
      b = 35.7;
    B.box('mueble', a, b, y, y + 0.86, -z - 0.32, -z + 0.32, AZ, 'fblr');
    B.box('mueble', a - 0.02, b + 0.02, y + 0.86, y + 0.9, -z - 0.34, -z + 0.34, [0.1, 0.105, 0.115], 'fblrt');
    B.box('mueble', a + 0.9, b - 0.05, y + 0.9, y + 0.905, -z - 0.22, -z + 0.22, [0.012, 0.012, 0.013], 't');
    B.box('mueble', a + 0.12, a + 0.55, y + 0.9, y + 0.98, -z - 0.2, -z + 0.2, [0.05, 0.05, 0.055], 'fblrt');
    B.box('mueble', a + 0.22, a + 0.26, y + 0.98, y + 1.18, -z - 0.03, -z + 0.03, [0.05, 0.05, 0.055], 'fblr');
    B.box('mueble', a + 0.1, a + 0.42, y + 1.16, y + 1.42, -z - 0.02, -z + 0.01, [0.02, 0.02, 0.022], 'fblrt');
    B.box('mueble', b - 0.25, b - 0.22, y + 0.9, y + 2.1, -z - 0.02, -z + 0.02, [0.4, 0.4, 0.42], 'fblr');
    B.box(i === 1 ? 'tubo' : 'mueble', b - 0.35, b - 0.12, y + 2.1, y + 2.35, -z - 0.05, -z + 0.05, VERDE, 'fblrtu');
    caja(a - 0.03, b + 0.03, z - 0.34, z + 0.34);
  }
  // --- verdulería: cajones de madera inclinados con fruta y verdura ---
  {
    const L = new Lote();
    let r = 31;
    const R = () => {
        r = (r * 16807) % 2147483647;
        return r / 2147483647;
      },
      VEG = [
        ['#b3201c', 0.036, 1],
        ['#e07a1f', 0.04, 1],
        ['#4f8f2c', 0.045, 1],
        ['#d9b62f', 0.042, 0.8],
        ['#c9a06a', 0.04, 0.8],
        ['#7b2350', 0.03, 1.6],
        ['#e8d9b0', 0.045, 0.9],
        ['#2f6b2a', 0.05, 0.8],
        ['#c23a22', 0.038, 1],
        ['#8fbf45', 0.036, 1],
      ];
    for (let i = 0; i < 9; i++) {
      const z = 183.6 + i * 1.07;
      for (let j = 0; j < 2; j++) {
        const X = 38.95 - j * 0.62,
          Y = y + 0.98 - j * 0.3,
          [c, rad, ach] = VEG[(i * 2 + j * 3) % 10],
          cc = C(c);
        const mad = [0.42, 0.29, 0.16];
        L.put('c', 'w', box([X, Y - 0.1, z], [0.56, 0.015, 0.98], 0.003, [0, 0, -0.22]), mad);
        for (const s of [-1, 1]) {
          L.put('c', 'w', box([X, Y, z + s * 0.49], [0.56, 0.17, 0.015], 0.003, [0, 0, -0.22]), mad);
          L.put('c', 'w', box([X + s * 0.275, Y + s * -0.06, z], [0.015, 0.17, 0.98], 0.003, [0, 0, -0.22]), mad);
        }
        for (let k = 0; k < 46; k++) {
          const u = (R() - 0.5) * 0.46,
            w = (R() - 0.5) * 0.88,
            l = R() < 0.6 ? 0 : 0.05;
          const g = new T.SphereGeometry(rad * (0.85 + 0.3 * R()), 8, 6);
          L.put(
            'c',
            'v',
            mv(
              g,
              [X + u, Y - 0.04 + rad + l - u * 0.22, z + w],
              [R() * 3, R() * 3, 0],
              [1, ach > 1 ? ach : 1, ach < 1 ? 1.35 : 1],
            ),
            cc.map(v => v * (0.75 + 0.5 * R())),
          );
        }
      }
      B.at(I4, key);
      B.box('mueble', 38.0, 39.4, y, y + 0.55, -z - 0.5, -z + 0.5, [0.2, 0.21, 0.2], 'fblr');
    }
    caja(37.9, 39.75, 183.0, 193.0);
    L.montar(
      'c',
      {
        w: new T.MeshStandardMaterial({vertexColors: true, roughness: 0.85}),
        v: new T.MeshStandardMaterial({vertexColors: true, roughness: 0.42}),
      },
      grupo,
    );
    for (const [t, z] of [
      ['TOMATE', 184],
      ['NARANJA', 185.6],
      ['LECHUGA', 187.2],
      ['PAPA', 188.8],
      ['MANZANA', 190.4],
      ['BANANA', 192],
    ])
      cartel(
        0.42,
        0.26,
        38.35,
        1.62,
        z,
        -Math.PI / 2,
        lienzo(256, 160, (x, w, h) => {
          x.fillStyle = '#f7df3a';
          x.fillRect(0, 0, w, h);
          x.fillStyle = '#111';
          x.textAlign = 'center';
          letra(x, t, 700, 52, 230);
          x.fillText(t, w / 2, 58);
          x.fillStyle = '#b8161a';
          letra(x, 'OFERTA', 700, 84, 236);
          x.fillText('OFERTA', w / 2, 136);
        }),
      );
  }
  // --- pilas en el piso: packs de latas y gaseosas ---
  const pilas = [
    [31.8, 180.9],
    [31.9, 176.6],
    [29.6, 176.4],
    [34.8, 176.7],
    [33.0, 195.2],
    [33.2, 198.6],
    [33.0, 203.0],
  ];
  for (const [x, z] of pilas) caja(x - 0.45, x + 0.45, z - 0.45, z + 0.45);
  surtir(grupo, lugares, pilas, y);
  // cartel de salida, extintores y cámaras
  B.at(I4, key);
  for (const c of COL.filter((_, i) => i % 3 === 0)) {
    B.cyl('mueble', c[0] + 0.24, c[1], y + 0.55, y + 1.0, 0.07, 0.07, [0.55, 0.02, 0.02], 12);
  }
  return {
    grupo,
    lugares,
    adentro: p => p.x > x0 && p.x < x1 + 0.3 && p.z > z0 && p.z < z1,
    cerca: p => Math.hypot(p.x - 32, p.z - 190) < 62,
  };
}

// ---------- mercadería: una plancha con 64 etiquetas inventadas y cuatro formas de envase, dibujadas miles de veces ----------
const NOMB = [
  'YERBA',
  'ARROZ',
  'FIDEOS',
  'GALLETITAS',
  'HARINA',
  'AZÚCAR',
  'CAFÉ',
  'TÉ',
  'LECHE',
  'ACEITE',
  'TOMATE',
  'ARVEJAS',
  'CHOCLO',
  'ATÚN',
  'MERMELADA',
  'DULCE DE LECHE',
  'CACAO',
  'SAL FINA',
  'POLENTA',
  'PURÉ',
  'CALDO',
  'VINAGRE',
  'SOJA',
  'MAYONESA',
  'KETCHUP',
  'MOSTAZA',
  'JUGO',
  'SODA',
  'GASEOSA',
  'AGUA',
  'CERVEZA',
  'VINO TINTO',
  'JABÓN',
  'LAVANDINA',
  'DETERGENTE',
  'SUAVIZANTE',
  'PAPEL',
  'SERVILLETAS',
  'ESPONJA',
  'TRAPO',
  'SHAMPOO',
  'CREMA',
  'PAÑALES',
  'PERRO',
  'GATO',
  'VELAS',
  'FÓSFOROS',
  'PILAS',
  'CUADERNO',
  'LÁPICES',
  'PAPAS',
  'MANÍ',
  'PALITOS',
  'CHOCOLATE',
  'CARAMELOS',
  'ALFAJOR',
  'TURRÓN',
  'PAN RALLADO',
  'QUESO',
  'JAMÓN',
  'MANTECA',
  'YOGUR',
  'HUEVOS',
  'PIZZA',
];
const PC = [
  ['#1c6b34', '#f3e9c8'],
  ['#b3201f', '#fff3da'],
  ['#17418f', '#f6d23c'],
  ['#e08a1c', '#4a1a0c'],
  ['#f3efe4', '#b3201f'],
  ['#0f7f8c', '#f4f7f0'],
  ['#6a2580', '#f2d9ee'],
  ['#e9c51f', '#1a2f6b'],
  ['#2a2623', '#d9b45a'],
  ['#d9447a', '#fff'],
  ['#7a4a22', '#f7e6c0'],
  ['#eef2f4', '#1c5fa8'],
];
const RUB = {
  almacen: [
    [0, 'caja'],
    [1, 'bolsa'],
    [2, 'bolsa'],
    [4, 'bolsa'],
    [5, 'bolsa'],
    [17, 'caja'],
    [18, 'bolsa'],
    [19, 'caja'],
    [57, 'bolsa'],
    [9, 'botella'],
    [21, 'botella'],
  ],
  galletas: [
    [3, 'caja'],
    [50, 'bolsa'],
    [51, 'bolsa'],
    [52, 'bolsa'],
    [53, 'caja'],
    [55, 'caja'],
    [56, 'caja'],
    [54, 'bolsa'],
  ],
  latas: [
    [10, 'lata'],
    [11, 'lata'],
    [12, 'lata'],
    [13, 'lata'],
    [14, 'lata'],
    [15, 'lata'],
    [23, 'lata'],
    [24, 'botella'],
    [25, 'lata'],
    [20, 'caja'],
  ],
  infusion: [
    [0, 'bolsa'],
    [6, 'lata'],
    [7, 'caja'],
    [16, 'caja'],
    [0, 'caja'],
    [5, 'bolsa'],
  ],
  bebidas: [
    [26, 'botella'],
    [27, 'botella'],
    [28, 'botella'],
    [29, 'botella'],
    [30, 'lata'],
    [28, 'botella'],
  ],
  vinos: [
    [31, 'vino'],
    [31, 'vino'],
    [31, 'vino'],
    [30, 'lata'],
  ],
  limpieza: [
    [32, 'caja'],
    [33, 'botella'],
    [34, 'botella'],
    [35, 'botella'],
    [38, 'bolsa'],
    [39, 'bolsa'],
  ],
  papel: [
    [36, 'bolsa'],
    [37, 'bolsa'],
    [42, 'bolsa'],
    [36, 'bolsa'],
  ],
  higiene: [
    [40, 'botella'],
    [41, 'lata'],
    [40, 'botella'],
    [32, 'caja'],
    [42, 'bolsa'],
    [35, 'botella'],
  ],
  bazar: [
    [45, 'caja'],
    [46, 'caja'],
    [47, 'caja'],
    [48, 'caja'],
    [49, 'caja'],
    [43, 'bolsa'],
    [44, 'bolsa'],
  ],
  lacteos: [
    [8, 'caja'],
    [61, 'lata'],
    [60, 'caja'],
    [58, 'caja'],
    [59, 'caja'],
    [8, 'botella'],
  ],
};
function surtir(grupo, lugares, pilas, y0) {
  let r = 4242;
  const R = () => {
      r = (r * 16807) % 2147483647;
      return r / 2147483647;
    },
    rr = (a, b) => a + (b - a) * R();
  const tex = lienzo(1024, 1024, x => {
    for (let i = 0; i < 64; i++) {
      const X = (i % 8) * 128,
        Y = (i >> 3) * 128,
        [a, b] = PC[(i * 5 + (i >> 3)) % 12];
      x.save();
      x.beginPath();
      x.rect(X, Y, 128, 128);
      x.clip();
      x.fillStyle = a;
      x.fillRect(X, Y, 128, 128);
      const k = i % 5;
      x.fillStyle = b;
      if (k === 0) {
        x.beginPath();
        x.ellipse(X + 64, Y + 60, 58, 34, 0, 0, 7);
        x.fill();
      } else if (k === 1) x.fillRect(X, Y + 34, 128, 46);
      else if (k === 2) {
        x.beginPath();
        x.moveTo(X, Y + 92);
        x.quadraticCurveTo(X + 64, Y + 20, X + 128, Y + 80);
        x.lineTo(X + 128, Y + 128);
        x.lineTo(X, Y + 128);
        x.fill();
      } else if (k === 3) {
        x.beginPath();
        x.arc(X + 64, Y + 64, 46, 0, 7);
        x.fill();
      } else {
        x.fillRect(X + 8, Y + 30, 112, 54);
        x.strokeStyle = b;
        x.lineWidth = 3;
        x.strokeRect(X + 5, Y + 5, 118, 118);
      }
      const n = NOMB[i];
      let s = 34;
      x.font = `700 ${s}px ${F}`;
      while (x.measureText(n).width > 104 && s > 13) x.font = `700 ${--s}px ${F}`;
      x.textAlign = 'center';
      x.fillStyle = k === 2 ? b : a;
      if (k === 2) {
        x.fillStyle = b;
        x.fillText(n, X + 64, Y + 30);
        x.fillStyle = a;
      } else x.fillText(n, X + 64, Y + 64 + s * 0.3);
      for (let j = 0; j < 4; j++) {
        x.fillStyle = [a, PC[(i + 3) % 12][0], PC[(i + 7) % 12][1]][j % 3];
        x.beginPath();
        x.arc(X + 30 + j * 23, Y + 102, 8, 0, 7);
        x.fill();
      }
      x.fillStyle = 'rgba(0,0,0,.35)';
      for (let j = 0; j < 5; j++) x.fillRect(X + 12, Y + 114 + j * 2, 30 + ((j * 17) % 30), 1);
      x.restore();
    }
  });
  const mat = patch(new T.MeshStandardMaterial({map: tex, roughness: 0.4}), 'prod', {
    vert: 'attribute vec4 aC;varying vec3 vT;',
    frag: 'varying vec3 vT;',
    begin: `vT=vec3(aC.z,aC.w,position.y); vMapUv=(clamp(vMapUv,.01,.99)+aC.xy)/8.;`,
    map: `diffuseColor.rgb*=.80+.35*vT.x;`,
  });
  const o = mat.onBeforeCompile;
  mat.onBeforeCompile = s => {
    o(s);
    s.vertexShader = s.vertexShader
      .replace('#include <uv_vertex>', '#include <uv_vertex>')
      .replace('#include <begin_vertex>', '#include <begin_vertex>');
  };
  // envases: alto 1, después se escalan. La textura va una vez al frente (cajas) o da dos vueltas (latas y botellas)
  const uvCil = (g, n = 2) => {
    const u = g.attributes.uv,
      p = g.attributes.position;
    for (let i = 0; i < u.count; i++) {
      const a = Math.atan2(p.getX(i), p.getZ(i)) / 6.28318 + 0.5;
      u.setXY(i, (a * n) % 1.0001, Math.min(1, Math.max(0, p.getY(i))));
    }
    return g;
  };
  const cajaG = new T.BoxGeometry(1, 1, 1);
  cajaG.translate(0, 0.5, 0);
  const bol = new T.BoxGeometry(1, 1, 1, 3, 4, 1),
    bp = bol.attributes.position;
  for (let i = 0; i < bp.count; i++) {
    const a = bp.getX(i) * 2,
      b = bp.getY(i) * 2;
    bp.setZ(i, bp.getZ(i) * (1.15 - 0.55 * Math.abs(b) ** 3 - 0.25 * a * a));
    bp.setX(i, bp.getX(i) * (1 - 0.05 * (1 - b * b)));
  }
  bol.computeVertexNormals();
  bol.translate(0, 0.5, 0);
  const cilUV = prof => {
    const g = new T.LatheGeometry(
        prof.map(p => new T.Vector2(...p)),
        9,
      ),
      u = g.attributes.uv,
      p = g.attributes.position;
    for (let i = 0; i < u.count; i++) {
      const k = Math.floor(i / prof.length) / 9,
        y = p.getY(i);
      u.setXY(i, ((k * 2) % 1.00001) + (k === 1 ? 1 : 0), y < 0.62 ? Math.min(1, y / 0.62) : 0.03);
    }
    return g;
  };
  const G = {
      caja: cajaG,
      bolsa: bol,
      lata: cilUV([
        [0.5, 0],
        [0.5, 0.95],
        [0.47, 1],
        [0, 1],
      ]),
      botella: cilUV([
        [0.48, 0],
        [0.5, 0.04],
        [0.5, 0.58],
        [0.42, 0.72],
        [0.18, 0.88],
        [0.19, 1],
        [0, 1],
      ]),
      vino: cilUV([
        [0.49, 0],
        [0.5, 0.6],
        [0.4, 0.69],
        [0.18, 0.77],
        [0.19, 1],
        [0, 1],
      ]),
    },
    T_ = {
      caja: [0.1, 0.17, 0.055],
      bolsa: [0.13, 0.19, 0.07],
      lata: [0.074, 0.105, 0.074],
      botella: [0.085, 0.26, 0.085],
      vino: [0.076, 0.3, 0.076],
    };
  const li = {caja: [], bolsa: [], lata: [], botella: [], vino: []},
    precio = [];
  const _m = new T.Matrix4(),
    _q = new T.Quaternion(),
    _e = new T.Euler();
  const pon = (k, x, y, z, ry, s, cell) => li[k].push({x, y, z, ry, s, cell, t: R()});
  for (const l of lugares) {
    const op = RUB[l.rubro],
      ry = Math.atan2(l.nx, l.nz);
    l.ys.forEach((e, j) => {
      const alto = (l.ys[j + 1] ?? e + 0.36) - e - 0.045;
      let u = 0.03;
      while (u < l.L - 0.06) {
        const [cell, k] = op[(R() * op.length) | 0],
          esc = rr(0.85, 1.25),
          d = T_[k].map(v => v * esc);
        if (d[1] > alto) {
          const f = alto / d[1];
          d[0] *= f;
          d[1] *= f;
          d[2] *= f;
        }
        const n = 2 + ((R() * 5) | 0);
        for (let i = 0; i < n && u < l.L - d[0] * 0.6; i++) {
          if (R() < 0.04) {
            u += d[0];
            continue;
          }
          for (let q = 0; q < (k === 'bolsa' ? 1 : 2); q++) {
            const w = u + d[0] / 2,
              p = 0.05 + d[2] / 2 + q * (d[2] + 0.012) + (R() - 0.5) * 0.012;
            pon(
              k,
              l.X + l.ax * w - l.nx * p,
              y0 + e,
              l.Z + l.az * w - l.nz * p,
              ry + (R() - 0.5) * 0.1,
              [d[0] * 0.96, d[1], d[2]],
              cell,
            );
          }
          u += d[0] + 0.004;
        }
        u += 0.012;
      }
      precio.push([l, e]);
    });
  }
  for (const [i, [x, z]] of pilas.entries()) {
    const cell = [30, 28, 29, 30, 27, 26, 28][i],
      k = i % 2 ? 'botella' : 'lata',
      d = k === 'lata' ? [0.066, 0.122, 0.066] : [0.09, 0.3, 0.09],
      n = Math.floor(0.8 / d[0]),
      h = k === 'lata' ? 7 : 3;
    for (let j = 0; j < h - (i % 2); j++)
      for (let a = 0; a < n; a++)
        for (let b = 0; b < n; b++) {
          if (a > 0 && a < n - 1 && b > 0 && b < n - 1 && j < h - 1 - (i % 2)) continue;
          if (j === h - 1 && R() < 0.35) continue;
          pon(
            k,
            x - 0.4 + d[0] * (a + 0.5),
            y0 + 0.12 + j * (d[1] + 0.006),
            z - 0.4 + d[0] * (b + 0.5),
            0,
            [d[0] * 0.97, d[1], d[0] * 0.97],
            cell,
          );
        }
  }
  for (const k0 in li)
    for (let zona = 0; zona < 5; zona++) {
      const k = k0,
        L = li[k].filter(p => Math.min(4, Math.max(0, Math.floor((p.z - 171) / 8.2))) === zona);
      if (!L.length) continue;
      for (let i = L.length - 1; i > 0; i--) {
        const j = (R() * (i + 1)) | 0;
        [L[i], L[j]] = [L[j], L[i]];
      }
      const g = G[k].clone(),
        m = new T.InstancedMesh(g, mat, L.length),
        A = new Float32Array(L.length * 4);
      L.forEach((p, i) => {
        _m.compose(new T.Vector3(p.x, p.y, p.z), _q.setFromEuler(_e.set(0, p.ry, 0)), new T.Vector3(...p.s));
        m.setMatrixAt(i, _m);
        A[i * 4] = p.cell % 8;
        A[i * 4 + 1] = 7 - (p.cell >> 3);
        A[i * 4 + 2] = p.t;
        A[i * 4 + 3] = 0;
      });
      g.setAttribute('aC', new T.InstancedBufferAttribute(A, 4));
      m.computeBoundingSphere();
      m.receiveShadow = true;
      m.castShadow = false;
      m.userData.prod = 1;
      grupo.add(m);
    }
  // tira de precios al borde de cada estante
  const tp = lienzo(1024, 32, (x, w, h) => {
    x.fillStyle = '#e9e9e6';
    x.fillRect(0, 0, w, h);
    for (let i = 0; i < 10; i++) {
      x.fillStyle = i % 3 === 1 ? '#f6e04a' : '#fdfdfb';
      x.fillRect(i * 102 + 6, 3, 84, 26);
      x.fillStyle = '#16181b';
      x.font = `700 22px ${F}`;
      x.fillText('$ ' + (900 + ((i * 7919) % 83) * 50), i * 102 + 14, 25);
    }
  });
  tp.wrapS = T.RepeatWrapping;
  const P = [],
    N = [],
    U = [],
    I = [];
  for (const [l, e] of precio) {
    const b = P.length / 3,
      y = y0 + e - 0.034,
      k = [
        [0, 0],
        [1, 0],
        [1, 1],
        [0, 1],
      ];
    for (const [a, c] of k) {
      P.push(l.X + l.ax * a * l.L + l.nx * 0.006, y + c * 0.036, l.Z + l.az * a * l.L + l.nz * 0.006);
      N.push(l.nx, 0, l.nz);
      U.push(((l.ax * l.nz - l.az * l.nx > 0 ? a : 1 - a) * l.L) / 1.25 + e, c);
    }
    l.ax * l.nz - l.az * l.nx > 0 ? I.push(b, b + 1, b + 2, b, b + 2, b + 3) : I.push(b, b + 2, b + 1, b, b + 3, b + 2);
  }
  const g = new T.BufferGeometry();
  g.setAttribute('position', new T.Float32BufferAttribute(P, 3));
  g.setAttribute('normal', new T.Float32BufferAttribute(N, 3));
  g.setAttribute('uv', new T.Float32BufferAttribute(U, 2));
  g.setIndex(I);
  const pm = new T.Mesh(g, new T.MeshStandardMaterial({map: tp, roughness: 0.6}));
  pm.receiveShadow = true;
  grupo.add(pm);
}
