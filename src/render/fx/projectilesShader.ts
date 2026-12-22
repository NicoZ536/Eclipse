/** Köpfe und Schweife der Geschosse als gezeichnete Formen. */
import { PULL_GLSL } from './zonesGl';

export const HEAD = { fire: 0, shadow: 1, arcane: 2, bolt: 3, spirit: 4, orb: 5, aura: 6, mark: 7, crescent: 8, poison: 9, comet: 10, blot: 11, shard: 12, rune: 13, prism: 14 } as const;
export type HeadStyle = keyof typeof HEAD;
/** iPos xyz+Stil · iDir Richtung xz, Halblänge, Zufall · iSt Farbe, Alter, feindlich, Deckung. vU.x läuft vom Schweif (-1) zum Kopf (+1). */
export const HEAD_VERT = PULL_GLSL + /* glsl */`
attribute vec4 iPos,iDir,iSt; varying vec2 vU; flat varying vec4 vD,vS; flat varying float vK;
void main(){ vU=position.xy*2.-1.; vD=iDir; vS=iSt; vK=iPos.w; int k=int(iPos.w+.5); vec3 d=vec3(iDir.x,0.,iDir.y);
 if(k==7||k==8||k==11){ vec3 s=vec3(d.z,0.,-d.x); gl_Position=fxPull(iPos.xyz+(d*vU.x+s*vU.y)*iDir.z,k==7?.3:.1); return; }
 vec2 a=(viewMatrix*vec4(d,0.)).xy; float l=length(a); a=l>.05?a/l:vec2(1.,0.); vec4 mv=viewMatrix*vec4(iPos.xyz,1.); mv.xy+=(a*vU.x+vec2(-a.y,a.x)*vU.y)*iDir.z; mv.z+=.35; gl_Position=projectionMatrix*mv; }`;
export const HEAD_FRAG = /* glsl */`
varying vec2 vU; flat varying vec4 vD,vS; flat varying float vK; float T; vec3 cK,cM,cD;
// Tropfen mit Kopf bei x=.45 und auslaufendem Ende; züngelnder Rand
float comet(vec2 u,float w,float wob){ float x=(u.x+1.)/1.45; float sw=sin(T*9.+x*7.)*.13*(1.-x)*wob; float y=u.y-sw; if(u.x>.45) return length(vec2(u.x-.45,y))-w; float p=clamp(x,0.,1.); float tongues=1.-wob*.4*abs(sin(x*7.-T*8.+sign(y)*1.3))*(1.-x); return abs(y)-w*pow(p,.75)*tongues; }
float ring(vec2 u,float r,float w){ return ln(length(u)-r,w); }
void fire(){ float d=comet(vU,.4,1.); lay(cD*.4,inside(d)); lay(cM*1.2,inside(d+.05)); vec2 v=vU*vec2(1.,1.1); lay(mix(cM,cK,.4)*1.15,inside(comet(v-vec2(.06,0.),.25,1.2))); lay(cK*1.4,inside(comet(v-vec2(.12,0.),.13,.8))); lay(cD*.6,iso(d*6.+vU.x*.6,.07)*inside(d+.08)*step(vU.x,.3)*.7); }
void shadow(){ float d=comet(vU,.34,1.); for(int i=0;i<4;i++){ float s=float(i)-1.5; float x=vU.x; float y=vU.y-s*.2*(1.-x)*.9-sin(x*6.-T*7.+s*2.)*.1*(.6-x); float w=.05*smoothstep(-.95,.2,x)*step(x,.45); lay(cM*1.2,ln(y,w)*step(.004,w)); } lay(cM*1.15,inside(d)); lay(vec3(.012,.002,.03),inside(d+.075)); vec2 c=vU-vec2(.45,0.); lay(cM*1.4,ring(c,.17,.018)); lay(cK*1.7,inside(length(c)-.075)); lay(cM*.9,iso(d*7.-vU.x*.8+T,.07)*inside(d+.1)*step(vU.x,.2)); }
void arcane(){ vec2 c=vU; float a=T*2.6; vec2 q=vec2(c.x*cos(a)-c.y*sin(a),c.x*sin(a)+c.y*cos(a)); lay(cM*.9,ring(c,.62,.03)); lay(cK*.9,ln(length(c)-.62,.07)*step(.5,fract(pol(q)*4.))); vec2 g=abs(c); float st=pow(g.x,.55)+pow(g.y,.55); lay(uInk*.6,inside((st-.98)*.4)); lay(cM*1.35,inside((st-.92)*.4)); vec2 h=abs(q); float di=h.x+h.y; lay(cK*1.3,inside(di-.34)); lay(cM*1.1,ln(di-.22,.02)); lay(vec3(2.),inside(di-.13)); }
void boltH(){ float tk=floor(T*24.); for(int k=0;k<3;k++){ float s=tk*1.9+float(k)*11.; float n=6.; float t=(vU.x+1.)*.5*n,i=floor(t),f=fract(t); float amp=(k==0?.42:.7)*(1.-smoothstep(.55,1.,vU.x))*smoothstep(-1.,-.6,vU.x)+.05; float y=mix(h1(i+s)-.5,h1(i+1.+s)-.5,f)*amp; float w=(k==0?.065:.022)*smoothstep(-1.05,.3,vU.x)*(1.-smoothstep(.75,1.,vU.x)); lay(cM*1.3,ln(vU.y-y,w*2.)*step(.003,w)*.85); lay(vec3(1.7,1.9,2.4),ln(vU.y-y,w*.75)*step(.003,w)); } vec2 g=abs(vU-vec2(.6,0.)); lay(vec3(2.,2.2,2.7),inside((pow(g.x,.5)+pow(g.y,.5)-.52)*.35)); }
void spirit(){ float d=comet(vU,.37,.8); lay(cD*.8,inside(d)); lay(cM*1.1,inside(d+.05)); lay(mix(cM,cK,.55)*1.05,inside(comet(vU-vec2(.05,0.),.27,.8))); vec2 c=vU-vec2(.5,0.); for(float s=-1.;s<2.;s+=2.) lay(cD*.25,inside(length((c-vec2(.0,s*.13))*vec2(.75,1.))-.065)); lay(cD*.35,inside(length((c-vec2(-.2,0.))*vec2(.8,1.2))-.055)); lay(cD*.8,iso(vU.y*4.+sin(vU.x*5.-T*6.)*.35,.05)*inside(d+.09)*step(vU.x,.22)); }
void orb(){ float r=length(vU),a=pol(vU); for(int k=0;k<2;k++){ float n=k==0?13.:19.; float x=a*n+T*(k==0?.5:-.4); float hh=h1(mod(floor(x),n)+float(k)*7.); float len=.5+(.28+.22*hh)*(.8+.2*sin(T*5.+hh*30.)); float w=(k==0?.055:.03)*(1.-smoothstep(.45,len,r)); float s=abs(fract(x)-.5)/n*TAU*r; lay(k==0?cM*1.35:cK*1.1,ln(s,w)*step(.004,w)*step(.4,r)); } lay(cM*1.4,inside(r-.5)); lay(cK*2.1,inside(r-.455)); lay(vec3(.01,0.,.025),inside(length(vU-vec2(.02,-.015))-.41)); lay(cM*.55,iso(length(vU-vec2(.2,.1))*9.-T*.8,.08)*inside(r-.36)); }
void aura(){ float d=comet(vU,.3,.5); lay(cM*.5,inside(d)*.4); lay(cK*1.1,ln(d,.018)*.9); for(int i=0;i<3;i++){ float s=float(i)-1.; float y=vU.y-s*.2*(1.-smoothstep(-.2,.6,vU.x)); float w=.022*smoothstep(-1.,-.2,vU.x)*step(vU.x,.3); lay(cK*1.2,ln(y,w)*step(.004,w)); } }
void poisonH(){ float d=comet(vU,.36,1.1); lay(cD*.5,inside(d)); lay(cM*.95,inside(d+.06)); lay(cK*1.15,ln(d+.13,.018)*step(vU.x,.6)); for(int i=0;i<3;i++){ float s=float(i); float ph=fract(T*1.3+s*.37); vec2 c=vec2(.45-ph*1.1,sin(s*2.4+T*2.)*.16); float r=.11*(1.-ph)+.02; lay(cD,inside(length(vU-c)-r)*inside(d)); lay(cK*1.3,ln(length(vU-c)-r,.02)*inside(d)); } lay(cK*1.8,inside(length(vU-vec2(.55,.1))-.07)); }
// Arkaner Komet: blauer Stern in einem Ring aus Runen, gebrochener Außenring
void cometH(){ vec2 c=vU; float r=length(c); lay(cD*.9,inside(r-.5)*.5); lay(cM*1.1,ring(c,.86,.03)*step(.18,fract(pol(c)*3.+T*.35))); lay(cM*.9,ring(c,.54,.018)); for(int i=0;i<3;i++) lay(i<2?uInk:cM*1.15,runes(c+(i<2?vec2(float(i)*.03-.015,.012):vec2(0.)),.7,.14,8.,T*.5,vD.w*7.)*(i<2?.6:1.)); float a=T*1.8; vec2 q=vec2(c.x*cos(a)-c.y*sin(a),c.x*sin(a)+c.y*cos(a)),g=abs(q); float st=pow(g.x,.6)+pow(g.y,.6); lay(uInk*.8,inside((st-.7)*.4)); lay(cM*1.3,inside((st-.63)*.4)); lay(cK*1.2,inside(g.x+g.y-.17)); for(int i=0;i<3;i++){ float s=float(i)-1.; lay(cM,ln(c.y-s*.24,.02)*step(c.x,-.6)*step(-1.+abs(s)*.12,c.x)); } }
// Schlagschatten eines Wurfkörpers: schraffierter Tuschefleck, wird zum Aufprall hin dichter
void blot(){ float r=length(vU)*(1.+.05*sin(pol(vU)*TAU*7.+vD.w*9.)); lay(vec3(.05,.03,.09),inside(r-.92)*.3); lay(uInk,engLines((vU.x+vU.y)*vD.z*.7,.42)*inside(r-.92)*.8); lay(uInk,inside(r-.5)*.35); }
// Bodenmarke: wo das Geschoss wirklich ist und wohin es fliegt
void mark(){ float r=length(vU); vec3 wr=vS.z>.5?vec3(1.5,.22,.06):cM; lay(uInk,inside(r-.42)*.42); lay(wr,ln(r-.42,.045)*(vS.z>.5?1.:.5)); float x=vU.x-.5; float ar=max(abs(vU.y)-.3*(1.-x/.4),-x); lay(wr,inside(max(ar,x-.4))*vS.z); }
// Arkansplitter: kantiger Keil mit Tuschezug, heller und dunkler Seite, zwei nachfliegende Scherben
float wedge(vec2 u,float a,float b,float w){ float x=(u.x-a)/(b-a); float h=x<.68?w*(x/.68):w*(1.-(x-.68)/.32); return max(abs(u.y)-h,max(-x,x-1.)*.3); }
void shardH(){ for(int i=0;i<2;i++){ float s=float(i)*2.-1.; vec2 q=vU-vec2(-.55-.12*sin(T*7.+s),s*.24); float d=wedge(q,-.2,.24,.1); lay(uInk,inside(d-.035)); lay(cM*1.05,inside(d)); } float d=wedge(vU,-.72,.96,.31); lay(uInk,inside(d-.055)); lay(vU.y>.0?cK*1.05:cM*.95,inside(d)); lay(cD,ln(vU.y+.02,.018)*inside(d+.02)); lay(cD*.8,iso(vU.x*7.-vU.y*5.,.09)*inside(d+.03)*step(vU.y,0.)*.8); lay(uInk*1.2,ln(vU.x-.42+abs(vU.y)*.5,.012)*inside(d)); lay(vec3(1.7),inside(wedge(vU,.45,.92,.09))); }
// Runenfunke: ein sich drehendes Zeichen im gebrochenen Rahmen, Blitze an den Ecken
void runeH(){ float a=T*2.2; vec2 q=vec2(vU.x*cos(a)-vU.y*sin(a),vU.x*sin(a)+vU.y*cos(a)),g=abs(q); float box=max(g.x,g.y),sd=floor(vD.w*3.99); float gl=1.; for(int i=0;i<2;i++){ float w=i==0?.115:.06; float e=ln(q.x,w)*step(g.y,.34); float r=sd<1.?abs(q.y-.12)-abs(q.x)*.9+.1:sd<2.?q.y-q.x*.9:sd<3.?abs(q.y)-.3+g.x*.9:abs(abs(q.y)-.16)-q.x*.25; e=max(e,ln(r*.72,w)*step(g.x,.27)*step(g.y,.38)); lay(i==0?uInk:cK*1.5,e); } float fr=ln(box-.56,.045)*step(.2,abs(q.x*q.y)*3.4+.08); lay(uInk,ln(box-.56,.085)*step(.2,abs(q.x*q.y)*3.4+.08)); lay(cM*1.35,fr); float tk=floor(T*18.); for(int i=0;i<4;i++){ float an=(float(i)+.5)*1.5708+a*-1.+h1(tk+float(i))*.4; vec2 n=vec2(cos(an),sin(an)); float l=dot(vU,n),o=dot(vU,vec2(-n.y,n.x)); lay(cK*1.6,ln(o-.09*(h1(floor(l*9.)+tk)-.5),.028)*step(.72,l)*step(l,.98)*step(.35,h1(tk*3.+float(i)))); } }
// Kristallladung: geschliffener Stein mit Flächen, langsam taumelnd
void prismH(){ float a=T*1.1; vec2 q=vec2(vU.x*cos(a)-vU.y*sin(a),vU.x*sin(a)+vU.y*cos(a)); float n=pol(q)*6.,f=floor(n),l=(fract(n)-.5)*1.0472; float r=length(q)*cos(l); float d=r-.56; lay(uInk,inside(d-.075)); float lit=mod(f,3.); lay(lit<1.?cK*1.05:lit<2.?cM*1.05:cD*1.1,inside(d)); lay(uInk,ln(length(q)*sin(abs(l)-.5236),.022)*inside(d)*step(.26,r)); lay(uInk,ln(r-.29,.025)); lay(cK*1.35,inside(r-.265)); lay(vec3(2.),inside(max(abs(q.x+.07),abs(q.y-.08))-.05)); lay(cM*1.2,ln(length(vU)-.84,.028)*step(.45,fract(pol(vU)*3.-T*.6))); }
void crescent(){ vec2 c=vU-vec2(-.75,0.); float r=length(c),a=atan(c.y,c.x); float w=.34*pow(max(0.,1.-abs(a)/.86),.7); float d=abs(r-1.45+w*.5)-w*.5; lay(uInk*.7,inside(d-.05)*step(.02,w)); lay(cM*1.25,inside(d)*step(.01,w)); lay(cK*1.9,ln(r-1.45+w*.12,w*.14)*step(.03,w)); lay(cD,iso((r+a*a*.3)*9.,.12)*inside(d+.03)*step(r,1.4)*.8); for(int i=0;i<5;i++){ float y=(float(i)-2.)*.3; float l=ln(vU.y-y,.016)*step(vU.x,.35-y*y)*smoothstep(-1.,.2,vU.x); lay(cM,l*.7); } }
void main(){ metric(vU); T=uFxT+vD.w*17.; cK=pal(vS.x,0); cM=pal(vS.x,1); cD=pal(vS.x,2); int k=int(vK+.5);
 if(k!=7&&vS.z>.5&&(k==0||k==1||k==4||k==9)){ float d=comet(vU,.42,k==0?1.:.9); lay(vec3(1.35,.17,.05),inside(d-.035)); }
 if(k==0) fire(); else if(k==1) shadow(); else if(k==2) arcane(); else if(k==3) boltH(); else if(k==4) spirit(); else if(k==5) orb(); else if(k==6) aura(); else if(k==7) mark(); else if(k==8) crescent(); else if(k==10) cometH(); else if(k==11) blot(); else if(k==12) shardH(); else if(k==13) runeH(); else if(k==14) prismH(); else poisonH();
 if(vS.z>.5&&(k==2||k==5)) lay(vec3(1.5,.2,.05),ln(length(vU)-(k==5?.93:.82),.03)*step(.22,abs(fract(pol(vU)*4.+T*.3)-.5)));
 L*=vS.w; outFx(); }`;

/** aPos Mittellinie + Seite · aTan Richtung + Breite · aSt Stil-Farbe, Längsanteil 0..1, Zufall, Deckung */
export const TRAIL_VERT = PULL_GLSL + /* glsl */`
attribute vec4 aPos,aTan,aSt; varying vec2 vU; flat varying float vPal,vSeed; varying float vA;
void main(){ vU=vec2(aSt.y,aPos.w); vPal=aSt.x; vSeed=aSt.z; vA=aSt.w; vec3 s=normalize(cross(aTan.xyz,cameraPosition-aPos.xyz)+vec3(1e-5)); gl_Position=fxPull(aPos.xyz+s*aPos.w*aTan.w,.15); }`;
export const TRAIL_FRAG = /* glsl */`
varying vec2 vU; flat varying float vPal,vSeed; varying float vA;
void main(){ float kind=floor(vPal/32.+.001),p=vPal-kind*32.; vec3 cK=pal(p,0),cM=pal(p,1); float u=vU.x,v=vU.y,env=1.-u; float T=uFxT;
 if(kind<.5){ // Tempostriche
  float n=3.; float x=(v*.5+.5)*n; float id=floor(x); float h=h1(id+vSeed*7.); float w=.13*env*(1.-smoothstep(.35+.6*h,.45+.6*h,u)); float l=iso(x,w)*step(.02,w); lay(mix(cM,cK,.5)*1.05,l*.9); }
 else if(kind<1.5){ // Flammenschleppe: gezackter Umriss, Kernlinie
  float w=env*(.75+.25*sin(u*22.-T*20.+sign(v)*1.5)); float s=abs(v)/max(w,.01); float aa=fwidth(s)*.8+.01; lay(cM*1.05,(1.-smoothstep(1.-aa,1.+aa,s))*.92); lay(cK*1.45,1.-smoothstep(.42-aa,.42+aa,s+u*.5)); lay(pal(p,2),iso(v*2.+sin(u*12.-T*10.)*.25,.05)*step(s,.95)*.6); }
 else if(kind<2.5){ // Schlingen
  for(int i=0;i<3;i++){ float a=float(i)*2.094+vSeed; float y=sin(u*9.-T*8.+a)*.62*(.35+u); float w=.16*env*env; lay(i==0?cK*1.1:cM*1.15,ln2(v-y,w)); } }
 else { float tk=floor(T*22.); float t=u*7.,i=floor(t); float y=mix(h1(i+tk)-.5,h1(i+1.+tk)-.5,fract(t))*1.3; float w=.2*env; lay(cM*1.2,ln2(v-y,w)); lay(cK*2.,ln2(v-y,w*.35)); }
 L*=vA; outFx(); }`.replace('void main', 'float ln2(float d,float w){ float a=fwidth(d); w=max(w,a*.5); return 1.-smoothstep(w-a*.6,w+a*.6,abs(d)); }\nvoid main');
