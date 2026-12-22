import * as THREE from 'three';
import { engraveUniforms } from '../style/engraving';

/** Uniforms der Titelszene: Lage der Finsternis und Zeit; von Himmel, Bergen, Nebel und Splittern geteilt. */
export function createNightUniforms() {
  return {
    ...engraveUniforms, uTime: { value: 0 },
    /** Richtung zur Sonne samt Achsen (rechts/oben), Radius als Tangens */ uSun: { value: new THREE.Vector3(0, 0.2, -1) }, uSunX: { value: new THREE.Vector3(1, 0, 0) }, uSunY: { value: new THREE.Vector3(0, 1, 0) }, uSunR: { value: 0.1 },
    /** Glut am Lagerplatz: Ort und Stärke */ uEmber: { value: new THREE.Vector4(0, 0, 0, 1) },
    uPInv: { value: new THREE.Matrix4() }, uCamW: { value: new THREE.Matrix4() },
  };
}
export type NightUniforms = ReturnType<typeof createNightUniforms>;

/**
 * Gemeinsame Druckfarben der Nacht. Tonwert t 0..1 → Kolorierung; Tusche deckt den Rest als Linien.
 * q = Lage relativ zur Finsternis in Sonnenradien.
 */
export const NIGHT_GLSL = /* glsl */`
uniform vec3 uSun,uSunX,uSunY,uInk,uPaper; uniform vec4 uEmber; uniform float uSunR,uTime,uLinePx;
vec2 sunQ(vec3 d){ return vec2(dot(d,uSunX),dot(d,uSunY))/(max(dot(d,uSun),.08)*uSunR); }
// Linienschar mit bekannter Schrittweite fw je Pixel. Linien sitzen auf ganzen Zahlen: beim Oktavwechsel bleiben Lage und Deckung stetig.
float lineSet(float c,float fw,float w){ if(w<=0.) return 0.; float lod=log2(max(fw,1e-7)*uLinePx),fl=floor(lod),t=lod-fl,k=exp2(-fl),u=c*k,de=abs(u-2.*floor(u*.5+.5)),aa=fw*k*.75+.01;
 float a=1.-smoothstep(-aa,aa,de-w*.5*(1.+t)),b=(1.-smoothstep(-aa,aa,1.-de-w*.5*(1.-t)))*smoothstep(1.,.85,t); return max(a,b)*smoothstep(0.,.12,w); }
float n1(vec2 p){ vec2 i=floor(p),f=fract(p); f=f*f*(3.-2.*f); vec4 h=fract(sin(vec4(dot(i,vec2(127.1,311.7)),dot(i+vec2(1,0),vec2(127.1,311.7)),dot(i+vec2(0,1),vec2(127.1,311.7)),dot(i+1.,vec2(127.1,311.7))))*43758.5453); return mix(mix(h.x,h.y,f.x),mix(h.z,h.w,f.x),f.y); }
// Ton → Farbe: Nachtblau, Violett, Mondblau, Pergament
vec3 nightWash(float t){ vec3 c=mix(vec3(.013,.019,.044),vec3(.052,.062,.142),smoothstep(0.,.28,t)); c=mix(c,vec3(.190,.235,.405),smoothstep(.22,.55,t)); c=mix(c,vec3(.60,.64,.74),smoothstep(.5,.8,t)); return mix(c,vec3(1.,.95,.86),smoothstep(.76,1.,t)); }
vec3 nightInk(float t){ return mix(uInk*.55,vec3(.026,.030,.080),t); }
// Helligkeit des Dunstes in Blickrichtung
float hazeTone(vec2 q){ return .10+.60*exp(-length(q*vec2(.62,.8))*.46); }
`;
export const DISPLAY_GLSL = /* glsl */`
#include <tonemapping_fragment>
#include <colorspace_fragment>`;
