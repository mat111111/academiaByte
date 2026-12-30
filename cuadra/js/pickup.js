// PICKUP MEDIANA DOBLE CABINA: diseño propio, sin marca. Cabina, caja abierta y barra antivuelco.
import * as T from 'three';
import {TEX, patch} from './mats.js';
import {shell, tab, ss, g2} from './piel.js';
import {lamina, malla} from './formas.js';
export const OJO = new T.Vector3(0.366, 1.485, -0.2);

// 5,36 m de largo, 1,90 de ancho, 1,86 de alto, 3,27 entre ejes, cubierta de 80 cm
export const DIM = {front: 1.66, rear: -1.61, track: 0.81, r: 0.4};

// --- perfiles: línea de cintura, línea central del techo, y borde del techo (x e y). z crece hacia adelante ---
export const Q = {
  belt: tab([
    [-2.86, 1.13],
    [-2.4, 1.145],
    [-1.1, 1.15],
    [0, 1.13],
    [1, 1.115],
    [1.8, 1.09],
    [2.3, 1.055],
    [2.62, 1.0],
  ]),
  top: tab([
    [-2.86, 1.14],
    [-1.6, 1.158],
    [-1.22, 1.16],
    [-1.17, 1.165],
    [-1.13, 1.3],
    [-1.07, 1.62],
    [-1.0, 1.795],
    [-0.93, 1.835],
    [-0.6, 1.862],
    [-0.2, 1.868],
    [0.2, 1.845],
    [0.36, 1.8],
    [0.7, 1.54],
    [1.05, 1.262],
    [1.13, 1.228],
    [1.25, 1.222],
    [1.7, 1.205],
    [2.2, 1.165],
    [2.45, 1.105],
    [2.62, 1.015],
  ]),
  cantX: tab([
    [-2.86, 0.8],
    [-2.7, 0.875],
    [-1.25, 0.882],
    [-1.16, 0.86],
    [-1.07, 0.735],
    [-0.95, 0.695],
    [-0.2, 0.69],
    [0.3, 0.7],
    [0.7, 0.765],
    [1.05, 0.835],
    [1.2, 0.845],
    [1.8, 0.83],
    [2.3, 0.78],
    [2.5, 0.62],
    [2.62, 0.35],
  ]),
  cantY: tab([
    [-2.86, 1.136],
    [-2.4, 1.152],
    [-1.22, 1.157],
    [-1.17, 1.16],
    [-1.13, 1.27],
    [-1.07, 1.56],
    [-1.0, 1.735],
    [-0.93, 1.775],
    [-0.6, 1.8],
    [-0.1, 1.8],
    [0.2, 1.785],
    [0.36, 1.735],
    [0.7, 1.475],
    [1.05, 1.2],
    [1.13, 1.172],
    [1.8, 1.145],
    [2.3, 1.105],
    [2.62, 1.008],
  ]),
  // por altura (0 = zócalo, 1 = cintura): medio ancho, y hasta dónde llegan la trompa y la cola
  wid: tab([
    [0, 0.84],
    [0.06, 0.885],
    [0.2, 0.905],
    [0.45, 0.918],
    [0.7, 0.922],
    [0.88, 0.918],
    [1, 0.897],
  ]),
  fr: tab([
    [0, 2.4],
    [0.08, 2.5],
    [0.2, 2.575],
    [0.45, 2.6],
    [0.75, 2.595],
    [0.9, 2.575],
    [1, 2.52],
  ]),
  re: tab([
    [0, -2.72],
    [0.06, -2.765],
    [0.12, -2.778],
    [0.38, -2.78],
    [0.45, -2.755],
    [0.8, -2.76],
    [1, -2.75],
  ]),
  NS: 420,
  NV: 52,
  NU: 54,
  y0: z => 0.43 + 0.07 * ss(1.9, 2.5, z) + 0.05 * ss(-2.0, -2.7, z),
  hood: (x, z) => ss(1.15, 1.45, z) * ss(2.55, 2.1, z) * (0.026 * ss(0.66, 0.54, x) - 0.014 * ss(0.3, 0.18, x)), // lomo ancho con canal al medio
  sculpt(x, y, z, v, side) {
    let zz = z;
    const q = x / Q.wid(v);
    zz += 0.1 * g2(q, 0.88, 0.11) * ss(1.9, 2.2, z); // trompa más cuadrada
    zz -= 0.115 * g2(q, 0.9, 0.12) * ss(-2.1, -2.4, z);
    // guardabarros con repisa: salen parejos y cortan arriba, como en una camioneta de trabajo
    for (const c of [DIM.front, DIM.rear])
      x += side * 0.05 * ss(0.74, 0.6, Math.abs(z - c)) * ss(0.35, 0.5, y) * (1 - ss(0.98, 1.05, y));
    const door = ss(1.02, 0.9, z) * ss(-1.05, -0.95, z);
    x -= side * door * 0.024 * g2(y, 0.76, 0.12);
    const F = ss(2.42, 2.56, z);
    zz -= F * 0.05 * ss(0.58, 0.54, x) * ss(0.8, 0.83, y) * (1 - ss(1.0, 1.02, y)); // parrilla hundida
    zz += F * 0.05 * ss(0.9, 0.7, x) * ss(0.56, 0.6, y) * (1 - ss(0.74, 0.77, y)); // paragolpes
    zz -= F * 0.05 * ss(0.5, 0.46, x) * ss(0.56, 0.575, y) * (1 - ss(0.63, 0.64, y));
    const R = ss(-2.66, -2.74, z);
    zz += R * 0.028 * ss(0.66, 0.63, x) * ss(0.86, 0.88, y) * (1 - ss(1.03, 1.05, y)); // portón con estampado
    zz -= R * 0.07 * ss(0.93, 0.8, x) * (1 - ss(0.665, 0.68, y)); // paragolpes con escalón
    return [x, zz];
  },
};

// --- formas: el mismo recorte lo usan la chapa, el vidrio, el forro interior y la sombra ---
const n = x => Number(x).toFixed(4);
const FORMAS = `
  float up=step(1.5,vA.y),u=vA.x; vec3 vC=vL;
  float X=abs(vL.x),Y=vL.y,Z=vL.z; float px=clamp(length(vec3(fwidth(X),fwidth(Y),fwidth(Z)))*.55,.0003,.012);
  #define IN(d) (1.-smoothstep(-px,px,(d)))
  #define LINE(d,w) (1.-smoothstep((w),(w)+px*1.4,abs(d)))
  float wd=min(length(vec2(vL.z-(${n(DIM.front)}),vL.y-${n(DIM.r)})),length(vec2(vL.z-(${n(DIM.rear)}),vL.y-${n(DIM.r)})));
  bool hueco=(up<.5&&X>.55&&wd<.468)||(up>.5&&u>.5&&X<.755&&Z<-1.205&&Z>-2.655); // pasos de rueda y caja abierta
  float dlo=max(max(.070-u,u-.375),max((Z-(.930-1.52*u))*.55,((-.985+.10*u)-Z)*.75)); float sz=1.-smoothstep(.42,.44,u);
  float parante=IN(abs(Z+.085)-.045);
  float tz=smoothstep(.50,.52,u); float ws=max(max(.360-Z,Z-1.030),.568-u), rw=max(max(Z+1.045,-1.120-Z),.66-u);
  float gLat=up*IN(dlo)*sz, gDel=up*IN(ws)*tz, gTra=up*IN(rw)*tz; float glass=max(gLat*(1.-parante),max(gDel,gTra));
`;
const VAR = 'varying vec2 vA; varying vec3 vL; varying vec3 vN0; varying vec3 vVL;\n',
  VBEG = 'vA=aP; vL=position; vN0=normal; vVL=(inverse(modelMatrix)*vec4(cameraPosition,1.)).xyz-position;';

export function buildPickup(mats, plateTex) {
  const G = new T.Group();
  const uni = {
    uPaint: {value: new T.Color(0.006, 0.022, 0.08), t: 'vec3'},
    uPM: {value: 0.55, t: 'float'},
    uHead: {value: 1, t: 'float'},
    uTail: {value: 1, t: 'float'},
    uTurn: {value: new T.Vector2(), t: 'vec2'},
    uPlate: {value: plateTex, t: 'sampler2D'},
  };
  // pintura de auto = tres capas: color metalizado con escamas, barniz transparente encima, y polvo de calle
  const m = new T.MeshPhysicalMaterial({
    color: 0xffffff,
    roughness: 0.34,
    metalness: 0,
    clearcoat: 1,
    clearcoatRoughness: 0.018,
    envMapIntensity: 1.1,
  });
  patch(m, 'sedanP', {
    uni,
    vert: 'attribute vec2 aP; ' + VAR,
    frag: VAR,
    begin: VBEG,
    map:
      FORMAS +
      `
      if(hueco||glass>.5) discard;
      vec3 vd=normalize(vVL); // dirección hacia el ojo, en coordenadas del auto: sirve para simular profundidad detrás de la superficie
      #define DENTRO(h) (vC-vd*((h)/max(abs(dot(vd,vN0)),.30)))
      float cc=1.,rgh=.34,met=uPM; vec3 col=uPaint,emi=vec3(0.),negro=vec3(.009,.009,.010); float gap=0.;
      float front=smoothstep(.35,.6,vN0.z)*step(1.8,Z),rear=smoothstep(.35,.6,-vN0.z)*step(Z,-2.3)*(1.-up),sideF=1.-max(front,rear);
      float clad=0.,cromo=0.,piano=0.;
      if(up<.5){ // costado: puertas, corte cabina-caja, manijas, tapa de combustible, molduras negras de guardabarros
        float yb=step(.545,Y); gap=max(gap,max(LINE(Z-(1.010-.05*smoothstep(.95,.6,Y)),.003),LINE(Z+.085,.003))*yb); gap=max(gap,LINE(Z-(-1.030+.16*smoothstep(1.,.62,Y)),.003)*yb); gap=max(gap,LINE(Y-.548,.003)*step(-.87,Z)*step(Z,.96)); gap=max(gap,LINE(Z+1.155,.006)); gap*=sideF;
        for(int i=0;i<2;i++){ vec2 h=abs(vec2(Z-(i==0?.075:-.865),Y-1.035))-vec2(.100,.018); float dh=length(max(h,0.))+min(max(h.x,h.y),0.)-.008; piano=max(piano,IN(dh)*sideF); gap=max(gap,LINE(dh,.0018)*sideF); }
        gap=max(gap,LINE(length(max(vec2(abs(Z+2.28)-.055,abs(Y-.985)-.05),0.))-.02,.0018)*sideF*step(0.,vL.x));
        clad=max(IN(wd-.545),IN(Y-.500))*sideF*step(Y,.965);
        float va=max(abs(Z-1.135-.10*(Y-.95))-.075,abs(Y-.985)-.020); piano=max(piano,IN(va)*sideF); cromo=max(cromo,LINE(va,.003)*sideF*.8); }
      if(up<.5&&Z>1.9){ // trompa: una sola pieza negra de faro a faro, con la barra de luz arriba y los tres trazos de la familia
        float gr=max(X-.560,abs(Y-.905)-.100); float g=IN(gr)*front; vec3 q=DENTRO(.04); vec2 hx=q.xy/vec2(.060,.040); hx.x+=.5*mod(floor(hx.y),2.); vec2 hc=abs(fract(hx)-.5); float mal=smoothstep(.34,.42,max(hc.x,hc.y)); col=mix(col,mix(vec3(.0015),vec3(.028),mal),g); met=mix(met,0.,g); rgh=mix(rgh,.45,g); cc*=1.-g;
        float br=max(X-.560,abs(Y-.905)-.017); col=mix(col,vec3(.05),IN(br)*front); cromo=max(cromo,LINE(br,.003)*front*.7);
        float tr0=IN(max(X-.560,abs(Y-1.012)-.0055))*front; emi+=vec3(.92,.96,1.)*tr0*uHead*1.1; col=mix(col,vec3(.75),tr0); met*=1.-tr0; cromo=max(cromo,LINE(gr,.006)*front*.5);
        float hh=max(max(abs(Y-.930)-(.088-.03*smoothstep(2.35,2.1,Z)),.575-X),2.10-Z); float L=IN(hh); vec3 h=DENTRO(.04); float hX=abs(h.x)+max(0.,2.45-h.z)*.6,hY=h.y-.930; vec3 lc=vec3(.010,.011,.012)+vec3(.04)*smoothstep(.35,.5,abs(fract(hY*70.)-.5)); float tr=0.,le=0.;
        for(int i=0;i<3;i++) tr=max(tr,IN(max(abs(hX-(.640+float(i)*.045)-hY*.35)-.0075,abs(hY)-.058))); for(int i=0;i<2;i++){ vec2 o=vec2(hX-.840,hY-.030+float(i)*.060); le=max(le,IN(max(abs(o.x)-.048,abs(o.y)-.019))); }
        col=mix(col,mix(mix(lc,vec3(.35,.39,.45),le*.7),vec3(.85),tr),L); met=mix(met,.1,L); rgh=mix(rgh,.06,L); emi+=(vec3(.95,.97,1.)*le*.9+vec3(.92,.96,1.)*tr*1.6)*L*uHead; emi+=vec3(1.6,.55,.02)*tr*L*(vL.x>0.?uTurn.x:uTurn.y); gap=max(gap,LINE(hh,.0035));
        clad=max(clad,IN(Y-.775)*step(2.0,Z)); gap=max(gap,LINE(Y-.777,.003)); float bo=IN(max(X-.470,abs(Y-.600)-.030))*front; col=mix(col,vec3(.002),bo); clad*=1.-bo;
        float an=IN(max(abs(X-.700)-.080,abs(Y-.660)-.032))*front; clad*=1.-an; col=mix(col,vec3(.004),an); met*=1.-an; emi+=vec3(1.,.95,.85)*IN(max(abs(X-.700)-.055,abs(Y-.660)-.012))*front*uHead*.5; float pr0=IN(max(X-.60,Y-.545))*front; cromo=max(cromo,pr0*.8); }
      if(up<.5&&Z<-2.2){ // cola: luces verticales, portón y paragolpes negro
        float tl=max(max(.735-X,abs(Y-.930)-.170),Z+2.60); float L=IN(tl); vec3 h=DENTRO(.03); float tr=0.; for(int i=0;i<3;i++) tr=max(tr,IN(max(abs(h.y-(1.035-float(i)*.082)-(abs(h.x)-.82)*.35)-.010,.755-abs(h.x)))); col=mix(col,vec3(.055,.002,.003),L); met*=1.-L; rgh=mix(rgh,.07,L); emi+=vec3(1.,.03,.018)*L*(tr*2.+.08)*uTail; emi+=vec3(1.5,.45,.02)*tr*L*(vL.x>0.?uTurn.x:uTurn.y); gap=max(gap,LINE(tl,.003));
        gap=max(gap,LINE(max(X-.715,.700-Y),.004)*rear*step(.69,Y)); clad=max(clad,IN(Y-.675)*step(Z,-2.25)); vec2 mh=abs(vec2(X,Y-1.085))-vec2(.09,.022); piano=max(piano,IN(max(mh.x,mh.y))*rear); }
      float pf=max(abs(X)-.205,abs(Y-.700)-.058),pr=max(abs(X)-.205,abs(Y-.600)-.060); float P=up<.5?max(IN(pf)*front,IN(pr)*rear):0.;
      clad*=1.-P; piano*=1.-P; cromo*=1.-P;
      col=mix(col,vec3(.017,.017,.018),clad); rgh=mix(rgh,.62,clad); met*=1.-clad; cc*=1.-clad; col=mix(col,negro,piano); met*=1.-piano; rgh=mix(rgh,.12,piano);
      col=mix(col,vec3(.20,.205,.215),cromo); met=mix(met,1.,cromo); rgh=mix(rgh,.30,cromo); cc*=1.-cromo*.7;
      if(P>.01){ vec2 q=Z>0.?vec2(.5+vL.x/.41,(.700+.058-Y)/.116):vec2(.5-vL.x/.41,(.600+.060-Y)/.120); col=mix(col,texture2D(uPlate,q).rgb,P); rgh=mix(rgh,.45,P); met*=1.-P; cc*=1.-P; }
      if(up>.5){ // marcos, capó, tapas negras de la caja
        float marco=max(IN(dlo-.018)*sz*(1.-IN(dlo)),parante*IN(dlo)*sz); marco=max(marco,max(IN(ws-.022)*tz,IN(rw-.02)*tz)); col=mix(col,negro,marco); met*=1.-marco; rgh=mix(rgh,.2,marco);
        gap=max(gap,LINE(X-(.800-.04*smoothstep(1.2,2.3,Z)),.003)*step(1.09,Z)*step(Z,2.40)*tz); gap=max(gap,LINE(Z-2.40+.10*X*X,.003)*step(X,.76)); float cw=IN(abs(Z-1.075)-.040)*step(X,.80); col=mix(col,negro,cw); rgh=mix(rgh,.7,cw); met*=1.-cw; cc*=1.-cw;
        gap=max(gap,LINE(Z+1.155,.006)); float bor=step(Z,-1.17)*IN(X-.862); col=mix(col,vec3(.015),bor); met*=1.-bor; rgh=mix(rgh,.7,bor); cc*=1.-bor; }
      col=mix(col,vec3(.0012),gap); met*=1.-gap; cc*=1.-gap; rgh=mix(rgh,.9,gap);
      float du=texture2D(uNoise,vec2(vWP.x+vWP.z,vWP.y)*.4).g,hu=texture2D(uNoise,vL.xz*1.7+vL.y).r; col=mix(col,vec3(.24,.21,.16),(1.-smoothstep(.22,.60,Y))*(.02+.13*du)); rgh+=.10*hu*(1.-smoothstep(.3,1.,Y));
      diffuseColor.rgb=col; totalEmissiveRadiance+=emi*2.2;`,
    rough: 'roughnessFactor=rgh;',
    // escamas metálicas (dan chispa bajo el sol) y "piel de naranja" del barniz: apenas ondula el reflejo, como en un auto real
    normal: `{ float cerca=1.-smoothstep(.0015,.006,px); vec3 cel=floor(vL*420.); vec3 r=fract(sin(vec3(dot(cel,vec3(127.1,311.7,74.7)),dot(cel,vec3(269.5,183.3,246.1)),dot(cel,vec3(113.5,271.9,124.6))))*43758.5453)-.5; normal=normalize(normal+r*.16*cerca*met);
      vec2 a=texture2D(uNoise,vL.zy*3.1+vL.x).rg-.5,b=texture2D(uNoise,vL.xz*3.1).rg-.5; clearcoatNormal=normalize(clearcoatNormal+vec3(a.x+b.x,a.y+b.y,a.x-b.y)*.0075); }`,
  });
  const o0 = m.onBeforeCompile;
  m.onBeforeCompile = s => {
    o0(s);
    s.fragmentShader = s.fragmentShader
      .replace('#include <metalnessmap_fragment>', '#include <metalnessmap_fragment>\n metalnessFactor=met;')
      .replace('#include <lights_physical_fragment>', '#include <lights_physical_fragment>\n material.clearcoat*=cc;');
    // el código de la normal necesita que clearcoatNormal ya exista: se mueve después de ese bloque
    const k = s.fragmentShader.indexOf('{ float cerca='),
      e = s.fragmentShader.indexOf('*.0075); }', k) + 10,
      blk = s.fragmentShader.slice(k, e);
    s.fragmentShader = (s.fragmentShader.slice(0, k) + s.fragmentShader.slice(e)).replace(
      '#include <clearcoat_normal_fragment_maps>',
      '#include <clearcoat_normal_fragment_maps>\n' + blk,
    );
  };
  m.shadowSide = T.DoubleSide;
  const geo = shell(Q),
    body = new T.Mesh(geo, m);
  body.castShadow = body.receiveShadow = true;
  G.add(body);
  // la sombra también tiene ventanas: por ahí entra el sol a la cabina
  const recorte = (mt, cond) => {
    mt.onBeforeCompile = s => {
      s.vertexShader =
        'attribute vec2 aP; ' +
        VAR +
        s.vertexShader.replace(
          '#include <begin_vertex>',
          '#include <begin_vertex>\n vA=aP; vL=position; vN0=vec3(0.); vVL=vec3(0.);',
        );
      s.fragmentShader = VAR + s.fragmentShader.replace(/void main\(\) ?\{/, 'void main(){' + FORMAS + cond);
    };
    mt.customProgramCacheKey = () => 'recSP' + cond + mt.type;
    return mt;
  };
  body.customDepthMaterial = recorte(new T.MeshDepthMaterial({side: T.DoubleSide}), 'if(hueco||glass>.5) discard;');
  // chapa vista por dentro, en negro: tapa la luz que se colaría entre la rueda y el arco
  // arriba de la cintura es el tapizado gris de los parantes y el techo; abajo, plástico negro que casi no recibe luz
  const inner = new T.Mesh(
    geo,
    patch(
      new T.MeshStandardMaterial({color: 0xffffff, roughness: 0.95, side: T.BackSide, envMapIntensity: 0.4}),
      'forroSP',
      {
        vert: 'attribute vec2 aP; ' + VAR,
        frag: VAR,
        begin: VBEG,
        map:
          FORMAS +
          'if(glass>.5||hueco) discard; float alto_=smoothstep(1.12,1.18,vL.y)*step(vL.z,1.05)*step(-1.16,vL.z); diffuseColor.rgb=mix(vec3(.0035),vec3(.190,.186,.178)*(.9+.2*texture2D(uNoise,vL.xz*9.).r),alto_);',
        end: 'reflectedLight.indirectDiffuse*=.04+.50*alto_; reflectedLight.indirectSpecular*=.1; reflectedLight.directSpecular*=0.;',
      },
    ),
  );
  inner.receiveShadow = true;
  G.add(inner);
  // vidrio: transparente de frente, espejado de costado (Fresnel); atrás es más oscuro. Polvo y marcas de los limpiaparabrisas
  const gm = new T.MeshPhysicalMaterial({
    color: 0x05070a,
    roughness: 0.02,
    metalness: 0,
    transparent: true,
    depthWrite: false,
    side: T.DoubleSide,
    envMapIntensity: 1.15,
  });
  patch(gm, 'cvidSP', {
    vert: 'attribute vec2 aP; ' + VAR,
    frag: VAR,
    begin: VBEG,
    map:
      FORMAS +
      'if(glass<=.5) discard; float du=texture2D(uNoise,vL.xz*2.3).g*texture2D(uNoise,vL.zy*7.).r*(gDel>.5?1.:.12); float barrido=1.; if(gDel>.5){ float a=length(vec2(vL.x-.52,(Z-1.05)*1.25)),b=length(vec2(vL.x+.10,(Z-1.05)*1.25)); barrido=.25+.75*smoothstep(.60,.63,min(a,b)); }',
    end: `{ float f=pow(1.-saturate(abs(dot(geometryNormal,geometryViewDir))),5.); float base=gDel>.5?.10:(Z<-.10?.72:.34); if(!gl_FrontFacing) base*=.45; float al=mix(base,1.,.04+.96*f); diffuseColor.a=clamp(al+du*.10*barrido,0.,1.); reflectedLight.directDiffuse+=vec3(.22,.20,.17)*du*.35*barrido*gSunVis*max(dot(geometryNormal,normalize((viewMatrix*vec4(uSunDir,0.)).xyz)),0.)*uSunCol/3.14159; reflectedLight.indirectSpecular*=1./max(diffuseColor.a,.12); if(!gl_FrontFacing){ reflectedLight.indirectSpecular*=.10; } }`,
  });
  const vid = new T.Mesh(geo, gm);
  vid.renderOrder = 7;
  vid.receiveShadow = true;
  G.add(vid);
  // --- piezas sueltas: espejos, limpiaparabrisas, aleta, piso ---
  const parts = new T.Group();
  G.add(parts);
  const add = (g, mt, p, r = [0, 0, 0], s = [1, 1, 1]) => {
    const q = new T.Mesh(g, mt);
    q.position.set(...p);
    q.rotation.set(...r);
    q.scale.set(...s);
    q.castShadow = q.receiveShadow = true;
    parts.add(q);
    return q;
  };
  const paint = new T.MeshPhysicalMaterial({
      roughness: 0.34,
      clearcoat: 1,
      clearcoatRoughness: 0.018,
      envMapIntensity: 1.1,
    }),
    blk = new T.MeshStandardMaterial({color: 0x0b0b0c, roughness: 0.45}),
    gom = new T.MeshStandardMaterial({color: 0x070707, roughness: 0.95, envMapIntensity: 0.4});
  const sph = new T.SphereGeometry(1, 28, 18),
    espejos = [];
  for (const s of [-1, 1]) {
    const g = new T.SphereGeometry(1, 34, 22),
      p = g.attributes.position;
    for (let i = 0; i < p.count; i++) {
      let x = p.getX(i),
        y = p.getY(i),
        z = p.getZ(i);
      const e = v => Math.sign(v) * Math.pow(Math.abs(v), 0.6);
      x = e(x);
      y = e(y);
      z = z < 0 ? Math.max(z, -0.3) : e(z);
      p.setXYZ(
        i,
        x * (1 - 0.16 * Math.max(0, z)) + s * -0.1 * Math.max(0, z),
        y * (1 - 0.16 * Math.max(0, z)) + 0.1 * x * s,
        z,
      );
    }
    g.computeVertexNormals();
    const giroC = s > 0 ? 0.25 : -0.37,
      caja = add(g, paint, [s * 1.06, 1.235, 0.7], [0, giroC, 0], [0.12, 0.098, 0.1]);
    add(sph, blk, [s * 0.94, 1.17, 0.72], [0, 0, s * -0.4], [0.08, 0.02, 0.042]);
    // borde de la carcasa: tapa el juego entre la caja y el cristal, que va regulado con otro ángulo
    const pf = [
        [0.972, -0.028],
        [0.976, -0.046],
        [0.955, -0.0545],
        [0.925, -0.0545],
        [0.905, -0.046],
        [0.9, -0.026],
      ],
      el = c => Math.sign(c) * Math.pow(Math.abs(c), 0.6);
    add(
      malla(
        (u, v) => {
          const a = u * 6.28319,
            k = Math.min(4, Math.floor(v * 5)),
            f = v * 5 - k,
            r = pf[k][0] + (pf[k + 1][0] - pf[k][0]) * f,
            z = pf[k][1] + (pf[k + 1][1] - pf[k][1]) * f,
            x = el(Math.cos(a)) * r;
          return [x * 0.13, (el(Math.sin(a)) * r + 0.1 * x * s) * 0.12, z];
        },
        72,
        10,
      ),
      (mats.Marco ??= new T.MeshStandardMaterial({color: 0x0a0a0b, roughness: 0.34, side: T.DoubleSide})),
      [s * 1.06, 1.235, 0.7],
      [0, giroC, 0],
    );
    // El cristal: se regula como en un auto de verdad. Su normal es la bisectriz entre el ojo del conductor y lo que tiene que ver
    // (la calle de atrás y una franja del propio costado). El reflejo lo dibuja render.js desde ese ojo.
    const gl = lamina(0.205, 0.165, 0.03),
      pg = gl.attributes.position,
      uv = gl.attributes.uv;
    for (let i = 0; i < pg.count; i++) {
      const y = pg.getY(i) + pg.getX(i) * -0.065 * s;
      pg.setY(i, y);
      uv.setY(i, y / 0.165 + 0.5);
    }
    const cen = new T.Vector3(0, 0, -0.043).applyAxisAngle(new T.Vector3(0, 1, 0), giroC).add(caja.position),
      nor = OJO.clone()
        .sub(cen)
        .normalize()
        .add(new T.Vector3(s * (s > 0 ? 0.08 : 0.06), -0.035, -1).normalize())
        .normalize();
    const e = add(gl, mats.Mirror, cen.toArray());
    e.lookAt(cen.clone().add(nor));
    e.castShadow = false;
    e.name = 'espejo' + (s > 0 ? 'Izq' : 'Der');
    espejos.push(e);
  }
  add(new T.SphereGeometry(1, 16, 10), paint, [0, 1.85, -0.75], [0.1, 0, 0], [0.012, 0.03, 0.07]);
  // caja de carga: piso acanalado, paredes interiores, pasarruedas y barra antivuelco
  const caja = new T.MeshStandardMaterial({color: 0x141414, roughness: 0.8, side: T.DoubleSide}),
    y0 = 0.74,
    y1 = 1.158,
    za = -1.2,
    zb = -2.66,
    zm = (za + zb) / 2;
  add(new T.BoxGeometry(1.52, 0.03, 1.46), caja, [0, y0, zm]);
  for (let i = 0; i < 9; i++) add(new T.BoxGeometry(0.07, 0.014, 1.46), caja, [(i - 4) * 0.165, y0 + 0.02, zm]);
  for (const s of [-1, 1]) {
    add(new T.BoxGeometry(0.012, y1 - y0, 1.46), caja, [s * 0.758, (y0 + y1) / 2, zm]);
    add(new T.BoxGeometry(0.2, 0.24, 0.86), caja, [s * 0.665, y0 + 0.12, DIM.rear]);
    add(new T.BoxGeometry(0.17, 0.05, 1.72), blk, [s * 0.93, 0.44, 0.02]); // estribos
  }
  for (const z of [za - 0.002, zb + 0.002]) add(new T.BoxGeometry(1.52, y1 - y0, 0.012), caja, [0, (y0 + y1) / 2, z]);
  const caño = (p, rr) =>
    add(
      new T.TubeGeometry(
        new T.CatmullRomCurve3(
          p.map(a => new T.Vector3(...a)),
          false,
          'catmullrom',
          0.12,
        ),
        60,
        rr,
        14,
      ),
      blk,
      [0, 0, 0],
    );
  caño(
    [
      [-0.84, 1.15, -1.36],
      [-0.78, 1.45, -1.3],
      [-0.7, 1.7, -1.26],
      [-0.6, 1.76, -1.25],
      [0.6, 1.76, -1.25],
      [0.7, 1.7, -1.26],
      [0.78, 1.45, -1.3],
      [0.84, 1.15, -1.36],
    ],
    0.034,
  );
  for (const s of [-1, 1])
    caño(
      [
        [s * 0.72, 1.66, -1.27],
        [s * 0.78, 1.5, -1.52],
        [s * 0.84, 1.17, -2.0],
      ],
      0.03,
    );
  const uf = add(new T.BoxGeometry(1.5, 0.12, 4.6), blk, [0, 0.47, 0]);
  uf.receiveShadow = false;
  const well = (mats.Well ??= new T.MeshBasicMaterial({color: 0x030303, side: T.DoubleSide, fog: false}));
  for (const z of [DIM.front, DIM.rear])
    for (const s of [-1, 1]) {
      const q = new T.Mesh(
        new T.CylinderGeometry(0.474, 0.474, 0.45, 36, 1, true, -0.3, Math.PI + 0.6).rotateZ(Math.PI / 2),
        well,
      );
      q.position.set(s * 0.705, DIM.r, z);
      parts.add(q);
      const w = new T.Mesh(new T.CircleGeometry(0.48, 30, -0.3, Math.PI + 0.6).rotateY((s * Math.PI) / 2), well);
      w.position.set(s * 0.5, DIM.r, z);
      parts.add(w);
    }
  return {G, body, inner, vid, parts, uni, paint, m, gm, espejos};
}
