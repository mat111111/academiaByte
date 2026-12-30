// RENDER: todo lo que convierte geometría en "foto": cielo, sol, sombras, oclusión, brillo y revelado.
import * as T from 'three';

// Uniforms compartidos: un solo objeto que leen todos los shaders (cambiás la hora una vez y cambia todo).
export const U = {
  uTime: {value: 0},
  uNoise: {value: null},
  uSunDir: {value: new T.Vector3(0, 1, 0)},
  uSunCol: {value: new T.Color()},
  uZen: {value: new T.Color()},
  uHor: {value: new T.Color()},
  uGlow: {value: new T.Color()},
  uCloud: {value: new T.Color()},
  uCloudAmt: {value: 0.5},
  uSky: {value: null},
  uNight: {value: 0},
  uRell: {value: 0}, // luz de relleno sobre las caras, como la pantalla blanca que usan en el cine
  uGround: {value: new T.Color()},
};

// GI: luz rebotada, calculada antes con un trazador de rayos y guardada en cuatro grillas 3D:
// la calle (cada 45 cm), todo el barrio (cada 1,6 m), la casa (cada 35 cm) y el supermercado (cada 55 cm).
// Las cuatro viajan en una sola textura 3D: así cada material gasta dos lecturas y no ocho.
const VOL = [
    ['calle', [-13.05, 0.06, -73], [0.45, 0.45, 0.45], [59, 16, 538]],
    ['lejos', [-63, 0.4, -75], [1.6, 1.5, 1.6], [84, 6, 193]],
    ['casa', [-29.75, 0.32, -0.2], [0.35, 0.335, 0.35], [54, 8, 28]],
    ['chino', [17.75, 0.36, 171.6], [0.55, 0.58, 0.55], [41, 7, 73]],
  ],
  ATL = [84, 16, 832];
export const GI = {
  uGiA: {value: null},
  uGiB: {value: null},
  uGiS: {value: new T.Vector4(1, 1, 1, 1)},
  uGiOn: {value: 0},
  uFr: {value: 0},
};
const f3 = a => `vec3(${a.map(x => x.toFixed(5)).join(',')})`;
let zAc = 0;
const ZV = VOL.map(v => {
  const z = zAc;
  zAc += v[3][2];
  return z;
});
const GIH = `uniform highp sampler3D uGiA,uGiB; uniform vec4 uGiS; uniform float uGiOn;
const vec3 GO[4]=vec3[4](${VOL.map(v => f3(v[1])).join(',')}); const vec3 GP[4]=vec3[4](${VOL.map(v => f3(v[2].map(x => 1 / x))).join(',')}); const vec3 GM[4]=vec3[4](${VOL.map(v => f3(v[3].map(x => x - 1))).join(',')}); const float GZ[4]=float[4](${ZV.map(z => z.toFixed(1)).join(',')});
void giV(int i,vec3 p,out vec3 a,out vec3 b){ vec3 g=clamp((p-GO[i])*GP[i],vec3(0.),GM[i]); vec3 u=(g+vec3(.5,.5,.5+GZ[i]))/${f3(ATL)}; a=texture(uGiA,u).rgb; a*=a*uGiS[i]; b=texture(uGiB,u).rgb*2.-1.; }
// Dentro de la casa la lectura queda encerrada en el ambiente: si no, junto a cada rincón la interpolación tomaba la celda del patio
// y aparecía una raya clara en la pared. Límites en celdas: patio, living, pieza, baño, dormitorio, garaje y cocina.
void giC(vec3 q,out vec3 a,out vec3 b){ vec4 r= q.x<-21.72?vec4(0.,22.,0.,27.): q.z>6.52?(q.x<-18.52?vec4(24.,31.,20.,26.):q.x<-16.27?vec4(33.,38.,20.,26.):vec4(39.,48.,20.,26.)): q.z<2.17?(q.x<-18.77?vec4(24.,31.,1.,6.):vec4(32.,47.,1.,6.)): vec4(24.,52.,8.,18.);
  vec3 g=clamp((q-GO[2])*GP[2],vec3(r.x,0.,r.z),vec3(r.y,GM[2].y,r.w)); vec3 u=(g+vec3(.5,.5,.5+GZ[2]))/${f3(ATL)}; a=texture(uGiA,u).rgb; a*=a*uGiS[2]; b=texture(uGiB,u).rgb*2.-1.; }
// 0 = afuera, 2 = la casa y el patio, 3 = supermercado
int giLugar(vec3 p){ if(p.y<2.74&&p.x>-29.9&&p.z>-.26&&p.z<9.2&&p.x<(p.z<2.16?-13.12:p.z>6.62?-12.56:-11.36)) return 2; if(p.y<4.&&p.x>17.58&&p.x<39.9&&p.z>171.38&&p.z<211.35) return 3; return 0; }
void giLee(vec3 p,vec3 n,out vec3 a,out vec3 b){ int k=giLugar(p); if(k==2){ giC(p+n*.16,a,b); return; } if(k==3){ giV(3,p+n*.28,a,b); return; }
  vec3 q=p+n*.26; float w=smoothstep(13.,12.2,abs(q.x))*smoothstep(-73.,-71.5,q.z)*smoothstep(168.4,166.,q.z)*smoothstep(6.8,5.8,q.y); a=b=vec3(0.); if(w<1.) giV(1,p+n*.8,a,b); if(w>0.){ vec3 c,d; giV(0,q,c,d); a=mix(a,c,w); b=mix(b,d,w); } }
`;
T.ShaderChunk.lights_pars_begin = GIH + T.ShaderChunk.lights_pars_begin;
T.ShaderChunk.lights_fragment_maps = T.ShaderChunk.lights_fragment_maps
  .replace(
    'iblIrradiance += getIBLIrradiance( geometryNormal );',
    `
      vec3 envI=getIBLIrradiance( geometryNormal ); vec3 giN=inverseTransformDirection(geometryNormal,viewMatrix), giP=cameraPosition-vViewPosition*mat3(viewMatrix);
      float gk=uGiOn*smoothstep(11.,7.5,giP.y); float gOcc=1.;
      if(gk>0.){ vec3 g0,g1; giLee(giP,giN,g0,g1); vec3 gi=g0*max(1.+2.*dot(g1,giN),.10)*PI; vec3 lw=vec3(.25,.65,.10);
        gOcc=mix(1.,clamp(dot(gi,lw)/max(dot(envI,lw),1e-4)*1.15,.003,1.),gk); envI=mix(envI,gi,gk); }
      iblIrradiance += envI;`,
  )
  .replace('radiance += iblRadiance;', 'radiance += iblRadiance*gOcc;')
  .replace(
    'clearcoatRadiance += getIBLRadiance( geometryViewDir, geometryClearcoatNormal, material.clearcoatRoughness );',
    'clearcoatRadiance += getIBLRadiance( geometryViewDir, geometryClearcoatNormal, material.clearcoatRoughness )*mix(1.,gOcc,.6);',
  )
  .replace(
    '#if defined( RE_IndirectDiffuse )',
    '#if !(defined( USE_ENVMAP ) && defined( ENVMAP_TYPE_PMREM ))\n float gOcc=1.;\n#endif\n#if defined( RE_IndirectDiffuse )',
  );
// Las grillas viajan como una imagen común (mitad color, mitad dirección de la luz) y acá se rearman en 3D.
const GSC = {
  dia: [0.6215, 0.5806, 0.4047, 0.9438],
  tarde: [0.4242, 0.4641, 1.7594, 0.9887],
  noche: [0.1864, 0.3284, 1.2301, 0.9043],
};
const giCache = {};
const leerImagen = async u => {
  const im = new Image();
  im.src = u;
  await im.decode();
  const W = im.naturalWidth,
    H = im.naturalHeight,
    c = document.createElement('canvas');
  c.width = W;
  c.height = H;
  const x = c.getContext('2d', {willReadFrequently: true});
  x.drawImage(im, 0, 0);
  return {W, d: x.getImageData(0, 0, W, H).data};
};
export const giLista = h => giCache[h];
export async function loadGI(h) {
  if (giCache[h]) return giCache[h];
  const hojas = await Promise.all([leerImagen('a/luz_' + h + '.webp'), leerImagen('a/luz_' + h + '_int.webp')]);
  const [AX, AY, AZ] = ATL,
    n = AX * AY * AZ * 4,
    out = [new Uint8Array(n), new Uint8Array(n)],
    H0 = 2 * VOL[0][3][0] * VOL[0][3][1],
    LUG = [
      [0, 0, 0],
      [0, H0, 0],
      [1, 0, 0],
      [1, 0, VOL[2][3][2]],
    ];
  VOL.forEach(([, , , [nx, ny, nz]], v) => {
    const [hj, r0, c0] = LUG[v],
      {W, d} = hojas[hj];
    for (let o = 0; o < 2; o++) {
      const b = out[o];
      for (let j = 0; j < ny; j++)
        for (let i = 0; i < nx; i++) {
          const fila = (r0 + (o * ny + j) * nx + i) * W + c0;
          for (let k = 0; k < nz; k++) {
            const s = (fila + k) * 4,
              t = (((ZV[v] + k) * AY + j) * AX + i) * 4;
            b[t] = d[s];
            b[t + 1] = d[s + 1];
            b[t + 2] = d[s + 2];
            b[t + 3] = 255;
          }
        }
    }
  });
  const mk = b => {
    const t = new T.Data3DTexture(b, AX, AY, AZ);
    t.format = T.RGBAFormat;
    t.minFilter = t.magFilter = T.LinearFilter;
    t.unpackAlignment = 1;
    t.needsUpdate = true;
    return t;
  };
  return (giCache[h] = {a: mk(out[0]), b: mk(out[1]), s: GSC[h]});
}
export function useGI(g) {
  if (!g) {
    GI.uGiOn.value = 0;
    return;
  }
  GI.uGiA.value = g.a;
  GI.uGiB.value = g.b;
  GI.uGiS.value.fromArray(g.s);
  GI.uGiOn.value = 1;
}
export const giUniforms = s => {
  if (s.fragmentShader.includes('lights_pars_begin') || s.fragmentShader.includes('uGiA'))
    Object.assign(s.uniforms, GI);
  return s;
};
// todos los materiales estándar que no llevan "parche" propio reciben igual la grilla de luz
T.Material.prototype.onBeforeCompile = function (s) {
  if (this.isMeshStandardMaterial) giUniforms(s);
};

// --- Horas del día. "az" es el ángulo del sol medido desde el fondo de la calle (noroeste) hacia la derecha.
export const HOURS = {
  dia: {
    az: 40,
    el: 47,
    sun: [1.0, 0.955, 0.88],
    sunI: 9.6,
    zen: [0.115, 0.205, 0.4],
    hor: [0.62, 0.73, 0.86],
    glow: [1.0, 0.96, 0.9],
    cloud: [1.1, 1.12, 1.16],
    amt: 0.8,
    env: 1.0,
    exp: 0.78,
    ref: 0.42,
    fog: 0.0022,
    ground: [0.2, 0.18, 0.14],
    night: 0,
  },
  tarde: {
    az: -9,
    el: 10,
    sun: [1.0, 0.56, 0.26],
    sunI: 8.5,
    zen: [0.13, 0.24, 0.46],
    hor: [1.02, 0.68, 0.42],
    glow: [2.6, 1.25, 0.45],
    cloud: [1.55, 0.9, 0.58],
    amt: 0.85,
    env: 1.0,
    exp: 0.72,
    ref: 0.36,
    fog: 0.004,
    ground: [0.17, 0.12, 0.08],
    night: 0,
  },
  noche: {
    az: 62,
    el: 38,
    sun: [0.42, 0.55, 0.95],
    sunI: 0.34,
    zen: [0.007, 0.012, 0.03],
    hor: [0.05, 0.048, 0.06],
    glow: [0.03, 0.035, 0.05],
    cloud: [0.045, 0.043, 0.05],
    amt: 0.55,
    env: 1.0,
    exp: 1.25,
    ref: 0.035,
    fog: 0.0055,
    ground: [0.022, 0.019, 0.015],
    night: 1,
  },
};

// El cielo: degradé con halo ancho alrededor del sol (como en una foto) y nubes tomadas de un cielo fotografiado (Poly Haven, CC0).
const SKY = /* glsl */ `
uniform vec3 uSunDir,uSunCol,uZen,uHor,uGlow,uCloud,uGround; uniform float uCloudAmt,uNight,uTime; uniform sampler2D uNoise,uSky;
vec3 sky(vec3 d,float disc){
  float h=max(d.y,0.), s=max(dot(d,uSunDir),0.);
  vec3 c=mix(uHor,uZen,pow(h,.46)); c=mix(c,uHor*1.06,exp(-h*8.)*.6);
  float halo=pow(s,3.5)*.16+pow(s,14.)*.30+pow(s,90.)*.75+pow(s,900.)*3.; c+=uGlow*halo*(1.-uNight*.8);
  if(d.y>.02){ float az=atan(d.z,d.x)/6.2831853+.5+uTime*.00004; vec2 su=vec2(az,asin(clamp(d.y,0.,1.))/1.5707963); float w=(texture2D(uNoise,su*vec2(14.,5.)).g-.5); vec2 q=su+vec2(w*.0016,w*.005);
    vec3 k=textureLod(uSky,q,0.).rgb; float fine=texture2D(uNoise,su*vec2(26.,9.)).r*.6+texture2D(uNoise,su*vec2(60.,22.)).g*.4;
    float den=smoothstep(.06,.95,k.r+(fine-.5)*.30*k.r)*uCloudAmt; c=mix(c,(uCloud*(.80+.55*(k.g-.5))+uGlow*(pow(s,6.)*.55)),den*.86); }
  if(uNight>.5){ vec2 g=vec2(atan(d.z,d.x)*60.,d.y*90.); vec2 id=floor(g); float r=fract(sin(dot(id,vec2(127.1,311.7)))*43758.5); vec2 f=fract(g)-.5; c+=vec3(.8,.85,1.)*step(.985,r)*(1.-smoothstep(0.,.16,length(f)))*smoothstep(.12,.5,d.y)*.35*fract(r*91.); }
  c+=uSunCol*disc*smoothstep(.99985,.99996,dot(d,uSunDir))*mix(60.,6.,uNight);
  return c; }`;

function skyMesh(env) {
  const m = new T.ShaderMaterial({
    uniforms: U,
    side: T.BackSide,
    depthWrite: false,
    fog: false,
    vertexShader: `varying vec3 vD; void main(){ vD=position; vec4 p=projectionMatrix*mat4(mat3(modelViewMatrix))*vec4(position,1.); gl_Position=p.xyww; }`,
    fragmentShader: `varying vec3 vD; ${SKY}
      void main(){ vec3 d=normalize(vD); vec3 c=sky(d,${env ? '0.' : '1.'});
      ${
        env
          ? `// para la luz ambiente agregamos suelo y una franja de casas/árboles en el horizonte
        float b=texture2D(uNoise,vec2(atan(d.z,d.x)*.6,.3)).r; vec3 g=uGround; vec3 band=mix(uGround*.9,uHor*.35,.45);
        c=mix(c,band,(1.-smoothstep(.10+.10*b,.30+.12*b,d.y))*.85); c=mix(c,g,(1.-smoothstep(-.10,.02,d.y)));`
          : `c=mix(c,uHor*.8,(1.-smoothstep(-.05,.0,d.y)));`
      }
      gl_FragColor=vec4(c,1.); }`,
  });
  const o = new T.Mesh(new T.SphereGeometry(400, 48, 32), m);
  o.frustumCulled = false;
  o.renderOrder = -10;
  return o;
}

// ---- Sombras: el sol usa SEIS mapas. Uno enorme y fijo para el barrio (se calcula una sola vez) y cinco chicos que
// siguen a la camioneta, a la moto y a las tres personas más cercanas. El shader los multiplica. El ruido cambia en cada cuadro y el suavizado
// temporal lo promedia: así la sombra queda con el borde blando de una sombra real.
T.ShaderChunk.shadowmap_pars_fragment = T.ShaderChunk.shadowmap_pars_fragment.replace(
  'float interleavedGradientNoise( vec2 position ) {',
  'uniform float uFr;\n float interleavedGradientNoise( vec2 position ) { position+=uFr*5.588238;',
);
T.ShaderChunk.lights_fragment_begin = T.ShaderChunk.lights_fragment_begin
  .replace('IncidentLight directLight;', 'IncidentLight directLight; float gSunVis=1.;')
  .replace(
    /directLight\.color \*= \( directLight\.visible && receiveShadow \) \? getShadow\( directionalShadowMap\[ i \][\s\S]*?: 1\.0;/,
    `
    #if UNROLLED_LOOP_INDEX == 0
      if(receiveShadow && directLight.visible){
        gSunVis = getShadow( directionalShadowMap[ 0 ], directionalLightShadow.shadowMapSize, directionalLightShadow.shadowIntensity, directionalLightShadow.shadowBias, directionalLightShadow.shadowRadius, vDirectionalShadowCoord[ 0 ] );
        #if NUM_DIR_LIGHT_SHADOWS > 1
        { vec3 sq=abs(vDirectionalShadowCoord[1].xyz-.5); if(max(sq.x,max(sq.y,sq.z))<.5) gSunVis *= getShadow( directionalShadowMap[ 1 ], directionalLightShadows[ 1 ].shadowMapSize, 1., directionalLightShadows[ 1 ].shadowBias, directionalLightShadows[ 1 ].shadowRadius, vDirectionalShadowCoord[ 1 ] ); }
        #endif
        #if NUM_DIR_LIGHT_SHADOWS > 2
        { vec3 sq=abs(vDirectionalShadowCoord[2].xyz-.5); if(max(sq.x,max(sq.y,sq.z))<.5) gSunVis *= getShadow( directionalShadowMap[ 2 ], directionalLightShadows[ 2 ].shadowMapSize, 1., directionalLightShadows[ 2 ].shadowBias, directionalLightShadows[ 2 ].shadowRadius, vDirectionalShadowCoord[ 2 ] ); }
        #endif
        #if NUM_DIR_LIGHT_SHADOWS > 3
        { vec3 sq=abs(vDirectionalShadowCoord[3].xyz-.5); if(max(sq.x,max(sq.y,sq.z))<.5) gSunVis *= getShadow( directionalShadowMap[ 3 ], directionalLightShadows[ 3 ].shadowMapSize, 1., directionalLightShadows[ 3 ].shadowBias, directionalLightShadows[ 3 ].shadowRadius, vDirectionalShadowCoord[ 3 ] ); }
        #endif
        #if NUM_DIR_LIGHT_SHADOWS > 4
        { vec3 sq=abs(vDirectionalShadowCoord[4].xyz-.5); if(max(sq.x,max(sq.y,sq.z))<.5) gSunVis *= getShadow( directionalShadowMap[ 4 ], directionalLightShadows[ 4 ].shadowMapSize, 1., directionalLightShadows[ 4 ].shadowBias, directionalLightShadows[ 4 ].shadowRadius, vDirectionalShadowCoord[ 4 ] ); }
        #endif
        #if NUM_DIR_LIGHT_SHADOWS > 5
        { vec3 sq=abs(vDirectionalShadowCoord[5].xyz-.5); if(max(sq.x,max(sq.y,sq.z))<.5) gSunVis *= getShadow( directionalShadowMap[ 5 ], directionalLightShadows[ 5 ].shadowMapSize, 1., directionalLightShadows[ 5 ].shadowBias, directionalLightShadows[ 5 ].shadowRadius, vDirectionalShadowCoord[ 5 ] ); }
        #endif
      }
      directLight.color *= gSunVis;
    #else
      directLight.color *= 0.;
    #endif`,
  );

export class Stage {
  constructor(canvas, small) {
    const r = (this.r = new T.WebGLRenderer({canvas, antialias: false, powerPreference: 'high-performance'}));
    r.shadowMap.enabled = true;
    r.shadowMap.type = T.PCFShadowMap;
    r.toneMapping = T.NoToneMapping;
    r.info.autoReset = false;
    this.scene = new T.Scene();
    this.scene.fog = new T.FogExp2(0xffffff, 0.004);
    this.cam = new T.PerspectiveCamera(55, 1, 0.12, 900);
    this.SKY = SKY;
    this.scene.add(skyMesh(false));
    this.envScene = new T.Scene();
    this.envScene.add(skyMesh(true));
    this.pm = new T.PMREMGenerator(r);
    const mk = sz => {
      const l = new T.DirectionalLight(0xffffff, 1);
      l.castShadow = true;
      l.shadow.mapSize.set(...sz);
      this.scene.add(l, l.target);
      return l;
    };
    const mt = r.capabilities.maxTextureSize,
      big = !small && mt >= 8192;
    this.sun = mk(big ? [4096, 8192] : [2048, 4096]);
    this.sun.shadow.autoUpdate = false;
    this.sun.shadow.bias = -0.00025;
    this.sun.shadow.normalBias = 0.025;
    this.sun.shadow.radius = 2.4;
    this.sunCar = mk([1024, 1024]);
    this.sunCar.shadow.bias = -0.0006;
    this.sunCar.shadow.normalBias = 0.02;
    this.sunCar.shadow.radius = 2.6;
    this.sunP = [0, 1, 2].map(() => {
      const l = mk([512, 512]);
      l.shadow.bias = -0.0008;
      l.shadow.normalBias = 0.012;
      l.shadow.radius = 1.8;
      return l;
    });
    this.sunMoto = mk([768, 768]);
    this.sunMoto.shadow.bias = -0.0006;
    this.sunMoto.shadow.normalBias = 0.012;
    this.sunMoto.shadow.radius = 2.0;
    this.dyn = [];
    this.lente = {abre: 1, foco: 0}; // abre: cuánto más grande que una pupila; foco: metros (0: enfoca solo)
    this.hist = 0;
    this.fr = 0;
    this.q = {ao: true, bloom: true, msaa: 2, refl: true, pr: 1, taa: true};
    this._fs();
  }
  setHour(k) {
    const h = (this.hour = HOURS[k]),
      az = (h.az * Math.PI) / 180,
      el = (h.el * Math.PI) / 180;
    U.uSunDir.value.set(Math.sin(az) * Math.cos(el), Math.sin(el), -Math.cos(az) * Math.cos(el)).normalize();
    U.uSunCol.value.setRGB(...h.sun).multiplyScalar(h.sunI);
    U.uZen.value.setRGB(...h.zen);
    U.uHor.value.setRGB(...h.hor);
    U.uGlow.value.setRGB(...h.glow);
    U.uCloud.value.setRGB(...h.cloud);
    U.uCloudAmt.value = h.amt;
    U.uNight.value = h.night;
    U.uGround.value.setRGB(...h.ground);
    this.scene.fog.color.setRGB(...h.hor).multiplyScalar(0.92);
    this.scene.fog.density = h.fog;
    for (const l of [this.sun, this.sunCar, ...this.sunP, this.sunMoto]) l.color.setRGB(...h.sun);
    this.sun.intensity = h.sunI;
    for (const l of [this.sunCar, ...this.sunP, this.sunMoto]) l.intensity = 0;
    this.hist = 0;
    // encuadre del mapa fijo: proyectamos la caja de la cuadra en el espacio de la luz y ajustamos los bordes
    const L = this.sun,
      d = U.uSunDir.value,
      c = new T.Vector3(3, 0, 78);
    L.target.position.copy(c);
    L.position.copy(c).addScaledVector(d, 240);
    L.target.updateMatrixWorld();
    L.updateMatrixWorld();
    const s = L.shadow.camera;
    s.up.set(0, 0, -1);
    s.position.copy(L.position);
    s.lookAt(c);
    s.updateMatrixWorld();
    const inv = s.matrixWorld.clone().invert(),
      b = new T.Box3();
    for (const x of [-60, 68])
      for (const y of [0, 9]) for (const z of [-76, 232]) b.expandByPoint(new T.Vector3(x, y, z).applyMatrix4(inv));
    s.left = b.min.x;
    s.right = b.max.x;
    s.bottom = b.min.y;
    s.top = b.max.y;
    s.near = Math.max(1, -b.max.z - 5);
    s.far = -b.min.z + 5;
    s.updateProjectionMatrix();
    L.shadow.bias = -0.02 / (s.far - s.near);
    L.shadow.needsUpdate = true;
    this.staticDirty = true; // el margen se fija en metros (2 cm): con uno relativo se colaba luz bajo los techos
    if (this.env) this.env.dispose();
    this.env = this.pm.fromScene(this.envScene, 0.02);
    this.scene.environment = this.env.texture;
    this.scene.environmentIntensity = h.env;
  }
  followPerson(i, p) {
    const L = this.sunP[i],
      d = U.uSunDir.value,
      far = this.cam.position.distanceTo(p) > 45;
    L.shadow.autoUpdate = !far;
    L.target.position.set(p.x, far ? -60 : p.y + 0.9, p.z);
    L.position.copy(L.target.position).addScaledVector(d, 9);
    L.target.updateMatrixWorld();
    const s = L.shadow.camera;
    s.left = s.bottom = -1.3;
    s.right = s.top = 1.3;
    s.near = 1;
    s.far = 24;
    s.updateProjectionMatrix();
  }
  followMoto(p, r = 1.45, y = 0.85) {
    const L = this.sunMoto,
      d = U.uSunDir.value;
    L.target.position.set(p.x, (p.y || 0) + y, p.z);
    L.position.copy(L.target.position).addScaledVector(d, 10);
    L.target.updateMatrixWorld();
    const s = L.shadow.camera;
    s.left = s.bottom = -r;
    s.right = s.top = r;
    s.near = 1;
    s.far = 30;
    s.updateProjectionMatrix();
  }
  followCar(p) {
    const L = this.sunCar,
      d = U.uSunDir.value;
    L.target.position.set(p.x, p.y + 0.6, p.z);
    L.position.copy(L.target.position).addScaledVector(d, 14);
    L.target.updateMatrixWorld();
    const s = L.shadow.camera;
    s.left = s.bottom = -4.6;
    s.right = s.top = 4.6;
    s.near = 1;
    s.far = 40;
    s.updateProjectionMatrix();
  }

  // ---- Posprocesado escrito a mano ----
  _fs() {
    this.quad = new T.Mesh(new T.PlaneGeometry(2, 2));
    this.quad.frustumCulled = false;
    this.qs = new T.Scene();
    this.qs.add(this.quad);
    this.qc = new T.OrthographicCamera(-1, 1, 1, -1, 0, 1);
    const vs = 'varying vec2 v; void main(){ v=uv; gl_Position=vec4(position.xy,0.,1.); }';
    const M = (fs, u) =>
      new T.ShaderMaterial({
        vertexShader: vs,
        fragmentShader: 'varying vec2 v;\n' + fs,
        uniforms: u,
        depthTest: false,
        depthWrite: false,
      });
    const t = () => ({value: null}),
      v2 = () => ({value: new T.Vector2()});
    // Oclusión ambiental: por cada píxel miramos vecinos; si tapan el cielo, ese rincón recibe menos luz.
    this.mAO = M(
      `uniform sampler2D tD; uniform mat4 pI; uniform vec2 px; uniform float sc,fr; 
      // Esta pasada va a media resolución: cada punto cae justo en el borde entre dos píxeles de la profundidad, y el redondeo elegía uno u otro
      // en franjas. Llevándolo siempre al centro del píxel que se lee, la posición y la profundidad son del mismo lugar.
      vec3 P(vec2 u){ vec2 m=vec2(textureSize(tD,0)); u=(floor(u*m)+.5)/m; float z=texture2D(tD,u).r; vec4 p=pI*vec4(vec3(u,z)*2.-1.,1.); return p.xyz/p.w; }
      void main(){ vec3 p=P(v); if(p.z<-140.){ gl_FragColor=vec4(1.); return; }
        vec3 r=P(v+vec2(px.x,0.))-p,l=p-P(v-vec2(px.x,0.)),u=P(v+vec2(0.,px.y))-p,b=p-P(v-vec2(0.,px.y));
        vec3 n=normalize(cross(abs(r.z)<abs(l.z)?r:l,abs(u.z)<abs(b.z)?u:b));
        float ph=6.2832*fract(52.9829189*fract(dot(gl_FragCoord.xy+fr*5.588238,vec2(.06711056,.00583715)))), o=0.; 
        for(int k=0;k<2;k++){ float R=k==0?.35:1.5; float rad=min(R*sc/-p.z,.22);
          for(int i=0;i<7;i++){ float f=(float(i)+.5)/7.; float a=ph+float(i)*2.39996+float(k); vec2 q=v+vec2(cos(a),sin(a)*px.y/px.x)*rad*sqrt(f);
            vec3 d=P(q)-p; float dd=dot(d,d); o+=max(0.,dot(d,n)-.012*-p.z*.2-.01)/(dd+.02*R)*R*(1.-smoothstep(0.,R*R*2.2,dd))*(k==0?.55:.75); } }
        gl_FragColor=vec4(clamp(1.-o/7.*1.05,0.,1.),0.,0.,1.); }`,
      {tD: t(), pI: {value: new T.Matrix4()}, px: v2(), sc: {value: 1}, fr: GI.uFr},
    );
    this.mBl = M(
      `uniform sampler2D tA,tD; uniform vec2 px; uniform vec2 nf; float L(vec2 u){ float z=texture2D(tD,u).r; return nf.x*nf.y/(nf.y-z*(nf.y-nf.x)); }
      void main(){ float z0=L(v),s=0.,w=0.; for(int y=-2;y<=1;y++)for(int x=-2;x<=1;x++){ vec2 u=v+(vec2(x,y)+.5)*px; float k=1./(1.+abs(L(u)-z0)*18./(1.+z0*.12)); s+=texture2D(tA,u).r*k; w+=k; } gl_FragColor=vec4(s/w,0.,0.,1.); }`,
      {tA: t(), tD: t(), px: v2(), nf: v2()},
    );
    this.mDn = M(
      `uniform sampler2D tA; uniform vec2 px; uniform float first; vec3 S(vec2 o){ vec3 c=min(texture2D(tA,v+o*px).rgb,vec3(24.)); return first>.5? c*smoothstep(.9,2.6,max(c.r,max(c.g,c.b))):c; }
      void main(){ vec3 c=S(vec2(0.))*.25+(S(vec2(-1.,-1.))+S(vec2(1.,-1.))+S(vec2(-1.,1.))+S(vec2(1.,1.)))*.125+(S(vec2(-2.,0.))+S(vec2(2.,0.))+S(vec2(0.,2.))+S(vec2(0.,-2.)))*.0625; gl_FragColor=vec4(c,1.); }`,
      {tA: t(), px: v2(), first: {value: 0}},
    );
    this.mUp = M(
      `uniform sampler2D tA,tB; uniform vec2 px; void main(){ vec3 c=vec3(0.); for(int y=-1;y<=1;y++)for(int x=-1;x<=1;x++){ float w=(2.-abs(float(x)))*(2.-abs(float(y)))/16.; c+=texture2D(tA,v+vec2(x,y)*px).rgb*w; } gl_FragColor=vec4(texture2D(tB,v).rgb+c*.85,1.); }`,
      {tA: t(), tB: t(), px: v2()},
    );
    // Suavizado temporal: cada cuadro se dibuja corrido una fracción de píxel y se promedia con los anteriores.
    // Para saber dónde estaba antes cada punto se usa su profundidad; el auto y las personas se corrigen con su propio movimiento.
    const N6 = f => [0, 1, 2, 3, 4, 5].map(f);
    this.mT = M(
      `uniform sampler2D tC,tA,tD,tH; uniform vec2 px,jit; uniform mat4 iVP,pVP; uniform float ao,k; uniform mat4 oM[6],oD[6]; uniform vec3 oH[6]; uniform int oN;
      vec3 Y(vec3 c){ return vec3(dot(c,vec3(.25,.5,.25)),dot(c,vec3(.5,0.,-.5)),dot(c,vec3(-.25,.5,-.25))); } vec3 R(vec3 c){ return vec3(c.x+c.y-c.z,c.x+c.z,c.x-c.y-c.z); }
      vec3 tm(vec3 c){ return c/(1.+max(c.r,max(c.g,c.b))); } vec3 it(vec3 c){ return c/max(1.-max(c.r,max(c.g,c.b)),.002); }
      float A(vec2 u,vec3 c){ if(ao<.01) return 1.; float a=texture2D(tA,u).r; float lum=dot(c,vec3(.3,.6,.1)); return mix(1.,mix(a,1.,smoothstep(.35,1.8,lum)*.6),ao); }
      vec3 S(vec2 o){ vec3 c=texture2D(tC,v+o*px).rgb; return Y(tm(c*A(v+o*px,c))); }
      vec3 H(vec2 u){ vec2 sz=1./px, p=u*sz-.5, i=floor(p), f=p-i; vec2 w0=f*(-.5+f*(1.-.5*f)),w1=1.+f*f*(-2.5+1.5*f),w2=f*(.5+f*(2.-1.5*f)),w3=f*f*(-.5+.5*f),w12=w1+w2; vec2 a=(i-.5)*px,b=(i+.5+w2/w12)*px,c=(i+2.5)*px;
        vec4 r=vec4(texture2D(tH,vec2(b.x,a.y)).rgb,1.)*w12.x*w0.y+vec4(texture2D(tH,vec2(a.x,b.y)).rgb,1.)*w0.x*w12.y+vec4(texture2D(tH,b).rgb,1.)*w12.x*w12.y+vec4(texture2D(tH,vec2(c.x,b.y)).rgb,1.)*w3.x*w12.y+vec4(texture2D(tH,vec2(b.x,c.y)).rgb,1.)*w12.x*w3.y; return max(r.rgb/r.a,0.); }
      void main(){ vec3 c=S(vec2(0.)), m1=c, m2=c*c; float zb=texture2D(tD,v).r; vec2 zo=vec2(0.);
        for(int y=-1;y<=1;y++)for(int x=-1;x<=1;x++){ if(x==0&&y==0) continue; vec2 o=vec2(x,y); vec3 s=S(o); m1+=s; m2+=s*s; float z=texture2D(tD,v+o*px).r; if(z<zb){ zb=z; zo=o; } }
        vec2 uu=v+zo*px; vec4 w=iVP*vec4(vec3(uu,zb)*2.-1.,1.); vec3 P=w.xyz/w.w; 
        for(int i=0;i<6;i++){ if(i>=oN) break; vec3 q=abs((oM[i]*vec4(P,1.)).xyz)-oH[i]; if(max(q.x,max(q.y,q.z))<0.){ P=(oD[i]*vec4(P,1.)).xyz; break; } }
        vec4 h=pVP*vec4(P,1.); vec2 u=h.xy/h.w*.5+.5-zo*px; m1/=9.; m2/=9.; vec3 sd=sqrt(max(m2-m1*m1,0.)); 
        if(k<.001||h.w<=0.||u.x<0.||u.y<0.||u.x>1.||u.y>1.){ gl_FragColor=vec4(it(R(c)),1.); return; }
        vec3 H_=Y(tm(H(u))); vec3 e=sd*1.35+.0008; vec3 d=H_-m1; vec3 q=abs(d/e); float mx=max(q.x,max(q.y,q.z)); if(mx>1.) H_=m1+d/mx;
        float mv=length((u-v)/px); float a=mix(k,k*.80,smoothstep(0.,14.,mv)); gl_FragColor=vec4(max(it(R(mix(c,H_,a))),0.),1.); }`,
      {
        tC: t(),
        tA: t(),
        tD: t(),
        tH: t(),
        px: v2(),
        jit: v2(),
        iVP: {value: new T.Matrix4()},
        pVP: {value: new T.Matrix4()},
        ao: {value: 1},
        k: {value: 0.9},
        oM: {value: N6(() => new T.Matrix4())},
        oD: {value: N6(() => new T.Matrix4())},
        oH: {value: N6(() => new T.Vector3())},
        oN: {value: 0},
      },
    );
    // Ojo: enfoque y estela. Lo que no mirás se desenfoca según el diámetro de la pupila (3 a 6 milímetros, no el de un lente de cine),
    // y lo que cruza rápido deja una estela de 1/90 de segundo. Son efectos de pocos píxeles: si se notan, están mal.
    this.mEy = M(
      `uniform sampler2D tC,tD,tE; uniform vec2 px,nf; uniform mat4 iVP,pVP; uniform mat4 oM[6],oD[6]; uniform vec3 oH[6]; uniform int oN; uniform float sh,foc,fr,ab;
      float Z(float z){ return nf.x*nf.y/(nf.y-z*(nf.y-nf.x)); }
      void main(){ float zb=texture2D(tD,v).r,z=Z(zb); vec4 e=texture2D(tE,vec2(.5)); float f=max(e.g,.25),pup=mix(.0030,.0060,clamp(e.r/4.,0.,1.))*ab,tope=ab>1.5?10.:7.;
        vec4 w=iVP*vec4(vec3(v,zb)*2.-1.,1.); vec3 P=w.xyz/w.w; for(int i=0;i<6;i++){ if(i>=oN) break; vec3 q=abs((oM[i]*vec4(P,1.)).xyz)-oH[i]; if(max(q.x,max(q.y,q.z))<0.){ P=(oD[i]*vec4(P,1.)).xyz; break; } }
        vec4 h=pVP*vec4(P,1.); vec2 vel=h.w>0.?(v-(h.xy/h.w*.5+.5))*sh:vec2(0.); float vl=length(vel/px); vel*=min(1.,28./max(vl,1e-3)); vl=min(vl,28.);
        float coc=min(pup*abs(1./z-1./f)*foc*.5,tope); if(coc<.6&&vl<1.){ gl_FragColor=texture2D(tC,v); return; }
        float ph=fract(52.9829189*fract(dot(gl_FragCoord.xy+fr*5.588238,vec2(.06711056,.00583715)))); vec4 s=vec4(min(texture2D(tC,v).rgb,vec3(20.)),1.);
        for(int i=0;i<12;i++){ float t=(float(i)+ph)/12.; float a=float(i)*2.39996+ph*6.2832; vec2 o=vec2(cos(a),sin(a))*sqrt(t)*coc*px+vel*(t-.5); vec2 u=v+o; float zs=Z(texture2D(tD,u).r); float cs=min(pup*abs(1./zs-1./f)*foc*.5,tope); float k=zs>z-.02*z?1.:clamp((cs+vl)*.9-length(o/px)+1.,0.,1.); s+=vec4(min(texture2D(tC,u).rgb,vec3(20.)),1.)*k; } gl_FragColor=vec4(s.rgb/s.a,1.); }`,
      {
        tC: t(),
        tD: t(),
        tE: t(),
        px: v2(),
        nf: v2(),
        iVP: {value: new T.Matrix4()},
        pVP: {value: new T.Matrix4()},
        oM: this.mT.uniforms.oM,
        oD: this.mT.uniforms.oD,
        oH: this.mT.uniforms.oH,
        oN: this.mT.uniforms.oN,
        sh: {value: 0.5},
        foc: {value: 800},
        ab: {value: 1},
        fr: GI.uFr,
      },
    );
    // Pupila: mide el brillo medio de lo que mirás y se acomoda de a poco. Entrar a un lugar oscuro tarda más que salir a la luz, como en el ojo.
    this.mE = M(
      `uniform sampler2D tL,tP,tD; uniform float dt,ref,fij; uniform vec2 nf; void main(){ float s=0.,w=0.; for(int y=0;y<7;y++)for(int x=0;x<9;x++){ vec2 u=(vec2(x,y)+.5)/vec2(9.,7.); vec2 q=u-vec2(.5,.45); float k=exp(-dot(q,q)*3.2); s+=k*log2(max(dot(min(texture2D(tL,u).rgb,vec3(6.)),vec3(.25,.65,.10)),1e-4)); w+=k; }
      float x=log2(ref)-s/w; x=sign(x)*max(abs(x)-.55,0.)*.86; x=clamp(x,-1.6,4.6); vec4 a=texture2D(tP,vec2(.5)); float p=a.r; float v=x>p?1.15:3.4; float zi=0.,kw=0.; for(int j=-1;j<=1;j++)for(int i=-1;i<=1;i++){ vec2 u=vec2(.5,.48)+vec2(i,j)*.028; float z=nf.x*nf.y/(nf.y-texture2D(tD,u).r*(nf.y-nf.x)); float k=i==0&&j==0?3.:1.; zi+=k/z; kw+=k; } zi/=kw; if(fij>0.) zi=1./fij; float fo=1./mix(1./max(a.g,.2),zi,dt<0.?1.:1.-exp(-dt*6.));
      gl_FragColor=vec4(dt<0.?x:mix(p,x,1.-exp(-dt*v)),fo,0.,1.); }`,
      {tL: t(), tP: t(), tD: t(), nf: v2(), dt: {value: -1}, ref: {value: 0.3}, fij: {value: 0}},
    );
    this.e0 = new T.WebGLRenderTarget(1, 1, {type: T.HalfFloatType, depthBuffer: false});
    this.e1 = new T.WebGLRenderTarget(1, 1, {type: T.HalfFloatType, depthBuffer: false});
    // Revelado: imita una cámara de fotos. Exposición, compresión local de luces y sombras (como el HDR de un celular),
    // curva fílmica, nitidez, viñeta y grano.
    this.mOut = M(
      `uniform sampler2D tC,tB,tL,tE; uniform vec2 px; uniform float bl,t,fade,sat,ex,sh,night; uniform vec3 tint;
      float L(vec3 c){ return dot(c,vec3(.2126,.7152,.0722)); }
      vec3 film(vec3 x){ return clamp((x*(2.51*x+.03))/(x*(2.43*x+.59)+.14),0.,1.); }
      vec3 G(vec2 u){ return texture2D(tC,u).rgb; }
      void main(){ float pup=exp2(texture2D(tE,vec2(.5)).r),ex_=ex*pup; vec2 q=v-.5; vec2 ca=q*dot(q,q)*.0010; vec3 c=vec3(G(v-ca).r,G(v).g,G(v+ca).b);
        vec3 n=G(v+vec2(px.x,0.)),s=G(v-vec2(px.x,0.)),e=G(v+vec2(0.,px.y)),w=G(v-vec2(0.,px.y)); float lc=L(c),mn=min(lc,min(min(L(n),L(s)),min(L(e),L(w)))),mxx=max(lc,max(max(L(n),L(s)),max(L(e),L(w))));
        float k=sqrt(clamp(min(mn,2.2/pup-min(mxx,2.2/pup))/max(mxx,1e-4),0.,1.))*sh; c=max((c*(1.+4.*k)-(n+s+e+w)*k),0.);
        vec3 b=texture2D(tB,v).rgb; if(bl>.5){ float lo=L(texture2D(tL,v).rgb)*ex_; float g=pow(clamp((lo+.03)/.42,.10,8.),-.24); c*=mix(g,1.,night*.8); c+=b*.010; }
        c*=ex_*tint; c=film(c); c=pow(c,vec3(1./2.2)); float l=L(c); c=mix(vec3(l),c,sat);
        c*=1.-dot(q,q)*.22; float g=fract(sin(dot(gl_FragCoord.xy+t*61.,vec2(12.9898,78.233)))*43758.5453)+fract(sin(dot(gl_FragCoord.xy+t*37.,vec2(39.346,11.135)))*24634.6345)-1.; c+=g*.016*(1.-l*.55);
        gl_FragColor=vec4(c*fade,1.); }`,
      {
        tC: t(),
        tB: t(),
        tL: t(),
        tE: t(),
        px: v2(),
        bl: {value: 1},
        t: {value: 0},
        fade: {value: 1},
        sat: {value: 1.0},
        ex: {value: 1},
        sh: {value: 0.16},
        night: {value: 0},
        tint: {value: new T.Vector3(1.0, 1.0, 1.0)},
      },
    );
  }
  size(w, h) {
    this.w = w;
    this.h = h;
    const pr = this.q.pr * Math.min(devicePixelRatio || 1, 1.75);
    const W = Math.max(2, Math.round(w * pr)),
      H = Math.max(2, Math.round(h * pr));
    this.r.setPixelRatio(1);
    this.r.setSize(W, H, false);
    for (const k of ['rt', 'a1', 'a2', 'h0', 'h1', 'ey']) this[k]?.dispose();
    this.mips?.forEach(m => m.dispose());
    this.ups?.forEach(m => m.dispose());
    this.rt = new T.WebGLRenderTarget(W, H, {type: T.HalfFloatType, samples: this.q.msaa});
    this.rt.depthTexture = new T.DepthTexture(W, H, T.UnsignedIntType);
    const o = {format: T.RedFormat, type: T.UnsignedByteType, depthBuffer: false},
      hw = W >> 1,
      hh = H >> 1;
    this.a1 = new T.WebGLRenderTarget(hw, hh, o);
    this.a2 = new T.WebGLRenderTarget(hw, hh, o);
    this.h0 = new T.WebGLRenderTarget(W, H, {type: T.HalfFloatType, depthBuffer: false});
    this.h1 = new T.WebGLRenderTarget(W, H, {type: T.HalfFloatType, depthBuffer: false});
    this.ey = new T.WebGLRenderTarget(W, H, {type: T.HalfFloatType, depthBuffer: false});
    this.hist = 0;
    this.mips = [];
    this.ups = [];
    let a = hw,
      b = hh;
    for (let i = 0; i < 6 && b > 8; i++) {
      this.mips.push(new T.WebGLRenderTarget(a, b, {type: T.HalfFloatType, depthBuffer: false}));
      this.ups.push(new T.WebGLRenderTarget(a, b, {type: T.HalfFloatType, depthBuffer: false}));
      a >>= 1;
      b >>= 1;
    }
    this.cam.aspect = w / h;
    this.cam.updateProjectionMatrix();
    this.W = W;
    this.H = H;
  }
  pass(m, rt) {
    this.quad.material = m;
    this.r.setRenderTarget(rt);
    this.r.render(this.qs, this.qc);
  }
  cut() {
    this.hist = 0;
  }
  // para pruebas: cuántos pasos de luz abrió la pupila
  pupila() {
    const b = new Uint16Array(4);
    this.r.readRenderTargetPixels(this.e1, 0, 0, 1, 1, b);
    return T.DataUtils.fromHalfFloat(b[0]);
  }
  render(fade = 1, dt = -1) {
    const r = this.r,
      q = this.q,
      c = this.cam,
      e = c.projectionMatrix.elements;
    r.info.reset();
    this.fr = (this.fr + 1) % 1024;
    const hal = (i, b) => {
        let f = 1,
          x = 0;
        while (i > 0) {
          f /= b;
          x += f * (i % b);
          i = Math.floor(i / b);
        }
        return x;
      },
      n = (this.fr % 16) + 1,
      jx = q.taa ? hal(n, 2) - 0.5 : 0,
      jy = q.taa ? hal(n, 3) - 0.5 : 0;
    GI.uFr.value = q.taa ? this.fr % 64 : 0;
    c.updateMatrixWorld();
    this._cp ??= new T.Vector3(1e9, 0, 0);
    this._cd ??= new T.Vector3();
    {
      const d = new T.Vector3();
      c.getWorldDirection(d);
      if (this._cp.distanceTo(c.position) > 1.6 || d.dot(this._cd) < 0.8) this.hist = 0;
      this._cp.copy(c.position);
      this._cd.copy(d);
    }
    this._vp ??= new T.Matrix4();
    this._pv ??= new T.Matrix4();
    this._vp.multiplyMatrices(c.projectionMatrix, c.matrixWorldInverse); // matriz sin corrimiento, para el cuadro siguiente
    const p8 = e[8],
      p9 = e[9];
    e[8] += (jx * 2) / this.W;
    e[9] += (jy * 2) / this.H;
    c.projectionMatrixInverse.copy(c.projectionMatrix).invert();
    r.setRenderTarget(this.rt);
    r.render(this.scene, c);
    if (q.ao) {
      const u = this.mAO.uniforms;
      u.tD.value = this.rt.depthTexture;
      u.pI.value.copy(c.projectionMatrixInverse);
      u.px.value.set(1 / this.a1.width, 1 / this.a1.height);
      u.sc.value = c.projectionMatrix.elements[0] * 0.5;
      this.pass(this.mAO, this.a1);
      const b = this.mBl.uniforms;
      b.tA.value = this.a1.texture;
      b.tD.value = this.rt.depthTexture;
      b.px.value.copy(u.px.value);
      b.nf.value.set(c.near, c.far);
      this.pass(this.mBl, this.a2);
    }
    {
      const u = this.mT.uniforms;
      u.tC.value = this.rt.texture;
      u.tA.value = this.a2.texture;
      u.tD.value = this.rt.depthTexture;
      u.tH.value = this.h1.texture;
      u.px.value.set(1 / this.W, 1 / this.H);
      u.ao.value = +q.ao * (this.lente.ao ?? 1);
      u.iVP.value.multiplyMatrices(c.projectionMatrix, c.matrixWorldInverse).invert();
      u.pVP.value.copy(this._pv);
      u.k.value = q.taa && this.hist > 0 ? Math.min(0.93, this.hist / (this.hist + 1)) : 0;
      this.hist++;
      let i = 0;
      // de todo lo que se mueve, los seis más cercanos
      const lej = d => d.o.matrixWorld.elements,
        q2 = d => (lej(d)[12] - c.position.x) ** 2 + (lej(d)[14] - c.position.z) ** 2;
      for (const d of [...this.dyn].sort((a, b) => q2(a) - q2(b))) {
        if (i > 5 || !d.o.visible) {
          d.p = undefined;
          continue;
        }
        d.o.updateWorldMatrix(true, false);
        const M = d.o.matrixWorld;
        d.p ??= M.clone();
        u.oM.value[i].copy(M).invert();
        if (d.c) u.oM.value[i].premultiply(d.c);
        u.oH.value[i].copy(d.h);
        u.oD.value[i].copy(M).invert().premultiply(d.p);
        d.p.copy(M);
        i++;
      }
      u.oN.value = i;
      this.pass(this.mT, this.h0);
    }
    let sal = this.h0;
    if (q.ojo && this.hist > 1 && dt > 0) {
      const u = this.mEy.uniforms;
      u.tC.value = this.h0.texture;
      u.tD.value = this.rt.depthTexture;
      u.tE.value = this.e1.texture;
      u.px.value.set(1 / this.W, 1 / this.H);
      u.nf.value.set(c.near, c.far);
      u.iVP.value.copy(this.mT.uniforms.iVP.value);
      u.pVP.value.copy(this._pv);
      u.sh.value = Math.min(0.7, 0.011 / dt);
      u.foc.value = e[5] * 0.5 * this.H;
      u.ab.value = this.lente.abre;
      this.pass(this.mEy, this.ey);
      sal = this.ey;
    }
    e[8] = p8;
    e[9] = p9;
    c.projectionMatrixInverse.copy(c.projectionMatrix).invert();
    this._pv.copy(this._vp);
    if (q.bloom) {
      let src = sal;
      this.mips.forEach((m, i) => {
        const u = this.mDn.uniforms;
        u.tA.value = src.texture;
        u.px.value.set(1 / src.width, 1 / src.height);
        u.first.value = 0;
        this.pass(this.mDn, m);
        src = m;
      });
      let up = this.mips.at(-1);
      for (let i = this.mips.length - 2; i >= 0; i--) {
        const u = this.mUp.uniforms;
        u.tA.value = up.texture;
        u.tB.value = this.mips[i].texture;
        u.px.value.set(1 / up.width, 1 / up.height);
        this.pass(this.mUp, this.ups[i]);
        up = this.ups[i];
        if (i === 3) this._lo = up;
      }
      this.mOut.uniforms.tB.value = up.texture;
      this.mOut.uniforms.tL.value = (this.mips[4] || this.mips.at(-1)).texture;
      const e = this.mE.uniforms;
      e.tL.value = this.mips.at(-1).texture;
      e.tP.value = this.e1.texture;
      e.dt.value = this.hist <= 1 ? -1 : dt;
      e.fij.value = this.lente.foco;
      e.ref.value = this.hour.ref;
      e.tD.value = this.rt.depthTexture;
      e.nf.value.set(c.near, c.far);
      this.pass(this.mE, this.e0);
      this.mOut.uniforms.tE.value = this.e0.texture;
      const z = this.e0;
      this.e0 = this.e1;
      this.e1 = z;
    }
    const o = this.mOut.uniforms;
    o.tC.value = sal.texture;
    o.px.value.set(1 / this.W, 1 / this.H);
    o.bl.value = +q.bloom;
    o.t.value = (U.uTime.value * 7) % 10;
    o.fade.value = fade;
    o.ex.value = this.hour.exp;
    o.night.value = U.uNight.value;
    this.pass(this.mOut, null);
    const x = this.h0;
    this.h0 = this.h1;
    this.h1 = x;
  }
  // --- Espejos de verdad ---
  // Se dibuja la escena desde el ojo "del otro lado" del espejo, con una cámara descentrada cuyo marco es el propio espejo.
  // Así el reflejo cambia cuando movés la cabeza, igual que uno real. "k" menor a 1 acerca ese ojo: abre el campo, como un espejo convexo.
  mirror(mesh, w, h, res, k = 1) {
    const rt = new T.WebGLRenderTarget(res, Math.round((res * h) / w), {type: T.HalfFloatType, samples: 2});
    rt.texture.wrapS = T.RepeatWrapping;
    rt.texture.repeat.x = -1;
    rt.texture.offset.x = 1;
    return {
      mesh,
      w,
      h,
      k,
      rt,
      base: mesh.material,
      mat: new T.MeshBasicMaterial({map: rt.texture, color: new T.Color(0.84, 0.86, 0.87), fog: false}),
    };
  }
  useMirrors(l) {
    if (this.mir === l) return;
    this.mir?.forEach(m => (m.mesh.material = m.base));
    this.mir = l;
    this.mi = 0;
    l?.forEach(m => {
      m.mesh.material = m.mat;
      m.ok = false;
    });
  }
  tickMirrors() {
    const l = this.mir;
    if (!l) return;
    const falta = l.filter(m => !m.ok);
    if (falta.length) falta.forEach(m => this._mir(m));
    else this._mir(l[(this.mi = (this.mi + 1) % l.length)]);
  }
  _mir(m) {
    m.ok = true;
    const r = this.r,
      c = (this.mc ??= new T.PerspectiveCamera());
    m.mesh.updateWorldMatrix(true, false);
    const X = new T.Vector3(),
      Y = new T.Vector3(),
      Z = new T.Vector3(),
      C = new T.Vector3().setFromMatrixPosition(m.mesh.matrixWorld);
    m.mesh.matrixWorld.extractBasis(X, Y, Z);
    X.normalize();
    Y.normalize();
    Z.normalize();
    const q = this.cam.position.clone().sub(C),
      d = q.dot(Z);
    if (d < 0.03) return;
    q.addScaledVector(Z, -2 * d).multiplyScalar(m.k);
    const D = -q.dot(Z),
      a = -q.dot(X),
      b = q.dot(Y);
    c.matrixAutoUpdate = c.matrixWorldAutoUpdate = false;
    c.matrixWorld.makeBasis(X.clone().negate(), Y, Z.clone().negate()).setPosition(q.add(C));
    c.matrixWorldInverse.copy(c.matrixWorld).invert();
    c.projectionMatrix.makePerspective(
      -m.w / 2 - a,
      m.w / 2 - a,
      m.h / 2 - b,
      -m.h / 2 - b,
      D,
      300,
      r.coordinateSystem,
    );
    c.projectionMatrixInverse.copy(c.projectionMatrix).invert();
    const au = r.shadowMap.autoUpdate;
    r.shadowMap.autoUpdate = false;
    m.mesh.visible = false;
    m.pre?.();
    r.setRenderTarget(m.rt);
    r.render(this.scene, c);
    m.post?.();
    m.mesh.visible = true;
    r.shadowMap.autoUpdate = au;
    r.setRenderTarget(null);
  }
  // Reflejos fijos del lugar: seis fotos de 360 grados a lo largo de la calle, para los autos estacionados y las ventanas.
  locals(zs, hide) {
    this.loc?.forEach(l => l.rt.dispose());
    const r = this.r,
      rt = new T.WebGLCubeRenderTarget(160, {type: T.HalfFloatType}),
      c = new T.CubeCamera(0.4, 260, rt);
    this.scene.add(c);
    c.coordinateSystem = r.coordinateSystem;
    c.updateCoordinateSystem();
    const vis = hide.map(o => o.visible);
    hide.forEach(o => (o.visible = false));
    const au = r.shadowMap.autoUpdate;
    r.shadowMap.autoUpdate = false;
    const pr = this.scene.environmentIntensity;
    this.loc = zs.map(([x, z]) => {
      c.position.set(x, 1.45, z);
      c.updateMatrixWorld(true);
      for (let i = 0; i < 6; i++) {
        r.setRenderTarget(rt, i);
        r.render(this.scene, c.children[i]);
      }
      return {x, z, rt: this.pm.fromCubemap(rt.texture)};
    });
    r.shadowMap.autoUpdate = au;
    hide.forEach((o, i) => (o.visible = vis[i]));
    r.setRenderTarget(null);
    this.scene.remove(c);
    rt.dispose();
  }
  near(x, z) {
    if (!this.loc) return this.scene.environment;
    const d = q => (q.x - x) ** 2 + (q.z - z) ** 2;
    return this.loc.reduce((a, b) => (d(b) < d(a) ? b : a)).rt.texture;
  }
  // Reflejos en vivo para la chapa: una cámara de 6 caras parada en el auto; dibujamos UNA cara por cuadro.
  initProbe(hide) {
    this.hide = hide;
    this.cubeRT = new T.WebGLCubeRenderTarget(192, {type: T.HalfFloatType, generateMipmaps: false});
    this.cube = new T.CubeCamera(0.4, 260, this.cubeRT);
    this.scene.add(this.cube);
    this.face = 0;
  }
  probe(pos, all) {
    if (!this.cubeRT) return;
    const r = this.r,
      c = this.cube;
    if (this.face === 0 || all) {
      c.position.set(pos.x, pos.y + 1.0, pos.z);
      c.updateMatrixWorld(true);
      if (c.coordinateSystem !== r.coordinateSystem) {
        c.coordinateSystem = r.coordinateSystem;
        c.updateCoordinateSystem();
        c.updateMatrixWorld(true);
      }
    }
    const vis = this.hide.map(o => o.visible);
    this.hide.forEach(o => (o.visible = false));
    const au = r.shadowMap.autoUpdate;
    r.shadowMap.autoUpdate = false;
    for (let i = all ? 0 : this.face; i < (all ? 6 : this.face + 1); i++) {
      r.setRenderTarget(this.cubeRT, i);
      r.render(this.scene, c.children[i]);
    }
    r.shadowMap.autoUpdate = au;
    this.hide.forEach((o, i) => (o.visible = vis[i]));
    r.setRenderTarget(null);
    if (all || ++this.face === 6) {
      this.face = 0;
      this.carEnv = this.pm.fromCubemap(this.cubeRT.texture, this.carEnv || null);
      return this.carEnv.texture;
    }
  }
}
