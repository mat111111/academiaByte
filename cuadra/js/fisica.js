// FÍSICA: por qué cada vehículo se siente pesado. Todo en unidades reales (metros, segundos, kilos, newtons).
// Se integra en pasos de 4 milésimas de segundo: los resortes y las gomas son rígidos y con pasos largos "explotan".
import {col, groundY} from './world.js';

export const G = 9.81;
const lim = (x, a, b) => Math.min(b, Math.max(a, x)),
  mez = (a, b, k) => a + (b - a) * k,
  sua = (a, b, x) => {
    x = lim((x - a) / (b - a), 0, 1);
    return x * x * (3 - 2 * x);
  };
const haciaA = (v, o, r) => v + lim(o - v, -r, r); // acerca v a o, como mucho r por paso: así responden un pie y una mano

// Qué hay debajo de cada rueda: la calle está a nivel 0; lo que sube es cordón, vereda o pasto.
const suelo = (x, z) => {
  if (groundY(x, z) < 0.07) return 'calle';
  const lado = Math.abs(x);
  return z < 150 && lado > 5.9 && lado < 14 ? 'vereda' : 'pasto';
};
const AGARRE = {calle: 0.96, vereda: 0.88, pasto: 0.62}; // coeficiente de rozamiento: en el pasto patina
const agarre = (x, z) => AGARRE[suelo(x, z)];

// Rugosidad: ondas de pocos milímetros y juntas de hormigón cada 6 metros. La sienten las ruedas, no la chapa.
export function rugosidad(x, z) {
  const ondas =
    Math.sin(z * 1.9 + x * 0.7) * 0.0016 + Math.sin(z * 4.7 - x * 2.3) * 0.001 + Math.sin(z * 11.3 + x * 5.1) * 0.0006;
  const junta = z - Math.round(z / 6.2) * 6.2;
  const pozos = suelo(x, z) === 'pasto' ? Math.sin(z * 7.1 + x * 9.3) * 0.006 + Math.sin(z * 17 + x * 13) * 0.003 : 0;
  return ondas - 0.0045 * Math.exp(-(junta * junta) / 0.0032) + pozos;
}
const piso = (x, z) => groundY(x, z) + rugosidad(x, z);

// Fórmula de Pacejka (simplificada): la goma agarra más cuanto más la torcés... hasta un límite, y después resbala
const goma = (alfa, carga, mu) => -mu * carga * Math.sin(1.42 * Math.atan(10.5 * alfa));

// Choques: círculos contra árboles y postes (círculos) y contra muros y autos (cajas). Devuelve cuánto hay que correrse.
// el contacto más hondo de la última llamada: contra qué fue y en qué punto
export const toque = {o: null, x: 0, z: 0, q: 0};
export function chocar(x, z, r, yo) {
  let dx = 0,
    dz = 0;
  toque.o = null;
  toque.q = 0;
  const anota = (o, q, a, b) => {
    if (q > toque.q) Object.assign(toque, {o, q, x: a, z: b});
  };
  for (const k of col.c) {
    if (k === yo || (k.nena && r < 0.15)) continue; // la pelota del vecino nunca le pega a la nena
    const a = x - k.x,
      b = z - k.z,
      d = Math.hypot(a, b),
      q = r + k.r - d;
    if (q > 0 && d > 1e-4) {
      dx += (a / d) * q;
      dz += (b / d) * q;
      anota(k, q, k.x + (a / d) * k.r, k.z + (b / d) * k.r);
    }
  }
  for (const b of col.b) {
    if (b === yo) continue;
    const nx = lim(x, b.x0, b.x1),
      nz = lim(z, b.z0, b.z1),
      a = x - nx,
      e = z - nz,
      d = Math.hypot(a, e);
    if (d < r) {
      anota(b, r - d, nx, nz);
      if (d < 1e-4) {
        const L = [x - b.x0, b.x1 - x, z - b.z0, b.z1 - z],
          i = L.indexOf(Math.min(...L));
        dx += i === 0 ? -L[0] - r : i === 1 ? L[1] + r : 0;
        dz += i === 2 ? -L[2] - r : i === 3 ? L[3] + r : 0;
      } else {
        dx += (a / d) * (r - d);
        dz += (e / d) * (r - d);
      }
    }
  }
  return [dx, dz];
}

// ---------------------------------------------------------------- SUV: 2.250 kilos ----------------------------------------------------------------
export class FisAuto {
  constructor(d, o = {}) {
    this.d = d;
    Object.assign(this, {m: 2250, Iz: 4300, a: 1.42, b: 1.56, h: 0.68, Rw: d.r});
    // lo que distingue a un vehículo de otro (ver las fichas en car.js)
    Object.assign(
      this,
      {tq: 1, ks: 1, P: 250e3, tf: 0.42, ag: 1, averia: 0, M: 1950, k: 38e3, c: 4.4e3, tope: [1.48, 0.98]},
      o,
    );
    this.poner(0, 0, Math.PI);
  }
  poner(x, z, yaw) {
    Object.assign(this, {
      x,
      z,
      yaw,
      u: 0,
      v: 0,
      r: 0,
      st: 0,
      gas: 0,
      fre: 0,
      ax: 0,
      ay: 0,
      marcha: 1,
      rpm: 750,
      corte: 0,
      giroR: 0,
      golpe: 0,
      Z: 0,
      Zv: 0,
      pi: 0,
      piv: 0,
      ro: 0,
      rov: 0,
      rev: false,
      suelto: false,
      wx: 0,
      wz: 0,
      wr: 0,
      ev: null,
    });
    this.hr = [0, 0, 0, 0];
    this.hv = [0, 0, 0, 0];
    this.hr = this.ruedas().map(p => piso(p[0], p[1]));
    this.Z = this.hr.reduce((a, b) => a + b) / 4;
  }
  ruedas() {
    const s = Math.sin(this.yaw),
      c = Math.cos(this.yaw),
      {front: f, rear: r, track: t} = this.d;
    return [
      [t, f],
      [-t, f],
      [t, r],
      [-t, r],
    ].map(([x, z]) => [this.x + c * x + s * z, this.z - s * x + c * z]);
  }
  par(n) {
    return n < 1400 ? mez(300, 480, sua(700, 1400, n)) : n < 4800 ? 480 : mez(480, 340, sua(4800, 6600, n));
  } // curva de par del motor, en Nm
  paso(dt, e) {
    // e: gas, brake, steer (-1..1), hand
    const {m, Iz, a, b, h, Rw, ks, tf} = this,
      L = a + b,
      V = Math.abs(this.u);
    // el pie tarda en llegar al fondo del pedal; el freno entra más rápido que el acelerador
    const atras = e.brake > 0 && this.u < 0.4,
      adel = !atras;
    if (this.u > 0.8) this.rev = false;
    else if (atras && this.u < 0.25) this.rev = true;
    if (e.gas > 0) this.rev = false;
    this.gas = haciaA(this.gas, this.rev ? e.brake * 0.45 : e.gas, dt * (this.rev || e.gas ? 1.9 : 5));
    this.fre = haciaA(this.fre, this.rev ? 0 : this.u < -0.4 && e.gas > 0 ? 1 : e.brake, dt * 3.6);
    // dirección: cuanto más rápido vas, menos gira y más despacio (nadie pega un volantazo a 60)
    // y nunca más de lo que las gomas pueden doblar a esa velocidad: pasado ese ángulo el auto no gira más, solo se cruza
    const tope = Math.min(mez(0.6, 0.085, sua(2, 19, V)), Math.atan((L * 4.8 * this.ag) / Math.max(V * V, 1)));
    // rueda libre: con el volante suelto y casi derecho, la dirección se acomoda sola al eje de la calle
    const cu = this.yaw - (Math.round(this.yaw / (Math.PI / 2)) * Math.PI) / 2,
      sola =
        !e.steer && !e.hand && this.u > 4 && Math.abs(cu) < 0.13 ? lim(-cu * 0.45 - this.r * 0.12, -0.02, 0.02) : 0;
    this.st = haciaA(
      this.st,
      e.steer * tope + sola + (V > 2 ? 0.004 * this.averia * (this.chueco || 1) : 0), // con la dirección golpeada tira apenas para un lado
      // un toquecito corrige apenas; para doblar fuerte hay que sostener
      dt * (e.steer ? Math.min(mez(1.15, 0.42, sua(3, 17, V)), tope * 1.8) : mez(1.4, 0.95, sua(3, 17, V))),
    );
    // caja automática de ocho marchas
    const R = [0, 5.0, 3.2, 2.14, 1.72, 1.31, 1.0, 0.82, 0.64],
      fin = 3.15,
      rel = this.rev ? 3.8 : R[this.marcha],
      nr = (((V / Rw) * 60) / 6.2832) * rel * fin;
    this.corte = Math.max(0, this.corte - dt);
    // largada: con el freno de mano puesto y el acelerador a fondo, el motor corta en el limitador
    this.larga = !!e.hand && e.gas > 0.5 && V < 1.2;
    const obj = this.larga
      ? 4700 * ks * (this.rpm > 4600 * ks ? 0.9 : 1.04)
      : Math.max(nr, 750 + this.gas * 1500 * (1 - sua(0, 5.5, V)));
    this.rpm += (obj - this.rpm) * Math.min(1, dt * (this.corte > 0 ? 9 : 16));
    if (!this.rev && this.corte <= 0) {
      if (nr > mez(2100, 6200, this.gas) * ks && this.marcha < 8) {
        this.marcha++;
        this.corte = 0.2;
      } else if (this.marcha > 1 && nr < mez(1050, 2700, this.gas) * 0.86 * ks) {
        this.marcha--;
        this.corte = 0.16;
      }
    }
    let Fm = ((this.par(this.rpm / ks) * this.tq * this.gas * rel * fin * 0.9) / Rw) * (this.corte > 0 ? 0.3 : 1);
    Fm = Math.min(Fm, (this.P * this.gas) / Math.max(V, 4));
    if (this.rev) Fm = this.u < -5.2 ? 0 : -Fm;
    Fm *= this.larga ? 0 : 1 - 0.55 * this.averia;
    const freMot = this.gas < 0.05 && V > 1 ? -Math.sign(this.u) * (180 + 0.045 * this.rpm * rel) : 0;
    // transferencia de carga: al frenar el peso va adelante (y ahí es donde agarra); al acelerar, atrás
    const mu = agarre(this.x, this.z) * this.ag,
      Nf = (m * G * b) / L - (m * this.ax * h) / L,
      Nr = (m * G * a) / L + (m * this.ax * h) / L;
    const dir = V > 0.05 ? Math.sign(this.u) : 0;
    let Bf = this.fre * m * G * 0.98 * 0.66,
      Br = this.fre * m * G * 0.98 * 0.34;
    if (e.hand) Br = Math.max(Br, mu * Nr * 0.92);
    Bf = Math.min(Bf, mu * Nf * 0.95);
    Br = Math.min(Br, mu * Nr * 0.95); // el ABS evita que se claven
    // control de tracción: el motor nunca le pide a la goma más de una parte de su agarre; el resto queda para ir derecho.
    // El freno de mano lo apaga, y tarda un segundo en volver: así los trompos siguen saliendo, pero cuando vos querés
    this.derrapa = e.hand && V > 2 ? 1 : Math.max(0, (this.derrapa || 0) - dt);
    const ct = 1 - this.derrapa,
      tm = mez(1, 0.95 - 0.35 * Math.min(1, Math.abs(this.st) / 0.12 + Math.abs(this.v) / 1.5), ct);
    if (Fm > 0) Fm = Math.min(Fm, tf < 1 ? (tm * mu * Nr) / (1 - tf) : 1e9, tf > 0 ? (tm * mu * Nf) / tf : 1e9);
    const Fxf = lim(Fm * tf + freMot * 0.4, -mu * Nf, mu * Nf) - dir * Bf,
      Fxr = lim(Fm * (1 - tf) + freMot * 0.6, -mu * Nr, mu * Nr) - dir * Br,
      arr = 0.5 * 1.2 * 0.35 * 2.75 * this.u * V + (V > 0.05 ? dir * 0.012 * m * G : 0);
    // ángulos de deriva y fuerza lateral; lo que la goma gasta en frenar no lo tiene para doblar (círculo de fricción)
    const uu = Math.max(V, 1.2),
      af = Math.atan2(this.v + a * this.r, uu) - this.st * (dir || 1),
      ar = Math.atan2(this.v - b * this.r, uu),
      res = (F, N) => Math.sqrt(Math.max(0.05, 1 - (F / (mu * N)) ** 2));
    const Yf = goma(af, Nf, mu) * res(Fxf, Nf),
      Yr = goma(ar, Nr, mu) * res(Fxr, Nr) * (e.hand ? 0.55 : 1),
      cs = Math.cos(this.st),
      sn = Math.sin(this.st);
    const ax = (Fxf * cs + Fxr - Yf * sn - arr) / m,
      ay = (Yf * cs + Yr + Fxf * sn) / m;
    let u = this.u + (ax + this.v * this.r) * dt;
    if ((this.fre > 0 || e.hand || this.gas < 0.02) && V < 0.9 && u * this.u <= 0) u = 0;
    if (this.fre > 0.2 && Math.abs(u) < 0.06) u = 0;
    // control de estabilidad: compara cuánto debería girar según el volante con cuánto gira de verdad, y corrige la diferencia
    // frenando una rueda de un solo lado (por eso es un momento de giro, con un máximo que depende del agarre)
    const rd = lim(
        (this.u * Math.tan(this.st)) / (L * (1 + 0.0025 * V * V)),
        (-0.8 * mu * G) / Math.max(V, 2),
        (0.8 * mu * G) / Math.max(V, 2),
      ),
      Me = ct * lim(Iz * (9 * (rd - this.r) + (14 * this.v) / uu), -0.75 * mu * m * G, 0.75 * mu * m * G);
    const r = this.r + ((a * (Yf * cs + Fxf * sn) - b * Yr + (dir > 0 ? Me : 0)) / Iz) * dt,
      v = this.v + (ay - this.u * this.r) * dt;
    // a paso de hombre el modelo de deriva divide por casi cero: ahí mandan solo la geometría y el volante
    const k = sua(1.6, 4.2, V),
      rk = (u * Math.tan(this.st)) / L;
    this.u = u;
    this.r = mez(rk, r, k);
    this.v = mez(rk * b, v, k);
    const s = Math.sin(this.yaw),
      c = Math.cos(this.yaw);
    this.x += (s * this.u + c * this.v) * dt;
    this.z += (c * this.u - s * this.v) * dt;
    this.yaw += this.r * dt;
    this.ax += (ax - this.ax) * Math.min(1, dt * 14);
    this.ay += ((k > 0 ? ay : this.u * this.r) - this.ay) * Math.min(1, dt * 14);
    this.giroR += (this.u / Rw) * dt;
    this.choque(dt);
    this.suspension(dt);
  }
  // cuatro resortes con amortiguador: cabecea, rola y copia los baches
  suspension(dt) {
    const {M, k, c} = this,
      W = this.ruedas(),
      {front: f, rear: r, track: t} = this.d,
      P = [
        [t, f],
        [-t, f],
        [t, r],
        [-t, r],
      ];
    let F = 0,
      Mp = 0,
      Mr = 0;
    for (let i = 0; i < 4; i++) {
      const h = piso(W[i][0], W[i][1]),
        n = this.hr[i] + (h - this.hr[i]) * Math.min(1, dt * 70);
      this.hv[i] = lim((n - this.hr[i]) / dt, -3, 3);
      this.hr[i] = n;
      const y = this.Z - P[i][1] * this.pi + P[i][0] * this.ro,
        yv = this.Zv - P[i][1] * this.piv + P[i][0] * this.rov,
        q = lim(k * (n - y) + c * (this.hv[i] - yv), -26e3, 40e3);
      F += q;
      Mp += -P[i][1] * q;
      Mr += P[i][0] * q;
    }
    this.Zv += (F / M) * dt;
    this.piv += ((Mp - M * this.ax * this.h * 0.72) / (M * 1.846)) * dt;
    this.rov += ((Mr + M * this.ay * 0.46 - 46e3 * this.ro) / (M * 0.46)) * dt;
    this.Z += this.Zv * dt;
    this.pi += this.piv * dt;
    this.ro += this.rov * dt;
  }
  // empujado por otro: se desliza con las ruedas frenadas hasta que el rozamiento lo para
  empujar(vx, vz, px, pz) {
    const rx = px - this.x,
      rz = pz - this.z,
      s = Math.sin(this.yaw),
      c = Math.cos(this.yaw);
    if (!this.suelto) {
      this.wx = s * this.u + c * this.v;
      this.wz = c * this.u - s * this.v;
      this.wr = this.r;
    }
    this.suelto = true;
    this.wx += vx;
    this.wz += vz;
    this.wr += lim(((rz * vx - rx * vz) * this.m) / (this.Iz * 1.7), -3.2, 3.2);
  }
  arrastre(dt) {
    const n = Math.max(1, Math.ceil(dt / 0.008)),
      d = dt / n;
    for (let i = 0; i < n; i++) {
      const v = Math.hypot(this.wx, this.wz),
        a = G * 0.62 * agarre(this.x, this.z),
        k = Math.max(0, v - a * d) / (v || 1);
      this.ax = this.ay = 0;
      this.wx *= k;
      this.wz *= k;
      this.wr = haciaA(this.wr, 0, d * 3.4);
      this.x += this.wx * d;
      this.z += this.wz * d;
      this.yaw += this.wr * d;
      const s = Math.sin(this.yaw),
        c = Math.cos(this.yaw),
        [lg, rad] = this.tope;
      for (const o of [lg, 0, -lg]) {
        const [dx, dz] = chocar(this.x + s * o, this.z + c * o, rad, this.yo);
        if (!dx && !dz) continue;
        const l = Math.hypot(dx, dz),
          vn = (this.wx * dx + this.wz * dz) / l;
        this.x += dx;
        this.z += dz;
        if (vn < 0) {
          this.wx -= (dx / l) * vn * 1.15;
          this.wz -= (dz / l) * vn * 1.15;
          if (vn < -1.4 && !(this.ev?.v > -vn))
            this.ev = {v: -vn, x: toque.x, z: toque.z, nx: dx / l, nz: dz / l, o: toque.o};
        }
      }
      this.suspension(d);
      if (v < 0.03 && Math.abs(this.wr) < 0.03 && Math.abs(this.Zv) < 0.01) {
        this.suelto = false;
        this.wx = this.wz = this.wr = this.u = this.v = this.r = 0;
        this.frenado = true;
        break;
      }
    }
  }
  choque(dt) {
    this.golpe *= Math.exp(-dt * 9);
    const s = Math.sin(this.yaw),
      c = Math.cos(this.yaw);
    const [lg, rad] = this.tope,
      m = this.m;
    for (const o of [lg, 0, -lg]) {
      const [dx, dz] = chocar(this.x + s * o, this.z + c * o, rad, this.yo);
      if (!dx && !dz) continue;
      const n = Math.hypot(dx, dz),
        ob = toque.o,
        tx = toque.x,
        tz = toque.z,
        due = ob?.due;
      const nf = (s * dx + c * dz) / n,
        nl = (c * dx - s * dz) / n,
        vn = nf * this.u + nl * this.v;
      // un árbol aguanta hasta cierto golpe; pasado ese punto se quiebra y el auto sigue, más despacio
      if (ob?.arbol && !ob.arbol.roto && -vn > (ob.fuerza ??= 4.2 + 24 * Math.max(0, ob.r - 0.05))) {
        const q = 1 - 0.42 * Math.min(1, ob.fuerza / -vn);
        this.ev = {v: -vn * 0.62, x: tx, z: tz, nx: dx / n, nz: dz / n, o: ob, quiebra: 1};
        this.u *= q;
        this.v *= q;
        this.golpe = Math.max(this.golpe, 0.7);
        this.rompe?.(ob, -dx / n, -dz / n, -vn);
        continue;
      }
      this.x += dx;
      this.z += dz;
      if (vn < 0) {
        // entre dos vehículos manda el peso: el más liviano sale más despedido
        const mB = due?.f?.m,
          re = mB && vn < -0.8 ? mB / (m + mB) : 1,
          J = -vn * (vn < -2 ? 1.12 : 1) * re;
        if (re < 1) due.f.empujar((-dx / n) * J * (m / mB), (-dz / n) * J * (m / mB), tx, tz);
        if (vn < -1.4 && !(this.ev?.v > -vn)) this.ev = {v: -vn, x: tx, z: tz, nx: dx / n, nz: dz / n, o: ob};
        this.u += nf * J;
        this.v += nl * J;
        this.r += (o * nl * J) / 2.4;
        this.r *= 0.8;
        if (-vn > 0.7) {
          this.golpe = Math.max(this.golpe, Math.min(1, -vn / 8));
          this.piv += nf * J * 0.12;
          this.rov -= nl * J * 0.1;
        }
      }
      this.yaw += o ? Math.sign(o) * nl * n * 0.22 : 0;
    }
  }
}

// ---------------------------------------------------------------- MOTO: 206 kilos más el piloto ----------------------------------------------------------------
export class FisMoto {
  constructor(d) {
    this.d = d;
    Object.assign(this, {m: 282, L: d.fz - d.rz, h: 0.62, b: 0.7, Rw: d.rr});
    this.poner(0, 0, 0);
  }
  poner(x, z, yaw) {
    Object.assign(this, {
      x,
      z,
      yaw,
      u: 0,
      r: 0,
      in: 0,
      inv: 0,
      man: 0,
      s: 0,
      gas: 0,
      fre: 0,
      ax: 0,
      ay: 0,
      marcha: 1,
      rpm: 1250,
      corte: 0,
      giroR: 0,
      golpe: 0,
      xf: 0,
      xfv: 0,
      xr: 0,
      xrv: 0,
      hf: 0,
      hr: 0,
      parada: 1,
      pata: 1,
      ev: null,
    });
    const [a, b] = this.ejes();
    this.hf = piso(...a);
    this.hr = piso(...b);
  }
  ejes() {
    const s = Math.sin(this.yaw),
      c = Math.cos(this.yaw);
    return [
      [this.x + s * this.d.fz, this.z + c * this.d.fz],
      [this.x + s * this.d.rz, this.z + c * this.d.rz],
    ];
  }
  par(n) {
    return 30 + 34 * sua(2200, 9200, n) - 20 * sua(10800, 13200, n);
  } // un cuatro cilindros de 600 despierta arriba de las 8.000 vueltas
  paso(dt, e) {
    const {m, L, h, b, Rw} = this,
      V = Math.max(0, this.u);
    this.gas = haciaA(this.gas, e.gas, dt * (e.gas ? 1.7 : 7));
    this.fre = haciaA(this.fre, e.brake, dt * 3.2);
    this.s = haciaA(this.s, e.steer, dt * (e.steer ? 2.6 : 3.6) * mez(1.3, 0.85, sua(4, 18, V)));
    // motor y caja secuencial de seis marchas; en la arrancada el embrague patina y sostiene las vueltas
    const R = [0, 2.846, 1.947, 1.556, 1.333, 1.19, 1.083],
      tot = 1.955 * 2.875,
      rel = R[this.marcha] * tot,
      nr = (((V / Rw) * 60) / 6.2832) * rel;
    this.corte = Math.max(0, this.corte - dt);
    const emb = this.marcha === 1 ? sua(3.2, 0.0, V) : 0,
      obj = Math.max(nr, mez(1250, 5200, this.gas) * emb + 1250 * (1 - emb));
    this.rpm += (obj - this.rpm) * Math.min(1, dt * (obj > this.rpm ? 18 : 11));
    if (this.corte <= 0) {
      if (nr > mez(5200, 12300, this.gas) && this.marcha < 6) {
        this.marcha++;
        this.corte = 0.09;
      } else if (this.marcha > 1 && nr < mez(2300, 6200, this.gas) * 0.8) {
        this.marcha--;
        this.corte = 0.11;
      }
    }
    const mu = agarre(this.x, this.z) * 1.06;
    let F = ((this.par(this.rpm) * this.gas * rel * 0.93) / Rw) * (this.corte > 0 ? 0 : 1);
    // límites reales de una moto: si acelerás de más levanta la rueda de adelante, si frenás de más levanta la de atrás
    F = Math.min(F, ((m * G * b) / h) * 0.9, mu * m * G * 0.92);
    const Fb = Math.min(this.fre * m * G * 1.0, mu * m * G * 0.95, ((m * G * (L - b)) / h) * 0.92);
    // atrás no hay marcha: con el freno apoyado y la moto quieta, se la empuja con los pies a 0,9 m/s
    const pie = e.brake > 0 && this.u < 0.05;
    if (pie) this.atras = haciaA(this.atras || 0, -0.9, dt * 1.2);
    else this.atras = haciaA(this.atras || 0, 0, dt * 2.5);
    const ax =
      (F -
        (V > 0.05 ? Fb : 0) -
        0.5 * 1.2 * 0.58 * V * V -
        (V > 0.05 ? 0.018 * m * G + (this.gas < 0.05 ? 26 + 0.018 * this.rpm * R[this.marcha] : 0) : 0)) /
      m;
    let u = this.u + ax * dt;
    if (u < 0 || (this.gas < 0.02 && u < 0.12)) u = 0;
    this.u = u;
    const uv = u + this.atras;
    // Doblar en moto es inclinarse: el ángulo decide el giro. Contramanillar: el manubrio apunta un instante para el otro lado
    const top = mez(0.1, 0.76, sua(2.5, 12.5, V)) * Math.min(1, mu),
      des = this.s * top,
      w = 5.2;
    this.inv += (w * w * (des - this.in) - 2 * 0.92 * w * this.inv) * dt;
    this.in += this.inv * dt;
    const k = sua(2.0, 6.0, V),
      rk = (uv * Math.tan(this.s * 0.54)) / L,
      ri = (G * Math.tan(this.in)) / Math.max(V, 3);
    this.r = mez(rk, ri, k);
    const man = mez(this.s * 0.54, Math.atan((L * this.r) / Math.max(V, 1)), k) - 0.055 * this.inv * k;
    this.man += (man - this.man) * Math.min(1, dt * 20);
    this.yaw += this.r * dt;
    const s = Math.sin(this.yaw),
      c = Math.cos(this.yaw);
    this.x += s * uv * dt;
    this.z += c * uv * dt;
    this.ax += (ax - this.ax) * Math.min(1, dt * 18);
    this.ay = this.r * V;
    this.giroR += (uv / Rw) * dt;
    this.parada = haciaA(this.parada, V < 0.35 ? 1 : 0, dt * 2.2);
    // horquilla y monoamortiguador por separado: la trompa se clava al frenar, la cola se sienta al acelerar, y en la curva bajan las dos
    const [A, B] = this.ejes(),
      pf = piso(...A),
      pr = piso(...B),
      dN = (m * this.ax * h) / L,
      cur = 1 / Math.max(0.6, Math.cos(this.in)) - 1;
    const vf = (pf - this.hf) / dt,
      vr = (pr - this.hr) / dt;
    this.hf = pf;
    this.hr = pr;
    const sus = (x, v, k_, c_, Fz, M) => {
      v += ((-k_ * x - c_ * v - Fz) / M) * dt;
      return [lim(x + v * dt, -0.085, 0.045), v];
    };
    [this.xf, this.xfv] = sus(this.xf - lim(vf, -3, 3) * dt * 0.8, this.xfv, 15e3, 1150, -dN + m * G * 0.48 * cur, 120);
    [this.xr, this.xrv] = sus(this.xr - lim(vr, -3, 3) * dt * 0.8, this.xrv, 21e3, 1500, dN + m * G * 0.52 * cur, 150);
    this.golpe *= Math.exp(-dt * 9);
    for (const o of [0.62, -0.55]) {
      const [dx, dz] = chocar(this.x + s * o, this.z + c * o, 0.4, this.yo);
      if (!dx && !dz) continue;
      const n = Math.hypot(dx, dz),
        nf = (s * dx + c * dz) / n,
        nl = (c * dx - s * dz) / n;
      this.x += dx;
      this.z += dz;
      const vn = nf * this.u;
      if (vn < 0) {
        if (-vn > 0.7) this.golpe = Math.max(this.golpe, Math.min(1, -vn / 7));
        if (-vn > 1.4 && !(this.ev?.v > -vn))
          this.ev = {v: -vn, x: toque.x, z: toque.z, nx: dx / n, nz: dz / n, o: toque.o, yaw: this.yaw};
        this.u = Math.max(0, this.u + nf * -vn);
      }
      this.yaw += Math.sign(o) * nl * n * 0.5;
    }
  }
}
// Avanza el tiempo real en pasos fijos y chicos
export const simular = (f, dt, e) => {
  const n = Math.max(1, Math.ceil(dt / 0.004)),
    d = dt / n;
  for (let i = 0; i < n; i++) f.paso(d, e);
};
