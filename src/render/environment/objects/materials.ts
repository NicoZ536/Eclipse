import * as THREE from 'three';
import { SIGHT_GLSL, SIGHT_INK, type WorldMatOpts } from '../../core/world';
import { ENGRAVE_GLSL, engraveUniforms } from '../../style/engraving';
import { primerGeometry, STAGED } from '../../geo/primer';
import type { EnvCtx } from '../types';

/**
 * Stoffe beweglicher Objekte. `solid` ist das Weltmaterial mit eigenem Zustand je Objekt (Leuchten, Verkohlen, Schimmer, Versinken);
 * alle teilen ein Programm und werden wiederverwendet. Effektstoffe zeichnen Flammen, Strahlen, Portal und Schleier als Linienzüge.
 */
export interface Solid { mat: THREE.MeshLambertMaterial; /** nur bei Hohem: Fassung mit Sichtfenster. Sie enthält `discard` und gilt darum nur, solange eines im Objekt offen steht (Occluders.track) */ window?: THREE.MeshLambertMaterial; /** Leuchtfaktor, Schimmer 0..1, Wuchs 0..1, Tonwertfaktor */ k: THREE.Vector4; /** Schimmerfarbe */ hi: THREE.Color }
/** Anteil des eigenen Zustands am Bild. `k` und `hi` benennen, woher der Shader ihn liest: beim Einzelnetz aus Uniforms, im Stapel (stock.ts) aus der Farbe des Eintrags */
const GROW = (k: string) => `if(${k}.z<1.){ float gx=fract(sin(floor(position.x*1.9)*41.3)*91.7); wP.y-=(1.-smoothstep(gx*.35,.65+gx*.35,${k}.z))*2.9; }`;
const STATE = (k: string, hi: string) => `float lit0=smoothstep(.5,.56,vSurf.x); glowAdd*=${k}.x; alb=mix(alb,vec3(dot(alb,vec3(.33)))*.55+.08,max(lit0,vSurf.x)*(1.-min(${k}.x,1.))); toneK*=${k}.w; float shn=fract(dot(vWPos,vec3(.1,.22,.06))-uTime*.26),shw=fwidth(shn)+1e-5; glowAdd+=${hi}*(1.-lit0)*.5*((1.-smoothstep(.0045,.0045+shw,abs(shn-.05)))+(1.-smoothstep(.002,.002+shw,abs(shn-.064))));`;
/** so viele verschiedene Schimmerfarben kennt ein Stapel */ export const TINTS = 24;
/** Stoff eines Stapels aus `solid`-Teilen: gleiches Bild wie `mat` eines Einzelnetzes. Farbe des Eintrags = (Leuchten, 2 × Nummer der Schimmerfarbe + Schimmer, Wuchs, Tonwert) */
export function stockMaterial(ctx: EnvCtx, tall: boolean, tints: THREE.Vector3[]): THREE.MeshLambertMaterial {
  const base = ctx.material({ local: true, lone: true, side: THREE.DoubleSide, firm: tall, key: 'stock', vhead: `varying vec4 vK; varying vec3 vHi; uniform vec3 uTints[${TINTS}];`, head: 'varying vec4 vK; varying vec3 vHi;',
    vertex: `vK=vec4(1.,0.,1.,1.);\n#ifdef USE_BATCHING_COLOR\n vK=getBatchingColor(getIndirectIndex(gl_DrawID));\n#endif\n int hue=int(floor(vK.y*.5+.001)); vHi=uTints[hue]*(vK.y-2.*float(hue)); ${GROW('vK')}`, fragColor: STATE('vK', 'vHi') });
  const mat = base.clone(); mat.onBeforeCompile = (s, r) => { base.onBeforeCompile(s, r); s.uniforms.uTints = { value: tints }; }; mat.customProgramCacheKey = () => base.customProgramCacheKey(); return mat;
}
export interface SolidOpts { hatch?: number; tall?: boolean }
export type FxKind = 'flame' | 'rays' | 'portal' | 'veil' | 'firewall' | 'bed';
export interface FxMat { mat: THREE.ShaderMaterial; /** Deckung, Phase, Breite, Länge */ k: THREE.Vector4; a: THREE.Color; b: THREE.Color }

const VERT = /* glsl */ `
varying vec2 vP,vS; varying vec3 vW,vT; uniform vec4 uK;
#ifdef STRIP
attribute vec4 aC; /* Fußpunkt x/z, Zufall, Größe */
#endif
void main(){ vP=uv; vS=vec2(0.,1.); vec4 w;
#ifdef STRIP
 vS=aC.zw; vP=position.xy*vec2(1.,aC.w); vec3 c=(modelMatrix*vec4(aC.x,position.z,aC.y,1.)).xyz; vec3 v=cameraPosition-c; vec3 r=normalize(vec3(v.z,0.,-v.x)); vec3 u=normalize(mix(vec3(0.,1.,0.),normalize(cross(v,r)),.4)); if(u.y<0.) u=-u;
 w=vec4(c+r*vP.x+u*vP.y,1.);
#elif defined(BILL)
 vec3 c=modelMatrix[3].xyz; vec3 v=cameraPosition-c; vec3 r=normalize(vec3(v.z,0.,-v.x)); vec3 u=normalize(mix(vec3(0.,1.,0.),normalize(cross(v,r)),.4)); if(u.y<0.) u=-u;
 w=vec4(c+r*position.x*length(modelMatrix[0].xyz)+u*position.y*length(modelMatrix[1].xyz),1.);
#else
 w=modelMatrix*vec4(position,1.);
#endif
 vW=w.xyz; vec4 v4=viewMatrix*w; vT=vec3(v4.xy,-v4.z); gl_Position=projectionMatrix*v4; }`;
const HEAD = /* glsl */ `
varying vec2 vP,vS; varying vec3 vW; uniform vec4 uK; uniform vec3 uA,uB,uInk; uniform float uLinePx,uTime;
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
  portal: `varying vec3 vT; ${SIGHT_GLSL}${SIGHT_INK} void main(){ vec2 p=(vP-.5)*2.; float r=length(p),a=atan(p.y,p.x),T=uTime; float op=uK.x; float edge=(.86+.05*sin(a*7.+T*1.6)+.05*n1(a*4.+20.-T*1.3)*1.5)*op; float q=r/max(edge,.001); if(q>1.) discard; float lr=log(q+.02);
   float sp=a*.95493+lr*2.1+T*.55; float w=.5+.32*sin(lr*3.4-T*1.4+a)-.35*smoothstep(.0,.9,q)*0.; float l1=engLines((a*3.8197+lr*8.4+T*2.2)*.25,clamp(.62-.4*q+.16*sin(sp*6.283),.06,.8)); float band=smoothstep(.35,.65,.5+.5*sin(sp*6.2831853));
   vec3 deep=mix(uB*.16+vec3(.01,.01,.035),uA*.2,q); vec3 c=mix(deep,mix(uB,uA,band)*1.25,l1*(.4+.6*band)); float arms=smoothstep(.72,.9,sin(sp*6.2831853)); c+=uA*arms*(.35+.5*l1);
   float m=length(p-vec2(0.,0.)),lim=.3*op; float aa=fwidth(m)+.003; float corona=smoothstep(lim*2.1,lim,m); float ray=engLines(a*4.,clamp(corona*.9,0.,.75)); c=mix(c,vec3(1.9,1.7,1.5),ray*corona); c=mix(c,vec3(2.6,2.1,1.5),1.-smoothstep(.012,.012+aa,abs(m-lim))); vec2 mc=p-vec2(-.035,.03); c=mix(c,vec3(.012,.01,.04),1.-smoothstep(lim-aa,lim,length(mc))*1.);
   float rim=smoothstep(.9,.97,q); c=mix(c,uA*2.1+.25,rim*(1.-smoothstep(.985,1.,q)*.6)); c=mix(c,uInk,ln(q-.885,.012)); vec2 sw=sightAt(vT.xy/vT.z,vW); float sm=sw.y*smoothstep(-.04,.46,sw.x); done(c,smoothstep(1.,.985,q)*sightInk((vP.x+vP.y)*20.,sm)); }`,
  // Schleier: einzelne, zur Kamera gedrehte Bahnen in Metern; gerissener Kopf, stehende Falten, ein schwebendes Zeichen. uK: offen, –, Höhe, Länge
  veil: `void main(){ vec2 m=vP; float T=uTime,sd=vS.x*6.283,H=uK.z*vS.y; float top=H*(.8+.2*n1(T*.45+vS.x*17.))*(.25+.75*uK.x),y=m.y/top; if(y>1.||m.y<0.) discard; float sx=(.13*sin(m.y*1.7-T*1.1+sd)+.05*sin(m.y*4.3-T*2.+sd*2.))*smoothstep(0.,.5,y); float q=m.x-sx; float w=.62*uK.x*(.8+.2*cos(y*4.2+sd))*(1.-pow(y,2.6))+.02-.1*n1(q*9.+vS.x*31.)*y; float d=w-abs(q); if(d<0.) discard;
   float dens=.5+.5*sin(q*8.+sd+sin(m.y*1.1-T*.6)*1.1),fold=smoothstep(.4,.95,dens); float l=engLines(q*1.6+sx*.4,clamp(.3+.4*dens-.25*y,.12,.75)); vec3 c=mix(mix(uB*.32,uA*.42,fold),mix(uB*1.5,uA*1.3,fold),l); float al=mix(.74,1.,l)*(1.-smoothstep(.55,1.,y)*(1.-l)*.8);
   vec2 g=vec2(q,m.y-1.05-.07*sin(T*1.3+sd)); float k=h1(floor(vS.x*97.)),ru=k<.33?min(abs(g.x),abs(abs(g.x)+g.y-.14)):k<.66?abs(abs(g.x)+abs(g.y)*.7-.16):min(abs(g.x-g.y*.6),abs(g.x+g.y*.6)); float ru1=step(abs(g.y),.3)*step(abs(g.x),.2)*ln(ru,.028)*step(.95,uK.x); c=mix(c,vec3(1.9,1.35,2.3),ru1); al=max(al,ru1);
   float aa=fwidth(d)+.004,rim=1.-smoothstep(.075-aa,.075+aa,d); c=mix(c,uA*1.7,rim*(1.-y*.5)); al=max(al,rim*.95); c=mix(c,uInk,1.-smoothstep(.035-aa,.035+aa,d)); done(c,al*smoothstep(0.,.12,uK.x)); }`,
  // Flammenwand: je Bahn ein Flammenkörper aus drei Zungen über einem Glutfuß, in Metern
  firewall: `${TONGUE} void main(){ vec2 m=vP; float s0=vS.x*13.,T=uTime+s0,H=uK.z*uK.x*vS.y,L=-1.; if(m.y>H) discard; /* über der höchsten Zunge */ L=max(L,tongue(m,0.,H*(.78+.22*n1(T*1.7)),.4,s0,T)); L=max(L,tongue(m,-.36,H*(.4+.24*n1(T*2.1+9.)),.27,s0+2.,T)); L=max(L,tongue(m,.34,H*(.46+.24*n1(T*2.4+5.)),.27,s0+4.,T)); L=max(L,(1.-length(vec2(m.x/.66,(m.y-.06)/(.3*uK.x+.001))))*1.2); float y=clamp(m.y/max(uK.z,.01),0.,1.),a=fwidth(L)+.01; if(L<=0.) discard; vec3 c=mix(uInk,uB,smoothstep(.15-a,.15+a,L)); c=mix(c,mix(uA,uB*1.25,y*.8),smoothstep(.4-a,.4+a,L-y*.12)); c=mix(c,vec3(1.35,.72,.13),smoothstep(.64-a,.64+a,L-y*.3)); c=mix(c,vec3(1.8,1.4,.7),smoothstep(.84-a,.84+a,L-y*.6)); c=mix(c,uInk,engLines((m.x*.7-m.y)*2.6,.34)*smoothstep(.15,.2,L)*(1.-smoothstep(.36,.42,L-y*.12))*.75); done(c,smoothstep(0.,a,L)*smoothstep(.06,.3,uK.x)); }`,
  // Bodenbahn einer geschlossenen Sperre: gefülltes, gestricheltes Band. uK: offen, –, 1 = Schleier, Länge
  bed: `void main(){ vec2 m=vec2((vP.x-.5)*uK.w,(vP.y-.5)*1.1); float T=uTime; float hw=(.46-.09*n1(m.x*2.3+sign(m.y)*7.)*(1.-uK.z))*uK.x,d=min(hw-abs(m.y),uK.w*.5-abs(m.x)); if(d<0.) discard; float aa=fwidth(d)+.004; vec3 c;
   if(uK.z<.5){ float q=n2(m*vec2(2.6,3.4)+vec2(0.,T*.12)),cr=abs(q-.5)*2.; float lit=smoothstep(.62,.12,cr)*(.85+.15*sin(T*3.+m.x*2.)); c=mix(uB*.5,uA*1.25,lit); c=mix(c,uInk,engLines((m.x+m.y)*2.2,.42*(1.-lit))*.85); c=mix(c,vec3(1.8,1.3,.6),smoothstep(.16,.04,cr)); }
   else { c=mix(uB*.45,uA*.95,engLines((m.x+m.y)*2.4-T*.12,.42)); float gx=fract(m.x/.72+.5)-.5,g=abs(gx*.72)+abs(m.y); c=mix(c,vec3(1.8,1.3,2.2),ln(g-.17,.022)+ln(g-.07,.02)); c=mix(c,uA*1.8,ln(d-.09,.02)); }
   c=mix(c,uInk,1.-smoothstep(.03-aa,.03+aa,d)); done(c,.94*smoothstep(0.,.1,uK.x)); }`,
};
export interface Materials { /** tall: hoch genug, um Figuren zu verdecken (Sichtfenster) */ solid(o?: SolidOpts): Solid; free(m: Solid | FxMat): void; fx(kind: FxKind, a: string, b: string): FxMat; /** unsichtbare Netze zum Vorübersetzen */ warm: THREE.Group; dispose(): void }
/** Meldet ein Netz samt Fensterwechsel bei den Verdeckungen an */
export const trackSolid = (ctx: EnvCtx, mesh: THREE.Mesh, m: Solid) => ctx.occluders.track(mesh, m.k, (open) => { mesh.material = open ? m.window! : m.mat; });

export function createMaterials(ctx: EnvCtx): Materials {
  // Three.js übersetzt für Netze mit und ohne Normalen zwei Fassungen, prüft beim Wechsel des Netzes aber nicht darauf. Effektflächen haben deshalb nirgends Normalen: Sonst blieb hier eine Fassung ungenutzt und kam erst im Kampf dran.
  const pool = new Map<string, Solid[]>(), fxPool = new Map<FxKind, FxMat[]>(), all: THREE.Material[] = [], keyOf = new Map<Solid | FxMat, string>(), warm = new THREE.Group(), dot = primerGeometry(STAGED), flat = primerGeometry(['position', 'uv']), strip = primerGeometry(['position', 'uv', 'aC']); warm.visible = false;
  const M: Materials = {
    warm,
    solid(o = {}) {
      const key = `${o.hatch ?? 1}${o.tall ? 't' : ''}`, f = pool.get(key)?.pop(); if (f) return f;
      const w: WorldMatOpts = { local: true, side: THREE.DoubleSide, hatch: o.hatch, firm: o.tall, key: 'live', head: 'uniform vec4 uK; uniform vec3 uHi;', vhead: 'uniform vec4 uK;',
        vertex: GROW('uK'), fragColor: STATE('uK', 'uHi*uK.y') };
      const k = new THREE.Vector4(1, 0, 1, 1), hi = new THREE.Color(1, 1, 1), own = (w: WorldMatOpts) => { const base = ctx.material(w), mat = base.clone(); mat.onBeforeCompile = (s, r) => { base.onBeforeCompile(s, r); s.uniforms.uK = { value: k }; s.uniforms.uHi = { value: hi }; }; mat.customProgramCacheKey = () => base.customProgramCacheKey(); all.push(mat); return mat; };
      const q: Solid = { mat: own(w), k, hi, ...(o.tall ? { window: own({ ...w, firm: false, hole: true }) } : {}) }; keyOf.set(q, key); return q;
    },
    fx(kind, a, b) {
      const f = fxPool.get(kind)?.pop(); if (f) { f.a.set(a); f.b.set(b); f.k.set(1, 0, 1, 1); return f; }
      const k = new THREE.Vector4(1, 0, 1, 1), A = new THREE.Color(a), B = new THREE.Color(b), ray = kind === 'rays';
      const mat = new THREE.ShaderMaterial({ vertexShader: VERT, fragmentShader: HEAD + FRAG[kind], defines: kind === 'flame' || ray ? { BILL: 1 } : kind === 'veil' || kind === 'firewall' ? { STRIP: 1 } : {}, uniforms: { uK: { value: k }, uA: { value: A }, uB: { value: B }, uTime: ctx.u.uTime, uInk: engraveUniforms.uInk, uLinePx: engraveUniforms.uLinePx, uWinA: ctx.u.uWinA, uWinB: ctx.u.uWinB }, transparent: true, /* ohne Tiefe: sonst bekäme jeder Reststrich der Scheibe im Sichtfenster eine Tuschekante */ depthWrite: false, side: THREE.DoubleSide, blending: ray ? THREE.AdditiveBlending : THREE.NormalBlending }); all.push(mat); const q = { mat, k, a: A, b: B }; keyOf.set(q, kind); return q;
    },
    free(m) { const key = keyOf.get(m)!; if ('hi' in m) { m.k.set(1, 0, 1, 1); let l = pool.get(key); if (!l) pool.set(key, (l = [])); l.push(m); } else { let l = fxPool.get(key as FxKind); if (!l) fxPool.set(key as FxKind, (l = [])); l.push(m); } },
    dispose() { for (const m of all) m.dispose(); dot.dispose(); flat.dispose(); strip.dispose(); warm.clear(); },
  };
  const hold: (Solid | FxMat)[] = [M.solid(), M.solid({ tall: true }), M.fx('flame', '#fff', '#fff'), M.fx('rays', '#fff', '#fff'), M.fx('portal', '#fff', '#fff'), M.fx('veil', '#fff', '#fff'), M.fx('firewall', '#fff', '#fff'), M.fx('bed', '#fff', '#fff')];
  for (const h of hold) { const solid = 'hi' in h; for (const mat of [h.mat, solid ? h.window : undefined]) if (mat) { const m = new THREE.Mesh(solid ? dot : 'STRIP' in (mat.defines ?? {}) ? strip : flat, mat); m.receiveShadow = true; m.castShadow = ctx.q.shadows && solid; /* auch die Schattenfassungen vorwärmen */ warm.add(m); } M.free(h); } return M;
}
