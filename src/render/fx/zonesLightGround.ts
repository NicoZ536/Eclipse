/**
 * Bodenbilder der Wüste. Alle teilen sich den Stil `light`: Der ganzzahlige Teil des Zufallswerts wählt das Bild, vSt.w trägt den Fortschritt.
 * Licht ist warmgold und weiß; Rot kommt hier nicht vor, das legen Warnfläche und Saum gegnerischer Flächen darum.
 */
export const LIGHT_ART = { lane: 0, prism: 1, hand: 2, gauge: 3, crank: 4, shell: 5, puddle: 6, dust: 7, focus: 8, glimmer: 9, splash: 10, chain: 11 } as const;
export type LightArt = keyof typeof LIGHT_ART;
export const LIGHT_GROUND = /* glsl */`
void lLane(float v,int m){ // m: 0 Bahn, 1 gebrochen, 2 Handspiegel. Lange Strichlagen, heller Kern; die eigene Bahn ist vorn offen und verliert sich in der Ferne
 float x=vP.x,y=vP.y,w=vShp.z*.5,u=y/vShp.y,n=nz(vec2(x*.5+fract(vEx.z)*3.,y*.07-T*.5)); bool own=m==2; float edge=abs(x)-w,open_=own?smoothstep(0.,.05,u)*(1.-smoothstep(.62,1.,u)):1.,far=own?open_:1.-smoothstep(.55,1.,u)*.25,in_=inside(own?edge:D_)*step(0.,y)*step(y,vShp.y);
 lay(own?vec3(1.3,1.02,.55):cM*1.08,in_*(own?.3:.74)*v*far); lay(own?cK*1.3:mix(cM,cK,.65)*1.3,engLines(x*2.1+.1*sin(y*.9-T*4.),.1+(own?.2:.22)*n)*in_*v*far*(own?.8:.75)); if(!own) lay(cD,engLines(x*2.1+.5+.1*sin(y*.9-T*4.),.09)*in_*v*.55);
 if(m==1) for(int i=0;i<3;i++){ vec3 c=i==0?vec3(.3,1.15,.95):i==1?vec3(1.3,.95,.3):vec3(.75,.55,1.45); float q=x-(float(i)-1.)*w*.5-.04*sin(y*2.+float(i)*2.-T*9.); lay(uInk,ln(q,.07)*in_*.4*v); lay(c*1.25,ln(q,.05)*in_*v); }
 else if(!own){ float c=inside(abs(x)-w*.2-.03*sin(y*4.-T*22.))*in_; lay(uInk,ln(abs(x)-w*.2-.08,.02)*in_*.4*v); lay(vec3(1.9,1.74,1.36),c*v*far*.95); }
 // kurze helle Striche laufen mit dem Licht hinaus
 float k=floor(x*3.+20.),s=fract(y*.22-T*(1.1+h1(k))+h1(k+3.)*7.); lay(vec3(2.,1.8,1.4),step(s,.16)*inside(abs(fract(x*3.+20.)-.5)/3.-.05)*in_*v*far*.8);
 float e=own?edge:D_; lay(uInk,ln(e+.1,.075)*.65*v*open_*in_); lay(own?vec3(.3,1.25,1.12):cK*1.45,ln(e+.1,.042)*v*open_*in_); if(own) lay(vec3(1.5,1.1,.45),ln(e+.24,.018)*v*open_*in_); }
void lGauge(float v){ // Füllstand des Gefäßes: zwölf Glaskammern, ab 0,6 zittern sie
 float hot=smoothstep(.55,.95,v),jit=hot*.05*sin(T*47.+pol(C)*TAU*6.),c=hClock(C),Q=R*.8+jit,e=hPlate(c,rr,12.,Q,.2,.07),i=(floor(c*12.)+.5)/12.,on=step(i,v+.02),pu=.5+.5*sin(T*(5.+14.*hot)); lay(uInk,inside(e-.055)*.9); lay(vec3(.2,.17,.24),inside(e)); lay(cD,inside(e)*engLines(rr*1.7,.2)*(1.-on)*.7);
 lay(mix(cM*1.1,vec3(1.75,1.35,.62),hot*(.3+.7*pu)),inside(e+.015)*on); lay(cK*1.2,engLines(rr*2.4+pol(C)*3.,.16)*inside(e+.06)*on*.7); float s=ln(spoke(C,24.,T*.3),.02)*step(R*.95,rr)*step(rr,R*(.96+.1*hot*pu)); lay(cK*1.5,s*hot); }
void lCrank(float v){ // Sie dreht am Turm: Zahnkranz, darin wandert der Strahl von einer Seite zur anderen
 float n=18.,k=abs(fract(pol(C)*n+floor(T*6.)*.25+smoothstep(0.,.6,fract(T*6.))*.25)-.5),e=max(rr-R*(.86+.1*smoothstep(.2,.3,k)),R*.7-rr); lay(uInk,inside(e-.05)*.85); lay(cM,inside(e)); lay(cD,engLines((C.x-C.y)*1.4,.3)*inside(e)*.7); lay(cK*1.2,ln(e+.03,.016)*.8);
 float a=mix(-1.25,1.25,v); vec2 q=vec2(sin(a),cos(a)),o=vec2(C.x-C.y,-C.x-C.y)*.7071; float u=dot(o,q),s=abs(dot(o,vec2(q.y,-q.x)))-.05-u*.2; float w=max(max(s,-u),rr-R*.64); lay(uInk,inside(w-.045)*.8); lay(vec3(1.7,1.42,.85),inside(w)); lay(uInk,inside(rr-R*.17)*.9); lay(cK*1.3,inside(rr-R*.12)); }
void lShell(float v){ // offener Panzer: Rest läuft im Uhrzeigersinn leer, vier Winkel zeigen nach innen
 float c=hClock(C),on=step(c,v),e=abs(rr-R*.93)-.055; lay(uInk,inside(e-.045)*.85); lay(cD*.8,inside(e)); lay(mix(cM,cK,.4)*1.2,inside(e+.01)*on); vec2 q=abs(vec2(C.x+C.y,C.y-C.x)*.7071); if(q.x>q.y) q=q.yx; float y=q.y-R*(.62+.07*sin(T*6.)),d=max(abs(q.x)-y*.7-.02,y-.24); lay(uInk,inside(d-.05)*.9); lay(vec3(.4,1.35,1.2),inside(d)); }
void lPuddle(float v){ // Öl: fast schwarz, darauf wenige breite Schlieren in Regenbogenfarben
 float a=pol(C)*TAU,e=D_+.2+.13*sin(a*3.+vEx.z*9.)+.09*sin(a*5.-vEx.z*4.),in_=inside(e)*v; lay(vec3(.03,.022,.04),inside(e-.1)*v*.55); lay(vec3(.03,.026,.05),in_*.95); vec2 q=C+vec2(.4*sin(C.y*1.5+T*.3+vEx.z*5.),.34*sin(C.x*1.7-T*.24)); float x=dot(q,vec2(.55,-.38))+.16*sin(q.x*2.3+q.y*1.4),br=smoothstep(.42,.6,nz(C*.13+fract(vEx.z)*3.+T*.008));
 lay(vec3(.075,.06,.115),engLines(C.x*.75+C.y*.75,.3)*inside(e+.12)*v); lay(vec3(.27,.14,.42),iso(x,.07)*inside(e+.2)*v*br*.9); lay(vec3(.08,.33,.34),iso(x+.16,.05)*inside(e+.2)*v*br*.9); lay(vec3(.5,.35,.14),iso(x+.28,.028)*inside(e+.2)*v*br*.8);
 float g=ln(length(C+vec2(.34,.3)*R*.6)-R*.42,.035)*smoothstep(.1,.5,-(C.x+C.y)/R-.35); lay(vec3(1.05,1.02,.95),g*inside(e+.12)*v); lay(uInk,ln(e+.02,.05)*v); lay(vec3(.62,.56,.72),ln(e+.12,.02)*step(-.2,-(C.x+C.y)/R)*v); }
void lDust(float v){ // Flügelstaub: heller Belag in Bögen, darin funkeln Schuppen
 float e=D_+.14+.1*sin(pol(C)*TAU*7.+T*.6),in_=inside(e); lay(cD*.9,in_*.4); vec2 q=C+vec2(.22*sin(C.y*2.+T*.5),.22*sin(C.x*2.2-T*.4)); lay(cM,engLines(length(q)*1.1-T*.15,.3)*in_*.7); lay(cK,iso(length(q)*1.1-T*.15,.05)*in_*.45);
 for(int k=0;k<2;k++){ float s=k==0?.7:.5; vec2 g=C/s+float(k)*5.7+floor(vEx.z*9.),id=floor(g); float h=h2(id),t=pow(max(0.,sin(T*(2.5+3.*h)+h*40.)),5.); vec2 f=(fract(g)-.5-(vec2(h2(id+3.),h)-.5)*.5)*s; float d=min(abs(f.x)+abs(f.y)*4.,abs(f.y)+abs(f.x)*4.)-.2*t; lay(uInk,inside(d-.04)*step(.05,t)*in_*.6); lay(k==0?vec3(1.9,1.55,.8):vec3(1.5,1.3,1.9),inside(d)*step(.05,t)*in_); } }
void lFocus(float v){ // gebündeltes Licht: Ringe ziehen sich zur Mitte zusammen
 float in_=inside(D_); for(int k=0;k<3;k++){ float q=fract(v*2.2+float(k)*.333),r=R*.95*(1.-q); lay(uInk,ln(rr-r,.06)*in_*.4*q); lay(mix(cM,cK,q)*1.4,ln(rr-r,.03+.03*q)*in_*smoothstep(0.,.2,q)); } float s=spoke(C,12.,v*.5); lay(cK*1.5,ln(s,.03)*step(R*(.75-.5*v),rr)*step(rr,R*.9)*in_*.8); lay(vec3(2.,1.8,1.3),inside(rr-R*.3*v*v)*(.6+.4*v)); }
void lGlimmer(float v){ // Lichtfleck unter der Scherbe, 1 = sie gehört zur nächsten Kette
 float pu=.5+.5*sin(T*9.),L=R*1.25; lay(cM,inside(rr-R*.95)*(.2+.35*v)); lay(cK*1.3,ln(spoke(C,10.,T*.05),.035*(1.-rr/L))*step(R*.35,rr)*step(rr,L)*(.4+.6*v)); lay(uInk,ln(rr-R*.95,.05)*.6); lay(mix(cM,cK*1.6,v*pu),ln(rr-R*.95,.022+.03*v)); }
void lSplash(float v){ // verschüttetes oder aufblitzendes Licht: spritzt in Zungen nach außen
 float n=15.,k=pol(C)*n+fract(vEx.z)*3.,h=h1(mod(floor(k),n)+floor(vEx.z*50.)),L=R*(.55+.45*h),s=(abs(fract(k)-.5))/n*TAU*rr-(.24*(1.-rr/L)+.02)*R*.5,d=max(s,rr-L),b=rr-R*(.42+.05*sin(k*TAU)); d=min(d,b); float in_=inside(D_+.02); lay(uInk,inside(d-.06)*in_*.7*v); lay(cM*1.15,inside(d)*in_*v); lay(cK*1.35,inside(d+.09)*in_*v); lay(vec3(2.,1.8,1.35),inside(rr-R*.3*v)*v); }
void lChain(float v){ // Kette aus Licht von Scherbe zu Scherbe
 float in_=inside(D_),y=vP.y/.68,id=floor(y); vec2 q=vec2(vP.x,(fract(y)-.5)*.68); lay(cM,in_*.34*v); lay(cK*1.2,engLines(vP.x*2.4,.16)*in_*.6*v); bool flat_=mod(id,2.)<.5; q=flat_?q:q*vec2(2.6,1.); float d=abs(length(vec2(q.x,max(abs(q.y)-.16,0.)))-.2)-.055; lay(uInk,inside(d-.06)*in_*.8*v); lay(cM*1.3,inside(d)*in_*v); lay(vec3(2.,1.8,1.35),inside(d+.03)*in_*v); lay(uInk,ln(D_+.09,.06)*.55*v); lay(cK*1.4,ln(D_+.09,.03)*v); }
void sLight(){ int m=int(floor(vEx.z+.001)); float v=vSt.w;
 if(m<3) lLane(v,m); else if(m<6){ if(m==3) lGauge(v); else if(m==4) lCrank(v); else lShell(v); } else if(m<9){ if(m==6) lPuddle(v); else if(m==7) lDust(v); else lFocus(v); } else if(m==9) lGlimmer(v); else if(m==10) lSplash(v); else lChain(v); }
`;
