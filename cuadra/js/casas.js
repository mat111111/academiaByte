// CASAS: los datos de cada frente.
// "u" son metros desde el borde izquierdo del lote mirando desde la calle; "set" es el retiro desde la línea municipal.
// parts = cuerpos de la casa · ops = aberturas [tipo, u, altura, ancho, alto, opciones] · f = rejas y muretes · p = pilares
const W = '#e6e4dc',
  N = '#0f0f10',
  V = '#24402f',
  MAD = '#8a4d22',
  MADo = '#5d3018';
const persiana = (q, c = '#c9c5b8') => ({roll: q, rollC: c});

// ---------- vereda SUDOESTE (el lado de la casa), de la esquina sudeste hacia la esquina ----------
export const CASAS_SO = [
  [
    10,
    {
      // malla verde y ladrillo, con el pino enorme adelante
      parts: [
        {
          u: [0.2, 6],
          set: 4.2,
          m: 'brick',
          c: '#d8c8bc',
          side: '#cfc6b4',
          roof: ['front', {lum: 0.4}],
          ops: [
            ['win', 1.0, 0.95, 2.2, 1.3, {rej: 1, fr: MADo}],
            ['door', 4.4, 0.2, 1, 2.1, {c: MADo}],
          ],
        },
        {
          u: [6, 9.9],
          set: 3.2,
          h: 2.55,
          c: '#b9a98e',
          roof: ['front', {run: 3.6, lum: 0.42, p: 0.32}],
          ops: [['hole', 6.5, 0.2, 3.1, 2.2, {c: '#a08d74', dp: 4.5}]],
        },
      ],
      alt: [[2, 4.4, 6.2, 3.6, W]],
      f: [
        ['mesh', 0.1, 6.2, {c: '#1f6a3c', h: 1.75, lo: 0}],
        ['mesh', 6.3, 9.8, {c: '#1f6a3c', h: 1.8, lo: 0}],
      ],
      lawn: [[0.1, 6.1, 0.2, 4.2]],
      floor: [['concrete', 6.2, 9.9, 0, 3.4]],
      drive: [6.3, 9.8],
      walk: 'tiles',
      wc: [1.15, 1.05, 0.95],
      bush: [[1, 3.7, 0.6, 0.8, 0.4]],
    },
  ],
  [
    9.9,
    {
      // blanca, frontón ancho con viga oscura, rejas ROJAS sobre murete blanco
      parts: [
        {
          u: [0.2, 4.4],
          set: 4.4,
          c: W,
          base: [1.2, 'brickw', '#6b4a38'],
          roof: ['front', {lum: 0.4}],
          ops: [['win', 0.9, 0.95, 2.3, 1.35, {...persiana(0.75, '#eceae4'), rej: 0}]],
        },
        {
          u: [4.4, 9.7],
          set: 3.7,
          c: W,
          roof: ['gable', {p: 0.3, lum: 0.4, gm: 'wood', gc: '#4a2d1c', dep: 8.4}],
          ops: [
            ['hole', 4.9, 0.2, 1.9, 2.2, {c: '#a89c8c', dp: 1.6, in: MADo}],
            ['win', 7.4, 0.9, 1.5, 1.3, {rej: 1, rejC: '#a11d1d', fr: MAD}],
          ],
        },
      ],
      alt: [[1.2, 3.6, 6.4, 3.7, W]],
      f: [
        ['bars', 0.1, 6.3, {c: '#b01f1f', lc: '#e8e6e0', lo: 0.62, h: 1.5}],
        ['gate', 6.4, 9.3, {c: '#b01f1f', h: 1.6}],
      ],
      p: [[9.35, 0.55, 2.15, '#dcdad2', {met: 1.35}]],
      lawn: [[0.1, 6.2, 0.2, 3.6]],
      floor: [
        ['redtile', 4.5, 6.4, 0.2, 4],
        ['concrete', 6.4, 9.4, 0, 3.8],
      ],
      drive: [6.4, 9.3],
      walk: 'tiles',
      wc: [1.15, 1.05, 0.95],
      bush: [
        [1.2, 1.2, 0.6, 1, 0.5],
        [4, 0.8, 0.8, 1.1, 0.5, 'fern'],
        [5.6, 1.2, 0.5, 0.9, 0.5],
      ],
    },
  ],
  [
    9.6,
    {
      // piedra, con torre de dos pisos a la derecha y rejas horizontales negras
      parts: [
        {
          u: [0.2, 5.9],
          set: 4.0,
          m: 'piedra',
          c: '#ffffff',
          side: '#cdbd9d',
          roof: ['front', {lum: 0.42}],
          ops: [['win', 1.2, 0.85, 2.7, 1.4, {rej: 1, fr: MADo, leaves: 3}]],
        },
        {
          u: [5.9, 9.5],
          set: 4.3,
          h: 5.3,
          m: 'piedra',
          c: '#ffffff',
          side: '#d8d5cb',
          dep: 6.5,
          roof: ['flat', {edge: 1, c: '#a9533a'}],
          ops: [
            ['door', 6.1, 0.2, 0.95, 2.15, {c: '#5a1f14'}],
            ['gar', 7.3, 0.2, 2.0, 2.2, {t: 'panel', c: '#5a1f14'}],
            ['win', 6.7, 3.55, 2.0, 1.1, {...persiana(1, '#3a2418'), fr: MADo}],
          ],
        },
      ],
      extra(B, h) {
        h.roofFront(5.8, 9.6, 3.3, 2.75, 1.1, 0.42, {lum: 0.42});
        h.wall('plaster', 3.4, 5.9, 3.3, 5.2, 6.6, [], h.hx('#d9d7cf'));
        B.box('plaster', 3.4, 5.9, 3.3, 5.2, 6.6, 9, h.hx('#d9d7cf'), 'lrbt');
        h.bars(3.5, 5.8, 5.2, 6.0, 6.6, h.hx(N));
      },
      f: [
        ['rail', 0.1, 6.6, {h: 1.6, lo: 0.12}],
        ['rail', 6.8, 9.4, {h: 1.6, lo: 0}],
      ],
      p: [[0, 0.5, 2.1, '#cfcdc5', {met: 1.35}]],
      lawn: [[0.2, 6.6, 0.2, 4]],
      floor: [['concrete', 6.7, 9.5, 0, 4.3]],
      drive: [6.8, 9.4],
      walk: 'tiles',
      wc: [1.15, 1.05, 0.95],
      bush: [
        [1.0, 0.9, 0.55, 1.1, 0.45, 'fern'],
        [4.8, 3.5, 0.6, 0.7, 0.4],
      ],
    },
  ],
  [
    10.4,
    {
      // blanca de techo negro de chapa con porche a dos aguas
      parts: [
        {
          u: [0.6, 5.0],
          set: 4.4,
          m: 'brickw',
          c: '#f4f2ec',
          roof: ['metal', {p: 0.3, run: 4.4}],
          ops: [['win', 1.3, 0.95, 2.7, 1.2, {...persiana(1, '#4a3020'), fr: MADo}]],
        },
        {
          u: [5.0, 8.3],
          set: 3.9,
          c: '#f0eee7',
          h: 2.62,
          roof: ['gablem', {p: 0.28, dep: 7}],
          ops: [['hole', 5.5, 0.2, 2.4, 2.3, {c: '#e6dfd4', dp: 1.6, in: '#7d2c1c'}]],
        },
      ],
      walls: [[8.5, 8.65, 3.5, 12, 2.6, '#cfae5e']],
      f: [
        ['gate', 0.3, 4.9, {h: 1.75}],
        ['gate', 4.9, 8.3, {h: 1.75}],
        ['gate', 8.4, 9.9, {h: 1.8}],
      ],
      p: [[9.95, 0.42, 2.1, '#dddbd3', {met: 1.3}]],
      lawn: [
        [0.2, 5.3, 0.1, 4.3],
        [7.0, 8.3, 0.1, 3.8],
      ],
      floor: [
        ['redtile', 5.4, 6.9, 0, 4.2],
        ['concrete', 8.4, 8.9, 0, 8],
        ['concrete', 9.4, 9.9, 0, 8],
      ],
      drive: [8.4, 9.9],
      walk: 'tiles',
      wc: [1.2, 1.08, 0.95],
      bush: [[7.9, 0.8, 0.35, 1.0, 0.35]],
      extra(B, h) {
        h.bars(8.7, 9.9, 0.2, 1.9, 7, h.hx('#d8d8d2'));
      },
    },
  ],
  [
    9.9,
    {
      // clara, techo gris, palmera fénix adelante; entrada con portón blanco y verde
      parts: [
        {u: [0, 1.6], set: 3.4, h: 2.5, c: '#d9bf77', roof: ['gablem', {c: '#8f9294', p: 0.34, dep: 5}], ops: []},
        {
          u: [1.8, 7.2],
          set: 5,
          c: '#e3e1d8',
          base: [0.9, 'brick', '#bfa79a'],
          roof: ['metal', {c: '#6f7376', p: 0.26, run: 4.2}],
          ops: [
            ['win', 2.4, 0.95, 1.6, 1.3, {...persiana(0.8, '#5a3a22')}],
            ['win', 5.0, 0.95, 1.5, 1.3, {...persiana(0.9, '#5a3a22')}],
          ],
        },
      ],
      extra(B, h) {
        B.box('plaster', 2.6, 6.2, 3.4, 5.4, 8.6, 13, h.hx('#e9e7e0'), 'fblr');
        h.roofFront(2.4, 6.4, 8.2, 5.4, 2.6, 0.34, {lum: 0.4});
        h.gwindow({u: 3.4, y: 4.1, w: 1.6, h: 0.9, roll: 1, rollC: h.hx('#5a3a22'), fr: h.hx(W)}, 8.6, 0.02);
        for (let u = 7.35; u < 9.5; u += 0.17) {
          B.box('paint', u, u + 0.09, 0.3, 1.65, 4.5, 4.53, h.hx('#e9e7e0'), 'fb');
        }
        for (const y of [0.35, 0.9, 1.55]) B.box('metal', 7.3, 9.5, y, y + 0.06, 4.53, 4.58, h.hx('#1d3a2c'), 'fbtu');
        B.box('metal', 7.2, 9.6, 2.5, 2.62, 3.4, 9, h.hx('#8f9294'), 'fblrtu');
        for (const u of [7.3, 9.5]) B.box('metal', u - 0.04, u + 0.04, 0.2, 2.5, 3.5, 3.58, h.hx(W), 'fblr');
      },
      f: [['low', 0.2, 7.2, {lo: 0.12, lc: '#b5652f'}]],
      walls: [[9.6, 9.75, 0, 4.6, 1.7, '#a9a69c']],
      p: [[0, 0.5, 1.1, '#b9b6ac', {box: 1}]],
      lawn: [[0.3, 7.2, 0.2, 5]],
      floor: [['tiles', 7.3, 9.5, 0, 9]],
      drive: [7.3, 9.4],
      walk: 'concrete',
      dm: 'tiles',
      wc: [1.15, 1.05, 0.95],
      palm: [['fenix', 2.7, 2.0, 1.0, 1.1]],
    },
  ],
  [
    10.2,
    {
      // zócalo de piedra, dos torres blancas y rejas verdes
      parts: [
        {
          u: [0.5, 7.1],
          set: 4.0,
          m: 'piedra',
          c: '#ffffff',
          side: '#dcdad2',
          roof: ['front', {lum: 0.42}],
          ops: [
            ['win', 1.1, 0.75, 2.2, 1.6, {rej: 1, fr: MADo, ...persiana(0.5, '#3a2a1e')}],
            ['win', 4.2, 0.8, 2.3, 1.5, {rej: 1, fr: MADo, ...persiana(0.6, '#3a2a1e')}],
          ],
        },
        {
          u: [7.1, 10.1],
          set: 3.7,
          h: 5.15,
          c: '#eae8e1',
          dep: 6,
          roof: ['flat', {edge: 1, c: '#a9533a'}],
          ops: [
            ['hole', 7.4, 0.2, 2.4, 2.25, {c: '#5c4c3c', dp: 1.4, in: MADo}],
            ['win', 7.7, 3.35, 1.7, 1.2, {...persiana(1, '#3b2417'), fr: MADo}],
          ],
        },
      ],
      alt: [[0.9, 3.5, 5.6, 3.7, '#efede6']],
      extra(B, h) {
        h.roofFront(6.9, 10.2, 2.9, 2.72, 1.0, 0.4, {lum: 0.42});
        h.bars(7.4, 9.8, 0.2, 2.4, 3.6, h.hx('#22301f'), 0.13);
      },
      f: [
        ['bars', 0.2, 6.9, {c: V, lo: 0.28, lc: '#d9d7cf', h: 1.75}],
        ['gate', 6.9, 9.6, {c: V, h: 1.8}],
      ],
      p: [[9.7, 0.52, 2.15, '#e4e2da', {met: 1.4}]],
      lawn: [[0.2, 7.2, 0.2, 4]],
      floor: [['tiles', 7.2, 9.7, 0, 3.8]],
      drive: [7.0, 9.6],
      dm: 'tiles',
      walk: 'tiles',
      wc: [1.0, 1.0, 1.02],
      bush: [
        [0.7, 1.2, 0.6, 1.2, 0.5, 'fern'],
        [1.4, 0.9, 0.5, 0.8, 0.4],
      ],
      ant: [[8, 6]],
    },
  ],
  [
    10.1,
    {
      // piedra, portón doble de madera y toda la vereda de canto rodado
      parts: [
        {
          u: [0.2, 3.7],
          set: 4.3,
          m: 'piedra',
          c: '#ffffff',
          side: '#e2e0d8',
          roof: ['front', {lum: 0.4, noside: 1}],
          ops: [['win', 1.5, 0.95, 1.45, 1.2, {rej: 1, fr: MADo, rejC: '#2e2018'}]],
        },
        {
          u: [3.7, 7.5],
          set: 3.7,
          m: 'piedra',
          c: '#ffffff',
          side: '#d8c8a4',
          roof: ['front', {lum: 0.4, noside: 1}],
          ops: [['win', 4.6, 0.95, 1.9, 1.2, {rej: 1, fr: MADo, rejC: '#2e2018', leaves: 3}]],
        },
        {
          u: [7.5, 10.0],
          set: 4.4,
          m: 'piedra',
          c: '#ffffff',
          side: '#d8c8a4',
          roof: ['front', {lum: 0.4, ov: 1.1, noside: 1}],
          ops: [['gar', 7.65, 0.2, 2.2, 2.3, {t: 'panel', c: '#8a4a1c'}]],
        },
      ],
      alt: [
        [6.4, 9.0, 6.0, 3.7, '#c69a4c'],
        [2.3, 4.6, 6.2, 3.7, W],
      ],
      floor: [['canto', 0, 10.1, 0, 4.4]],
      extra(B, h) {
        h.lawn(0.2, 6.6, 1.3, 3.7, 0.215, {lush: 1});
      },
      drive: [4.8, 10],
      drive2: [0, 4.7],
      dm: 'canto',
      walk: 'canto',
      wc: [1, 1, 1],
      verge: 'canto',
    },
  ],
  [
    9.7,
    {
      // la casa: ocre, postigos blancos, portón claro de madera y entrada de cemento rojo
      hueca: 1,
      mia: 1, // su interior existe: lo construye interior.js
      parts: [
        {
          u: [0.1, 2.7],
          set: 4.9,
          c: '#cfcdc6',
          side: '#b98f4a',
          roof: ['front', {lum: 0.41, noside: 1}],
          ops: [['win', 0.6, 0.95, 1.35, 1.3, {...persiana(1, '#8d7a62'), fr: '#9a8f80'}]],
        },
        {
          u: [2.7, 7.1],
          set: 3.7,
          c: '#b98f4a',
          base: [0.42, 'plaster', '#5f4d2c'],
          roof: ['front', {lum: 0.41, ov: 0.6}],
          ops: [['win', 4.35, 0.98, 1.5, 1.25, {shut: 1, open: 0.25, fr: W}]],
        },
        {
          u: [7.1, 9.65],
          set: 5.5,
          h: 2.62,
          c: '#b98f4a',
          side: '#8fada8',
          dep: 7,
          ops: [['gar', 7.25, 0.2, 2.25, 2.2, {t: 'slat', c: '#b59a72'}]],
        },
      ],
      alt: [[0.5, 2.6, 5.8, 3.7, '#c08f3e']],
      extra(B, h) {
        h.roofFront(7.0, 9.75, 4.4, 2.95, 3.6, 0.4, {lum: 0.4});
        B.box('wood', 7.1, 9.7, 2.42, 2.56, 5.4, 5.5, h.hx('#4a2d1a'), 'fu');
        for (let i = 0; i < 8; i++)
          B.box('wood', 7.2 + i * 0.32, 7.28 + i * 0.32, 2.56, 2.95, 5.42, 5.5, h.hx('#3a2415'), 'flr');
        B.box('wood', 7.05, 9.7, 2.72, 2.9, 4.55, 4.7, h.hx('#5a3820'), 'fub');
        B.box('plaster', 9.45, 9.7, 0.18, 3.0, 3.4, 5.7, h.hx('#8fada8'), 'flr');
        B.box('paint', 6.25, 6.42, 1.12, 1.32, 3.67, 3.7, [0.1, 0.05, 0.03], 'flrtu');
      },
      f: [['low', 1.5, 7.15, {lo: 0.52, lc: '#7a6a45'}]],
      p: [[0.15, 1.2, 0.95, '#bdb39c', {box: 1, dp: 0.5}]],
      lawn: [
        [1.4, 7.1, 0.2, 3.7],
        [0.1, 1.4, 0.6, 4.8],
      ],
      floor: [['redtile', 7.15, 9.45, -0.02, 5.5, [1.15, 0.85, 0.85]]],
      pots: [
        [6.7, 3.35, 1, 1],
        [6.1, 3.45, 0.8, 1],
      ],
      climb: [[1.1, 1.3, 1.5, 0.4, 1]],
      drive: [7.2, 9.45],
      walk: 'concrete',
      wc: [1.16, 1.08, 0.98],
    },
  ],
  [
    10.2,
    {
      // turquesa: pilar con medidores, zócalo de ladrillo, frontoncito de madera sobre la puerta, cochera
      parts: [
        {
          u: [0.1, 7.4],
          set: 3.8,
          c: '#9db5b0',
          base: [0.95, 'brick', '#f2e6da'],
          roof: ['front', {hue: 0.02, lum: 0.33, sat: 0.5}],
          ops: [
            ['win', 1.0, 0.95, 1.8, 1.35, {rej: 1, fr: MAD, open: 0.4}],
            ['door', 3.5, 0.2, 0.95, 2.1, {c: MAD}],
            ['win', 4.95, 0.95, 1.9, 1.35, {rej: 1, fr: MADo, open: 0.2}],
          ],
        },
        {
          u: [7.4, 10.1],
          set: 3.4,
          h: 2.6,
          c: '#9db5b0',
          roof: ['front', {run: 3.8, hue: 0.02, lum: 0.33, sat: 0.5, p: 0.36}],
          ops: [['hole', 7.6, 0.2, 2.35, 2.2, {c: '#7f9691', dp: 5, in: '#4b3a2c'}]],
        },
      ],
      extra(B, h) {
        h.roofGable(3.0, 4.9, 2.7, 1.6, 2.45, 0.42, {hue: 0.02, lum: 0.33, sat: 0.5});
        for (const u of [3.1, 4.75]) B.box('wood', u - 0.07, u + 0.07, 0.2, 2.5, 2.75, 2.9, h.hx('#7a4524'), 'fblr');
        B.quad('wood', [3.05, 2.45, -2.8], [4.85, 2.45, -2.8], [3.95, 2.84, -2.8], [3.95, 2.84, -2.8], h.hx('#7a4524'));
        B.box('plaster', 2.0, 3.6, 3.7, 4.95, 6.6, 8.4, h.hx('#8aa5a0'), 'fblr');
        B.box('concrete', 1.9, 3.7, 4.95, 5.05, 6.5, 8.5, [0.9, 0.9, 0.9], 'fblrtu');
      },
      f: [
        ['bars', 1.25, 6.9, {lo: 0.3, lc: '#8fa9a4', h: 1.62}],
        ['gate', 7.0, 9.95, {h: 1.65}],
      ],
      p: [
        [0, 0.62, 2.12, '#8fada8', {met: 1.3}],
        [0.66, 0.55, 0.95, '#d9d8cf', {}],
      ],
      lawn: [
        [0.7, 3.4, 0.22, 3.7],
        [4.6, 6.9, 0.22, 3.7],
      ],
      floor: [
        ['concrete', 3.4, 4.6, 0, 3.8],
        ['concrete', 7, 10.1, 0, 3.6],
      ],
      bush: [[6.2, 2.9, 0.7, 1.4, 0.6, 'fern']],
      climb: [[2.3, 0.35, 1.4, 0.45, 1]],
      drive: [7.0, 9.9],
      dm: 'tiles',
      walk: 'tiles',
      wc: [0.95, 0.96, 1.0],
      ant: [[5.5, 5]],
    },
  ],
  [
    9.7,
    {
      // terracota y madera, torre de ladrillo atrás, rejas negras
      parts: [
        {
          u: [0.1, 6.9],
          set: 4.2,
          c: '#a4623f',
          base: [1.0, 'brick', '#c9a48f'],
          roof: ['front', {hue: 0.03, lum: 0.33, ov: 0.9}],
          ops: [
            ['win', 0.7, 0.9, 2.4, 1.4, {rej: 1, fr: MADo, leaves: 3}],
            ['door', 3.7, 0.2, 0.95, 2.1, {c: '#6b3516'}],
            ['win', 5.1, 0.9, 1.4, 1.4, {rej: 1, fr: MADo}],
          ],
        },
        {
          u: [6.9, 9.6],
          set: 4.6,
          c: '#a4623f',
          h: 2.7,
          roof: ['front', {hue: 0.03, lum: 0.33, ov: 0.7}],
          ops: [['gar', 7.2, 0.2, 2.1, 2.25, {t: 'panel', c: '#a86a30'}]],
        },
      ],
      extra(B, h) {
        B.box('brick', 5.0, 8.0, 3.3, 5.5, 6.8, 10.5, [0.75, 0.6, 0.55], 'fblr');
        h.gwindow({u: 5.5, y: 4.2, w: 1.9, h: 0.95, roll: 1, rollC: h.hx('#4a2a1a'), fr: h.hx(MADo)}, 6.8, 0.02);
        B.box('plaster', 8.0, 8.25, 3.0, 5.9, 6.4, 11, h.hx('#eceae4'), 'fblrt');
        B.box('brick', 4.9, 8.0, 5.5, 5.75, 6.7, 10.6, [0.75, 0.6, 0.55], 'fblrt');
      },
      f: [
        ['bars', 0.1, 6.5, {lo: 0, h: 1.6}],
        ['gate', 6.6, 9.3, {h: 1.65}],
      ],
      p: [[9.35, 0.35, 2.15, '#d7d5cd', {met: 1.35}]],
      lawn: [
        [0.2, 3.4, 0.1, 4.1],
        [4.9, 6.5, 0.1, 4.1],
      ],
      floor: [
        ['tiles', 3.4, 4.9, 0, 4.2, [0.8, 0.7, 0.65]],
        ['concrete', 6.6, 9.6, 0, 4.7, [0.55, 0.55, 0.57]],
      ],
      drive: [6.6, 9.4],
      walk: 'tiles',
      wc: [1.0, 1.0, 1.02],
      bush: [
        [1.2, 3.7, 0.6, 0.7, 0.4],
        [5.8, 3.7, 0.5, 0.8, 0.4],
      ],
    },
  ],
  [
    10,
    {
      // piedra clara con ventanal de madera, cochera techada y la palmera del jardín
      parts: [
        {
          u: [0.2, 7.1],
          set: 4.0,
          m: 'piedra',
          c: '#fff6e2',
          side: '#d9d3c2',
          roof: ['front', {hue: 0.025, lum: 0.32}],
          ops: [
            ['win', 1.0, 1.0, 1.2, 1.2, {fr: W, ...persiana(0.4)}],
            ['win', 3.9, 0.85, 2.7, 1.5, {fr: '#7a3f1c', leaves: 4, open: 0.1}],
          ],
        },
      ],
      alt: [[0.6, 3.0, 5.6, 3.65, '#efede6']],
      extra(B, h) {
        h.roofFront(7.0, 10.0, 1.6, 2.5, 4.0, 0.22, {hue: 0.025, lum: 0.33});
        for (const u of [7.25, 9.75]) B.box('wood', u - 0.08, u + 0.08, 0.2, 2.5, 1.75, 1.9, h.hx('#6b3a1e'), 'fblr');
        B.box('wood', 7.1, 9.95, 2.38, 2.52, 1.7, 1.85, h.hx('#6b3a1e'), 'fbu');
        B.box('dark', 7.1, 9.9, 0.2, 2.5, 8, 8.1, [1, 1, 1], 'f');
        B.box('plaster', 9.85, 10, 0.18, 2.5, 1.8, 8, h.hx('#cfc7b4'), 'flr');
      },
      f: [
        ['bars', 0.1, 7.0, {lo: 0, h: 1.6}],
        ['gate', 7.1, 9.9, {h: 1.65}],
      ],
      lawn: [[0.1, 7.0, 0.1, 4]],
      floor: [['concrete', 7.0, 10, 0, 8]],
      drive: [7.1, 9.9],
      walk: 'tiles',
      wc: [1.05, 1.02, 1],
      palm: [['butia', 2.0, 1.6, 0.75, 1.0]],
      bush: [
        [6.4, 3.2, 0.5, 0.8, 0.5],
        [3.4, 3.6, 0.4, 0.5, 0.4],
      ],
    },
  ],
  [
    10.1,
    {
      // gris lavanda con frontón, murete blanco y rejas negras
      parts: [
        {
          u: [0.2, 6.8],
          set: 4.4,
          c: '#bdb9bb',
          roof: ['front', {lum: 0.38, sat: 0.38}],
          ops: [
            ['win', 0.9, 0.95, 1.7, 1.3, {rej: 1, ...persiana(0.5)}],
            ['win', 4.9, 0.9, 1.5, 1.35, {rej: 1, fr: W}],
          ],
        },
        {
          u: [2.9, 4.8],
          set: 3.1,
          c: '#bdb9bb',
          h: 2.6,
          dep: 2,
          f: 'lr',
          roof: ['gable', {p: 0.3, dep: 3, lum: 0.38, sat: 0.38, fas: '#d9d3c8'}],
          ops: [['hole', 3.1, 0.2, 1.5, 2.2, {c: '#6d6a6b', dp: 1.2, in: '#3a2a22'}]],
        },
      ],
      extra(B, h) {
        h.roofGable(6.9, 10.0, 1.0, 7, 2.55, 0.26, {lum: 0.4});
        for (const u of [7.05, 9.9]) B.box('brick', u - 0.14, u + 0.14, 0.2, 2.55, 1.1, 1.4, [0.9, 0.8, 0.75], 'fblr');
        B.box('wood', 6.95, 9.95, 2.4, 2.56, 1.05, 1.2, h.hx(MADo), 'fbu');
        B.box('plaster', 7.0, 10, 0.2, 2.6, 7.6, 7.8, h.hx('#e4e2da'), 'f');
      },
      f: [
        ['bars', 0.1, 6.7, {lo: 0.55, lc: '#e2e0d8', h: 1.6}],
        ['gate', 6.9, 9.9, {h: 1.7}],
      ],
      p: [[9.75, 0.35, 2.2, '#e2e0d8', {met: 1.4}]],
      lawn: [
        [0.1, 3.0, 0.2, 4.3],
        [4.7, 6.8, 0.2, 4.3],
      ],
      floor: [
        ['concrete', 3.0, 4.7, 0.1, 3.2],
        ['tiles', 6.8, 10.1, 0, 8],
      ],
      drive: [6.9, 9.9],
      walk: 'tiles',
      wc: [1.05, 1.02, 1],
      bush: [
        [1.4, 0.9, 0.9, 1.5, 0.6, 'fern'],
        [5.9, 0.7, 0.4, 0.5, 0.4, 'geranio'],
      ],
      climb: [[0.6, 0.8, 2, 0.5]],
    },
  ],
  [
    10,
    {
      // ocre y ladrillo, murete ocre con rejas, tapada por los árboles
      parts: [
        {
          u: [0.2, 5.2],
          set: 4.2,
          c: '#b4552f',
          base: [1.0, 'brick', '#c98f74'],
          h: 2.9,
          roof: ['flat', {c: '#c9cbc9', ov: 0.6}],
          ops: [
            ['win', 1.0, 1.0, 1.5, 1.3, {fr: '#d9a53c', rej: 1}],
            ['door', 3.5, 0.2, 0.95, 2.1, {c: '#3f2414'}],
          ],
        },
        {
          u: [5.2, 9.9],
          set: 3.6,
          c: '#cf9c45',
          h: 2.9,
          roof: ['flat', {c: '#c9cbc9', ov: 0.5}],
          ops: [['win', 6.3, 0.95, 2.2, 1.35, {fr: MADo, rej: 1}]],
        },
      ],
      extra(B, h) {
        for (const u of [3.1, 4.7]) B.box('plaster', u - 0.12, u + 0.12, 0.2, 2.9, 3.6, 3.85, h.hx('#d9a53c'), 'fblr');
        B.box('brick', 6.6, 9.9, 3, 5.6, 6.4, 11, [0.7, 0.55, 0.5], 'fblrt');
      },
      f: [['bars', 0.1, 9.9, {lo: 0.32, lc: '#cf9c45', h: 1.55}]],
      p: [[8.3, 0.4, 1.0, '#cf9c45', {box: 1}]],
      lawn: [[0.1, 9.9, 0.2, 3.6]],
      floor: [['concrete', 3.3, 4.6, 0, 4.2]],
      drive: [3.3, 4.6],
      walk: 'tiles',
      wc: [0.95, 0.96, 1],
      bush: [
        [0.8, 2.8, 0.6, 1, 0.5],
        [7.4, 2.4, 0.8, 0.9, 0.6],
      ],
    },
  ],
  [
    9.2,
    {
      // esquina de la esquina: local amarillo de dos pisos sobre la línea municipal
      parts: [
        {
          u: [2.4, 9.2],
          set: 0.05,
          h: 5.7,
          c: '#e0b768',
          base: [0.75, 'piedra', '#c9c9c9'],
          dep: 11,
          roof: ['front', {ov: 0.5, run: 5.4, lum: 0.36}],
          ops: [
            ['win', 3.1, 1.35, 0.45, 1.6, {leaves: 1, sill: false, fr: MADo}],
            ['win', 4.4, 1.35, 0.45, 1.6, {leaves: 1, sill: false, fr: MADo}],
            ['win', 3.4, 3.9, 1.5, 1.2, {fr: MADo}],
            ['door', 7.3, 0.2, 1.1, 2.35, {c: '#20241f'}],
            ['win', 5.6, 1.2, 1.0, 1.7, {rej: 1, fr: MADo}],
          ],
        },
      ],
      extra(B, h) {
        B.quad(
          'metal',
          [6.7, 2.75, -0.05],
          [9.1, 2.75, -0.05],
          [9.1, 2.75, -0.05],
          [6.7, 2.75, -0.05],
          h.hx('#b07a4a'),
        );
        h.roofGable(6.9, 8.9, -1.1, 1.2, 2.75, 0.36, {hue: 0.05, lum: 0.38});
        for (const u of [7.0, 8.8]) B.box('metal', u - 0.03, u + 0.03, 2.0, 2.75, -0.9, -0.84, h.hx(N), 'fblr');
      },
      f: [['bars', 0.1, 2.3, {lo: 0.35, lc: '#8d7a52', h: 1.9}]],
      hedge: [[0.1, 2.3, 0.6, 1.9, 0.5]],
      floor: [['tiles', 0, 9.2, -0.02, 0.1]],
      drive: [8.9, 9.1],
      walk: 'tiles',
      wc: [1.0, 0.98, 0.96],
    },
  ],
];

// ---------- vereda NORESTE (enfrente), de la esquina hacia el sudeste ----------
export const CASAS_NE = [
  [
    9.3,
    {
      // esquina: ladrillo a la vista, frontón y murete gris
      parts: [
        {
          u: [0.6, 7.6],
          set: 2.9,
          m: 'brick',
          c: '#e2cfc4',
          side: '#b98a72',
          roof: ['gable', {p: 0.3, lum: 0.42, gm: 'brick', gc: '#e2cfc4', dep: 8.5}],
          ops: [
            ['win', 1.3, 1.0, 1.1, 1.1, {...persiana(0.8, '#6b4a34')}],
            ['door', 3.7, 0.2, 0.9, 2.1, {c: '#e4e2dc'}],
            ['win', 5.0, 0.75, 2.2, 1.6, {rej: 1, rejC: '#e4e2dc', fr: W}],
          ],
        },
        {u: [7.6, 9.2], set: 3.4, c: '#b98a72', roof: ['front', {lum: 0.42}], ops: []},
      ],
      f: [
        ['bars', 0.1, 3.2, {lo: 0.6, lc: '#a9a69c', h: 1.55}],
        ['gate', 3.4, 4.4, {h: 1.5}],
        ['bars', 4.6, 8.6, {lo: 0.62, lc: '#a9a69c', h: 0.75, pp: 9}],
      ],
      p: [
        [3.1, 0.3, 1.6, '#a9a69c'],
        [4.4, 0.3, 1.6, '#a9a69c'],
        [8.6, 0.32, 1.7, '#a9a69c', {met: 1.0}],
      ],
      lawn: [
        [0.2, 3.3, 0.2, 2.9],
        [4.6, 9.2, 0.2, 2.9],
      ],
      floor: [['redtile', 3.3, 4.6, 0, 3]],
      drive: [3.4, 4.4],
      walk: 'redtile',
      bush: [
        [5.6, 0.9, 0.65, 1.3, 0.6, 'fern'],
        [7.4, 0.9, 0.75, 1.3, 0.6],
      ],
      hedge: [[0.2, 2.6, 0.6, 1.5, 0.45]],
    },
  ],
  [
    9.8,
    {
      // cochera con toldo de chapa, porche con volado blanco y frente de ladrillo marrón
      parts: [
        {
          u: [3.6, 5.8],
          set: 3.4,
          c: '#cbbfae',
          h: 2.6,
          roof: ['gable', {p: 0.28, lum: 0.42, dep: 8, fas: '#efede6'}],
          ops: [['hole', 3.9, 0.2, 1.4, 2.2, {c: '#cbbfae', dp: 1.4, in: '#dcdad2'}]],
        },
        {
          u: [5.8, 9.7],
          set: 3.6,
          m: 'brickw',
          c: '#7a5138',
          side: '#8d745f',
          roof: ['front', {lum: 0.42}],
          ops: [['win', 6.5, 0.8, 2.4, 1.45, {rej: 1, rejC: '#efede6', fr: W, leaves: 3}]],
        },
      ],
      extra(B, h) {
        for (let i = 0; i < 7; i++)
          (B.quad(
            'paint',
            [0.1 + i * 0.52, 2.35, -0.5],
            [0.36 + i * 0.52, 2.35, -0.5],
            [0.36 + i * 0.52, 2.75, -5.2],
            [0.1 + i * 0.52, 2.75, -5.2],
            h.hx('#d9d2bd'),
          ),
            B.quad(
              'paint',
              [0.36 + i * 0.52, 2.35, -0.5],
              [0.62 + i * 0.52, 2.35, -0.5],
              [0.62 + i * 0.52, 2.75, -5.2],
              [0.36 + i * 0.52, 2.75, -5.2],
              h.hx('#b9ad8f'),
            ));
        B.box('paint', 0.1, 3.7, 2.2, 2.37, 0.48, 0.52, h.hx('#d9d2bd'), 'fb');
        for (const u of [0.15, 3.65]) B.box('metal', u - 0.03, u + 0.03, 0.2, 2.35, 0.5, 0.56, h.hx(W), 'fblr');
        B.box('plaster', 0, 3.6, 0.2, 3.1, 6, 6.2, h.hx('#cbbfae'), 'ft');
        h.roofFront(-0.1, 3.7, 5.4, 3.0, 3.6, 0.38, {lum: 0.42});
      },
      f: [
        ['gate', 0.1, 3.0, {h: 1.7}],
        ['bars', 4.3, 9.2, {lo: 0.6, lc: '#e2dfd6', h: 1.5}],
        ['gate', 3.35, 4.25, {h: 1.55}],
      ],
      p: [
        [2.95, 0.38, 1.0, '#cfcabd', {box: 1}],
        [9.35, 0.42, 2.3, '#e2e0d8', {met: 1.45}],
      ],
      lawn: [[4.4, 9.3, 0.22, 3.5]],
      floor: [
        ['concrete', 0, 3.6, 0, 6],
        ['concrete', 3.4, 4.4, 0, 3.6],
      ],
      drive: [0.2, 3.0],
      walk: 'concrete',
      wc: [1.18, 1.12, 1.02],
      bush: [
        [5.0, 0.7, 0.5, 0.6, 0.4, 'geranio'],
        [6.6, 0.8, 0.5, 1.1, 0.4, 'geranio'],
        [8.6, 0.8, 0.4, 0.7, 0.4],
      ],
    },
  ],
  [
    10.3,
    {
      // blanca sobre la vereda, sin jardín: cochera abierta con viga de madera y puerta tallada
      parts: [
        {
          u: [0, 3.0],
          set: 0.9,
          h: 2.65,
          c: '#e3e1da',
          dep: 8,
          ops: [['hole', 0.25, 0.2, 2.6, 2.3, {c: '#cfc9bd', dp: 6, in: '#8a5a30'}]],
        },
        {
          u: [3.0, 5.6],
          set: 1.9,
          h: 2.65,
          c: '#efede7',
          dep: 7,
          ops: [
            ['win', 3.3, 1.0, 0.35, 1.1, {leaves: 1, sill: false, fr: MADo}],
            ['hole', 4.2, 0.2, 0.95, 2.15, {c: '#a09684', dp: 1.7}], // la puerta es una pieza aparte que se abre: vecino.js
          ],
        },
        {
          u: [5.6, 10.2],
          set: 0.15,
          h: 2.72,
          c: '#efede7',
          side: '#e6e3dc',
          dep: 9,
          ops: [
            ['win', 5.95, 1.75, 0.5, 0.32, {leaves: 1, sill: false, fr: '#3a2a20'}],
            ['win', 7.7, 1.0, 1.4, 1.2, {roll: 0, fr: '#c9b48e', leaves: 1, sinv: true, hueca: true}],
          ],
        },
      ],
      alt: [[7.6, 9.6, 4.6, 3.75, '#efede6']],
      extra(B, h) {
        h.roofFront(-0.05, 10.35, -0.35, 2.75, 5.2, 0.36, {lum: 0.42});
        B.box('wood', 0, 5.7, 2.5, 2.72, -0.05, 0.1, h.hx('#a04a1c'), 'fub');
        B.box('metal', 0, 10.3, 2.66, 2.78, -0.42, -0.33, h.hx('#8f9a96'), 'fbu');
        for (const u of [3.05, 3.6])
          B.box('plaster', u - 0.02, u + 0.32, 0.18, 2.6, 0.1, 0.42, h.hx('#efede7'), 'fblr');
        h.wall('plaster', 3.0, 3.95, 0.18, 0.95, 0.1, [], h.hx('#efede7'));
        B.box('plaster', 3.0, 3.95, 0.18, 0.95, 0.12, 0.6, h.hx('#efede7'), 'lrbt');
        B.box('plaster', 4.95, 5.7, 0.18, 0.95, 0.1, 1.2, h.hx('#efede7'), 'flrt');
      },
      floor: [['concrete', 0, 5.6, -0.02, 7, [1.1, 1.05, 0.98]]],
      pots: [
        [3.4, 0.35, 0.9, 0],
        [5.3, 0.6, 1, 0],
      ],
      drive: [0.2, 3],
      dm: 'concrete',
      walk: 'concrete',
      wc: [1.22, 1.16, 1.06],
      verge: 'concrete',
      p: [],
    },
  ],
  [
    9.3,
    {
      // gris claro con aire acondicionado, yucas, cica y murete de ladrillo con rejas
      parts: [
        {
          u: [4.0, 9.2],
          set: 4.0,
          c: '#d3d1ca',
          side: '#d3d1ca',
          roof: ['front', {lum: 0.38, sat: 0.38}],
          ops: [
            ['win', 5.2, 0.9, 1.5, 1.4, {fr: '#3a3a3a', open: 0.0, rej: 1}],
            ['door', 7.6, 0.2, 0.9, 2.1, {c: MADo}],
          ],
        },
      ],
      alt: [
        [0.4, 2.6, 5.0, 3.7, '#efede6'],
        [7.6, 9.4, 5.4, 3.7, '#c9a06a'],
      ],
      extra(B, h) {
        h.roofFront(-0.05, 4.1, 0.7, 2.6, 4.6, 0.3, {lum: 0.4});
        B.box('wood', 0, 4.0, 2.42, 2.6, 0.82, 0.97, h.hx(MADo), 'fub');
        for (const u of [0.1, 3.85]) B.box('wood', u - 0.08, u + 0.08, 0.2, 2.45, 0.85, 1.0, h.hx(MADo), 'fblr');
        B.box('dark', 0.1, 3.9, 0.2, 2.5, 6.5, 6.6, [1, 1, 1], 'f');
        B.box('paint', 7.0, 7.8, 1.95, 2.45, 3.75, 4, h.hx('#e9e7e0'), 'flrtu');
        B.box('dark', 7.1, 7.5, 2.0, 2.4, 3.73, 3.75, [1, 1, 1], 'f');
        B.cyl('metal', 6.2, -6, 3.6, 5.2, 0.09, 0.09, h.hx('#4a4a4a'), 8);
      },
      f: [
        ['gate', 0.2, 3.7, {h: 1.75}],
        ['bars', 4.0, 8.9, {lo: 0.42, lm: 'brick', lc: '#e0cbbd', h: 1.6}],
      ],
      p: [[8.6, 0.6, 1.0, '#d8b9a6', {m: 'brick', box: 1}]],
      lawn: [[4.0, 9.2, 0.22, 4]],
      floor: [['concrete', 0, 3.9, 0, 6.5, [0.7, 0.68, 0.64]]],
      drive: [0.2, 3.8],
      walk: 'concrete',
      wc: [1.15, 1.08, 1.0],
      palm: [
        ['yuca', 4.6, 1.0, 1, 2.9],
        ['yuca', 5.0, 1.7, 0.8, 2.2],
        ['cica', 6.6, 1.5, 1, 0.5],
      ],
      bush: [
        [8.2, 1.4, 0.7, 2.0, 0.6, 'fern'],
        [8.9, 0.9, 0.5, 1.4, 0.5],
        [4.4, 2.4, 0.4, 0.5, 0.4, 'geranio'],
      ],
    },
  ],
  [
    9.2,
    {
      // gris topo con una sola ventana, césped abierto y cochera con portón negro
      parts: [
        {
          u: [3.7, 8.9],
          set: 2.6,
          c: '#bdb5a6',
          side: '#bdb5a6',
          roof: ['front', {lum: 0.36}],
          ops: [['win', 4.7, 0.75, 1.6, 1.65, {fr: MAD, rej: 1, rejC: '#6b4a30', open: 0.0}]],
        },
      ],
      alt: [
        [1.0, 3.2, 5.4, 3.7, '#efede6'],
        [7.6, 9.1, 5.6, 3.7, '#efede6'],
      ],
      extra(B, h) {
        h.roofFront(0.6, 3.8, 0.4, 2.6, 4.8, 0.34, {lum: 0.4});
        B.box('wood', 0.7, 3.75, 2.45, 2.62, 0.5, 0.62, h.hx(MADo), 'fub');
        B.box('dark', 0.75, 3.7, 0.2, 2.5, 6, 6.1, [1, 1, 1], 'f');
      },
      f: [['gate', 0.8, 3.6, {h: 2.3, st: 0.11}]],
      p: [
        [0.15, 0.62, 2.2, '#a7a49b', {met: 1.5}],
        [3.7, 1.5, 0.75, '#b9ab98', {m: 'piedra', d: 0.1, box: 1}],
      ],
      lawn: [[3.8, 8.4, 0.6, 2.6]],
      floor: [
        ['concrete', 0.7, 3.7, 0, 6, [0.7, 0.68, 0.64]],
        ['tiles', 3.7, 9.2, 0, 0.6],
      ],
      hedge: [[8.2, 9.2, 1.6, 2.2, 0.55]],
      bush: [[8.8, 0.9, 0.5, 2.3, 0.5]],
      drive: [0.8, 3.6],
      dm: 'tiles',
      walk: 'redtile',
      climb: [[3.9, 2.5, 1.2, 0.3]],
    },
  ],
  [
    9.9,
    {
      // blanca con reja verde oscura sobre murete, auto en la entrada
      parts: [
        {
          u: [3.6, 9.8],
          set: 3.8,
          c: '#e0dfd6',
          base: [0.75, 'plaster', '#c6c8c1'],
          roof: ['front', {hue: 0.05, lum: 0.33, sat: 0.36}],
          ops: [
            ['win', 4.6, 0.85, 1.6, 1.5, {...persiana(0.55, '#cfd2cc'), rej: 1, rejC: '#4a5a50'}],
            ['win', 8.0, 0.95, 1.1, 1.4, {...persiana(0.85, '#cfd2cc'), rej: 1, rejC: '#4a5a50'}],
          ],
        },
        {
          u: [0.3, 3.6],
          set: 6.2,
          h: 2.65,
          c: '#d9d8cf',
          roof: ['front', {hue: 0.05, lum: 0.34, sat: 0.36, run: 3}],
          ops: [['gar', 0.8, 0.2, 2.4, 2.2, {t: 'slat', c: '#3f6a68'}]],
        },
      ],
      alt: [[3.6, 5.4, 6.2, 3.75, '#d8d6cd']],
      f: [
        ['gate', 0.75, 3.5, {c: '#33443a', h: 1.75}],
        ['bars', 3.6, 9.8, {c: '#33443a', lo: 0.28, lc: '#a79f90', h: 1.65, pp: 3}],
      ],
      p: [[0, 0.62, 2.2, '#b3b0a7', {}]],
      lawn: [[3.6, 9.8, 0.22, 3.7]],
      floor: [['redtile', 0.6, 3.5, 0, 6.2]],
      bush: [
        [3.3, 1.0, 0.5, 1.2, 0.5],
        [5.5, 3.4, 0.6, 0.35, 0.35, 'geranio'],
      ],
      climb: [[0.4, 0.8, 2.3, 0.6]],
      drive: [0.8, 3.4],
      walk: 'redtile',
    },
  ],
  [
    9.8,
    {
      // porche rojo con puertas vidriadas, frontón de madera, columna de ladrillo rojo y macetas
      parts: [
        {
          u: [0.6, 3.6],
          set: 4.4,
          h: 2.85,
          c: '#e9e7e0',
          roof: ['front', {lum: 0.38, run: 3.6, noside: 1}],
          ops: [
            ['win', 1.0, 0.2, 0.85, 2.15, {leaves: 1, grid: 5, sill: false, open: 0, fr: '#f2f0ea'}],
            ['win', 1.87, 0.2, 0.85, 2.15, {leaves: 1, grid: 5, sill: false, open: 0, fr: '#f2f0ea'}],
            ['win', 2.74, 0.2, 0.72, 2.15, {leaves: 1, grid: 5, sill: false, open: 0, fr: '#f2f0ea'}],
          ],
        },
        {u: [3.6, 6.2], set: 3.9, c: '#e9e7e0', dep: 8, ops: [['win', 4.3, 0.95, 1.3, 1.25, {fr: '#2d2a28', rej: 1}]]},
        {
          u: [6.2, 9.7],
          set: 3.4,
          m: 'brick',
          c: '#c98a78',
          side: '#e9e7e0',
          ops: [
            [
              'win',
              6.9,
              0.8,
              2.4,
              1.5,
              {...persiana(0.95, '#f0eee8'), rej: 1, rejC: '#d8d6d0', fr: '#f2f0ea', leaves: 3},
            ],
          ],
        },
      ],
      alt: [[0.0, 1.9, 6.4, 3.8, '#d8d6cd']],
      extra(B, h) {
        const y = h.roofGable(3.3, 6.9, 2.2, 8, 2.66, 0.3, {lum: 0.4});
        B.quad('wood', [3.4, 2.66, -2.4], [6.8, 2.66, -2.4], [5.1, 3.12, -2.4], [5.1, 3.12, -2.4], h.hx('#7a4320'));
        for (const u of [3.55, 6.65])
          B.box('plaster', u - 0.13, u + 0.13, 0.2, 2.66, 2.4, 2.66, h.hx('#e9e7e0'), 'fblr');
        B.box('wood', 3.4, 6.8, 2.5, 2.68, 2.35, 2.5, h.hx(MADo), 'fub');
        h.roofFront(6.6, 9.9, 2.75, 2.7, 4.4, 0.38, {lum: 0.42});
        for (const k of [1.0, 3.3]) h.floor('paint', k, k + 0.14, 0.3, 4.2, 0.216, 0.226, h.hx('#dcd8cc'));
      },
      f: [
        ['gate', 0.75, 3.5, {h: 1.75}],
        ['bars', 3.6, 9.6, {lo: 0.42, lc: '#dfe1e0', h: 1.6, pp: 2.9, pr: 0.065}],
      ],
      p: [[0, 0.72, 2.02, '#cdccc6', {met: 1.35}]],
      floor: [
        ['redtile', 0.7, 3.6, 0, 4.4],
        ['redtile', 3.6, 9.8, 0.2, 3.9],
      ],
      pots: [
        [4.4, 0.9, 1, 1],
        [5.3, 1.3, 1.1, 1],
        [6.4, 0.8, 0.9, 0],
        [7.0, 1.2, 1.2, 1],
        [7.9, 0.8, 1, 1],
        [8.7, 1.5, 1.2, 0],
        [9.2, 0.7, 0.9, 1],
      ],
      climb: [
        [0.95, 0.5, 2.2, 0.5],
        [3.75, 0.8, 2.2, 0.45],
      ],
      bush: [[4.8, 2.0, 0.4, 0.8, 0.4, 'fern']],
      drive: [0.8, 3.5],
      dm: 'tiles',
      walk: 'tiles',
      wc: [1.22, 1.12, 1.0],
    },
  ],
  [
    10,
    {
      // blanca con cochera techada, esquina de ladrillo y reja verde
      parts: [
        {
          u: [4.0, 8.6],
          set: 3.9,
          c: '#dcdcd8',
          roof: ['front', {lum: 0.37}],
          ops: [
            ['door', 4.6, 0.2, 0.9, 2.1, {c: MADo}],
            ['win', 6.6, 0.9, 1.5, 1.35, {rej: 1, rejC: '#e4e2dc', fr: W}],
          ],
        },
        {
          u: [8.6, 9.9],
          set: 3.5,
          m: 'brickw',
          c: '#9a6a4a',
          side: '#dcdcd8',
          roof: ['front', {lum: 0.37, ov: 0.4}],
          ops: [],
        },
      ],
      alt: [[6.6, 8.8, 5.8, 3.7, '#cf9a86']],
      extra(B, h) {
        h.roofFront(-0.05, 4.1, 0.5, 2.6, 5, 0.32, {lum: 0.38});
        B.box('paint', 0, 4, 2.42, 2.6, 0.6, 0.72, h.hx('#cdb99a'), 'fub');
        B.box('dark', 0.1, 4, 0.2, 2.5, 7, 7.1, [1, 1, 1], 'f');
        B.box('plaster', 0, 0.15, 0.18, 2.6, 0.6, 7, h.hx('#dcdcd8'), 'flr');
      },
      f: [
        ['gate', 0.55, 3.7, {c: '#2d5a41', h: 2.1, st: 0.14}],
        ['bars', 4.0, 9.9, {c: '#2d5a41', lo: 0.4, lc: '#a9a69c', h: 1.65}],
      ],
      p: [
        [0, 0.48, 2.1, '#eceae4'],
        [3.75, 0.7, 0.95, '#c5bba8', {box: 1}],
      ],
      lawn: [[4, 9.9, 0.22, 3.8]],
      floor: [['concrete', 0, 3.9, 0, 7, [0.85, 0.82, 0.77]]],
      drive: [0.4, 3.8],
      walk: 'redtile',
      bush: [
        [4.5, 0.9, 0.5, 1.3, 0.5, 'fern'],
        [7.2, 1.2, 0.6, 0.8, 0.5],
        [9.0, 1.0, 0.8, 0.7, 0.5],
      ],
    },
  ],
  [
    10,
    {
      // portada beige con portón de madera sobre la vereda; casa blanca de techo negro
      parts: [
        {
          u: [-0.05, 4.3],
          set: 0.05,
          h: 3.0,
          c: '#b09c86',
          side: '#b09c86',
          dep: 0.7,
          ops: [['gar', 0.65, 0.2, 3.0, 2.45, {t: 'panel', c: '#7d3414'}]],
        },
        {
          u: [4.4, 9.9],
          set: 4.0,
          m: 'brickw',
          c: '#f1f0ea',
          side: '#e9e7e0',
          roof: ['metal', {p: 0.26, run: 4.4}],
          ops: [
            ['win', 5.0, 0.85, 1.35, 1.45, {fr: '#5a2f18', leaves: 2, grid: 3, open: 0}],
            ['win', 7.5, 0.85, 1.9, 1.45, {fr: '#5a2f18', leaves: 3, grid: 3, open: 0}],
          ],
        },
      ],
      alt: [[4.5, 7.0, 5.6, 3.6, '#f1f0ea', 1]],
      extra(B, h) {
        B.box('plaster', 0, 4.4, 0.2, 2.8, 4.5, 12, h.hx('#e2e0d8'), 'fblrt');
        const p = 0.24;
        for (const k of [0])
          B.quad(
            'metal',
            [4.5, 2.72, -2.6],
            [5.95, 3.06, -2.6],
            [5.95, 3.06, -6.5],
            [4.5, 2.72, -6.5],
            h.hx('#1f2226'),
          );
        B.quad('metal', [5.95, 3.06, -2.6], [7.4, 2.72, -2.6], [7.4, 2.72, -6.5], [5.95, 3.06, -6.5], h.hx('#1f2226'));
        B.quad('paint', [4.5, 2.45, -2.62], [7.4, 2.45, -2.62], [7.4, 2.72, -2.6], [4.5, 2.72, -2.6], h.hx('#f4f2ec'));
        B.quad('paint', [4.5, 2.72, -2.6], [7.4, 2.72, -2.6], [5.95, 3.06, -2.6], [5.95, 3.06, -2.6], h.hx('#f4f2ec'));
        for (const u of [4.6, 7.3]) B.box('paint', u - 0.05, u + 0.05, 0.2, 2.5, 2.65, 2.75, h.hx('#f4f2ec'), 'fblr');
      },
      f: [['bars', 4.35, 9.4, {lo: 0.34, lc: '#b09c86', h: 1.75}]],
      walls: [[9.6, 9.95, 0, 4.2, 1.75, '#c9b8a4']],
      p: [[-0.35, 0.32, 1.9, '#dcdad2', {met: 1.3}]],
      lawn: [[4.4, 9.5, 0.22, 4]],
      floor: [
        ['tiles', -0.1, 4.4, -0.02, 0.2],
        ['tiles', 5.2, 6.4, 0.2, 4],
      ],
      drive: [0.3, 3.9],
      dm: 'tiles',
      walk: 'tiles',
      wc: [0.72, 0.74, 0.78],
      bush: [
        [8.2, 3.4, 0.8, 0.7, 0.4, 'geranio'],
        [6.9, 3.5, 0.5, 0.8, 0.4, 'fern'],
      ],
      palm: [['joven', 7.4, -2.9, 0.55, 0.5]],
    },
  ],
  [
    10.5,
    {
      // blanca de tejas, puertas-ventana de madera, columna negra y paredes escalonadas
      parts: [
        {
          u: [0.2, 3.3],
          set: 3.6,
          h: 2.65,
          c: '#e9e7e0',
          roof: ['front', {lum: 0.41, noside: 1}],
          ops: [['hole', 0.4, 0.2, 2.8, 2.25, {c: '#4a4038', dp: 3, in: '#2f2018'}]],
        },
        {
          u: [3.3, 10.0],
          set: 3.6,
          c: '#efede7',
          roof: ['front', {lum: 0.41}],
          ops: [
            ['win', 4.4, 0.55, 1.5, 1.85, {fr: '#8a4a22', rej: 1, rejC: '#d8d6d0', open: 0, leaves: 2}],
            ['win', 7.7, 0.55, 1.35, 1.85, {fr: '#8a4a22', rej: 1, open: 0, leaves: 2}],
          ],
        },
      ],
      alt: [[6.7, 8.8, 5.4, 3.75, '#efede6']],
      extra(B, h) {
        B.box('paint', 7.15, 7.6, 0.2, 2.72, 3.4, 3.62, h.hx('#1b1b1d'), 'flr');
        B.box('paint', 9.15, 10.0, 0.2, 2.72, 3.5, 3.62, h.hx('#1b1b1d'), 'flr');
      },
      f: [
        ['gate', 0.35, 3.3, {h: 1.7}],
        ['bars', 4.1, 9.9, {lo: 0.32, lc: '#e9e7e0', h: 1.6}],
      ],
      walls: [
        [0, 0.18, 0, 3.6, 1.7, '#e9e7e0'],
        [10.05, 10.25, 0, 3.6, 1.7, '#e9e7e0'],
      ],
      p: [
        [3.35, 0.7, 1.0, '#dcdad2', {box: 1}],
        [9.95, 0.5, 2.0, '#d4d2ca', {met: 1.35}],
      ],
      lawn: [[4.1, 9.9, 0.22, 3.6]],
      floor: [['tiles', 0.2, 3.4, 0, 3.7, [0.75, 0.72, 0.68]]],
      drive: [0.4, 3.3],
      dm: 'concrete',
      walk: 'redtile',
      pots: [
        [4.3, 1.2, 1, 1],
        [8.9, 1.4, 1, 1],
        [9.4, 1.0, 0.9, 1],
      ],
      bush: [
        [3.8, 1.6, 0.55, 1.1, 0.45, 'geranio'],
        [7.6, 2.2, 0.9, 0.7, 0.5, 'geranio'],
      ],
    },
  ],
  [
    9.9,
    {
      // casita baja de ladrillo gris con porche y muretes con musgo
      parts: [
        {
          u: [3.0, 6.1],
          set: 3.2,
          h: 2.6,
          c: '#ddd3c8',
          side: '#d8d4ca',
          dep: 8,
          ops: [['hole', 3.4, 0.2, 2.5, 2.2, {c: '#ddd0c4', dp: 1.5}]],
        },
        {
          u: [6.1, 9.7],
          set: 3.0,
          h: 2.6,
          m: 'brickw',
          c: '#a9adb0',
          side: '#c9c6bd',
          dep: 8.2,
          ops: [['win', 6.9, 0.85, 2.1, 1.25, {rej: 1, rejC: '#6a5a50', fr: '#efeee8', ...persiana(0.6, '#7a5a4c')}]],
        },
      ],
      extra(B, h) {
        h.roofGable(2.9, 9.9, 2.3, 9, 2.62, 0.2, {hue: 0.055, lum: 0.42, sat: 0.36});
        B.quad('plaster', [3.0, 2.6, -3.0], [9.7, 2.6, -3.0], [6.4, 3.24, -3.0], [6.4, 3.24, -3.0], h.hx('#cfc9bd'));
        h.bars(0.5, 2.9, 0.2, 1.9, 8, h.hx(N), 0.13);
      },
      f: [
        ['low', 2.9, 5.6, {lo: 0.62, lc: '#9a937e'}],
        ['low', 6.5, 9.9, {lo: 0.62, lc: '#9a937e'}],
      ],
      p: [
        [-0.15, 0.85, 2.0, '#b0ada4', {met: 1.3}],
        [9.6, 0.35, 1.0, '#dcdad2'],
      ],
      lawn: [
        [0.8, 2.8, 0.2, 8],
        [2.9, 5.7, 0.22, 3.1],
      ],
      floor: [
        ['redtile', 5.6, 6.5, 0, 3.2],
        ['concrete', 1.3, 2.2, 0, 8],
      ],
      hedge: [[6.7, 9.6, 0.9, 0.75, 0.5]],
      climb: [[1.0, 0.8, 1.9, 0.7]],
      drive: [5.6, 6.5],
      walk: 'redtile',
    },
  ],
  [
    10.2,
    {
      // blanca con paredón alto detrás, reja negra con plantas y pilar gris
      parts: [
        {
          u: [0.3, 6.6],
          set: 4.0,
          c: '#eceae4',
          roof: ['front', {lum: 0.4}],
          ops: [
            ['win', 1.4, 0.85, 1.5, 1.45, {fr: MADo, open: 0.1}],
            ['win', 4.2, 0.85, 1.2, 1.45, {fr: MADo, rej: 1}],
          ],
        },
        {
          u: [6.6, 9.9],
          set: 5.4,
          h: 2.7,
          m: 'brickw',
          c: '#8a6248',
          side: '#c9c6bd',
          roof: ['front', {lum: 0.4}],
          ops: [['win', 7.3, 0.9, 1.8, 1.35, {fr: MADo, rej: 1}]],
        },
      ],
      alt: [[2.0, 4.2, 5.8, 3.7, '#efede6']],
      extra(B, h) {
        B.box('plaster', 5.0, 10.2, 0.2, 5.6, 9.5, 14, h.hx('#e9dfca'), 'fblr');
        h.roofFront(4.9, 10.3, 9.2, 5.6, 2.6, 0.24, {lum: 0.42});
      },
      f: [
        ['bars', 0.1, 5.6, {lo: 0.45, lc: '#e4e2da', h: 1.65}],
        ['gate', 5.8, 9.5, {h: 1.75}],
      ],
      p: [
        [5.45, 0.35, 1.2, '#e4e2da'],
        [9.6, 0.4, 1.3, '#e4e2da'],
      ],
      lawn: [[0.1, 5.7, 0.22, 4]],
      floor: [['concrete', 5.7, 10.1, 0, 5.5, [0.95, 0.92, 0.86]]],
      hedge: [[0.3, 5.2, 0.65, 1.0, 0.45]],
      drive: [5.9, 9.4],
      walk: 'redtile',
    },
  ],
  [
    10.7,
    {
      // dos pisos crema, alero de tejas sobre la cochera, pilar de piedra y cerco de coronita de novia
      parts: [
        {
          u: [0.3, 4.0],
          set: 4.6,
          h: 5.2,
          c: '#dcb98c',
          side: '#dcb98c',
          dep: 6,
          roof: ['flat', {edge: 1, c: '#a9533a'}],
          ops: [
            ['hole', 0.6, 0.2, 3.0, 2.2, {c: '#b9a07a', dp: 4}],
            ['win', 1.2, 3.5, 1.7, 1.2, {fr: MADo, ...persiana(0.3, '#4a2e1c')}],
          ],
        },
        {
          u: [4.0, 10.5],
          set: 4.0,
          m: 'brickw',
          c: '#d3c6a4',
          side: '#d8cdb2',
          roof: ['front', {lum: 0.38}],
          ops: [
            ['win', 5.4, 0.75, 2.9, 1.55, {fr: '#8a4a22', leaves: 4, rej: 1, rejC: '#d8d2c4', open: 0.1}],
            ['door', 9.0, 0.2, 0.95, 2.1, {c: '#8a4a22'}],
          ],
        },
      ],
      extra(B, h) {
        h.roofFront(0.2, 4.1, 2.2, 2.55, 2.6, 0.4, {lum: 0.42});
        for (const u of [0.4, 3.9]) B.box('wood', u - 0.08, u + 0.08, 0.2, 2.55, 2.4, 2.55, h.hx(MADo), 'fblr');
      },
      f: [
        ['gate', 0.75, 3.5, {h: 1.75}],
        ['bars', 3.6, 10.2, {lo: 0.3, lc: '#a9a296', h: 1.6}],
      ],
      p: [
        [0.05, 0.62, 2.05, '#e9e1d2', {m: 'piedra', met: 1.4}],
        [10.25, 0.4, 1.9, '#e9e1d2', {m: 'piedra'}],
      ],
      hedge: [[3.7, 10.0, -0.25, 0.8, 0.45]],
      lawn: [[3.7, 10.4, 0.22, 3.9]],
      floor: [['concrete', 0.7, 3.6, 0, 5]],
      pots: [
        [4.6, 3.4, 1, 1],
        [8.6, 3.5, 1, 1],
      ],
      drive: [0.8, 3.5],
      walk: 'redtile',
    },
  ],
  [
    10,
    {
      // portón doble de madera, entrada de cerámica roja, sin reja, arbolito redondo
      parts: [
        {
          u: [0.1, 3.8],
          set: 2.9,
          h: 2.65,
          c: '#d8bd9c',
          side: '#e4d9c6',
          roof: ['front', {lum: 0.42}],
          ops: [['gar', 0.35, 0.2, 3.2, 2.3, {t: 'panel', c: '#a8662a'}]],
        },
        {
          u: [3.8, 7.2],
          set: 3.6,
          c: '#e4ddd0',
          base: [1.0, 'brick', '#e8cfc0'],
          roof: ['front', {lum: 0.44}],
          ops: [
            ['door', 4.2, 0.2, 0.95, 2.1, {c: '#a8662a'}],
            ['win', 5.6, 0.95, 1.2, 1.3, {fr: MAD, rej: 1}],
          ],
        },
        {
          u: [7.2, 9.9],
          set: 4.4,
          c: '#efede7',
          roof: ['front', {lum: 0.44, ov: 1.0}],
          ops: [['win', 7.8, 0.9, 1.5, 1.35, {fr: MADo, rej: 1}]],
        },
      ],
      floor: [['redtile', 0.1, 6.6, 0, 3.8, [1.25, 1.0, 0.9]]],
      lawn: [[6.7, 9.9, 0.1, 4.3]],
      hedge: [[6.6, 9.6, 1.6, 0.7, 0.6]],
      climb: [[7.3, 3.6, 2.3, 0.5]],
      extra(B, h) {
        h.lawn(3.9, 5.6, 0.9, 2.4, 0.215, {lush: 1});
      },
      topi: 1,
      drive: [0.2, 3.7],
      dm: 'redtile',
      walk: 'redtile',
    },
  ],
];

// ---------- lo que se ve al fondo, cruzando la calle de la esquina ----------
export const CASAS_ESQUINA = [
  [-44.2, 9],
  [-35.2, 9],
  [
    -26.2,
    9,
    {
      parts: [
        {
          u: [0.1, 8.9],
          set: 0.6,
          h: 5.4,
          m: 'brick',
          c: '#c9a08c',
          roof: ['front', {ov: 0.9, run: 5, lum: 0.34}],
          ops: [
            ['win', 1, 0.6, 2.6, 1.9, {fr: MADo, leaves: 3, rej: 1}],
            ['door', 4.4, 0.2, 1.2, 2.3, {c: '#6b2a14'}],
            ['win', 6.2, 0.6, 2.0, 1.9, {fr: MADo}],
            ['win', 1.4, 3.5, 2.0, 1.2, {fr: MADo}],
            ['win', 5.6, 3.5, 2.0, 1.2, {fr: MADo}],
          ],
        },
      ],
      extra(B, h) {
        B.box('paint', 0.2, 8.8, 2.55, 3.0, 0.52, 0.6, h.hx('#a62a20'), 'flrtu');
      },
      floor: [['tiles', 0, 9, -0.02, 0.7]],
      drive: [4.2, 5.6],
      walk: 'tiles',
    },
  ],
  [-17.2, 9],
  [
    -8.2,
    8.7,
    {
      parts: [
        {
          u: [0.6, 8.2],
          set: 4.6,
          c: '#d8cdb8',
          roof: ['front', {lum: 0.42}],
          ops: [
            ['win', 1.4, 0.9, 2, 1.4, {rej: 1, fr: MADo}],
            ['door', 4.2, 0.2, 1, 2.1, {c: MADo}],
            ['win', 5.8, 0.9, 1.7, 1.4, {rej: 1, fr: MADo}],
          ],
        },
      ],
      f: [['bars', 0.1, 8.6, {lo: 0.5, lm: 'brick', lc: '#e2cfc4', h: 1.6, c: '#b9b19c'}]],
      p: [
        [0.05, 0.55, 2.0, '#e2cfc4', {m: 'brick'}],
        [2.0, 0.55, 2.0, '#e2cfc4', {m: 'brick'}],
        [4.0, 0.55, 2.0, '#e2cfc4', {m: 'brick'}],
        [6.0, 0.55, 2.0, '#e2cfc4', {m: 'brick'}],
        [8.1, 0.55, 2.0, '#e2cfc4', {m: 'brick'}],
      ],
      lawn: [[0.1, 8.6, 0.2, 4.5]],
      drive: [4.7, 5.8],
      walk: 'concrete',
      palm: [['fenix', 7.6, -2.6, 0.55, 0.4]],
    },
  ],
  [
    0.5,
    5.1,
    {
      parts: [
        {
          u: [0.05, 5.05],
          set: 0.2,
          h: 3.2,
          c: '#8fa3ad',
          roof: ['flat', {}],
          ops: [['gar', 0.8, 0.2, 3.4, 2.5, {t: 'roll', c: '#3b3f42'}]],
        },
        {
          u: [0.2, 4.4],
          set: 3,
          h: 5.8,
          y0: 3.1,
          c: '#5b3a34',
          dep: 5,
          roof: ['flat', {}],
          ops: [['win', 1.0, 3.9, 2.2, 1.3, {fr: W}]],
        },
      ],
      drive: [0.6, 4.4],
      walk: 'concrete',
      wc: [1.2, 1.14, 1.05],
    },
  ],
  [
    5.6,
    3.8,
    {
      parts: [
        {
          u: [0.05, 3.75],
          set: 0.2,
          h: 5.2,
          c: '#d9b13e',
          roof: ['flat', {}],
          ops: [
            ['win', 0.7, 1.2, 0.5, 1.3, {leaves: 1, fr: W}],
            ['win', 1.5, 1.2, 0.5, 1.3, {leaves: 1, fr: W}],
            ['door', 2.5, 0.2, 0.95, 2.1, {c: '#d8d6d0'}],
            ['win', 0.9, 3.3, 1.9, 1.2, {fr: W}],
          ],
        },
      ],
      drive: [2.4, 3.5],
      walk: 'concrete',
      wc: [1.2, 1.14, 1.05],
    },
  ],
  [9.4, 9],
  [18.4, 9],
  [27.4, 9],
  [36.4, 9],
];
