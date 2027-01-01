import * as THREE from 'three';
import type { Decal, FxCtx } from './types';
import { SPR } from './types';
import { bandGeometry } from './zonesGl';
import { Crowd, DANGERS, FX_LINE, FxPool, fxMaterial, glow, isGlut, lin, type FxUniforms } from './pool';

const SEGS = 12, /** Kennzahl im Feld `form`: Ring auf dem Wasser */ WAVE = -1;
/** Das Netz ist kein Quadrat, sondern umschließt den gezeichneten Teil: Kreis, Reif (Ring, Rune), wandernder Bogenausschnitt (Schallfächer), Keil. Nur die Bahn bleibt ein Rechteck. */
const VERT = /* glsl */`
attribute vec4 a0,a1,a2,a3; uniform float uFxT; uniform vec4 uDangA[${DANGERS}]; uniform float uDangR[${DANGERS}]; varying vec2 vP,vG; flat varying vec4 vC,vL; flat varying vec3 vM;
void main(){ float t=uFxT-a0.w,u=t/a1.z; if(t<0.||u>=1.){ gl_Position=vec4(2.,2.,2.,1.); return; }
 bool ring=a3.x>3.5&&a3.x<4.5,path=a3.x>15.5&&a3.x<16.5; float g=1.-pow(1.-min(1.,u*(ring?1.:2.6)),ring?2.6:3.),s=a1.x*mix(a1.w,1.,g); vec2 c; float id=floor(a3.x+.5),lo=0.,hi=1.,half_=3.14159265,m=1./s;
 if(ring) lo=.965-.62*m; else if(id==10.) lo=.32-.06*m; else if(id==17.){ float f=1.06*(1.-(1.-u)*(1.-u)); lo=max(.03-.12*m,f-.56-.14*m); hi=min(1.,f+.03+.2*m); half_=min(half_,max(a3.w,.05)*1.01); } else if(id==18.){ lo=.1; float o=1.-min(1.,u*4.); hi=min(1.,1.01-o*o); half_=min(half_,max(a3.w,.05)*1.01); }
 if(path){ float q=mod(floor(position.x*${(4 / SEGS).toFixed(6)}+.001),4.); c=position.y>.5?vec2(q==1.||q==2.?1.:-1.,q>1.?1.:-1.):vec2(0.); }
 else { float w=(position.x*${(2 / SEGS).toFixed(6)}-1.)*half_; c=vec2(sin(w),cos(w))*(position.y>.5?hi/cos(half_*${(1 / SEGS).toFixed(6)})+1e-3:max(lo,0.)); }
 float an=a1.y+(a3.x>9.5&&a3.x<10.5?t*.35:0.); vec2 e=path?c*vec2(a3.w,1.):c,q=vec2(e.x*cos(an)-e.y*sin(an),e.x*sin(an)+e.y*cos(an));
 // Liegt hier gerade eine Gegnerfläche, tritt der Abdruck zurück
 float calm=1.; for(int i=0;i<${DANGERS};i++){ vec2 A=uDangA[i].xy,B=uDangA[i].zw-A,w=a0.xz-A; float d=length(w-B*clamp(dot(w,B)/max(dot(B,B),1e-4),0.,1.)); if(d<uDangR[i]+a1.x*.92) calm=.35; }
 vP=c; vG=a0.xz+q*s; vC=vec4(a2.rgb,a2.a*calm); vL=vec4(u,a3.x,s,fract(a0.x*3.17+a0.z*7.31+a0.w)); vM=a3.yzw; gl_Position=fxProject(viewMatrix*vec4(a0.x+q.x*s,a0.y,a0.z+q.y*s,1.),.5); }`;
const FRAG = FX_LINE + /* glsl */`
uniform sampler2D uAtlas,uDetail,uEdgeMap; uniform vec2 uMapInv; varying vec2 vP,vG; flat varying vec4 vC,vL; flat varying vec3 vM;
float seg(vec2 p,vec2 a,vec2 b){ vec2 q=p-a,e=b-a; return length(q-e*clamp(dot(q,e)/dot(e,e),0.,1.)); }
/** Strahlenkranz: x = Deckung, Striche zwischen r0 und zufälliger Länge */
float rays(float A,float n,float r,float r0,float r1,float w,float sd){ float j=A*n,i=floor(j),L=mix(r0,r1,.25+.75*fh(i+sd*57.)); float t=clamp((r-r0)/(L-r0),0.,2.); float d=abs(fract(j)-.5)*2.; float aa=fwidth(j)*2.+.02; if(aa>1.2) aa=1.2; return smoothstep(-aa,aa,w*(1.-t)-d)*step(t,1.)*step(0.,(r-r0)*sign(r1-r0)); }
/** Zug mit Knicken: x in Knickabständen, sd Zufall; -.5..5 */
float pl(float x,float sd){ float i=floor(x); return mix(fh(i+sd*43.),fh(i+1.+sd*43.),x-i)-.5; }
const vec3 CHALK=vec3(.86,.78,.62);
/** Bruch im Boden: dunkler Grund, eine helle Bruchkante auf der Lichtseite, kurzes Glühen. d < 0 innen, e = Abstand zur Lichtkante, beides in Metern */
void broken(float d,float e,float hair,float plate,float lit,float u,float grain){ float glow=1.-smoothstep(.04,.16,u),px=fwidth(d)*.8+.004; float in_=1.-smoothstep(-px,px,d),rim=ln(e,.02)*lit*(1.-in_); vec3 c=vC.rgb*vM.y,edge=mix(CHALK,min(c,vec3(1.)),.35);
 float core=(1.-smoothstep(-px,px,d+.09))*glow; vec3 col=uInk; float a=in_*.96; col=mix(col,fxHot(c,.12)*.95,core); 
 if(plate>0.){ float k=plate*(1.-in_); col=mix(col,edge*.92,k*(1.-a)); a=max(a,k*.4); } else if(plate<0.){ float k=-plate*(1.-in_); if(k>a){ col=uInk; a=k; } }
 if(hair>a){ col=uInk; a=hair; } if(rim>.02){ col=mix(col,edge*(1.+glow*.5),rim); a=max(a,rim*.95); }
 float er=smoothstep(.62,1.,u)*1.12; a*=smoothstep(er-.14,er,grain*.9+.06)*smoothstep(0.,.02,u*4.); fxOut(col,a*vC.a,0.); }
/** Einschlag: der Belag zerspringt in Schollen, breite Risse laufen zum Rand hin aus */
void crater(float r,float A,float S,float sd,float u,float grain){ const float n=7.; float go=min(1.,u*14.+.25),t=A*n,z=r*S*1.7,d=9.,e=9.,hair=0.; float i=floor(t); 
 for(int q=-1;q<=2;q++){ float j=mod(i+float(q)+n,n),h=fh(j*3.1+sd*37.),b=i+float(q)+(h-.5)*.55+pl(z,j*.37+sd)*.42/max(.5,r*S); float L=(.62+.38*fh(j*7.3+sd*11.))*go; float m=(t-b)/n*6.2832*r*S,w=(.075+.07*h)*min(1.6,.5+S*.26)*pow(max(0.,1.-r/L),.8); float k=abs(m)-w; if(r<L){ if(k<d) d=k; if(m>0.) e=min(e,abs(m-w-.022)); } }
 float s_=i+(t-i<.5+(fh(mod(i,n)*3.1+sd*37.)-.5)*.3?0.:.5),s=mod(floor(s_*2.),n*2.),th=(fract(t*2.)-.5)/(n*2.)*6.2832,x=r*cos(th); float R1=.2+.13*fh(s*1.7+sd*5.),R2=.46+.17*fh(s*2.9+sd*7.); 
 float c1=abs(x-R1)*S-.035*(.4+.6*fh(s+sd)),c2=abs(x-R2)*S-.022; if(R1<go&&fh(s*2.3+sd*9.)>.3){ d=min(d,c1); if(x>R1) e=min(e,abs((x-R1)*S-.055)); } if(R2<go&&S>1.5&&fh(s*4.1+sd)>.45) d=min(d,c2);
 float ring=x<R1?0.:x<R2?1.:2.,tone=fh(s*5.3+ring*17.+sd*3.),fade=(1.-smoothstep(.3,.78,r))*step(r,go); float ls=abs(fract((vP.x*.8+vP.y*.55*(tone>.7?-1.:1.))*S*5.5)-.5)*2.,aa=fwidth(ls)+.02; float plate=tone>.55?fade:tone<.4?-fade*smoothstep(-aa,aa,.42-ls)*.8:0.;
 broken(d,e,0.,plate,smoothstep(.75,.4,r),u,grain); }
/** Bahnriss: zwei gezackte Bruchränder klaffen auseinander, an den Knicken springen kurze Haarrisse ab */
void rift(float S,float sd,float u,float grain){ float W=S*vM.z,y=(vP.y+1.)*S,x=vP.x*W,L=2.*S,go=min(1.,u*11.+.15)*L; if(y>go||abs(vP.x)>1.) discard; float tp=pow(max(0.,1.-y/L),.55)*smoothstep(0.,.5,y+.12),hw=min(.36,W*.42),off=pl(y/1.05,sd)*W*.55; float hl=(hw*(.3+.95*(pl(y/.42,sd+3.)+.5))+pl(y/.13,sd+11.)*.13)*tp,hr=(hw*(.3+.95*(pl(y/.5+.3,sd+7.)+.5))+pl(y/.16,sd+13.)*.13)*tp,m=x-off; float d=max(-m-hl,m-hr);
 float hair=0.,pt=-1.; for(int k=0;k<3;k++){ float c=floor(y/.85)-float(k)+1.; if(c<0.) continue; float h=fh(c*2.3+sd*23.),y0=(c+.2+.5*h)*.85,sg=mod(c+floor(sd*7.),2.)<.5?1.:-1.; if(y0>L*.92) continue; vec2 q=vec2((x-pl(y0/1.05,sd)*W*.55)*sg,y-y0); float len=W*(.5+.5*h),kn=len*.45,cy=q.x<kn?q.x*(.25+.5*h):kn*(.25+.5*h)+(q.x-kn)*(h>.5?1.1:-.35); if(q.x>0.&&q.x<len) hair=max(hair,ln(q.y-cy,.03*(1.-q.x/len)+.004)*.9); float u2=q.x-hw; if(u2>0.&&u2<len*.6&&q.y>cy&&q.y<cy+.55*(1.-u2/len)) pt=h; }
 float ls=abs(fract((x*.7-y*.7)*6.)-.5)*2.,aa=fwidth(ls)+.02; float edge=(1.-smoothstep(.1,.42,d)); float plate=pt>.5?.75:pt>=0.?-smoothstep(-aa,aa,.36-ls)*.7:-smoothstep(-aa,aa,.3*edge-ls)*.6*step(m,0.); broken(d,m>0.?abs(m-hr-.024):9.,hair,plate,step(.02,tp),u,grain); }
/** Liegt die Stelle im Wasser? Dieselbe Uferlinie, die der Boden zeichnet (ground.ts, wq), in Metern */
float inWater(vec2 p){ vec4 E=texture2D(uEdgeMap,p*uMapInv); float crisp=E.a>.999?0.:smoothstep(.02,.14,E.a); /* gemauertes Ufer: fast ohne Verwerfung */ return (E.g-.5)*8.+.08+((texture2D(uDetail,p*.087+.3).a-.5)*.9+(texture2D(uDetail,p*.31).r-.5)*.2)*(1.-.9*crisp); }
void main(){ float u=vL.x,sd=vL.w,S=vL.z,r=length(vP),A=atan(vP.y,vP.x)/6.2832+.5; int id=int(vL.y+.5); float px=fwidth(r)+1e-4; if(r>1.&&id!=16) discard; if(r>1.+2.*px&&id!=16) return;
 float a=0.,hot=0.,ink=0.,dim=1.; float grain=texture2D(uDetail,vP*S*.23+sd).a*.6+texture2D(uDetail,vP*S*.8+sd).r*.4;
 if(id==15){ crater(r,A,S,sd,u,grain); return; } if(id==16){ rift(S,sd,u,grain); return; }
 float out_=smoothstep(.55,1.,u);
 if(id==4){ /* Doppelring: zwei dünne Züge in Metern, dazwischen vereinzelte kurze Teilstriche; der Boden bleibt frei */ float m=1./S,w=.034*m*mix(1.,.55,u),n=clamp(floor(S*9.),10.,90.),j=A*n; float f=ln(r-.965,w),b=ln(r-.965+.17*m,w*.38); float k=step(.55,fh(floor(j)+sd*57.))*step(.1,vM.z)*step(r,.965-.17*m)*step(.965-(.24+.22*fh(floor(j)*1.7+sd))*m,r)*(1.-smoothstep(.10,.16,abs(fract(j)-.5))); a=max(f,max(b,k*(1.-u))); hot=f*.6; ink=ln(r-.965-w-.018*m,.016*m); a=max(a,ink*.8); if(vM.z<0.) a*=smoothstep(.02,.12,inWater(vG)); /* Welle: endet am Ufer */ }
 else if(id==10){ /* Runenkreis: zeichnet sich ein; Haarlinien in Metern */ float m=1./S,rev=step(A,min(1.,u*7.)+.001),n=clamp(floor(S*4.),7.,18.),i=floor(A*n),h=clamp(.2*m,.05,.1); vec2 q=vec2((fract(A*n)-.5)*6.2832*.8/n,r-.8)/h; float a1=fh(i+sd*9.),a2=fh(i*1.7+3.+sd),a3=fh(i*2.3+5.); float gl=min(seg(q,vec2(-.3,-.9),vec2(-.3,.9)),min(seg(q,vec2(-.3,a1*1.8-.9),vec2(.45,a2*1.8-.9)),seg(q,vec2(.45,a2*1.8-.9),vec2(-.3,a3*1.8-.9))));
  float B=max(ln(r-.965,.026*m),max(ln(r-.965+.1*m,.01*m),ln(r-.8+h*1.5,.012*m))); float ro=u*.8+sd*6.; vec2 z=vec2(vP.x*cos(ro)-vP.y*sin(ro),vP.x*sin(ro)+vP.y*cos(ro)); float T1=max(-z.y,abs(z.x)*.866+z.y*.5)-.33,T2=max(z.y,abs(z.x)*.866-z.y*.5)-.33; float T=max(ln(T1,.012*m),ln(T2,.012*m)); a=max(max(B,inside(.15-gl)),T)*rev; hot=max(ln(r-.965,.012*m),inside(.07-gl))*rev; }
 else if(id==8||id==3){ /* Einschlagstern */ float n=id==3?8.:clamp(floor(S*12.),20.,64.); float b=rays(A,n,r,.1,1.,id==3?.5:.7,sd); a=max(b,smoothstep(.2,.14,r)); hot=smoothstep(.55,.1,r); float b2=rays(A,n,r,.04,1.06,id==3?.72:1.,sd); ink=(1.-b)*step(.2,r); a=max(a,b2*.85); }
 else if(id==11||id==1||id==13){ /* Tuschefleck/Brandspur: Zackenrand, zum Rand hin Schraffur */ float R=.62+.34*fn1(A*9.+sd*20.)*(.4+.6*fn1(A*31.+sd*9.)); if(A>.94) R=mix(R,.62+.34*fn1(sd*20.)*(.4+.6*fn1(sd*9.)),(A-.94)/.06); float d=(R-r)/R; float w=clamp(d*1.5+grain*.7-.28,0.,.82); vec2 g=vP*S; float ls=abs(fract((g.x*.8+g.y*.55+.015*sin(g.y*7.))*7.)-.5)*2.; float aa=fwidth(ls)+.02; a=inside(d)*max(smoothstep(-aa,aa,w-ls),smoothstep(.72,.8,d+grain*.3)); hot=0.; }
 else if(id==17){ /* Schallfächer: gebrochene Bögen laufen im Öffnungswinkel nach vorn */ float th=abs(atan(vP.x,vP.y))/max(vM.z,.05); if(th>1.) discard; float w=(1.-pow(th,3.)),f=1.-pow(1.-u,2.); for(int k=0;k<4;k++){ float R=f*1.06-float(k)*.17; if(R<.06||R>.98) continue; float br=smoothstep(.22,.34,fn1(A*S*26.+float(k)*9.+sd*30.)); float l=ln(r-R-.012*sin(A*90.+float(k)),(k==0?.075:.045)/S*w)*br; a=max(a,l*(1.-float(k)*.2)); if(k==0) hot=max(hot,l*.7); ink=max(ink,k==0?ln(r-R-.1/S,.022/S)*br*step(.1,w):0.); } a=max(a,ink); }
 else if(id==18){ /* Schlagkeil: Tuschestriche spritzen in Schlagrichtung auseinander, vorn eine helle Spitze */ float th=atan(vP.x,vP.y)/max(vM.z,.05); if(abs(th)>1.) discard; float n=clamp(floor(S*5.*vM.z)+4.,5.,15.),j=(th*.5+.5)*n,i=floor(j),h=fh(i+sd*31.),o=1.-pow(1.-min(1.,u*4.),2.),r0=.12+.2*h+.55*u*u,r1=(.45+.55*h)*(1.-.45*th*th)*o; float t=(r-r0)/max(.02,r1-r0),w=.62*smoothstep(0.,.18,t)*(1.-t),e=abs(fract(j)-.5)*2.,aa2=fwidth(j)*2.+.03; a=t>0.&&t<1.?smoothstep(-aa2,aa2,w-e):0.; ink=1.-step(e,w*.45)*step(.5,h)*(1.-smoothstep(.12,.35,u)); hot=(1.-ink)*.6; }
 else { vec2 q=(vec2(mod(vL.y,4.),floor(vL.y*.25))+vP*.488+.5)*vec2(.25,1./6.); vec4 t=texture2D(uAtlas,q); a=t.a; hot=t.r; ink=t.g; }
 float er=out_*1.12; a*=id==14||id==0?1.-out_:smoothstep(er-.14,er,grain*.9+.06); a*=smoothstep(0.,.03,u*4.);
 vec3 c=vC.rgb*vM.y; float mx=max(c.r,max(c.g,c.b)); c=mix(c,fxHot(c,.62)*1.12,hot*step(.45,mx)*(1.-smoothstep(.3,.8,u))); c=mix(c*dim,uInk,ink*.92); fxOut(c,a*vC.a,vM.x*(1.-ink)); }`;

export function createDecals(ctx: FxCtx, u: FxUniforms, time: THREE.IUniform) {
  const low = ctx.q.tier === 'low';
  const base = bandGeometry(SEGS), pool = new FxPool(ctx.scene, base, fxMaterial(u, VERT, FRAG), low ? 60 : 140, 16, ['a0', 'a1', 'a2', 'a3'], 1.5), D = pool.data, crowd = new Crowd(1.2);
  return { pool, reset() { crowd.clear(); },
    decal(d: Decal) {
      const now = time.value as number; if ((d.sprite === SPR.ring || d.sprite === SPR.rune) && !crowd.take(d.sprite, d.x, d.z, now, d.life, d.sprite === SPR.ring ? 2 : 1)) return;
      const life = low && d.life > 0.8 ? 0.8 + (d.life - 0.8) * 0.4 : d.life, o = pool.next(now + life), c = lin(d.color); // kleiner Vorrat: lange Spuren kürzen, statt frische zu verdrängen
      D[o] = d.x; D[o + 1] = ctx.heightAt(d.x, d.z) + 0.05; D[o + 2] = d.z; D[o + 3] = now; D[o + 4] = d.r; D[o + 5] = d.rot ?? Math.random() * 6.28; D[o + 6] = life; D[o + 7] = d.from ?? (d.sprite === SPR.ring ? 0.12 : 0.85);
      D[o + 8] = c.r; D[o + 9] = c.g; D[o + 10] = c.b; D[o + 11] = d.alpha ?? 1; D[o + 12] = d.sprite; D[o + 13] = isGlut(c) ? 0 : d.add ?? 0; D[o + 14] = glow(c, d.hdr ?? 1); D[o + 15] = d.wave ? WAVE : d.form ?? 0.2;
    },
    dispose() { pool.dispose(); base.dispose(); } };
}
