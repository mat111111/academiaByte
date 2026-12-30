// CABINA de la SUV vista por el conductor. Diseño propio, volante liso y sin insignias.
// Medidas en metros, mismas coordenadas que la carrocería: +x izquierda (lado del conductor), +y arriba, +z adelante.
import * as T from 'three';
import {TEX, patch} from './mats.js';
import {U} from './render.js';
import {Q as PERFIL} from './suv.js';
import {V, loft, tube, cyl, box, lathe, mv, malla, almohadon, costura, Lote} from './formas.js';

export const OJO = V(0.385, 1.425, -0.2); // ojo de una persona de 1,78 m sentada: de acá salen altura de vista y espejos
export const VOLANTE = {c: V(0.385, 1.055, 0.335), a: 0.436, r: 0.184}; // centro, inclinación de la columna (25 grados) y radio
const COG = [0.15, 0.064, 0.028],
  COG2 = [0.12, 0.05, 0.022],
  NEG = [0.0155, 0.0155, 0.0165],
  NE2 = [0.024, 0.024, 0.0255],
  GRI = [0.235, 0.23, 0.22],
  ALU = [0.4, 0.405, 0.415],
  HILO = [0.52, 0.46, 0.38];

// techo por dentro: sigue la chapa, 4,5 cm más abajo
const techoY = (x, z) => {
  const cx = PERFIL.cantX(z),
    cy = PERFIL.cantY(z),
    t = PERFIL.top(z),
    q = Math.min(1, Math.abs(x) / cx);
  return cy + (t - cy) * (1 - Math.pow(q, 2.3)) - 0.045;
};
// curva que pasa por varios puntos [y,z]
const corte = p => {
  const c = new T.CatmullRomCurve3(
    p.map(a => V(0, a[0], a[1])),
    false,
    'catmullrom',
    0.35,
  );
  return t => c.getPointAt(Math.min(1, Math.max(0, t)));
};

// --- materiales. Dentro del auto entra poca luz del cielo: "cueva" la recorta según la altura (cerca de los vidrios hay más) ---
const cueva = (a, b) =>
  `{ float v_=smoothstep(.70,1.32,vO.y); reflectedLight.indirectDiffuse*=mix(${a},${b},v_)*(.70+.30*vN1.y); reflectedLight.indirectSpecular*=mix(.10,.55,v_); }`;
// El tapizado cambia de color en líneas exactas (con su costura) y eso se decide píxel por píxel, no por triángulo.
// Un color "rojo negativo" es una marca: -1 = butaca (centro X, medio ancho del panel), -2 = panel de puerta.
const TAPIZ = `{ vec3 k=vColor.rgb; if(k.r<-.5){ float e=fwidth(vO.x)+fwidth(vO.y)+fwidth(vO.z)+1e-4; vec3 cog=vec3(.150,.064,.028),neg=vec3(.0155,.0155,.0165),hil=vec3(.52,.46,.38); float d,l;
  if(k.r>-1.5){ d=abs(vO.x-k.g)-k.b; l=vO.y+vO.z; k=mix(cog,neg,smoothstep(-e*.5,e*.5,d)); }
  else { float a=vO.y-1.140,b=vO.y-.950,c=vO.y-.840; d=abs(a)<abs(b)?a:b; l=vO.z; k=a>0.?neg:b>0.?cog:c>0.?neg:vec3(.024,.024,.0255); k*=smoothstep(.0012,.0035+e,abs(vO.z+.10)); }
  k*=.25+.75*smoothstep(.0,.0016+e,abs(d)); float p=(1.-smoothstep(.0007,.0007+e,abs(d-.0060)))*step(.30,fract(l*105.))*(1.-smoothstep(.0012,.0045,e)); k=mix(k,hil,p*.70); }
  diffuseColor.rgb*=k; }`;
function mats() {
  const S = (o, k, x = {}) =>
    patch(new T.MeshStandardMaterial({vertexColors: true, side: T.DoubleSide, ...o}), 'cab_' + k, {
      vert: 'varying vec3 vO,vN1;',
      frag: 'varying vec3 vO,vN1;',
      begin: 'vO=position; vN1=normal;',
      end: cueva(x.a ?? '.30', x.b ?? '.95'),
      ...x,
    });
  const tap = m => {
    const o = m.onBeforeCompile;
    m.onBeforeCompile = s => {
      o(s);
      s.fragmentShader = s.fragmentShader.replace('#include <color_fragment>', TAPIZ);
    };
    return m;
  };
  return {
    // cuero mate: poro fino en la normal y brillo que cambia donde se apoya la mano; nunca llega a "encerado"
    cuero: tap(
      S({roughness: 0.66}, 'cuero', {
        map: `{ float a=texture2D(uNoise,vO.xz*2.1+vO.y).r,b=texture2D(uNoise,vO.zy*5.+vO.x).g; diffuseColor.rgb*=.80+.30*a+.10*b; }`,
        rough: `{ float a=texture2D(uNoise,vO.xz*3.+vO.y*2.).g; roughnessFactor=mix(.52,.78,a); }`,
        // grano del cuero: celdas irregulares de 2 a 3 mm (Voronoi). De lejos se desvanece para que no titile
        normal: `{ vec3 q=vO*380.,b=floor(q),f=fract(q),g=vec3(0.); float m1=9.; for(int i=0;i<27;i++){ vec3 o=vec3(float(i%3)-1.,float((i/3)%3)-1.,float(i/9)-1.),h=fract(sin(vec3(dot(b+o,vec3(127.1,311.7,74.7)),dot(b+o,vec3(269.5,183.3,246.1)),dot(b+o,vec3(113.5,271.9,124.6))))*43758.5453); vec3 r=o+h-f; float d=dot(r,r); if(d<m1){ m1=d; g=r; } } float lej=1.-smoothstep(.25,1.1,fwidth(q.x)+fwidth(q.y)+fwidth(q.z)); normal=normalize(normal-mat3(viewMatrix)*g*.13*lej); }`,
      }),
    ),
    plast: S({roughness: 0.74}, 'plast', {
      normal: `{ float a=texture2D(uNoise,vO.xz*31.+vO.y*17.).r-.5,b=texture2D(uNoise,vO.zy*31.+vO.x*17.).g-.5; normal=normalize(normal+vec3(a,b,b-a)*.13); }`,
    }),
    // aluminio cepillado: rayas muy finas en una sola dirección; por eso el reflejo se estira
    alu: S({roughness: 0.34, metalness: 0.95}, 'alu', {
      rough: `{ float r1=texture2D(uNoise,vec2(vO.x*3.,(vO.y+vO.z)*190.)).r,r2=texture2D(uNoise,vec2(vO.x*9.,(vO.y-vO.z)*420.)).g; roughnessFactor=.26+.22*r1+.10*r2; diffuseColor.rgb*=.86+.24*r1; }`,
      normal: `{ float r1=texture2D(uNoise,vec2(vO.x*3.,(vO.y+vO.z)*190.)).r-.5; normal=normalize(normal+vec3(0.,r1,r1)*.10); }`,
    }),
    // negro piano: espejo casi perfecto, ensuciado con huellas y micro-rayones
    piano: S({roughness: 0.05}, 'piano', {
      b: '.40',
      rough: `{ float z=texture2D(uNoise,vO.xz*1.7+vO.y).g,h=smoothstep(.50,.80,texture2D(uNoise,vO.xz*17.+vO.y*9.).r)*smoothstep(.45,.75,z),k=smoothstep(.60,.72,texture2D(uNoise,vec2(dot(vO.xz,vec2(.8,.6))*90.,dot(vO.xz,vec2(-.6,.8))*2.)+vO.y).g); roughnessFactor=.050+.055*h+.030*k; }`,
    }),
    tela: S({roughness: 1}, 'tela', {
      a: '.34',
      b: '.90',
      normal: `{ float a=texture2D(uNoise,vO.xz*60.).r-.5,b=texture2D(uNoise,vO.xz*60.+.4).g-.5; normal=normalize(normal+vec3(a,0.,b)*.30); }`,
    }),
    hilo: S({roughness: 0.9}, 'hilo'),
    led: new T.MeshBasicMaterial({color: 0x000000, toneMapped: false, fog: false}),
  };
}

// volante deportivo: aro de cuero achatado abajo, tres rayos de aluminio, centro liso (sin logo) y levas
function volante(L) {
  const R = VOLANTE.r,
    curva = [];
  for (let i = 0; i < 72; i++) {
    const a = (i / 72) * 6.283185,
      x = Math.sin(a) * R,
      y = Math.cos(a) * R;
    curva.push([x, Math.max(y, -R * 0.845 + 0.012 * Math.pow(Math.abs(x) / R, 2)), 0]);
  }
  const c = new T.CatmullRomCurve3(
      curva.map(a => V(...a)),
      true,
    ),
    g = new T.TubeGeometry(c, 150, 0.0162, 18, true),
    p = g.attributes.position;
  // sección ovalada, con apoyos para los pulgares a las diez y diez
  for (let i = 0; i < p.count; i++) {
    const t = Math.floor(i / 19) / 150,
      o = c.getPointAt(t % 1),
      a = Math.atan2(o.x, o.y),
      k = 1 + 0.1 * Math.exp(-(((Math.abs(a) - 1.02) / 0.2) ** 2));
    p.setXYZ(i, o.x + (p.getX(i) - o.x) * k, o.y + (p.getY(i) - o.y) * k, p.getZ(i) * 1.1 * k);
  }
  g.computeVertexNormals();
  L.put('vol', 'cuero', g, (x, y) => {
    const a = Math.abs(Math.atan2(x, y));
    return a < 0.1 ? [0.09, 0.012, 0.012] : NEG;
  }); // marca roja de centro
  const cs = [];
  for (let i = 0; i <= 80; i++) {
    const o = c.getPointAt((i / 80) % 1),
      r = o.length();
    cs.push([o.x * (1 - 0.0158 / r), o.y * (1 - 0.0158 / r), -0.003]);
  }
  L.put('vol', 'hilo', costura(cs, 0.0095, 0.001), HILO);
  // centro: tapa blanda de la bocina, lisa
  L.put(
    'vol',
    'cuero',
    mv(
      almohadon(
        0.15,
        0.118,
        0.052,
        (x, y, z, q) => [
          x * (1 - 0.1 * Math.max(0, -q.y)),
          y,
          z + (z > 0 ? 0.01 * (1 - q.x * q.x) * (1 - q.y * q.y) : 0),
        ],
        [20, 18, 6],
        4.5,
      ),
      [0, -0.004, 0.014],
    ),
    NE2,
  );
  for (const s of [-1, 1]) {
    // rayos laterales con botonera negra
    const sh = new T.Shape();
    sh.moveTo(0.055, 0.026);
    sh.quadraticCurveTo(0.11, 0.03, 0.172, 0.02);
    sh.lineTo(0.17, -0.02);
    sh.quadraticCurveTo(0.11, -0.04, 0.058, -0.04);
    sh.closePath();
    const e = new T.ExtrudeGeometry(sh, {
      depth: 0.012,
      bevelEnabled: true,
      bevelThickness: 0.003,
      bevelSize: 0.003,
      bevelSegments: 2,
      curveSegments: 10,
    });
    if (s < 0) e.scale(-1, 1, 1);
    const q = e.index ? e.toNonIndexed() : e;
    if (s < 0) {
      const a = q.attributes.position.array;
      for (let i = 0; i < a.length; i += 9)
        for (let k = 0; k < 3; k++) {
          const t = a[i + 3 + k];
          a[i + 3 + k] = a[i + 6 + k];
          a[i + 6 + k] = t;
        }
      q.computeVertexNormals();
    }
    L.put('vol', 'alu', mv(q, [0, 0, -0.006]), ALU);
    L.put('vol', 'piano', box([s * 0.112, -0.004, 0.0125], [0.066, 0.044, 0.006], 0.0028), [0.007, 0.007, 0.0075]);
    for (let i = 0; i < 3; i++)
      L.put(
        'vol',
        'plast',
        box([s * (0.094 + i * 0.019), 0.004, 0.0165], [0.012, 0.012, 0.003], 0.001),
        [0.03, 0.03, 0.032],
      );
    L.put('vol', 'alu', cyl([s * 0.112, -0.0165, 0.015], [s * 0.112, -0.0165, 0.0185], 0.0062), ALU);
    L.put(
      'vol',
      'alu',
      mv(almohadon(0.03, 0.088, 0.005, null, [6, 10, 2], 5), [s * 0.108, 0.05, -0.036], [0, 0, s * -0.28]),
      [0.3, 0.305, 0.31],
    );
  } // levas
  for (const s of [-1, 1])
    L.put(
      'vol',
      'alu',
      mv(almohadon(0.017, 0.09, 0.012, null, [5, 10, 3], 5), [s * 0.026, -0.108, -0.002], [0, 0, s * 0.1]),
      ALU,
    );
  L.put(
    'vol',
    'plast',
    mv(
      lathe(
        [
          [0, 0.0],
          [0.05, 0],
          [0.056, -0.02],
          [0.06, -0.085],
          [0, -0.085],
        ],
        30,
      ).rotateX(Math.PI / 2),
      [0, 0, -0.01],
    ),
    NEG,
  );
}

function asiento(L, X) {
  const r = (g, o, a = 0) => mv(g, [X, o[0], o[1]], [a, 0, 0]);
  const base = almohadon(
    0.5,
    0.15,
    0.545,
    (x, y, z, q) => {
      const b = Math.pow(Math.abs(q.x), 5);
      return [
        x,
        y +
          (q.y > 0 ? 0.03 * b - 0.01 * (1 - b) - 0.0035 * Math.abs(Math.sin(z * 52)) * (1 - b) : 0) +
          0.016 * Math.max(0, q.z),
        z,
      ];
    },
    [26, 12, 30],
    6,
  );
  L.put('fijo', 'cuero', r(base, [0.672, 0.055], -0.1), [-1, X, 0.165]);
  const res = almohadon(
    0.5,
    0.64,
    0.135,
    (x, y, z, q) => {
      const b = Math.pow(Math.abs(q.x), 4),
        h = 1 - 0.16 * Math.max(0, q.y) - 0.05 * Math.max(0, -q.y);
      return [
        x * h,
        y,
        z +
          (q.z > 0
            ? 0.04 * b * (1 - 0.6 * Math.abs(q.y)) +
              0.016 * Math.exp(-(((q.y + 0.45) / 0.35) ** 2)) * (1 - b) -
              0.0035 * Math.abs(Math.sin(y * 50)) * (1 - b)
            : 0),
      ];
    },
    [26, 34, 10],
    6,
  );
  L.put('fijo', 'cuero', r(res, [1.035, -0.35], -0.335), [-1, X, 0.15]);
  L.put(
    'fijo',
    'cuero',
    r(
      almohadon(
        0.255,
        0.165,
        0.095,
        (x, y, z, q) => [x * (1 - 0.08 * q.y), y, z + 0.012 * (1 - q.x * q.x) * (q.z > 0 ? 1 : 0)],
        [16, 14, 8],
        5,
      ),
      [1.435, -0.47],
      -0.2,
    ),
    NEG,
  );
  for (const s of [-1, 1])
    L.put('fijo', 'alu', cyl([X + s * 0.055, 1.3, -0.442], [X + s * 0.055, 1.38, -0.462], 0.0065), ALU);
  L.put('fijo', 'plast', r(almohadon(0.47, 0.6, 0.05, null, [10, 12, 4], 6), [1.03, -0.418], -0.335), NEG);
  L.put('fijo', 'plast', box([X, 0.56, 0.045], [0.46, 0.13, 0.5], 0.03), NEG);
}

export function buildCabina(padre, espejoMat) {
  const L = new Lote(),
    M = mats();
  // --- tablero: un perfil que se estira a lo ancho y se curva hacia las puertas ---
  const perf = corte([
    [1.236, 1.045],
    [1.226, 0.9],
    [1.21, 0.77],
    [1.196, 0.67],
    [1.18, 0.612],
    [1.156, 0.59],
    [1.128, 0.594],
    [1.104, 0.608],
    [1.052, 0.612],
    [1.03, 0.594],
    [0.965, 0.588],
    [0.895, 0.612],
    [0.805, 0.668],
    [0.72, 0.725],
    [0.6, 0.8],
  ]);
  const tab = (a, b, nu, nv) =>
    malla(
      (u, v) => {
        const x = (u - 0.5) * 1.66,
          q = perf(a + (b - a) * v),
          e = Math.pow(Math.abs(x) / 0.83, 3);
        return [x, q.y - 0.012 * e, q.z - 0.115 * (1 - v * (b > 0.5 ? 0 : 1) * 0.4) * e * (a < 0.1 ? 1 : 0.75)];
      },
      nu,
      nv,
    );
  L.put('fijo', 'cuero', tab(0, 0.545, 70, 30), NEG);
  L.put('fijo', 'alu', tab(0.545, 0.655, 70, 6), ALU);
  L.put('fijo', 'cuero', tab(0.655, 1, 70, 18), COG2);
  L.put(
    'fijo',
    'hilo',
    costura(
      [-0.8, -0.6, -0.4, -0.2, 0, 0.2, 0.4, 0.6, 0.8].map(x => [
        x,
        1.1835 - 0.012 * Math.pow(Math.abs(x) / 0.83, 3),
        0.6165 - 0.1 * Math.pow(Math.abs(x) / 0.83, 3),
      ]),
      0.0105,
    ),
    HILO,
  );
  L.put(
    'fijo',
    'hilo',
    costura(
      [-0.78, -0.6, -0.4, -0.2, 0, 0.2, 0.4, 0.6, 0.78].map(x => [
        x,
        1.012,
        0.5845 - 0.08 * Math.pow(Math.abs(x) / 0.83, 3),
      ]),
      0.0105,
    ),
    HILO,
  );
  // instrumentos: marco negro bajo una visera de cuero; pantalla central girada 10 grados hacia el conductor
  L.put(
    'fijo',
    'piano',
    box([0.385, 1.082, 0.572], [0.372, 0.142, 0.016], 0.007, [0.24, 0, 0]),
    [0.006, 0.006, 0.0065],
  );
  L.put(
    'fijo',
    'cuero',
    mv(
      almohadon(
        0.43,
        0.026,
        0.18,
        (x, y, z, q) => [x, y + 0.016 * (1 - q.x * q.x) - 0.012 * Math.pow(Math.abs(q.x), 4), z],
        [24, 6, 12],
        5,
      ),
      [0.385, 1.176, 0.606],
      [0.03, 0, 0],
    ),
    NEG,
  );
  L.put(
    'fijo',
    'piano',
    box([-0.01, 1.112, 0.566], [0.312, 0.186, 0.013], 0.006, [0.14, -0.17, 0]),
    [0.006, 0.006, 0.0065],
  );
  L.put('fijo', 'alu', box([-0.01, 1.112, 0.5715], [0.317, 0.191, 0.008], 0.004, [0.14, -0.17, 0]), [0.2, 0.2, 0.21]);
  // salidas de aire con aletas
  const rej = (x, y, z, w, h, ry = 0) => {
    const g = new T.Matrix4().compose(
      V(x, y, z),
      new T.Quaternion().setFromEuler(new T.Euler(0.06, ry, 0)),
      V(1, 1, 1),
    );
    const P = (k, q, c) => L.put('fijo', k, q.applyMatrix4(g), c);
    P('plast', box([0, 0, 0.012], [w, h, 0.02], 0.006), [0.004, 0.004, 0.004]);
    for (const s of [-1, 1]) {
      P('alu', box([0, (s * h) / 2, -0.002], [w + 0.008, 0.0045, 0.01], 0.002), ALU);
      P('alu', box([(s * w) / 2, 0, -0.002], [0.0045, h, 0.01], 0.002), ALU);
    }
    for (let i = 0; i < 4; i++)
      P('plast', box([0, ((i - 1.5) * h) / 4.4, -0.001], [w - 0.008, 0.0022, 0.014], 0.001, [0.25, 0, 0]), NE2);
    P('alu', box([w * 0.18, 0, -0.008], [0.016, 0.007, 0.006], 0.002), ALU);
  };
  rej(-0.082, 0.985, 0.583, 0.118, 0.044);
  rej(0.062, 0.985, 0.583, 0.118, 0.044);
  rej(0.7, 1.08, 0.528, 0.112, 0.052, 0.18);
  rej(-0.7, 1.08, 0.528, 0.112, 0.052, -0.18);
  L.put('fijo', 'piano', box([-0.01, 0.93, 0.592], [0.27, 0.03, 0.01], 0.004, [-0.18, 0, 0]), [0.007, 0.007, 0.0075]);
  for (const x of [-0.12, 0.1])
    L.put(
      'fijo',
      'alu',
      mv(
        lathe(
          [
            [0, 0.016],
            [0.0155, 0.016],
            [0.017, 0.012],
            [0.017, 0],
          ],
          28,
        ).rotateX(-Math.PI / 2),
        [x, 0.931, 0.586],
      ),
      ALU,
    );
  // --- consola central ---
  const con = malla(
    (u, v) => {
      const a = (u - 0.5) * 2,
        z = 0.6 - v * 0.9,
        y = 0.905 - 0.075 * Math.min(1, v * 1.7) + 0.004 * Math.sin(v * 3);
      const e = Math.abs(a);
      const w = 0.138;
      return e < 0.72
        ? [(a / 0.72) * w, y - 0.004 * Math.pow(e / 0.72, 8), z]
        : [Math.sign(a) * (w + 0.012 * Math.sin(((e - 0.72) / 0.28) * 1.57)), y - ((e - 0.72) / 0.28) * 0.42, z];
    },
    32,
    24,
    true,
  );
  L.put('fijo', 'plast', con, NEG);
  L.put(
    'fijo',
    'piano',
    malla(
      (u, v) => [
        (u - 0.5) * 0.236,
        0.9105 - 0.075 * Math.min(1, (0.05 + v * 0.56) * 1.7) + 0.0015,
        0.6 - 0.9 * (0.05 + v * 0.56),
      ],
      10,
      18,
      true,
    ),
    [0.006, 0.006, 0.0065],
  );
  for (const s of [-1, 1])
    L.put(
      'fijo',
      'alu',
      tube(
        [
          [s * 0.122, 0.909, 0.56],
          [s * 0.122, 0.878, 0.36],
          [s * 0.122, 0.846, 0.16],
          [s * 0.122, 0.834, 0.05],
        ],
        0.003,
        30,
        8,
      ),
      ALU,
    );
  L.put(
    'fijo',
    'alu',
    mv(
      almohadon(0.036, 0.052, 0.044, (x, y, z, q) => [x * (1 - 0.1 * q.y), y, z + 0.01 * q.y], [8, 8, 8], 4),
      [0.05, 0.882, 0.2],
      [-0.25, 0, 0],
    ),
    ALU,
  );
  L.put(
    'fijo',
    'piano',
    mv(almohadon(0.03, 0.014, 0.034, null, [6, 4, 6], 4), [0.05, 0.911, 0.193], [-0.25, 0, 0]),
    [0.006, 0.006, 0.0065],
  );
  L.put(
    'fijo',
    'alu',
    mv(
      lathe(
        [
          [0, 0.017],
          [0.02, 0.017],
          [0.0225, 0.014],
          [0.0235, 0.0],
          [0.027, -0.002],
        ],
        36,
      ),
      [-0.045, 0.858, 0.175],
      [-0.1, 0, 0],
    ),
    ALU,
  );
  L.put(
    'fijo',
    'piano',
    mv(
      lathe(
        [
          [0, 0.0182],
          [0.0175, 0.0178],
          [0.0195, 0.0165],
        ],
        30,
      ),
      [-0.045, 0.858, 0.175],
      [-0.1, 0, 0],
    ),
    [0.006, 0.006, 0.0065],
  );
  for (const x of [-0.052, 0.052]) {
    L.put(
      'fijo',
      'plast',
      mv(
        lathe(
          [
            [0.036, 0],
            [0.036, -0.06],
            [0, -0.06],
          ],
          28,
        ),
        [x, 0.8855, 0.42],
      ),
      [0.006, 0.006, 0.006],
    );
    L.put(
      'fijo',
      'alu',
      mv(new T.TorusGeometry(0.0375, 0.0022, 8, 34).rotateX(Math.PI / 2), [x, 0.8865, 0.42], [-0.13, 0, 0]),
      ALU,
    );
  }
  L.put(
    'fijo',
    'cuero',
    mv(
      almohadon(
        0.236,
        0.08,
        0.4,
        (x, y, z, q) => [x, y + 0.006 * (1 - q.x * q.x) * (q.y > 0 ? 1 : 0), z],
        [16, 8, 20],
        6,
      ),
      [0, 0.862, -0.42],
    ),
    COG,
  );
  L.put(
    'fijo',
    'hilo',
    costura(
      [
        [0, 0.9085, -0.25],
        [0, 0.9088, -0.42],
        [0, 0.9085, -0.59],
      ],
      0.0095,
    ),
    HILO,
  );
  // --- columna, palancas, pedales ---
  L.put('fijo', 'plast', cyl([0.385, 0.975, 0.56], [0.385, 1.03, 0.4], 0.052, 0.044, 28), NEG);
  for (const s of [-1, 1]) {
    L.put(
      'fijo',
      'plast',
      tube(
        [
          [0.385 + s * 0.04, 1.035, 0.408],
          [0.385 + s * 0.11, 1.055, 0.392],
          [0.385 + s * 0.172, 1.072, 0.384],
        ],
        0.007,
        20,
        12,
      ),
      NE2,
    );
    L.put('fijo', 'alu', cyl([0.385 + s * 0.172, 1.072, 0.384], [0.385 + s * 0.186, 1.076, 0.383], 0.0085), ALU);
  }
  L.put('fijo', 'alu', box([0.3, 0.52, 0.8], [0.06, 0.105, 0.01], 0.004, [0.5, 0, 0]), ALU);
  L.put('fijo', 'alu', box([0.4, 0.54, 0.81], [0.095, 0.06, 0.01], 0.004, [0.5, 0, 0]), ALU);
  // --- puertas ---
  const pz = corte([
    [1.19, 0.846],
    [1.18, 0.822],
    [1.15, 0.806],
    [1.08, 0.802],
    [0.975, 0.812],
    [0.925, 0.798],
    [0.905, 0.744],
    [0.872, 0.73],
    [0.842, 0.746],
    [0.815, 0.8],
    [0.64, 0.826],
    [0.52, 0.8],
    [0.44, 0.815],
    [0.4, 0.85],
  ]);
  const ss_ = T.MathUtils.smoothstep,
    panel = (q, z) => {
      const A = ss_(z, -0.72, -0.5) * ss_(0.62, 0.4, z) + ss_(z, -1.25, -1.1) * ss_(-0.18, -0.32, z),
        lisa = 0.806 + 0.02 * Math.max(0, 1.0 - q.y),
        b = q.y < 0.955 && q.y > 0.79 ? lisa + (q.z - lisa) * Math.min(1, A) : q.z;
      return b - 0.02 * ss_(z, 0.55, 0.98) - 0.03 * ss_(-0.75, -1.27, z);
    };
  const enPuerta = (y, z) => {
    let a = 0,
      b = 1;
    for (let i = 0; i < 18; i++) {
      const m = (a + b) / 2;
      pz(m).y > y ? (a = m) : (b = m);
    }
    return panel(pz(a), z);
  }; // ancho de la puerta a una altura dada
  for (const s of [-1, 1]) {
    L.put(
      'fijo',
      'cuero',
      malla(
        (u, v) => {
          const z = 0.985 - u * 2.26,
            q = pz(v);
          return [s * panel(q, z), q.y, z];
        },
        76,
        64,
        s > 0,
      ),
      [-2, 0, 0],
    );
    const fil = (y, z0, z1, k = 9) =>
      Array.from({length: k}, (_, i) => {
        const z = z0 + ((z1 - z0) * i) / (k - 1);
        return [s * (enPuerta(y, z) - 0.0015), y, z];
      });
    L.put('fijo', 'alu', tube(fil(1.112, 0.9, -0.085), 0.0042, 40, 8), ALU);
    L.put('fijo', 'alu', tube(fil(1.112, -0.115, -1.16), 0.0042, 40, 8), ALU);
    for (const z of [0.36, -0.62]) {
      const x = enPuerta(1.04, z);
      L.put('fijo', 'alu', mv(almohadon(0.012, 0.022, 0.105, null, [4, 6, 14], 4), [s * (x - 0.012), 1.04, z]), ALU);
      L.put(
        'fijo',
        'plast',
        mv(almohadon(0.014, 0.04, 0.135, null, [4, 6, 14], 5), [s * (x - 0.001), 1.04, z]),
        [0.004, 0.004, 0.004],
      );
    }
    L.put('fijo', 'piano', box([s * 0.752, 0.9115, 0.235], [0.052, 0.008, 0.15], 0.003), [0.007, 0.007, 0.0075]);
    for (let i = 0; i < 4; i++)
      L.put(
        'fijo',
        'plast',
        box(
          [s * (0.742 + (i % 2) * 0.022), 0.918, 0.27 - Math.floor(i / 2) * 0.048],
          [0.016, 0.009, 0.03],
          0.003,
          [0.18, 0, 0],
        ),
        NE2,
      );
    L.put(
      'fijo',
      'alu',
      mv(new T.TorusGeometry(0.082, 0.0035, 8, 44).rotateY(Math.PI / 2), [s * 0.812, 0.61, 0.56]),
      ALU,
    );
    L.put(
      'fijo',
      'plast',
      mv(new T.CylinderGeometry(0.08, 0.08, 0.006, 40).rotateZ(Math.PI / 2), [s * 0.815, 0.61, 0.56]),
      [0.008, 0.008, 0.008],
    );
    // parantes tapizados, cinturón
    // siguen el borde del techo pero 4 cm más adentro, para no asomar por afuera de la chapa
    const borde = (z0, z1, n) =>
      Array.from({length: n}, (_, i) => {
        const z = z0 + ((z1 - z0) * i) / (n - 1);
        return [s * (PERFIL.cantX(z) - 0.034), PERFIL.cantY(z) - 0.031, z];
      });
    L.put('fijo', 'tela', tube(borde(0.11, -1.8, 13), 0.019, 48, 12), GRI);
    const col = (y0, x0, y1, x1, z0, z1, w, c) =>
      L.put(
        'fijo',
        'plast',
        malla(
          (u, v) => {
            const a = u * 6.2832,
              y = y0 + (y1 - y0) * v,
              x = x0 + (x1 - x0) * v,
              z = z0 + (z1 - z0) * v;
            return [s * (x + Math.cos(a) * 0.022), y, z + Math.sin(a) * w];
          },
          16,
          8,
        ),
        c,
      );
    col(1.15, 0.822, 1.625, 0.668, -0.1, -0.1, 0.05, NE2);
    col(1.17, 0.812, 1.56, 0.668, -1.04, -1.02, 0.04, NE2);
    L.put(
      'fijo',
      'plast',
      malla(
        (u, v) => {
          const y = 1.5 - 0.95 * v;
          return [s * (0.7 + 0.11 * Math.min(1, v * 1.5)), y, -0.128 + (u - 0.5) * 0.046];
        },
        2,
        14,
      ),
      [0.03, 0.03, 0.032],
    );
    L.put('fijo', 'plast', box([s * 0.7, 1.5, -0.125], [0.022, 0.06, 0.062], 0.006), NEG);
  }
  // --- techo, viseras, espejo interior ---
  L.put(
    'fijo',
    'tela',
    malla(
      (u, v) => {
        const z = 0.215 - v * 1.5,
          x = (u - 0.5) * 2 * (PERFIL.cantX(z) - 0.012);
        return [x, techoY(x, z), z];
      },
      28,
      34,
    ),
    GRI,
  );
  for (const s of [-1, 1])
    L.put(
      'fijo',
      'tela',
      mv(almohadon(0.42, 0.016, 0.15, null, [18, 4, 10], 5), [s * 0.345, 1.628, 0.118], [-0.16, 0, 0]),
      [0.2, 0.195, 0.185],
    );
  L.put('fijo', 'plast', box([0, 1.64, 0.165], [0.15, 0.026, 0.11], 0.01, [-0.2, 0, 0]), NE2);
  const er = V(0, 1.553, 0.335),
    en = OJO.clone()
      .sub(er)
      .normalize()
      .add(V(0.02, -0.05, -1).normalize())
      .normalize(); // la normal del espejo es la bisectriz entre el ojo y la luneta
  const eg = new T.Group();
  eg.position.copy(er);
  eg.lookAt(er.clone().add(en));
  eg.name = 'interior';
  padre.add(eg);
  const LE = new Lote();
  LE.put(
    'e',
    'plast',
    almohadon(0.25, 0.074, 0.03, (x, y, z, q) => [x, y, z - (z > 0 ? 0.007 : 0)], [22, 10, 6], 5),
    NEG,
  );
  LE.montar('e', M, eg);
  const esp = new T.Mesh(new T.PlaneGeometry(0.232, 0.058), espejoMat);
  esp.position.z = 0.0096;
  esp.name = 'espejoInt';
  eg.add(esp);
  L.put('fijo', 'plast', cyl([0, 1.56, 0.35], [0, 1.612, 0.33], 0.01), NEG);
  // --- asientos, piso, baúl ---
  asiento(L, 0.385);
  asiento(L, -0.385);
  L.put(
    'fijo',
    'cuero',
    mv(
      almohadon(
        1.28,
        0.16,
        0.5,
        (x, y, z, q) => [
          x,
          y - (q.y > 0 ? 0.0035 * Math.abs(Math.sin(z * 46)) : 0) - (Math.abs(Math.abs(x) - 0.21) < 0.008 ? 0.012 : 0),
          z,
        ],
        [60, 8, 20],
        6,
      ),
      [0, 0.69, -0.9],
      [-0.12, 0, 0],
    ),
    COG,
  );
  L.put(
    'fijo',
    'cuero',
    mv(
      almohadon(
        1.28,
        0.6,
        0.14,
        (x, y, z, q) => [
          x * (1 - 0.1 * Math.max(0, q.y)),
          y,
          z - (q.z > 0 && Math.abs(Math.abs(x) - 0.21) < 0.008 ? 0.012 : 0),
        ],
        [60, 22, 6],
        6,
      ),
      [0, 1.01, -1.235],
      [-0.42, 0, 0],
    ),
    COG,
  );
  for (const x of [-0.42, 0, 0.42])
    L.put(
      'fijo',
      'cuero',
      mv(almohadon(0.23, 0.115, 0.08, null, [12, 8, 6], 4.5), [x, 1.33, -1.385], [-0.3, 0, 0]),
      NEG,
    );
  L.put('fijo', 'plast', box([0, 1.17, -1.78], [1.46, 0.022, 0.76], 0.008), NE2);
  L.put('fijo', 'tela', box([0, 0.392, -0.35], [1.62, 0.03, 2.9], 0.01), [0.02, 0.02, 0.021]);
  L.put('fijo', 'plast', box([0, 0.72, 1.06], [1.56, 0.86, 0.03], 0.01), [0.004, 0.004, 0.004]);
  L.put('fijo', 'plast', box([0, 0.56, -0.1], [0.26, 0.33, 1.7], 0.04), NEG);
  L.put('fijo', 'plast', box([0, 0.7, -2.15], [1.44, 0.7, 0.04], 0.01), [0.006, 0.006, 0.006]);
  const fil2 = (s, y, z0, z1, k = 9) =>
    Array.from({length: k}, (_, i) => {
      const z = z0 + ((z1 - z0) * i) / (k - 1);
      return [s * (enPuerta(y, z) - 0.0008), y, z];
    });
  // luz ambiente de noche: hilos finos bajo la moldura
  L.put(
    'fijo',
    'led',
    tube(
      [-0.78, -0.4, 0, 0.4, 0.78].map(x => [x, 1.049, 0.6065 - 0.085 * Math.pow(Math.abs(x) / 0.83, 3)]),
      0.0011,
      50,
      5,
    ),
  );
  for (const s of [-1, 1]) L.put('fijo', 'led', tube(fil2(s, 1.1, 0.88, -0.06), 0.0011, 30, 5));
  const g = new T.Group();
  g.name = 'fijo';
  padre.add(g);
  const ms = L.montar('fijo', M, g, {sinSombra: ['led', 'hilo']});
  // --- volante: gira sobre su eje; "giro" recibe el ángulo de la dirección ---
  volante(L);
  const col = new T.Group();
  col.position.copy(VOLANTE.c);
  col.rotation.set(VOLANTE.a, Math.PI, 0);
  col.name = 'columna';
  padre.add(col);
  const giro = new T.Group();
  giro.name = 'giro';
  col.add(giro);
  const M2 = {...M};
  for (const k of ['cuero', 'plast', 'alu', 'piano', 'hilo']) {
    const a = M[k].clone(),
      o = M[k].onBeforeCompile;
    a.onBeforeCompile = s => {
      o(s);
      s.fragmentShader = s.fragmentShader.replace(
        /reflectedLight\.indirectDiffuse\*=mix\([^;]*;/,
        'reflectedLight.indirectDiffuse*=.34;',
      );
    };
    a.customProgramCacheKey = () => 'vol_' + k;
    M2[k] = a;
  }
  L.montar('vol', M2, giro);
  // --- pantallas: se dibujan en un lienzo 2D y se usan como luz propia ---
  const mk = (w, h, cw, ch, p, r) => {
    const c = document.createElement('canvas');
    c.width = cw;
    c.height = ch;
    const t = new T.CanvasTexture(c);
    t.colorSpace = T.SRGBColorSpace;
    t.anisotropy = 8;
    const m = new T.MeshStandardMaterial({
        color: 0x020203,
        roughness: 0.16,
        emissive: 0xffffff,
        emissiveMap: t,
        emissiveIntensity: 1,
        envMapIntensity: 0.35,
      }),
      q = new T.Mesh(new T.PlaneGeometry(w, h), m);
    q.position.set(...p);
    q.rotation.set(...r);
    q.receiveShadow = true;
    padre.add(q);
    return {c, t, m, x: c.getContext('2d')};
  };
  const A = mk(0.34, 0.118, 1152, 400, [0.385, 1.082, 0.5628], [0.24, Math.PI, 0]),
    B = mk(0.296, 0.17, 1024, 588, [-0.011, 1.113, 0.5585], [0.14, Math.PI - 0.17, 0]);
  let mapa = null;
  return {
    g,
    giro,
    ms,
    M,
    espejo: esp,
    pant: [A, B],
    noche(n) {
      M.led.color.setRGB(...(n ? [0.1, 0.2, 0.42] : [0, 0, 0]));
      A.m.emissiveIntensity = n ? 0.16 : 0.85;
      B.m.emissiveIntensity = n ? 0.13 : 0.8;
    },
    casas(rects) {
      // plano de la cuadra para la pantalla central: se dibuja una vez y después solo se mueve
      const c = document.createElement('canvas'),
        k = 5,
        ox = 64,
        oz = 80;
      c.width = 138 * k;
      c.height = 306 * k;
      const x = c.getContext('2d'),
        R = (f, a, b, w, h) => {
          x.fillStyle = f;
          x.fillRect((a + ox) * k, (b + oz) * k, w * k, h * k);
        };
      R('#1a2027', -64, -80, 138, 306);
      R('#1d3527', 29.8, -61, 25.3, 232);
      R('#1d3527', -62, 149.4, 117, 77); // manzanas y plazas
      const C = '#39424d';
      R(C, -3.75, -80, 7.5, 229.5);
      R(C, -64, -71.1, 138, 7.8);
      R(C, 55.1, -80, 7, 306);
      x.beginPath();
      x.arc((-0.5 + ox) * k, (155.8 + oz) * k, 8.15 * k, 0, 7);
      x.fill(); // calles y la vuelta
      R('#2b333c', 44, 171.2, 18.1, 40);
      R('#2c7a3b', 17.4, 171.2, 22.6, 40.3); // playón y supermercado
      for (const r of rects) R(r.c, r.x, r.z, r.w, r.h);
      mapa = {c, k, ox, oz};
    },
    dibujar(d) {
      const F = '"Barlow Condensed","Arial Narrow",sans-serif',
        x = A.x,
        W = 1152,
        H = 400;
      x.fillStyle = '#050608';
      x.fillRect(0, 0, W, H);
      x.textAlign = 'center';
      // velocidad a la izquierda, vueltas a la derecha, estado al medio
      const arco = (cx, v, max, rojo, c) => {
        x.lineWidth = 16;
        x.lineCap = 'butt';
        for (let i = 0; i < 44; i++) {
          const f = i / 43,
            a = 2.42 + f * 4.58;
          x.strokeStyle = f <= v / max ? (rojo && f > rojo ? '#ff4a32' : c) : rojo && f > rojo ? '#4a1a16' : '#1c232c';
          x.beginPath();
          x.arc(cx, 206, 148, a, a + 0.075);
          x.stroke();
        }
      };
      arco(232, d.kmh, 180, 0, '#dfe7ef');
      arco(920, d.rpm, 7000, 0.88, '#7fb4ff');
      x.fillStyle = '#fff';
      x.font = '600 132px ' + F;
      x.fillText(Math.round(d.kmh), 232, 250);
      x.font = '500 34px ' + F;
      x.fillStyle = '#8f9baa';
      x.fillText('km/h', 232, 296);
      x.fillStyle = '#fff';
      x.font = '600 112px ' + F;
      x.fillText(d.marcha, 920, 244);
      x.font = '500 34px ' + F;
      x.fillStyle = '#8f9baa';
      x.fillText((d.rpm / 1000).toFixed(1) + ' x1000', 920, 296);
      x.strokeStyle = '#2b3541';
      x.lineWidth = 3;
      x.beginPath();
      x.moveTo(486, 330);
      x.lineTo(548, 150);
      x.moveTo(666, 330);
      x.lineTo(604, 150);
      x.stroke();
      x.fillStyle = '#aeb9c6';
      x.beginPath();
      x.roundRect(544, 226, 64, 84, 16);
      x.fill();
      x.fillStyle = '#050608';
      x.beginPath();
      x.roundRect(552, 240, 48, 22, 6);
      x.fill();
      if (d.freno) {
        x.fillStyle = '#ff3b28';
        x.fillRect(546, 298, 18, 8);
        x.fillRect(588, 298, 18, 8);
      }
      x.font = '500 32px ' + F;
      x.fillStyle = '#c4ccd6';
      x.fillText(d.hora, 576, 60);
      x.fillText('21 °C', 576, 374);
      if (d.luces) {
        x.fillStyle = '#4bd07a';
        x.font = '600 30px ' + F;
        x.fillText('LUCES', 576, 112);
      }
      for (const [s, q] of [
        [-1, d.gi],
        [1, d.gd],
      ])
        if (q) {
          x.fillStyle = '#39d36a';
          x.beginPath();
          x.moveTo(576 + s * 120, 62);
          x.lineTo(576 + s * 84, 40);
          x.lineTo(576 + s * 84, 84);
          x.fill();
        }
      A.t.needsUpdate = true;
      const y = B.x,
        w = 1024,
        h = 588;
      y.fillStyle = '#12171d';
      y.fillRect(0, 0, w, h);
      if (mapa) {
        y.save();
        y.beginPath();
        y.rect(0, 0, w, h - 92);
        y.clip();
        y.translate(w * 0.5, h * 0.6);
        y.scale(2.6, 2.6);
        y.rotate(d.yaw + Math.PI);
        y.scale(-1, 1);
        y.translate(-d.x * mapa.k, -d.z * mapa.k);
        y.drawImage(mapa.c, -mapa.ox * mapa.k, -mapa.oz * mapa.k);
        y.restore();
        y.fillStyle = '#4f9dff';
        y.beginPath();
        y.moveTo(w * 0.5, h * 0.6 - 26);
        y.lineTo(w * 0.5 + 19, h * 0.6 + 20);
        y.lineTo(w * 0.5, h * 0.6 + 10);
        y.lineTo(w * 0.5 - 19, h * 0.6 + 20);
        y.fill();
      }
      y.fillStyle = 'rgba(10,13,17,.82)';
      y.fillRect(0, 0, w, 64);
      y.fillStyle = '#fff';
      y.textAlign = 'left';
      y.font = '600 38px ' + F;
      y.fillText(d.x > 48 ? 'Avenida Puntero' : d.z < -62 ? 'Calle Bucle' : 'Calle Byte al 100', 28, 45);
      y.textAlign = 'right';
      y.fillText(d.hora, w - 28, 45);
      y.fillStyle = '#0b0e12';
      y.fillRect(0, h - 92, w, 92);
      y.textAlign = 'center';
      y.fillStyle = '#fff';
      y.font = '600 52px ' + F;
      y.fillText('21°', 120, h - 30);
      y.fillText('21°', w - 120, h - 30);
      y.fillStyle = '#8f9baa';
      y.font = '500 34px ' + F;
      y.fillText('AUTO', w / 2, h - 36);
      B.t.needsUpdate = true;
    },
  };
}

// La misma cabina en otro vehículo: se achica o agranda, se junta la fila de atrás si hace falta, y el techo se aprieta contra la chapa nueva.
// Comparte texturas y tableros con la original; el volante y el espejo van aparte, sin deformar, para que sigan siendo redondo y plano.
export function adaptarCabina(
  orig,
  grupo,
  cuerpo,
  espejoMat,
  {k, y, atras = 1, corte: zc = -99, techo = [-9, 9], flanco = -9, Q, ojo},
) {
  const g = grupo.clone(true),
    P = p => V(p.x * k[0], p.y * k[1] + y, p.z * k[2]);
  g.scale.set(...k);
  g.position.y = y;
  for (const m of g.getObjectByName('fijo').children) {
    let q = m.geometry.clone();
    const p = q.attributes.position,
      fuera = new Set();
    for (let i = 0; i < p.count; i++) {
      let z = p.getZ(i);
      if (z < -0.3) z = -0.3 + (z + 0.3) * atras;
      if (z * k[2] < zc) fuera.add((i / 3) | 0);
      p.setZ(i, z);
      if (m.name === 'tela' && p.getY(i) > 1.4 && (z * k[2] < techo[0] || z * k[2] > techo[1])) fuera.add((i / 3) | 0);
      if (z * k[2] < flanco && Math.abs(p.getX(i)) * k[0] > 0.8 && p.getY(i) < 1.12) fuera.add((i / 3) | 0);
      const Z = z * k[2],
        X = Math.abs(p.getX(i)) * k[0],
        Y = p.getY(i) * k[1] + y,
        cx = Q.cantX(Z),
        cy = Q.cantY(Z),
        be = Q.belt(Z);
      if (Y > be + 0.03) {
        const t = Q.top(Z), // techo de la carrocería nueva en ese punto
          te = X < cx ? cy + (t - cy) * (1 - Math.pow(X / cx, 2.3)) : cy;
        if (Y > te - 0.05) p.setY(i, (te - 0.05 - y) / k[1]);
        const w = cx + (0.9 - cx) * Math.max(0, Math.min(1, (cy - Y) / (cy - be))) - 0.04; // y el costado: se angosta hacia arriba
        if (X > w) p.setX(i, (Math.sign(p.getX(i)) * w) / k[0]);
      }
    }
    if (fuera.size) {
      const id = [];
      for (let i = 0; i < p.count; i++) if (!fuera.has((i / 3) | 0)) id.push(i);
      q.setIndex(id);
    }
    m.geometry = q;
    q.computeBoundingSphere();
  }
  const col = g.getObjectByName('columna'),
    eg = g.getObjectByName('interior');
  for (const o of [col, eg]) {
    o.position.copy(P(o.position));
    cuerpo.add(o);
  }
  eg.position.y = Math.min(eg.position.y, Q.top(eg.position.z) - 0.1);
  const n = ojo
    .clone()
    .sub(eg.position)
    .normalize()
    .add(V(0.02, -0.05, -1).normalize())
    .normalize();
  cuerpo.updateMatrixWorld(true);
  eg.lookAt(eg.position.clone().add(n).applyMatrix4(cuerpo.matrixWorld));
  const espejo = eg.getObjectByName('espejoInt');
  espejo.material = espejoMat;
  cuerpo.add(g);
  return {...orig, grupo: g, giro: col.getObjectByName('giro'), espejo};
}
