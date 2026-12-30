import type * as T from 'three';
import type { Transform, Vec3 } from '../../../core/scene';
import { Grip, type GripKind, type GripPart, type GripSeat, type GripShape, type Pulled, type Space, partId } from '../../../game/grip';
import type { Kit } from '../../../game/kit';
import type { ViewPointer, ViewTool } from '../../../game/view';
import { type Axis, type Freedom, common, middle, moved, scaled, turned, wrap } from '../math';

export type Mode = 'select' | 'move' | 'rotate' | 'scale' | 'universal';
export interface Target { ref: string; t: Transform; f: Freedom }
/** Was der äußere Teil dem Anfasser gibt und von ihm bekommt */
export interface GizmoHost { targets(): Target[]; mode(): Mode; local(): boolean; /** Raster in m, Grad und Größe; 0 = aus. Strg kehrt es während des Ziehens um. */ snap(): { on: boolean; move: number; turn: number; scale: number }; /** Beginn des Ziehens; `copy` = mit Strg begonnen: erst verdoppeln */ begin(copy: boolean): void; live(l: { ref: string; t: Transform }[]): void; end(l: { ref: string; t: Transform }[], label: string): void; cancel(l: { ref: string; t: Transform }[]): void; /** Liegt unter dem Zeiger ein gewähltes Objekt? */ over(p: ViewPointer): boolean; /** Klick ohne Ziehen auf ein gewähltes Objekt */ tap(p: ViewPointer): void; /** Achsen; fehlt es, gilt `local` */ space?(): Space }

const RAD = Math.PI / 180, de = new Intl.NumberFormat('de-DE', { maximumFractionDigits: 2 });

/** Anfasser für Objekte: verschieben, drehen, vergrößern, auch mehrere zugleich. Zeichnung und Rechnung kommen vom gemeinsamen Anfasser (`game/grip.ts`). */
export class Gizmo implements ViewTool, GripSeat {
  host: GizmoHost | null = null; cursor = 'move'; /** `shape`, solange die Werkstatt ihn für ihre Teile leiht */ kind: GripKind; readonly grip: Grip; readonly at: T.Vector3; private pull: { part: GripPart; from: Target[]; pivot: Vec3; now: { ref: string; t: Transform }[]; label: string; began: boolean; first: ViewPointer } | null = null;
  constructor(private kit: Kit, kind: GripKind = 'scene', layer = 'gizmo') { this.kind = kind; this.at = new kit.THREE.Vector3(); this.grip = new Grip(kit, () => kit.view.layer(layer), () => this.kind); kit.on('frame', () => this.draw()); }
  get dragging() { return !!this.pull; }
  /** Gedreht wird um die eigenen Achsen nur einzeln; mehrere haben keine gemeinsamen. */ get spaces(): readonly Space[] { return (this.host?.targets().length ?? 0) > 1 ? ['world', 'view'] : ['own', 'world', 'view']; }
  private get scope() { const l = this.host?.targets() ?? [], f = common(l.map((x) => x.f)), pivot = l.length === 1 ? l[0]!.t.position : middle(l.map((x) => x.t.position)), own = this.turnOf(l.length === 1 ? l[0]!.t.rotation : { x: 0, y: 0, z: 0 }), space = this.host?.space?.() ?? (this.host?.local() ? 'own' : 'world'); return { l, f, pivot, own, space: l.length > 1 && space === 'own' ? ('world' as const) : space }; }
  private turnOf(r: Vec3) { const { THREE } = this.kit; return new THREE.Quaternion().setFromEuler(new THREE.Euler(r.x * RAD, r.y * RAD, r.z * RAD, 'YXZ')); }
  private shape(f: Freedom, mode: Mode): GripShape { const move = mode === 'move' || mode === 'universal', size = mode === 'scale' || mode === 'universal'; return { move: move ? f.move : [], turn: mode === 'rotate' || mode === 'universal' ? f.rotate : [], size: size ? f.scale : 'none', free: 'floor', level: !f.move.includes('y') || (!f.rotate.includes('x') && !f.rotate.includes('z')) }; }
  private draw() {
    const { kit, host, grip } = this, mode = host?.mode() ?? 'select', s = host && mode !== 'select' ? this.scope : null, /* vor einer Bühne oder im Film ist die Szene nicht zu sehen */ away = this.kind === 'scene' && (!!kit.view.hub || kit.view.scope.startsWith('film')), on = !!s?.l.length && !away && kit.gate.editing(); if (!on) { if (!this.pull) { grip.show(null, new kit.THREE.Quaternion(), { move: [], turn: [], size: 'none' }); if (kit.view.grip === this) kit.view.grip = null; } return; }
    this.at.set(s!.pivot.x, s!.pivot.y, s!.pivot.z); grip.show(this.at, s!.own, this.shape(s!.f, mode), s!.space); kit.view.grip = this;
  }

  // ---- Greifen
  private hit(p: ViewPointer): GripPart | null { return !this.host || !this.grip.frame || this.host.mode() === 'select' ? null : this.grip.hit(p.x, p.y); }
  down(p: ViewPointer): boolean {
    if (!this.host || p.shift) return false; let part = this.hit(p); const mode = this.host.mode(); if (!part && (mode === 'move' || mode === 'universal') && this.host.over(p)) part = { kind: 'free' }; if (!part) return false;
    const { pivot, f, l, space } = this.scope; if (part.kind === 'free' && !f.move.length) return false; const one = l.length === 1 ? l[0]!.t : null, axis = 'axis' in part ? part.axis : 'y', { THREE } = this.kit;
    /* Das Raster gilt für die Werte selbst: Ein einzelnes Objekt landet auf glatten Zahlen. */ if (!this.grip.grab(part, p, { place: new THREE.Vector3(pivot.x, pivot.y, pivot.z), turn: one && this.plain(axis, space, f) ? one.rotation[axis] : 0, size: one?.scale })) return false;
    this.pull = { part, from: [], pivot: { ...pivot }, now: [], label: '', began: false, first: p }; return true;
  }
  /** Ändert diese Drehung genau eine Zahl im Inspektor? Sonst wird mit Quaternionen gedreht und zurückgerechnet. */
  private plain(axis: Axis, space: Space, f: Freedom) { return axis === 'y' && (space === 'world' || !f.rotate.includes('x')); }
  move(p: ViewPointer, dragging: boolean) {
    const { grip } = this; if (!dragging || !this.pull) { const h = this.hit(p); if (partId(h) !== partId(grip.hot)) { grip.hot = h; this.kit.window.document.documentElement.style.cursor = h ? 'grab' : ''; } return; }
    const d = this.pull, host = this.host!; if (!d.began) { d.began = true; /* Kopieren heißt: mit Strg losgezogen. Erst unterwegs gedrückt, kehrt Strg das Einrasten um. */ host.begin(d.first.ctrl && (d.part.kind === 'axis' || d.part.kind === 'plane' || d.part.kind === 'free')); d.from = host.targets(); } const r = grip.pull(p); if (!r) return; const one = d.from.length === 1, was = d.from[0]?.t; if (!was) return; let extra = '';
    if (r.kind === 'turn') { d.now = d.from.map((x) => ({ ref: x.ref, t: this.turn(x, r, one ? null : d.pivot) })); d.label = 'Drehen'; if (one) { const a = 'axis' in r.part ? r.part.axis : 'y', now = d.now[0]!.t.rotation; extra = Math.abs(was.rotation[a]) > 1e-3 && this.plain(a, 'world', d.from[0]!.f) ? `${de.format(now[a])}°` : ''; } }
    else if (r.kind === 'size') { d.now = d.from.map((x) => ({ ref: x.ref, t: scaled(x.t, r.size, one ? null : d.pivot, x.f) })); d.label = 'Größe ändern'; if (one) extra = de.format(d.now[0]!.t.scale['axis' in r.part ? r.part.axis : 'x']); }
    else { d.now = d.from.map((x) => ({ ref: x.ref, t: moved(x.t, r.by, x.f) })); d.label = 'Verschieben'; if (one) { const f = d.from[0]!.f, q = d.now[0]!.t.position, l = f.move.filter((a) => Math.abs(r.by[a]) > 1e-4); extra = (l.length ? l : f.move.slice(0, 1)).map((a) => `${a.toUpperCase()} ${de.format(q[a])}`).join('  '); } }
    host.live(d.now); grip.say(p, r, extra);
  }
  private turn(x: Target, r: Pulled, pivot: Vec3 | null): Transform {
    const { THREE } = this.kit, axis = 'axis' in r.part ? r.part.axis : 'y'; if (pivot || Math.abs(r.dir.y) > 0.99999) return turned(x.t, 'y', r.deg * Math.sign(r.dir.y || 1), pivot, x.f); if (x.f.rotate.length < 3) return turned(x.t, axis, r.deg, null, x.f);
    const e = new THREE.Euler().setFromQuaternion(new THREE.Quaternion().setFromAxisAngle(r.dir, r.deg * RAD).multiply(this.turnOf(x.t.rotation)), 'YXZ'), was = x.t.rotation, deg = (a: Axis) => wrap(e[a] / RAD), one: Vec3 = { x: deg('x'), y: deg('y'), z: deg('z') }, two: Vec3 = { x: wrap(180 - one.x), y: wrap(one.y + 180), z: wrap(one.z + 180) }, far = (v: Vec3) => (['x', 'y', 'z'] as const).reduce((s, a) => s + Math.abs(wrap(v[a] - was[a])), 0);
    /* Zwei Angaben beschreiben dieselbe Lage: die nähere, damit im Inspektor nichts umspringt */ return { position: { ...x.t.position }, rotation: far(one) <= far(two) + 1e-6 ? one : two, scale: { ...x.t.scale } };
  }
  up(p: ViewPointer) { const d = this.pull; this.pull = null; this.grip.release(); if (d && !d.began && d.part.kind === 'free') this.host!.tap(p); if (d?.began && d.now.length) this.host!.end(d.now, d.label); }
  cancel() { const d = this.pull; this.pull = null; this.grip.cancel(); if (d?.began) this.host!.cancel(d.from.map((x) => ({ ref: x.ref, t: x.t }))); }
  key(e: KeyboardEvent) { const d = this.pull, k = d ? this.grip.key(e) : null; if (k === 'typed' && d) this.move(this.grip.last ?? d.first, true); return k; }
}
