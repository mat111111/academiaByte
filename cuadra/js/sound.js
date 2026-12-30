// SONIDO sintetizado, sin grabaciones: se simula lo que pasa en un motor de verdad.
// 1) Cada cilindro larga un golpe de gas por su propio caño, con largos distintos (de ahí sale el "carácter").
// 2) Los golpes entran a un caño de escape: una línea de retardo donde la onda rebota y vuelve invertida, como en un tubo real.
// 3) El silenciador y la carrocería son resonancias fijas: por eso el tono sube con las vueltas pero el timbre no se vuelve "ardilla".
// Se calculan cinco grabaciones a distintas vueltas y se va mezclando entre las dos más cercanas.
const MOT = {
  // cil: cilindros, orden: en qué momento del ciclo dispara cada uno (0 a 1), cano: largo del escape en metros, res: resonancias [Hz, ancho, fuerza]
  l6: {
    orden: [0, 1 / 6, 2 / 6, 3 / 6, 4 / 6, 5 / 6],
    cano: 2.6,
    reb: 0.52,
    res: [
      [95, 1.6, 1],
      [190, 2, 0.7],
      [420, 2.4, 0.35],
    ],
    aire: 0.1,
    dur: 0.05,
    irr: 0.07,
    vol: 1,
    max: 6600,
  },
  l6t: {
    orden: [0, 1 / 6, 2 / 6, 3 / 6, 4 / 6, 5 / 6],
    cano: 2.1,
    reb: 0.62,
    res: [
      [118, 1.8, 1],
      [265, 2.2, 0.85],
      [610, 2.6, 0.55],
      [1250, 3, 0.22],
    ],
    aire: 0.14,
    dur: 0.038,
    irr: 0.06,
    vol: 1.05,
    turbo: 0.5,
    max: 7300,
  },
  diesel: {
    orden: [0, 0.2, 0.4, 0.6, 0.8],
    cano: 3.1,
    reb: 0.4,
    res: [
      [72, 1.4, 1],
      [150, 1.8, 0.75],
      [330, 2, 0.3],
    ],
    aire: 0.12,
    dur: 0.07,
    irr: 0.12,
    golpe: 0.5,
    vol: 1.05,
    turbo: 0.35,
    max: 4500,
  },
  l4: {
    orden: [0, 0.25, 0.5, 0.75],
    cano: 2.9,
    reb: 0.42,
    res: [
      [108, 1.8, 1],
      [230, 2, 0.5],
      [520, 2.4, 0.18],
    ],
    aire: 0.1,
    dur: 0.05,
    irr: 0.09,
    vol: 0.78,
    max: 6700,
  },
  l4t: {
    orden: [0, 0.245, 0.5, 0.755],
    cano: 1.55,
    reb: 0.7,
    res: [
      [135, 1.8, 1],
      [310, 2.2, 1],
      [760, 2.8, 0.75],
      [1650, 3, 0.35],
    ],
    aire: 0.2,
    dur: 0.036,
    irr: 0.13,
    vol: 1.15,
    turbo: 1,
    max: 8700,
  },
  moto: {
    orden: [0, 0.25, 0.5, 0.75],
    cano: 1.1,
    reb: 0.62,
    res: [
      [240, 1.8, 0.9],
      [620, 2.2, 1],
      [1400, 2.6, 0.6],
      [2900, 3, 0.25],
    ],
    aire: 0.18,
    dur: 0.03,
    irr: 0.07,
    vol: 0.85,
    max: 13500,
  },
};
function grabar(sr, M, rpm) {
  const T = 120 / rpm,
    N = Math.max(4, Math.round(0.62 / T)),
    n = Math.round(T * N * sr),
    d = new Float32Array(n),
    ex = new Float32Array(n),
    env = new Float32Array(n);
  let q = 12345 + rpm;
  const R = () => (q = (q * 16807) % 2147483647) / 2147483647,
    fuerza = M.orden.map(() => 1 - M.irr + 2 * M.irr * R()),
    largo = M.orden.map(() => R() * 0.0011),
    caida = Math.max(0.0011, T * M.dur);
  for (let c = 0; c < N; c++)
    M.orden.forEach((o, k) => {
      const i0 = Math.round(((c + o) * T + largo[k]) * sr),
        A = fuerza[k] * (1 - M.irr * 0.5 + M.irr * R()),
        L = Math.min(n, Math.round(caida * 7 * sr));
      for (let i = 0; i < L; i++) {
        const t = i / sr,
          e = (1 - Math.exp(-t / 0.00022)) * Math.exp(-t / caida),
          p = (i0 + i) % n;
        ex[p] += A * e;
        env[p] += A * Math.exp(-t / (caida * 2.2));
        if (M.golpe && t < 0.006)
          ex[p] += M.golpe * A * Math.exp(-t / 0.0009) * Math.sin(t * 6.2832 * 2100) * (0.7 + 0.6 * R());
      }
    });
  // caño de escape: el eco vuelve con el signo cambiado y más opaco
  const D = Math.max(8, Math.round((sr * 2 * M.cano) / 420)),
    linea = new Float32Array(D),
    H = M.res.map(([f, Q, g]) => {
      const w = (6.2832 * f) / sr,
        a = Math.sin(w) / (2 * Q),
        a0 = 1 + a;
      return {b: a / a0, c1: (-2 * Math.cos(w)) / a0, c2: (1 - a) / a0, g: g * 2.4, x1: 0, x2: 0, y1: 0, y2: 0};
    });
  let lp = 0,
    dc = 0,
    p = 0;
  for (let v = 0; v < 2; v++)
    for (let i = 0; i < n; i++) {
      const x = ex[i] + env[i] * M.aire * (R() * 2 - 1);
      lp += (linea[p] - lp) * 0.42;
      const y = x - M.reb * lp;
      linea[p] = y;
      p = (p + 1) % D;
      let s = y * 0.32;
      for (const h of H) {
        const o = h.b * (y - h.x2) - h.c1 * h.y1 - h.c2 * h.y2;
        h.x2 = h.x1;
        h.x1 = y;
        h.y2 = h.y1;
        h.y1 = o;
        s += o * h.g;
      }
      dc += (s - dc) * 0.004;
      d[i] = s - dc;
    }
  let m = 0;
  for (let i = 0; i < n; i++) m += d[i] * d[i];
  m = Math.sqrt(m / n) || 1;
  for (let i = 0; i < n; i++) d[i] = Math.tanh((d[i] / m) * 0.55) * 0.62;
  return d;
}
export class Sound {
  constructor() {
    this.on = false;
    this.dentro = 0;
  }
  start() {
    if (this.c) {
      this.c.resume();
      this.on = true;
      return;
    }
    try {
      const c = (this.c = new (window.AudioContext || window.webkitAudioContext)());
      this.on = true;
      const m = (this.m = c.createGain());
      m.gain.value = 0.6;
      const cp = c.createDynamicsCompressor();
      cp.threshold.value = -16;
      m.connect(cp).connect(c.destination);
      // todo lo de afuera pasa por un filtro: adentro del auto o de la casa llega apagado
      const af = (this.af = c.createBiquadFilter());
      af.type = 'lowpass';
      af.frequency.value = 18000;
      this.ag = c.createGain();
      af.connect(this.ag).connect(m);
      const nb = (this.nb = c.createBuffer(1, c.sampleRate * 2, c.sampleRate)),
        d = nb.getChannelData(0);
      for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
      const noise = () => {
        const s = c.createBufferSource();
        s.buffer = nb;
        s.loop = true;
        s.start(0, Math.random());
        return s;
      };
      this.juegos = {};
      this.mot = {auto: this.motor('l6'), moto: this.motor('moto')};
      // turbo: silbido que sube con la carga. Y la distorsión para los estampidos del escape
      const tu = (this.tu = c.createOscillator()),
        tg = (this.tg = c.createGain());
      tu.type = 'triangle';
      tu.frequency.value = 3000;
      tg.gain.value = 0;
      tu.connect(tg).connect(m);
      tu.start();
      const ws = (this.ws = c.createWaveShaper()),
        cu = new Float32Array(257);
      for (let i = 0; i < 257; i++) cu[i] = Math.tanh((i / 128 - 1) * 3.2);
      ws.curve = cu;
      ws.connect(m);
      const f = (type, fr, q, dest = af) => {
        const s = noise(),
          b = c.createBiquadFilter(),
          g = c.createGain();
        b.type = type;
        b.frequency.value = fr;
        b.Q.value = q;
        g.gain.value = 0;
        s.connect(b).connect(g).connect(dest);
        return {b, g};
      };
      this.road = f('bandpass', 420, 0.5, m);
      this.wind = f('lowpass', 260, 0.3);
      this.wind.g.gain.value = 0.05;
      this.lejos = f('lowpass', 110, 0.4);
      this.lejos.g.gain.value = 0.09;
      this.goma = f('bandpass', 980, 7, m);
      this.fue = f('lowpass', 620, 0.6);
      this.hinchada = f('bandpass', 780, 0.7, m);
      const z = c.createOscillator(),
        zg = (this.zumb = c.createGain());
      z.type = 'sawtooth';
      z.frequency.value = 100;
      const zf = c.createBiquadFilter();
      zf.type = 'lowpass';
      zf.frequency.value = 240;
      zg.gain.value = 0;
      z.connect(zf).connect(zg).connect(m);
      z.start();
      this.bird();
    } catch (e) {
      this.on = false;
    }
  }
  // un juego de grabaciones por tipo de motor; se arman la primera vez que se usa
  motor(tipo) {
    if (this.juegos[tipo]) return this.juegos[tipo];
    const c = this.c,
      M = MOT[tipo],
      sr = c.sampleRate,
      g = c.createGain(),
      lp = c.createBiquadFilter();
    lp.type = 'lowpass';
    lp.frequency.value = 900;
    lp.Q.value = 0.7;
    g.gain.value = 0;
    lp.connect(g).connect(this.m);
    const min = M.max * 0.115,
      capas = [0, 1, 2, 3, 4].map(i => {
        const rpm = Math.round(min * Math.pow(M.max / min, i / 4)),
          d = grabar(sr, M, rpm),
          b = c.createBuffer(1, d.length, sr);
        b.copyToChannel(d, 0);
        const s = c.createBufferSource(),
          v = c.createGain();
        s.buffer = b;
        s.loop = true;
        v.gain.value = 0;
        s.connect(v).connect(lp);
        s.start();
        return {rpm, s, v};
      });
    return (this.juegos[tipo] = {tipo, M, g, lp, capas});
  }
  usar(tipo, arranca) {
    if (!this.c) return;
    const n = this.motor(tipo);
    if (this.mot.auto !== n) this.mot.auto.g.gain.setTargetAtTime(0, this.c.currentTime, 0.05);
    this.mot.auto = n;
    if (arranca) this.arranque();
  }
  // burro de arranque: el motor eléctrico pelea contra cada compresión, y después prende
  arranque() {
    if (!this.on) return;
    const c = this.c,
      t = c.currentTime,
      o = c.createOscillator(),
      g = c.createGain(),
      f = c.createBiquadFilter();
    this.prende = t + 0.62;
    o.type = 'sawtooth';
    f.type = 'bandpass';
    f.frequency.value = 900;
    f.Q.value = 1.4;
    for (let i = 0; i < 7; i++) {
      o.frequency.setValueAtTime(150, t + i * 0.09);
      o.frequency.linearRampToValueAtTime(105, t + i * 0.09 + 0.055);
      g.gain.setValueAtTime(0.09, t + i * 0.09);
      g.gain.linearRampToValueAtTime(0.045, t + i * 0.09 + 0.06);
    }
    g.gain.setTargetAtTime(0, t + 0.62, 0.02);
    o.connect(f).connect(g).connect(this.m);
    o.start(t);
    o.stop(t + 0.75);
  }
  mute() {
    this.on = !this.on;
    if (this.c) this.m.gain.setTargetAtTime(this.on ? 0.6 : 0, this.c.currentTime, 0.05);
    return this.on;
  }
  bird() {
    const go = () => {
      if (this.on && !this.night) {
        const c = this.c,
          t = c.currentTime,
          p = c.createStereoPanner ? c.createStereoPanner() : c.createGain();
        if (p.pan) p.pan.value = Math.random() * 1.6 - 0.8;
        p.connect(this.af);
        const b = 2200 + Math.random() * 2200,
          n = (2 + Math.random() * 5) | 0;
        for (let i = 0; i < n; i++) {
          const o = c.createOscillator(),
            g = c.createGain(),
            s = t + i * (0.09 + Math.random() * 0.08);
          o.frequency.setValueAtTime(b * (1 + 0.25 * Math.random()), s);
          o.frequency.exponentialRampToValueAtTime(b * (0.75 + 0.6 * Math.random()), s + 0.07);
          g.gain.setValueAtTime(0, s);
          g.gain.linearRampToValueAtTime(0.022, s + 0.012);
          g.gain.exponentialRampToValueAtTime(0.0004, s + 0.085);
          o.connect(g).connect(p);
          o.start(s);
          o.stop(s + 0.1);
        }
      }
      setTimeout(go, 900 + Math.random() * 3600);
    };
    go();
  }
  // q: {auto:{rpm,gas,on}, moto:{rpm,gas,on}, v, tipo, cabina (0..1), techo ('casa'|'chino'|null), derrape}
  update(q) {
    if (!this.c || !this.on) return;
    const t = this.c.currentTime,
      V = Math.abs(q.v) * 3.6;
    for (const k of ['auto', 'moto']) {
      const e = this.mot[k],
        x = q[k],
        cb = k === 'auto' ? q.cabina : 0,
        rp = Math.max(400, x.rpm),
        L = e.capas,
        vivo = x.on && (k === 'moto' || t > (this.prende || 0));
      // entre qué dos grabaciones estamos, y cuánto de cada una (mezcla de potencia constante)
      let i = 0;
      while (i < 3 && rp > L[i + 1].rpm) i++;
      const u = Math.min(1, Math.max(0, Math.log(rp / L[i].rpm) / Math.log(L[i + 1].rpm / L[i].rpm)));
      L.forEach((l, j) => {
        l.s.playbackRate.setTargetAtTime(Math.min(3, Math.max(0.2, rp / l.rpm)), t, 0.02);
        l.v.gain.setTargetAtTime(
          j === i ? Math.cos((u * Math.PI) / 2) : j === i + 1 ? Math.sin((u * Math.PI) / 2) : 0,
          t,
          0.03,
        );
      });
      const z = rp / e.M.max,
        ab = x.abierto || 0;
      e.lp.frequency.setTargetAtTime(
        (420 + 2600 * z + x.gas * 5200 * (0.35 + z) + ab * 2600) * (1 - 0.6 * cb),
        t,
        0.045,
      );
      e.g.gain.setTargetAtTime(
        vivo ? (0.17 + 0.3 * x.gas + 0.2 * z) * (1 + 0.35 * ab) * (1 - 0.42 * cb) * x.vol * e.M.vol : 0,
        t,
        vivo ? 0.045 : 0.12,
      );
      if (k === 'auto') {
        const tb = e.M.turbo || 0;
        this.presion = (this.presion || 0) + ((vivo ? x.gas * Math.min(1, z * 1.7) : 0) - (this.presion || 0)) * 0.06;
        this.tu.frequency.setTargetAtTime(1800 + 6800 * this.presion, t, 0.05);
        this.tg.gain.setTargetAtTime(tb * this.presion * this.presion * 0.03 * x.vol * (1 - 0.5 * cb), t, 0.05);
        if (tb && this.gasAnt > 0.6 && x.gas < 0.45 && this.presion > 0.42 && t - (this.tv || 0) > 0.5)
          this.valvula(tb * x.vol);
        this.gasAnt = x.gas > 0.6 ? x.gas : x.gas < 0.45 ? 0 : this.gasAnt;
      }
    }
    this.road.g.gain.setTargetAtTime(q.tipo === 'pie' ? 0 : Math.min(0.17, V * 0.0026) * (1 + 0.3 * q.cabina), t, 0.1);
    this.road.b.frequency.setTargetAtTime(260 + V * 6, t, 0.1);
    const viento = q.tipo === 'moto' ? Math.min(0.55, V * V * 0.0001) : Math.min(0.1, V * 0.0009);
    this.wind.g.gain.setTargetAtTime(0.05 + viento, t, 0.12);
    this.wind.b.frequency.setTargetAtTime(260 + (q.tipo === 'moto' ? V * 9 : V * 2), t, 0.12);
    this.goma.g.gain.setTargetAtTime(q.derrape * 0.2, t, 0.04);
    const ad = Math.max(q.cabina, q.techo ? 1 : 0);
    this.af.frequency.setTargetAtTime(
      18000 * (1 - ad) + (q.techo === 'chino' ? 900 : q.techo ? 1500 : 1100) * ad,
      t,
      0.18,
    );
    this.ag.gain.setTargetAtTime(1 - 0.55 * ad, t, 0.18);
    this.zumb.gain.setTargetAtTime(q.techo === 'chino' ? 0.022 : 0, t, 0.3);
    // fuego: un soplido grave que tiembla, más los chasquidos sueltos de incendio.js
    this.fue.g.gain.setTargetAtTime((q.fuego || 0) * (0.5 + 0.5 * Math.random()), t, 0.06);
    this.fue.b.frequency.setTargetAtTime(420 + 500 * Math.random(), t, 0.1);
    this.hinchada.g.gain.setTargetAtTime(q.tele || 0, t, 0.25);
  }
  golpecito(fr, q, vol, dur, grave) {
    if (!this.c || !this.on) return;
    const c = this.c,
      t = c.currentTime,
      s = c.createBufferSource(),
      b = c.createBiquadFilter(),
      g = c.createGain();
    s.buffer = this.nb;
    b.type = 'bandpass';
    b.frequency.value = fr * (0.88 + 0.24 * Math.random());
    b.Q.value = q;
    g.gain.setValueAtTime(vol, t);
    g.gain.exponentialRampToValueAtTime(0.0005, t + dur);
    s.connect(b).connect(g).connect(this.m);
    s.start(t, Math.random() * 1.5, dur + 0.02);
    if (grave) {
      const o = c.createOscillator(),
        h = c.createGain();
      o.frequency.setValueAtTime(grave, t);
      o.frequency.exponentialRampToValueAtTime(grave * 0.5, t + 0.07);
      h.gain.setValueAtTime(vol * 0.9, t);
      h.gain.exponentialRampToValueAtTime(0.0005, t + 0.09);
      o.connect(h).connect(this.m);
      o.start(t);
      o.stop(t + 0.1);
    }
  }
  paso(piso, k = 1) {
    const P = {
      cemento: [1050, 0.9, 0.1, 0.075, 92],
      pasto: [2600, 0.5, 0.055, 0.13, 0],
      madera: [420, 1.6, 0.13, 0.09, 130],
      ceramica: [1700, 1.3, 0.09, 0.06, 110],
      asfalto: [760, 0.8, 0.095, 0.085, 84],
    }[piso] || [900, 1, 0.09, 0.08, 90];
    this.golpecito(P[0], P[1], P[2] * k, P[3], P[4]);
  }
  puerta(abre) {
    this.golpecito(abre ? 520 : 240, 2.2, abre ? 0.1 : 0.22, abre ? 0.1 : 0.14, abre ? 0 : 78);
  }
  horn(on, moto) {
    if (!this.c || !this.on) return;
    if (on && !this.h) {
      const c = this.c,
        g = c.createGain();
      g.gain.value = 0.14;
      const l = c.createBiquadFilter();
      l.type = 'lowpass';
      l.frequency.value = 2400;
      g.connect(l).connect(this.m);
      this.h = (moto ? [392] : [415, 523]).map(f => {
        const o = c.createOscillator();
        o.type = 'sawtooth';
        o.frequency.value = f;
        o.connect(g);
        o.start();
        return o;
      });
    } else if (!on && this.h) {
      this.h.forEach(o => o.stop());
      this.h = null;
    }
  }
  // válvula de alivio del turbo: "pshh-tu-tu-tu"
  valvula(k) {
    const c = this.c,
      t = (this.tv = c.currentTime),
      s = c.createBufferSource(),
      b = c.createBiquadFilter(),
      g = c.createGain();
    s.buffer = this.nb;
    b.type = 'bandpass';
    b.Q.value = 1.1;
    b.frequency.setValueAtTime(5200, t);
    b.frequency.exponentialRampToValueAtTime(1700, t + 0.42);
    g.gain.setValueAtTime(0.0001, t);
    for (let i = 0; i < 6; i++) {
      g.gain.linearRampToValueAtTime(0.13 * k * Math.exp(-i * 0.42), t + 0.012 + i * 0.062);
      g.gain.linearRampToValueAtTime(0.035 * k * Math.exp(-i * 0.42), t + 0.05 + i * 0.062);
    }
    g.gain.linearRampToValueAtTime(0.0001, t + 0.46);
    s.connect(b).connect(g).connect(this.m);
    s.start(t, Math.random());
    s.stop(t + 0.5);
  }
  // estampido: nafta sin quemar que explota en el caño caliente. Muy corto, seco y saturado
  petardo(k = 1, cb = 0) {
    if (!this.c || !this.on) return;
    const c = this.c,
      t = c.currentTime,
      s = c.createBufferSource(),
      f = c.createBiquadFilter(),
      g = c.createGain(),
      o = c.createOscillator(),
      h = c.createGain(),
      a = 0.8 + 0.4 * Math.random(),
      dur = 0.028 + 0.03 * Math.random();
    s.buffer = this.nb;
    f.type = 'lowpass';
    f.frequency.setValueAtTime((cb ? 1300 : 5200) * a, t);
    f.frequency.exponentialRampToValueAtTime(260, t + dur * 1.8);
    g.gain.setValueAtTime(0.75 * k, t);
    g.gain.exponentialRampToValueAtTime(0.001, t + dur * 2.2);
    s.connect(f).connect(g).connect(this.ws);
    s.start(t, Math.random() * 1.8);
    s.stop(t + 0.16);
    o.frequency.setValueAtTime(185 * a, t);
    o.frequency.exponentialRampToValueAtTime(62, t + 0.05);
    h.gain.setValueAtTime(0.5 * k, t);
    h.gain.exponentialRampToValueAtTime(0.001, t + 0.075);
    o.connect(h).connect(this.ws);
    o.start(t);
    o.stop(t + 0.09);
  }
  // choque: golpe grave + chapa que se arruga (muchos crujidos seguidos) + piezas que suenan como campanas feas + vidrio
  choque(k) {
    if (!this.c || !this.on) return;
    this.thud(Math.min(1, k * 1.2));
    const c = this.c,
      t = c.currentTime,
      ruido = (t0, fr, Q, v, d) => {
        const s = c.createBufferSource(),
          b = c.createBiquadFilter(),
          g = c.createGain();
        s.buffer = this.nb;
        b.type = 'bandpass';
        b.frequency.value = fr;
        b.Q.value = Q;
        g.gain.setValueAtTime(v, t0);
        g.gain.exponentialRampToValueAtTime(0.0006, t0 + d);
        s.connect(b).connect(g).connect(this.ws);
        s.start(t0, Math.random() * 1.7, d + 0.02);
      },
      tono = (t0, fr, v, d) => {
        const o = c.createOscillator(),
          g = c.createGain();
        o.type = 'triangle';
        o.frequency.value = fr;
        g.gain.setValueAtTime(v, t0);
        g.gain.exponentialRampToValueAtTime(0.0004, t0 + d);
        o.connect(g).connect(this.m);
        o.start(t0);
        o.stop(t0 + d + 0.02);
      };
    const n = Math.round(5 + 16 * k);
    for (let i = 0; i < n; i++) {
      const u = Math.random() ** 1.7 * (0.1 + 0.32 * k);
      ruido(
        t + u,
        350 + Math.random() * 2600,
        1.6 + Math.random() * 3,
        0.42 * k * (1 - u),
        0.03 + Math.random() * 0.09,
      );
    }
    for (let i = 0; i < 5; i++)
      tono(t + Math.random() * 0.05, 240 * (1 + i * 0.73 + Math.random() * 0.3), 0.05 * k, 0.12 + Math.random() * 0.3);
    if (k > 0.42) {
      ruido(t + 0.03, 5600, 0.8, 0.4 * k, 0.24);
      for (let i = 0; i < 20; i++)
        tono(
          t + 0.05 + Math.random() ** 1.5 * 0.95,
          2600 + Math.random() * 5200,
          0.02 * k,
          0.03 + Math.random() * 0.09,
        );
    }
  }
  // madera que cede: crujidos cada vez más juntos, el quiebre, y el follaje cuando toca el piso
  arbol(que) {
    if (!this.c || !this.on) return;
    if (que === 'cae') {
      this.golpecito(900, 0.4, 0.5, 0.7, 60);
      this.golpecito(3200, 0.4, 0.3, 0.9);
      return;
    }
    this.golpecito(520, 1.1, 0.9, 0.16, 110);
    for (let i = 0; i < 12; i++)
      setTimeout(
        () => this.golpecito(700 + Math.random() * 1700, 3, 0.35 * (1 - i / 14), 0.035),
        25 + 42 * i + Math.random() * 40,
      );
  }
  sirena(on) {
    if (!this.c) return;
    if (on && !this.al && this.on) {
      const c = this.c,
        o = (this.al = c.createOscillator()),
        l = c.createOscillator(),
        lg = c.createGain(),
        g = (this.ag2 = c.createGain());
      o.type = 'square';
      o.frequency.value = 1150;
      l.type = 'square';
      l.frequency.value = 2.4;
      lg.gain.value = 320;
      l.connect(lg).connect(o.frequency);
      g.gain.value = 0;
      o.connect(g).connect(this.af);
      o.start();
      l.start();
      this.al.l = l;
    } else if (!on && this.al) {
      this.al.stop();
      this.al.l.stop();
      this.al = null;
    }
    if (this.al) this.ag2.gain.setTargetAtTime(Math.min(0.05, on), this.c.currentTime, 0.1);
  }
  // una frase con la voz del navegador (la del sistema, en español); si no hay ninguna queda solo el cartel
  voz(texto, k = 1, tono = 0, mujer = false) {
    if (!this.c || !this.on || k < 0.05) return;
    try {
      const S = speechSynthesis,
        L = S.getVoices().filter(v => /^es/i.test(v.lang)),
        varon = v =>
          /diego|jorge|juan|carlos|pablo|tom[aá]s|ra[uú]l|enrique|male\b/i.test(v.name) && !/female/i.test(v.name),
        nota = v => (/AR|UY/.test(v.lang) ? 4 : /MX|US|419/.test(v.lang) ? 2 : 1) + (varon(v) !== mujer ? 5 : 0),
        u = new SpeechSynthesisUtterance(texto);
      u.voice = L.sort((a, b) => nota(b) - nota(a))[0] ?? null;
      u.lang = u.voice?.lang ?? 'es-AR';
      u.pitch = u.voice && varon(u.voice) ? 0.85 : 0.35;
      if (tono) u.pitch = tono;
      u.rate = 1.18;
      u.volume = Math.min(1, k);
      S.cancel();
      S.speak(u);
    } catch {}
  }
  // --- sonidos cortos hechos con osciladores ---
  // una nota que se desliza por una lista de [segundos, hertz]
  _nota(L, vol, tipo = 'sine', q = {}) {
    if (!this.c || !this.on) return;
    const c = this.c,
      t = c.currentTime + (q.en || 0),
      o = c.createOscillator(),
      g = c.createGain(),
      d = L.at(-1)[0];
    o.type = tipo;
    o.frequency.setValueAtTime(L[0][1], t);
    for (const [a, f] of L.slice(1)) o.frequency.linearRampToValueAtTime(f, t + a);
    g.gain.setValueAtTime(0.0001, t);
    g.gain.linearRampToValueAtTime(vol, t + (q.sube ?? 0.02));
    if (q.campana) g.gain.exponentialRampToValueAtTime(0.0004, t + d);
    else {
      g.gain.setValueAtTime(vol, t + d * 0.8);
      g.gain.linearRampToValueAtTime(0.0001, t + d);
    }
    let s = o;
    if (q.filtro) {
      const b = c.createBiquadFilter();
      b.type = 'bandpass';
      b.frequency.value = q.filtro;
      b.Q.value = q.Q || 1.2;
      s = o.connect(b);
    }
    s.connect(g).connect(q.a ?? this.m);
    o.start(t);
    o.stop(t + d + 0.03);
  }
  // el silbido de siempre: "fiu… fiuuu-u"
  silbido() {
    this._nota(
      [
        [0, 1050],
        [0.12, 1500],
        [0.34, 2350],
      ],
      0.16,
    );
    this._nota(
      [
        [0, 1050],
        [0.16, 1900],
        [0.34, 2250],
        [0.72, 980],
      ],
      0.16,
      'sine',
      {en: 0.48},
    );
    this.golpecito(4200, 0.6, 0.03, 0.3);
  }
  beso(k = 1) {
    this.golpecito(2600, 1.4, 0.16 * k, 0.05);
    this._nota(
      [
        [0, 480],
        [0.07, 1500],
      ],
      0.09 * k,
      'sine',
      {en: 0.03, sube: 0.005},
    );
  }
  campanas() {
    [523, 659, 784, 1047, 784, 1047, 1319].forEach((f, i) => {
      for (const [k, v] of [
        [1, 0.1],
        [2.76, 0.035],
        [5.4, 0.015],
      ])
        this._nota(
          [
            [0, f * k],
            [1.5 / k ** 0.4, f * k],
          ],
          v,
          'sine',
          {en: i * 0.17, sube: 0.004, campana: 1},
        );
    });
  }
  llanto() {
    for (let i = 0; i < 3; i++)
      for (const [f, v] of [
        [1100, 0.16],
        [2900, 0.08],
      ])
        this._nota(
          [
            [0, 380],
            [0.12, 520],
            [0.3, 495],
            [0.42, 530],
            [0.62, 400],
          ],
          v,
          'sawtooth',
          {en: 0.5 + i * 0.78, sube: 0.07, filtro: f, Q: 2.4},
        );
  }
  // ladrido finito de perro chico: un gruñido corto que sube y baja, pasado por la "boca" (dos filtros)
  ladrido(k = 1) {
    const f = 1 + (Math.random() - 0.5) * 0.14;
    for (const [q, v] of [
      [1500, 0.5],
      [2900, 0.26],
    ])
      this._nota(
        [
          [0, 560 * f],
          [0.035, 1080 * f],
          [0.09, 860 * f],
          [0.13, 520 * f],
        ],
        v * k,
        'sawtooth',
        {sube: 0.008, filtro: q * f, Q: 1.8},
      );
    this.golpecito(2300, 1.1, 0.2 * k, 0.08);
  }
  reja(k = 1) {
    const b = 0.94 + Math.random() * 0.12;
    for (const [f, v, d] of [
      [318, 0.12, 0.7],
      [742, 0.12, 0.95],
      [1287, 0.09, 0.7],
      [2140, 0.06, 0.45],
      [3310, 0.035, 0.3],
    ])
      this._nota(
        [
          [0, f * b],
          [d, f * b * 0.995],
        ],
        v * k,
        'triangle',
        {sube: 0.002, campana: 1},
      );
    this.golpecito(2600, 0.8, 0.35 * k, 0.09, 105);
  }
  persiana(rota) {
    for (let i = 0; i < 9; i++) setTimeout(() => this.golpecito(780 + i * 45, 2.2, 0.2, 0.05, i % 3 ? 0 : 160), i * 32);
    if (rota)
      setTimeout(() => (this.golpecito(1500, 0.7, 0.7, 0.16, 120), this.golpecito(500, 1.5, 0.5, 0.25, 90)), 260);
  }
  // --- el beso ---
  // cuatro acordes de película con arpegio; cuelgan de una perilla propia para poder cortarlos de golpe
  musica() {
    if (!this.c || !this.on) return;
    const a = (this.mus = this.c.createGain());
    a.gain.value = 0.9;
    a.connect(this.m);
    [
      [130.8, 196, 261.6, 329.6, 493.9],
      [110, 164.8, 261.6, 329.6, 392],
      [87.3, 174.6, 261.6, 349.2, 440],
      [98, 196, 246.9, 293.7, 392],
      [130.8, 196, 261.6, 329.6, 523.3],
    ].forEach((L, i) => {
      const en = i * 1.9;
      for (const f of L.slice(0, 4))
        this._nota(
          [
            [0, f],
            [2.4, f],
          ],
          0.03,
          'triangle',
          {en, sube: 0.6, a},
        );
      [0, 2, 3, 4, 3, 2].forEach((k, j) =>
        this._nota(
          [
            [0, L[k] * 2],
            [1.5, L[k] * 2],
          ],
          0.05,
          'sine',
          {en: en + j * 0.316, sube: 0.012, campana: 1, a},
        ),
      );
    });
  }
  // la púa que se corre del disco
  rayon() {
    if (!this.c || !this.on) return;
    this.callar();
    const c = this.c,
      t = c.currentTime,
      s = c.createBufferSource(),
      b = c.createBiquadFilter(),
      g = c.createGain();
    s.buffer = this.nb;
    b.type = 'bandpass';
    b.Q.value = 3.5;
    b.frequency.setValueAtTime(500, t);
    b.frequency.exponentialRampToValueAtTime(4200, t + 0.09);
    b.frequency.exponentialRampToValueAtTime(350, t + 0.26);
    g.gain.setValueAtTime(0.9, t);
    g.gain.linearRampToValueAtTime(0.0001, t + 0.3);
    s.connect(b).connect(g).connect(this.m);
    s.start(t, Math.random(), 0.32);
  }
  callar() {
    this.mus?.gain.setTargetAtTime(0, this.c.currentTime, 0.015);
    this.mus = null;
  }
  sape() {
    this.golpecito(1700, 0.7, 1, 0.08, 150);
    this.golpecito(3800, 0.9, 0.6, 0.045);
  }
  // inspira roncando y larga el aire con un silbidito
  ronquido(k = 1) {
    if (k < 0.02) return;
    for (const [f, v] of [
      [330, 0.3],
      [860, 0.16],
    ])
      this._nota(
        [
          [0, 52],
          [0.5, 71],
          [1.25, 60],
        ],
        v * k,
        'sawtooth',
        {filtro: f, Q: 1.6, sube: 0.35},
      );
    this._nota(
      [
        [0, 880],
        [0.4, 740],
        [0.9, 800],
      ],
      0.018 * k,
      'sine',
      {en: 1.75, sube: 0.25},
    );
  }
  // --- el incendio ---
  prende_fuego() {
    this.golpecito(260, 0.5, 1, 0.9, 60);
    this.golpecito(900, 0.5, 0.5, 0.5);
  }
  explosion(k = 1) {
    if (!this.c || !this.on) return;
    this.golpecito(120, 0.4, 1.6 * k, 1.7, 55);
    this.golpecito(480, 0.5, 1.2 * k, 0.7, 90);
    this._nota(
      [
        [0, 88],
        [0.25, 44],
        [1.2, 24],
      ],
      0.8 * k,
      'sine',
      {sube: 0.004, campana: 1},
    );
    for (let i = 0; i < 9; i++)
      setTimeout(
        () => this.golpecito(1400 + Math.random() * 2600, 2, 0.25 * k, 0.12),
        350 + i * 130 * Math.random() * 2,
      );
  }
  thud(k) {
    if (!this.c || !this.on) return;
    const c = this.c,
      t = c.currentTime,
      o = c.createOscillator(),
      g = c.createGain();
    o.frequency.setValueAtTime(95, t);
    o.frequency.exponentialRampToValueAtTime(32, t + 0.18);
    g.gain.setValueAtTime(0.55 * k, t);
    g.gain.exponentialRampToValueAtTime(0.001, t + 0.28);
    o.connect(g).connect(this.m);
    o.start();
    o.stop(t + 0.3);
    this.golpecito(1400, 0.6, 0.25 * k, 0.16);
  }
}
