// REJAS que se rompen. Todas las rejas de la cuadra viven fusionadas en una sola malla (así la placa dibuja miles de barrotes
// de una vez). world.js anota qué pedazo de esa malla es cada tramo; al primer golpe el tramo se separa y pasa a ser un objeto propio.
import * as T from 'three';
import {TessellateModifier} from 'three/addons/modifiers/TessellateModifier.js';

const GOLPES = 5; // patadas que aguanta un tramo
const V = (x, y, z) => new T.Vector3(x, y, z);
export class Rejas {
  constructor(scene, lista) {
    this.scene = scene;
    this.L = lista.filter(r => r.malla);
    for (const r of this.L) {
      r.dano = 0;
      r.box.reja = r;
      r.box0 = {...r.box};
      r.cx = (r.box.x0 + r.box.x1) / 2;
      r.cz = (r.box.z0 + r.box.z1) / 2;
      r.enX = r.box.x1 - r.box.x0 < r.box.z1 - r.box.z0; // corre a lo largo de z y mira hacia x
    }
  }
  cerca(p, m = 0.62) {
    let q = null;
    for (const r of this.L) {
      if (r.rota) continue;
      const b = r.box0,
        d = Math.hypot(p.x - Math.min(b.x1, Math.max(b.x0, p.x)), p.z - Math.min(b.z1, Math.max(b.z0, p.z)));
      if (d < m) [q, m] = [r, d];
    }
    return q;
  }
  separar(r) {
    const g = r.malla.geometry,
      n = r.v1 - r.v0,
      G = new T.BufferGeometry(),
      saca = (k, s) => new T.BufferAttribute(g.attributes[k].array.slice(r.v0 * s, r.v1 * s), s);
    for (const [k, s] of [
      ['position', 3],
      ['normal', 3],
      ['uv', 2],
      ['color', 3],
    ])
      G.setAttribute(k, saca(k, s));
    const I = g.index.array;
    r.ind = I.slice(r.i0, r.i1);
    G.setIndex([...r.ind].map(i => i - r.v0));
    I.fill(0, r.i0, r.i1); // triángulos sin superficie: desaparecen de la malla grande sin rehacerla
    g.index.needsUpdate = true;
    const p = G.attributes.position;
    for (let i = 0; i < n; i++) p.setXYZ(i, p.getX(i) - r.cx, p.getY(i) - r.y0, p.getZ(i) - r.cz);
    // cada barrote tenía puntos solo en las puntas: se lo corta en pedacitos de 18 cm para que se pueda doblar en el medio
    const m = (r.m = new T.Mesh(new TessellateModifier(0.18, 5).modify(G), r.malla.material));
    m.position.set(r.cx, r.y0, r.cz);
    m.castShadow = m.receiveShadow = true;
    this.scene.add(m);
  }
  // (x,z): desde dónde le pegan; f: fuerza (1 = una patada). Devuelve true si se cae
  golpe(r, x, z, f = 1) {
    if (r.rota) return false;
    if (!r.m) this.separar(r);
    const s = r.enX ? Math.sign(r.cx - x) || 1 : Math.sign(r.cz - z) || 1,
      a = r.enX ? z - r.cz : x - r.cx,
      p = r.m.geometry.attributes.position;
    // los barrotes se hunden alrededor del golpe, como un colchón
    for (let i = 0; i < p.count; i++) {
      const u = (r.enX ? p.getZ(i) : p.getX(i)) - a,
        y = p.getY(i) - 0.65,
        w =
          0.1 *
          (1 + 0.45 * Math.sin(Math.round((u + a) / 0.125) * 12.9)) *
          Math.min(f, 2.5) *
          s *
          Math.exp(-(u * u) / 0.22 - (y * y) / 0.4);
      r.enX ? p.setX(i, p.getX(i) + w) : p.setZ(i, p.getZ(i) + w);
    }
    p.needsUpdate = true;
    r.m.geometry.computeBoundingSphere();
    r.dano += f;
    r.s = s;
    r.vib = 1;
    r.t = 0;
    r.inc = Math.min(0.2, r.dano * 0.035);
    if (r.dano < GOLPES) return false;
    r.rota = true;
    r.a = r.inc;
    r.w = 0.6 + f * 0.3;
    if (r.lo < 0.15) Object.assign(r.box, {x0: 1e4, x1: 1e4, z0: 1e4, z1: 1e4}); // sin murete abajo: se puede pasar
    return true;
  }
  update(dt, cayo) {
    for (const r of this.L) {
      if (!r.m || r.quieta) continue;
      r.t += dt;
      if (r.rota) {
        r.w += 7.5 * Math.sin(Math.max(0.12, r.a)) * dt;
        r.a += r.w * dt;
        if (r.a > r.tope) {
          r.a = r.tope;
          cayo(r, r.w);
          r.w *= -0.28;
          if (Math.abs(r.w) < 0.25) r.quieta = true;
        }
      } else {
        r.vib *= Math.exp(-dt * 5);
        r.a = r.inc + Math.sin(r.t * 46) * 0.035 * r.vib;
      }
      if (r.rota) r.m.scale[r.enX ? 'x' : 'z'] = 1 - (0.8 * r.a) / r.tope; // al caer se aplasta contra el piso
      r.enX ? (r.m.rotation.z = -r.a * r.s) : (r.m.rotation.x = r.a * r.s);
    }
  }
  reparar() {
    for (const r of this.L) {
      if (!r.m) continue;
      this.scene.remove(r.m);
      r.m.geometry.dispose();
      const x = r.malla.geometry.index;
      x.array.set(r.ind, r.i0);
      x.needsUpdate = true;
      Object.assign(r.box, {x0: r.box0.x0, x1: r.box0.x1, z0: r.box0.z0, z1: r.box0.z1});
      Object.assign(r, {m: null, dano: 0, rota: false, quieta: false, a: 0});
    }
  }
}
export {GOLPES};
