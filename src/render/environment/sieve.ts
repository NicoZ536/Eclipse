import * as THREE from 'three';
import { listRuns } from '../core/drawRuns';
import { FLOOR, SLACK } from '../core/shadowPass';
import type { ViewSize } from '../core/size';
import { gradeOf, type Stage, type StageInfo, type StagePlan } from '../geo/stages';

const PV = new THREE.Matrix4(), M = new THREE.Matrix4(), FR = new THREE.Frustum(), SP = new THREE.Sphere(), LIGHT = new THREE.Vector3(), draw = THREE.BatchedMesh.prototype;
/** Punkte eines Modells im Stapel, dazu je Punkt, wie weit ihn der Vertexschritt höchstens verschiebt (m, bei Maßstab 1). `free`: Rauch, Funken oder Drehendes, dort gilt nur die Kugel */
interface Cloud { at: ArrayLike<number>; from: number; to: number; drift: Float32Array | null; free: boolean }
/** Wind (WIND_GLSL) schiebt bei stärkster Böe um so viele Meter je Einheit von aMat.y */ const GALE = 8.5, /** Bewegung (moveVert) um das Mehrfache ihres Ausschlags */ SWAY = 4, /** Runden der Detailstufen und Rechengenauigkeit */ SLOP = 0.02;
/** Seiten des Bilds und des Lampenausschnitts: so viele der sechs Ebenen werden je Ding genau vermessen */ const SIDES = 4;
/**
 * Ein Ausschnitt (Bild oder Lampe) und die Frage, ob ein Ding ihn berührt. Rechnet nur in festen Zahlenfeldern, damit bei laufender Kamera kein Speichermüll entsteht.
 * Zuerst zählt die Hüllkugel. Mit `cloud` wird genauer gefragt: Wie weit reicht das Ding wirklich in Richtung der Ebene? Die Kugel eines Baums oder einer Mauer ragt weit ins Bild,
 * wenn das Ding längst draußen ist. Die Kamera dreht sich beim Spielen nie, die Richtungen der Ebenen bleiben also gleich, und jedes Ding wird je Ebene nur einmal vermessen, wenn es
 * zum ersten Mal auf ihr liegt. Dreht sich der Blick doch (Beben, Gespräch), gilt so lange die Kugel. Neu vermessen wird erst, wenn er in der neuen Lage zur Ruhe kommt; nach einem
 * Beben gelten die alten Maße weiter.
 */
class Gate {
  /** je Ebene Richtung und Abstand */ private eq = new Float64Array(24); /** je Ebene, wie viel ein Meter Schattenweg der Ebene näher bringt */ private lean = new Float64Array(6); /** Meter Schattenweg je Meter Höhe; 0 = nur das Ding selbst */ private fall = 0; private extra = 0;
  /** gemessene Reichweite je Ebene und Ding, NaN = noch nicht */ private r: Float32Array | null; /** Richtungen, für die gemessen ist */ private n = new Float64Array(SIDES * 3).fill(NaN); /** zuletzt gesehene */ private last = new Float64Array(SIDES * 3).fill(NaN); private calm = new Uint8Array(6);
  constructor(private cap: number, private mesh: THREE.BatchedMesh, /** Hüllkugeln */ private balls: Float64Array, private cloud: ((id: number) => Cloud) | null) { this.r = cloud ? new Float32Array(cap * SIDES).fill(NaN) : null; }
  aim(planes: readonly THREE.Plane[], /** Richtung des Lichts: Dann genügt es, wenn der Schatten bis zum tiefsten Grund den Ausschnitt streift */ down: THREE.Vector3 | null = null) {
    const { eq, lean, n, last, calm, r, cap } = this; this.fall = down ? -1 / down.y : 0; this.extra = down ? SLACK : 0;
    for (let k = 0; k < 6; k++) {
      const { normal: { x, y, z }, constant } = planes[k]!, q = k * 4, o = k * 3; eq[q] = x; eq[q + 1] = y; eq[q + 2] = z; eq[q + 3] = constant; lean[k] = down ? Math.max(0, x * down.x + y * down.y + z * down.z) : 0; if (!r || k >= SIDES) continue;
      const still = near3(last, o, x, y, z) || n[o] !== n[o]; last[o] = x; last[o + 1] = y; last[o + 2] = z; if (near3(n, o, x, y, z)) { calm[k] = 1; continue; }
      calm[k] = still ? 1 : 0; if (still) { n[o] = x; n[o + 1] = y; n[o + 2] = z; r.fill(NaN, cap * k, cap * (k + 1)); }
    }
  }
  forget(id: number) { if (this.r) for (let k = 0; k < SIDES; k++) this.r[this.cap * k + id] = NaN; }
  hits(id: number): boolean {
    const { eq, lean, balls, calm, r, cap, extra } = this, o = id * 4, x = balls[o]!, y = balls[o + 1]!, z = balls[o + 2]!, ball = balls[o + 3]!, way = this.fall ? Math.max(0, (y + ball - FLOOR) * this.fall) : 0;
    for (let k = 0, q = 0; k < 6; k++, q += 4) {
      const d = eq[q]! * x + eq[q + 1]! * y + eq[q + 2]! * z + eq[q + 3]! + lean[k]! * way + extra; if (d < -ball) return false;
      if (d < 0 && calm[k]) { const at = cap * k + id; if (r![at]! !== r![at]!) this.measure(id, k); if (d < -r![at]!) return false; }
    } return true;
  }
  /** Wie weit reicht das Ding von der Mitte seiner Kugel aus in Richtung der Ebene k? Höchstens so weit wie die Kugel */
  private measure(id: number, k: number) {
    const { mesh, n, balls } = this, q = id * 4, slot = this.cap * k + id, ball = balls[q + 3]!, c = this.cloud!(id); if (c.free) { this.r![slot] = ball; return; }
    mesh.getMatrixAt(id, M); const e = M.elements, o = k * 3, nx = n[o]!, ny = n[o + 1]!, nz = n[o + 2]!, a = e[0]! * nx + e[1]! * ny + e[2]! * nz, b = e[4]! * nx + e[5]! * ny + e[6]! * nz, d = e[8]! * nx + e[9]! * ny + e[10]! * nz, big = Math.sqrt(Math.max(e[0]! ** 2 + e[1]! ** 2 + e[2]! ** 2, e[4]! ** 2 + e[5]! ** 2 + e[6]! ** 2, e[8]! ** 2 + e[9]! ** 2 + e[10]! ** 2, 1));
    let top = -Infinity; const { at, drift } = c; for (let i = c.from, v = 0; i < c.to; i += 3, v++) { const h = at[i]! * a + at[i + 1]! * b + at[i + 2]! * d + (drift ? drift[v]! * big : 0); if (h > top) top = h; }
    this.r![slot] = Math.min(ball, top + e[12]! * nx + e[13]! * ny + e[14]! * nz - (balls[q]! * nx + balls[q + 1]! * ny + balls[q + 2]! * nz) + SLOP * big);
  }
}
const near3 = (l: Float64Array, o: number, x: number, y: number, z: number) => Math.abs(l[o]! - x) + Math.abs(l[o + 1]! - y) + Math.abs(l[o + 2]! - z) < 1e-6;

/**
 * Sichtprüfung für einen Stapel ruhender Dinge. Three.js prüft jedes Ding in jedem Bild neu und lädt danach die ganze Liste hoch. Hier liegen die Hüllkugeln
 * fertig im Weltraum, geprüft wird nur bei neuer Kameralage, und hochgeladen nur, wenn wirklich etwas hinzukam oder wegfiel. Gezeichnet wird genau dasselbe.
 * Schattenstapel (`cast`) prüfen zusätzlich, ob der Schatten des Dings überhaupt ins Bild fällt.
 */
export class Sieve {
  /** in Reichweite, einzeln gezeichnet (offenes Sichtfenster), gerade sichtbar */ private near: Uint8Array; private out: Uint8Array; private seen: Uint8Array; private balls: Float64Array; private last = new Float64Array(32); private stale = true; private shifted = false; /** was überhaupt in Frage kommt: nur dies wird bei neuer Kameralage geprüft */ private live: number[] = [];
  /** Ausschnitt, für den gezeichnet wird, und bei Schatten dazu das Bild */ private gate: Gate; private sky: Gate | null; private clouds: Cloud[] = [];
  constructor(readonly mesh: THREE.BatchedMesh, readonly cap: number, cast = false, /** Die Dinge bleiben stehen: Es lohnt, sie genau zu vermessen */ still = false) {
    this.near = new Uint8Array(cap); this.out = new Uint8Array(cap); this.seen = new Uint8Array(cap); this.balls = new Float64Array(cap * 4); this.now = new Uint8Array(cap); mesh.userData.sieve = this; const make = () => new Gate(cap, mesh, this.balls, still ? this.cloudOf : null); this.gate = make(); this.sky = cast ? make() : null; mesh.sortObjects = mesh.perObjectFrustumCulled = mesh.frustumCulled = false;
    mesh.onBeforeRender = (gl, scene, cam, geo, mat, group) => { this.look(cam); if (!listRuns(mesh)) draw.onBeforeRender.call(mesh, gl, scene, cam, geo, mat, group); };
    mesh.onBeforeShadow = (gl, scene, cam, light, geo, mat, group) => { this.look(light, cam); if (!listRuns(mesh)) draw.onBeforeShadow.call(mesh, gl, scene, cam, light, geo, mat, group); };
  }
  /** Ding mit fertiger Lage aufnehmen, zunächst außer Reichweite */
  add(id: number, geometry: number) { this.move(id, geometry); this.mesh.setVisibleAt(id, false); this.seen[id] = 0; }
  private cloudOf = (id: number): Cloud => {
    const g = (this.models[id] ??= this.mesh.getGeometryIdAt(id)), had = this.clouds[g]; if (had) return had; const { attributes } = this.mesh.geometry, info = this.mesh.getGeometryRangeAt(g)! as unknown as { vertexStart: number; vertexCount: number }, { vertexStart: v0, vertexCount: n } = info, mat = attributes.aMat?.array, mov = attributes.aMove?.array; let drift: Float32Array | null = null, free = false;
    if (mat && mov) for (let v = 0; v < n; v++) { const o = (v0 + v) * 4, kind = mov[o]!, wind = mat[o + 1]! / 255, a = (mov[o + 1]! / 255) ** 2; if (kind > 5 && kind < 11) { free = true; break; } const far = wind * GALE + (kind > 0 && kind < 6 ? a * SWAY : 0); if (far > 0) (drift ??= new Float32Array(n))[v] = far; }
    return (this.clouds[g] = { at: attributes.position!.array, from: v0 * 3, to: (v0 + n) * 3, drift, free });
  };
  /** Modell je Ding: Seine Stufen haben eigene Nummern, die Punkte sind dieselben */ private models: number[] = [];
  /** Lage oder Modell eines Dings hat sich geändert */
  move(id: number, geometry: number) { this.models[id] = geometry; this.gate.forget(id); this.sky?.forget(id); this.mesh.getMatrixAt(id, M); this.mesh.getBoundingSphereAt(geometry, SP)!.applyMatrix4(M); const b = this.balls, o = id * 4; b[o] = SP.center.x; b[o + 1] = SP.center.y; b[o + 2] = SP.center.z; b[o + 3] = SP.radius; this.shifted = true; }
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
    const { near, out, seen, mesh, live, gate } = this, sky = view ? this.sky : null, turned = !!sky && this.moved(view!, 16), size = sky ? null : this.view; if (size) size.see(cam); const zoom = size ? (size.full ? -1 : size.zoom) : this.zoom, sized = zoom !== this.zoom; this.zoom = zoom; if (!this.moved(cam, 0) && !turned && !this.stale && !sized && !this.shifted) return false; this.shifted = false; let changed = false;
    gate.aim(FR.setFromProjectionMatrix(PV, cam.coordinateSystem, cam.reversedDepth).planes); let shade = false;
    // Steht das Licht zu flach, gilt nur der Ausschnitt der Lampe
    if (sky) { LIGHT.setFromMatrixColumn(cam.matrixWorld, 2).negate(); shade = LIGHT.y < -0.2; if (shade) sky.aim(FR.setFromProjectionMatrix(PV.multiplyMatrices(view!.projectionMatrix, view!.matrixWorldInverse), view!.coordinateSystem, view!.reversedDepth).planes, LIGHT); }
    if (this.stale) { this.stale = false; live.length = 0; for (let i = 0; i < this.cap; i++) if (near[i] && !out[i]) live.push(i); else if (seen[i]) { seen[i] = 0; mesh.setVisibleAt(i, false); changed = true; } }
    for (let j = 0; j < live.length; j++) {
      const i = live[j]!, on = gate.hits(i) && (!shade || sky!.hits(i)) ? 1 : 0;
      if (on !== seen[i]) { seen[i] = on; mesh.setVisibleAt(i, !!on); changed = true; }
      if (on && size && this.refine(i)) changed = true;
    } return changed;
  }
  /** Vor dem Bild prüfen und eine geänderte Liste gleich hochladen */
  early(gl: THREE.WebGLRenderer, cam: THREE.Camera): boolean { if (!this.look(cam)) return false; const { mesh } = this; if (!listRuns(mesh)) draw.onBeforeRender.call(mesh, gl, null as never, cam, mesh.geometry, mesh.material as THREE.Material, null as never); return true; }
}
