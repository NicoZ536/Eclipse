/**
 * Werkzeug für die gezeichneten Abschnitte der Zitadelle (gen/sections/citadel.ts).
 * Hier liegt alles auf den Achsen der Karte: links (-x) und oben (-z) sind im Bild die Rückwände, rechts und unten steht man vor der Kamera.
 */
import { exact } from '../../../../core/exact';
import type { PropKind } from '../../../../contracts/ids';
import type { PropPlacement } from '../../../../contracts/sim';
import { TAU, hypot, wrapAngle } from '../../../../core/math';
import { bodiesOf, bodyDist } from '../../../colliders';
import { COLLIDE, GROUND, SOLID, sdBox, sdCircle, type MapCanvas, type PropOpts, type Pt, type Sdf } from '../canvas';
import type { GenLink, GenRoom, Plan } from '../plan';
import { Stage, type RoomCtx } from '../stage';
import { lay, tone } from './citadel_scenes';
import { isFree } from './free_kit';
import type { RoomModule } from './types';

const G = GROUND;
type Body = ReturnType<typeof bodiesOf>[number];
export type Side = 'n' | 'w' | 'e' | 's';
/** Blickrichtung zur Raummitte je Seite */
const FACE: Record<Side, number> = { n: 0, w: Math.PI / 2, s: Math.PI, e: -Math.PI / 2 };

/** Umland, Wege und Kulisse eines Abschnitts */
export interface Look {
  /** Füllung zwischen den Räumen */ land: number;
  /** halbe Breite und Belag der Wege, dazu eine Spur in der Mitte */ half: number; way: number; trail?: number;
  /** Geländer an den Rändern der Wege, 0 bis 1 */ rail?: number;
  /** treibende Trümmerschollen in der Leere */ isles?: boolean;
  /** Bodensaum an den Kanten, sonst bleibt der Belag bis zum Rand */ hem?: number;
  /** große Kulisse außerhalb der Räume, vor den Räumen gelegt */ scape?(c: MapCanvas, p: Plan): void;
  /** Requisiten außerhalb der Räume, nach den Räumen gesetzt */ props?(c: MapCanvas, p: Plan): void;
  /** Schmuck am Weg, je Seite */ wayside?(s: Stage, l: GenLink, i: number, side: number, half: number): void;
}
export interface Drawn { look: Look; rooms: Record<string, RoomModule> }

/** Abstand zweier Körper, negativ = sie überschneiden sich */
function apart(a: Body, b: Body): number { let d = Infinity; for (let i = 0; i <= 4; i++) { const x = a.x + (a.dx * i) / 4, z = a.z + (a.dz * i) / 4; d = Math.min(d, bodyDist(b, x, z) - a.r); } for (let i = 0; i <= 4; i++) { const x = b.x + (b.dx * i) / 4, z = b.z + (b.dz * i) / 4; d = Math.min(d, bodyDist(a, x, z) - b.r); } return d; }

/** Ein gezeichneter Raum: halbe Breite `w` (x), halbe Tiefe `d` (z). */
export class Hall {
  readonly s: Stage;
  constructor(readonly x: RoomCtx, readonly w: number, readonly d: number, /** Drehung der eigenen Achsen, siehe heights_kit */ readonly rot = 0) { this.s = x.mid(rot); }
  /** Stellt etwas auf. Ist der Platz belegt, weil dort ein Weg oder ein Fund liegt, rückt es bis zu zwei Meter zur Seite. */
  put(kind: PropKind, lx: number, lz: number, rot = 0, o: PropOpts = {}, fixed = false) {
    const first = this.fit(kind, lx, lz, rot, o); if (first || fixed) return first;
    const away = exact.atan2(lx, lz); for (const d of [0.7, 1.4, 2.1]) for (const t of [0, 0.9, -0.9, 1.8, -1.8, 2.7, -2.7, Math.PI]) { const p = this.fit(kind, lx + exact.sin(away + t) * d, lz + exact.cos(away + t) * d, rot, o); if (p) return p; }
    // Großes gibt dem Raum seinen Namen: lieber etwas kleiner oder weiter weg als gar nicht. In freien Karten sorgt `crown` für Ersatz
    if (!isFree(this.x.room) && (COLLIDE[kind] ?? 0) * (o.scale ?? 1) >= 0.75) for (const k of [0.85, 0.7]) for (const d of [0, 1, 2, 3, 4]) for (let i = 0; i < (d ? 10 : 1); i++) { const t = away + (i * Math.PI) / 5, z = lz + exact.cos(t) * d; if (z < -9.6) continue; const p = this.fit(kind, lx + exact.sin(t) * d, z, rot, { ...o, scale: (o.scale ?? 1) * k }); if (p) return p; }
    return null;
  }
  /** Setzt es nur, wenn auch die wirklichen Körper der Modelle nicht ineinander stecken: Der runde Platzbedarf ist bei langen Dingen zu klein. */
  private fit(kind: PropKind, lx: number, lz: number, rot: number, o: PropOpts): PropPlacement | null {
    const { c } = this.s, lit = c.lights.length, p = this.s.put(kind, lx, lz, rot, { variant: 0, ...o }); if (!p || p.collide <= 0) return p;
    const own = bodiesOf(p); if (!c.props.some((q) => q !== p && q.collide > 0 && hypot(q.x - p.x, q.z - p.z) < 8 && bodiesOf(q).some((b) => own.some((a) => apart(a, b) < -0.05)))) return p;
    c.props.pop(); p.x = -999; c.lights.length = lit; return null; // auch aus dem Kollisionsraster heraus
  }
  /** Reihe an einer Wand, Ausgänge bleiben von selbst frei; `kind` darf je Platz etwas anderes liefern */
  row(side: Side, kind: PropKind | ((i: number, at: number) => PropKind | null), step: number, inset = 1.1, o: PropOpts & { from?: number; to?: number; turn?: number } = {}) {
    const len = side === 'n' || side === 's' ? this.w : this.d, from = o.from ?? -len + 1.4, to = o.to ?? len - 1.4, n = Math.max(1, Math.round((to - from) / step)), off = (side === 'n' || side === 's' ? this.d : this.w) - inset;
    for (let i = 0; i <= n; i++) { const at = from + ((to - from) * i) / n, k = typeof kind === 'function' ? kind(i, at) : kind; if (!k) continue; const [lx, lz] = side === 'n' ? [at, -off] : side === 's' ? [at, off] : side === 'w' ? [-off, at] : [off, at]; this.put(k, lx, lz, FACE[side] + (o.turn ?? 0) + this.x.rng.range(-0.04, 0.04), { variant: i % 3, ...o }, true); }
  }
  /** Ring gleicher Dinge um einen Punkt, alle blicken zur Mitte */
  ring(kind: PropKind | ((i: number) => PropKind | null), n: number, r: number, o: PropOpts & { lx?: number; lz?: number; off?: number; face?: number } = {}) {
    for (let i = 0; i < n; i++) { const a = (o.off ?? 0) + (i / n) * TAU, k = typeof kind === 'function' ? kind(i) : kind; if (k) this.put(k, (o.lx ?? 0) + exact.sin(a) * r, (o.lz ?? 0) + exact.cos(a) * r, a + (o.face ?? Math.PI), { variant: i % 3, ...o }, true); }
  }
  /** Boden einer Form in eigenen Koordinaten umfärben */
  rug(ground: number, w: number, d: number, lx = 0, lz = 0, rough = 0, cut = 0) { const p = this.s.w(lx, lz); tone(this.x, sdBox(p.x, p.z, w, d, this.rot, cut), ground, rough); }
  disc(ground: number, r: number, lx = 0, lz = 0, rough = 0) { const p = this.s.w(lx, lz); tone(this.x, sdCircle(p.x, p.z, r), ground, rough); }
  hoop(ground: number, r: number, half: number, lx = 0, lz = 0) { const { x: x0, z: z0 } = this.s.w(lx, lz); tone(this.x, (x, z) => Math.abs(hypot(x - x0, z - z0) - r) - half, ground); }
  /** Streifen im Wechsel, z. B. Dielen oder Beete; `along` = Richtung der Streifen */
  stripes(ground: number, along: 'x' | 'z', step: number, half: number, off = 0) { const o = along === 'x' ? this.x.room.z : this.x.room.x; tone(this.x, (x, z) => { const v = (along === 'x' ? z : x) - o - off, k = v - Math.round(v / step) * step; return Math.abs(k) - half; }, ground); }
  /** Schließt eine Form im Raum: Becken, Schacht, Mauerblock. Laufwege bleiben frei. */
  pit(fill: number, sd: (x: number, z: number) => number, reach = 16, rough = 0) { const r = this.x.room; this.x.c.block((x, z) => sd(x - r.x, z - r.z), r, reach, fill, rough); }
  light(lx: number, lz: number, color = '#ffd58a', power = 14, range = 11, y = 2) { const p = this.s.w(lx, lz); this.x.c.light(p.x, p.z, color, power, range, y, 0.06); }
}

interface Spec {
  /** Belag */ ground?: number; /** Radius der freien Bahn um ein Wahrzeichen in der Mitte */ core?: number; /** abgeschrägte Ecken */ cut?: number;
  /** eigener Umriss in Koordinaten des Raums, sonst ein Rechteck */ form?(h: Hall): Sdf; /** Rauheit der Kante */ rough?: number;
  /** Platz des Ziels [rechts, vorn, Drehung] */ mark?: [number, number, number?];
  /** Boden und Becken */ floor?(h: Hall): void; dress(h: Hall): void;
}
/** Baut einen Raum aus Maßen, Belag und Einrichtung. */
export function hall(name: string, w: number, d: number, o: Spec): RoomModule {
  const m: RoomModule = {
    name, ...(o.core ? { core: o.core } : {}),
    shape(x) { const h = new Hall(x, w, d), r = x.room, raw = o.form?.(h), sd: Sdf = raw ? (px, pz) => raw(px - r.x, pz - r.z) : sdBox(r.x, r.z, w, d, 0, o.cut ?? 0); lay(x, sd, o.ground ?? G.tile, o.rough ?? 0); tone(x, sd, o.ground ?? G.tile, o.rough ?? 0); o.floor?.(h); },
    dress(x) { o.dress(new Hall(x, w, d)); },
    mark(x) { const [lx, lz, rot] = o.mark ?? [0, -d * 0.45]; return new Stage(x.c, x.rng, x.room.x + lx, x.room.z + lz, rot ?? 0, x.room.id); }, // auch bei der Jagd: Der Raum ist schon eingerichtet
  };
  return m;
}

// ------------------------------------------------------------ Formen, alle um den Nullpunkt
export const oval = (rx: number, rz: number): Sdf => (x, z) => (hypot(x / rx, z / rz) - 1) * Math.min(rx, rz);
/** Regelmäßiges Vieleck, `off` dreht es */
export const ngon = (n: number, r: number, off = 0): Sdf => (x, z) => { const a = exact.atan2(x, z) - off, k = Math.PI / n, t = Math.abs(wrapAngle(a - Math.round(a / (2 * k)) * 2 * k)); return hypot(x, z) * exact.cos(t) - r * exact.cos(k); };
/** Stern mit `n` Zacken */
export const star = (n: number, r: number, inner: number, off = 0): Sdf => (x, z) => { const k = TAU / n, a = wrapAngle(exact.atan2(x, z) - off), t = Math.abs(a - Math.round(a / k) * k) / (k / 2); return (hypot(x, z) - (r + (inner - r) * Math.min(1, t * 1.15))) * 0.8; };
/** Bogenstück um den Punkt (fx, fz): Abstand `rad`, halbe Breite `half`, halber Winkel `span` */
export const crescent = (fx: number, fz: number, half: number, span: number): Sdf => { const rad = hypot(fx, fz), mid = exact.atan2(-fx, -fz); return (x, z) => { const d = hypot(x - fx, z - fz), a = Math.abs(wrapAngle(exact.atan2(x - fx, z - fz) - mid)); return Math.max(Math.abs(d - rad) - half, (a - span) * rad); }; };
export const box = (w: number, d: number, lx = 0, lz = 0, rot = 0, cut = 0): Sdf => sdBox(lx, lz, w, d, rot, cut);
export const join = (...l: Sdf[]): Sdf => (x, z) => { let d = Infinity; for (const f of l) d = Math.min(d, f(x, z)); return d; };
export const minus = (a: Sdf, b: Sdf): Sdf => (x, z) => Math.max(a(x, z), -b(x, z));
export const at = (f: Sdf, lx: number, lz: number, rot = 0): Sdf => { const c = exact.cos(rot), s = exact.sin(rot); return (x, z) => { const dx = x - lx, dz = z - lz; return f(dx * c - dz * s, dx * s + dz * c); }; };

// ------------------------------------------------------------ Umland
export const flood = (c: MapCanvas, fill: number) => { for (let i = 0; i < c.fill.length; i++) if (c.solid[i]) c.fill[i] = fill; };
/** Körper aus Fels, Mauer oder Leere außerhalb der Räume */
export const mass = (c: MapCanvas, sd: Sdf, at0: Pt, reach: number, fill: number, rough = 0.4) => c.tint((x, z) => sd(x - at0.x, z - at0.z), at0, reach, fill, rough);
/** Requisit auf fester Kulisse, nie im Weg */
export const plant = (c: MapCanvas, kind: PropKind, x: number, z: number, rot: number, o: PropOpts = {}) => c.prop(kind, x, z, { rot, variant: 0, inSolid: true, tall: true, ...o });
export const roomOf = (p: Plan, k: string): GenRoom => p.byKey[k]!;
export { G, SOLID };
