// PERSONAS: tres chicas en la vereda. Cuerpo, caminata y espera reales (Microsoft Rocketbox, licencia MIT).
import * as T from 'three';
import {patch} from './mats.js';
import {col, groundY} from './world.js';

// piel: la luz entra y se difunde, por eso el borde de la sombra tira a rojo; "mask" detecta la piel por su color
const SKIN = `{ vec3 k=diffuseColor.rgb; float mask=smoothstep(.10,.30,(k.r-k.b)/max(k.r,.02))*smoothstep(.08,.22,k.r)*step(k.g,k.r); vec3 sv=normalize((viewMatrix*vec4(uSunDir,0.)).xyz); float nl=dot(geometryNormal,sv);
  reflectedLight.directDiffuse+=gSunVis*uSunCol*k*vec3(.10,.022,.010)*mask*smoothstep(-.45,.05,nl)*(1.-smoothstep(.05,.55,nl)); }`;

export class Person {
  constructor(gltf, tex, scene, o) {
    Object.assign(this, o);
    const g = (this.g = gltf.scene);
    const std = (c, n, x = {}) => new T.MeshStandardMaterial({map: c, normalMap: n, roughness: 0.8, ...x});
    const M = {
      body: patch(std(tex.body_color, tex.body_normal), 'pbody', {end: SKIN}),
      head: patch(std(tex.head_color, tex.head_normal, {roughness: 0.55}), 'phead', {end: SKIN}),
      opacity: std(tex.opacity_color, null, {alphaTest: 0.36, side: T.DoubleSide, roughness: 0.52}),
    };
    g.traverse(m => {
      if (!m.isSkinnedMesh) return;
      m.material = M[/opacity/.test(m.material.name) ? 'opacity' : /head/.test(m.material.name) ? 'head' : 'body'];
      m.castShadow = m.receiveShadow = true;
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
    this.c = {x: this.x, z: this.z, r: 0.32};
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
  update(dt, obs) {
    if (this.still === undefined) {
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
  }
}

const WHO = [
  ['p1', {h: 1.7, paso: 1.63, x: -6.35, lane: -6.35, z: 13.0, z0: -54, z1: 16.0, dir: -1, t0: 0.3}],
  ['p2', {h: 1.67, paso: 1.384, x: 6.7, lane: 6.7, z: -15, z0: -54, z1: 136, dir: 1}],
  ['p3', {h: 1.66, paso: 1.297, x: -7.25, z: 0.25, still: 1.35, tel: [0.09, 0.03, 0.02]}],
];
export async function loadPeople(L, scene, tick) {
  const tl = new T.TextureLoader(),
    dec = async n => {
      const t = atob((await import('../a/' + n + '.js')).default),
        b = new Uint8Array(t.length);
      for (let i = 0; i < t.length; i++) b[i] = t.charCodeAt(i);
      return L.parseAsync(b.buffer, '');
    };
  return Promise.all(
    WHO.map(async ([n, o]) => {
      const tex = {};
      await Promise.all(
        ['body_color', 'body_normal', 'head_color', 'head_normal', 'opacity_color'].map(async k => {
          const t = await tl.loadAsync(`a/${n}_${k}.webp`);
          if (/color/.test(k)) t.colorSpace = T.SRGBColorSpace;
          t.anisotropy = 8;
          tex[k] = t;
        }),
      );
      const w = new Person(await dec(n), tex, scene, o);
      w.update(0.01, []);
      tick();
      return w;
    }),
  );
}
