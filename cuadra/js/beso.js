// BESO: una escena de dos actores. No hay animación grabada: cada cuadro se resuelve "al revés", desde el resultado.
//   1) se decide dónde se tienen que tocar los labios; 2) de ahí sale dónde va cada cabeza; 3) la espalda y las piernas se acomodan
//   para llevar la cabeza a ese lugar; 4) las manos se apoyan en el cuerpo del otro, que ya está en su posición final.
import * as T from 'three';
import {Piloto} from './piloto.js';

const V = (x, y, z) => new T.Vector3(x, y, z),
  ARR = V(0, 1, 0),
  lim = (x, a, b) => Math.min(b, Math.max(a, x)),
  sua = (a, b, x) => {
    x = lim((x - a) / (b - a), 0, 1);
    return x * x * (3 - 2 * x);
  },
  mez = (a, b, k) => a + (b - a) * k;

// Un cuerpo con esqueleto que se puede posar hueso por hueso encima de una animación
export class Titere {
  // w: grupo que se ubica en el mundo; g: el modelo; B: huesos. Se construye con el modelo derecho y en reposo
  constructor(w, g, B, cara) {
    Object.assign(this, {w, g, B, cara});
    w.updateMatrixWorld(true);
    const inv = w.getWorldQuaternion(new T.Quaternion()).invert();
    this.cab0 = inv.clone().multiply(B.Head.getWorldQuaternion(new T.Quaternion())); // giro de la cabeza cuando mira derecho a +z
    this.alto = this.pos('Head').y - w.position.y;
    this.tobillo = this.pos('L_Foot').y - w.position.y;
    this.dedo = this.pos('L_Toe0').y - w.position.y;
    this.largoPie = Math.hypot(...['x', 'z'].map(k => this.pos('L_Toe0')[k] - this.pos('L_Foot')[k]));
    this.L = Object.values(B).filter(b => b.quaternion);
    this.rep = this.L.map(b => b.quaternion.clone());
    this.q = this.L.map(b => b.quaternion.clone());
    this.sucio = false;
  }
  // el modelo parado, sin ninguna animación
  reposo() {
    this.L.forEach((b, i) => b.quaternion.copy(this.rep[i]));
    this.w.updateMatrixWorld(true);
  }
  // las animaciones no reescriben los huesos que no cambian: antes de seguir hay que dejar todo como ellas lo habían dejado
  limpiar() {
    if (!this.sucio) return;
    this.L.forEach((b, i) => b.quaternion.copy(this.q[i]));
    this.sucio = false;
  }
  empezar() {
    if (!this.sucio) this.L.forEach((b, i) => this.q[i].copy(b.quaternion)); // si ya había empezado en este cuadro, sigue encima
    this.sucio = true;
    this.w.updateMatrixWorld(true);
  }
  ejes(yaw) {
    const s = Math.sin(yaw),
      c = Math.cos(yaw);
    this.X = V(c, 0, -s); // su izquierda
    this.Z = V(s, 0, c); // su frente
    this.yaw = yaw;
  }
  // gira cuello y cabeza hacia un punto, hasta donde da el cuello (k: cuánto)
  mirarA(P, k = 1, tope = 1.15) {
    const h = this.B.Head,
      f = V(0, 0, 1).applyQuaternion(h.getWorldQuaternion(new T.Quaternion()).multiply(this.cab0.clone().invert())),
      d = P.clone().sub(this.pos('Head')).normalize(),
      a = f.angleTo(d);
    if (a < 1e-3) return;
    const q = new T.Quaternion().setFromUnitVectors(f, d),
      t = (Math.min(1, tope / a) * k) / 1;
    this.giro(this.B.Neck, new T.Quaternion().slerp(q, t * 0.4));
    this.giro(h, new T.Quaternion().slerp(q, t * 0.6));
  }
}
for (const m of ['pos', 'giro', 'eje', 'apunta', 'dos', 'mano']) Titere.prototype[m] = Piloto.prototype[m];

// Además sabe llevar la cabeza a un punto y apoyar las manos en otro cuerpo
export class Actor extends Titere {
  constructor(w, g, B, cara) {
    super(w, g, B, cara);
    const p = this.pos('Head'),
      inv = w.getWorldQuaternion(new T.Quaternion()).invert();
    // el hueso del labio está adentro de la boca: se busca en la piel el punto que de verdad se apoya
    const l = this.pos('MUpperLip').add(this.pos('MBottomLip')).multiplyScalar(0.5),
      v = V(0, 0, 0),
      o = w.getWorldPosition(V(0, 0, 0));
    l.sub(o).applyQuaternion(inv);
    let z = l.z;
    g.traverse(m => {
      if (!m.isSkinnedMesh) return;
      m.skeleton.update();
      for (let i = 0, n = m.geometry.attributes.position.count; i < n; i++) {
        m.getVertexPosition(i, v).applyMatrix4(m.matrixWorld).sub(o).applyQuaternion(inv);
        if (Math.abs(v.x) < 0.012 && Math.abs(v.y - l.y) < 0.011 && v.z < l.z + 0.05) z = Math.max(z, v.z);
      }
    });
    this.labios = V(0, l.y, z).sub(p.clone().sub(o).applyQuaternion(inv));
  }
  // giro del mundo para una cabeza que mira a 'yaw' con cabeceo, ladeo y giro propio
  mirada(cab, lad, gir = 0) {
    return new T.Quaternion()
      .setFromAxisAngle(ARR, this.yaw + gir)
      .multiply(new T.Quaternion().setFromAxisAngle(V(1, 0, 0), cab))
      .multiply(new T.Quaternion().setFromAxisAngle(V(0, 0, 1), lad));
  }
  // dónde queda el hueso de la cabeza si los labios están en P con la cabeza girada R
  cabezaPara(P, R) {
    return P.clone().sub(this.labios.clone().applyQuaternion(R));
  }
  // lleva la cabeza a H (k: 0 pose de la animación, 1 pose del beso)
  llevar(H, R, k) {
    const pies = ['L', 'R'].map(L => [this.pos(L + '_Foot'), this.pos(L + '_Toe0'), this.pos(L + '_Calf')]),
      q0 = new T.Quaternion(),
      q1 = new T.Quaternion(),
      a = V(0, 0, 0),
      b = V(0, 0, 0),
      meta = this.pos('Head').lerp(H, k);
    for (let n = 0; n < 4; n++) {
      // la espalda se arquea de a poco, repartiendo el movimiento entre las vértebras
      for (const [h, f] of [
        ['Spine', 0.22],
        ['Spine1', 0.3],
        ['Spine2', 0.4],
        ['Neck', 0.45],
      ]) {
        const p = this.pos(h);
        a.copy(this.pos('Head')).sub(p).normalize();
        b.copy(meta).sub(p).normalize();
        this.giro(this.B[h], q1.identity().slerp(q0.setFromUnitVectors(a, b), f));
      }
      // lo que falta lo pone la cadera: se acerca, se agacha o se estira
      const r = meta.clone().sub(this.pos('Head')).multiplyScalar(0.75);
      this.dy = this.dy_ = (this.dy_ || 0) + r.y;
      this.w.position.add(r);
      this.w.updateMatrixWorld(true);
    }
    this.dy_ = 0;
    // pies clavados donde estaban; si el cuerpo subió, se para en puntas de pie
    ['L', 'R'].forEach((L, i) => {
      const [f, t, r] = pies[i],
        sube = Math.max(0, this.dy) * 0.9,
        F = f
          .clone()
          .add(V(0, sube, 0))
          .addScaledVector(this.Z, sube * 0.55);
      this.dos(
        L + '_Thigh',
        L + '_Calf',
        L + '_Foot',
        F,
        r.clone().sub(f).setY(0).addScaledVector(this.Z, 0.35).normalize(),
      );
      this.apunta(this.B[L + '_Foot'], this.B[L + '_Toe0'], t);
    });
    // y la cabeza, con el ladeo del beso
    const h = this.B.Head,
      w = h.getWorldQuaternion(new T.Quaternion()),
      q = R.clone().multiply(this.cab0);
    this.giro(h, w.clone().slerp(q, k).multiply(w.clone().invert()));
  }
  // apoya la palma en el punto C: F hacia dónde apuntan los dedos, N hacia dónde mira la palma. indice: ese dedo queda estirado
  apoyar(s, C, F, N, codo, k, cierre = 0.22, indice = false) {
    const L = s > 0 ? 'L' : 'R',
      n = N.clone().normalize(),
      f = F.clone().addScaledVector(n, -F.dot(n)).normalize(),
      A = [L + '_UpperArm', L + '_Forearm', L + '_Hand'].map(b => this.B[b]),
      dedos = this.L.filter(b => new RegExp('_' + L + '_Finger').test(b.name)),
      antes = [...A, ...dedos].map(b => b.quaternion.clone());
    this.mano(s, C, f.clone().cross(n).multiplyScalar(s), f, codo.clone().normalize(), cierre);
    if (indice)
      [0.62, 1.05, 0.75].forEach((g, i) =>
        this.eje(this.B[L + '_Finger1' + ['', '1', '2'][i]], f.clone().cross(n).normalize(), -g * cierre * 0.94),
      );
    if (k < 1) [...A, ...dedos].forEach((b, i) => b.quaternion.slerpQuaternions(antes[i], b.quaternion.clone(), k));
    A[0].updateMatrixWorld(true);
  }
}

export const DURA = 11;
export const SAPE = 7.86; // el instante del golpe
// t: segundos de escena. el / ella: actores ya puestos en su animación de espera, frente a frente
// P: punto del suelo en el medio; d: dirección de él hacia ella
export function posarBeso(el, ella, P, d, t) {
  const yE = Math.atan2(d.x, d.z),
    yA = yE + Math.PI,
    viene = sua(0, 1.15, t), // el último paso
    abraza = sua(0.35, 1.35, t),
    junta = sua(0.95, 1.95, t) * (1 - sua(6.35, 7.0, t)),
    // el remate: la mano de él empieza a bajar, ella se da cuenta, toma impulso y ¡sape!
    baja = sua(6.15, 7.3, t),
    epa = sua(7.2, 7.4, t),
    impulso = sua(7.3, 7.66, t),
    pega = sua(7.7, SAPE, t),
    des = Math.max(0, t - SAPE),
    cabezazo = des > 0 ? Math.exp(-des * 3.4) * Math.sin(Math.min(des * 9, 2.6 + des * 2)) * 0.95 : 0,
    suelta = sua(SAPE + 0.05, SAPE + 0.5, t),
    reta = sua(SAPE + 0.45, SAPE + 0.95, t),
    // a mitad del beso se separan un suspiro y cambian de lado la cabeza
    cambio = sua(3.75, 4.55, t),
    aire = Math.sin(lim((t - 3.55) / 1.2, 0, 1) * Math.PI) ** 2,
    lado = mez(1, -1, cambio),
    sep = mez(0.95, 0.41, viene) + 0.05 * sua(6.4, 7.1, t) + 0.3 * sua(SAPE + 0.1, SAPE + 0.9, t),
    vaiven = Math.sin(t * 1.15) * 0.007 * junta,
    aprieta = Math.sin(t * 2.7) * 0.5 + Math.sin(t * 4.1 + 1) * 0.5;
  for (const [a, s, y] of [
    [el, -1, yE],
    [ella, 1, yA],
  ]) {
    // él se inclina hacia ella: queda un poco más lejos del punto del beso, y ella más derecha y cerca
    const e = s * sep * (s < 0 ? mez(0.5, 0.62, viene) : mez(0.5, 0.38, viene));
    a.w.position.set(P.x + d.x * e, P.y, P.z + d.z * e);
    a.w.rotation.set(0, y, 0);
    a.empezar();
    a.ejes(y);
  }
  const alto = mez(ella.pos('MUpperLip').y, el.pos('MUpperLip').y, 0.52) - 0.01,
    // punto donde se tocan los labios
    M = V(P.x + el.X.x * vaiven, alto + Math.sin(t * 0.9) * 0.003, P.z + el.X.z * vaiven),
    hueco = -0.0035 + 0.055 * (1 - junta) + 0.0085 * aire * junta - 0.0012 * aprieta * junta, // un poco negativo: los labios se hunden
    // cabeceo (adelante +) y ladeo de cada uno: los dos ladean hacia su propia derecha, y después hacia la izquierda
    Re = el.mirada(0.16 + 0.03 * Math.sin(t * 1.3), lado * (0.5 + 0.04 * Math.sin(t * 1.7)), lado * 0.08),
    Ra = ella.mirada(-0.17 + 0.03 * Math.sin(t * 1.5 + 1), lado * (0.44 + 0.04 * Math.sin(t * 1.9 + 2)), lado * 0.08),
    k = sua(0.55, 1.75, t) * (1 - 0.45 * sua(6.4, 7.2, t)) * (1 - suelta);
  el.llevar(el.cabezaPara(M.clone().addScaledVector(d, -hueco), Re), Re, k);
  ella.llevar(ella.cabezaPara(M.clone().addScaledVector(d, hueco), Ra), Ra, k);
  if (cabezazo) {
    el.eje(el.B.Spine2, el.X, cabezazo * 0.16);
    el.eje(el.B.Neck, el.X, cabezazo * 0.4);
    el.eje(el.B.Head, el.X, cabezazo * 0.55);
  }
  // después del sape se miran
  if (suelta > 0) {
    const ojos = a =>
      a
        .pos('Head')
        .addScaledVector(a.Z, 0.08)
        .add(V(0, 0.07, 0));
    el.mirarA(ojos(ella), suelta);
    ella.mirarA(ojos(el), suelta);
  }
  // --- manos de él: una en la cintura, la otra en la espalda; a mitad del beso la de arriba la abraza más ---
  const sp = ella.pos('Spine1'),
    s2 = ella.pos('Spine2'),
    ab = sua(2.2, 3.4, t);
  el.apoyar(
    1,
    sp
      .clone()
      .addScaledVector(ella.X, -0.1)
      .addScaledVector(ella.Z, -0.085)
      .add(V(0, -0.05, 0)),
    ella.X.clone()
      .multiplyScalar(0.9)
      .add(V(0, 0.18, 0)),
    ella.Z.clone(),
    el.X.clone()
      .multiplyScalar(0.9)
      .add(V(0, -0.75, 0))
      .addScaledVector(el.Z, -0.1),
    abraza * (1 - suelta),
    0.2,
  );
  el.apoyar(
    -1,
    s2
      .clone()
      .addScaledVector(ella.X, 0.075)
      .addScaledVector(ella.Z, -0.1)
      .add(V(0, mez(mez(-0.1, 0.03, ab), -0.2, baja), 0)),
    ella.X.clone()
      .multiplyScalar(-0.85)
      .add(V(0, mez(0.42, -0.35, baja), 0)),
    ella.Z.clone(),
    el.X.clone()
      .multiplyScalar(-0.9)
      .add(V(0, -0.6, 0)),
    abraza * (1 - suelta),
    0.2,
  );
  // después del sape: las dos manos arriba, "yo no fui"
  if (suelta > 0)
    for (const s of [1, -1])
      el.apoyar(
        s,
        el
          .pos('Spine2')
          .addScaledVector(el.X, s * 0.3)
          .addScaledVector(el.Z, 0.24)
          .add(V(0, 0.2, 0)),
        V(0, 1, 0).addScaledVector(el.X, s * 0.12),
        el.Z.clone(),
        el.X.clone()
          .multiplyScalar(s)
          .add(V(0, -0.9, 0)),
        suelta,
        0.06,
      );
  // --- manos de ella: una en la mejilla de él, la otra por atrás del cuello ---
  const cu = el.pos('Neck'),
    cz = el.pos('Head'),
    mj = el.pos('MJaw');
  ella.apoyar(
    -1,
    mj
      .clone()
      .addScaledVector(el.X, 0.085)
      .addScaledVector(el.Z, 0.0)
      .add(V(0, 0.005, 0)),
    V(0, 0.8, 0).addScaledVector(el.Z, -0.6),
    el.X.clone().multiplyScalar(-1),
    ella.X.clone()
      .multiplyScalar(-0.75)
      .add(V(0, -0.65, 0)),
    sua(0.6, 1.5, t) * (1 - sua(SAPE - 0.05, SAPE + 0.3, t)),
    0.1,
  );
  // la izquierda acaricia la nuca… y es la que después toma impulso, pega y termina en la cintura
  const air = impulso * (1 - pega),
    rebota = sua(SAPE, SAPE + 0.16, t) * (1 - sua(SAPE + 0.16, SAPE + 0.4, t));
  ella.apoyar(
    1,
    cu
      .clone()
      .lerp(cz, 0.45 + 0.4 * ab)
      .addScaledVector(el.Z, -0.075 - 0.02 * ab + 0.2 * air - 0.05 * rebota)
      .addScaledVector(el.X, -0.01 - 0.36 * air - 0.07 * rebota)
      .add(V(0, 0.06 * pega + 0.2 * air + 0.05 * rebota, 0)),
    el.X.clone()
      .multiplyScalar(0.95 * (1 - air))
      .add(V(0, 0.25 + 0.7 * air, 0))
      .addScaledVector(el.Z, -0.35 * air),
    el.Z.clone()
      .multiplyScalar(1 - 0.8 * air)
      .addScaledVector(el.X, air),
    ella.X.clone().add(V(0, 0.12 - 0.5 * air, 0)),
    abraza * (1 - reta),
    0.25 - 0.18 * impulso,
  );
  if (reta > 0) {
    // brazo en jarra y dedito que dice que no
    ella.apoyar(
      1,
      ella
        .pos('Spine')
        .addScaledVector(ella.X, 0.175)
        .addScaledVector(ella.Z, 0.02)
        .add(V(0, -0.02, 0)),
      ella.Z.clone()
        .multiplyScalar(0.8)
        .add(V(0, -0.5, 0)),
      ella.X.clone().multiplyScalar(-1),
      ella.X.clone()
        .add(V(0, 0.1, 0))
        .addScaledVector(ella.Z, -0.35),
      reta,
      0.3,
    );
    const no = Math.sin((t - SAPE) * 10.5) * 0.3 * (1 - sua(DURA - 1.2, DURA - 0.5, t));
    ella.apoyar(
      -1,
      ella
        .pos('Spine2')
        .addScaledVector(ella.X, -0.16 + no * 0.09)
        .addScaledVector(ella.Z, 0.3)
        .add(V(0, 0.17, 0)),
      V(0, 1, 0).addScaledVector(ella.X, no),
      ella.Z.clone(),
      ella.X.clone()
        .multiplyScalar(-0.6)
        .add(V(0, -0.9, 0)),
      reta,
      0.95,
      true,
    );
  }
  // --- caras ---
  const cierra = sua(1.0, 1.75, t) * (1 - sua(6.45, 6.95, t)),
    toca = junta * (1 - aire);
  for (const [a, f] of [
    [el, 0],
    [ella, 1.3],
  ]) {
    const c = a.cara;
    const ay = a === el ? sua(SAPE - 0.02, SAPE + 0.05, t) * (1 - sua(SAPE + 0.35, SAPE + 0.7, t)) : 0;
    c.parpado = Math.max(cierra, ay);
    c.sonrisa =
      a === el
        ? 0.75 * (1 - junta) * sua(0, 0.5, t) * (1 - pega) + 0.5 * sua(9.2, 10, t)
        : 0.65 * (1 - junta) * sua(0, 0.5, t) * (1 - epa) + 0.85 * sua(9.3, 10.1, t);
    c.sorpresa = a === el ? 0.8 * suelta * (1 - sua(9.2, 10, t)) : 0.9 * epa * (1 - pega);
    c.enojo = a === el ? 0 : 0.6 * pega * (1 - sua(9.1, 9.8, t));
    c.trompa = toca * (0.55 + 0.25 * Math.sin(t * 2.9 + f));
    c.boca = toca * (0.05 + 0.055 * Math.sin(t * 2.3 + f * 1.7)) + 0.08 * aire * junta;
  }
  return M;
}
