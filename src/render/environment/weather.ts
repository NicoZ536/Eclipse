import * as THREE from 'three';
import type { RegionDef } from '../../contracts/defs';
import type { RegionId } from '../../contracts/ids';
import { Regions } from '../../sim/registry';
import { engraveUniforms, ENGRAVE_GLSL } from '../style/engraving';
import { hallOf, hallTop } from './borders/hall';
import type { EnvCtx, EnvModule } from './types';

/**
 * Wetter und Schwebeteilchen. Alles steckt im Vertexshader: ein fester Vorrat Vierecke wird um den Fokus gewickelt, die CPU zählt nur die Zeit.
 * Schnee: Flocken treiben schräg im Bild nach rechts unten, flache Schneefahnen ziehen in derselben Richtung über den Boden.
 * Höchstens drei Drawcalls: Teilchen (alle Arten gemeinsam), Nebelschleier, Mondstrahlen.
 */
const enum M { mote, leaf, rain, ring, ash, ember, shard, flake, plume, grain, bird }
type Mix = [mode: M, count: number][];
const base: Record<RegionDef['weather'], Mix> = { none: [], fog: [[M.mote, 26]], motes: [[M.mote, 60]], rain: [[M.rain, 420], [M.ring, 170]], ash: [[M.ash, 220]], snow: [[M.flake, 300], [M.plume, 30]], embers: [[M.ember, 110], [M.ash, 130]] };
const extra: Partial<Record<RegionId, Mix>> = { woods: [[M.leaf, 46]], hub: [[M.leaf, 16]], citadel: [[M.shard, 16]], sanctum: [[M.mote, 20]], /* Pollen kommen mit `motes`; dazu fallendes Laub und Schwalben */ morningland: [[M.leaf, 12], [M.bird, 9]] };
/** Wüste: feiner Sand zieht dicht über dem Boden; im Turmlicht glüht jedes Korn auf */
const own: Partial<Record<RegionId, Mix>> = { lightsands: [[M.grain, 330], [M.plume, 34], [M.mote, 14]] };
/** Nebelmenge und Helligkeit je Region */
const MIST: Record<RegionId, [number, number]> = { woods: [20, 0.5], hub: [9, 0.3], valtheris: [12, 0.34], sanctum: [16, 0.42], ashlands: [12, 0.36], citadel: [12, 0.34], frostcrown: [12, 0.34], lightsands: [8, 0.26], skychain: [14, 0.42], mistsea: [18, 0.46], morningland: [14, 0.3], undercity: [10, 0.3] };
const BOX = 40;

/** uDrift ist der Weg im Wind: über die Zeit aufsummierte Windstärke (uMood.w). Laufzeit mal Windstärke risse bei jeder Änderung, also zu Beginn jedes Kampfes, alles hunderte Meter fort */
const PV = /* glsl */`
attribute vec4 aSeed; attribute float aMode; uniform float uTime,uMotion,uDrift; uniform vec3 uFocus,uHero; uniform vec4 uMood,uBeam,uBeamK; uniform vec2 uMapInv; uniform sampler2D uBeamMap; varying vec2 vP; varying vec4 vS; varying float vA; flat varying int vM;
vec3 wrap(vec3 p,float h){ vec3 b=vec3(${BOX}.,h,${BOX}.); vec3 o=vec3(uFocus.x-${BOX / 2}.,0.,uFocus.z-${BOX / 2 - 4}.); return o+mod(p*b-vec3(o.x,0.,o.z),b); }
void main(){ vP=position.xy; vS=aSeed; vM=int(aMode+.5); float t=uTime, g=uDrift, s=aSeed.w; vec3 R=vec3(viewMatrix[0][0],viewMatrix[1][0],viewMatrix[2][0]), U=vec3(viewMatrix[0][1],viewMatrix[1][1],viewMatrix[2][1]); vec3 c,off=vec3(0.); vec2 q=position.xy; vA=1.; float w=uMood.w;
 if(vM==0){ c=wrap(aSeed.xyz+vec3(sin(t*.11+s*20.)*.02,t*.004,cos(t*.09+s*31.)*.02),3.4)+vec3(sin(t*.7+s*40.),sin(t*.9+s*17.)*.5,cos(t*.6+s*23.))*.35; c.y+=.25; float b=sin(t*(.8+s)+s*50.); vA=smoothstep(-.2,.7,b); off=(R*q.x+U*q.y)*(.13+.07*s); }
 else if(vM==1){ c=wrap(aSeed.xyz+vec3(g*.018,-t*(.05+.03*s),g*.012),6.); c.x+=sin(t*1.3+s*30.)*.5; float a=t*(1.2+s)+s*40.,e=t*(.9+s*.7)+s*11.; vec3 x=vec3(cos(a),sin(e)*.6,sin(a)),z=normalize(cross(x,vec3(sin(e),1.,cos(e*.7)))); vA=smoothstep(6.,4.8,c.y)*smoothstep(0.,.3,c.y)*smoothstep(9.,13.,distance(c,cameraPosition))*smoothstep(1.2,2.6,distance(c.xz,uHero.xz)); off=(normalize(x)*q.x*.55+z*q.y)*(.12+.06*s); }
 else if(vM==2){ vec3 v=vec3(1.6*w,-19.-5.*s,.9*w); c=wrap(aSeed.xyz+vec3(g*1.6/${BOX}.,t*v.y/11.,g*.9/${BOX}.),11.); vec3 d=normalize(v),n=normalize(cross(d,c-cameraPosition)); vA=.55+.45*s; off=d*q.y*(.42+.3*s)+n*q.x*.018; }
 else if(vM==3){ float k=t*(.9+s*.5)+s*9.,id=floor(k); vP=position.xy; vec2 j=fract(vec2(id*.618+aSeed.x*7.,id*.414+aSeed.z*5.)); c=wrap(vec3(j.x,0.,j.y),1.); c.y=.05; vS.x=fract(k); vA=(1.-vS.x); off.xz=q*(.12+.42*vS.x)*(.7+.5*s); }
 else if(vM==4){ c=wrap(aSeed.xyz+vec3(g*.012,-t*(.035+.03*s),t*.008),8.); c.x+=sin(t*.8+s*30.)*.4; float a=t*(.5+s)+s*30.; mat2 r=mat2(cos(a),sin(a),-sin(a),cos(a)); q=r*q*vec2(1.,.55+.45*sin(a*1.7)); vA=smoothstep(8.,6.5,c.y)*smoothstep(1.,2.2,distance(c.xz,uHero.xz)); off=(R*q.x+U*q.y)*(.035+.045*s); }
 else if(vM==5){ c=wrap(aSeed.xyz+vec3(g*.012,t*(.05+.06*s),t*.01),6.5); c.xz+=vec2(sin(t*1.7+s*30.+c.y),cos(t*1.3+s*20.+c.y*1.3))*.35; vA=smoothstep(6.5,2.5,c.y)*(.55+.45*sin(t*9.*(.5+s)+s*60.)); vec2 v=vec2(sin(t*2.+s*30.)*.5,1.); v/=length(v); q=vec2(v.y*q.x*.42+v.x*q.y,v.y*q.y-v.x*q.x*.42); off=(R*q.x+U*q.y)*(.05+.06*s); }
 else if(vM==7){ float k=t*uMotion; c=wrap(aSeed.xyz+vec3(k*(.085+.05*s),-k*(.11+.07*s),-k*(.03+.012*s)),9.); c.xz+=vec2(sin(t*1.3+s*40.),cos(t*1.1+s*23.))*.28; vA=smoothstep(9.,7.4,c.y)*smoothstep(0.,.25,c.y)*smoothstep(9.,13.,distance(c,cameraPosition))*smoothstep(1.1,2.4,distance(c.xz,uHero.xz)); float a=s*40.+t*(s-.5); q=mat2(cos(a),sin(a),-sin(a),cos(a))*q; off=(R*q.x+U*q.y)*(.03+.055*s*s); }
 else if(vM==8){ float k=t*uMotion; c=wrap(vec3(aSeed.x+k*(.1+.04*s),0.,aSeed.z-k*(.03+.012*s)),1.); c.y=.05+.1*aSeed.y; float b=sin(t*.5*uMotion+s*50.); vA=smoothstep(-.1,.8,b)*smoothstep(1.,3.2,distance(c.xz,uHero.xz)); vec2 e=vec2(.958,-.287); off.xz=e*q.x*(1.3+1.5*s)+vec2(-e.y,e.x)*q.y*(.22+.2*aSeed.y); }
 else if(vM==9){ float k=t*uMotion; c=wrap(vec3(aSeed.x+k*(.075+.07*s),aSeed.y,aSeed.z-k*(.022+.02*s)),1.); c.y=.08+2.6*aSeed.y*aSeed.y+.12*sin(t*1.7+s*40.); c.xz+=vec2(sin(t*.9+s*30.),cos(t*.7+s*21.))*.2; vec2 b=c.xz-uBeam.xy; float d=dot(b,uBeam.zw),e=uBeamK.x+uBeamK.y*d-abs(b.x*uBeam.w-b.y*uBeam.z); float lit=uBeamK.z>0.&&d>0.?smoothstep(0.,.5,e)*step(textureLod(uBeamMap,c.xz*uMapInv,0.).r,.5):0.; vS.x=lit; vA=(.55+.45*sin(t*(1.+s)+s*50.))*smoothstep(.9,2.,distance(c.xz,uHero.xz)); vec2 v=normalize(vec2(.9,.18)); q=vec2(v.x*q.x*1.9-v.y*q.y,v.y*q.x*1.9+v.x*q.y); off=(R*q.x+U*q.y)*(.016+.02*s)*(1.+.35*lit); }
 else if(vM==10){ /* Schwalben hoch über dem Tal, in losen Trupps; die Flügel schlagen, dazwischen gleiten sie */ float k=t*uMotion,h=floor(s*3.); c=wrap(vec3(aSeed.x*.22+h*.37-k*.085,0.,aSeed.z*.18+h*.29+k*.028),1.); c.y=6.2+aSeed.y*1.6+sin(k*.7+s*30.)*.5; vA=.9*smoothstep(9.,12.,distance(c,cameraPosition)); float fl=sin(t*13.+s*40.)*step(.35,fract(t*.23+s*7.)); vec2 d=vec2(-.95,.31); vec3 F=vec3(d.x,0.,d.y),S=vec3(-d.y,0.,d.x); off=(F*q.y+S*q.x)*.25; off.y+=abs(q.x)*fl*.2; }
 else { c=wrap(aSeed.xyz+vec3(0.,t*.006*(1.+s),0.),5.5); c.y+=sin(t*.6+s*20.)*.2+.3; vA=smoothstep(5.6,4.5,c.y)*smoothstep(1.4,3.,distance(c.xz,uHero.xz)); float a=sin(t*.4+s*30.)*.5; q=mat2(cos(a),sin(a),-sin(a),cos(a))*q; off=(R*q.x*.42+U*q.y)*(.1+.16*s); }
 vA*=smoothstep(${BOX / 2}.,${BOX / 2 - 4}.,max(abs(c.x-uFocus.x),abs(c.z-uFocus.z-4.))); /* c ist die Mitte: Über Aus- und Einblenden entscheidet das ganze Teilchen. Je Ecke entschieden, zöge es sich am Rand zu einem Strahl quer durchs Bild */ if(vA<.02){ c=vec3(0.,-99.,0.); off=vec3(0.); } gl_Position=projectionMatrix*viewMatrix*vec4(c+off,1.); }`;
/** Harte, gezeichnete Formen; Ausgabe vormultipliziert: Alpha 0 = reines Leuchten, Alpha 1 = Papierfarbe */
const PF = /* glsl */`
uniform vec3 uGlow,uInk,uLeafA,uLeafB,uFlake,uEmber; varying vec2 vP; varying vec4 vS; varying float vA; flat varying int vM;
float sm(float e,float v){ float a=fwidth(v)*.9; return smoothstep(e+a,e-a,v); }
void main(){ float r=length(vP); vec3 c=vec3(0.); float a=0.;
 if(vM==0){ float rays=sm(.045,abs(vP.x))+sm(.045,abs(vP.y)); float k=sm(.26,r)*2.2+rays*sm(.95,r)*.55*smoothstep(1.,.3,r)+pow(max(0.,1.-r),2.)*.35; c=uGlow*k*vA; }
 else if(vM==1){ float w=.78*(1.-vP.y*vP.y)*(1.-.28*vP.y); float in_=sm(w,abs(vP.x)); vec3 b=mix(uLeafA,uLeafB,step(.5,fract(vS.w*7.))); float rib=max(sm(.09,abs(vP.x)),sm(.09,abs(fract(vP.y*2.6-abs(vP.x)*1.3)-.5))*.55); b*=mix(1.,.62,step(0.,vP.x)); c=mix(b,uInk,max(rib,1.-sm(w-.17,abs(vP.x)))*.85); a=in_*vA; c*=a; }
 else if(vM==2){ a=vA*.38*smoothstep(-1.,.8,-vP.y); c=uFlake*a; a*=.35; }
 else if(vM==3){ float e=abs(r-.82),h=abs(r-.45); a=(sm(.09,e)+sm(.06,h)*step(.35,vS.x)*.6)*vA*.6; c=uFlake*a; a*=.4; }
 else if(vM==4){ float k=r+.22*sin(atan(vP.y,vP.x)*3.+vS.w*20.)+.1*sin(atan(vP.y,vP.x)*5.+vS.w*9.); a=sm(.72,k)*vA*.85; c=mix(uFlake,uInk,step(.1,vP.x+vP.y*.6)*.55)*a; }
 else if(vM==5){ float d=abs(vP.x)*1.2+abs(vP.y); c=mix(uEmber,vec3(1.,.82,.45),sm(.42,d))*sm(.9,d)*2.6*vA; a=sm(.9,d)*vA*.5; }
 else if(vM==7){ /* Flocke: kleine mit gekerbtem Rand, große sechsstrahlig; Schattenseite in Tusche, sonst verschwänden sie über Schnee */ float an=atan(vP.y,vP.x),st=step(.62,vS.w); float k=mix(r+.12*sin(an*5.+vS.w*30.),r+.34*abs(sin(an*3.)),st); a=sm(mix(.7,.86,st),k)*vA; c=mix(uFlake,uInk,step(.12,vP.x*.7-vP.y*.7+(r-.6)*.5)*.5)*a*.95; a*=.95; }
 else if(vM==8){ /* Fahne: drei bis vier geschwungene, auslaufende Striche */ float y=vP.y*2.4+sin(vP.x*3.4+vS.w*20.)*.6+sin(vP.x*7.+vS.w*50.)*.1,w=.5-abs(fract(y)-.5),id=floor(y); float f=(1.-vP.x*vP.x)*smoothstep(.95,.5,abs(vP.y))*smoothstep(-1.,.6,vP.x*(mod(id,2.)<.5?1.:-1.)+.4); a=(1.-smoothstep(.11*f,.11*f+fwidth(y)*.9+.01,.5-w))*step(.02,f)*vA*.36*f; c=uFlake*a; }
 else if(vM==9){ float k=sm(.8,r); a=k*vA*mix(.5,.35,vS.x); c=mix(uFlake*.8,vec3(1.,.78,.4)*2.1,vS.x)*k*vA*mix(.5,1.,vS.x); }
 else if(vM==10){ /* Schwalbe: Sichelflügel, gegabelter Schwanz */ float x=abs(vP.x),y=vP.y,w=y-.3+x*x*1.05-.12*x,b=max(abs(w)-.2*(1.-x),x-.97),l=max(x-.13*(1.-abs(y+.05)),abs(y+.05)-.72),tl=max(abs(x-.16*(-.35-y)*1.9)-.055,max(y+.3,-y-.92)); a=sm(0.,min(b,min(l,tl)))*vA; c=mix(uInk*1.6,uFlake,.12)*a; }
 else { float d=abs(vP.x)+abs(vP.y)*.95; float l=step(0.,vP.x+vP.y*.25); vec3 b=mix(uGlow*.35,uGlow*1.25+.12,l); float ed=sm(.9,d); c=mix(uInk,b,sm(.72,d))*ed*vA; a=ed*vA; }
 float m=max(a,max(c.r,max(c.g,c.b))); if(m<.004) discard; gl_FragColor=vec4(c/m,1.); // erst Farbraum, dann Deckung: gleiches Bild mit und ohne Nachbearbeitung
 #include <tonemapping_fragment>
 #include <colorspace_fragment>
 gl_FragColor=vec4(gl_FragColor.rgb*m,a);
}`;
/** Felder je Nebelschleier (längs, quer) */ const VEIL = [8, 4] as const;
/**
 * Nebel als Stich: flache Schleier aus an- und abschwellenden Wellenlinien über einem Hauch Lasur, um die Helden offen.
 * Die meisten Schleier liegen über dem Spielfeld, wo keiner stehen darf. Darum ist jeder in Felder geteilt: Eines, dessen Umkreis ganz im Spielfeld liegt, fällt schon hier weg.
 * Der Randabstand ändert sich je Meter höchstens um einen Meter, zwischen den Rasterpunkten um das 1,5-fache. Höhe und Lage bleiben über die Felder hinweg eben.
 */
const MV = /* glsl */`
attribute vec4 aSeed; attribute vec2 aCell; uniform sampler2D uEdgeMap; uniform vec2 uMapInv; uniform float uTime,uAmt,uDrift; uniform vec3 uFocus,uHero,uHero2; varying vec2 vP; varying vec3 vW; varying float vA,vR;
void main(){ vP=position.xy; float s=aSeed.w, B=46.; vec2 o=uFocus.xz-B*.5+vec2(0.,3.); vec2 c=o+mod(aSeed.xz*B+uDrift*vec2(.16,.07)*(.6+s)-o,B); float edge=max(abs(c.x-uFocus.x),abs(c.y-uFocus.z-3.)); vA=smoothstep(B*.5,B*.5-6.,edge)*(.65+.35*sin(uTime*.13+s*40.)); float a=.55+(aSeed.y-.5)*.5; vec2 e=vec2(cos(a),-sin(a)),half_=vec2(5.4+3.6*s,1.5+1.1*aSeed.y),p=vP*half_,m=aCell*half_; float solid=(textureLod(uEdgeMap,(c+vec2(e.x*m.x-e.y*m.y,e.y*m.x+e.x*m.y))*uMapInv,0.).r-.5)*16.+1.5*length(half_/vec2(${VEIL[0]}.,${VEIL[1]}.)); vec3 w=vec3(c.x+e.x*p.x-e.y*p.y,.22+.55*aSeed.y,c.y+e.y*p.x+e.x*p.y); w.y+=.18*mix(sin(s*20.-3.),sin(s*20.+3.),vP.x*.5+.5); vR=s*31.; vW=w; gl_Position=vA*uAmt<.006||solid<.3?vec4(0.,0.,2.,1.):projectionMatrix*viewMatrix*vec4(w,1.); }`;
const MF = /* glsl */`
uniform sampler2D uDetail,uEdgeMap; uniform vec2 uMapInv; uniform float uTime,uLinePx,uAmt; uniform vec3 uFogCol,uHero,uHero2,uInkM; varying vec2 vP; varying vec3 vW; varying float vA,vR;
${ENGRAVE_GLSL}
void main(){ /* Nebel nur jenseits des Spielfelds: das meiste der Fläche entfällt, bevor das Rauschen gelesen wird */ float solid=(texture2D(uEdgeMap,vW.xz*uMapInv).r-.5)*16.,most=vA*smoothstep(1.8,5.,distance(vW.xz,uHero.xz))*smoothstep(1.8,5.,distance(vW.xz,uHero2.xz))*uAmt*smoothstep(.3,2.6,solid),none=most+2.*fwidth(most); if(none<.006) discard; if(none<.006) return; if(most<.006) discard;
 float n=texture2D(uDetail,vP*vec2(.16,.07)+vec2(vR+uTime*.004,vR*.37)).a, n2=texture2D(uDetail,vP*vec2(.34,.2)-vec2(uTime*.007,vR)).a; float env=(1.-vP.x*vP.x)*(1.-pow(min(1.,abs(vP.y*1.12+(n-.5)*1.1+sin(vP.x*3.1+vR)*.24)),2.)); env=smoothstep(.12,.8,env*(.45+1.1*n)); float k=env*most; if(k<.006) discard;
 float y=vP.y*1.7+sin(vP.x*3.1+vR+n*4.)*.3+sin(vP.x*7.3-vR)*.06+(n2-.5)*.55; float ln=engLines(y,clamp(.62*env*(.35+.9*n2),0.,.6)); float a=k*(.13+.95*ln); gl_FragColor=vec4(uInkM,1.);
 #include <tonemapping_fragment>
 #include <colorspace_fragment>
 gl_FragColor=vec4(gl_FragColor.rgb*a,a*.72);
}`;
/** Mondstrahlen: schräge Bahnen aus auslaufenden Parallelstrichen */
const SV = /* glsl */`
attribute vec4 aSeed; uniform float uTime,uDawn,uByDawn; uniform vec3 uFocus,uHero,uMoon; varying vec2 vP; varying float vA,vR,vX; 
void main(){ vP=position.xy; float s=aSeed.w,B=42.; vec2 o=uFocus.xz-B*.5+vec2(0.,5.); vec2 c=o+mod(aSeed.xz*B-o,B); float edge=max(abs(c.x-uFocus.x),abs(c.y-uFocus.z-5.)); vA=smoothstep(B*.5,B*.5-7.,edge)*smoothstep(2.5,6.5,distance(c,uHero.xz))*(.55+.45*sin(uTime*.17+s*30.))*mix(1.,uDawn*uDawn*.8,uByDawn); vec3 b=vec3(c.x,0.,c.y),d=normalize(uMoon); float L=9.+4.*s,h=vP.y*.5+.5; vec3 n=normalize(cross(d,cameraPosition-b)); float w=(.7+.9*s)*mix(1.25,.8,h); vX=vP.x*w; vR=s*17.; gl_Position=vA<.004?vec4(0.,0.,2.,1.):projectionMatrix*viewMatrix*vec4(b+d*h*L+n*vP.x*w,1.); }`;
const SF = /* glsl */`
uniform sampler2D uDetail; uniform float uTime,uLinePx; uniform vec3 uMoonCol; varying vec2 vP; varying float vA,vR,vX;
${ENGRAVE_GLSL}
void main(){ float h=vP.y*.5+.5,id=floor(vX*7.),n=texture2D(uDetail,vec2(id*.137+vR,h*.12+uTime*.003)).a; float f=smoothstep(0.,.3,h)*smoothstep(1.,.3,h+(n-.5)*.7)*(1.-vP.x*vP.x); float ln=engLines(vX*1.3,.42*f); float k=vA*f*(.35+ln*.9)*(.5+n); gl_FragColor=vec4(uMoonCol,1.);
 #include <tonemapping_fragment>
 #include <colorspace_fragment>
 gl_FragColor=vec4(gl_FragColor.rgb*k*.15,0.);
}`;

export function createWeather(ctx: EnvCtx): EnvModule {
  const { map, theme: t, q, u, root } = ctx, id = map.regionId, kind = t.weather ?? (map.scene === 'prolog' ? 'rain' as const : Regions.get(id).weather), quads: { g: THREE.InstancedBufferGeometry; m: THREE.ShaderMaterial; o: THREE.Mesh }[] = []; let sd = map.seed + 1; const rnd = () => { sd = (Math.imul(sd, 1664525) + 1013904223) >>> 0; return ((sd ^ (sd >>> 15)) >>> 0) / 4294967296; };
  const uDrift = { value: u.uTime.value }, C = (h: string) => new THREE.Color(h), add = (n: number, vertexShader: string, fragmentShader: string, uniforms: Record<string, THREE.IUniform>, order: number, modes?: Float32Array, [nx, ny]: readonly [number, number] = [1, 1]) => {
    const g = new THREE.InstancedBufferGeometry(); const pos: number[] = [], mid: number[] = [], tri: number[] = [];
    for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) { const x = (k: number) => (k / nx) * 2 - 1, y = (k: number) => (k / ny) * 2 - 1, v = pos.length / 3; pos.push(x(i), y(j), 0, x(i + 1), y(j), 0, x(i + 1), y(j + 1), 0, x(i), y(j + 1), 0); for (let k = 0; k < 4; k++) mid.push(x(i + 0.5), y(j + 0.5)); tri.push(v, v + 1, v + 2, v, v + 2, v + 3); }
    g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(pos), 3)); if (nx * ny > 1) g.setAttribute('aCell', new THREE.BufferAttribute(new Float32Array(mid), 2)); g.setIndex(tri); g.instanceCount = n; const s = new Float32Array(n * 4); for (let i = 0; i < s.length; i++) s[i] = rnd(); g.setAttribute('aSeed', new THREE.InstancedBufferAttribute(s, 4)); if (modes) g.setAttribute('aMode', new THREE.InstancedBufferAttribute(modes, 1));
    const m = new THREE.ShaderMaterial({ vertexShader, fragmentShader, uniforms, transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor, premultipliedAlpha: true }), o = new THREE.Mesh(g, m); o.name = 'Wetter'; o.frustumCulled = false; o.renderOrder = order; root.add(o); quads.push({ g, m, o });
  };
  const mix = [...(t.weather ? base[kind] : own[id] ?? base[kind]), ...(extra[id] ?? [])].map(([m, c]) => [m, Math.round(c * q.particles * (t.weatherAmt ?? 1))] as [M, number]), total = mix.reduce((a, b) => a + b[1], 0), pale = C(t.fog).lerp(C(t.moon), 0.72);
  if (total) { const modes = new Float32Array(total); let i = 0; for (const [m, c] of mix) for (let k = 0; k < c; k++) modes[i++] = m;
    const glow = C(id === 'hub' ? '#ffc070' : t.glow), wet = kind === 'rain', flake = id === 'lightsands' ? C('#d9c096').multiplyScalar(0.78) : kind === 'snow' ? C('#e4eef8').multiplyScalar(0.92) : wet ? C('#a8d8dc').multiplyScalar(0.8) : C('#a89a92').multiplyScalar(0.55);
    add(total, PV, PF, { uTime: u.uTime, uDrift, uMotion: u.uMotion, uFocus: u.uFocus, uHero: u.uHero, uMood: u.uMood, uBeam: u.uBeam, uBeamK: u.uBeamK, uBeamMap: u.uBeamMap, uMapInv: u.uMapInv, uInk: engraveUniforms.uInk, uGlow: { value: glow }, uLeafA: { value: C('#b58a46').multiplyScalar(0.75) }, uLeafB: { value: C('#8f9a58').multiplyScalar(0.7) }, uFlake: { value: flake }, uEmber: { value: C('#ff6a1e') } }, 6, modes); }
  const [mn, amt] = MIST[id], fogs = Math.round(mn * (0.4 + 0.6 * q.particles)); add(fogs, MV, MF, { uTime: u.uTime, uDrift, uFocus: u.uFocus, uHero: u.uHero, uHero2: u.uHero2, uDetail: u.uDetail, uEdgeMap: u.uEdgeMap, uMapInv: u.uMapInv, uFogCol: u.uFogCol, uLinePx: engraveUniforms.uLinePx, uAmt: { value: amt * 0.55 }, uInkM: { value: pale } }, 4, undefined, VEIL);
  if (q.tier !== 'low' && (id === 'woods' || id === 'hub' || id === 'morningland')) add(id === 'woods' ? 9 : id === 'hub' ? 5 : 7, SV, SF, { uTime: u.uTime, uDawn: u.uDawn, uByDawn: { value: id === 'morningland' ? 1 : 0 }, uFocus: u.uFocus, uHero: u.uHero, uMoon: u.uMoon, uMoonCol: u.uMoonCol, uDetail: u.uDetail, uLinePx: engraveUniforms.uLinePx }, 5);
  // In den Orten hinter vereisten Türen regnet, schneit und nebelt es nicht; nur die Lichtbahnen fallen durchs Dach
  const hall = hallOf(ctx), roof = hall ? hallTop(hall) : Infinity;
  return { update(dt, f) { uDrift.value = (uDrift.value + dt * u.uMood.value.w) % 3600; for (let i = 0; i < quads.length; i++) quads[i]!.o.visible = f.z < roof || quads[i]!.m.fragmentShader === SF; }, dispose() { for (const { g, m, o } of quads) { root.remove(o); g.dispose(); m.dispose(); } } };
}
