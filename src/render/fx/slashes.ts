import * as THREE from 'three';
import type { FxCtx } from './types';
import { FX_LINE, FxPool, fxMaterial, glow, lin, stripGeometry, type FxUniforms } from './pool';

const VERT = /* glsl */`
attribute vec4 a0,a1,a2,a3; uniform float uFxT; varying vec4 vP; flat varying vec4 vC,vL;
void main(){ float t=uFxT-a0.w,u=t/a1.w; if(t<0.||u>=a2.w){ gl_Position=vec4(2.,2.,2.,1.); return; }
 float full=smoothstep(4.6,6.,a1.z),T=mix(.75,.9,full),h=min((1.+T)*(1.-pow(1.-min(u,1.),1.9)),1.+T*mix(1.,.45,step(1.1,a2.w))),s=position.x,v=position.y; float an=a3.x*(s-.5)*a1.z;
 float prof=mix(pow(max(0.,sin(3.1416*clamp(s*.92+.04,0.,1.))),.55),1.,full*.7)*clamp(1.-(h-s)/T*.65,.2,1.)*mix(.12,1.,pow(clamp((h-s)/.2,0.,1.),.7)); prof*=mix(1.,sqrt(smoothstep(0.,.17,min(s,1.-s))),full); /* auch die Rundumklinge läuft an ihrer Naht spitz aus, statt gerade abzubrechen */ float rr=a1.y*(1.+.05*min(u,1.4)); float r=rr*(1.-a3.z*prof*(1.-v));
 float ct=cos(a3.y),st=sin(a3.y); vec3 F=vec3(sin(a1.x),0.,cos(a1.x)),R=vec3(F.z,0.,-F.x); vec3 q=F*cos(an)*r+(R*ct+vec3(0.,-st,0.))*sin(an)*r; vec3 p=a0.xyz+q; p.y=max(p.y,.08);
 vP=vec4(s,v,h,T); vC=vec4(a2.rgb,full); vL=vec4(max(0.,u-1.)/max(a2.w-1.,.01),a3.w,a1.z*a1.y,a1.y*a3.z); gl_Position=fxProject(viewMatrix*vec4(p,1.),.55); }`;
const FRAG = FX_LINE + /* glsl */`
uniform sampler2D uDetail; varying vec4 vP; flat varying vec4 vC,vL;
void main(){ float d=vP.z-vP.x-(1.-vP.y)*.55/vL.z,k=1.-d/vP.w; if(d<0.||k<=0.) discard; float v=vP.y,sd=vL.y,L=vL.z,x=vP.x*L;
 // Klingenbogen in flachen Lagen: Tuschekante außen, heller Schnitt, Farbe, dunkler Innenrand; zum Schweif reißt er in Striche auf; nach dem Schwung (vL.x) bleiben erst Schraffur, dann nur Kanten stehen
 float n=clamp(floor(vL.w*8.),4.,13.),j=v*n,i=floor(j); float g=texture2D(uDetail,vec2(x*.05+fh(i+sd*31.),i*.137+sd)).b; float dens=k*1.7+v*.3-.42+(g-.5)*1.15-(1.-vC.a)*(1.-smoothstep(0.,.2,min(vP.x,1.-vP.x)))*2.,ls=abs(fract(j)-.5)*2.,aa=fwidth(j)*2.+.03; dens-=vL.x*(1.25-v*.35); float a=smoothstep(-aa,aa,dens-ls);
 float px=fwidth(v)*.8+.004,ew=mix(.05,.17,smoothstep(.05,.5,k)),edge=smoothstep(1.-ew-px,1.-ew+px,v)*step(.05+vL.x*.75,k+(g-.5)*.12)*max(vC.a,step(.03+.12*g,min(vP.x,1.-vP.x))),lo=mix(.9,.52,smoothstep(.1,.85,k)),cut=smoothstep(lo-px,lo+px,v+(g-.5)*.1*(1.-k))*step(.12,k),tip=smoothstep(.05,.02,d)*smoothstep(.15,.4,v);
 vec3 c=vC.rgb,mid=c*mix(.38,.62,smoothstep(.26-px,.26+px,v)); float line=smoothstep(.72,.8,ls)*(1.-cut)*step(.3,k)*.8; c=mix(mid,fxHot(c,.86)*.95,max(cut,tip)); a=max(a,edge); float ink=max(edge*(1.-tip*.6),line); c=mix(c,uInk,ink*.96); a*=smoothstep(0.,.05,k)*(1.-smoothstep(.7,1.,vL.x)); fxOut(c,a,.06*(1.-ink)); }`;

/** Nachklang als Anteil der Schwungdauer: so lange steht der Strich noch in der Luft */
const LINGER = 0.45;
/** Vorlauf: Der Bogen beginnt dort, wo die Klinge beim Treffer schon ist */
const LEAD = 0.028;
/** Neigung, bei der die Kamera (fester Blick, 55° steil) den Bogen noch als Fläche sieht: hochkant wäre er nur ein greller Balken über der Figur. */
export function openTilt(dir: number, tilt: number): number { const side = 0.4055 * (Math.cos(dir) - Math.sin(dir)); let t = tilt; for (let i = 0; i < 12 && Math.abs(0.819 * Math.cos(t) + side * Math.sin(t)) < 0.6; i++) t *= 0.86; return t; }
export interface SlashOpts { side?: number; tilt?: number; width?: number; hdr?: number; /** Nachklang als Anteil von life; 0 = verschwindet mit dem Schwung (dichte Serien) */ linger?: number }
export function createSlashes(ctx: FxCtx, u: FxUniforms, time: THREE.IUniform) {
  const base = stripGeometry(40, 2), pool = new FxPool(ctx.scene, base, fxMaterial(u, VERT, FRAG), 48, 16, ['a0', 'a1', 'a2', 'a3'], 24), D = pool.data;
  return { pool,
    slash(x: number, y: number, z: number, dir: number, r: number, arc: number, color: string, life: number, o?: SlashOpts) {
      const now = (time.value as number) - LEAD, last = 1 + (o?.linger ?? LINGER), i = pool.next(now + life * last), c = lin(color), h = glow(c, o?.hdr ?? 1.8);
      D[i] = x; D[i + 1] = y; D[i + 2] = z; D[i + 3] = now; D[i + 4] = dir; D[i + 5] = r; D[i + 6] = arc; D[i + 7] = life; D[i + 8] = c.r * h; D[i + 9] = c.g * h; D[i + 10] = c.b * h; D[i + 11] = last; D[i + 12] = o?.side ?? 1; D[i + 13] = openTilt(dir, o?.tilt ?? 0); D[i + 14] = o?.width ?? 0.42; D[i + 15] = Math.random();
    },
    dispose() { pool.dispose(); base.dispose(); } };
}
