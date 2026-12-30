// CARA: gestos hechos moviendo los huesitos de la cara (párpados, comisuras, cejas, mandíbula). Todo se mide desde la cara en reposo,
// así nunca se acumula nada: cada cuadro es "posición de reposo + cuánto de cada gesto".
import * as T from 'three';
import {PIEL} from './mats.js';

const lim = (x, a, b) => Math.min(b, Math.max(a, x));
// El párpado abierto está plegado hacia adentro. Al bajar, los puntos se mueven pero sus "normales" (hacia dónde mira cada pedacito de piel)
// siguen apuntando como antes, y el ojo cerrado queda en sombra, como si estuviera abierto. Acá se marca qué puntos son párpado,
// y en esos la orientación se saca de la forma real que quedó en pantalla.
export const CABEZA = {
  // la ceja le hace sombra al párpado: en primer plano recibe más luz de relleno que el resto, para que se lea cerrado
  end: PIEL + '\nreflectedLight.indirectDiffuse+=uRell*3.2*clamp(vPar*1.5,0.,1.)*diffuseColor.rgb*vec3(1.,.93,.86);',
  vert: 'attribute float aPar; varying float vPar;',
  begin: 'vPar=aPar;',
  frag: 'varying float vPar;',
  normal:
    '{ vec3 fp=normalize(cross(dFdx(vViewPosition),dFdy(vViewPosition))); normal=normalize(mix(normal,fp,.9*clamp(vPar*1.5,0.,1.))); }',
};
export function marcarParpados(m) {
  const es = m.skeleton.bones.map(b => (/EyeBlink/.test(b.name) ? 1 : 0)),
    I = m.geometry.attributes.skinIndex,
    W = m.geometry.attributes.skinWeight,
    A = new Float32Array(I.count);
  for (let i = 0; i < I.count; i++) for (let j = 0; j < 4; j++) A[i] += es[I.getComponent(i, j)] * W.getComponent(i, j);
  m.geometry.setAttribute('aPar', new T.BufferAttribute(A, 1));
}
export class Cara {
  // B: huesos por nombre (sin el prefijo Bip01_). Se construye con el modelo derecho y en reposo, mirando a +z
  constructor(B) {
    this.H = {};
    const m = new T.Matrix4();
    for (const n of [
      'LEyeBlinkTop',
      'REyeBlinkTop',
      'LEyeBlinkBottom',
      'REyeBlinkBottom',
      'LMouthCorner',
      'RMouthCorner',
      'MUpperLip',
      'MBottomLip',
      'LCheek',
      'RCheek',
      'LInnerEyebrow',
      'RInnerEyebrow',
      'LOuterEyebrow',
      'ROuterEyebrow',
      'MMiddleEyebrow',
      'LUpperlip',
      'RUpperlip',
      'LMouthBottom',
      'RMouthBottom',
    ]) {
      const b = B[n];
      if (!b) continue;
      // un milímetro hacia el costado, hacia arriba y hacia adelante, traducido a las unidades del hueso padre
      m.copy(b.parent.matrixWorld).invert();
      const o = new T.Vector3().setFromMatrixPosition(m),
        eje = (x, y, z) => new T.Vector3(x, y, z).applyMatrix4(m).sub(o);
      this.H[n] = {b, p: b.position.clone(), x: eje(0.001, 0, 0), y: eje(0, 0.001, 0), z: eje(0, 0, 0.001)};
    }
    // cuánto tiene que bajar el párpado para cerrar: depende de la abertura de cada ojo
    const y = n => (B[n] ? new T.Vector3().setFromMatrixPosition(B[n].matrixWorld).y * 1000 : 0);
    this.ojo = lim((y('LEyeBlinkTop') - y('LEyeBlinkBottom')) * 0.82, 5, 13);
    const J = B.MJaw;
    if (J) {
      const q = J.parent.getWorldQuaternion(new T.Quaternion()).invert();
      this.J = {b: J, q: J.quaternion.clone(), eje: new T.Vector3(1, 0, 0).applyQuaternion(q)};
    }
    // gestos de 0 a 1
    this.parpado = 0;
    this.sonrisa = 0;
    this.trompa = 0; // labios hacia adelante
    this.boca = 0; // apertura de la mandíbula
    this.sorpresa = 0;
    this.enojo = 0;
    this.habla = 0; // segundos que le quedan hablando
    this.relax = 0.16; // párpado apenas caído: con el ojo abierto del todo la mirada queda de susto
    this.prox = 1 + Math.random() * 4;
    this.guino = 0;
    this.t = Math.random() * 9;
  }
  update(dt) {
    this.t += dt;
    this.prox -= dt;
    if (this.prox < 0) {
      this.guino = 0.17;
      this.prox = Math.random() < 0.18 ? 0.28 : 1.8 + Math.random() * 4.2;
    }
    this.guino = Math.max(0, this.guino - dt);
    this.habla = Math.max(0, this.habla - dt);
    const H = this.H,
      pestaneo = this.guino > 0 ? Math.sin((1 - this.guino / 0.17) * Math.PI) : 0,
      c = Math.max(lim(this.parpado, 0, 1), pestaneo, this.relax * (1 - this.sorpresa) + 0.12 * this.sonrisa),
      s = this.sonrisa,
      t = this.trompa,
      a = this.sorpresa,
      e = this.enojo,
      pon = (n, x, y, z) => {
        const h = H[n];
        if (h) h.b.position.copy(h.p).addScaledVector(h.x, x).addScaledVector(h.y, y).addScaledVector(h.z, z);
      };
    for (const [L, g] of [
      ['L', 1],
      ['R', -1],
    ]) {
      pon(L + 'EyeBlinkTop', 0, -this.ojo * c + 1.2 * a, 0.9 * c);
      pon(L + 'EyeBlinkBottom', 0, this.ojo * 0.2 * c * c + 0.8 * s, 0);
      pon(L + 'MouthCorner', g * (3.4 * s - 5.5 * t), 5.6 * s + 0.4 * t, -1.8 * s + 3.4 * t);
      pon(L + 'Cheek', g * 0.8 * s, 3 * s, 1.6 * s);
      pon(L + 'InnerEyebrow', 0, 3 * a - 6 * e + 0.8 * s, 0);
      pon(L + 'OuterEyebrow', 0, 3.2 * a, 0);
      pon(L + 'Upperlip', -g * 1.6 * t, 0.6 * s, 2.6 * t - 0.6 * s);
      pon(L + 'MouthBottom', -g * 1.6 * t, 0.4 * s, 2.4 * t - 0.6 * s);
    }
    pon('MUpperLip', 0, 0, 3.2 * t - 0.6 * s);
    pon('MBottomLip', 0, 0, 3 * t - 0.6 * s);
    pon('MMiddleEyebrow', 0, 2 * a - 6 * e, 0);
    if (this.J) {
      const h =
        this.habla > 0.15 ? Math.max(0, Math.sin(this.t * 17) * 0.6 + Math.sin(this.t * 29) * 0.4) * 0.13 + 0.03 : 0;
      this.J.b.quaternion.setFromAxisAngle(this.J.eje, Math.max(h, 0.3 * this.boca, 0.12 * a)).multiply(this.J.q);
    }
  }
}
