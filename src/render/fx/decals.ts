import * as THREE from 'three';
import type { Decal, FxCtx } from './types';
import { SPR } from './types';
import { FX_LINE, FxPool, fxMaterial, lin, type FxUniforms } from './pool';

const VERT = /* glsl */`
attribute vec4 a0,a1,a2,a3; uniform float uFxT; varying vec2 vP; flat varying vec4 vC,vL; flat varying vec2 vM;
void main(){ float t=uFxT-a0.w,u=t/a1.z; if(t<0.||u>=1.){ gl_Position=vec4(2.,2.,2.,1.); return; }
 bool ring=a3.x>3.5&&a3.x<4.5; float g=1.-pow(1.-min(1.,u*(ring?1.:2.6)),ring?2.6:3.),s=a1.x*mix(a1.w,1.,g); vec2 c=position.xy; float an=a1.y+(a3.x>9.5&&a3.x<10.5?t*.35:0.); vec2 q=vec2(c.x*cos(an)-c.y*sin(an),c.x*sin(an)+c.y*cos(an));
 vP=c; vC=a2; vL=vec4(u,a3.x,s,fract(a0.x*3.17+a0.z*7.31+a0.w)); vM=a3.yz; gl_Position=fxProject(viewMatrix*vec4(a0.x+q.x*s,a0.y,a0.z+q.y*s,1.),.5); }`;
const FRAG = FX_LINE + /* glsl */`
uniform sampler2D uAtlas,uDetail; varying vec2 vP; flat varying vec4 vC,vL; flat varying vec2 vM;
float seg(vec2 p,vec2 a,vec2 b){ vec2 q=p-a,e=b-a; return length(q-e*clamp(dot(q,e)/dot(e,e),0.,1.)); }
/** Strahlenkranz: x = Deckung, Striche zwischen r0 und zufälliger Länge */
float rays(float A,float n,float r,float r0,float r1,float w,float sd){ float j=A*n,i=floor(j),L=mix(r0,r1,.25+.75*fh(i+sd*57.)); float t=clamp((r-r0)/(L-r0),0.,2.); float d=abs(fract(j)-.5)*2.; float aa=fwidth(j)*2.+.02; if(aa>1.2) aa=1.2; return smoothstep(-aa,aa,w*(1.-t)-d)*step(t,1.)*step(0.,(r-r0)*sign(r1-r0)); }
void main(){ float u=vL.x,sd=vL.w,S=vL.z,r=length(vP),A=atan(vP.y,vP.x)/6.2832+.5; int id=int(vL.y+.5); if(r>1.) discard;
 float a=0.,hot=0.,ink=0.,dim=1.; float px=fwidth(r)+1e-4; float grain=texture2D(uDetail,vP*S*.23+sd).a*.6+texture2D(uDetail,vP*S*.8+sd).r*.4;
 float out_=smoothstep(.55,1.,u);
 if(id==4){ /* Druckring: harte Front, nach innen auslaufende Striche */ float n=clamp(floor(S*26.),26.,190.); float w=min(.045,.055/S)*mix(1.,.3,u); float f=ln(r-.94,w); float b=rays(A,n,r,.92,.92-min(mix(.42,.2,u),mix(1.05,.6,u)/S),.85*(1.-u*.6),sd); float s=ln(r-(.86-.05*u),.006); a=max(f,max(b,s)); hot=f*.6; ink=ln(r-.94-w-.012,.012); a=max(a,ink); }
 else if(id==10){ /* Runenkreis: zeichnet sich ein */ float rev=step(A,min(1.,u*7.)+.001); float n=clamp(floor(S*5.),8.,26.),i=floor(A*n); vec2 e=vec2((fract(A*n)-.5)*6.2832*.76/n,r-.76); float h=.085; vec2 q=e/h; float a1=fh(i+sd*9.),a2=fh(i*1.7+3.+sd),a3=fh(i*2.3+5.); float gl=min(seg(q,vec2(-.3,-.9),vec2(-.3,.9)),min(seg(q,vec2(-.3,a1*1.8-.9),vec2(.45,a2*1.8-.9)),seg(q,vec2(.45,a2*1.8-.9),vec2(-.3,a3*1.8-.9))));
  float B=max(ln(r-.955,.012),max(ln(r-.905,.005),ln(r-.62,.008))); float ro=u*.8+sd*6.; vec2 z=vec2(vP.x*cos(ro)-vP.y*sin(ro),vP.x*sin(ro)+vP.y*cos(ro)); float T1=max(-z.y,abs(z.x)*.866+z.y*.5)-.3,T2=max(z.y,abs(z.x)*.866-z.y*.5)-.3; float T=max(ln(T1,.008),ln(T2,.008)); T=max(T,ln(r-.3,.006)); a=max(max(B,inside(.22-gl)),T)*rev; hot=max(ln(r-.955,.006),inside(.1-gl))*rev; float tick=step(.62,r)*step(r,.655)*step(.7,abs(fract(A*n*3.)-.5)*2.); a=max(a,tick*rev); }
 else if(id==15){ /* Bodenrisse: gezackte Äste mit glühendem Grund */ float reach=min(1.,u*9.+.15),d=9.,cool=smoothstep(.06,.4,u); for(int k=0;k<2;k++){ float n=k==0?7.:13.,ra=k==0?0.:.22; float c=floor(A*n); for(int m=-1;m<=1;m++){ float i=mod(c+float(m)+n,n),h=fh(i*3.1+sd*41.+float(k)*17.),L=(k==0?.62:.45)+.36*fh(i*5.7+sd*13.); if(r>L*reach||r<ra*h) continue; float seg_=r*S*2.1,zi=floor(seg_),zf=fract(seg_); float z0=fh(zi+i*11.+sd*31.)-.5,z1=fh(zi+1.+i*11.+sd*31.)-.5; float off=mix(z0,z1,zf)*(.07+.075*S)/(6.2832*max(r*S,.25)); float x=abs(A-(c+float(m)+.5+(h-.5)*.7)/n-off)*6.2832*r; float w=(k==0?.1:.055)/max(S,.8)*pow(max(0.,1.-r/L),.85)*(1.-.62*cool)+.003; d=min(d,x-w); } }
  float aa=px; a=1.-smoothstep(-aa,aa,d-.012); ink=smoothstep(-.02-aa,-.008+aa,d); ink=max(ink,cool*.9); hot=(1.-ink)*(1.-cool); dim=1.-cool; a=max(a,(1.-smoothstep(0.,.05,d))*.25*(1.-cool)); }
 else if(id==8||id==3){ /* Einschlagstern */ float n=id==3?8.:clamp(floor(S*12.),20.,64.); float b=rays(A,n,r,.1,1.,id==3?.5:.7,sd); a=max(b,smoothstep(.2,.14,r)); hot=smoothstep(.55,.1,r); float b2=rays(A,n,r,.04,1.06,id==3?.72:1.,sd); ink=(1.-b)*step(.2,r); a=max(a,b2*.85); }
 else if(id==11||id==1||id==13){ /* Tuschefleck/Brandspur: Zackenrand, zum Rand hin Schraffur */ float R=.62+.34*fn1(A*9.+sd*20.)*(.4+.6*fn1(A*31.+sd*9.)); if(A>.94) R=mix(R,.62+.34*fn1(sd*20.)*(.4+.6*fn1(sd*9.)),(A-.94)/.06); float d=(R-r)/R; float w=clamp(d*1.5+grain*.7-.28,0.,.82); vec2 g=vP*S; float ls=abs(fract((g.x*.8+g.y*.55+.015*sin(g.y*7.))*7.)-.5)*2.; float aa=fwidth(ls)+.02; a=inside(d)*max(smoothstep(-aa,aa,w-ls),smoothstep(.72,.8,d+grain*.3)); hot=0.; }
 else { vec2 q=(vec2(mod(vL.y,4.),floor(vL.y*.25))+vP*.488+.5)*.25; vec4 t=texture2D(uAtlas,q); a=t.a; hot=t.r; ink=t.g; }
 float er=out_*1.12; a*=id==14||id==0?1.-out_:smoothstep(er-.14,er,grain*.9+.06); a*=smoothstep(0.,.03,u*4.);
 vec3 c=vC.rgb*vM.y; float mx=max(c.r,max(c.g,c.b)); c=mix(c,mix(c,vec3(mx),.62)*1.15,hot*step(.45,mx)*(1.-smoothstep(.3,.8,u))); c=mix(c*dim,uInk,ink*.92); fxOut(c,a*vC.a,vM.x*(1.-ink)); }`;

export function createDecals(ctx: FxCtx, u: FxUniforms, time: THREE.IUniform) {
  const base = new THREE.PlaneGeometry(2, 2), pool = new FxPool(ctx.scene, base, fxMaterial(u, VERT, FRAG), ctx.q.tier === 'low' ? 60 : 140, 16, ['a0', 'a1', 'a2', 'a3'], 12), D = pool.data;
  return { pool,
    decal(d: Decal) {
      const now = time.value as number, o = pool.next(now + d.life), c = lin(d.color);
      D[o] = d.x; D[o + 1] = ctx.heightAt(d.x, d.z) + 0.05; D[o + 2] = d.z; D[o + 3] = now; D[o + 4] = d.r; D[o + 5] = d.rot ?? Math.random() * 6.28; D[o + 6] = d.life; D[o + 7] = d.from ?? (d.sprite === SPR.ring ? 0.12 : 0.85);
      D[o + 8] = c.r; D[o + 9] = c.g; D[o + 10] = c.b; D[o + 11] = d.alpha ?? 1; D[o + 12] = d.sprite; D[o + 13] = d.add ?? 0; D[o + 14] = d.hdr ?? 1; D[o + 15] = 0;
    },
    dispose() { pool.dispose(); base.dispose(); } };
}
