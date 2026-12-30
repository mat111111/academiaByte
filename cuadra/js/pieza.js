// PIEZA: la ventana de la casa blanca. La persiana se levanta a la fuerza y atrás hay una habitación con un nene jugando a la compu.
// El nene es un personaje de relleno: nada lo toca (la pared frena todo) y no se puede entrar.
import * as T from 'three';
import {RoundedBoxGeometry} from 'three/addons/geometries/RoundedBoxGeometry.js';
import {patch} from './mats.js';
import {Piloto} from './piloto.js';

const V = (x, y, z) => new T.Vector3(x, y, z),
  sua = (a, b, x) => {
    x = Math.min(1, Math.max(0, (x - a) / (b - a)));
    return x * x * (3 - 2 * x);
  };
const W = {z0: -32.9, z1: -31.5, y0: 1.0, y1: 2.2}, // el hueco de la ventana
  Q = {x0: 7.84, x1: 10.5, z0: -34.2, z1: -30.5, y0: 0.2, y1: 2.6}, // la pieza
  MON = V(10.12, 1.12, -32.52),
  N = 24;
const uPz = {value: 1, t: 'float'};
// La pieza tiene su propia luz, calculada acá: un velador cálido en el techo y el resplandor azul del monitor, que titila.
// Reemplaza al sol y al cielo, que adentro no llegan
const LUZ = `{ vec3 nw=inverseTransformDirection(geometryNormal,viewMatrix), a=vec3(9.,2.45,-32.1)-vWP, m=vec3(10.05,1.12,-32.52)-vWP; float da=dot(a,a), dm=dot(m,m);
  vec3 L=vec3(1.,.74,.46)*(max(dot(nw,normalize(a)),0.)*.8+.2)*2.1/(1.+da*.45);
  L+=vec3(.22,.5,1.)*(.85+.15*sin(uTime*9.)*sin(uTime*3.1))*max(dot(nw,normalize(m)),0.)*max(m.x/sqrt(dm+.0001),0.)*1.5/(.35+dm*1.6);
  float v=max(0.,-nw.x)*smoothstep(3.,0.,vWP.x-7.8); L+=vec3(.75,.85,1.)*v*.35*(1.-uNight);
  reflectedLight.directDiffuse=vec3(0.); reflectedLight.directSpecular=vec3(0.); reflectedLight.indirectSpecular*=.12; reflectedLight.indirectDiffuse=diffuseColor.rgb*L*uPz; }`;
let nm = 0;
const mat = (c, o = {}, map = '') =>
  patch(new T.MeshStandardMaterial({color: c, roughness: 0.8, ...o}), 'pieza' + (map ? nm++ : ''), {
    end: LUZ,
    map,
    uni: {uPz},
  });

export class Nene {
  constructor(gltf, tex, scene, o) {
    Object.assign(this, o);
    const g = (this.g = gltf.scene),
      std = (c, n) =>
        patch(new T.MeshStandardMaterial({map: c, normalMap: n, roughness: 0.8}), 'nene', {end: LUZ, uni: {uPz}}),
      M = {body: std(tex.body_color, tex.body_normal), head: std(tex.head_color, tex.head_normal)};
    this.B = {};
    g.traverse(m => {
      if (/^Bip0/.test(m.name)) this.B[m.name.replace(/^Bip0\d_?/, '') || 'raiz'] = m;
      if (!m.isSkinnedMesh) return;
      m.material = M[/head/.test(m.material.name) ? 'head' : 'body'];
      m.frustumCulled = false;
    });
    g.updateMatrixWorld(true);
    g.scale.multiplyScalar((this.h * 0.905) / this.pos('Head').y);
    this.w = new T.Group();
    this.w.add(g);
    g.updateMatrixWorld(true);
    this.reposo = Object.values(this.B).map(b => [b, b.quaternion.clone()]);
    this.B.Head.scale.setScalar(1.13); // a los ocho años la cabeza es más grande en proporción
    this.w.updateMatrixWorld(true);
    this.pel = this.pos('Pelvis').clone();
  }
  // sentado en la silla: la silla gira 'a' (mirando el monitor o mirándote) y el cuerpo se arma con las mismas cuentas del piloto
  posar(P, a, t, asombro, dt) {
    for (const [b, q] of this.reposo) b.quaternion.copy(q);
    this.w.position.copy(P);
    this.w.rotation.y = a;
    this.g.position.set(-this.pel.x, 0.03 - this.pel.y, -this.pel.z);
    this.w.updateMatrixWorld(true);
    const s = Math.sin(a),
      c = Math.cos(a),
      X = V(c, 0, -s),
      Y = V(0, 1, 0),
      loc = (x, y, z) => V(P.x + c * x + s * z, P.y + y, P.z - s * x + c * z),
      B = this.B,
      arr = 1 - asombro;
    this.eje(B.Spine, X, 0.1 * arr + Math.sin(t * 1.6) * 0.008);
    this.eje(B.Spine2, X, 0.12 * arr);
    this.eje(B.Neck, X, 0.12 * arr);
    this.eje(B.Head, X, 0.05 * arr - 0.12 * asombro);
    this.eje(B.Head, Y, Math.sin(t * 0.9) * 0.05 * arr);
    for (const [L, q] of [
      ['L', 1],
      ['R', -1],
    ]) {
      const pat = Math.sin(t * 2.6 + q) * 0.035; // balancea las piernas: no llega al piso
      this.dos(L + '_Thigh', L + '_Calf', L + '_Foot', loc(q * 0.1, -0.27, 0.36 + pat), V(s, 0.9, c).normalize());
      const teclea = arr * 0.006 * Math.sin(t * (q > 0 ? 21 : 13)),
        m = q > 0 ? [0.09, 0.2, 0.4] : [-0.17, 0.2, 0.38],
        r = [q * 0.17, 0.09, 0.22],
        M = m.map((v, i) => v + (r[i] - v) * asombro);
      this.dos(
        L + '_UpperArm',
        L + '_Forearm',
        L + '_Hand',
        loc(M[0] + (q < 0 ? Math.sin(t * 3.3) * 0.012 * arr : 0), M[1] + teclea, M[2]),
        V(q * c - s * 0.5, -0.7, -q * s - c * 0.5).normalize(),
      );
    }
    if (asombro > 0.3) this.eje(B.MJaw, X, 0.22 * asombro * (0.6 + 0.4 * Math.sin(t * 13)));
  }
  update() {}
}
for (const m of ['pos', 'giro', 'eje', 'apunta', 'dos']) Nene.prototype[m] = Piloto.prototype[m];

// el jueguito del monitor: un cuadradito que salta obstáculos, dibujado píxel por píxel
class Juego {
  constructor() {
    this.c = document.createElement('canvas');
    this.c.width = 192;
    this.c.height = 108;
    this.x = this.c.getContext('2d');
    this.t = new T.CanvasTexture(this.c);
    this.t.colorSpace = T.SRGBColorSpace;
    this.t.magFilter = T.NearestFilter;
    this.d = 0;
    this.y = 0;
    this.v = 0;
    this.pts = 1240;
    this.obs = [120, 190, 250];
    this.ac = 1;
  }
  update(dt) {
    this.ac += dt;
    if (this.ac < 0.045) return;
    const e = this.ac,
      x = this.x;
    this.ac = 0;
    this.d += e * 62;
    this.pts += 1;
    this.v -= 330 * e;
    this.y = Math.max(0, this.y + this.v * e);
    if (this.y === 0) this.v = 0;
    this.obs = this.obs.map(o => (o - this.d < -12 ? this.d + 200 + Math.random() * 90 : o));
    if (this.y === 0 && this.obs.some(o => o - this.d > 44 && o - this.d < 58)) this.v = 128;
    x.fillStyle = '#5ec8f2';
    x.fillRect(0, 0, 192, 108);
    x.fillStyle = '#fff6a8';
    x.fillRect(150, 12, 16, 16);
    x.fillStyle = '#3f9bd1';
    for (let i = 0; i < 7; i++) {
      const p = ((i * 41 - this.d * 0.3) % 287) + 0,
        q = p < -48 ? p + 287 : p,
        h = 24 + ((i * 17) % 22);
      x.fillRect(q, 82 - h, 34, h);
    }
    x.fillStyle = '#54b948';
    x.fillRect(0, 82, 192, 6);
    x.fillStyle = '#8a5a2c';
    x.fillRect(0, 88, 192, 20);
    x.fillStyle = '#6f4620';
    for (let i = 0; i < 14; i++) x.fillRect(((((i * 16 - this.d) % 208) + 208) % 208) - 12, 92 + (i % 2) * 8, 7, 4);
    for (const o of this.obs) {
      x.fillStyle = '#7a1fa2';
      x.fillRect(o - this.d, 70, 10, 12);
      x.fillStyle = '#c65bf0';
      x.fillRect(o - this.d + 2, 72, 3, 3);
      x.fillStyle = '#ffd23f';
      x.fillRect(o - this.d + 1, 44, 7, 7);
    }
    const y = 70 - this.y;
    x.fillStyle = '#ff5a36';
    x.fillRect(36, y, 12, 12);
    x.fillStyle = '#fff';
    x.fillRect(43, y + 3, 3, 3);
    x.fillStyle = '#fff';
    x.font = 'bold 9px monospace';
    x.fillText('PUNTOS ' + this.pts, 6, 12);
    this.t.needsUpdate = true;
  }
}
export class Pieza {
  constructor(scene, nene) {
    this.nene = nene;
    const g = (this.g = new T.Group());
    g.visible = false;
    scene.add(g);
    // --- persiana: 24 tablillas que suben juntas y se enrollan arriba
    this.tab = new T.InstancedMesh(
      new T.BoxGeometry(0.026, 0.047, W.z1 - W.z0 - 0.04),
      patch(new T.MeshStandardMaterial({color: 0xa88a5c, roughness: 0.62}), 'ptabla', {
        map: `{ float n=texture2D(uNoise,vec2(vWP.z*.6,vWP.y*9.)).r; diffuseColor.rgb*=.78+.4*n; }`,
      }),
      N,
    );
    this.tab.castShadow = false;
    this.tab.receiveShadow = true;
    this.tab.frustumCulled = false;
    this.tapa = new T.Mesh(
      new T.PlaneGeometry(W.z1 - W.z0, 1).rotateY(-Math.PI / 2),
      new T.MeshBasicMaterial({color: 0x0a0806}),
    );
    scene.add(this.tab, this.tapa);
    // --- la habitación
    const pon = (geo, m, x, y, z, r = [0, 0, 0], p = g) => {
        const q = new T.Mesh(geo, m);
        q.position.set(x, y, z);
        q.rotation.set(...r);
        p.add(q);
        return q;
      },
      caja = (w, h, d, r = 0.012) => new RoundedBoxGeometry(w, h, d, 2, Math.min(r, w / 2.1, h / 2.1, d / 2.1)),
      pared = mat(0x8b9ca2, {side: T.DoubleSide}),
      blanco = mat(0xd9d5ca, {side: T.DoubleSide}),
      piso = mat(
        0x7d5e42,
        {},
        `{ float t=floor(vWP.z*8.); float n=texture2D(uNoise,vec2(vWP.x*.7+t*.37,vWP.z*2.)).r; diffuseColor.rgb*=(.72+.45*n)*(.9+.2*fract(t*.618))*smoothstep(0.,.03,abs(fract(vWP.z*8.)-.5)*-1.+.5+.03); }`,
      ),
      madera = mat(
        0x5f4531,
        {},
        `{ float n=texture2D(uNoise,vec2(vWP.z*.5,vWP.x*5.+vWP.y*5.)).r; diffuseColor.rgb*=.7+.55*n; }`,
      ),
      negro = mat(0x101114, {roughness: 0.5}),
      rojo = mat(0xb3181c),
      LX = Q.x1 - Q.x0,
      LZ = Q.z1 - Q.z0,
      cx = (Q.x0 + Q.x1) / 2,
      cz = (Q.z0 + Q.z1) / 2,
      H = Q.y1 - Q.y0;
    pon(new T.PlaneGeometry(LX, LZ).rotateX(-Math.PI / 2), piso, cx, Q.y0, cz);
    pon(new T.PlaneGeometry(LX, LZ).rotateX(Math.PI / 2), blanco, cx, Q.y1, cz);
    pon(new T.PlaneGeometry(LZ, H).rotateY(-Math.PI / 2), pared, Q.x1, Q.y0 + H / 2, cz);
    pon(new T.PlaneGeometry(LX, H), pared, cx, Q.y0 + H / 2, Q.z0);
    pon(new T.PlaneGeometry(LX, H).rotateY(Math.PI), pared, cx, Q.y0 + H / 2, Q.z1);
    // pared de la ventana, en cuatro pedazos
    for (const [a, b, c, d] of [
      [Q.z0, W.z0, Q.y0, Q.y1],
      [W.z1, Q.z1, Q.y0, Q.y1],
      [W.z0, W.z1, Q.y0, W.y0],
      [W.z0, W.z1, W.y1, Q.y1],
    ])
      pon(new T.PlaneGeometry(b - a, d - c).rotateY(Math.PI / 2), pared, Q.x0, (c + d) / 2, (a + b) / 2);
    // escritorio, monitor, teclado, mouse, gabinete con luces
    pon(caja(0.6, 0.035, 1.75), madera, 10.17, 0.72, -32.25);
    for (const z of [-33.05, -31.45]) pon(caja(0.55, 0.5, 0.03), madera, 10.17, 0.45, z);
    this.juego = new Juego();
    pon(caja(0.03, 0.36, 0.62), negro, MON.x + 0.02, MON.y, MON.z);
    this.pan = pon(
      new T.PlaneGeometry(0.59, 0.332).rotateY(-Math.PI / 2),
      new T.MeshBasicMaterial({map: this.juego.t}),
      MON.x + 0.002,
      MON.y,
      MON.z,
    );
    pon(caja(0.04, 0.2, 0.05), negro, MON.x + 0.05, 0.84, MON.z);
    pon(caja(0.16, 0.014, 0.26), negro, MON.x + 0.03, 0.745, MON.z);
    pon(caja(0.15, 0.02, 0.44), negro, 9.98, 0.748, -32.12);
    this.luces = [];
    const led = (w, h, d, x, y, z) => {
      const q = pon(new T.BoxGeometry(w, h, d), new T.MeshBasicMaterial({color: 0xffffff}), x, y, z);
      this.luces.push(q);
    };
    led(0.13, 0.004, 0.42, 9.98, 0.7605, -32.12);
    for (let i = 0; i < 4; i++)
      for (let j = 0; j < 13; j++)
        pon(new T.BoxGeometry(0.024, 0.012, 0.026), negro, 9.928 + i * 0.034, 0.764, -32.32 + j * 0.0325);
    pon(caja(0.065, 0.03, 0.042, 0.014), rojo, 9.93, 0.752, -31.78);
    pon(caja(0.42, 0.42, 0.2), negro, 10.2, 0.95, -31.33);
    for (const y of [0.85, 1.05]) {
      const q = pon(
        new T.TorusGeometry(0.066, 0.008, 8, 28).rotateY(Math.PI / 2),
        new T.MeshBasicMaterial({color: 0xffffff}),
        9.985,
        y,
        -31.33,
      );
      this.luces.push(q);
    }
    led(0.012, 0.012, 1.7, 10.46, 0.76, -32.25);
    // vaso, muñeco y cuadros (dibujos inventados)
    pon(new T.CylinderGeometry(0.033, 0.027, 0.1, 20), mat(0x2b8f4a), 10.02, 0.79, -32.93);
    const cuadro = (f, x, y, z, w, h, ry) => {
      const c = document.createElement('canvas');
      c.width = 200;
      c.height = Math.round((200 * h) / w);
      f(c.getContext('2d'), 200, c.height);
      const t = new T.CanvasTexture(c);
      t.colorSpace = T.SRGBColorSpace;
      pon(new T.PlaneGeometry(w, h).rotateY(ry), mat(0xffffff, {map: t}), x, y, z);
    };
    cuadro(
      (x, w, h) => {
        x.fillStyle = '#16123a';
        x.fillRect(0, 0, w, h);
        for (let i = 0; i < 70; i++) {
          x.fillStyle = `rgba(255,255,255,${Math.random()})`;
          x.fillRect(Math.random() * w, Math.random() * h, 2, 2);
        }
        x.fillStyle = '#f08a2c';
        x.beginPath();
        x.arc(130, 90, 44, 0, 7);
        x.fill();
        x.strokeStyle = '#f7d9a0';
        x.lineWidth = 7;
        x.beginPath();
        x.ellipse(130, 90, 74, 16, -0.35, 0, 7);
        x.stroke();
        x.fillStyle = '#e8e8f0';
        x.beginPath();
        x.moveTo(60, 240);
        x.lineTo(76, 170);
        x.lineTo(92, 240);
        x.fill();
        x.fillStyle = '#ff5a36';
        x.fillRect(68, 240, 16, 20);
      },
      Q.x1 - 0.01,
      1.75,
      -31.75,
      0.5,
      0.7,
      -Math.PI / 2,
    );
    cuadro(
      (x, w, h) => {
        x.fillStyle = '#e9e2cf';
        x.fillRect(0, 0, w, h);
        x.fillStyle = '#3a9c4c';
        x.fillRect(0, h * 0.7, w, h);
        x.fillStyle = '#d8432e';
        x.fillRect(60, 60, 80, 50);
        x.fillStyle = '#7a4a2a';
        x.beginPath();
        x.moveTo(50, 62);
        x.lineTo(100, 25);
        x.lineTo(150, 62);
        x.fill();
        x.fillStyle = '#f5c82e';
        x.beginPath();
        x.arc(170, 24, 14, 0, 7);
        x.fill();
      },
      9.3,
      1.6,
      Q.z0 + 0.01,
      0.5,
      0.36,
      0,
    );
    // cama contra la pared, estante con pelota, velador del techo
    pon(caja(1.75, 0.24, 0.85), madera, 9.45, 0.36, -33.72);
    pon(caja(1.72, 0.16, 0.82, 0.05), blanco, 9.45, 0.55, -33.72);
    pon(
      caja(1.15, 0.05, 0.86, 0.02),
      mat(
        0x27456f,
        {},
        `{ float s=step(.5,fract(vWP.x*5.)); diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.42,.1,.09),s*.8); }`,
      ),
      9.18,
      0.645,
      -33.72,
    );
    pon(caja(0.32, 0.11, 0.6, 0.05), blanco, 10.1, 0.67, -33.72);
    pon(caja(0.8, 0.025, 0.2), madera, 9.4, 1.95, -30.62);
    for (let i = 0; i < 9; i++)
      pon(
        caja(0.03 + (i % 3) * 0.008, 0.18 + (i % 4) * 0.015, 0.14, 0.003),
        mat([0xb3372c, 0x2c62a8, 0xd8a62c, 0x3a8a52][i % 4]),
        9.08 + i * 0.045,
        2.06,
        -30.62,
      );
    pon(new T.SphereGeometry(0.1, 20, 16), mat(0xd9772b), 9.68, 2.06, -30.62);
    this.foco = pon(new T.SphereGeometry(0.09, 20, 14), new T.MeshBasicMaterial({color: 0xffd9a0}), 9, 2.5, -32.1);
    // silla giratoria
    const s = (this.silla = new T.Group());
    s.position.set(9.42, Q.y0, -32.02);
    g.add(s);
    pon(caja(0.44, 0.07, 0.42, 0.03), negro, 0, 0.34, 0.02, [0, 0, 0], s);
    pon(caja(0.42, 0.52, 0.07, 0.03), negro, 0, 0.68, -0.21, [-0.12, 0, 0], s);
    for (const q of [-1, 1]) pon(caja(0.05, 0.5, 0.075, 0.02), rojo, q * 0.17, 0.68, -0.206, [-0.12, 0, 0], s);
    pon(new T.CylinderGeometry(0.025, 0.025, 0.3, 12), negro, 0, 0.18, 0, [0, 0, 0], s);
    for (let i = 0; i < 5; i++)
      pon(
        caja(0.035, 0.025, 0.26),
        negro,
        Math.sin(i * 1.257) * 0.13,
        0.05,
        Math.cos(i * 1.257) * 0.13,
        [0, i * 1.257, 0],
        s,
      );
    if (nene) g.add(nene.w);
    this.reiniciar();
  }
  reiniciar() {
    this.p = 0; // cuánto está levantada
    this.abierta = false;
    this.t = 0;
    this.as = 0;
    this.tir = 0;
    this.yaw = Math.PI / 2;
    this.persiana(0);
    this.g.visible = false;
  }
  cerca(p) {
    return !this.abierta && p.x < 7.7 && p.x > 6.1 && p.z > W.z0 - 0.35 && p.z < W.z1 + 0.35;
  }
  // un tirón: sube un poco; si aflojás, se vuelve a caer. Al cuarto tirón seguido se traba arriba y ya no baja
  forzar() {
    this.p = Math.min(1, this.p + 0.27);
    this.tir = 1;
    if (this.p < 0.98) return false;
    this.abierta = true;
    this.t = 0;
    return true;
  }
  persiana(dt) {
    if (!this.abierta) this.p = Math.max(0, this.p - dt * 0.09);
    this.tir *= Math.exp(-dt * 7);
    const m = new T.Matrix4(),
      q = new T.Quaternion(),
      e = new T.Euler(),
      s = V(1, 1, 1),
      cz = (W.z0 + W.z1) / 2,
      sube = this.p * 1.1,
      tuerce = this.abierta ? 0.05 : 0.03 * Math.sin(this.p * 9) * (this.p > 0.01) + 0.02 * this.tir;
    for (let i = 0; i < N; i++) {
      const y = W.y0 + 0.026 + i * 0.052 + sube,
        v = y < W.y1 - 0.01 ? 1 : 0;
      e.set(tuerce, 0, 0.05 * this.tir * Math.sin(i * 2.1));
      m.compose(V(7.695 + 0.004 * this.tir * Math.sin(i * 1.7), y, cz), q.setFromEuler(e), s.setScalar(v));
      this.tab.setMatrixAt(i, m);
    }
    this.tab.instanceMatrix.needsUpdate = true;
    const h = Math.max(0.02, W.y1 - W.y0 - sube);
    this.tapa.scale.set(1, h, 1);
    this.tapa.position.set(7.715, W.y1 - h / 2, cz);
  }
  update(dt, P, cam, noche, tiempo, al) {
    if (this.p > 0 || this.tir > 0.01) this.persiana(dt);
    const ve = this.p > 0.015 && cam.distanceTo(V(8, 1.4, -32.2)) < 60;
    this.g.visible = ve;
    if (this.abierta) {
      const a = this.t;
      this.t += dt;
      const pasa = q => a < q && this.t >= q;
      if (pasa(0.7)) al.nene();
      if (pasa(1.5)) al.perro();
      if (pasa(3.4)) al.abuelo();
    }
    if (!ve) return;
    uPz.value = noche > 0.5 ? 0.13 : 1.15;
    this.pan.material.color.setScalar(noche > 0.5 ? 0.3 : 2.1);
    this.foco.material.color.setRGB(1, 0.8, 0.5).multiplyScalar(noche > 0.5 ? 0.8 : 5);
    this.luces.forEach((l, i) =>
      l.material.color.setHSL((tiempo * 0.12 + i * 0.09) % 1, 1, 0.5).multiplyScalar(noche > 0.5 ? 0.35 : 2.4),
    );
    this.juego.update(dt);
    // se sorprende, gira la silla para mirarte unos segundos y vuelve a lo suyo
    const mira = this.abierta && this.t > 0.35 && this.t < 7.5;
    this.as += ((mira ? 1 : 0) - this.as) * Math.min(1, dt * 5);
    const S = this.silla.position,
      quiere = mira ? Math.atan2(P.x - S.x, P.z - S.z) : Math.PI / 2;
    let d = quiere - this.yaw;
    d = Math.atan2(Math.sin(d), Math.cos(d));
    this.yaw += Math.max(-4.5 * dt, Math.min(4.5 * dt, d * 6 * dt));
    this.silla.rotation.y = this.yaw;
    this.nene?.posar(V(S.x, S.y + 0.42, S.z), this.yaw, tiempo, sua(0, 1, this.as), dt);
  }
}
