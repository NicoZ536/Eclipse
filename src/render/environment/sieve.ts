import * as THREE from 'three';
import { listRuns } from '../core/drawRuns';
import { CastFrustum } from '../core/shadowPass';
import type { ViewSize } from '../core/size';
import { gradeOf, type Stage, type StageInfo, type StagePlan } from '../geo/stages';

const PV = new THREE.Matrix4(), M = new THREE.Matrix4(), FR = new THREE.Frustum(), SP = new THREE.Sphere(), LIGHT = new THREE.Vector3(), draw = THREE.BatchedMesh.prototype;
/**
 * Sichtprüfung für einen Stapel ruhender Dinge. Three.js prüft jedes Ding in jedem Bild neu und lädt danach die ganze Liste hoch. Hier liegen die Hüllkugeln
 * fertig im Weltraum, geprüft wird nur bei neuer Kameralage, und hochgeladen nur, wenn wirklich etwas hinzukam oder wegfiel. Gezeichnet wird genau dasselbe.
 * Schattenstapel (`cast`) prüfen zusätzlich, ob der Schatten des Dings überhaupt ins Bild fällt.
 */
export class Sieve {
  /** in Reichweite, einzeln gezeichnet (offenes Sichtfenster), gerade sichtbar */ private near: Uint8Array; private out: Uint8Array; private seen: Uint8Array; private balls: Float64Array; private last = new Float64Array(32); private cast: CastFrustum | null; private stale = true; private shifted = false; /** was überhaupt in Frage kommt: nur dies wird bei neuer Kameralage geprüft */ private live: number[] = [];
  constructor(readonly mesh: THREE.BatchedMesh, readonly cap: number, cast = false) {
    this.cast = cast ? new CastFrustum() : null; this.near = new Uint8Array(cap); this.out = new Uint8Array(cap); this.seen = new Uint8Array(cap); this.balls = new Float64Array(cap * 4); this.now = new Uint8Array(cap); mesh.userData.sieve = this; mesh.sortObjects = mesh.perObjectFrustumCulled = mesh.frustumCulled = false;
    mesh.onBeforeRender = (gl, scene, cam, geo, mat, group) => { this.look(cam); if (!listRuns(mesh)) draw.onBeforeRender.call(mesh, gl, scene, cam, geo, mat, group); };
    mesh.onBeforeShadow = (gl, scene, cam, light, geo, mat, group) => { this.look(light, cam); if (!listRuns(mesh)) draw.onBeforeShadow.call(mesh, gl, scene, cam, light, geo, mat, group); };
  }
  /** Ding mit fertiger Lage aufnehmen, zunächst außer Reichweite */
  add(id: number, geometry: number) { this.move(id, geometry); this.mesh.setVisibleAt(id, false); this.seen[id] = 0; }
  /** Lage oder Modell eines Dings hat sich geändert */
  move(id: number, geometry: number) { this.mesh.getMatrixAt(id, M); this.mesh.getBoundingSphereAt(geometry, SP)!.applyMatrix4(M); const b = this.balls, o = id * 4; b[o] = SP.center.x; b[o + 1] = SP.center.y; b[o + 2] = SP.center.z; b[o + 3] = SP.radius; this.shifted = true; }
  /** Detailstufen eines Dings: Angaben des Modells und die Nummern seiner Listen im Stapel. Gewählt wird mit der Sichtprüfung, sobald sich die Kamera bewegt. */
  grade(id: number, info: StageInfo, ids: Int32Array, /** kippt oder fällt um: Unterseiten sind immer dabei */ turns = false) { this.info[id] = info; this.ids[id] = ids; if (turns) this.turns.add(id); this.now[id] = 0; this.mesh.setGeometryIdAt(id, ids[0]!); this.shifted = true; }
  /** Blick und Grenzen dazu; ohne sie bleibt jedes Ding bei der feinsten Liste */ stages(v: ViewSize, p: StagePlan) { this.view = v; this.plan = p; }
  private info: StageInfo[] = []; private turns = new Set<number>(); private ids: Int32Array[] = []; private now: Uint8Array; private view: ViewSize | null = null; private plan: StagePlan | null = null; private zoom = 0;
  /** Stufe eines sichtbaren Dings nachführen; true, wenn sie wechselte */
  private refine(i: number): boolean { const n = this.info[i]; if (!n) return false; this.mesh.getMatrixAt(i, M); const q = gradeOf(n, M, this.view!, this.plan!, (this.now[i]! >> 1) as Stage) | (this.turns.has(i) ? 1 : 0); if (q === this.now[i]) return false; this.now[i] = q; this.mesh.setGeometryIdAt(i, this.ids[i]![q]!); return true; }
  reach(id: number, on: boolean) { this.near[id] = on ? 1 : 0; this.stale = true; }
  lift(id: number, out: boolean) { this.out[id] = out ? 1 : 0; this.stale = true; }
  /** Anzeige wieder auf den eigenen Stand bringen, nachdem jemand von außen daran drehte (Vorwärmen). Sonst hielte das Sieb etwas für gezeichnet, das längst aus ist, und es bliebe unsichtbar, bis es einmal aus dem Bild war. */
  settle(id: number) { this.mesh.setVisibleAt(id, !!this.seen[id]); }
  /** Lage der Kamera merken; true, wenn sie neu ist */
  private moved(cam: THREE.Camera, at: number): boolean { const m = PV.multiplyMatrices(cam.projectionMatrix, cam.matrixWorldInverse).elements, { last } = this; let moved = false; for (let i = 0; i < 16; i++) if (last[at + i] !== m[i]) { last[at + i] = m[i]!; moved = true; } return moved; }
  /** Sichtbarkeit für diese Kamera nachführen; true, wenn sich die Liste änderte. Im Schattendurchgang ist `cam` die Lampe und `view` der Blick des Spielers */
  look(cam: THREE.Camera, view?: THREE.Camera): boolean {
    const { near, out, seen, balls, mesh, live } = this, cast = view && this.cast, turned = !!cast && this.moved(view, 16), size = cast ? null : this.view; if (size) size.see(cam); const zoom = size ? (size.full ? -1 : size.zoom) : this.zoom, sized = zoom !== this.zoom; this.zoom = zoom; if (!this.moved(cam, 0) && !turned && !this.stale && !sized && !this.shifted) return false; this.shifted = false;
    const planes = (cast || FR).setFromProjectionMatrix(PV, cam.coordinateSystem, cam.reversedDepth).planes; if (cast) cast.aim(view, LIGHT.setFromMatrixColumn(cam.matrixWorld, 2).negate()); let changed = false;
    if (this.stale) { this.stale = false; live.length = 0; for (let i = 0; i < this.cap; i++) if (near[i] && !out[i]) live.push(i); else if (seen[i]) { seen[i] = 0; mesh.setVisibleAt(i, false); changed = true; } }
    for (const i of live) {
      const o = i * 4, x = balls[o]!, y = balls[o + 1]!, z = balls[o + 2]!, r = -balls[o + 3]!; let on = 1; for (let k = 0; k < 6; k++) { const p = planes[k]!, n = p.normal; if (n.x * x + n.y * y + n.z * z + p.constant < r) { on = 0; break; } }
      if (on && cast) { SP.center.set(x, y, z); SP.radius = -r; if (!cast.reaches(SP)) on = 0; }
      if (on !== seen[i]) { seen[i] = on; mesh.setVisibleAt(i, !!on); changed = true; }
      if (on && size && this.refine(i)) changed = true;
    } return changed;
  }
  /** Vor dem Bild prüfen und eine geänderte Liste gleich hochladen */
  early(gl: THREE.WebGLRenderer, cam: THREE.Camera): boolean { if (!this.look(cam)) return false; const { mesh } = this; if (!listRuns(mesh)) draw.onBeforeRender.call(mesh, gl, null as never, cam, mesh.geometry, mesh.material as THREE.Material, null as never); return true; }
}
