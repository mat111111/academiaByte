// PILOTO: el cuerpo que va en la moto y al volante. Avatar de Microsoft Rocketbox (licencia MIT), casco propio.
// No usa animaciones grabadas para manejar: "cinemática inversa" calcula cada codo y cada rodilla a partir de dónde tienen que estar manos y pies.
import * as T from 'three';
import {patch} from './mats.js';
import {V, malla, almohadon, mv, Lote} from './formas.js';
import {VOLANTE} from './cabina.js';
import {Cara, CABEZA, marcarParpados} from './cara.js';

const _q = new T.Quaternion(),
  _a = new T.Quaternion(),
  _b = new T.Quaternion(),
  _v = new T.Vector3(),
  _m = new T.Matrix4();
export class Piloto {
  constructor(gltf, tex, scene) {
    const g = (this.g = gltf.scene),
      w = (this.w = new T.Group());
    w.add(g);
    scene.add(w);
    g.updateMatrixWorld(true);
    const B = (this.B = {});
    g.traverse(o => {
      if (o.isBone || /^Bip01/.test(o.name)) B[o.name.replace(/^Bip01_?/, '') || 'raiz'] = o;
    });
    const alto = new T.Vector3().setFromMatrixPosition(B.Head.matrixWorld).y;
    this.k = (1.78 * 0.905) / alto;
    g.scale.multiplyScalar(this.k);
    const cl = (this.corte = {value: 0, t: 'float'}),
      M = {
        body: patch(
          new T.MeshStandardMaterial({map: tex.body_color, normalMap: tex.body_normal, roughness: 0.82}),
          'piloto',
          {
            uni: {uCorte: cl},
            vert: 'attribute float aBrazo; varying float vBrazo;',
            begin: 'vBrazo=aBrazo;',
            frag: 'varying float vBrazo;',
            map: 'if(distance(vWP,cameraPosition)<uCorte*mix(1.,.40,smoothstep(.35,.9,vBrazo))) discard;',
          },
        ),
        head: patch(
          new T.MeshStandardMaterial({map: tex.head_color, normalMap: tex.head_normal, roughness: 0.68}),
          'pilcara',
          // el pelo corto está pintado en la misma textura: ahí es opaco, si no el cielo lo vuelve gris
          {
            ...CABEZA,
            rough: 'roughnessFactor=mix(1.,roughnessFactor,smoothstep(.02,.11,dot(diffuseColor.rgb,vec3(.33))));',
          },
        ),
        pelo: patch(
          new T.MeshStandardMaterial({map: tex.opacity_color, alphaTest: 0.36, roughness: 1, color: 0xb8a89c}),
          'pilpelo',
          {},
        ),
      };
    this.ms = [];
    this.pelo = [];
    g.traverse(m => {
      if (!m.isSkinnedMesh) return;
      const pelo = /opacity/.test(m.material.name),
        h = pelo || /head/.test(m.material.name);
      m.material = pelo ? M.pelo : h ? M.head : M.body;
      if (pelo) this.pelo.push(m);
      else if (h) marcarParpados(m);
      m.castShadow = m.receiveShadow = true;
      m.frustumCulled = false;
      m.userData.cabeza = h;
      this.ms.push(m);
      // cuánto pertenece cada vértice al brazo: el recorte de primera persona saca el cuello, no las mangas
      const br = m.skeleton.bones.map(b => (/Arm|Hand|Finger/i.test(b.name) ? 1 : 0)),
        I = m.geometry.attributes.skinIndex,
        W = m.geometry.attributes.skinWeight,
        A = new Float32Array(I.count);
      for (let i = 0; i < I.count; i++) {
        let s = 0;
        for (let j = 0; j < 4; j++) s += br[I.getComponent(i, j)] * W.getComponent(i, j);
        A[i] = s;
      }
      m.geometry.setAttribute('aBrazo', new T.BufferAttribute(A, 1));
    });
    this.reposo = Object.values(B).map(b => [b, b.position.clone(), b.quaternion.clone()]);
    w.updateMatrixWorld(true);
    this.cara = new Cara(B);
    this.pelvis0 = this.pos('Pelvis');
    this.cab0 = B.Head.getWorldQuaternion(new T.Quaternion()).invert();
    this.mix = new T.AnimationMixer(g);
    const clip = n => this.mix.clipAction(gltf.animations.find(a => a.name === n));
    this.camina = clip('walk');
    this.quieto = clip('idle');
    this.anda = 0;
    // --- casco integral: cáscara, visor espejado y sello de goma ---
    const L = new Lote(),
      R = (az, el, o = 0) => {
        const ce = Math.cos(el),
          se = Math.sin(el),
          f = Math.cos(az);
        let rx = 0.128 + o,
          ry = 0.142 + o,
          rz = 0.15 + o;
        const m = Math.exp(-(((el + 0.62) / 0.34) ** 2)) * Math.max(0, f) ** 2 * 0.03;
        return [
          Math.sin(az) * ce * rx * (1 - 0.05 * Math.max(0, -se)),
          se * ry,
          (f * ce * rz + m * 1.0) * (f < 0 ? 0.98 : 1),
        ];
      };
    const sup = (a0, a1, e0, e1, nu, nv, o, c, k = 'casco') =>
      L.put(
        'c',
        k,
        malla((u, v) => R(a0 + (a1 - a0) * u, e0 + (e1 - e0) * v, o), nu, nv),
        c,
      );
    const BL = [0.62, 0.62, 0.6],
      GR = [0.022, 0.023, 0.026],
      RJ = [0.3, 0.012, 0.014],
      PI = Math.PI;
    sup(-PI, PI, 0.62, 1.5707, 64, 16, 0, BL);
    sup(-PI, PI, 0.44, 0.62, 64, 4, 0, GR);
    sup(1.3, 2 * PI - 1.3, -0.3, 0.44, 44, 14, 0, BL);
    sup(-PI, PI, -0.62, -0.3, 64, 7, 0, BL);
    sup(-PI, PI, -0.8, -0.62, 64, 4, 0, GR);
    sup(-0.26, 0.26, 0.62, 1.5707, 8, 16, 0.0012, RJ);
    sup(-1.3, 1.3, -0.3, 0.44, 36, 14, 0.0022, [0.012, 0.013, 0.016], 'visor');
    for (const e of [-0.3, 0.44])
      L.put(
        'c',
        'goma',
        malla(
          (u, v) => {
            const a = v * 6.283,
              p = R(-1.32 + 2.64 * u, e + 0.018 * Math.sin(a), 0.003 * Math.cos(a) + 0.002);
            return p;
          },
          40,
          6,
        ),
        [0.012, 0.012, 0.012],
      );
    for (const s of [-1, 1]) {
      L.put(
        'c',
        'goma',
        mv(almohadon(0.012, 0.05, 0.05, null, [4, 8, 8], 3), [s * 0.126, 0.012, 0.03]),
        [0.05, 0.05, 0.052],
      );
      for (let i = 0; i < 3; i++)
        L.put(
          'c',
          'goma',
          mv(
            almohadon(0.02, 0.006, 0.01, null, [4, 3, 3], 4),
            [s * (0.022 + i * 0.018), -0.075 - i * 0.001, 0.168 - i * 0.01],
            [0, s * 0.35, 0],
          ),
          [0.012, 0.012, 0.012],
        );
    }
    this.casco = new T.Group();
    const SM = o => new T.MeshPhysicalMaterial({vertexColors: true, side: T.DoubleSide, ...o});
    this.cm = {
      casco: SM({roughness: 0.3, clearcoat: 1, clearcoatRoughness: 0.04}),
      visor: SM({roughness: 0.06, metalness: 0.55}),
      goma: SM({roughness: 0.85}),
    };
    L.montar('c', this.cm, this.casco);
    scene.add(this.casco);
    this.ojos = new T.Vector3();
    this.ver(false);
  }
  pos(n, v = new T.Vector3()) {
    return v.setFromMatrixPosition(this.B[n].matrixWorld);
  }
  ver(on) {
    this.w.visible = on;
    this.casco.visible = on;
    for (const m of this.pelo) m.visible = false; // adentro del casco no entra: asomaría por la cáscara
  }
  sinCasco() {
    this.casco.visible = false;
    for (const m of this.pelo) m.visible = true;
  }
  // en primera persona la cabeza no se dibuja en pantalla, pero sigue haciendo sombra
  cabeza(on) {
    if (this.cv === on) return;
    this.cv = on;
    this.corte.value = on ? 0 : 0.36; // en primera persona se recorta el cuello de la campera, que quedaría delante de los ojos
    for (const m of this.ms) if (m.userData.cabeza) m.material.colorWrite = m.material.depthWrite = on;
    for (const k in this.cm) {
      this.cm[k].colorWrite = this.cm[k].depthWrite = on;
    }
  }
  cuerpo(on) {
    if (this.bv === on) return;
    this.bv = on;
    for (const m of this.ms) if (!m.userData.cabeza) m.material.colorWrite = m.material.depthWrite = on;
  }
  // gira un hueso en coordenadas del mundo y actualiza lo que cuelga de él
  giro(b, q) {
    b.parent.getWorldQuaternion(_a);
    b.getWorldQuaternion(_b).premultiply(q);
    b.quaternion.copy(_a.invert().multiply(_b));
    b.updateMatrixWorld(true);
  }
  eje(b, ax, an) {
    this.giro(b, _q.setFromAxisAngle(ax, an));
  }
  apunta(b, hijo, obj) {
    const p = _v.setFromMatrixPosition(b.matrixWorld).clone(),
      a = new T.Vector3().setFromMatrixPosition(hijo.matrixWorld).sub(p).normalize(),
      c = obj.clone().sub(p).normalize();
    this.giro(b, new T.Quaternion().setFromUnitVectors(a, c));
  }
  // dos huesos (muslo-pierna o brazo-antebrazo): con los tres lados del triángulo sale la posición de la rodilla o el codo
  dos(a, b, c, obj, polo) {
    const A = this.pos(a),
      B_ = this.pos(b),
      C = this.pos(c),
      la = A.distanceTo(B_),
      lb = B_.distanceTo(C),
      d = obj.clone().sub(A);
    let l = d.length();
    const mx = (la + lb) * 0.998;
    if (l > mx) {
      d.multiplyScalar(mx / l);
      l = mx;
    }
    d.normalize();
    const k = Math.min(1, Math.max(-1, (la * la + l * l - lb * lb) / (2 * la * l))),
      p = polo.clone().addScaledVector(d, -polo.dot(d)).normalize(),
      m = A.clone()
        .addScaledVector(d, la * k)
        .addScaledVector(p, la * Math.sqrt(1 - k * k));
    this.apunta(this.B[a], this.B[b], m);
    this.apunta(this.B[b], this.B[c], A.clone().addScaledVector(d, l));
  }
  // mano agarrada a un caño: C centro del agarre, K del índice al meñique, F hacia dónde apuntan los nudillos
  mano(s, C, K, F, polo, cierre = 1) {
    const L = s > 0 ? 'L' : 'R',
      f = F.clone().addScaledVector(K, -F.dot(K)).normalize(),
      N = K.clone().cross(f).multiplyScalar(s).normalize();
    const mu = C.clone().addScaledVector(f, -0.088).addScaledVector(N, -0.03);
    this.dos(L + '_UpperArm', L + '_Forearm', L + '_Hand', mu, polo);
    const h = this.B[L + '_Hand'],
      p = this.pos(L + '_Hand'),
      f0 = this.pos(L + '_Finger2')
        .sub(p)
        .normalize(),
      k0 = this.pos(L + '_Finger4').sub(this.pos(L + '_Finger1'));
    k0.addScaledVector(f0, -k0.dot(f0)).normalize();
    const n0 = k0.clone().cross(f0),
      n1 = K.clone().cross(f);
    const q0 = new T.Quaternion().setFromRotationMatrix(new T.Matrix4().makeBasis(k0, f0, n0)),
      q1 = new T.Quaternion().setFromRotationMatrix(
        new T.Matrix4().makeBasis(K.clone().normalize(), f, n1.normalize()),
      );
    this.giro(h, q1.multiply(q0.invert()));
    const ax = f.clone().cross(N).normalize();
    for (const [d, c] of [
      ['1', [0.62, 1.05, 0.75]],
      ['2', [0.7, 1.1, 0.8]],
      ['3', [0.74, 1.12, 0.8]],
      ['4', [0.78, 1.1, 0.8]],
    ])
      ['', '1', '2'].forEach((e, i) => this.eje(this.B[L + '_Finger' + d + e], ax, c[i] * cierre));
    // pulgar: cruza por abajo del puño
    const t = this.B[L + '_Finger0'];
    this.eje(t, f, -s * 0.55 * cierre * (ax.dot(K) > 0 ? 1 : -1) * (s > 0 ? 1 : -1));
    this.eje(this.B[L + '_Finger01'], ax, 0.35 * cierre);
    this.eje(this.B[L + '_Finger02'], ax, 0.45 * cierre);
  }
  base(marco) {
    this.pone = 'fija';
    for (const [b, p, q] of this.reposo) {
      b.position.copy(p);
      b.quaternion.copy(q);
    }
    marco.updateWorldMatrix(true, false);
    marco.matrixWorld.decompose(this.w.position, this.w.quaternion, _v);
    this.w.scale.setScalar(1);
    this.g.position.set(0, 0, 0);
    this.w.updateMatrixWorld(true);
  }
  sentar(P, tilt) {
    this.g.position.copy(P).sub(this.pelvis0);
    this.w.updateMatrixWorld(true);
    this.eje(this.B.Pelvis, this.X, tilt);
  }
  ejes() {
    this.X = new T.Vector3(1, 0, 0).applyQuaternion(this.w.quaternion);
    this.Y = new T.Vector3(0, 1, 0).applyQuaternion(this.w.quaternion);
    this.Z = new T.Vector3(0, 0, 1).applyQuaternion(this.w.quaternion);
  }
  loc(x, y, z) {
    return V(x, y, z).applyMatrix4(this.w.matrixWorld);
  }
  dir(x, y, z) {
    return V(x, y, z).applyQuaternion(this.w.quaternion);
  }
  ponerCasco() {
    const h = this.B.Head;
    h.getWorldQuaternion(_q).multiply(this.cab0);
    const p = this.pos('Head');
    this.casco.quaternion.copy(_q);
    this.casco.position.copy(p).add(V(0, 0.085, 0.022).applyQuaternion(_q));
    this.ojos.copy(p).add(V(0, 0.098, 0.1).applyQuaternion(_q));
  }
  // --- arriba de la moto: torso apenas volcado, rodillas contra el tanque, la cabeza busca quedar horizontal en las curvas ---
  enMoto(m, t, mira = 0) {
    this.base(m.chas);
    m.dir.updateWorldMatrix(true, false);
    this.ejes();
    const f = m.f,
      ac = Math.max(-1, Math.min(1, f.ax / 8)),
      par = f.parada;
    this.sentar(V(0, 0.918 + 0.004 * Math.sin(t * 1.6), -0.285 - 0.02 * ac), 0.3 - 0.05 * ac);
    this.eje(this.B.Spine, this.X, 0.06);
    this.eje(this.B.Spine1, this.X, 0.05 - 0.03 * ac);
    this.eje(this.B.Spine2, this.X, 0.03);
    this.eje(this.B.Spine1, this.Z, -f.in * 0.1);
    this.eje(this.B.Neck, this.X, -0.18);
    this.eje(this.B.Head, this.X, -0.18);
    this.eje(this.B.Head, this.Z, f.in * 0.42);
    this.eje(this.B.Head, this.Y, mira + f.man * 0.5 + f.in * 0.22);
    for (const s of [1, -1]) {
      const L = s > 0 ? 'L' : 'R',
        baja = s > 0 ? par : 0,
        A = this.loc(s * 0.182, 0.492, -0.345).lerp(this.loc(s * 0.36, 0.105, -0.1), baja);
      this.dos(L + '_Thigh', L + '_Calf', L + '_Foot', A, this.dir(s * (0.1 + 0.35 * baja), 0.25, 1));
      this.apunta(
        this.B[L + '_Foot'],
        this.B[L + '_Toe0'],
        A.clone().add(this.dir(s * (0.03 + 0.05 * baja), -0.05 - 0.02 * (1 - baja), 0.14)),
      );
      const D = m.dir.matrixWorld,
        c = V(s * 0.33, 1.0815, 0.2535).applyMatrix4(D),
        K = V(s * 0.13, -0.0185, -0.066)
          .normalize()
          .transformDirection(D),
        F = this.dir(0, -0.3, 1).normalize();
      this.mano(s, c, K, F, this.dir(s * 0.85, -0.45, -0.35));
    }
    this.ponerCasco();
  }
  // --- al volante: manos a las diez y diez que acompañan el giro ---
  enAuto(car) {
    this.base(car.body); // Las manos acompañan el volante hasta 65 grados; de ahí en más el aro se desliza entre los dedos, como al estacionar.
    // Se actualiza la posición del volante en este mismo cuadro: con la del anterior, a 40 km/h las manos quedarían 18 cm atrás.
    const G = car.cab.giro,
      gz = G.rotation.z;
    G.rotation.z = Math.max(-1.13, Math.min(1.13, gz));
    G.updateWorldMatrix(true, false);
    const M = G.matrixWorld.clone();
    G.rotation.z = gz;
    G.updateWorldMatrix(true, true);
    this.ejes();
    // cada vehículo tiene el asiento a otra altura: en el sedán se va más acostado
    const o = car.ojo,
      dy = o.y - 1.425,
      bajo = dy < -0.1;
    this.sentar(V(o.x, 0.8 + dy - (bajo ? 0.07 : 0), -0.215 + (bajo ? 0.05 : 0)), bajo ? -0.42 : -0.3);
    this.eje(this.B.Spine, this.X, 0.03);
    this.eje(this.B.Spine1, this.X, 0.05);
    this.eje(this.B.Neck, this.X, 0.1);
    this.eje(this.B.Head, this.X, 0.12);
    for (const s of [1, -1]) {
      const L = s > 0 ? 'L' : 'R',
        A = this.loc(o.x + s * 0.13, bajo ? 0.35 + Math.min(0, dy + 0.26) * 0.8 : 0.455 + dy, bajo ? 0.68 : 0.62);
      this.dos(L + '_Thigh', L + '_Calf', L + '_Foot', A, this.dir(s * 0.22, 1, 0.35));
      this.apunta(this.B[L + '_Foot'], this.B[L + '_Toe0'], A.clone().add(this.dir(0, -0.02, 0.14)));
      const an = 1.22,
        x = -s * Math.sin(an) * VOLANTE.r,
        y = Math.cos(an) * VOLANTE.r,
        c = V(x, y, 0).applyMatrix4(M),
        K = V(0, 0, 0);
      K.set(-s * Math.cos(an), -Math.sin(an), 0).transformDirection(M);
      const F = V(-s * 0.35 * Math.sin(an), 0.1, -1).transformDirection(M);
      this.mano(s, c, K, F, this.dir(s * 0.75, -0.8, -0.1), 0.92);
    }
    this.ponerCasco();
  }
  // --- por el aire: brazos y piernas sueltos que se sacuden; en el piso queda boca arriba y se incorpora ---
  enVuelo(v) {
    const m = (this.aire ??= new T.Object3D()),
      q = new T.Quaternion().setFromEuler(new T.Euler(v.giro, v.yaw, v.lado, 'YXZ'));
    m.quaternion.copy(q);
    m.position.copy(v.p);
    m.updateMatrixWorld(true);
    this.base(m);
    this.ejes();
    const t = v.t,
      a = v.piso ? 0.25 : 1,
      s1 = Math.sin(t * 9),
      s2 = Math.sin(t * 7.3 + 1);
    this.sentar(V(0, 0, 0), 0);
    this.eje(this.B.Spine1, this.X, 0.12 * a * s2);
    this.eje(this.B.Neck, this.X, 0.15 * a * s1);
    for (const s of [1, -1]) {
      const L = s > 0 ? 'L' : 'R',
        k = s > 0 ? s1 : s2;
      this.eje(this.B[L + '_UpperArm'], this.Z, s * (0.35 + 0.35 * a * k));
      this.eje(this.B[L + '_UpperArm'], this.X, -0.7 * a * (1 + 0.5 * k));
      this.eje(this.B[L + '_Forearm'], this.X, -0.45 - 0.5 * a * (1 + k) * 0.5);
      this.eje(this.B[L + '_Thigh'], this.X, -(0.25 + 0.65 * a * (0.5 - 0.5 * k)));
      this.eje(this.B[L + '_Thigh'], this.Z, s * 0.14);
      this.eje(this.B[L + '_Calf'], this.X, 0.35 + 0.8 * a * (0.5 + 0.5 * k));
    }
    this.ponerCasco();
  }
  // --- a pie: solo su sombra y su cuerpo visto desde afuera ---
  aPie(x, y, z, yaw, v, dt) {
    if (this.pone !== 'pie') {
      // viene de manejar o de volar, con poses calculadas: las animaciones arrancan otra vez desde el cuerpo en reposo
      this.pone = 'pie';
      this.mix.stopAllAction();
      for (const [b, p, q] of this.reposo) {
        b.position.copy(p);
        b.quaternion.copy(q);
      }
      this.camina.play();
      this.quieto.play();
    } else this.act?.limpiar();
    this.anda += ((Math.abs(v) > 0.15 ? 1 : 0) - this.anda) * Math.min(1, dt * 7);
    this.camina.setEffectiveWeight(this.anda);
    this.quieto.setEffectiveWeight(1 - this.anda);
    this.camina.setEffectiveTimeScale(v / 1.16);
    this.mix.update(dt);
    this.g.position.set(0, 0, 0);
    this.w.position.set(x, y, z);
    this.w.rotation.set(0, yaw, 0);
    this.w.updateMatrixWorld(true);
    this.cara.update(dt);
    this.sinCasco();
  }
}
export async function cargarPiloto(L, scene, tick) {
  const tl = new T.TextureLoader(),
    b64 = atob((await import('../a/p4.js')).default),
    b = new Uint8Array(b64.length);
  for (let i = 0; i < b64.length; i++) b[i] = b64.charCodeAt(i);
  const tex = {};
  await Promise.all(
    ['body_color', 'body_normal', 'head_color', 'head_normal', 'opacity_color'].map(async k => {
      const t = await tl.loadAsync(`a/p4_${k}.webp`);
      if (/color/.test(k)) t.colorSpace = T.SRGBColorSpace;
      t.anisotropy = 8;
      tex[k] = t;
    }),
  );
  const p = new Piloto(await L.parseAsync(b.buffer, ''), tex, scene);
  tick?.();
  return p;
}
