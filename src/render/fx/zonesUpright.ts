/** Aufrechte Zeichnungen (Flammenzungen, Blitze, Rauchkringel, Lichtstriche) und die Schutzkuppel. */
import * as THREE from 'three';
import { PULL_GLSL } from './zonesGl';
import { SHAFT_FRAG, SHAFT_VERT } from './zonesMorningGl';

export const UPRIGHT = { flame: 0, bolt: 1, curl: 2, rays: 3, wisp: 4 } as const;
/** Große Körper der Bosskämpfe, siehe forms.ts. Säule und Nebelbank: zur Kamera gedreht. Welle, Sichel, Staubwand: Breite quer zur Richtung iEx.z. Strahl: Fläche entlang iEx.z, iSz.y = Länge, iEx.y = Gefälle. */
export const FORM = { column: 5, wave: 6, sickle: 7, ray: 8, crest: 9, swath: 10, /** Schneefahne: Breite längs der Windrichtung iEx.z */ banner: 11, /** Sonnenstrahl, siehe zonesMorning.ts */ shaft: 12 } as const;
/**
 * Umriss je Art statt des vollen Rechtecks: vier Höhen und die halbe Breite dort (Anteile), so eng wie die weiteste Bewegung der Zeichnung es zulässt. Bei der Flamme
 * ist die Seite der kleinen Zunge schmaler. Luft für geglättete Kanten kommt im Eckpunkt dazu. Arten ohne Eintrag füllen ihr Rechteck.
 */
const HULL: Partial<Record<number, readonly [y: number[], w: number[]]>> = {
  [UPRIGHT.flame]: [[0, 0.56, 0.8, 1], [0.92, 0.92, 0.92, 0.54]], [UPRIGHT.bolt]: [[0, 0.3, 0.6, 1], [0.56, 0.56, 0.56, 0.56]], [UPRIGHT.curl]: [[0.1, 0.33, 0.67, 0.9], [0.55, 0.88, 0.88, 0.55]], [UPRIGHT.wisp]: [[0, 0.2, 0.32, 1], [0.52, 0.72, 0.5, 0.44]],
  [FORM.column]: [[0, 0.57, 0.8, 1], [1, 1, 0.82, 0.38]], [FORM.sickle]: [[0.22, 0.62, 0.82, 0.96], [1, 1, 0.84, 0.58]], [FORM.crest]: [[0, 0.63, 0.8, 1], [1, 1, 0.88, 0.54]],
};
const vec = (v: readonly number[]) => `vec4(${v.map((n) => n.toFixed(3)).join()})`;
/** Band aus vier Höhen: position = (links 0 / rechts 1, laufende Höhe 0..3) */
export function hullGeometry(): THREE.BufferGeometry { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute([0, 0, 0, 1, 0, 0, 0, 1, 0, 1, 1, 0, 0, 2, 0, 1, 2, 0, 0, 3, 0, 1, 3, 0], 3)); g.setIndex([0, 1, 3, 0, 3, 2, 2, 3, 5, 2, 5, 4, 4, 5, 7, 4, 7, 6]); return g; }
/** iPos: Fußpunkt + Art · iSz: Breite, Höhe, Zufall, Deckung · iEx: Farbe, Phase, Neigung, Helligkeit */
export const UPRIGHT_VERT = PULL_GLSL + /* glsl */`
attribute vec4 iPos,iSz,iEx; varying vec2 vU; flat varying vec4 vSz,vEx; flat varying float vK; flat varying vec3 vPuff[5];
uniform vec2 uResolution; uniform float uFxT;
void main(){ int kind=int(iPos.w+.5),row=int(position.y+.5); vec4 hy=vec4(0.,.333,.667,1.),hw=vec4(1.); ${(Object.entries(HULL) as [string, readonly [number[], number[]]][]).map(([k, [y, w]]) => `if(kind==${k}){ hy=${vec(y)}; hw=${vec(w)}; }`).join(' ')}
 float side=position.x*2.-1.; if(kind==0&&row==2&&side*(iSz.z>.5?1.:-1.)>0.) hw.z=.56; vec2 px=-5.*(viewMatrix*vec4(iPos.xyz,1.)).z/(projectionMatrix[1][1]*uResolution.y*max(iSz.xy*vec2(.5,1.),1e-3));
 vU=vec2(side*min(hw[row]+px.x,1.),clamp(hy[row]+(row==0?-px.y:row==3?px.y:0.),0.,1.)); vSz=iSz; vEx=iEx; vK=iPos.w; if(kind==2){ /* Rauchballen: Ort und Größe stehen je Zeichnung fest */ float sd=iSz.z*20.; for(int k=0;k<5;k++){ float a=sd+float(k+1)*1.257; vPuff[k]=vec3(sin(a)*.5,cos(a)*.38,(.24+.1*fract(sin((float(k+1)+sd)*91.3458)*47453.5453))*(.94+.06*sin((uFxT+iSz.z*13.)*1.3+a))); } } vec3 r=vec3(viewMatrix[0].x,viewMatrix[1].x,viewMatrix[2].x); vec3 up=normalize(vec3(viewMatrix[0].y,viewMatrix[1].y,viewMatrix[2].y)*.55+vec3(0.,1.,0.));
 if(iPos.w==1.) up=vec3(0.,1.,0.); vec3 w=iPos.xyz+r*(vU.x*iSz.x*.5+vU.y*iEx.z*iSz.y)+up*(vU.y*iSz.y); int k=int(iPos.w+.5); if(k>=5){ float s=sin(iEx.z),c=cos(iEx.z); vec2 cam=normalize(cameraPosition.xz-iPos.xz+1e-4); float away=-(s*cam.x+c*cam.y); // Wände lehnen sich von der Kamera weg, sonst stünden sie auf der Kante
  vec3 q=vec3(c,0.,-s),f=vec3(s,0.,c); if(k==5){ q=r; f=vec3(0.,1.,0.); } else if(k==6) f=normalize(vec3(0.,1.,0.)+f*away*.85); else if(k==7) f=normalize(vec3(0.,.8,0.)+f*away*.9); else if(k==9){ q=normalize(q+r*(dot(q,r)<0.?-1.4:1.4)); f=normalize(vec3(0.,1.,0.)+f*away*.4); } else if(k==10){ float tl=(fract(iSz.z*7.3)-.5)*.42,ct=cos(tl),st=sin(tl); q=r*ct+up*st; f=up; } else if(k==11){ /* längs im Wind, die Höhe steht im Bild quer dazu */ vec3 cu=vec3(viewMatrix[0].y,viewMatrix[1].y,viewMatrix[2].y); vec2 d=normalize(vec2(dot(f,r),dot(f,cu))+1e-4); q=f; f=(r*-d.y+cu*d.x)*(d.x<0.?-1.:1.); } ${SHAFT_VERT}
  w=iPos.xyz+q*(vU.x*iSz.x*.5)+f*(vU.y*iSz.y); if(k==8) w.y-=iEx.y*vU.y; }
 gl_Position=fxPull(w,.25); }`;
export const UPRIGHT_FRAG = /* glsl */`
varying vec2 vU; flat varying vec4 vSz,vEx; flat varying float vK; flat varying vec3 vPuff[5];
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
 for(int k=0;k<6;k++){ vec3 o=k==0?vec3(0.,0.,.44*(.94+.06*sin(T*1.3+sd))):vPuff[k-1]; d=min(d,length(u-o.xy)-o.z); sh=min(sh,length(u-o.xy-lt*.17)-o.z*.93); }
 if(d>.006+3.*gPx) return; float in_=inside(d); lay(pc*.95,in_*.8); lay(cD,inside(-sh)*in_*engLines(u.x*vSz.x*.35-u.y*vSz.y*.35,.5)*.8); lay(cD*.8,ln(sh,.012)*in_*.8); lay(uInk,ln(d+.02,.026)*.9);
 float r=length(u-vec2(.05,-.02)),an=pol(u-vec2(.05,-.02)); float sp=r/.3*1.1-an; lay(cD*.7,iso(sp,min(fwidth(sp),length(fwidth(u))/.3),.05)*step(.09,r)*step(r,.32)*.85); L*=1.-smoothstep(.55,1.,ph); }
void rays(){ float n=11.; float x=vU.x*n*.5+vSz.z*9.; float id=floor(x); float h=h1(id+vSz.z*40.); float yy=vU.y; float top=.35+.65*h; float rise=fract(T*(.5+.5*h)+h*7.); float w=.2*(1.-yy/top); float s=abs(fract(x)-.5); float aa=fwidth(x); float l=(1.-smoothstep(w-aa,w+aa,s))*step(yy,top)*step(.02,w); lay(cM*1.25,l*.8*(1.-yy)); float dash=step(abs(yy-rise*top),.1); lay(cK*1.8,(1.-smoothstep(w*.5-aa,w*.5+aa,s))*dash*step(yy,top)*(1.-rise)); L*=1.-vU.x*vU.x; }
float cut(vec2 p,float ph,float from){ return 1.-smoothstep(from,1.,ph+.5*(nz(p*.21+vSz.z*3.)-.5)); }
// Wassersäule: schmaler Schaft, aufgefächerte Krone, Strähnen steigen, Tropfen fliegen
void column(){ vec2 p=vec2(vU.x*vSz.x*.5,vU.y*vSz.y); metric(p); float sd=vSz.z*31.,W=vSz.x*.5,H=vSz.y,ph=vEx.y,d=9.,rim=9.,st=0.,cut_=0.; float n=W<.75?3.:5.;
 for(int k=0;k<5;k++){ float fk=float(k); if(fk>=n) break; float o=fk/(n-1.)*2.-1.,u=h1(fk*5.3+sd),top=H*(1.-.5*abs(o)-.16*u)*.94,y=p.y/top,cy=clamp(y,0.,1.2),x=p.x-W*(o*(.3+.12*u)+o*.44*cy*cy+.05*sin(p.y*2.-T*6.+fk*2.)),hw=W*(.15+.05*u)*(1.05-.62*smoothstep(.15,1.,cy))+.03; float tip=top*(.9+.09*sin(p.x*17.+T*9.+fk)+.06*sin(p.x*31.-T*13.)),e=max(abs(x)-hw,p.y-tip);
  if(e<d){ d=e; rim=x/hw; st=iso(rim*1.7+.22*sin(p.y*3.-T*9.+fk),.2)*step(.22,fract(p.y*.7-T*1.7+u)); cut_=cy; } }
 for(int k=0;k<5;k++){ float fk=float(k),f=fract(T*1.1+fk*.21+vSz.z),g=(h1(fk+sd)-.5)*2.; vec2 o=vec2(g*W*(.35+.6*f),H*(.62+.5*f-.9*f*f)),q=p-o; q=vec2(q.x*1.6-q.y*g*.5,q.y*.8); float e=length(q)-.085*(1.-.5*f); if(e<d){ d=e; rim=.9; st=0.; } }
 float base=length(vec2(max(abs(p.x)-W*.62,0.),p.y*1.5))-.13-.05*sin(p.x*9.+sd+T*4.); if(base<d){ d=base; rim=0.; st=0.; }
 if(d>.02+3.*gPx) return; float in_=inside(d); lay(cD,in_); lay(cM,inside(d+.05)*step(-.55,-rim)*.95); lay(cK*1.05,st*inside(d+.05)); lay(vec3(1.2,1.28,1.36),inside(d+.03)*smoothstep(.45,.62,-rim)*step(.08,cut_)); lay(cD*.8,inside(d+.03)*engLines(p.y*1.5+p.x*.6,.3)*smoothstep(.35,.8,rim)); lay(uInk,ln(d+.02,.04)); L*=cut(p,ph,.5); }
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
 if(d>.019+3.*gPx) return; float in_=inside(d); lay(cM,in_); lay(mix(cK,cM,.25),inside(sh)*in_*.9); lay(cD,inside(-sh)*in_*engLines(p.y*1.2+.16*sin(p.x*2.6+sd),.42)*.7);
 for(int k=0;k<2;k++){ vec2 c=(p-(k==0?c0:c1))*vec2(.8,1.); float R=k==0?r0:r1,r=length(c),sp=r/(R*.62)-pol(c)*(k==0?1.:-1.); lay(mix(cD,uInk,.35),iso(sp,min(fwidth(sp),length(fwidth(p))/(R*.62)),.06)*step(R*.12,r)*step(r,R*.72)*in_*.85); }
 lay(uInk,ln(d+.015,.034)*smoothstep(.12,.34,y)); L*=cut(p,ph,.3)*smoothstep(.0,.2,y+.05*sin(p.x*7.)); }
// Nebelschwade: lange, ungleiche Zunge aus wenigen Ballen; Strichlagen statt Fläche, Umriss nur stückweise, vor dem Rand der Zeichenfläche längst verlaufen
void swath(){ vec2 p=vec2(vU.x*vSz.x*.5,(vU.y-.42)*vSz.y); metric(p); float ph=vEx.y,sd=vSz.z*29.,W=vSz.x*.5,H=vSz.y,n=3.+floor(h1(sd)*3.); float d=9.,sh=9.;
 for(int k=0;k<6;k++){ float fk=float(k); if(fk>=n) break; float u=h1(fk*3.+sd),x=(fk/(n-1.)-.5)*1.15+.12*(u-.5)+.05*sin(T*.7+fk*2.+sd),r=min(H*(.12+.24*u*(1.-x*x)),W*.2); vec2 o=vec2(x*W,H*(.1*sin(fk*2.3+sd+T*.8)+.12*(h1(fk+sd*2.)-.5))),q=(p-o)*vec2(.42+.2*u,1.); d=min(d,length(q)-r); sh=min(sh,length(q-vec2(-.12,.36)*r)-r*.84); }
 if(d>.012+3.*gPx) return; float in_=inside(d),pm=smoothstep(.12,.4,dot(cM,vec3(.3,.59,.11))),nn=nz(p*.24+sd+vec2(T*.02,0.)),thin=smoothstep(.2,.55,nn); lay(mix(cM,uPaper,.35*pm)*mix(1.,.85,pm),in_*(.2+.3*thin)); lay(mix(cK,uPaper,.3*pm)*mix(.7,1.02,pm),inside(sh)*in_*.4*thin); lay(mix(cD,cM,.2),inside(-sh)*in_*engLines(p.y*1.25+.07*sin(p.x*2.2+T*.7+sd),.36)*.75); lay(mix(cK,uPaper,.4*pm)*.95,inside(sh)*in_*engLines(p.y*1.1+.08*sin(p.x*1.7+sd),.22)*.7);
 lay(uInk,ln(d+.01,.022)*step(.46,nz(p*.33+sd+4.))*.8); L*=cut(p,ph,.2)*smoothstep(0.,.1,ph+.03)*smoothstep(1.,.8,abs(vU.x))*smoothstep(-.42,-.3,p.y/H)*smoothstep(.58,.46,p.y/H); }
// Schneefahne: ein Bündel geschwungener Striche, vorn dicht, hinten ausgefranst; dazwischen bleibt alles frei
void banner(){ vec2 p=vec2(vU.x*vSz.x*.5,(vU.y-.5)*vSz.y); metric(p); float sd=vSz.z*41.,W=vSz.x*.5,H=vSz.y,x=vU.x,ph=vEx.y,env=smoothstep(-1.,-.55,x)*smoothstep(1.,.5,x);
 for(int k=0;k<7;k++){ float fk=float(k),u=h1(fk*3.7+sd),o=(fk/6.-.5)*.8+.08*(u-.5),a=-.9+.7*u,b=.35+.65*h1(fk+sd*2.); float y=p.y-H*(o+.07*sin(x*3.2+sd+fk*.8-T*3.)+.03*sin(x*9.-T*6.+fk)),t=clamp((x-a)/(b-a),0.,1.),w=H*(.018+.05*u)*sin(t*3.1416)*env*step(a,x)*step(x,b); if(w<=.002||abs(y)>w*2.7+.012+3.*gPx) continue; float br=step(.24,nz(vec2(p.x*.09-T*.35,fk*.37+sd)));
  lay(cD,ln(y+w*.7,w*.75)*br*.8); lay(mix(cM,cK,.85),ln(y,w*.85)*br); if(k==2||k==4) lay(uInk,ln(y+w*1.7,.012)*br*.7); }
 vec2 g=vec2(p.x*1.1-T*9.,p.y*1.9)+sd,id=floor(g); float h=h2(id); vec2 q=(fract(g)-.5-(vec2(h2(id+3.),h)-.5)*.5)/vec2(1.1,1.9); float fl=length(q*vec2(.45,1.))-.035*h; lay(cD,inside(fl-.018)*step(.45,h)*env*step(abs(p.y),H*.42)); lay(cK,inside(fl)*step(.45,h)*env*step(abs(p.y),H*.42)); L*=smoothstep(0.,.12,ph)*smoothstep(1.,.75,ph); }
${SHAFT_FRAG}void main(){ T=uFxT+vSz.z*13.; cK=pal(vEx.x,0)*vEx.w; cM=pal(vEx.x,1)*vEx.w; cD=pal(vEx.x,2); int k=int(vK+.5); if(k==0) flame(); else if(k==1) bolt(); else if(k==2) curl(); else if(k==3) rays(); else if(k==4) wisp(); else if(k==5) column(); else if(k==6) wave(); else if(k==7) sickle(); else if(k==8) ray(); else if(k==9) crest(); else if(k==10) swath(); else if(k==11) banner(); else shaft(); L*=vSz.w; outFx(); }`;

/** Kuppel: iPos xyz + Radius · iSt Farbe, Deckung, Zufall, Alter */
export const DOME_VERT = PULL_GLSL + /* glsl */`
attribute vec4 iPos,iSt; varying vec3 vN,vV; flat varying vec4 vSt; flat varying float vR;
void main(){ // Gezeichnet wird nur der Saum bis Hüfthöhe (Schleierhöhe unten höchstens 1,33 m): Alles darüber fällt auf dessen Oberkante zusammen, die Flächen darunter bleiben dieselben
 float st=${(Math.PI / 24).toFixed(7)},top=1.37/(iPos.w*.86),i=floor(asin(clamp(position.y,0.,1.))/st+.5),j=floor(asin(min(top,1.))/st); vec3 q=position;
 if(top<1.&&i>j){ float a=sin(j*st),b=sin((j+1.)*st),f=clamp((top-a)/(b-a),0.,1.); vec2 e=normalize(position.xz); q=vec3(e*mix(cos(j*st),cos((j+1.)*st),f),mix(a,b,f)).xzy; }
 vN=q; vSt=iSt; vR=iPos.w; vec3 w=iPos.xyz+q*iPos.w*vec3(1.,.86,1.); vV=cameraPosition-w; gl_Position=fxPull(w,.05); }`;
export const DOME_FRAG = /* glsl */`
varying vec3 vN,vV; flat varying vec4 vSt; flat varying float vR;
void main(){ vec3 n=normalize(vN),v=normalize(vV); float ndv=abs(dot(n,v)),fr=pow(1.-ndv,2.2); vec3 cK=pal(vSt.x,0),cM=pal(vSt.x,1),cD=pal(vSt.x,2);
 // wenige geschwungene Schleierlinien steigen am unteren Rand auf und reißen über Kniehöhe ab; darüber bleibt alles frei
 float h=n.y*vR*.86,sd=vR; vec2 e=normalize(n.xz+1e-4),p=vec2((n.x-n.z)*vR,h); metric(p); float a=atan(e.x,e.y),q1=1.-.7*vSt.z,top=.5+.55*nz(e*1.4+vec2(0.,uFxT*.03))+.28*sin(a*3.+uFxT*.5),veil=1.-smoothstep(top*.55,top,h); float end=max(top,.08)+3.*gPx; if(h>end) discard; if(h>end) return; /* über dem Schleier steht nichts mehr; beides, weil der Shader unter Metal nach dem Verwerfen weiterläuft (docs/befunde/opt6-p14.md) */
 for(int k=0;k<3;k++){ float fk=float(k),y=h-(.18+.3*fk)-.16*sin(a*(2.+fk)+uFxT*(.5+.2*fk)+fk*2.)-.05*sin(a*7.-uFxT+fk); if(abs(y-.0175)>.0475+3.*gPx) continue; float br=step(.34,nz(e*(1.8+.4*fk)+fk*3.7)); lay(uInk,ln(y-.035,.02)*br*veil*.7*q1); lay(mix(cM,cK,.4)*1.1,ln(y,.028)*br*veil*.95*q1); }
 lay(cM*.9,engLines(p.y*1.4+.16*sin(a*4.+uFxT*.6),.3)*veil*.5*q1); lay(uInk,smoothstep(.13,.06,ndv)*.4*q1*veil); lay(cK*1.3,ln(h-.05,.03)*.9); L*=vSt.y; outFx(); }`;
export function domeGeometry(): THREE.BufferGeometry {
  const g = new THREE.SphereGeometry(1, 36, 12, 0, Math.PI * 2, 0, Math.PI / 2), p = g.attributes.position!, uv = g.attributes.uv!;
  for (let i = 0; i < p.count; i++) if (p.getY(i) > 0.9999) { const a = uv.getX(i) * Math.PI * 2; p.setXYZ(i, -Math.cos(a) * 1e-3, 1, Math.sin(a) * 1e-3); } // auch die Spitze kennt ihre Richtung, sonst spannte sie abgeschnitten einen Deckel auf
  g.deleteAttribute('normal'); g.deleteAttribute('uv'); return g; }
