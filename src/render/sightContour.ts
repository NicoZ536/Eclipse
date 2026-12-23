import * as THREE from 'three';
import { MOVE_GLSL } from './core/move';
import { SIGHT_GLSL, WIND_GLSL, type WorldUniforms } from './core/world';
import type { Shape } from './environment/occluders';
import { primerGeometry } from './geo/primer';
import { engraveUniforms } from './style/engraving';

const SLOTS = 8, /** Dreiecke, bis zu denen der Umriss viermal versetzt gezeichnet wird */ SLIM = 1600;
/**
 * Die Linie sitzt im Bild auf dem Umriss des Objekts, in der Tiefe aber hinter der Figur (den Sehstrahl entlang bis hinter sie oder bis zum Boden).
 * So deckt die Figur sie von selbst ab: Gesicht, Körper und Waffe bleiben frei, daneben läuft der Umriss durch.
 */
const VERT = (line: boolean, turn = false) => /* glsl */`
attribute vec4 aMat; attribute vec2 aUv; uniform float uTime,uOutlinePx; uniform vec4 uMood; uniform vec2 uResolution; varying vec3 vP,vT;
${MOVE_GLSL}
${line ? SIGHT_GLSL : ''}
void main(){ vec4 wP=modelMatrix*vec4(position,1.); vec3 wA=modelMatrix[3].xyz; if(aMat.y>0.){ ${WIND_GLSL} } if(aMove.x>0.&&aMove.x<.0412){ vec3 mN=vec3(0.,1.,0.); moveVert(wP.xyz,mN,wA,mat3(modelMatrix),aUv*32.); }
 vec4 v=viewMatrix*wP; vP=wP.xyz; vT=vec3(v.xy,-v.z); gl_Position=projectionMatrix*v; if(aMove.x>.0294&&aMove.x<.0412){ gl_Position=vec4(0.,0.,2.,1.); return; } /* Rauch und Funken ohne Umriss */
 ${line ? `vec2 n=(mat3(viewMatrix)*mat3(modelMatrix)*normal).xy,w=sightAt(vT.xy/vT.z,vP); if(w.y>0.){
  vec3 d=normalize(vP-cameraPosition); float r=1.,s=dot(vP.xz,sightB.xy)-sightB.z,t=min((s+r)/max(-dot(d.xz,sightB.xy),.05),(vP.y-.12)/max(-d.y,.05)); vec4 q=projectionMatrix*viewMatrix*vec4(vP+d*max(t,0.),1.); gl_Position.z=q.z/q.w*gl_Position.w;
  gl_Position.xy+=${turn ? 'vec2(gl_InstanceID<2?-.75:.75,(gl_InstanceID&1)==0?-.75:.75)' : 'n/max(length(n),.05)'}*max(1.,uOutlinePx*mix(1.6,.85,smoothstep(0.,.6,w.x))*(aMat.y>0.?.8:1.))*smoothstep(0.,.35,w.y)*2./uResolution*gl_Position.w; }` : ''} }`;
/** Nur was vor der Figur steht, zählt zum Umriss; Dahinterliegendes würde die Kante verschlucken */
const MASK = `varying vec3 vP,vT; ${SIGHT_GLSL} void main(){ if(sightAt(vT.xy/vT.z,vP).x<-.25) discard; gl_FragColor=vec4(0.); }`;
const LINE = `uniform vec3 uInk; varying vec3 vP,vT; ${SIGHT_GLSL} void main(){ vec2 w=sightAt(vT.xy/vT.z,vP); if(w.y<.02||w.x<-.05) discard; gl_FragColor=vec4(uInk,1.); }`;

/**
 * Tuschekontur der Dinge, in denen ein Sichtfenster offen steht: Umriss als Stencil, dann das um Linienbreite geweitete Modell außerhalb davon.
 * Läuft im normalen Durchgang mit und zeichnet nur die wenigen Objekte vor der Figur; geschlossen kostet es nichts.
 */
export class SightContour {
  private masks: THREE.Mesh[] = []; private lines: THREE.InstancedMesh[] = []; private home = new THREE.Matrix4(); /** leeres Netz mit allen Feldern */ private none = primerGeometry(['position', 'normal', 'aMat', 'aUv', 'aMove']); /** Weitung entlang der Flächen (große Modelle) bzw. viermal versetzt (schlanke, auch Tücher und Ketten) */ private push: THREE.Material; private turn: THREE.Material;
  constructor(scene: THREE.Scene, u: WorldUniforms) {
    const { none } = this;
    const uniforms = { uTime: u.uTime, uMotion: u.uMotion, uMood: u.uMood, uWinA: u.uWinA, uWinB: u.uWinB, uInk: engraveUniforms.uInk, uOutlinePx: engraveUniforms.uOutlinePx, uResolution: engraveUniforms.uResolution }, base = { uniforms, side: THREE.DoubleSide, depthWrite: false, stencilWrite: true, stencilRef: 1, toneMapped: false };
    const mask = new THREE.ShaderMaterial({ ...base, vertexShader: VERT(false), fragmentShader: MASK, depthTest: false, colorWrite: false, stencilFunc: THREE.AlwaysStencilFunc, stencilZPass: THREE.ReplaceStencilOp });
    const line = new THREE.ShaderMaterial({ ...base, vertexShader: VERT(true), fragmentShader: LINE, stencilFunc: THREE.NotEqualStencilFunc });
    this.push = line; this.turn = new THREE.ShaderMaterial({ ...base, vertexShader: VERT(true, true), fragmentShader: LINE, stencilFunc: THREE.NotEqualStencilFunc });
    const add = (m: THREE.Mesh, order: number) => { m.matrixAutoUpdate = false; m.matrixWorldAutoUpdate = false; m.frustumCulled = false; m.visible = false; m.renderOrder = order; scene.add(m); };
    for (let i = 0; i < SLOTS; i++) { const a = new THREE.Mesh(none, mask), b = new THREE.InstancedMesh(none, line, 4); this.masks.push(a); this.lines.push(b); add(a, 1); add(b, 1.5); }
    const spare = new THREE.InstancedMesh(none, this.turn, 1); spare.visible = false; scene.add(spare); /* nie gezeigt: so kennt das Vorwärmen (warm.ts) auch die zweite Fassung der Linie */
  }
  /** Karte zu Ende: Modelle loslassen. Sonst lüde das Vorwärmen der nächsten Karte sie wieder hoch, und niemand gäbe sie mehr frei. */
  clear() { this.show([]); for (const m of this.masks) m.geometry = this.none; for (const m of this.lines) m.geometry = this.none; }
  /** Lage als Verweis: bewegte Netze rechnen ihre Matrix erst beim Zeichnen neu */
  show(shapes: readonly Shape[]) {
    for (let i = 0; i < SLOTS; i++) { const s = shapes[i], a = this.masks[i]!, b = this.lines[i]!; a.visible = b.visible = !!s; if (!s) { a.matrixWorld = b.matrixWorld = this.home; continue; } a.matrixWorld = b.matrixWorld = s.matrix; a.geometry = b.geometry = s.geo; const slim = (s.geo.index?.count ?? 1e9) < SLIM * 3; b.material = slim ? this.turn : this.push; b.count = slim ? 4 : 1; }
  }
}
