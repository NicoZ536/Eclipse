import * as THREE from 'three';
import { ENGRAVE_GLSL, engraveUniforms } from '../style/engraving';
import './lightChunks';
import { MOVE_GLSL } from './move';
import { ALL_SOLID } from './viewDepth';
import { setTurn, TURN } from './order';
import { STAGE_GLSL } from '../geo/stages';

/** Höchstzahl gleichzeitiger Sichtfenster */
export const SIGHT_MAX = 6;

/** Höchstzahl geworfener Strahlen und wandernder Schatten, siehe environment/beam.ts */
export const BEAM_RAYS = 3, BEAM_VEILS = 4;
const V4 = (n: number) => Array.from({ length: n }, () => new THREE.Vector4());
/** Von allen Umgebungsmaterialien geteilte Uniforms. */
/** Bewegung der Welt: 1, bei „Weniger Bewegung“ CALM; ein Wert für Spielwelt und Menüszenen */
export const motion = { value: 1 };
export function createWorldUniforms() {
  const wash = new Float32Array(24), u = { ...worldValues(), /** Fertig gemischte Töne des Druckbilds, einmal je Bild statt an jedem Punkt (WASH) */ uWash: { get value() { washTints(wash, u.uDusk.value); return wash; } } }; return u;
}
/** Plätze in `uWash`: Schatten kühl, unter farbigem Licht und im Laub, Halbton für Stein und Laub, Licht auf Papier, Tusche und wie viel Farbe durch sie scheint */
function washTints(to: Float32Array, dusk: THREE.Vector4) {
  const d = [dusk.x, dusk.y, dusk.z], ink = engraveUniforms.uInk.value.toArray(), paper = engraveUniforms.uPaper.value.toArray(); for (let k = 0; k < 3; k++) { const a = d[k]!, half = 1 + (a - 1) * 0.35; to[k] = SHADE[0][k]! * a; to[3 + k] = SHADE[1][k]! * a; to[6 + k] = SHADE[2][k]! * a; to[9 + k] = HALF[0][k]! * half; to[12 + k] = HALF[1][k]! * half; to[15 + k] = paper[k]! * 1.08; to[18 + k] = ink[k]! * 0.75; to[21 + k] = ink[k]! * 0.5; }
}
const SHADE = [[0.37, 0.36, 0.5], /* farbiges Licht im Schatten: Lasur neutraler, sonst entsteht Magenta */ [0.47, 0.42, 0.42], [0.33, 0.4, 0.35]] as const, HALF = [[0.7, 0.68, 0.78], [0.66, 0.72, 0.62]] as const;
function worldValues() {
  return {
    uTime: { value: 0 }, uMotion: motion, /** Detailstufen, siehe geo/stages.ts; 0 = alles nah */ uStage: { value: new THREE.Vector4(0, 1, 1, 1) }, uHero: { value: new THREE.Vector3() }, uHero2: { value: new THREE.Vector3(1e4, 0, 1e4) }, /** Nahaufnahme (closeup.ts): Motiv x, z, wie weit, was vor ihm steht, im Boden versunken ist, und die Richtung zur Kamera */ uClear: { value: new THREE.Vector4() }, uFocus: { value: new THREE.Vector3() }, /** Bewuchs reicht hochkant im Bild weiter hinauf und hinab, siehe grassPull */ uPull: { value: 0 },
    /** Sichtfenster, siehe sight.ts. A: Bildlage (Tangenten) und Kehrwerte der Halbachsen; B: Richtung zur Kamera am Boden, Ebene der Figur darauf, Öffnung 0..1 */
    uWinA: { value: Array.from({ length: SIGHT_MAX }, () => new THREE.Vector4()) }, /* alle zu: Ein leerer Vector4 hätte w = 1, also ein offenes Fenster, in dem die Konturen fehlen */ uWinB: { value: Array.from({ length: SIGHT_MAX }, () => new THREE.Vector4(0, 0, 0, 0)) },
    uLightMap: { value: null as THREE.Texture | null }, uMapInv: { value: new THREE.Vector2(1, 1) }, uDetail: { value: null as THREE.Texture | null }, /** Randabstand: (r-0.5)*16 m, positiv = Füllung */ uEdgeMap: { value: null as THREE.Texture | null },
    uFogCol: { value: new THREE.Color() }, uFogDeep: { value: new THREE.Color() }, /** nah, fern, Bodennebel, Nässe */ uFogP: { value: new THREE.Vector4(24, 46, 0.3, 0) },
    /** eclipse, danger, arena, Wind */ uMood: { value: new THREE.Vector4(0, 0, 0, 1) }, uArena: { value: new THREE.Vector4(-1e4, -1e4, 1, 0) }, uAccent: { value: new THREE.Color() },
    uHeroGlow: { value: new THREE.Color(0.25, 0.32, 0.5) }, uRim: { value: new THREE.Color(0.2, 0.3, 0.5) }, /** Koronakante ohne Kantenpass, je Gebiet */ uCorona: { value: new THREE.Color().setRGB(1, 0.67, 0.26) }, uMoon: { value: new THREE.Vector3(0.4, 0.8, -0.3) }, uMoonCol: { value: new THREE.Color(1, 1, 1) }, /** 1 = Randlinien aus dem Blickwinkel, wenn kein Kantenpass läuft (Niedrig) */ uRimInk: { value: 0 }, /** gebackene Sonnenschatten, nur ohne Schattenkarte */ uShadeMap: { value: null as THREE.Texture | null }, uShadeK: { value: 0 },
    /** Farbe der Schattenlasur je Gebiet (1 = wie überall); w = so weit sinkt Unbegehbares ins Nachtblau */ uDusk: { value: new THREE.Vector4(1, 1, 1, 0) },
    /** Leuchtturm: Fuß x/z, Sinus und Kosinus des Winkels */ uBeam: { value: new THREE.Vector4(0, 0, 0, 1) }, /** halbe Breite am Turm, Zunahme je Meter, Stärke (0 = kein Strahl), Drehung in rad/s */ uBeamK: { value: new THREE.Vector4() }, /** Abstand zur Schattenkante */ uBeamMap: { value: null as THREE.Texture | null }, /** offene Linse: Mitte, Radius, Helligkeit */ uLens: { value: new THREE.Vector4() },
    /** Zahl geworfener Strahlen und wandernder Schatten */ uRayN: { value: new THREE.Vector2() }, uRays: { value: V4(BEAM_RAYS) }, /** Länge, halbe Breite, trifft */ uRaysK: { value: V4(BEAM_RAYS) }, uVeils: { value: V4(BEAM_VEILS) }, /** 0 = verfinsterte Sonne, 1 = sie scheint wieder */ uDawn: { value: 0 }, /** Glühen im Dunst auf der Sonnenseite, schwarz = keins (sunrise.ts) */ uEast: { value: new THREE.Color(0, 0, 0) },
  };
}
/** Anteil der Weltbewegung, der bei „Bewegung verringern“ bleibt: Feuer lebt noch, nichts schwingt mehr aus */
export const CALM = 0.3;
export type WorldUniforms = ReturnType<typeof createWorldUniforms>;

/**
 * Turmlicht: ein Trapez mit geraden, klaren Kanten, darin ausgesparte Schatten. `beamAt` liefert x = Licht, y = goldener Saum, z = türkiser Saum am Schatten (dort ist es sicher), w = Vorankündigung.
 * Die Vorankündigung läuft der wandernden Kante voraus: drei gestrichelte Linien, wo der Strahl in 0,4, 0,8 und 1,2 s steht. Kein Rot, keine gefüllte Fläche.
 */
export const BEAM_GLSL = /* glsl */`
uniform vec4 uBeam,uBeamK,uLens,uRays[${BEAM_RAYS}],uRaysK[${BEAM_RAYS}],uVeils[${BEAM_VEILS}]; uniform vec2 uRayN; uniform sampler2D uBeamMap;
vec4 beamHit=vec4(0.); float beamDust=0.;
void beamAt(vec3 p){ vec2 q=p.xz-uBeam.xy; float d=dot(q,uBeam.zw),s=q.x*uBeam.w-q.y*uBeam.z,h=uBeamK.x+uBeamK.y*d,sh=(texture2D(uBeamMap,p.xz*uMapInv).r-.5)*8.,e=min(h-abs(s),d*2.),fe=max(fwidth(e),.012),fs=max(fwidth(sh),.012); vec4 r;
 r.x=smoothstep(-fe,fe,e)*(1.-smoothstep(-fs,fs,sh)); r.y=(1.-smoothstep(.075,.075+fe,abs(e-.14)))*step(sh,0.); r.z=(1.-smoothstep(.06,.06+fs,abs(sh-.12)))*step(0.,e);
 float ah=s*sign(uBeamK.w)-h,v=max(abs(uBeamK.w)*max(d,1.)*.4,.35),k=ah/v,lk=fwidth(k)+.001,lw=.075/v; r.w=step(.3,k)*step(k,3.4)*step(sh,0.)*step(5.,d)*step(.02,abs(uBeamK.w))*(1.-smoothstep(lw,lw+lk,abs(fract(k+.5)-.5)))*step(.42,fract(d*.55+floor(k+.5)*.5))*(1.15-k*.27);
 beamDust=s/h;
 if(uLens.w>0.){ float c=uLens.z-distance(p.xz,uLens.xy),fc=max(fwidth(c),.012),o=smoothstep(-fc,fc,c)*uLens.w,g=0.; for(int i=0;i<${BEAM_VEILS};i++){ if(float(i)>=uRayN.y) break; float y=uVeils[i].z-distance(p.xz,uVeils[i].xy); o*=1.-smoothstep(-fc*1.5,fc*1.5,y); g=max(g,(1.-smoothstep(.09,.09+fc*1.5,abs(y-.14)))); } r.x=max(r.x*step(o,.5),o); r.z=max(r.z,g); for(int i=0;i<${BEAM_VEILS};i++){ if(float(i)>=uRayN.y) break; r.x*=smoothstep(-.02,.02,distance(p.xz,uVeils[i].xy)-uVeils[i].z); } beamDust=mix(beamDust,atan(q.x,q.y)*2.6,step(.5,o)); }
 for(int i=0;i<${BEAM_RAYS};i++){ if(float(i)>=uRayN.x) break; vec2 m=p.xz-uRays[i].xy; float a=dot(m,uRays[i].zw),b=abs(m.x*uRays[i].w-m.y*uRays[i].z),y=min(uRaysK[i].y-b,min(a,uRaysK[i].x-a)),fy=max(fwidth(y),.012); r.x=max(r.x,smoothstep(-fy,fy,y)); r.z=max(r.z,1.-smoothstep(.05,.05+fy,abs(y-.1))); }
 beamHit=r*vec4(min(uBeamK.z,1.15),uBeamK.z,uBeamK.z,uBeamK.z); }
/* Licht kommt schräg von der Linse: Flächen, die ihm den Rücken kehren, bleiben dunkel */
vec3 beamLight(vec3 p,vec3 n){ float nd=dot(n,normalize(vec3(-uBeam.z,.75,-uBeam.w))); return vec3(1.,.8,.5)*(beamHit.x*(.12+1.5*smoothstep(-.1,.4,nd))*(.9+.2*texture2D(uDetail,p.xz*.05).a)); }
/* Säume, Lichtfäden und Vorankündigung, nur auf liegenden Flächen */
vec3 beamInk(vec3 p,vec3 n){ float up=smoothstep(.55,.8,n.y),u=beamDust*7.,ln=abs(fract(u)-.5)*2.,w=.16*texture2D(uDetail,vec2(floor(u)*.137,length(p.xz-uBeam.xy)*.03-uTime*.012*uMotion)).a,f=fwidth(u)*2.; return up*(vec3(1.,.72,.32)*(beamHit.y*.6+beamHit.w*.55+beamHit.x*(.05+.17*(1.-smoothstep(w-f,w+f,ln))*(1.-smoothstep(.5,1.,f))))+vec3(.16,.72,.66)*beamHit.z*.6*(1.-smoothstep(.45,.6,p.y))); }
`;
/** Vor WORLD_GLSL: Shader für Karten ohne Leuchtturm. `beamHit` bleibt als feste Null */ export const NO_BEAM = '#define WORLD_NO_BEAM\n';
/** Gebiete mit Turmlicht, siehe environment/beam.ts */ export const beamRegion = (id: string) => id === 'lightsands';
/** Gemeinsame GLSL-Funktionen: Lichtkarte, Heldenlicht, Nebel. */
export const WORLD_GLSL = /* glsl */`
#ifndef FLICKER
#define FLICKER uMotion*(.16+.1*sin(uTime*11.+p.x*.21)+.08*sin(uTime*17.3+p.z*.17))
#endif
uniform float uTime,uMotion; uniform vec3 uHero,uHero2,uFocus; uniform sampler2D uLightMap,uDetail,uShadeMap; uniform vec2 uMapInv; uniform float uShadeK; uniform vec3 uFogCol,uFogDeep,uEast,uAccent,uHeroGlow,uRim,uMoon,uMoonCol; uniform vec4 uFogP,uMood,uArena;
#ifdef WORLD_NO_BEAM
const vec4 beamHit=vec4(0.);
#else
${BEAM_GLSL}#endif
/* Licht hat eine Form: Lichtkarte in Stufen mit klarem, leicht unruhigem Rand statt weichem Schein */
vec3 worldLight(vec3 p,vec3 n){
 vec4 l=texture2D(uLightMap,(p.xz+n.xz*.6)*uMapInv); vec3 c=vec3(0.);
 if(l.r+l.g+l.b>1e-5){ c=l.rgb; if(l.a>0.) c*=1.-l.a*FLICKER; if(p.y>2.4) c*=exp((2.4-p.y)*.3); }
 float m=max(c.r,max(c.g,c.b));
 if(m>.02){ float q=m*(.86+.28*texture2D(uDetail,p.xz*.11).a),r=.5/(.05+fwidth(q)); vec4 x=clamp((vec4(q)-vec4(.09,.26,.7,1.8))*(r*vec4(3.3333333,1.6666667,1.,.5))+.5,0.,1.); float s=dot(x*x*(3.-2.*x),vec4(.1,.2,.4,.8)); c*=s*(.75+.25*n.y)/m; }
 vec2 d=uHero.xz-p.xz; c+=uHeroGlow*(exp(-dot(d,d)*.03)*.6);
#ifndef WORLD_NO_BEAM
 if(uBeamK.z>0.){ beamAt(p); c+=beamLight(p,n); }
#endif
 return c; }
float worldHaze(vec3 p){ vec2 d=p.xz-uFocus.xz; float q=dot(d,d); if(q<=uFogP.x*uFogP.x) return 0.; /* davor steht kein Dunst */ return smoothstep(uFogP.x,uFogP.y,sqrt(q)); }
/* h = worldHaze an dieser Stelle */
vec3 worldFog(vec3 c,vec3 p,float h){ if(h>0.) c=mix(c,uFogCol+uEast*clamp((uFocus.x-p.x)*.045-.1,0.,1.),h*.85); if(p.y<-.15) c=mix(c,uFogDeep,1.-exp((p.y+.15)*.28)); return c; }
vec3 worldFog(vec3 c,vec3 p){ return worldFog(c,p,worldHaze(p)); }
`;
/** Druckbild: Licht → Tonwert → Kolorierung + Tuschelinien, Nebel als ausdünnende Linien. Farbiges Licht tönt, helles Feuerlicht hebt das Papier an. */
export const INK_GLSL = /* glsl */`
uniform vec3 uInk,uCorona,uWash[8]; uniform vec4 uDusk; uniform sampler2D uEdgeMap; uniform float uLinePx,uHatch,uRimInk;
${ENGRAVE_GLSL}
float inkDots=0.; /* 1 = punktieren statt schraffieren */
float leafK=0.; /* 1 = Laub: Blattbögen statt Strichlage */
float rimR=-1.; /* Randabstand aus uEdgeMap, falls ihn der Stoff schon gelesen hat (Boden) */
/** Eine Lage kurzer, hängender Blattbögen im Raster von einem Bogen je Zelle; c in Zellen, w = halbe Strichbreite, px = Bildpunkt, beides in Zellen; keep = Anteil gezeichneter Bögen */
float leafArcs(vec2 c,float w,float px,float keep){ c.x+=.5*mod(floor(c.y),2.); vec2 id=floor(c),g=fract(c)-.5; if(fract(sin(dot(id,vec2(419.2,371.9)))*43758.5453)>keep) return 0.; /* hier steht kein Bogen: etwa die Hälfte der Zellen */
 vec2 h=fract(sin(vec2(dot(id,vec2(127.1,311.7)),dot(id,vec2(269.5,183.3))))*43758.5453); g+=(h-.5)*.24; float a=(h.x-.5)*1.5; g=vec2(g.x*cos(a)-g.y*sin(a),g.x*sin(a)+g.y*cos(a)); float u=1.-g.x*g.x*9.; if(u<=0.) return 0.;
 return clamp((w*u-abs(g.y+.13-1.9*g.x*g.x)/sqrt(1.+14.4*g.x*g.x))/px+.5,0.,1.); }
/** Binnenzeichnung des Laubs, fest am Objekt: im Licht einzelne Bögen, im Halbton viele, im Schatten zwei Lagen. x = Tusche, y = Gruppe des helleren Laubtons. d = Bildpunkt in Metern. */
vec2 leafInk(vec3 p,vec3 n,float tone,float d){
 vec3 m=abs(n); vec2 c=m.y>.72?p.xz:m.x>m.z?p.zy:p.xy; float dark=1.-tone,cell=.34,px=max(d/cell,.004);
 float g=sin(p.x*2.1+1.9*sin(p.z*1.7+p.y))+sin(p.y*2.7+p.z*1.9+1.7*sin(p.x*2.3))+.4*sin(p.x*15.+p.y*8.)*sin(p.z*14.-p.y*10.),tuft=1.-smoothstep(-.7,.7,g); /* Büschel: im dunkleren Laubton stehen die Bögen dicht, im hellen kaum */
 float far=1.-smoothstep(.1,.22,px),h=leafArcs(c/cell,.042+.055*dark,px,.3+.62*tuft+1.*dark); if(dark+tuft*.3>.5) h=max(h,leafArcs(c/(cell*.8)+vec2(.37,.61),.03+.05*dark,px*1.25,(dark+tuft*.3-.5)*2.2));
 float close=smoothstep(.058,.03,px); if(close>0.) h=max(h,leafArcs(c/(cell*.62)+vec2(.71,.23),.036+.04*dark,px*1.61,close*(.22+.5*tuft))); /* dicht vor der Kamera eine feinere Lage, sonst stünden große Kronen leer da */
 return vec2(h*far+(1.-far)*.18*dark,clamp((g+.15)/max(d*6.,.05)+.5,0.,1.)); }
/** Druckbild: zwei harte Lichtstufen (Licht, Halbton, Schatten), am Übergang und im Schatten gravierte Linien, Schatten als violettblaue Lasur. */
vec3 inkPrint(vec3 alb,vec3 lit,vec3 loc,float toneK,float inkK,float hatchK,vec3 glow,vec3 wp,vec3 ep,vec3 en){
 lit+=loc; float l=dot(lit,vec3(.299,.587,.114)); float top=max(max(lit.r,max(lit.g,lit.b)),.001);
 float t=clamp((1.-exp(-l*1.35))*1.1*toneK,0.,1.),r=.5/clamp(fwidth(t)*.7,.006,.05); float hi=engS((t-.62)*r+.5),mid=engS((t-.31)*r+.5);
 float g=clamp(dot(glow,vec3(.5)),0.,1.),fog=worldHaze(wp);
 float th=clamp(t+hi*.2-(1.-mid)*.04,0.,1.); float dots=inkDots*smoothstep(.2,.8,mid); /* Schatten immer als Strichlage, punktiert wird nur im Halbton */ float h=engPrint(ep,en,leafK>.5?1.:dots>.5?th:th+.1*inkDots,leafK>.5?0.:dots); float leafPx=length(fwidth(ep))*.6;
 if(leafK>.5){ vec2 q=leafInk(ep,en,th,leafPx); h=q.x*mix(1.,.85,hi); alb*=mix(vec3(.74,.86,.72),vec3(1.05,1.04,.98),q.y); }
 float ink=max(h*hatchK*mix(.92,.8,mid),inkK*mix(1.,.75,hi))*uHatch*(1.-g*.9)*(1.-fog*.6);
 float lf=smoothstep(.05,.5,dot(loc,vec3(.33))/max(l,.01)),warm=.28+.5*lf; vec3 shade=mix(uWash[0],uWash[1],lf),half_=uWash[3]; if(leafK>.5){ /* Laub bleibt auch im Schatten grün */ shade=mix(shade,uWash[2],.8); half_=mix(half_,uWash[4],.8); }
 alb=mix(alb,vec3(dot(alb,vec3(.299,.587,.114))*1.12),.4*min(beamHit.x,1.)); /* im Strahl bleicht die Farbe aus */
 vec3 wash=alb*(1.-warm+lit*(warm/top))*mix(mix(shade,half_,mid),mix(uWash[5],vec3(1.34,1.24,1.06),min(beamHit.x,1.)),hi); if(l>1.4) wash*=1.+.3*smoothstep(1.4,3.5,l);
 if(uDusk.w>0.) wash*=mix(vec3(1.),vec3(.50,.55,.86),uDusk.w*smoothstep(.3,3.2,((rimR<0.?texture2D(uEdgeMap,wp.xz*uMapInv).r:rimR)-.5)*16.)*(1.-.65*min(beamHit.x,1.))*(1.-lf*.6));
 return worldFog(mix(wash,uWash[6]+uWash[7]*alb,ink)+glow,wp,fog); }
`;
/**
 * Lage eines Punkts in den Sichtfenstern: x = Tiefe im Fenster (1 Mitte, 0 Rand, negativ außen), y = Öffnung; sightB merkt sich das maßgebliche Fenster.
 * Vor der Figur zählt die Bildlage t (Tangenten); die Trennebene kippt über Kopfhöhe nach hinten, damit Kronen rundum aufgehen.
 * sightInk: Stichlinien der Koordinate c, die mit der Ausdünnung m stetig aus der vollen Fläche hervorgehen; Lücken unter etwa einem Pixel bleiben zu, sonst zerfielen sie in Punkte.
 */
export const SIGHT_GLSL = /* glsl */`
uniform vec4 uWinA[${SIGHT_MAX}],uWinB[${SIGHT_MAX}]; vec4 sightB=vec4(0.);
/* near: Fenster, die weiter weg sind als ihre halbe Breite vom Rand, zählen nicht (dort ist x unter -.5) */
vec2 sightAt(vec2 t,vec3 p,bool near){ vec2 r=vec2(-9.,0.); float best=-1.;
 for(int i=0;i<${SIGHT_MAX};i++){ vec4 b=uWinB[i]; if(b.w<=0.) break; vec4 a=uWinA[i]; vec2 q=(t-a.xy)*a.zw; float l=dot(q,q); if(near&&l>2.25) continue; float s=dot(p.xz,b.xy)-b.z+.5*max(0.,p.y-1.),e=min(1.-sqrt(l),s*4.),k=smoothstep(-.04,.44,e)*b.w; if(k>best||(k==best&&e>r.x)){ best=k; r=vec2(e,b.w); sightB=b; } }
 return r; }
vec2 sightAt(vec2 t,vec3 p){ return sightAt(t,p,false); }
`;
/**
 * Dünnes hat Vorder- und Rückseite in derselben Ebene (Tuch, Bootswand, flach gewordene Platte in der Ferne). Die Rückseite liegt im eigenen Schatten;
 * bei gleicher Tiefe gewänne von Bild zu Bild mal die eine, mal die andere. Was sich von der Kamera abwendet, rückt deshalb 4 mm nach hinten, ohne seinen Ort im Bild zu ändern.
 */
export const BACK_GLSL = 'if(dot(wN,cameraPosition-wP.xyz)<0.) gl_Position.z-=projectionMatrix[3][2]*.004/gl_Position.w;';
export const SIGHT_INK = 'float sightInk(float c,float m){ return max(engLines(c,1.-m),1.-smoothstep(.06,.2,m)); }';
/**
 * Muster des Sichtfensters: hohe Dinge vor einer Figur verlieren zur Fenstermitte hin ihre Fläche; übrig bleiben schmaler werdende Stichlinien
 * in Schraffurrichtung, die am Objekt haften. Jeder Strich endet an eigener Stelle, der Rand folgt groben Schwüngen statt einem Kreis.
 * Der Fuß bleibt, die Kontur zeichnet sightContour.ts. Liefert die Deckung; m = Ausdünnung 0..1. `fine` = unregelmäßige Strichenden;
 * auf Niedrig stattdessen kürzerer Übergang ohne Haarlinien, die ohne Glättung zu Punkten zerfielen.
 */
export const sightPattern = (fine: boolean) => /* glsl */`
${SIGHT_INK}
float sightKeep(vec2 t,vec3 p,vec3 ep,vec3 en,out float m){ vec2 w=sightAt(t,p,true); if(w.x<-.5){ m=0.; return 1.; } /* so weit neben jedem Fenster bleibt die Fläche voll: n verschiebt den Rand höchstens um .33 */
 ep+=.035*sin(ep.yzx*5.3+1.7)+.012*sin(ep.zxy*17.); vec3 a=abs(en.y)>.72?vec3(.8244,.1206,.5529):vec3(.2125,.9659,.1545); float c=dot(ep,a);
 float n=.13*sin(p.x*2.1+1.6*sin(p.z*1.3+p.y*.7))+.1*sin(p.y*2.9-p.z*2.3+1.3*sin(p.x*1.7));
 ${fine ? 'float al=dot(ep,cross(a,en)); n+=.05*sin(c*9.3+1.3*sin(al*.9))+.05*sin(c*23.7+2.1*sin(al*1.7+2.));' : ''}
 m=w.y*smoothstep(-.04,${fine ? '.44' : '.3'},w.x+n*smoothstep(.75,.3,w.x))*smoothstep(.4,.75,p.y+n*.5); float k=sightInk(c*.5,${fine ? 'm' : 'm>.7?1.:m'});
 return k*(gl_FrontFacing?1.:1.-smoothstep(.05,.25,m)); }
`;
/** Wind auf Weltlage wP mit Anker wA; k = Nachgiebigkeit (aMat.y). Böen ziehen als Wellen über die Karte: dazwischen fast still, in der Böe deutlich, mit leichter Neigung in Zugrichtung. */
export const WIND_GLSL = 'float ph=wA.x*.35+wA.z*.27; float g=.5+.5*sin(uTime*.7-wA.x*.17-wA.z*.11+1.3*sin(uTime*.23+wA.z*.04)); g*=g; wP.xz+=(vec2(sin(uTime*1.5+ph+wP.y*.4),cos(uTime*1.2+ph*1.3))*(.45+1.25*g)+vec2(.5,.3)*g)*aMat.y*uMood.w+vec2(sin(uTime*5.1+wP.x*2.+wP.z),cos(uTime*4.3+wP.z*2.3-wP.x))*aMat.y*(.1+.16*g)*uMotion;';
/** Nahaufnahme: Was zwischen Kamera und Motiv steht, versinkt als Ganzes; es zählt der Fuß des Dings. Kleinkram dicht vor dem Motiv bleibt, Hohes (Pfosten, Stämme) endet dort auf Hüfthöhe, sonst stünde es vor dem Gesicht. */
const CLEAR_GLSL = `if(uClear.z>0.){ mat4 cM=modelMatrix;
#ifdef USE_BATCHING
 cM=cM*batchingMatrix;
#elif defined(USE_INSTANCING)
 cM=cM*instanceMatrix;
#endif
 vec2 cD=cM[3].xz-uClear.xy; vec2 cA=vec2(cos(uClear.w),sin(uClear.w)); float cS=dot(cD,cA),cO=abs(cD.x*cA.y-cD.y*cA.x);
 wP.y=mix(wP.y,min(wP.y,cM[3].y+.8),uClear.z*smoothstep(.2,.35,cS)*(1.-smoothstep(5.,5.6,cS))*(1.-smoothstep(.6,.85,cO)));
#ifdef USE_INSTANCING
 cS-=.7;
#endif
 wP.y-=7.*uClear.z*smoothstep(.8,1.,cS)*(1.-smoothstep(5.,5.6,cS))*(1.-smoothstep(1.9,2.3,cO)); }`;
/** Lampen auf weißem Grund: Die Farbe des Dings kommt erst im Druckbild dazu, darum fällt Lamberts Faktor einmal am Schluss an statt je Lampe */
const LAMPS = `#define vViewPosition (-(viewMatrix*vec4(vWPos,1.)).xyz) /* aus der Weltlage: drei Zahlen weniger je Ecke im Speicher, siehe lightChunks.ts */
struct LambertMaterial{ vec3 diffuseColor; float specularStrength; };
void RE_Direct_World(const in IncidentLight l,const in vec3 p,const in vec3 n,const in vec3 v,const in vec3 c,const in LambertMaterial m,inout ReflectedLight r){ r.directDiffuse+=saturate(dot(n,l.direction))*l.color; }
void RE_Ambient_World(const in vec3 i,const in vec3 p,const in vec3 n,const in vec3 v,const in vec3 c,const in LambertMaterial m,inout ReflectedLight r){ r.indirectDiffuse+=i; }
#define RE_Direct RE_Direct_World
#define RE_IndirectDiffuse RE_Ambient_World
`;
export interface WorldMatOpts { /** Sichtfenster: Fläche dünnt vor verdeckten Figuren aus. Enthält `discard`, darum nur für Dinge, in denen gerade eines offen steht: Es nimmt Apple-Chips das frühe Verwerfen verdeckter Flächen */ hole?: boolean; /** hohes Ding ohne offenes Fenster: weicht Figuren nicht aus */ firm?: boolean; /** Sichtfenster fein: Linien über Mehrfachabtastung geglättet, unregelmäßige Enden */ smooth?: boolean; side?: THREE.Side; /** eigenes Attributlayout (Gelände) */ ground?: boolean; /** Karte ohne Turmlicht: Dessen Rechnung, fast ein Fünftel des Shaders, kommt gar nicht erst hinein */ dim?: boolean; /** Schraffur am Objekt statt an der Welt (bewegte Teile) */ local?: boolean; /** im Stapel, aber mit Wind und Anker eines Einzelnetzes */ lone?: boolean; /** Schraffurstärke 0..1 */ hatch?: number; transparent?: boolean; fragColor?: string; head?: string; vertex?: string; vhead?: string; key?: string }

/**
 * Lambert-Material mit Weltanpassung: gebackene Farben (aCol = Wurzel der Linearfarbe), Detailmuster, Lichtkarte statt vieler Lampen,
 * Wind, eigener Nebel und Sichtfenster in hohen Dingen. Die ersten `skip` Punktlichter gehören den Figuren und werden hier übersprungen.
 */
export function worldMaterial(u: WorldUniforms, skip: { value: number }, o: WorldMatOpts = {}): THREE.MeshLambertMaterial {
  const m = new THREE.MeshLambertMaterial({ side: o.side ?? THREE.FrontSide, fog: false, transparent: !!o.transparent, alphaToCoverage: !!o.hole && !!o.smooth }); if (o.hole) setTurn(m, TURN.cut);
  m.onBeforeCompile = (s) => {
    Object.assign(s.uniforms, u, engraveUniforms);
    // Lage und Normale der Schraffur hängen am ruhenden Ding. Am Gelände sind es Weltlage und -normale; das Druckraster braucht von der Normale nur y, darum trägt vEng.w dort bloß,
    // was die Bewegung (moveVert) an y verschoben hat. Bewegliche Teile und Sichtfenster lesen die ganze Normale.
    const whole = !!o.local || !!o.hole, eng = o.ground ? '' : whole ? 'varying vec3 vEng,vEngN;' : 'varying vec4 vEng;', engPos = o.ground ? 'vWPos' : whole ? 'vEng' : 'vEng.xyz', engNor = o.ground ? 'wGeo' : whole ? 'normalize(vEngN)' : 'vec3(wGeo.x,wGeo.y+vEng.w,wGeo.z)';
    s.vertexShader = s.vertexShader.replace('#include <common>', `#include <common>\n${o.ground ? '' : 'attribute vec4 aCol,aMat; attribute vec2 aUv; varying vec3 vCol; varying float vTone; varying vec4 vSurf; varying vec2 vDuv;'} varying vec3 vWPos,vWNor; /* Flackern der Lampen: Es ändert sich über Meter, die Ecken genügen */ varying float vFlick; ${eng} uniform float uTime; uniform vec4 uMood; ${o.ground ? 'uniform float uMotion;' : MOVE_GLSL + STAGE_GLSL} ${o.ground || o.hole || o.firm ? '' : 'uniform vec3 uHero,uHero2,uFocus;'}\n${o.vhead ?? ''}`)
      .replace('#include <project_vertex>', `${o.ground ? '' : `
#ifdef USE_BATCHING
 transformed=stagePos(transformed,modelMatrix*batchingMatrix);
#elif defined(USE_INSTANCING)
 transformed=stagePos(transformed,modelMatrix*instanceMatrix);
#else
 transformed=stagePos(transformed,modelMatrix);
#endif`}
 vec4 wP=vec4(transformed,1.); vec3 wN=objectNormal; vec3 wA=vec3(0.);
#ifdef USE_BATCHING
 wP=batchingMatrix*wP; wN=mat3(batchingMatrix)*wN; ${o.lone ? '' : 'wA=batchingMatrix[3].xyz;'}
#endif
#ifdef USE_INSTANCING
 wP=instanceMatrix*wP; wN=mat3(instanceMatrix)*wN; wA=instanceMatrix[3].xyz;
#endif
${o.hole && !o.local ? ' wA=modelMatrix[3].xyz;' : ''}
 wP=modelMatrix*wP; wN=normalize(mat3(modelMatrix)*wN);
 ${o.local ? 'vEng=transformed; vEngN=objectNormal;' : o.ground ? '' : whole ? 'vEng=wP.xyz; vEngN=wN;' : 'vEng=vec4(wP.xyz,wN.y);'}
 ${o.ground ? '' : `vCol=aCol.rgb*aCol.rgb; vTone=aCol.a*1.25; vSurf=aMat; vDuv=aUv*32.;
 if(aMat.y>0.){ ${WIND_GLSL} }
 if(aMove.x>0.){ mat3 mM=mat3(modelMatrix); vec3 mA=wA;
#ifdef USE_BATCHING
  mM=mM*mat3(batchingMatrix); ${o.lone ? 'mA=batchingMatrix[3].xyz;' : ''}
#elif defined(USE_INSTANCING)
  mM=mM*mat3(instanceMatrix);
#else
  mA=modelMatrix[3].xyz;
#endif
  if(aMove.x>.0412){ vec2 sh=moveShine(mA); if(aMat.x>.5) vCol*=1.+sh.x*(2.2*sh.y-.6); else vSurf.x+=sh.x*sh.y*.6; } else moveVert(wP.xyz,wN,mA,mM,aUv*32.); }`}
 ${o.ground || o.hole || o.firm ? '' : `if(aMat.y>0.){ vec2 hd=wP.xz-uHero.xz; float hr=length(hd),pk=(1.-smoothstep(.5,1.5,hr))*smoothstep(.25,.7,wP.y-wA.y); wP.y=mix(wP.y,wA.y+.22,pk*.85); wP.xz+=hd/max(hr,.05)*pk*.35; }`}
 ${o.vertex ?? ''}
 ${o.ground ? '' : CLEAR_GLSL}
 vFlick=uMotion*(.16+.1*sin(uTime*11.+wP.x*.21)+.08*sin(uTime*17.3+wP.z*.17)); vWPos=wP.xyz; vWNor=wN; ${o.ground || whole ? '' : 'vEng.w-=wN.y;'} vec4 mvPosition=viewMatrix*wP; gl_Position=projectionMatrix*mvPosition;${(o.side ?? THREE.FrontSide) === THREE.FrontSide ? '' : ` ${BACK_GLSL}`}`)
      .replace('#include <normal_pars_vertex>', '').replace('#include <normal_vertex>', '').replace('varying vec3 vViewPosition;', '').replace('vViewPosition = - mvPosition.xyz;', ''); // die Normale im Kameraraum entsteht unten aus wNor
    let f = s.fragmentShader.replace('#include <common>', `#include <common>\n${o.dim ? NO_BEAM : ''}${o.ground ? '' : 'varying vec3 vCol; varying float vTone; varying vec4 vSurf; varying vec2 vDuv;'} varying vec3 vWPos,vWNor; varying float vFlick; ${eng}\n#define FLICKER vFlick\n${WORLD_GLSL}${INK_GLSL}${o.hole ? SIGHT_GLSL + sightPattern(!!o.smooth) : ''}${o.head ?? ''}`)
      .replace('#include <color_fragment>', `
 vec3 wGeo=normalize(vWNor),wNor=wGeo${(o.side ?? THREE.FrontSide) === THREE.FrontSide ? '' : '*(gl_FrontFacing?1.:-1.)'}; vec3 glowAdd=vec3(0.); float glossK=0.,toneK=1.,inkK=0.,hatchK=${(o.hatch ?? 1).toFixed(2)}; vec3 alb=vec3(1.);
 ${o.ground ? o.fragColor ?? '' : `int sf=int(vSurf.z*255./40.+.5); vec4 dt=texture2D(uDetail,vDuv*(sf==2?.45:sf==1?.36:.8)); float dk=1.;
 if(sf==1) dk=(.62+.72*dt.r)*(1.-.45*dt.g); else if(sf==2) dk=.5+.95*dt.b; else if(sf==3) dk=.72+.5*dt.a; else if(sf==4) dk=.7+.5*dt.r*dt.b+.2; else if(sf==5) dk=.75+.4*dt.b;
 if(sf==3) wNor=normalize(mix(wNor,vec3(0.,1.,0.),.45)); dk=mix(dk,1.,vSurf.x); alb=vCol; toneK=vTone*mix(1.,dk,.75); inkDots=(sf==1||sf==3)?1.:0.; leafK=sf==3?step(3.15,vSurf.z*6.375):0.; inkK=sf==1?dt.g*.75:sf==2?smoothstep(.4,.16,dt.b)*.55:0.; diffuseColor.rgb=vec3(1.); float gl=vSurf.x; if(gl>.01){ float fk=vSurf.w>.9?(.86+.14*sin(uTime*13.+vWPos.x*3.)*sin(uTime*7.7+vWPos.z*2.)*uMotion):(.88+.12*sin(uTime*1.6+vWPos.x*.7+vWPos.z*.6)); glowAdd=(vCol+vCol.brg*.04+.06*gl)*gl*fk*1.9; }
 if(sf==6){ hatchK=0.; if(gl>.5) glowAdd*=2.2; } /* Funken überstrahlen, sonst gehen sie auf hellem Pflaster unter */ glossK=max(vSurf.w*(1.-gl),uFogP.w*.5*max(0.,wNor.y)*(sf==3?.3:1.)); if(sf==4) glossK=max(glossK,.45);
 ${o.fragColor ?? ''}`}`)
      .replace('#include <normal_pars_fragment>', '').replace('#include <normal_fragment_begin>', '')
      .replace('#include <normal_fragment_maps>', 'vec3 normal=mat3(viewMatrix)*wNor; /* wNor hat Länge 1, die Kamera dreht nur */')
      .replace('#include <lights_lambert_pars_fragment>', LAMPS).replace('#include <lights_fragment_begin>', THREE.ShaderChunk.lights_fragment_begin.replace('int i = 0; i < NUM_POINT_LIGHTS', `int i = ${skip.value}; i < NUM_POINT_LIGHTS`))
      .replace('#include <opaque_fragment>', `vec3 lit=(reflectedLight.directDiffuse+reflectedLight.indirectDiffuse)*RECIPROCAL_PI; vec3 loc=worldLight(vWPos,wNor); ${o.dim ? '' : 'if(uBeamK.z>0.) glowAdd+=beamInk(vWPos,wNor);'}
 ${o.ground ? '' : `if(uRimInk>0.){ float nv=abs(dot(wGeo,normalize(cameraPosition-vWPos))); inkK=max(inkK,uRimInk*.9*smoothstep(.32,.2,nv)); glowAdd+=uCorona*.4*smoothstep(.5,.4,nv)*smoothstep(.3,.36,nv)*step(.45,dot(wNor,uMoon)); }`}
 if(glossK>.01){ vec3 wH=normalize(cameraPosition-vWPos)+uMoon; float nh=dot(wNor,wH),hh=dot(wH,wH); if(nh>0.&&nh*nh>.947*hh) /* daneben ist der Glanz genau 0 */ lit+=uMoonCol*smoothstep(.45,.55,pow(nh*inversesqrt(hh),30.))*glossK*1.2; }
 ${o.ground ? 'if(uShadeK>0.) lit*=1.-uShadeK*texture2D(uShadeMap,vWPos.xz*uMapInv).r; lit+=uMoonCol*sickle*.75;' : ''}
 outgoingLight=inkPrint(alb,lit,loc,toneK,inkK,hatchK,glowAdd,vWPos,${engPos},${engNor});
 ${o.hole ? `float seen=1.;
 if(uWinB[0].w>0.){ float thin; float k=sightKeep(-vViewPosition.xy/vViewPosition.z,vWPos,${engPos},${engNor},thin); outgoingLight=mix(outgoingLight,uInk,(vSurf.y>0.?.25:.55)*smoothstep(.4,.9,thin)); /* Alpha > 1 kennzeichnet ausgedünnte Flächen für den Kantenpass (post.ts), darunter ist es Deckung */ float tag=1.+32.*smoothstep(.06,.12,thin);
#ifdef ALPHA_TO_COVERAGE
 if(k<.02) discard; seen=k<.98?k:tag;
#else
 if(k<.5) discard; seen=tag;
#endif
 }` : ''}
 #include <opaque_fragment>
 ${o.hole ? 'gl_FragColor.a=seen;' : ''} ${o.ground ? '' : /* Luftiges (Rauch, Funken) meldet dem Kantenpass: keine Kontur */ 'if(sf==6&&gl_FragColor.a>.99) gl_FragColor.a=64.;'}`);
    s.fragmentShader = f;
  };
  if (o.ground) m.defines = { ...m.defines, ...ALL_SOLID }; m.customProgramCacheKey = () => `w${skip.value}${o.hole ? (o.smooth ? 'hs' : 'h') : o.firm ? 'f' : ''}${o.local ? 'l' : ''}${o.dim ? 'd' : ''}${o.hatch ?? 1}${o.key ?? ''}`; return m;
}
