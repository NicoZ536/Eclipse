import * as THREE from 'three';
import { GROUND } from '../../contracts/ids';
import { STAGES_READY } from '../../data/stages';
import { finishSteps, type Steps } from '../figures/core/tables';
import { linked } from './warm';

/** Kachelbares Rauschen: alle Funktionen sind periodisch über p∈[0,1). */
const NOISE = /* glsl */`
precision highp float; varying vec2 vUv; uniform float uLayer; out vec4 o;
float h1(vec2 p){ p=fract(p*vec2(.1031,.11369)); p+=dot(p,p.yx+33.33); return fract((p.x+p.y)*p.y*7.3); }
vec2 h2(vec2 p){ return vec2(h1(p+3.1),h1(p+71.7)); }
float pn(vec2 p,float per){ p*=per; vec2 i=floor(p),f=fract(p); f=f*f*f*(f*(f*6.-15.)+10.); 
 return mix(mix(h1(mod(i,per)),h1(mod(i+vec2(1,0),per)),f.x),mix(h1(mod(i+vec2(0,1),per)),h1(mod(i+1.,per)),f.x),f.y); }
float pn2(vec2 p,vec2 per){ p*=per; vec2 i=floor(p),f=fract(p); f=f*f*(3.-2.*f); 
 return mix(mix(h1(mod(i,per)),h1(mod(i+vec2(1,0),per)),f.x),mix(h1(mod(i+vec2(0,1),per)),h1(mod(i+1.,per)),f.x),f.y); }
float fb(vec2 p,float per,int n){ float a=.5,s=0.,t=0.; for(int i=0;i<n;i++){ s+=a*pn(p+float(i)*.137,per); t+=a; a*=.5; per*=2.; } return s/t; }
/** x = Abstand zur Zellkante, y = Zellzufall, z = Abstand zum Punkt */
vec3 vor(vec2 p,float per,float j){ p*=per; vec2 i=floor(p),f=fract(p); float d=9.,d2=9.; vec2 id,mr;
 for(int y=-1;y<=1;y++)for(int x=-1;x<=1;x++){ vec2 g=vec2(x,y),r=g+mix(vec2(.5),h2(mod(i+g,per)),j)-f; float l=dot(r,r); if(l<d){d=l;mr=r;id=mod(i+g,per);} }
 for(int y=-2;y<=2;y++)for(int x=-2;x<=2;x++){ vec2 g=vec2(x,y),r=g+mix(vec2(.5),h2(mod(i+g,per)),j)-f; if(dot(mr-r,mr-r)>1e-5)d2=min(d2,dot(.5*(mr+r),normalize(r-mr))); }
 return vec3(d2,h1(id+5.),sqrt(d)); }
`;
const DETAIL = NOISE + /* glsl */`
void main(){ vec2 p=vUv; float pits=smoothstep(.55,.85,fb(p,48.,3));
 float r=clamp(.5+(fb(p,10.,5)-.5)*1.5-pits*.35,0.,1.);
 vec2 w=p+vec2(fb(p,8.,3),fb(p+.4,8.,3))*.05; float cr=1.-smoothstep(0.,.045,vor(w,5.,1.).x); cr*=smoothstep(.42,.6,fb(p+.2,6.,2));
 float st=pn2(p+vec2(fb(p,5.,2)*.05,0.),vec2(46.,5.)); st=mix(st,pn2(p+.3,vec2(110.,9.)),.4); st=mix(st,pn2(p,vec2(18.,3.)),.3);
 o=vec4(r,cr,st,fb(p,4.,4)); }`;
/**
 * Höhe und Maske je Bodenart. Der Übersetzer setzt jeden Aufruf von `H` ganz ein: Dreimal aufgerufen, mit allen Böden des Grundspiels auch im Programm der Etappen, hielt das die Seite mitten im Film an.
 * Darum steht `H` nur einmal da, in einer Schleife, deren Ende erst die Grafikkarte erfährt (`uOne` ist immer 1, sonst rollte der Übersetzer sie wieder aus), und jede Gruppe enthält nur ihre Böden.
 */
const GROUND_GLSL = NOISE + /* glsl */`uniform int uOne;
/** gerundete Steine: Kuppelhöhe 0..1, y = Zufall */ vec2 peb(vec2 p,float per,float keep){ vec3 v=vor(p,per,.8); float r=mix(.2,.42,h1(vec2(v.y*91.,7.))); return vec2(sqrt(max(0.,1.-pow(v.z/r,2.)))*step(keep,v.y),v.y); }
#ifdef SPAET
/** wie vor, mit ungleicher Zellzahl je Achse: gestreckte Schollen; nur Abstand zur Kante */
float vorS(vec2 p,vec2 per){ p*=per; vec2 i=floor(p),f=fract(p),mr; float d=9.,d2=9.;
 for(int y=-1;y<=1;y++)for(int x=-1;x<=1;x++){ vec2 g=vec2(x,y),r=g+h2(mod(i+g,per))-f; float l=dot(r,r); if(l<d){d=l;mr=r;} }
 for(int y=-2;y<=2;y++)for(int x=-2;x<=2;x++){ vec2 g=vec2(x,y),r=g+h2(mod(i+g,per))-f; if(dot(mr-r,mr-r)>1e-5)d2=min(d2,dot(.5*(mr+r),normalize(r-mr))); } return d2; }
/** Spur aus versetzten Tritten, 0,5 = Rand des Abdrucks; Maße für eine Kachel von 10 m */
float trail(vec2 p,vec2 o,float a,float bend,int n){ float m=0.; for(int i=0;i<n;i++){ vec2 d=vec2(cos(a),sin(a)),q=p-o-vec2(-d.y,d.x)*(i%2==0?.011:-.011)-.5; q=fract(q)-.5; vec2 e=vec2(dot(q,d)/.0165,dot(q,vec2(-d.y,d.x))/(.0066+.0016*step(0.,dot(q,d)))); m=max(m,clamp(1.5-length(e),0.,1.)); o+=d*(.058+.01*h1(o)); a+=bend*(h1(o+3.)-.25); } return m; }
#endif
vec2 H(vec2 p){ /* x Höhe/Ton, y Maske */ float n=fb(p,8.,5);
#ifndef SPAET
 if(uLayer<.5){ float s=0.; for(int k=0;k<3;k++){ float fk=float(k); vec2 q=p+fk*.31; float a=k==0?0.:1.; vec2 w=vec2(fb(q,10.,2),fb(q+.5,10.,2))*.09; vec2 e=q+w; s=max(s,(k==0?pn2(e,vec2(120.,26.)):k==1?pn2(e,vec2(30.,110.)):pn2(vec2(e.x+e.y,e.y),vec2(100.,30.)))*(.55+.6*pn(q,14.))); } return vec2(s*.75+n*.35,smoothstep(.62,.8,fb(p+.7,12.,3))); }
 if(uLayer<1.5){ vec2 w=p+n*.02; vec2 a=peb(w,20.,.72),b=peb(w+.37,44.,.6); float rut=.5+.5*sin((p.x+fb(p,4.,3)*.25)*6.2832*3.); float tr=fb(p+.2,16.,3); return vec2(clamp(.22+n*.5+(tr-.5)*.35+rut*.08+a.x*.34*(.6+.4*a.y)+b.x*.2,0.,1.),a.x*.45*step(.86,a.y)); }
 if(uLayer<2.5){ vec2 w=p+vec2(fb(p,12.,2),fb(p+.3,12.,2))*.018; vec3 v=vor(w,6.,.85); float e=smoothstep(.015,.075,v.x+(n-.5)*.05); float cr=1.-smoothstep(0.,.03,vor(w+.13,5.,1.).x); cr*=smoothstep(.5,.6,fb(p+.6,5.,2)); return vec2(e*(.45+v.y*.3+(n-.5)*.55-cr*.28),1.-e); }
 if(uLayer<3.5){ vec3 v=vor(p+n*.03,34.,1.); float s=smoothstep(.0,.3,v.x)*step(.8,v.y); float c=fb(p+.2,22.,3); return vec2(clamp(n*.7+c*.25+s*.35-.08,0.,1.),smoothstep(.55,.75,fb(p+.9,6.,3))); }
 if(uLayer<4.5){ float rp=.5+.5*sin((p.y+fb(p,5.,3)*.16)*6.2832*22.); vec2 a=peb(p+n*.02,14.,.74); vec2 b=peb(p+.3,34.,.8); return vec2(rp*.14+n*.55+a.x*.3+b.x*.16,a.x*.4); }
 if(uLayer<5.5){ /* Asche: vom Wind gelegte, abreißende Rippeln, Schlackekrümel, verwehte Kanten */ vec2 w=p+vec2(fb(p,5.,3),fb(p+.37,5.,3))*.11; float rp=abs(fract(w.y*17.+w.x*5.+fb(p,9.,2)*1.3)-.5)*2.; float br=smoothstep(.42,.62,fb(p+.21,14.,3)); float rip=smoothstep(.16,.02,rp)*br; vec2 a=peb(p+n*.01,38.,.8); vec2 b=peb(p+.41,64.,.72); float dune=fb(p+.6,6.,4); return vec2(clamp(.42+(dune-.5)*.5+(n-.5)*.3-rip*.42+a.x*.2+b.x*.12,0.,1.),smoothstep(.55,.72,fb(p+.35,9.,4))*.7); }
 if(uLayer<6.5){ /* verlegtes Pflaster: versetzte Reihen ungleich breiter Platten, leicht verzogen */ vec2 q=p+(vec2(fb(p,4.,2),fb(p+.4,4.,2))-.5)*.05; float R=7.,row=floor(q.y*R),fy=fract(q.y*R); float n1=5.,x=q.x*n1+h1(vec2(row,2.))*n1; float c=floor(x),fx=fract(x); float a0=(h1(vec2(mod(c,n1),row))-.5)*.62,a1=(h1(vec2(mod(c+1.,n1),row))-.5)*.62; if(fx<a0){ c-=1.; fx+=1.; a1=a0; a0=(h1(vec2(mod(c,n1),row))-.5)*.62; } else if(fx>1.+a1){ c+=1.; fx-=1.; a0=a1; a1=(h1(vec2(mod(c+1.,n1),row))-.5)*.62; } float id=h1(vec2(mod(c,n1),row+20.)); float chip=(fb(p+.1,26.,3)-.5)*.05; float d=min(min(fx-a0,1.+a1-fx)/n1,min(fy,1.-fy)/R)-chip*.12; float corner=length(max(vec2(.028)-vec2(min(fx-a0,1.+a1-fx)/n1,min(fy,1.-fy)/R),0.)); d=min(d,.028-corner); float e=smoothstep(.0035,.009,d); float cr=1.-smoothstep(0.,.02,vor(p+n*.03+id*.2,5.,1.).x); cr*=step(.6,id); float wear=fb(p+.3,20.,3); return vec2(e*(.5+id*.24+(n-.5)*.34+(wear-.5)*.2-cr*.3),1.-e); }
 if(uLayer<7.5){ vec2 w=p+vec2(fb(p,6.,4),fb(p+.4,6.,4))*.14; float r=abs(fb(w,7.,3)*2.-1.); float v=1.-smoothstep(.0,.035,r); float r2=1.-smoothstep(.0,.05,abs(fb(w+.3,15.,2)*2.-1.)); return vec2(clamp(n*.6+.1-v*.3+smoothstep(.06,.4,r)*.3,0.,1.),clamp(v*.9*smoothstep(.35,.65,fb(p+.5,5.,2))+r2*.16,0.,1.)); }
 if(uLayer<8.5){ vec3 v=vor(p+n*.05,20.,1.); float c=1.-v.z; vec3 v2=vor(p+.4+n*.04,46.,1.); float f=pn(p,130.); return vec2(clamp(c*.4+(1.-v2.z)*.22+f*.16+n*.3,0.,1.),.45*smoothstep(.55,.9,fb(p+.1,24.,4))); }
 if(uLayer<9.5){ vec2 w=p+vec2(fb(p,9.,3),fb(p+.2,9.,3))*.07; vec3 v=vor(w,8.,1.); vec3 v2=vor(w+.21,21.,1.); float c=1.-smoothstep(.0,.07,v.x); float c2=(1.-smoothstep(.0,.06,v2.x))*.45; float k=smoothstep(.02,.2,v.x); return vec2(k*(.35+n*.55+v.y*.15)-c2*.15,clamp(c+c2*step(.5,v.y),0.,1.)); }
 if(uLayer<10.5){ vec2 q=vec2(p.x*12.,p.y*3.); float row=floor(q.x); q.y+=h1(vec2(row,3.))*3.; float fx=abs(fract(q.x)-.5),fy=abs(fract(q.y)-.5); float gap=max(smoothstep(.44,.49,fx),smoothstep(.485,.497,fy)); float id=h1(vec2(row,mod(floor(q.y),3.))); float gr=pn2(p+vec2(fb(p,6.,2)*.02,id),vec2(110.,8.)); return vec2((1.-gap)*(.4+id*.3+(gr-.5)*.5),gap); }
#else
 if(uLayer>14.5){ /* Acker und Stoppelfeld: acht Furchen je Kachel, auf den Dämmen liegen Stoppeln und Halme längs der Reihe, dazwischen Erdschollen */ vec2 w=p+(vec2(fb(p,4.,3),fb(p+.37,4.,3))-.5)*.022; float y=w.y*8.,rg=.5-.5*cos(fract(y)*6.2832),top=smoothstep(.38,.75,rg),c=peb(w,30.,.4).x*(1.-top),st=smoothstep(.6,.7,pn2(w+.2,vec2(34.,120.)))*smoothstep(.3,.5,fb(p+.6,7.,3))*top; return vec2(clamp(.16+rg*.44+n*.3+c*.2-.12*smoothstep(.62,.74,pn2(w+.21,vec2(34.,120.)))*top,0.,1.),st); }
 if(uLayer<11.5){ /* Schnee: weiche Wehen, vom Wind gelegte, abreißende Rippen mit steiler Leeseite, wenige Tritte in der Maske */ vec2 w=p+(vec2(fb(p,4.,3),fb(p+.37,4.,3))-.5)*.17; float dune=fb(w+.6,3.,4),s=fract(w.y*24.+w.x*5.+fb(p,7.,2)*1.7),rip=smoothstep(0.,.7,s)*smoothstep(1.,.82,s),br=smoothstep(.47,.64,fb(p+.21,6.,3)); return vec2(clamp(.68+(dune-.5)*1.2+(rip-.6)*.3*br+(fb(p+.11,64.,2)-.5)*.1,0.,1.),max(trail(p,vec2(.12,.2),.5,.25,11),trail(p,vec2(.7,.55),2.2,-.22,8))); }
 if(uLayer>12.5&&uLayer<13.5){ /* Dünensand: lange Wellen, darauf vom Wind gelegte Rippeln mit flacher Luv- und steiler Leeseite; sie gabeln sich und laufen in glatten Mulden aus. Maske = Schattenstrich am Leehang */ vec2 w=p+(vec2(fb(p,3.,3),fb(p+.37,3.,3))-.5)*.22; float dune=fb(w+.6,3.,4),s=fract(w.y*25.+w.x*4.+fb(p,8.,2)*1.9),br=smoothstep(.34,.56,fb(p+.21,5.,3)),rip=smoothstep(0.,.76,s)*smoothstep(1.,.88,s); float th=.05+.07*fb(p+.43,12.,2);
  return vec2(clamp(.62+(dune-.5)*1.15+(rip-.6)*.34*br+(fb(p+.11,72.,2)-.5)*.12,0.,1.),smoothstep(th,th*.3,abs(s-.93))*br*smoothstep(.3,.5,fb(p+.66,16.,2))); }
 if(uLayer>13.5){ /* Versandete Platten: große, leicht verzogene Quader, der Wind hat Fugen und ganze Ecken zugeweht. Maske = Sand */ vec2 q=p+(vec2(fb(p,4.,2),fb(p+.4,4.,2))-.5)*.05; float R=5.,row=floor(q.y*R),fy=fract(q.y*R),n1=4.,x=q.x*n1+h1(vec2(row,2.))*n1,c=floor(x),fx=fract(x),a0=(h1(vec2(mod(c,n1),row))-.5)*.56,a1=(h1(vec2(mod(c+1.,n1),row))-.5)*.56; if(fx<a0){ c-=1.; fx+=1.; a1=a0; a0=(h1(vec2(mod(c,n1),row))-.5)*.56; } else if(fx>1.+a1){ c+=1.; fx-=1.; a0=a1; a1=(h1(vec2(mod(c+1.,n1),row))-.5)*.56; }
  float id=h1(vec2(mod(c,n1),row+20.)),d=min(min(fx-a0,1.+a1-fx)/n1,min(fy,1.-fy)/R)-(fb(p+.1,26.,3)-.5)*.012,e=smoothstep(.004,.012,d),cr=(1.-smoothstep(0.,.018,vor(p+n*.03+id*.2,5.,1.).x))*step(.55,id); float sd=fb(p+.55,5.,4)+smoothstep(.05,0.,d)*.16-id*.12,cov=smoothstep(.55,.58,sd+(fb(p+.7,30.,2)-.5)*.05); float s=fract(p.y*34.+p.x*5.+fb(p,8.,2)*1.7),rip=smoothstep(0.,.76,s)*smoothstep(1.,.88,s);
  return vec2(mix((.35+.65*e)*(.42+id*.26+(n-.5)*.36+(fb(p+.3,20.,3)-.5)*.2-cr*.3),clamp(.74+(rip-.6)*.2*smoothstep(.6,.67,sd)+(n-.5)*.3,0.,1.),cov),max(cov,(1.-e)*.8)); }
 /* Eis: große ruhige Schollen, abreißende Risse als Abstandsfeld (0,5 = Kante, der Boden schärft sie), matte Lichtstreifen, einzelne Schneeschleier */
 vec2 w=p+(vec2(fb(p,5.,3),fb(p+.4,5.,3))-.5)*.05; float m1=smoothstep(.4,.62,fb(p+.23,3.,3)),m2=smoothstep(.55,.7,fb(p+.71,4.,3)); float c1=clamp(1.-vorS(w,vec2(3.,2.))/(.004+.02*m1),0.,1.),c2=clamp(1.-vorS(w+.31,vec2(7.,6.))/(.003+.034*m2),0.,1.);
 float st=smoothstep(.6,.74,pn2(p+.13,vec2(3.,34.))*.6+pn2(p+.4,vec2(2.,13.))*.4),dust=smoothstep(.56,.8,fb(p+.52,5.,4)); return vec2(clamp(.44+(fb(p+.3,3.,3)-.5)*.5+st*.3*(1.-m1*.6)+dust*.22,0.,1.),max(c1*step(.02,m1),c2*step(.02,m2)*.96));
#endif
 return vec2(0.); }
void main(){ float e=1./512.,x=0.,y=0.; vec2 a=vec2(0.); for(int i=0;i<3*uOne;i++){ vec2 h=H(i==0?vUv:fract(vUv+(i==1?vec2(e,0):vec2(0,e)))); if(i==0) a=h; else if(i==1) x=h.x-a.x; else y=h.x-a.x; }
 float k=uLayer>14.5?3.:uLayer>10.5?uLayer<11.5?2.6:uLayer<12.5?1.:uLayer<13.5?2.4:3.:uLayer<.5||uLayer>6.5&&uLayer<8.5?2.2:3.2; vec2 n=clamp(-vec2(x,y)*k*2.,-1.,1.); o=vec4(n*.5+.5,clamp(a.x,0.,1.),clamp(a.y,0.,1.)); }`;
/** Sprites: Atlas mit 4 Spalten und SPRITE_ROWS Zeilen für Partikel im Stichstil. r = Kernglut 0..1, g = Tuschelinie 0..1, b = Ätzrauschen (Auflösen), a = Form. */
export const SPRITE_ROWS = 6;
const SPRITE = NOISE + /* glsl */`
float ln(float d,float w){ return 1.-smoothstep(w,w+.022,abs(d)); }
float seg(vec2 p,vec2 a,vec2 b){ vec2 q=p-a,e=b-a; return length(q-e*clamp(dot(q,e)/dot(e,e),0.,1.)); }
/** Flammenzunge: >0 innen; o Fuß, h Höhe, w Breite, b Biegung */
float tongue(vec2 p,vec2 o,float h,float w,float b){ float s=(p.y-o.y)/h; if(s<0.||s>1.) return -1.; float cx=o.x+b*(sin(s*3.4-.3)*.32+s*s*.5); return w*pow(s+.02,.42)*pow(1.-s,.85)*1.55-abs(p.x-cx); }
void main(){ vec2 g=vUv*vec2(4.,6.); float id=floor(g.x)+floor(g.y)*4.; vec2 f=fract(g),p=f*2.-1.; float r=length(p),a=atan(p.y,p.x),A=a/6.2832+.5,v=0.,c=0.,k=0.; vec2 q=(floor(g)+f*.98+.01)/4.; float edge=smoothstep(1.,.95,max(abs(p.x),abs(p.y))), grain=fb(q*1.3+.17,24.,4);
 if(id<.5){ /* Glimmen: fester Kern mit Strahlenkranz */ float n=28.,i=floor(A*n),w=abs(fract(A*n)-.5)*2.,L=.55+.42*h1(vec2(i,3.))*(mod(i,2.)<.5?1.:.6); float ray=smoothstep(.0,.12,(1.-w)*.55-max(0.,(r-.3)/(L-.3))*.5)*step(r,L); v=max(max(smoothstep(.33,.29,r),ray*smoothstep(.36,.4,r)*.9),pow(max(0.,1.-r),2.)*.4); c=smoothstep(.34,.2,r); }
 else if(id<1.5){ /* Rauchballen: gestaffelte Wölbungen, Kontur außen, innen nur Bögen und Schattenstriche */ float D=-1.;
  for(int i=0;i<6;i++){ vec3 b=i==0?vec3(-.16,.4,.36):i==1?vec3(.3,.26,.42):i==2?vec3(-.56,-.02,.32):i==3?vec3(.6,-.18,.3):i==4?vec3(-.24,-.3,.46):vec3(.28,-.34,.42); vec2 e=p-b.xy; float l=length(e)*(1.+.035*sin(atan(e.y,e.x)*5.+float(i)*2.)); float d=b.z-l; D=max(D,d); if(d<0.) continue; v=1.; vec2 n=e/b.z; k=(1.-smoothstep(.016,.04,d))*smoothstep(-.25,.35,dot(n,vec2(-.45,.89))); float sh=dot(n,vec2(.6,-.8)); k=max(k,smoothstep(.3,.45,sh)*smoothstep(.45,.6,abs(fract(l*11.)-.5)*2.)*.7); }
  k=max(k,1.-smoothstep(.02,.045,D)); v=smoothstep(0.,.025,D); c=0.; }
 else if(id<2.5){ /* Funkenstrich */ float w=.17*pow(max(0.,1.-abs(p.y)),.75)*(1.+.25*p.y); v=smoothstep(w,w-.05,abs(p.x)); c=smoothstep(w*.7,w*.2,abs(p.x)); }
 else if(id<3.5){ /* Stern: konkave Zacken */ vec2 e=abs(p); float d=.2-sqrt(e.x*e.y)*1.15-max(0.,max(e.x,e.y)-.72)*.5; vec2 e2=abs(vec2(p.x+p.y,p.x-p.y))*.7071/.62; d=max(d,(.17-sqrt(e2.x*e2.y)*1.15-max(0.,max(e2.x,e2.y)-.6)*.5)*.8); v=smoothstep(0.,.03,d); c=smoothstep(.04,.12,d); k=1.-smoothstep(.02,.045,d); k*=step(.16,r)*.85; }
 else if(id<4.5){ /* Ring: Doppellinie mit Strichkranz */ float n=48.,i=floor(A*n),w=abs(fract(A*n)-.5)*2.,L=.5+.25*h1(vec2(i,9.)); v=max(ln(r-.9,.03),ln(r-.79,.008)); v=max(v,step(L,r)*step(r,.88)*smoothstep(.0,.2,(r-L)/(.9-L)*.75-w)); c=ln(r-.9,.012); }
 else if(id<5.5){ /* Blatt */ float w=.44*(1.-p.y*p.y)*(1.-.35*p.y),d=w-abs(p.x+.1*p.y*p.y); v=smoothstep(0.,.03,d); k=max(1.-smoothstep(.02,.05,d),ln(p.x+.1*p.y*p.y,.014)); k=max(k,step(.65,abs(fract((p.y*1.3-abs(p.x))*5.)-.5)*2.)*step(0.,p.x)*.6); }
 else if(id<6.5){ /* Splitter: geschliffene Facetten */ vec2 e=vec2(p.x+.08*p.y,p.y); float d=.92-abs(e.x)*(e.y>.2?2.1:1.5)-abs(e.y); v=smoothstep(0.,.03,d); float m=e.x-.12+e.y*.16; c=smoothstep(.02,-.02,m)*.75; k=max(1.-smoothstep(.035,.07,d),ln(m,.012)); k=max(k,step(.06,m)*step(.6,abs(fract(e.y*7.+e.x*3.)-.5)*2.)*.6); }
 else if(id<7.5){ /* Flamme: drei Zungen mit Konturlinie */ vec2 e=p; float d=max(tongue(e,vec2(-.05,-.96),1.9,.36,.55),max(tongue(e,vec2(-.34,-.86),1.15,.2,-.5),tongue(e,vec2(.33,-.88),1.3,.2,.45))); d=max(d,.3-length((p-vec2(0.,-.62))*vec2(.62,1.))); v=smoothstep(0.,.03,d); k=1.-smoothstep(.03,.055,d); float i=tongue(e,vec2(-.02,-.86),1.25,.2,.42); c=smoothstep(.0,.05,i); k=max(k,ln(d-.13,.01)*step(.05,p.y+.5+.4*sin(p.x*9.))*.8*(1.-c)); }
 else if(id<8.5){ /* Aufschlag: gestochener Strahlenkranz */ float n=22.,j=A*n,i=floor(j),h=h1(vec2(i,5.)),L=mix(.42,.98,h*h*.6+.4*step(.55,h1(vec2(i,8.)))),w=abs(fract(j)-.5-(h-.5)*.2)*2.; float t=(r-.16)/(L-.16); v=smoothstep(.0,.1,(1.-t)*.8*smoothstep(0.,.25,t+.12)-w)*step(.14,r); c=smoothstep(.5,.0,t)*smoothstep(.4,.1,w); }
 else if(id<9.5){ /* Blitz: gezackt mit Seitenast */ float d=9.; vec2 z=vec2(0.,1.); for(int i=1;i<=7;i++){ float t=float(i)/7.; vec2 e=vec2((h1(vec2(float(i),2.3))-.5)*.75*sin(t*3.1416),1.-2.*t); d=min(d,seg(p,z,e)-.045*(1.-t*.55)); if(i==3||i==5) d=min(d,seg(p,e,e+vec2(i==3?.42:-.4,-.34))-.018); z=e; } v=smoothstep(.045,.02,d); c=smoothstep(0.,-.02,d); k=smoothstep(.015,.03,d); }
 else if(id<10.5){ /* Runenkreis */ float n=9.,i=floor(A*n); vec2 e=vec2((fract(A*n)-.5)*1.3,(r-.74)*3.6); float gl=min(seg(e,vec2(-.1,-.3),vec2(-.1,.3)),min(seg(e,vec2(-.1,h1(vec2(i,1.))*.6-.3),vec2(.16,h1(vec2(i,2.))*.6-.3)),seg(e,vec2(.16,h1(vec2(i,2.))*.6-.3),vec2(-.1,h1(vec2(i,4.))*.6-.3)))); v=max(max(ln(r-.93,.022),ln(r-.55,.014)),smoothstep(.075,.04,gl)); float T=max(-p.y-.24,abs(p.x)*.866+p.y*.5-.24); v=max(v,max(ln(T,.014)*step(r,.55),ln(max(p.y-.24,abs(p.x)*.866-p.y*.5-.24),.014)*step(r,.55))); c=v*.4; }
 else if(id<11.5){ /* Tuscheklecks mit Spritzern */ float n=9.,i=floor(A*n),h=h1(vec2(i,6.)),w=(fract(A*n)-.5)*2.; float R=.4+.05*sin(a*5.+1.)+.42*h*pow(max(0.,1.-abs(w)*1.3),3.); float d=R-r; vec2 dr=vec2(cos((i+.5)/n*6.2832-3.1416),sin((i+.5)/n*6.2832-3.1416)); d=max(d,.035+.05*h-length(p-dr*(.72+.2*h))); v=smoothstep(0.,.03,d); c=smoothstep(.03,.0,length(p-vec2(-.12,.16))-.07)*.8; k=1.-smoothstep(.015,.04,d); k*=.8; }
 else if(id<12.5){ /* Blase */ v=max(smoothstep(.72,.69,r)*.32,ln(r-.66,.035)); c=max(ln(length(p)-.46,.03)*step(.3,p.y)*step(p.x,.05),smoothstep(.1,.07,length(p-vec2(.2,-.3)))); v=max(v,c); k=ln(r-.71,.018); }
 else if(id<13.5){ /* Aschefetzen */ float w=.16*(1.-p.y*p.y),x=p.x+sin(p.y*3.4)*.2; v=smoothstep(w,w-.04,abs(x)); k=smoothstep(w-.09,w-.05,abs(x))*.8*step(x,0.); }
 else if(id<14.5) v=pow(max(0.,1.-r),1.25); /* weicher Hof, nur als Lichtpfütze */
 else if(id<15.5) { /* Risse */ float d=9.; for(int i=0;i<7;i++){ float t=float(i)/7.*6.2832+h1(vec2(float(i),7.))*.6; vec2 z=vec2(0.); float L=.55+.4*h1(vec2(float(i),9.)); for(int j=1;j<=4;j++){ float s=float(j)/4.; float an=t+(h1(vec2(float(i*5+j),3.))-.5)*.7; vec2 e=vec2(cos(an),sin(an))*L*s; d=min(d,seg(p,z,e)-.05*(1.-s*.85)); if(j==2) d=min(d,seg(p,e,e+vec2(cos(an+.8),sin(an+.8))*.24)-.012); z=e; } } v=smoothstep(.03,.0,d); c=smoothstep(-.005,-.03,d); k=smoothstep(-.015,.01,d); }
 else if(id<16.5){ /* Hieb: Sichelschnitt mit heller Schneide, Tuscherücken und zwei Begleitstrichen */ float y=p.y,cx=.3*(1.-y*y)-.04,w=.25*pow(max(0.,1.-y*y),1.35),d=w-abs(p.x-cx); v=smoothstep(0.,.02,d); c=smoothstep(-.03,.03,p.x-cx+w*.35); k=(1.-smoothstep(.022,.045,d))*step(p.x,cx)+smoothstep(.02,-.02,p.x-cx+w*.35)*smoothstep(.42,.6,abs(fract(y*9.+p.x*3.)-.5)*2.)*.85; float l=max(ln(p.x-cx+.33,.012+.012*(1.-abs(y)))*step(abs(y+.05),.62),ln(p.x-cx+.47,.012)*step(abs(y-.1),.34)); v=max(v,l); k=max(k,l); }
 else if(id<17.5){ /* Wucht: gezackter Stern mit Kontur, Schattenstrichen und hellem Kern */ float n=11.,j=A*n,i=floor(j),h=h1(vec2(i,4.)),R=mix(mix(.66,.99,h),.34,pow(abs(fract(j)-.5)*2.,.55)),d=(R-r)*.45; v=smoothstep(0.,.025,d); k=1.-smoothstep(.02,.04,d); float s=step(.1,p.x*.6-p.y*.8); k=max(k,smoothstep(.45,.6,abs(fract(A*n*5.)-.5)*2.)*step(.3,r)*s*.8); c=smoothstep(.36,.22,r+.05*sin(a*n))*(1.-s*.5); }
 else if(id<18.5){ /* Schild: Wappenform, doppelte Kante, Buckel, eine Hälfte schraffiert */ float y=p.y,w=y>.05?.7:.7*sqrt(max(0.,1.-pow((.05-y)/.98,1.7))),d=min((w-abs(p.x))*.9,.84+.07*cos(p.x*4.5)-y); v=smoothstep(0.,.025,d); k=1.-smoothstep(.045,.07,d); k=max(k,ln(d-.15,.01)); float b=length(p-vec2(0.,.18)); k=max(k,ln(b-.2,.016)); k=max(k,step(.02,p.x)*step(.17,d)*step(.24,b)*smoothstep(.5,.62,abs(fract((p.y+p.x*.5)*8.)-.5)*2.)*.75); c=max(smoothstep(.17,.13,b),step(p.x,-.03)*step(.17,d)*step(.24,b)*.7); }
 else if(id<19.5){ /* Krallen: drei gebogene Risse */ for(int i=0;i<3;i++){ float fi=float(i)-1.,y=p.y+fi*.08,L=.94-abs(fi)*.16; float cx=fi*.46+.16*(1.-y*y)-.06,w=.135*pow(max(0.,1.-abs(y)/L),.7)*(1.+.3*y),d=w-abs(p.x-cx); v=max(v,smoothstep(0.,.02,d)); if(d>0.){ k=(1.-smoothstep(.02,.042,d)); c=smoothstep(.05,.09,d); } } }
 else if(id<20.5){ /* Windwirbel: drei offene Bögen, die zum Ende spitz auslaufen */ for(int i=0;i<3;i++){ float fi=float(i),R=.88-fi*.21,s=fract(A+.1+fi*.17),L=.68-fi*.12,t=s/L; if(t<1.){ float w=.095*pow(t,.8)*smoothstep(1.,.8,t),d=w-abs(r-R+t*.09); v=max(v,smoothstep(0.,.015,d)); k=max(k,smoothstep(0.,.02,r-R+t*.09+w*.15)*step(0.,d)); } } c=(1.-k)*v*.5; }
 else if(id<21.5){ /* Heilkreuz aus vier Blättern */ vec2 e=abs(p.x)>abs(p.y)?p.yx:p; float y=abs(e.y),t=clamp((y-.08)/.86,0.,1.),w=.3*sin(3.1416*pow(t,.8)),d=min(w-abs(e.x),(y-.06)); v=smoothstep(0.,.025,d); k=1.-smoothstep(.03,.055,d); k=max(k,ln(e.x,.012)*step(t,.82)); k=max(k,step(.03,e.x*sign(e.y))*smoothstep(.55,.68,abs(fract((y-abs(e.x)*.8)*8.)-.5)*2.)*.7); c=step(e.x*sign(e.y),-.03)*.65*v; float b=smoothstep(.12,.095,r); v=max(v,b); k=mix(k,ln(r-.1,.014),b); c=max(c,b); }
 else if(id<22.5){ /* Sonne: Scheibe mit Sparren, abwechselnd lange und kurze Zacken */ float n=14.,j=A*n+.5,i=floor(j),L=mod(i,2.)<.5?.97:.74,w=abs(fract(j)-.5)*2.; float d=min((L-r)*.5-w*.3*(r-.12)+.012,r-.46); float D=max(d,.38-r); v=smoothstep(0.,.02,D); k=1.-smoothstep(.022,.042,D); float q=p.y+abs(p.x)*.9; k=max(k,step(r,.34)*max(ln(q-.2,.026),ln(q+.02,.026))); c=step(r,.34)*.8+step(.46,r)*smoothstep(.1,.0,w)*.6; }
 else { /* Seele: Kopf mit hohlen Augen, Schweif weht nach unten aus */ float y=p.y,s=clamp((.55-y)/1.5,0.,1.),cx=.2*sin(s*5.)*s,w=.44*pow(max(0.,1.-s),.75)*(1.-.16*sin(s*9.)*s),d=max(.46-length(vec2(p.x,y-.42)),y<.55&&y>-.94?w-abs(p.x-cx):-1.); v=smoothstep(0.,.025,d); k=1.-smoothstep(.03,.055,d); vec2 e=vec2(abs(p.x)-.17,y-.42); k=max(k,smoothstep(.1,.075,length(e*vec2(1.25,.85)))); k=max(k,smoothstep(.075,.05,length((p-vec2(0.,.16))*vec2(1.2,.75)))); k=max(k,step(.05,p.x-cx)*step(y,.05)*smoothstep(.5,.64,abs(fract(y*7.+p.x*2.)-.5)*2.)*.7*step(.05,d)); c=step(p.x-cx,-.04)*.6+.25; }
 v=clamp(v*edge,0.,1.); o=vec4(clamp(c,0.,1.),clamp(k,0.,1.),smoothstep(.2,.8,grain),v); }`;

interface Quad { scene: THREE.Scene; set(uniform: number): void; free(): void }
const CAM = new THREE.Camera();
function quad(frag: string): Quad {
  const layer = { value: 0 }, m = new THREE.ShaderMaterial({ glslVersion: THREE.GLSL3, vertexShader: 'out vec2 vUv; void main(){ vUv=uv; gl_Position=vec4(position.xy,0.,1.); }', fragmentShader: frag.replace(/\bvarying\b/g, 'in'), uniforms: { uLayer: layer, uOne: { value: 1 } }, depthTest: false, depthWrite: false, toneMapped: false });
  const mesh = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), m), scene = new THREE.Scene(); mesh.frustumCulled = false; scene.add(mesh); return { scene, set: (v) => { layer.value = v; }, free() { m.dispose(); mesh.geometry.dispose(); } };
}
/** Arbeitet mit einem anderen Ziel als dem Bild und stellt danach alles zurück */
function aside(gl: THREE.WebGLRenderer, rt: THREE.WebGLRenderTarget, layer: number, work: () => void) { const old = gl.getRenderTarget(), au = gl.autoClear; gl.setRenderTarget(rt, layer); work(); gl.setRenderTarget(old); gl.autoClear = au; }
/** Alle auf einmal: erst jedes in Auftrag geben, dann zeichnen. Nebeneinander übersetzt, wartet das erste Zeichnen nur auf das langsamste */
function once(gl: THREE.WebGLRenderer, list: [frag: string, rt: THREE.WebGLRenderTarget][]) { const all = list.map(([f, rt]) => [quad(f), rt] as const); for (const [q, rt] of all) aside(gl, rt, 0, () => gl.compile(q.scene, CAM)); for (const [q, rt] of all) { aside(gl, rt, 0, () => gl.render(q.scene, CAM)); q.free(); } }
function* printed(gl: THREE.WebGLRenderer, frag: string, rt: THREE.WebGLRenderTarget): Steps { const q = quad(frag); try { aside(gl, rt, 0, () => gl.compile(q.scene, CAM)); yield* linked(gl); aside(gl, rt, 0, () => gl.render(q.scene, CAM)); yield; } finally { q.free(); } }
const opts = { depthBuffer: false, wrapS: THREE.RepeatWrapping, wrapT: THREE.RepeatWrapping, magFilter: THREE.LinearFilter, minFilter: THREE.LinearMipmapLinearFilter, generateMipmaps: true } as const;
/** Böden des Grundspiels und dahinter die der Etappen (GROUND ab `snow`), eine Schicht je Bodenart */ const BASE = GROUND.snow, LAYERS = STAGES_READY ? Object.keys(GROUND).length : BASE;
type FloorSet = 'base' | 'late'; const RANGE: Record<FloorSet, [from: number, to: number]> = { base: [0, BASE], late: [BASE, LAYERS] };
const floorGlsl = (k: FloorSet) => (k === 'late' ? GROUND_GLSL.replace(NOISE, `${NOISE}#define SPAET\n`) : GROUND_GLSL);
export interface BakedTextures {
  detail: THREE.WebGLRenderTarget; ground: THREE.WebGLArrayRenderTarget; sprites: THREE.WebGLRenderTarget;
  /** Böden dieser Karte, falls sie noch fehlen. Der Titel braucht keine; das Übersetzen läuft neben dem Bild. */ floors(gl: THREE.WebGLRenderer, map: ArrayLike<number>): Steps;
  /** nach einem Kontextverlust: alles, was schon da war */ bake(gl: THREE.WebGLRenderer): void; /** dasselbe in Schritten */ rebake(gl: THREE.WebGLRenderer): Steps; dispose(): void;
}
/** Prozedurale Texturen werden einmalig auf der GPU erzeugt (nach Kontextverlust erneut `bake` aufrufen). */
export function createTextures(gl: THREE.WebGLRenderer): BakedTextures {
  const an = Math.min(4, gl.capabilities.getMaxAnisotropy());
  const detail = new THREE.WebGLRenderTarget(512, 512, { ...opts, anisotropy: an }), sprites = new THREE.WebGLRenderTarget(1024, 256 * SPRITE_ROWS, { ...opts, wrapS: THREE.ClampToEdgeWrapping, wrapT: THREE.ClampToEdgeWrapping }), ground = new THREE.WebGLArrayRenderTarget(512, 512, LAYERS, { ...opts, anisotropy: an });
  const have = new Set<FloorSet>();
  function* lay(g: THREE.WebGLRenderer, k: FloorSet): Steps {
    const q = quad(floorGlsl(k)), [from, to] = RANGE[k];
    try { aside(g, ground, from, () => g.compile(q.scene, CAM)); yield* linked(g); for (let i = from; i < to; i++) { q.set(i); ground.texture.generateMipmaps = i === to - 1; aside(g, ground, i, () => g.render(q.scene, CAM)); yield; } have.add(k); } finally { q.free(); }
  }
  const t: BakedTextures = { detail, ground, sprites,
    *floors(g, map) { if (!have.has('base')) yield* lay(g, 'base'); if (LAYERS === BASE || have.has('late')) return; for (let i = 0; i < map.length; i++) if (map[i]! >= BASE) { yield* lay(g, 'late'); return; } },
    bake(g) { once(g, [[DETAIL, detail], [SPRITE, sprites]]); for (const k of [...have]) finishSteps(lay(g, k)); },
    *rebake(g) { yield* printed(g, DETAIL, detail); yield* printed(g, SPRITE, sprites); for (const k of [...have]) yield* lay(g, k); },
    dispose() { detail.dispose(); ground.dispose(); sprites.dispose(); } };
  t.bake(gl); return t;
}
