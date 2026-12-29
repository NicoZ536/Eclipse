/** Bewegliches Tuch für den Film: ein Netz aus Reihen, dessen Punkte die Einstellung in jedem Bild selbst legt (Decke, Papier). Farbe und Tusche wie jedes andere Ding der Bühne. */
import * as THREE from 'three';
import { Geo, type Paint } from '../../geo/Geo';
import { Part } from '../../geo/Part';
import type { FilmStage } from '../stage';

export class Sheet {
  readonly mesh: THREE.Mesh; private at: Float32Array; private n: Float32Array; private own: Uint16Array; private grid: Float32Array; private norm: Float32Array;
  /** `w`, `d`: Maße in m (für den Strich) · `paint(v)`: Farbe je Reihe, 0 = Anfang, 1 = Ende */
  constructor(st: FilmStage, parent: THREE.Object3D, readonly nu: number, readonly nv: number, w: number, d: number, paint: (v: number) => Paint) {
    const g = new Geo(7), sx = w / nu, sz = d / nv; for (let j = 0; j < nv; j++) { const p = new Part(); for (const q of [j, j + 1]) for (let i = 0; i <= nu; i++) p.vert(i * sx, 0, q * sz); for (let i = 0; i < nu; i++) p.quad(i, i + nu + 1, i + nu + 2, i + 1); g.add(p, { ...paint((j + 0.5) / nv), smooth: true, noAo: true, vary: 0.04 }); }
    const geo = g.build(false), pos = geo.getAttribute('position'); this.at = pos.array as Float32Array; (pos as THREE.BufferAttribute).setUsage(THREE.DynamicDrawUsage); this.own = new Uint16Array(pos.count); for (let i = 0; i < pos.count; i++) this.own[i] = Math.round(pos.getX(i) / sx) + Math.round(pos.getZ(i) / sz) * (nu + 1);
    this.n = new Float32Array(pos.count * 3); geo.setAttribute('normal', new THREE.BufferAttribute(this.n, 3).setUsage(THREE.DynamicDrawUsage)); const N = (nu + 1) * (nv + 1) * 3; this.grid = new Float32Array(N); this.norm = new Float32Array(N); this.mesh = st.mesh(geo, parent); this.mesh.frustumCulled = false;
  }
  /** Alle Punkte neu legen: `fn(u, v, out)` mit u quer und v längs, je 0..1 */
  shape(fn: (u: number, v: number, o: THREE.Vector3) => void) {
    const { nu, nv, grid: G, norm: N } = this, o = new THREE.Vector3(), W = nu + 1; for (let j = 0; j <= nv; j++) for (let i = 0; i <= nu; i++) { fn(i / nu, j / nv, o); o.toArray(G, (j * W + i) * 3); }
    for (let j = 0; j <= nv; j++) for (let i = 0; i <= nu; i++) { const a = (j * W + Math.max(0, i - 1)) * 3, b = (j * W + Math.min(nu, i + 1)) * 3, c = (Math.max(0, j - 1) * W + i) * 3, d = (Math.min(nv, j + 1) * W + i) * 3, ux = G[b]! - G[a]!, uy = G[b + 1]! - G[a + 1]!, uz = G[b + 2]! - G[a + 2]!, vx = G[d]! - G[c]!, vy = G[d + 1]! - G[c + 1]!, vz = G[d + 2]! - G[c + 2]!, x = vy * uz - vz * uy, y = vz * ux - vx * uz, z = vx * uy - vy * ux, l = Math.hypot(x, y, z) || 1, q = (j * W + i) * 3; N[q] = x / l; N[q + 1] = y / l; N[q + 2] = z / l; }
    for (let i = 0; i < this.own.length; i++) { const q = this.own[i]! * 3; for (let k = 0; k < 3; k++) { this.at[i * 3 + k] = G[q + k]!; this.n[i * 3 + k] = N[q + k]!; } } const a = this.mesh.geometry.attributes; a.position!.needsUpdate = a.normal!.needsUpdate = true;
  }
}

/** Höhenfeld aus Figuren: wie hoch liegt ein Tuch über ihnen? Aus den gestellten Netzen gemessen und zu weichen Hängen geglättet. */
export class Drape {
  private h: Float32Array; constructor(readonly x0: number, readonly z0: number, readonly cell: number, readonly nx: number, readonly nz: number) { this.h = new Float32Array(nx * nz); }
  /** `skip`: Knochen, die herausschauen (Kopf, Ohren) */
  add(fig: { S: { p: THREE.Vector3[]; q: THREE.Quaternion[]; s: ArrayLike<number> }; root: THREE.Object3D; model: { geometry: THREE.BufferGeometry; solid?: THREE.BufferGeometry; rig: { pos: ArrayLike<number>; names: string[] } } }, skip: RegExp) {
    const g = fig.model.solid ?? fig.model.geometry, at = g.getAttribute('position'), ix = g.getAttribute('skinIndex'), wt = g.getAttribute('skinWeight'), { pos, names } = fig.model.rig, off = names.map((n) => skip.test(n)), v = new THREE.Vector3(), o = new THREE.Vector3(); fig.root.updateMatrixWorld(true);
    for (let i = 0; i < at.count; i++) { let out = 0; o.set(0, 0, 0); for (let k = 0; k < 4; k++) { const b = ix.getComponent(i, k), w = wt.getComponent(i, k); if (!w) continue; if (off[b]) out += w; o.addScaledVector(v.set(at.getX(i) - pos[b * 3]!, at.getY(i) - pos[b * 3 + 1]!, at.getZ(i) - pos[b * 3 + 2]!).multiplyScalar(fig.S.s[b] ?? 1).applyQuaternion(fig.S.q[b]!).add(fig.S.p[b]!), w); } if (out > 0.02) continue; o.applyMatrix4(fig.root.matrixWorld);
      const a = Math.round((o.x - this.x0) / this.cell), c = Math.round((o.z - this.z0) / this.cell); for (let dz = -1; dz <= 1; dz++) for (let dx = -1; dx <= 1; dx++) { const X = a + dx, Z = c + dz; if (X >= 0 && Z >= 0 && X < this.nx && Z < this.nz) { const q = Z * this.nx + X; this.h[q] = Math.max(this.h[q]!, o.y); } } }
    return this;
  }
  /** Tuch spannt sich: Es fällt höchstens mit `slope` ab, danach runden sich die Kanten */
  settle(slope: number, rounds = 3) {
    const { nx, nz, h, cell } = this, d = slope * cell; for (let n = 0; n < 2; n++) for (const dir of [1, -1]) for (let a = 0; a < nx * nz; a++) { const q = dir > 0 ? a : nx * nz - 1 - a, x = q % nx, z = (q / nx) | 0, u = x - dir, w = z - dir; let m = h[q]!; if (u >= 0 && u < nx) m = Math.max(m, h[z * nx + u]! - d); if (w >= 0 && w < nz) { m = Math.max(m, h[w * nx + x]! - d); if (u >= 0 && u < nx) m = Math.max(m, h[w * nx + u]! - d * 1.41); if (x + dir >= 0 && x + dir < nx) m = Math.max(m, h[w * nx + x + dir]! - d * 1.41); } h[q] = m; }
    const low = h.slice(); for (let n = 0; n < rounds; n++) { const s = h.slice(); for (let z = 1; z < nz - 1; z++) for (let x = 1; x < nx - 1; x++) { const q = z * nx + x; h[q] = Math.max(low[q]!, (s[q]! * 2 + s[q - 1]! + s[q + 1]! + s[q - nx]! + s[q + nx]!) / 6); } } return this;
  }
  at(x: number, z: number): number { const { nx, nz, h } = this, a = Math.min(nx - 1.001, Math.max(0, (x - this.x0) / this.cell)), c = Math.min(nz - 1.001, Math.max(0, (z - this.z0) / this.cell)), i = a | 0, j = c | 0, u = a - i, w = c - j, q = j * nx + i; return (h[q]! * (1 - u) + h[q + 1]! * u) * (1 - w) + (h[q + nx]! * (1 - u) + h[q + nx + 1]! * u) * w; }
}
