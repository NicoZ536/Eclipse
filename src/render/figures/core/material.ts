/**
 * Figurenmaterial im Kupferstich-Stil: baut auf `engravedMaterial` auf und ergänzt Zustände über Uniforms je Figur.
 * Schraffur läuft in Flächenkoordinaten (Attribut hatchDir = Bogenlänge quer, längs, Linienwinkel) und folgt so Gliedmaßen, Platten und
 * Stofffall. Der Tuscherand liegt als umgestülpte Hülle in derselben Geometrie (hatchDir.z < 0): eine Figur = ein Zeichenaufruf.
 */
import * as THREE from 'three';
import { engraveUniforms, engravedMaterial } from '../../style/engraving';

export interface FigureUniforms {
  [k: string]: THREE.IUniform;
  /** Spielerfarbe */ uTint: THREE.IUniform<THREE.Color>;
  /** Farbe des Tuscherands: rgb + Anteil (0 = Tusche) */ uLine: THREE.IUniform<THREE.Vector4>; /** Breitenfaktor des Rands */ uLineW: THREE.IUniform<number>;
  /** rgb + Stärke */ uFlash: THREE.IUniform<THREE.Vector4>; uWash: THREE.IUniform<THREE.Vector4>;
  uGlow: THREE.IUniform<number>; uTime: THREE.IUniform<number>;
  /** 0 = heil, 1 = aufgelöst */ uDissolve: THREE.IUniform<number>; uDissolveCol: THREE.IUniform<THREE.Color>;
  /** Deckkraft (Rasterblende) */ uFade: THREE.IUniform<number>; uIce: THREE.IUniform<number>; uSpirit: THREE.IUniform<THREE.Color>;
}
export interface FigureMaterial { material: THREE.MeshLambertMaterial; u: FigureUniforms }
/** Vektor hatchDir.z der Hüllvertices */
export const HULL = -9;

const VERT_HEAD = /* glsl */ `attribute vec4 aMat; varying vec4 vMatl; varying vec3 vRest; varying float vHull; varying float vSmall; uniform float uLineW, uFigOutline; uniform vec2 uFigRes;\n#include <common>`;
const FRAG_HEAD = /* glsl */ `
varying vec4 vMatl; varying vec3 vRest; varying float vHull;
uniform vec3 uTint, uDissolveCol, uSpirit; uniform float uGlow, uTime, uDissolve, uFade, uIce; uniform vec4 uFlash, uWash, uLine;
float fh(vec3 p){ return fract(sin(dot(p, vec3(127.1,311.7,74.7))) * 43758.5453); }
float fn3(vec3 p){ vec3 i=floor(p), f=fract(p); f=f*f*(3.-2.*f);
  return mix(mix(mix(fh(i),fh(i+vec3(1,0,0)),f.x),mix(fh(i+vec3(0,1,0)),fh(i+vec3(1,1,0)),f.x),f.y),mix(mix(fh(i+vec3(0,0,1)),fh(i+vec3(1,0,1)),f.x),mix(fh(i+vec3(0,1,1)),fh(i+vec3(1,1,1)),f.x),f.y),f.z); }
#include <common>`;

function patch(s: { vertexShader: string; fragmentShader: string }, ghost: boolean) {
  s.vertexShader = s.vertexShader.replace('#include <common>', VERT_HEAD)
    .replace('vEngPos = position; vEngNrm = normal;', 'vMatl = aMat; vRest = position; vHull = step(hatchDir.z, -1.); vEngPos = vec3(hatchDir.xy, 0.37); vEngNrm = vec3(0., 0., 1.);')
    .replace('vEngDir = hatchDir;', 'vEngDir = vec3(cos(hatchDir.z), sin(hatchDir.z), 0.);')
    .replace('#include <project_vertex>', /* glsl */ `#include <project_vertex>
      vSmall = smoothstep(190., 45., projectionMatrix[1][1] * uFigRes.y * .5 / gl_Position.w); // Pixel je Meter: klein im Bild → weniger, breitere Linien
      if (vHull > .5) { vec2 oD = (projectionMatrix * vec4(normalize(transformedNormal), 0.)).xy; oD /= max(length(oD), 1e-4); gl_Position.xy += oD * uFigOutline * uLineW * 2. / uFigRes * gl_Position.w; gl_Position.z += .0004 * gl_Position.w; }`);
  // Auf Spielgröße tragen wenige breite Linien plus flacher Tonwert die Form; feine Schraffur würde dort flimmern
  s.fragmentShader = 'varying float vSmall;\n' + s.fragmentShader.replace('* uLinePx)', '* uLinePx * (1. + 1.2 * vSmall))')
    .replace('float ink = engHatch(tone) * uHatch * uEngHatch;', 'float ink = mix(engHatch(tone), smoothstep(.3, .95, 1. - tone) * .7, vSmall * .75) * uHatch * uEngHatch;')
    .replace('#include <common>', FRAG_HEAD)
    .replace('#include <color_fragment>', /* glsl */ `#include <color_fragment>
      float edgeBurn = 0.;
      if (uDissolve > 0.) { float dn = fn3(vRest * 9.) * .65 + fn3(vRest * 23.) * .35; dn = dn * .8 + .2 * (1. - clamp(vRest.y * .5, 0., 1.)); float d = uDissolve * 1.15; if (dn < d) discard; edgeBurn = smoothstep(d + .09, d, dn); }
      if (uFade < 1.) { float bay = fract(52.9829189 * fract(dot(floor(gl_FragCoord.xy), vec2(.06711056, .00583715)))); if (bay > uFade) discard; }
      if (vHull > .5) { // Tuscherand
        vec3 lc = mix(mix(uInk, vColor.rgb * uInk * 2., .3), uLine.rgb, uLine.a); ${ghost ? 'lc = mix(uSpirit * 1.25, uLine.rgb, uLine.a);' : ''} lc = mix(lc, uDissolveCol * 1.6, edgeBurn); lc = mix(lc, uFlash.rgb, uFlash.a * .6); gl_FragColor = vec4(lc, ${ghost ? '.85' : '1.'});
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
        #include <fog_fragment>
        return; }
      float lum = dot(diffuseColor.rgb, vec3(.3, .6, .1));
      diffuseColor.rgb = mix(diffuseColor.rgb, uTint * (lum * 1.9 + .12), vMatl.w);
      diffuseColor.rgb = mix(diffuseColor.rgb, uWash.rgb * (lum * 1.1 + .25), uWash.a);
      if (uIce > 0.) diffuseColor.rgb = mix(diffuseColor.rgb, vec3(.5, .74, .9) * (.6 + .7 * lum), uIce * .85);`)
    .replace('#include <emissivemap_fragment>', /* glsl */ `
      float pulse = .88 + .12 * sin(uTime * 2.6 + vRest.y * 5. + vRest.x * 3.);
      totalEmissiveRadiance += vColor.rgb * vMatl.z * vMatl.z * 1.8 * uGlow * pulse + uDissolveCol * edgeBurn * 2.;`)
    .replace('#include <aomap_fragment>', /* glsl */ `
      // Tonwerte für den Stich: gebackene Verschattung wird Schraffur, Metall bekommt harte Glanzbänder aus Papierweiß
      vec3 fN = normalize(vNormal), fV = normalize(vViewPosition), upV = normalize((viewMatrix * vec4(0., 1., 0., 0.)).xyz);
      float ry = dot(reflect(-fV, fN), upV), band = smoothstep(.12, .5, ry) * (1. - .75 * smoothstep(.72, .92, ry)) + .8 * smoothstep(.95, .985, ry);
      float form = vMatl.y * 1.4 * mix(1., .62 + 1.0 * band, vMatl.x * .75);
      vec3 alb0 = diffuseColor.rgb; diffuseColor.rgb = mix(diffuseColor.rgb, vec3(.86, .83, .76), vMatl.x * smoothstep(.40, .44, ry) * smoothstep(.80, .76, ry) * .55); reflectedLight.directDiffuse *= diffuseColor.rgb / max(alb0, vec3(.02)); reflectedLight.indirectDiffuse *= diffuseColor.rgb / max(alb0, vec3(.02));
      reflectedLight.indirectDiffuse += diffuseColor.rgb * (.26 + .12 * dot(fN, upV));
      reflectedLight.directDiffuse *= form; reflectedLight.indirectDiffuse *= form;`)
    .replace('#include <opaque_fragment>', /* glsl */ `
      ${ghost ? 'float gl_ = dot(outgoingLight, vec3(.3, .6, .1)), fres = pow(1. - abs(dot(fN, fV)), 2.); float drift = fn3(vRest * vec3(5., 2.5, 5.) - vec3(0., uTime * .7, 0.)); float ink_ = 1. - smoothstep(.12, .55, gl_); outgoingLight = uSpirit * (.5 + 1.1 * ink_) + vColor.rgb * vMatl.z; diffuseColor.a = clamp(.22 + ink_ * .5 + fres * .45 + drift * .18 + vMatl.z, 0., 1.) * smoothstep(-.05, .7, vRest.y + drift * .25);' : ''}
      outgoingLight = mix(outgoingLight, uFlash.rgb, uFlash.a);
      #include <opaque_fragment>`);
}

export function createFigureMaterial(ghost = false): FigureMaterial {
  const u: FigureUniforms = {
    uTint: { value: new THREE.Color('#5a3fa0') }, uLine: { value: new THREE.Vector4(0, 0, 0, 0) }, uLineW: { value: 1 }, uFlash: { value: new THREE.Vector4(1, 1, 1, 0) }, uWash: { value: new THREE.Vector4(0, 0, 0, 0) },
    uGlow: { value: 1 }, uTime: { value: 0 }, uDissolve: { value: 0 }, uDissolveCol: { value: new THREE.Color('#b06bff') }, uFade: { value: 1 }, uIce: { value: 0 }, uSpirit: { value: new THREE.Color('#5fd8c8') },
  };
  const material = engravedMaterial(ghost ? { transparent: true, depthWrite: true } : {}, { space: 'object', dirAttribute: true }), base = material.onBeforeCompile;
  material.onBeforeCompile = (s, r) => { base.call(material, s, r); Object.assign(s.uniforms, u, { uFigOutline: engraveUniforms.uOutlinePx, uFigRes: engraveUniforms.uResolution }); patch(s, ghost); };
  material.customProgramCacheKey = () => (ghost ? 'fig-ghost' : 'fig');
  return { material, u };
}
