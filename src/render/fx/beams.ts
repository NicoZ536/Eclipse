import * as THREE from 'three';
import type { FxCtx } from './types';
import { FX_LINE, FxPool, fxMaterial, glow, lin, stripGeometry, type FxUniforms } from './pool';

/** Strahlarten: 0 Blitz/Faden, 1 Lanze (schießt vor und zieht nach), 2 Lichtsäule, 3 gehaltener Faden (nur dieses Bild) */
export const BEAM = { arc: 0, lance: 1, pillar: 2, link: 3 } as const;
const VERT = /* glsl */`
attribute vec4 a0,a1,a2,a3; uniform float uFxT; varying vec2 vP; varying float vF; flat varying vec4 vC,vL;
float zig(float s,float n,float sd){ float x=s*n,i=floor(x),f=x-i; return mix(fxHash(i+sd),fxHash(i+1.+sd),f)-.5; }
vec3 A,B; float gT;
vec3 at(float s){ vec3 d=a1.xyz-a0.xyz; float L=length(d),env=pow(max(0.,sin(3.1416*clamp(s,0.,1.))),.6),j=a3.x; vec3 p=a0.xyz+d*s;
 if(j>0.){ float st=floor(gT*17.)*7.7+a3.y*91.,n=clamp(floor(L*1.1),4.,11.); p+=(A*(zig(s,n,st)+zig(s,24.,st+3.)*.45)+B*(zig(s,n,st+50.)+zig(s,24.,st+53.)*.45))*env*j; }
 else if(a3.z<.5||a3.z>2.5){ float ph=s*L*1.7-gT*5.+a3.y*40.; p+=(A*sin(ph)+B*cos(ph))*env*min(.16,a2.w*.9); } return p; }
void main(){ float held=step(2.5,a3.z),t=uFxT-a0.w,u=held>.5?.2:t/a1.w; gT=uFxT; if(t<0.||u>=1.||a0.w<-1e5){ gl_Position=vec4(2.,2.,2.,1.); return; }
 vec3 d=a1.xyz-a0.xyz,n=d/max(length(d),1e-3); A=normalize(cross(n,abs(n.y)>.9?vec3(1.,0.,0.):vec3(0.,1.,0.))); B=cross(n,A);
 float s=position.x; vec3 p=at(s),q=at(s+.02)-at(s-.02); vec3 V=normalize(cameraPosition-p),W=normalize(cross(q,V)); float w=a2.w;
 if(a3.z>.5&&a3.z<1.5) w*=1.75*pow(s+.02,.45)*pow(max(0.,1.-s),.8); else if(a3.z>1.5&&a3.z<2.5) w*=1.; else w*=mix(1.,.45,s*step(.01,a3.x)*step(a3.w,.5))*(1.-smoothstep(.45,1.,u)*.7);
 p+=W*(position.y*2.-1.)*w; vP=vec2(s,position.y*2.-1.); vC=vec4(a2.rgb,a2.w); vL=vec4(u,a3.z,a3.y,length(d)); vec4 mv=viewMatrix*vec4(p,1.); vF=held>.5||a3.z<.5?1.:fxClear(mv.xy,.24,t); gl_Position=fxProject(mv,.6); }`;
const FRAG = FX_LINE + /* glsl */`
varying vec2 vP; varying float vF; flat varying vec4 vC,vL;
void main(){ float s=vP.x,x=abs(vP.y),u=vL.x,sd=vL.z*77.,L=vL.w,a,hot,ink=0.; vec3 c=vC.rgb; int m=int(vL.y+.5);
 if(m==1){ /* Lanze: Strichbündel mit scharfer Spitze */ float h=min(1.05,u*3.4),tl=max(0.,(u-.25)*1.45); a=step(tl,s)*smoothstep(h+.02,h-.02,s); float j=(vP.y*.5+.5)*clamp(floor(vC.a*26.),3.,13.),i=floor(j); float len=fh(i+sd); float st=smoothstep(.0,.25,(.35+.65*smoothstep(tl+len*.5,1.,s))-abs(fract(j)-.5)*2.*1.02); a*=max(st*(.5+.5*step(.4,fh(i+sd+9.))),step(x,.16)); hot=smoothstep(.24,.08,x)+step(.93,s)*step(s,h); ink=step(.84,x); a=max(a,ink*step(tl+.1,s)*step(s,h)*.8); }
 else if(m==2){ /* Lichtsäule: aufsteigende Senkrechtstriche */ float n=clamp(floor(vC.a*22.),7.,60.),j=(vP.y*.5+.5)*n,i=floor(j),h=fh(i+sd); float top=(.45+.55*h)*(1.-.45*x)*min(1.,u*6.+.2); float d=abs(fract(j)-.5)*2.; float k=1.-s/top; float fl=.55+.45*sin(s*L*3.-uFxT*(9.+8.*h)+h*40.); a=step(0.,k)*step(h*.07+x*x*.05,s)*smoothstep(0.,.22,pow(max(k,0.),.6)*(1.-u*.95)*(.8+.2*fl)*(.55+.45*fh(i*3.+sd))-d*.8)*(1.-smoothstep(.6,1.,x)); hot=smoothstep(.45,.0,x)*k; }
 else { /* Blitz/Faden: weißer Kern, Farbmantel, Tuscherand */ float w=1.-smoothstep(.5,1.,u)*.6; hot=1.-smoothstep(.22,.34,x/w); float body=1.-smoothstep(.56,.62,x/w); a=1.-smoothstep(.86,.92,x/w); ink=(1.-body); if(m==0) a*=step(smoothstep(.55,1.,u),fn1(s*L*2.5+sd)+.02); if(m==3){ float fl=fract(s*L*.7-uFxT*1.6); hot=max(hot*.6,smoothstep(.75,.95,fl)*step(x,.55)); } }
 float mx=max(c.r,max(c.g,c.b)); c=mix(c,fxHot(c,.8)*1.3,hot*step(.3,mx)); c=mix(c,uInk,ink*.9); fxOut(c,a*vF,.25*(1.-ink)*step(.12,mx)+(m==2?.35:0.)); }`;

export function createBeams(ctx: FxCtx, u: FxUniforms, time: THREE.IUniform) {
  const base = stripGeometry(28, 1), pool = new FxPool(ctx.scene, base, fxMaterial(u, VERT, FRAG), 120, 16, ['a0', 'a1', 'a2', 'a3'], 26, 16), D = pool.data;
  const put = (o: number, t0: number, x1: number, y1: number, z1: number, x2: number, y2: number, z2: number, color: string, hdr: number, width: number, life: number, jag: number, seed: number, mode: number, side: number) => {
    const c = lin(color); hdr = glow(c, hdr); D[o] = x1; D[o + 1] = y1; D[o + 2] = z1; D[o + 3] = t0; D[o + 4] = x2; D[o + 5] = y2; D[o + 6] = z2; D[o + 7] = life; D[o + 8] = c.r * hdr; D[o + 9] = c.g * hdr; D[o + 10] = c.b * hdr; D[o + 11] = width; D[o + 12] = jag; D[o + 13] = seed; D[o + 14] = mode; D[o + 15] = side;
  };
  const add = (x1: number, y1: number, z1: number, x2: number, y2: number, z2: number, color: string, width: number, life: number, jag = 0, mode: number = BEAM.arc, hdr = 2) => { const now = time.value as number; put(pool.next(now + life), now, x1, y1, z1, x2, y2, z2, color, hdr, width, life, jag, Math.random(), mode, 0); };
  return { pool, add,
    /** Blitz/Strahl; gezackte Strahlen bekommen Seitenäste */
    beam(x1: number, y1: number, z1: number, x2: number, y2: number, z2: number, color: string, width: number, life: number, jag = 0) {
      add(x1, y1, z1, x2, y2, z2, color, width, life, jag); if (jag <= 0.05) return;
      const L = Math.hypot(x2 - x1, y2 - y1, z2 - z1), n = L > 1.2 ? 2 : 1;
      for (let i = 0; i < n; i++) { const t = 0.25 + Math.random() * 0.5, l = L * (0.18 + Math.random() * 0.16), a = Math.random() * 6.28, bx = x1 + (x2 - x1) * t, by = y1 + (y2 - y1) * t, bz = z1 + (z2 - z1) * t; add(bx, by, bz, bx + Math.sin(a) * l, Math.max(0.1, by + (Math.random() - 0.6) * l), bz + Math.cos(a) * l, color, width * 0.5, life * 0.7, jag * 0.6); }
    },
    link(x1: number, y1: number, z1: number, x2: number, y2: number, z2: number, color: string, width: number, seed = 0.3) { const o = pool.hold(); if (o >= 0) put(o, (time.value as number) - 1, x1, y1, z1, x2, y2, z2, color, 1.7, width, 1, 0, seed, BEAM.link, 0); },
    dispose() { pool.dispose(); base.dispose(); } };
}
