// PLANTAS: árboles, pasto hoja por hoja, cercos, macetas y hojas caídas. Todo instanciado y movido por el viento en el shader.
import * as T from 'three';
import {TEX, MAT, patch} from './mats.js';
import {lawns, bushes, pots, climbers, palms, col, R, rr, extra} from './world.js';
import {U} from './render.js';

const WIND = `float wt=uTime*1.3; `;
// Nivel de detalle continuo: a 20 m se dibujan todas las hojas; a 110 m, tres de cada diez pero más grandes. La cuenta la hacen igual la placa y el procesador.
const LOD = d => `mix(1.,.30,smoothstep(20.,110.,${d}))`,
  lodN = d => {
    const t = Math.min(1, Math.max(0, (d - 20) / 90));
    return 1 - 0.7 * t * t * (3 - 2 * t);
  };
const conCentro = (g, porCarta = 4) => {
  const p = g.attributes.position,
    n = p.count,
    a = new Float32Array(n * 4),
    N = n / porCarta;
  for (let c = 0; c < N; c++) {
    let x = 0,
      y = 0,
      z = 0;
    for (let j = 0; j < porCarta; j++) {
      const i = c * porCarta + j;
      x += p.getX(i);
      y += p.getY(i);
      z += p.getZ(i);
    }
    x /= porCarta;
    y /= porCarta;
    z /= porCarta;
    for (let j = 0; j < porCarta; j++) {
      const i = c * porCarta + j;
      a.set([p.getX(i) - x, p.getY(i) - y, p.getZ(i) - z, c / N], i * 4);
    }
  }
  g.setAttribute('aO', new T.BufferAttribute(a, 4));
  return g;
};
const parcial = g => {
  const q = new T.BufferGeometry();
  q.index = g.index;
  for (const k in g.attributes) q.attributes[k] = g.attributes[k];
  return q;
}; // misma memoria de video, otro recorte
export const LODS = []; // {m, n, tipo}: main.js pide el recorte según la distancia
export function detalle(cam, q) {
  for (const l of LODS) {
    const s = l.m.boundingSphere,
      d = Math.max(0, s.center.distanceTo(cam) - s.radius);
    if (l.tipo === 'hoja') l.m.geometry.setDrawRange(0, Math.floor((l.n / 6) * lodN(d) * q.leaf) * 6);
    else if (l.tipo === 'tronco')
      l.m.geometry.setDrawRange(0, Math.floor((l.n / 3) * (d < 22 ? 1 : d < 55 ? 0.45 : 0.16)) * 3);
    else l.m.visible = d < l.max;
  }
}
export function detalleTotal() {
  for (const l of LODS) {
    l.m.visible = true;
    l.m.geometry.setDrawRange(0, l.n);
  }
}
// luz que atraviesa la hoja: a contraluz las hojas brillan en verde-amarillo
const TRANS = k =>
  `{ vec3 sv=normalize((viewMatrix*vec4(uSunDir,0.)).xyz); float back=saturate(dot(-geometryNormal,sv)*.6+.4)*pow(saturate(dot(-geometryViewDir,sv)*.5+.5),2.); reflectedLight.directDiffuse+=gSunVis*uSunCol*diffuseColor.rgb*vec3(1.25,1.15,.38)*back*${k}; reflectedLight.indirectSpecular*=.30; reflectedLight.directSpecular*=.30; }`;
function leafMat(tex, color, key, k = 0.22) {
  const m = new T.MeshStandardMaterial({
    map: TEX[tex],
    color,
    alphaTest: 0.42,
    side: T.DoubleSide,
    roughness: 0.55,
    vertexColors: true,
    envMapIntensity: 0.85,
    shadowSide: T.DoubleSide,
  });
  m.alphaToCoverage = true;
  return patch(m, 'leaf' + key, {
    vert: 'attribute vec4 aO; varying float vOcc;varying float vRnd;',
    begin: `vOcc=color.r; vRnd=color.b; ${WIND}
     #ifdef USE_INSTANCING
     { float fr_=${LOD('distance((modelMatrix*instanceMatrix[3]).xyz,cameraPosition)')}; transformed+=aO.xyz*(aO.w>fr_?-1.:1./sqrt(fr_)-1.); }
     #endif
     #ifdef USE_INSTANCING
     float ph=instanceMatrix[3].x*.7+instanceMatrix[3].z*.5;
     #else
     float ph=0.;
     #endif
     float sw=color.g*.05+transformed.y*.004; transformed.x+=sin(wt+ph+position.y*1.7+position.z*2.)*sw; transformed.z+=cos(wt*.83+ph+position.x*2.1)*sw; transformed.y+=sin(wt*2.7+position.x*7.+position.z*5.)*color.g*.012;`,
    map: `float lod=max(0.,log2(max(length(dFdx(vMapUv)),length(dFdy(vMapUv)))*512.)); diffuseColor.a*=1.+lod*.22;`,
    noflip: true,
    end: TRANS(k),
  });
}
const occ = m => {
  const o = m.onBeforeCompile;
  m.onBeforeCompile = s => {
    o(s);
    s.fragmentShader =
      'varying float vOcc;varying float vRnd;\n' +
      s.fragmentShader
        .replace(
          '#include <color_fragment>',
          `
    #if defined(USE_COLOR)||defined(USE_COLOR_ALPHA)
    diffuseColor.rgb*=vColor.rgb;
    #endif
    diffuseColor.rgb*=mix(vec3(.50,.55,.50),vec3(.98,.88,.74),vRnd)*(.40+.72*vOcc); { float g_=dot(diffuseColor.rgb,vec3(.30,.60,.10)); diffuseColor.rgb=mix(vec3(g_),diffuseColor.rgb,.66)*vec3(1.0,.90,.86); }`,
        )
        .replace(
          '#include <aomap_fragment>',
          '#include <aomap_fragment>\n reflectedLight.indirectDiffuse*=.45+.65*vOcc; reflectedLight.indirectSpecular*=vOcc;',
        );
    // el color de vértice guarda datos (oclusión, rigidez, azar), no color: lo sacamos de la mezcla
    s.vertexShader = s.vertexShader.replace(
      '#include <color_vertex>',
      `vColor=vec4(1.);
    #ifdef USE_INSTANCING_COLOR
    vColor.rgb=instanceColor.rgb;
    #endif`,
    );
  };
  return m;
};

const _m = new T.Matrix4(),
  _q = new T.Quaternion(),
  _e = new T.Euler(),
  _p = new T.Vector3(),
  _s = new T.Vector3(),
  _c = new T.Color();
function inst(geo, mat, list, scene, o = {}) {
  // list: {x,y,z,s:[sx,sy,sz],r:[rx,ry,rz],c:[r,g,b]}
  if (!list.length) return;
  const m = new T.InstancedMesh(geo, mat, list.length);
  list.forEach((l, i) => {
    _q.setFromEuler(_e.set(...(l.r || [0, 0, 0])));
    m.setMatrixAt(i, _m.compose(_p.set(l.x, l.y || 0, l.z), _q, _s.set(...(l.s || [1, 1, 1]))));
    if (l.c) m.setColorAt(i, _c.setRGB(...l.c));
  });
  m.castShadow = o.cast !== false;
  m.receiveShadow = true;
  m.userData.st = 1;
  m.computeBoundingSphere();
  scene.add(m);
  return m;
}

export const TREES = [
  // [tipo, x, z, escala, giro, tinte]
  ['grande', -5.2, 73, 1.5, 0.4, [0.42, 0.52, 0.42]],
  ['horqueta', -5, 67.3, 0.74, 2, [1.15, 1.08, 0.7]],
  ['horqueta', -5, 62.4, 0.86, 1, [1.05, 1.02, 0.62]],
  ['fresno', -5, 33, 0.7, 2.6, [0.74, 0.86, 0.55]],
  ['horqueta', -5, 7.1, 0.6, 4, [1.05, 0.92, 0.58]],
  ['fresno', -5, 4, 0.92, 0, [0.92, 1.05, 0.62]],
  ['horqueta', -5, -2.9, 0.92, 1.2, [1, 1, 0.62]],
  ['fresno', -5, -6.3, 0.85, 2.8, [0.92, 1, 0.65]],
  ['grande', -5.15, -12.7, 1.12, 0.4, [0.62, 0.78, 0.55]],
  ['fresno', -5, -16.8, 1.08, 2, [0.85, 1.0, 0.6]],
  ['fresno', -5, -32.1, 0.66, 3.4, [0.95, 1.05, 0.6]],
  ['fresno', -5, -35.6, 0.7, 4.1, [1.2, 1.12, 0.58]],
  ['horqueta', -5, -41.2, 0.85, 0.9, [0.75, 0.85, 0.5]],
  ['horqueta', -5, -44.2, 1.05, 2.2, [0.85, 0.95, 0.55]],
  ['fresno', -5, -47, 0.98, 0.5, [0.72, 0.85, 0.52]],
  ['horqueta', -5, -53.4, 0.95, 1.9, [0.72, 0.84, 0.5]],
  ['fresno', -10, -61.9, 1.0, 3, [1.05, 1.08, 0.55]],
  ['horqueta', 6.5, -58.7, 0.78, 0.3, [0.72, 0.86, 0.52]],
  ['joven', 4.9, -43.6, 0.5, 0, [0.9, 1, 0.6]],
  ['horqueta', 5, -16.3, 0.72, 1.8, [1.3, 1.2, 0.8]],
  ['pelado', 5, -12.5, 1.25, 2, [1.1, 1.05, 0.6]],
  ['horqueta', 5, -7.6, 1.06, 0.3, [1.12, 1.05, 0.55]],
  ['pelado', 5, -4.1, 1.05, 0, [1, 1, 0.6]],
  ['joven', 4.95, 12.7, 0.82, 0, [0.62, 0.78, 0.48]],
  ['fresno', 5.05, 16.6, 0.9, 1, [0.6, 0.75, 0.48]],
  ['joven', 4.95, 33.3, 0.74, 2, [0.58, 0.74, 0.45]],
  ['horqueta', 5, 62, 1.18, 2.4, [1, 1.02, 0.6]],
  ['joven', 8.7, 74.4, 0.74, 1, [0.62, 0.85, 0.48]], // los de la mitad de la vuelta y las plazas están en barrio.js
];
export function buildPlants(scene, gltf, q) {
  const G = {};
  gltf.scene.traverse(o => {
    if (o.isMesh) {
      o.updateWorldMatrix(true, false);
      const g = o.geometry.clone();
      for (const k of ['position', 'normal', 'uv', 'color']) {
        const a = g.attributes[k];
        if (a) {
          const f = new Float32Array(a.count * a.itemSize);
          for (let i = 0; i < a.count; i++)
            for (let j = 0; j < a.itemSize; j++) f[i * a.itemSize + j] = a.getComponent(i, j);
          g.setAttribute(k, new T.BufferAttribute(f, a.itemSize));
        }
      }
      g.applyMatrix4(o.matrixWorld);
      const uvT = o.material.map?.matrix;
      G[o.name] = g;
    }
  });
  const mAsh = occ(leafMat('leaf_ash', 0xffffff, 'a')),
    mOak = occ(leafMat('leaf_oak', 0xffffff, 'o'));
  const by = {};
  const put = (k, x, z, s, r, c, y = 0, cast = true) => {
    const t = {x, y: y + 0.12, z, s: [s * rr(0.96, 1.04), s, s * rr(0.96, 1.04)], r: [0, r, 0], c};
    (by[k + (cast ? '' : '*')] ??= []).push(t);
    return t;
  };
  for (const [k, x, z, s, r, c, y] of [...TREES, ...extra]) {
    const t = put(k, x, z, s, r, c, y || 0);
    if (!y) col.c.push({x, z, r: 0.24 * s + (k === 'grande' || k === 'euca' ? 0.14 : 0), arbol: t});
  }
  // arboleda de fondo, detrás de los techos y en las calles que cruzan
  for (let z = -104; z < 148; z += rr(6, 11)) {
    const s = -1,
      ne = false,
      x = s * rr(24.5, 28.5);
    if (z > -3 && z < 12) continue;
    put(
      R() < 0.8 ? 'grande' : 'fresno',
      x,
      z,
      ne ? rr(1.55, 2.15) : rr(1.0, 1.5),
      rr(0, 6),
      ne ? [rr(0.34, 0.44), rr(0.34, 0.42), rr(0.22, 0.28)] : [rr(0.3, 0.46), rr(0.38, 0.5), rr(0.26, 0.36)],
      0,
      false,
    );
  } // al fondo de los pares: eucaliptos altos y amarillentos
  for (let z = -70; z < 232; z += rr(8, 13)) {
    put(
      R() < 0.7 ? 'grande' : 'fresno',
      rr(82, 92),
      z,
      rr(1.2, 1.9),
      rr(0, 6),
      [rr(0.32, 0.46), rr(0.4, 0.5), 0.32],
      0,
      false,
    );
    put(
      R() < 0.7 ? 'grande' : 'conifera',
      rr(-82, -68),
      z,
      rr(1.2, 1.8),
      rr(0, 6),
      [rr(0.32, 0.46), rr(0.4, 0.5), 0.32],
      0,
      false,
    );
  }
  for (let x = -78; x < 84; x += rr(9, 13))
    for (const z of [-100, 256])
      put(
        R() < 0.2 ? 'fresno' : 'grande',
        x,
        z + rr(-3, 3),
        rr(1.2, 1.8),
        rr(0, 6),
        [rr(0.32, 0.46), rr(0.4, 0.5), 0.32],
        0,
        false,
      );
  for (const zc of [-67.2])
    for (const s of [-1, 1])
      for (let x = 15; x < 41; x += rr(7, 10)) {
        for (const e of [1]) {
          const a = s * x;
          const t = put(
            R() < 0.4 ? 'grande' : 'fresno',
            a,
            zc + e * 5,
            rr(0.8, 1.05),
            rr(0, 6),
            [rr(0.75, 1), rr(0.88, 1.02), 0.58],
            0,
            false,
          );
          col.c.push({x: a, z: zc + e * 5, r: 0.25, arbol: t});
        }
      }
  const leafMeshes = [];
  const celdas = (L, w = 62, l = 70) => {
    const c = {};
    for (const t of L) (c[Math.floor((t.x + 31) / w) + '_' + Math.floor((t.z + 75) / l)] ??= []).push(t);
    return Object.values(c);
  };
  for (const k in G) if (k.endsWith('_l')) conCentro(G[k]);
  for (const k in by) {
    const n = k.replace('*', ''),
      cast = !k.endsWith('*');
    for (const L of celdas(by[k])) {
      const b = inst(parcial(G[n + '_b']), MAT.bark, L, scene, {cast}),
        m = inst(parcial(G[n + '_l']), n === 'grande' || n === 'conifera' ? mOak : mAsh, L, scene, {cast});
      L.forEach(
        (t, i) =>
          (t.refs = [
            [b, i],
            [m, i],
          ]),
      ); // qué copia de cada malla es este árbol: hace falta para quebrarlo
      for (const o of [b, m]) {
        o.boundingSphere.radius += 1;
      }
      LODS.push({m: b, n: G[n + '_b'].index.count, tipo: 'tronco'}, {m, n: G[n + '_l'].index.count, tipo: 'hoja'});
      leafMeshes.push(m);
    }
  }

  // --- arbustos: elipsoides de cartas de hoja ---
  const cards = (n, size, shell = 0.75, flat = 0) => {
    const P = [],
      N = [],
      UV = [],
      C = [],
      I = [];
    const v = new T.Vector3(),
      d = new T.Vector3(),
      sd = new T.Vector3();
    for (let i = 0; i < n; i++) {
      do v.set(R() * 2 - 1, R() * 2 - 1, R() * 2 - 1);
      while (v.lengthSq() > 1 || v.length() < shell * R());
      const o = v.clone().normalize(),
        l = v.length();
      d.set(R() - 0.5, R() - 0.1, R() - 0.5)
        .add(o)
        .normalize();
      sd.set(R() - 0.5, R() - 0.5, R() - 0.5)
        .cross(d)
        .normalize();
      const b = P.length / 3,
        s = size * rr(0.7, 1.3);
      for (const [a, t] of [
        [0, 0],
        [1, 0],
        [0, 1],
        [1, 1],
      ]) {
        P.push(
          v.x + sd.x * (a - 0.5) * s * 0.68 + d.x * (t - 0.3) * s,
          Math.max(0, v.y * 0.5 + 0.5 + (sd.y * (a - 0.5) * s * 0.68 + d.y * (t - 0.3) * s) * 0.6),
          v.z + sd.z * (a - 0.5) * s * 0.68 + d.z * (t - 0.3) * s,
        );
        N.push(o.x, o.y + 0.25, o.z);
        UV.push(0.17 + 0.66 * a, 1 - t);
        C.push(0.25 + 0.75 * l * l * (v.y * 0.25 + 0.75), 0.25 * t, R(), 1);
      }
      I.push(b, b + 1, b + 2, b + 1, b + 3, b + 2);
    }
    const g = new T.BufferGeometry();
    g.setAttribute('position', new T.Float32BufferAttribute(P, 3));
    g.setAttribute('normal', new T.Float32BufferAttribute(N, 3));
    g.setAttribute('uv', new T.Float32BufferAttribute(UV, 2));
    g.setAttribute('color', new T.Float32BufferAttribute(C, 4));
    g.setIndex(I);
    return g;
  };
  const bg = conCentro(cards(330, 0.62));
  const li = [];
  for (const b of bushes) {
    const k = b.kind;
    li.push({
      x: b.p.x,
      y: b.p.y,
      z: b.p.z,
      s: b.s,
      r: [0, R() * 6, 0],
      c: k === 'hedge' ? [0.62, 0.85, 0.5] : k === 'fern' ? [0.8, 1.05, 0.55] : [0.7, 0.95, 0.6],
    });
  }
  for (const c of climbers)
    for (let i = 0; i < 5; i++)
      li.push({
        x: c.a.x + rr(-0.2, 0.2),
        y: c.a.y + (c.h * i) / 5,
        z: c.a.z + rr(-0.25, 0.25),
        s: [c.r * rr(0.6, 0.9), c.h * 0.38, c.r * rr(0.6, 1)],
        r: [0, R() * 6, 0],
        c: [0.72, 0.95, 0.5],
      });
  for (const p of pots)
    li.push({
      x: p.p.x,
      y: p.p.y + 0.28 * p.s,
      z: p.p.z,
      s: [0.26 * p.s, 0.42 * p.s, 0.26 * p.s],
      r: [0, R() * 6, 0],
      c: [0.75, 1.0, 0.55],
    });
  for (const L of celdas(li, 60, 40)) {
    const m = inst(parcial(bg), mAsh, L, scene);
    LODS.push({m, n: bg.index.count, tipo: 'hoja'});
  }
  // macetas de barro y flores
  const pg = new T.LatheGeometry(
    [
      [0, 0],
      [0.13, 0],
      [0.17, 0.26],
      [0.195, 0.26],
      [0.195, 0.31],
      [0.165, 0.31],
      [0.15, 0.27],
      [0, 0.27],
    ].map(a => new T.Vector2(...a)),
    14,
  );
  const pm = new T.MeshStandardMaterial({color: 0xa8583a, roughness: 0.85, map: TEX.teja});
  inst(
    pg,
    pm,
    pots.map(p => ({x: p.p.x, y: p.p.y, z: p.p.z, s: [p.s, p.s, p.s], c: [1, 1, 1]})),
    scene,
  );
  const fl = [];
  for (const p of pots)
    if (p.fl)
      for (let i = 0; i < 26; i++) {
        const a = R() * 6.28,
          r = Math.sqrt(R()) * 0.24 * p.s;
        fl.push({
          x: p.p.x + Math.cos(a) * r,
          y: p.p.y + (0.45 + R() * 0.28) * p.s,
          z: p.p.z + Math.sin(a) * r,
          s: [0.03, 0.024, 0.03].map(v => v * rr(0.8, 1.4)),
          c: R() < 0.8 ? [0.75, 0.03, 0.05] : [0.85, 0.25, 0.35],
        });
      }
  for (const b of bushes)
    if (b.kind === 'geranio')
      for (let i = 0; i < 40; i++) {
        const a = R() * 6.28,
          r = Math.sqrt(R());
        fl.push({
          x: b.p.x + Math.cos(a) * r * b.s[0],
          y: b.p.y + b.s[1] * rr(0.6, 1.05),
          z: b.p.z + Math.sin(a) * r * b.s[2],
          s: [0.03, 0.025, 0.03],
          c: [0.8, 0.06, 0.1],
        });
      }
  for (const c of climbers)
    if (c.fl)
      for (let i = 0; i < 16; i++)
        fl.push({
          x: c.a.x + rr(-0.35, 0.35),
          y: c.a.y + R() * c.h,
          z: c.a.z + rr(-0.45, 0.45),
          s: [0.035, 0.03, 0.035],
          c: [0.95, 0.9, 0.55],
        });
  {
    const ico = new T.IcosahedronGeometry(1, 0),
      mf = new T.MeshStandardMaterial({roughness: 0.7});
    for (const L of celdas(fl, 60, 40)) {
      const m = inst(ico, mf, L, scene, {cast: false});
      LODS.push({m, n: ico.attributes.position.count, tipo: 'chico', max: 45});
    }
  }

  // --- palmeras pindó de la vereda de enfrente ---
  for (const [t, x, z, k, h] of [['pindo', 5.05, 3.1, 0.85, 1.1], ['pindo', 5.0, 6.6, 1, 2.7], ...palms])
    palm(scene, x, z, k, h, t);
  buildGrass(scene, q);
  buildLitter(scene);
  return {leafMeshes, mats: [mAsh, mOak]};
}
const PALM = {
  pindo: {n: 17, L: 1.75, top: 1.25, fall: 1.45, hoja: 0.42, r: 0.13, c: [0.08, 0.108, 0.04]},
  fenix: {n: 44, L: 2.7, top: 1.35, fall: 1.75, hoja: 0.36, r: 0.36, c: [0.078, 0.1, 0.05]},
  butia: {n: 26, L: 2.0, top: 1.3, fall: 1.5, hoja: 0.4, r: 0.24, c: [0.12, 0.138, 0.092]},
  joven: {n: 11, L: 1.9, top: 1.25, fall: 0.8, hoja: 0.42, r: 0.09, c: [0.095, 0.125, 0.045]},
  cica: {n: 30, L: 1.0, top: 1.2, fall: 1.1, hoja: 0.17, r: 0.14, c: [0.05, 0.078, 0.034]},
  yuca: {n: 64, L: 0.62, top: 1.45, fall: 2.2, hoja: 0, r: 0.07, c: [0.09, 0.115, 0.058]},
};
function palm(scene, x, z, s, h, type = 'pindo') {
  const T_ = PALM[type];
  const P = [],
    N = [],
    C = [],
    I = [];
  const nf = T_.n;
  for (let f = 0; f < nf; f++) {
    const a = f * 2.39996,
      el = T_.top - (f / nf) * T_.fall,
      L = T_.L * (0.86 + 0.28 * R()) * s;
    let p = new T.Vector3(x + Math.cos(a) * T_.r * 0.4, h + 0.05, z + Math.sin(a) * T_.r * 0.4),
      d = new T.Vector3(Math.cos(a) * Math.cos(el), Math.sin(el), Math.sin(a) * Math.cos(el));
    const side = new T.Vector3(-Math.sin(a), 0, Math.cos(a));
    if (!T_.hoja) {
      const w = 0.024,
        c = T_.c.map(v => v * rr(0.8, 1.25)),
        e = p.clone().addScaledVector(d, L),
        m = p.clone().addScaledVector(d, L * 0.5),
        b = P.length / 3;
      for (const v of [
        p.clone().addScaledVector(side, w),
        p.clone().addScaledVector(side, -w),
        m.clone().addScaledVector(side, w),
        m.clone().addScaledVector(side, -w),
        e,
      ]) {
        P.push(...v);
        N.push(d.x * 0.4, 1, d.z * 0.4);
        C.push(...c);
      }
      I.push(b, b + 1, b + 2, b + 1, b + 3, b + 2, b + 2, b + 3, b + 4);
      continue;
    }
    const n = 22;
    for (let i = 0; i < n; i++) {
      const t = i / n;
      const q = p.clone().addScaledVector(d, L / n);
      d.y -= (type === 'cica' ? 0.02 : 0.05) + t * (type === 'cica' ? 0.05 : 0.07);
      d.normalize();
      const up = side.clone().cross(d).normalize();
      {
        const b = P.length / 3,
          w = (0.014 * (1 - t) + 0.004) * (type === 'fenix' ? 1.6 : 1);
        for (const v of [
          p.clone().addScaledVector(side, w),
          p.clone().addScaledVector(side, -w),
          q.clone().addScaledVector(side, w),
          q.clone().addScaledVector(side, -w),
        ]) {
          P.push(...v);
          N.push(-up.x, -up.y + 0.4, -up.z);
          C.push(0.24, 0.25, 0.09);
        }
        I.push(b, b + 1, b + 2, b + 1, b + 3, b + 2);
      }
      if (i > 1)
        for (const k of [-1, 1])
          for (let u = 0; u < 2; u++) {
            const l = T_.hoja * s * Math.sin(Math.min(1, 0.25 + t * 1.1) * Math.PI * 0.92 + 0.1) * rr(0.85, 1.1);
            const o = p.clone().lerp(q, u * 0.5);
            const e = side
              .clone()
              .multiplyScalar(k)
              .addScaledVector(d, 0.55)
              .add(new T.Vector3(0, (type === 'pindo' ? -0.25 : 0.05) - 0.35 * R(), 0))
              .normalize();
            const b = P.length / 3,
              mid = o
                .clone()
                .addScaledVector(e, l * 0.5)
                .add(new T.Vector3(0, 0.02, 0)),
              tip = o
                .clone()
                .addScaledVector(e, l)
                .add(new T.Vector3(0, -0.1 * s, 0));
            const w = d.clone().multiplyScalar(0.016);
            const v0 = rr(0.75, 1.25),
              c = T_.c.map(v => v * v0);
            for (const v of [o.clone().add(w), o.clone().sub(w), mid.clone().add(w), mid.clone().sub(w), tip]) {
              P.push(...v);
              N.push(k * side.x * 0.3, 1, k * side.z * 0.3);
              C.push(...c);
            }
            I.push(b, b + 1, b + 2, b + 1, b + 3, b + 2, b + 2, b + 3, b + 4);
          }
      p = q;
    }
  }
  const g = new T.BufferGeometry();
  g.setAttribute('position', new T.Float32BufferAttribute(P, 3));
  g.setAttribute('normal', new T.Float32BufferAttribute(N, 3));
  g.setAttribute('color', new T.Float32BufferAttribute(C, 3));
  g.setIndex(I);
  const m = patch(new T.MeshStandardMaterial({vertexColors: true, side: T.DoubleSide, roughness: 0.45}), 'palm', {
    begin: `float k=length(position.xz-vec2(${x.toFixed(2)},${z.toFixed(2)})); transformed.y+=sin(uTime*1.1+position.x*3.+position.z*2.)*.02*k; transformed.x+=sin(uTime*.9+position.z*2.)*.015*k;`,
    end: TRANS('.15'),
  });
  m.customProgramCacheKey = () => 'palm' + x + z;
  const o = new T.Mesh(g, m);
  o.castShadow = o.receiveShadow = true;
  o.userData.st = 1;
  scene.add(o);
  const r0 = T_.r * Math.sqrt(s),
    tr = new T.CylinderGeometry(
      r0 * (type === 'fenix' ? 1.05 : 0.72),
      r0 * 1.1,
      h + 0.1,
      14,
      Math.max(4, Math.round(h * 5)),
    );
  const tp = tr.attributes.position;
  for (let i = 0; i < tp.count; i++) {
    const y = tp.getY(i),
      r =
        1 +
        0.1 * Math.sin(y * 26) +
        (type === 'fenix' ? 0.1 * Math.sin(Math.atan2(tp.getZ(i), tp.getX(i)) * 7 + y * 9) : 0);
    tp.setX(i, tp.getX(i) * r);
    tp.setZ(i, tp.getZ(i) * r);
  }
  tr.computeVertexNormals();
  const t = new T.Mesh(tr, MAT.bark);
  t.position.set(x, h / 2, z);
  t.castShadow = t.receiveShadow = true;
  t.userData.st = 1;
  scene.add(t);
  col.c.push({x, z, r: r0 + 0.05, arbol: {mallas: [o, t], s: [1, h / 3.4, 1]}});
}

// --- pasto: cada mata son 9 hojitas curvas; el tamaño y el color salen del mismo ruido que pinta el suelo ---
export const grassMeshes = [];
function noiseCPU() {
  const im = TEX.noise.image,
    c = document.createElement('canvas');
  c.width = im.width;
  c.height = im.height;
  const x = c.getContext('2d', {willReadFrequently: true});
  x.drawImage(im, 0, 0);
  const d = x.getImageData(0, 0, c.width, c.height).data,
    W = c.width,
    H = c.height;
  return (u, v, ch) => {
    const i = ((Math.floor(u * W) % W) + W) % W,
      j = ((Math.floor((1 - v) * H) % H) + H) % H;
    return d[(j * W + i) * 4 + ch] / 255;
  };
}
function buildGrass(scene, q) {
  const P = [],
    N = [],
    C = [],
    I = [];
  for (let b = 0; b < 9; b++) {
    const a = R() * 6.28,
      r = Math.sqrt(R()) * 0.11,
      x = Math.cos(a) * r,
      z = Math.sin(a) * r,
      h = rr(0.55, 1.1),
      yaw = R() * 6.28,
      w = rr(0.0035, 0.0062),
      lx = Math.cos(yaw + 1.57) * h * rr(0.02, 0.07),
      lz = Math.sin(yaw + 1.57) * h * rr(0.02, 0.07),
      b0 = P.length / 3,
      cx = Math.cos(yaw) * w,
      cz = Math.sin(yaw) * w;
    P.push(
      x - cx,
      0,
      z - cz,
      x + cx,
      0,
      z + cz,
      x - cx * 0.7 + lx * 0.3,
      h * 0.55,
      z - cz * 0.7 + lz * 0.3,
      x + cx * 0.7 + lx * 0.3,
      h * 0.55,
      z + cz * 0.7 + lz * 0.3,
      x + lx,
      h,
      z + lz,
    );
    const t = R();
    for (let i = 0; i < 5; i++) {
      N.push(lx * 4, 1, lz * 4);
      C.push([0, 0, 0.55, 0.55, 1][i], t, 0);
    }
    I.push(b0, b0 + 1, b0 + 2, b0 + 1, b0 + 3, b0 + 2, b0 + 2, b0 + 3, b0 + 4);
  }
  const g = new T.BufferGeometry();
  g.setAttribute('position', new T.Float32BufferAttribute(P, 3));
  g.setAttribute('normal', new T.Float32BufferAttribute(N, 3));
  g.setAttribute('aK', new T.Float32BufferAttribute(C, 3));
  g.setIndex(I);
  const mat = patch(new T.MeshStandardMaterial({side: T.DoubleSide, roughness: 0.72, color: 0xffffff}), 'grass', {
    vert: 'attribute vec3 aK; varying vec3 vK; varying float vDry;',
    begin: `vK=aK; vec3 ip=instanceMatrix[3].xyz; float far=distance(ip.xz,cameraPosition.xz); transformed.y*=1.-smoothstep(26.,44.,far); transformed.xz*=1.+smoothstep(8.,30.,far)*1.6; 
      float gu=sin(uTime*1.6+ip.x*.9+ip.z*.6)*.5+sin(uTime*3.1+ip.x*3.+ip.z*2.)*.25; transformed.x+=gu*aK.x*aK.x*.16; transformed.z+=gu*aK.x*aK.x*.10; vDry=instanceColor.r;`,
    map: `vec3 gA=mix(vec3(.062,.078,.026),vec3(.158,.172,.066),vK.y); vec3 gD=mix(vec3(.25,.205,.105),vec3(.40,.34,.19),vK.y); diffuseColor.rgb=mix(gA,gD,vDry)*(.42+.85*vK.x);`,
    noflip: true,
    end: TRANS('.6'),
  });
  const o = mat.onBeforeCompile;
  mat.onBeforeCompile = s => {
    o(s);
    s.fragmentShader =
      'varying vec3 vK; varying float vDry;\n' + s.fragmentShader.replace('#include <color_fragment>', '');
  };
  const nz = noiseCPU(),
    cells = new Map();
  const D = q.grass;
  for (const l of lawns) {
    const x0 = Math.min(l.a.x, l.b.x),
      x1 = Math.max(l.a.x, l.b.x),
      z0 = Math.min(l.a.z, l.b.z),
      z1 = Math.max(l.a.z, l.b.z);
    if (Math.max(Math.abs(x0), Math.abs(x1)) > 26 && !l.lush) continue;
    const n = (x1 - x0) * (z1 - z0) * D * (l.lush ? 1.25 : 1);
    for (let i = 0; i < n; i++) {
      const x = rr(x0 + 0.05, x1 - 0.05),
        z = rr(z0 + 0.05, z1 - 0.05);
      const d = nz(x * 0.09, z * 0.09, 0) * 0.6 + nz(x * 0.42, z * 0.42, 1) * 0.5;
      let bare = Math.min(1, Math.max(0, (d - 0.5) / 0.24));
      if (l.lush) bare *= 0.25;
      if (R() < bare * 0.93) continue;
      // el pasto crece más contra bordes, postes y troncos, donde no llega la bordeadora
      const edge = Math.min(x - x0, x1 - x, z - z0, z1 - z) < 0.12 ? 1.35 : 1;
      const h = (l.lush ? 0.062 : 0.075) * rr(0.6, 1.35) * edge * (1 - bare * 0.4) * (l.verge && R() < 0.03 ? 1.9 : 1);
      const k = Math.floor((z + 130) / 16) + (x < 0 ? 'a' : 'b');
      let c = cells.get(k);
      if (!c) cells.set(k, (c = []));
      c.push({
        x,
        y: l.a.y - 0.004,
        z,
        s: [rr(0.9, 1.35), h, rr(0.9, 1.35)],
        r: [0, R() * 6.28, 0],
        c: [Math.min(1, Math.max(0, (l.lush ? 0.02 : 0.12) + bare * 0.8 + (R() - 0.6) * 0.35)), 0, 0],
      });
    }
  }
  for (const s of [-1, 1])
    for (let z = -62; z < 138; z += rr(0.1, 0.55)) {
      const h1 = nz(z * 0.045, 0.3 + s * 0.2, 0),
        h2 = nz(z * 0.031, 0.7 + s * 0.2, 1);
      const add = (x, y, k) => {
        const key = Math.floor((z + 130) / 16) + (x < 0 ? 'a' : 'b');
        let c = cells.get(key);
        if (!c) cells.set(key, (c = []));
        c.push({
          x,
          y,
          z: z + rr(-0.05, 0.05),
          s: [rr(0.7, 1.5) * k, rr(0.05, 0.13) * k, rr(0.7, 1.5) * k],
          r: [0, R() * 6.28, 0],
          c: [Math.min(1, 0.1 + R() * 0.6), 0, 0],
        });
      };
      if (R() < (h1 - 0.42) * 3.2) add(s * (3.53 + R() * 0.05), 0.0, rr(0.6, 1.3));
      if (R() < (h2 - 0.46) * 3) add(s * rr(7.4, 7.47), 0.19, rr(0.6, 1.25));
      if (R() < (h1 - 0.5) * 1.6) add(s * rr(5.88, 5.94), 0.18, rr(0.7, 1.2));
    }
  for (const c of cells.values()) {
    const m = inst(g, mat, c, scene, {cast: false});
    m.userData.grass = 1;
    grassMeshes.push(m);
  }
}
// --- hojas secas en el cordón y la vereda ---
function buildLitter(scene) {
  const s = new T.Shape();
  s.moveTo(0, -0.5);
  s.quadraticCurveTo(0.32, -0.1, 0, 0.5);
  s.quadraticCurveTo(-0.32, -0.1, 0, -0.5);
  const g = new T.ShapeGeometry(s, 4);
  g.rotateX(-Math.PI / 2);
  const p = g.attributes.position;
  for (let i = 0; i < p.count; i++) p.setY(i, Math.abs(p.getX(i)) * 0.7 + p.getZ(i) ** 2 * 0.35);
  g.computeVertexNormals();
  const l = [];
  for (const t of [...TREES, ...extra.filter(t => Math.abs(t[1]) < 6 && t[2] < 139)]) {
    const n = t[0] === 'pelado' ? 25 : 95;
    for (let i = 0; i < n; i++) {
      const s = Math.sign(t[1]);
      let x = t[1] + (R() + R() - 1) * 3.2,
        z = t[2] + (R() + R() - 1) * 5;
      if (R() < 0.3) x = s * rr(3.22, 3.56);
      const a = Math.abs(x);
      if (a > 7.4 || a < 1.2) continue;
      const y = a < 3.6 ? 0.012 : a < 3.9 ? 0.165 : a < 5.9 ? 0.185 : 0.198;
      const d = R();
      l.push({
        x,
        y: y + R() * 0.012,
        z,
        s: [0.05, 0.05, 0.075].map(v => v * rr(0.6, 1.25)),
        r: [(R() - 0.5) * 0.6, R() * 6.3, (R() - 0.5) * 0.6],
        c:
          d < 0.45
            ? [0.34, 0.22, 0.09]
            : d < 0.75
              ? [0.42, 0.33, 0.1]
              : d < 0.9
                ? [0.22, 0.13, 0.07]
                : [0.22, 0.27, 0.07],
      });
    }
  }
  {
    const ml = new T.MeshStandardMaterial({side: T.DoubleSide, roughness: 0.8}),
      c = {};
    for (const t of l) (c[Math.floor(t.z / 30)] ??= []).push(t);
    for (const k in c) {
      const m = inst(g, ml, c[k], scene, {cast: false});
      LODS.push({m, n: g.index.count, tipo: 'chico', max: 26});
    }
  }
}
