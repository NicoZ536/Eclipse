import * as THREE from 'three';
import type { FxCtx } from './types';
import { FX_LINE, FxPool, fxMaterial, glow, lin, stripGeometry, type FxUniforms } from './pool';

const VERT = /* glsl */`
attribute vec4 a0,a1,a2,a3; uniform float uFxT; varying vec4 vP; flat varying vec4 vC,vL;
void main(){ float t=uFxT-a0.w,u=t/a1.w; if(t<0.||u>=1.){ gl_Position=vec4(2.,2.,2.,1.); return; }
 float full=smoothstep(4.6,6.,a1.z),T=mix(.75,.9,full),h=(1.+T)*(1.-pow(1.-u,1.9)),s=position.x,v=position.y; float an=a3.x*(s-.5)*a1.z;
 float prof=mix(pow(max(0.,sin(3.1416*clamp(s*.92+.04,0.,1.))),.55),1.,full*.7)*clamp(1.-(h-s)/T*.65,.2,1.); float rr=a1.y*(1.+.05*u); float r=rr*(1.-a3.z*prof*(1.-v));
 float ct=cos(a3.y),st=sin(a3.y); vec3 F=vec3(sin(a1.x),0.,cos(a1.x)),R=vec3(F.z,0.,-F.x); vec3 q=F*cos(an)*r+(R*ct+vec3(0.,-st,0.))*sin(an)*r; vec3 p=a0.xyz+q; p.y=max(p.y,.08);
 vP=vec4(s,v,h,T); vC=vec4(a2.rgb,1.); vL=vec4(u,a3.w,a1.z*a1.y,a1.y*a3.z); gl_Position=fxProject(viewMatrix*vec4(p,1.),.55); }`;
const FRAG = FX_LINE + /* glsl */`
uniform sampler2D uDetail; varying vec4 vP; flat varying vec4 vC,vL;
void main(){ float d=vP.z-vP.x-(1.-vP.y)*.55/vL.z,k=1.-d/vP.w; if(d<0.||k<=0.) discard; float v=vP.y,sd=vL.y,L=vL.z,x=vP.x*L;
 // Strichschar entlang des Schwungs, reißt zum Schweif hin auf
 float n=clamp(floor(vL.w*7.),5.,14.),j=v*n,i=floor(j); float g=texture2D(uDetail,vec2(x*.045+fh(i+sd*31.),i*.137+sd)).b,g2=texture2D(uDetail,vec2(x*.12+sd,v*.4)).r; float dens=k*1.25+v*.45-.5+(g-.5)*1.1; float ls=abs(fract(j)-.5)*2.; float aa=fwidth(j)*2.+.03; float a=smoothstep(-aa,aa,dens-ls);
 float ew=mix(.02,.13,k),edge=smoothstep(1.-ew-.02,1.-ew,v); a=max(a,edge*step(.1,k+g2*.25)); float front=smoothstep(.10,.0,d)*smoothstep(.05,.3,v); a=max(a,front*step(ls,.8));
 float ink=smoothstep(.965,.985,v)*step(.12,k); float gap=(1.-a)*smoothstep(.45,.9,v)*step(.35,k); a=max(a,gap*.55); ink=max(ink,gap);
 float hot=max(edge*smoothstep(.25,.7,k),front*v); vec3 c=vC.rgb; float mx=max(c.r,max(c.g,c.b)); c=mix(c*mix(.55,1.,k),fxHot(c,.75)*1.3,hot*step(.3,mx)); c=mix(c,uInk,ink*.9); a*=smoothstep(0.,.12,k)*(1.-smoothstep(.8,1.,vL.x)); fxOut(c,a,.3*(1.-ink)); }`;

export interface SlashOpts { side?: number; tilt?: number; width?: number; hdr?: number }
export function createSlashes(ctx: FxCtx, u: FxUniforms, time: THREE.IUniform) {
  const base = stripGeometry(40, 2), pool = new FxPool(ctx.scene, base, fxMaterial(u, VERT, FRAG), 48, 16, ['a0', 'a1', 'a2', 'a3'], 24), D = pool.data;
  return { pool,
    slash(x: number, y: number, z: number, dir: number, r: number, arc: number, color: string, life: number, o?: SlashOpts) {
      const now = time.value as number, i = pool.next(now + life), c = lin(color), h = glow(c, o?.hdr ?? 1.8);
      D[i] = x; D[i + 1] = y; D[i + 2] = z; D[i + 3] = now; D[i + 4] = dir; D[i + 5] = r; D[i + 6] = arc; D[i + 7] = life; D[i + 8] = c.r * h; D[i + 9] = c.g * h; D[i + 10] = c.b * h; D[i + 11] = 1; D[i + 12] = o?.side ?? 1; D[i + 13] = o?.tilt ?? 0; D[i + 14] = o?.width ?? 0.42; D[i + 15] = Math.random();
    },
    dispose() { pool.dispose(); base.dispose(); } };
}
