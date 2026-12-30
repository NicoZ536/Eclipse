import type * as T from 'three';
import type { Transform, Vec3 } from '../../../core/scene';
import type { Kit } from '../../../game/kit';
import { STUB, type ViewPointer, type ViewTool } from '../../../game/view';
import { type Axis, type Freedom, AXES, common, middle, moved, onAxis, onPlane, scaled, snapTo, toSegment, turned, wrap } from '../math';

export type Mode = 'select' | 'move' | 'rotate' | 'scale' | 'universal';
export interface Target { ref: string; t: Transform; f: Freedom }
/** Was der äußere Teil dem Anfasser gibt und von ihm bekommt */
export interface GizmoHost { targets(): Target[]; mode(): Mode; local(): boolean; /** Raster in m, Grad und Größe; 0 = aus. Strg kehrt es während des Ziehens um. */ snap(): { on: boolean; move: number; turn: number; scale: number }; /** Beginn des Ziehens; `copy` = mit Strg begonnen: erst verdoppeln */ begin(copy: boolean): void; live(l: { ref: string; t: Transform }[]): void; end(l: { ref: string; t: Transform }[], label: string): void; cancel(l: { ref: string; t: Transform }[]): void; /** Liegt unter dem Zeiger ein gewähltes Objekt? */ over(p: ViewPointer): boolean; /** Klick ohne Ziehen auf ein gewähltes Objekt */ tap(p: ViewPointer): void }
type Handle = { kind: 'axis'; axis: Axis } | { kind: 'turn'; axis: Axis } | { kind: 'size'; axis: Axis } | { kind: 'plane'; axis: Axis } | { kind: 'free' } | { kind: 'all' };

/** Maße in Bildpunkten */ const LONG = 86, RING = 66, QUAD: readonly [number, number] = [20, 38], BOX = 104, NEAR = 8;
const COLOR: Record<Axis | 'hot' | 'free', number> = { x: 0xe8604c, y: 0x6fc268, z: 0x5b93f0, hot: 0xffd35c, free: 0xece6da }, UNIT: Record<Axis, Vec3> = { x: { x: 1, y: 0, z: 0 }, y: { x: 0, y: 1, z: 0 }, z: { x: 0, y: 0, z: 1 } }, OTHER: Record<Axis, [Axis, Axis]> = { x: ['y', 'z'], y: ['x', 'z'], z: ['x', 'y'] };
const RAD = Math.PI / 180, id = (h: Handle | null) => (h ? h.kind + ('axis' in h ? h.axis : '') : ''), de = new Intl.NumberFormat('de-DE', { maximumFractionDigits: 2 });

/** Anfasser zum Verschieben, Drehen und Vergrößern. Größe und Griffweite zählen in Bildpunkten, gleich wie weit das Objekt weg ist. */
export class Gizmo implements ViewTool {
  private root: T.Group; private parts: { h: Handle; o: T.Object3D; mat: T.MeshBasicMaterial; color: number }[] = []; private built = ''; private hot: Handle | null = null; private tag: HTMLElement; host: GizmoHost | null = null; cursor = 'move';
  private pull: { h: Handle; from: Target[]; pivot: Vec3; yaw: number; at: ViewPointer; angle: number; start: Vec3 | null; now: { ref: string; t: Transform }[]; label: string; began: boolean } | null = null;
  constructor(private kit: Kit) { this.root = new kit.THREE.Group(); this.root.name = 'gizmo'; this.tag = kit.window.document.createElement('div'); this.tag.className = 'ed-gizmo-tag'; this.tag.hidden = true; kit.window.document.body.append(this.tag); kit.on('frame', () => this.draw()); }
  get dragging() { return !!this.pull; }
  private get scope() { const l = this.host?.targets() ?? [], f = common(l.map((x) => x.f)), pivot = l.length === 1 ? l[0]!.t.position : middle(l.map((x) => x.t.position)), yaw = l.length === 1 && this.host!.local() ? l[0]!.t.rotation.y : 0; return { l, f, pivot, yaw }; }
  private dir(a: Axis, yaw: number): Vec3 { if (a === 'y' || !yaw) return UNIT[a]; const c = Math.cos(yaw * RAD), s = Math.sin(yaw * RAD); return a === 'x' ? { x: c, y: 0, z: -s } : { x: s, y: 0, z: c }; }

  // ---- Aussehen
  private build(f: Freedom, mode: Mode) {
    const key = `${mode}/${f.move.join('')}/${f.rotate.join('')}/${f.scale}`; if (key === this.built) return; this.built = key; const { THREE } = this.kit; for (const p of this.parts) { p.o.traverse((o) => (o as T.Mesh).geometry?.dispose()); p.mat.dispose(); } this.parts = []; this.root.clear();
    const add = (h: Handle, color: number, opacity: number, ...meshes: T.BufferGeometry[]) => { const mat = new THREE.MeshBasicMaterial({ color, transparent: true, opacity, depthTest: false, depthWrite: false, side: THREE.DoubleSide }), o = new THREE.Group(); for (const g of meshes) o.add(new THREE.Mesh(g, mat)); this.root.add(o); this.parts.push({ h, o, mat, color }); }, along = (g: T.BufferGeometry, a: Axis) => (a === 'x' ? g.rotateZ(-Math.PI / 2) : a === 'z' ? g.rotateX(Math.PI / 2) : g);
    const move = mode === 'move' || mode === 'universal', turn = mode === 'rotate' || mode === 'universal', size = (mode === 'scale' || mode === 'universal') && f.scale !== 'none';
    if (turn) for (const a of f.rotate) { const g = new THREE.TorusGeometry(RING, 1.3, 6, 72); add({ kind: 'turn', axis: a }, COLOR[a], 0.9, a === 'y' ? g.rotateX(Math.PI / 2) : a === 'x' ? g.rotateY(Math.PI / 2) : g); }
    if (move) { for (const a of f.move) add({ kind: 'axis', axis: a }, COLOR[a], 0.95, along(new THREE.CylinderGeometry(1.3, 1.3, LONG - 14, 8).translate(0, (LONG - 14) / 2, 0), a), along(new THREE.ConeGeometry(5.5, 16, 14).translate(0, LONG - 8, 0), a)); for (const n of AXES) { const [a, b] = OTHER[n]; if (!f.move.includes(a) || !f.move.includes(b)) continue; const s = QUAD[1] - QUAD[0], m = (QUAD[0] + QUAD[1]) / 2, g = new THREE.PlaneGeometry(s, s); if (n === 'y') g.rotateX(-Math.PI / 2).translate(m, 0, m); else if (n === 'x') g.rotateY(Math.PI / 2).translate(0, m, m); else g.translate(m, m, 0); add({ kind: 'plane', axis: n }, COLOR[n], 0.45, g); } }
    if (size) { const cube = (at: number) => new THREE.BoxGeometry(10, 10, 10).translate(0, at, 0); if (f.scale === 'free') for (const a of AXES) add({ kind: 'size', axis: a }, COLOR[a], 0.95, along(cube(mode === 'scale' ? LONG - 6 : BOX), a), ...(mode === 'scale' ? [along(new THREE.CylinderGeometry(1.3, 1.3, LONG - 12, 8).translate(0, (LONG - 12) / 2, 0), a)] : [])); add({ kind: 'all' }, COLOR.free, 0.95, new THREE.BoxGeometry(13, 13, 13)); }
    if (move && !size && f.move.length > 1) add({ kind: 'free' }, COLOR.free, 0.9, new THREE.SphereGeometry(6, 14, 10));
  }
  private draw() {
    const { kit, host } = this, layer = kit.view.layer('gizmo'), mode = host?.mode() ?? 'select', s = host && mode !== 'select' ? this.scope : null, on = !!s?.l.length && kit.gate.editing(); if (this.root.parent !== layer) layer.add(this.root); this.root.visible = on; if (!on) { if (!this.pull) this.tag.hidden = true; return; }
    this.build(s!.f, mode); const { pivot, yaw } = s!, k = kit.view.scaleAt(pivot.x, pivot.y, pivot.z); this.root.position.set(pivot.x, pivot.y, pivot.z); this.root.rotation.y = yaw * RAD; this.root.scale.setScalar(k); const hot = id(this.pull?.h ?? this.hot); for (const p of this.parts) { const h = id(p.h) === hot; p.mat.color.setHex(h ? COLOR.hot : p.color); p.o.visible = this.pull ? h : !this.blunt(p.h, pivot, yaw); }
  }

  // ---- Greifen
  /** Zeigt der Griff fast genau aufs Auge? Dann ist er weder zu sehen noch zu greifen. */ private blunt(h: Handle, at: Vec3, yaw: number) { return (h.kind === 'axis' || h.kind === 'size') && this.kit.view.slope(at, this.dir(h.axis, yaw)).share < STUB; }
  private hit(p: ViewPointer): Handle | null {
    if (!this.host || this.host.mode() === 'select') return null; const { l, pivot, yaw } = this.scope; if (!l.length) return null; const { view } = this.kit, k = view.scaleAt(pivot.x, pivot.y, pivot.z), at = (x: number, y: number, z: number) => { const c = Math.cos(yaw * RAD), s = Math.sin(yaw * RAD); return view.project(pivot.x + (x * c + z * s) * k, pivot.y + y * k, pivot.z + (z * c - x * s) * k); }, on = (a: Axis, d: number) => at(a === 'x' ? d : 0, a === 'y' ? d : 0, a === 'z' ? d : 0); let best: Handle | null = null, near = NEAR;
    const take = (h: Handle, d: number) => { if (d < near) { near = d; best = h; } };
    for (const { h } of this.parts) {
      if (this.blunt(h, pivot, yaw)) continue;
      if (h.kind === 'free' || h.kind === 'all') { const c = at(0, 0, 0); if (Math.hypot(c.x - p.x, c.y - p.y) < 10) return h; }
      else if (h.kind === 'axis') take(h, toSegment(p, on(h.axis, 12), on(h.axis, LONG))); else if (h.kind === 'size') { const c = on(h.axis, this.host.mode() === 'scale' ? LONG - 6 : BOX); take(h, Math.hypot(c.x - p.x, c.y - p.y) - 3); if (this.host.mode() === 'scale') take(h, toSegment(p, on(h.axis, 12), c)); }
      else if (h.kind === 'plane') { const [a, b] = OTHER[h.axis], q = (u: number, v: number) => at(a === 'x' ? u : 0, a === 'y' ? u : b === 'y' ? v : 0, b === 'z' ? v : 0), c = [q(QUAD[0], QUAD[0]), q(QUAD[1], QUAD[0]), q(QUAD[1], QUAD[1]), q(QUAD[0], QUAD[1])]; let inside = false; for (let i = 0, j = 3; i < 4; j = i++) { const u = c[i]!, v = c[j]!; if (u.y > p.y !== v.y > p.y && p.x < ((v.x - u.x) * (p.y - u.y)) / (v.y - u.y) + u.x) inside = !inside; } if (inside) take(h, 1); }
      else { let last: { x: number; y: number } | null = null; for (let i = 0; i <= 40; i++) { const an = (i / 40) * Math.PI * 2, u = Math.cos(an) * RING, v = Math.sin(an) * RING, c = h.axis === 'y' ? at(u, 0, v) : h.axis === 'x' ? at(0, u, v) : at(u, v, 0); if (last) take(h, toSegment(p, last, c) + 1.5); last = c; } }
    }
    return best;
  }
  down(p: ViewPointer): boolean {
    if (!this.host || p.shift) return false; let h = this.hit(p); const mode = this.host.mode(); if (!h && (mode === 'move' || mode === 'universal') && this.host.over(p)) h = { kind: 'free' }; if (!h) return false;
    const { pivot, yaw, f } = this.scope; if (h.kind === 'free' && !f.move.length) return false; this.pull = { h, from: [], pivot: { ...pivot }, yaw, at: p, angle: 0, start: this.point(p, h, pivot, yaw), now: [], label: '', began: false }; return true;
  }
  /** Stelle auf Achse oder Ebene des Griffs */
  private point(p: ViewPointer, h: Handle, at: Vec3, yaw: number): Vec3 | null {
    if (h.kind === 'axis' || h.kind === 'size') { const d = this.dir(h.axis, yaw), t = onAxis(p.ray, at, d); return t === null ? null : { x: at.x + d.x * t, y: at.y + d.y * t, z: at.z + d.z * t }; }
    if (h.kind === 'plane' || h.kind === 'turn') return onPlane(p.ray, at, this.dir(h.axis, yaw)); return onPlane(p.ray, at, UNIT.y);
  }
  move(p: ViewPointer, dragging: boolean) {
    if (!dragging || !this.pull) { const h = this.host ? this.hit(p) : null; if (id(h) !== id(this.hot)) { this.hot = h; this.kit.window.document.documentElement.style.cursor = h ? 'grab' : ''; } return; }
    const d = this.pull, host = this.host!; if (!d.began) { d.began = true; host.begin(p.ctrl && d.h.kind !== 'turn' && d.h.kind !== 'size' && d.h.kind !== 'all'); d.from = host.targets(); } const s = host.snap(), snap = s.on !== p.ctrl, one = d.from.length === 1, { h, pivot, yaw } = d, f = common(d.from.map((x) => x.f)), { view } = this.kit, dx = p.x - d.at.x, dy = p.y - d.at.y; let text = '', out = d.now;
    if (h.kind === 'turn') {
      const c = this.point(p, h, pivot, yaw); let deg: number;
      if (c && d.start) { const [a, b] = OTHER[h.axis], loc = (v: Vec3) => { const q = { x: v.x - pivot.x, y: v.y - pivot.y, z: v.z - pivot.z }; if (h.axis === 'y') return Math.atan2(q.x, q.z); const u = q.x * this.dir(a, yaw).x + q.y * this.dir(a, yaw).y + q.z * this.dir(a, yaw).z, w = q.x * this.dir(b, yaw).x + q.y * this.dir(b, yaw).y + q.z * this.dir(b, yaw).z; return h.axis === 'x' ? Math.atan2(w, u) : -Math.atan2(u, w); }; deg = wrap((loc(c) - loc(d.start)) / RAD); } else deg = p.x - d.at.x;
      if (snap) { const from = one ? d.from[0]!.t.rotation[h.axis] : 0; deg = snapTo(from + deg, s.turn) - from; } out = d.from.map((x) => ({ ref: x.ref, t: turned(x.t, h.axis, deg, one ? null : pivot, x.f) })); text = `${de.format(wrap(deg))}°`; d.label = 'Drehen';
    } else if (h.kind === 'size' || h.kind === 'all') {
      let k = 1; if (h.kind === 'size') k = 1 + view.along(pivot, this.dir(h.axis, yaw), dx, dy) / (view.scaleAt(pivot.x, pivot.y, pivot.z) * LONG); else k = Math.exp((p.x - d.at.x - (p.y - d.at.y)) / 160);
      const base = d.from[0]!.t.scale, axis = h.kind === 'size' ? h.axis : 'x'; if (snap) k = Math.max(s.scale, snapTo(base[axis] * k, s.scale)) / base[axis]; k = Math.max(0.05, k); const v = h.kind === 'all' ? { x: k, y: k, z: k } : { x: 1, y: 1, z: 1, [h.axis]: k }; out = d.from.map((x) => ({ ref: x.ref, t: scaled(x.t, v, one ? null : pivot, x.f) })); text = one ? `${de.format(out[0]!.t.scale[axis])}` : `× ${de.format(k)}`; d.label = 'Größe ändern';
    } else {
      let m: Vec3; if (h.kind === 'axis') { const a = this.dir(h.axis, yaw), l = view.along(pivot, a, dx, dy); m = { x: a.x * l, y: a.y * l, z: a.z * l }; } else { const c = this.point(p, h, pivot, yaw); if (!c || !d.start) return; m = view.hold(pivot, { x: c.x - d.start.x, y: c.y - d.start.y, z: c.z - d.start.z }, dx, dy); if (h.kind === 'free') m.y = 0; }
      if (snap) { if (h.kind === 'axis' && yaw % 90) { const a = this.dir(h.axis, yaw), l = snapTo(m.x * a.x + m.y * a.y + m.z * a.z, s.move); m.x = a.x * l; m.y = a.y * l; m.z = a.z * l; } else for (const a of AXES) if (Math.abs(m[a]) > 1e-6) m[a] = snapTo(pivot[a] + m[a], s.move) - pivot[a]; }
      out = d.from.map((x) => ({ ref: x.ref, t: moved(x.t, m, x.f) })); const q = one ? out[0]!.t.position : m; text = `${one ? '' : 'Δ '}${f.move.map((a) => `${a.toUpperCase()} ${de.format(q[a])}`).join('  ')}`; d.label = 'Verschieben';
    }
    d.now = out; host.live(out); this.tag.textContent = text; this.tag.hidden = false; Object.assign(this.tag.style, { left: `${p.x + 18}px`, top: `${p.y + 14}px` });
  }
  up(p: ViewPointer) { const d = this.pull; this.pull = null; this.tag.hidden = true; if (d && !d.began && d.h.kind === 'free') this.host!.tap(p); if (d?.began && d.now.length) this.host!.end(d.now, d.label); }
  cancel() { const d = this.pull; this.pull = null; this.tag.hidden = true; if (d?.began) this.host!.cancel(d.from.map((x) => ({ ref: x.ref, t: x.t }))); }
}
