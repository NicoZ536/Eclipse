/**
 * Große gestochene Einzelformen der Bosskämpfe (Aschefürst, Herz der Eclipse): Krater, Flammenkrone, Druckwelle, Riss, Schwungbogen,
 * Lichtband, Strahlenkranz und die Tuscheschatten der vier anderen Bosse. Ein Shader, drei Stapel (unter den Zonen, über den Zonen, aufrecht),
 * damit höchstens drei Zeichenaufrufe; der Vorrat steht fest, je Bild wird nichts angelegt.
 */
import * as THREE from 'three';
import type { FxCtx } from './types';
import { InstMesh, PULL_GLSL, drawMaterial, palIndex, unitQuad, zoneUniforms, type Pal } from './zonesGl';

export const FORM = { crater: 0, crown: 1, beam: 2, shade: 3, wave: 4, crack: 5, corona: 6, arc: 7, spikes: 8 } as const;
export type Form = keyof typeof FORM;
export const SHADES = { hollow_stag: 0, fallen_guardian: 1, drowned_oracle: 2, ash_tyrant: 3 } as const;

/** iP: Mitte + Form · iU: halbe Querachse + Verlauf 0..1 · iV: halbe Hochachse + Zufall · iC: Farbe, a, b, Deckung */
const VERT = PULL_GLSL + /* glsl */`
attribute vec4 iP,iU,iV,iC; varying vec2 vU; flat varying vec4 vC; flat varying vec4 vI; flat varying vec2 vM;
void main(){ vU=position.xy*2.-1.; vC=iC; vI=vec4(iP.w,iU.w,iV.w,0.); vM=vec2(length(iU.xyz),length(iV.xyz)); gl_Position=fxPull(iP.xyz+iU.xyz*vU.x+iV.xyz*vU.y,iP.w>.5&&iP.w<3.5||iP.w>5.5?.3:.36); }`;
const FRAG = /* glsl */`
varying vec2 vU; flat varying vec4 vC; flat varying vec4 vI; flat varying vec2 vM;
vec3 cK,cM,cD; float t,sd; vec2 P;
float zig(float x,float s){ float i=floor(x),f=fract(x); return mix(h1(i+s),h1(i+1.+s),f)*2.-1.; }
float cap(vec2 p,vec2 a,vec2 b,float ra,float rb){ vec2 q=p-a,e=b-a; float h=clamp(dot(q,e)/dot(e,e),0.,1.); return length(q-e*h)-mix(ra,rb,h); }
vec2 rot(vec2 p,float a){ float s=sin(a),c=cos(a); return vec2(c*p.x-s*p.y,s*p.x+c*p.y); }
// Krater: Bruchkante mit Tusche auf der Schattenseite, innen Strichlagen statt Fläche, wenige geknickte Risse. Die Glut kühlt binnen einer Sekunde auf Striche aus. vC.y: 0 heiß, 1 kalt, 2 bleibt heiß · vC.z Lebensdauer
void crater(){
 float r=length(P),R=vM.x,a=pol(P); float keep=step(1.5,vC.y),cold=step(.5,vC.y)*(1.-keep),hot=max(keep,1.-smoothstep(.15,1.,t*vC.z))*(1.-cold),pop=smoothstep(0.,.05,t);
 vec2 u=P/max(r,.01); float e=R*.5*(.8+.42*nz(u*.13+sd)+.13*zig(a*17.+sd,sd))*pop,d=r-e,in_=inside(d); float n=5.+floor(h1(sd)*3.),k=a*n+sd+.34*zig(r*2.1,sd)+.12*zig(r*6.,sd+4.),id=floor(k); id=mod(id,n); float ex=R*(.55+.45*h1(id+sd*3.))*smoothstep(0.,.09,t),w=.075*(1.-r/ex)*step(r,ex)*step(e*.8,r),cr=abs(fract(k)-.5)/n*TAU*r;
 lay(uInk,(1.-smoothstep(w-gPx*.5,w+gPx*.6,cr))*step(.006,w)*.9); lay(cM*1.2,(1.-smoothstep(w*.4-gPx*.5,w*.4+gPx*.5,cr))*step(.02,w)*hot);
 lay(mix(uInk,cD,.35)*.8,in_*.5); float m=nz(P*.17+sd),dep=1.-r/max(e,.01); lay(uInk,engLines(P.x*.8+P.y*.5+.1*m,.4+.35*dep)*in_*.85); lay(uInk,engLines(P.y*.9-P.x*.4,.3*dep)*in_*.7);
 float q=m*.7+dep*.6-.75*(1.-hot),fw=fwidth(q)+.004,g=smoothstep(-fw,fw,q-.52)*in_*step(.01,hot); lay(cM*mix(.6,1.1,hot),g); lay(mix(cM,cK,.3)*1.2,smoothstep(-fw,fw,q-.95)*in_*step(.01,hot)); lay(uInk,engLines(P.x*.8+P.y*.5+.1*m,.62-.4*hot)*g*.9);
 float shd=dot(u,vec2(.5,-.86)); lay(uInk,ln(d,.03+.05*smoothstep(-.3,.9,shd))*step(.22-.5*shd,nz(u*.4+sd+3.))); L*=1.-smoothstep(.7,1.,t); }
// Flammenkrone: Zungen schießen fächerförmig hoch, reißen vom Boden ab und verlöschen in Tropfen
void crown(float sharp){
 vec2 p=vec2(P.x,P.y+vM.y); float H=vM.y*2.; p/=H; p.y+=.4; float r=length(p)/1.36,a=atan(p.x,p.y); float n=sharp>.5?15.:13.; float k=a/3.0*n+n*.5,id=floor(k),f=fract(k)-.5; float h=h1(id+sd*7.),up=smoothstep(0.,sharp>.5?.09:.16,t)*(1.-.0*t); float lean=.2*(h-.5);
 float mx=(.52+.46*h)*up*(1.-.42*smoothstep(.3,1.05,abs(a)))*(sharp>.5?1.:1.-.4*smoothstep(.45,1.,t)); if(sharp>.5) mx*=1.-smoothstep(.62,1.,t)*(.5+.5*h1(id+3.)); float y=r/max(mx,.01); f+=lean*y+(sharp>.5?0.:(.17*sin(y*5.5-uFxT*11.+id*2.3)+.07*sin(y*12.-uFxT*15.+id))*y*sqrt(y));
 float w=(sharp>.5?.42:.66)*pow(max(0.,1.-max(0.,y-.3)/.7),sharp>.5?1.:.85)*(sharp>.5?1.:mix(.75,1.,smoothstep(0.,.35,y))); float hollow=sharp>.5?0.:smoothstep(.42,1.,t)*(.55+.4*h1(id+9.));
 float s=abs(f)/max(w,.004); float aa=fwidth(s)*.8+.02; float body=(1.-smoothstep(1.-aa,1.+aa,s))*step(y,1.); float cut=nz(vec2(a*.5+sd,r*.9-uFxT*.25)); body*=step(hollow,y+.22*(cut-.5)); if(sharp<.5) body*=step(t*1.08-.25,cut*.9+.1*(1.-y)); body*=step(abs(a),1.5);
 // abgerissene Tropfen
 if(sharp<.5){ float q=smoothstep(.12,1.,t); vec2 c=vec2(sin((id-n*.5+.5)/n*3.),cos((id-n*.5+.5)/n*3.))*1.36*(mx+.12+.5*q*(.4+.6*h)); c.y-=q*q*.5; float dr=length((p-c)*vec2(1.2,.9))-.028*(1.-q)*(.5+h); body=max(body,1.-smoothstep(-.004,.004,dr)); s=min(s,.6); }
 if(body<=0.) return; lay(uInk,body); float in2=1.-smoothstep(.76-aa,.76+aa,s+.18*y);
 if(sharp>.5){ lay(mix(uInk,cD,.6),in2*body); lay(cM*1.5,(1.-smoothstep(.3-aa,.3+aa,abs(s*sign(f)-.45)))*body*step(.0,f)*step(y,.93)); lay(cK*1.6,step(.8,y)*in2*body*(1.-t)); }
 else { lay(mix(cM*1.15,mix(cM,cD,.6),clamp(t*.7+y*.35-.15,0.,1.)),in2*body); lay(mix(cM,cK,.55)*1.5,(1.-smoothstep(.62-aa,.62+aa,s+.45*y+t*.45))*body); lay(cK*1.8,(1.-smoothstep(.42-aa,.42+aa,s+.65*y+t*.8))*body); lay(uInk,iso(s*2.+y*2.4,.06)*step(.5,s)*body*.55); }
 L*=smoothstep(.38,.44,p.y-.05*nz(vec2(p.x*.7+sd,.3))); }
// Lichtband längs: schwarzer Kern, heller Saum, gezackte Tuschekante, laufende Splitter
void beam(){
 float x=(vU.y*.5+.5)*vM.y*2.,y=P.x,len=vM.y*2.,g=clamp(vC.y,0.,1.); float tk=floor(uFxT*17.); float w=vM.x*(.6+.12*sin(x*1.7-uFxT*21.))*smoothstep(0.,.7,x)*mix(.12,1.,g); float j=.1*zig(x*2.3-uFxT*26.,sd)+.07*zig(x*6.1+tk*3.7,sd+5.); float d=abs(y)-w-j*g*vM.x*1.6; float cut=step(x,len*vC.z);
 lay(uInk,inside(d-.09)*cut); lay(cM*1.55,inside(d)*cut); lay(cK*1.9,inside(d+vM.x*.16)*cut); lay(vec3(.012,.0,.03),inside(d+vM.x*.27)*cut);
 float st=engLines(x*.5-uFxT*7.,.3); lay(cM*1.2,st*inside(d+vM.x*.36)*step(.55,nz(vec2(x*.12-uFxT*1.4,y*.6+sd)))*cut); float tip=length(vec2(y,x-len*vC.z)); L*=mix(1.,smoothstep(0.,.4,x),.8); }
// Tuscheschatten: Bosse als Scherenschnitt; vC.y = Boss, vC.z = Schlagzeitpunkt
float stag(vec2 p,float g){ float leap=smoothstep(vC.z-.22,vC.z,t); p.y-=.12*sin(leap*3.14); p=rot(p-vec2(0.,.45),(.28-.5*leap)*step(.001,leap))+vec2(0.,.45); float d=cap(p,vec2(-.3,.47),vec2(.16,.5),.12,.15); d=min(d,cap(p,vec2(.2,.54),vec2(.4,.78),.1,.055)); d=min(d,cap(p,vec2(.4,.8),vec2(.56,.72),.055,.025)); float s=sin(g*1.4)*.12*(1.-leap)+leap*.2;
 d=min(d,cap(p,vec2(.2,.42),vec2(.3+s,.22),.05,.03)); d=min(d,cap(p,vec2(.3+s,.22),vec2(.26+s*2.,.02),.028,.016)); d=min(d,cap(p,vec2(.1,.42),vec2(.14-s*.4,.2),.05,.03)); d=min(d,cap(p,vec2(.14-s*.4,.2),vec2(.2-s,.02),.028,.016));
 d=min(d,cap(p,vec2(-.32,.44),vec2(-.42-s,.24),.065,.03)); d=min(d,cap(p,vec2(-.42-s,.24),vec2(-.4-s*1.6,.02),.028,.016)); d=min(d,cap(p,vec2(-.24,.42),vec2(-.26+s*.5,.22),.06,.03)); d=min(d,cap(p,vec2(-.26+s*.5,.22),vec2(-.34+s,.02),.028,.016));
 for(int i=0;i<2;i++){ float o=float(i)*.07; vec2 a=vec2(.38-o,.82),b=vec2(.26-o*1.6,1.0),c=vec2(.34-o*2.4,1.18); d=min(d,cap(p,a,b,.018,.014)); d=min(d,cap(p,b,c,.014,.004)); d=min(d,cap(p,b,b+vec2(-.14,.07),.012,.004)); d=min(d,cap(p,a,a+vec2(.1,.14),.014,.004)); d=min(d,cap(p,mix(b,c,.5),mix(b,c,.5)+vec2(.11,.06),.01,.003)); } return min(d,cap(p,vec2(-.4,.52),vec2(-.52,.4),.04,.008)); }
float guard_(vec2 p,float g){ float hit=smoothstep(vC.z-.1,vC.z,t),up=smoothstep(.08,vC.z*.7,t); float ln_=hit*.14; float d=cap(p,vec2(-.02+ln_*.5,.42),vec2(.02+ln_,.74),.13,.17); d=min(d,cap(p,vec2(.05+ln_,.94),vec2(.07+ln_,.9),.075,.06)); d=min(d,cap(p,vec2(-.07,.4),vec2(-.16-ln_*.6,.02),.085,.05)); d=min(d,cap(p,vec2(.06,.4),vec2(.17+ln_,.02),.085,.05)); d=min(d,cap(p,vec2(-.12,.74),vec2(-.3-.05*sin(g*2.),.12),.07,.14)); d=min(d,cap(p,vec2(.05+ln_,1.),vec2(-.1+ln_,1.1),.02,.004));
 vec2 h=vec2(.02+ln_,.8); float an=mix(mix(-.4,2.5,up),-.55,hit); vec2 dr=vec2(cos(an),sin(an)); vec2 e=h+dr*.24; d=min(d,cap(p,h,e,.06,.045)); d=min(d,cap(p,e-dr*.06,e+dr*.62,.03,.012)); vec2 q=vec2(-dr.y,dr.x); d=min(d,cap(p,e+q*.1,e-q*.1,.018,.018)); vec2 sh=p-vec2(.27+ln_,.52); return min(d,max(abs(sh.x)-.07-.05*sh.y,abs(sh.y)-.19)); }
float oracle(vec2 p,float g){ float up=smoothstep(.05,vC.z*.75,t); p.y-=.05+.02*sin(g*1.3); float d=cap(p,vec2(0.,.62),vec2(0.,.78),.12,.09); float w=.1+.2*pow(max(0.,1.-p.y/.62),1.2)+.025*sin(p.y*26.-g*3.)*(1.-p.y); d=min(d,max(abs(p.x+.03*sin(p.y*9.+g*2.)*(1.-p.y))-w,max(p.y-.64,.02+.05*sin(p.x*34.+g)-p.y))); d=min(d,cap(p,vec2(.01,.92),vec2(.03,.86),.085,.06)); d=min(d,cap(p,vec2(-.06,1.),vec2(-.14,1.1),.03,.004));
 float a=mix(-.9,1.1,up); vec2 e1=vec2(.1,.74)+vec2(cos(a),sin(a))*.26,e2=vec2(-.1,.74)+vec2(-cos(a),sin(a))*.26; d=min(d,cap(p,vec2(.1,.74),e1,.05,.03)); d=min(d,cap(p,vec2(-.1,.74),e2,.05,.03)); d=min(d,cap(p,e1,e1+vec2(.03,-.2),.06,.01)); d=min(d,cap(p,e2,e2+vec2(-.03,-.2),.06,.01)); float hl=abs(length(p-vec2(.0,.93))-.2)-.012; return min(d,max(hl,.86-p.y)); }
float tyrant(vec2 p,float g){ float hit=smoothstep(vC.z-.09,vC.z,t),up=smoothstep(.08,vC.z*.7,t); vec2 o=vec2(hit*.08,-hit*.12); vec2 q=p-o; float d=cap(q,vec2(.0,.36),vec2(.0,.66),.15,.2); d=min(d,cap(q,vec2(.03,.86),vec2(.05,.95),.075,.085)); d=min(d,cap(q,vec2(-.2,.74),vec2(-.27,.68),.13,.09)); d=min(d,cap(q,vec2(-.3,.66),vec2(-.34,.42),.065,.075)); d=min(d,cap(q,vec2(.2,.76),vec2(.25,.7),.12,.09)); d=min(d,cap(q,vec2(-.24,.84),vec2(-.33,.97),.03,.005)); d=min(d,cap(p,vec2(-.08,.3),vec2(-.15,.03),.1,.085)); d=min(d,cap(p,vec2(.08,.3),vec2(.16,.03),.1,.085)); for(int i=0;i<4;i++){ float o_=float(i)*.052; d=min(d,cap(q,vec2(-.03+o_,1.),vec2(-.055+o_*1.35,1.15-.03*abs(float(i)-1.5)),.022,.004)); }
 vec2 h=vec2(.1,.76)+o; float an=mix(mix(-.6,2.35,up),-.62,hit); vec2 dr=vec2(cos(an),sin(an)),e=h+dr*.3; d=min(d,cap(p,h,e,.085,.07)); d=min(d,cap(p,e-dr*.1,e+dr*.42,.022,.022)); vec2 c=rot(p-(e+dr*.45),-an); return min(d,max(abs(c.x)-.115,abs(c.y)-.2)); }
void shade(){
 int k=int(vC.y+.5); float S=1.28*(k==1?1.1:k==3?1.25:1.)/(vM.y*2.); vec2 p=vec2(P.x,P.y+vM.y)*S; float g=uFxT*4.+sd*9.; float d=k==0?stag(p,g):k==1?guard_(p,g):k==2?oracle(p,g):tyrant(p,g); vec2 eye=k==0?vec2(.45,.8):k==1?vec2(.1,.94):k==2?vec2(.05,.9):vec2(.085,.93);
 float px=gPx*S; float n=nz(p*.55+sd+vec2(0.,-uFxT*.05)); d+=(n-.5)*.035; float gone=smoothstep(.86,1.,t),come=smoothstep(0.,.12,t); float keep=step(p.y,come*1.4+.12*(n-.5))*step(gone*1.1,n+.15); float in_=(1.-smoothstep(-px,px,d))*keep;
 lay(cM*1.5,(1.-smoothstep(.014-px,.014+px,abs(d-.02)))*keep*.95); lay(uInk*.6,(1.-smoothstep(.01-px,.012+px,d))*keep); lay(mix(uInk,cD,.75),in_*engLines((p.x*.8+p.y)*vM.y*.9,.42)*.85*step(d,-.025)); lay(cM*.8,(1.-smoothstep(px,px*2.5,abs(d+.028)))*in_*step(.5,n)*.9);
 vec3 el=k==0?vec3(.55,1.,.45):k==1?vec3(.75,.9,1.):k==2?vec3(.2,.8,1.):vec3(1.,.45,.08); float ed=length((p-eye-(k==1||k==3?vec2(smoothstep(vC.z-.1,vC.z,t)*.1,-smoothstep(vC.z-.1,vC.z,t)*.08):vec2(0.)))*vec2(.8,1.5)); lay(el*2.4,(1.-smoothstep(.016,.022,ed))*keep); 
 if(k==3){ float f=length((p-vec2(.03+.08*smoothstep(vC.z-.09,vC.z,t),.56-.12*smoothstep(vC.z-.09,vC.z,t)))*vec2(1.,.8))-.075; lay(el*1.8,(1.-smoothstep(-px,px,f+.03*n))*keep); } }
// Druckwelle: niedriger, unregelmäßig aufgerissener Kamm aus Staub und Asche, zwei Töne mit Tusche, dahinter kurze Striche in Laufrichtung
void wave(){
 float r=length(P),R=vM.x; vec2 u=P/max(r,.01); float e=1.-pow(1.-min(1.,t*1.35),2.3),gone=smoothstep(.4,.95,t),n1=nz(u*(.3+R*.03)+sd),n2=nz(u*(.75+R*.06)+sd+5.),fr=R*mix(.18,.94,e)*(.93+.1*n1); float full=smoothstep(0.,.3,n1-mix(.3,.72,gone)),th=min(.42,R*.07+.12)*(.35+1.2*n2)*full*(1.-.4*gone),d=max(r-fr-.3*(n2-.5)*full,fr-th-r)+.02*(1.-full);
 lay(mix(cM,cD,.25),inside(d)*.92*step(.01,full)); lay(mix(cK,cM,.45),inside(max(d+.03,fr-th*.42-r))); lay(cD*.8,engLines(r*1.3+n2*.3,.4)*inside(d+.04)*step(r,fr-th*.42)*.8); lay(uInk,ln(d,.026)*.95*step(.03,full)); L*=smoothstep(0.,.08,full);
 float N=floor(22.+R*5.),k=pol(P)*N,id=mod(floor(k),N),h=h1(id+sd),x=abs(fract(k)-.5)/N*TAU*r,l=R*(.08+.2*h)*(1.-.6*gone),y=(fr-th*1.15-r)/max(l,.01); lay(uInk,(1.-smoothstep(.02*(1.-y)-gPx*.4,.02*(1.-y)+gPx*.6,x))*step(0.,y)*step(y,1.)*step(.52+.4*gone,h)*.75); L*=1.-smoothstep(.8,1.,t); }
// Riss entlang einer Bahn: Zickzackspalt klafft von hinten nach vorn auf; vC.y = wie weit offen, vC.z = Länge aufgerissen
void crack(){
 float x=(vU.y*.5+.5)*vM.y*2.,len=vM.y*2.,W=vM.x; float chain=step(1.5,vC.z),front=chain>.5?len+9.:len*vC.z; x+=chain*max(vC.w-1.,0.); float o=clamp(vC.y,0.,1.)*(1.-smoothstep(.55,1.,t)); float c=W*(.34*zig(x*.85,sd)+.13*zig(x*2.7,sd+4.)); float w=W*mix(.05,.46,o)*(.62+.38*h1(floor(x*1.7)+sd))*(1.+.3*zig(x*3.6,sd+8.))*(chain>.5?1.:smoothstep(0.,.5,x)*smoothstep(0.,min(1.4,len*.3),front-x)); if(chain>.5) front=1e5; float y=P.x-c,d=abs(y)-w; float in_=inside(d)*step(x,front);
 // Schollenkanten: helle Lippe auf der Lichtseite, Tusche außen
 lay(uInk,inside(d-.05-.1*o*W)*step(x,front)); lay(uPaper*.62,ln(d-.05*W-.03,.022+.03*o)*step(y,0.)*step(x,front)*o); lay(uInk*.7,in_);
 float m=nz(vec2(P.x*.25+sd,x*.16-uFxT*.13)); float dep=clamp(-d/max(w,.02),0.,1.); lay(mix(cM*.75,cM*1.35,m),inside(d+.2*w)*step(x,front)*o); lay(cK*1.6,step(.42,dep*m+.12*o)*step(x,front)*o*in_); lay(uInk,iso(m*5.,.09)*in_*step(dep,.75)*.8);
 // Seitenäste
 float bx=x*.75+.5,bi=floor(bx),s=h1(bi+sd)>.5?1.:-1.; float by=(P.x-c)*s; float bl=W*.62*h1(bi+sd+2.)*o; float bd=abs(fract(bx)-.5-by*.35)/.75-.07*(1.-by/max(bl,.01)); lay(uInk,inside(bd)*step(0.,by)*step(by,bl)*step(x,front)); }
// Strahlenkranz hinter der eigenen Scheibe: gestochene Strichstrahlen verschiedener Länge, kein Ring
void corona(){
 float r=length(vU)*vM.x,R=vM.x*.66,n=54.,k=pol(vU)*n+uFxT*.25,id=mod(floor(k),n),h=h1(id+3.),on=clamp(vC.y,0.,1.)*(1.-smoothstep(.55,1.,t))*smoothstep(0.,.12,t); float ex=R+(vM.x-R)*(.22+.78*h*h)*(.86+.14*sin(uFxT*3.+id*2.))*on,y=clamp((r-R*.8)/max(ex-R*.8,.01),0.,1.),x=abs(fract(k)-.5)/n*TAU*r; float w=.055*(1.-y)*(.6+.7*h); 
 float in_=step(R*.8,r)*step(r,ex); lay(uInk,(1.-smoothstep(w+.022-gPx*.5,w+.022+gPx*.5,x))*in_); lay(mix(cM,cK,.35)*1.35,(1.-smoothstep(w-gPx*.5,w+gPx*.5,x))*in_*step(.004,w)); }
// Schwungbogen von vC.y nach vC.z (Winkel ab Querachse Hoch): Kopf eilt voraus, der Schweif holt auf
void arc_(){
 float r=length(vU),a=atan(vU.x,vU.y); float A=vC.y,B=vC.z,dir=sign(B-A); float head=mix(A,B,smoothstep(0.,.34,t)),tail=mix(A,B,smoothstep(.12,1.,t)); float q=mod((a-tail)*dir,TAU)/max(.001,abs(head-tail)); if(q>1.) return; float w=.27*pow(q,.8)*(1.-pow(smoothstep(.82,1.,q),2.)); float R=.97+.006*sin(a*9.+sd); float o=r-R,i=R-w-r+w*.22*zig(a*26.,sd+3.)*(1.-q*.6); float d=max(o,i)*vM.x; 
 lay(uInk,inside(d-.05)); lay(cM*1.25,inside(d+.05)); lay(cK*1.8,inside(max(o*vM.x+.1,(R-w*.45-r)*vM.x))*step(.35,q)); lay(uInk,iso((R-r)*vM.x*1.7,.07)*inside(d+.05)*step(q,.85)*.7); L*=1.-smoothstep(.8,1.,t); }
void main(){ t=vI.y; sd=vI.z; P=vU*vM; metric(P); cK=pal(vC.x,0); cM=pal(vC.x,1); cD=pal(vC.x,2); int k=int(vI.x+.5);
 if(k==0) crater(); else if(k==1) crown(0.); else if(k==2) beam(); else if(k==3) shade(); else if(k==4) wave(); else if(k==5) crack(); else if(k==6) corona(); else if(k==7) arc_(); else crown(1.); L*=min(vC.w,1.); outFx(); }`;

export interface FormSpec {
  form: Form; x: number; y?: number; z: number; /** halbe Breite und halbe Höhe in Metern; aufrechte Formen stehen mit dem Fuß auf y */ w: number; h?: number; life: number; delay?: number; pal: Pal; seed?: number; a?: number; b?: number; alpha?: number;
  /** ground = flach, Hochachse zeigt nach `dir` · bill = zum Betrachter, Fuß unten · face = zum Betrachter, Mitte · swing = Ebene aus `dir` und Hochachse · flat = waagerecht in Höhe y */ on?: 'ground' | 'bill' | 'face' | 'swing' | 'flat'; dir?: number; /** über den Zonen statt darunter */ over?: boolean; /** gespiegelt */ flip?: boolean;
}
export interface Item extends Required<Omit<FormSpec, 'delay'>> { t0: number }
const KEYS = ['iP', 'iU', 'iV', 'iC'];
export class BossShapes {
  private items: Item[] = []; private n = 0; private now = 0; private low: InstMesh; private high: InstMesh; private tall: InstMesh; private right = new THREE.Vector3(1, 0, 0); private up = new THREE.Vector3(0, 1, 0); private back = new THREE.Vector3(); private held: Item[] = []; private nh = 0; private mat: THREE.ShaderMaterial;
  constructor(private ctx: FxCtx, private time: THREE.IUniform<number>) {
    const m = (this.mat = drawMaterial(zoneUniforms(ctx, time), VERT, FRAG)); this.low = new InstMesh(ctx.scene, unitQuad(), m, 24, KEYS, 1.5); this.high = new InstMesh(ctx.scene, unitQuad(), m, 80, KEYS, 2.5); this.tall = new InstMesh(ctx.scene, unitQuad(), m, 72, KEYS, 6);
    const blank = (): Item => ({ form: 'crown', x: 0, y: 0, z: 0, w: 1, h: 1, life: 1, pal: 'fire', seed: 0, a: 0, b: 0, alpha: 1, on: 'ground', dir: 0, over: false, flip: false, t0: 0 }); for (let i = 0; i < 112; i++) this.items.push(blank()); for (let i = 0; i < 56; i++) this.held.push(blank());
  }
  private fill(i: Item, s: FormSpec) { i.form = s.form; i.x = s.x; i.y = s.y ?? this.ctx.heightAt(s.x, s.z) + 0.04; i.z = s.z; i.w = s.w; i.h = s.h ?? s.w; i.life = s.life; i.pal = s.form === 'wave' && s.pal === 'fire' ? 'grit' : s.pal; i.seed = s.seed ?? (this.now * 7.31 + s.x * 1.7 + s.z) % 10; i.a = s.a ?? 0; i.b = s.form === 'crater' ? s.life : s.b ?? 0; i.alpha = s.alpha ?? 1; i.on = s.on ?? 'ground'; i.dir = s.dir ?? 0; i.over = !!s.over; i.flip = !!s.flip; i.t0 = this.now + (s.delay ?? 0); }
  /** Form mit eigenem Verlauf; ist der Vorrat voll, entfällt sie */
  add(s: FormSpec) { if (this.n < this.items.length) this.fill(this.items[this.n++]!, s); }
  /** nächster Platz für Formen, die nur für das laufende Bild gelten; der Aufrufer setzt die Felder, `life` = Verlauf 0..1. Voller Vorrat: letzter Platz */
  hold(form: Form, pal: Pal, on: Item['on'], x: number, y: number, z: number, w: number, h: number, life = 0.5): Item { const i = this.held[Math.min(this.nh, this.held.length - 1)]!; if (this.nh < this.held.length) this.nh++; i.form = form; i.pal = pal; i.on = on; i.x = x; i.y = y; i.z = z; i.w = w; i.h = h; i.life = life; i.seed = 0; i.a = 1; i.b = 0; i.alpha = 1; i.dir = 0; i.over = false; i.flip = false; return i; }
  floor(x: number, z: number) { return this.ctx.heightAt(x, z) + 0.04; }
  private put(i: Item, t: number) {
    const m = i.on === 'ground' ? (i.over ? this.high : this.low) : this.tall, o = m.push(); if (o < 0) return; const d = m.data, sn = Math.sin(i.dir), cs = Math.cos(i.dir), f = i.flip ? -1 : 1; let y = i.y; d[o + 3] = FORM[i.form]; d[o + 7] = t; d[o + 11] = i.seed; d[o + 12] = palIndex(i.pal); d[o + 13] = i.a; d[o + 14] = i.b; d[o + 15] = i.alpha; let x = i.x, z = i.z;
    if (i.on === 'ground' || i.on === 'flat') { d[o + 4] = cs * i.w * f; d[o + 5] = 0; d[o + 6] = -sn * i.w * f; d[o + 8] = sn * i.h; d[o + 9] = 0; d[o + 10] = cs * i.h; }
    else if (i.on === 'swing') { d[o + 4] = sn * i.w; d[o + 5] = 0; d[o + 6] = cs * i.w; d[o + 8] = 0; d[o + 9] = i.h; d[o + 10] = 0; }
    else { const r = this.right, u = this.up; d[o + 4] = r.x * i.w * f; d[o + 5] = r.y * i.w * f; d[o + 6] = r.z * i.w * f; d[o + 8] = u.x * i.h; d[o + 9] = u.y * i.h; d[o + 10] = u.z * i.h; if (i.on === 'bill') { x += u.x * i.h; y += u.y * i.h; z += u.z * i.h; } else if (i.form === 'corona') { const b = this.back; x -= b.x * 1.7; y -= b.y * 1.7; z -= b.z * 1.7; } } // der Kranz liegt hinter der Scheibe
    d[o] = x; d[o + 1] = y; d[o + 2] = z;
  }
  update(dt: number, cam: THREE.Camera) {
    this.now += dt; this.time.value = this.now; const e = cam.matrixWorld.elements; this.right.set(e[0]!, e[1]!, e[2]!); this.up.set(e[4]! * 0.55, e[5]! * 0.55 + 1, e[6]! * 0.55).normalize(); this.back.set(e[8]!, e[9]!, e[10]!); this.low.begin(); this.high.begin(); this.tall.begin();
    for (let i = 0; i < this.n; ) { const q = this.items[i]!, t = (this.now - q.t0) / q.life; if (t >= 1) { this.items[i] = this.items[--this.n]!; this.items[this.n] = q; continue; } if (t >= 0) this.put(q, t); i++; }
    for (let i = 0; i < this.nh; i++) this.put(this.held[i]!, this.held[i]!.life); this.nh = 0; this.low.end(); this.high.end(); this.tall.end();
  }
  get count() { return this.n; }
  reset() { this.n = 0; this.nh = 0; this.low.begin(); this.low.end(); this.high.begin(); this.high.end(); this.tall.begin(); this.tall.end(); }
  dispose() { this.low.dispose(); this.high.dispose(); this.tall.dispose(); this.mat.dispose(); }
}
