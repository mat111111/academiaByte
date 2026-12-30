// EFECTOS: chispas, humo, pedazos de chapa y vidrio, marcas de goma, llamas del escape y árboles que se quiebran.
// Cada tipo es un solo objeto con muchas copias ("instancing") que se reciclan: la partícula más vieja le deja el lugar a la nueva.
import * as T from 'three';
import {patch, MAT} from './mats.js';
import {U} from './render.js';
import {groundY} from './world.js';

const V = (x, y, z) => new T.Vector3(x, y, z),
  rr = (a, b) => a + (b - a) * Math.random(),
  _m = new T.Matrix4(),
  _q = new T.Quaternion(),
  _s = new T.Vector3(),
  _v = new T.Vector3(),
  UP = V(0, 1, 0),
  FRENTE = V(0, 0, 1),
  NADA = new T.Matrix4().makeScale(0, 0, 0);
class Banco {
  constructor(scene, geo, mat, n) {
    this.m = new T.InstancedMesh(geo, mat, n);
    this.m.frustumCulled = false;
    this.L = Array.from({length: n}, () => ({t: 1, vida: 0}));
    this.i = 0;
    for (let i = 0; i < n; i++) this.m.setMatrixAt(i, NADA);
    scene.add(this.m);
  }
  nuevo(o) {
    const p = this.L[this.i];
    Object.assign(p, {t: 0, viva: true}, o);
    p.n = this.i;
    this.i = (this.i + 1) % this.L.length;
    this.activo = true;
    return p;
  }
  cada(f) {
    if (!this.activo) return;
    let vivas = 0;
    this.L.forEach((p, i) => {
      if (!p.viva) return;
      if (p.t >= p.vida) {
        p.viva = false;
        this.m.setMatrixAt(i, NADA);
        return;
      }
      vivas++;
      f(p, i);
    });
    this.m.instanceMatrix.needsUpdate = true;
    this.activo = vivas > 0;
  }
}
const nube = () => {
  const c = document.createElement('canvas');
  c.width = c.height = 128;
  const x = c.getContext('2d');
  for (let i = 0; i < 70; i++) {
    const a = Math.random() * 6.28,
      d = Math.random() * 34,
      r = rr(10, 28),
      X = 64 + Math.cos(a) * d,
      Y = 64 + Math.sin(a) * d,
      g = x.createRadialGradient(X, Y, 0, X, Y, r);
    g.addColorStop(0, 'rgba(255,255,255,.13)');
    g.addColorStop(1, 'rgba(255,255,255,0)');
    x.fillStyle = g;
    x.fillRect(0, 0, 128, 128);
  }
  return new T.CanvasTexture(c);
};
export class Efectos {
  constructor(scene, arboles, avisar) {
    this.scene = scene;
    this.avisar = avisar; // pide que se redibuje la sombra fija
    this.ch = new Banco(
      scene,
      new T.BoxGeometry(1, 1, 1),
      new T.MeshBasicMaterial({color: new T.Color(9, 4.2, 1.1), fog: false}),
      180,
    );
    const hm = new T.MeshBasicMaterial({map: nube(), transparent: true, depthWrite: false, color: 0xffffff});
    hm.onBeforeCompile = s => {
      s.vertexShader =
        'attribute float aOp; varying float vOp;\n' +
        s.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\n vOp=aOp;');
      s.fragmentShader =
        'varying float vOp;\n' +
        s.fragmentShader.replace('#include <map_fragment>', '#include <map_fragment>\n diffuseColor.a*=vOp;');
    };
    const hg = new T.PlaneGeometry(1, 1);
    this.hu = new Banco(scene, hg, hm, 110);
    this.op = new T.InstancedBufferAttribute(new Float32Array(110), 1);
    hg.setAttribute('aOp', this.op);
    this.hu.m.renderOrder = 9;
    this.hu.m.setColorAt(0, new T.Color());
    const tr = new T.TetrahedronGeometry(1, 0).scale(1, 0.22, 0.6);
    this.pe = new Banco(
      scene,
      tr,
      patch(new T.MeshStandardMaterial({roughness: 0.4, metalness: 0.2, side: T.DoubleSide}), 'pedazo', {}),
      260,
    );
    this.pe.m.setColorAt(0, new T.Color());
    this.pe.m.castShadow = true;
    const hc = document.createElement('canvas');
    hc.width = 32;
    hc.height = 64;
    const x = hc.getContext('2d');
    for (let i = 0; i < 32; i++) {
      x.fillStyle = `rgba(12,11,10,${(1 - Math.abs(i / 15.5 - 1) ** 3) * rr(0.45, 0.85)})`;
      x.fillRect(i, 0, 1, 64);
    }
    this.ma = new T.InstancedMesh(
      new T.PlaneGeometry(1, 1).rotateX(-Math.PI / 2),
      patch(
        new T.MeshStandardMaterial({
          map: new T.CanvasTexture(hc),
          transparent: true,
          depthWrite: false,
          roughness: 0.9,
          opacity: 0.7,
          polygonOffset: true,
          polygonOffsetFactor: -4,
          polygonOffsetUnits: -4,
        }),
        'huella',
        {},
      ),
      700,
    );
    this.ma.frustumCulled = false;
    this.ma.receiveShadow = true;
    this.ma.renderOrder = 2;
    for (let i = 0; i < 700; i++) this.ma.setMatrixAt(i, NADA);
    this.mi = 0;
    scene.add(this.ma);
    // llama: una gota que se afina; el centro es casi blanco, el borde naranja y la punta se deshace
    const lg = new T.SphereGeometry(1, 18, 14).translate(0, 0, 1),
      lm = new T.ShaderMaterial({
        transparent: true,
        depthWrite: false,
        blending: T.AdditiveBlending,
        vertexShader: `varying float vL; varying vec3 vN,vP; void main(){ float t=position.z*.5; vL=t; vec3 q=vec3(position.xy*(.052+.05*sin(t*2.6))*(1.-t*.55),position.z*.19); q.xy+=vec2(sin(t*17.+instanceMatrix[3].x*90.),cos(t*13.+instanceMatrix[3].z*70.))*.016*t; vec4 p=modelViewMatrix*instanceMatrix*vec4(q,1.); vP=p.xyz; vN=normalize((modelViewMatrix*instanceMatrix*vec4(position.xy,position.z-1.,0.)).xyz); gl_Position=projectionMatrix*p; }`,
        fragmentShader: `varying float vL; varying vec3 vN,vP; void main(){ float f=abs(dot(normalize(vN),normalize(vP))); float k=pow(f,1.6)*(1.-smoothstep(.45,1.,vL)); vec3 c=mix(vec3(5.,1.1,.12),vec3(7.,4.6,2.2),pow(f,3.)*(1.-vL)); c=mix(vec3(.5,.9,4.),c,smoothstep(.0,.16,vL)); gl_FragColor=vec4(c*k,1.); }`,
      });
    this.ll = new Banco(scene, lg, lm, 24);
    // fuego: lenguas de luz que suben, se afinan y pasan de amarillo casi blanco a rojo oscuro. Se suman entre sí, como la luz de verdad
    const fc = document.createElement('canvas');
    fc.width = 64;
    fc.height = 96;
    const y = fc.getContext('2d');
    for (let i = 0; i < 30; i++) {
      const u = i / 29,
        r = (1 - u) ** 0.75 * 24 + 3,
        g = y.createRadialGradient(
          32 + Math.sin(u * 5) * 5 * u,
          70 - u * 60,
          0,
          32 + Math.sin(u * 5) * 5 * u,
          70 - u * 60,
          r,
        );
      g.addColorStop(0, 'rgba(255,255,255,.15)');
      g.addColorStop(1, 'rgba(255,255,255,0)');
      y.fillStyle = g;
      y.fillRect(0, 0, 64, 96);
    }
    this.fu = new Banco(
      scene,
      new T.PlaneGeometry(1, 1.5).translate(0, 0.42, 0),
      new T.MeshBasicMaterial({
        map: new T.CanvasTexture(fc),
        transparent: true,
        depthWrite: false,
        blending: T.AdditiveBlending,
        fog: false,
      }),
      230,
    );
    this.fu.m.renderOrder = 10;
    this.fu.m.setColorAt(0, new T.Color());
    this.sueltas = [];
    this.caen = [];
    this.rotos = [];
  }
  chispas(p, d, n = 40, v = 7) {
    for (let i = 0; i < n; i++)
      this.ch.nuevo({
        p: p.clone(),
        v: V(d.x * rr(0, v) + rr(-3, 3), rr(0.4, 4.5), d.z * rr(0, v) + rr(-3, 3)),
        vida: rr(0.25, 0.85),
        g: rr(0.004, 0.009),
      });
  }
  humo(p, v, o = {}) {
    const q = this.hu.nuevo({
      p: p.clone(),
      v: v.clone(),
      vida: 2,
      r0: 0.25,
      r1: 1.4,
      op: 0.45,
      c: 0.5,
      giro: rr(0, 6),
      w: rr(-0.6, 0.6),
      sube: 0.5,
      ...o,
    });
    this.hu.m.setColorAt(q.n, new T.Color(q.c, q.c * (o.tinte ?? 0.97), q.c * (o.tinte ? o.tinte * 0.75 : 0.93)));
    this.hu.m.instanceColor.needsUpdate = true;
  }
  pedazos(p, d, n, colores, v = 5, t = [0.012, 0.05]) {
    for (let i = 0; i < n; i++) {
      const c = colores[(Math.random() * colores.length) | 0],
        q = this.pe.nuevo({
          p: p.clone().add(V(rr(-0.2, 0.2), rr(-0.1, 0.25), rr(-0.2, 0.2))),
          v: V(d.x * rr(0, v) + rr(-2.2, 2.2), rr(0.6, 4.2), d.z * rr(0, v) + rr(-2.2, 2.2)),
          e: V(rr(0, 6), rr(0, 6), rr(0, 6)),
          w: V(rr(-14, 14), rr(-14, 14), rr(-14, 14)),
          s: rr(...t),
          vida: rr(16, 28),
        });
      this.pe.m.setColorAt(q.n, new T.Color(...c));
    }
    this.pe.m.instanceColor.needsUpdate = true;
  }
  fuego(p, v, s = 1) {
    this.fu.nuevo({
      p: p.clone(),
      v: v.clone(),
      vida: rr(0.38, 0.85),
      s: s * rr(0.75, 1.25),
      giro: rr(-0.4, 0.4),
      e: rr(0, 9),
    });
  }
  llama(p, d, s = 1, v = null) {
    this.ll.nuevo({p: p.clone(), v, d: d.clone(), vida: rr(0.045, 0.085), s: s * rr(0.7, 1.35)});
  }
  goma(a, b, w = 0.2) {
    const l = Math.hypot(b.x - a.x, b.z - a.z);
    if (l < 0.02 || l > 1.6) return;
    const x = (a.x + b.x) / 2,
      z = (a.z + b.z) / 2;
    if (groundY(x, z) > 0.05) return;
    _q.setFromAxisAngle(UP, Math.atan2(b.x - a.x, b.z - a.z));
    this.ma.setMatrixAt(this.mi, _m.compose(V(x, 0.013, z), _q, _s.set(w, 1, l * 1.06)));
    this.mi = (this.mi + 1) % 700;
    this.ma.instanceMatrix.needsUpdate = true;
  }
  // una pieza real del auto (espejo, alerón, moldura) que se desprende
  soltar(q, vel) {
    const m = new T.Mesh(q.geometry, q.material);
    q.updateWorldMatrix(true, false);
    q.geometry.boundingSphere || q.geometry.computeBoundingSphere();
    const c = q.geometry.boundingSphere.center,
      g = new T.Group();
    q.matrixWorld.decompose(g.position, g.quaternion, g.scale);
    g.position.copy(c).applyMatrix4(q.matrixWorld);
    m.position.copy(c).negate();
    m.castShadow = m.receiveShadow = true;
    g.add(m);
    this.scene.add(g);
    this.sueltas.push({
      g,
      v: vel.clone().add(V(rr(-1.5, 1.5), rr(1, 3.2), rr(-1.5, 1.5))),
      w: V(rr(-7, 7), rr(-5, 5), rr(-7, 7)),
      t: 0,
    });
    if (this.sueltas.length > 26) this.scene.remove(this.sueltas.shift().g);
  }
  // ---------- árboles ----------
  romper(c, dx, dz, v) {
    const t = c.arbol;
    if (!t || t.roto) return;
    t.roto = true;
    const l = Math.hypot(dx, dz) || 1,
      eje = V(dz / l, 0, -dx / l),
      g = new T.Group(),
      alto = 0.42,
      copias = [];
    g.position.set(c.x, alto, c.z);
    this.scene.add(g);
    if (t.refs)
      for (const [m, i] of t.refs) {
        const o = new T.InstancedMesh(m.geometry, m.material, 1),
          M = new T.Matrix4();
        m.getMatrixAt(i, M);
        o.setMatrixAt(0, M);
        if (m.instanceColor) {
          const k = new T.Color();
          m.getColorAt(i, k);
          o.setColorAt(0, k);
        }
        o.castShadow = o.receiveShadow = true;
        o.frustumCulled = false;
        this.scene.add(o);
        copias.push({o, M});
        m.setMatrixAt(i, NADA);
        m.instanceMatrix.needsUpdate = true;
      }
    for (const m of t.mallas || []) {
      m.userData.st = 0;
      copias.push({o: m, M: m.matrix.clone(), suelta: 1});
      m.matrixAutoUpdate = false;
    }
    // tocón astillado
    const r = Math.max(0.07, c.r * 0.62),
      tg = new T.CylinderGeometry(r * 0.95, r * 1.25, alto + 0.12, 18, 3),
      p = tg.attributes.position;
    for (let i = 0; i < p.count; i++)
      if (p.getY(i) > alto / 2 - 0.02)
        p.setY(i, p.getY(i) + rr(-0.05, 0.13) * (Math.hypot(p.getX(i), p.getZ(i)) > 0.01 ? 1 : -0.3));
    tg.computeVertexNormals();
    const to = new T.Mesh(tg, MAT.bark);
    to.position.set(c.x, alto / 2, c.z);
    const as = new T.Mesh(
      new T.ConeGeometry(r * 0.8, 0.22, 7, 1).toNonIndexed(),
      patch(new T.MeshStandardMaterial({color: 0xb58a55, roughness: 0.9}), 'astilla', {}),
    );
    as.position.set(c.x, alto + 0.07, c.z);
    as.rotation.set(rr(-0.3, 0.3), 0, rr(-0.3, 0.3));
    for (const m of [to, as]) {
      m.castShadow = m.receiveShadow = true;
      this.scene.add(m);
    }
    const P = V(c.x, 0.55, c.z);
    this.pedazos(
      P,
      {x: dx / l, z: dz / l},
      46,
      [
        [0.35, 0.23, 0.12],
        [0.24, 0.15, 0.08],
        [0.45, 0.31, 0.17],
      ],
      6,
      [0.02, 0.085],
    );
    for (let i = 0; i < 7; i++)
      this.humo(P, V(rr(-1, 1), rr(0.3, 1), rr(-1, 1)), {c: 0.3, tinte: 0.85, vida: 1.6, op: 0.3});
    const h = Math.max(2, 3.6 * (t.s?.[1] ?? 1));
    this.caen.push({
      c,
      t,
      copias,
      eje,
      a: 0.02,
      w: Math.min(1.5, 0.25 + v * 0.05),
      h,
      piv: V(c.x, alto, c.z),
      extras: [to, as],
      cae: [dx / l, dz / l],
      tope: 1.36 + rr(-0.05, 0.08),
    });
    c.r0 = c.r;
    c.r = -50; // deja de chocar
    this.avisar();
  }
  mover(k) {
    const A = new T.Matrix4().makeTranslation(k.piv.x, k.piv.y, k.piv.z),
      B = new T.Matrix4().makeRotationAxis(k.eje, k.a),
      C = new T.Matrix4().makeTranslation(-k.piv.x, -k.piv.y, -k.piv.z),
      R = A.multiply(B).multiply(C);
    for (const q of k.copias) {
      _m.multiplyMatrices(R, q.M);
      if (q.suelta) {
        q.o.matrix.copy(_m);
        q.o.matrixWorldNeedsUpdate = true;
      } else {
        q.o.setMatrixAt(0, _m);
        q.o.instanceMatrix.needsUpdate = true;
      }
    }
  }
  replantar() {
    for (const k of [...this.caen, ...this.rotos]) {
      for (const q of k.copias)
        if (q.suelta) {
          q.o.matrix.copy(q.M);
          q.o.matrixWorldNeedsUpdate = true;
          q.o.userData.st = 1;
        } else this.scene.remove(q.o);
      (k.t.refs || []).forEach(([m, i], n) => {
        m.setMatrixAt(i, k.copias[n].M);
        m.instanceMatrix.needsUpdate = true;
      });
      k.extras.forEach(o => this.scene.remove(o));
      k.c.r = k.c.r0;
      k.t.roto = false;
    }
    this.caen = [];
    this.rotos = [];
    for (const s of this.sueltas) this.scene.remove(s.g);
    this.sueltas = [];
    for (const p of this.pe.L) p.vida = 0;
  }
  update(dt, cam, sonido) {
    const n = U.uNight.value;
    this.hu.m.material.color.setScalar(n > 0.5 ? 0.09 : 1);
    this.ch.cada((p, i) => {
      p.t += dt;
      p.v.y -= 9.8 * dt;
      p.p.addScaledVector(p.v, dt);
      if (p.p.y < 0.02) {
        p.p.y = 0.02;
        p.v.y *= -0.35;
        p.v.multiplyScalar(0.7);
      }
      const l = p.v.length(),
        k = Math.max(0, 1 - p.t / p.vida);
      _q.setFromUnitVectors(FRENTE, _v.copy(p.v).divideScalar(l || 1));
      this.ch.m.setMatrixAt(i, _m.compose(p.p, _q, _s.set(p.g * k, p.g * k, 0.02 + l * 0.016)));
    });
    this.hu.cada((p, i) => {
      p.t += dt;
      // en su último cuadro p.t se pasa de p.vida: sin este tope, (1 - k) queda negativo, y un negativo elevado a 1.4
      // no es un número (NaN). Eso llegaba a la transparencia y el humo se veía como un cuadrado negro
      const k = Math.min(1, p.t / p.vida);
      p.v.multiplyScalar(Math.max(0, 1 - dt * 1.6));
      p.v.y += p.sube * dt;
      p.p.addScaledVector(p.v, dt);
      const s = p.r0 + (p.r1 - p.r0) * Math.sqrt(k);
      _q.setFromAxisAngle(FRENTE, p.giro + p.w * p.t).premultiply(cam.quaternion);
      this.op.array[i] = p.op * Math.min(1, k * 8) * (1 - k) ** 1.4;
      this.hu.m.setMatrixAt(i, _m.compose(p.p, _q, _s.set(s, s, s)));
    });
    this.op.needsUpdate = true;
    this.pe.cada((p, i) => {
      p.t += dt;
      const s = groundY(p.p.x, p.p.z) + 0.012;
      if (!p.quieta) {
        p.v.y -= 9.8 * dt;
        p.p.addScaledVector(p.v, dt);
        p.e.addScaledVector(p.w, dt);
        if (p.p.y < s) {
          p.p.y = s;
          p.v.y *= -0.32;
          p.v.x *= 0.55;
          p.v.z *= 0.55;
          p.w.multiplyScalar(0.5);
          if (Math.abs(p.v.y) < 0.4) {
            p.quieta = true;
            p.e.x = p.e.z = 0;
          }
        }
      } else if (p.t < p.vida - 1.5 && p.fija) return;
      p.fija = p.quieta;
      const k = Math.min(1, (p.vida - p.t) / 1.5) * p.s;
      this.pe.m.setMatrixAt(i, _m.compose(p.p, _q.setFromEuler(new T.Euler(p.e.x, p.e.y, p.e.z)), _s.set(k, k, k)));
      if (p.t >= p.vida) p.quieta = p.fija = false;
    });
    this.ll.cada((p, i) => {
      p.t += dt;
      if (p.v) p.p.addScaledVector(p.v, dt); // viaja con el auto
      const k = p.s * (0.7 + 0.6 * Math.random());
      this.ll.m.setMatrixAt(i, _m.compose(p.p, _q.setFromUnitVectors(FRENTE, p.d), _s.set(k, k, k)));
    });
    const co = new T.Color();
    this.fu.cada((p, i) => {
      p.t += dt;
      const k = Math.min(1, p.t / p.vida);
      p.v.multiplyScalar(Math.max(0, 1 - dt * 1.2));
      p.v.y += 2.4 * dt;
      p.p.addScaledVector(p.v, dt);
      p.p.x += Math.sin(p.t * 13 + p.e) * 0.4 * dt;
      const s = p.s * (0.55 + 0.6 * Math.sqrt(k)) * (1 - 0.55 * k * k),
        a = Math.min(1, k * 7) * (1 - k) ** 1.1;
      _q.setFromAxisAngle(FRENTE, p.giro + Math.sin(p.t * 9 + p.e) * 0.16).premultiply(cam.quaternion);
      this.fu.m.setMatrixAt(i, _m.compose(p.p, _q, _s.set(s * 0.8, s, s)));
      // de la base caliente a la punta que se apaga
      co.setRGB(4.6 - 2.6 * k, 2.5 * (1 - k) ** 1.6 + 0.16, 0.75 * (1 - k) ** 4 + 0.015).multiplyScalar(a);
      this.fu.m.setColorAt(i, co);
      this.fu.m.instanceColor.needsUpdate = true;
    });
    for (const q of this.sueltas) {
      if (q.quieta) continue;
      q.t += dt;
      const g = q.g,
        s = groundY(g.position.x, g.position.z) + 0.06;
      q.v.y -= 9.8 * dt;
      g.position.addScaledVector(q.v, dt);
      const w = q.w.length();
      if (w > 0.01) g.quaternion.premultiply(_q.setFromAxisAngle(_v.copy(q.w).divideScalar(w), w * dt));
      if (g.position.y < s) {
        g.position.y = s;
        q.v.y *= -0.3;
        q.v.x *= 0.7;
        q.v.z *= 0.7;
        q.w.multiplyScalar(0.55);
        if (Math.abs(q.v.y) < 0.5 && Math.hypot(q.v.x, q.v.z) < 0.3) q.quieta = true;
      }
    }
    for (const k of [...this.caen]) {
      // un árbol que cae es un péndulo al revés: arranca lento y termina rápido
      k.w += ((1.5 * 9.8) / k.h) * Math.sin(k.a) * dt;
      k.a += k.w * dt;
      if (k.a > k.tope) {
        k.a = k.tope;
        if (!k.toco) {
          k.toco = true;
          sonido?.('cae');
          for (let i = 0; i < 16; i++) {
            const f = rr(0.4, 1) * k.h;
            this.humo(
              V(k.c.x + k.cae[0] * f + rr(-1, 1), 0.3, k.c.z + k.cae[1] * f + rr(-1, 1)),
              V(rr(-1.4, 1.4), rr(0.2, 1), rr(-1.4, 1.4)),
              {c: 0.32, tinte: 0.86, vida: rr(1.4, 2.6), r1: 2, op: 0.26},
            );
          }
          this.pedazos(
            V(k.c.x + k.cae[0] * k.h * 0.75, 0.6, k.c.z + k.cae[1] * k.h * 0.75),
            {x: 0, z: 0},
            50,
            [
              [0.1, 0.17, 0.04],
              [0.15, 0.2, 0.05],
              [0.07, 0.12, 0.03],
            ],
            1,
            [0.02, 0.05],
          );
        }
        k.w *= -0.22;
        if (Math.abs(k.w) < 0.12) {
          this.caen.splice(this.caen.indexOf(k), 1);
          this.rotos.push(k);
          for (const q of k.copias) q.o.userData.st = 1;
          this.avisar();
        }
      }
      this.mover(k);
    }
  }
}
