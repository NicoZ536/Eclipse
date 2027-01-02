/** Teile im Bild: was unter der Maus liegt, golden hervorgehoben, und kleine Bilder für die Liste. */
import * as THREE from 'three';
import type { PartRig } from '../../../../pack/motion/parts/play';
import { cutFor } from '../../../../pack/motion/parts/dress';
import { FlatMesh } from '../../../../render/figures/core/bonePalette';
import { wide } from '../../../../render/figures/core/slim';
import type { RiggedFigure } from '../../../../render/figures/figure';
import type { Kit } from '../../../game/kit';

type Skinned = THREE.SkinnedMesh; const a = new THREE.Vector3(), b = new THREE.Vector3(), c = new THREE.Vector3(), hit = new THREE.Vector3(), ray = new THREE.Ray(), inv = new THREE.Matrix4();
/** Punkte eines Netzes in seiner jetzigen Haltung, im Raum der Figur */
function posed(g: THREE.BufferGeometry, M: ArrayLike<number>): Float32Array {
  const P = g.getAttribute('position').array, B = g.getAttribute('skinIndex').array, W = g.getAttribute('skinWeight').array, unit = W instanceof Uint8Array ? 1 / 255 : 1 /* enges Format, figures/core/slim.ts */, n = P.length / 3, out = new Float32Array(n * 3);
  for (let i = 0; i < n; i++) { const x = P[i * 3]!, y = P[i * 3 + 1]!, z = P[i * 3 + 2]!; for (let k = 0; k < 4; k++) { const w = W[i * 4 + k]! * unit; if (!w) continue; const m = B[i * 4 + k]! * 12; out[i * 3]! += w * (M[m]! * x + M[m + 1]! * y + M[m + 2]! * z + M[m + 3]!); out[i * 3 + 1]! += w * (M[m + 4]! * x + M[m + 5]! * y + M[m + 6]! * z + M[m + 7]!); out[i * 3 + 2]! += w * (M[m + 8]! * x + M[m + 9]! * y + M[m + 10]! * z + M[m + 11]!); } } return out;
}
const bonesOf = (m: Skinned) => (m.skeleton as unknown as { boneMatrices: Float32Array }).boneMatrices;
/** erster Treffer eines Strahls (im Raum der Figur) auf Hautdreiecke */
function first(g: THREE.BufferGeometry, P: Float32Array, end: number): { t: number; far: number } | null { const ix = g.index!.array; let best = -1, far = Infinity; for (let t = 0; t < end; t += 3) { a.fromArray(P, ix[t]! * 3); b.fromArray(P, ix[t + 1]! * 3); c.fromArray(P, ix[t + 2]! * 3); if (!ray.intersectTriangle(a, b, c, true, hit)) continue; const d = hit.distanceToSquared(ray.origin); if (d < far) { far = d; best = t / 3; } } return best < 0 ? null : { t: best, far }; }

export class Touch {
  private glow = new Map<string, { mesh: FlatMesh; of: string }>(); private pictures = new Map<string, string>(); private plain: THREE.MeshLambertMaterial | null = null; private cache: { key: string; P: Float32Array } | null = null;
  constructor(private kit: Kit) {}
  private get layer() { return this.kit.view.layer('parts'); }
  /** Teil unter einem Strahl; `body` = der Leib selbst, null = daneben */
  under(fig: RiggedFigure, rig: PartRig, from: THREE.Ray): { id: string | null } | null {
    fig.root.updateWorldMatrix(true, false); ray.copy(from).applyMatrix4(inv.copy(fig.root.matrixWorld).invert()); const loose = rig.loose(), away = new Set(loose.map((l) => l.n)), g = rig.found.geometry, M = bonesOf(fig.mesh), key = `${g.id}|${this.kit.window.performance.now() >> 5}`; if (this.cache?.key !== key) this.cache = { key, P: posed(g, M) }; let best: { id: string | null } | null = null, far = Infinity;
    /* Auch der verdeckte Rest zählt: Gelöste Stücke liegen in einem eigenen Netz, darum überspringt der Leib ihre Dreiecke */ const { of, parts } = rig.found, P = this.cache.P, ix = g.index!.array; for (let t = 0; t < of.length; t++) { if (away.has(of[t]!)) continue; a.fromArray(P, ix[t * 3]! * 3); b.fromArray(P, ix[t * 3 + 1]! * 3); c.fromArray(P, ix[t * 3 + 2]! * 3); if (!ray.intersectTriangle(a, b, c, true, hit)) continue; const d = hit.distanceToSquared(ray.origin); if (d < far) { far = d; best = { id: of[t]! < 0 ? null : parts[of[t]!]!.id }; } }
    for (const l of loose) { if (!l.mesh.visible) continue; const q = first(l.mesh.geometry, posed(l.mesh.geometry, bonesOf(l.mesh)), (l.mesh.geometry.userData.body as number | undefined) ?? l.mesh.geometry.index!.count); if (q && q.far < far) { far = q.far; best = { id: l.id ?? parts[l.n]!.id }; } } return best;
  }
  /** Hebt Teile hervor: das gewählte kräftig, das unter der Maus schwach */
  show(fig: RiggedFigure | null, rig: PartRig | null, want: readonly { id: string; k: number }[]) {
    const keep = new Set<string>(); if (fig && rig) for (const { id, k } of want) {
      const n = rig.index(id), piece = rig.loose().find((l) => (n >= 0 ? l.n === n && l.id === null : l.id === id)), g = piece ? piece.mesh.geometry : n >= 0 ? cutFor(rig.found, [n]).pieces.get(n)! : null; if (!g || (piece && !piece.mesh.visible)) continue; const skel = (piece?.mesh ?? fig.mesh).skeleton, of = `${g.uuid}|${skel.uuid}`; let x = this.glow.get(id); if (x && x.of !== of) { this.drop(id); x = undefined; }
      if (!x) { const mat = new THREE.MeshBasicMaterial({ color: 0xf2c766, transparent: true, depthTest: false, depthWrite: false }), mesh = new FlatMesh(g, mat).bindTo(skel as never, fig.root, new THREE.Sphere(new THREE.Vector3(), 1e6)); mesh.frustumCulled = false; mesh.renderOrder = 2; mesh.onBeforeRender = () => g.setDrawRange(0, (g.userData.body as number | undefined) ?? Infinity); mesh.onAfterRender = () => g.setDrawRange(0, Infinity); this.layer.add(mesh); this.glow.set(id, (x = { mesh, of })); }
      (x.mesh.material as THREE.MeshBasicMaterial).opacity = k; keep.add(id);
    } for (const id of [...this.glow.keys()]) if (!keep.has(id)) this.drop(id);
  }
  private drop(id: string) { const x = this.glow.get(id); if (!x) return; x.mesh.removeFromParent(); (x.mesh.material as THREE.Material).dispose(); this.glow.delete(id); }
  /** Bild eines Teils, allein vor dunklem Grund, von schräg vorn */
  picture(rig: PartRig, id: string): string | null {
    const n = rig.index(id); if (n < 0) return null; const key = `${rig.found.geometry.uuid}|${id}`, had = this.pictures.get(key); if (had) return had; const g = wide(cutFor(rig.found, [n]).pieces.get(n)!), S = 88, gl = this.kit.parts.gl as THREE.WebGLRenderer, scene = new THREE.Scene(), mat = (this.plain ??= new THREE.MeshLambertMaterial({ vertexColors: true, side: THREE.DoubleSide })), mesh = new THREE.Mesh(g, mat), sun = new THREE.DirectionalLight('#fff3e0', 2.6), box = new THREE.Box3(), P = g.getAttribute('position'), v = new THREE.Vector3(); for (let i = 0; i < P.count; i++) box.expandByPoint(v.fromBufferAttribute(P, i));
    const mid = box.getCenter(new THREE.Vector3()), r = Math.max(0.03, box.getSize(new THREE.Vector3()).length() / 2), cam = new THREE.OrthographicCamera(-r, r, r, -r, 0.01, r * 8), behind = mid.z < -0.03; mesh.frustumCulled = false; sun.position.set(1.5, 2.5, behind ? -2 : 2); scene.add(mesh, sun, new THREE.HemisphereLight('#dfe6ff', '#6a5a4a', 1.9)); cam.position.copy(mid).add(new THREE.Vector3(0.55, 0.35, behind ? -1 : 1).normalize().multiplyScalar(r * 4)); cam.lookAt(mid);
    const rt = new THREE.WebGLRenderTarget(S * 2, S * 2), px = new Uint8Array(S * S * 16), was = gl.getRenderTarget(), clear = gl.getClearColor(new THREE.Color()), alpha = gl.getClearAlpha(), tone = gl.toneMapping, range = g.drawRange.count; g.setDrawRange(0, (g.userData.body as number | undefined) ?? Infinity); try { gl.setRenderTarget(rt); gl.setClearColor('#000000', 0); gl.toneMapping = THREE.NoToneMapping; gl.clear(); gl.render(scene, cam); gl.readRenderTargetPixels(rt, 0, 0, S * 2, S * 2, px); } finally { gl.setRenderTarget(was); gl.setClearColor(clear, alpha); gl.toneMapping = tone; g.setDrawRange(0, range); rt.dispose(); } /* Noch leer: Der Grafiktreiber war mit dem Material nicht fertig. Dann kommt das Bild beim nächsten Mal. */ if (!px.some((x, i) => i % 4 === 3 && x > 0)) return null;
    const doc = this.kit.window.document, c2 = doc.createElement('canvas'); c2.width = c2.height = S; const x = c2.getContext('2d')!, img = x.createImageData(S, S); for (let i = 0; i < S; i++) for (let j = 0; j < S; j++) { const o = ((S - 1 - i) * S + j) * 4, sum = [0, 0, 0, 0]; for (const [p, q] of [[0, 0], [1, 0], [0, 1], [1, 1]] as const) { const e = ((i * 2 + q) * S * 2 + j * 2 + p) * 4; for (let k = 0; k < 4; k++) sum[k]! += px[e + k]!; } const w = sum[3]! / 1020 || 1; for (let k = 0; k < 3; k++) img.data[o + k] = 255 * Math.min(1, sum[k]! / 1020 / w) ** (1 / 2.2); img.data[o + 3] = sum[3]! / 4; } x.putImageData(img, 0, 0); const out = c2.toDataURL('image/webp', 0.85); if (this.pictures.size > 400) this.pictures.clear(); this.pictures.set(key, out); return out;
  }
  clear() { for (const id of [...this.glow.keys()]) this.drop(id); this.cache = null; }
}
