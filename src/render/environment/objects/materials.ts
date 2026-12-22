import * as THREE from 'three';
import type { WorldMatOpts } from '../../core/world';
import { ENGRAVE_GLSL, engraveUniforms } from '../../style/engraving';
import type { EnvCtx } from '../types';

/**
 * Stoffe beweglicher Objekte. `solid` ist das Weltmaterial mit eigenem Zustand je Objekt (Leuchten, Verkohlen, Schimmer, Versinken);
 * alle teilen ein Programm und werden wiederverwendet. Effektstoffe zeichnen Flammen, Strahlen, Portal und Schleier als Linienzüge.
 */
export interface Solid { mat: THREE.MeshLambertMaterial; /** Leuchtfaktor, Schimmer 0..1, Wuchs 0..1, Tonwertfaktor */ k: THREE.Vector4; /** Schimmerfarbe */ hi: THREE.Color }
export type FxKind = 'flame' | 'rays' | 'portal' | 'veil' | 'firewall';
export interface FxMat { mat: THREE.ShaderMaterial; /** Deckung, Phase, Breite, Länge */ k: THREE.Vector4; a: THREE.Color; b: THREE.Color }

const VERT = /* glsl */ `
varying vec2 vP; varying vec3 vW; uniform vec4 uK;
void main(){ vP=uv; vec4 w;
#ifdef BILL
 vec3 c=modelMatrix[3].xyz; vec3 v=cameraPosition-c; vec3 r=normalize(vec3(v.z,0.,-v.x)); vec3 u=normalize(mix(vec3(0.,1.,0.),normalize(cross(v,r)),.4)); if(u.y<0.) u=-u;
 w=vec4(c+r*position.x*length(modelMatrix[0].xyz)+u*position.y*length(modelMatrix[1].xyz),1.);
#else
 w=modelMatrix*vec4(position,1.);
#endif
 vW=w.xyz; gl_Position=projectionMatrix*viewMatrix*w; }`;
const HEAD = /* glsl */ `
varying vec2 vP; varying vec3 vW; uniform vec4 uK; uniform vec3 uA,uB,uInk; uniform float uLinePx,uTime;
${ENGRAVE_GLSL}
float h1(float n){ return fract(sin(n*127.1)*43758.5453); }
float n1(float x){ float i=floor(x),f=fract(x); f=f*f*(3.-2.*f); return mix(h1(i),h1(i+1.),f); }
float n2(vec2 p){ vec2 i=floor(p),f=fract(p); f=f*f*(3.-2.*f); float a=dot(i,vec2(1.,57.)); return mix(mix(h1(a),h1(a+1.),f.x),mix(h1(a+57.),h1(a+58.),f.x),f.y); }
float ln(float d,float w){ float a=fwidth(d)+1e-5; return 1.-smoothstep(w-a,w+a,abs(d)); }
void done(vec3 c,float a){ if(a<.004) discard; gl_FragColor=vec4(c,a);
 #include <tonemapping_fragment>
 #include <colorspace_fragment>
}`;
/** Flammenzungen: harte Bänder mit Tuschekontur. L = 0 am Rand, 1 in der Mitte einer Zunge. */
const TONGUE = /* glsl */ `
float tongue(vec2 p,float x0,float h,float w,float ph,float T){ float t=p.y/h; if(t>1.||t<0.) return -1.; float s=sin(p.y*4.6-T*5.+ph)*.2*t+sin(p.y*10.-T*8.3+ph*2.)*.06*t; return 1.-abs(p.x-x0*(1.-t*.35)-s)/max(w*(1.-pow(t,1.5))*(.6+.7*smoothstep(0.,.28,t)),.001); }
vec4 flameInk(float L,float y,vec3 hot,vec3 tip){ float a=fwidth(L)+.01; float in0=smoothstep(0.,a,L); vec3 c=mix(tip*.95,hot*1.15,smoothstep(.75,.2,y)); c=mix(uInk,c,smoothstep(.1-a,.1+a,L)); float k=smoothstep(.46-a,.46+a,L-y*.35); c=mix(c,hot*1.4+vec3(.28,.2,.04),k); c=mix(c,vec3(1.8,1.45,.8),smoothstep(.74-a,.74+a,L-y*.75)); c=mix(c,tip*.55,ln(L-y*.35-.44,.014)*(1.-k)*.8); return vec4(c,in0); }`;
const FRAG: Record<FxKind, string> = {
  flame: `${TONGUE} void main(){ vec2 p=vec2((vP.x-.5)*2.,vP.y); float T=uTime+uK.y,L=-1.; for(int i=0;i<5;i++){ float f=float(i),x=(f-2.)*.27,b=1.-abs(f-2.)*.21; L=max(L,tongue(p,x,(b*.8+.14*sin(T*(3.1+f)+f*2.))*(.45+.55*uK.x),.3-.035*abs(f-2.),f*1.9,T)); }
   vec4 c=flameInk(L,p.y,uA,uB); float sp=0.; for(int i=0;i<4;i++){ float f=float(i),q=fract(T*(.5+.13*f)+f*.27); vec2 d=p-vec2((h1(f+floor(T*(.5+.13*f)+f*.27))-.5)*1.1+sin(q*7.+f)*.08,.35+q*.6); sp=max(sp,step(abs(d.x)*1.6+abs(d.y),.028*(1.-q))); } vec3 o=mix(c.rgb,uA*2.,sp*(1.-c.a)); done(o,max(c.a,sp)*smoothstep(0.,.12,uK.x)); }`,
  // Strahlenkranz: aus dem Fußpunkt auffahrende Striche, zum Ende dünner
  rays: `void main(){ vec2 p=vec2((vP.x-.5)*2.,vP.y); float r=length(p*vec2(.8,1.)),a=atan(p.x,p.y+.12); float id=floor(a*9.+.5),e=h1(id+3.),len=(.35+.65*n1(id*1.7+uTime*.7+uK.y))*uK.x; float g=smoothstep(1.25,.5,abs(a)); float w=(.34*(1.-r/max(len,.01))+.02)*g; float d=abs(fract(a*9.+.5)-.5); float f=fwidth(a*9.)+.01; float s=(1.-smoothstep(w-f,w+f,d))*step(r,len)*smoothstep(.05,.2,r); float core=smoothstep(.34,.1,r)*g; float dash=step(.12,fract(r*7.-uTime*.9+e)); done(mix(uA,uB,smoothstep(0.,.8,r))*(1.1+core*1.2*uK.z),clamp(s*dash+core*.55*uK.z,0.,1.)*uK.x); }`,
  // Wirbel: logarithmische Spirallinien um einen Mond, der verdeckt wird; Rand aus züngelnden Strichen
  portal: `void main(){ vec2 p=(vP-.5)*2.; float r=length(p),a=atan(p.y,p.x),T=uTime; float op=uK.x; float edge=(.86+.05*sin(a*7.+T*1.6)+.05*n1(a*4.+20.-T*1.3)*1.5)*op; float q=r/max(edge,.001); if(q>1.) discard; float lr=log(q+.02);
   float sp=a*.95493+lr*2.1+T*.55; float w=.5+.32*sin(lr*3.4-T*1.4+a)-.35*smoothstep(.0,.9,q)*0.; float l1=engLines((a*3.8197+lr*8.4+T*2.2)*.25,clamp(.62-.4*q+.16*sin(sp*6.283),.06,.8)); float band=smoothstep(.35,.65,.5+.5*sin(sp*6.2831853));
   vec3 deep=mix(uB*.16+vec3(.01,.01,.035),uA*.2,q); vec3 c=mix(deep,mix(uB,uA,band)*1.25,l1*(.4+.6*band)); float arms=smoothstep(.72,.9,sin(sp*6.2831853)); c+=uA*arms*(.35+.5*l1);
   float m=length(p-vec2(0.,0.)),lim=.3*op; float aa=fwidth(m)+.003; float corona=smoothstep(lim*2.1,lim,m); float ray=engLines(a*4.,clamp(corona*.9,0.,.75)); c=mix(c,vec3(1.9,1.7,1.5),ray*corona); c=mix(c,vec3(2.6,2.1,1.5),1.-smoothstep(.012,.012+aa,abs(m-lim))); vec2 mc=p-vec2(-.035,.03); c=mix(c,vec3(.012,.01,.04),1.-smoothstep(lim-aa,lim,length(mc))*1.);
   float rim=smoothstep(.9,.97,q); c=mix(c,uA*2.1+.25,rim*(1.-smoothstep(.985,1.,q)*.6)); c=mix(c,uInk,ln(q-.885,.012)); done(c,smoothstep(1.,.985,q)); }`,
  // Schleier: senkrechte, wogende Linienbündel mit Zeichenband; uK.x öffnet von der Mitte her
  veil: `void main(){ vec2 m=vec2((vP.x-.5)*uK.w,vP.y*uK.z); float T=uTime,H=uK.z; float side=smoothstep(uK.w*.5,uK.w*.5-.35,abs(m.x)); float hole=(1.-uK.x)*(uK.w*.62+1.); float d=abs(m.x)+.35*n2(vec2(m.y*2.2,T*.8))+.12*sin(m.y*5.+T*2.)-hole; if(uK.x<.999&&d<0.) discard;
   float sw=.26*sin(m.y*1.35-T*.9+m.x*.6)+.1*sin(m.y*3.1-T*1.7+m.x*1.9); float top=H*(.86+.12*n1(m.x*1.6+T*.35)+.05*sin(m.x*7.+T*2.3)); float y=m.y/top; if(y>1.) discard; float dens=.5+.5*sin((m.x+sw)*4.2+sin(m.y*.7+T*.4)*1.2); float tn=clamp(.34+.42*dens-.3*y*y,.12,.8);
   float l=engLines((m.x+sw)*1.5,tn),l2=engLines((m.x-sw*.7)*1.5+m.y*.25,clamp(tn-.42,0.,.4)); float fold=smoothstep(.45,.95,dens); vec3 base=mix(uB*.3,uA*.42,fold); vec3 c=mix(base,mix(uB*1.5,uA*1.35,fold),max(l,l2)); float al=mix(.62+.2*fold,1.,max(l,l2))*(1.-smoothstep(.45,1.,y)*(1.-max(l,l2)*.8));
   float wave=ln(m.y-.34-.05*sin(m.x*3.+T),.02)+ln(m.y-.86-.05*sin(m.x*3.+T+1.),.02); float gx=m.x*1.9+T*.12,gi=floor(gx),gy=(m.y-.6)*2.4; vec2 g=vec2(fract(gx)-.5,gy); float k=h1(gi*3.7); float ru=k<.33?min(abs(g.x),abs(abs(g.x)+g.y-.18)):k<.66?abs(abs(g.x)+abs(g.y)*.7-.2):min(abs(g.x-g.y*.6),abs(g.x+g.y*.6)); float runes=step(abs(gy),.4)*step(abs(g.x),.32)*ln(ru,.045); float ed=ln(d-.05,.05)*step(uK.x,.998); float ink=max(clamp(wave+runes,0.,1.),ed);
   c=mix(c,vec3(1.9,1.35,2.3),ink); al=max(al,ink); float e2=ln(y-.985+.0,.012); c=mix(c,uA*1.8,e2); done(c,al*side*smoothstep(0.,.1,uK.x)); }`,
  // Flammenwand: Zungen in Feldern entlang x
  firewall: `${TONGUE} void main(){ vec2 m=vec2((vP.x-.5)*uK.w,vP.y*uK.z); float T=uTime+uK.y,L=-1.,H=uK.z*uK.x; float c0=floor(m.x/.62); for(int i=-1;i<=2;i++){ float f=c0+float(i),r=h1(f+uK.y*3.1+40.); float x0=(f+.5+(r-.5)*.5)*.62; if(abs(x0)>uK.w*.5-.12) continue; float h=H*(.52+.42*n1(T*1.9+f*3.7)); L=max(L,tongue(vec2(m.x-x0,m.y*1.),0.,h,.42+.12*r,f*2.3,T)); } float base=1.-abs(m.y-.05)/(.34*uK.x+.001)+.12*sin(m.x*7.+T*6.); if(abs(m.x)<uK.w*.5-.05) L=max(L,base); vec4 c=flameInk(L,m.y/max(uK.z,.01),uA,uB); float sp=0.; vec2 g=vec2(m.x*1.4,m.y*1.1-T*1.6); vec2 gi=floor(g),gf=fract(g)-.5; if(h1(gi.x*7.3+gi.y*3.1)>.8) sp=step(abs(gf.x)*1.6+abs(gf.y),.07*(1.-vP.y)); done(mix(c.rgb,uA*2.,sp*(1.-c.a)),max(c.a,sp*step(.3,uK.x))*smoothstep(.06,.3,uK.x)); }`,
};
export interface Materials { solid(o?: { hole?: boolean; hatch?: number }): Solid; free(m: Solid | FxMat): void; fx(kind: FxKind, a: string, b: string): FxMat; /** unsichtbare Netze zum Vorübersetzen */ warm: THREE.Group; dispose(): void }

export function createMaterials(ctx: EnvCtx): Materials {
  const pool = new Map<string, Solid[]>(), fxPool = new Map<FxKind, FxMat[]>(), all: THREE.Material[] = [], keyOf = new Map<Solid | FxMat, string>(), warm = new THREE.Group(), dot = new THREE.BufferGeometry(); warm.visible = false;
  for (const [n, c] of [['position', 3], ['normal', 3], ['uv', 2], ['aCol', 4], ['aMat', 4], ['aUv', 2]] as const) dot.setAttribute(n, new THREE.BufferAttribute(new Float32Array(c * 3), c));
  const M: Materials = {
    warm,
    solid(o = {}) {
      const key = `${o.hole ? 1 : 0}${o.hatch ?? 1}`, f = pool.get(key)?.pop(); if (f) return f;
      const w: WorldMatOpts = { local: true, side: THREE.DoubleSide, hole: o.hole, hatch: o.hatch, key: 'live', head: 'uniform vec4 uK; uniform vec3 uHi;', vhead: 'uniform vec4 uK;', vertex: 'if(uK.z<1.){ float gx=fract(sin(floor(position.x*1.9)*41.3)*91.7); wP.y-=(1.-smoothstep(gx*.35,.65+gx*.35,uK.z))*2.9; }',
        fragColor: `float lit0=smoothstep(.5,.56,vSurf.x); glowAdd*=uK.x; alb=mix(alb,vec3(dot(alb,vec3(.33)))*.55+.08,max(lit0,vSurf.x)*(1.-min(uK.x,1.))); toneK*=uK.w; float shn=fract(dot(vWPos,vec3(.1,.22,.06))-uTime*.26),shw=fwidth(shn)+1e-5; glowAdd+=uHi*uK.y*(1.-lit0)*.5*((1.-smoothstep(.0045,.0045+shw,abs(shn-.05)))+(1.-smoothstep(.002,.002+shw,abs(shn-.064))));` };
      const base = ctx.material(w), mat = base.clone(), k = new THREE.Vector4(1, 0, 1, 1), hi = new THREE.Color(1, 1, 1);
      mat.onBeforeCompile = (s, r) => { base.onBeforeCompile(s, r); s.uniforms.uK = { value: k }; s.uniforms.uHi = { value: hi }; }; mat.customProgramCacheKey = () => base.customProgramCacheKey(); all.push(mat); const q = { mat, k, hi }; keyOf.set(q, key); return q;
    },
    fx(kind, a, b) {
      const f = fxPool.get(kind)?.pop(); if (f) { f.a.set(a); f.b.set(b); f.k.set(1, 0, 1, 1); return f; }
      const k = new THREE.Vector4(1, 0, 1, 1), A = new THREE.Color(a), B = new THREE.Color(b), ray = kind === 'rays';
      const mat = new THREE.ShaderMaterial({ vertexShader: VERT, fragmentShader: HEAD + FRAG[kind], defines: kind === 'flame' || ray ? { BILL: 1 } : {}, uniforms: { uK: { value: k }, uA: { value: A }, uB: { value: B }, uTime: ctx.u.uTime, uInk: engraveUniforms.uInk, uLinePx: engraveUniforms.uLinePx }, transparent: true, depthWrite: kind === 'portal', side: THREE.DoubleSide, blending: ray ? THREE.AdditiveBlending : THREE.NormalBlending }); all.push(mat); const q = { mat, k, a: A, b: B }; keyOf.set(q, kind); return q;
    },
    free(m) { const key = keyOf.get(m)!; if ('hi' in m) { m.k.set(1, 0, 1, 1); let l = pool.get(key); if (!l) pool.set(key, (l = [])); l.push(m); } else { let l = fxPool.get(key as FxKind); if (!l) fxPool.set(key as FxKind, (l = [])); l.push(m); } },
    dispose() { for (const m of all) m.dispose(); dot.dispose(); warm.clear(); },
  };
  const hold: (Solid | FxMat)[] = [M.solid(), M.solid({ hole: true }), M.fx('flame', '#fff', '#fff'), M.fx('rays', '#fff', '#fff'), M.fx('portal', '#fff', '#fff'), M.fx('veil', '#fff', '#fff'), M.fx('firewall', '#fff', '#fff')];
  for (const h of hold) { const m = new THREE.Mesh(dot, h.mat); m.receiveShadow = true; warm.add(m); M.free(h); } return M;
}
