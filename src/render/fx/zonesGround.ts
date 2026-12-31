/** Bodenbild der Zonen: je Stil eine gestochene Zeichnung aus Linienzügen über flächiger Tönung, dazu Rand und Einschlagkranz. */
import { AREA_GLSL } from './zonesGl';
import { HUNT_ART, HUNT_GROUND } from './zonesHuntsGround';
import { LIGHT_ART, LIGHT_GROUND } from './zonesLightGround';
import { DAWN_EDGE, DAWN_GROUND } from './zonesMorningFoesGround';
import { MORNING_GROUND } from './zonesMorningGl';

/** Zeichenstil am Boden (iEx.x) */
export const GROUND_STYLE = { fire: 0, frost: 1, poison: 2, shadow: 3, vortex: 4, rune: 5, storm: 6, soul: 7, ward: 8, heal: 9, smoke: 10, quake: 11, seal: 12, void: 13, water: 14, wave: 15, rain: 16, snare: 17, plain: 18, sky: 19, dusk: 20, lamp: 21, lead: 22, snow: 23, hearth: 24, /** Orte hinter vereisten Türen */ turn: 25, gloom: 26, flood: 27, hole: 28, net: 29, fume: 30, /** Jagd, siehe zonesHuntsGround.ts */ hunt: 31, /** Wüste, siehe zonesLightGround.ts */ light: 32, /** Seenebel */ brume: 33, /** Tageslicht, siehe zonesMorning.ts */ day: 34 } as const;
export type GroundStyle = keyof typeof GROUND_STYLE;

/** Rand der Bodenbilder: Nur Einschläge reißen weiter auf. Eigenes Feuer lässt die Mitte frei. */
/* So weit reicht die Zeichnung eines Stils höchstens über die Trefferfläche hinaus (Meter, ohne Kantenglättung). Nur was hier steht, bekommt ein engeres Netz: `CLIPPED` endet in jeder Form an der Kante, `ROUND` nur im Kreis. */
type Reach = Partial<Record<GroundStyle, number>>;
const CLIPPED: Reach = { fire: 0, frost: 0.15, quake: 0, water: 0, plain: 0, snow: 0.26, brume: 0, lead: 0, net: 0.04, ward: 0, lamp: 0.08, hearth: 0.01, hole: 0.02, day: 0.07 };
const ROUND: Reach = { poison: 0.12, shadow: 0.08, vortex: 0, rune: 0, storm: 0.08, heal: 0, seal: 0.03, sky: 0.02, dusk: 0, fume: 0 };
/** Bilder der Jagd und der Wüste, die nur ein Band am Rand zeichnen: Anteil des Halbmessers und Meter, so tief reicht das Band. Das Innere bekommt kein Netz. */
const BANDS: [style: number, art: number, share: number, metres: number][] = [[GROUND_STYLE.hunt, HUNT_ART.count, 0.2, 0.33], [GROUND_STYLE.hunt, HUNT_ART.ring, 0.22, 0.16], [GROUND_STYLE.hunt, HUNT_ART.paws, 0.24, 0.5], [GROUND_STYLE.hunt, HUNT_ART.rack, 0.16, 0.25], [GROUND_STYLE.hunt, HUNT_ART.crank, 0.38, 0.15], [GROUND_STYLE.hunt, HUNT_ART.fur, 0.4, 0.36], [GROUND_STYLE.light, LIGHT_ART.gauge, 0.2, 0.4]];
const HOLES = BANDS.map(([s, a, share, metres]) => `if(gs==${s}&&art==${a}) h=r*${share.toFixed(2)}+${metres.toFixed(2)};`).join(' else ');
const reach = (l: Reach) => (Object.entries(l) as [GroundStyle, number][]).map(([k, v]) => `if(gs==${GROUND_STYLE[k]}) q=${v.toFixed(2)};`).join(' else ');
/** Rand der Bodenbilder: Nur Einschläge reißen weiter auf, und auch sie nur im ersten Augenblick ganz. Eigenes Feuer lässt die Mitte frei. `soft` = Luft für geglättete Kanten: anderthalb Punkte des Bildschirms am hinteren Ende der Fläche. */
export const GROUND_EDGE = `{ int gs=int(iEx.x+.5); float q=9.,soft=1.6*(-(viewMatrix*vec4(iPos.xyz,1.)).z+max(iShp.y,iShp.z)+iShp.w)*2./(projectionMatrix[1][1]*uResolution.y)*uLinePx/4.6*1.25; ${reach(CLIPPED)} if(k==0){ ${reach(ROUND)} } if(iSt.y<0.){ m=.3; if(iEx.x<.5&&iSt.z<.5&&k==0) h=r*.75+.02; if(k==0&&gs>30&&gs<33){ int art=int(floor(iEx.z+.001)); ${HOLES} } ${DAWN_EDGE} m=min(m,max(q,iSt.z>.5?.04:.01)+soft); } else if(iSt.y>.143) m=min(m,max(q,.26)+soft); }`;
/** iSt: Deckung 0..1, Einschlagalter 0..1 (-1 = Dauerfläche), feindlich, Fortschritt · iEx: Stil, Farbe, Zufall, Alter in s */
/** Stile, deren Zeichnung den Winkel um die Mitte braucht */ const POLAR = (['frost', 'poison', 'shadow', 'vortex', 'rune', 'storm', 'soul', 'heal', 'quake', 'seal', 'water', 'snare', 'dusk'] as const).reduce((m, k) => m | (1 << GROUND_STYLE[k]), 0);
export const GROUND_FRAG = AREA_GLSL + /* glsl */`
#define POLAR ${POLAR}
uniform vec3 uHero;
flat varying vec3 cK,cM,cD; /* Kern, Haupt, Tiefe: PAL_VERT */ float T,R,rr,D_,A=0.; vec2 C; /* C Ort zur Mitte, rr Abstand, A Winkel (-.5 bis .5); den Winkel bekommen nur Stile aus POLAR */
// Grundtönung: unter eigenen Flächen bleibt der Boden sichtbar
void wash(vec3 c,float a){ lay(c,a*(vSt.z>.5?1.:.4)); }
void sFire(){
 float n=nz(C*.17+vPos.xz*.13+vec2(0.,-T*.045)),m=nz(C*.33+vec2(T*.05,3.));
 if(vSt.z>.5){ // Gegner: rot schraffierte Fläche, verkohlte Risse mit Restglut darin
  vec3 red=vec3(1.,.028,.007); vec2 w=vec2(C.x+C.y,C.y-C.x)*.7071; lay(red*.6,inside(D_)*.44); lay(red*1.05,engLines(w.x+.05*(m-.5),.4+.1*sin(T*3.))*inside(D_)*.82);
  float x=n*4.2-T*.12,fw=fwidth(x),cr=iso(x,fw,.055+.05*m)*inside(D_+.16); lay(vec3(.05,.012,.01),cr*.8); lay(cM*1.2,iso(x,fw,.018)*inside(D_+.2)*smoothstep(.35,.6,m)); return; }
 // Eigen: verkohlter Saum, darin Glutadern, die vom Rand nach innen verlöschen
 lay(vec3(.04,.022,.025),inside(D_+.12*n)*smoothstep(-R*.75,-R*.1,D_)*.42);
 float e=smoothstep(-R*.62,-.1,D_)*inside(D_+.1),x=n*3.4-T*.16,fw=fwidth(x),on=smoothstep(.3,.62,m)*step(.03,e),v=iso(x,fw,.05*e+.004)*on; lay(uInk,iso(x,fw,.09*e)*on*.55); lay(mix(cM,cK,.4*e)*1.15,v);
 lay(cM*.8,engLines(rr,.2*smoothstep(-.7,-.05,D_))*inside(D_+.06)*.6); }
void sFrost(){
 float e=D_+(nz(C*.5+vEx.z)-.5)*.3; wash(mix(cM,uPaper,.45)*.72,inside(e)*.62);
 float ang=A*6.; float s=(fract(ang+.5)-.5)/6.*TAU; vec2 q=vec2(cos(s),abs(sin(s)))*rr; float li=0.;
 float reach=R*.97; li=ln(q.y,.035+.03*(1.-rr/R))*step(rr,reach);
 float b=q.x-q.y*.577; float len=(.5+.5*h1(floor(b/.42)+vEx.z))*min(R*.34,(reach-q.x)*.95+.05); float br=ln((fract(b/.42)-.5)*.42*.866,.02)*step(q.y,len*.55)*step(.3,q.x)*step(rr,reach); li=max(li,br);
 float g=texture2D(uDetail,C*.12+vEx.z*.3).g; lay(cD*.8,smoothstep(.3,.85,g)*inside(e)*.6); lay(vec3(1.02,1.12,1.2),smoothstep(.6,1.,texture2D(uDetail,C*.12+vEx.z*.3+.004).g)*inside(e)*.7);
 lay(vec3(1.1,1.3,1.45),li*inside(D_+.05));
 float sh=engLines(C.x*.8+C.y*.6,.26*smoothstep(-R*.5,0.,D_)); lay(cD,sh*inside(e)*.55);
 float gl=pow(max(0.,sin(T*1.7+h2(floor(C*3.))*40.)),24.); vec2 c=fract(C*3.)-.5; lay(vec3(2.2),gl*max(ln(c.x/3.,.03*(1.-abs(c.y)*2.4))*step(abs(c.y),.4),ln(c.y/3.,.03*(1.-abs(c.x)*3.4))*step(abs(c.x),.28))*inside(D_+.2)); }
void sPoison(){
 float a=A; float e=D_+.16+.13*sin(a*TAU*5.+T*.7+vEx.z)+.08*sin(a*TAU*9.-T*1.1); wash(vec3(.02,.05,.012),inside(e-.07)*.8); wash(cD*1.5,inside(e)*.86);
 float n=nz(C*.14+vec2(T*.02,-T*.012)+vEx.z); lay(cM*.55,iso(n*3.6+T*.1,.2)*inside(e+.12)*.75); lay(mix(cM,cK,.35),iso(n*3.6+T*.1+.23,.022)*inside(e+.12)*.85);
 lay(mix(cM,cK,.4)*1.1,ln(e+.07,.028)); 
 for(int k=0;k<2;k++){ float s=k==0?1.05:.62; vec2 g=C/s+float(k)*7.3+vEx.z,id=floor(g); float h=h2(id+3.7),ph=fract(T*(.28+.3*h)+h*9.); vec2 o=(vec2(h2(id+1.3),h2(id+8.1))-.5)*.5; vec2 f=(fract(g)-.5-o)*s; float br=s*.34*(.5+.5*h)*smoothstep(0.,.75,ph); vec2 cw=C-f; float l=length(f); if(h<.25||l>br*1.6+.03+1.2*gPx||length(cw)>R-.45) continue; /* abseits dieser Blase */
  float pop=step(.8,ph); if(pop<.5){ lay(mix(cD,cM,.55),inside(l-br)*.9); lay(vec3(.03,.08,.01),ln(l-br,.02)); lay(cK*1.35,ln(length(f-vec2(-.25,.3)*br)-br*.16,.02)); } else { float q=(ph-.8)*5.; float gap=step(.35,fract(pol(f)*6.)); lay(cK*1.2,ln(l-br*(1.+q*.6),.022*(1.-q))*gap); } } }
void sShadow(){
 float a=A; float n=nz(C*.16+vEx.z+vec2(0.,T*.03)); float e=D_+.1+(n-.5)*.35; wash(vec3(.012,.004,.03),inside(e)*.9);
 float r=rr/R; for(int k=0;k<2;k++){ float m=k==0?11.:17.; float x=a*m+sin(r*5.-T*1.3+float(k)*2.)*.75*r+n*1.6+float(k)*.37+vEx.z; float hh=h1(mod(floor(x),m)+float(k)*9.); float w=(.3-.27*smoothstep(.1,.55+.45*hh,r))*step(.16+.2*hh,r)*step(r,.55+.45*hh); float s=abs(fract(x)-.5)/m*TAU*rr; if(w<.012||s>w*.24+1.2*gPx) continue; lay(k==0?cM*.9:cM*.5,ln(s,w*.24)*inside(e)); if(k==0) lay(cK*1.15,ln(s,w*.055)*step(.05,w)*inside(e)); }
 if(rr<R*.2+.052+1.2*gPx){ lay(vec3(0.,0.,.012),inside(rr-R*.2)*.95); lay(cM*1.3,ln(rr-R*.2-.03*sin(a*TAU*7.+T*3.),.022)); } lay(cM*.9,ln(e+.04,.02)); }
void sVortex(){
 float r=max(rr/R,.02),a=A; wash(vec3(.015,.006,.035),inside(D_)*mix(.93,.45,r)); float lr=log(r);
 for(int k=0;k<3;k++){ float m=k==0?5.:k==1?9.:14.; float x=a*m-lr*(k==0?2.4:k==1?3.2:4.4)-T*(k==0?1.5:2.1)+float(k)*.31; float x2=(a<0.?a+1.:a)*m-lr*(k==0?2.4:k==1?3.2:4.4)-T*(k==0?1.5:2.1)+float(k)*.31; float fw=min(fwidth(x),fwidth(x2)); float id=mod(floor(x),m); float br=k==0?1.:step(.35,fract(lr*1.7+T*.9+h1(id)*7.)); float w=(vSt.z>.5?1.:.68)*(k==0?.2:.1)*smoothstep(1.02,.55,r)*smoothstep(.1,.3,r); if(w<.004||abs(fract(x)-.5)>(k==0?w*1.5+.06:w)+1.4*fw) continue; /* zwischen den Armen */ if(k==0) lay(uInk,iso(x-.05,fw,w*1.5)*step(.004,w)*inside(D_)*.75); lay(k==0?cM*.92:k==1?cM*.62:cK*.9,iso(x,fw,w*(k==0?.72:1.))*step(.004,w)*br*inside(D_)*(k==2?.7:1.)); if(k==0){ lay(cD*1.1,iso(x*3.+.3,fw*3.,.16)*iso(x,fw,w*.72)*step(.02,w)*inside(D_)*.8); lay(cK*1.1,iso(x+.06,fw,w*.2)*step(.02,w)*inside(D_)); } }
 float hole=R*(.15+.015*sin(T*5.)); if(rr>hole+.116+1.2*gPx) return; lay(vec3(0.),inside(rr-hole)); lay(cK*1.7,ln(rr-hole,.035)); lay(cM*1.2,ln(rr-hole-.1,.016)); }
void sRune(){
 float s=min(.34,R*.13); wash(cD*.55,inside(D_)*.46); lay(cD*.4,engLines(C.x*.7+C.y*.7,.2)*inside(D_)*.5);
 float l=max(ln(rr-R*.95,.035),ln(rr-R*.95+s*1.65,.02)); l=max(l,runes(A,rr,R*.95-s*.82,s*.6,floor(R*TAU/(s*1.7)),T*.35,vEx.z));
 float ri=R*.95-s*1.75; if(rr<ri+1.2*gPx){ for(int j=0;j<2;j++){ float ph=T*.03+(j==0?0.:.1667); float a=(fract(A*3.+ph*3.)-.5)/3.*TAU; float t=cos(a)*rr-ri*.5; l=max(l,ln(t,.022)*step(rr,ri)); }
 l=max(l,ln(rr-ri*.5,.018)); l=max(l,ln(rr-ri*.22,.028)); l=max(l,ln(spoke(A,rr,12.,T*.1),.012)*step(ri*.5,rr)*step(rr,ri*.62)); } float pulse=.75+.25*sin(T*2.6-rr*3.); lay(mix(cM*1.35,cK*1.35,.35)*pulse,l); }
void sStorm(){
 wash(cD*.35,inside(D_)*.5); float tk=floor(T*13.); float a=A*TAU; 
 for(int k=0;k<7;k++){ float s=float(k)*13.1+floor((tk+float(k)*2.)/3.)*7.7+vEx.z; float an=h1(s)*TAU; vec2 f=vec2(sin(an),cos(an)); float u=dot(C,f),v=dot(C,vec2(f.y,-f.x)); if(u<0.||abs(v)>R*.32+.24+gPx*1.2) continue; float end=R*(.55+.45*h1(s+2.)),u2=u-end*.45; bool side=u2>=0.&&u2<=R*.25; if(u>end&&!side||abs(v)>R*.12+(side?u2*.8:0.)+.18+gPx*1.2) continue; /* abseits dieses Blitzes und seines Asts */ float st=R*.15; float i=floor(u/st),fr=fract(u/st); float j=mix(h1(i+s)-.5,h1(i+1.+s)-.5,fr)*R*.24*smoothstep(0.,R*.25,u); float on=step(u,end); float w=(k<3?.075:.045)*(1.-u/end*.8); lay(cM*1.1,ln(v-j,w*2.4)*on*.7); lay(vec3(1.7,1.9,2.4),ln(v-j,w*.8)*on);
  if(side){ vec2 g=vec2(v-j,u2); lay(vec3(1.2,1.4,2.),ln(g.x-g.y*(h1(s+5.)>.5?.8:-.8)-.05*sin(g.y*30.),.014)); } }
 float jr=(h1(floor(a*7.)+tk)-.5)*.12; lay(cM*1.3,ln(D_+.1+jr,.025)); lay(cM*.7,engLines(C.x*.5-C.y*.86,.22*smoothstep(-R*.6,0.,D_))*inside(D_)*.7); }
void sSoul(){
 wash(cD*.5,inside(D_)*.55); float a=A,r=rr/R; float x=rr*2.1+.32*sin(a*TAU*3.+T*.9)+.2*sin(a*TAU*5.-T*.7)-T*.28; float gap=smoothstep(.25,.6,.5+.5*sin(a*TAU*4.+floor(x)*2.4+T*.4)); lay(cM*.8,iso(x,.17*gap)*step(.04,gap)*inside(D_+.12)); lay(cK*1.05,iso(x+.05,.03*gap)*step(.2,gap)*inside(D_+.12));
 float n=floor(R*5.); float ang=(fract(a*n+T*.08)-.5)/n*TAU*rr; float y=rr-R*.88; float drop=length(vec2(ang,y*.7))-.09*smoothstep(.26,-.12,y); lay(cK*1.4,inside(drop)*step(abs(y),.26)); lay(cM,ln(rr-R*.72,.014)); }
void sWard(){
 lay(cM*.4,inside(D_)*.26); vec2 q=C/.62; vec2 s=vec2(1.,1.732),h=s*.5; vec2 A=mod(q,s)-h,B=mod(q-h,s)-h; vec2 g=dot(A,A)<dot(B,B)?A:B; g=abs(g); float hx=.5-max(dot(g,vec2(.5,.866)),g.x); if(hx*.62>.024+1.2*gPx) return; /* im Innern der Wabe */ float wv=smoothstep(.65,1.,sin(rr*2.2-T*2.4)); lay(mix(cM*.9,cK,wv),ln(hx*.62,.012+.012*wv)*inside(D_+.1)*(.35+.65*smoothstep(-R*.7,0.,D_)+wv*.3)); }
void sHeal(){
 wash(cD*.6,inside(D_)*.4); float a=A; float r=rr/R; vec3 gold=vec3(1.6,1.12,.34);
 for(int k=0;k<2;k++){ float n=k==0?8.:16.; float rot=T*(k==0?.02:-.014); float s=(fract(a*n+rot*n)-.5)/n*TAU*rr; float lo=k==0?.16:.5,hi=k==0?.78:.97; if(r<lo||r>hi) continue; float u=clamp((r-lo)/(hi-lo),0.,1.); float w=sin(u*3.1416)*R*(k==0?.19:.085)*(1.-.35*u); float e=abs(s)-w; lay(k==0?cM*.42:cM*.3,inside(e)*.62); lay(k==0?gold:cM*1.25,ln(e,.018)); lay(cK*.9,ln(s,.01)*step(u,.8)); }
 lay(gold,max(ln(rr-R*.13,.03),ln(rr-R*.9,.012))); float w=smoothstep(.93,1.,sin(rr*1.9-T*2.1)); lay(cK*1.4,w*engLines(rr,.35)*inside(D_)*.7); }
void sSmoke(){ float hz=engLines(C.x*.7-C.y*.7,.42);
 for(int k=0;k<2;k++){ float s=k==0?1.7:1.25; vec2 g=C/s+vec2(T*.05,T*.02)*(k==1?-1.:1.)+float(k)*3.7+vEx.z,id=floor(g); float h=h2(id); vec2 f=(fract(g)-.5)*s,cw=C-f; if(length(cw)>R-.5||length(f)>.41*s+.018+1.2*gPx) continue; /* neben dem Ballen */ float d=9.,sh=9.; vec2 e=vec2(sin(h*6.),cos(h*6.)); for(int j=0;j<5;j++){ if(j>0) e=mat2(.3086718,-.9511686,.9511686,.3086718)*e; /* je Ballen um 1,257 weitergedreht */ vec2 o=j==0?vec2(0.):e*vec2(1.,.8)*s*.21; float r=s*(j==0?.24:.15+.05*h1(h*9.+float(j))); d=min(d,length(f-o)-r); sh=min(sh,length(f-o-vec2(-.05,.06)*s)-r); }
  float in_=inside(d); lay(mix(cM,uPaper,.3)*(k==0?.72:.9),in_*.66); lay(cD,inside(-sh)*in_*hz*.7); lay(cD*.7,ln(sh,.012)*in_*.7); lay(uInk,ln(d,.018)*.85); } }
void sQuake(){
 float g=0.; float a=A; float n=9.; float w=(nz(C*.22+vEx.z)-.5)*.9; float s=(fract(a*n+w)-.5)/n*TAU*rr; float hh=h1(mod(floor(a*n+w),n)+vEx.z); float len=R*(.6+.45*hh); wash(vec3(.09,.07,.075),inside(D_)*.34); g=ln(s,(.11+.05*hh)*(1.-rr/len))*step(rr,len); float cr=smoothstep(.3,.7,texture2D(uDetail,C*.21+vEx.z*.4).g); g=max(g,cr*inside(D_)*.9); lay(uInk*.8,g*inside(D_)); lay(uPaper*.85,ln(s-.05,.02*(1.-rr/len))*step(rr,len)*inside(D_)*.8);
 lay(uInk,engLines(rr,.34*smoothstep(-R*.45,0.,D_))*inside(D_)*.6); }
void sSeal(){
 float pr=clamp(vSt.w,0.,1.),full=step(.999,pr); float s=R*.17; vec3 em=mix(vec3(.62,.66,.86),cM,.15),vi=cM*1.5; float sweep=(pol(-C)+.5); float on=step(sweep,pr); on=max(on,full);
 float ro=R*.965,ri=ro-s*1.5; float band=step(ri,rr)*step(rr,ro); lay(vec3(.03,.02,.07),inside(rr-R)*.62);
 lay(cM*.42,inside(rr-ri)*.16); float fr=ri*sqrt(pr); lay(cM*mix(.55,1.,full),inside(rr-fr)*.62); lay(cK*1.2,(iso(rr*7.-T*.8,.13)*.5*step(ri*.24,rr))*inside(rr-fr)*step(.01,pr)); lay(vi*1.2,ln(rr-fr,.03)*step(.01,pr)*(1.-full));
 if(band>.5){ lay(mix(vec3(.1,.08,.2),cM*.95,on),.95); lay(mix(em*1.1,vec3(1.9,1.5,2.3),on),runes(A,rr,(ro+ri)*.5,s*.56,12.,0.,3.)); lay(mix(em,vi,on),ln(spoke(A,rr,12.,.5),.014)); }
 lay(em*1.15,max(ln(rr-ro,.034),ln(rr-ri,.022))); lay(vi*1.5,max(ln(rr-ro,.034),ln(rr-ri,.022))*on);
 if(rr>=ri-.12&&rr<=ri) lay(mix(em*.8,vi,on),ln(spoke(A,rr,48.,.5),.01));
 float a=(fract(A*3.)-.5)/3.*TAU; float tr=ln(cos(a)*rr-ri*.42,.02)*step(rr,ri*.86); float a2=(fract(A*3.+.5)-.5)/3.*TAU; tr=max(tr,ln(cos(a2)*rr-ri*.42,.02)*step(rr,ri*.86)); lay(mix(em,cK*1.6,full),max(tr,ln(rr-ri*.2,.025)));
 if(full>.5){ float p=.6+.4*sin(T*5.); lay(cK*2.2*p,max(ln(rr-ro,.05),ln(rr-ri*.2,.04))); float ray=ln(spoke(A,rr,24.,T*.2),.02)*smoothstep(ri,ri*.3,rr); lay(cK*1.4,ray*p*.8); } }
void sVoid(){
 float e=max(0.,-D_); float a=pol(vP); float n=floor(vShp.z*5.); float hh=h1(mod(floor(a*n),n)+vEx.z); float s=abs(fract(a*n)-.5)/n*TAU*length(vP); float reach=1.2+2.6*hh+.5*sin(T*1.3+hh*20.);
 float x=length(vP)-vShp.z; lay(vec3(.018,.005,.045),inside(D_)*mix(.55,.9,smoothstep(0.,4.,x))); lay(cM*.95,ln(s,.11*max(0.,1.-x/reach))*step(0.,x)*step(x,reach)); lay(cM*.42,engLines(length(vP)+.3*nz(vP*.06+T*.01),.3)*inside(D_)*smoothstep(1.,3.,x)); lay(cK*1.5,ln(x-.05-.05*sin(a*n*1.3+T*4.),.03)); }
void sWater(){
 float a=A; float e=D_+.1+.07*sin(a*TAU*7.+T); wash(cD*.9,inside(e)*.72); float x=rr*1.7-T*.7+.2*sin(a*TAU*5.+T*.6)+.3*nz(C*.2); float gap=smoothstep(.2,.5,nz(C*.31+vec2(T*.03,vEx.z))); lay(cM*.95,iso(x,.17*gap)*step(.1,gap)*inside(e)); lay(cK*1.15,iso(x+.13,.035)*gap*inside(e)); lay(cK,ln(e+.04,.022)); }
void sWave(){
 vec2 u=C/vec2(max(.1,vShp.z*.5),max(.1,vShp.y*.5)); wash(vec3(.03,.008,.07),inside(D_)*.6); for(int k=0;k<3;k++){ float y=u.y+.75*u.x*u.x-.7+float(k)*.55; float w=.16*(1.-u.x*u.x)*(1.-float(k)*.25); lay(k==0?cK*1.6:cM*1.2,ln(y*vShp.y*.5,w)*step(.02,w)*step(abs(u.x),1.)); } lay(cM*.8,engLines(C.x,.3*smoothstep(1.,-.6,u.y))*inside(D_)*.8); if(vSt.z>.5){ lay(uInk,ln(D_+.1,.13)*.75); lay(vec3(1.2,.12,.03),ln(D_+.1,.07)); } }
void sRain(){
 lay(vec3(.06,.05,.07),inside(D_)*.3); lay(uInk,engLines(C.x*.8+C.y*.6,.22)*inside(D_)*.55); for(int k=0;k<2;k++){ float s=.95-float(k)*.22; vec2 g=C/s+float(k)*4.1+vEx.z,id=floor(g); float h=h2(id),ph=fract(T*1.6+h); vec2 f=(fract(g)-.5-(vec2(h2(id+2.),h2(id+6.))-.5)*.5)*s; vec2 cw=C-f; float l=length(f); if(l>ph*.4+.022+1.2*gPx||length(cw)>R-.2) continue; lay(uPaper,ln(l-ph*.34,.022*(1.-ph))*step(ph,.95)); lay(uPaper*.9,ln(spoke(f,7.,h),.018*(1.-ph))*step(ph*.2,l)*step(l,ph*.4)); } }
void sSnare(){
 lay(vec3(.06,.055,.08),inside(D_)*.35); float l=max(ln(rr-R*.94,.03),ln(rr-R*.8,.016)); float a=A*20.; float f=abs(fract(a)-.5)*2.; float y=(rr-R*.8)/(R*.14); lay(uPaper*.95,inside((y-1.+f)*R*.14)*step(0.,y)*.9); lay(cM*1.1,l); lay(uPaper*.8,ln(spoke(A,rr,4.,.5),.018)*step(rr,R*.8)*step(R*.22,rr)); }
// Regenschatten eines aufgerissenen Himmels: eine einzige Schraffur, zum Rand hin auslaufend, darin zuckt gemächlich eine Ader
void sSky(){
 float in_=inside(D_),f=smoothstep(1.,.25,rr/R); lay(vec3(.05,.045,.11),in_*(.07+.2*f)); lay(uInk,engLines(C.x*.62+C.y*.62+.12*sin(C.x*.7-C.y*.5+T*.3),.1+.2*f)*in_*(.2+.32*f));
 float tk=floor(T*1.7),ph=fract(T*1.7); if(ph<.6) for(int k=0;k<2;k++){ float s=tk*7.7+float(k)*3.1+vEx.z,an=h1(s)*TAU; vec2 q=vec2(sin(an),cos(an)); float u=dot(C,q),st=R*.13,i=floor(u/st),j=mix(h1(i+s)-.5,h1(i+1.+s)-.5,fract(u/st))*R*.2,v=dot(C,vec2(q.y,-q.x))-j,on=step(R*.2,u)*step(u,R*(.6+.35*h1(s+2.))*min(1.,ph*4.))*(1.-smoothstep(.35,.6,ph)); lay(cM*1.1,ln(v,.1)*on*.8); lay(cK*1.3,ln(v,.035)*on); }
 lay(uInk,ln(D_+.05,.07)*.8); lay(cM,ln(D_+.12,.03)); }
void sPlain(){ wash(cD*.6,inside(D_)*.4); lay(cM*.8,engLines(C.x*.7+C.y*.7,.3)*inside(D_)*.8); }
// Finsternis des Herzens: beim Helden licht genug zum Lesen, zum Rand hin Nacht; Tuschezungen laufen vom Herzen aus
void sDusk(){
 float s_=sin(vPos.w),c_=cos(vPos.w); vec2 wp=vPos.xz+vec2(c_*vP.x+s_*vP.y,c_*vP.y-s_*vP.x); float k=smoothstep(2.4,12.,length(wp-uHero.xz)),in_=inside(D_); lay(vec3(.014,.005,.045),in_*mix(.36,.86,k));
 lay(cM*.42,engLines(rr+.5*nz(C*.05+T*.01),.08+.24*k)*in_*smoothstep(.08,.7,k)*.75);
 float m=23.,x=(A+.5)*m+.7*nz(C*.045+vec2(T*.015,0.)),hh=h1(mod(floor(x),m)+vEx.z),s=abs(fract(x)-.5)/m*TAU*rr,u=rr/(R*(.3+.6*hh)); lay(vec3(.008,0.,.022),ln(s,.42*max(0.,1.-u))*step(u,1.)*step(1.2,rr)*in_*.85); }
// Lichtkreis der Finsternis: leer und ruhig, glatter heller Rand, der mit dem Fortschritt abbrennt
void sLamp(){
 float on=step(pol(-C)+.5,clamp(vSt.w,0.,1.)); lay(vec3(1.02,.92,.7),inside(D_)*(.42-.16*rr/R)); lay(uInk,ln(D_+.09,.17)*.9); lay(mix(cM*.42,cK*1.55,on),ln(D_+.09,.1)); lay(mix(cM*.5,cK*1.1,on),ln(D_+.42,.022)*.85); }
// blasser Vorlauf: hierher wandert der Strahl als Nächstes, noch ungefährlich
void sLead(){ float in_=inside(D_); lay(vec3(.07,.02,.16),in_*.2); lay(mix(cM,cK,.25)*1.05,engLines((vP.x+vP.y)*.72,.17)*in_*.62); lay(cM*1.1,ln(D_+.03,.02)*.8); }
// Schnee: aufgeworfene Fläche mit abgetreppter Kante, Schattenseite blauviolett gestrichelt
void sSnow(){
 float n=nz(C*.3+vEx.z),e=D_+.12+(n-.5)*.7; lay(cD*.9,inside(e-.09)*.6); lay(uPaper*vec3(.9,.98,1.12),inside(e)); float sh=dot(C,vec2(.45,-.7))/R; lay(cD,engLines(C.x*.8+C.y*.5+.1*n,.02+.4*smoothstep(-.1,.9,sh+.6*(n-.5)))*inside(e+.05)*.75);
 lay(cM*.95,iso(n*3.2+rr*.35,.07)*inside(e+.12)*.8); lay(uInk,ln(e,.028)*step(.3,nz(C*.5+vEx.z+3.))*.85); }
// Wärme von Linns Laterne: der Schnee bleibt sichtbar, warmes Licht darauf, am Rand kleine Strahlen und tauende Zungen
void sHearth(){
 float a=pol(C),q=rr/R,pu=.5+.5*sin(T*1.6),in_=inside(D_); lay(vec3(1.4,.86,.32),in_*(.27-.18*q)); lay(vec3(1.25,.8,.3),engLines(rr-T*.12,.13*(1.-q)+.03)*in_*.55);
 float n=36.,k=a*n,h=h1(mod(floor(k),n)+2.),x=abs(fract(k)-.5)/n*TAU*rr,l=.22+.3*h+.08*pu; lay(uInk,ln(x,.04*(1.-clamp((-D_-.16)/l,0.,1.)))*step(.16,-D_)*step(-D_,.16+l)*.5); lay(vec3(1.5,.98,.36),ln(x,.024*(1.-clamp((-D_-.16)/l,0.,1.)))*step(.16,-D_)*step(-D_,.16+l));
 float w=.02*sin(a*TAU*9.+T*.6)+.02*sin(a*TAU*17.-T*.8); lay(uInk,ln(D_+.08+w,.05)*.6); lay(vec3(1.5,1.,.4),ln(D_+.08+w,.028)); }
// Richtungswechsel der Mühle: Winkel laufen am Kranz in die neue Richtung (vSt.w: 1 = mit dem Winkel). Kein Rot, denn der Boden tut nicht weh
void sTurn(){
 float d=vSt.w>.5?1.:-1.,hw=max(.2,(vShp.y-vShp.z)*.5-.14),y=(rr-(vShp.y+vShp.z)*.5)/hw,n=20.,x=pol(C)*n*d-T*1.5+abs(y)*.42,fw=1./n*TAU*rr,in_=step(abs(y),1.),s=(abs(fract(x)-.5)-.13)*fw; lay(uInk,inside(s-.09)*in_*.9); lay(mix(cM,cK,.35)*1.2,inside(s)*in_*step(abs(y),.9)); }
// Dunkel des Archivs: Nacht mit fünf Lampenkreisen (7,6 m um die Mitte), vSt.w = Helligkeit der Lampen, je drei Bit. Nah am Helden dünner, der Boden bleibt lesbar
void sGloom(){
 float q=vSt.w,e=9.; for(int i=0;i<5;i++){ float b=mod(q,8.)/7.,a=3.14159265+float(i)*TAU/5.; q=floor(q/8.); if(b>.01) e=min(e,length(vP-vec2(sin(a),cos(a))*7.6)-5.05*sqrt(b)); }
 e+=(nz(vP*.13)-.5)*.5*step(.2,e); float s_=sin(vPos.w),c_=cos(vPos.w); vec2 wp=vPos.xz+vec2(c_*vP.x+s_*vP.y,c_*vP.y-s_*vP.x); float h=length(wp-uHero.xz),near=inside(h-1.9),mid=inside(h-3.6),out_=inside(-e),half_=inside(.8-e);
 lay(vec3(.012,.008,.04),out_*(.44+.3*half_)*(1.-.34*mid-.26*near)); lay(vec3(.03,.018,.075),engLines(vP.x*.7+vP.y*.7+.1*nz(vP*.2),.24+.2*half_)*out_*(1.-.8*mid)*.8); lay(uInk,ln(e-.8,.03)*step(.35,nz(vP*.3))*.6); }
// Eiskaltes Wasser im Becken. vSt.w: 0..1 = Pegel, steigt vom Rand her; ab 2 = Glatteis nach der Ebbe. Die vier Podeste (7,4 m um die Mitte) bleiben trocken
void sFlood(){
 bool ice=vSt.w>1.5; float lv=ice?1.:clamp(vSt.w,0.,1.),n=nz(C*.17+3.),wob=.12*sin(pol(C)*TAU*9.+T*1.3)+.5*(n-.5),d=max(R*(1.-lv*1.06)-rr+wob,2.08-length(abs(vP)-5.2326)+.05*sin(T*1.7+vP.x*3.)*(ice?0.:1.)),in_=inside(d); if(in_<=0.&&d>.3) return;
 if(ice){ lay(vec3(.5,.7,.88),in_*.3); vec2 w=vec2(vP.x+vP.y,vP.y-vP.x)*.7071; float g=nz(vec2(w.x*.05,w.y*.16)+7.); lay(vec3(.78,.94,1.04),smoothstep(.7,.72,g)*in_*.26); lay(vec3(1.05,1.18,1.24),engLines(w.x*.8+.3*n,.1)*smoothstep(.52,.75,g)*in_*.7); lay(cD,engLines(w.x*.8+.3*n,.12)*smoothstep(.45,.25,g)*in_*.35); float x=n*3.1+.6*nz(C*.4+1.); lay(cD*1.1,iso(x*.5,.012)*in_*.7); lay(vec3(1.),iso(x*.5+.02,.008)*in_*.6); lay(cK,ln(d+.1,.05)*.9); lay(uInk,ln(d+.02,.022)*.8); return; }
 float far=smoothstep(0.,-3.,d); lay(mix(cM,cD,.45+.4*far)*.72,in_*(.62+.16*far)); float x=rr*.62+.35*n-T*.16+.18*sin(pol(C)*TAU*5.+T*.4),gap=smoothstep(.35,.6,nz(C*.23+vec2(T*.02,1.))); lay(cD*.7,iso(x+.17,.07*gap)*in_*step(.1,gap)*.7); lay(mix(cM,cD,.3),iso(x,.055*gap)*step(.1,gap)*in_); lay(cK*.95,iso(x+.06,.016)*gap*in_*.9);
 vec2 g=C/1.9+vec2(T*.03,-T*.018),id=floor(g); float h=h2(id); vec2 f=(fract(g)-.5-(vec2(h2(id+3.),h)-.5)*.35)*1.9; if(h>.5){ float a=h*6.+T*.1,fd=-9.; for(int i=0;i<5;i++){ float w=a+float(i)*1.257+.5*h1(h*9.+float(i)); fd=max(fd,f.x*sin(w)+f.y*cos(w)-(.16+.26*h1(h*31.+float(i)))*(.5+h)); } fd=max(fd,d+.4); lay(cD*.6,inside(fd-.07)*.8); lay(vec3(.86,1.02,1.12),inside(fd)); lay(cM,inside(fd)*engLines(f.x*1.4+f.y,.2)*.6); lay(uInk,ln(fd,.02)*.8); }
 lay(uInk,ln(d+.02,.05)*.85); lay(vec3(1.12,1.24,1.3),ln(d+.13,.06)); lay(cK,ln(d+.36+.06*sin(rr*7.),.02)*.8); }
// Loch im Eis: gebrochener Rand, hinten sieht man die Dicke des Eises, darunter schwarzes Wasser
void sHole(){
 float a=pol(C),k=a*9.+vEx.z,z_=mix(h1(mod(floor(k),9.)+vEx.z),h1(mod(floor(k)+1.,9.)+vEx.z),fract(k)),e=D_+.14+.2*z_,in_=inside(e); lay(vec3(.012,.035,.085),in_); vec2 q=C-vec2(.2,.2); float wall=inside(-(length(q)-(R-.14-.2*z_)))*in_; lay(vec3(.42,.72,.92),wall); lay(vec3(.12,.3,.5),wall*engLines(rr*2.2,.3)); lay(uInk,ln(length(q)-(R-.14-.2*z_),.022)*in_);
 float w=(1.-wall)*in_; lay(vec3(.1,.3,.46),iso(length(q)*1.7-T*.5+.25*nz(C*.4+T*.03),.07)*w*smoothstep(.2,.5,nz(C*.5+vEx.z))); lay(vec3(.5,.8,.95),ln(length(q-vec2(.1,-.3))-.4-.05*sin(T*2.),.015)*w*step(.5,nz(C*.6+4.))); lay(uInk,ln(e,.06)); lay(vec3(1.1,1.24,1.32),ln(e-.09,.05)); }
// Netz am Boden: gesackte Maschen, Randleine mit Korken
void sNet(){
 vec2 w=vec2(vP.x+vP.y,vP.y-vP.x)*.7071; w+=.09*vec2(sin(w.y*2.3+vEx.z),sin(w.x*2.7+vEx.z*2.)); float in_=inside(D_+.12),s=.46; vec2 g=abs(fract(w/s)-.5)*s; float l=min(g.x,g.y); lay(vec3(.05,.035,.03),in_*.2); lay(uInk,ln(l,.05)*in_*.85); lay(vec3(.72,.55,.32),ln(l,.026)*in_); lay(vec3(.6,.45,.26),inside(length(g)-.055)*in_);
 lay(uInk,ln(D_+.12,.085)); lay(vec3(.8,.62,.36),ln(D_+.12,.05)); float n=floor(R*5.),a=(fract(pol(C)*n)-.5)/n*TAU*rr; float c=length(vec2(a,D_+.12))-.12; lay(uInk,inside(c-.035)); lay(vec3(.9,.4,.14),inside(c)); }
// Rauch am Boden: Lasur und Schwaden, um den Helden herum dünner, Kante in Ballen
void sFume(){
 float s_=sin(vPos.w),c_=cos(vPos.w); vec2 wp=vPos.xz+vec2(c_*vP.x+s_*vP.y,c_*vP.y-s_*vP.x); float thin=smoothstep(1.1,3.2,length(wp-uHero.xz)),m=nz(vP*.09+vec2(T*.012,-T*.02)),e=rr-R+.3+.5*(nz(vP*.3+vec2(T*.03,vEx.z))-.35),in_=inside(e);
 lay(vec3(.06,.05,.075),in_*mix(.36,.62,thin)); lay(uInk,engLines(C.x*.6-C.y*.8+.3*m,.16+.12*m)*in_*.6*thin);
 for(int k=0;k<2;k++){ float s=k==0?2.9:2.1; vec2 q=vP/s+vec2(T*.035,-T*.05)*(k==1?-.8:1.)+float(k)*3.7,id=floor(q); float h=h2(id); vec2 f=(fract(q)-.5)*s; if(h<.25||length(f)>.38*s+.026+3.*gPx) continue; float d=9.,sh=9.; vec2 r=vec2(sin(h*6.+T*.1),cos(h*6.+T*.1)); for(int j=0;j<5;j++){ if(j>0) r=mat2(.3086718,-.9511686,.9511686,.3086718)*r; vec2 o=j==0?vec2(0.):r*vec2(1.,.72)*s*.2; float b=s*(j==0?.2:.11+.07*h1(h*9.+float(j)))*(.6+.4*h); d=min(d,length(f-o)-b); sh=min(sh,length(f-o-vec2(-.07,-.05)*s)-b*.92); }
  float w=inside(max(d,e+.25))*mix(.3,1.,thin); lay(vec3(.13,.115,.15),w*.75); lay(vec3(.27,.245,.28),inside(sh)*w*.7); lay(uInk,engLines(f.x*.7+f.y*.6,.3)*inside(-sh)*w*.6); lay(uInk,ln(max(d,e+.25),.026)*mix(.3,.85,thin)); }
 lay(uInk,ln(e,.04)*step(.35,nz(vP*.4+3.))); }
// Seenebel: lange Schwaden in zwei Lagen, gestochen wie der Dunst auf alten Seekarten. Der Boden bleibt dazwischen lesbar
void sBrume(){
 float in_=inside(D_+.4*nz(C*.3)); if(in_<=0.) return; vec2 q=vec2(C.x-C.y,C.x+C.y)*.7071; lay(mix(cM,uPaper,.2)*.62,in_*.26);
 for(int k=0;k<2;k++){ float u=float(k); vec2 g=q*mix(vec2(.045,.17),vec2(.06,.23),u)+vec2(T*(k==0?.016:-.022),u*7.3+vEx.z); float n=nz(g),a=smoothstep(.5,.56,n)*in_,fw=max(fwidth(n),1e-4),low=smoothstep(.74,.52,n);
  lay(mix(cM,uPaper,.55)*(k==0?.74:.92),a*(k==0?.62:.7)); lay(cD*.85,engLines(q.y*.8+.5*nz(q*.05+u),.1+.26*low)*low*a*.6); lay(uInk,ln((n-.51)/fw*gPx,.026)*in_*.7); } }
${HUNT_GROUND.replace('void sHunt(){', () => `${DAWN_GROUND}void sHunt(){`)}${LIGHT_GROUND}${MORNING_GROUND}// Einschlag: ein Bild greller Aufriss mit gezackter Kante, eine gebrochene Front läuft zum Rand, danach bleibt nur der Boden, wie ihn der Stoff hinterlässt
void burst(float b,int s){ float f=1.-b,q=areaQ(vP),n=nz(vP*.3+vEx.z),m=nz(vP*.75+vEx.z*3.); float H=areaH();
 bool wet=s==14,hot=s==0,dark=s==3||s==4||s==13||s==15,cold=s==1||s==23; float torn=D_+.04+(n-.42)*.7*min(1.,H);
 if(hot){ lay(vec3(.05,.03,.035),inside(torn)*.78*min(1.,f*2.)); lay(cM*1.1,iso(n*4.4,.03+.05*f)*inside(torn+.15)*f); }
 else if(wet){ lay(cD*.8,inside(torn)*.62*min(1.,f*1.8)); float w=(q-b*1.1)*3.2; lay(cK*.95,ln(fract(w)-.5,.05*f)*step(q,b*1.15)*inside(torn+.1)*step(.35,m)); }
 else if(dark){ lay(vec3(.02,.006,.045),inside(torn)*.8*min(1.,f*1.7)); lay(cM*.9,iso(n*3.8+m*.4,.02+.04*f)*inside(torn+.12)*f); }
 else if(cold){ lay(mix(cM,uPaper,.6)*.9,inside(torn)*.5*f); }
 else lay(uInk,engLines(vP.x*.8+vP.y*.6,.3*f)*inside(torn)*.6);
 float fl=max(0.,1.-b*7.); if(fl>0.){ float e=D_+.05+(m-.35)*1.1*min(1.,H)+(1.-fl)*H*.7; lay(uInk,inside(e-.07)*fl); float c_=hot?max(e,(q-.3-.24*(m-.4))*R):e+.16*min(1.,H); if(hot){ lay(cD*1.1,inside(e)*min(1.,fl*2.)*.8); lay(cM*1.3,iso(n*4.4,.09)*inside(e+.1)*min(1.,fl*2.)); } else lay(cM*1.35,inside(e)*min(1.,fl*2.)); lay(cK*1.35,inside(c_)*min(1.,fl*1.7)); }
 f=max(0.,1.-b*2.2); if(f<.02) return; float o=1.-pow(1.-min(1.,b*2.2),2.4),d=(q-o)*(int(vShp.x+.5)==2?vShp.y:R); if(abs(d)>.13*f+.03+1.2*gPx) return; float gap=smoothstep(.3,.42,m)*step(q,1.02)*inside(D_); lay(uInk,ln(d,.13*f)*gap); lay(cK*1.2,ln(d+.03,.05*f)*gap); }
void main(){ metric(vP); C=vP-areaC(); rr=length(C); D_=int(vShp.x+.5)==0?rr-vShp.y:areaSd(vP); float st=vEx.x,age=vEx.w,b=vSt.y; float end=b>=0.?.42:.3; if(D_>end) discard; if(D_>end) return; R=areaR(); T=uFxT; int s=int(st+.5); if(s<32&&((POLAR>>s)&1)!=0) A=pol(C);
 // Aufwachsen von innen; Ausklang löst die Zeichnung fleckig auf
 float env=vSt.x,mask=1.; bool on=true; if(age<.3){ float x=age*4.4-areaQ(vP)+.1; mask=smoothstep(0.,.18,x); on=x+2.*fwidth(x)>0.; } if(env<1.){ float x=env*1.24-.12-nz(vP*.21+vEx.z); mask*=smoothstep(-.12,.12,x); on=on&&x+2.*fwidth(x)>-.12; }
 /* on: noch nicht aufgewachsen oder schon verlöscht, dann gibt es nichts zu zeichnen. Der Zuschlag hält Bildpunktgruppen zusammen */
 /* halbierend suchen: fünf Vergleiche statt bis zu zweiundzwanzig */
 if(!on) L=vec4(0.); else if(s<8){ if(s<4){ if(s<2){ if(s==0) sFire(); else sFrost(); } else if(s==2) sPoison(); else sShadow(); } else if(s<6){ if(s==4) sVortex(); else sRune(); } else if(s==6) sStorm(); else sSoul(); }
 else if(s<16){ if(s<12){ if(s<10){ if(s==8) sWard(); else sHeal(); } else if(s==10) sSmoke(); else sQuake(); } else if(s<14){ if(s==12) sSeal(); else sVoid(); } else if(s==14) sWater(); else sWave(); }
 else if(s<20){ if(s<18){ if(s==16) sRain(); else sSnare(); } else if(s==18) sPlain(); else sSky(); } else if(s==20) sDusk(); else if(s==21) sLamp(); else if(s==22) sLead(); else if(s==23) sSnow(); else if(s==24) sHearth(); else if(s<28){ if(s==25) sTurn(); else if(s==26) sGloom(); else sFlood(); } else if(s==28) sHole(); else if(s==29) sNet(); else if(s==30) sFume(); else if(s==31) sHunt(); else if(s==32) sLight(); else if(s==33) sBrume(); else sDay();
 L*=mask; float ea=min(1.,env*1.6);
 if(b>=0.) burst(b,s);
 else if(s!=12&&(s<20||s>27&&vSt.z>.5)&&D_>(vSt.z>.5?-.27:-.2)-1.2*gPx){ /* tiefer innen ist vom Rand nichts mehr zu sehen */ float k=clamp(areaH()/.8,.4,1.);
  if(vSt.z>.5){ // feindlich: Tusche-Warnrot-Tusche mit einwärts gerichteten Zähnen
   vec3 wr=vec3(1.45,.2,.06); float beat=.5+.5*sin(T*5.); float ed=D_+.05; float per=(s==13||int(vShp.x+.5)==0)?abs(fract(pol(C)*floor(R*11.))-.5)*2.:abs(fract((vP.x+vP.y)*2.2)-.5)*2.; float th=-D_-.09-.17*k*(1.-per*1.25); lay(vec3(.09,.01,.012),ln(ed,.085*k)*ea*.85); lay(wr*(.62+.2*beat),inside(th)*step(.09,-D_)*ea*.85); lay(mix(wr,vec3(1.9,.62,.2),beat*.5),ln(ed,.045*k)*ea); }
  else { lay(uInk,ln(D_+.05,.055)*ea*.55); lay(mix(cK,cM,s==0?1.:.55)*1.12,ln(D_+.05,.03)*ea); lay(cM*.9,ln(D_+.05+.13*k,.012)*ea*.9); } }
 outFx(); }`;
