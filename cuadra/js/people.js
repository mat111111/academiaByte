// PERSONAS: tres chicas en la vereda. Cuerpo, caminata y espera reales (Microsoft Rocketbox, licencia MIT).
import * as T from 'three';
import {patch, PIEL} from './mats.js';
import {col, groundY} from './world.js';
import {Cara, CABEZA, marcarParpados} from './cara.js';
import {Actor, Titere} from './beso.js';

// Silueta: más busto y cadera, cintura un poco más marcada. Se mueven los vértices en la pose de reposo, midiendo desde los huesos,
// así la ropa acompaña y la animación sigue igual. En esa pose z es la altura y el frente mira hacia -y.
function silueta(m) {
  const s = m.skeleton,
    alto = n => {
      const i = s.bones.findIndex(b => b.name === 'Bip01_' + n);
      return new T.Vector3().setFromMatrixPosition(s.boneInverses[i].clone().invert()).z;
    },
    zp = alto('Spine2') - 0.065,
    zc = alto('Pelvis') - 0.03,
    zs = alto('Spine') + 0.06,
    a = m.geometry.attributes.position,
    f = new Float32Array(a.count * 3),
    g = (x, c, w) => Math.exp(-(((x - c) / w) ** 2)),
    sua = (p, q, x) => {
      x = Math.min(1, Math.max(0, (x - p) / (q - p)));
      return x * x * (3 - 2 * x);
    };
  for (let i = 0; i < a.count; i++) {
    let x = a.getX(i),
      y = a.getY(i),
      z = a.getZ(i);
    const t = 1 - sua(0.17, 0.24, Math.abs(x)), // los brazos no se tocan
      b = g(Math.abs(x), 0.078, 0.058) * g(z, zp, z > zp ? 0.075 : 0.055) * sua(-0.055, -0.1, y) * t;
    y -= 0.042 * b;
    x += Math.sign(x) * 0.007 * b;
    const c = g(z, zc, 0.12) * t;
    x *= 1 + 0.085 * c - 0.05 * g(z, zs, 0.065) * t;
    if (y > 0) y += 0.022 * c * sua(0, 0.06, y);
    f[i * 3] = x;
    f[i * 3 + 1] = y;
    f[i * 3 + 2] = z;
  }
  m.geometry.setAttribute('position', new T.BufferAttribute(f, 3));
}
export class Person {
  constructor(gltf, tex, scene, o) {
    Object.assign(this, o);
    const g = (this.g = gltf.scene);
    const std = (c, n, x = {}) => new T.MeshStandardMaterial({map: c, normalMap: n, roughness: 0.8, ...x});
    const M = {
      body: patch(std(tex.body_color, tex.body_normal), 'pbody', {end: PIEL}),
      head: patch(std(tex.head_color, tex.head_normal, {roughness: 0.72}), 'phead', CABEZA),
      // el pelo viene con cada mechón duplicado (frente y dorso): si se dibujan las dos caras de los dos, pelean por el mismo lugar y manchan
      opacity: patch(std(tex.opacity_color ?? null, null, {alphaTest: 0.36, roughness: 0.85}), 'ppelo', {}),
    };
    g.traverse(m => {
      if (!m.isSkinnedMesh) return;
      if (!this.hombre && !/opacity|head/.test(m.material.name)) silueta(m);
      m.material = M[/opacity/.test(m.material.name) ? 'opacity' : /head/.test(m.material.name) ? 'head' : 'body'];
      if (m.material === M.head) marcarParpados(m);
      m.receiveShadow = true;
      m.castShadow = m.material !== M.opacity || !this.tinte; // los mechones sueltos dibujaban manchas de sombra sobre el pelo claro
      m.frustumCulled = false;
    });
    g.updateMatrixWorld(true);
    const head = g.getObjectByName('Bip01_Head'),
      v = new T.Vector3().setFromMatrixPosition(head.matrixWorld),
      k = (this.h * 0.905) / v.y;
    const w = (this.w = new T.Group());
    g.scale.multiplyScalar(k);
    w.add(g);
    scene.add(w);
    // huesos por nombre, gestos de la cara y "hilos" de títere: se miden ahora, con el cuerpo derecho y en reposo
    w.updateMatrixWorld(true);
    this.B = {};
    g.traverse(b => {
      if (/^Bip01/.test(b.name)) this.B[b.name.replace(/^Bip01_?/, '') || 'raiz'] = b;
    });
    this.cara = new Cara(this.B);
    this.act = new (this.hombre ? Titere : Actor)(w, g, this.B, this.cara);
    if (this.lentes) this.ponerLentes();
    // dos clips mezclados: caminar y esperar. La velocidad sale del largo real del paso, así los pies no patinan.
    this.mix = new T.AnimationMixer(g);
    const clip = n => this.mix.clipAction(gltf.animations.find(a => a.name === n));
    this.walk = clip('walk').play();
    this.idle = clip('idle').play();
    this.idle.setLoop(T.LoopPingPong);
    this.walk.time = this.t0 || 0;
    this.idle.time = this.still !== undefined ? 6 : 0;
    this.v = (this.paso * 100 * k) / this.walk.getClip().duration;
    this.sp = this.still ? 0 : 1;
    this.yaw = this.still ?? (this.dir > 0 ? 0 : Math.PI);
    [this.x0, this.zi] = [this.x, this.z];
    this.c = {x: this.x, z: this.z, r: 0.32, persona: 1};
    col.c.push(this.c);
    if (this.tel) {
      const hand = g.getObjectByName('Bip01_R_Hand');
      if (hand) {
        const s = 1 / hand.getWorldScale(new T.Vector3()).x;
        const p = new T.Mesh(
          new T.BoxGeometry(0.142, 0.007, 0.07),
          new T.MeshStandardMaterial({color: 0x0b0b0d, roughness: 0.18}),
        );
        p.scale.setScalar(s);
        p.position.set(...this.tel.map(a => a * s));
        p.castShadow = true;
        hand.add(p);
        this.phone = p;
      }
    }
  }
  // anteojos redondos: se ubican con los huesos de los ojos y después quedan pegados a la cabeza
  ponerLentes() {
    const hueso = n => this.g.getObjectByName('Bip01_' + n),
      [a, b] = ['LEye', 'REye'].map(n => hueso(n).getWorldPosition(new T.Vector3())),
      arriba = new T.Vector3(0, 1, 0);
    if (a.clone().sub(b).cross(arriba).z < 0) [a.x, b.x] = [b.x, a.x];
    const X = a.clone().sub(b),
      d = X.length(),
      Z = X.normalize().clone().cross(arriba).normalize(),
      L = new T.Group();
    L.quaternion.setFromRotationMatrix(new T.Matrix4().makeBasis(X, Z.clone().cross(X).normalize(), Z));
    L.position.copy(a).add(b).multiplyScalar(0.5);
    const marco = patch(new T.MeshStandardMaterial({color: 0x0d0b0a, roughness: 0.3}), 'pmarco', {}),
      vidrio = patch(
        new T.MeshStandardMaterial({
          color: 0xffffff,
          transparent: true,
          opacity: 0.035,
          roughness: 0.03,
          depthWrite: false,
        }),
        'plente',
        {},
      ),
      pon = (g, m, p, r = [0, 0, 0]) => {
        const q = new T.Mesh(g, m);
        q.position.set(...p);
        q.rotation.set(...r);
        L.add(q);
        return q;
      };
    for (const s of [-1, 1]) {
      const c = [(s * d * 1.03) / 2, -0.003, 0.024];
      pon(new T.TorusGeometry(0.0245, 0.0017, 10, 40), marco, c).scale.set(1.06, 0.96, 1);
      pon(new T.CircleGeometry(0.024, 28), vidrio, c);
      pon(
        new T.CylinderGeometry(0.0014, 0.0014, 0.1, 8),
        marco,
        [s * (d / 2 + 0.024), 0.004, -0.027],
        [Math.PI / 2, 0, s * -0.06],
      );
    }
    pon(new T.CylinderGeometry(0.0014, 0.0014, d - 0.047, 8), marco, [0, 0.002, 0.025], [0, 0, Math.PI / 2]);
    this.anteojos = L;
    this.w.add(L);
    this.w.updateMatrixWorld(true);
    hueso('Head').attach(L);
  }
  update(dt, obs) {
    if (this.enCasa) return this.enCasa.posar(this, dt); // ya no anda por la calle: vive con vos
    this.act.limpiar();
    if (this.mira) {
      // se frena y se da vuelta para mirar a alguien
      this.sp += -this.sp * Math.min(1, dt * 4);
      if (this.sp < 0.03) this.sp = 0;
      let d = Math.atan2(this.mira.x - this.x, this.mira.z - this.z) - this.yaw;
      d = Math.atan2(Math.sin(d), Math.cos(d));
      this.yaw += Math.max(-2.6 * dt, Math.min(2.6 * dt, d * 4 * dt));
    } else if (this.still === undefined) {
      if (this.dir < 0 && this.z < this.z0) this.dir = 1;
      if (this.dir > 0 && this.z > this.z1) this.dir = -1;
      // frena si la camioneta le corta el paso o le pasa muy cerca; si no, sigue
      const stop = obs.some(o => {
        const dx = o.x - this.x,
          dz = o.z - this.z,
          ah = dz * this.dir;
        return (Math.abs(dx) < o.w && ah > -0.8 && ah < o.l) || (Math.abs(o.v || 0) > 1.5 && Math.hypot(dx, dz) < 3.4);
      });
      this.sp += ((stop ? 0 : 1) - this.sp) * Math.min(1, dt * 3.5);
      if (this.sp < 0.02 && stop) this.sp = 0;
      // timón: apunta a un punto adelante sobre su línea de caminata y gira a velocidad humana (la vuelta es una curva, no un trompo)
      const want = Math.atan2((this.lane - this.x) * 1.1, this.dir * 2.2);
      let d = want - this.yaw;
      d = Math.atan2(Math.sin(d), Math.cos(d));
      if (Math.abs(d) > 2.6) d = Math.abs(d) * (this.lane < 0 ? 1 : -1) * (this.dir > 0 ? -1 : 1);
      const wmax = 1.7 * dt * Math.max(this.sp, 0.0);
      this.yaw += Math.max(-wmax, Math.min(wmax, d * 3 * dt));
      const v = this.v * this.sp;
      this.x += Math.sin(this.yaw) * v * dt;
      this.z += Math.cos(this.yaw) * v * dt;
    }
    const k = T.MathUtils.smoothstep(this.sp, 0.08, 0.55);
    this.walk.setEffectiveWeight(k);
    this.idle.setEffectiveWeight(1 - k);
    this.walk.setEffectiveTimeScale(Math.max(0.35, this.sp));
    const y = groundY(this.x, this.z);
    this.w.position.set(this.x, y, this.z);
    this.w.rotation.y = this.yaw;
    this.c.x = this.x;
    this.c.z = this.z;
    this.mix.update(dt);
    this.cara.update(dt);
    // si le presta atención a alguien, lo sigue con la cabeza y no solo con el cuerpo
    this.km = (this.km ?? 0) + ((this.mira ? 1 : 0) - (this.km ?? 0)) * Math.min(1, dt * 4);
    if (this.mira) this.um = this.mira;
    if (this.km < 0.03 || !this.um) return;
    const m = this.um,
      a = this.act;
    a.empezar();
    a.ejes(this.yaw);
    a.mirarA(new T.Vector3(m.x, (m.y || 0) + (m.isVector3 ? 1.1 : (m.h ?? 1.75) * 0.93), m.z), this.km, 1);
  }
}

const WHO = [
  [
    'p1',
    {h: 1.7, paso: 1.63, x: -6.35, lane: -6.35, z: 13.0, z0: -54, z1: 16.0, dir: -1, t0: 0.3, tinte: 1, lentes: 1},
  ],
  ['p2', {h: 1.67, paso: 1.384, x: 6.7, lane: 6.7, z: -15, z0: -54, z1: 136, dir: 1}],
  ['p3', {h: 1.66, paso: 1.297, x: -7.25, z: 0.25, still: 1.35, tel: [0.09, 0.03, 0.02], tinte: 1, lentes: 1}],
];
export async function loadPeople(L, scene, tick, extra = []) {
  const tl = new T.TextureLoader(),
    dec = async n => {
      const t = atob((await import('../a/' + n + '.js')).default),
        b = new Uint8Array(t.length);
      for (let i = 0; i < t.length; i++) b[i] = t.charCodeAt(i);
      return L.parseAsync(b.buffer, '');
    };
  return Promise.all(
    [...WHO, ...extra].map(async ([n, o, Clase = Person]) => {
      const tex = {};
      await Promise.all(
        ['body_color', 'body_normal', 'head_color', 'head_normal', ...(o.hombre ? [] : ['opacity_color'])].map(
          async k => {
            const t = await tl.loadAsync(`a/${n}_${k}.webp`);
            if (/color/.test(k)) t.colorSpace = T.SRGBColorSpace;
            t.anisotropy = 8;
            tex[k] = t;
          },
        ),
      );
      const w = new Clase(await dec(n), tex, scene, o);
      w.update(0.01, []);
      tick();
      return w;
    }),
  );
}
