// GALPÓN ESCONDIDO: chapa acanalada detrás del supermercado. La cortina sube sola cuando te acercás... si lo encontrás.
import * as T from 'three';
import {patch, CAMPO} from './mats.js';
import {col} from './world.js';
import {Lote, box, cyl, malla} from './formas.js';

export const LUGAR = {x: 31.4, z: 217.6, yaw: Math.PI / 2};
export function galpon(scene) {
  const x0 = 28.2,
    x1 = 34.6,
    z0 = 215.1,
    z1 = 220.1,
    H = 2.75,
    zm = (z0 + z1) / 2,
    L = new Lote(),
    G = new T.Group(),
    ab = new T.Group(),
    CH = [0.2, 0.215, 0.215],
    OX = [0.19, 0.1, 0.055];
  const M = {
    chapa: patch(
      new T.MeshStandardMaterial({vertexColors: true, roughness: 0.55, metalness: 0.45, side: T.DoubleSide}),
      'galpon',
      {
        map: `{ float a=texture2D(uNoise,vec2(vWP.x+vWP.z,vWP.y*.35)*.5).r,b=texture2D(uNoise,vec2((vWP.x+vWP.z)*2.3,vWP.y*.4)).g; float ox=smoothstep(.50,.72,a*.6+b*.35+.25*(1.-smoothstep(.0,.9,vWP.y))); diffuseColor.rgb=mix(diffuseColor.rgb*(.75+.4*b),vec3(.20,.085,.035)*(.6+.8*b),ox); }`,
      },
    ),
    mate: patch(new T.MeshStandardMaterial({vertexColors: true, roughness: 0.85, side: T.DoubleSide}), 'galponm', {
      map: `{ float a=texture2D(uNoise,vWP.xz*.7+vWP.y).r; diffuseColor.rgb*=.7+.5*a; }`,
    }),
  };
  const ond = (a, b, h0, h1, ex, c) => {
    // acanalado: una onda de 8 cm a lo largo de la pared
    const l = Math.hypot(b[0] - a[0], b[1] - a[1]),
      n = Math.round(l / 0.0133),
      nx = -(b[1] - a[1]) / l,
      nz = (b[0] - a[0]) / l;
    L.put(
      'g',
      'chapa',
      malla(
        (u, v) => {
          const o = 0.011 * Math.sin((u * l * 6.28319) / 0.08) + ex;
          return [a[0] + (b[0] - a[0]) * u + nx * o, h0 + (h1 - h0) * v, a[1] + (b[1] - a[1]) * u + nz * o];
        },
        n,
        2,
      ),
      c,
    );
  };
  ond([x0, z0], [x1, z0], 0, H + 0.07, 0, CH);
  ond([x0, z1], [x1, z1], 0, H + 0.07, 0, CH);
  ond([x0, z0], [x0, z1], 0, H + 0.07, 0, OX);
  ond([x1, z0], [x1, z0 + 0.75], 0, H + 0.07, 0, CH);
  ond([x1, z1 - 0.75], [x1, z1], 0, H + 0.07, 0, CH);
  L.put(
    'g',
    'chapa',
    malla(
      (u, v) => [
        x0 - 0.2 + (x1 - x0 + 0.45) * v,
        H + 0.1 - 0.05 * v + 0.012 * Math.sin(u * 5.4 * 78.5),
        z0 - 0.2 + 5.4 * u,
      ],
      400,
      2,
    ),
    OX,
  );
  L.put('g', 'mate', box([(x0 + x1) / 2, 0.11, zm], [x1 - x0, 0.21, z1 - z0], 0.005), [0.2, 0.19, 0.175]);
  L.put('g', 'mate', box([x1 + 0.9, 0.105, zm], [1.9, 0.21, 3.6], 0.005), [0.23, 0.215, 0.19]);
  for (const z of [z0 + 0.75, z1 - 0.75])
    L.put('g', 'chapa', box([x1, H / 2, z], [0.1, H, 0.1], 0.01), [0.1, 0.1, 0.1]);
  L.put('g', 'chapa', box([x1, 2.52, zm], [0.32, 0.42, 3.6], 0.02), CH);
  // adentro: cubiertas apiladas, banco de trabajo, tambores y un afiche
  for (const [x, z, n] of [
    [28.75, 215.65, 4],
    [29.45, 215.6, 3],
    [28.75, 219.6, 2],
  ])
    for (let i = 0; i < n; i++)
      L.put(
        'g',
        'mate',
        new T.TorusGeometry(0.235, 0.095, 12, 28).rotateX(Math.PI / 2).translate(x, 0.31 + i * 0.19, z),
        [0.018, 0.018, 0.018],
      );
  L.put('g', 'mate', box([31.2, 0.86, 219.75], [2.0, 0.06, 0.55], 0.01), [0.22, 0.13, 0.07]);
  for (const x of [30.3, 32.1]) L.put('g', 'mate', box([x, 0.45, 219.75], [0.07, 0.8, 0.5], 0.005), [0.1, 0.1, 0.11]);
  L.put('g', 'chapa', box([31.6, 1.03, 219.8], [0.62, 0.28, 0.32], 0.02), [0.4, 0.02, 0.02]);
  L.put('g', 'chapa', cyl([33.6, 0.06, 219.6], [33.6, 0.92, 219.6], 0.28, 0.28, 28), [0.03, 0.1, 0.22]);
  L.montar('g', M, G);
  const luz = new T.MeshBasicMaterial({color: new T.Color(3.2, 0.35, 5), fog: false}),
    cel = new T.MeshBasicMaterial({color: new T.Color(0.4, 2.6, 5), fog: false}),
    tubo = (g, m) => {
      const q = new T.Mesh(g, m);
      G.add(q);
    };
  for (const z of [z0 + 0.12, z1 - 0.12])
    tubo(cyl([x0 + 0.4, 2.3, z], [x1 - 0.4, 2.3, z], 0.018, 0.018, 8), z < zm ? luz : cel);
  tubo(cyl([x0 + 0.1, 2.3, z0 + 0.4], [x0 + 0.1, 2.3, z1 - 0.4], 0.018, 0.018, 8), luz);
  tubo(cyl([x1 + 0.03, 0.235, z0 + 0.85], [x1 + 0.03, 0.235, z1 - 0.85], 0.012, 0.012, 8), luz); // la pista: se escapa luz por abajo de la cortina
  // afiche
  const c = document.createElement('canvas');
  c.width = 256;
  c.height = 340;
  const x = c.getContext('2d');
  x.fillStyle = '#12091f';
  x.fillRect(0, 0, 256, 340);
  const gr = x.createLinearGradient(0, 60, 0, 220);
  gr.addColorStop(0, '#ff3d8b');
  gr.addColorStop(1, '#ffb347');
  x.fillStyle = gr;
  x.beginPath();
  x.arc(128, 140, 82, 0, 7);
  x.fill();
  x.fillStyle = '#12091f';
  for (let i = 0; i < 6; i++) x.fillRect(30, 140 + i * 15, 200, 3 + i);
  x.fillStyle = '#fff';
  x.font = '700 40px Arial';
  x.textAlign = 'center';
  x.fillText('NOCHE', 128, 275);
  x.fillText('CALLEJERA', 128, 316, 220);
  const tx = new T.CanvasTexture(c);
  tx.colorSpace = T.SRGBColorSpace;
  const af = new T.Mesh(new T.PlaneGeometry(0.9, 1.2), new T.MeshStandardMaterial({map: tx, roughness: 0.7}));
  af.position.set(x0 + 0.03, 1.35, zm);
  af.rotation.y = Math.PI / 2;
  G.add(af);
  // cortina: se enrolla hacia arriba
  const cor = new T.Mesh(
    malla((u, v) => [0.012 * Math.sin(v * 2.32 * 78.5), v * 2.32, -1.75 + 3.5 * u], 2, 260),
    new T.MeshStandardMaterial({color: 0x6b7276, roughness: 0.45, metalness: 0.6, side: T.DoubleSide}),
  );
  cor.position.set(x1, 0.05, zm);
  cor.castShadow = cor.receiveShadow = true;
  ab.add(cor);
  G.add(ab);
  G.traverse(o => {
    if (o.isMesh && o !== cor) {
      o.castShadow = o.receiveShadow = true;
      o.userData.st = 1;
    }
  });
  scene.add(G);
  // adentro no crece pasto: se pinta de tierra ese pedazo del plano de las plazas (4 píxeles por metro)
  const mk = CAMPO.uMask.value,
    im = mk?.image;
  if (im?.getContext) {
    const g = im.getContext('2d'),
      k = im.width / CAMPO.w,
      px = (x0 - CAMPO.x0) * k,
      pz = (z0 - CAMPO.z0) * k,
      al = (z1 - z0) * k;
    g.fillStyle = 'rgb(255,0,0)';
    g.fillRect(px, mk.flipY ? im.height - pz - al : pz, (x1 + 1.8 - x0) * k, al);
    mk.needsUpdate = true;
  }
  const muro = (a, b, c, d) => col.b.push({x0: a, x1: b, z0: c, z1: d});
  muro(x0 - 0.05, x1 + 0.05, z0 - 0.06, z0 + 0.06);
  muro(x0 - 0.05, x1 + 0.05, z1 - 0.06, z1 + 0.06);
  muro(x0 - 0.06, x0 + 0.06, z0, z1);
  muro(x1 - 0.06, x1 + 0.06, z0, z0 + 0.75);
  muro(x1 - 0.06, x1 + 0.06, z1 - 0.75, z1);
  const tapa = {x0: x1 - 0.06, x1: x1 + 0.06, z0, z1};
  col.b.push(tapa);
  let k = 0;
  return {
    G,
    visto: false,
    update(dt, p, sonido) {
      const d = Math.hypot(p.x - (x1 + 0.5), p.z - zm),
        cerca = d < 6.5;
      if (cerca && k === 0) sonido?.();
      k = Math.max(0, Math.min(1, k + (cerca ? dt : -dt) * 0.55));
      cor.scale.y = 1 - 0.95 * k;
      cor.position.y = 0.05 + 2.2 * k;
      tapa.z1 = k > 0.75 ? z0 : z1;
      tapa.z0 = z0;
      const nuevo = cerca && !this.visto;
      if (nuevo) this.visto = true;
      return nuevo;
    },
  };
}
