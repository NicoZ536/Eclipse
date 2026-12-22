/** Aufrechte Zeichnungen (Flammenzungen, Blitze, Rauchkringel, Lichtstriche) und die Schutzkuppel. */
import * as THREE from 'three';
import { PULL_GLSL } from './zonesGl';

export const UPRIGHT = { flame: 0, bolt: 1, curl: 2, rays: 3, wisp: 4, /** Wassersäule: Phase = Alter 0..1 */ column: 5, /** Stück einer Wellenwand */ crest: 6 } as const;
/** iPos: Fußpunkt + Art · iSz: Breite, Höhe, Zufall, Deckung · iEx: Farbe, Phase, Neigung, Helligkeit */
export const UPRIGHT_VERT = PULL_GLSL + /* glsl */`
attribute vec4 iPos,iSz,iEx; varying vec2 vU; flat varying vec4 vSz,vEx; flat varying float vK;
void main(){ vU=vec2(position.x*2.-1.,position.y); vSz=iSz; vEx=iEx; vK=iPos.w; vec3 r=vec3(viewMatrix[0].x,viewMatrix[1].x,viewMatrix[2].x); vec3 up=normalize(vec3(viewMatrix[0].y,viewMatrix[1].y,viewMatrix[2].y)*.55+vec3(0.,1.,0.));
 if(iPos.w==1.) up=vec3(0.,1.,0.); vec3 w=iPos.xyz+r*(vU.x*iSz.x*.5+vU.y*vU.y*iEx.z*iSz.y)+up*(vU.y*iSz.y); gl_Position=fxPull(w,.25); }`;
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
// Wassersäule: schießt schlank hoch, Krone reißt auf, sackt in Fetzen zusammen
void column(){ float y=vU.y,p=vEx.y,sd=vSz.z*31.; metric(vec2(vU.x*vSz.x*.5,y*vSz.y)); float open_=smoothstep(.08,.5,p); float w=mix(.52,.4,smoothstep(0.,.45,y))+smoothstep(.55,1.,y)*(.12+.46*open_)-.06*sin(y*9.-T*11.+sd); w+=.16*smoothstep(.16,0.,y);
 float n=nz(vec2(vU.x*.22+sd,y*.34-T*.55)),m=nz(vec2(vU.x*.5+sd*2.,y*.2-T*.4)); float top=.93-.5*smoothstep(.3,1.,p)-.26*abs(sin(vU.x*7.+sd))*(.4+open_)-.14*n; float d=max((abs(vU.x)-w)*vSz.x*.5,(y-top)*vSz.y); float hole=(.24+.75*smoothstep(.35,1.,p)-n)*.9; d=max(d,(hole-.12)*.5*step(.05,y));
 float in_=inside(d); if(in_<=0.) return; lay(cM*.95,in_); float x=vU.x/max(w,.05); lay(cD*1.7,in_*inside(.42-x+.2*(m-.5))*.8); float st=abs(fract(x*4.5+.35*(n-.5)+sd)-.5); lay(cD*1.2,in_*step(st,.13)*step(.25,m)*.75); lay(cK*1.12,in_*inside(x+.42+.3*(m-.5))); lay(cK*1.2,in_*step(top-.13-.1*m,y)); lay(uInk,ln(d,.045)*in_); L*=1.-smoothstep(.86,1.,p); }
// Wellenwand: gekrümmter Kamm mit Schaumzähnen, senkrechte Strichlagen im Leib
void crest(){ float y=vU.y,sd=vSz.z*31.; metric(vec2(vU.x*vSz.x*.5,y*vSz.y)); float n=nz(vec2(vU.x*.3+sd,y*.3-T*.3)); float top=.8+.08*sin(vU.x*3.+T*4.+sd)+.1*(n-.5)-.05*abs(sin(vU.x*11.+T*3.)); float d=max((y-top)*vSz.y,(abs(vU.x)-.98)*vSz.x*.5); float in_=inside(d); lay(cM*mix(.55,1.,y),in_); float x=vU.x*5.+sin(y*4.-T*3.)*.3+n; lay(cD*1.3,in_*step(abs(fract(x)-.5),.17*(1.-y*.8))*.85); lay(cK*.95,in_*step(abs(fract(x+.5)-.5),.05*(.4+y))); float foam=top-.16-.07*sin(vU.x*9.-T*6.+sd)-.08*n; lay(cK*1.15,in_*smoothstep(foam-.01,foam+.01,y)); lay(uInk,ln((y-foam)*vSz.y,.018)*in_*.8); lay(uInk,ln((y-top)*vSz.y,.05)*in_); L*=smoothstep(1.,.86,abs(vU.x)); }
void main(){ T=uFxT+vSz.z*13.; cK=pal(vEx.x,0)*vEx.w; cM=pal(vEx.x,1)*vEx.w; cD=pal(vEx.x,2); int k=int(vK+.5); if(k==0) flame(); else if(k==1) bolt(); else if(k==2) curl(); else if(k==3) rays(); else if(k==4) wisp(); else if(k==5) column(); else crest(); L*=vSz.w; outFx(); }`;

/** Kuppel: iPos xyz + Radius · iSt Farbe, Deckung, Zufall, Alter */
export const DOME_VERT = PULL_GLSL + /* glsl */`
attribute vec4 iPos,iSt; varying vec3 vN,vV; flat varying vec4 vSt; flat varying float vR;
void main(){ vN=position; vSt=iSt; vR=iPos.w; vec3 w=iPos.xyz+position*iPos.w*vec3(1.,.86,1.); vV=cameraPosition-w; gl_Position=fxPull(w,.05); }`;
export const DOME_FRAG = /* glsl */`
varying vec3 vN,vV; flat varying vec4 vSt; flat varying float vR;
void main(){ vec3 n=normalize(vN),v=normalize(vV); float ndv=abs(dot(n,v)),fr=pow(1.-ndv,2.2); vec3 cK=pal(vSt.x,0),cM=pal(vSt.x,1),cD=pal(vSt.x,2);
 // Wabennetz längentreu vom Scheitel abgewickelt
 vec2 p=n.xz/max(length(n.xz),1e-4)*acos(clamp(n.y,-1.,1.))*vR; metric(p); float cs=vR*.24+.16; vec2 q=p/cs,s=vec2(1.,1.732),h=s*.5; vec2 A=mod(q,s)-h,B=mod(q-h,s)-h; vec2 g=dot(A,A)<dot(B,B)?A:B; vec2 id=q-g; g=abs(g); float hx=(.5-max(dot(g,vec2(.5,.866)),g.x))*cs;
 float wave=smoothstep(.55,1.,sin(n.y*7.-uFxT*2.1)); float cell=step(.82,h2(floor(id*3.+.5)+floor(uFxT*.7)));
 float q1=1.-.8*vSt.z; lay(cM*.55,(.09+.3*fr)*q1); lay(cM*.8,cell*.16*q1); lay(cM*(.8+.5*fr),ln(hx,.016)*(.3+.55*fr+.35*wave)*q1); lay(cK*1.4,ln(hx,.007+.01*wave)*(.18+.5*fr+.6*wave)*q1);
 lay(cM*.9,engLines(p.x*.7+p.y*.7,.3*fr)*.5*fr); float edge=smoothstep(.16,.05,ndv); lay(uInk,smoothstep(.2,.12,ndv)*.5); lay(cK*1.6,edge*.9);
 lay(cK*1.5,ln(n.y*vR*.86-.05,.035)); L*=vSt.y; outFx(); }`;
export function domeGeometry(): THREE.BufferGeometry { const g = new THREE.SphereGeometry(1, 36, 12, 0, Math.PI * 2, 0, Math.PI / 2); g.deleteAttribute('normal'); g.deleteAttribute('uv'); return g; }
