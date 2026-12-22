import * as THREE from 'three';
import { ENGRAVE_GLSL, engraveUniforms } from '../style/engraving';

/** Von allen Umgebungsmaterialien geteilte Uniforms. */
export function createWorldUniforms() {
  return {
    uTime: { value: 0 }, uHero: { value: new THREE.Vector3() }, uHero2: { value: new THREE.Vector3(1e4, 0, 1e4) }, uFocus: { value: new THREE.Vector3() }, /** nächste Gegner (x, z, Gewicht 0..1): auch vor ihnen ziehen sich hohe Dinge zurück */ uFoe: { value: [new THREE.Vector3(), new THREE.Vector3()] },
    uLightMap: { value: null as THREE.Texture | null }, uMapInv: { value: new THREE.Vector2(1, 1) }, uDetail: { value: null as THREE.Texture | null }, /** Randabstand: (r-0.5)*16 m, positiv = Füllung */ uEdgeMap: { value: null as THREE.Texture | null },
    uFogCol: { value: new THREE.Color() }, uFogDeep: { value: new THREE.Color() }, /** nah, fern, Bodennebel, Nässe */ uFogP: { value: new THREE.Vector4(24, 46, 0.3, 0) },
    /** eclipse, danger, arena, Wind */ uMood: { value: new THREE.Vector4(0, 0, 0, 1) }, uArena: { value: new THREE.Vector4(-1e4, -1e4, 1, 0) }, uAccent: { value: new THREE.Color() },
    uHeroGlow: { value: new THREE.Color(0.25, 0.32, 0.5) }, uRim: { value: new THREE.Color(0.2, 0.3, 0.5) }, uMoon: { value: new THREE.Vector3(0.4, 0.8, -0.3) }, uMoonCol: { value: new THREE.Color(1, 1, 1) }, /** 1 = Randlinien aus dem Blickwinkel, wenn kein Kantenpass läuft (Niedrig) */ uRimInk: { value: 0 }, /** gebackene Sonnenschatten, nur ohne Schattenkarte */ uShadeMap: { value: null as THREE.Texture | null }, uShadeK: { value: 0 },
  };
}
export type WorldUniforms = ReturnType<typeof createWorldUniforms>;

/** Gemeinsame GLSL-Funktionen: Lichtkarte, Heldenlicht, Nebel. */
export const WORLD_GLSL = /* glsl */`
uniform float uTime; uniform vec3 uHero,uHero2,uFocus; uniform sampler2D uLightMap,uDetail,uShadeMap; uniform vec2 uMapInv; uniform float uShadeK; uniform vec3 uFogCol,uFogDeep,uAccent,uHeroGlow,uRim,uMoon,uMoonCol; uniform vec4 uFogP,uMood,uArena;
/* Licht hat eine Form: Lichtkarte in Stufen mit klarem, leicht unruhigem Rand statt weichem Schein */
vec3 worldLight(vec3 p,vec3 n){
 vec4 l=texture2D(uLightMap,(p.xz+n.xz*.6)*uMapInv);
 float fl=1.-l.a*(.16+.1*sin(uTime*11.+p.x*.21)+.08*sin(uTime*17.3+p.z*.17));
 vec3 c=l.rgb*fl*exp(-max(0.,p.y-2.4)*.3); float m=max(c.r,max(c.g,c.b));
 if(m>.02){ float q=m*(.86+.28*texture2D(uDetail,p.xz*.11).a),e=.05+fwidth(q); float s=.1*smoothstep(.09-e*.3,.09+e*.3,q)+.2*smoothstep(.26-e*.6,.26+e*.6,q)+.4*smoothstep(.7-e,.7+e,q)+.8*smoothstep(1.8-e*2.,1.8+e*2.,q); c*=s*(.75+.25*n.y)/m; }
 vec2 d=uHero.xz-p.xz; c+=uHeroGlow*exp(-dot(d,d)*.03)*.6;
 return c; }
vec3 worldFog(vec3 c,vec3 p){
 float d=distance(p.xz,uFocus.xz); c=mix(c,uFogCol,smoothstep(uFogP.x,uFogP.y,d)*.85);
 if(p.y<-.15) c=mix(c,uFogDeep,1.-exp((p.y+.15)*.28)); return c; }
`;
/** Druckbild: Licht → Tonwert → Kolorierung + Tuschelinien, Nebel als ausdünnende Linien. Farbiges Licht tönt, helles Feuerlicht hebt das Papier an. */
export const INK_GLSL = /* glsl */`
uniform vec3 uInk,uPaper; uniform float uLinePx,uHatch,uRimInk;
${ENGRAVE_GLSL}
float inkDots=0.; /* 1 = punktieren statt schraffieren */
/** Druckbild: zwei harte Lichtstufen (Licht, Halbton, Schatten), am Übergang und im Schatten gravierte Linien, Schatten als violettblaue Lasur. */
vec3 inkPrint(vec3 alb,vec3 lit,vec3 loc,float toneK,float inkK,float hatchK,vec3 glow,vec3 wp,vec3 ep,vec3 en){
 lit+=loc; float l=dot(lit,vec3(.299,.587,.114)); vec3 tint=lit/max(max(lit.r,max(lit.g,lit.b)),.001);
 float t=clamp((1.-exp(-l*1.35))*1.1*toneK,0.,1.),e=clamp(fwidth(t)*.7,.006,.05); float hi=smoothstep(.62-e,.62+e,t),mid=smoothstep(.31-e,.31+e,t);
 float g=clamp(dot(glow,vec3(.5)),0.,1.),fog=clamp(smoothstep(uFogP.x,uFogP.y,distance(wp.xz,uFocus.xz)),0.,1.);
 float th=clamp(t+hi*.2-(1.-mid)*.04,0.,1.); float dots=inkDots*smoothstep(.2,.8,mid); /* Schatten immer als Strichlage, punktiert wird nur im Halbton */ float h=dots>.5?engDots(ep,en,th):engHatchAt(ep,en,vec3(0.),th+.1*inkDots);
 float ink=max(h*hatchK*mix(.92,.8,mid),inkK*mix(1.,.75,hi))*uHatch*(1.-g*.9)*(1.-fog*.6);
 float lf=smoothstep(.05,.5,dot(loc,vec3(.33))/max(l,.01)),warm=.28+.5*lf; vec3 shade=mix(vec3(.37,.36,.50),vec3(.47,.42,.42),lf); /* farbiges Licht im Schatten: Lasur neutraler, sonst entsteht Magenta */
 vec3 wash=alb*mix(vec3(1.),tint,warm)*mix(mix(shade,vec3(.70,.68,.78),mid),uPaper*1.08,hi)*(1.+.3*smoothstep(1.4,3.5,l));
 return worldFog(mix(wash,mix(uInk,alb*uInk*2.,.25),ink)+glow,wp); }
`;
/** Hohe Dinge zwischen Kamera und Held ziehen sich in ihren Fuß zurück. Instanzfarbe trägt (Höhe, Halbbreite). */
const RETRACT = /* glsl */`
uniform vec3 uHero,uHero2,uFocus,uFoe[2];
float retract(vec2 foot,vec2 h,float height,float rad){ vec2 cd=normalize(cameraPosition.xz-uFocus.xz),r=foot-h; float d=dot(r,cd),l=abs(r.x*cd.y-r.y*cd.x),far=height*.7; return (1.-smoothstep(rad+.5,rad+1.7,l))*smoothstep(-.8*rad-.4,-.8*rad+.5,d)* /* Kronen ragen auch über Helden, die vor dem Stamm stehen */ (1.-smoothstep(far+.6,far+2.2,d)); }
`;
export interface WorldMatOpts { /** hohe Objekte: ziehen sich vor dem Helden in ihren Fuß zurück */ hole?: boolean; side?: THREE.Side; /** eigenes Attributlayout (Gelände) */ ground?: boolean; /** Schraffur am Objekt statt an der Welt (bewegte Teile) */ local?: boolean; /** Schraffurstärke 0..1 */ hatch?: number; transparent?: boolean; fragColor?: string; head?: string; vertex?: string; vhead?: string; key?: string }

/**
 * Lambert-Material mit Weltanpassung: gebackene Farben (aCol = Wurzel der Linearfarbe), Detailmuster, Lichtkarte statt vieler Lampen,
 * Wind, eigener Nebel und Zurückziehen verdeckender Teile. Die ersten `skip` Punktlichter gehören den Figuren und werden hier übersprungen.
 */
export function worldMaterial(u: WorldUniforms, skip: { value: number }, o: WorldMatOpts = {}): THREE.MeshLambertMaterial {
  const m = new THREE.MeshLambertMaterial({ side: o.side ?? THREE.FrontSide, fog: false, transparent: !!o.transparent });
  m.onBeforeCompile = (s) => {
    Object.assign(s.uniforms, u, engraveUniforms);
    s.vertexShader = s.vertexShader.replace('#include <common>', `#include <common>\n${o.ground ? '' : 'attribute vec4 aCol,aMat; attribute vec2 aUv; varying vec3 vCol; varying float vTone; varying vec4 vSurf; varying vec2 vDuv;'} varying vec3 vWPos,vWNor,vEng,vEngN; uniform float uTime; uniform vec4 uMood; ${o.ground || o.hole ? '' : 'uniform vec3 uHero,uHero2,uFocus;'}\n${o.hole ? RETRACT : ''}${o.vhead ?? ''}`)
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
 ${o.hole ? `vec2 hs=vec2(5.,1.2);
#ifdef USE_BATCHING_COLOR
 hs=getBatchingColor(getIndirectIndex(gl_DrawID)).xy;
#endif
 float rt=max(retract(wA.xz,uHero.xz,hs.x,hs.y),retract(wA.xz,uHero2.xz,hs.x,hs.y)); if(uFoe[0].z+uFoe[1].z>0.) rt=max(rt,max(uFoe[0].z*retract(wA.xz,uFoe[0].xy,hs.x,hs.y),uFoe[1].z*retract(wA.xz,uFoe[1].xy,hs.x,hs.y))); wP.y=wA.y+(wP.y-wA.y)*(1.-rt*(1.-.45/max(hs.x,.6))); wP.xz=wA.xz+(wP.xz-wA.xz)*mix(1.,clamp(1./max(hs.y,.1),.26,.8),rt);` : ''}
 ${o.ground || o.hole ? '' : `if(aMat.y>0.){ vec2 hd=wP.xz-uHero.xz; float hr=length(hd),pk=(1.-smoothstep(.5,1.5,hr))*smoothstep(.25,.7,wP.y-wA.y); wP.y=mix(wP.y,wA.y+.22,pk*.85); wP.xz+=hd/max(hr,.05)*pk*.35; }`}
 ${o.vertex ?? ''}
 vWPos=wP.xyz; vWNor=wN; vec4 mvPosition=viewMatrix*wP; gl_Position=projectionMatrix*mvPosition;`);
    let f = s.fragmentShader.replace('#include <common>', `#include <common>\n${o.ground ? '' : 'varying vec3 vCol; varying float vTone; varying vec4 vSurf; varying vec2 vDuv;'} varying vec3 vWPos,vWNor,vEng,vEngN;\n${WORLD_GLSL}${INK_GLSL}${o.head ?? ''}`)
      .replace('#include <color_fragment>', `
 vec3 wNor=normalize(vWNor)*(gl_FrontFacing?1.:-1.); vec3 glowAdd=vec3(0.); float glossK=0.,toneK=1.,inkK=0.,hatchK=${(o.hatch ?? 1).toFixed(2)}; vec3 alb=vec3(1.);
 ${o.ground ? o.fragColor ?? '' : `int sf=int(vSurf.z*255./40.+.5); vec4 dt=texture2D(uDetail,vDuv*(sf==2?.45:sf==1?.36:.8)); float dk=1.;
 if(sf==1) dk=(.62+.72*dt.r)*(1.-.45*dt.g); else if(sf==2) dk=.5+.95*dt.b; else if(sf==3) dk=.72+.5*dt.a; else if(sf==4) dk=.7+.5*dt.r*dt.b+.2; else if(sf==5) dk=.75+.4*dt.b;
 if(sf==3) wNor=normalize(mix(wNor,vec3(0.,1.,0.),.45)); dk=mix(dk,1.,vSurf.x); alb=vCol; toneK=vTone*mix(1.,dk,.75); inkDots=(sf==1||sf==3)?1.:0.; inkK=sf==1?dt.g*.75:sf==2?smoothstep(.4,.16,dt.b)*.55:0.; diffuseColor.rgb=vec3(1.); float gl=vSurf.x; if(gl>.01){ float fk=vSurf.w>.9?(.86+.14*sin(uTime*13.+vWPos.x*3.)*sin(uTime*7.7+vWPos.z*2.)):(.88+.12*sin(uTime*1.6+vWPos.x*.7+vWPos.z*.6)); glowAdd=(vCol+vCol.brg*.04+.06*gl)*gl*fk*1.9; }
 glossK=max(vSurf.w*(1.-gl),uFogP.w*.5*max(0.,wNor.y)*(sf==3?.3:1.)); if(sf==4) glossK=max(glossK,.45);
 ${o.fragColor ?? ''}`}`)
      .replace('#include <normal_fragment_maps>', 'normal=normalize((viewMatrix*vec4(wNor,0.)).xyz);')
      .replace('#include <lights_fragment_begin>', THREE.ShaderChunk.lights_fragment_begin.replace('int i = 0; i < NUM_POINT_LIGHTS', `int i = ${skip.value}; i < NUM_POINT_LIGHTS`))
      .replace('#include <opaque_fragment>', `vec3 wV=normalize(cameraPosition-vWPos); vec3 lit=(reflectedLight.directDiffuse+reflectedLight.indirectDiffuse)/max(diffuseColor.rgb,vec3(.02)); vec3 loc=worldLight(vWPos,wNor);
 ${o.ground ? '' : `if(uRimInk>0.){ float nv=abs(dot(normalize(vWNor),wV)); inkK=max(inkK,uRimInk*.9*smoothstep(.32,.2,nv)); glowAdd+=vec3(1.,.67,.26)*.4*smoothstep(.5,.4,nv)*smoothstep(.3,.36,nv)*step(.45,dot(wNor,uMoon)); }`}
 if(glossK>.01){ float sp=pow(max(0.,dot(wNor,normalize(wV+uMoon))),30.); lit+=uMoonCol*smoothstep(.45,.55,sp)*glossK*1.2; }
 ${o.ground ? 'if(uShadeK>0.) lit*=1.-uShadeK*texture2D(uShadeMap,vWPos.xz*uMapInv).r; lit+=uMoonCol*sickle*.75;' : ''}
 outgoingLight=inkPrint(alb,lit,loc,toneK,inkK,hatchK,glowAdd,vWPos,vEng,normalize(vEngN));
 #include <opaque_fragment>`);
    s.fragmentShader = f;
  };
  m.customProgramCacheKey = () => `w${skip.value}${o.hole ? 'h' : ''}${o.local ? 'l' : ''}${o.hatch ?? 1}${o.key ?? ''}`; return m;
}
