/** Aufrechte Zeichnungen (Flammenzungen, Blitze, Rauchkringel, Lichtstriche) und die Schutzkuppel. */
import * as THREE from 'three';
import { PULL_GLSL } from './zonesGl';

export const UPRIGHT = { flame: 0, bolt: 1, curl: 2, rays: 3, wisp: 4 } as const;
/** Große Körper der Bosskämpfe, siehe forms.ts. Säule und Nebelbank: zur Kamera gedreht. Welle, Sichel, Staubwand: Breite quer zur Richtung iEx.z. Strahl: Fläche entlang iEx.z, iSz.y = Länge, iEx.y = Gefälle. */
export const FORM = { column: 5, wave: 6, sickle: 7, ray: 8, crest: 9, swath: 10 } as const;
/** iPos: Fußpunkt + Art · iSz: Breite, Höhe, Zufall, Deckung · iEx: Farbe, Phase, Neigung, Helligkeit */
export const UPRIGHT_VERT = PULL_GLSL + /* glsl */`
attribute vec4 iPos,iSz,iEx; varying vec2 vU; flat varying vec4 vSz,vEx; flat varying float vK;
void main(){ vU=vec2(position.x*2.-1.,position.y); vSz=iSz; vEx=iEx; vK=iPos.w; vec3 r=vec3(viewMatrix[0].x,viewMatrix[1].x,viewMatrix[2].x); vec3 up=normalize(vec3(viewMatrix[0].y,viewMatrix[1].y,viewMatrix[2].y)*.55+vec3(0.,1.,0.));
 if(iPos.w==1.) up=vec3(0.,1.,0.); vec3 w=iPos.xyz+r*(vU.x*iSz.x*.5+vU.y*vU.y*iEx.z*iSz.y)+up*(vU.y*iSz.y); int k=int(iPos.w+.5); if(k>=5){ float s=sin(iEx.z),c=cos(iEx.z); vec2 cam=normalize(cameraPosition.xz-iPos.xz+1e-4); float away=-(s*cam.x+c*cam.y); // Wände lehnen sich von der Kamera weg, sonst stünden sie auf der Kante
  vec3 q=vec3(c,0.,-s),f=vec3(s,0.,c); if(k==5){ q=r; f=vec3(0.,1.,0.); } else if(k==6) f=normalize(vec3(0.,1.,0.)+f*away*.85); else if(k==7) f=normalize(vec3(0.,.8,0.)+f*away*.9); else if(k==9){ q=normalize(q+r*(dot(q,r)<0.?-1.4:1.4)); f=normalize(vec3(0.,1.,0.)+f*away*.4); } else if(k==10){ float tl=(fract(iSz.z*7.3)-.5)*.42,ct=cos(tl),st=sin(tl); q=r*ct+up*st; f=up; }
  w=iPos.xyz+q*(vU.x*iSz.x*.5)+f*(vU.y*iSz.y); if(k==8) w.y-=iEx.y*vU.y; }
 gl_Position=fxPull(w,.25); }`;
export const UPRIGHT_FRAG = /* glsl */`
varying vec2 vU; flat varying vec4 vSz,vEx; flat varying float vK;
float T; vec3 cK,cM,cD;
// Zunge: Breite über Höhe, Spitze läuft aus; liefert <1 innen
float tongue(vec2 u,float x0,float h,float w,float sd){ float y=u.y/h; if(y>1.||y<0.) return 9.; float sw=(sin(T*3.1+y*3.6+sd)*.62+sin(T*5.3+y*7.5+sd*2.)*.22)*y*w; float pw=w*mix(.58,1.,smoothstep(0.,.3,y))*pow(1.-y,.72)*(1.-.42*smoothstep(.35,.85,y)); return abs(u.x-x0*(1.+y*.25)-sw)/max(pw,.002); }
void flame(){ vec2 u=vU; float sd=vSz.z*31.; float h=.93+.07*sin(T*6.+sd),m=vSz.z>.5?1.:-1.; float a=tongue(u,.06*m,h,.44,sd),b=tongue(u,-.5*m,h*(.6+.13*sin(T*4.7+sd)),.27,sd+2.),c=tongue(u,.52*m,h*(.4+.12*sin(T*5.9+sd)),.24,sd+4.); float s=min(a,min(b,c)); float aa=fwidth(s)*.9+.02; float in_=1.-smoothstep(1.-aa,1.+aa,s); float y=u.y;
 // losgelöster Funken über der Spitze
 float lf=fract(T*.8+sd); vec2 q=vec2(u.x-.25*sin(sd+lf*4.),(y-.62-.38*lf)*1.9); float sp=inside(length(q*vec2(1.6,1.))-.09*(1.-lf)); in_=max(in_,sp); if(in_<=0.) return;
 lay(cD*.45,in_); lay(cM*1.12,max(sp,1.-smoothstep(.8-aa,.8+aa,s+y*.1))); lay(mix(cM*vec3(1.,1.25,.8),cK,.35)*1.35,1.-smoothstep(.56-aa,.56+aa,s+y*.45)); lay(cK*vec3(1.,.95,.8)*1.75,1.-smoothstep(.26-aa,.26+aa,s+y*.75));
 lay(cD*.7,iso(s*2.1+y*.9,.055)*step(.46,s)*step(s,1.)*step(.1,y)*.8); L*=smoothstep(0.,.06,y)*.85+.15; }
void wisp(){ vec2 u=vU; float sd=vSz.z*31.; float y=u.y; float sw=sin(T*2.2+y*5.+sd)*.35*y; float r=length(vec2(u.x-sw,(y-.24)*2.1))-.42; float tail=abs(u.x-sw)-.4*pow(max(0.,1.-y),1.3)*smoothstep(.0,.25,y); float d=y>.24?tail:r; float aa=fwidth(d); float in_=1.-smoothstep(-aa,aa,d); lay(cD*.9,in_*.9); lay(cM*1.3,(1.-smoothstep(-aa,aa,d+.1))); lay(cK*1.6,1.-smoothstep(-aa,aa,length(vec2(u.x-sw,(y-.24)*2.1))-.17)); }
void bolt(){ float tk=floor(T*18.+vSz.z*50.); float y=vU.y; for(int k=0;k<3;k++){ float s=tk*1.7+float(k)*19.+vSz.z*70.; float n=9.; float i=floor(y*n),f=fract(y*n); float amp=(k==0?.42:.8); float x=mix(h1(i+s)-.5,h1(i+1.+s)-.5,f)*amp*smoothstep(0.,.12,y); float on=k==0?1.:step(.25+.2*float(k),y)*step(y,.55+.25*float(k)); float d=abs(vU.x-x)*vSz.x*.5; float w=k==0?.085:.03; metric(vec2(vU.x*vSz.x*.5,y*vSz.y)); lay(cM*1.2,ln(d,w*1.9)*on*.75); lay(vec3(2.4,2.5,3.),ln(d,w*.7)*on); } L*=1.-smoothstep(.85,1.,y); }
// Rauchballen: vereinigte Kreise mit gemeinsamem Umriss, Schattenseite schraffiert, ein eingerollter Haken
void curl(){ vec2 u=vec2(vU.x,vU.y*2.-1.); metric(u); float ph=vEx.y,sd=vSz.z*20.; vec3 pc=mix(cM,uPaper,.4); float d=9.,sh=9.; vec2 lt=normalize(vec2(-.5,.8));
 for(int k=0;k<6;k++){ float a=sd+float(k)*1.257; vec2 o=k==0?vec2(0.):vec2(sin(a)*.5,cos(a)*.38); float r=(k==0?.44:.24+.1*h1(float(k)+sd))*(.94+.06*sin(T*1.3+a)); d=min(d,length(u-o)-r); sh=min(sh,length(u-o-lt*.17)-r*.93); }
 float in_=inside(d); lay(pc*.95,in_*.8); lay(cD,inside(-sh)*in_*engLines(u.x*vSz.x*.35-u.y*vSz.y*.35,.5)*.8); lay(cD*.8,ln(sh,.012)*in_*.8); lay(uInk,ln(d+.02,.026)*.9);
 float r=length(u-vec2(.05,-.02)),an=pol(u-vec2(.05,-.02)); float sp=r/.3*1.1-an; lay(cD*.7,iso(sp,min(fwidth(sp),length(fwidth(u))/.3),.05)*step(.09,r)*step(r,.32)*.85); L*=1.-smoothstep(.55,1.,ph); }
void rays(){ float n=11.; float x=vU.x*n*.5+vSz.z*9.; float id=floor(x); float h=h1(id+vSz.z*40.); float yy=vU.y; float top=.35+.65*h; float rise=fract(T*(.5+.5*h)+h*7.); float w=.2*(1.-yy/top); float s=abs(fract(x)-.5); float aa=fwidth(x); float l=(1.-smoothstep(w-aa,w+aa,s))*step(yy,top)*step(.02,w); lay(cM*1.25,l*.8*(1.-yy)); float dash=step(abs(yy-rise*top),.1); lay(cK*1.8,(1.-smoothstep(w*.5-aa,w*.5+aa,s))*dash*step(yy,top)*(1.-rise)); L*=1.-vU.x*vU.x; }
float cut(vec2 p,float ph,float from){ return 1.-smoothstep(from,1.,ph+.5*(nz(p*.21+vSz.z*3.)-.5)); }
// Wassersäule: schmaler Schaft, aufgefächerte Krone, Strähnen steigen, Tropfen fliegen
void column(){ vec2 p=vec2(vU.x*vSz.x*.5,vU.y*vSz.y); metric(p); float y=vU.y,sd=vSz.z*31.,W=vSz.x*.5,ph=vEx.y; float hw=W*(.36+.34*exp(-y*11.)+.5*smoothstep(.55,.92,y))*(1.+.09*sin(y*11.-T*15.+sd)+.06*sin(y*23.-T*22.));
 float tp=vSz.y*(.84+.05*sin(vU.x*9.+T*8.+sd)+.05*sin(vU.x*17.-T*11.))-p.x*p.x*.22/W; float d=max(abs(p.x)-hw,p.y-tp); float in_=inside(d);
 for(int k=0;k<6;k++){ float f=fract(T*1.3+float(k)*.173+vSz.z); vec2 o=vec2((h1(float(k)+sd)-.5)*2.*W*(.45+.6*f),vSz.y*(.8+.34*f-.42*f*f)); float r=.17*(1.-f*.6); float e=length((p-o)*vec2(1.2,.85))-r; d=min(d,e); } in_=inside(d);
 lay(cD,in_); lay(cM,inside(d+.1)*.96); float x=p.x/max(hw,.05); float id=floor(x*3.2+20.); float st=iso(x*3.2+20.+.25*sin(y*7.-T*8.),.2)*step(.3,fract(y*1.6-T*2.6+h1(id+sd))); lay(cK*1.05,st*inside(d+.14)); lay(cD,iso(x*3.2+20.45,.05)*inside(d+.1)*step(y,.8)*.8);
 lay(vec3(1.25,1.32,1.4),inside(d+.05)*smoothstep(.0,.05,y-.7+.05*sin(vU.x*15.+T*6.))*(.45+.55*iso(p.x*2.6+p.y*1.4-T*3.,.24))); lay(uInk,ln(d+.02,.045)); L*=cut(p,ph,.5); }
// Wellenwand: unten durchsichtig, geschwungene Strichlagen, überhängender Schaumkamm; iEx.y: Kante links 1, rechts 2
void wave(){ float W=vSz.x*.5,lat=vSz.z+vU.x*W; vec2 p=vec2(vU.x*W,vU.y*vSz.y); metric(p); T=uFxT; float y=vU.y; float tp=vSz.y*(.86+.07*sin(lat*1.35+T*1.7)+.045*sin(lat*3.7-T*3.1)); float d=p.y-tp; int fl=int(vEx.y+.5); float eL=vU.x*W+W,eR=W-vU.x*W; if(fl==1||fl==3) d=max(d,.16+.1*sin(p.y*6.-T*5.)-eL); if(fl>=2) d=max(d,.16+.1*sin(p.y*6.-T*5.+1.)-eR);
 float in_=inside(d); lay(cD*1.15,in_*mix(.42,.95,smoothstep(.05,.7,y))); lay(cM*.95,in_*smoothstep(.3,.75,y)*.75); float c=p.y*2.6-.55*sin(lat*1.35+T*1.7)+.3*sin(lat*.7)-T*1.1; lay(cM*1.25,iso(c,.13)*in_*.9); lay(cK,iso(c+.3,.035+.05*y)*step(.3,fract(lat*.33+floor(c+.3)*.37))*in_); lay(uInk,iso(c+.62,.045)*step(.25,fract(lat*.41+floor(c+.62)*.61))*in_*.75);
 float lip=.3+.11*sin(lat*5.2+T*4.)+.07*sin(lat*9.7-T*5.); lay(vec3(1.2,1.28,1.36),in_*inside(-(d+lip))); lay(uInk,ln(d+lip,.026)*in_*step(.2,y)); lay(cM*.8,in_*inside(-(d+lip*.45))*iso(lat*3.1+d*2.,.12)*.8); lay(uInk,ln(d+.03,.05)); lay(vec3(1.15,1.25,1.3),inside(p.y-.1-.05*sin(lat*8.-T*7.))*in_*.9); }
// Sichel: Mond mit den Hörnern nach hinten, dunkler Leib, glühende Schneide
void sickle(){ vec2 q=vec2(vU.x,vU.y*2.-1.); float W=vSz.x*.5; metric(q*W); float a=length(q-vec2(0.,-.12))-.93,b=.99-length(q-vec2(0.,-.66)); float d=max(a,b)*W; float an=atan(q.x,q.y+.5); lay(cD*.5,inside(d)); lay(cM*.8,inside(d)*smoothstep(-.42,-.05,a)); lay(cM*1.5,engLines(an*W*1.5,.32)*inside(d+.05)*smoothstep(-.5,-.1,a)*.9); lay(cK*1.8,ln(a*W+.1,.055)*inside(d+.03)); lay(uInk,ln(d,.05)); lay(cM*1.2,ln(b*W-.14,.02)*step(a,0.)*.0); L*=cut(q*W,vEx.y,.45); }
// Strahl vom Auge zum Boden: heller Kern, dunkler Mantel, ausgezackte Tuschekante, Wellen laufen hinaus
void ray(){ vec2 p=vec2(vU.x*vSz.x*.5,vU.y*vSz.y); metric(p); float y=vU.y,tk=floor(T*11.),i=floor(p.y*2.2),f=fract(p.y*2.2); float j=mix(h1(i+tk*3.+sign(p.x)*7.),h1(i+1.+tk*3.+sign(p.x)*7.),f); float hw=vSz.x*.5*mix(vEx.y>.01?.3:.76,.76,smoothstep(0.,.5,y)); float d=abs(p.x)-hw-.17*(j-.35); lay(cD*.8,inside(d)*.95); lay(cM,inside(d+.1)); lay(cK*.95,iso(p.y*.75-T*4.+abs(p.x)*.9,.16)*inside(d+.14)); lay(cK*1.6,inside(abs(p.x)-hw*.36-.03*sin(p.y*5.-T*30.))); lay(uInk,ln(d,.045)); L*=smoothstep(1.,.96,y); }
// Staubwand: quellende Ballen auf geschlossenem Leib, Schattenseite in Bogenstrichen, eingerollte Haken, der Fuß verliert sich im Boden
void crest(){ vec2 p=vec2(vU.x*vSz.x*.5,vU.y*vSz.y); metric(p); float ph=vEx.y,sd=vSz.z*37.,H=vSz.y,W=vSz.x*.5,y=vU.y,xx=vU.x*vU.x; float d=max(p.y-H*(.36+.12*sin(p.x*1.9+sd))*(1.-xx),abs(p.x)-W*.8),sh=9.; vec2 c0=vec2(0.),c1=vec2(0.); float r0=.1,r1=.1;
 for(int k=0;k<7;k++){ float fk=float(k),x=(fk/6.-.5)*1.36+.05*sin(fk*4.+sd),u=h1(fk+sd),r=min(H*(.17+.15*h1(fk*3.+sd))*(1.+.25*ph),W*.22); vec2 o=vec2(x*W,H*(.2+.44*u)*(1.-.9*x*x)),q=(p-o)*vec2(.72,1.); float l=length(q)-r; if(k==2){ c0=o; r0=r; } if(k==4){ c1=o; r1=r; } d=min(d,l); sh=min(sh,length(q-vec2(-.24,.36)*r)-r*.74); }
 float in_=inside(d); lay(cM,in_); lay(mix(cK,cM,.25),inside(sh)*in_*.9); lay(cD,inside(-sh)*in_*engLines(p.y*1.2+.16*sin(p.x*2.6+sd),.42)*.7);
 for(int k=0;k<2;k++){ vec2 c=(p-(k==0?c0:c1))*vec2(.8,1.); float R=k==0?r0:r1,r=length(c),sp=r/(R*.62)-pol(c)*(k==0?1.:-1.); lay(mix(cD,uInk,.35),iso(sp,min(fwidth(sp),length(fwidth(p))/(R*.62)),.06)*step(R*.12,r)*step(r,R*.72)*in_*.85); }
 lay(uInk,ln(d+.015,.034)*smoothstep(.12,.34,y)); L*=cut(p,ph,.3)*smoothstep(.0,.2,y+.05*sin(p.x*7.)); }
// Nebelschwade: lange, ungleiche Zunge aus wenigen Ballen; Strichlagen statt Fläche, Umriss nur stückweise, vor dem Rand der Zeichenfläche längst verlaufen
void swath(){ vec2 p=vec2(vU.x*vSz.x*.5,(vU.y-.42)*vSz.y); metric(p); float ph=vEx.y,sd=vSz.z*29.,W=vSz.x*.5,H=vSz.y,n=3.+floor(h1(sd)*3.); float d=9.,sh=9.;
 for(int k=0;k<6;k++){ float fk=float(k); if(fk>=n) break; float u=h1(fk*3.+sd),x=(fk/(n-1.)-.5)*1.15+.12*(u-.5)+.05*sin(T*.7+fk*2.+sd),r=min(H*(.12+.24*u*(1.-x*x)),W*.2); vec2 o=vec2(x*W,H*(.1*sin(fk*2.3+sd+T*.8)+.12*(h1(fk+sd*2.)-.5))),q=(p-o)*vec2(.42+.2*u,1.); d=min(d,length(q)-r); sh=min(sh,length(q-vec2(-.12,.36)*r)-r*.84); }
 float in_=inside(d),pm=smoothstep(.12,.4,dot(cM,vec3(.3,.59,.11))),nn=nz(p*.24+sd+vec2(T*.02,0.)),thin=smoothstep(.2,.55,nn); lay(mix(cM,uPaper,.35*pm)*mix(1.,.85,pm),in_*(.2+.3*thin)); lay(mix(cK,uPaper,.3*pm)*mix(.7,1.02,pm),inside(sh)*in_*.4*thin); lay(mix(cD,cM,.2),inside(-sh)*in_*engLines(p.y*1.25+.07*sin(p.x*2.2+T*.7+sd),.36)*.75); lay(mix(cK,uPaper,.4*pm)*.95,inside(sh)*in_*engLines(p.y*1.1+.08*sin(p.x*1.7+sd),.22)*.7);
 lay(uInk,ln(d+.01,.022)*step(.46,nz(p*.33+sd+4.))*.8); L*=cut(p,ph,.2)*smoothstep(0.,.1,ph+.03)*smoothstep(1.,.8,abs(vU.x))*smoothstep(-.42,-.3,p.y/H)*smoothstep(.58,.46,p.y/H); }
void main(){ T=uFxT+vSz.z*13.; cK=pal(vEx.x,0)*vEx.w; cM=pal(vEx.x,1)*vEx.w; cD=pal(vEx.x,2); int k=int(vK+.5); if(k==0) flame(); else if(k==1) bolt(); else if(k==2) curl(); else if(k==3) rays(); else if(k==4) wisp(); else if(k==5) column(); else if(k==6) wave(); else if(k==7) sickle(); else if(k==8) ray(); else if(k==9) crest(); else swath(); L*=vSz.w; outFx(); }`;

/** Kuppel: iPos xyz + Radius · iSt Farbe, Deckung, Zufall, Alter */
export const DOME_VERT = PULL_GLSL + /* glsl */`
attribute vec4 iPos,iSt; varying vec3 vN,vV; flat varying vec4 vSt; flat varying float vR;
void main(){ vN=position; vSt=iSt; vR=iPos.w; vec3 w=iPos.xyz+position*iPos.w*vec3(1.,.86,1.); vV=cameraPosition-w; gl_Position=fxPull(w,.05); }`;
export const DOME_FRAG = /* glsl */`
varying vec3 vN,vV; flat varying vec4 vSt; flat varying float vR;
void main(){ vec3 n=normalize(vN),v=normalize(vV); float ndv=abs(dot(n,v)),fr=pow(1.-ndv,2.2); vec3 cK=pal(vSt.x,0),cM=pal(vSt.x,1),cD=pal(vSt.x,2);
 // wenige geschwungene Schleierlinien steigen am unteren Rand auf und reißen über Kniehöhe ab; darüber bleibt alles frei
 float h=n.y*vR*.86,a=atan(n.x,n.z)/TAU,sd=vSt.w*0.+vR; vec2 p=vec2(a*TAU*vR,h); metric(p); float q1=1.-.7*vSt.z,top=.55+.5*nz(vec2(a*3.,.2+uFxT*.02))+.3*sin(a*TAU*3.+uFxT*.5),veil=1.-smoothstep(top*.55,top,h);
 for(int k=0;k<3;k++){ float fk=float(k),y=h-(.18+.3*fk)-.16*sin(a*TAU*(2.+fk)+uFxT*(.5+.2*fk)+fk*2.)-.05*sin(a*TAU*7.-uFxT+fk); float br=step(.34,nz(vec2(a*4.+fk*.37,.5+fk*.21))); lay(uInk,ln(y-.035,.02)*br*veil*.7*q1); lay(mix(cM,cK,.4)*1.1,ln(y,.028)*br*veil*.95*q1); }
 lay(cM*.9,engLines(p.y*1.4+.16*sin(a*TAU*4.+uFxT*.6),.3)*veil*.5*q1); lay(uInk,smoothstep(.13,.06,ndv)*.35*q1); lay(cK*1.3,smoothstep(.1,.04,ndv)*.6*q1); lay(cK*1.3,ln(h-.05,.03)*.9); L*=vSt.y; outFx(); }`;
export function domeGeometry(): THREE.BufferGeometry { const g = new THREE.SphereGeometry(1, 36, 12, 0, Math.PI * 2, 0, Math.PI / 2); g.deleteAttribute('normal'); g.deleteAttribute('uv'); return g; }
