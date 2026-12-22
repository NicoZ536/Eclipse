import * as THREE from 'three';
import { ENGRAVE_GLSL, engraveUniforms } from '../style/engraving';
import { MOVE_GLSL } from './move';

/** Höchstzahl gleichzeitiger Sichtfenster */
export const SIGHT_MAX = 6;

/** Von allen Umgebungsmaterialien geteilte Uniforms. */
/** Bewegung der Welt: 1, bei „Weniger Bewegung“ CALM; ein Wert für Spielwelt und Menüszenen */
export const motion = { value: 1 };
export function createWorldUniforms() {
  return {
    uTime: { value: 0 }, uMotion: motion, uHero: { value: new THREE.Vector3() }, uHero2: { value: new THREE.Vector3(1e4, 0, 1e4) }, uFocus: { value: new THREE.Vector3() },
    /** Sichtfenster, siehe sight.ts. A: Bildlage (Tangenten) und Kehrwerte der Halbachsen; B: Richtung zur Kamera am Boden, Ebene der Figur darauf, Öffnung 0..1 */
    uWinA: { value: Array.from({ length: SIGHT_MAX }, () => new THREE.Vector4()) }, uWinB: { value: Array.from({ length: SIGHT_MAX }, () => new THREE.Vector4()) },
    uLightMap: { value: null as THREE.Texture | null }, uMapInv: { value: new THREE.Vector2(1, 1) }, uDetail: { value: null as THREE.Texture | null }, /** Randabstand: (r-0.5)*16 m, positiv = Füllung */ uEdgeMap: { value: null as THREE.Texture | null },
    uFogCol: { value: new THREE.Color() }, uFogDeep: { value: new THREE.Color() }, /** nah, fern, Bodennebel, Nässe */ uFogP: { value: new THREE.Vector4(24, 46, 0.3, 0) },
    /** eclipse, danger, arena, Wind */ uMood: { value: new THREE.Vector4(0, 0, 0, 1) }, uArena: { value: new THREE.Vector4(-1e4, -1e4, 1, 0) }, uAccent: { value: new THREE.Color() },
    uHeroGlow: { value: new THREE.Color(0.25, 0.32, 0.5) }, uRim: { value: new THREE.Color(0.2, 0.3, 0.5) }, uMoon: { value: new THREE.Vector3(0.4, 0.8, -0.3) }, uMoonCol: { value: new THREE.Color(1, 1, 1) }, /** 1 = Randlinien aus dem Blickwinkel, wenn kein Kantenpass läuft (Niedrig) */ uRimInk: { value: 0 }, /** gebackene Sonnenschatten, nur ohne Schattenkarte */ uShadeMap: { value: null as THREE.Texture | null }, uShadeK: { value: 0 },
  };
}
/** Anteil der Weltbewegung, der bei „Bewegung verringern“ bleibt: Feuer lebt noch, nichts schwingt mehr aus */
export const CALM = 0.3;
export type WorldUniforms = ReturnType<typeof createWorldUniforms>;

/** Gemeinsame GLSL-Funktionen: Lichtkarte, Heldenlicht, Nebel. */
export const WORLD_GLSL = /* glsl */`
uniform float uTime,uMotion; uniform vec3 uHero,uHero2,uFocus; uniform sampler2D uLightMap,uDetail,uShadeMap; uniform vec2 uMapInv; uniform float uShadeK; uniform vec3 uFogCol,uFogDeep,uAccent,uHeroGlow,uRim,uMoon,uMoonCol; uniform vec4 uFogP,uMood,uArena;
/* Licht hat eine Form: Lichtkarte in Stufen mit klarem, leicht unruhigem Rand statt weichem Schein */
vec3 worldLight(vec3 p,vec3 n){
 vec4 l=texture2D(uLightMap,(p.xz+n.xz*.6)*uMapInv); vec3 c=vec3(0.);
 if(l.r+l.g+l.b>1e-5){ c=l.rgb*(1.-l.a*uMotion*(.16+.1*sin(uTime*11.+p.x*.21)+.08*sin(uTime*17.3+p.z*.17)))*exp(-max(0.,p.y-2.4)*.3); }
 float m=max(c.r,max(c.g,c.b));
 if(m>.02){ float q=m*(.86+.28*texture2D(uDetail,p.xz*.11).a),e=.05+fwidth(q); float s=.1*smoothstep(.09-e*.3,.09+e*.3,q)+.2*smoothstep(.26-e*.6,.26+e*.6,q)+.4*smoothstep(.7-e,.7+e,q)+.8*smoothstep(1.8-e*2.,1.8+e*2.,q); c*=s*(.75+.25*n.y)/m; }
 vec2 d=uHero.xz-p.xz; c+=uHeroGlow*exp(-dot(d,d)*.03)*.6;
 return c; }
float worldHaze(vec3 p){ return smoothstep(uFogP.x,uFogP.y,distance(p.xz,uFocus.xz)); }
/* h = worldHaze an dieser Stelle */
vec3 worldFog(vec3 c,vec3 p,float h){ c=mix(c,uFogCol,h*.85); if(p.y<-.15) c=mix(c,uFogDeep,1.-exp((p.y+.15)*.28)); return c; }
vec3 worldFog(vec3 c,vec3 p){ return worldFog(c,p,worldHaze(p)); }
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
 float g=clamp(dot(glow,vec3(.5)),0.,1.),fog=worldHaze(wp);
 float th=clamp(t+hi*.2-(1.-mid)*.04,0.,1.); float dots=inkDots*smoothstep(.2,.8,mid); /* Schatten immer als Strichlage, punktiert wird nur im Halbton */ float h=engPrint(ep,en,dots>.5?th:th+.1*inkDots,dots);
 float ink=max(h*hatchK*mix(.92,.8,mid),inkK*mix(1.,.75,hi))*uHatch*(1.-g*.9)*(1.-fog*.6);
 float lf=smoothstep(.05,.5,dot(loc,vec3(.33))/max(l,.01)),warm=.28+.5*lf; vec3 shade=mix(vec3(.37,.36,.50),vec3(.47,.42,.42),lf); /* farbiges Licht im Schatten: Lasur neutraler, sonst entsteht Magenta */
 vec3 wash=alb*mix(vec3(1.),tint,warm)*mix(mix(shade,vec3(.70,.68,.78),mid),uPaper*1.08,hi)*(1.+.3*smoothstep(1.4,3.5,l));
 return worldFog(mix(wash,mix(uInk,alb*uInk*2.,.25),ink)+glow,wp,fog); }
`;
/**
 * Lage eines Punkts in den Sichtfenstern: x = Tiefe im Fenster (1 Mitte, 0 Rand, negativ außen), y = Öffnung; sightB merkt sich das maßgebliche Fenster.
 * Vor der Figur zählt die Bildlage t (Tangenten); die Trennebene kippt über Kopfhöhe nach hinten, damit Kronen rundum aufgehen.
 * sightInk: Stichlinien der Koordinate c, die mit der Ausdünnung m stetig aus der vollen Fläche hervorgehen; Lücken unter etwa einem Pixel bleiben zu, sonst zerfielen sie in Punkte.
 */
export const SIGHT_GLSL = /* glsl */`
uniform vec4 uWinA[${SIGHT_MAX}],uWinB[${SIGHT_MAX}]; vec4 sightB=vec4(0.);
vec2 sightAt(vec2 t,vec3 p){ vec2 r=vec2(-9.,0.); float best=-1.;
 for(int i=0;i<${SIGHT_MAX};i++){ vec4 b=uWinB[i]; if(b.w<=0.) break; vec4 a=uWinA[i]; float s=dot(p.xz,b.xy)-b.z+.5*max(0.,p.y-1.),e=min(1.-length((t-a.xy)*a.zw),s*4.),k=smoothstep(-.04,.44,e)*b.w; if(k>best||(k==best&&e>r.x)){ best=k; r=vec2(e,b.w); sightB=b; } }
 return r; }
`;
export const SIGHT_INK = 'float sightInk(float c,float m){ return max(engLines(c,1.-m),1.-smoothstep(.06,.2,m)); }';
/**
 * Muster des Sichtfensters: hohe Dinge vor einer Figur verlieren zur Fenstermitte hin ihre Fläche; übrig bleiben schmaler werdende Stichlinien
 * in Schraffurrichtung, die am Objekt haften. Jeder Strich endet an eigener Stelle, der Rand folgt groben Schwüngen statt einem Kreis.
 * Der Fuß bleibt, die Kontur zeichnet sightContour.ts. Liefert die Deckung; m = Ausdünnung 0..1. `fine` = unregelmäßige Strichenden;
 * auf Niedrig stattdessen kürzerer Übergang ohne Haarlinien, die ohne Glättung zu Punkten zerfielen.
 */
export const sightPattern = (fine: boolean) => /* glsl */`
${SIGHT_INK}
float sightKeep(vec2 t,vec3 p,vec3 ep,vec3 en,out float m){ vec2 w=sightAt(t,p);
 ep+=.035*sin(ep.yzx*5.3+1.7)+.012*sin(ep.zxy*17.); vec3 a=abs(en.y)>.72?vec3(.8244,.1206,.5529):vec3(.2125,.9659,.1545); float c=dot(ep,a);
 float n=.13*sin(p.x*2.1+1.6*sin(p.z*1.3+p.y*.7))+.1*sin(p.y*2.9-p.z*2.3+1.3*sin(p.x*1.7));
 ${fine ? 'float al=dot(ep,cross(a,en)); n+=.05*sin(c*9.3+1.3*sin(al*.9))+.05*sin(c*23.7+2.1*sin(al*1.7+2.));' : ''}
 m=w.y*smoothstep(-.04,${fine ? '.44' : '.3'},w.x+n*smoothstep(.75,.3,w.x))*smoothstep(.4,.75,p.y+n*.5); float k=sightInk(c*.5,${fine ? 'm' : 'm>.7?1.:m'});
 return k*(gl_FrontFacing?1.:1.-smoothstep(.05,.25,m)); }
`;
/** Wind auf Weltlage wP mit Anker wA; k = Nachgiebigkeit (aMat.y). Böen ziehen als Wellen über die Karte: dazwischen fast still, in der Böe deutlich, mit leichter Neigung in Zugrichtung. */
export const WIND_GLSL = 'float ph=wA.x*.35+wA.z*.27; float g=.5+.5*sin(uTime*.7-wA.x*.17-wA.z*.11+1.3*sin(uTime*.23+wA.z*.04)); g*=g; wP.xz+=(vec2(sin(uTime*1.5+ph+wP.y*.4),cos(uTime*1.2+ph*1.3))*(.45+1.25*g)+vec2(.5,.3)*g)*aMat.y*uMood.w+vec2(sin(uTime*5.1+wP.x*2.+wP.z),cos(uTime*4.3+wP.z*2.3-wP.x))*aMat.y*(.1+.16*g)*uMotion;';
/**
 * Bausteine von Three.js mit weniger Rechnung bei gleichem Ergebnis, für alle beleuchteten Stoffe: Die Schattenabtastung dreht ihre fünf festen
 * Punkte mit einem Winkelpaar je Bildpunkt statt mit fünfen und entfällt auf Flächen, die der Sonne abgewandt sind. Punktlichter ohne Leuchtkraft
 * oder außer Reichweite entfallen (der Vorrat in lights.ts ist selten ausgelastet, und Effektlichter reichen nur wenige Meter), und das übliche quadratische Abklingen braucht weder Potenz noch Wurzel.
 */
const GOLDEN = 2.399963229728653, TAP = Array.from({ length: 5 }, (_, i) => { const r = Math.sqrt((i + 0.5) / 5), a = i * GOLDEN; return `vec2( ${(Math.cos(a) * r).toFixed(9)}, ${(Math.sin(a) * r).toFixed(9)} )`; });
function swap(chunk: 'shadowmap_pars_fragment' | 'lights_fragment_begin', from: RegExp, to: string | ((m: string, i: string) => string)) {
  const old = THREE.ShaderChunk[chunk], s = old.replace(from, to as string); if (s === old) throw new Error(`Baustein ${chunk} hat sich geändert`); THREE.ShaderChunk[chunk] = s;
}
swap('shadowmap_pars_fragment', /float phi = interleavedGradientNoise\( gl_FragCoord\.xy \) \* PI2;/g, '$& mat2 turn = mat2( cos( phi ), sin( phi ), - sin( phi ), cos( phi ) );');
swap('shadowmap_pars_fragment', /vogelDiskSample\( (\d), 5, phi \)/g, (_, i) => `turn * ${TAP[+i]}`);
swap('lights_fragment_begin', /getPointLightInfo\( pointLight, geometryPosition, directLight \);/, `{ vec3 toLight = pointLight.position - geometryPosition; float dist2 = dot( toLight, toLight ), far = pointLight.distance > 0.0 ? dist2 / ( pointLight.distance * pointLight.distance ) : 0.0;
		if ( far < 1.0 && pointLight.color.r + pointLight.color.g + pointLight.color.b > 0.0 ) {

		directLight.direction = toLight * inversesqrt( dist2 ); directLight.visible = true;
		directLight.color = pointLight.color * ( pow2( 1.0 - far * far ) / max( pointLight.decay == 2.0 ? dist2 : pow( dist2, 0.5 * pointLight.decay ), 0.01 ) );`);
swap('lights_fragment_begin', /\( directLight\.visible && receiveShadow \) \? getShadow\( directionalShadowMap/, '( directLight.visible && receiveShadow && dot( geometryNormal, directLight.direction ) > 0.0 ) ? getShadow( directionalShadowMap');
swap('lights_fragment_begin', /(for \( int i = 0; i < NUM_POINT_LIGHTS;[^]*?RE_Direct\([^;]*;)/, '$1\n\n\t\t} }');

export interface WorldMatOpts { /** Sichtfenster: Fläche dünnt vor verdeckten Figuren aus. Enthält `discard`, darum nur für Dinge, in denen gerade eines offen steht: Es nimmt Apple-Chips das frühe Verwerfen verdeckter Flächen */ hole?: boolean; /** hohes Ding ohne offenes Fenster: weicht Figuren nicht aus */ firm?: boolean; /** Sichtfenster fein: Linien über Mehrfachabtastung geglättet, unregelmäßige Enden */ smooth?: boolean; side?: THREE.Side; /** eigenes Attributlayout (Gelände) */ ground?: boolean; /** Schraffur am Objekt statt an der Welt (bewegte Teile) */ local?: boolean; /** Schraffurstärke 0..1 */ hatch?: number; transparent?: boolean; fragColor?: string; head?: string; vertex?: string; vhead?: string; key?: string }

/**
 * Lambert-Material mit Weltanpassung: gebackene Farben (aCol = Wurzel der Linearfarbe), Detailmuster, Lichtkarte statt vieler Lampen,
 * Wind, eigener Nebel und Sichtfenster in hohen Dingen. Die ersten `skip` Punktlichter gehören den Figuren und werden hier übersprungen.
 */
export function worldMaterial(u: WorldUniforms, skip: { value: number }, o: WorldMatOpts = {}): THREE.MeshLambertMaterial {
  const m = new THREE.MeshLambertMaterial({ side: o.side ?? THREE.FrontSide, fog: false, transparent: !!o.transparent, alphaToCoverage: !!o.hole && !!o.smooth });
  m.onBeforeCompile = (s) => {
    Object.assign(s.uniforms, u, engraveUniforms);
    // Lage und Normale der Schraffur hängen am ruhenden Ding. Am Gelände sind es Weltlage und -normale; das Druckraster braucht von der Normale nur y, darum trägt vEng.w dort bloß,
    // was die Bewegung (moveVert) an y verschoben hat. Bewegliche Teile und Sichtfenster lesen die ganze Normale.
    const whole = !!o.local || !!o.hole, eng = o.ground ? '' : whole ? 'varying vec3 vEng,vEngN;' : 'varying vec4 vEng;', engPos = o.ground ? 'vWPos' : whole ? 'vEng' : 'vEng.xyz', engNor = o.ground ? 'wGeo' : whole ? 'normalize(vEngN)' : 'vec3(wGeo.x,wGeo.y+vEng.w,wGeo.z)';
    s.vertexShader = s.vertexShader.replace('#include <common>', `#include <common>\n${o.ground ? '' : 'attribute vec4 aCol,aMat; attribute vec2 aUv; varying vec3 vCol; varying float vTone; varying vec4 vSurf; varying vec2 vDuv;'} varying vec3 vWPos,vWNor; ${eng} uniform float uTime; uniform vec4 uMood; ${o.ground ? '' : MOVE_GLSL} ${o.ground || o.hole || o.firm ? '' : 'uniform vec3 uHero,uHero2,uFocus;'}\n${o.vhead ?? ''}`)
      .replace('#include <project_vertex>', `vec4 wP=vec4(transformed,1.); vec3 wN=objectNormal; vec3 wA=vec3(0.);
#ifdef USE_BATCHING
 wP=batchingMatrix*wP; wN=mat3(batchingMatrix)*wN; wA=batchingMatrix[3].xyz;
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
  mM=mM*mat3(batchingMatrix);
#elif defined(USE_INSTANCING)
  mM=mM*mat3(instanceMatrix);
#else
  mA=modelMatrix[3].xyz;
#endif
  if(aMove.x>.0412){ vec2 sh=moveShine(mA); if(aMat.x>.5) vCol*=1.+sh.x*(2.2*sh.y-.6); else vSurf.x+=sh.x*sh.y*.6; } else moveVert(wP.xyz,wN,mA,mM,aUv*32.); }`}
 ${o.ground || o.hole || o.firm ? '' : `if(aMat.y>0.){ vec2 hd=wP.xz-uHero.xz; float hr=length(hd),pk=(1.-smoothstep(.5,1.5,hr))*smoothstep(.25,.7,wP.y-wA.y); wP.y=mix(wP.y,wA.y+.22,pk*.85); wP.xz+=hd/max(hr,.05)*pk*.35; }`}
 ${o.vertex ?? ''}
 vWPos=wP.xyz; vWNor=wN; ${o.ground || whole ? '' : 'vEng.w-=wN.y;'} vec4 mvPosition=viewMatrix*wP; gl_Position=projectionMatrix*mvPosition;`)
      .replace('#include <normal_pars_vertex>', '').replace('#include <normal_vertex>', ''); // die Normale im Kameraraum entsteht unten aus wNor
    let f = s.fragmentShader.replace('#include <common>', `#include <common>\n${o.ground ? '' : 'varying vec3 vCol; varying float vTone; varying vec4 vSurf; varying vec2 vDuv;'} varying vec3 vWPos,vWNor; ${eng}\n${WORLD_GLSL}${INK_GLSL}${o.hole ? SIGHT_GLSL + sightPattern(!!o.smooth) : ''}${o.head ?? ''}`)
      .replace('#include <color_fragment>', `
 vec3 wGeo=normalize(vWNor),wNor=wGeo*(gl_FrontFacing?1.:-1.); vec3 glowAdd=vec3(0.); float glossK=0.,toneK=1.,inkK=0.,hatchK=${(o.hatch ?? 1).toFixed(2)}; vec3 alb=vec3(1.);
 ${o.ground ? o.fragColor ?? '' : `int sf=int(vSurf.z*255./40.+.5); vec4 dt=texture2D(uDetail,vDuv*(sf==2?.45:sf==1?.36:.8)); float dk=1.;
 if(sf==1) dk=(.62+.72*dt.r)*(1.-.45*dt.g); else if(sf==2) dk=.5+.95*dt.b; else if(sf==3) dk=.72+.5*dt.a; else if(sf==4) dk=.7+.5*dt.r*dt.b+.2; else if(sf==5) dk=.75+.4*dt.b;
 if(sf==3) wNor=normalize(mix(wNor,vec3(0.,1.,0.),.45)); dk=mix(dk,1.,vSurf.x); alb=vCol; toneK=vTone*mix(1.,dk,.75); inkDots=(sf==1||sf==3)?1.:0.; inkK=sf==1?dt.g*.75:sf==2?smoothstep(.4,.16,dt.b)*.55:0.; diffuseColor.rgb=vec3(1.); float gl=vSurf.x; if(gl>.01){ float fk=vSurf.w>.9?(.86+.14*sin(uTime*13.+vWPos.x*3.)*sin(uTime*7.7+vWPos.z*2.)*uMotion):(.88+.12*sin(uTime*1.6+vWPos.x*.7+vWPos.z*.6)); glowAdd=(vCol+vCol.brg*.04+.06*gl)*gl*fk*1.9; }
 if(sf==6){ hatchK=0.; if(gl>.5) glowAdd*=2.2; } /* Funken überstrahlen, sonst gehen sie auf hellem Pflaster unter */ glossK=max(vSurf.w*(1.-gl),uFogP.w*.5*max(0.,wNor.y)*(sf==3?.3:1.)); if(sf==4) glossK=max(glossK,.45);
 ${o.fragColor ?? ''}`}`)
      .replace('#include <normal_pars_fragment>', '').replace('#include <normal_fragment_begin>', '')
      .replace('#include <normal_fragment_maps>', 'vec3 normal=normalize((viewMatrix*vec4(wNor,0.)).xyz);')
      .replace('#include <lights_fragment_begin>', THREE.ShaderChunk.lights_fragment_begin.replace('int i = 0; i < NUM_POINT_LIGHTS', `int i = ${skip.value}; i < NUM_POINT_LIGHTS`))
      .replace('#include <opaque_fragment>', `vec3 wV=normalize(cameraPosition-vWPos); vec3 lit=(reflectedLight.directDiffuse+reflectedLight.indirectDiffuse)/max(diffuseColor.rgb,vec3(.02)); vec3 loc=worldLight(vWPos,wNor);
 ${o.ground ? '' : `if(uRimInk>0.){ float nv=abs(dot(wGeo,wV)); inkK=max(inkK,uRimInk*.9*smoothstep(.32,.2,nv)); glowAdd+=vec3(1.,.67,.26)*.4*smoothstep(.5,.4,nv)*smoothstep(.3,.36,nv)*step(.45,dot(wNor,uMoon)); }`}
 if(glossK>.01){ float sp=pow(max(0.,dot(wNor,normalize(wV+uMoon))),30.); lit+=uMoonCol*smoothstep(.45,.55,sp)*glossK*1.2; }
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
  m.customProgramCacheKey = () => `w${skip.value}${o.hole ? (o.smooth ? 'hs' : 'h') : o.firm ? 'f' : ''}${o.local ? 'l' : ''}${o.hatch ?? 1}${o.key ?? ''}`; return m;
}
