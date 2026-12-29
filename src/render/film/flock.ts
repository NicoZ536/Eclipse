/**
 * Viele gleiche Stücke eines Schauplatzes (Gras, Ähren, Steine) in einem einzigen Zeichenaufruf. Vor jedem Bild kommen nur die in den Puffer, die im Bild liegen;
 * hochgeladen wird nur eine geänderte Auswahl. Früher war jedes Feld des Bodens ein eigenes Netz und damit ein eigener Aufruf.
 */
import * as THREE from 'three';

const PV = new THREE.Matrix4(), INV = new THREE.Matrix4(), FR = new THREE.Frustum(), /** Spielraum für Wind, m */ WIND = 0.4;
export class Flock {
  readonly mesh: THREE.InstancedMesh; private all: Float32Array; private balls: Float32Array; private shown: Uint16Array | Uint32Array; private n = -1;
  constructor(g: THREE.BufferGeometry, mat: THREE.Material, at: readonly THREE.Matrix4[]) {
    const count = at.length; this.all = new Float32Array(count * 16); this.balls = new Float32Array(count * 4); this.shown = count > 65535 ? new Uint32Array(count) : new Uint16Array(count); if (!g.boundingSphere) g.computeBoundingSphere(); const s = new THREE.Sphere();
    at.forEach((m, i) => { m.toArray(this.all, i * 16); s.copy(g.boundingSphere!).applyMatrix4(m); this.balls.set([s.center.x, s.center.y, s.center.z, s.radius + WIND], i * 4); });
    const m = (this.mesh = new THREE.InstancedMesh(g, mat, count)); m.instanceMatrix.setUsage(THREE.DynamicDrawUsage); m.instanceMatrix.array.set(this.all); m.frustumCulled = false; m.receiveShadow = true;
  }
  /** Auswahl für diese Kamera; ruht, solange das Netz oder eine Gruppe darüber verborgen ist */
  look(cam: THREE.Camera) {
    const { mesh, balls, shown, all } = this; for (let o: THREE.Object3D | null = mesh.parent; o; o = o.parent) if (!o.visible) return;
    mesh.updateWorldMatrix(true, false); FR.setFromProjectionMatrix(PV.multiplyMatrices(cam.projectionMatrix, cam.matrixWorldInverse), cam.coordinateSystem, cam.reversedDepth); INV.copy(mesh.matrixWorld).invert(); for (const p of FR.planes) p.applyMatrix4(INV);
    let n = 0, same = true; for (let i = 0, o = 0; i < balls.length / 4; i++, o += 4) {
      const x = balls[o]!, y = balls[o + 1]!, z = balls[o + 2]!, r = -balls[o + 3]!; let on = true; for (let k = 0; k < 6; k++) { const p = FR.planes[k]!, q = p.normal; if (q.x * x + q.y * y + q.z * z + p.constant < r) { on = false; break; } }
      if (!on) continue; if (n >= this.n || shown[n] !== i) { same = false; shown[n] = i; } n++;
    }
    if (same && n === this.n) return; this.n = n; const to = mesh.instanceMatrix, a = to.array as Float32Array; for (let j = 0; j < n; j++) { const q = shown[j]! * 16, w = j * 16; for (let e = 0; e < 16; e++) a[w + e] = all[q + e]!; }
    mesh.count = n; mesh.visible = n > 0; to.clearUpdateRanges(); to.addUpdateRange(0, n * 16); to.needsUpdate = true;
  }
  dispose() { this.mesh.dispose(); }
}
