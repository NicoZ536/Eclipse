import * as THREE from 'three';
import { ENGRAVE_GLSL, engraveUniforms } from '../style/engraving';

/** Von allen Umgebungsmaterialien geteilte Uniforms. */
export function createWorldUniforms() {
  return {
    uTime: { value: 0 }, uHero: { value: new THREE.Vector3() }, uHero2: { value: new THREE.Vector3(1e4, 0, 1e4) }, uFocus: { value: new THREE.Vector3() },
    uLightMap: { value: null as THREE.Texture | null }, uMapInv: { value: new THREE.Vector2(1, 1) }, uDetail: { value: null as THREE.Texture | null },
    uFogCol: { value: new THREE.Color() }, uFogDeep: { value: new THREE.Color() }, /** nah, fern, Bodennebel, Nässe */ uFogP: { value: new THREE.Vector4(24, 46, 0.3, 0) },
    /** eclipse, danger, arena, Wind */ uMood: { value: new THREE.Vector4(0, 0, 0, 1) }, uArena: { value: new THREE.Vector4(-1e4, -1e4, 1, 0) }, uAccent: { value: new THREE.Color() },
    uHeroGlow: { value: new THREE.Color(0.25, 0.32, 0.5) }, uRim: { value: new THREE.Color(0.2, 0.3, 0.5) }, uMoon: { value: new THREE.Vector3(0.4, 0.8, -0.3) }, uMoonCol: { value: new THREE.Color(1, 1, 1) }, /** 1 = Randlinien aus dem Blickwinkel, wenn kein Kantenpass läuft (Niedrig) */ uRimInk: { value: 0 },
  };
}
export type WorldUniforms = ReturnType<typeof createWorldUniforms>;

/** Gemeinsame GLSL-Funktionen: Lichtkarte, Heldenlicht, Nebel. */
export const WORLD_GLSL = /* glsl */`
uniform float uTime; uniform vec3 uHero,uHero2,uFocus; uniform sampler2D uLightMap,uDetail; uniform vec2 uMapInv; uniform vec3 uFogCol,uFogDeep,uAccent,uHeroGlow,uRim,uMoon,uMoonCol; uniform vec4 uFogP,uMood,uArena;
vec3 worldLight(vec3 p,vec3 n){
 vec4 l=texture2D(uLightMap,(p.xz+n.xz*.75)*uMapInv);
 float fl=1.-l.a*(.34+.22*sin(uTime*11.+p.x*.21)+.2*sin(uTime*17.3+p.z*.17)+.12*sin(uTime*29.));
 vec3 c=l.rgb*fl*exp(-max(0.,p.y-2.2)*.33)*(.72+.28*n.y);
 vec2 d=uHero.xz-p.xz; float g=exp(-dot(d,d)*.028); vec3 t=normalize(vec3(d.x,1.8-p.y,d.y)); c+=uHeroGlow*g*(.45+.55*max(0.,dot(n,t)));
 vec2 e=uArena.xy-p.xz; float ar=smoothstep(uArena.z*1.15,uArena.z*.2,length(e))*uMood.z; c+=uAccent*ar*.35*(1.+.3*sin(uTime*1.7+length(e)*.8));
 return c; }
vec3 worldFog(vec3 c,vec3 p){
 vec2 fd=p.xz-uFocus.xz; float d=length(fd); float n=texture2D(uDetail,p.xz*.013+vec2(uTime*.006,uTime*.004)).a; float n2=texture2D(uDetail,p.xz*.031-vec2(uTime*.011,0.)).a;
 float low=exp(-max(p.y,0.)*.9)*uFogP.z*smoothstep(.38,.75,n*.6+n2*.4)*smoothstep(3.,15.,d);
 vec3 fc=uFogCol*(1.+.8*texture2D(uLightMap,p.xz*uMapInv).rgb);
 c=mix(c,fc,clamp(low,0.,.8)); c=mix(c,uFogCol*.75,smoothstep(uFogP.x,uFogP.y,d)*.96);
 if(p.y<-.15) c=mix(c,uFogDeep,1.-exp((p.y+.15)*.3)); return c; }
`;
/** Druckbild: Licht → Tonwert → Kolorierung + Tuschelinien, Nebel als ausdünnende Linien. Farbiges Licht tönt, helles Feuerlicht hebt das Papier an. */
export const INK_GLSL = /* glsl */`
uniform vec3 uInk,uPaper; uniform float uLinePx,uHatch,uRimInk;
${ENGRAVE_GLSL}
vec3 inkPrint(vec3 alb,vec3 lit,vec3 loc,float toneK,float inkK,float hatchK,vec3 glow,vec3 wp,vec3 ep,vec3 en){
 lit+=loc; float l=dot(lit,vec3(.299,.587,.114)); vec3 tint=lit/max(max(lit.r,max(lit.g,lit.b)),.001);
 float tone=clamp((1.-exp(-l*1.45))*1.12*toneK,0.,1.); float g=clamp(dot(glow,vec3(.5)),0.,1.);
 float fog=clamp(smoothstep(uFogP.x,uFogP.y,distance(wp.xz,uFocus.xz)),0.,1.);
 float ink=max(engHatchAt(ep,en,vec3(0.),tone)*hatchK,inkK)*uHatch*(1.-g*.9)*(1.-fog*.55);
 vec3 wash=alb*mix(vec3(1.),tint,.36+.54*smoothstep(.05,.6,dot(loc,vec3(.33))/max(l,.01)))*uPaper*mix(.3,1.,smoothstep(.02,.9,tone))*(1.+.55*smoothstep(1.2,4.,l));
 vec3 line=mix(uInk,alb*uInk*2.,.3)*(1.+l*.25);
 return worldFog(mix(wash,line,ink)+glow,wp); }
`;
const HOLE = /* glsl */`
const float BAYER[16]=float[16](.03,.53,.16,.66,.78,.28,.91,.41,.22,.72,.09,.59,.97,.47,.84,.34);
float bayer(vec2 f){ ivec2 q=ivec2(f)&3; return BAYER[q.y*4+q.x]; }
float holeFade(vec3 p){ if(p.y<.9) return 1.; float t=(cameraPosition.y-1.)/(cameraPosition.y-p.y); vec2 g=cameraPosition.xz+(p.xz-cameraPosition.xz)*t; float a=smoothstep(1.6,4.6,distance(g,uHero.xz)); a=min(a,smoothstep(1.3,3.6,distance(g,uHero2.xz))); return mix(1.,a,smoothstep(.9,1.8,p.y)); }
`;
export interface WorldMatOpts { /** hohe Objekte: über dem Helden ausblenden */ hole?: boolean; side?: THREE.Side; /** eigenes Attributlayout (Gelände) */ ground?: boolean; /** Schraffur am Objekt statt an der Welt (bewegte Teile) */ local?: boolean; /** Schraffurstärke 0..1 */ hatch?: number; transparent?: boolean; fragColor?: string; head?: string; vertex?: string; vhead?: string; key?: string }

/**
 * Lambert-Material mit Weltanpassung: gebackene Farben (aCol = Wurzel der Linearfarbe), Detailmuster, Lichtkarte statt vieler Lampen,
 * Wind, eigener Nebel und Ausblendung verdeckender Teile. Die ersten `skip` Punktlichter gehören den Figuren und werden hier übersprungen.
 */
export function worldMaterial(u: WorldUniforms, skip: { value: number }, o: WorldMatOpts = {}): THREE.MeshLambertMaterial {
  const m = new THREE.MeshLambertMaterial({ side: o.side ?? THREE.FrontSide, fog: false, transparent: !!o.transparent });
  m.onBeforeCompile = (s) => {
    Object.assign(s.uniforms, u, engraveUniforms);
    s.vertexShader = s.vertexShader.replace('#include <common>', `#include <common>\n${o.ground ? '' : 'attribute vec4 aCol,aMat; attribute vec2 aUv; varying vec3 vCol; varying float vTone; varying vec4 vSurf; varying vec2 vDuv;'} varying vec3 vWPos,vWNor,vEng,vEngN; uniform float uTime; uniform vec4 uMood;\n${o.vhead ?? ''}`)
      .replace('#include <project_vertex>', `vec4 wP=vec4(transformed,1.); vec3 wN=objectNormal; vec3 wA=vec3(0.);
#ifdef USE_BATCHING
 wP=batchingMatrix*wP; wN=mat3(batchingMatrix)*wN; wA=batchingMatrix[3].xyz;
#endif
#ifdef USE_INSTANCING
 wP=instanceMatrix*wP; wN=mat3(instanceMatrix)*wN; wA=instanceMatrix[3].xyz;
#endif
 wP=modelMatrix*wP; wN=normalize(mat3(modelMatrix)*wN);
 ${o.local ? 'vEng=transformed; vEngN=objectNormal;' : 'vEng=wP.xyz; vEngN=wN;'}
 ${o.ground ? '' : `vCol=aCol.rgb*aCol.rgb; vTone=aCol.a*1.25; vSurf=aMat; vDuv=aUv*32.;
 if(aMat.y>0.){ float ph=wA.x*.35+wA.z*.27; float g=.5+.5*sin(uTime*.55+wA.x*.05+wA.z*.07); wP.xz+=vec2(sin(uTime*1.3+ph+wP.y*.4),cos(uTime*1.05+ph*1.3))*aMat.y*(.35+.65*g)*uMood.w+vec2(sin(uTime*5.1+wP.x*2.+wP.z),0.)*aMat.y*.12; }`}
 ${o.vertex ?? ''}
 vWPos=wP.xyz; vWNor=wN; vec4 mvPosition=viewMatrix*wP; gl_Position=projectionMatrix*mvPosition;`);
    let f = s.fragmentShader.replace('#include <common>', `#include <common>\n${o.ground ? '' : 'varying vec3 vCol; varying float vTone; varying vec4 vSurf; varying vec2 vDuv;'} varying vec3 vWPos,vWNor,vEng,vEngN;\n${WORLD_GLSL}${INK_GLSL}${HOLE}${o.head ?? ''}`)
      .replace('#include <color_fragment>', `${o.hole ? 'if(holeFade(vWPos)<bayer(gl_FragCoord.xy)) discard;' : ''}
 vec3 wNor=normalize(vWNor)*(gl_FrontFacing?1.:-1.); vec3 glowAdd=vec3(0.); float glossK=0.,toneK=1.,inkK=0.,hatchK=${(o.hatch ?? 1).toFixed(2)}; vec3 alb=vec3(1.);
 ${o.ground ? o.fragColor ?? '' : `int sf=int(vSurf.z*255./40.+.5); vec4 dt=texture2D(uDetail,vDuv*(sf==2?.45:sf==1?.36:.8)); float dk=1.;
 if(sf==1) dk=(.62+.72*dt.r)*(1.-.45*dt.g); else if(sf==2) dk=.5+.95*dt.b; else if(sf==3) dk=.72+.5*dt.a; else if(sf==4) dk=.7+.5*dt.r*dt.b+.2; else if(sf==5) dk=.75+.4*dt.b;
 if(sf==3) wNor=normalize(mix(wNor,vec3(0.,1.,0.),.45)); dk=mix(dk,1.,vSurf.x); alb=vCol; toneK=vTone*mix(1.,dk,.75); inkK=sf==1?dt.g*.75:sf==2?smoothstep(.4,.16,dt.b)*.55:0.; diffuseColor.rgb=vec3(1.); float gl=vSurf.x; if(gl>.01){ float fk=vSurf.w>.9?(.86+.14*sin(uTime*13.+vWPos.x*3.)*sin(uTime*7.7+vWPos.z*2.)):(.88+.12*sin(uTime*1.6+vWPos.x*.7+vWPos.z*.6)); glowAdd=(vCol+vCol.brg*.04+.06*gl)*gl*fk*1.9; }
 glossK=max(vSurf.w*(1.-gl),uFogP.w*.5*max(0.,wNor.y)*(sf==3?.3:1.)); if(sf==4) glossK=max(glossK,.45);
 ${o.fragColor ?? ''}`}`)
      .replace('#include <normal_fragment_maps>', 'normal=normalize((viewMatrix*vec4(wNor,0.)).xyz);')
      .replace('#include <lights_fragment_begin>', THREE.ShaderChunk.lights_fragment_begin.replace('int i = 0; i < NUM_POINT_LIGHTS', `int i = ${skip.value}; i < NUM_POINT_LIGHTS`))
      .replace('#include <opaque_fragment>', `vec3 wV=normalize(cameraPosition-vWPos); vec3 lit=(reflectedLight.directDiffuse+reflectedLight.indirectDiffuse)/max(diffuseColor.rgb,vec3(.02)); vec3 loc=worldLight(vWPos,wNor);
 float rim=pow(1.-max(0.,dot(wNor,wV)),3.); ${o.ground ? '' : 'if(uRimInk>0.) inkK=max(inkK,uRimInk*.85*smoothstep(.34,.2,abs(dot(normalize(vWNor),wV))));'} lit+=uRim*rim*(.25+.75*max(0.,wNor.y*.5+.5))*1.4;
 if(glossK>.01){ vec3 hv=normalize(wV+uMoon); lit+=uMoonCol*pow(max(0.,dot(wNor,hv)),38.)*glossK*2.4+worldLight(vWPos,reflect(-wV,wNor))*glossK*.3; }
 outgoingLight=inkPrint(alb,lit,loc,toneK,inkK,hatchK,glowAdd,vWPos,vEng,normalize(vEngN));
 #include <opaque_fragment>`);
    s.fragmentShader = f;
  };
  m.customProgramCacheKey = () => `w${skip.value}${o.hole ? 'h' : ''}${o.local ? 'l' : ''}${o.hatch ?? 1}${o.key ?? ''}`; return m;
}
