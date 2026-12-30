// MATERIALES: texturas reales + "suciedad" calculada en el shader para que nada se vea repetido ni nuevo.
import * as T from 'three';
import {U, giUniforms} from './render.js';

export const TEX = {};
export async function loadTextures(base, tick) {
  const L = new T.TextureLoader();
  const color = [
    'asphalt',
    'concrete',
    'tiles',
    'plaster',
    'brick',
    'wood',
    'redtile',
    'piedra',
    'brickw',
    'canto',
    'teja',
    'grass',
    'dirt',
    'bark',
    'leaf_ash',
    'leaf_oak',
  ];
  const data = [
    'asphalt_n',
    'concrete_n',
    'tiles_n',
    'plaster_n',
    'brick_n',
    'wood_n',
    'redtile_n',
    'piedra_n',
    'canto_n',
    'bark_n',
    'road_map',
    'noise',
    'cielo',
    'car_ao',
    'tread_n',
    'leather_n',
    'disc',
  ];
  await Promise.all(
    [...color, ...data].map(async n => {
      const t = await L.loadAsync(base + n + (n === 'leather_n' || n === 'disc' ? '.png' : '.webp'));
      t.wrapS = t.wrapT = T.RepeatWrapping;
      t.anisotropy = 8;
      if (color.includes(n)) t.colorSpace = T.SRGBColorSpace;
      TEX[n] = t;
      tick();
    }),
  );
  for (const n of ['leaf_ash', 'leaf_oak']) TEX[n].wrapS = TEX[n].wrapT = T.ClampToEdgeWrapping;
  U.uNoise.value = TEX.noise;
  TEX.cielo.wrapT = T.ClampToEdgeWrapping;
  TEX.cielo.generateMipmaps = false;
  TEX.cielo.minFilter = T.LinearFilter;
  U.uSky.value = TEX.cielo;
  TEX.car_ao.flipY = false;
  TEX.leaf_ash.flipY = TEX.leaf_oak.flipY = false;
}

// "Parche": le agrega código propio a un material estándar de three.js sin reescribirlo.
export function patch(
  m,
  key,
  {vert = '', frag = '', begin = '', map = '', rough = '', end = '', normal = '', uni = {}, noflip = false} = {},
) {
  m.onBeforeCompile = s => {
    giUniforms(s);
    Object.assign(
      s.uniforms,
      {uTime: U.uTime, uNoise: U.uNoise, uSunDir: U.uSunDir, uSunCol: U.uSunCol, uNight: U.uNight, uRell: U.uRell},
      uni,
    );
    const head =
      'varying vec3 vWP; uniform float uTime,uNight,uRell; uniform sampler2D uNoise; uniform vec3 uSunDir,uSunCol;\n' +
      Object.keys(uni)
        .map(k => `uniform ${uni[k].t} ${k};\n`)
        .join('');
    s.vertexShader =
      head +
      vert +
      '\n' +
      s.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\n' + begin).replace(
        '#include <project_vertex>',
        `vec4 wp_=vec4(transformed,1.);
        #ifdef USE_INSTANCING
        wp_=instanceMatrix*wp_;
        #endif
        vWP=(modelMatrix*wp_).xyz;
        #include <project_vertex>`,
      );
    s.fragmentShader =
      head +
      frag +
      '\n' +
      s.fragmentShader
        .replace('#include <map_fragment>', '#include <map_fragment>\n' + map)
        .replace('#include <roughnessmap_fragment>', '#include <roughnessmap_fragment>\n' + rough)
        .replace('#include <normal_fragment_maps>', '#include <normal_fragment_maps>\n' + normal)
        .replace('#include <lights_fragment_end>', '#include <lights_fragment_end>\n' + end)
        // un solo píxel inválido (una división por cero) arruinaría todo el reflejo de los autos: se descarta acá
        .replace(
          '#include <opaque_fragment>',
          'if(!(dot(outgoingLight,outgoingLight)>=0.)) outgoingLight=vec3(0.);\n#include <opaque_fragment>',
        );
  };
  if (noflip) {
    const o = m.onBeforeCompile;
    m.onBeforeCompile = s => {
      o(s);
      s.fragmentShader = s.fragmentShader.replace(
        '#include <normal_fragment_begin>',
        '#include <normal_fragment_begin>\n normal=normalize(vNormal); nonPerturbedNormal=normal;',
      );
    };
  } // follaje: no invertir normales
  m.customProgramCacheKey = () => key;
  return m;
}
// piel: la luz entra y se difunde, por eso el borde de la sombra tira a rojo; "mask" detecta la piel por su color
export const PIEL = `{ vec3 k=diffuseColor.rgb; float mask=smoothstep(.10,.30,(k.r-k.b)/max(k.r,.02))*smoothstep(.08,.22,k.r)*step(k.g,k.r)*smoothstep(.61,.53,k.g/max(k.r,.02)); vec3 sv=normalize((viewMatrix*vec4(uSunDir,0.)).xyz); float nl=dot(geometryNormal,sv);
  reflectedLight.directDiffuse+=gSunVis*uSunCol*k*vec3(.045,.014,.008)*mask*smoothstep(-.45,.05,nl)*(1.-smoothstep(.05,.55,nl));
  reflectedLight.indirectDiffuse+=uRell*k*vec3(1.,.93,.86)*pow(saturate(dot(geometryNormal,geometryViewDir)),1.4); }`;
const S = o => new T.MeshStandardMaterial({roughness: 0.9, metalness: 0, ...o});
const N = (t, k = 1) => ({normalMap: TEX[t], normalScale: new T.Vector2(k, k)});

export let MAT = {};
// plano pintado de las plazas: lo leen el suelo y el pasto (4 píxeles por metro)
export const CAMPO = {x0: -64, z0: -62, w: 128, h: 296, uMask: {value: null, t: 'sampler2D'}};
export function makeMaterials() {
  // pared vieja: humedad que sube del piso, chorreadas bajo aleros y ventanas, parches de pintura saltada y retoques de otro tono
  const wall = `{ vec2 nu=vec2(vWP.x+vWP.z,vWP.y); float a=texture2D(uNoise,nu*.09).r, b=texture2D(uNoise,nu*vec2(1.1,.10)).g, c=texture2D(uNoise,nu*.45).g, e=texture2D(uNoise,nu*1.9+.3).r, fn=texture2D(uNoise,nu*6.).g;
     float yb=vWP.y-.18; float hum=1.-smoothstep(.0,.30+.75*a,yb+c*.30); float dr=smoothstep(.50,.78,b*.8+fn*.2)*smoothstep(1.0,3.0,vWP.y); float mancha=smoothstep(.56,.74,a*.65+c*.35);
     diffuseColor.rgb*=.86+.16*a+.12*fn; diffuseColor.rgb=mix(diffuseColor.rgb,diffuseColor.rgb*vec3(.62,.57,.50),clamp(hum*.75+dr*.38+mancha*.20,0.,1.)); 
     float zona=smoothstep(.52,.66,a)*(1.-smoothstep(.15,1.1,yb)); float pe=smoothstep(.66,.69,e*.55+c*.45+zona*.12)*zona; vec3 rev=vec3(.40,.375,.335)*(.75+.4*fn); diffuseColor.rgb=mix(diffuseColor.rgb,rev,pe*.8*uPeel); }`;
  const macro = k =>
    `{ float a=texture2D(uNoise,vWP.xz*.07).r, b=texture2D(uNoise,vWP.xz*.31+.5).g; diffuseColor.rgb*=${(1 - k * 0.5).toFixed(2)}+${k.toFixed(2)}*(a*.6+b*.4); }`;
  MAT.plaster = patch(S({map: TEX.plaster, ...N('plaster_n', 0.7), vertexColors: true}), 'wall', {
    map: wall,
    uni: {uPeel: {value: 1, t: 'float'}},
  });
  MAT.brick = patch(S({map: TEX.brick, ...N('brick_n', 1.1), vertexColors: true}), 'brick', {
    map: wall,
    uni: {uPeel: {value: 0, t: 'float'}},
  });
  MAT.piedra = patch(S({map: TEX.piedra, ...N('piedra_n', 1.2), vertexColors: true}), 'piedra', {
    map: wall,
    uni: {uPeel: {value: 0, t: 'float'}},
  });
  MAT.brickw = patch(S({map: TEX.brickw, ...N('brick_n', 0.8), vertexColors: true}), 'brickw', {
    map: wall,
    uni: {uPeel: {value: 0, t: 'float'}},
  });
  MAT.canto = patch(S({map: TEX.canto, ...N('canto_n', 0.8), vertexColors: true}), 'canto', {map: macro(0.6)});
  MAT.concrete = patch(S({map: TEX.concrete, ...N('concrete_n', 0.8), vertexColors: true}), 'conc', {map: macro(0.55)});
  MAT.tiles = patch(S({map: TEX.tiles, ...N('tiles_n', 0.9), vertexColors: true}), 'tiles', {map: macro(0.7)});
  MAT.redtile = patch(S({map: TEX.redtile, ...N('redtile_n', 0.6), vertexColors: true, roughness: 0.42}), 'redt', {
    map: macro(0.4),
  });
  MAT.wood = patch(S({map: TEX.wood, ...N('wood_n', 0.9), vertexColors: true, roughness: 0.62}), 'wood', {
    map: macro(0.35),
  });
  MAT.paint = S({vertexColors: true, roughness: 0.38});
  MAT.metal = S({vertexColors: true, roughness: 0.48, metalness: 0.35});
  MAT.dark = S({color: 0x0a0908, roughness: 1});
  MAT.curtain = patch(S({vertexColors: true, side: T.DoubleSide, emissive: 0xffb066, emissiveIntensity: 0}), 'curt', {
    map: `{ float f=sin((vWP.x+vWP.z)*52.+texture2D(uNoise,vec2(vWP.x+vWP.z,1.)*.3).r*9.); diffuseColor.rgb*=.72+.28*f; totalEmissiveRadiance*=step(.56,texture2D(uNoise,floor(vec2(vWP.x*.2,vWP.z*.28))*.137).a)*(.6+.4*f); }`,
  });
  // vidrio de casa: casi negro, refleja el cielo; más opaco cuanto más rasante (Fresnel)
  MAT.glass = patch(
    S({color: 0x0b1012, roughness: 0.04, envMapIntensity: 1.5, transparent: true, opacity: 0.42, depthWrite: false}),
    'glass',
    {end: `{ float f=pow(1.-saturate(dot(geometryNormal,geometryViewDir)),4.); diffuseColor.a=mix(.40,.96,f); }`},
  );
  MAT.lamp = S({color: 0x222222, emissive: 0xffd9a0, emissiveIntensity: 0, roughness: 0.3});
  MAT.roofFlat = patch(S({map: TEX.teja, color: 0xb25a3a, vertexColors: true}), 'roofF', {
    map: `{ float w=sin(vMapUv.x*6.2832*2.5); diffuseColor.rgb*=.52+.30*w+.2*smoothstep(.0,.15,fract(vMapUv.y*1.3889)); }`,
  });
  // tejas coloniales: cada una con su tono; líquenes en las zonas húmedas
  MAT.teja = patch(S({map: TEX.teja, color: 0xffffff, roughness: 0.88}), 'teja', {
    map: `{ float a=texture2D(uNoise,vWP.xz*.12+vWP.y*.1).r,b=texture2D(uNoise,vWP.xz*.8).g; diffuseColor.rgb*=.78+.42*a; diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.20,.19,.15),smoothstep(.56,.80,b*.55+a*.5)*.55); }`,
  });
  MAT.bark = patch(S({map: TEX.bark, ...N('bark_n', 1.3), color: 0xb8ada0}), 'bark', {
    map: `{ float a=texture2D(uNoise,vWP.xy*.7).g; diffuseColor.rgb*=.75+.5*a; diffuseColor.rgb*=mix(.62,1.,smoothstep(.1,.7,vWP.y)); }`,
  });
  MAT.pole = patch(S({map: TEX.wood, ...N('wood_n', 0.6), vertexColors: true}), 'pole', {
    map: `{ float a=texture2D(uNoise,vec2(vWP.x*2.+vWP.z*2.,vWP.y*.22)).g; diffuseColor.rgb*=.6+.7*a; diffuseColor.rgb*=mix(.7,1.,smoothstep(.1,1.2,vWP.y)); }`,
  });
  MAT.dirt = patch(S({map: TEX.dirt, vertexColors: true}), 'dirt', {map: macro(0.6)});
  // césped del suelo: mezcla con tierra seca según ruido, como la vereda real
  MAT.grass = patch(S({map: TEX.grass, roughness: 1}), 'grassg', {
    uni: {uDirt: {value: TEX.dirt, t: 'sampler2D'}},
    map: `{ float a=texture2D(uNoise,vWP.xz*.09).r,b=texture2D(uNoise,vWP.xz*.42).g; float d=smoothstep(.54,.80,a*.6+b*.5); vec3 e=texture2D(uDirt,vWP.xz*.45).rgb; diffuseColor.rgb*=(.70+.5*b)*vec3(.90,.74,.80); float am=smoothstep(.40,.72,texture2D(uNoise,vWP.xz*.17+.4).r); diffuseColor.rgb=mix(diffuseColor.rgb,diffuseColor.rgb*vec3(1.55,1.22,.95),am*.55); diffuseColor.rgb=mix(diffuseColor.rgb,e*vec3(.86,.90,.86),d*.85); }`,
  });
  // calzada: dos escalas de asfalto + grietas, parches, huellas y agua junto al cordón.
  // modo 0 = la cuadra, 1 = calle que cruza, 2 = la avenida, 3 = la vuelta del final (todo se mide desde su cordón redondo)
  const road = (key, sw, x) =>
    patch(S({map: TEX.asphalt, ...N('asphalt_n', 0.75), roughness: 0.92}), 'road', {
      uni: {uRoad: {value: TEX.road_map, t: 'sampler2D'}, uX: {value: x, t: 'float'}, uSwap: {value: sw, t: 'float'}},
      map: `vec2 rw=uSwap>2.5?vWP.xz:uSwap>1.5?vec2(vWP.x-uX,vWP.z):uSwap>.5?vec2(vWP.z-uX,vWP.x):vWP.xz; float ax=abs(rw.x),disco=step(2.5,uSwap);
      if(disco>.5){ float d=8.15-length(vWP.xz-vec2(-.5,155.8)); if(vWP.z<150.){ float s=smoothstep(143.,149.2,vWP.z); d=max(d,mix(3.6,4.65,s)-abs(vWP.x+.5*s)); } ax=3.6-max(d,0.); }
      vec3 a1=texture2D(map,rw/1.55).rgb,a2=texture2D(map,rw.yx/2.7+.37).rgb; float nz=texture2D(uNoise,rw*.05).r, n2=texture2D(uNoise,rw*.35).g; vec3 rc=mix(a1,a2,smoothstep(.42,.60,nz));
      vec3 rm=texture2D(uRoad,disco>.5?vec2(rw.x*.088+.1,rw.y*.031+.3):vec2((rw.x+4.)/8.,rw.y/32.)).rgb; float inSt=uSwap>1.5?smoothstep(3.6,4.6,abs(rw.y+67.2)):uSwap>.5?smoothstep(3.6,4.6,abs(rw.y))*smoothstep(3.6,4.6,abs(rw.y-58.6)):smoothstep(3.6,4.6,abs(rw.y+67.2));
      rc*=vec3(1.26,1.22,1.13)*(.80+.42*nz); if(disco>.5){ float gr=dot(texture2D(map,rw.yx/.61+.17).rgb,vec3(.9)); rc=mix(rc,vec3(dot(rc,vec3(.33))),.55)*vec3(.80,.76,.78)*(.78+.44*gr); } if(uSwap>1.5&&disco<.5) rc=mix(rc,vec3(dot(rc,vec3(.33)))*vec3(1.42,1.38,1.28),.75); rc*=1.-mix(.56,.26,disco)*rm.r; rc=mix(rc,rc*vec3(.70,.71,.73),rm.g*.8*inSt*(1.-disco)); rc*=1.-.30*smoothstep(.55,.9,rm.b);
      float tr=exp(-pow((abs(ax-1.55)-.75)*2.6,2.)); rc*=1.+.07*tr*inSt*(1.-disco); float ed=smoothstep(2.2,3.3,ax)*inSt; rc=mix(rc,rc*vec3(.80,.74,.64),ed*(.35+.8*n2));
      // franja de hormigón que tapa el caño: arranca pasando los 118 m y cruza toda la vuelta
      if(uSwap<.5||disco>.5){ float w=(texture2D(uNoise,vec2(vWP.z*.09,.4)).r-.5)*.5+(n2-.5)*.10, fj=(1.-smoothstep(.50,.56,abs(vWP.x-.25+w*.5)))*smoothstep(117.6,118.4,vWP.z+w); vec3 h=vec3(dot(a2,vec3(.33)))*vec3(1.78,1.72,1.60)*(.85+.3*nz); h*=1.-.5*smoothstep(.02,.0,abs(fract(vWP.z/3.1)-.5)*3.1-.012)*fj; rc=mix(rc,h*(1.-.35*rm.r),fj*.9); }
      float wx=ax-3.40+(texture2D(uNoise,vec2(rw.y*.11,.2)).g-.5)*.22; float wet=(1.-smoothstep(.05,.20,abs(wx)))*smoothstep(.36,.52,texture2D(uNoise,vec2(rw.y*.028,.7+.2*sign(rw.x))).r)*inSt*(1.-disco); rc*=1.-.62*wet;
      diffuseColor.rgb=rc*diffuse;`,
      rough: `roughnessFactor=mix(roughnessFactor,.10,wet*.92); roughnessFactor-=.18*rm.g*inSt;`,
      normal: `normal=normalize(mix(normal,nonPerturbedNormal,wet*.9));`,
    });
  MAT.avenida = road('ra', 2, 58.6);
  MAT.vuelta = road('rv', 3, 0);
  // playón del supermercado: hormigón a la vista, juntas cada 4,6 m, manchas de aceite y marcas de cubiertas
  MAT.playon = patch(S({map: TEX.asphalt, ...N('asphalt_n', 0.45), roughness: 0.9}), 'playon', {
    map: `{ vec2 p=vWP.xz; vec3 a=texture2D(map,p/2.1).rgb,b=texture2D(map,p.yx/3.3+.2).rgb; float n=texture2D(uNoise,p*.045).r,m=texture2D(uNoise,p*.33).g,k=texture2D(uNoise,vec2(p.x*.05,p.y*.9)).r; float l=dot(mix(a,b,n),vec3(.33)); vec3 c=mix(vec3(l),vec3(.30),.25)*vec3(1.34,1.25,1.09)*(.70+.50*n)*(.88+.24*texture2D(uNoise,p*2.7).r); vec2 j=abs(fract(p/4.6)-.5)*4.6; float jt=1.-smoothstep(.008,.022,min(j.x,j.y)); c*=1.-.55*jt; c*=1.-.40*smoothstep(.62,.80,m*.6+n*.5); c*=1.-.16*smoothstep(.55,.75,k); diffuseColor.rgb=c; }`,
  });
  // pasto de plaza: verde o seco según un plano pintado (uMask: rojo = tierra pisada, verde = sequedad, azul = donde crece pasto)
  MAT.campo = patch(S({map: TEX.grass, roughness: 1}), 'campo', {
    uni: {uDirt: {value: TEX.dirt, t: 'sampler2D'}, uMask: CAMPO.uMask},
    map: `{ vec4 k=texture2D(uMask,(vWP.xz-vec2(${CAMPO.x0}.,${CAMPO.z0}.))/vec2(${CAMPO.w}.,${CAMPO.h}.)); vec3 g1=texture2D(map,vWP.xz/1.9).rgb,g2=texture2D(map,vWP.zx/3.1+.3).rgb; float a=texture2D(uNoise,vWP.xz*.06).r,b=texture2D(uNoise,vWP.xz*.42).g,c=texture2D(uNoise,vWP.xz*.021+.6).g; vec3 g=mix(g1,g2,smoothstep(.4,.6,a)); float l=dot(g,vec3(.33));
      vec3 ver=g*(.66+.5*b)*vec3(.92,.80,.82),sec=vec3(l)*mix(vec3(1.62,1.30,.76),vec3(1.95,1.66,1.10),b)*(.78+.40*a); float s=clamp(k.g*1.35-.25+(c-.5)*1.3+(b-.5)*.5,0.,1.); vec3 t=texture2D(uDirt,vWP.xz*.30).rgb; t=mix(t,vec3(dot(t,vec3(.4,.4,.2))),.45)*(.86+.35*b)*vec3(1.62,1.52,1.36);
      float d=clamp(k.r*1.25-.12+(b-.5)*.55*step(.02,k.r),0.,1.); diffuseColor.rgb=mix(mix(ver,sec,s),t,max(d,smoothstep(.66,.86,a*.5+b*.55)*.55)); }`,
  });
  // --- interiores ---
  MAT.muro = patch(S({map: TEX.plaster, ...N('plaster_n', 0.3), vertexColors: true, roughness: 0.88}), 'muro', {
    map: `{ float a=texture2D(uNoise,vec2(vWP.x+vWP.z,vWP.y)*.22).r; diffuseColor.rgb=mix(vec3(dot(diffuseColor.rgb,vec3(.33))),vec3(.62),.80)*(.95+.10*a); diffuseColor.rgb*=1.-.10*(1.-smoothstep(.0,.5,vWP.y-.22)); }`,
  });
  MAT.techo = patch(S({vertexColors: true, roughness: 0.95}), 'techo', {
    map: `{ float a=texture2D(uNoise,vWP.xz*.30).r; diffuseColor.rgb*=.94+.10*a; }`,
  });
  // cerámica de 40 cm con junta: brillo suave y cada pieza apenas distinta
  MAT.ceram = patch(S({vertexColors: true, roughness: 0.24}), 'ceram', {
    map: `vec2 cq=vWP.xz/.40,ci=floor(cq),cf=abs(fract(cq)-.5); float cj=smoothstep(.489,.497,max(cf.x,cf.y)); { float h=fract(sin(dot(ci,vec2(127.1,311.7)))*43758.5),a=texture2D(uNoise,vWP.xz*.9+h).r,b=texture2D(uNoise,vWP.xz*4.+h*3.).g; diffuseColor.rgb*=(.90+.10*h)*(.90+.12*a+.06*b); diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.20,.19,.175),cj*.8); }`,
    rough: `{ float a=texture2D(uNoise,vWP.xz*1.7).g; roughnessFactor=mix(.17+.16*a,.85,cj); }`,
  });
  MAT.azulejo = patch(S({vertexColors: true, roughness: 0.16}), 'azulejo', {
    map: `vec2 aq=vec2(vWP.x+vWP.z,vWP.y)/.15,ai=floor(aq),af=abs(fract(aq)-.5); float aj=smoothstep(.482,.494,max(af.x,af.y)); { float h=fract(sin(dot(ai,vec2(127.1,311.7)))*43758.5); diffuseColor.rgb*=vec3(.70,.71,.69)*(.93+.07*h); diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.34,.33,.31),aj); }`,
    rough: `roughnessFactor=mix(.14,.8,aj);`,
  });
  // piso de madera: tablas de 12 cm corridas, con veta y junta fina
  MAT.parq = patch(S({vertexColors: true, roughness: 0.42}), 'parq', {
    map: `float pj; { float f=vWP.z/.115,i=floor(f),h=fract(sin(i*91.7)*4375.5),l=vWP.x/1.15+h*7.,j=floor(l),k=fract(sin(i*37.1+j*113.7)*9137.3); vec2 g=vec2(vWP.x*.42+k*9.,vWP.z*7.+k*5.); float a=texture2D(uNoise,g).r,b=texture2D(uNoise,g*vec2(1.7,3.1)+.3).g,c=texture2D(uNoise,vec2(vWP.x*.11+k*3.,k*7.)).r; float v=smoothstep(.30,.72,a*.62+b*.38); diffuseColor.rgb=mix(vec3(.185,.098,.047),vec3(.43,.265,.145),v)*(.80+.30*k)*(.86+.26*c); pj=max(smoothstep(.478,.494,abs(fract(f)-.5)),smoothstep(.4968,.4990,abs(fract(l)-.5))); diffuseColor.rgb*=1.-.66*pj; }`,
    rough: `{ float a=texture2D(uNoise,vWP.xz*1.3).g; roughnessFactor=mix(.28+.20*a,.9,pj); }`,
  });
  // granito reconstituido del supermercado: fondo gris claro con granos de tres tamaños
  MAT.granito = patch(S({vertexColors: true, roughness: 0.34}), 'granito', {
    map: `{ vec2 p=vWP.xz; vec3 c=vec3(.40,.385,.355); for(int i=0;i<3;i++){ float s=i==0?46.:i==1?92.:170.; vec2 q=p*s+float(i)*3.7,b=floor(q),f=fract(q)-.5; vec3 h=fract(sin(vec3(dot(b,vec2(127.1,311.7)),dot(b,vec2(269.5,183.3)),dot(b,vec2(419.2,371.9))))*43758.5); float d=length(f-(h.xy-.5)*.5); float g=1.-smoothstep(.18+.22*h.z,.26+.22*h.z,d),lj=clamp(1.-fwidth(q.x)*.9,0.,1.); c=mix(c,h.x<.45?vec3(.13,.12,.11):h.x<.75?vec3(.62,.60,.56):vec3(.33,.24,.17),g*.60*lj); } float n=texture2D(uNoise,p*.12).r,m=texture2D(uNoise,p*.9).g; vec2 j=abs(fract(p/1.5)-.5)*1.5; diffuseColor.rgb*=c*(.84+.20*n+.10*m)*(1.-.35*(1.-smoothstep(.002,.007,min(j.x,j.y)))); }`,
    rough: `{ float a=texture2D(uNoise,vWP.xz*.6).g; roughnessFactor=.24+.26*a; }`,
  });
  MAT.mueble = patch(S({vertexColors: true, roughness: 0.46}), 'mueble', {
    map: `{ float a=texture2D(uNoise,(vWP.xz+vWP.y)*1.7).r; diffuseColor.rgb*=.92+.14*a; }`,
  });
  MAT.tela = patch(S({vertexColors: true, roughness: 0.95}), 'tela', {
    map: `{ float a=texture2D(uNoise,(vWP.xy+vWP.zx)*3.).r,b=texture2D(uNoise,(vWP.xy+vWP.zx)*26.).g; diffuseColor.rgb*=.78+.22*a+.16*b; }`,
  });
  MAT.tubo = S({color: 0x111111, emissive: 0xffffff, emissiveIntensity: 6, vertexColors: false}); // tubos de LED y plafones
  MAT.calido = S({color: 0x8a8070, emissive: 0xffc98a, emissiveIntensity: 0, roughness: 0.8, side: T.DoubleSide}); // pantallas de lámparas de la casa
  MAT.plafon = S({color: 0xd8d6d0, emissive: 0xfff0d8, emissiveIntensity: 0, roughness: 0.5});
  MAT.asphalt = road('r0', 0, 0);
  MAT.cross2 = road('r2', 1, -67.2);
  MAT.cross2.color.set(0xb9b9bd);
  // datos para el trazador de luz: color medio de los pisos que se pintan en el shader, y qué materiales iluminan
  const alb = (k, c) => (MAT[k].userData.alb = c);
  alb('parq', [0.33, 0.215, 0.125]);
  alb('granito', [0.34, 0.32, 0.29]);
  alb('azulejo', [0.64, 0.65, 0.63]);
  alb('muro', [0.62, 0.62, 0.62]);
  alb('playon', [0.32, 0.295, 0.255]);
  for (const k of ['asphalt', 'cross2', 'vuelta']) alb(k, [0.235, 0.222, 0.2]);
  alb('avenida', [0.33, 0.315, 0.29]);
  MAT.campo.userData.campo = 1;
  MAT.tubo.userData.emi = 1;
  MAT.calido.userData.emi = 2;
  MAT.plafon.userData.emi = 3;
}
