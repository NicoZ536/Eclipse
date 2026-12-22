import * as THREE from 'three';
import { SIGHT_GLSL, WIND_GLSL, type WorldUniforms } from './core/world';
import type { Shape } from './environment/occluders';
import { engraveUniforms } from './style/engraving';

const SLOTS = 8;
const VERT = (line: boolean) => /* glsl */`
attribute vec4 aMat; uniform float uTime,uOutlinePx; uniform vec4 uMood; uniform vec2 uResolution; varying vec3 vP,vT;
${line ? SIGHT_GLSL : ''}
void main(){ vec4 wP=modelMatrix*vec4(position,1.); vec3 wA=modelMatrix[3].xyz; if(aMat.y>0.){ ${WIND_GLSL} }
 vec4 v=viewMatrix*wP; vP=wP.xyz; vT=vec3(v.xy,-v.z); gl_Position=projectionMatrix*v;
 ${line ? 'vec2 n=(mat3(viewMatrix)*mat3(modelMatrix)*normal).xy; float w=sightAt(vT.xy/vT.z,vP).x; gl_Position.xy+=n/max(length(n),.05)*uOutlinePx*mix(1.7,.75,smoothstep(0.,.75,w))*2./uResolution*gl_Position.w;' : ''} }`;
/** Nur was vor der Figur steht, zählt zum Umriss; Dahinterliegendes würde die Kante verschlucken */
const MASK = `varying vec3 vP,vT; ${SIGHT_GLSL} void main(){ if(sightAt(vT.xy/vT.z,vP).x<-.25) discard; gl_FragColor=vec4(0.); }`;
/** Linie nur im Fenster; über der Figur selbst läuft sie aus und lässt Gesicht und Körper frei */
const LINE = /* glsl */`
uniform vec3 uInk; varying vec3 vP,vT; ${SIGHT_GLSL}
void main(){ vec2 w=sightAt(vT.xy/vT.z,vP); float n=.5*sin(vP.y*3.1+vP.x*2.3)+.5*sin(vP.y*7.7-vP.z*5.1); if(w.y<.15||w.x<.02||w.x>.8+.04*n) discard; gl_FragColor=vec4(uInk,1.); }`;

/**
 * Tuschekontur der Dinge, in denen ein Sichtfenster offen steht: Umriss als Stencil, dann das um Linienbreite geweitete Modell außerhalb davon.
 * Läuft im normalen Durchgang mit und zeichnet nur die wenigen Objekte vor der Figur; geschlossen kostet es nichts.
 */
export class SightContour {
  private masks: THREE.Mesh[] = []; private lines: THREE.Mesh[] = [];
  constructor(scene: THREE.Scene, u: WorldUniforms) {
    const none = new THREE.BufferGeometry(); for (const [n, c] of [['position', 3], ['normal', 3], ['aMat', 4]] as const) none.setAttribute(n, new THREE.BufferAttribute(new Float32Array(c * 3), c));
    const uniforms = { uTime: u.uTime, uMood: u.uMood, uWinA: u.uWinA, uWinB: u.uWinB, uInk: engraveUniforms.uInk, uOutlinePx: engraveUniforms.uOutlinePx, uResolution: engraveUniforms.uResolution }, base = { uniforms, side: THREE.DoubleSide, depthWrite: false, stencilWrite: true, stencilRef: 1, toneMapped: false };
    const mask = new THREE.ShaderMaterial({ ...base, vertexShader: VERT(false), fragmentShader: MASK, depthTest: false, colorWrite: false, stencilFunc: THREE.AlwaysStencilFunc, stencilZPass: THREE.ReplaceStencilOp });
    const line = new THREE.ShaderMaterial({ ...base, vertexShader: VERT(true), fragmentShader: LINE, stencilFunc: THREE.NotEqualStencilFunc });
    for (let i = 0; i < SLOTS; i++) for (const [list, mat, order] of [[this.masks, mask, 1], [this.lines, line, 1.5]] as const) { const m = new THREE.Mesh(none, mat); m.matrixAutoUpdate = false; m.matrixWorldAutoUpdate = false; m.frustumCulled = false; m.visible = false; m.renderOrder = order; list.push(m); scene.add(m); }
  }
  show(shapes: readonly Shape[]) {
    for (let i = 0; i < SLOTS; i++) { const s = shapes[i]; for (const m of [this.masks[i]!, this.lines[i]!]) { m.visible = !!s; if (s) { m.geometry = s.geo; m.matrixWorld.copy(s.matrix); } } }
  }
}
