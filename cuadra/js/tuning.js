// TUNING: lo que se le cambia a un auto en un taller. Cada opción toca una sola cosa, así se combinan como quieras.
import * as T from 'three';
import {POL} from './dano.js';
import {U} from './render.js';
import {box, cyl} from './formas.js';

export const OPC = {
  llanta: {
    negro: ['Negro', [0.012, 0.012, 0.014], 0.6, 0.28],
    plata: ['Plata', [0.42, 0.43, 0.45], 1, 0.22],
    oro: ['Dorado', [0.62, 0.36, 0.09], 1, 0.24],
    blanco: ['Blanco', [0.7, 0.7, 0.68], 0.05, 0.3],
  },
  alto: {baja: ['Bajo', -0.05], serie: ['De fábrica', 0], alta: ['Alto', 0.085]},
  neon: {
    no: ['Sin neón', null],
    azul: ['Azul', [0.05, 0.35, 1.6]],
    violeta: ['Violeta', [0.85, 0.06, 1.6]],
    verde: ['Verde', [0.08, 1.5, 0.25]],
    rojo: ['Rojo', [1.7, 0.05, 0.06]],
  },
  vidrio: {claro: ['Claros', 0], polar: ['Polarizados', 1]},
  escape: {serie: ['De fábrica', 0], corsa: ['De carrera', 1]},
  vinilo: {no: ['Liso', 0], franjas: ['Franjas', 1], onda: ['Onda', 2]},
  kit: {no: ['Sin kit', 0], si: ['Con kit', 1]},
};
export const DE_FABRICA = {
  llanta: 'plata',
  alto: 'serie',
  neon: 'no',
  vidrio: 'claro',
  escape: 'serie',
  vinilo: 'no',
  kit: 'no',
};
const brillo = (() => {
  let t;
  return () => {
    if (t) return t;
    const c = document.createElement('canvas');
    c.width = 128;
    c.height = 256;
    const x = c.getContext('2d');
    x.filter = 'blur(15px)';
    x.fillStyle = '#fff';
    x.fillRect(46, 52, 36, 152);
    return (t = new T.CanvasTexture(c));
  };
})();
// Faldones y labio: se calcan del borde de abajo de la carrocería, así calzan en cualquier modelo sin medir nada a mano
function faldones(geo, Q, DIM) {
  const P = geo.attributes.position,
    n = Q.NS + 1,
    tramos = [];
  let t = [];
  for (let i = 0; i < n; i++) {
    const p = new T.Vector3().fromBufferAttribute(P, i),
      rueda = p.x > 0.5 && [DIM.front, DIM.rear].some(z => Math.abs(p.z - z) < DIM.r + 0.075);
    if (rueda) {
      if (t.length > 4) tramos.push(t);
      t = [];
    } else if (!t.length || t[t.length - 1].distanceTo(p) > 0.02) t.push(p);
  }
  if (t.length > 4) tramos.push(t);
  const S = [
      [-0.03, 0.05],
      [0.008, 0.045],
      [0.03, 0.02],
      [0.05, -0.022],
      [0.046, -0.034],
      [-0.03, -0.03],
    ],
    pos = [],
    idx = [];
  for (const s of [1, -1])
    for (const L of tramos) {
      const b0 = pos.length / 3;
      L.forEach((p, i) => {
        const a = L[Math.max(0, i - 1)],
          b = L[Math.min(L.length - 1, i + 1)],
          dx = b.x - a.x,
          dz = b.z - a.z,
          l = Math.hypot(dx, dz) || 1,
          nx = -dz / l,
          nz = dx / l, // hacia afuera: el borde se recorre de la trompa a la cola
          adelante = Math.max(0, Math.min(1, (p.z - DIM.front) / 0.6)),
          e = 1 + adelante * 0.9;
        for (const [o, y] of S) pos.push(s * (p.x + nx * o * e), p.y + y, p.z + nz * o * e);
      });
      const k = S.length;
      for (let i = 0; i < L.length - 1; i++)
        for (let j = 0; j < k - 1; j++) {
          const a = b0 + i * k + j,
            b = a + k;
          idx.push(a, b, a + 1, b, b + 1, a + 1);
        }
    }
  const g = new T.BufferGeometry();
  g.setAttribute('position', new T.Float32BufferAttribute(pos, 3));
  g.setIndex(idx);
  g.computeVertexNormals();
  return g;
}
export class Tuning {
  constructor(car) {
    this.car = car;
    const F = car.ficha,
      D = car.dim,
      negro = new T.MeshPhysicalMaterial({
        color: 0x08080a,
        roughness: 0.3,
        clearcoat: 1,
        clearcoatRoughness: 0.05,
        side: T.DoubleSide,
      }),
      crom = new T.MeshStandardMaterial({color: 0xa8abb0, roughness: 0.18, metalness: 1, side: T.DoubleSide}),
      hollin = new T.MeshBasicMaterial({color: 0x020202, side: T.DoubleSide}),
      partes = car.suv.parts,
      pon = (g, m, kit = true) => {
        const q = new T.Mesh(g, m);
        q.castShadow = q.receiveShadow = true;
        partes.add(q);
        if (kit) this.kit.push(q);
        return q;
      };
    this.kit = [];
    this.crom = crom;
    // salidas de escape: caño cromado con el interior tiznado
    this.salidas = F.escapes;
    for (const [x, y, z] of F.escapes) {
      const R = F.rCano ?? 0.045;
      pon(cyl([x, y, z + 0.16], [x, y, z - 0.03], R, R * 1.06, 28), crom, false).userData.fija = 1;
      const h = pon(new T.CircleGeometry(R * 0.9, 24).rotateY(Math.PI).translate(x, y, z - 0.012), hollin, false);
      h.userData.fija = 1;
    }
    if (F.trabajo) {
      // pickup: defensa delantera, barra de LED y enganche; nada de faldones
      for (const s of [-1, 1]) pon(cyl([s * 0.52, 0.5, 2.6], [s * 0.5, 1.02, 2.72], 0.032), negro);
      for (const [y, z, w] of [
        [0.66, 2.7, 0.62],
        [1.02, 2.72, 0.5],
        [0.84, 2.72, 0.51],
      ])
        pon(cyl([-w, y, z], [w, y, z], 0.032), negro);
      pon(box([0, 1.925, 0.2], [1.06, 0.062, 0.075], 0.015), negro);
      this.led = pon(
        new T.BoxGeometry(1.0, 0.04, 0.004).translate(0, 1.925, 0.2395),
        new T.MeshStandardMaterial({color: 0x333333, emissive: 0xffffff, emissiveIntensity: 0}),
      );
      for (const s of [-1, 1]) pon(box([s * 0.4, 1.885, 0.19], [0.03, 0.05, 0.04], 0.004), negro);
    } else pon(faldones(car.suv.body.geometry, F.mod.Q, D), negro);
    // neón: dos tubos a los costados y el charco de luz en el piso
    this.luz = new T.Mesh(
      new T.PlaneGeometry(F.ancho * 4.1, F.largo * 2.95).rotateX(-Math.PI / 2),
      new T.MeshBasicMaterial({
        map: brillo(),
        blending: T.AdditiveBlending,
        transparent: true,
        depthWrite: false,
        fog: false,
      }),
    );
    this.luz.position.y = 0.035;
    this.luz.renderOrder = 3;
    car.g.add(this.luz);
    this.tubos = new T.MeshBasicMaterial({color: 0, fog: false});
    this.tub = [-1, 1].map(s => {
      const q = new T.Mesh(
        cyl([s * 0.7, D.r * 0.5, D.front - 0.5], [s * 0.7, D.r * 0.5, D.rear + 0.5], 0.012, 0.012, 8),
        this.tubos,
      );
      car.body.add(q);
      return q;
    });
  }
  poner(c) {
    const car = this.car;
    this.c = c = {...DE_FABRICA, ...c};
    const [, rgb, met, rug] = OPC.llanta[c.llanta] || OPC.llanta.plata;
    for (const m of car.aros) {
      m.color.setRGB(...rgb.map(v => v * (car.propias ? 2.1 : 1))); // las llantas de serie ya traen su gris pintado
      m.metalness = met;
      m.roughness = rug;
    }
    car.alto = (OPC.alto[c.alto] || OPC.alto.serie)[1];
    car.escala = c.alto === 'alta' ? 1.07 : 1;
    for (const w of car.wheels) {
      w.piv.scale.setScalar(car.escala);
      w.caida = c.alto === 'baja' ? 0.04 * Math.sign(w.x) : 0;
    }
    car.suv.pol.value = OPC.vidrio[c.vidrio]?.[1] ?? 0;
    car.suv.vin.uVin.value = OPC.vinilo[c.vinilo]?.[1] ?? 0;
    car.corsa = OPC.escape[c.escape]?.[1] ?? 0;
    const k = c.kit === 'si';
    for (const q of this.kit) {
      q.visible = k;
      q.userData.oculta = !k;
    }
    this.neon = OPC.neon[c.neon]?.[1] ?? null;
    this.luz.visible = !!this.neon;
    for (const t of this.tub) t.visible = !!this.neon;
  }
  update(on) {
    const n = U.uNight.value > 0.5;
    if (this.neon) {
      const [r, g, b] = this.neon,
        k = n ? 0.42 : 0.36;
      this.luz.material.color.setRGB(r * k, g * k, b * k);
      this.tubos.color.setRGB(r * 3, g * 3, b * 3);
      this.luz.position.y = 0.03 + this.car.shadow.position.y;
    }
    if (this.led) this.led.material.emissiveIntensity = on ? (n ? 14 : 5) : 0;
  }
}
