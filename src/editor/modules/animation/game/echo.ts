/** Hilfen im Bild: Geisterbilder der Haltung davor und danach, die Bahn eines Gelenks und Punkte an den weiteren gewählten Knochen. */
import * as THREE from 'three';
import type { Kit } from '../../../game/kit';
import type { ClipDoc } from '../../../../pack/shape/clips';
import { FlatMesh, FlatSkeleton } from '../../../../render/figures/core/bonePalette';
import type { RiggedFigure } from '../../../../render/figures/figure';
import { Bench, type Reel } from './sampler';

const LAYER = 'animation-echo', BEFORE = 0x5aa9ff, AFTER = 0xff9a4d;
interface Ghost { mesh: FlatMesh; pre: FlatMesh; skel: FlatSkeleton; root: THREE.Group }
export class Echo {
  ghosts = false; trail = false; private bench: Bench | null = null; private made: { of: THREE.BufferGeometry; l: Ghost[] } | null = null; private line: THREE.Line | null = null; private dots: THREE.InstancedMesh | null = null; private picks: THREE.InstancedMesh | null = null; private drawn = ''; private traced = ''; private at = 0; private docs = new WeakMap<object, number>(); private n = 0;
  constructor(private kit: Kit) {}
  private idOf(d: ClipDoc | null) { if (!d) return 0; let i = this.docs.get(d); if (!i) this.docs.set(d, (i = ++this.n)); return i; }

  /** nach jedem Bild. `beats`: Zeiten der Haltungen in der Uhr des Clips, `u` die jetzige */
  update(o: { fig: RiggedFigure; reel: Reel | null; doc: ClipDoc | null; beats: readonly number[]; u: number; bone: string | null; more: readonly string[]; loop: boolean } | null) {
    if (!o) return this.clear(); const { fig, reel } = o; this.marks(o.fig, o.more); if (!reel || (!this.ghosts && !this.trail)) { this.hide(this.ghosts, this.trail); if (!reel) return; } if (this.bench?.S.rig !== fig.S.rig) { this.bench = new Bench(fig.S.rig); this.drawn = this.traced = ''; }
    if (this.ghosts) { const eps = 0.012 * (reel.u[reel.u.length - 1] ?? 1), before = [...o.beats].reverse().find((t) => t < o.u - eps), after = o.beats.find((t) => t > o.u + eps), key = `${this.idOf(o.doc)}|${before}|${after}`; if (key !== this.drawn) { this.drawn = key; this.paint(fig, reel, o.doc, [before, after]); } for (const g of this.made?.l ?? []) this.follow(g, fig); } else this.hide(false, true);
    if (this.trail && o.bone && reel) { const key = `${this.idOf(o.doc)}|${o.bone}|${o.beats.length}`, now = performance.now(); if (key !== this.traced && now - this.at > 90) { this.traced = key; this.at = now; this.trace(fig, reel, o.doc, o.bone, o.beats); } if (this.line && this.dots) for (const x of [this.line, this.dots]) { x.visible = true; x.matrixAutoUpdate = false; x.matrix.copy(fig.root.matrixWorld); x.matrixWorldNeedsUpdate = true; } } else this.hide(true, false);
  }
  private follow(g: Ghost, fig: RiggedFigure) { g.root.matrixAutoUpdate = false; g.root.matrix.copy(fig.root.matrix); g.root.matrixWorldNeedsUpdate = true; if (g.root.parent !== fig.root.parent) fig.root.parent?.add(g.root); }
  private hide(ghosts: boolean, trail: boolean) { if (!ghosts && this.made) { for (const g of this.made.l) { g.root.visible = false; g.root.removeFromParent(); } this.drawn = ''; } if (!trail) { if (this.line) this.line.visible = false; if (this.dots) this.dots.visible = false; this.traced = ''; } }
  /** Zwei Figuren aus demselben Netz an eigenen Skeletten: erst Tiefe, dann Farbe, so scheint nichts Inneres durch */
  private build(fig: RiggedFigure): Ghost[] {
    const g = fig.mesh.geometry; if (this.made?.of === g) return this.made.l; this.drop(); const l = [BEFORE, AFTER].map((color, i): Ghost => { const skel = new FlatSkeleton(fig.S.n), root = new THREE.Group(), bound = fig.mesh.boundingSphere ?? new THREE.Sphere(new THREE.Vector3(0, 1, 0), 3), pre = new FlatMesh(g, new THREE.MeshBasicMaterial({ colorWrite: false, transparent: true })).bindTo(skel, root, bound), mesh = new FlatMesh(g, new THREE.MeshBasicMaterial({ color, transparent: true, opacity: 0.3, depthWrite: false })).bindTo(skel, root, bound); pre.renderOrder = 6 + i * 2; mesh.renderOrder = 7 + i * 2; pre.castShadow = mesh.castShadow = false; return { mesh, pre, skel, root }; }); this.made = { of: g, l }; return l;
  }
  private paint(fig: RiggedFigure, reel: Reel, doc: ClipDoc | null, at: (number | undefined)[]) { const l = this.build(fig); at.forEach((u, i) => { const g = l[i]!; g.root.visible = u !== undefined; if (u === undefined) return; this.bench!.show(reel, u, doc); /* Haar und Stoff hängen starr mit: Sie rechnet erst das Spiel */ this.bench!.S.toMatrices(g.skel.boneMatrices as Float32Array); g.skel.touch(); }); }
  private trace(fig: RiggedFigure, reel: Reel, doc: ClipDoc | null, bone: string, beats: readonly number[]) {
    const i = fig.S.rig.index.get(bone), layer = this.kit.view.layer(LAYER); if (i === undefined) return this.hide(true, false); const step = Math.max(1, Math.ceil(reel.u.length / 90)), pts: THREE.Vector3[] = [], put = (u: number) => { this.bench!.show(reel, u, doc); return this.bench!.S.p[i]!.clone(); }; for (let k = 0; k < reel.u.length; k += step) pts.push(put(reel.u[k]!)); pts.push(put(reel.u[reel.u.length - 1]!));
    if (!this.line) { this.line = new THREE.Line(new THREE.BufferGeometry(), new THREE.LineBasicMaterial({ color: 0xffe08a, depthTest: false, transparent: true, opacity: 0.9 })); this.line.frustumCulled = false; this.line.renderOrder = 1; layer.add(this.line); } this.line.geometry.dispose(); this.line.geometry = new THREE.BufferGeometry().setFromPoints(pts);
    if (this.dots) { layer.remove(this.dots); this.dots.dispose(); this.dots.geometry.dispose(); (this.dots.material as THREE.Material).dispose(); } const r = 0.011 * Math.max(1, fig.model.height / 2), m = new THREE.Matrix4(); this.dots = new THREE.InstancedMesh(new THREE.SphereGeometry(r, 8, 6), new THREE.MeshBasicMaterial({ color: 0xffb03a, depthTest: false, transparent: true }), Math.max(1, beats.length)); this.dots.count = beats.length; beats.forEach((u, k) => this.dots!.setMatrixAt(k, m.makeTranslation(put(u)))); this.dots.frustumCulled = false; this.dots.renderOrder = 2; layer.add(this.dots);
  }
  private marks(fig: RiggedFigure, more: readonly string[]) {
    if (!more.length) { if (this.picks) this.picks.visible = false; return; } const layer = this.kit.view.layer(LAYER), v = new THREE.Vector3(), m = new THREE.Matrix4(), q = new THREE.Quaternion(), s = new THREE.Vector3(); if (!this.picks) { this.picks = new THREE.InstancedMesh(new THREE.SphereGeometry(1, 12, 8), new THREE.MeshBasicMaterial({ color: 0xf2c766, depthTest: false, transparent: true }), 64); this.picks.frustumCulled = false; this.picks.renderOrder = 3; layer.add(this.picks); }
    this.picks.visible = true; this.picks.count = Math.min(64, more.length); more.slice(0, 64).forEach((b, k) => { const i = fig.S.rig.index.get(b); if (i === undefined) return; v.copy(fig.S.p[i]!).applyMatrix4(fig.root.matrixWorld); this.picks!.setMatrixAt(k, m.compose(v, q, s.setScalar(this.kit.view.scaleAt(v.x, v.y, v.z) * 7))); }); this.picks.instanceMatrix.needsUpdate = true;
  }
  private drop() { for (const g of this.made?.l ?? []) { g.root.removeFromParent(); for (const m of [g.mesh, g.pre]) (m.material as THREE.Material).dispose(); g.skel.dispose(); } this.made = null; this.drawn = ''; }
  /** Figur gewechselt oder Fenster zu */ clear() { if (!this.made && !this.line && !this.picks) return; this.drop(); this.kit.view.clear(LAYER); this.line = this.dots = this.picks = null; this.traced = ''; this.bench = null; }
}
