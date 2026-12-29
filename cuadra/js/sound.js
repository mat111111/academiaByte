// SONIDO sintetizado, sin archivos de audio.
// Un motor suena por sus explosiones: se arma en memoria un ciclo completo con una explosión por cilindro (cada una un poco distinta)
// y se lo reproduce más rápido o más lento según las vueltas. Por eso la camioneta retumba y la moto chilla.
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
      this.mot = {
        auto: this.motor({
          cil: 6,
          base: 1500,
          f: [62, 118, 205],
          q: [0.03, 0.018, 0.009],
          a: [1, 0.62, 0.3],
          ruido: 0.1,
          irr: 0.2,
        }),
        moto: this.motor({
          cil: 4,
          base: 5200,
          f: [185, 430, 910],
          q: [0.0085, 0.0046, 0.0022],
          a: [1, 0.7, 0.42],
          ruido: 0.16,
          irr: 0.13,
        }),
      };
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
  motor({cil, base, f, q, a, ruido, irr}) {
    const c = this.c,
      sr = c.sampleRate,
      T = 120 / base,
      N = 8,
      n = Math.round(T * N * sr),
      b = c.createBuffer(1, n, sr),
      d = b.getChannelData(0);
    let r = 9;
    const R = () => {
      r = (r * 16807) % 2147483647;
      return r / 2147483647;
    };
    const amp = Array.from({length: cil}, () => 1 - irr + 2 * irr * R());
    for (let k = 0; k < N * cil; k++) {
      const i0 = Math.round((k / cil) * T * sr + (R() - 0.5) * irr * 0.012 * T * sr),
        A = amp[k % cil] * (1 - irr * 0.4 + irr * 0.8 * R()),
        L = Math.round(sr * q[0] * 6);
      for (let i = 0; i < L; i++) {
        const t = i / sr;
        let v = 0;
        for (let j = 0; j < 3; j++) v += a[j] * Math.exp(-t / q[j]) * Math.sin(6.2832 * f[j] * t + j * 0.7);
        v += ruido * Math.exp(-t / (q[1] * 1.4)) * (R() * 2 - 1);
        const p = (((i0 + i) % n) + n) % n;
        d[p] += v * A;
      }
    }
    let mx = 0;
    for (let i = 0; i < n; i++) mx = Math.max(mx, Math.abs(d[i]));
    for (let i = 0; i < n; i++) d[i] = Math.tanh((d[i] / mx) * 1.6) * 0.7;
    const s = c.createBufferSource(),
      lp = c.createBiquadFilter(),
      g = c.createGain();
    s.buffer = b;
    s.loop = true;
    lp.type = 'lowpass';
    lp.frequency.value = 600;
    lp.Q.value = 0.8;
    g.gain.value = 0;
    s.connect(lp).connect(g).connect(this.m);
    s.start();
    return {s, lp, g, base};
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
        cb = k === 'auto' ? q.cabina : 0;
      e.s.playbackRate.setTargetAtTime(Math.max(0.2, x.rpm / e.base), t, 0.025);
      e.lp.frequency.setTargetAtTime(
        (k === 'auto' ? 160 + x.rpm * 0.2 + x.gas * 900 : 700 + x.rpm * 0.42 + x.gas * 2600) * (1 - 0.62 * cb),
        t,
        0.04,
      );
      e.g.gain.setTargetAtTime(
        x.on
          ? (k === 'auto' ? 0.2 + 0.3 * x.gas + x.rpm * 0.000018 : 0.13 + 0.24 * x.gas + x.rpm * 0.000014) *
              (1 - 0.45 * cb) *
              x.vol
          : 0,
        t,
        x.on ? 0.05 : 0.18,
      );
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
