import * as THREE from 'three';
import { CastFrustum } from '../core/shadowPass';
import { extent, placeReach, SPAN, type Reach } from '../geo/reach';

const PV = new THREE.Matrix4(), M = new THREE.Matrix4(), FR = new THREE.Frustum(), SP = new THREE.Sphere(), LIGHT = new THREE.Vector3(), draw = THREE.BatchedMesh.prototype;
/**
 * Sichtprüfung für einen Stapel ruhender Dinge. Three.js prüft jedes Ding in jedem Bild neu und lädt danach die ganze Liste hoch. Hier liegen die Hüllkugeln
 * fertig im Weltraum, geprüft wird nur bei neuer Kameralage, und hochgeladen nur, wenn wirklich etwas hinzukam oder wegfiel. Gezeichnet wird genau dasselbe.
 * Mit `reach` zählt statt der Kugel der eng sitzende Kasten samt Bewegung: Baumkronen und lange Mauern neben dem Bild fallen so weg.
 * Schattenstapel (`cast`) prüfen zusätzlich, ob der Schatten des Dings überhaupt ins Bild fällt.
 */
export class Sieve {
  /** in Reichweite, einzeln gezeichnet (offenes Sichtfenster), gerade sichtbar */ private near: Uint8Array; private out: Uint8Array; private seen: Uint8Array; private balls: Float64Array; /** Räume nach `placeReach`, Halbmesser 0 = es gilt die Kugel */ private spans: Float64Array; private last = new Float64Array(32); private cast: CastFrustum | null; private stale = true; /** was überhaupt in Frage kommt: nur dies wird bei neuer Kameralage geprüft */ private live: number[] = [];
  constructor(readonly mesh: THREE.BatchedMesh, readonly cap: number, cast = false) {
    this.cast = cast ? new CastFrustum() : null; this.near = new Uint8Array(cap); this.out = new Uint8Array(cap); this.seen = new Uint8Array(cap); this.balls = new Float64Array(cap * 4); this.spans = new Float64Array(cap * SPAN); mesh.userData.sieve = this; mesh.sortObjects = mesh.perObjectFrustumCulled = mesh.frustumCulled = false;
    mesh.onBeforeRender = (gl, scene, cam, geo, mat, group) => { this.look(cam); draw.onBeforeRender.call(mesh, gl, scene, cam, geo, mat, group); };
    mesh.onBeforeShadow = (gl, scene, cam, light, geo, mat, group) => { this.look(light, cam); draw.onBeforeShadow.call(mesh, gl, scene, cam, light, geo, mat, group); };
  }
  /** Ding mit fertiger Lage aufnehmen, zunächst außer Reichweite */
  add(id: number, geometry: number, reach?: Reach) { this.mesh.getMatrixAt(id, M); this.mesh.getBoundingSphereAt(geometry, SP)!.applyMatrix4(M); const b = this.balls, o = id * 4; b[o] = SP.center.x; b[o + 1] = SP.center.y; b[o + 2] = SP.center.z; b[o + 3] = SP.radius; if (reach) placeReach(reach, M, this.spans, id * SPAN); this.mesh.setVisibleAt(id, false); }
  reach(id: number, on: boolean) { this.near[id] = on ? 1 : 0; this.stale = true; }
  lift(id: number, out: boolean) { this.out[id] = out ? 1 : 0; this.stale = true; }
  /** Anzeige wieder auf den eigenen Stand bringen, nachdem jemand von außen daran drehte (Vorwärmen). Sonst hielte das Sieb etwas für gezeichnet, das längst aus ist, und es bliebe unsichtbar, bis es einmal aus dem Bild war. */
  settle(id: number) { this.mesh.setVisibleAt(id, !!this.seen[id]); }
  /** Lage der Kamera merken; true, wenn sie neu ist */
  private moved(cam: THREE.Camera, at: number): boolean { const m = PV.multiplyMatrices(cam.projectionMatrix, cam.matrixWorldInverse).elements, { last } = this; let moved = false; for (let i = 0; i < 16; i++) if (last[at + i] !== m[i]) { last[at + i] = m[i]!; moved = true; } return moved; }
  /** Sichtbarkeit für diese Kamera nachführen; true, wenn sich die Liste änderte. Im Schattendurchgang ist `cam` die Lampe und `view` der Blick des Spielers */
  look(cam: THREE.Camera, view?: THREE.Camera): boolean {
    const { near, out, seen, mesh, live } = this, cast = view && this.cast, turned = !!cast && this.moved(view, 16); if (!this.moved(cam, 0) && !turned && !this.stale) return false;
    const planes = (cast || FR).setFromProjectionMatrix(PV, cam.coordinateSystem, cam.reversedDepth).planes; if (cast) cast.aim(view, LIGHT.setFromMatrixColumn(cam.matrixWorld, 2).negate()); let changed = false;
    if (this.stale) { this.stale = false; live.length = 0; for (let i = 0; i < this.cap; i++) if (near[i] && !out[i]) live.push(i); else if (seen[i]) { seen[i] = 0; mesh.setVisibleAt(i, false); changed = true; } }
    for (const i of live) {
      const on = this.spans[i * SPAN + 12]! > 0 ? this.boxIn(i * SPAN, planes, cast) : this.ballIn(i * 4, planes, cast); if (on !== seen[i]) { seen[i] = on; mesh.setVisibleAt(i, !!on); changed = true; }
    } return changed;
  }
  private ballIn(o: number, planes: THREE.Plane[], cast: CastFrustum | null | undefined): 0 | 1 {
    const { balls } = this, x = balls[o]!, y = balls[o + 1]!, z = balls[o + 2]!, r = balls[o + 3]!; for (let k = 0; k < 6; k++) { const p = planes[k]!, n = p.normal; if (n.x * x + n.y * y + n.z * z + p.constant < -r) return 0; }
    if (cast) { SP.center.set(x, y, z); SP.radius = r; if (!cast.reaches(SP)) return 0; } return 1;
  }
  private boxIn(o: number, planes: THREE.Plane[], cast: CastFrustum | null | undefined): 0 | 1 {
    const b = this.spans, x = b[o]!, y = b[o + 1]!, z = b[o + 2]!; for (let k = 0; k < 6; k++) { const p = planes[k]!, n = p.normal; if (n.x * x + n.y * y + n.z * z + p.constant < -extent(b, o, n.x, n.y, n.z)) return 0; }
    return cast && !cast.reachesBox(b, o) ? 0 : 1;
  }
  /** Vor dem Bild prüfen und eine geänderte Liste gleich hochladen */
  early(gl: THREE.WebGLRenderer, cam: THREE.Camera): boolean { if (!this.look(cam)) return false; const { mesh } = this; draw.onBeforeRender.call(mesh, gl, null as never, cam, mesh.geometry, mesh.material as THREE.Material, null as never); return true; }
}
