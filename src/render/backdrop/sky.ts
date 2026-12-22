import * as THREE from 'three';
import { DISPLAY_GLSL, NIGHT_GLSL, type NightUniforms } from './nightGlsl';

const VERT = /* glsl */`varying vec3 vDir; uniform mat4 uPInv,uCamW; void main(){ vec4 v=uPInv*vec4(position.xy,1.,1.); vDir=mat3(uCamW)*(v.xyz/v.w); gl_Position=vec4(position.xy,1.,1.); }`;
const FRAG = /* glsl */`
varying vec3 vDir; ${NIGHT_GLSL}
// Rauschen mit Ableitung (x Wert, yz Gradient)
vec3 nd(vec2 p){ vec2 i=floor(p),f=fract(p),u=f*f*f*(f*(f*6.-15.)+10.),du=30.*f*f*(f*(f-2.)+1.); vec4 h=fract(sin(vec4(dot(i,vec2(127.1,311.7)),dot(i+vec2(1,0),vec2(127.1,311.7)),dot(i+vec2(0,1),vec2(127.1,311.7)),dot(i+1.,vec2(127.1,311.7))))*43758.5453); float k1=h.y-h.x,k2=h.z-h.x,k4=h.x-h.y-h.z+h.w; return vec3(h.x+k1*u.x+k2*u.y+k4*u.x*u.y,du*vec2(k1+k4*u.y,k2+k4*u.x)); }
// Gebauschte Wolkenhöhe: Grundform plus runde Ballen mit scharfen Kehlen
vec3 billow(vec2 p){ vec3 s=nd(p)*.52; float a=.30,f=1.9; for(int i=0;i<4;i++){ vec3 n=nd(p*f+float(i)*7.3)*2.; n.x-=1.; float g=n.x<0.?-1.:1.; s+=vec3(abs(n.x),n.yz*g*f)*a*.62; f*=2.13; a*=.50; } return s; }
// Wolkenbank: rgb, dazu der Abstand zum Rand in Bildpunkten: bis 1 blendet er ein (cover), ab 3 ist ringsum alles deckend
vec4 bank(vec2 q,float px,vec2 sc,vec2 off,float thr,float dark){
 vec2 p=q*sc+off; p+=(vec2(n1(p*vec2(.9,1.6)),n1(p*vec2(1.1,1.5)+9.))-.5)*vec2(.9,.42); vec3 h=billow(p); float d=h.x-thr; if(d<0.) return vec4(0.);
 float r=length(q); vec2 L=-q/max(r,.01); vec2 g=-h.yz*vec2(sc.x/sc.y,1.); float edge=smoothstep(.20,0.,d);
 float lam=clamp(.5+.42*dot(g,L)/(.55+length(g)*.6),0.,1.); float near=exp(-max(r-1.,0.)*.30);
 float tone=mix(.05,.98,lam*lam)*mix(.16,1.,near)*dark; tone+=edge*near*(.35+.65*lam)*.55; tone=clamp(tone,.03,1.);
 // Linien folgen der Wölbung: Schräglage plus Höhe
 float c=dot(p,vec2(.35,1.))*9.+h.x*7.5; float ink=lineSet(c,max(fwidth(c),px*sc.y*4.),clamp(1.-tone*1.06,.0,.84)); float c2=dot(p,vec2(1.,-.55))*10.-h.x*5.; ink=max(ink,lineSet(c2,max(fwidth(c2),px*sc.y*4.),clamp((.34-tone)*1.7,0.,.5)));
 float rim=1.-smoothstep(.6,1.6,d/max(fwidth(h.x),1e-4)); vec3 col=mix(nightWash(tone*.92+.05),nightInk(tone),max(ink,rim*.9*(1.-near*.4)));
 return vec4(col,d/max(fwidth(h.x),1e-4)); }
vec3 cover(vec3 under,vec4 b){ return b.a<1.?mix(under,b.rgb,smoothstep(0.,1.,b.a)):b.rgb; }
void main(){
 vec3 dir=normalize(vDir); vec2 q=sunQ(dir); float r=length(q),px=max(length(vec2(dFdx(q.x),dFdy(q.x))),1e-5),a=atan(q.x,-q.y); // Naht oben
 if(dot(dir,uSun)<.1) r=40.;
 float e=max(r-1.,0.);
 // Wolken zuerst: Was sie voll decken, wird dahinter nicht gerechnet
 float low=smoothstep(.9,-2.2,q.y),top=smoothstep(2.6,5.,q.y),side=smoothstep(2.6,7.,abs(q.x)); float th=.60-.16*max(low*.8,max(top*.9,side*.75))+.20*smoothstep(1.7,.6,length(q-vec2(0.,.35)));
 vec4 front=bank(q,px,vec2(.13,.50),vec2(uTime*.0035-1.,4.17),th,.9); vec3 col=vec3(0.); if(front.a<3.){
 // --- hintere Wolkenschleier, in Zügen gezogen
 float open=smoothstep(3.1,1.15,length(q*vec2(.9,1.1)));
 vec4 back=r>1.-px*5.?bank(q,px,vec2(.15,.62),vec2(3.7+uTime*.002,1.3),.44+.26*open+.03*smoothstep(1.,5.,q.y),.62):vec4(0.); /* hinter der Scheibe liegt nichts zu sehen */
 if(back.a<3.&&r>1.-px*1.3){
 // --- Himmelsgrund: Strahlenkranz aus Linien, zu den Rändern hin Nacht
 float ray=n1(vec2(a*7.+uTime*.012,3.))*.6+n1(vec2(a*19.-uTime*.02,8.))*.4; float shaft=smoothstep(.34,.72,ray);
 float tone=.66*exp(-e*1.15)+.40*exp(-e*.26)*(.22+.95*shaft)+.03; tone+=.05*(n1(q*vec2(.5,1.4)+4.)-.5);
 float wob=a+.010*sin(r*2.3+a*9.)+.004*sin(r*7.1); float ink=lineSet(wob*40.,40.*px/max(r,.3),clamp(1.02-tone*1.02,.0,.86));
 float ring=lineSet(r*9.+.35*n1(vec2(a*5.,r*1.5)),9.*px,clamp((.30-tone)*2.4,0.,.42)); ink=max(ink,ring);
 col=mix(nightWash(tone),nightInk(tone),ink);
 // --- Sterne: gestochene Kreuze und Punkte
 { vec2 s=q*1.7,id=floor(s),f=fract(s)-.5; float h=n1(id*3.71+.5); if(h>=.52&&r>1.2){ vec2 o=(vec2(n1(id*5.3+.5),n1(id*7.7+.5))-.5)*.7; f-=o; float sp=px*1.7,m=smoothstep(1.2,4.,r); float big=step(.80,h); float tw=.75+.25*sin(uTime*1.3+h*90.);
  float arm=mix(1.6,5.5,big)*sp*tw; float cr=max(smoothstep(sp*.75,sp*.2,abs(f.x))*smoothstep(arm,arm*.15,abs(f.y)),smoothstep(sp*.75,sp*.2,abs(f.y))*smoothstep(arm,arm*.15,abs(f.x))); cr=max(cr,smoothstep(sp*1.5,sp*.8,length(f)));
  col=mix(col,mix(vec3(.72,.80,1.),vec3(1.,.93,.80),step(.9,h)),cr*m); } }
 }
 col=cover(col,back);
 // --- Korona: weißglühender Ring, Protuberanzen, gestochene Strahlen
 if(r>=1.&&r<9.){ float ph=a*40.; float len=.35+2.6*pow(n1(vec2(a*5.5+uTime*.03,2.)),2.4)+1.1*pow(n1(vec2(a*17.-uTime*.05,5.)),3.);
  float t=clamp(e/len,0.,1.); float w=(1.-t)*(1.-t)*.92; float st=lineSet(ph,40.*px/max(r,.3),w)*step(1.,r); vec3 sc=mix(vec3(1.,.96,.90),mix(vec3(.45,.62,1.),vec3(.62,.36,1.),smoothstep(.35,.8,n1(vec2(a*3.,11.)))),smoothstep(0.,.55,t));
  col=mix(col,sc*(.92+.75*(1.-t)*(1.-t)),st*(1.-.55*t));
  float fl=.05+.40*pow(n1(vec2(a*4.6+2.,uTime*.05)),3.2)+.07*n1(vec2(a*21.,uTime*.16)); float in_=1.-smoothstep(fl-px*1.5,fl+px*1.5,e); if(r>1.&&fl>.10){ float cv=e/fl; float fi=lineSet(ph*.9+cv*4.*sin(a*13.),40.*px/r,.42); vec3 pc=mix(vec3(.45,.55,1.),vec3(.66,.26,1.),n1(vec2(a*6.,4.))); col=mix(col,mix(pc*1.55,vec3(1.3,1.2,1.45),(1.-cv)*(1.-cv)),in_*(1.-.65*fi)); }
  float halo=exp(-e*30.); col+=vec3(1.,.93,.86)*halo*2.1*step(1.,r); }
 // --- Scheibe: Tusche mit feinen Randlinien
 float inside=1.-smoothstep(1.-px*1.2,1.+px*1.2,r); vec3 disc=mix(vec3(.004,.005,.014),vec3(.10,.085,.26),lineSet(r*34.,34.*px,smoothstep(.62,1.,r)*.42*(.55+.45*sin(a+.7)))); col=mix(col,disc,inside);
 }
 col=cover(col,front);
 // Horizontdunst
 float hz=smoothstep(.10,-.02,dir.y); vec2 qh=q; col=mix(col,nightWash(hazeTone(qh)*.95),hz*.75);
 gl_FragColor=vec4(col,1.); ${DISPLAY_GLSL}
}`;

/** Himmel als bildfüllende Fläche auf der Fernebene; Strahlen, Wolken und Korona liegen in Himmelsrichtungen fest. */
export function createSky(u: NightUniforms): THREE.Mesh {
  const m = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), new THREE.ShaderMaterial({ uniforms: u, vertexShader: VERT, fragmentShader: FRAG, depthWrite: false })); m.frustumCulled = false; m.renderOrder = 5; return m;
}
