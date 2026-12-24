/** Raumkontext und lokale Bühne: Szenen werden in eigenen Koordinaten beschrieben (vorn = Raummitte). */
import { exact } from '../../../core/exact';
import type { PropKind } from '../../../contracts/ids';
import type { Interactable, InteractableKind, PropPlacement } from '../../../contracts/sim';
import { TAU, dist, wrapAngle } from '../../../core/math';
import type { Rng } from '../../../core/rng';
import { BACK, sdCircle, type MapCanvas, type PropOpts, type Pt } from './canvas';
import type { GenLink, GenRoom, Plan } from './plan';

export class RoomCtx {
  /** Richtungen der Ausgänge */ exits: number[];
  /** Freie Richtungen für Szenen: hinten im Bild und breite Lücken zuerst */ spots: number[];
  private used = 0;
  constructor(readonly c: MapCanvas, readonly plan: Plan, readonly room: GenRoom, readonly rng: Rng) {
    this.exits = plan.links.filter((l) => l.a === room || l.b === room).map((l) => exitAngle(l, room)).sort((a, b) => a - b);
    const gaps = this.exits.map((a, i) => { const n = i + 1 < this.exits.length ? this.exits[i + 1]! : this.exits[0]! + TAU; return { a, w: n - a }; }).sort((p, q) => q.w - p.w), out: { a: number; w: number }[] = [];
    for (const g of gaps) { const inner = g.w - 1, n = Math.max(1, Math.round(inner / 1.25)); if (inner < 0.35) continue; for (let i = 0; i < n; i++) out.push({ a: wrapAngle(g.a + 0.5 + (inner * (i + 0.5)) / n), w: inner / n + (Math.abs(i - (n - 1) / 2) < 0.6 ? 0.3 : 0) }); }
    // Bildaufbau: Die Kamera dreht sich nie. Szenen stehen zuerst hinten und seitlich, vorn zuletzt.
    this.spots = out.sort((p, q) => q.w * 0.5 + exact.cos(q.a - BACK) - p.w * 0.5 - exact.cos(p.a - BACK)).map((o) => o.a);
    if (!this.spots.length) this.spots.push(wrapAngle(this.exits[0]! + Math.PI));
  }
  /** Nächste freie Richtung (oder undefined, wenn alle belegt sind). */
  spot(): number | undefined { return this.spots[this.used++]; }
  /** Erste freie Richtung, die passt; die übergangenen bleiben frei. */
  take(fits: (ang: number) => boolean): number | undefined { const i = this.spots.findIndex((a, k) => k >= this.used && fits(a)); if (i < 0) return undefined; const [a] = this.spots.splice(i, 1); return a; }
  /** Bühne in Richtung `ang`, Abstand `d` Meter von der Mitte; blickt zur Mitte. */
  at(ang: number, d: number): Stage { return new Stage(this.c, this.rng, this.room.x + exact.sin(ang) * d, this.room.z + exact.cos(ang) * d, ang + Math.PI, this.room.id); }
  /** Bühne genau in der Mitte. */
  mid(rot = 0): Stage { return new Stage(this.c, this.rng, this.room.x, this.room.z, rot, this.room.id); }
  /** Szenen auf die nächsten freien Richtungen verteilen. */
  scenes(d: number, ...list: ((s: Stage) => void)[]) { for (const f of list) { const a = this.spot(); if (a === undefined) return; f(this.at(a, d)); } }
  /** Requisiten entlang des Raumrands, Ausgänge bleiben offen. */
  rim(n: number, d: number, fn: (s: Stage, i: number, ang: number) => void, gap = 0.42) {
    const off = this.rng.range(0, 0.3);
    for (let i = 0; i < n; i++) { const a = off + (i / n) * TAU; if (this.exits.some((e) => Math.abs(wrapAngle(e - a)) < gap)) continue; fn(this.at(a, d), i, a); }
  }
}
function exitAngle(l: GenLink, r: GenRoom): number {
  const pts = l.a === r ? l.pts : [...l.pts].reverse(), p = pts.find((q) => dist(q.x, q.z, r.x, r.z) >= r.r * 0.9) ?? pts[pts.length - 1]!;
  return exact.atan2(p.x - r.x, p.z - r.z);
}

export class Stage {
  private fx: number; private fz: number;
  constructor(readonly c: MapCanvas, readonly rng: Rng, readonly x: number, readonly z: number, readonly rot: number, readonly roomId = -1) { this.fx = exact.sin(rot); this.fz = exact.cos(rot); }
  /** lokal (rechts, vorn) -> Welt */
  w(lx: number, lz: number): Pt { return { x: this.x + this.fz * lx + this.fx * lz, z: this.z - this.fx * lx + this.fz * lz }; }
  put(kind: PropKind, lx: number, lz: number, rot = 0, o: PropOpts = {}): PropPlacement | null { const p = this.w(lx, lz); return this.c.prop(kind, p.x, p.z, { ...o, rot: this.rot + rot }); }
  /** mehrere Kleinteile locker um einen Punkt */
  litter(kinds: PropKind[], n: number, r: number, lx = 0, lz = 0, o: PropOpts = {}) {
    for (let i = 0; i < n; i++) { const a = this.rng.range(0, TAU), d = r * Math.sqrt(this.rng.range(0.1, 1)); this.put(this.rng.pick(kinds), lx + exact.sin(a) * d, lz + exact.cos(a) * d, this.rng.range(0, TAU), { scale: this.rng.range(0.8, 1.2), ...o }); }
  }
  ring(kind: PropKind, n: number, r: number, o: PropOpts & { face?: number; from?: number; to?: number; every?: (i: number) => PropKind | null } = {}) {
    const from = o.from ?? 0, span = (o.to ?? TAU) - from, full = span > TAU - 0.01;
    for (let i = 0; i < n; i++) { const a = from + (span * i) / (full ? n : Math.max(1, n - 1)), k = o.every ? o.every(i) : kind; if (k) this.put(k, exact.sin(a) * r, exact.cos(a) * r, a + (o.face ?? Math.PI), o); }
  }
  paint(r: number, ground: number, rough = 1.2, lx = 0, lz = 0) { const p = this.w(lx, lz); this.c.paint(sdCircle(p.x, p.z, r), p, r + 3, ground, rough); }
  thing(kind: InteractableKind, lx: number, lz: number, o: Partial<Omit<Interactable, 'id' | 'kind' | 'x' | 'z'>> = {}) { const p = this.w(lx, lz); return this.c.thing(kind, p.x, p.z, { rot: this.rot, roomId: this.roomId, ...o }); }
  sub(lx: number, lz: number, rot = 0) { const p = this.w(lx, lz); return new Stage(this.c, this.rng, p.x, p.z, this.rot + rot, this.roomId); }
}
