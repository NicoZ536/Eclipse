/**
 * Bodenbilder der Jagd. Alle teilen sich den Stil `hunt`: Der ganzzahlige Teil des Zufallswerts wählt das Bild, der Fortschritt steht verschlüsselt in vSt.w (siehe je Bild).
 * Nur `front` trägt Rot, denn nur sie trifft jemanden.
 */
export const HUNT_ART = { march: 0, linen: 1, sun: 2, count: 3, front: 4, gap: 5, wet: 6, ring: 7, fuse: 8, shade: 9, paws: 10, rack: 11, crank: 12, fur: 13 } as const;
export type HuntArt = keyof typeof HUNT_ART;
export const HUNT_GROUND = /* glsl */`
/* im Uhrzeigersinn ab Bildmitte oben: 0..1 */ float hClock(vec2 p){ return fract(-.375-pol(p)); }
// Platten im Kranz: n Stück auf Halbmesser Q, halbe Höhe h; Abstand zur Kante der Platte, an der p liegt
float hPlate(float c,float r,float n,float Q,float h,float gap){ float s=(abs(fract(c*n)-.5)-.5)/n*TAU*Q+gap; return max(s,abs(r-Q)-h); }
void hMarch(float v){ // Staub am Rand hüpft mit jedem Schlag, eine dünne Welle läuft hinaus
 float hop=exp(-v*5.),n=floor(R*5.6),k=(pol(C)+T*.004)*n,h=h1(mod(floor(k),n)+1.),u=(abs(fract(k)-.5)-.34)/n*TAU*rr,y=rr-R+.34-.16*hop*h; float b=max(u,abs(y)-.07-.1*hop*h); lay(uInk,inside(b-.05)*.6); lay(mix(cM,cK,.35),inside(b)); lay(cD,inside(b)*engLines(C.x+C.y,.4)*.5);
 lay(cM*.9,ln(rr-R*min(1.,v*2.1),.05*(1.-v))*step(v,.48)*.8); lay(cK,ln(u+.1,.02)*step(abs(rr-R+.72+.2*hop),.1)*.8); }
void hLinen(float v){ // Verbandstuch unter dem Gefallenen, ringsum schließen sich Stiche
 vec2 q=vec2(C.x*.966+C.y*.259,C.y*.966-C.x*.259); float e=max(abs(q.x)-.5-.05*sin(q.y*4.),abs(q.y)-.82-.05*sin(q.x*7.)),f=max(abs(q.y+.2)-.3-.04*sin(q.x*5.),abs(q.x)-.88); e=min(e,f); vec3 cl=vec3(.84,.79,.66); lay(uInk,inside(e-.05)*.75); lay(cl,inside(e)); lay(vec3(.42,.38,.34),engLines((f<0.?q.x:q.y)*2.2,.26)*inside(e)*.6); lay(uInk,ln(f,.02)*inside(e)*.6);
 float c=hClock(C),n=24.,b=hPlate(c,rr,n,R*.9,.075,.05),on=step((floor(c*n)+.5)/n,v); lay(uInk,inside(b-.04)*.8); lay(mix(cD*1.2,mix(cK,cM,.4)*1.2,on),inside(b)); }
void hSun(float v){ // Schwarze Sonne aus Stoffbahnen, Goldsaum, flatternde Enden
 float n=12.,k=pol(C)*n,i=floor(k),h=h1(mod(i,n)+3.),fl=sin(T*3.+h*20.+rr*1.6),s=(fract(k)-.5)/n*TAU*rr+.09*fl*smoothstep(.3,1.,rr/R),w=R*.095*(1.-.25*rr/R),e=max(abs(s)-w,rr-R*(.92+.025*fl)+abs(s)*-.9+w*.5),in_=inside(e)*step(R*.2,rr); lay(uInk,inside(e-.06)*step(R*.2,rr)*.5); lay(vec3(.045,.035,.075),in_*.62); lay(vec3(.17,.14,.26),engLines(rr*.9+s*.6,.22)*in_*.8); lay(cM*.85,ln(abs(s)-w+.13,.026)*inside(e+.05)*step(R*.3,rr));
 lay(uInk,inside(rr-R*.27)*.35); lay(cM*.95,ln(rr-R*.27,.04)); lay(cM*.8,ln(rr-R*.18-.03*sin(pol(C)*TAU*12.),.022)); lay(uInk,ln(rr-R+.05+.05*sin(pol(C)*TAU*22.+T*4.),.075)*.8); lay(cM*.8,ln(rr-R+.05+.05*sin(pol(C)*TAU*22.+T*4.),.03)); }
void hCount(float v){ // v = Schlag 1..4 + Weg zum nächsten: offene Kerben leuchten, in der nächsten läuft der Takt mit
 float b=floor(v+.001),f=min(1.,v-b),c=hClock(C),i=floor(c*4.),pop=exp(-f*7.),on=step(i+.5,b),last=step(abs(i-b+1.),.5),Q=R*.8+.09*on+.12*last*pop,e=hPlate(c,rr,4.,Q,.17,.13); lay(uInk,inside(e-.07)*.9); lay(cD*.75,inside(e)*(1.-on)); float nx=mod(b,4.); lay(cM*.75,inside(max(e+.05,(fract(c*4.)-f)*1.5))*step(abs(i-nx),.5)*(b>3.5?0.:1.)); lay(mix(cM,cK,.25+.75*last*pop)*(1.05+.5*last*pop),inside(e)*on); lay(uInk,ln(e+.06,.014)*on*.8);
 float full=step(3.5,b); lay(cK*1.5,ln(rr-R*(1.02-.1*f),.05*pop)*full); }
void hFront(float v){ // v = Halbmesser der Front in Metern; dahinter ist es vorbei, davor kommt sie noch
 vec3 red=vec3(1.,.028,.007),hot=vec3(1.6,.62,.22); float in_=inside(D_),a=rr-v,b=max(a,-a-1.1),z=.09*sin(pol(C)*TAU*23.+T*9.); lay(red*.62,in_*step(0.,a)*.13); lay(red,engLines((vP.x+vP.y)*.707,.12)*in_*step(0.,a)*.7); lay(vec3(.07,.022,.012),inside(b+z-.1)*in_*.8); lay(red*.95,inside(b+z)*in_*.92); lay(hot,engLines(rr*2.2-T*3.,.34)*inside(b+z+.1)*in_*.8); lay(vec3(1.9,1.2,.6),ln(a+z+.08,.07)*in_); lay(red*1.2,ln(D_+.05,.05)*step(-1.1,a)); }
void hGap(float v){ // sichere Gasse: warm und hell wie jeder rettende Kreis, Winkel zeigen hinaus
 vec3 pap=vec3(1.05,.95,.72),gold=vec3(1.5,1.08,.42); float in_=inside(D_)*step(.9,rr),far=smoothstep(R,R*.6,rr); lay(pap,in_*.3*far); float u=C.y+abs(C.x)*.75,x=u/1.25-T*.8; lay(uInk,iso(x+.05,.2)*in_*far*.5); lay(mix(pap*1.3,gold,.3),iso(x,.13)*inside(D_+.22)*step(1.1,rr)*far); lay(uInk,ln(D_+.09,.12)*step(.9,rr)*.75*far); lay(pap*1.5,ln(D_+.09,.06)*step(.9,rr)*far); }
void hWet(float v){ // v = Restnässe: trocknet zum Ende hin von den Rändern, in den Pfützen steht das Wasser am längsten
 float n=nz(vP*.21+fract(vEx.z)*3.),m=nz(vP*.5+7.),y=clamp(vP.y/vShp.y,0.,1.),dry=(1.-v)*sqrt(1.-v),e=D_+.12+(n-.4)*.55+dry*(1.25+.9*y)*(1.25-n),in_=inside(e); if(e>.2) return; lay(vec3(.05,.07,.12),in_*.4); lay(cD*.9,in_*.3); lay(vec3(.03,.05,.09),ln(e+.03,.05)*.5);
 float pd=.5-n-.25*m+.1*dry+max(0.,e+.35)*1.2,p=inside(pd*1.6); lay(mix(cD,cM,.4)*.92,p*.74); lay(cD*.7,engLines(rr*.9+n*2.-T*.25,.16)*p*.7); lay(cK*1.1,ln(pd*1.6+.05,.026)); lay(uInk,ln(pd*1.6-.02,.018)*.7);
 vec2 w=vec2(vP.x+vP.y,vP.y-vP.x)*.707; float g=nz(vec2(w.x*.3,w.y*.07)+vec2(T*.012,3.)); lay(vec3(1.15,1.28,1.34),engLines(w.x*.8+.25*n,.17)*smoothstep(.56,.72,g)*inside(e+.2)); lay(cK,ln(e+.04,.026)*step(.3,m)); vec2 f=fract(vP/1.7+.3)-.5,id=floor(vP/1.7+.3); float ph=fract(T*.5+h2(id)); lay(cK,ln(length(f)*1.7-.5*ph,.02*(1.-ph))*step(.55,h2(id+4.))*inside(e+.4)); }
void hRing(float v){ // v = Rest: ein Band läuft im Uhrzeigersinn leer
 float c=hClock(C),e=abs(rr-R*.88)-R*.085,on=step(c,v); lay(uInk,inside(e-.055)*.85); lay(cD*.7,inside(e)); lay(mix(cM,cK,.35)*1.15,inside(e+.015)*on); lay(cD,engLines(rr*2.+c*5.,.24)*inside(e+.02)*on*.5); vec2 q=vec2(sin((-.375-v)*TAU),cos((-.375-v)*TAU))*R*.88; float d=length(C-q)-R*.12; lay(uInk,inside(d-.04)*step(v,.995)); lay(cK*1.4,inside(d)*step(v,.995)); }
void hFuse(float v){ // v = Weg des Funkens
 float wob=.07*sin(vP.y*2.6+fract(vEx.z)*6.)+.03*sin(vP.y*6.1),s=v*vShp.y,x=vP.x-wob,on=step(s,vP.y)*step(vP.y,vShp.y),was=step(0.,vP.y)*step(vP.y,s); lay(uInk,ln(x,.12)*on*.9); lay(vec3(.9,.76,.5),ln(x,.07)*on); lay(vec3(.36,.26,.17),ln(x,.07)*on*engLines(vP.y*3.4+x*7.,.3)*.8); lay(vec3(.03,.025,.03),ln(x+.03*sin(vP.y*21.),.09)*was*step(.3,nz(vec2(vP.y*.6,1.)))*.85);
 vec2 q=vec2(x,vP.y-s); float l=length(q),st=l-.12-.12*abs(sin(atan(q.x,q.y)*4.+T*17.)); lay(uInk,inside(st-.06)*.7); lay(vec3(1.9,1.3,.42),inside(st)); lay(vec3(2.4,2.2,1.6),inside(l-.08)); }
void hShade(float v){ if(v<0.){ lay(vec3(.012,.008,.03),smoothstep(R,R*.35,rr)*.8); return; } // weicher Schatten am Boden, Füße in der Mitte, der Kopf fällt dorthin, wohin alle Schatten fallen; v < 0: runder Fleck unter einem Stürzenden
 float s_=sin(vPos.w),c_=cos(vPos.w); vec2 q=vec2(vP.x,vP.y),w=vec2(c_*q.x+s_*q.y,c_*q.y-s_*q.x)+vec2(v,0.); float a=length(w*vec2(1.,1.15))-.62,k=clamp(w.x/2.1,0.,1.),b=length(vec2(w.x-k*2.1,w.y))-mix(.5,.3,k); vec2 h=w-vec2(2.35,0.); b=min(b,length(h)-.33); float e=min(a,b); lay(vec3(.012,.008,.03),smoothstep(.34,-.36,e)*.7); }
void hPaws(float v){ // Pfoten laufen im Kreis um die Beute
 float n=7.,k=pol(C)*n-T*.75,i=mod(floor(k),n),h=mod(i,2.)*2.-1.,s=(fract(k)-.5)/n*TAU*rr,y=rr-R*.76-h*.12; vec2 q=vec2(s,y)*1.25; float d=length(vec2(q.x*1.2,q.y))-.12; for(int j=0;j<4;j++){ float w=(float(j)-1.5)*.62; d=min(d,length(q-vec2(cos(w)*.21,sin(w)*.23))-.052); } lay(uInk,inside(d-.045)*.9); lay(mix(uPaper,cK,.4)*1.05,inside(d)); lay(uInk,ln(rr-R+.03,.03)*.45); lay(cK*.9,ln(rr-R+.03,.013)*step(.35,fract(pol(C)*24.+T*.2))); }
void hRack(float v){ // v = Fehlschüsse von drei: leere Fächer füllen sich
 float c=hClock(C),i=floor(c*3.),e=hPlate(c,rr,3.,R*.84,.1,.12),on=step(i+.5,v); lay(uInk,inside(e-.05)*.85); lay(cD*.8,inside(e)); lay(mix(cM,cK,.3)*1.1,inside(e+.02)*on); lay(cM*.9,ln(e+.02,.014)*(1.-on)); }
void hCrank(float v){ // Zahnrad der Kurbel, innen läuft der Rest der Zeit ab
 float n=16.,c=hClock(C),t=smoothstep(.2,.3,abs(fract(pol(C)*n+floor(T*6.)*.25+smoothstep(.0,.6,fract(T*6.))*.25)-.5)),e=max(rr-R*(.8+.13*t),R*.62-rr); lay(uInk,inside(e-.05)*.85); lay(cM,inside(e)); lay(cD,engLines((C.x-C.y)*1.4,.3)*inside(e)*.7); lay(cK,ln(e+.03,.016)*.8); float g=abs(rr-R*.71)-.05; lay(uInk,inside(g-.02)); lay(vec3(1.5,1.02,.36),inside(g)*step(c,v)); }
void hFur(float v){ // v = Art + Rest·0,99 + 4·Pelze: weiß und glatt, dick und zottig, mit Zeichen bestickt, keiner mehr
 float ly=floor(v/4.),k=floor(v-ly*4.),p=min(1.,fract(v)/.99),c=hClock(C),n=k<.5?64.:k<1.5?30.:k<2.5?44.:26.,q=c*n+(k>.5&&k<1.5?.35*sin(rr*9.):.12*sin(rr*5.)),h=h1(mod(floor(q),n)+k*7.),on=step((floor(q)+.5)/n,p),a0=R*.7,a1=R*(k<.5?.93:k<1.5?.84+.2*h:.95)-(1.-on)*R*.13,y=(rr-a0)/(a1-a0),s=abs(fract(q)-.5)/n*TAU*rr,w=(.5/n*TAU*R)*(k<1.5&&k>.5?1.15:.95)*(1.-smoothstep(.45,1.,y)); vec3 f=k<.5?vec3(1.,.98,.92):k<1.5?vec3(.42,.27,.17):k<2.5?vec3(.36,.38,.62):vec3(.62,.8,.95),lo=f*.45; float in_=step(0.,y)*step(y,1.);
 if(k>2.5){ lay(uInk,ln(rr-R*.82,.05)*.6); lay(f*.5,ln(rr-R*.82,.025)); lay(mix(f,vec3(1.2),.4),ln(s,.05)*step(abs(rr-R*.82-.03*sin(T*31.)),.13)*on); return; }
 lay(uInk,inside(max(s-w-.03,max(-(rr-a0)-.05,rr-a1-.05)))*.9); lay(mix(lo,f,on),inside(s-w)*in_); lay(lo*.8,ln(s,.014)*in_*(k<.5?.35:.8)); if(k>1.5) lay(vec3(1.25,1.15,.7),runes(pol(C),rr,R*.8,.13,12.,0.,5.)*step(c,p)); for(int j=0;j<3;j++) if(float(j)<ly-.5) { lay(uInk,ln(rr-R*.6+.11*float(j),.04)*.7); lay(vec3(1.1,1.,.8),ln(rr-R*.6+.11*float(j),.016)); } }
void sHunt(){ int m=int(floor(vEx.z+.001)); float v=vSt.w; if(m>13){ sDawn(m,v); return; } // Land im Morgen, siehe zonesMorningFoesGround.ts
 if(m<7){ if(m<3){ if(m==0) hMarch(v); else if(m==1) hLinen(v); else hSun(v); } else if(m==3) hCount(v); else if(m==4) hFront(v); else if(m==5) hGap(v); else hWet(v); }
 else if(m<11){ if(m==7) hRing(v); else if(m==8) hFuse(v); else if(m==9) hShade(v); else hPaws(v); } else if(m==11) hRack(v); else if(m==12) hCrank(v); else hFur(v); }
`;
