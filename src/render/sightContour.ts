import * as THREE from 'three';
import { MOVE_GLSL } from './core/move';
import { SIGHT_GLSL, WIND_GLSL, type WorldUniforms } from './core/world';
import { STAGE_GLSL, stageInfo, stageRange } from './geo/stages';
import type { Shape } from './environment/occluders';
import { primerGeometry } from './geo/primer';
import { SightCut } from './sightCut';
import { engraveUniforms } from './style/engraving';

const RECT = new THREE.Vector4(), WHOLE = new THREE.Vector4();
const SLOTS = 8, /** Dreiecke, bis zu denen der Umriss viermal versetzt gezeichnet wird */ SLIM = 1600;
/**
 * Die Linie sitzt im Bild auf dem Umriss des Objekts, in der Tiefe aber hinter der Figur (den Sehstrahl entlang bis hinter sie oder bis zum Boden).
 * So deckt die Figur sie von selbst ab: Gesicht, Körper und Waffe bleiben frei, daneben läuft der Umriss durch.
 */
const VERT = (line: boolean, turn = false) => /* glsl */`
attribute vec4 aMat; attribute vec2 aUv; uniform float uTime,uOutlinePx; uniform vec4 uMood; uniform vec2 uResolution; varying vec3 vP,vT;${line ? ' varying float vNear;' : ''}
${MOVE_GLSL}
${STAGE_GLSL}
${line ? SIGHT_GLSL : ''}
void main(){ vec4 wP=modelMatrix*vec4(stagePos(position,modelMatrix),1.); vec3 wA=modelMatrix[3].xyz; if(aMat.y>0.){ ${WIND_GLSL} } if(aMove.x>0.&&aMove.x<.0412){ vec3 mN=vec3(0.,1.,0.); moveVert(wP.xyz,mN,wA,mat3(modelMatrix),aUv*32.); }
 vec4 v=viewMatrix*wP; vP=wP.xyz; vT=vec3(v.xy,-v.z); gl_Position=projectionMatrix*v; if(aMove.x>.0294&&aMove.x<.0412){ gl_Position=vec4(0.,0.,2.,1.); return; } /* Rauch und Funken ohne Umriss */
 ${line ? `vNear=projectionMatrix[3][2]/(projectionMatrix[2][2]-1.); vec2 n=(mat3(viewMatrix)*mat3(modelMatrix)*normal).xy,w=sightAt(vT.xy/vT.z,vP); if(w.y>0.){
  vec3 d=normalize(vP-cameraPosition); float r=1.,s=dot(vP.xz,sightB.xy)-sightB.z,t=min((s+r)/max(-dot(d.xz,sightB.xy),.05),(vP.y-.12)/max(-d.y,.05)); vec4 q=projectionMatrix*viewMatrix*vec4(vP+d*max(t,0.),1.); gl_Position.z=q.z/q.w*gl_Position.w;
  gl_Position.xy+=${turn ? 'vec2(gl_InstanceID<2?-.75:.75,(gl_InstanceID&1)==0?-.75:.75)' : 'n/max(length(n),.05)'}*max(1.,uOutlinePx*mix(1.6,.85,smoothstep(0.,.6,w.x))*(aMat.y>0.?.8:1.))*smoothstep(0.,.35,w.y)*2./uResolution*gl_Position.w; }` : ''} }`;
/** Nur was vor der Figur steht, zählt zum Umriss; Dahinterliegendes würde die Kante verschlucken */
const MASK = `varying vec3 vP,vT; ${SIGHT_GLSL} void main(){ if(sightAt(vT.xy/vT.z,vP).x<-.25) discard; gl_FragColor=vec4(0.); }`;
/** Was vor der vorderen Bildebene liegt, fehlt in der Maske; die Linie liegt in der Tiefe weiter hinten und würde dort sonst die ganze Fläche füllen (Kamera halb in einem Banner, beim Gespräch) */
const LINE = `uniform vec3 uInk; varying vec3 vP,vT; varying float vNear; ${SIGHT_GLSL} void main(){ if(vT.z<vNear*1.02) discard; vec2 w=sightAt(vT.xy/vT.z,vP); if(w.y<.02||w.x<-.05) discard; gl_FragColor=vec4(uInk,1.); }`;

/**
 * Tuschekontur der Dinge, in denen ein Sichtfenster offen steht: Umriss als Stencil, dann das um Linienbreite geweitete Modell außerhalb davon.
 * Läuft im normalen Durchgang mit und zeichnet nur die wenigen Objekte vor der Figur; geschlossen kostet es nichts.
 */
export class SightContour {
  private masks: THREE.Mesh[] = []; private lines: THREE.InstancedMesh[] = []; private home = new THREE.Matrix4(); /** leeres Netz mit allen Feldern */ private none = primerGeometry(['position', 'normal', 'aMat', 'aUv', 'aMove', 'aMid', 'aFar']); /** Weitung entlang der Flächen (große Modelle) bzw. viermal versetzt (schlanke, auch Tücher und Ketten) */ private push: THREE.Material; private turn: THREE.Material; readonly cut: SightCut;
  /**
   * Rechteck um alle offenen Fenster in Bildpunkten des Ziels. Maske und Linie verwerfen außerhalb ohnehin alles (Ellipse bis 1,05), rechneten dafür aber jeden Bildpunkt des Modells, bei nahen Bäumen das halbe Bild.
   * `pad`: Die Linie steht um ihre Breite neben dem Punkt, für den gerechnet wird.
   */
  static frame(u: Pick<WorldUniforms, 'uWinA' | 'uWinB'>, cam: THREE.PerspectiveCamera, w: number, h: number, pad: number, out: THREE.Vector4): THREE.Vector4 {
    const p = cam.projectionMatrix.elements, sx = p[0]!, sy = p[5]!, ox = p[8]!, oy = p[9]!; let x0 = 1, y0 = 1, x1 = -1, y1 = -1;
    for (let i = 0; i < u.uWinB.value.length; i++) { if (u.uWinB.value[i]!.w <= 0) break; const a = u.uWinA.value[i]!, rx = 1.05 / a.z, ry = 1.05 / a.w; x0 = Math.min(x0, (a.x - rx) * sx - ox); x1 = Math.max(x1, (a.x + rx) * sx - ox); y0 = Math.min(y0, (a.y - ry) * sy - oy); y1 = Math.max(y1, (a.y + ry) * sy - oy); }
    const l = Math.max(0, Math.floor((x0 * 0.5 + 0.5) * w - pad)), b = Math.max(0, Math.floor((y0 * 0.5 + 0.5) * h - pad)), r = Math.min(w, Math.ceil((x1 * 0.5 + 0.5) * w + pad)), t = Math.min(h, Math.ceil((y1 * 0.5 + 0.5) * h + pad)); return out.set(l, b, Math.max(0, r - l), Math.max(0, t - b));
  }
  constructor(scene: THREE.Scene, u: WorldUniforms) {
    const { none } = this; this.cut = new SightCut(u);
    const uniforms = { uTime: u.uTime, uStage: u.uStage, uMotion: u.uMotion, uMood: u.uMood, uClear: u.uClear, uWinA: u.uWinA, uWinB: u.uWinB, uInk: engraveUniforms.uInk, uOutlinePx: engraveUniforms.uOutlinePx, uResolution: engraveUniforms.uResolution }, base = { uniforms, side: THREE.DoubleSide, depthWrite: false, stencilWrite: true, stencilRef: 1, toneMapped: false };
    const mask = new THREE.ShaderMaterial({ ...base, vertexShader: VERT(false), fragmentShader: MASK, depthTest: false, colorWrite: false, stencilFunc: THREE.AlwaysStencilFunc, stencilZPass: THREE.ReplaceStencilOp });
    const line = new THREE.ShaderMaterial({ ...base, vertexShader: VERT(true), fragmentShader: LINE, stencilFunc: THREE.NotEqualStencilFunc });
    this.push = line; this.turn = new THREE.ShaderMaterial({ ...base, vertexShader: VERT(true, true), fragmentShader: LINE, stencilFunc: THREE.NotEqualStencilFunc });
    const add = (m: THREE.Mesh, order: number) => { m.matrixAutoUpdate = false; m.matrixWorldAutoUpdate = false; m.frustumCulled = false; m.visible = false; m.renderOrder = order; scene.add(m);
      // Über den Zustand von Three.js, damit dessen Merker stimmen. Beim Vorwärmen gilt schon ein eigener Ausschnitt (ein Bildpunkt), der bleibt
      m.onBeforeRender = (gl, _s, cam) => { stageRange(m, true); const q = gl.getRenderTarget(); if (!q || q.scissorTest || !(cam as THREE.PerspectiveCamera).isPerspectiveCamera) return; gl.state.scissor(SightContour.frame(u, cam as THREE.PerspectiveCamera, q.width, q.height, Math.ceil(engraveUniforms.uOutlinePx.value * 2) + 2, RECT)); gl.state.setScissorTest(true); };
      m.onAfterRender = (gl) => { const q = gl.getRenderTarget(); if (!q || q.scissorTest) return; gl.state.setScissorTest(false); gl.state.scissor(WHOLE.copy(q.scissor)); }; };
    for (let i = 0; i < SLOTS; i++) { const a = new THREE.Mesh(none, mask), b = new THREE.InstancedMesh(none, line, 4); this.masks.push(a); this.lines.push(b); add(a, 1); add(b, 1.5); }
    const spare = new THREE.InstancedMesh(none, this.turn, 1); spare.visible = false; scene.add(spare); /* nie gezeigt: so kennt das Vorwärmen (warm.ts) auch die zweite Fassung der Linie */
  }
  /** Karte zu Ende: Modelle loslassen. Sonst lüde das Vorwärmen der nächsten Karte sie wieder hoch, und niemand gäbe sie mehr frei. */
  clear() { this.show([]); this.cut.clear(); for (const m of this.masks) m.geometry = this.none; for (const m of this.lines) m.geometry = this.none; }
  /** Lage als Verweis: bewegte Netze rechnen ihre Matrix erst beim Zeichnen neu. Mit Kamera nur, was in ein Fenster reicht */
  show(shapes: readonly Shape[], cam?: THREE.Camera) {
    this.cut.begin(); for (let i = 0; i < SLOTS; i++) { const s = shapes[i], a = this.masks[i]!, b = this.lines[i]!; let geo: THREE.BufferGeometry | null = null; if (s) { (s as Shape & { mesh?: THREE.Mesh }).mesh?.updateWorldMatrix(true, false); geo = cam ? this.cut.of(s.geo, s.matrix, cam, s.home) : s.geo; } a.visible = b.visible = !!geo; if (!s || !geo) { a.matrixWorld = b.matrixWorld = this.home; continue; } a.matrixWorld = b.matrixWorld = s.matrix; a.geometry = b.geometry = geo; const slim = (stageInfo(s.geo)?.count[1] ?? s.geo.index?.count ?? 1e9) < SLIM * 3; b.material = slim ? this.turn : this.push; b.count = slim ? 4 : 1; }
  }
}
