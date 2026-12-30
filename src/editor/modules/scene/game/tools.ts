import type * as T from 'three';
import type { Kit } from '../../../game/kit';
import type { ViewPointer, ViewTool } from '../../../game/view';

export interface BandHost { /** Objekte, die ein Gummiband fassen kann, mit ihrer Mitte */ all(): { ref: string; x: number; y: number; z: number }[]; pick(refs: string[], add: boolean): void; click(p: ViewPointer): void; ready(): boolean }
/** Gummiband: zieht man im Leeren, wählt es alles, dessen Mitte im Rahmen liegt. Ein Klick ohne Ziehen wählt wie gewohnt. */
export class Band implements ViewTool {
  readonly exact = true;  host: BandHost | null = null; private from: ViewPointer | null = null; private box: HTMLElement; private on = false;
  constructor(private kit: Kit) { this.box = kit.window.document.createElement('div'); this.box.className = 'ed-band'; this.box.hidden = true; kit.window.document.body.append(this.box); }
  down(p: ViewPointer) { if (!this.host?.ready()) return false; this.from = p; this.on = false; return true; }
  move(p: ViewPointer, dragging: boolean) { const f = this.from; if (!dragging || !f) return; this.on = true; this.box.hidden = false; Object.assign(this.box.style, { left: `${Math.min(p.x, f.x)}px`, top: `${Math.min(p.y, f.y)}px`, width: `${Math.abs(p.x - f.x)}px`, height: `${Math.abs(p.y - f.y)}px` }); }
  up(p: ViewPointer) { const f = this.from; this.cancel(); if (!f || !this.host) return; if (!this.on) { this.host.click(p); return; } const x0 = Math.min(p.x, f.x), x1 = Math.max(p.x, f.x), y0 = Math.min(p.y, f.y), y1 = Math.max(p.y, f.y); this.host.pick(this.host.all().filter((o) => { const q = this.kit.view.project(o.x, o.y, o.z); return q.visible && q.x >= x0 && q.x <= x1 && q.y >= y0 && q.y <= y1; }).map((o) => o.ref), p.shift || p.ctrl); }
  cancel() { this.from = null; this.box.hidden = true; }
}

/** Pinsel im Bild: Der äußere Teil bekommt jede Stelle, der innere zeigt Umriss und bemalte Zellen. */
export interface BrushHost { radius(): number; square?(): boolean; color(): string; /** Raster der Zellen statt frei */ cells?: boolean; down(p: ViewPointer): void; move(p: ViewPointer): void; /** Zeiger bewegt sich, ohne zu malen */ hover?(p: ViewPointer): void; up(): void; cancel(): void }
export class Brush implements ViewTool {
  readonly exact = true;  host: BrushHost | null = null; private ring: T.LineLoop | null = null; private at: { x: number; z: number } | null = null; private held = false; private paint: T.InstancedMesh | null = null; private group: T.Group; private shape = '';
  constructor(private kit: Kit) { this.group = new kit.THREE.Group(); kit.on('frame', () => this.draw()); }
  down(p: ViewPointer) { if (!this.host || !p.ground) return false; this.held = true; this.at = p.ground; this.host.down(p); return true; }
  move(p: ViewPointer, dragging: boolean) { this.at = p.ground; if (dragging && this.held) { if (p.ground) this.host?.move(p); } else this.host?.hover?.(p); }
  up() { if (this.held) { this.held = false; this.host?.up(); } } cancel() { if (this.held) { this.held = false; this.host?.cancel(); } }
  private draw() {
    const { THREE, view, gate } = this.kit, layer = view.layer('brush'); if (this.group.parent !== layer) layer.add(this.group); const h = gate.editing() ? this.host : null, key = h ? `${h.square?.()}` : ''; if (this.ring && (key !== this.shape || !h)) { this.group.remove(this.ring); this.ring.geometry.dispose(); (this.ring.material as T.Material).dispose(); this.ring = null; } this.shape = key;
    if (h && !this.ring) { const n = h.square?.() ? 4 : 56, pts = Array.from({ length: n }, (_, i) => { const a = ((i + (n === 4 ? 0.5 : 0)) / n) * Math.PI * 2, k = n === 4 ? Math.SQRT2 : 1; return new THREE.Vector3(Math.sin(a) * k, 0, Math.cos(a) * k); }); this.ring = new THREE.LineLoop(new THREE.BufferGeometry().setFromPoints(pts), new THREE.LineBasicMaterial({ depthTest: false, transparent: true })); this.group.add(this.ring); }
    if (!this.ring || !h) return; this.ring.visible = !!this.at; if (!this.at) return; const c = h.cells; this.ring.position.set(this.at.x, 0.08, this.at.z); const r = Math.max(c ? 0.5 : 0.15, h.radius()); this.ring.scale.set(r, 1, r); (this.ring.material as T.LineBasicMaterial).color.set(h.color());
  }
  /** Zellen farbig überlegen, bis der Boden neu gezeichnet ist; leer = fort */
  cells(list: readonly (readonly [x: number, z: number, color: string])[]) {
    const { THREE } = this.kit; if (this.paint) { this.group.remove(this.paint); this.paint.geometry.dispose(); (this.paint.material as T.Material).dispose(); this.paint.dispose(); this.paint = null; } if (!list.length) return;
    const m = new THREE.InstancedMesh(new THREE.PlaneGeometry(0.96, 0.96).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ transparent: true, opacity: 0.55, depthTest: false }), list.length), M = new THREE.Matrix4(), c = new THREE.Color(); list.forEach(([x, z, color], i) => { m.setMatrixAt(i, M.makeTranslation(x + 0.5, 0.05, z + 0.5)); m.setColorAt(i, c.set(color)); }); m.frustumCulled = false; m.renderOrder = -1; this.paint = m; this.group.add(m);
  }
}
