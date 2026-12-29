/**
 * Werkzeug für die Orte in der Höhe (Kette, Frostkrone, Zitadelle): Räume werden so gezeichnet, wie die Kamera sie zeigt.
 * Alle Angaben in Metern von der Raummitte: erst nach rechts, dann nach unten im Bild. Oben ist hinten; auf dem Telefon sieht man etwa 13 m zur Seite und 8 m nach oben und unten.
 * Durchbrüche (`gap`) gehen durch die Platte bis in die Tiefe. Sie dürfen auch über der Raummitte liegen: Der Weg führt dann außen herum, dazu braucht der Raum `core`.
 */
import { exact } from '../../../../core/exact';
import type { PropKind } from '../../../../contracts/ids';
import { TAU, hypot, wrapAngle } from '../../../../core/math';
import { BACK, GROUND as G, SOLID, sdCircle, type MapCanvas, type PropOpts, type Sdf } from '../canvas';
import { sample, type Plan } from '../plan';
import { Stage, type RoomCtx } from '../stage';
import type { Shape } from './ashlands_kit';
import { Hall } from './citadel_halls';
import { lay, tone } from './citadel_scenes';
import { isFlipped, isFree } from './free_kit';
import type { RoomModule } from './types';

/** Achsen des Bilds */ export const CAM = BACK + Math.PI;
/** [Art, rechts, unten, Drehung, Größe, Spielart, Weiteres] */
export type Bit = [PropKind, number, number, number?, number?, number?, PropOpts?];
export type Pick = readonly (PropKind | null)[];

export class Deck extends Hall {
  /** −1 = spiegelverkehrt gebaut (freie Expeditionen) */ private readonly turn: 1 | -1;
  constructor(x: RoomCtx) { super(x, x.room.r, x.room.r, CAM); this.turn = isFlipped(x.room) ? -1 : 1; }
  override put(kind: PropKind, lx: number, lz: number, rot = 0, o: PropOpts = {}, fixed = false) { return super.put(kind, lx * this.turn, lz, rot * this.turn, o, fixed); }
  override rug(ground: number, w: number, d: number, lx = 0, lz = 0, rough = 0, cut = 0) { super.rug(ground, w, d, lx * this.turn, lz, rough, cut); }
  override disc(ground: number, r: number, lx = 0, lz = 0, rough = 0) { super.disc(ground, r, lx * this.turn, lz, rough); }
  override hoop(ground: number, r: number, half: number, lx = 0, lz = 0) { super.hoop(ground, r, half, lx * this.turn, lz); }
  override light(lx: number, lz: number, color?: string, power?: number, range?: number, y?: number) { super.light(lx * this.turn, lz, color, power, range, y); }
  /** Form in Bildachsen als Form der Karte */
  sd(f: Sdf): Sdf { const { x: ox, z: oz } = this.x.room, s = exact.sin(this.rot), c = exact.cos(this.rot); return (x, z) => { const dx = x - ox, dz = z - oz; return f((dx * c - dz * s) * this.turn, dx * s + dz * c); }; }
  /** Boden einer Form */ on(ground: number, f: Sdf, rough = 0) { tone(this.x, this.sd(f), ground, rough); }
  /** Durchbruch; Laufwege darin werden aufgehoben, außen herum bleibt der Raum offen. */
  gap(f: Sdf, fill: number = SOLID.void, rough = 0.1) { const { c, room: r } = this.x, sd = this.sd(f);
    // In freien Expeditionen kommen die Wege von überall: Ein Loch am Rand weicht ihnen aus, und bliebe nur ein Rest davon, entfällt es
    if (isFree(r) && f(0, 0) > 0) { let all = 0, open = 0; c.each(sd, r, r.r * 1.6, 0, (i) => { all++; if (!c.lane[i]) open++; }); if (open < all * 0.62) return; } else c.keep(sd, r, r.r * 1.6, 0);
    c.block(sd, r, r.r * 1.6, fill, rough); if (fill === SOLID.void && c.railed) this.crumble(sd); }
  /** Bleibt zwischen Loch und Außenkante nur ein Sims von ein, zwei Feldern, bricht er mit weg: Sonst liefen zwei Geländer ineinander. */
  private crumble(sd: Sdf) { const { c, room: r } = this.x, W = c.w, near: number[] = [], drop = new Set<number>(); c.each((x, z) => sd(x, z) - 3, r, r.r * 1.6, 0, (i) => near.push(i));
    const air = (i: number) => !!c.solid[i] && c.fill[i] === SOLID.void, thin = (i: number, d: number) => { let run = 1, a = i + d, b = i - d; while (run < 3 && !c.solid[a]) { a += d; run++; } while (run < 3 && !c.solid[b]) { b -= d; run++; } return run < 3 && air(a) && air(b); };
    // Bis nichts mehr nachgibt: Ein einziger Durchgang ließe einzelne Felder als Zacken in der Luft stehen
    for (let more = true; more; ) { drop.clear(); for (const i of near) if (!c.solid[i] && !c.lane[i] && [1, W].some((d) => thin(i, d))) drop.add(i); for (const i of drop) { c.solid[i] = 1; c.fill[i] = SOLID.void; } more = drop.size > 0; } }
  /** Mehrere Dinge auf einmal, Lage bezogen auf (rechts, unten) und mitgedreht */
  set(lx: number, lz: number, rot: number, ...bits: Bit[]) { const c = exact.cos(rot), s = exact.sin(rot); for (const [k, x, z, turn = 0, scale = 1, variant, o] of bits) this.put(k, lx + x * c + z * s, lz - x * s + z * c, rot + turn, { scale, ...(variant === undefined ? {} : { variant }), ...o }); }
  /** Bogen gleicher Dinge um die Mitte: Winkel 0 ist unten im Bild, positiv nach rechts, π oben. Ausgänge und Belegtes lässt er frei. */
  arc(kinds: PropKind | Pick, n: number, rad: number, from: number, to: number, o: PropOpts & { face?: number } = {}) { const l = typeof kinds === 'string' ? [kinds] : kinds; for (let i = 0; i < n; i++) { const a = from + ((to - from) * i) / Math.max(1, n - 1), k = l[i % l.length]; if (k) this.put(k, exact.sin(a) * rad, exact.cos(a) * rad, a + (o.face ?? Math.PI), { variant: i % 3, ...o }, true); } }
  /** Reihe von (x0, z0) nach (x1, z1) */
  file(kinds: PropKind | Pick, n: number, x0: number, z0: number, x1: number, z1: number, rot = 0, o: PropOpts = {}) { const l = typeof kinds === 'string' ? [kinds] : kinds; for (let i = 0; i < n; i++) { const t = n > 1 ? i / (n - 1) : 0, k = l[i % l.length]; if (k) this.put(k, x0 + (x1 - x0) * t, z0 + (z1 - z0) * t, rot, { variant: i % 3, ...o }, true); } }
  /** Wo die Kante liegt: Abstand von der Mitte in Richtung `a` (0 unten, π oben) */
  edge(a: number) { const { c, room: r } = this.x, t = a * this.turn + this.rot; let d = 2; for (let k = 2; k < r.r * 1.6; k += 0.5) if (c.open(r.x + exact.sin(t) * k, r.z + exact.cos(t) * k)) d = k; else if (k > r.r * 0.75) break; return d; }
  /** Rand entlang der Kante zwischen zwei Winkeln, `inset` Meter davor */
  brim(kinds: Pick, n: number, from: number, to: number, inset = 0.9, o: PropOpts & { face?: number } = {}) { for (let i = 0; i < n; i++) { const a = from + ((to - from) * i) / Math.max(1, n - 1), k = kinds[i % kinds.length], t = a * this.turn + this.rot; if (!k || this.x.exits.some((e) => Math.abs(wrapAngle(e - t)) < 0.3)) continue; const d = this.edge(a) - inset; this.put(k, exact.sin(a) * d, exact.cos(a) * d, a + (o.face ?? Math.PI), { variant: i % 3, ...o }, true); } }
}

export interface DeckSpec {
  /** Umriss in Bildachsen */ form: Sdf; /** Belag */ ground?: number; rough?: number;
  /** Radius, um den der Weg herumführt, wenn die Mitte offen ist */ core?: number;
  /** Platz des Ziels [rechts, unten] */ mark?: [number, number];
  /** Halteringe (nur Kette) */ rings?: number; /** Feuerschalen (nur Frostkrone) */ fires?: number;
  /** Boden und Durchbrüche */ floor?(d: Deck): void; dress(d: Deck): void;
}
/** Baut einen Raum aus Umriss, Belag und Einrichtung. */
export function deck(name: string, o: DeckSpec): RoomModule & { rings?: number; fires?: number } {
  return {
    name, ...(o.core ? { core: o.core } : {}), ...(o.rings === undefined ? {} : { rings: o.rings }), ...(o.fires === undefined ? {} : { fires: o.fires }),
    shape(x) { const { c, room: r } = x; /* Am Start hält der Kartenbau fast den ganzen Raum frei, dort fiele die Einrichtung still weg; vier Helden genügen 4,8 m, dazu die Wege hinaus */ if (r.slot === 'start' && !isFree(r)) { c.keep(sdCircle(r.x, r.z, r.r), r, r.r, 0); c.keep(sdCircle(r.x, r.z, 4.8), r, 8); for (const l of x.plan.links) if (l.a === r || l.b === r) c.keepPath(l.pts, 1.6); }
      const d = new Deck(x), sd = d.sd(o.form); lay(x, sd, o.ground ?? G.stone, o.rough ?? 0.1); tone(x, sd, o.ground ?? G.stone, o.rough ?? 0.1); o.floor?.(d); },
    dress(x) { o.dress(new Deck(x)); },
    ...(o.mark ? { mark: (x: RoomCtx) => { const s = new Deck(x).s, p = s.w(o.mark![0], o.mark![1]); return new Stage(x.c, x.rng, p.x, p.z, CAM, x.room.id); } } : {}),
  };
}
/** Raumform für solche Räume: nur ein Kern, den Umriss legt der Raum selbst */
export const bare: Shape = (c, r, _x, floor) => c.carve(sdCircle(r.x, r.z, 4), r, 6, floor, 0, r.id + 1);

// ------------------------------------------------------------ Formen in Bildachsen
/** Länglich mit runden Enden: halbe Länge, halbe Breite; `rot` dreht gegen den Uhrzeigersinn, 0 = quer im Bild */
export const pill = (long: number, wide: number, rot = 0, lx = 0, lz = 0): Sdf => { const c = exact.cos(rot), s = exact.sin(rot), k = long - wide; return (x, z) => { const dx = x - lx, dz = z - lz, u = dx * c - dz * s, v = dx * s + dz * c; return hypot(Math.max(0, Math.abs(u) - k), v) - wide; }; };
export const disc = (r: number, lx = 0, lz = 0): Sdf => (x, z) => hypot(x - lx, z - lz) - r;
/** Ringstück um die Mitte: Radien, Mittelwinkel (0 unten, π oben) und halber Winkel */
export const wedge = (r0: number, r1: number, mid: number, half: number, lx = 0, lz = 0): Sdf => (x, z) => { const dx = x - lx, dz = z - lz, d = hypot(dx, dz), a = Math.abs(wrapAngle(exact.atan2(dx, dz) - mid)); return Math.max(r0 - d, d - r1, half >= Math.PI ? -9 : (a - half) * d); };
/**
 * Umland am Hang: Wo man vom Weg aus nach oben im Bild schaut, steht `back` (Fels, Mauer, Wald), nach unten hin fällt es ab. So liegt die Tiefe immer vor der Kamera und nie hinter einer Wand.
 */
export function hang(c: MapCanvas, p: Plan, back: number = SOLID.cliff, front: number = SOLID.void, shift = 0) {
  const spots: { x: number; z: number; r: number }[] = [...p.rooms.map((r) => ({ x: r.x, z: r.z, r: r.r }))]; for (const l of p.links) for (const q of sample(l.pts, 4)) spots.push({ x: q.x, z: q.z, r: l.width / 2 });
  for (let i = 0; i < c.fill.length; i++) {
    const x = i % c.w, z = (i / c.w) | 0; let low = Infinity, q = spots[0]!; for (const o of spots) { const d = hypot(o.x - x, o.z - z) - o.r; if (d < low) { low = d; q = o; } }
    c.fill[i] = ((x - q.x) + (z - q.z)) * 0.7071 + (c.noise(x, z, 9, 87) - 0.5) * 6 > shift ? front : back;
  }
}
/** Alle Winkel im Kreis */ export { TAU, CAM as FACE };
export { box, join, minus, ngon, oval, star, at } from './citadel_halls';
export { G, SOLID };
export type { RoomCtx, Sdf };
