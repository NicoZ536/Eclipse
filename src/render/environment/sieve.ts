import * as THREE from 'three';

const PV = new THREE.Matrix4(), M = new THREE.Matrix4(), FR = new THREE.Frustum(), SP = new THREE.Sphere(), draw = THREE.BatchedMesh.prototype;
/**
 * Sichtprüfung für einen Stapel ruhender Dinge. Three.js prüft jedes Ding in jedem Bild neu und lädt danach die ganze Liste hoch. Hier liegen die Hüllkugeln
 * fertig im Weltraum, geprüft wird nur bei neuer Kameralage, und hochgeladen nur, wenn wirklich etwas hinzukam oder wegfiel. Gezeichnet wird genau dasselbe.
 */
export class Sieve {
  /** in Reichweite, einzeln gezeichnet (offenes Sichtfenster), gerade sichtbar */ private near: Uint8Array; private out: Uint8Array; private seen: Uint8Array; private balls: Float64Array; private last = new Float64Array(16); private stale = true; /** was überhaupt in Frage kommt: nur dies wird bei neuer Kameralage geprüft */ private live: number[] = [];
  constructor(readonly mesh: THREE.BatchedMesh, readonly cap: number) {
    this.near = new Uint8Array(cap); this.out = new Uint8Array(cap); this.seen = new Uint8Array(cap); this.balls = new Float64Array(cap * 4); mesh.sortObjects = mesh.perObjectFrustumCulled = mesh.frustumCulled = false;
    mesh.onBeforeRender = (gl, scene, cam, geo, mat, group) => { this.look(cam); draw.onBeforeRender.call(mesh, gl, scene, cam, geo, mat, group); };
    mesh.onBeforeShadow = (gl, scene, cam, light, geo, mat, group) => { this.look(light); draw.onBeforeShadow.call(mesh, gl, scene, cam, light, geo, mat, group); };
  }
  /** Ding mit fertiger Lage aufnehmen, zunächst außer Reichweite */
  add(id: number, geometry: number) { this.mesh.getMatrixAt(id, M); this.mesh.getBoundingSphereAt(geometry, SP)!.applyMatrix4(M); const b = this.balls, o = id * 4; b[o] = SP.center.x; b[o + 1] = SP.center.y; b[o + 2] = SP.center.z; b[o + 3] = SP.radius; this.mesh.setVisibleAt(id, false); }
  reach(id: number, on: boolean) { this.near[id] = on ? 1 : 0; this.stale = true; }
  lift(id: number, out: boolean) { this.out[id] = out ? 1 : 0; this.stale = true; }
  /** Sichtbarkeit für diese Kamera nachführen; true, wenn sich die Liste änderte */
  look(cam: THREE.Camera): boolean {
    const m = PV.multiplyMatrices(cam.projectionMatrix, cam.matrixWorldInverse).elements, { last, near, out, seen, balls, mesh } = this; let same = !this.stale; for (let i = 0; i < 16; i++) if (last[i] !== m[i]) { last[i] = m[i]!; same = false; } if (same) return false;
    const planes = FR.setFromProjectionMatrix(PV, cam.coordinateSystem, cam.reversedDepth).planes, { live } = this; let changed = false;
    if (this.stale) { this.stale = false; live.length = 0; for (let i = 0; i < this.cap; i++) if (near[i] && !out[i]) live.push(i); else if (seen[i]) { seen[i] = 0; mesh.setVisibleAt(i, false); changed = true; } }
    for (const i of live) {
      const o = i * 4, x = balls[o]!, y = balls[o + 1]!, z = balls[o + 2]!, r = -balls[o + 3]!; let on = 1; for (let k = 0; k < 6; k++) { const p = planes[k]!, n = p.normal; if (n.x * x + n.y * y + n.z * z + p.constant < r) { on = 0; break; } }
      if (on !== seen[i]) { seen[i] = on; mesh.setVisibleAt(i, !!on); changed = true; }
    } return changed;
  }
  /** Vor dem Bild prüfen und eine geänderte Liste gleich hochladen */
  early(gl: THREE.WebGLRenderer, cam: THREE.Camera): boolean { if (!this.look(cam)) return false; const { mesh } = this; draw.onBeforeRender.call(mesh, gl, null as never, cam, mesh.geometry, mesh.material as THREE.Material, null as never); return true; }
}
