// COUPÉ DE CARRERAS CALLEJERAS: diseño propio, sin marca. Dos puertas, bajo, caderas anchas y todo el kit: alerón, rejillas, intercooler y vinilo.
import * as T from 'three';
import {TEX, patch} from './mats.js';
import {shell, tab, ss, g2} from './piel.js';
import {lamina, malla} from './formas.js';
export const OJO = new T.Vector3(0.362, 1.026, -0.2);

// 4,45 m de largo, 1,29 de alto, 2,60 entre ejes, cubierta de 66 cm
export const DIM = {front: 1.33, rear: -1.27, track: 0.81, r: 0.33};
// de alturas y largos del sedán a los de la camioneta: así comparten el dibujo de luces y juntas
const aY = y => 0.285 + (y - 0.15) * 1.217,
  aZ = z => (z > 0 ? z * 1.112 : z * 1.1);

// --- perfiles: línea de cintura, línea central del techo, y borde del techo (x e y). z crece hacia adelante ---
export const Q = {
  belt: tab([
    [-2.27, 0.855],
    [-2.1, 0.885],
    [-1.7, 0.9],
    [-1, 0.882],
    [0, 0.855],
    [0.9, 0.832],
    [1.5, 0.806],
    [1.9, 0.768],
    [2.08, 0.725],
    [2.2, 0.672],
  ]),
  top: tab([
    [-2.27, 0.87],
    [-2.23, 0.925],
    [-2.17, 0.965],
    [-2.08, 0.966],
    [-1.8, 0.968],
    [-1.62, 0.99],
    [-1.4, 1.07],
    [-1.1, 1.178],
    [-0.8, 1.246],
    [-0.45, 1.284],
    [-0.15, 1.29],
    [0.05, 1.275],
    [0.19, 1.236],
    [0.55, 1.08],
    [0.87, 0.952],
    [0.97, 0.925],
    [1.12, 0.912],
    [1.55, 0.882],
    [1.9, 0.828],
    [2.08, 0.762],
    [2.2, 0.684],
  ]),
  cantX: tab([
    [-2.27, 0.6],
    [-2.17, 0.79],
    [-1.95, 0.79],
    [-1.7, 0.755],
    [-1.45, 0.685],
    [-1.1, 0.61],
    [-0.75, 0.58],
    [-0.2, 0.58],
    [0.12, 0.59],
    [0.55, 0.68],
    [0.9, 0.77],
    [1.0, 0.78],
    [1.5, 0.75],
    [1.9, 0.66],
    [2.08, 0.49],
    [2.2, 0.2],
  ]),
  cantY: tab([
    [-2.27, 0.862],
    [-2.17, 0.925],
    [-1.95, 0.942],
    [-1.7, 0.962],
    [-1.45, 1.02],
    [-1.1, 1.14],
    [-0.75, 1.215],
    [-0.35, 1.24],
    [-0.05, 1.232],
    [0.12, 1.195],
    [0.55, 1.02],
    [0.9, 0.892],
    [1.0, 0.878],
    [1.5, 0.852],
    [1.9, 0.8],
    [2.08, 0.738],
    [2.2, 0.677],
  ]),
  // por altura (0 = zócalo, 1 = cintura): medio ancho, y hasta dónde llegan la trompa y la cola
  wid: tab([
    [0, 0.8],
    [0.06, 0.868],
    [0.18, 0.9],
    [0.4, 0.912],
    [0.62, 0.916],
    [0.8, 0.92],
    [0.9, 0.908],
    [1, 0.872],
  ]),
  fr: tab([
    [0, 2.1],
    [0.08, 2.18],
    [0.22, 2.225],
    [0.45, 2.23],
    [0.7, 2.215],
    [0.86, 2.18],
    [1, 2.12],
  ]),
  re: tab([
    [0, -2.08],
    [0.08, -2.18],
    [0.2, -2.25],
    [0.42, -2.285],
    [0.66, -2.28],
    [0.86, -2.255],
    [1, -2.215],
  ]),
  NS: 320,
  NV: 52,
  NU: 44,
  y0: z => 0.15 + 0.01 * ss(1.6, 2.1, z) + 0.05 * ss(-1.65, -2.2, z),
  hood: (x, z) =>
    ss(1.06, 1.35, z) * (0.02 * ss(0.6, 0.46, x) * ss(2.3, 1.8, z) - 0.01 * g2(x, 0, 0.16) * ss(2.2, 1.7, z)), // dos nervios y valle central
  sculpt(x, y, z, v, side) {
    let zz = z;
    const yr = y,
      zr = z;
    y = aY(y);
    z = aZ(z);
    // pasos de rueda ensanchados; atrás el hombro es más alto, para que se lea la tracción
    x += side * 0.075 * g2(zr, DIM.front, 0.4) * ss(0.15, 0.4, yr) * (1 - ss(0.66, 0.84, yr));
    x += side * 0.105 * g2(zr, DIM.rear, 0.46) * ss(0.15, 0.4, yr) * (1 - ss(0.76, 0.9, yr) * 0.8);
    // puertas: cóncavas abajo, con una arista que sube hacia atrás y atrapa la luz
    const door = ss(1.15, 0.75, z) * ss(-1.1, -0.7, z);
    x -= side * door * 0.046 * g2(y, 0.625, 0.16);
    x += side * (0.35 + 0.65 * door) * 0.014 * Math.max(0, 1 - Math.abs(y - (0.945 - 0.04 * z)) / 0.045);
    // trompa: toma inferior y ranura superior hundidas, tomas verticales profundas en las esquinas
    const F = ss(2.24, 2.42, z);
    zz -= F * 0.06 * ss(0.6, 0.53, x) * ss(0.4, 0.44, y) * (1 - ss(0.68, 0.72, y));
    zz += F * 0.02 * g2(y, 0.8, 0.055) * ss(0.9, 0.5, x);
    const C = ss(1.95, 2.2, z);
    zz -= C * 0.085 * g2(x, 0.8, 0.07) * ss(0.395, 0.45, y) * (1 - ss(0.745, 0.8, y));
    zz -= F * 0.022 * ss(0.5, 0.94, x) * g2(y, 0.932, 0.04);
    // cola: patente hundida, labio de luz y difusor
    const R = ss(-2.24, -2.42, z);
    zz += R * 0.036 * ss(0.36, 0.31, x) * ss(0.765, 0.8, y) * (1 - ss(0.93, 0.965, y));
    zz -= R * 0.024 * g2(y, 1.055, 0.03);
    zz += R * 0.05 * ss(0.86, 0.8, x) * ss(0.32, 0.36, y) * (1 - ss(0.48, 0.52, y));
    return [x, zz];
  },
};

// --- formas: el mismo recorte lo usan la chapa, el vidrio, el forro interior y la sombra ---
const n = x => Number(x).toFixed(4);
const FORMAS = `
  vec3 vS=vec3(vL.x*1.05,.285+(vL.y-.15)*1.217,vL.z>0.?vL.z*1.112:vL.z*1.1); float up=step(1.5,vA.y),u=vA.x; vec3 vC=up>.5?vL:vS;
  float X=abs(vC.x),Y=vC.y,Z=vC.z; float px=clamp(length(vec3(fwidth(X),fwidth(Y),fwidth(Z)))*.55,.0003,.012);
  #define IN(d) (1.-smoothstep(-px,px,(d)))
  #define LINE(d,w) (1.-smoothstep((w),(w)+px*1.4,abs(d)))
  float wd=min(length(vec2(vL.z-(${n(DIM.front)}),vL.y-${n(DIM.r)})),length(vec2(vL.z-(${n(DIM.rear)}),vL.y-${n(DIM.r)})));
  bool hueco=up<.5&&X>.55&&wd<.362;
  float dlo=max(max(.060-u,u-.385),max((Z-(.835-1.66*u))*.55,((-1.500+1.30*u)-Z)*.60)); float sz=1.-smoothstep(.42,.44,u);
  float parante=IN(abs(Z+.52-.25*(u-.2))-.050);
  float tz=smoothstep(.50,.52,u); float ws=max(max(.150-Z,Z-.868),.568-u), rw=max(max(Z+.880,-1.560-Z),.600-u);
  float gLat=up*IN(dlo)*sz, gDel=up*IN(ws)*tz, gTra=up*IN(rw)*tz; float glass=max(gLat*(1.-parante),max(gDel,gTra));
`;
const VAR = 'varying vec2 vA; varying vec3 vL; varying vec3 vN0; varying vec3 vVL;\n',
  VBEG = 'vA=aP; vL=position; vN0=normal; vVL=(inverse(modelMatrix)*vec4(cameraPosition,1.)).xyz-position;';

export function buildTokio(mats, plateTex) {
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
  patch(m, 'tokio', {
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
      float front=smoothstep(.35,.6,vN0.z)*step(1.6,Z),rear=smoothstep(.35,.6,-vN0.z)*step(Z,-1.8),sideF=1.-max(front,rear);
      float clad=IN(Y-.385)*(1.-up)*step(.45,X), cromo=0., piano=0.;
      if(up<.5){ // --- costado: juntas de puertas, manijas al ras, tapa de nafta, salida de aire tras la rueda ---
        float yb=step(.430,Y); float d1=Z-(.985-.10*smoothstep(.80,.50,Y)),d2=Z+.640,d3=Z-(-1.085+.30*smoothstep(1.02,.56,Y));
        gap=max(gap,max(LINE(d1,.0026),LINE(d2,.0026))*yb);  gap=max(gap,LINE(Y-.446,.0026)*step(-.64,Z)*step(Z,.90)); gap*=sideF;
        for(int i=0;i<1;i++){ vec2 h=abs(vec2(Z+.470,Y-1.035))-vec2(.098,.0135); float dh=length(max(h,0.))+min(max(h.x,h.y),0.)-.006; gap=max(gap,LINE(dh,.0016)*sideF); col=mix(col,col*.80,IN(dh)*sideF); }
        gap=max(gap,LINE(length(max(vec2(abs(Z+1.80)-.055,abs(Y-1.000)-.045),0.))-.02,.0016)*sideF*step(vL.x,0.));
        float va=max(max(abs(Z-(1.030+.12*(Y-.76)))-.016,.640-Y),Y-.860); float V_=IN(va)*sideF; piano=max(piano,V_); }
      if(up<.5&&Z>1.70){ // --- trompa ---
        // toma inferior: trapecio con malla en profundidad (se corre al mover la cabeza, como una malla real)
        float gr=max(max(X-(.585-.13*smoothstep(.46,.70,Y)),.436-Y),Y-.690); float g=IN(gr)*front; vec3 q=DENTRO(.035); vec2 hx=vec2(q.x,q.y)/vec2(.034,.022); hx.x+=.5*mod(floor(hx.y),2.); vec2 hc=abs(fract(hx)-.5); float malla=smoothstep(.30,.40,max(hc.x,hc.y*.95));
        float ale=smoothstep(.18,.34,abs(fract(q.y/.021)-.5)),tub=smoothstep(.40,.47,abs(fract(q.y/.084)-.5)); float ic=IN(max(X-.50,abs(Y-.565)-.105)); col=mix(col,mix(vec3(.0015),mix(vec3(.16),vec3(.62,.64,.66),max(ale,tub))*(.55+.45*texture2D(uNoise,q.xy*9.).r),ic),g); met=mix(met,.85*ic,g); rgh=mix(rgh,.36,g); cc*=1.-g; cromo=max(cromo,LINE(gr,.0045)*front*.85);
        // tomas verticales de las esquinas: tres aletas y una hoja de luz al costado
        float yc=(Y-.598); float iv=max(abs(X-(.800+.10*yc))-.074+.12*max(yc-.05,0.),abs(yc)-.195); float I_=IN(iv)*step(1.93,Z); vec3 p=DENTRO(.050); float al=smoothstep(.27,.36,abs(fract((abs(p.x)-.10*yc+.010)/.046)-.5)); col=mix(col,mix(vec3(.12,.125,.135),vec3(.0012),al),I_); met=mix(met,1.-al,I_); rgh=mix(rgh,.34,I_); cc*=1.-I_; cromo=max(cromo,LINE(iv,.0035)*step(1.93,Z)*.6);
        float hoja=IN(max(abs(X-(.712+.10*yc))-.0050,abs(yc)-.125))*front; emi+=vec3(.92,.96,1.)*hoja*uHead*1.5; col=mix(col,vec3(.75),hoja); met*=1.-hoja;
        // faro: carcasa negra bajo un acrílico; adentro, tres trazos inclinados y tres proyectores
        float hy=.936+.020*smoothstep(.55,.95,X)+.040*smoothstep(2.32,1.95,Z); float hh=max(max(abs(Y-hy)-(.032-.010*smoothstep(.70,.50,X)-.012*smoothstep(2.18,1.98,Z)),.500-X),1.99-Z); float L=IN(hh); vec3 h=DENTRO(.030); float hX=abs(h.x)+max(0.,2.18-h.z)*.55,hY=h.y-hy; 
        vec3 lc=vec3(.010,.011,.012)+vec3(.05)*smoothstep(.35,.5,abs(fract(hX*90.)-.5)); float le=0.,tr=0.; for(int i=0;i<3;i++){ float cx=.585+float(i)*.105; le=max(le,IN(length(vec2(hX-cx-.030,hY+.004))-.0175)); tr=max(tr,IN(max(abs(hX-cx+.020-hY*.55)-.0055,abs(hY)-.021))); lc=mix(lc,vec3(.42),LINE(length(vec2(hX-cx-.030,hY+.004))-.0205,.0016)); }
        float cer=0.; for(int i=0;i<3;i++){ vec2 o=vec2(hX-(.615+float(i)*.105),hY+.004); cer=max(cer,IN(length(o)-.0175)*(.10+.75*smoothstep(.012,.0,length(o-vec2(.005,-.005))))); } col=mix(col,mix(mix(lc,vec3(.42,.47,.55)*cer+vec3(.012),le),vec3(.85),tr),L); met=mix(met,.15,L); rgh=mix(rgh,.06,L); emi+=(vec3(.95,.97,1.)*le*1.6*max(0.,1.-1./max(uHead,1.))+vec3(.92,.96,1.)*tr*1.6)*L*uHead; gap=max(gap,LINE(hh,.0030));
        float ambar=tr*L*(vL.x>0.?uTurn.x:uTurn.y); emi+=vec3(1.6,.55,.02)*ambar;
        clad=max(clad,IN(Y-.378)*step(1.7,Z)); cromo=max(cromo,IN(abs(Y-.385)-.0045)*front*step(X,.62)*.7); float se=length(vec2(X-.36,Y-.765)); gap=max(gap,LINE(se-.0095,.0010)*front); }
      if(up<.5&&Z<-1.80){ // --- cola: luz de lado a lado con la misma firma de tres trazos, difusor y salidas ---
        float ty=1.055; float tl=max(max(abs(Y-ty)-(.0125+.0250*smoothstep(.48,.62,X)),X-1.2),Z+2.06); float L=IN(tl); vec3 h=DENTRO(.022); float hX=abs(h.x)+max(0.,h.z+2.26)*.8,hY=h.y-ty; float tr=0.; for(int i=0;i<3;i++) tr=max(tr,IN(max(abs(hX-(.640+float(i)*.095)+hY*.55)-.0070,abs(hY)-.026))); float hilo=IN(abs(hY)-.0045);
        col=mix(col,vec3(.060,.002,.003)+vec3(.05,.0,.0)*smoothstep(.3,.5,abs(fract(hX*70.)-.5)),L); met*=1.-L; rgh=mix(rgh,.06,L); emi+=vec3(1.,.030,.018)*L*(hilo*1.9*step(X,.62)+tr*2.3+.10)*uTail; emi+=vec3(1.5,.45,.02)*tr*L*(vL.x>0.?uTurn.x:uTurn.y); gap=max(gap,LINE(tl,.0026));
        float gt=max(X-(.800-.05*smoothstep(1.02,.68,Y)),.655-Y); gap=max(gap,LINE(gt,.0028)*rear*step(.645,Y)); clad=max(clad,IN(Y-(.530-.03*smoothstep(.5,.9,X)))*step(Z,-2.06));
        float al=IN(max(abs(fract(X/.170)-.5)*.170-.0065,Y-.500))*rear*step(X,.46)*step(.35,Y); piano=max(piano,al); float rf=IN(max(abs(X-.800)-.070,abs(Y-.600)-.010))*rear; col=mix(col,vec3(.25,.008,.008),rf); rgh=mix(rgh,.15,rf); met*=1.-rf;
        vec2 e=abs(vec2(X-.640-(Y-.425)*.25,Y-.425))-vec2(.085,.026); float ex=length(max(e,0.))+min(max(e.x,e.y),0.)-.012; float E=IN(ex)*rear; clad*=1.-E; col=mix(col,vec3(.003),E); met*=1.-E; rgh=mix(rgh,.8,E); cc*=1.-E; cromo=max(cromo,LINE(ex,.0065)*rear);
        float rc=IN(max(X-.330,abs(Y-.865)-.080))*rear; col=mix(col,col*.72,rc); }
      // patentes
      float pf=max(abs(X)-.205,abs(Y-.560)-.058),pr=max(abs(X)-.205,abs(Y-.860)-.062); float P=up<.5?max(IN(pf)*front,IN(pr)*rear):0.; 
      clad*=1.-P; piano*=1.-P; cromo*=1.-P;
      col=mix(col,vec3(.017,.017,.018),clad); rgh=mix(rgh,.58,clad); met*=1.-clad; cc*=1.-clad; col=mix(col,negro,piano); met*=1.-piano; rgh=mix(rgh,.10,piano);
      col=mix(col,vec3(.20,.205,.215),cromo); met=mix(met,1.,cromo); rgh=mix(rgh,.26,cromo); cc*=1.-cromo*.7;
      if(P>.01){ vec2 q=Z>0.?vec2(.5+vL.x/.41,(.560+.058-Y)/.116):vec2(.5-vL.x/.41,(.860+.062-Y)/.124); col=mix(col,texture2D(uPlate,q).rgb,P); rgh=mix(rgh,.45,P); met*=1.-P; cc*=1.-P; }
      if(up>.5){ // --- parte alta: marcos de vidrio, techo negro, capó ---
        float marco=max(IN(dlo-.016)*sz*(1.-IN(dlo)),parante*IN(dlo)*sz); marco=max(marco,max(IN(ws-.020)*tz,IN(rw-.022)*tz)); col=mix(col,negro,marco); met*=1.-marco; rgh=mix(rgh,.16,marco);
        float mol=LINE(dlo-.018,.0032)*sz*step(u,.075); col=mix(col,vec3(.10,.10,.105),mol); met=mix(met,1.,mol); rgh=mix(rgh,.3,mol);
        gap=max(gap,LINE(X-(.725-.055*smoothstep(1.1,2.1,Z)),.0024)*step(.95,Z)*step(Z,1.97)); gap=max(gap,LINE(Z-1.97+.16*X*X,.0026)*step(X,.68)); float cw=IN(abs(Z-.912)-.036)*step(X,.74); col=mix(col,negro,cw); rgh=mix(rgh,.7,cw); met*=1.-cw; cc*=1.-cw;
        gap=max(gap,LINE(X-.745,.0024)*step(Z,-1.64)); gap=max(gap,LINE(Z+1.64,.0024)*step(X,.745)*tz); float rj=max(abs(X-.36-.10*(Z-1.42))-.095,abs(Z-1.42)-.17); float RJ=IN(rj)*tz; float lam=smoothstep(.22,.40,abs(fract((Z-X*.25)/.052)-.5)); col=mix(col,mix(vec3(.0015),vec3(.022),lam),RJ); met*=1.-RJ; rgh=mix(rgh,.4,RJ); cc*=1.-RJ;
        }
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
    mt.customProgramCacheKey = () => 'recT' + cond + mt.type;
    return mt;
  };
  body.customDepthMaterial = recorte(new T.MeshDepthMaterial({side: T.DoubleSide}), 'if(hueco||glass>.5) discard;');
  // chapa vista por dentro, en negro: tapa la luz que se colaría entre la rueda y el arco
  // arriba de la cintura es el tapizado gris de los parantes y el techo; abajo, plástico negro que casi no recibe luz
  const inner = new T.Mesh(
    geo,
    patch(
      new T.MeshStandardMaterial({color: 0xffffff, roughness: 0.95, side: T.BackSide, envMapIntensity: 0.4}),
      'forroT',
      {
        vert: 'attribute vec2 aP; ' + VAR,
        frag: VAR,
        begin: VBEG,
        map:
          FORMAS +
          'if(glass>.5) discard; float alto_=smoothstep(.85,.90,vL.y)*step(vL.z,.92); diffuseColor.rgb=mix(vec3(.0035),vec3(.190,.186,.178)*(.9+.2*texture2D(uNoise,vL.xz*9.).r),alto_);',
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
  patch(gm, 'cvidT', {
    vert: 'attribute vec2 aP; ' + VAR,
    frag: VAR,
    begin: VBEG,
    map:
      FORMAS +
      'if(glass<=.5) discard; float du=texture2D(uNoise,vL.xz*2.3).g*texture2D(uNoise,vL.zy*7.).r*(gDel>.5?1.:.12); float barrido=1.; if(gDel>.5){ float a=length(vec2(vL.x-.52,(Z-1.05)*1.25)),b=length(vec2(vL.x+.10,(Z-1.05)*1.25)); barrido=.25+.75*smoothstep(.60,.63,min(a,b)); }',
    end: `{ float f=pow(1.-saturate(abs(dot(geometryNormal,geometryViewDir))),5.); float base=gDel>.5?.10:(Z<-.52?.82:.40); if(!gl_FrontFacing) base*=.45; float al=mix(base,1.,.04+.96*f); diffuseColor.a=clamp(al+du*.10*barrido,0.,1.); reflectedLight.directDiffuse+=vec3(.22,.20,.17)*du*.35*barrido*gSunVis*max(dot(geometryNormal,normalize((viewMatrix*vec4(uSunDir,0.)).xyz)),0.)*uSunCol/3.14159; reflectedLight.indirectSpecular*=1./max(diffuseColor.a,.12); if(!gl_FrontFacing){ reflectedLight.indirectSpecular*=.10; } }`,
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
      caja = add(g, paint, [s * 0.985, 0.915, 0.6], [0, giroC, 0], [0.11, 0.064, 0.095]);
    add(sph, blk, [s * 0.9, 0.865, 0.62], [0, 0, s * -0.4], [0.08, 0.02, 0.042]);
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
          return [x * 0.12, (el(Math.sin(a)) * r + 0.1 * x * s) * 0.078, z];
        },
        72,
        10,
      ),
      (mats.Marco ??= new T.MeshStandardMaterial({color: 0x0a0a0b, roughness: 0.34, side: T.DoubleSide})),
      [s * 0.985, 0.915, 0.6],
      [0, giroC, 0],
    );
    // El cristal: se regula como en un auto de verdad. Su normal es la bisectriz entre el ojo del conductor y lo que tiene que ver
    // (la calle de atrás y una franja del propio costado). El reflejo lo dibuja render.js desde ese ojo.
    const gl = lamina(0.19, 0.108, 0.03),
      pg = gl.attributes.position,
      uv = gl.attributes.uv;
    for (let i = 0; i < pg.count; i++) {
      const y = pg.getY(i) + pg.getX(i) * -0.065 * s;
      pg.setY(i, y);
      uv.setY(i, y / 0.108 + 0.5);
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

  const aler = malla(
    (u, v) => {
      const X = (u * 2 - 1) * 0.83,
        e = 1 - 0.12 * Math.abs(u * 2 - 1) ** 3,
        a = v * 6.28319,
        c = (Math.cos(a) + 1) / 2,
        k = 0.27 * e;
      const gr = 0.03 * Math.sqrt(c) * (1 - c) * 2.2,
        cu = -0.022 * Math.sin(3.14159 * c);
      const z = (c - 0.5) * k,
        y = cu + Math.sign(Math.sin(a)) * gr,
        t = 0.17;
      return [
        X,
        1.335 - 0.012 * (u * 2 - 1) ** 2 + y * Math.cos(t) - z * Math.sin(t),
        -2.02 + y * Math.sin(t) + z * Math.cos(t),
      ];
    },
    60,
    40,
  );
  const negroB = new T.MeshPhysicalMaterial({
    color: 0x0a0a0b,
    roughness: 0.3,
    clearcoat: 1,
    clearcoatRoughness: 0.04,
    side: T.DoubleSide,
  });
  add(aler, negroB, [0, 0, 0]);
  for (const s of [-1, 1]) {
    add(new T.BoxGeometry(0.014, 0.4, 0.1), negroB, [s * 0.46, 1.14, -1.98], [-0.18, 0, 0]);
    add(new T.BoxGeometry(0.012, 0.17, 0.3), negroB, [s * 0.83, 1.32, -2.02], [0.17, 0, 0]);
  }
  const uf = add(new T.BoxGeometry(1.48, 0.05, 3.7), blk, [0, 0.185, 0]);
  uf.receiveShadow = false;
  const well = (mats.Well ??= new T.MeshBasicMaterial({color: 0x030303, side: T.DoubleSide, fog: false}));
  for (const z of [DIM.front, DIM.rear])
    for (const s of [-1, 1]) {
      const q = new T.Mesh(
        new T.CylinderGeometry(0.366, 0.366, 0.4, 36, 1, true, -0.3, Math.PI + 0.6).rotateZ(Math.PI / 2),
        well,
      );
      q.position.set(s * 0.68, DIM.r, z);
      parts.add(q);
      const w = new T.Mesh(new T.CircleGeometry(0.372, 30, -0.3, Math.PI + 0.6).rotateY((s * Math.PI) / 2), well);
      w.position.set(s * 0.5, DIM.r, z);
      parts.add(w);
    }
  return {G, body, inner, vid, parts, uni, paint, m, gm, espejos};
}
