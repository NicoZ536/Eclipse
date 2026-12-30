/**
 * Netze der gelösten Stücke: Der Körper trägt eine geschlossene Fassung ohne sie, jedes Stück zeichnet sich selbst mit dem Material der Figur. Dazu ausgetauschte und zusätzliche Teile.
 * Solange kein Stück gelöst ist, trägt die Figur ihre gewöhnlichen Netze.
 */
import * as THREE from 'three';
import { FlatMesh, FlatSkeleton } from '../../../render/figures/core/bonePalette';
import { shadowGeometry } from '../../../render/figures/core/shadow';
import type { RiggedFigure } from '../../../render/figures/figure';
import type { PartLook } from '../../shape/parts';
import { type Cut, cutOut } from './cut';
import type { FoundPart, Parted } from './find';
import { type Frame, alike, matrixOf, ofRel, under } from './frame';

/** Innenteile der Figur, die der Tausch der Netze braucht. Eine Umbenennung dort fällt im Test `pack.parts.test.ts` auf. */
interface Body { skel: { boneMatrices: Float32Array }; shadow: THREE.SkinnedMesh | null; pre: THREE.SkinnedMesh | null; lent: THREE.BufferGeometry | null; lend(g: THREE.BufferGeometry | null): void; unmix(): void }
const cuts = new WeakMap<Parted, Map<string, Cut>>(), KEEP = 8, a = new THREE.Matrix4(), b = new THREE.Matrix4(), c = new THREE.Matrix4(), ONE = new THREE.Matrix4();
/** Schnitt derselben Stücke am selben Netz; mehrere Figuren teilen ihn sich */
export function cutFor(l: Parted, ids: readonly number[]): Cut { let by = cuts.get(l); if (!by) cuts.set(l, (by = new Map())); const key = [...ids].sort((x, y) => x - y).join(); let x = by.get(key); if (!x) { x = cutOut(l, ids); if (by.size >= KEEP) by.delete(by.keys().next().value!); by.set(key, x); } return x; }
/** zwölf Zahlen je Knochen, zeilenweise */
const load = (m: THREE.Matrix4, l: ArrayLike<number>, i: number) => m.set(l[i]!, l[i + 1]!, l[i + 2]!, l[i + 3]!, l[i + 4]!, l[i + 5]!, l[i + 6]!, l[i + 7]!, l[i + 8]!, l[i + 9]!, l[i + 10]!, l[i + 11]!, 0, 0, 0, 1), store = (m: THREE.Matrix4, l: Float32Array, i: number) => { const e = m.elements; l[i] = e[0]!; l[i + 1] = e[4]!; l[i + 2] = e[8]!; l[i + 3] = e[12]!; l[i + 4] = e[1]!; l[i + 5] = e[5]!; l[i + 6] = e[9]!; l[i + 7] = e[13]!; l[i + 8] = e[2]!; l[i + 9] = e[6]!; l[i + 10] = e[10]!; l[i + 11] = e[14]!; };

/** Ein eigenes Netz am Material der Figur */
class Piece {
  readonly mesh: FlatMesh; readonly shade: FlatMesh | null = null; private skel: FlatSkeleton; hidden = false; /** Weg gegen die gewöhnliche Lage */ readonly move = new THREE.Matrix4(); /** Stoff in der Haltung, in der er gelöst wurde */ private still: { m: Float32Array; w: number } | null = null; private freed = false; private dt = 0;
  constructor(private fig: RiggedFigure, g: THREE.BufferGeometry, /** Knochen der Figur je eigenem Knochen; leer = einer für alles */ private bones: readonly number[], private anchor: number) {
    this.skel = new FlatSkeleton(Math.max(1, bones.length)); const bound = new THREE.Sphere(new THREE.Vector3(), 1e6), F = fig as unknown as Body, main = fig.mesh; this.mesh = new FlatMesh(g, fig.mat.material).bindTo(this.skel, fig.root, bound); this.mesh.receiveShadow = main.receiveShadow; this.mesh.castShadow = false; this.mesh.frustumCulled = false; this.mesh.renderOrder = main.renderOrder; this.mesh.userData.part = true;
    /* Die Tuschehülle zeigt sich wie am Körper nur bei farbigem Umriss */ const line = fig.mat.u.uLine.value as THREE.Vector4, always = !!fig.mat.kit.rim || !!fig.model.ghost || !!fig.model.rim; this.mesh.onBeforeRender = () => g.setDrawRange(0, always || line.w > 0.03 ? Infinity : (g.userData.body as number | undefined) ?? Infinity); this.mesh.onAfterRender = () => g.setDrawRange(0, Infinity);
    if (F.shadow) { const s = (this.shade = new FlatMesh(shadowGeometry(g, fig.model.height, 34), F.shadow.material as THREE.Material).bindTo(this.skel, fig.root, bound)); s.customDepthMaterial = F.shadow.customDepthMaterial; s.castShadow = true; s.frustumCulled = false; }
  }
  free(on: boolean, dt: number) { this.freed = on; this.dt = dt; }
  /** übernimmt die fertigen Knochen der Figur */
  pull() {
    const { fig, bones, skel, move } = this, from = (fig as unknown as Body).skel.boneMatrices, to = skel.boneMatrices as Float32Array, seen = fig.mesh.visible && !this.hidden; this.mesh.visible = seen; if (this.shade) { const s = (fig as unknown as Body).shadow!; this.shade.visible = seen && s.visible; this.shade.castShadow = s.castShadow; }
    if (!bones.length) { store(move, to, 0); skel.touch(); return; } const same = move.equals(ONE), soft = bones.some((x) => x !== this.anchor);
    /* Gelöster Stoff behält die Falten, die er beim Lösen hatte; kommt er zurück, fällt er weich wieder in seine Bewegung */ if (soft && (this.freed || this.still)) { load(a, from, this.anchor * 12).invert(); if (this.freed && !this.still) { const m = new Float32Array(bones.length * 12); bones.forEach((x, i) => store(b.multiplyMatrices(a, load(c, from, x * 12)), m, i * 12)); this.still = { m, w: 1 }; } if (this.still) { this.still.w = this.freed ? 1 : Math.max(0, this.still.w - this.dt / 0.25); if (this.still.w <= 0) this.still = null; } }
    bones.forEach((x, i) => { if (this.still) { load(a, from, this.anchor * 12).multiply(load(b, this.still.m, i * 12)); if (this.still.w < 1) { load(b, from, x * 12); const k = this.still.w, p = a.elements, r = b.elements; for (let n = 0; n < 16; n++) p[n] = r[n]! + (p[n]! - r[n]!) * k; } store(same ? a : c.multiplyMatrices(move, a), to, i * 12); return; } if (same) { for (let n = 0; n < 12; n++) to[i * 12 + n] = from[x * 12 + n]!; return; } store(c.multiplyMatrices(move, load(a, from, x * 12)), to, i * 12); }); skel.touch();
  }
  dispose() { this.mesh.removeFromParent(); this.shade?.removeFromParent(); this.skel.dispose(); }
}
/** Netz eines Stücks auf seine eigenen, wenigen Knochen umgeschrieben */
const slim = new WeakMap<THREE.BufferGeometry, { g: THREE.BufferGeometry; bones: number[] }>();
function slimmed(g: THREE.BufferGeometry): { g: THREE.BufferGeometry; bones: number[] } { let x = slim.get(g); if (x) return x; const I = g.getAttribute('skinIndex'), W = g.getAttribute('skinWeight'), bones: number[] = [], at = new Map<number, number>(), out = g.clone(), J = new Uint8Array(I.count * 4); for (let i = 0; i < I.count; i++) for (let k = 0; k < 4; k++) { if (W.getComponent(i, k) <= 0) continue; const n = I.getComponent(i, k); let to = at.get(n); if (to === undefined) { at.set(n, (to = bones.length)); bones.push(n); } J[i * 4 + k] = to; } out.setAttribute('skinIndex', new THREE.BufferAttribute(J, 4)); out.userData.body = g.userData.body; slim.set(g, (x = { g: out, bones })); return x; }

export class Dress {
  private worn = ''; private cut: Cut | null = null; private pieces = new Map<number, Piece>(); private others = new Map<string, { from: string; piece: Piece | null; seen: boolean }>();
  constructor(private fig: RiggedFigure, private found: Parted) {}
  /** Diese Stücke tragen eigene Netze. */
  set(list: readonly number[]) {
    const key = [...list].sort((x, y) => x - y).join(); for (const o of this.others.values()) o.seen = false; if (key === this.worn) return; const F = this.fig as unknown as Body, m = this.fig.model; for (const [n, p] of this.pieces) if (!list.includes(n)) { p.dispose(); this.pieces.delete(n); }
    this.worn = key; this.cut = list.length ? cutFor(this.found, list) : null; const body = this.cut?.body ?? null; F.unmix(); F.lend(body); this.fig.mesh.geometry = body ?? m.geometry; if (F.pre) F.pre.geometry = body ?? m.geometry; if (F.shadow) F.shadow.geometry = shadowGeometry(body ?? m.solid ?? m.geometry, m.height, m.solid ? 20 : 34);
    for (const n of list) { const g = this.cut!.pieces.get(n)!, had = this.pieces.get(n); had?.dispose(); const s = slimmed(g); this.pieces.set(n, new Piece(this.fig, s.g, s.bones, this.fig.S.rig.id(this.found.parts[n]!.bone))); }
  }
  put(n: number, home: Frame, now: Frame, hidden: boolean, free: boolean, dt: number) { const p = this.pieces.get(n); if (!p) return; if (alike(home, now)) p.move.identity(); else p.move.multiplyMatrices(matrixOf(now, a), matrixOf(home, b).invert()); p.hidden = hidden; p.free(free, dt); }
  /** Fremdes Modell unter einem Namen; es erscheint, sobald seine Datei da ist */
  private other(id: string, from: string): Piece | null { let o = this.others.get(id); if (o && o.from !== from) { o.piece?.dispose(); this.others.delete(id); o = undefined; } if (!o) { const fresh = { from, piece: null as Piece | null, seen: true }; this.others.set(id, (o = fresh)); void import('./models').then((m) => m.modelOf(from)).then((g) => { if (this.others.get(id) === fresh) fresh.piece = new Piece(this.fig, g, [], 0); }, (e: unknown) => console.warn('Teil einer Figur:', from, e instanceof Error ? e.message : e)); } o.seen = true; return o.piece; }
  putExtra(id: string, from: string, now: Frame, hidden: boolean) { const p = this.other(`x|${id}`, from); if (!p) return; matrixOf(now, p.move); p.hidden = hidden; }
  putSwap(part: FoundPart, l: PartLook, now: Frame, hidden: boolean) { const p = this.other(`s|${part.id}`, l.swap!); if (!p) return; matrixOf(l.fit ? under(now, ofRel(l.fit)) : now, p.move); p.hidden = hidden; }
  /** gelöste Stücke mit Nummer und Netz; fremde Modelle mit ihrem Namen */ loose(): { n: number; id: string | null; mesh: FlatMesh }[] { return [...[...this.pieces].map(([n, p]) => ({ n, id: null, mesh: p.mesh })), ...[...this.others].flatMap(([k, o]) => (o.piece ? [{ n: -1, id: k.slice(2), mesh: o.piece.mesh }] : []))]; }
  finish() { for (const p of this.pieces.values()) p.pull(); for (const [id, o] of this.others) { if (!o.seen) { o.piece?.dispose(); this.others.delete(id); } else o.piece?.pull(); } }
  /** alles wieder wie im Spiel */ clear() { if (!this.worn && !this.others.size) return; for (const o of this.others.values()) o.piece?.dispose(); this.others.clear(); if (this.worn) this.set([]); }
}
