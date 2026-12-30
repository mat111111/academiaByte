// VECINO: el señor de la casa blanca. Si dejás un vehículo estacionado en su frente, sale, protesta y te revolea una pelota.
// Por dentro es una "máquina de estados": en cada momento está haciendo una sola cosa y sabe qué hecho lo pasa a la siguiente.
//   adentro -> sale -> bronca -> tira -> protesta -> corre -> pega -> jadea -> busca (otra pelota)
// y en cualquier momento, si corrés el auto: vuelve -> adentro
import * as T from 'three';
import {Person} from './people.js';
import {Piloto} from './piloto.js';
import {chocar} from './fisica.js';
import {patch} from './mats.js';
import {col, groundY} from './world.js';

const V = (x, y, z) => new T.Vector3(x, y, z),
  lim = (x, a, b) => Math.min(b, Math.max(a, x)),
  sua = (a, b, x) => {
    x = lim((x - a) / (b - a), 0, 1);
    return x * x * (3 - 2 * x);
  },
  azar = l => l[(Math.random() * l.length) | 0];

// medidas de su casa: la puerta, el paso entre los dos canteros y el pedazo de calle que considera suyo
const PUERTA = {x: 9.44, z0: -36.4, z1: -35.45, y: 0.2, h: 2.15},
  FRENTE = {x0: 1.3, x1: 8.2, z0: -41, z1: -29.9},
  CAMINO = [
    [10.3, -35.92],
    [9.2, -35.96],
    [8.3, -36.15],
    [7.25, -36.15],
  ];
export const enSuFrente = p => p.x > FRENTE.x0 && p.x < FRENTE.x1 && p.z > FRENTE.z0 && p.z < FRENTE.z1;
const DICE = {
  sale: ['¡Eh, flaco! ¡Acá no se estaciona!', '¡Pará, pará! ¡Ese es el frente de mi casa!'],
  bronca: ['¿No ves que me tapás la entrada? ¡Corré eso!', '¡Toda la cuadra libre y justo acá lo venís a dejar!'],
  tira: ['¡Tomá, a ver si así entendés!', '¡Ahí tenés!'],
  protesta: ['¡Y tengo más pelotas, eh!', '¡Sacalo de ahí o traigo otra!'],
  otra: ['¿Seguís acá? ¡Te avisé!', '¡No me hiciste caso!'],
  harto: ['¡Listo, llamo a la grúa!'],
  corre: ['¡Ahora vas a ver! ¡Vení para acá!', '¡Se acabó! ¡Vení que te agarro!'],
  pega: ['¡Tomá! ¡Y tomá!', '¡Para que aprendas!'],
  listo: ['¡Y ahora corré ese auto!', '¿Entendiste o te lo explico de nuevo?'],
  cansado: ['Uf... ya no estoy para estos trotes...', '¡Corré, cobarde! ¡Ya vas a volver!'],
  ventana: ['¡¿Qué hacés con mi ventana, atrevido?!', '¡Dejá esa persiana! ¡Ahora te agarro!'],
  reja: ['¡Eh! ¡Dejá esa reja, vándalo!', '¡La reja la pagás vos!'],
  chau: ['¡Eso, y no vuelvas más!', '¡Por fin! ¡Andá a estacionar a la casa!'],
};

// ---------- la pelota ----------
const R = 0.11;
// Pelota clásica: 12 pentágonos negros y 20 hexágonos blancos. Cada punto pertenece a la cara cuyo plano tiene más cerca,
// y donde dos caras empatan va la costura. Se calcula una vez y se guarda como textura.
function cuero() {
  const f = (1 + Math.sqrt(5)) / 2,
    P = [],
    H = [];
  for (const a of [-1, 1])
    for (const b of [-f, f]) P.push(V(0, a, b).normalize(), V(a, b, 0).normalize(), V(b, 0, a).normalize());
  for (let i = 0; i < 12; i++)
    for (let j = i + 1; j < 12; j++)
      for (let k = j + 1; k < 12; k++)
        if (P[i].dot(P[j]) > 0.4 && P[j].dot(P[k]) > 0.4 && P[i].dot(P[k]) > 0.4)
          H.push(P[i].clone().add(P[j]).add(P[k]).normalize());
  const w = 512,
    h = 256,
    d = new Uint8Array(w * h * 4),
    p = V(0, 0, 0);
  for (let y = 0; y < h; y++)
    for (let x = 0; x < w; x++) {
      const t = ((y + 0.5) / h) * Math.PI,
        a = ((x + 0.5) / w) * 2 * Math.PI;
      p.set(-Math.cos(a) * Math.sin(t), -Math.cos(t), Math.sin(a) * Math.sin(t));
      let m1 = 0,
        m2 = 0,
        negro = 0;
      const mira = (n, dist, q) => {
        const v = n.dot(p) / dist;
        if (v > m1) {
          m2 = m1;
          m1 = v;
          negro = q;
        } else if (v > m2) m2 = v;
      };
      for (const n of P) mira(n, 2.327, 1);
      for (const n of H) mira(n, 2.267, 0);
      const cos = sua(0.0005, 0.0035, m1 - m2),
        sucio = 0.9 + 0.1 * Math.sin(p.x * 9 + p.y * 5) * Math.sin(p.z * 7 - p.x * 3),
        c = (negro ? 20 : 226 * sucio) * (0.35 + 0.65 * cos),
        i = (y * w + x) * 4;
      d.set([c, c * 0.985, c * 0.95, 255], i);
    }
  const t = new T.DataTexture(d, w, h);
  t.colorSpace = T.SRGBColorSpace;
  t.minFilter = T.LinearMipmapLinearFilter;
  t.magFilter = T.LinearFilter;
  t.generateMipmaps = true;
  t.anisotropy = 8;
  t.needsUpdate = true;
  return t;
}
class Pelota {
  constructor(scene, mat, som) {
    this.m = new T.Mesh(new T.SphereGeometry(R, 32, 24), mat);
    this.m.castShadow = true;
    this.m.receiveShadow = true;
    this.s = new T.Mesh(new T.PlaneGeometry(0.42, 0.42).rotateX(-Math.PI / 2), som);
    scene.add(this.m, this.s);
    this.v = V(0, 0, 0);
    this.guardar();
  }
  get p() {
    return this.m.position;
  }
  guardar() {
    this.libre = false;
    this.enMano = false;
    this.p.set(12, -4, -36);
    this.s.position.copy(this.p);
  }
  lanzar(v, dueno) {
    this.v.copy(v);
    this.libre = true;
    this.enMano = false;
    this.t = 0;
    this.dueno = dueno;
    this.pego = false;
  }
  // tiro parabólico: gravedad, rebote que pierde un tercio de la velocidad, y rozamiento cuando ya rueda
  update(dt, al) {
    if (!this.libre) return;
    this.t += dt;
    const n = Math.max(1, Math.ceil(dt / 0.006)),
      d = dt / n,
      p = this.p,
      v = this.v;
    for (let i = 0; i < n; i++) {
      v.y -= 9.81 * d;
      p.addScaledVector(v, d);
      const g = groundY(p.x, p.z) + R;
      if (p.y < g) {
        p.y = g;
        if (v.y < -0.7) {
          al.pique(p, -v.y);
          v.y *= -0.64;
          v.x *= 0.86;
          v.z *= 0.86;
        } else v.y = 0;
        const k = Math.exp(-0.75 * d);
        v.x *= k;
        v.z *= k;
      }
      const [a, b] = p.y < 3 ? chocar(p.x, p.z, R, this.t < 0.5 ? this.dueno : null) : [0, 0];
      if (a || b) {
        const o = golpeado(p),
          due = o?.due,
          l = Math.hypot(a, b),
          b0 = o?.x0 !== undefined && p.x > o.x0 && p.x < o.x1 && p.z > o.z0 && p.z < o.z1; // ya está encima
        const techo = 1.4;
        if (due && b0 && p.y > techo - 0.25 && p.y < techo + R + 0.1 && v.y < 0) {
          // cayó arriba del techo: pica como en el piso
          al.golpe(this, o, -v.y + 3, 0, 0);
          p.y = techo + R + 0.1;
          v.y *= -0.6;
          continue;
        }
        if (l > (due ? 1.3 : 0.35) || (due && p.y > techo + R) || (!due && o?.persona && p.y > 1.85)) continue; // le pasó por arriba
        const nx = a / l,
          nz = b / l,
          vn = v.x * nx + v.z * nz,
          f = due?.f,
          em = f ? Math.max(0, (Math.sin(f.yaw) * nx + Math.cos(f.yaw) * nz) * (f.u || 0)) : 0; // un auto en marcha la patea
        p.x += a;
        p.z += b;
        if (vn < em) {
          al.golpe(this, o, em - vn, nx, nz);
          const J = (em - vn) * 1.58;
          v.x += nx * J;
          v.z += nz * J;
          if (em - vn > 3) v.y += 0.18 * (em - vn);
        }
      }
    }
    const q = Math.hypot(v.x, v.z);
    if (q > 0.02) this.m.rotateOnWorldAxis(V(v.z / q, 0, -v.x / q), (q * dt) / R);
    const g = groundY(p.x, p.z);
    this.s.position.set(p.x, g + 0.012, p.z);
    this.s.scale.setScalar(1 + (p.y - g) * 0.6);
    this.s.material.opacity = 0.5;
  }
}
// contra qué chocó: la caja o el círculo más cercano al punto
function golpeado(p) {
  let m = null,
    d0 = 0.5;
  for (const b of col.b) {
    const d = Math.hypot(p.x - lim(p.x, b.x0, b.x1), p.z - lim(p.z, b.z0, b.z1));
    if (d < d0) [m, d0] = [b, d];
  }
  for (const c of col.c) {
    const d = Math.hypot(p.x - c.x, p.z - c.z) - c.r;
    if (d < d0) [m, d0] = [c, d];
  }
  return m;
}

// ---------- el señor ----------
export class Vecino extends Person {
  constructor(gltf, tex, scene, o) {
    // la caminata grabada avanza de verdad; acá el avance lo pone irA(), así que se le resta y queda caminando en el lugar
    for (const a of gltf.animations) {
      const tr = /walk|corre/.test(a.name) && a.tracks.find(t => /^Bip01\.position/.test(t.name));
      if (!tr) continue;
      const n = tr.times.length,
        T0 = tr.times[0],
        D = tr.times[n - 1] - T0,
        q = [0, 1, 2].map(i => tr.values[(n - 1) * 3 + i] - tr.values[i]);
      for (let i = 0; i < n; i++) for (let j = 0; j < 3; j++) tr.values[i * 3 + j] -= (q[j] * (tr.times[i] - T0)) / D;
    }
    super(gltf, tex, scene, {
      h: 1.7,
      paso: 1.585,
      x: CAMINO[0][0],
      z: CAMINO[0][1],
      still: -Math.PI / 2,
      hombre: 1,
      ...o,
    });
    const B = (this.B = {});
    this.g.traverse(q => {
      if (/^Bip01/.test(q.name)) B[q.name.replace(/^Bip01_?/, '') || 'raiz'] = q;
    });
    this.enoja = this.mix.clipAction(gltf.animations.find(a => a.name === 'bronca')).play();
    this.enoja.setEffectiveWeight(0);
    this.trote = this.mix.clipAction(gltf.animations.find(a => a.name === 'corre')).play();
    this.trote.setEffectiveWeight(0);
    this.vc = (this.v * (1.848 / 0.7667)) / (1.585 / 1.0667); // a qué velocidad real corresponde la corrida grabada
    this.kc = 0;
    this.golpes = 0;
    this.lado = 1;
    this.kb = 0;
    this.sp = 0;
    this.est = 'adentro';
    this.t = 0;
    this.espera = 0;
    this.tiros = 0;
    this.quejas = 0;
    this.habla = 0;
    this.ab = 0;
    this.dentro = true;
    this.brazo = 0;
    this.c.x = this.c.z = 1e4;
    this.cejas = ['LInnerEyebrow', 'RInnerEyebrow', 'MMiddleEyebrow'].map(n => [B[n], B[n].position.clone()]);
    // huesos que muevo a mano y que las animaciones dejan quietos: hay que volverlos a su lugar en cada cuadro,
    // porque si no cada giro se sumaría al del cuadro anterior
    this.fijos = [
      B.MJaw,
      ...Object.keys(B)
        .filter(n => /^[LR]_Finger[1-4]/.test(n))
        .map(n => B[n]),
    ].map(b => [b, b.quaternion.clone()]);
    // puerta de madera que gira de verdad (la casa tiene ahora un hueco atrás)
    const L = PUERTA.z1 - PUERTA.z0,
      madera = patch(new T.MeshStandardMaterial({color: 0x2c1509, roughness: 0.62}), 'vpuerta', {
        map: `{ float n=texture2D(uNoise,vec2((vWP.x+vWP.z)*3.1,vWP.y*.22)).r; diffuseColor.rgb*=.62+.7*n; }`,
      }),
      bronce = new T.MeshStandardMaterial({color: 0x8a7440, roughness: 0.35, metalness: 0.8}),
      hoja = (this.hoja = new T.Group()),
      pon = (w, h, e, y, z, x, m = madera) => {
        const q = new T.Mesh(new T.BoxGeometry(e, h, w), m);
        q.position.set(x, y, z);
        q.receiveShadow = true;
        hoja.add(q);
      };
    pon(L, PUERTA.h, 0.045, PUERTA.h / 2, L / 2, 0);
    for (const [a, b] of [
      [0.12, 0.92],
      [1.1, 2.0],
    ])
      for (const s of [0, 1]) pon(L * 0.34, b - a, 0.016, (a + b) / 2, L * (0.29 + 0.42 * s), -0.028);
    pon(0.03, 0.2, 0.05, 1.02, L * 0.9, -0.04, bronce);
    hoja.position.set(PUERTA.x, PUERTA.y, PUERTA.z0);
    scene.add(hoja);
    const cv = document.createElement('canvas');
    cv.width = cv.height = 64;
    const c2 = cv.getContext('2d'),
      gr = c2.createRadialGradient(32, 32, 2, 32, 32, 31);
    gr.addColorStop(0, 'rgba(0,0,0,.85)');
    gr.addColorStop(1, 'rgba(0,0,0,0)');
    c2.fillStyle = gr;
    c2.fillRect(0, 0, 64, 64);
    const som = new T.MeshBasicMaterial({
        map: new T.CanvasTexture(cv),
        transparent: true,
        opacity: 0.5,
        depthWrite: false,
      }),
      mat = patch(new T.MeshStandardMaterial({map: cuero(), roughness: 0.42}), 'pelota', {});
    this.pelotas = [0, 1, 2, 3].map(() => new Pelota(scene, mat, som));
    this.ip = 0;
  }
  pasar(e) {
    this.est = e;
    this.t = 0;
    this.dicho = false;
    if (e === 'bronca') this.enoja.time = 0;
  }
  // algo que hiciste lo sacó de quicio: sale sin pelota, derecho a buscarte
  enojar(k) {
    this.furia = 26;
    this.motivo = k;
    if (this.est === 'adentro') this.espera = 9;
  }
  di(k, al) {
    this.habla = 2.4;
    al.decir(azar(DICE[k]), V(this.x, 1.6, this.z));
  }
  // vuelve todo a como estaba al principio
  reiniciar() {
    this.pasar('adentro');
    Object.assign(this, {
      x: CAMINO[0][0],
      z: CAMINO[0][1],
      sp: 0,
      espera: 0,
      tiros: 0,
      quejas: 0,
      brazo: 0,
      furia: 0,
      mano: null,
      golpes: 0,
      kc: 0,
      pi: 9,
    });
    for (const p of this.pelotas) p.guardar();
  }
  irA(L, dt, prisa = 1) {
    const [x, z] = L[0],
      dx = x - this.x,
      dz = z - this.z,
      d = Math.hypot(dx, dz);
    if (d < (L.length > 1 ? 0.22 : 0.1)) {
      L.shift();
      return !L.length;
    }
    this.mirar(dx, dz, dt, 7);
    const v = Math.min(this.v * prisa, 0.5 + d * (L.length > 1 ? 9 : 2.4)) * this.sp0(dt);
    this.x += (dx / d) * Math.min(d, v * dt);
    this.z += (dz / d) * Math.min(d, v * dt);
    this.sp = v / this.v;
    return false;
  }
  // correr por la calle esquivando lo que haya: si algo le tapa el paso, lo bordea siempre para el mismo lado hasta liberarse
  trotar(x, z, dt, vel) {
    const dx = x - this.x,
      dz = z - this.z,
      d = Math.hypot(dx, dz) || 1;
    let ux = dx / d,
      uz = dz / d;
    const [ex, ez] = chocar(this.x + ux * 0.45, this.z + uz * 0.45, 0.34, this.c),
      l = Math.hypot(ex, ez);
    if (l > 0.005 && ex * ux + ez * uz < 0) {
      const nx = ex / l,
        nz = ez / l;
      if (!(this.rodea > 0)) this.gira = -nz * ux + nx * uz >= 0 ? 1 : -1;
      this.rodea = 0.7;
      ux = -nz * this.gira + nx * 0.25;
      uz = nx * this.gira + nz * 0.25;
    } else this.rodea = Math.max(0, (this.rodea || 0) - dt);
    this.mirar(ux, uz, dt, 9);
    const v = vel * this.sp0(dt),
      x0 = this.x,
      z0 = this.z;
    this.x += ux * v * dt;
    this.z += uz * v * dt;
    const [a, b] = chocar(this.x, this.z, 0.26, this.c),
      m = Math.hypot(a, b),
      k = m > 0.3 ? 0.3 / m : 1;
    this.x += a * k;
    this.z += b * k;
    // si no avanza, prueba rodeando por el otro lado
    this.traba = Math.hypot(this.x - x0, this.z - z0) < v * dt * 0.3 ? (this.traba || 0) + dt : 0;
    if (this.traba > 0.5) {
      this.gira *= -1;
      this.rodea = 1.2;
      this.traba = 0;
    }
    this.sp = v / this.v;
    this.kcT = v > 2.6 ? 1 : 0;
    return d;
  }
  // a quién va a buscar: a vos si andás a pie cerca; si no, a la puerta del que maneja (o al vehículo)
  presa(al) {
    const y = al.pie;
    if (y && Math.hypot(y.x - this.x, y.z - this.z) < 26) return {x: y.x, z: y.z, r: 0.78, mira: y, vos: 1};
    const v = al.mal ?? this.auto;
    if (!v) return null;
    const s = Math.sin(v.f.yaw),
      c = Math.cos(v.f.yaw),
      m = v.box === al.moto,
      w = m ? 0.75 : (v.ficha?.ancho ?? 0.95) + 0.48;
    return {
      x: v.p.x + c * w + s * 0.25,
      z: v.p.z - s * w + c * 0.25,
      r: 0.3,
      mira: {x: v.p.x + s * 0.25, z: v.p.z + c * 0.25},
      auto: v,
    };
  }
  sp0(dt) {
    return (this.arr = Math.min(1, (this.arr || 0) + dt * 3));
  }
  mirar(dx, dz, dt, w = 5) {
    let d = Math.atan2(dx, dz) - this.yaw;
    d = Math.atan2(Math.sin(d), Math.cos(d));
    this.yaw += lim(d * 6 * dt, -w * dt, w * dt);
    return Math.abs(d);
  }
  // al: lo que pasa en la calle. {mal: vehículo mal estacionado, pie: vos caminando o null, decir, golpe, pique, puerta}
  pensar(dt, al) {
    this.t += dt;
    this.habla = Math.max(0, this.habla - dt);
    this.furia = Math.max(0, (this.furia || 0) - dt);
    const mal = al.mal,
      hay = mal || this.furia > 0,
      obj = al.pie && Math.hypot(al.pie.x - this.x, al.pie.z - this.z) < 13 ? al.pie : (mal?.p ?? this.ult);
    if (mal) {
      this.ult = mal.p;
      this.auto = mal;
    }
    this.kcT = 0;
    const quieto = () => {
      this.arr = 0;
      this.sp *= Math.exp(-dt * 9);
      if (this.sp < 0.03) this.sp = 0;
    };
    let kb = 0;
    // si te vas, deja lo que está haciendo
    this.sinAuto = hay ? 0 : (this.sinAuto || 0) + dt;
    if (this.sinAuto > 0.35 && /sale|bronca|protesta|busca/.test(this.est)) {
      if (
        this.est !== 'busca' &&
        this.t > 0.2 &&
        this.mano &&
        this.ult &&
        Math.hypot(this.ult.x - this.x, this.ult.z - this.z) < 16
      ) {
        this.despedida = 1;
        this.pasar('tira');
      } else {
        if (!this.dentro) this.di('chau', al);
        this.pasar('vuelve');
      }
    }
    switch (this.est) {
      case 'adentro':
        quieto();
        this.espera = hay ? this.espera + dt : 0;
        if (!mal) this.tiros = this.quejas = 0;
        if (this.espera > 1.3 && (this.tiros < 3 || this.furia > 0)) {
          this.espera = 0;
          if (!(this.furia > 0)) this.agarrar();
          al.puerta(true, this);
          this.pasar('sale');
          this.ruta = null;
        }
        break;
      case 'sale': {
        if (this.t < 0.45) break;
        if (!this.dicho) {
          this.dicho = true;
          this.di(this.furia > 0 ? this.motivo : this.quejas++ ? 'otra' : 'sale', al);
        }
        if (!this.ruta) {
          // se planta entre su casa y el vehículo; si está subido a la vereda, se queda en el porche
          const b = mal?.box,
            x = b ? b.x1 + 0.95 : 6.4;
          this.ruta = CAMINO.slice(1).map(q => [...q]);
          if (this.furia > 0) this.ruta.length = 3;
          else if (x > 7.1) this.ruta.length = 2;
          else this.ruta.push([Math.max(x, 5.7), lim(mal ? mal.p.z : -36, -39.2, -32.8)]);
        }
        if (this.irA(this.ruta, dt, this.furia > 0 ? 1.5 : 1.2)) {
          this.corrida = 0;
          this.golpes = 0;
          this.pasar(this.furia > 0 ? 'corre' : 'bronca');
          if (this.furia > 0) this.dicho = true;
        }
        break;
      }
      case 'bronca':
        quieto();
        if (obj) this.mirar(obj.x - this.x, obj.z - this.z, dt);
        kb = 1;
        if (!this.dicho && this.t > 0.7) {
          this.dicho = true;
          this.di('bronca', al);
        }
        if (this.t > 3.4) this.pasar('tira');
        break;
      case 'tira': {
        quieto();
        // le apunta al costado que tiene más cerca, a la altura de la ventanilla
        const q = !al.pie && mal?.box,
          o = q
            ? {x: lim(this.x, q.x0, q.x1), z: lim(this.z, q.z0 + 0.6, q.z1 - 0.6), alto: q === al.moto ? 0.8 : 1.0}
            : (obj ?? {x: this.x - 3, z: this.z}),
          giro = this.mirar(o.x - this.x, o.z - this.z, dt, 8);
        if (this.t < 0.1 && giro > 0.35) this.t = 0;
        if (!this.dicho) {
          this.dicho = true;
          this.di(this.despedida ? 'chau' : 'tira', al);
        }
        if (this.t > 0.62 && this.mano) this.soltar(o, al);
        if (this.t > 1.25) {
          this.tiros++;
          this.pasar(this.despedida ? 'vuelve' : 'protesta');
          this.despedida = 0;
        }
        break;
      }
      case 'protesta':
        quieto();
        if (obj) this.mirar(obj.x - this.x, obj.z - this.z, dt);
        kb = 1;
        if (!this.dicho && this.t > 0.9) {
          this.dicho = true;
          this.di(this.tiros > 2 ? 'harto' : 'protesta', al);
        }
        if (this.t > (this.tiros > 2 ? 4.2 : 2.6)) {
          // no le hiciste caso: sale a buscarte
          this.corrida = 0;
          this.golpes = 0;
          this.pasar(this.tiros > 2 ? 'busca' : 'corre');
        }
        break;
      case 'corre': {
        const o = this.presa(al);
        this.corrida += dt;
        if (!this.dicho) {
          this.dicho = true;
          this.di('corre', al);
        }
        // se rinde si pasa mucho tiempo, si lo llevás muy lejos o si te vas manejando
        if (
          !o ||
          this.corrida > 24 ||
          Math.hypot(this.x - 6, this.z + 36) > 48 ||
          (o.auto && Math.hypot(o.x - this.x, o.z - this.z) > 22)
        ) {
          this.di('cansado', al);
          this.pasar('jadea');
          break;
        }
        const d = Math.hypot(o.x - this.x, o.z - this.z);
        if (d < o.r + 0.12) this.pasar('pega');
        else this.trotar(o.x, o.z, dt, o.vos || d > 3 ? 3.3 : 2.4); // más rápido que caminar, más lento que correr con Shift
        break;
      }
      case 'pega': {
        quieto();
        const o = this.presa(al),
          d = o ? Math.hypot(o.x - this.x, o.z - this.z) : 99;
        if (o) this.mirar(o.mira.x - this.x, o.mira.z - this.z, dt, 9);
        if (this.t < dt * 1.5) {
          this.lado = -this.lado;
          this.cayo = false;
          if (!this.golpes) this.di('pega', al);
        }
        if (this.t > 0.3 && !this.cayo) {
          this.cayo = true;
          if (d < (o?.r ?? 0) + 0.55) {
            this.golpes++;
            al.pina(o, this);
          }
        }
        if (this.t > 0.72) {
          if (this.golpes >= 5) {
            this.furia = 0;
            this.di('listo', al);
            this.pasar('jadea');
          } else this.pasar(d < (o?.r ?? 0) + 0.35 ? 'pega' : 'corre');
          if (this.est === 'corre') this.dicho = true;
        }
        break;
      }
      case 'jadea':
        quieto();
        if (obj) this.mirar(obj.x - this.x, obj.z - this.z, dt);
        if (this.t > 2.6) this.pasar('busca');
        break;
      case 'busca':
      case 'vuelve':
        if (!this.t || !this.ruta || !this.dicho) {
          this.dicho = true;
          this.ruta = CAMINO.map(q => [...q]).reverse();
          if (this.x > 7.9) this.ruta.shift();
          this.suelto = this.x < 7.6;
        }
        // hasta el frente de su casa vuelve esquivando; de ahí para adentro conoce el camino
        if (this.suelto && this.t < 40) {
          if (this.trotar(this.ruta[0][0], this.ruta[0][1], dt, 1.5) < 0.35) this.suelto = false;
          break;
        }
        if (this.irA(this.ruta, dt, 0.9)) {
          al.puerta(false, this);
          this.mano?.guardar();
          this.mano = null;
          this.yaw = -Math.PI / 2;
          this.espera = this.est === 'busca' ? -1.2 : 0;
          this.pasar('adentro');
        }
    }
    this.dentro = this.est === 'adentro';
    this.kb += (kb - this.kb) * Math.min(1, dt * 5);
    this.kc += (this.kcT - this.kc) * Math.min(1, dt * 6);
    this.ab += ((this.dentro ? 0 : 1) - this.ab) * Math.min(1, dt * (this.dentro ? 7 : 9));
    this.hoja.rotation.y = this.ab * 1.75; // abre hacia adentro
    for (const p of this.pelotas) p.update(dt, al);
    if (al.pie) this.patear(al, dt);
  }
  agarrar() {
    const p = (this.mano = this.pelotas[this.ip++ % this.pelotas.length]);
    p.libre = false;
    p.enMano = true;
  }
  // qué velocidad hace falta para que la parábola pase justo por el blanco
  soltar(o, al) {
    const p = this.mano,
      d = V(o.x - p.p.x, (o.alto ?? 1.12) - p.p.y, o.z - p.p.z),
      l = Math.hypot(d.x, d.z),
      t = Math.max(0.16, l / (9 + l * 0.35)),
      m = o.vx || 0,
      n = o.vz || 0;
    p.lanzar(V(d.x / t + m, d.y / t + 4.905 * t, d.z / t + n), this.c);
    this.mano = null;
    al.tiro?.(p.p);
  }
  patear(al, dt) {
    const y = al.pie;
    for (const p of this.pelotas) {
      if (!p.libre) continue;
      const dx = p.p.x - y.x,
        dz = p.p.z - y.z,
        d = Math.hypot(dx, dz),
        v = p.v.length();
      if (d > 0.42 || p.p.y - y.y > 1.8) continue;
      if (v > 3.2 && !p.pego && p.dueno === this.c && p.t > 0.12) {
        p.pego = true;
        al.pelotazo(p);
        p.v.multiplyScalar(-0.3).setY(1.2);
      } else if (p.p.y - y.y < 0.5) {
        const e = Math.hypot(y.vx, y.vz);
        if (e < 0.2 && v > 0.3) continue;
        p.v.set(
          (dx / (d || 1)) * (1 + e * 1.5) + y.vx * 0.8,
          0.5 + e * 0.45,
          (dz / (d || 1)) * (1 + e * 1.5) + y.vz * 0.8,
        );
        p.p.x += (dx / (d || 1)) * (0.43 - d);
        p.p.z += (dz / (d || 1)) * (0.43 - d);
        if (e > 0.5) al.patada(p, e);
      }
    }
  }
  // el cuerpo: tres animaciones mezcladas y, encima, el brazo de la pelota calculado
  update(dt) {
    const k = sua(0.08, 0.55, this.sp);
    this.walk.setEffectiveWeight(k * (1 - this.kc));
    this.trote.setEffectiveWeight(k * this.kc);
    this.trote.setEffectiveTimeScale(Math.max(0.5, (this.sp * this.v) / this.vc));
    this.enoja.setEffectiveWeight((1 - k) * this.kb);
    this.idle.setEffectiveWeight((1 - k) * (1 - this.kb));
    this.walk.setEffectiveTimeScale(Math.max(0.4, this.sp));
    const fuera = this.x < 9.4 && !this.dentro;
    this.w.position.set(this.x, this.x > 7.5 ? 0.205 : groundY(this.x, this.z), this.z);
    this.w.rotation.y = this.yaw;
    this.c.x = fuera ? this.x : 1e4;
    this.c.z = fuera ? this.z : 1e4;
    for (const [b, p] of this.cejas) b.position.copy(p);
    for (const [b, q] of this.fijos) b.quaternion.copy(q);
    this.mix.update(dt);
    if (this.dentro) return;
    this.cara.update(dt);
    this.w.updateMatrixWorld(true);
    const s = Math.sin(this.yaw),
      c = Math.cos(this.yaw),
      X = V(c, 0, -s),
      Y = V(0, 1, 0),
      loc = (x, y, z) => V(this.x + c * x + s * z, this.w.position.y + y, this.z - s * x + c * z);
    // cara de pocos amigos: el entrecejo baja y se junta; la mandíbula acompaña lo que grita
    for (const [b] of this.cejas) {
      const p = b.getWorldPosition(V(0, 0, 0));
      p.y -= 0.0075;
      b.parent.worldToLocal(p);
      b.position.copy(p);
    }
    // la espalda vencida de los años: se encorva y saca la cabeza para adelante para seguir mirándote
    const jad = this.est === 'jadea' ? sua(0, 0.5, this.t) * (1 - sua(2.1, 2.6, this.t)) : 0,
      enc = 0.13 + 0.42 * jad + (jad ? Math.sin(this.t * 7) * 0.025 : 0);
    this.eje(this.B.Spine1, X, enc);
    this.eje(this.B.Spine2, X, enc * 0.7);
    this.eje(this.B.Neck, X, -enc * 0.55);
    this.eje(this.B.Head, X, -enc * 0.75);
    if (this.habla > 0.3) {
      const q = Math.max(0, Math.sin(this.habla * 17) * 0.6 + Math.sin(this.habla * 29) * 0.4);
      this.eje(this.B.MJaw, X, 0.05 + 0.2 * q);
    }
    if (this.est === 'pega') return this.pina(s, c, loc);
    const tira = this.est === 'tira' && this.t < 1.25,
      w = tira ? 1 - sua(0.95, 1.25, this.t) : this.mano ? 1 : 0;
    this.brazo += (w - this.brazo) * Math.min(1, dt * 14);
    if (this.brazo < 0.01) return;
    // recorrido de la mano: la pelota contra la cadera, atrás de la cabeza, y el latigazo hacia adelante
    let M = [-0.41, 0.98, 0.13],
      codo = V(-0.75 * c - 0.7 * s, -0.1, 0.75 * s - 0.7 * c);
    if (tira) {
      const t = this.t,
        a = sua(0.02, 0.42, t),
        b = sua(0.46, 0.68, t),
        d = sua(0.7, 1.05, t),
        mz = (p, q, k) => p.map((x, i) => x + (q[i] - x) * k);
      M = mz(mz(mz(M, [-0.42, 1.68, -0.3], a), [-0.2, 1.82, 0.5], b), [0.12, 1.02, 0.42], d);
      codo = V(-c + s * 0.25 * (1 - b), 0.2, s + c * 0.25 * (1 - b));
      const tw = -0.5 * a + 0.95 * b - 0.3 * d;
      this.eje(this.B.Spine1, Y, tw * 0.6);
      this.eje(this.B.Spine2, Y, tw * 0.4);
      this.eje(this.B.Spine, X, -0.2 * a + 0.5 * b - 0.15 * d);
    }
    const cl = this.pos('R_Hand', V(0, 0, 0)),
      ob = cl.lerp(loc(...M), this.brazo);
    this.dos('R_UpperArm', 'R_Forearm', 'R_Hand', ob, codo.normalize());
    if (this.mano) {
      const h = this.pos('R_Hand', V(0, 0, 0)),
        k = tira ? sua(0.02, 0.4, this.t) : 0,
        dd = this.pos('R_Finger2', V(0, 0, 0))
          .sub(h)
          .normalize();
      const q = loc(-0.27, 1.05, 0.12).lerp(h.addScaledVector(dd, 0.1).add(V(s * 0.05, 0.07, c * 0.05)), k);
      this.mano.p.copy(q);
      this.mano.s.position.set(q.x, -4, q.z);
    }
  }
  // un puñetazo: junta la mano atrás, gira el torso y la suelta en línea recta a la altura de la cara (o de la ventanilla)
  pina(s, c, loc) {
    const t = this.t,
      q = this.lado, // 1: mano izquierda, -1: derecha
      a = sua(0, 0.17, t),
      b = sua(0.19, 0.3, t),
      d = sua(0.36, 0.7, t),
      n = q > 0 ? 'L' : 'R',
      o = q > 0 ? 'R' : 'L',
      Y = V(0, 1, 0),
      mz = (p, r, k) => p.map((x, i) => x + (r[i] - x) * k);
    this.eje(this.B.Spine1, Y, q * (0.32 * a - 0.75 * b + 0.43 * d));
    this.eje(this.B.Spine2, Y, q * (0.2 * a - 0.45 * b + 0.25 * d));
    const G = [0.2 * q, 1.24, 0.3],
      M = mz(mz(mz(G, [0.36 * q, 1.32, -0.02], a), [0.03 * q, 1.42, 0.68], b), G, d);
    this.dos(n + '_UpperArm', n + '_Forearm', n + '_Hand', loc(...M), V(c * q, -0.75, -s * q).normalize());
    this.dos(
      o + '_UpperArm',
      o + '_Forearm',
      o + '_Hand',
      loc(-0.17 * q, 1.26, 0.28),
      V(-c * q, -0.9, s * q).normalize(),
    );
    // puños cerrados: cada dedo gira sobre la línea que va del índice al meñique
    for (const [l, g] of [
      ['L', 1],
      ['R', -1],
    ]) {
      const h = this.pos(l + '_Hand'),
        f = this.pos(l + '_Finger2')
          .sub(h)
          .normalize(),
        k = this.pos(l + '_Finger4').sub(this.pos(l + '_Finger1'));
      k.addScaledVector(f, -k.dot(f)).normalize().multiplyScalar(g);
      for (const e of [1, 2, 3, 4])
        ['', '1', '2'].forEach((u, i) => this.eje(this.B[`${l}_Finger${e}${u}`], k, [1.05, 1.35, 0.9][i]));
    }
    this.brazo = 0;
  }
}
for (const m of ['pos', 'giro', 'eje', 'apunta', 'dos']) Vecino.prototype[m] = Piloto.prototype[m];
