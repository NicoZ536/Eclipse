/** Gemeinsames Figurenmaterial: ein Programm für alle, Zustände über Uniforms je Figur. */
import * as THREE from 'three';

export interface FigureUniforms {
  [k: string]: THREE.IUniform;
  uTint: THREE.IUniform<THREE.Color>; uRim: THREE.IUniform<THREE.Color>; uRimPow: THREE.IUniform<number>;
  /** rgb + Stärke */ uFlash: THREE.IUniform<THREE.Vector4>; uWash: THREE.IUniform<THREE.Vector4>;
  uGlow: THREE.IUniform<number>; uTime: THREE.IUniform<number>;
  /** 0 = heil, 1 = aufgelöst */ uDissolve: THREE.IUniform<number>; uDissolveCol: THREE.IUniform<THREE.Color>;
  /** Deckkraft (Rasterblende) */ uFade: THREE.IUniform<number>; uIce: THREE.IUniform<number>;
}
export interface FigureMaterial { material: THREE.MeshStandardMaterial; u: FigureUniforms }

const VERT_HEAD = /* glsl */ `attribute vec4 aMat; varying vec4 vMatl; varying vec3 vRest;\n#include <common>`;
const FRAG_HEAD = /* glsl */ `
varying vec4 vMatl; varying vec3 vRest;
uniform vec3 uTint, uRim, uDissolveCol; uniform float uRimPow, uGlow, uTime, uDissolve, uFade, uIce; uniform vec4 uFlash, uWash;
float fh(vec3 p){ return fract(sin(dot(p, vec3(127.1,311.7,74.7))) * 43758.5453); }
float fn3(vec3 p){ vec3 i=floor(p), f=fract(p); f=f*f*(3.-2.*f);
  return mix(mix(mix(fh(i),fh(i+vec3(1,0,0)),f.x),mix(fh(i+vec3(0,1,0)),fh(i+vec3(1,1,0)),f.x),f.y),mix(mix(fh(i+vec3(0,0,1)),fh(i+vec3(1,0,1)),f.x),mix(fh(i+vec3(0,1,1)),fh(i+vec3(1,1,1)),f.x),f.y),f.z); }
#include <common>`;

function patch(shader: { vertexShader: string; fragmentShader: string }, ghost: boolean) {
  shader.vertexShader = shader.vertexShader.replace('#include <common>', VERT_HEAD).replace('#include <begin_vertex>', '#include <begin_vertex>\nvMatl = aMat; vRest = position;');
  shader.fragmentShader = shader.fragmentShader.replace('#include <common>', FRAG_HEAD)
    .replace('#include <color_fragment>', /* glsl */ `#include <color_fragment>
      float edgeBurn = 0.;
      if (uDissolve > 0.) { float dn = fn3(vRest * 9.) * .65 + fn3(vRest * 23.) * .35; dn = dn * .8 + .2 * (1. - clamp(vRest.y * .5, 0., 1.)); float d = uDissolve * 1.15; if (dn < d) discard; edgeBurn = smoothstep(d + .11, d, dn); }
      ${ghost ? '' : 'if (uFade < 1.) { float bay = fract(52.9829189 * fract(dot(floor(gl_FragCoord.xy), vec2(.06711056, .00583715)))); if (bay > uFade) discard; }'}
      // feine Körnung: gehämmertes Metall, Gewebe, Leder
      float grain = fn3(vRest * mix(vec3(70., 45., 70.), vec3(120., 26., 120.), vMatl.x)) - .5; diffuseColor.rgb *= 1. + grain * mix(.3, .34, vMatl.x) * (1. - vMatl.z);
      float lum = dot(diffuseColor.rgb, vec3(.3, .6, .1));
      diffuseColor.rgb = mix(diffuseColor.rgb, uTint * (lum * 3.2 + .02), vMatl.w);
      diffuseColor.rgb = mix(diffuseColor.rgb, uWash.rgb * (lum * 1.6 + .12), uWash.a);
      if (uIce > 0.) { float cr = smoothstep(.44, .5, fn3(vRest * 7.)) * smoothstep(.58, .5, fn3(vRest * 7.)); diffuseColor.rgb = mix(diffuseColor.rgb, vec3(.34, .62, .86) * (.55 + .9 * lum) + cr * .5, uIce * .85); }`)
    .replace('#include <roughnessmap_fragment>', 'float roughnessFactor = clamp(mix(vMatl.y + grain * .3 * vMatl.x, .18, uIce), .08, 1.);').replace('#include <metalnessmap_fragment>', 'float metalnessFactor = vMatl.x * .55;')
    .replace('#include <opaque_fragment>', /* glsl */ `
      vec3 vN = normalize(normal), vV = normalize(vViewPosition);
      vec3 upV = normalize((viewMatrix * vec4(0., 1., 0., 0.)).xyz);
      float fres = pow(1. - clamp(dot(vN, vV), 0., 1.), 3.);
      // Scheinspiegelung: Himmelsverlauf auf Metall, damit Rüstung ohne Umgebungskarte lebt
      vec3 rr = reflect(-vV, vN); float ry = dot(rr, upV); float band = smoothstep(-.1, .55, ry) * (.45 + .55 * smoothstep(.95, .5, ry));
      outgoingLight += diffuseColor.rgb * vMatl.x * (1. - vMatl.y * .7) * (band * .85 + pow(max(0., ry), 14.) * 1.5) * vec3(.86, .93, 1.1);
      // Grundhelligkeit und Kantenlicht: Figuren heben sich immer vom Boden ab
      outgoingLight += diffuseColor.rgb * (.10 + .10 * (dot(vN, upV) * .5 + .5));
      outgoingLight += uRim * uRimPow * fres * (.35 + .65 * smoothstep(-.4, .8, dot(vN, upV)));
      float pulse = .86 + .14 * sin(uTime * 2.6 + vRest.y * 5. + vRest.x * 3.);
      outgoingLight += vColor.rgb * vMatl.z * vMatl.z * 1.15 * uGlow * pulse;
      outgoingLight += uDissolveCol * edgeBurn * 3.;
      outgoingLight = mix(outgoingLight, uFlash.rgb, uFlash.a);
      ${ghost ? 'float gn = fn3(vRest * vec3(5., 2.5, 5.) - vec3(0., uTime * .7, 0.)); diffuseColor.a = clamp(.18 + fres * 1.1 + gn * .3 + vMatl.z, 0., 1.) * smoothstep(-.05, .75, vRest.y + gn * .25) * uFade; outgoingLight += uRim * (.12 + fres * .9);' : ''}
      #include <opaque_fragment>`);
}

/** Geteilte, unveränderliche Voreinstellung der Uniforms. */
export function createFigureMaterial(ghost = false): FigureMaterial {
  const u: FigureUniforms = {
    uTint: { value: new THREE.Color('#5a3fa0') }, uRim: { value: new THREE.Color('#8fb4ff') }, uRimPow: { value: 0.55 }, uFlash: { value: new THREE.Vector4(1, 1, 1, 0) }, uWash: { value: new THREE.Vector4(0, 0, 0, 0) },
    uGlow: { value: 1 }, uTime: { value: 0 }, uDissolve: { value: 0 }, uDissolveCol: { value: new THREE.Color('#b06bff') }, uFade: { value: 1 }, uIce: { value: 0 },
  };
  const material = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 1, metalness: 1 });
  if (ghost) { material.transparent = true; material.depthWrite = true; }
  material.onBeforeCompile = (s) => { Object.assign(s.uniforms, u); patch(s, ghost); };
  material.customProgramCacheKey = () => (ghost ? 'fig-ghost' : 'fig');
  return { material, u };
}
