// DETALLES DE CALLE: lo que hace que una cuadra parezca usada. Mugre, yuyos, hojas, basura, tapas, papeles, pájaros y equipos en las fachadas.
// Todo se ubica solo: los canastos y postes se leen de la lista de obstáculos, y las paredes se buscan tirando rayos desde la calle.
import * as T from 'three';
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js';
import {patch, MAT} from './mats.js';
import {col, groundY} from './world.js';
import {V, cyl, box, tube, mv, Lote} from './formas.js';

let semilla = 7;
const R = () => ((semilla = (semilla * 16807) % 2147483647) - 1) / 2147483646, // azar repetible: la cuadra sale igual cada vez
  rr = (a, b) => a + (b - a) * R(),
  UP = V(0, 1, 0);

// ---------- láminas pintadas (calcomanías): una sola textura con todos los dibujos en una grilla de 4 x 4 ----------
function atlas() {
  const N = 2048,
    L = N / 4,
    c = document.createElement('canvas');
  c.width = c.height = N;
  const x = c.getContext('2d');
  const celda = (i, f) => {
    x.save();
    x.beginPath();
    x.rect((i % 4) * L, ((i / 4) | 0) * L, L, L);
    x.clip();
    x.translate((i % 4) * L + L / 2, ((i / 4) | 0) * L + L / 2);
    f();
    x.restore();
  };
  const ruido = (n, r, col, a) => {
    for (let i = 0; i < n; i++) {
      const an = R() * 6.28,
        d = Math.sqrt(R()) * r;
      x.fillStyle = `rgba(${col},${a * R()})`;
      x.beginPath();
      x.arc(Math.cos(an) * d, Math.sin(an) * d, rr(0.5, 3.5), 0, 7);
      x.fill();
    }
  };
  const tapa = (redonda, txt) => {
    const r = 225;
    const forma = k => {
      x.beginPath();
      redonda ? x.arc(0, 0, r * k, 0, 7) : x.rect(-r * k, -r * k * 0.72, 2 * r * k, 1.44 * r * k);
    };
    x.fillStyle = '#55504a';
    forma(1.1);
    x.fill();
    x.fillStyle = '#191614';
    forma(1);
    x.fill();
    x.fillStyle = '#4a423b';
    forma(0.965);
    x.fill();
    x.save();
    forma(0.86);
    x.clip();
    x.fillStyle = '#2b2622';
    for (let i = -9; i < 9; i++)
      for (let j = -9; j < 9; j++) {
        x.save();
        x.translate(i * 28 + 14, j * 28 + 14);
        x.rotate((i + j) % 2 ? 0.785 : -0.785);
        x.fillRect(-13, -4, 26, 8);
        x.fillStyle = 'rgba(150,135,118,.5)';
        x.fillRect(-12, -4, 24, 2);
        x.fillStyle = '#2b2622';
        x.restore();
      }
    x.restore();
    x.fillStyle = '#453d36';
    x.fillRect(-105, -34, 210, 68);
    x.font = '700 50px Arial';
    x.textAlign = 'center';
    x.textBaseline = 'middle';
    x.fillStyle = '#1c1816';
    x.fillText(txt, 2, 4);
    x.fillStyle = '#8b7e70';
    x.fillText(txt, 0, 1);
    ruido(500, 230, '105,62,34', 0.35);
  };
  celda(0, () => tapa(true, 'CLOACA'));
  celda(1, () => tapa(false, 'AGUA'));
  celda(2, () => tapa(false, 'GAS'));
  celda(3, () => {
    // mancha de aceite
    for (let k = 0; k < 9; k++) {
      const g = x.createRadialGradient(0, 0, 5, 0, 0, rr(60, 200));
      g.addColorStop(0, 'rgba(12,10,9,.34)');
      g.addColorStop(0.7, 'rgba(16,13,11,.16)');
      g.addColorStop(1, 'rgba(16,13,11,0)');
      x.save();
      x.translate(rr(-45, 45), rr(-45, 45));
      x.scale(rr(0.6, 1), rr(0.6, 1));
      x.fillStyle = g;
      x.fillRect(-256, -256, 512, 512);
      x.restore();
    }
    ruido(60, 230, '10,9,8', 0.8);
  });
  const grieta = (n, w, colr, ram, dv = 0.7) => {
    x.strokeStyle = colr;
    x.lineCap = 'round';
    const ir = (px, py, a, l, w) => {
      const a0 = a;
      for (let i = 0; i < l; i++) {
        x.lineWidth = w * rr(0.5, 1.3);
        x.beginPath();
        x.moveTo(px, py);
        a = (a - a0) * 0.6 + a0 + rr(-dv, dv);
        px += Math.cos(a) * 13;
        py += Math.sin(a) * 13;
        x.lineTo(px, py);
        x.stroke();
        if (R() < ram && w > 1.2) ir(px, py, a + (R() < 0.5 ? 0.9 : -0.9), rr(4, 12), w * 0.55);
      }
    };
    for (let i = 0; i < n; i++) ir(-262, rr(-90, 90), 0, 40, w);
  };
  celda(4, () => grieta(1, 4, 'rgba(24,20,17,.85)', 0.12));
  celda(5, () => grieta(1, 8, 'rgba(34,32,30,.6)', 0.05, 0.4)); // grieta sellada con brea
  celda(6, () => {
    x.fillStyle = 'rgba(66,63,59,.8)';
    x.beginPath();
    for (let i = 0; i <= 40; i++) {
      const s = i / 10,
        k = s % 1,
        L2 = 215,
        e = () => rr(-5, 5);
      const p =
        s < 1
          ? [-L2 + 2 * L2 * k, -L2]
          : s < 2
            ? [L2, -L2 + 2 * L2 * k]
            : s < 3
              ? [L2 - 2 * L2 * k, L2]
              : [-L2, L2 - 2 * L2 * k];
      x.lineTo(p[0] + e(), p[1] + e());
    }
    x.fill();
    x.lineWidth = 7;
    x.strokeStyle = 'rgba(26,24,22,.6)';
    x.stroke();
    ruido(9000, 300, '128,120,108', 0.5);
    ruido(4000, 300, '30,28,26', 0.5);
  }); // bacheo
  celda(7, () => {
    for (let i = 0; i < 26; i++) {
      x.fillStyle = `rgba(28,25,23,${rr(0.35, 0.75)})`;
      x.beginPath();
      x.ellipse(rr(-235, 235), rr(-235, 235), rr(4, 10), rr(4, 9), R() * 3, 0, 7);
      x.fill();
    }
  }); // chicles viejos
  const hoja = (f, t, r, col1) => {
    const w = 170,
      h = 235;
    x.save();
    x.fillStyle = f;
    x.fillRect(-w, -h, 2 * w, 2 * h);
    x.fillStyle = col1;
    x.textAlign = 'center';
    t.forEach(([s, y, z]) => {
      x.font = `700 ${z}px Arial`;
      x.fillText(s, 0, y, 310);
    });
    r && r();
    x.globalCompositeOperation = 'source-atop';
    for (let i = 0; i < 9; i++) {
      x.fillStyle = `rgba(90,70,40,${rr(0.03, 0.12)})`;
      x.fillRect(rr(-w, w), -h, rr(8, 70), 2 * h);
    }
    x.restore();
  };
  celda(8, () =>
    hoja(
      '#efeadd',
      [
        ['SE BUSCA', -165, 58],
        ['TOTO', 125, 64],
        ['perrito marrón', 172, 34],
        ['preguntar en el chino', 208, 27],
      ],
      () => {
        x.fillStyle = '#c9bda5';
        x.fillRect(-120, -140, 240, 200);
        x.fillStyle = '#6b4526';
        x.beginPath();
        x.ellipse(0, -20, 62, 70, 0, 0, 7);
        x.fill();
        x.beginPath();
        x.ellipse(-62, -40, 22, 52, 0.4, 0, 7);
        x.ellipse(62, -40, 22, 52, -0.4, 0, 7);
        x.fill();
        x.fillStyle = '#caa27a';
        x.beginPath();
        x.ellipse(0, 10, 34, 30, 0, 0, 7);
        x.fill();
        x.fillStyle = '#120d0a';
        for (const [a, b, c] of [
          [-24, -38, 8],
          [24, -38, 8],
          [0, -4, 12],
        ]) {
          x.beginPath();
          x.arc(a, b, c, 0, 7);
          x.fill();
        }
      },
      '#1b1b1b',
    ),
  );
  celda(9, () =>
    hoja(
      '#f2d23c',
      [
        ['FLETES', -120, 88],
        ['Y MUDANZAS', -50, 50],
        ['BARATO', 60, 74],
        ['a toda hora', 130, 44],
      ],
      0,
      '#1d1a12',
    ),
  );
  celda(10, () =>
    hoja(
      '#dfe9ef',
      [
        ['CLASES DE', -140, 50],
        ['GUITARRA', -72, 62],
        ['niños y adultos', 0, 36],
        ['a domicilio', 50, 36],
      ],
      () => {
        x.strokeStyle = '#33506b';
        x.lineWidth = 3;
        for (let i = -4; i < 5; i++) {
          x.beginPath();
          x.moveTo(i * 38, 130);
          x.lineTo(i * 38, 235);
          x.stroke();
        }
      },
      '#33506b',
    ),
  );
  celda(11, () => {
    x.fillStyle = '#d9d4c4';
    x.fillRect(-70, -200, 140, 400);
    x.fillStyle = '#1a1a1a';
    x.font = '700 96px Arial';
    x.textAlign = 'center';
    ['4', '1', '7'].forEach((s, i) => x.fillText(s, 0, -85 + i * 115));
    ruido(300, 230, '110,60,30', 0.4);
  });
  celda(12, () => {
    for (let i = 0; i < 40; i++) {
      const g = x.createLinearGradient(0, -250, 0, rr(60, 250));
      g.addColorStop(0, `rgba(44,36,28,${rr(0.05, 0.3)})`);
      g.addColorStop(1, 'rgba(44,36,28,0)');
      x.fillStyle = g;
      x.fillRect(rr(-190, 170), -250, rr(4, 30), 500);
    }
  }); // chorreadura
  const t = new T.CanvasTexture(c);
  t.colorSpace = T.SRGBColorSpace;
  t.anisotropy = 8;
  return t;
}
// plano con el dibujo i de la grilla
const lam = (i, w, h) => {
  const g = new T.PlaneGeometry(w, h),
    u = g.attributes.uv;
  for (let k = 0; k < 4; k++)
    u.setXY(k, ((i % 4) + 0.004 + u.getX(k) * 0.992) / 4, 1 - (((i / 4) | 0) + 0.996 - u.getY(k) * 0.992) / 4);
  return g;
};

export function detalles(scene) {
  const G = new T.Group();
  scene.updateMatrixWorld(true);
  const L = new Lote(),
    calcos = [];
  const poner = (g, p, q, s = 1) =>
    g.applyMatrix4(new T.Matrix4().compose(p, q, typeof s === 'number' ? V(s, s, s) : s));
  const piso = (i, x, z, w, h, a = 0) => {
    const ax = Math.abs(x);
    calcos.push(
      lam(i, w, h)
        .rotateX(-Math.PI / 2)
        .rotateY(a)
        .translate(x, (ax < 3.6 ? 0 : groundY(x, z)) + 0.012, z),
    );
  };

  // ---------- rayos: para saber dónde hay una pared, un poste o un techo ----------
  const mallas = [];
  scene.traverse(m => {
    if (
      m.isMesh &&
      !m.isInstancedMesh &&
      !m.isSkinnedMesh &&
      m.material &&
      !Array.isArray(m.material) &&
      ['plaster', 'pole', 'wood', 'brickw', 'roofFlat', 'metal'].some(k => m.material === MAT[k])
    )
      mallas.push(m);
  });
  const ray = new T.Raycaster(),
    tiro = (o, d, far = 20) => {
      ray.set(o, d);
      ray.far = far;
      const h = ray.intersectObjects(mallas, false)[0];
      return (
        h && {
          p: h.point,
          n: h.face.normal.clone().transformDirection(h.object.matrixWorld),
          d: h.distance,
          m: h.object.material,
        }
      );
    };

  // ---------- bolsas de basura: esfera deformada con pliegues que nacen en el nudo ----------
  const bolsa = () => {
    const g = new T.IcosahedronGeometry(1, 14),
      p = g.attributes.position,
      v = V(),
      f = [rr(0, 6), rr(0, 6), rr(0, 6)],
      n = 9 + ((R() * 4) | 0);
    for (let i = 0; i < p.count; i++) {
      v.fromBufferAttribute(p, i);
      const a = Math.atan2(v.z, v.x),
        t = Math.max(0, v.y),
        k = t ** 3;
      let r =
        1 +
        0.07 * Math.sin(v.x * 4 + f[0]) * Math.sin(v.z * 5 + f[1]) +
        0.035 * Math.abs(Math.sin(v.x * 9 + v.y * 6 + f[2])) +
        0.03 * Math.abs(Math.sin(a * 7 + v.y * 9));
      r *= 1 + (0.02 + 0.1 * k) * Math.sin(a * n + v.y * 2);
      const ang = 1 - 0.72 * Math.max(0, (t - 0.72) / 0.28); // se angosta hacia el nudo
      v.set(v.x * r * ang, v.y * r * (v.y > 0 ? 1.02 + 0.28 * Math.max(0, (t - 0.86) / 0.14) : 0.72), v.z * r * ang);
      p.setXYZ(i, v.x, v.y, v.z);
    }
    g.computeVertexNormals();
    const o = new T.ConeGeometry(0.17, 0.3, 14, 4, true).toNonIndexed();
    o.rotateX(Math.PI).translate(0, 1.36, 0); // orejas del nudo
    const q = o.attributes.position;
    for (let i = 0; i < q.count; i++) {
      const a = Math.atan2(q.getZ(i), q.getX(i));
      q.setY(i, q.getY(i) + 0.07 * Math.sin(a * 5));
      q.setX(i, q.getX(i) * 1.5);
    }
    o.computeVertexNormals();
    return mergeGeometries([g.index ? g.toNonIndexed() : g, o]);
  };
  const M = {
    bolsa: patch(new T.MeshStandardMaterial({vertexColors: true, roughness: 0.26, side: T.DoubleSide}), 'dbolsa', {}),
    liso: patch(new T.MeshStandardMaterial({vertexColors: true, roughness: 0.55, side: T.DoubleSide}), 'dliso', {
      map: `{ float a=texture2D(uNoise,(vWP.xz+vWP.y)*1.3).r,b=texture2D(uNoise,vec2(vWP.x+vWP.z,vWP.y*.3)*2.1).g; diffuseColor.rgb*=.72+.36*a; diffuseColor.rgb=mix(diffuseColor.rgb,diffuseColor.rgb*vec3(.60,.50,.40),smoothstep(.55,.8,b)*.6); }`,
    }),
    mate: patch(new T.MeshStandardMaterial({vertexColors: true, roughness: 0.9}), 'dmate', {}),
  };
  const NEG = [0.012, 0.012, 0.014],
    VER = [0.02, 0.085, 0.04],
    BLA = [0.62, 0.63, 0.62],
    colB = () => (R() < 0.62 ? NEG : R() < 0.6 ? VER : BLA);
  const canastos = col.c.filter(c => c.r === 0.12 && Math.abs(c.x) < 7.5),
    postes = col.c.filter(c => c.r === 0.16 && Math.abs(c.x) < 7.5);
  for (const c of canastos) {
    const n = R() < 0.25 ? 0 : 1 + ((R() * 2) | 0);
    for (let i = 0; i < n; i++) {
      const s = rr(0.17, 0.205);
      L.put(
        'a',
        'bolsa',
        bolsa()
          .scale(s, s * 1.05, s * 1.15)
          .rotateY(R() * 6)
          .translate(c.x + rr(-0.02, 0.02), 1.06 + s * 0.74, c.z + (n > 1 ? (i ? 0.23 : -0.22) : rr(-0.15, 0.15))),
        colB(),
      );
    }
    if (R() < 0.3) {
      const s = 0.23,
        z = c.z + 0.5;
      L.put(
        'a',
        'bolsa',
        bolsa()
          .scale(s, s, s * 1.1)
          .rotateY(R() * 6)
          .translate(c.x + 0.05, groundY(c.x, z) + s * 0.7, z),
        colB(),
      );
    }
  }
  // cajón de verdura vacío junto a un canasto
  canastos
    .filter((_, i) => i % 4 === 1)
    .forEach(c => {
      const x = c.x - Math.sign(c.x) * 0.02,
        z = c.z - 0.75,
        y = groundY(x, z);
      for (let k = 0; k < 3; k++)
        for (const s of [-1, 1]) {
          L.put(
            'a',
            'mate',
            new T.BoxGeometry(0.5, 0.055, 0.009).translate(x, y + 0.05 + k * 0.075, z + s * 0.15),
            [0.42, 0.3, 0.17],
          );
          L.put(
            'a',
            'mate',
            new T.BoxGeometry(0.009, 0.055, 0.3).translate(x + s * 0.25, y + 0.05 + k * 0.075, z),
            [0.38, 0.27, 0.15],
          );
        }
      for (let k = -2; k < 3; k++)
        L.put(
          'a',
          'mate',
          new T.BoxGeometry(0.5, 0.008, 0.05).translate(x, y + 0.02, z + k * 0.062),
          [0.4, 0.29, 0.16],
        );
    });

  // ---------- postes: zuncho, chapa con número, papeles pegados, rollo de cable, transformador, caja de internet y palomas ----------
  let np = 0;
  const trafos = new Set([1, 6]);
  postes
    .sort((a, b) => a.z - b.z)
    .forEach((c, i) => {
      const alfrente = -Math.sign(c.x);
      const pegar = (dib, y, w, h, giro, dx = 0, dz = 0) => {
        const d = V(dx || (dz ? 0 : -Math.sign(c.x)), 0, dz).normalize(),
          t = tiro(V(c.x, y, c.z).addScaledVector(d, 0.5), d.clone().negate(), 0.7);
        if (!t || t.m !== MAT.pole) return;
        const n = d,
          g = new T.PlaneGeometry(w, h, 6, 1),
          base = lam(dib, w, h).attributes.uv,
          u = g.attributes.uv,
          p = g.attributes.position;
        for (let k = 0; k < p.count; k++) {
          const s = u.getX(k);
          u.setXY(
            k,
            base.getX(0) + (base.getX(1) - base.getX(0)) * s,
            base.getY(2) + (base.getY(0) - base.getY(2)) * u.getY(k),
          );
          p.setZ(k, -(p.getX(k) ** 2) * 3.4);
        }
        g.computeVertexNormals();
        calcos.push(
          poner(
            g.rotateZ(giro),
            t.p.clone().addScaledVector(n, 0.006),
            new T.Quaternion().setFromUnitVectors(V(0, 0, 1), n),
          ).toNonIndexed(),
        );
      };
      pegar(11, 2.35, 0.085 * 4, 0.34, 0, 0, i % 2 ? 1 : -1);
      if (R() < 0.75) pegar(8 + (np++ % 3), 1.55, 0.31, 0.31, rr(-0.06, 0.06), 0, 1);
      if (R() < 0.6) pegar(8 + (np++ % 3), 1.6, 0.31, 0.31, rr(-0.08, 0.08), 0, -1);
      if (R() < 0.5) pegar(8 + (np++ % 3), 1.35, 0.31, 0.31, rr(-0.08, 0.08), Math.sign(c.x));
      const eje = tiro(V(c.x, 5.4, c.z + 0.8), V(0, 0, -1), 1.2),
        ex = c.x,
        ez = eje ? eje.p.z - 0.1 : c.z;
      for (const y of [2.05, 5.05])
        L.put(
          'a',
          'liso',
          new T.CylinderGeometry(0.128, 0.13, 0.03, 20, 1, true).translate(ex, y, ez),
          [0.17, 0.165, 0.155],
        );
      if (i % 2)
        for (let k = 0; k < 5; k++)
          L.put(
            'a',
            'mate',
            new T.TorusGeometry(0.2 + R() * 0.03, 0.007, 6, 36)
              .rotateY(Math.PI / 2 + rr(-0.1, 0.1))
              .rotateX(R() * 3)
              .translate(ex + alfrente * (0.13 + k * 0.007), 5.15, ez),
            [0.012, 0.012, 0.013],
          );
      if (i % 3 === 0) {
        L.put('a', 'liso', box([ex + alfrente * 0.2, 4.45, ez], [0.13, 0.36, 0.25], 0.012), [0.2, 0.205, 0.21]);
        for (let k = 0; k < 4; k++)
          L.put(
            'a',
            'mate',
            tube(
              [
                [ex + alfrente * 0.2, 4.28, ez - 0.08 + k * 0.05],
                [ex + alfrente * 0.22, 4.1 - k * 0.03, ez - 0.05 + k * 0.03],
                [ex + alfrente * 0.12, 4.6, ez + 0.13],
                [ex + alfrente * 0.11, 5.3, ez + 0.05],
              ],
              0.006,
              20,
              5,
            ),
            [0.014, 0.014, 0.015],
          );
      }
      if (trafos.has(i)) {
        // transformador: cuba con aletas, tapa y tres aisladores
        const tx = ex + alfrente * 0.5,
          y = 5.65,
          gris = [0.36, 0.385, 0.38];
        L.put('a', 'liso', new T.CylinderGeometry(0.27, 0.27, 0.78, 32).translate(tx, y, ez), gris);
        L.put('a', 'liso', new T.CylinderGeometry(0.285, 0.285, 0.04, 32).translate(tx, y + 0.4, ez), gris);
        for (let k = 0; k < 18; k++) {
          const a = (k / 18) * 6.283;
          if (Math.cos(a) * -alfrente > 0.8) continue;
          L.put(
            'a',
            'liso',
            new T.BoxGeometry(0.075, 0.56, 0.008)
              .translate(0.3, 0, 0)
              .rotateY(a)
              .translate(tx, y - 0.02, ez),
            gris,
          );
        }
        for (let k = -1; k < 2; k++) {
          for (let q = 0; q < 4; q++)
            L.put(
              'a',
              'liso',
              new T.CylinderGeometry(0.03, 0.045, 0.035, 14).translate(tx + 0.02, y + 0.44 + q * 0.04, ez + k * 0.15),
              [0.2, 0.085, 0.05],
            );
          L.put(
            'a',
            'mate',
            tube(
              [
                [tx + 0.02, y + 0.6, ez + k * 0.15],
                [tx - alfrente * 0.1, y + 0.95, ez + k * 0.18],
                [ex, 7.1, ez + k * 0.05],
              ],
              0.006,
              16,
              5,
            ),
            NEG,
          );
        }
        for (const s of [-0.2, 0.2])
          L.put('a', 'liso', box([ex + alfrente * 0.2, y + s, ez], [0.34, 0.06, 0.12], 0.006), [0.3, 0.3, 0.3]);
      }
      if (R() < 0.6)
        for (let k = 0, n = 1 + ((R() * 3) | 0); k < n; k++) {
          const x = c.x + (k - 1) * 0.42 + rr(-0.06, 0.06),
            t = tiro(V(x, 9, ez), V(0, -1, 0), 4);
          if (t && t.p.y > 6.4) paloma(V(x, t.p.y, t.p.z), rr(-0.4, 0.4) + (R() < 0.5 ? 3.14 : 0));
        }
    });
  function paloma(p, giro, cab = 0, D = L, gr = 'a', alas = true) {
    const es = (r, s, q, a = 0) =>
      new T.SphereGeometry(r, 18, 12)
        .scale(...s)
        .rotateX(a)
        .translate(...q);
    const gris = [0.17, 0.185, 0.21],
      osc = [0.05, 0.055, 0.07],
      pon = (g, c, m = 'mate') => D.put(gr, m, g.rotateY(giro).translate(p.x, p.y, p.z), c);
    pon(es(0.07, [0.85, 0.82, 1.65], [0, 0.115, 0], -0.42), gris);
    pon(es(0.043, [0.95, 1.6, 0.95], [0, 0.185, 0.072], 0.25), [0.06, 0.12, 0.1]);
    pon(es(0.031, [0.9, 0.95, 1.12], [cab, 0.25, 0.095]), [0.1, 0.115, 0.14]);
    pon(new T.ConeGeometry(0.008, 0.03, 8).rotateX(Math.PI / 2).translate(cab, 0.246, 0.139), osc);
    pon(new T.BoxGeometry(0.062, 0.012, 0.13).rotateX(0.36).translate(0, 0.078, -0.145), osc);
    for (const s of [-1, 1]) {
      if (alas) {
        pon(es(0.055, [0.24, 0.75, 1.85], [s * 0.052, 0.122, -0.022], -0.36), [0.24, 0.255, 0.28]);
        for (const z of [-0.055, -0.025])
          pon(new T.BoxGeometry(0.006, 0.05, 0.014).translate(s * 0.0655, 0.112, z), osc);
      }
      pon(cyl([s * 0.02, 0, 0.01], [s * 0.022, 0.065, 0.004], 0.0045, 0.006, 6), [0.4, 0.12, 0.09]);
      pon(new T.BoxGeometry(0.018, 0.005, 0.04).translate(s * 0.02, 0.003, 0.018), [0.4, 0.12, 0.09]);
    }
  }
  // las del piso son aparte: caminan, picotean y salen volando si se acerca alguien
  const aves = [],
    LA = new Lote();
  paloma(V(0, 0, 0), 0, 0, LA, 'quieta');
  paloma(V(0, 0, 0), 0, 0, LA, 'cuerpo', false);
  LA.put(
    'ala',
    'mate',
    new T.SphereGeometry(0.1, 14, 8).scale(1.25, 0.07, 0.62).translate(0.12, 0, -0.01),
    [0.24, 0.255, 0.28],
  );
  for (const [x, z] of [
    [0.3, -1.4],
    [0.9, -1.9],
    [0.7, -1.0],
    [0.1, -2.1],
    [2.1, -21.4],
    [1.7, -20.7],
    [2.4, -20.9],
    [-1.2, 31.4],
    [-0.6, 32],
    [-1.6, 32.3],
  ]) {
    const o = new T.Group(),
      q = new T.Group(),
      v = new T.Group(),
      al = [1, -1].map(s => {
        const a = new T.Group();
        LA.montar('ala', M, a);
        a.scale.x = s;
        a.position.set(s * 0.035, 0.15, 0);
        v.add(a);
        return a;
      });
    LA.montar('quieta', M, q);
    LA.montar('cuerpo', M, v);
    o.add(q, v);
    G.add(o);
    o.position.set(x, 0, z);
    o.rotation.y = R() * 6.28;
    aves.push({o, q, v, al, x, z, t: -1, f: R() * 9, dir: 0, paso: 0});
  }

  // ---------- fachadas: aires acondicionados donde el rayo encuentra una pared lisa, y antenas de TV satelital en los techos ----------
  // Los lugares salen de una búsqueda con rayos: cinco rayos desde la calle contra cada frente; si los cinco pegan a la misma
  // distancia, ahí hay pared lisa. Tardaba 5 segundos, así que se corrió una vez y acá quedó el resultado (lado, z, x de la pared).
  const AIRES = [
    [-1, -49.9, -11.1],
    [-1, 2.6, -11.2],
    [-1, 65.6, -11.9],
    [1, -51.4, 10.9],
    [1, -25.6, 11.5],
    [1, -14.2, 10.1],
    [1, -4.9, 11.3],
    [1, 14.0, 11.4],
    [1, 24.8, 11.5],
    [1, 34.4, 11.1],
    [1, 49.1, 11.5],
    [1, 63.2, 11.5],
  ];
  // lado, x, altura del techo, z
  const PLATOS = [
    [-1, -12.79, 3.27, -37],
    [-1, -12.87, 3.27, -19.9],
    [-1, -12.88, 3.55, -2.8],
    [-1, -12.63, 3.49, 14.6],
    [-1, -12.91, 3.2, 46.1],
    [-1, -11.59, 3.3, 63.2],
    [1, 11.87, 3.3, -52],
    [1, 11.75, 4.46, -34.9],
    [1, 12.05, 4.05, -17.8],
    [1, 12.96, 3.47, 0.8],
    [1, 12.78, 4.86, 23.6],
    [1, 12.34, 3.21, 44.3],
    [1, 11.5, 3.29, 61.4],
  ];
  for (const [s, z, X] of AIRES) {
    const x = X - s * 0.25,
      y = 2.3,
      b = [0.6, 0.595, 0.56];
    L.put('a', 'liso', box([x, y, z], [0.3, 0.56, 0.8], 0.02), b);
    const f = x - s * 0.152;
    L.put(
      'a',
      'mate',
      new T.CircleGeometry(0.225, 36).rotateY((-s * Math.PI) / 2).translate(f - s * 0.001, y, z - 0.12),
      [0.015, 0.015, 0.016],
    );
    for (let k = 1; k < 7; k++)
      L.put(
        'a',
        'liso',
        new T.TorusGeometry(k * 0.036, 0.0035, 5, 36).rotateY(Math.PI / 2).translate(f - s * 0.008, y, z - 0.12),
        b,
      );
    for (let k = 0; k < 3; k++)
      L.put(
        'a',
        'liso',
        new T.BoxGeometry(0.006, 0.45, 0.012).rotateX((k * Math.PI) / 3).translate(f - s * 0.01, y, z - 0.12),
        b,
      );
    for (let k = 0; k < 9; k++)
      L.put(
        'a',
        'mate',
        new T.BoxGeometry(0.004, 0.012, 0.16).translate(f, y - 0.17 + k * 0.042, z + 0.27),
        [0.1, 0.1, 0.1],
      );
    for (const o of [-0.28, 0.28]) {
      L.put('a', 'liso', box([X - s * 0.2, y - 0.3, z + o], [0.4, 0.035, 0.035], 0.003), [0.5, 0.5, 0.48]);
      L.put('a', 'liso', cyl([X, y - 0.56, z + o], [X - s * 0.36, y - 0.31, z + o], 0.013, 0.013, 8), [0.5, 0.5, 0.48]);
    }
    L.put(
      'a',
      'mate',
      tube(
        [
          [x + s * 0.05, y - 0.2, z + 0.4],
          [X - s * 0.06, y - 0.28, z + 0.5],
          [X - s * 0.02, y - 0.1, z + 0.52],
          [X + s * 0.01, y + 0.42, z + 0.52],
        ],
        0.02,
        24,
        8,
      ),
      [0.66, 0.65, 0.6],
    );
    L.put(
      'a',
      'mate',
      tube(
        [
          [x + s * 0.08, y - 0.28, z + 0.32],
          [X - s * 0.02, y - 0.5, z + 0.36],
          [X - s * 0.015, 0.7, z + 0.36],
        ],
        0.008,
        24,
        6,
      ),
      [0.3, 0.3, 0.28],
    );
    calcos.push(
      lam(12, 0.8, 1.5)
        .rotateY((-s * Math.PI) / 2)
        .translate(X - s * 0.008, y - 1.05, z),
    );
  }
  for (const [, px, py, pz] of PLATOS) {
    const q = V(px, py, pz),
      y = q.y + 0.75;
    L.put('a', 'liso', cyl([q.x, q.y - 0.1, q.z], [q.x, y, q.z], 0.02, 0.02, 10), [0.42, 0.42, 0.42]);
    const pl = new T.SphereGeometry(0.62, 32, 8, 0, 6.2832, 0, 0.52).rotateX(-Math.PI / 2).translate(0, 0, 0.6);
    const M4 = new T.Matrix4().compose(
      V(q.x, y, q.z),
      new T.Quaternion().setFromEuler(new T.Euler(-0.75, 0.5, 0, 'YXZ')),
      V(1, 1, 1),
    );
    L.put('a', 'liso', pl.applyMatrix4(M4), [0.55, 0.56, 0.57]);
    L.put(
      'a',
      'liso',
      tube(
        [
          [0, -0.3, 0.05],
          [0, -0.22, 0.28],
          [0, -0.06, 0.46],
        ],
        0.011,
        12,
        6,
      ).applyMatrix4(M4),
      [0.35, 0.35, 0.35],
    );
    L.put(
      'a',
      'liso',
      new T.CylinderGeometry(0.028, 0.034, 0.1, 14)
        .rotateX(Math.PI / 2)
        .translate(0, -0.03, 0.48)
        .applyMatrix4(M4),
      [0.6, 0.6, 0.6],
    );
  }

  // ---------- calzada y vereda ----------
  for (const [x, z] of [
    [0.35, -44],
    [0.3, -9.5],
    [0.4, 27],
    [0.3, 66],
  ])
    piso(0, x, z, 0.78, 0.78, R() * 6);
  for (const [x, z, w, h, a] of [
    [-1.7, -17.5, 1.7, 2.3, 0.02],
    [1.9, 9.2, 1.3, 1.9, -0.03],
    [-0.9, 44, 2.2, 1.6, 0.03],
    [2.1, -36, 1.5, 1.5, 0],
  ])
    piso(6, x, z, w, h, a);
  for (let i = 0; i < 16; i++)
    piso(5, rr(-2.6, 2.6), rr(-55, 78), 3.4, 2.6, (R() < 0.6 ? Math.PI / 2 : 0) + rr(-0.3, 0.3));
  for (let i = 0; i < 26; i++) {
    const s = R() < 0.5 ? -1 : 1;
    piso(3, s * rr(2.2, 3), rr(-55, 78), rr(0.5, 1.1), rr(0.5, 1), R() * 6);
  }
  for (const s of [-1, 1])
    for (let z = -52; z < 78; z += rr(5, 8)) {
      if (R() < 0.75) piso(4, s * 6.5, z + 2, 1.75, 1.75, rr(-0.35, 0.35) + (R() < 0.35 ? 1.57 : 0));
      if (R() < 0.6) piso(7, s * 6.5, z, 1.6, 1.6, R() * 6);
      if (R() < 0.55) piso(R() < 0.5 ? 1 : 2, s * rr(6.8, 7), z + 3.4, 0.24, 0.24, (s * Math.PI) / 2);
    }
  const mc = patch(
    new T.MeshStandardMaterial({
      map: atlas(),
      transparent: true,
      roughness: 0.82,
      depthWrite: false,
      polygonOffset: true,
      polygonOffsetFactor: -3,
      polygonOffsetUnits: -3,
    }),
    'dcalco',
    {},
  );
  const calco = new T.Mesh(
    mergeGeometries(
      calcos.map(g => {
        const q = g.index ? g.toNonIndexed() : g;
        for (const k of Object.keys(q.attributes)) if (!/^(position|normal|uv)$/.test(k)) q.deleteAttribute(k);
        return q;
      }),
    ),
    mc,
  );
  calco.receiveShadow = true;
  calco.renderOrder = 2;
  G.add(calco);
  // mugre continua: arena en la cuneta, tierra y verdín donde la vereda toca la pared
  const cinta = (x0, x1, c) => {
    const g = new T.PlaneGeometry(Math.abs(x1 - x0), 132, 1, 66)
        .rotateX(-Math.PI / 2)
        .translate((x0 + x1) / 2, Math.abs(x0) < 3.65 ? 0.008 : 0.207, 13),
      p = g.attributes.position,
      u = g.attributes.uv;
    for (let i = 0; i < p.count; i++) u.setXY(i, Math.abs(p.getX(i) - x1) / Math.abs(x1 - x0), c);
    return g;
  };
  const mg = patch(
    new T.MeshStandardMaterial({
      transparent: true,
      depthWrite: false,
      roughness: 0.97,
      polygonOffset: true,
      polygonOffsetFactor: -2,
      polygonOffsetUnits: -2,
    }),
    'dmugre',
    {
      vert: 'varying vec2 vC;',
      frag: 'varying vec2 vC;',
      begin: 'vC=uv;',
      map: `{ float a=texture2D(uNoise,vWP.xz*.23).r,b=texture2D(uNoise,vWP.xz*1.4).g,c=texture2D(uNoise,vWP.xz*5.3).r; float k=a*.55+b*.35+c*.25-.12; float m=smoothstep(vC.x*.66+.05,vC.x*.66+.36,k); vec3 arena=mix(vec3(.17,.135,.095),vec3(.30,.25,.18),c),tierra=mix(vec3(.050,.045,.032),vec3(.060,.075,.030),smoothstep(.45,.6,b)); diffuseColor=vec4(mix(arena,tierra,vC.y),m*mix(.95,.85,vC.y)); }`,
    },
  );
  const mugre = new T.Mesh(
    mergeGeometries(
      [cinta(2.75, 3.6, 0), cinta(-2.75, -3.6, 0), cinta(6.75, 7.5, 1), cinta(-6.75, -7.5, 1)].map(g =>
        g.toNonIndexed(),
      ),
    ),
    mg,
  );
  for (const p of [mugre]) {
    p.material.side = T.DoubleSide;
    p.receiveShadow = true;
    p.renderOrder = 1;
    G.add(p);
  }

  // ---------- yuyos: matas de hojas finas en la cuneta, al pie de las paredes y de los postes ----------
  const mata = (() => {
    const pos = [];
    for (let i = 0; i < 15; i++) {
      const a = R() * 6.28,
        l = rr(0.05, 0.14),
        o = rr(0, 0.025),
        e = rr(0.25, 0.9),
        w = rr(0.003, 0.006),
        dx = Math.cos(a),
        dz = Math.sin(a),
        P = t => [dx * (o + l * e * t * t), l * t * (1 - 0.25 * e * t), dz * (o + l * e * t * t)];
      for (let k = 0; k < 3; k++) {
        const p = P(k / 3),
          q = P((k + 1) / 3),
          w0 = w * (1 - k / 3),
          w1 = w * (1 - (k + 1) / 3),
          A = [p[0] - dz * w0, p[1], p[2] + dx * w0],
          B = [p[0] + dz * w0, p[1], p[2] - dx * w0],
          C = [q[0] + dz * w1, q[1], q[2] - dx * w1],
          D = [q[0] - dz * w1, q[1], q[2] + dx * w1];
        pos.push(...A, ...B, ...C, ...A, ...C, ...D);
      }
    }
    const g = new T.BufferGeometry();
    g.setAttribute('position', new T.Float32BufferAttribute(pos, 3));
    g.computeVertexNormals();
    return g;
  })();
  const insts = [];
  const inst = (g, m, lista, sombra) => {
    const q = new T.InstancedMesh(g, m, lista.length),
      M4 = new T.Matrix4(),
      c = new T.Color();
    lista.forEach(([p, e, s, k], i) => {
      q.setMatrixAt(i, M4.compose(p, new T.Quaternion().setFromEuler(new T.Euler(...e)), V(s, s, s)));
      q.setColorAt(i, c.setRGB(...k));
    });
    q.castShadow = sombra;
    q.receiveShadow = true;
    q.userData.n = lista.length;
    insts.push(q);
    q.frustumCulled = false;
    G.add(q);
    return q;
  };
  const yu = [],
    verde = () => {
      const k = rr(0.6, 1.25);
      return R() < 0.25 ? [0.36 * k, 0.29 * k, 0.13 * k] : [0.13 * k, 0.2 * k, 0.05 * k];
    };
  const y = (x, z, s) => yu.push([V(x, groundY(x, z) - 0.004, z), [0, R() * 6, 0], s, verde()]);
  for (let i = 0; i < 1500; i++) {
    const s = R() < 0.5 ? -1 : 1,
      z = rr(-52, 78),
      g = Math.sin(z * 0.9 + s) + Math.sin(z * 0.37 + 2 * s) + rr(-1, 1);
    if (g > 0.2) y(s * (R() < 0.45 ? rr(3.54, 3.6) : 7.5 - Math.abs(rr(0, 0.07) * rr(0, 1.6))), z, rr(0.45, 1.25));
  }
  for (const c of [...postes, ...canastos])
    for (let i = 0; i < 9; i++) {
      const a = R() * 6.28,
        r = c.r === 0.16 ? 0.15 : 0.05;
      y(c.x + Math.cos(a) * r, c.z + Math.sin(a) * r, rr(0.8, 1.6));
    }
  inst(
    mata,
    patch(new T.MeshStandardMaterial({roughness: 0.8, side: T.DoubleSide}), 'dyuyo', {begin: '', noflip: true}),
    yu,
    true,
  );

  // ---------- hojas secas: curvadas, amontonadas contra el cordón y debajo de los árboles ----------
  const hj = (() => {
    const g = new T.PlaneGeometry(0.036, 0.06, 4, 6).rotateX(-Math.PI / 2),
      p = g.attributes.position;
    for (let i = 0; i < p.count; i++) {
      const t = p.getZ(i) / 0.06 + 0.5,
        w = Math.sin(Math.min(1, t * 1.05) * 3.14159) ** 0.7;
      p.setX(i, p.getX(i) * w);
      p.setY(i, 0.004 + 8 * p.getX(i) ** 2 + 0.012 * Math.sin(t * 3.1));
    }
    g.computeVertexNormals();
    return g;
  })();
  const ho = [],
    TON = [
      [0.3, 0.16, 0.05],
      [0.22, 0.1, 0.035],
      [0.36, 0.24, 0.07],
      [0.15, 0.085, 0.04],
      [0.2, 0.19, 0.05],
    ];
  for (let i = 0; i < 9500; i++) {
    const s = R() < 0.5 ? -1 : 1,
      z = rr(-53, 78),
      den = 0.5 + 0.5 * Math.sin(z * 0.55 + s * 1.3) * Math.sin(z * 0.21 + 1);
    if (R() > den + 0.12) continue;
    const q = R(),
      x =
        s *
        (q < 0.55 ? 3.59 - Math.abs(rr(0, 1) * rr(0, 0.42)) : q < 0.8 ? rr(3.85, 7.4) : 7.46 - rr(0, 1) * rr(0, 0.4));
    const k = rr(0.6, 1.3);
    ho.push([
      V(x, groundY(x, z) + 0.004, z),
      [rr(-0.35, 0.35), R() * 6.28, rr(-0.35, 0.35)],
      rr(0.8, 1.7),
      TON[(R() * 5) | 0].map(v => v * k),
    ]);
  }
  inst(hj, patch(new T.MeshStandardMaterial({roughness: 0.75, side: T.DoubleSide}), 'dhoja', {}), ho, true);

  L.montar('a', M, G);
  // nada de esto se mueve, salvo las palomas: su sombra se dibuja una sola vez, junto con la de las casas
  G.traverse(o => {
    if (
      o.isMesh &&
      !aves.some(a => {
        let p = o;
        while (p && p !== a.o) p = p.parent;
        return p;
      })
    )
      o.userData.st = 1;
  });
  scene.add(G);
  let T0 = 0;
  const update = (dt, cosas) => {
    T0 += dt;
    for (const a of aves) {
      const o = a.o,
        p = o.position;
      if (a.t < 0) {
        let huye = null;
        for (const c of cosas) {
          const d = Math.hypot(c.x - p.x, c.z - p.z),
            r = 2.3 + Math.min(5, Math.abs(c.v || 0) * 0.7);
          if (d < r) huye = c;
        }
        if (huye) {
          a.t = 0;
          a.dir = Math.atan2(p.x - huye.x, p.z - huye.z) + (R() - 0.5) * 1.2;
        } else {
          // un paso cada tanto y un picotazo
          const c = (T0 * 0.6 + a.f) % 3;
          if (c < 0.35) {
            p.x += Math.sin(o.rotation.y) * dt * 0.25;
            p.z += Math.cos(o.rotation.y) * dt * 0.25;
            a.paso = 1;
          } else if (a.paso) {
            a.paso = 0;
            o.rotation.y =
              Math.hypot(p.x - a.x, p.z - a.z) > 0.6
                ? Math.atan2(a.x - p.x, a.z - p.z)
                : o.rotation.y + (R() - 0.5) * 2;
          }
          o.rotation.x = c > 1.6 && c < 2 ? Math.sin((c - 1.6) * 7.85) * 0.75 : 0;
        }
      } else {
        a.t += dt;
        const t = a.t;
        if (t < 6) {
          const u = Math.min(1, t / 0.7),
            v = 6.5 * u;
          p.x += Math.sin(a.dir) * v * dt;
          p.z += Math.cos(a.dir) * v * dt;
          p.y += (3.4 * u - 0.12 * t) * dt;
          o.rotation.set(-0.35 * (1 - t / 6), a.dir, 0);
          const k = Math.sin(t * 46) * 0.95 + 0.15;
          a.al[0].rotation.z = k;
          a.al[1].rotation.z = -k;
        } else if (t > 24 && cosas.every(c => Math.hypot(c.x - a.x, c.z - a.z) > 16)) {
          a.t = -1;
          p.set(a.x, 0, a.z);
          o.rotation.set(0, R() * 6, 0);
        }
      }
      a.q.visible = a.t < 0;
      a.v.visible = a.t >= 0 && a.t < 6;
    }
  };
  const lod = (p, k) => {
    for (const q of insts) q.count = Math.floor(q.userData.n * Math.min(1, 0.25 + k));
    for (const a of aves) a.o.visible = a.o.position.distanceTo(p) < 45;
  };
  return {
    G,
    M,
    aves,
    update,
    lod,
    info: {aires: AIRES.length, platos: PLATOS.length, yuyos: yu.length, hojas: ho.length, calcos: calcos.length},
  };
}
