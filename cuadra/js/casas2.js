// CASAS (segunda mitad de la cuadra): de la altura 79 m hasta la vuelta. Mismo formato que casas.js.
// Van en orden creciente de z (hacia la vuelta). "u" siempre se mide desde el borde izquierdo mirando la casa desde la calle.
const W = '#e6e4dc',
  N = '#0f0f10',
  V = '#24402f',
  MAD = '#8a4d22',
  MADo = '#5d3018',
  INGLES = '#1d5a36';
const persiana = (q, c = '#c9c5b8') => ({roll: q, rollC: c});

// ---------- vereda SUDOESTE ----------
export const SO2 = [
  [
    10.7,
    {
      // rosa, techo a la calle, porche con sillas blancas, torre de dos pisos y toldo verde sobre la entrada de autos
      parts: [
        {
          u: [0.2, 3.4],
          set: 4.3,
          m: 'brick',
          c: '#a8452f',
          side: '#d9a08c',
          roof: ['front', {lum: 0.42, noside: 1}],
          ops: [['win', 1.0, 0.95, 1.7, 1.3, {fr: W, shut: 1, open: 0.2}]],
        },
        {
          u: [3.4, 7.2],
          set: 4.3,
          c: '#d9a08c',
          roof: ['front', {lum: 0.42, noside: 1}],
          ops: [['hole', 3.7, 0.2, 3.1, 2.35, {c: '#cf9a86', dp: 1.7, in: '#6b4a3a'}]],
        },
        {
          u: [7.2, 10.5],
          set: 4.7,
          h: 5.1,
          c: '#d8a392',
          side: '#d8a392',
          dep: 6,
          roof: ['front', {lum: 0.4, ov: 0.35, run: 2.4, p: 0.32}],
          ops: [
            ['win', 8.0, 3.35, 1.6, 1.15, {rej: 1, rejC: '#dedcd4', ...persiana(0.55)}],
            ['gar', 7.5, 0.2, 2.7, 2.2, {t: 'roll', c: '#3a3d3c'}],
          ],
        },
      ],
      extra(B, h) {
        const t = h.hx('#2f8a63');
        B.quad('curtain', [7.3, 2.18, -2.4], [10.5, 2.18, -2.4], [10.5, 2.86, -4.7], [7.3, 2.86, -4.7], t);
        B.quad('curtain', [10.5, 2.17, -2.4], [7.3, 2.17, -2.4], [7.3, 2.85, -4.7], [10.5, 2.85, -4.7], t);
        B.quad('curtain', [7.3, 2.0, -2.4], [10.5, 2.0, -2.4], [10.5, 2.18, -2.4], [7.3, 2.18, -2.4], t);
        for (const u of [7.35, 10.45])
          B.box('metal', u - 0.02, u + 0.02, 0.2, 2.18, 2.4, 2.44, h.hx('#cfcfca'), 'fblr');
        for (const [u, d] of [
          [4.6, 3.6],
          [5.7, 3.6],
        ]) {
          const c = h.hx('#eceae4');
          B.box('paint', u, u + 0.48, 0.6, 0.64, d, d + 0.48, c, 'ftlrbu');
          B.box('paint', u, u + 0.48, 0.64, 1.08, d + 0.46, d + 0.49, c, 'ftlrb');
          for (const a of [0.02, 0.44])
            for (const e of [0.02, 0.44])
              B.box('paint', u + a, u + a + 0.03, 0.2, 0.62, d + e, d + e + 0.03, c, 'flrb');
        }
      },
      f: [
        ['bars', 0.4, 7.2, {c: '#1d6b45', lo: 0.12, lc: '#8c3526', h: 1.65}],
        ['gate', 7.4, 10.2, {c: '#1d6b45', h: 1.7}],
      ],
      p: [
        [0, 0.36, 2.0, '#d9a08c', {box: 1}],
        [10.28, 0.4, 2.1, '#d9a08c', {met: 1.4}],
      ],
      walls: [
        [0.05, 0.2, 0, 4.3, 1.8, '#d9a08c'],
        [10.5, 10.68, 0.3, 4.7, 1.7, '#d9a08c'],
      ],
      lawn: [[0.4, 7.2, 0.2, 4.2]],
      floor: [['concrete', 7.3, 10.4, 0, 4.8, [0.9, 0.86, 0.8]]],
      drive: [7.4, 10.2],
      dm: 'canto',
      walk: 'tiles',
      wc: [1.25, 1.08, 0.92],
      bush: [
        [1.2, 3.4, 0.7, 1.3, 0.5, 'fern'],
        [3.4, 3.5, 0.7, 0.9, 0.5, 'fern'],
        [3.3, 1.0, 0.5, 0.5, 0.4],
      ],
      climb: [[0.7, 0.4, 1.6, 0.45, 1]],
      ant: [[9, 8]],
    },
  ],
  [
    9.7,
    {
      // blanca, dos pisos con balcón de madera oscura y celosía de bloques sobre la cochera; la acacia llorona adelante
      parts: [
        {
          u: [0.1, 7.2],
          set: 4.6,
          c: '#e4e0d6',
          roof: ['front', {lum: 0.4}],
          ops: [
            ['win', 0.8, 0.95, 1.8, 1.3, {fr: MADo, ...persiana(0.35, '#6e3a22')}],
            ['door', 3.5, 0.2, 0.95, 2.1, {c: '#e2ded4'}],
            ['win', 5.0, 0.95, 1.4, 1.3, {fr: MADo, rej: 1}],
          ],
        },
        {
          u: [7.2, 9.6],
          set: 4.9,
          h: 3.0,
          c: '#cfccc4',
          dep: 7,
          ops: [['gar', 7.4, 0.2, 2.0, 2.05, {t: 'roll', c: '#2a2c2e'}]],
        },
        {
          u: [7.2, 9.6],
          set: 6.4,
          h: 5.6,
          y0: 3.0,
          c: '#dedad0',
          dep: 5,
          roof: ['front', {lum: 0.38, ov: 1.6, run: 2.6, p: 0.24}],
          ops: [['win', 7.6, 3.15, 1.5, 1.9, {fr: MADo, ...persiana(0.5, '#4a3324')}]],
        },
      ],
      extra(B, h) {
        const k = h.hx('#33231a');
        for (let i = 0; i < 5; i++)
          for (let j = 0; j < 2; j++)
            B.box(
              'dark',
              7.45 + i * 0.42,
              7.68 + i * 0.42,
              2.38 + j * 0.28,
              2.58 + j * 0.28,
              4.885,
              4.9,
              [1, 1, 1],
              'f',
            );
        B.box('concrete', 7.1, 9.65, 2.95, 3.08, 4.7, 6.4, [0.9, 0.88, 0.84], 'ftlru');
        for (const y of [3.35, 3.65, 3.95]) B.box('wood', 7.15, 9.6, y, y + 0.13, 4.8, 4.86, k, 'fbtu');
        for (const u of [7.2, 8.4, 9.55]) B.box('wood', u - 0.05, u + 0.05, 3.08, 5.4, 4.8, 4.9, k, 'fblr');
        B.box('wood', 7.05, 9.7, 5.3, 5.45, 4.75, 4.9, k, 'fbu');
        B.box('paint', 9.05, 9.2, 0.3, 2.1, 4.86, 4.88, h.hx('#7fb7c4'), 'flr');
      },
      p: [[5.9, 0.62, 0.85, '#bdb6a6', {box: 1, dp: 0.5}]],
      walls: [
        [9.52, 9.7, 0.1, 4.9, 1.65, '#cdb9a8'],
        [0.02, 0.16, 0.4, 4.6, 1.5, '#d5d0c4'],
      ],
      lawn: [[0.3, 6.5, 0.25, 4.5]],
      floor: [['concrete', 6.6, 9.5, 0, 4.9, [1.0, 0.98, 0.94]]],
      drive: [6.6, 9.5],
      walk: 'concrete',
      wc: [1.0, 0.96, 0.9],
      bush: [
        [1.0, 2.6, 1.1, 1.5, 0.9, 'fern'],
        [2.4, 3.4, 0.9, 1.2, 0.7, 'fern'],
        [5.4, 2.0, 0.8, 1.3, 0.7, 'fern'],
        [4.4, 3.6, 0.6, 0.8, 0.5, 'fern'],
      ],
      palm: [['joven', 6.2, 2.8, 0.9, 0.9]],
    },
  ],
  [
    10.9,
    {
      // moderna, cubos gris topo, cochera abierta enmarcada en piedra clara y auto blanco
      parts: [
        {
          u: [0.2, 4.4],
          set: 4.6,
          c: '#746c6a',
          h: 2.6,
          roof: ['front', {hue: 0.09, sat: 0.16, lum: 0.42}],
          ops: [['win', 1.5, 0.9, 1.7, 1.2, {fr: '#d8d8d4', rej: 1, rejC: '#d8d8d4', open: 0.3}]],
        },
        {
          u: [1.2, 6.6],
          set: 7.0,
          h: 4.5,
          y0: 2.4,
          c: '#6d6563',
          dep: 4,
          roof: ['flat', {c: '#6d6563', ov: 0.03}],
          ops: [
            ['win', 1.7, 3.65, 0.42, 0.42, {fr: '#d8d8d4', sill: false, leaves: 1}],
            ['win', 2.7, 3.65, 0.42, 0.42, {fr: '#d8d8d4', sill: false, leaves: 1}],
            ['win', 3.7, 3.65, 0.42, 0.42, {fr: '#d8d8d4', sill: false, leaves: 1}],
          ],
        },
        {
          u: [4.4, 6.5],
          set: 4.2,
          h: 3.1,
          c: '#6d6563',
          dep: 5,
          roof: ['flat', {c: '#6d6563', ov: 0.03}],
          ops: [['hole', 4.7, 0.2, 1.5, 2.35, {c: '#6d6664', dp: 1.0, in: '#2b211b'}]],
        },
        {
          u: [6.5, 10.7],
          set: 0.7,
          h: 2.95,
          m: 'piedra',
          c: [0.8, 0.93, 1.22],
          side: '#6d6563',
          dep: 8.2,
          ops: [['hole', 7.3, 0.2, 2.9, 2.3, {c: '#a39c98', dp: 6.5}]],
        },
        {
          u: [6.5, 10.7],
          set: 0.7,
          h: 6.1,
          y0: 2.95,
          c: '#6d6563',
          dep: 8,
          roof: ['flat', {c: '#6d6563', ov: 0.03}],
          ops: [['win', 7.3, 4.15, 2.7, 0.66, {fr: W, sill: false, open: 0.9}]],
        },
      ],
      extra(B, h) {
        const k = h.hx('#635c5a');
        B.box('plaster', 7.0, 10.3, 3.95, 4.1, 0.62, 0.7, k, 'ftlru');
        B.box('plaster', 7.0, 10.3, 4.86, 5.0, 0.62, 0.7, k, 'ftlru');
        for (const u of [7.0, 10.18]) B.box('plaster', u, u + 0.12, 4.1, 4.86, 0.62, 0.7, k, 'flr');
      },
      p: [[10.45, 0.4, 2.2, '#8a8280', {met: 1.4}]],
      lawn: [[0.1, 4.4, 0.1, 4.5]],
      floor: [
        ['concrete', 4.4, 6.6, 0, 4.4, [0.75, 0.73, 0.71]],
        ['concrete', 6.6, 10.8, 0, 1, [0.75, 0.73, 0.71]],
      ],
      drive: [4.6, 10.4],
      dm: 'tiles',
      walk: 'tiles',
      wc: [0.92, 0.9, 0.88],
      bush: [
        [2.0, 4.1, 1.0, 0.8, 0.4, 'fern'],
        [4.1, 3.8, 0.6, 1.3, 0.5, 'fern'],
      ],
      pots: [[6.2, 3.6, 1, 0]],
    },
  ],
  [
    9.4,
    {
      // blanca, murete de ladrillo con rejas negras, cochera negra; el árbol amarillo en la vereda
      parts: [
        {
          u: [0.1, 7.0],
          set: 4.2,
          c: '#e6e1d6',
          roof: ['front', {lum: 0.36, sat: 0.42}],
          ops: [
            ['win', 0.7, 0.95, 1.5, 1.25, {fr: MADo, rej: 1}],
            ['door', 2.9, 0.2, 0.95, 2.1, {c: MADo}],
            ['win', 4.5, 0.95, 1.8, 1.25, {fr: MADo, ...persiana(0.6, '#5a3a26')}],
          ],
        },
        {
          u: [7.0, 9.3],
          set: 4.0,
          h: 2.75,
          c: '#e6e1d6',
          side: '#cbb7a4',
          dep: 7,
          roof: ['front', {lum: 0.36, sat: 0.42, run: 3.8, p: 0.3}],
          ops: [['gar', 7.2, 0.2, 1.95, 2.2, {t: 'roll', c: '#121315'}]],
        },
      ],
      f: [
        ['bars', 0.2, 6.6, {lo: 0.42, lm: 'brick', lc: '#c98a72', h: 1.3}],
        ['gate', 6.9, 9.1, {h: 1.6}],
      ],
      p: [
        [5.2, 0.62, 0.95, '#b9795c', {m: 'brick', box: 1, dp: 0.3}],
        [9.12, 0.26, 1.9, '#d9d4c8', {}],
      ],
      lawn: [[0.1, 6.7, 0.3, 4.1]],
      floor: [['redtile', 6.9, 9.2, 0, 4.0]],
      drive: [6.9, 9.1],
      walk: 'tiles',
      wc: [1.2, 1.05, 0.9],
      bush: [
        [1.6, 1.2, 0.6, 0.8, 0.5],
        [6.4, 1.6, 0.7, 1.3, 0.5, 'fern'],
      ],
    },
  ],
  [
    9.1,
    {
      // blanca con altillo a la izquierda, dos ventanas marrones y puerta marrón, rejas sobre ladrillo
      parts: [
        {
          u: [0.2, 6.2],
          set: 4.4,
          c: '#e8e5dc',
          side: '#d5d0c4',
          roof: ['front', {hue: 0.035, lum: 0.4}],
          ops: [
            ['win', 0.9, 0.95, 1.3, 1.25, {fr: MADo, ...persiana(1, '#5c3420')}],
            ['win', 2.9, 0.95, 1.2, 1.25, {fr: MADo, ...persiana(1, '#5c3420')}],
            ['door', 4.7, 0.2, 0.95, 2.1, {c: '#7a3a1c'}],
          ],
        },
      ],
      alt: [[1.0, 3.3, 6.3, 3.6, '#e4e1d8']],
      walls: [
        [6.2, 6.35, 4.4, 13, 2.6, '#e4e0d6'],
        [8.95, 9.1, 0.3, 13, 2.2, '#d6d0c4'],
      ],
      f: [
        ['bars', 0.1, 6.2, {lo: 0.18, lm: 'brick', lc: '#7a4a3a', h: 1.45}],
        ['gate', 6.3, 8.6, {h: 1.6}],
      ],
      p: [
        [8.65, 0.42, 2.15, '#cfcbc0', {met: 1.4}],
        [4.3, 0.5, 0.85, '#6a4538', {m: 'brick', box: 1, dp: 0.3}],
      ],
      extra(B, h) {
        h.bars(6.4, 8.9, 0.2, 2.0, 9, h.hx('#1a1a1c'));
      },
      lawn: [
        [0.1, 4.4, 0.3, 4.3],
        [5.8, 6.3, 0.3, 4.3],
      ],
      floor: [
        ['redtile', 4.5, 5.8, 0.2, 4.4],
        ['concrete', 6.3, 8.9, 0, 13, [1.1, 1.05, 0.98]],
      ],
      drive: [6.3, 8.6],
      walk: 'tiles',
      wc: [1.2, 1.05, 0.9],
      bush: [[3.7, 1.1, 0.95, 1.35, 0.7]],
      pots: [[4.3, 4.0, 0.8, 1]],
    },
  ],
  [
    10.4,
    {
      // pared rosa y portón azul al fondo, rejas negras, árboles amarillos en la vereda
      parts: [
        {
          u: [0.2, 3.0],
          set: 4.3,
          c: '#a84a45',
          side: '#a84a45',
          roof: ['front', {lum: 0.36, noside: 1}],
          ops: [['gar', 0.5, 0.2, 2.2, 2.2, {t: 'panel', c: '#dedad0'}]],
        },
        {
          u: [3.0, 7.3],
          set: 4.0,
          c: '#d2c3a4',
          side: '#c9b998',
          roof: ['front', {lum: 0.36}],
          ops: [
            ['win', 3.6, 0.95, 1.6, 1.3, {fr: MADo, rej: 1}],
            ['door', 5.9, 0.2, 0.95, 2.1, {c: MADo}],
          ],
        },
      ],
      walls: [
        [7.3, 7.45, 4, 13, 2.6, '#cdbd9c'],
        [10.24, 10.38, 0.3, 13, 2.3, '#dcd8cc'],
      ],
      extra(B, h) {
        B.box('metal', 7.5, 10.2, 0.2, 2.1, 9.5, 9.56, h.hx('#1f5fa8'), 'f');
        for (let i = 0; i < 9; i++)
          B.box('metal', 7.5 + i * 0.3, 7.53 + i * 0.3, 0.2, 2.1, 9.47, 9.5, h.hx('#184d88'), 'flr');
      },
      f: [
        ['bars', 0.1, 7.2, {lo: 0.42, lc: '#6a4a34', h: 1.7}],
        ['gate', 7.4, 10.1, {h: 1.75}],
      ],
      p: [[7.15, 0.3, 1.9, '#c9b998', {}]],
      lawn: [[3.0, 7.1, 0.3, 3.9]],
      floor: [
        ['concrete', 0.3, 3.0, 0.2, 4.3],
        ['concrete', 7.4, 10.2, 0, 13, [1.08, 1.05, 1]],
      ],
      drive: [7.4, 10.1],
      walk: 'tiles',
      wc: [1.12, 1.0, 0.88],
      bush: [
        [4.4, 1.2, 0.9, 1.4, 0.6],
        [6.6, 3.2, 0.6, 1.0, 0.5, 'fern'],
      ],
    },
  ],
  [
    9.8,
    {
      // piedra laja, dos altillos, murete curvo de piedra con rejas; la última antes de la vuelta
      parts: [
        {
          u: [0.1, 7.0],
          set: 4.4,
          m: 'piedra',
          c: '#f2e6cc',
          side: '#c3b28f',
          roof: ['front', {hue: 0.03, lum: 0.32, sat: 0.4}],
          ops: [
            ['win', 1.0, 0.85, 1.7, 1.35, {rej: 1, fr: MADo, leaves: 3}],
            ['win', 3.6, 0.95, 1.5, 1.25, {rej: 1, fr: MADo}],
            ['door', 5.6, 0.2, 0.95, 2.1, {c: '#33201a'}],
          ],
        },
        {
          u: [7.0, 9.7],
          set: 5.0,
          h: 2.62,
          m: 'piedra',
          c: '#efe2c8',
          side: '#a84a45',
          roof: ['front', {hue: 0.03, lum: 0.32, sat: 0.4, run: 3.8, p: 0.34}],
          ops: [['hole', 7.2, 0.2, 2.3, 2.25, {c: '#8d8068', dp: 5}]],
        },
      ],
      alt: [
        [1.6, 3.7, 6.6, 3.55, '#d9cba8'],
        [7.4, 9.4, 6.8, 3.45, '#d9cba8'],
      ],
      extra(B, h) {
        const n = 9;
        for (let i = 0; i < n; i++) {
          const a = i / n,
            b = (i + 1) / n,
            D = t => 0.15 + 1.5 * Math.pow(1 - t, 2);
          const u0 = 0.2 + 6.6 * a,
            u1 = 0.2 + 6.6 * b;
          const z0 = -D(a),
            z1 = -D(b),
            c = [1.05, 0.98, 0.84];
          B.quad('piedra', [u0, 0.1, z0], [u1, 0.1, z1], [u1, 0.62, z1], [u0, 0.62, z0], c);
          B.quad('piedra', [u1, 0.1, z1 - 0.25], [u0, 0.1, z0 - 0.25], [u0, 0.62, z0 - 0.25], [u1, 0.62, z1 - 0.25], c);
          B.quad(
            'concrete',
            [u0, 0.62, z0],
            [u1, 0.62, z1],
            [u1, 0.62, z1 - 0.25],
            [u0, 0.62, z0 - 0.25],
            [1.1, 1.05, 0.92],
          );
          const k = Math.round((u1 - u0) / 0.13);
          for (let j = 0; j < k; j++) {
            const t = j / k,
              u = u0 + (u1 - u0) * t,
              z = -(z0 + (z1 - z0) * t) + 0.12;
            B.box('metal', u - 0.008, u + 0.008, 0.62, 1.25, z - 0.008, z + 0.008, h.hx('#1d3a2a'), 'fblr');
          }
          B.quad(
            'metal',
            [u0, 1.12, z0 - 0.11],
            [u1, 1.12, z1 - 0.11],
            [u1, 1.15, z1 - 0.11],
            [u0, 1.15, z0 - 0.11],
            h.hx('#1d3a2a'),
          );
          B.quad(
            'metal',
            [u1, 1.12, z1 - 0.13],
            [u0, 1.12, z0 - 0.13],
            [u0, 1.15, z0 - 0.13],
            [u1, 1.15, z1 - 0.13],
            h.hx('#1d3a2a'),
          );
        }
      },
      f: [['gate', 7.0, 9.4, {h: 1.75}]],
      p: [
        [6.75, 0.3, 1.0, '#c3b28f', {m: 'piedra'}],
        [9.4, 0.4, 2.1, '#bda984', {met: 1.35, m: 'piedra'}],
      ],
      lawn: [[0.2, 5.4, 1.2, 4.3]],
      floor: [
        ['tiles', 5.4, 7.0, 0.3, 4.4, [1, 0.9, 0.8]],
        ['concrete', 7.0, 9.6, 0, 5],
      ],
      drive: [7.0, 9.4],
      walk: 'tiles',
      wc: [1.25, 1.05, 0.85],
      ant: [[1.3, 5]],
      chim: [[4.6, 6, 3.4, 4.6, '#c3b28f']],
    },
  ],
];

// ---------- vereda NORESTE ----------
export const NE2 = [
  [
    10.0,
    {
      // crema con tejas, portón de madera en la cochera y rejita blanca
      parts: [
        {
          u: [0.2, 3.0],
          set: 4.6,
          c: '#e8dcae',
          side: '#e4e0d4',
          h: 2.6,
          roof: ['front', {lum: 0.4, run: 4, p: 0.34}],
          ops: [['gar', 0.5, 0.2, 2.2, 2.15, {t: 'panel', c: '#a0562c'}]],
        },
        {
          u: [3.0, 9.9],
          set: 3.6,
          c: '#e8d9a4',
          side: '#e4dcc0',
          roof: ['front', {lum: 0.4}],
          ops: [
            ['win', 3.5, 0.95, 1.4, 1.25, {rej: 1, rejC: W, fr: W}],
            ['door', 5.5, 0.2, 0.95, 2.1, {c: '#5d2a16'}],
            ['win', 7.5, 0.95, 1.3, 1.25, {rej: 1, rejC: W, fr: W, open: 0.2}],
          ],
        },
      ],
      alt: [[7.8, 9.8, 5.6, 3.7, '#e8c89a']],
      extra(B, h) {
        B.box('paint', 9.0, 9.75, 1.75, 2.25, 3.32, 3.6, h.hx('#dedcd6'), 'fblrtu');
        B.box('dark', 9.08, 9.44, 1.8, 2.2, 3.31, 3.32, [1, 1, 1], 'f');
        B.box('paint', 6.75, 6.95, 1.7, 1.95, 3.5, 3.6, h.hx('#d8b25a'), 'flrtu');
      },
      f: [
        ['gate', 0.4, 3.0, {c: '#e8e6e0', h: 1.45, st: 0.16, r: 0.018}],
        ['bars', 3.4, 9.9, {c: '#e8e6e0', lo: 0.12, lc: '#d8d0b8', h: 1.2, st: 0.16, r: 0.018}],
      ],
      p: [
        [-0.02, 0.42, 2.0, '#8a4030', {met: 1.4, m: 'brick'}],
        [3.05, 0.32, 0.85, '#cfc6ae', {box: 1}],
      ],
      lawn: [
        [3.3, 5.2, 0.2, 3.5],
        [6.7, 9.9, 0.2, 3.5],
      ],
      floor: [
        ['canto', 0.3, 3.1, 0, 4.6],
        ['concrete', 5.3, 6.6, 0, 3.6, [0.9, 0.88, 0.84]],
      ],
      drive: [0.4, 3.0],
      dm: 'canto',
      walk: 'concrete',
      wc: [0.95, 0.93, 0.9],
      pots: [[9.2, 2.2, 0.9, 1]],
    },
  ],
  [
    10.4,
    {
      // ladrillo oscuro, frontón de madera sobre el porche, portón blanco de rombos, ventanal con marco blanco
      parts: [
        {
          u: [0.2, 3.0],
          set: 4.6,
          c: '#6f655c',
          h: 2.65,
          roof: ['front', {lum: 0.42, run: 4, p: 0.32}],
          ops: [['gar', 0.4, 0.2, 2.5, 2.15, {t: 'roll', c: '#e6e4de'}]],
        },
        {
          u: [3.0, 7.0],
          set: 3.6,
          m: 'piedra',
          c: '#a59a8c',
          side: '#8f8578',
          dep: 9,
          roof: ['gable', {p: 0.26, lum: 0.42, gm: 'wood', gc: '#5a3420', dep: 7}],
          ops: [['hole', 3.6, 0.2, 2.9, 2.25, {c: '#a3978a', dp: 1.3, in: '#6b3a1c'}]],
        },
        {
          u: [7.0, 10.3],
          set: 3.9,
          m: 'brick',
          c: '#6b5a50',
          side: '#e4e2da',
          roof: ['front', {lum: 0.42}],
          ops: [['win', 7.5, 0.85, 2.3, 1.25, {fr: W, open: 0.35}]],
        },
      ],
      extra(B, h) {
        for (let i = 0; i < 4; i++) {
          const a = 0.5 + i * 0.6,
            b = a + 0.55;
          for (let j = 0; j < 4; j++) {
            const y0 = 0.45 + j * 0.45,
              y1 = y0 + 0.45,
              m = (a + b) / 2;
            B.tube(
              'metal',
              [
                [a, y0, -4.55],
                [m, y0 + 0.225, -4.55],
                [a, y1, -4.55],
              ],
              0.009,
              h.hx('#2a2c2e'),
              4,
            );
            B.tube(
              'metal',
              [
                [b, y0, -4.55],
                [m, y0 + 0.225, -4.55],
                [b, y1, -4.55],
              ],
              0.009,
              h.hx('#2a2c2e'),
              4,
            );
          }
        }
        const w = h.hx('#efece4');
        B.box('paint', 7.25, 10.05, 0.62, 0.8, 3.55, 3.9, w, 'ftlru');
        B.box('paint', 7.25, 10.05, 2.14, 2.3, 3.55, 3.9, w, 'ftlru');
        for (const u of [7.25, 9.9]) B.box('paint', u, u + 0.16, 0.8, 2.14, 3.6, 3.9, w, 'flr');
        for (const u of [3.2, 6.8])
          B.box('piedra', u - 0.16, u + 0.16, 0.2, 2.72, 2.6, 2.95, [0.75, 0.7, 0.63], 'fblr');
        h.roofGable(2.8, 7.2, 2.3, 2.0, 2.72, 0.26, {lum: 0.42});
        B.quad('wood', [2.95, 2.72, -2.42], [7.05, 2.72, -2.42], [5, 3.24, -2.42], [5, 3.24, -2.42], h.hx('#5a3420'));
      },
      walls: [[10.2, 10.38, 0.3, 3.9, 2.0, '#dcd9d0']],
      f: [['bars', 0.2, 10.1, {c: '#27402f', lo: 0.06, lc: '#9a958a', h: 1.35, st: 0.15, r: 0.008}]],
      p: [
        [3.0, 0.75, 0.95, '#8a5a42', {m: 'brick', box: 1, dp: 0.35}],
        [-0.02, 0.2, 2.0, '#c9c4b6', {}],
      ],
      lawn: [
        [3.1, 6.4, 0.3, 2.6],
        [7.3, 10.2, 0.3, 3.8],
      ],
      floor: [
        ['concrete', 0.3, 3.0, 0, 4.6, [0.7, 0.7, 0.7]],
        ['concrete', 6.4, 7.3, 0, 3.6, [0.7, 0.7, 0.7]],
        ['tiles', 3.0, 7.0, 2.6, 3.6, [0.6, 0.55, 0.5]],
      ],
      drive: [0.4, 2.9],
      walk: 'concrete',
      wc: [0.78, 0.77, 0.75],
      bush: [[8.4, 2.0, 1.1, 0.9, 0.8]],
      pots: [
        [6.9, 2.5, 0.8, 0],
        [5.9, 2.5, 0.7, 0],
      ],
    },
  ],
  [
    11.0,
    {
      // blanca, bow de ladrillo con ventana de marco inclinado, altillo, rosales y rejas grises
      parts: [
        {
          u: [0.2, 1.8],
          set: 6.2,
          c: '#dcdad2',
          h: 2.9,
          roof: ['front', {lum: 0.38, noside: 1, run: 3}],
          ops: [['door', 0.5, 0.2, 1.0, 2.1, {c: '#2a2624'}]],
        },
        {
          u: [1.8, 7.4],
          set: 4.0,
          c: '#e9e7e0',
          side: '#d2cfc6',
          roof: ['front', {lum: 0.38}],
          ops: [['win', 3.4, 0.95, 1.6, 1.3, {fr: '#9a9c9e', ...persiana(1, '#a9abad')}]],
        },
        {
          u: [7.4, 10.9],
          set: 4.3,
          m: 'brick',
          c: '#8a4636',
          side: '#e4e2da',
          roof: ['front', {lum: 0.38}],
          ops: [['win', 8.0, 0.9, 1.7, 1.35, {fr: W, open: 0.4}]],
        },
      ],
      alt: [[6.4, 8.7, 6.4, 3.6, '#e6e3da']],
      extra(B, h) {
        const w = h.hx('#efece4'),
          q = (a, b, c, d) => B.quad('paint', a, b, c, d, w);
        q([7.7, 0.75, -3.85], [10.0, 0.75, -3.85], [9.8, 0.92, -4.3], [7.95, 0.92, -4.3]);
        q([7.95, 2.22, -4.3], [9.8, 2.22, -4.3], [10.0, 2.5, -3.85], [7.7, 2.5, -3.85]);
        q([7.7, 2.5, -3.85], [7.7, 0.75, -3.85], [7.95, 0.92, -4.3], [7.95, 2.22, -4.3]);
        q([10.0, 0.75, -3.85], [10.0, 2.5, -3.85], [9.8, 2.22, -4.3], [9.8, 0.92, -4.3]);
      },
      f: [
        ['bars', 1.9, 10.6, {c: '#a7a9ac', lo: 0.14, lc: '#9a4030', h: 1.4, r: 0.011}],
        ['gate', 0.6, 1.9, {c: '#a7a9ac', h: 1.45, r: 0.011}],
      ],
      p: [
        [-0.05, 0.62, 2.1, '#b9b6ac', {met: 1.45}],
        [2.0, 0.55, 0.85, '#5a4038', {m: 'brick', box: 1, dp: 0.3}],
        [10.55, 0.42, 0.8, '#c9b89a', {m: 'piedra'}],
      ],
      lawn: [[2.0, 10.5, 0.3, 3.9]],
      floor: [['concrete', 0.5, 2.0, 0, 6.2, [0.62, 0.62, 0.64]]],
      drive: [0.4, 2.6],
      walk: 'tiles',
      wc: [1.35, 1.12, 0.85],
      bush: [
        [3.6, 1.6, 0.6, 1.1, 0.6],
        [5.6, 1.1, 0.7, 0.75, 0.5],
        [8.1, 1.4, 0.75, 1.4, 0.7],
        [4.6, 3.0, 0.35, 1.5, 0.35, 'geranio'],
        [6.9, 2.6, 0.4, 1.5, 0.35, 'geranio'],
      ],
      hedge: [[7.2, 10.2, 0.55, 0.75, 0.3]],
    },
  ],
  [
    8.6,
    {
      // piedra clara, techo largo, porche hundido de piso rojo y portones de madera tallada, sin reja
      parts: [
        {
          u: [0.1, 3.3],
          set: 3.4,
          m: 'piedra',
          c: '#f0e6d2',
          side: '#e0dcd0',
          roof: ['front', {lum: 0.36, noside: 1}],
          ops: [['gar', 0.4, 0.2, 2.6, 2.3, {t: 'panel', c: '#cf8a48'}]],
        },
        {
          u: [3.3, 8.5],
          set: 5.2,
          m: 'piedra',
          c: '#efe4ce',
          side: '#d5c9ae',
          dep: 7,
          ops: [
            ['win', 4.6, 0.75, 1.9, 1.5, {fr: MADo, ...persiana(0.9, '#6b3d20')}],
            ['door', 7.0, 0.2, 0.95, 2.1, {c: '#8a4d22'}],
          ],
        },
      ],
      alt: [
        [1.0, 2.9, 6.0, 3.6, '#e9e4d6'],
        [6.0, 8.0, 6.2, 3.6, '#d9c9a4'],
      ],
      extra(B, h) {
        h.roofFront(3.3, 8.55, 2.8, 2.72, 4.8, 0.38, {lum: 0.36});
        for (const u of [3.45, 6.6, 8.3])
          B.box('piedra', u - 0.18, u + 0.18, 0.2, 2.72, 3.3, 3.66, [0.95, 0.9, 0.8], 'fblr');
        B.box('wood', 3.3, 8.5, 2.56, 2.74, 3.36, 3.52, h.hx('#5a3018'), 'fbu');
        B.quad('wood', [3.3, 2.7, -3.4], [3.3, 2.7, -5.2], [8.5, 2.7, -5.2], [8.5, 2.7, -3.4], h.hx('#8a5a34'));
        B.quad('dark', [1, 2.7, -3.4], [1, 2.7, -3.41], [1.1, 2.7, -3.41], [1.1, 2.7, -3.4], [1, 1, 1]);
      },
      lawn: [
        [3.4, 5.6, 0.2, 3.2],
        [6.6, 8.0, 0.2, 3.2],
      ],
      floor: [
        ['redtile', 0.2, 3.4, 0, 3.4, [1.1, 0.8, 0.72]],
        ['redtile', 3.3, 8.5, 3.2, 5.2, [1.1, 0.8, 0.72]],
        ['redtile', 5.6, 6.6, 0, 3.3, [1.1, 0.8, 0.72]],
      ],
      drive: [0.4, 3.1],
      dm: 'redtile',
      walk: 'concrete',
      wc: [1.05, 1.02, 0.97],
      bush: [[8.0, 1.6, 0.6, 2.2, 0.6, 'fern']],
      p: [[8.0, 0.55, 2.0, '#c9b89a', {m: 'piedra', met: 1.4}]],
    },
  ],
  [
    9.9,
    {
      // pared crema con portón de madera de tres hojas en la línea municipal, rejas negras y palmeras al fondo
      parts: [
        {
          u: [0.3, 9.7],
          set: 4.4,
          m: 'piedra',
          c: '#d9cdb4',
          side: '#cbbd9c',
          roof: ['front', {lum: 0.36}],
          ops: [
            ['win', 4.2, 0.9, 2.0, 1.35, {fr: MADo, rej: 1}],
            ['door', 7.2, 0.2, 0.95, 2.1, {c: MADo}],
          ],
        },
        {
          u: [0.35, 3.2],
          set: 0.05,
          h: 2.85,
          c: '#d9c795',
          side: '#d2c08e',
          dep: 0.35,
          f: 'lrb',
          ops: [['gar', 0.6, 0.2, 2.35, 2.1, {t: 'panel', c: '#d08a3c'}]],
        },
      ],
      alt: [
        [1.2, 3.2, 6.6, 3.55, '#cfbd96'],
        [6.4, 8.4, 6.8, 3.55, '#d9cba8'],
      ],
      extra(B, h) {
        B.box('brick', 0.5, 3.05, 2.32, 2.55, -0.02, 0.06, [0.85, 0.62, 0.5], 'ftlru');
        B.box('concrete', 0.3, 3.25, 2.85, 2.92, 0, 0.45, [1.05, 1, 0.88], 'fblrtu');
      },
      f: [['bars', 3.3, 9.5, {lo: 0.42, lc: '#8a7a62', h: 1.75}]],
      p: [
        [-0.02, 0.36, 2.1, '#a4988a', {m: 'piedra', met: 1.4}],
        [9.5, 0.38, 1.9, '#cbbd9c', {}],
      ],
      lawn: [[3.4, 9.4, 0.3, 4.3]],
      floor: [['concrete', 0.4, 3.3, 0.4, 4.4]],
      drive: [0.4, 3.1],
      walk: 'concrete',
      wc: [0.92, 0.9, 0.86],
      bush: [
        [4.0, 1.0, 0.8, 1.3, 0.6],
        [8.4, 1.4, 0.9, 1.6, 0.7, 'fern'],
        [6.4, 0.9, 0.7, 1.1, 0.5],
      ],
      palm: [
        ['pindo', 7.6, 3.0, 1.15, 4.6],
        ['pindo', 8.8, 3.4, 1.0, 3.8],
      ],
    },
  ],
  [
    9.6,
    {
      // blanca, portón verde inglés con alero de teja, puerta y rejas verdes sobre zócalo blanco
      parts: [
        {
          u: [0.2, 2.9],
          set: 0.2,
          h: 2.28,
          c: '#e9e7e0',
          side: '#e9e7e0',
          dep: 5,
          roof: ['front', {lum: 0.42, ov: 0.35, run: 2.8, p: 0.26, hue: 0.03}],
          ops: [['gar', 0.35, 0.2, 2.4, 2.0, {t: 'roll', c: INGLES}]],
        },
        {
          u: [2.9, 9.5],
          set: 4.6,
          c: '#eceae3',
          side: '#dedcd4',
          roof: ['front', {lum: 0.38, hue: 0.05, sat: 0.38}],
          ops: [
            ['win', 3.8, 0.22, 1.7, 2.0, {fr: INGLES, sill: false, open: 0.5}],
            ['win', 7.1, 0.95, 1.9, 1.3, {rej: 1, rejC: W, fr: W, open: 0.2}],
          ],
        },
      ],
      alt: [[5.6, 7.9, 6.6, 3.6, '#eceae3']],
      walls: [[9.35, 9.5, 0.3, 4.6, 1.9, '#eceae3']],
      extra(B, h) {
        for (const u of [3.3, 6.3]) B.box('metal', u, u + 0.13, 1.9, 2.2, 4.46, 4.6, h.hx(N), 'flrtu');
      },
      f: [['bars', 3.0, 9.0, {c: INGLES, lo: 0.1, lc: '#eceae3', h: 1.6}]],
      p: [[9.05, 0.5, 2.05, '#c9c6bc', {box: 1, met: 1.45}]],
      floor: [['canto', 2.9, 9.4, 0.1, 4.6]],
      drive: [0.4, 2.8],
      walk: 'concrete',
      wc: [0.86, 0.85, 0.83],
      pots: [
        [4.0, 3.6, 0.9, 1],
        [6.0, 3.9, 1.1, 1],
        [8.6, 1.6, 1.2, 1],
      ],
    },
  ],
  [
    11.2,
    {
      // ladrillo oscuro, ventana de madera con marco crema, rejas negras con lanzas doradas; termina en la vuelta
      parts: [
        {
          u: [0.2, 3.0],
          set: 4.4,
          c: '#cfc7b6',
          h: 2.65,
          roof: ['front', {lum: 0.44, hue: 0.035, run: 3.8, p: 0.34}],
          ops: [['gar', 0.4, 0.2, 2.3, 2.15, {t: 'roll', c: '#131416'}]],
        },
        {
          u: [3.0, 5.6],
          set: 4.6,
          c: '#d6cdb8',
          roof: ['front', {lum: 0.44, hue: 0.035, noside: 1}],
          ops: [['win', 3.5, 0.9, 1.6, 1.35, {fr: '#a9abad', ...persiana(1, '#a9abad')}]],
        },
        {
          u: [5.6, 10.4],
          set: 4.0,
          m: 'brick',
          c: '#5d4438',
          side: '#b9b09c',
          roof: ['front', {lum: 0.44, hue: 0.035}],
          ops: [['win', 7.0, 0.85, 2.2, 1.4, {fr: '#8a3f1c', leaves: 4, open: 0.1, grid: 3}]],
        },
      ],
      extra(B, h) {
        const w = h.hx('#e6dcc0');
        B.box('paint', 6.72, 9.48, 0.62, 0.85, 3.82, 4.0, w, 'ftlru');
        B.box('paint', 6.72, 9.48, 2.25, 2.44, 3.82, 4.0, w, 'ftlru');
        for (const u of [6.72, 9.22]) B.box('paint', u, u + 0.26, 0.85, 2.25, 3.82, 4.0, w, 'flr');
        for (let u = 0.5; u < 10.2; u += 0.25) B.cyl('metal', u, -0.1, 1.72, 1.84, 0.022, 0.002, h.hx('#c79a3c'), 5);
      },
      f: [
        ['bars', 3.2, 10.2, {lo: 0.1, lc: '#6a5a4a', h: 1.7}],
        ['gate', 0.4, 3.1, {h: 1.7}],
      ],
      p: [
        [-0.02, 0.42, 2.1, '#cfcbc0', {met: 1.4}],
        [3.3, 0.6, 0.9, '#5d4438', {m: 'brick', box: 1, dp: 0.3}],
      ],
      lawn: [[3.2, 10.2, 0.3, 3.9]],
      floor: [['concrete', 0.3, 3.1, 0, 4.4, [0.95, 0.93, 0.88]]],
      drive: [0.4, 3.0],
      walk: 'concrete',
      wc: [1.0, 0.97, 0.92],
      bush: [[7.8, 2.4, 1.1, 1.3, 0.8, 'fern']],
    },
  ],
];
