// AUTOS ESTACIONADOS: un chico de cinco puertas y un sedán, diseños genéricos sin marca.
// Usan el mismo método que la camioneta: "cuadernas" medidas en metros, una piel suave entre ellas y un shader
// que pinta vidrios, juntas, faros y molduras con precisión de milímetros. La mugre y el sol en la pintura van por auto.
import * as T from 'three';
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js';
import {TEX, patch} from './mats.js';
import {col} from './world.js';
import {shell, tab, ss, g2} from './piel.js';
import {deformable, preparar, POL} from './dano.js';
import {lamina} from './formas.js';

const R = n => {
  const v = Math.sin(n * 127.1) * 43758.5453;
  return v - Math.floor(v);
};
const SPEC = {
  hatch: {
    F: 1.98,
    B: -1.97,
    ax: [1.22, -1.25],
    r: 0.3,
    track: 0.725,
    w: 0.832,
    belt: [
      [-1.97, 0.93],
      [-1.5, 0.955],
      [-0.5, 0.925],
      [0.6, 0.895],
      [1.0, 0.875],
      [1.5, 0.8],
      [1.85, 0.71],
      [1.98, 0.63],
    ],
    top: [
      [-1.97, 0.94],
      [-1.92, 1.0],
      [-1.86, 1.06],
      [-1.68, 1.33],
      [-1.58, 1.385],
      [-1.45, 1.41],
      [-0.6, 1.468],
      [-0.1, 1.452],
      [0.08, 1.42],
      [0.4, 1.225],
      [0.92, 0.965],
      [1.02, 0.935],
      [1.5, 0.852],
      [1.85, 0.745],
      [1.98, 0.64],
    ],
    cx: [
      [-1.97, 0.58],
      [-1.88, 0.66],
      [-1.62, 0.565],
      [-1.45, 0.56],
      [-0.8, 0.58],
      [-0.1, 0.575],
      [0.08, 0.575],
      [0.5, 0.65],
      [0.92, 0.705],
      [1.5, 0.66],
      [1.85, 0.48],
      [1.98, 0.2],
    ],
    cy: [
      [-1.97, 0.935],
      [-1.9, 1.0],
      [-1.66, 1.3],
      [-1.55, 1.34],
      [-0.6, 1.402],
      [-0.1, 1.385],
      [0.08, 1.355],
      [0.5, 1.13],
      [0.92, 0.915],
      [1.02, 0.89],
      [1.5, 0.822],
      [1.85, 0.73],
      [1.98, 0.635],
    ],
    g: {
      a0: 0.8,
      a1: 1.72,
      c0: -1.5,
      c1: 0.42,
      ws: [0.13, 0.9],
      rw: [-1.865, -1.655],
      bp: -0.22,
      cp: -1.08,
      d1: 0.86,
      d2: -0.22,
      d3: -1.1,
    },
  },
  sedan: {
    F: 2.1,
    B: -2.25,
    ax: [1.31, -1.29],
    r: 0.315,
    track: 0.745,
    w: 0.85,
    belt: [
      [-2.25, 0.9],
      [-2.1, 0.945],
      [-1.6, 0.965],
      [-0.5, 0.935],
      [0.6, 0.905],
      [1.0, 0.885],
      [1.6, 0.812],
      [1.95, 0.72],
      [2.1, 0.63],
    ],
    top: [
      [-2.25, 0.91],
      [-2.2, 0.965],
      [-2.08, 1.005],
      [-1.6, 1.03],
      [-1.45, 1.05],
      [-1.02, 1.3],
      [-0.86, 1.366],
      [-0.7, 1.4],
      [-0.2, 1.44],
      [0.1, 1.418],
      [0.24, 1.372],
      [1.0, 0.968],
      [1.1, 0.94],
      [1.7, 0.85],
      [1.98, 0.748],
      [2.1, 0.64],
    ],
    cx: [
      [-2.25, 0.58],
      [-2.1, 0.72],
      [-1.5, 0.715],
      [-1.35, 0.675],
      [-0.9, 0.592],
      [-0.2, 0.595],
      [0.16, 0.59],
      [0.6, 0.668],
      [1.0, 0.728],
      [1.7, 0.68],
      [1.96, 0.48],
      [2.1, 0.2],
    ],
    cy: [
      [-2.25, 0.905],
      [-2.1, 0.965],
      [-1.5, 1.002],
      [-1.4, 1.022],
      [-0.98, 1.27],
      [-0.82, 1.318],
      [-0.2, 1.378],
      [0.14, 1.352],
      [0.6, 1.12],
      [1.0, 0.92],
      [1.1, 0.9],
      [1.7, 0.822],
      [1.98, 0.733],
      [2.1, 0.635],
    ],
    g: {
      a0: 0.9,
      a1: 1.72,
      c0: -1.34,
      c1: 1.1,
      ws: [0.2, 0.98],
      rw: [-1.4, -0.9],
      bp: -0.12,
      cp: -1.02,
      d1: 0.94,
      d2: -0.12,
      d3: -1.06,
    },
  },
};
export function spec(k) {
  const S = SPEC[k],
    f = S.w / 0.984,
    z = S.F / 2.46,
    q = S.B / -2.515;
  return {
    belt: tab(S.belt),
    top: tab(S.top),
    cantX: tab(S.cx),
    cantY: tab(S.cy),
    wid: tab(
      [
        [0, 0.8],
        [0.06, 0.875],
        [0.18, 0.93],
        [0.4, 0.962],
        [0.62, 0.976],
        [0.8, 0.984],
        [0.9, 0.976],
        [1, 0.946],
      ].map(a => [a[0], a[1] * f]),
    ),
    fr: tab([
      [0, S.F - 0.16],
      [0.1, S.F - 0.06],
      [0.28, S.F - 0.005],
      [0.5, S.F],
      [0.72, S.F - 0.03],
      [0.88, S.F - 0.075],
      [1, S.F - 0.11],
    ]),
    re: tab([
      [0, S.B + 0.18],
      [0.1, S.B + 0.07],
      [0.25, S.B + 0.005],
      [0.45, S.B],
      [0.7, S.B + 0.035],
      [0.88, S.B + 0.06],
      [1, S.B + 0.09],
    ]),
    NS: 150,
    NV: 26,
    NU: 24,
    y0: v => 0.2 + 0.05 * ss(S.F * 0.72, S.F, v) + 0.08 * ss(S.B * 0.72, S.B, v),
    hood: (x, v) => ss(S.ax[0] - 0.2, S.ax[0] + 0.1, v) * 0.01 * ss(0.5, 0.4, x) * ss(S.F - 0.05, S.F - 0.4, v),
    sculpt(x, y, v, t, side) {
      let zz = v;
      for (const a of S.ax) x += side * 0.03 * g2(v, a, 0.42) * ss(0.18, 0.45, y) * (1 - ss(0.62, 0.84, y));
      const door = ss(S.g.d1 + 0.12, S.g.d1 - 0.2, v) * ss(S.g.d3 - 0.1, S.g.d3 + 0.2, v);
      x -= side * door * 0.02 * g2(y, 0.46, 0.12);
      x += side * 0.008 * Math.max(0, 1 - Math.abs(y - 0.8) / 0.03);
      const Fz = ss(S.F - 0.22, S.F - 0.1, v);
      zz -= Fz * 0.03 * ss(0.54, 0.46, x) * (ss(0.26, 0.29, y) * (1 - ss(0.42, 0.45, y)));
      zz -= Fz * 0.018 * ss(0.4, 0.34, x) * (ss(0.55, 0.57, y) * (1 - ss(0.655, 0.675, y)));
      const Rr = ss(S.B + 0.22, S.B + 0.1, v);
      zz += Rr * 0.022 * ss(0.31, 0.27, x) * ss(0.6, 0.63, y) * (1 - ss(0.76, 0.79, y));
      zz -= Rr * 0.03 * ss(0.46, 0.5, y) * (1 - ss(0.54, 0.58, y));
      return [x, zz];
    },
  };
}

// modo 0: vidrios pintados (estacionado). 1: chapa con los vidrios calados. 2: solo los vidrios. 3: forro interior
function paintMat(k, color, met, dust, plate, modo = 0, uniC) {
  const S = SPEC[k],
    g = S.g,
    f = x => Number(x).toFixed(4),
    sed = k === 'sedan';
  const m = new T.MeshPhysicalMaterial({
    color: 0xffffff,
    roughness: 0.4,
    metalness: 0,
    clearcoat: 1,
    clearcoatRoughness: 0.05,
  });
  const uni = {
    uPaint: {value: new T.Color(...color), t: 'vec3'},
    uPM: {value: met, t: 'float'},
    uDust: {value: dust, t: 'float'},
    uPlate: {value: plate, t: 'sampler2D'},
    uHead: {value: 0, t: 'float'},
    uTail: {value: 0, t: 'float'},
    uTurn: {value: new T.Vector2(), t: 'vec2'},
  };
  if (uniC) Object.assign(uni, uniC);
  m.userData.uni = uni;
  patch(m, 'auto_' + k + modo, {
    uni,
    vert: 'attribute vec2 aP; varying vec2 vA; varying vec3 vL; varying vec3 vN0;',
    begin: 'vA=aP; vL=position; vN0=normal;',
    map: `float cc=.85,rgh=.42,met=uPM; vec3 col=uPaint,emi=vec3(0.); float X=abs(vL.x),Y=vL.y,Z=vL.z; float px=clamp(length(vec3(fwidth(X),fwidth(Y),fwidth(Z)))*.55,.0004,.02);
    #define IN(d) (1.-smoothstep(-px,px,(d)))
    #define LINE(d,w) (1.-smoothstep((w),(w)+px*1.4,abs(d)))
    float up=step(1.5,vA.y),u=vA.x; float fd=length(vec2(Z-(${f(S.ax[0])}),Y-${f(S.r)})),rd=length(vec2(Z-(${f(S.ax[1])}),Y-${f(S.r)})),wd=min(fd,rd);
    if(up<.5&&X>.45&&wd<${f(S.r + 0.042)}) discard;
    float front=smoothstep(.30,.6,vN0.z)*step(${f(S.F - 0.75)},Z),rear=smoothstep(.30,.6,-vN0.z)*step(Z,${f(S.B + 0.6)}),sideF=1.-max(front,rear); float gap=0.; vec3 blk=vec3(.012,.012,.013); float gls=0.;
    float n1=texture2D(uNoise,vec2(vWP.x+vWP.z,vWP.y*1.7)*.35).g,n2=texture2D(uNoise,vWP.xz*.6+vWP.y).r;
    if(up<.5){ float sill=IN(Y-.262); col=mix(col,blk,sill); met*=1.-sill; rgh=mix(rgh,.75,sill); cc*=1.-sill;
      float yb=step(.27,Y); gap=max(gap,LINE(Z-(${f(g.d1)}-.10*smoothstep(.65,.35,Y)),.0026)*yb); gap=max(gap,LINE(Z-(${f(g.d2)}),.0026)*yb); gap=max(gap,LINE(Z-(${f(g.d3)}+.30*smoothstep(.80,.42,Y)),.0026)*yb*step(.40,Y)); gap=max(gap,LINE(Y-.285,.0026)*step(${f(g.d3 + 0.32)},Z)*step(Z,${f(g.d1 - 0.08)})); gap*=sideF;
      float mold=IN(abs(Y-.545)-.020)*sideF*step(${f(S.ax[1] + S.r + 0.08)},Z)*step(Z,${f(S.ax[0] - S.r - 0.08)}); col=mix(col,blk*1.4,mold); met*=1.-mold; rgh=mix(rgh,.6,mold); cc*=1.-mold;
      float rep=IN(length(vec2(Z-(${f(S.ax[0] - 0.02)}),(Y-.735)*1.6))-.024)*sideF; col=mix(col,vec3(.55,.20,.02),rep); met*=1.-rep;
      if(Z>${f(S.F - 0.8)}){ // frente: faros, parrilla, toma de aire, patente
        float hy=.640+.035*smoothstep(.45,.80,X)+.05*smoothstep(${f(S.F - 0.1)},${f(S.F - 0.5)},Z); float hl=max(max(abs(Y-hy)-.066+.022*smoothstep(.75,.42,X),.43-X),${f(S.F - 0.46)}-Z); float L=IN(hl);
        float rfl=.5+.5*sin(X*150.); float bulb=IN(length(vec2((X-.60)*1.0,Y-hy))-.046),bulb2=IN(length(vec2((X-.51)*1.1,Y-hy+.003))-.034); vec3 lc=mix(vec3(.20,.21,.22),vec3(.62,.65,.68),max(bulb,bulb2)*(.55+.45*rfl)); lc=mix(lc,vec3(.62,.24,.03),IN(.735-X)*.8); emi+=vec3(1.,.94,.82)*max(bulb,bulb2)*L*uHead+vec3(1.6,.55,.02)*IN(.735-X)*L*(vL.x>0.?uTurn.x:uTurn.y); col=mix(col,lc,L); met=mix(met,.55,L); rgh=mix(rgh,.09,L); gap=max(gap,LINE(hl,.004));
        float gr=max(X-.355,abs(Y-.615)-.036); float G=IN(gr)*front; float sl=smoothstep(.30,.5,abs(fract((Y-.58)/.024)-.5)*2.); col=mix(col,mix(vec3(.004),vec3(.05),sl),G); met=mix(met,.2,G); float lo=max(X-.49,abs(Y-.350)-.066); float Lo=IN(lo)*front; vec2 hx=abs(fract(vec2(X,Y)/vec2(.030,.022)+vec2(0.,.0))-.5); col=mix(col,mix(vec3(.003),vec3(.028),step(.36,max(hx.x,hx.y))),Lo); met=mix(met,0.,Lo); rgh=mix(rgh,.6,max(G,Lo)); cc*=1.-max(G,Lo)*.9;
        float fg=length(vec2(X-.625,Y-.355)); float Fg=IN(fg-.070)*front; col=mix(col,mix(blk,vec3(.5,.52,.55),IN(fg-.044)),Fg); rgh=mix(rgh,.15,Fg); met=mix(met,.3,Fg); 
        gap=max(gap,LINE(Y-(.555-.03*smoothstep(.4,.8,X)),.0026)*front*step(.40,X)); gap=max(gap,LINE(Z-(${f(S.F - 0.44)}),.0026)*sideF*step(.28,Y)*step(Y,.60)); float pl=max(abs(X)-.20,abs(Y-.487)-.050); float P=IN(pl)*front; if(P>0.){ vec2 pu=vec2(.5+vL.x/.40,.5+(Y-.487)/.100); col=mix(col,texture2D(uPlate,vec2(pu.x,1.-pu.y)).rgb,P); met*=1.-P; rgh=mix(rgh,.45,P); } }
      if(Z<${f(S.B + 0.7)}){ // cola: faros traseros, portón, paragolpes, patente
        ${sed ? `float ty=.815; float tl=max(max(abs(Y-ty)-.080+.020*smoothstep(.75,.45,X),.44-X),Z-(${f(S.B + 0.34)}));` : `float ty=.835; float tl=max(max(abs(Y-ty)-.150,.575-.05*smoothstep(.7,.98,Y)-X),Z-(${f(S.B + 0.3)}));`}
        float L=IN(tl); vec3 tc=vec3(.20,.004,.006); float band=(Y-ty); tc=mix(tc,vec3(.55,.53,.50),IN(abs(band+${sed ? '.030' : '.045'})-.024)*step(X,${sed ? '.60' : '2.'})); tc=mix(tc,vec3(.55,.17,.02),IN(abs(band-${sed ? '.045' : '.085'})-.020)); tc*=.65+.35*smoothstep(.2,.8,abs(fract(X*42.)-.5)*2.); emi+=(vec3(1.,.03,.018)*uTail*.8+vec3(1.5,.45,.02)*IN(abs(band-.06)-.03)*(vL.x>0.?uTurn.x:uTurn.y))*L; col=mix(col,tc,L); met*=1.-L; rgh=mix(rgh,.08,L); gap=max(gap,LINE(tl,.004));
        gap=max(gap,LINE(Y-.560,.003)*step(Z,${f(S.B + 0.45)})); gap=max(gap,LINE(X-(${sed ? '.60' : '.665-.08*smoothstep(.75,.58,Y)'}),.003)*rear*step(.56,Y)); float bm=IN(abs(Y-.470)-.018)*step(Z,${f(S.B + 0.3)}); col=mix(col,blk*1.5,bm); met*=1.-bm; rgh=mix(rgh,.6,bm); 
        float pl=max(abs(X)-.20,abs(Y-.695)-.050); float P=IN(pl)*rear; float rc=IN(max(X-.28,abs(Y-.695)-.080))*rear*(1.-P); col*=1.-.45*rc; if(P>0.){ vec2 pu=vec2(.5-vL.x/.40,.5+(Y-.695)/.100); col=mix(col,texture2D(uPlate,vec2(pu.x,1.-pu.y)).rgb,P); met*=1.-P; rgh=mix(rgh,.45,P); } } }
    else { float sz=1.-smoothstep(.42,.45,u); float dl=max(max(.050-u,u-.375),max(Z-(${f(g.a0)}-${f(g.a1)}*u),(${f(g.c0)}+${f(g.c1)}*u)-Z)); float G=IN(dl)*sz; float fr=IN(dl-.020)*sz; float bp=max(IN(abs(Z-(${f(g.bp)}))-.045),IN(abs(Z-(${f(g.cp)}+.12*(u-.2)))-.022));
      float tz=smoothstep(.50,.52,u); float ws=max(max(${f(g.ws[0])}-Z,Z-(${f(g.ws[1])})),.560-u),rw=max(max(${f(g.rw[0])}-Z,Z-(${f(g.rw[1])})),.590-u); float W=IN(ws)*tz,Q=IN(rw)*tz; float frz=max(max(fr*(1.-G),bp*G),max(IN(ws-.018)*tz*(1.-W),IN(rw-.018)*tz*(1.-Q))); 
      gls=max(G*(1.-bp),max(W,Q)); col=mix(col,vec3(.010,.010,.011),frz); met*=1.-frz; rgh=mix(rgh,.5,frz); cc*=1.-frz*.8;
      // interior sugerido: respaldos y tablero más claros que el fondo, y polvo pegado al vidrio
      float seat=smoothstep(.02,-.02,abs(Z-(${f(g.d2 + 0.05)}))-.13)*smoothstep(1.16,1.10,Y)*G; vec3 ins=vec3(.010,.010,.011)+vec3(.020,.019,.018)*seat; ins=mix(ins,vec3(.035,.032,.028),W*smoothstep(1.13,.98,Y)); float wip=1.; if(W>.5){ float a=length(vec2(vL.x-.30,Y-.93)),b=length(vec2(vL.x+.34,Y-.93)); wip=.35+.65*smoothstep(.40,.43,min(a,b)); }
      ins=mix(ins,vec3(.20,.185,.16),uDust*(.05+.16*n2)*wip); col=mix(col,ins,gls); met*=1.-gls; rgh=mix(rgh,.05+.18*uDust*n2*wip,gls); cc*=1.-gls;
      gap=max(gap,LINE(X-(.655-.05*smoothstep(${f(g.ws[1] + 0.1)},${f(S.F - 0.2)},Z)),.0026)*step(${f(g.ws[1] + 0.08)},Z)*step(Z,${f(S.F - 0.17)})); gap=max(gap,LINE(Z-(${f(S.F - 0.17)})+.14*X*X,.0028)*step(X,.62)); float cw=IN(abs(Z-(${f(g.ws[1] + 0.045)}))-.040)*step(X,.66); col=mix(col,blk,cw); met*=1.-cw; rgh=mix(rgh,.7,cw); cc*=1.-cw;
      ${sed ? `gap=max(gap,LINE(X-.60,.003)*step(Z,-1.52)); gap=max(gap,LINE(Z+1.52,.003)*step(X,.60));` : `gap=max(gap,LINE(Z+1.59,.003)*step(X,.56)*tz);`} float chn=LINE(X-.535,.004)*step(${f(g.rw[1] + 0.15)},Z)*step(Z,${f(g.ws[0] - 0.08)})*tz; col=mix(col,blk,chn); }
    // tiempo: pintura quemada arriba, polvo en capó y techo, barro seco abajo, chorreadas
    float flat_=smoothstep(.55,.95,vN0.y)*(1.-gls); col=mix(col,vec3(.30,.27,.22),flat_*uDust*(.02+.13*n2)); rgh=mix(rgh,.62,flat_*uDust*(.35+.5*n2)); cc*=1.-flat_*uDust*.40; float mud=(1.-smoothstep(.16,.58,Y))*(.10+.55*n1)*uDust; col=mix(col,vec3(.25,.21,.155),mud*.75); rgh=mix(rgh,.9,mud); cc*=1.-mud; met*=1.-mud;
    col=mix(col,vec3(.002),gap); met*=1.-gap; cc*=1.-gap; rgh=mix(rgh,.9,gap); ${
      modo === 1
        ? 'if(gls>.5) discard;'
        : modo === 2
          ? 'if(gls<=.5) discard; col=vec3(.004,.005,.006); met=0.; rgh=.03; cc=0.;'
          : modo === 3
            ? 'if(gls>.5) discard; col=mix(vec3(.0035),vec3(.17,.166,.158),smoothstep(.88,.94,vL.y)); met=0.; rgh=.95; cc=0.; emi*=0.;'
            : ''
    } diffuseColor.rgb=col; totalEmissiveRadiance+=emi*2.2;`,
    rough: 'roughnessFactor=rgh;',
  });
  const o0 = m.onBeforeCompile;
  m.onBeforeCompile = s => {
    o0(s);
    s.fragmentShader =
      'varying vec2 vA; varying vec3 vL; varying vec3 vN0;\n' +
      s.fragmentShader
        .replace('#include <metalnessmap_fragment>', '#include <metalnessmap_fragment>\n metalnessFactor=met;')
        .replace(
          '#include <lights_physical_fragment>',
          '#include <lights_physical_fragment>\n material.clearcoat*=cc;',
        );
    if (modo === 2)
      s.fragmentShader = s.fragmentShader.replace(
        '#include <opaque_fragment>',
        '{ float f=pow(1.-saturate(abs(dot(geometryNormal,geometryViewDir))),5.); diffuseColor.a=mix(vL.z>.1?.12:.38,1.,.04+.96*f); if(!gl_FrontFacing) diffuseColor.a*=.45; }\n#include <opaque_fragment>',
      );
  };
  m.userData.vin = {uVin: {value: 0}, uVinC: {value: new T.Color(0.6, 0.6, 0.62)}};
  m.userData.pol = {value: 0};
  deformable(m, modo === 2 ? 'vidrio' : modo === 3 ? 'forro' : 'todo', {...m.userData.vin, uPol: m.userData.pol});
  return m;
}

const paintV = (g, c) => {
  const q = g.index ? g.toNonIndexed() : g,
    n = q.attributes.position.count,
    a = new Float32Array(n * 3);
  for (let i = 0; i < a.length; i++) a[i] = c[i % 3];
  q.setAttribute('color', new T.BufferAttribute(a, 3));
  q.deleteAttribute('uv');
  q.deleteAttribute('uv1');
  return q;
};
const at = (g, p, r = [0, 0, 0], s = [1, 1, 1]) =>
  g.applyMatrix4(
    new T.Matrix4().compose(
      new T.Vector3(...p),
      new T.Quaternion().setFromEuler(new T.Euler(...r)),
      new T.Vector3(...s),
    ),
  );
// rueda: goma torneada con hombros redondos y dibujo; llanta de aleación o de chapa con taza plástica
export function wheel(r, w, alloy = true) {
  const h = w / 2,
    ri = r * 0.7,
    P = [
      [ri, -h * 0.8],
      [r * 0.8, -h * 1.0],
      [r * 0.93, -h * 0.97],
      [r * 0.985, -h * 0.8],
      [r, -h * 0.62],
      [r, -h * 0.24],
      [r - 0.007, -h * 0.22],
      [r - 0.007, -h * 0.14],
      [r, -h * 0.12],
      [r, h * 0.12],
      [r - 0.007, h * 0.14],
      [r - 0.007, h * 0.22],
      [r, h * 0.24],
      [r, h * 0.62],
      [r * 0.985, h * 0.8],
      [r * 0.93, h * 0.97],
      [r * 0.8, h * 1.0],
      [ri, h * 0.8],
    ].map(a => new T.Vector2(...a));
  const L = [paintV(new T.LatheGeometry(P, 44).rotateZ(-Math.PI / 2), [0.017, 0.017, 0.017])],
    M = [];
  const rim = [
    [ri * 1.03, h * 0.8],
    [ri * 1.02, h * 0.88],
    [ri * 0.985, h * 0.86],
    [ri * 0.96, h * 0.6],
    [ri * 0.93, h * 0.2],
    [ri * 0.93, -h * 0.7],
  ].map(a => new T.Vector2(...a));
  const sil = alloy ? [0.46, 0.47, 0.48] : [0.5, 0.51, 0.52];
  M.push(paintV(new T.LatheGeometry(rim, 44).rotateZ(-Math.PI / 2), sil));
  L.push(
    paintV(
      at(new T.CylinderGeometry(ri * 0.93, ri * 0.93, 0.012, 30).rotateZ(Math.PI / 2), [-h * 0.35, 0, 0]),
      [0.02, 0.018, 0.016],
    ),
  );
  M.push(
    paintV(
      at(new T.CylinderGeometry(ri * 0.62, ri * 0.62, 0.02, 30).rotateZ(Math.PI / 2), [-h * 0.12, 0, 0]),
      [0.2, 0.18, 0.165],
    ),
  );
  const n = alloy ? 5 : 7;
  for (let i = 0; i < n; i++) {
    const a = (i / n) * 6.28318;
    if (alloy)
      for (const e of [-0.17, 0.17]) {
        const g = new T.BoxGeometry(0.026, ri * 0.8, 0.034, 1, 5, 1),
          p = g.attributes.position;
        for (let k = 0; k < p.count; k++) {
          const t = p.getY(k) / (ri * 0.8) + 0.5;
          p.setX(k, p.getX(k) + h * (0.62 + 0.12 * Math.sin(t * 3.1)));
          p.setZ(k, p.getZ(k) * (1.25 - 0.35 * t) + e * ri * (0.25 + 0.62 * t));
          p.setY(k, ri * (0.17 + 0.8 * t));
        }
        g.computeVertexNormals();
        M.push(paintV(g.rotateX(a), sil));
      }
    else {
      const g = new T.BoxGeometry(0.01, ri * 0.42, ri * 0.56, 1, 3, 3),
        p = g.attributes.position;
      for (let k = 0; k < p.count; k++) {
        const t = p.getY(k) / (ri * 0.42) + 0.5;
        p.setX(k, p.getX(k) + h * (0.94 - 0.16 * t * t));
        p.setZ(k, p.getZ(k) * (0.62 + 0.62 * t));
        p.setY(k, ri * (0.36 + 0.56 * t));
      }
      g.computeVertexNormals();
      M.push(paintV(g.rotateX(a), sil));
    }
  }
  const hub = [
    [0.0, h * (alloy ? 0.8 : 1.02)],
    [ri * 0.14, h * (alloy ? 0.79 : 1.01)],
    [ri * (alloy ? 0.24 : 0.44), h * (alloy ? 0.66 : 0.93)],
    [ri * (alloy ? 0.26 : 0.48), h * 0.3],
  ].map(a => new T.Vector2(...a));
  M.push(paintV(new T.LatheGeometry(hub, 28).rotateZ(-Math.PI / 2), sil));
  if (!alloy)
    M.push(paintV(at(new T.TorusGeometry(ri * 0.93, 0.012, 6, 40).rotateY(Math.PI / 2), [h * 0.8, 0, 0]), sil));
  for (let i = 0; i < 4; i++) {
    const a = (i / 4) * 6.28318 + 0.4;
    L.push(
      paintV(
        at(new T.CylinderGeometry(0.007, 0.007, 0.012, 6).rotateZ(Math.PI / 2), [
          h * (alloy ? 0.74 : 0.98),
          Math.cos(a) * ri * 0.17,
          Math.sin(a) * ri * 0.17,
        ]),
        [0.1, 0.1, 0.1],
      ),
    );
  }
  return {rubber: mergeGeometries(L), metal: mergeGeometries(M)};
}

export const plateTex = t => {
  const c = document.createElement('canvas');
  c.width = 512;
  c.height = 128;
  const x = c.getContext('2d');
  x.fillStyle = '#0c0d10';
  x.fillRect(0, 0, 512, 128);
  x.strokeStyle = '#d8d8d4';
  x.lineWidth = 5;
  x.strokeRect(7, 7, 498, 114);
  x.fillStyle = '#e4e4e0';
  x.font = '700 84px "Barlow Condensed","Arial Narrow",sans-serif';
  x.textAlign = 'center';
  x.fillText(t, 256, 96);
  const q = new T.CanvasTexture(c);
  q.colorSpace = T.SRGBColorSpace;
  q.flipY = false;
  q.anisotropy = 4;
  return q;
};

// el mismo auto, pero para subirse: vidrios transparentes, forro, espejos que reflejan y luces
export function buildAutito(k, mats, d) {
  const S = SPEC[k],
    G = new T.Group(),
    uni0 = {};
  const m = paintMat(k, d.c, d.met, d.dust * 0.7, d.placa, 1),
    uni = m.userData.uni,
    gm = paintMat(k, d.c, 0, 0.2, d.placa, 2, uni0),
    fo = paintMat(k, d.c, 0, 0, d.placa, 3);
  gm.transparent = true;
  gm.depthWrite = false;
  gm.side = T.DoubleSide;
  fo.side = T.BackSide;
  fo.envMapIntensity = 0.3;
  const geo = d.geo,
    body = new T.Mesh(geo, m),
    inner = new T.Mesh(geo, fo),
    vid = new T.Mesh(geo, gm);
  body.castShadow = body.receiveShadow = inner.receiveShadow = vid.receiveShadow = true;
  vid.renderOrder = 7;
  G.add(body, inner, vid);
  const parts = new T.Group();
  G.add(parts);
  const bits = new T.Mesh(d.bits, d.mb);
  bits.castShadow = bits.receiveShadow = true;
  bits.userData.fija = 1;
  G.add(bits);
  const espejos = [],
    ojo = d.ojo;
  for (const s of [-1, 1]) {
    const gl = lamina(0.155, 0.098, 0.03),
      cen = new T.Vector3(s * (S.w + 0.075), 0.975, S.g.a0 - 0.163),
      nor = ojo
        .clone()
        .sub(cen)
        .normalize()
        .add(new T.Vector3(s * 0.07, -0.035, -1).normalize())
        .normalize(),
      e = new T.Mesh(gl, mats.Mirror);
    e.position.copy(cen);
    e.lookAt(cen.clone().add(nor));
    parts.add(e);
    espejos.push(e);
  }
  return {
    G,
    body,
    inner,
    vid,
    parts,
    uni,
    paint: new T.MeshPhysicalMaterial(),
    m,
    gm,
    espejos,
    vin: m.userData.vin,
    pol: gm.userData.pol,
    listo: true,
  };
}
export const parked = []; // {x,z,mats}: main.js les asigna el reflejo del lugar donde están
export function parkCars(scene) {
  const G = {},
    W0 = {};
  const bk = [0.012, 0.012, 0.013];
  for (const k in SPEC) {
    const S = SPEC[k],
      W = [wheel(S.r, 0.185, k === 'sedan'), wheel(S.r, 0.185, k !== 'sedan')],
      q = [],
      b = [];
    const sph = new T.SphereGeometry(1, 16, 12);
    for (const s of [-1, 1]) {
      b.push(
        paintV(at(sph.clone(), [s * (S.w + 0.075), 0.975, S.g.a0 - 0.1], [0, s * -0.12, 0], [0.092, 0.062, 0.058]), bk),
      );
      b.push(paintV(at(new T.BoxGeometry(0.12, 0.03, 0.05), [s * (S.w - 0.005), 0.945, S.g.a0 - 0.08]), bk));
      for (const z of [S.g.d2 + 0.13, S.g.d3 + 0.1])
        b.push(
          paintV(
            at(
              new T.CapsuleGeometry(1, 2, 4, 8),
              [s * (S.w + 0.004), 0.795, z],
              [Math.PI / 2, 0, 0],
              [0.012, 0.045, 0.014],
            ),
            bk,
          ),
        );
      b.push(
        paintV(
          at(
            new T.BoxGeometry(0.46, 0.01, 0.012),
            [s * 0.25 - 0.06, 0.985, S.g.ws[1] - 0.035],
            [-0.45, s * 0.06, 0.03],
          ),
          bk,
        ),
      );
    }
    b.push(
      paintV(
        at(new T.BoxGeometry(S.w * 1.62, 0.1, S.F - S.B - 0.5), [0, 0.235, (S.F + S.B) / 2]),
        [0.008, 0.008, 0.008],
      ),
    );
    b.push(
      paintV(
        at(new T.CylinderGeometry(0.022, 0.022, 0.14, 10).rotateX(Math.PI / 2), [0.42, 0.262, S.B + 0.16]),
        [0.05, 0.045, 0.04],
      ),
    );
    b.push(paintV(at(new T.CylinderGeometry(0.004, 0.002, 0.42, 5), [0, 1.6, S.g.ws[0] - 0.2], [-0.75, 0, 0]), bk));
    for (const z of S.ax)
      for (const s of [-1, 1]) {
        const d = new T.CylinderGeometry(S.r + 0.05, S.r + 0.05, 0.3, 24, 1, true).rotateZ(Math.PI / 2);
        b.push(paintV(at(d, [s * (S.w - 0.19), S.r, z]), [0.004, 0.004, 0.004]));
        b.push(
          paintV(
            at(new T.CircleGeometry(S.r + 0.05, 24).rotateY((s * Math.PI) / 2), [s * (S.w - 0.33), S.r, z]),
            [0.004, 0.004, 0.004],
          ),
        );
      }
    const ws = W.map(w =>
      ['rubber', 'metal'].map(n =>
        mergeGeometries(
          S.ax.flatMap(z =>
            [-1, 1].map(s => {
              const c = w[n].clone();
              if (s < 0) c.rotateY(Math.PI);
              c.rotateX(z * 3.1 + s);
              c.translate(s * S.track, S.r - 0.006, z);
              return c;
            }),
          ),
        ),
      ),
    );
    const body = preparar(shell(spec(k)));
    W0[k] = W;
    G[k] = {S, body, bits: mergeGeometries(b), ws};
  }
  const mb = patch(new T.MeshStandardMaterial({vertexColors: true, roughness: 0.62, side: T.DoubleSide}), 'abits', {
    map: `{ float n=texture2D(uNoise,vec2(vWP.x+vWP.z,vWP.y)*.6).g; diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.22,.185,.14),(1.-smoothstep(.0,.75,vWP.y))*(.05+.22*n)); }`,
  });
  const mm = new T.MeshStandardMaterial({vertexColors: true, roughness: 0.36, metalness: 0.75});
  // [tipo, x, z, giro, color, altura del piso, metalizado, suciedad, llanta]
  const LIST = [
    ['hatch', 2.55, -7.4, Math.PI, [0.44, 0.45, 0.45], 0, 0.65, 0.55, 0],
    ['sedan', 11.2, -9.9, 1.6, [0.24, 0.2, 0.145], 0.2, 0.5, 0.5, 0],
    ['hatch', -2.55, 17.4, 0.02, [0.64, 0.64, 0.62], 0, 0.0, 0.8, 1],
    ['sedan', -6.5, 20.9, -1.6, [0.2, 0.215, 0.235], 0.17, 0.6, 0.35, 0],
    ['sedan', -2.5, 26, 0, [0.012, 0.013, 0.016], 0, 0.3, 0.6, 1],
    ['hatch', -2.5, -35.2, Math.PI, [0.06, 0.068, 0.085], 0, 0.55, 0.6, 1],
    ['sedan', -2.5, -45.5, Math.PI, [0.105, 0.012, 0.012], 0, 0.35, 0.7, 0],
    ['hatch', 2.5, -52.6, 0, [0.58, 0.58, 0.56], 0, 0, 0.7, 1],
    ['sedan', 11.4, -48.9, 1.57, [0.022, 0.03, 0.05], 0.2, 0.5, 0.4, 0],
    ['sedan', 11.3, 9.9, 1.57, [0.4, 0.41, 0.41], 0.2, 0.65, 0.4, 0],
    ['sedan', -12.6, -28.8, -1.57, [0.22, 0.23, 0.24], 0.2, 0.6, 0.5, 1],
    ['sedan', -2.5, 52, 0, [0.02, 0.026, 0.036], 0, 0.5, 0.6, 0],
    ['hatch', 2.5, 58.6, Math.PI, [0.055, 0.08, 0.105], 0, 0.5, 0.5, 0],
    ['hatch', -2.5, 62, Math.PI, [0.4, 0.4, 0.385], 0, 0.6, 0.8, 1],
    ['hatch', 2.5, 88, Math.PI, [0.27, 0.014, 0.014], 0, 0.0, 0.6, 1],
    ['hatch', -11.3, 101.9, -Math.PI / 2, [0.66, 0.66, 0.64], 0.2, 0.0, 0.4, 1],
    ['hatch', -2.62, 97.2, 0.02, [0.42, 0.43, 0.43], 0, 0.6, 0.6, 0],
    ['hatch', -2.66, 145.3, 0.1, [0.68, 0.68, 0.66], 0, 0, 0.6, 0],
    ['sedan', 47.4, 183.2, -Math.PI / 2, [0.5, 0.51, 0.51], 0, 0.6, 0.5, 0],
    ['hatch', 47.3, 186.4, -Math.PI / 2 + 0.03, [0.1, 0.105, 0.11], 0, 0.5, 0.5, 1],
    ['sedan', 47.5, 195.6, -Math.PI / 2 - 0.02, [0.66, 0.66, 0.65], 0, 0.0, 0.5, 1],
    ['hatch', 47.4, 203.8, -Math.PI / 2, [0.3, 0.02, 0.02], 0, 0.0, 0.8, 1],
    ['sedan', 61.0, 46, 0, [0.12, 0.14, 0.19], 0, 0.5, 0.5, 0],
    ['hatch', 61.05, 84, 0.01, [0.03, 0.16, 0.36], 0, 0.4, 0.5, 1],
    ['sedan', 61.0, 121, Math.PI, [0.3, 0.3, 0.29], 0, 0.6, 0.6, 0],
    ['hatch', 61.0, 150, 0, [0.55, 0.55, 0.53], 0, 0.3, 0.6, 1],
  ];
  const L = 'ABCDEFGHJKLMNPRSTUVWXYZ';
  LIST.forEach(([k, x, z, r, c, y, met, dust, wt], i) => {
    const g = G[k],
      S = g.S,
      o = new T.Group();
    const p =
      [0, 1, 2].map(j => L[(R(i * 7 + j) * L.length) | 0]).join('') + ' ' + String((R(i * 3 + 0.5) * 900 + 100) | 0);
    const placa = plateTex(p),
      m = paintMat(k, c, met, dust, placa);
    const add = (ge, ma, cs = true) => {
      const q = new T.Mesh(ge, ma);
      q.castShadow = cs;
      q.receiveShadow = true;
      q.userData.st = 1;
      o.add(q);
      return q;
    };
    const chapa = add(g.body, m);
    add(g.bits, mb);
    add(g.ws[wt][0], mb);
    const mt = mm.clone();
    add(g.ws[wt][1], mt);
    o.position.set(x, y, z);
    o.rotation.y = r;
    scene.add(o);
    const e = (S.F - S.B) / 2,
      cz = ((S.F + S.B) / 2) * Math.cos(r),
      hx = Math.abs(Math.sin(r)) * e + Math.abs(Math.cos(r)) * S.w,
      hz = Math.abs(Math.cos(r)) * e + Math.abs(Math.sin(r)) * S.w;
    const caja = {x0: x - hx, x1: x + hx, z0: z + cz - hz, z1: z + cz + hz};
    col.b.push(caja);
    parked.push({
      x,
      z,
      y,
      r,
      tipo: k,
      mats: [m, mt],
      g: o,
      body: chapa,
      bits: g.bits,
      mb,
      uni: m.userData.uni,
      box: caja,
      c,
      met,
      dust,
      wt,
      placa,
      w: W0[k][wt],
      largo: e,
      ancho: S.w,
    });
  });
}
