// INCENDIO: lo que pasa si te quedás tirando cortes con el freno de mano puesto.
// Contra el limitador el motor quema nafta en el escape y no le entra aire fresco: junta calor más rápido de lo que el radiador lo saca.
//   calor de 0 a 1 -> vapor -> humo negro -> fuego -> se planta -> explota -> queda hecho carbón (F lo deja como nuevo)
import * as T from 'three';
import {abollar, VIDRIO, PLAST} from './choques.js';

const V = (x, y, z) => new T.Vector3(x, y, z),
  rr = (a, b) => a + (b - a) * Math.random(),
  lim = (x, a, b) => Math.min(b, Math.max(a, x)),
  sua = (a, b, x) => {
    x = lim((x - a) / (b - a), 0, 1);
    return x * x * (3 - 2 * x);
  };
const AGUANTA = 11, // segundos seguidos en el corte hasta prenderse
  ENFRIA = 26, // segundos que tarda en enfriarse del todo
  PLANTA = 2.4, // desde que hay fuego: se corta la nafta
  AFUERA = 6.5, // si seguís adentro, saltás igual
  BUM = 10.5,
  FIN = 40;

export class Incendio {
  // al: {say, saltar, onda, protesta, noticia}
  constructor(efe, snd, al) {
    Object.assign(this, {efe, snd, al});
    this.tic = 0;
    this.ruido = 0;
    this.foco = null; // el fuego más cercano, para prestarle un farol de noche
  }
  // un punto al azar sobre el capó
  capo(c, y = 0) {
    return V(rr(-0.55, 0.55), c.ficha.capo - 0.12 + y, c.ficha.largo - rr(0.35, 1.25)).applyMatrix4(c.body.matrixWorld);
  }
  prender(c) {
    c.calor = 1;
    c.fuego = 0.001;
    this.snd.prende_fuego();
    this.al.say('¡SE PRENDIÓ FUEGO! ¡Bajate con E, dale!', 4200);
    this.al.noticia();
    for (let i = 0; i < 14; i++) this.efe.fuego(this.capo(c), V(rr(-1, 1), rr(1, 3), rr(-1, 1)), 0.7);
  }
  // la pintura se quema de a poco
  tizne(c, k) {
    const s = c.suv,
      p = s.uni.uPaint.value,
      m = s.paint;
    c.sano ??= {p: p.clone(), c: m.color.clone(), r: m.roughness, l: m.clearcoat};
    const o = c.sano,
      q = new T.Color(0.012, 0.011, 0.01);
    p.copy(o.p).lerp(q, k);
    m.color.copy(o.c).lerp(q, k);
    m.roughness = o.r + (0.95 - o.r) * k;
    if (o.l !== undefined) m.clearcoat = o.l * (1 - k);
  }
  arreglar(c) {
    if (c.sano) {
      this.tizne(c, 0);
      c.sano = null;
    }
    c.calor = c.fuego = c.quemado = 0;
    c.muerto = false;
  }
  explotar(c) {
    const {efe} = this,
      p = c.p.clone().setY(0.8);
    this.snd.explosion(1 / (1 + this.lejos(c) * 0.03));
    for (let i = 0; i < 60; i++) {
      const a = rr(0, 6.28),
        v = rr(1, 6.5);
      efe.fuego(
        p.clone().add(V(rr(-1, 1), rr(-0.2, 0.6), rr(-1, 1))),
        V(Math.cos(a) * v, rr(1, 7), Math.sin(a) * v),
        rr(1.2, 2.6),
      );
    }
    for (let i = 0; i < 24; i++) {
      const a = rr(0, 6.28);
      efe.humo(p, V(Math.cos(a) * rr(1, 5), rr(1.5, 6), Math.sin(a) * rr(1, 5)), {
        c: 0.035,
        vida: rr(2.6, 4.6),
        op: 0.75,
        r0: 0.8,
        r1: 4.6,
        sube: 1.2,
      });
    }
    efe.chispas(p, {x: 0, z: 0}, 120, 9);
    efe.pedazos(p, {x: 0, z: 0}, 70, PLAST, 8, [0.02, 0.09]);
    efe.pedazos(p.clone().setY(1.1), {x: 0, z: 0}, 60, VIDRIO, 7, [0.006, 0.02]);
    const s = Math.sin(c.f.yaw),
      o = Math.cos(c.f.yaw),
      L = c.ficha.largo,
      A = c.ficha.ancho;
    for (const [x, z, nx, nz, v] of [
      [-0.5, L, 0.2, -1, 13],
      [0.6, L, -0.2, -1, 11],
      [A, 0.5, -1, 0, 9],
      [-A, -0.4, 1, 0, 9],
      [0.3, -L, 0, 1, 7],
    ])
      abollar(c, c.f.x + o * x + s * z, c.f.z - s * x + o * z, o * nx + s * nz, -s * nx + o * nz, v, 1.5, 0.75);
    // se apagan el neón y las luces (al reparar, el taller las vuelve a poner)
    if (c.tun?.luz) c.tun.luz.visible = false;
    for (const t of c.tun?.tub ?? []) t.visible = false;
    this.al.onda(c);
  }
  lejos(c) {
    return this.cam.position.distanceTo(c.p);
  }
  // usa: el auto que estás manejando (o null)
  update(dt, autos, usa, cam) {
    this.cam = cam;
    this.tic -= dt;
    const emite = this.tic <= 0,
      {efe, al} = this;
    if (emite) this.tic = 0.05;
    this.ruido = 0;
    this.foco = null;
    let cerca = 1e9;
    for (const c of autos) {
      c.calor ??= 0;
      c.fuego ??= 0;
      const f = c.f;
      if (!c.fuego && !c.quemado) {
        const a = c.calor;
        c.calor = lim(a + dt * (c === usa && f.larga && f.rpm > 4000 * f.ks ? 1 / AGUANTA : -1 / ENFRIA), 0, 1);
        const pasa = q => a < q && c.calor >= q;
        if (pasa(0.24)) al.protesta(c);
        if (pasa(0.5)) al.say('Está levantando temperatura… aflojá con los cortes.', 2800);
        if (pasa(0.78)) al.say('¡Huele a quemado! ¡Soltá el acelerador!', 2600);
        if (c.calor >= 1) this.prender(c);
        if (emite && c.calor > 0.36 && Math.random() < 0.65) {
          const k = sua(0.7, 0.95, c.calor);
          efe.humo(this.capo(c), V(rr(-0.3, 0.3), rr(0.8, 1.4), rr(-0.3, 0.3)), {
            c: 0.85 - 0.75 * k,
            vida: 1.9,
            op: 0.16 + 0.4 * c.calor,
            r1: 1.5 + k,
            sube: 0.9,
          });
        }
        continue;
      }
      if (c.fuego) {
        const a = c.fuego;
        c.fuego += dt;
        const t = c.fuego,
          pasa = q => a < q && t >= q,
          I = t < BUM ? sua(0, 5, t) : 1 - 0.95 * sua(BUM + 5, FIN, t);
        c.quemado = Math.max(c.quemado || 0, sua(3, BUM + 2, t));
        this.tizne(c, c.quemado);
        if (pasa(PLANTA)) {
          c.muerto = true;
          if (c === usa) al.say('Se plantó el motor. ¡Salí de ahí!', 2600);
        }
        if (t > AFUERA && c === usa) al.saltar(c);
        if (pasa(BUM)) this.explotar(c);
        const d = this.lejos(c);
        if (d < cerca) {
          cerca = d;
          this.foco = {p: c.p, k: I};
        }
        this.ruido = Math.max(this.ruido, (0.9 * I) / (1 + d * 0.12));
        if (emite && d < 90) {
          const n = 1 + 5 * I,
            todo = t > BUM ? 0.55 : sua(5, BUM, t) * 0.4; // el fuego se corre del capó al habitáculo
          for (let i = 0; i < n; i++) {
            const p =
              Math.random() < todo
                ? V(rr(-0.6, 0.6), rr(0.75, 1.15), rr(-1, 0.9)).applyMatrix4(c.body.matrixWorld)
                : this.capo(c);
            efe.fuego(p, V(rr(-0.35, 0.35), rr(0.7, 1.9), rr(-0.35, 0.35)), 0.35 + 0.75 * I * Math.random());
          }
          if (Math.random() < 0.55)
            efe.humo(this.capo(c, 0.7), V(rr(-0.4, 0.4), rr(1.5, 2.4), rr(-0.4, 0.4)), {
              c: 0.04,
              vida: rr(2.8, 4.2),
              op: 0.3 + 0.35 * I,
              r0: 0.5,
              r1: 3.6,
              sube: 1.1,
            });
          if (Math.random() < 0.25 * I) efe.chispas(this.capo(c), {x: 0, z: 0}, 2, 1);
          if (Math.random() < 0.3 * I) this.snd.golpecito(rr(1400, 4200), 2.2, 0.22 / (1 + d * 0.12), 0.05);
        }
        if (t > FIN) c.fuego = 0;
      } else if (emite && Math.random() < 0.16 && this.lejos(c) < 60)
        efe.humo(this.capo(c), V(rr(-0.2, 0.2), 0.8, rr(-0.2, 0.2)), {c: 0.2, vida: 2.8, op: 0.24, r1: 1.7, sube: 0.6});
    }
  }
}
