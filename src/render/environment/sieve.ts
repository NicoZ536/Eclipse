import * as THREE from 'three';
import { writeList } from '../core/drawRuns';
import type { ViewSize } from '../core/size';
import { Gate, type Cloud } from './gate';
import { Clumps } from './clumps';
import { gradeOf, type Stage, type StageInfo, type StagePlan } from '../geo/stages';
import type { Steps } from '../figures/core/tables';

const PV = new THREE.Matrix4(), M = new THREE.Matrix4(), FR = new THREE.Frustum(), SP = new THREE.Sphere(), LIGHT = new THREE.Vector3(), BOX = new THREE.Box3();
/** Wind (WIND_GLSL) schiebt bei stärkster Böe um so viele Meter je Einheit von aMat.y */ const GALE = 8.5, /** Bewegung (moveVert) um das Mehrfache ihres Ausschlags */ SWAY = 4;
/**
 * Sichtprüfung für einen Stapel ruhender Dinge. Three.js prüft jedes Ding in jedem Bild neu und lädt danach die ganze Liste hoch. Hier liegen die Hüllkugeln
 * fertig im Weltraum, geprüft wird nur bei neuer Kameralage, und hochgeladen nur, wenn wirklich etwas hinzukam oder wegfiel. Gezeichnet wird genau dasselbe.
 * Schattenstapel (`cast`) prüfen zusätzlich, ob der Schatten des Dings überhaupt ins Bild fällt.
 */
export class Sieve {
  /** in Reichweite, einzeln gezeichnet (offenes Sichtfenster), gerade sichtbar */ private near: Uint8Array; private out: Uint8Array; private seen: Uint8Array; private balls: Float64Array; private last = new Float64Array(32); private stale = true; private shifted = false; /** was überhaupt in Frage kommt: nur dies wird bei neuer Kameralage geprüft */ private live: number[] = [];
  /** Ausschnitt, für den gezeichnet wird, und bei Schatten dazu das Bild */ private gate: Gate; private sky: Gate | null; private clouds: Cloud[] = [];
  constructor(readonly mesh: THREE.BatchedMesh, readonly cap: number, cast = false, /** Die Dinge bleiben stehen: Es lohnt, sie genau zu vermessen */ still = false, /** bei Schatten: tiefster Boden auf dem Weg des Schattens, für Mitte, Höhe der Spitze und Halbmesser eines Dings */ floor: ((x: number, top: number, z: number, r: number) => number) | null = null) {
    this.near = new Uint8Array(cap); this.out = new Uint8Array(cap); this.seen = new Uint8Array(cap); this.balls = new Float64Array(cap * 4); this.now = new Uint8Array(cap); mesh.userData.sieve = this; const make = (f: ((id: number) => number) | null = null) => new Gate(cap, mesh, this.balls, still ? this.cloudOf : null, f); this.gate = make(); this.sky = cast ? make(floor && ((id) => { const o = id * 4, b = this.balls; mesh.getMatrixAt(id, M); const top = mesh.getBoundingBoxAt((this.models[id] ??= mesh.getGeometryIdAt(id)), BOX)!.applyMatrix4(M).max.y; return floor(b[o]!, top, b[o + 2]!, b[o + 3]!); })) : null; mesh.sortObjects = mesh.perObjectFrustumCulled = mesh.frustumCulled = false;
    mesh.onBeforeRender = (gl, _scene, cam) => { this.look(cam); writeList(mesh, gl, cam); };
    mesh.onBeforeShadow = (gl, _scene, cam, light) => { this.look(light, cam); writeList(mesh, gl, light); };
  }
  /** Ding mit fertiger Lage aufnehmen, zunächst außer Reichweite */
  add(id: number, geometry: number) { this.move(id, geometry); this.mesh.setVisibleAt(id, false); this.seen[id] = 0; }
  private cloudOf = (id: number): Cloud => {
    return this.cloud((this.models[id] ??= this.mesh.getGeometryIdAt(id)));
  };
  private cloud(g: number): Cloud {
    const had = this.clouds[g]; if (had) return had; const { attributes } = this.mesh.geometry, info = this.mesh.getGeometryRangeAt(g)! as unknown as { vertexStart: number; vertexCount: number }, { vertexStart: v0, vertexCount: n } = info, mat = attributes.aMat?.array, mov = attributes.aMove?.array; let drift: Float32Array | null = null, free = false;
    if (mat && mov) for (let v = 0; v < n; v++) { const o = (v0 + v) * 4, kind = mov[o]!, wind = mat[o + 1]! / 255, a = (mov[o + 1]! / 255) ** 2; if (kind > 5 && kind < 11) { free = true; break; } const far = wind * GALE + (kind > 0 && kind < 6 ? a * SWAY : 0); if (far > 0) (drift ??= new Float32Array(n))[v] = far; }
    return (this.clouds[g] = { at: attributes.position!.array, from: v0 * 3, to: (v0 + n) * 3, drift, free });
  }
  /** Modell je Ding: Seine Stufen haben eigene Nummern, die Punkte sind dieselben */ private models: number[] = [];
  /** Lage oder Modell eines Dings hat sich geändert */
  move(id: number, geometry: number) { this.models[id] = geometry; this.gate.forget(id); this.sky?.forget(id); this.mesh.getMatrixAt(id, M); this.mesh.getBoundingSphereAt(geometry, SP)!.applyMatrix4(M); const b = this.balls, o = id * 4; b[o] = SP.center.x; b[o + 1] = SP.center.y; b[o + 2] = SP.center.z; b[o + 3] = SP.radius; this.shifted = true; }
  /** Detailstufen eines Dings: Angaben des Modells und die Nummern seiner Listen im Stapel. Gewählt wird mit der Sichtprüfung, sobald sich die Kamera bewegt. */
  grade(id: number, info: StageInfo, ids: Int32Array, /** kippt oder fällt um: Unterseiten sind immer dabei */ turns = false) { this.info[id] = info; this.ids[id] = ids; if (turns) this.turns.add(id); this.now[id] = 0; this.mesh.setGeometryIdAt(id, ids[0]!); this.shifted = true; }
  /** Große Dinge, die über den Bildrand ragen, zeichnen nur, was davon im Bild liegt (clumps.ts). Erst rufen, wenn alle Modelle samt Stufen im Stapel liegen */
  *clump(infos: Iterable<readonly [number, StageInfo]>): Steps { const cuts = new Clumps(this.mesh, this.cap); let n = 0; for (const [model, info] of infos) { cuts.learn(model, info, this.cloud(model)); if (++n % 8 === 0) yield; } this.cuts = cuts; }
  private cuts: Clumps | null = null;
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
    const { near, out, seen, mesh, live, gate } = this, sky = view ? this.sky : null, turned = !!sky && this.moved(view!, 16), size = sky ? null : this.view; if (size) size.see(cam); const zoom = size ? (size.full ? -1 : size.zoom) : this.zoom, sized = zoom !== this.zoom; this.zoom = zoom; if (!this.moved(cam, 0) && !turned && !this.stale && !sized && !this.shifted && !(size && this.cuts?.switched)) return false; this.shifted = false; let changed = false;
    gate.aim(FR.setFromProjectionMatrix(PV, cam.coordinateSystem, cam.reversedDepth).planes); let shade = false; const cut = !!size && !!this.cuts?.turn(gate.eq, cam);
    // Steht das Licht zu flach, gilt nur der Ausschnitt der Lampe
    if (sky) { LIGHT.setFromMatrixColumn(cam.matrixWorld, 2).negate(); shade = LIGHT.y < -0.2; if (shade) sky.aim(FR.setFromProjectionMatrix(PV.multiplyMatrices(view!.projectionMatrix, view!.matrixWorldInverse), view!.coordinateSystem, view!.reversedDepth).planes, LIGHT); }
    if (this.stale) { this.stale = false; live.length = 0; for (let i = 0; i < this.cap; i++) if (near[i] && !out[i]) live.push(i); else if (seen[i]) { seen[i] = 0; mesh.setVisibleAt(i, false); changed = true; } }
    for (let j = 0; j < live.length; j++) {
      const i = live[j]!, on = gate.hits(i) && (!shade || sky!.hits(i)) ? 1 : 0;
      const fresh = on !== seen[i]; if (fresh) { seen[i] = on; mesh.setVisibleAt(i, !!on); changed = true; }
      if (on && size) { const other = this.refine(i); if ((other || fresh || cut) && this.cuts?.fit(i, this.models[i]!, this.now[i]!, gate.eq, this.balls)) { mesh.setGeometryIdAt(i, mesh.getGeometryIdAt(i)); /* meldet die Liste als geändert */ changed = true; } if (other) changed = true; }
    } return changed;
  }
  /** Vor dem Bild prüfen und eine geänderte Liste gleich hochladen */
  early(gl: THREE.WebGLRenderer, cam: THREE.Camera): boolean { if (!this.look(cam)) return false; writeList(this.mesh, gl, cam); return true; }
}
