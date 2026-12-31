import * as THREE from 'three';
import { DISPLAY_GLSL } from '../backdrop/nightGlsl';
import { engraveUniforms } from '../style/engraving';

/** Himmel einer Einstellung. Farben als Text, Sonne als Richtung mit Radius (Tangens). */
export interface SkyLook {
  zen: string; mid: string; hor: string; /** Tuschefarbe der Linien */ line: string; sun: string; /** Radius der Scheibe, 0 = keine */ r: number;
  /** Leuchthof 0..1 */ halo: number; /** 0 = Sonne, 1 = schwarze Scheibe mit Korona */ dark: number; clouds: number; /** Lichtkante der Wolken */ lit: string; stars: number; /** Strichstärke */ ink: number; /** Strahlenkranz 0..1 */ rays: number;
}
export function createSkyUniforms() {
  const c = () => ({ value: new THREE.Color() });
  return { ...engraveUniforms, uTime: { value: 0 }, uZen: c(), uMid: c(), uHor: c(), uLineC: c(), uSunC: c(), uLit: c(), uS: { value: new THREE.Vector3(0, 0.2, -1) }, uSX: { value: new THREE.Vector3(1, 0, 0) }, uSY: { value: new THREE.Vector3(0, 1, 0) }, /** Radius, Hof, Finsternis, Wolken */ uA: { value: new THREE.Vector4(0.1, 1, 0, 0.4) }, /** Sterne, Tusche, Strahlen, Aufreißen */ uB: { value: new THREE.Vector4(0, 1, 1, 0) }, uPInv: { value: new THREE.Matrix4() }, uCamW: { value: new THREE.Matrix4() } };
}
export type SkyUniforms = ReturnType<typeof createSkyUniforms>;
const up = new THREE.Vector3(0, 1, 0), tint = new THREE.Color();
export function setSky(u: SkyUniforms, a: SkyLook, b: SkyLook, k: number) {
  for (const [n, q] of [['uZen', 'zen'], ['uMid', 'mid'], ['uHor', 'hor'], ['uLineC', 'line'], ['uSunC', 'sun'], ['uLit', 'lit']] as const) u[n].value.set(a[q]).lerp(tint.set(b[q]), k);
  const m = (x: number, y: number) => x + (y - x) * k; u.uA.value.set(m(a.r, b.r), m(a.halo, b.halo), m(a.dark, b.dark), m(a.clouds, b.clouds)); u.uB.value.set(m(a.stars, b.stars), m(a.ink, b.ink), m(a.rays, b.rays), 0);
}
export function aimSun(u: SkyUniforms, dir: THREE.Vector3) { u.uS.value.copy(dir).normalize(); u.uSX.value.crossVectors(u.uS.value, up).normalize(); u.uSY.value.crossVectors(u.uSX.value, u.uS.value); }

/** Linienschar und Rauschen wie im Titelbild */
export const LINES_GLSL = /* glsl */`
float lineSet(float c,float fw,float w){ if(w<=0.) return 0.; float lod=log2(max(fw,1e-7)*uLinePx),fl=floor(lod),t=lod-fl,k=exp2(-fl),u=c*k,de=abs(u-2.*floor(u*.5+.5)),aa=fw*k*.75+.01;
 float a=1.-smoothstep(-aa,aa,de-w*.5*(1.+t)),b=(1.-smoothstep(-aa,aa,1.-de-w*.5*(1.-t)))*smoothstep(1.,.85,t); return max(a,b)*smoothstep(0.,.12,w); }
float n1(vec2 p){ vec2 i=floor(p),f=fract(p); f=f*f*(3.-2.*f); vec4 h=fract(sin(vec4(dot(i,vec2(127.1,311.7)),dot(i+vec2(1,0),vec2(127.1,311.7)),dot(i+vec2(0,1),vec2(127.1,311.7)),dot(i+1.,vec2(127.1,311.7))))*43758.5453); return mix(mix(h.x,h.y,f.x),mix(h.z,h.w,f.x),f.y); }
float fb(vec2 p){ return n1(p)*.5+n1(p*2.03+7.1)*.27+n1(p*4.1+3.7)*.15+n1(p*8.3+1.3)*.08; }
`;
const VERT = /* glsl */`varying vec3 vDir; uniform mat4 uPInv,uCamW; void main(){ vec4 v=uPInv*vec4(position.xy,1.,1.); vDir=mat3(uCamW)*(v.xyz/v.w); gl_Position=vec4(position.xy,1.,1.); }`;
const FRAG = /* glsl */`
varying vec3 vDir; uniform vec3 uZen,uMid,uHor,uLineC,uSunC,uLit,uS,uSX,uSY; uniform vec4 uA,uB; uniform float uTime,uLinePx; ${LINES_GLSL}
void main(){ vec3 d=normalize(vDir); float y=d.y,R=max(uA.x,1e-3); vec2 q=vec2(dot(d,uSX),dot(d,uSY))/(max(dot(d,uS),.06)*R); if(dot(d,uS)<.05) q=vec2(60.);
 float r=length(q),e=max(r-1.,0.),px=max(length(vec2(dFdx(q.x),dFdy(q.x))),1e-5),a=atan(q.x,-q.y),wide=e*R; /* wide: Abstand im Tangensmaß */
 vec3 c=mix(uHor,uMid,smoothstep(-.01,.20,y)); c=mix(c,uZen,smoothstep(.12,.70,y));
 float shaft=0.; if(uB.z>0.) shaft=smoothstep(.36,.70,n1(vec2(a*6.+uTime*.015,3.))*.6+n1(vec2(a*17.-uTime*.02,8.))*.4)*uB.z;
 float halo=clamp((exp(-wide*2.2)*.50+exp(-wide*8.)*.55)*(1.+.55*shaft)*uA.y,0.,1.); vec3 glow=mix(uSunC,uLit,.25); c=mix(c,glow,halo*(1.-uA.z*.45));
 /* Tonwert steuert die Strichstärke: hell = Papier, dunkel = dichte Lage */
 float l=dot(c,vec3(.299,.587,.114)),want=.92-l*1.25-halo*.5,ink=0.;
 if(want+2.*fwidth(want)>0.){ /* im Hellen steht kein Strich; der Zuschlag hält ganze Bildpunktgruppen zusammen, sonst stimmte fwidth(hy) nicht */ float need=clamp(want,.0,.72)*uB.y,wob=a+.012*sin(r*1.3+a*9.); ink=lineSet(wob*44.,44.*px/max(r,.4),need*(.35+.65*smoothstep(.02,.3,wide))*mix(.5,1.,uB.z))*smoothstep(.05,.45,dot(d,uS));
 float hy=y*150.+3.*n1(vec2(d.x*7.,y*30.)); ink=max(ink,lineSet(hy,max(fwidth(hy),1e-5),need*.62*(1.-.7*uB.z))); }
 /* Wolkenbänke in der Tiefe: flach über dem Land, zur Sonne hin mit heller Kante */
 if(uA.w>0.&&y>-.02){ vec2 p=d.xz/(max(y,0.)+.16)*vec2(.75,1.5)+vec2(uTime*.012,0.); p+=.5*vec2(n1(p*1.3),n1(p*1.1+5.)); float th=.66-.30*uA.w,f=n1(p)*.5+n1(p*2.03+7.1)*.27; c=mix(c,uLineC,ink); ink=0.;
  if(f+.23+2.*fwidth(f)>th){ /* sonst reichen auch die feinen Lagen nicht mehr bis zur Wolke; Zuschlag wie oben */ f+=n1(p*4.1+3.7)*.15+n1(p*8.3+1.3)*.08; float ce=p.y*9.+f*14.,cw=max(fwidth(ce),1e-5);
  if(f>th){ float b=smoothstep(th,th+.10,f)*smoothstep(-.02,.06,y)*(1.-.75*smoothstep(.55,.95,y)); float f2=fb(p-normalize(uS.xz+1e-4)*vec2(.10,.2)),lam=clamp(.5+(f-f2)*4.5,0.,1.)*(.4+.6*exp(-wide*.9)); vec3 dk=mix(uMid*.72,uZen,.35),cc=mix(dk,uLit,lam*lam); float ci=lineSet(ce,cw,clamp(.62-lam*.75,0.,.6)*uB.y);
  float rim=smoothstep(th-.012,th+.012,f)*(1.-smoothstep(th+.012,th+.05,f)); cc=mix(cc,uLineC,ci); cc=mix(cc,uLit*1.12,rim*exp(-wide*.8)*.8); c=mix(c,cc,b*.92); } } }
 if(uB.x>0.){ vec2 s=vec2(atan(d.x,-d.z)*24.,y*30.),id=floor(s),g=fract(s)-.5; float fs=max(length(vec2(dFdx(s.x),dFdy(s.y))),1e-4),h=y>.05&&r>1.5&&max(abs(g.x),abs(g.y))<.3+4.6*fs?n1(id*3.71+.5):0.; /* Ein Stern steht höchstens .3 neben der Mitte seiner Zelle */ if(h>.62&&fs<.5){ g-=(vec2(n1(id*5.3+.5),n1(id*7.7+.5))-.5)*.6; float arm=fs*mix(1.4,4.6,step(.82,h))*(.8+.2*sin(uTime*1.7+h*80.)),k=max(smoothstep(fs,fs*.3,abs(g.x))*smoothstep(arm,arm*.15,abs(g.y)),smoothstep(fs,fs*.3,abs(g.y))*smoothstep(arm,arm*.15,abs(g.x))); c=mix(c,vec3(.80,.86,1.),k*uB.x*smoothstep(.05,.3,y)*smoothstep(1.5,4.,r)); } }
 c=mix(c,uLineC,ink);
 if(uA.x>.002){
  if(uA.z<1.){ if(r<1.+px){ float in_=1.-smoothstep(1.-px,1.+px,r); vec3 disc=mix(vec3(1.35,1.28,1.05),uSunC*1.35,smoothstep(.55,1.,r)); c=mix(c,disc,in_*(1.-uA.z)); } c+=uSunC*exp(-e*5.)*.35*uA.y*(1.-uA.z)*step(1.,r); }
  if(uA.z>0.){ if(r>=1.&&e<3.35){ /* so weit reicht der längste Strahl */ float len=.25+2.2*pow(n1(vec2(a*5.5+uTime*.05,2.)),2.4)+.9*pow(n1(vec2(a*17.-uTime*.08,5.)),3.),t=clamp(e/len,0.,1.),st=lineSet(a*40.,40.*px/max(r,.3),(1.-t)*(1.-t)*.92); vec3 sc=mix(vec3(1.,.95,.88),mix(vec3(.46,.52,1.),vec3(.66,.34,1.),n1(vec2(a*3.,11.))),smoothstep(0.,.55,t)); c=mix(c,sc*(.9+.8*(1.-t)*(1.-t)),st*(1.-.5*t)*uA.z); c+=vec3(1.,.88,.78)*exp(-e*26.)*1.8*uA.z; }
   if(r<1.+px*1.2){ float in2=1.-smoothstep(1.-px*1.2,1.+px*1.2,r); c=mix(c,mix(vec3(.004,.005,.014),vec3(.10,.08,.24),lineSet(r*30.,30.*px,smoothstep(.62,1.,r)*.4)),in2*uA.z); } } }
 gl_FragColor=vec4(c,1.); ${DISPLAY_GLSL}
}`;
/** Bildfüllende Fläche auf der Fernebene */
export function createFilmSky(u: SkyUniforms): THREE.Mesh { const m = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), new THREE.ShaderMaterial({ uniforms: u, vertexShader: VERT, fragmentShader: FRAG, depthWrite: false })); m.frustumCulled = false; m.renderOrder = 5; return m; }
