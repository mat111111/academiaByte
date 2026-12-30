// DAÑO: la chapa se abolla justo donde pega el golpe.
// Cada vértice de la carrocería guarda cuánto se corrió (aDef), hacia dónde mira ahora (aNor) y cuán golpeado está (aGol).
// Se calcula una sola vez, en el momento del choque; después la placa de video dibuja la chapa deformada sin costo extra.
import * as T from 'three';

const VINILO = `
vec3 vinilo(vec3 b){
  if(uVin<.5) return b; float ax=abs(vL.x);
  if(uVin<1.5){ float k=smoothstep(.052,.056,ax)*(1.-smoothstep(.235,.239,ax))*step(.5,vA.y); k=max(k,smoothstep(.262,.265,ax)*(1.-smoothstep(.279,.282,ax))*step(.5,vA.y)); return mix(b,uVinC,k); }
  float z=vL.z,y=vL.y; float o=.62+.10*sin(z*2.1+.6)+.05*sin(z*5.3); float a=smoothstep(.0,.006,y-o+.15*smoothstep(-.4,2.,z)); float d=fract(z*1.15-y*1.6); float ray=smoothstep(.0,.02,.085-abs(d-.5)-.10*(y-.3))*(1.-a);
  float fr=smoothstep(.0,.008,o-.022-y-.15*smoothstep(-.4,2.,z))*smoothstep(.0,.008,y-o+.052+.15*smoothstep(-.4,2.,z)); vec3 c=mix(uVinC,b,a); c=mix(c,vec3(.75,.75,.78),max(fr,ray*.0)); c=mix(c,uVinC*.18,ray*step(ax,2.));
  float t=step(.5,vA.y)*smoothstep(.0,.01,.16-abs(ax-.34-.10*sin(z*2.6)))*step(.2,z+.0); c=mix(c,uVinC,t); return c; }
`;
const CELDAS = `
vec2 rnd2(vec2 p){ return fract(sin(vec2(dot(p,vec2(127.1,311.7)),dot(p,vec2(269.5,183.3))))*43758.5453); }
float rajado(vec2 p){ vec2 i=floor(p),f=fract(p); float a=9.,b=9.; for(int y=-1;y<=1;y++) for(int x=-1;x<=1;x++){ vec2 g=vec2(x,y); vec2 r=g+rnd2(i+g)-f; float d=dot(r,r); if(d<a){ b=a; a=d; } else if(d<b) b=d; } return 1.-smoothstep(.015,.07,sqrt(b)-sqrt(a)); }
`;
export const POL = {value: 0};
// tipo: 'chapa' | 'vidrio' | 'forro' | 'sombra' | 'todo' (chapa y vidrio en el mismo material, como los autos estacionados)
export function deformable(m, tipo, uni = {}) {
  const o = m.onBeforeCompile,
    k = m.customProgramCacheKey;
  m.onBeforeCompile = function (s, r) {
    o.call(this, s, r);
    Object.assign(s.uniforms, uni);
    s.vertexShader =
      'attribute vec3 aDef; attribute vec3 aNor; attribute vec2 aGol; varying vec2 vGol;\n' +
      s.vertexShader
        .replace('#include <beginnormal_vertex>', '#include <beginnormal_vertex>\n objectNormal=aNor;')
        .replace('#include <project_vertex>', 'transformed+=aDef; vGol=aGol;\n#include <project_vertex>');
    let f = s.fragmentShader;
    if (tipo === 'chapa' || tipo === 'todo') {
      f = f
        .replace(
          /void main\(\) ?\{/,
          'varying vec2 vGol; uniform float uVin; uniform vec3 uVinC;\n' +
            VINILO +
            (tipo === 'todo' ? CELDAS : '') +
            'void main(){',
        )
        .replace('vec3 col=uPaint', 'vec3 col=vinilo(uPaint)')
        .replace(
          '#include <lights_physical_fragment>',
          `{ float g=min(vGol.x,1.)${tipo === 'todo' ? '*(1.-gls)' : ''}; if(g>.02){ float a=texture2D(uNoise,vL.zy*vec2(1.3,7.)+vL.x*2.).r,b=texture2D(uNoise,vL.xz*11.+vL.y*13.).g; float ray=smoothstep(.80-.27*g,.84-.22*g,a*.70+b*.38)*smoothstep(.12,.4,g);
            diffuseColor.rgb=mix(diffuseColor.rgb*(1.-.45*g*b),mix(vec3(.10,.098,.095),vec3(.34,.33,.32),b),ray); roughnessFactor=mix(roughnessFactor+.18*g,.48,ray); metalnessFactor=mix(metalnessFactor,.75,ray); cc*=(1.-ray)*(1.-.5*g); totalEmissiveRadiance*=1.-smoothstep(.22,.42,g); } }
          ${tipo === 'todo' ? `if(gls>.5&&vGol.y>.05){ float h=rajado((abs(vL.z)>.8&&vL.y>1.?vL.xz:vL.zy)*mix(7.,16.,vGol.y)); h=max(h*smoothstep(.05,.25,vGol.y),smoothstep(.5,.9,vGol.y)*.25); diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.55),h); roughnessFactor=mix(roughnessFactor,.7,h); }` : ''}
          #include <lights_physical_fragment>`,
        );
    } else if (tipo === 'vidrio') {
      f = f
        .replace(
          /void main\(\) ?\{/,
          'varying vec2 vGol; uniform float uPol; float grj=0.;\n' + CELDAS + 'void main(){',
        )
        .replace(
          '#include <lights_physical_fragment>',
          `if(vGol.y>.05){ vec2 q=(vN0.y>.45||abs(vN0.z)>.6?vL.xz:vL.zy); if(vGol.y>.62&&rnd2(floor(q*9.)).x<(vGol.y-.55)*2.4) discard; grj=rajado(q*mix(7.,17.,min(vGol.y,1.)))*smoothstep(.05,.2,vGol.y); grj=max(grj,.10*smoothstep(.2,.6,vGol.y)); diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.62),grj); roughnessFactor=mix(roughnessFactor,.65,grj); }
          #include <lights_physical_fragment>`,
        )
        .replace(
          '#include <opaque_fragment>',
          'diffuseColor.a=max(diffuseColor.a,uPol*(vL.z<.25?.90:.22)); diffuseColor.a=mix(diffuseColor.a,.85,grj);\n#include <opaque_fragment>',
        );
    }
    s.fragmentShader = f;
  };
  m.customProgramCacheKey = () => (k ? k.call(m) : '') + '_def_' + tipo;
  return m;
}
export const preparar = g => {
  const n = g.attributes.position.count;
  g.setAttribute('aDef', new T.BufferAttribute(new Float32Array(n * 3), 3));
  g.setAttribute('aNor', g.attributes.normal.clone());
  g.setAttribute('aGol', new T.BufferAttribute(new Float32Array(n * 2), 2));
  return g;
};
const _c = new T.Vector3(),
  tri = x => Math.abs((((x % 1) + 1) % 1) * 4 - 2) - 1;
export class Dano {
  // mallas: las que comparten la geometría de la carrocería. partes: piezas sueltas (espejos, alerón, paragolpes) que pueden salir volando
  constructor(mallas, partes, soltar) {
    Object.assign(this, {mallas, partes, soltar, nivel: 0, motor: 0, propia: false, sucio: false});
  }
  abrir() {
    if (this.propia) return;
    this.propia = true;
    const a = this.mallas[0].geometry,
      g = new T.BufferGeometry();
    g.setIndex(a.index);
    for (const k of ['position', 'normal', 'aP']) g.setAttribute(k, a.attributes[k]);
    preparar(g);
    g.boundingSphere = a.boundingSphere?.clone() ?? null;
    this.geo = g;
    for (const m of this.mallas) m.geometry = g;
    // normales "crudas" sin golpe: la diferencia con las del choque es lo que se suma a las suaves
    const t = (this.tmp = new T.BufferGeometry());
    t.setIndex(g.index);
    t.setAttribute('position', g.attributes.position.clone());
    t.computeVertexNormals();
    this.cruda = t.attributes.normal.array.slice();
  }
  // p: dónde pegó, d: hacia dónde empuja (unitario, los dos en coordenadas del vehículo), v: velocidad del golpe en m/s
  golpe(p, d, v, ancho = 1) {
    if (v < 1.6) return;
    this.abrir();
    const g = this.geo,
      P = g.attributes.position.array,
      D = g.attributes.aDef.array,
      G = g.attributes.aGol.array,
      hondo = Math.min(0.44, 0.03 * (v - 1.2)),
      R = (0.3 + 0.022 * v) * ancho,
      L = 0.55 + 0.05 * v,
      fz = Math.random() * 9,
      vr = Math.min(1.15, v / 13);
    const w3 = (x, y, z) => {
      const a = x - p.x,
        b = y - p.y,
        c = z - p.z,
        al = a * d.x + b * d.y + c * d.z,
        q2 = a * a + b * b * 0.55 + c * c - al * al;
      if (al > L * 1.6) return [0, 0, 0];
      return [
        Math.exp(-q2 / (2 * R * R)) * Math.min(1, Math.max(0, 1 - Math.max(0, al) / L)),
        al,
        Math.exp(-(q2 + al * al * 0.6) / (2 * (R * 1.9) ** 2)),
      ];
    };
    for (let i = 0, j = 0, h = 0; i < P.length; i += 3, j += 2) {
      const x = P[i],
        y = P[i + 1],
        z = P[i + 2],
        [w, al, lejos] = w3(x, y, z);
      if (lejos > 0.02) G[j + 1] = Math.min(1.2, G[j + 1] + lejos * vr);
      if (w < 0.004) continue;
      // pliegues: la chapa no se hunde lisa, se arruga como un acordeón
      // Onda triangular en tres direcciones: da planos rectos con aristas filosas, como el metal, y no globitos
      const pl =
        tri(al * 4.6 + y * 1.3 + x * 0.6 + fz) +
        0.7 * tri(x * 2.7 - y * 3.1 + z * 1.1 + fz * 2) +
        0.35 * tri((x + y + z) * 7.3 + fz);
      h = hondo * w;
      const f = h * 0.13 * pl * Math.min(1, w * 3),
        lomo = y > 0.75 && Math.abs(d.z) > 0.6 ? h * 0.4 * Math.exp(-(((al - 0.42) / 0.26) ** 2)) : 0; // el capó se levanta
      let a = D[i] + d.x * h + f * (Math.abs(d.z) > 0.5 ? 0.5 : 1),
        b = D[i + 1] + d.y * h + f * 0.7 + lomo - h * 0.1,
        c = D[i + 2] + d.z * h + f * (Math.abs(d.z) > 0.5 ? 1 : 0.4);
      const m = Math.hypot(a, b, c);
      if (m > 0.5) {
        a *= 0.5 / m;
        b *= 0.5 / m;
        c *= 0.5 / m;
      }
      D[i] = a;
      D[i + 1] = b;
      D[i + 2] = c;
      G[j] = Math.min(1, G[j] + w * Math.min(1, v / 11));
    }
    this.normales();
    this.nivel = Math.min(1, this.nivel + v / 34);
    if (d.z < -0.4) this.motor = Math.min(1, this.motor + v / 26);
    if (this.partes)
      for (const q of [...this.partes.children]) {
        if (!q.isMesh || !q.visible || q.userData.fija) continue;
        q.geometry.boundingSphere || q.geometry.computeBoundingSphere();
        const c = _c
            .copy(q.geometry.boundingSphere.center)
            .multiply(q.scale)
            .applyQuaternion(q.quaternion)
            .add(q.position),
          [w] = w3(c.x, c.y, c.z),
          e = hondo * w;
        if (e < 0.012) continue;
        q.userData.p0 ??= q.position.clone();
        if (e > 0.13 && q.geometry.boundingSphere.radius * q.scale.x < 1.6) {
          q.visible = false;
          this.soltar?.(q, d, v);
        } else q.position.addScaledVector(_c.set(d.x, d.y, d.z), e);
      }
    this.sucio = true;
  }
  normales() {
    const g = this.geo,
      P = g.attributes.position.array,
      D = g.attributes.aDef.array,
      N = g.attributes.normal.array,
      A = g.attributes.aNor.array,
      t = this.tmp,
      q = t.attributes.position.array;
    for (let i = 0; i < P.length; i++) q[i] = P[i] + D[i];
    t.computeVertexNormals();
    const n = t.attributes.normal.array,
      c = this.cruda;
    for (let i = 0; i < n.length; i += 3) {
      const x = N[i] + n[i] - c[i],
        y = N[i + 1] + n[i + 1] - c[i + 1],
        z = N[i + 2] + n[i + 2] - c[i + 2],
        l = Math.hypot(x, y, z) || 1;
      A[i] = x / l;
      A[i + 1] = y / l;
      A[i + 2] = z / l;
    }
    for (const k of ['aDef', 'aNor', 'aGol']) g.attributes[k].needsUpdate = true;
  }
  reparar() {
    this.nivel = this.motor = 0;
    if (this.propia) {
      this.geo.attributes.aDef.array.fill(0);
      this.geo.attributes.aGol.array.fill(0);
      this.geo.attributes.aNor.array.set(this.geo.attributes.normal.array);
      for (const k of ['aDef', 'aNor', 'aGol']) this.geo.attributes[k].needsUpdate = true;
    }
    if (this.partes)
      for (const q of this.partes.children) {
        if (q.userData.p0) q.position.copy(q.userData.p0);
        if (!q.userData.oculta) q.visible = true;
      }
  }
}
