/**
 * Bodenbilder im Land im Morgen. Sie teilen sich den Stil `hunt` und schließen an dessen Nummern an (zonesHuntsGround.ts): Der ganzzahlige Teil des Zufallswerts wählt
 * das Bild, der Fortschritt steht in vSt.w. Rot liegt nur auf Dauerflächen, die wehtun (Falterstaub, Wachslache); Tücher, Fäden, Klangkreis und Vorhang tragen Pflaume, Leinen und Messing.
 */
export const DAWN_ART = { shade: 14, pall: 15, dim: 16, dust: 17, wax: 18, bell: 19, strip: 20, line: 21, snap: 22, carpet: 23, pull: 24, grief: 25, tone: 26 } as const;
export type DawnArt = keyof typeof DAWN_ART;
/** Große dünne Ringe: Nur der Saum wird gezeichnet, siehe areaVert */ export const DAWN_EDGE = `if(iEx.x>30.5&&int(floor(iEx.z+.001))==${DAWN_ART.bell}) h=.8;`;
export const DAWN_GROUND = /* glsl */`
const vec3 nCloth=vec3(.8,.73,.6),nPlum=vec3(.092,.042,.092),nDeep=vec3(.024,.01,.028),nGold=vec3(1.05,.66,.2);
void nRed(float k){ lay(vec3(.6,.017,.004),inside(D_)*.16*k); lay(vec3(1.,.028,.007),engLines((vP.x+vP.y)*.707,.16)*inside(D_)*.6*k); }
void nShade(float v){ // v = Fortschritt: der Stoffschatten schließt sich von außen nach innen, sein Saum flattert
 float a=pol(C),fl=(.1*sin(a*TAU*7.+T*5.)+.06*sin(a*TAU*13.-T*8.))*(.35+v),e=R*(1.-v*1.04)+fl-rr,in_=inside(D_+.05+.05*sin(a*TAU*15.+T*6.)),cv=inside(e)*in_; lay(nDeep,in_*.34); lay(nPlum,engLines(rr*1.3-T*.5,.2)*in_*.8);
 lay(nDeep*1.4,cv*.94); float s=spoke(a,rr,21.,.05*sin(rr*3.+T*2.)); lay(nPlum*1.25,ln(s,.085)*cv); lay(vec3(.3,.17,.36),ln(s-.06,.012)*cv*step(R*.12,rr)*step(.3,nz(C*.5))); lay(uInk,ln(e,.1)*in_*.9); lay(nCloth*1.2,ln(e+.02,.035)*in_*step(.3,fract(a*44.)));
 lay(uInk,ln(D_+.05,.08)*.9); lay(vec3(.42,.27,.5),ln(D_+.05,.032)); }
void nPall(float v){ /* nur der Saum: Das Bild liegt über dem flachen Tuch und dürfte es nicht zudecken */ float n=nz(vP*.4),e=D_-.12+.14*(n-.5),k=inside(e)*inside(-D_-.1); lay(nDeep,k*.7); lay(uInk,engLines((vP.x-vP.y)*.9,.3)*k*.6); }
void nDim(float v){ // acht Felder, je heller Platz eines: Pflaume = noch dunkel, Gold = hell
 float c=hClock(C),i=floor(c*8.),e=hPlate(c,rr,8.,R*.92,.075,.13),dk=step(i+.5,v*8.); lay(uInk,inside(e-.06)*.85); lay(mix(nGold*1.35,nPlum*1.6,dk),inside(e)); lay(mix(vec3(1.7,1.4,.8),vec3(.42,.22,.5),dk),ln(e+.03,.014)); lay(nDeep,inside(rr-R*.8)*.4*v); lay(nPlum*1.4,engLines(rr*1.6+T*.3,.2)*inside(rr-R*.8)*v*.8); }
void nDust(float v){ // Schuppenstaub: blasse Wirbel mit Augenflecken wie auf den Flügeln, dazwischen blitzt es
 float n=nz(C*.12+fract(vEx.z)*3.+T*.012),e=D_+.1+(n-.5)*.35,in_=inside(e); nRed(1.); lay(vec3(.42,.38,.33),in_*.5); lay(vec3(.88,.82,.68),iso(n*3.+rr*.8-T*.15,.1)*in_*.8);
 for(int k=0;k<2;k++){ vec2 q=C-(k==0?vec2(-.5,.2):vec2(.52,-.18))*R*.9; float d=length(q*vec2(1.,1.25)); lay(uInk,inside(d-.33)*.75); lay(vec3(1.,.93,.76),ln(d-.27,.045)); lay(vec3(.75,.55,.24),inside(d-.17)); lay(uInk,inside(d-.09)); }
 vec2 g=C/.36+fract(vEx.z)*9.,id=floor(g),f=(fract(g)-.5)*.36; float h=h2(id),gl=pow(max(0.,sin(T*3.+h*40.)),8.); lay(vec3(1.7,1.6,1.3),max(ln(f.x,.02)*step(abs(f.y),.09),ln(f.y,.02)*step(abs(f.x),.09))*gl*step(.45,h)*in_); }
void nWax(float v){ // v = Rest: zäh und schwarz, zum Ende hin wird sie vom Rand her stumpf und reißt
 float a=pol(C),sd=fract(vEx.z)*6.,n=nz(C*.07+sd),m=nz(C*.17+sd),e=D_+.12+.09*sin(a*TAU*5.+sd)+.06*sin(a*TAU*8.-sd*2.),in_=inside(e),x=n*3.4+rr*.55-T*.16; lay(vec3(.012,.005,.018),in_*.97); lay(vec3(.075,.028,.09),iso(x,.15)*inside(e+.1)); lay(vec3(.72,.56,.78),iso(x+.19,.024)*inside(e+.2)*step(.45,m));
 float hw=smoothstep(.62,.02,v)*R,k=in_*step(-hw,e)*step(.02,hw); lay(vec3(.13,.1,.14),k); lay(vec3(.06,.04,.07),engLines(vP.x*.8+vP.y*.6,.34)*k); lay(uInk,iso(m*5.+n*3.,.05)*k); lay(vec3(.62,.5,.68),ln(e+hw,.035)*in_*step(.02,hw)); lay(vec3(.5,.36,.56),ln(e+.03,.03)); lay(vec3(1.,.028,.007),engLines((vP.x+vP.y)*.707,.12)*in_*.6*(1.-k*.7)); }
void nBell(float v){ // v = Zeit seit dem letzten Läuten: der dünne Ring zittert und beruhigt sich
 float h=exp(-v*4.),a=pol(C),y=rr-R+.2+h*.07*sin(a*TAU*46.+T*70.); lay(uInk,ln(y,.06)*.6); lay(nGold*1.3,ln(y,.026+.014*h)); lay(nGold*.85,ln(y+.2+.1*h,.011)); lay(nGold*1.2,ln(spoke(a,rr,48.,0.),.018)*step(abs(y+.1),.07)); }
void nWeave(float in_){ lay(vec3(.36,.36,.48),max(engLines(vP.x*2.6,.14),engLines(vP.y*2.6,.14))*in_*.55); }
void nStrip(float v){ // Leinenbahn, v = ausgerollt
 float hw=vShp.z*.5,y=vP.y/vShp.y,e=max(abs(vP.x)-hw+.07+.03*sin(vP.y*3.),vP.y-v*vShp.y),in_=inside(e)*step(.06,vP.y),w=vP.y*.75+.25*sin(vP.x*3.)-vEx.w*2.; lay(uInk,inside(e-.06)*step(0.,vP.y)*.85); lay(nCloth,in_); nWeave(in_); lay(vec3(.33,.32,.46),iso(w,.13)*in_*.8); lay(vec3(1.15,1.08,.92),iso(w+.2,.05)*in_); lay(nPlum*2.4,ln(abs(vP.x)-hw+.24,.035)*in_); lay(nPlum*2.4,ln(abs(vP.x)-hw+.36,.012)*in_); }
void nLine(float v){ float x=vP.x-.14,on=step(.45,fract(vP.y*1.1)); lay(nDeep,ln(x,.1)*.55); lay(uInk,ln(abs(vP.x)-.2,.03)*on*.55); lay(nCloth*1.1,ln(abs(vP.x)-.2,.014)*on); }
void nSnap(float v){ float x=vP.x+.2*sin(vP.y*2.3+fract(vEx.z)*9.)+.1*sin(vP.y*7.1),g=max(0.,1.-vEx.w*1.6); lay(uInk,ln(x,.16*g)); lay(nCloth*1.3,ln(x,.07*g)); lay(uInk*.8,ln(vP.x-.3*sin(vP.y*1.1+3.),.03)*step(.3,nz(vec2(vP.y*.3,2.)))); lay(nCloth,ln(abs(vP.x)-.42+.1*sin(vP.y*5.),.02)*g); }
void nCarpet(float v){ // Läufer mit Bordüre und Rauten, v = ausgerollt
 float hw=vShp.z*.5,L=vShp.y,e=max(D_+.08,vP.y-v*L),in_=inside(e),u=abs(vP.x)-hw; lay(uInk,inside(e-.1)*.85); lay(nPlum*.85,in_); lay(nPlum*1.5,engLines(vP.y*1.3,.3)*in_); lay(vec3(.16,.22,.34),inside(max(u+.2,-(u+.86)))*in_*.95);
 lay(nGold*.85,ln(D_+.24,.05)*in_); lay(nGold*.85,ln(u+.92,.04)*in_); float z=abs(fract(vP.y/.9)-.5)*.9; lay(nGold,ln(u+.57+(z-.225)*1.1,.035)*in_); lay(nCloth,inside(length(vec2(u+.57,z-.02))-.075)*in_);
 vec2 q=vec2(abs(vP.x),abs(fract(vP.y/3.6)-.5)*3.6); float d=q.x*.95+q.y-1.45; lay(vec3(.16,.22,.34),inside(d)*in_); lay(nGold,ln(d,.045)*in_); lay(nPlum*.85,inside(d+.5)*in_); lay(nGold*.9,ln(d+.62,.022)*in_); lay(nCloth,inside(length(q)-.2)*in_); lay(uInk,ln(length(q)-.2,.025)*in_); lay(nCloth*.9,ln(abs(fract(vP.x*3.)-.5)/3.,.03)*step(vP.y,.32)*in_); }
void nPull(float v){ // Vorhangbahnen strömen nach innen: Saum hinter Saum, die Fransen voran, dazwischen nur schmale Spalten
 float a=pol(C),n=22.,x=a*n+.1*sin(rr*1.1+T*3.),k=mod(floor(x),n),h=h1(k+4.),W=TAU*rr/n,s=(fract(x)-.5)*W,P=4.4,y=mod(rr+T*8.+h*P,P),e=max(abs(s)-W*(.47-.07*smoothstep(1.2,0.,y)),max(.62+.07*sin(s*9.+h*6.)-y,y-P+.12)),in_=inside(D_+.1)*smoothstep(1.4,2.8,rr); lay(nDeep,inside(D_)*.55*smoothstep(1.4,2.8,rr));
 lay(uInk,inside(e-.05)*in_); lay(nPlum*1.05,inside(e)*in_); float f=s*4.2/max(.6,W*.5); lay(nDeep*1.3,engLines(f+.2*sin(y*1.4+h*9.),.42)*inside(e)*in_*.85); lay(nPlum*2.6,ln(s-W*.17-.05*sin(y*2.),.02)*inside(e+.05)*in_); lay(nGold,ln(y-.78-.07*sin(s*9.+h*6.),.045)*inside(e)*in_);
 lay(nGold*.9,ln(abs(fract(s*5.)-.5)/5.,.022)*step(abs(s),W*.4)*step(.22,y)*step(y,.64)*in_); lay(uInk,ln(D_+.1,.09)*.8); lay(nPlum*3.2,ln(D_+.1+.06*sin(a*TAU*40.),.035)); L*=.86; }
void nGrief(float v){ // Schneestaub, der flach über den Boden jagt
 float a=pol(C),n=nz(C*.09+vec2(T*.03,fract(vEx.z)*5.)),in_=inside(D_),g=max(0.,1.-vEx.w*1.4); lay(cD*.75,in_*.5); lay(cM,engLines(rr*1.3+n*2.2,.42*g)*in_*.9); lay(cK,iso(rr*1.3+n*2.2+.2,.07*g)*in_*step(.4,nz(C*.2+3.))); vec2 q=C/.5+vec2(sin(a*TAU),cos(a*TAU))*-T*.6,id=floor(q),f=(fract(q)-.5)*.5; float h=h2(id),l=length(f),st=abs(fract(pol(f)*6.)-.5)/6.*TAU*l; lay(cK*1.25,ln(st,.014)*step(l,.13)*step(.6,h)*in_); }
void nTone(float v){ // zersprungene Klangringe laufen auseinander
 float a=pol(C),g=max(0.,1.-vEx.w*1.5),x=rr*2.3-vEx.w*3.,k=floor(x),on=step(.3,fract(a*(5.+mod(k,4.))+h1(k)*3.+vEx.w*.3)),in_=inside(D_); lay(nDeep,in_*.4*g); lay(uInk,iso(x,.17*g)*on*in_*.7); lay(nGold*1.5,iso(x,.08*g)*on*in_); lay(nGold,ln(spoke(a,rr,14.,h1(3.)),.016)*step(R*.72,rr)*in_*g); }
void sDawn(int m,float v){ if(m<20){ if(m<17){ if(m==14) nShade(v); else if(m==15) nPall(v); else nDim(v); } else if(m==17) nDust(v); else if(m==18) nWax(v); else nBell(v); } else if(m<23){ if(m==20) nStrip(v); else if(m==21) nLine(v); else nSnap(v); } else if(m==23) nCarpet(v); else if(m==24) nPull(v); else if(m==25) nGrief(v); else nTone(v); }
`;
