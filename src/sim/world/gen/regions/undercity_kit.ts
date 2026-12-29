/**
 * Bausatz für die Abschnitte der Unterstadt: Jeder Auftrag beschreibt Umland, Raumformen und Räume selbst (docs/MISSIONEN.md). Grundrisse: gen/sections/undercity.ts, die Räume tragen hier dieselben Zeichen.
 * Was überall gilt, macht der Bausatz: In jedem Kampf- und Zielraum führt ein leiser Weg aus Moos oder Erde von Ausgang zu Ausgang, und es hängen Glocken, mit denen man die Blinden weglockt.
 */
import type { PropKind } from '../../../../contracts/ids';
import { GROUND, ICED, SOLID, THAWED, sdCircle, type MapCanvas } from '../canvas';
import type { GenRoom, Plan } from '../plan';
import type { RoomCtx } from '../stage';
import { calm } from './ashlands_scenes';
import type { Shape } from './ashlands_kit';
import { lining } from './shared';
import { plug } from './free_kit';
import type { RegionGen, RoomModule } from './types';
import * as U from './undercity_scenes';
import { draw, drawAt, marks, type Foot } from './valtheris_draw';
import { brush, pave } from './valtheris_plan';

export const G = GROUND;
export interface CellarRoom extends RoomModule {
  /** Belag des leisen Wegs, `false` = keiner */ quiet?: number | false; /** Glocken im Raum, sonst zwei an Zielen und eine in Kampfräumen */ bells?: number;
  /** weiche Fläche rund um die Mitte, m: Hier schlafen welche, und man soll leise ans Ziel kommen */ soft?: number;
  /** eigene Raumform; geht der des Looks vor */ foot?: Foot;
}
export interface CellarLook {
  /** was zwischen den Räumen liegt, solange `land` nichts anderes malt */ base?: number; /** Boden, sonst Stein */ floor?: number;
  land?(c: MapCanvas, p: Plan): void; /** Raumform je Zeichen, `_` für alle übrigen */ shape?: Record<string, Shape>;
  rooms: Record<string, CellarRoom>; /** Szenen am Wegrand; sonst Stützen, Erde und Kerzen wie im ganzen Gebiet */ wayside?: RegionGen['wayside']; finish?(c: MapCanvas, p: Plan): void;
  /** Raum des Zwischenbosses */ mini?: string;
  /** Dinge an den Wegen, in Kartenkoordinaten (Zeichnung wie in valtheris_draw) */ along?: string;
}
const signOf = (p: Plan, r: GenRoom) => Object.keys(p.byKey).find((k) => p.byKey[k] === r)!;
export const room = (name: string, dress: (x: RoomCtx) => void, o: Partial<CellarRoom> = {}): CellarRoom => ({ name, dress, ...o });
/**
 * Von Hand gezeichneter Keller: Form, Bodenbild (`pave`) und Requisiten (`draw`) in Raumkoordinaten, hinten im Bild liegt -u und -v. Das Wahrzeichen (`*`) steht, bevor Glocken und Ziele ihren Platz suchen.
 */
export const spot = (name: string, foot: Foot, plan: string, props: string, o: Partial<CellarRoom> = {}): CellarRoom => ({
  name, foot, dress: (x) => draw(x, marks(props, false)), ...o,
  shape(x) { if (plan) pave(plan, x.room.x, x.room.z, brush(x.c, x.room.id + 1, x.room)); o.shape?.(x); draw(x, marks(props, true)); },
});
/** Rand entlang der Wand, der hier und da Stücke fehlen */
export const rim = (x: RoomCtx, n: number, kinds: readonly (PropKind | null)[], scale = 1, margin = 0.45) => lining(x, n, margin, (s, i) => U.row(s, kinds, i, scale));

/** Leiser Weg und Glocken für einen Keller; in freien Expeditionen hängen hinter Toren zwei */
export const fit = (m: CellarRoom, free = false): RoomModule => ({ ...m, shape(x) {
  m.shape?.(x); if (free) plug(x.c, x.room); const s = x.room.slot, goal = s === 'key' || (free && x.room.lock); if (s !== 'fight' && !goal && s !== 'start') return;
  if (m.soft) { x.mid().paint(m.soft, m.quiet || G.moss, 1.2); } if (m.quiet !== false && s !== 'start') U.quietWay(x, m.quiet ?? G.moss); const n = m.bells && !free ? m.bells : m.bells === 0 ? 0 : goal ? 2 : 1; if (n) U.chimes(x, n);
} });
/** Umriss eines gezeichneten Kellers samt Mauer rundherum */
export function hollow(c: MapCanvas, r: GenRoom, foot: Foot, floor: number) { const edge = foot.sd(r.x, r.z); c.tint((a, b) => edge(a, b) - 3, r, foot.reach + 5, SOLID.wall); c.carve(edge, r, foot.reach + 3, floor, foot.rough, r.id + 1); }

export function cellar(l: CellarLook, whole: RegionGen): RegionGen {
  const floor = l.floor ?? whole.ground, fitted = new Map<string, RoomModule>();
  for (const [k, m] of Object.entries(l.rooms)) fitted.set(k, fit(m));
  return {
    ...whole, sections: undefined, base: l.base ?? SOLID.cliff, ground: floor, module: (p, r) => fitted.get(signOf(p, r)), ...(l.mini ? { mini: { ...fitted.get(l.mini)!, boss: whole.mini!.boss } } : { mini: undefined }),
    land(c, p) { for (const r of p.rooms) c.tint(sdCircle(r.x, r.z, r.r + 6), r, r.r + 9, SOLID.wall, 1.4); l.land?.(c, p); calm(c); },
    room(c, r, x) { const foot = l.rooms[signOf(x.plan, r)]?.foot; if (foot) { hollow(c, r, foot, floor); return; } const s = r.slot === 'boss' ? undefined : l.shape?.[signOf(x.plan, r)] ?? l.shape?._; if (s) s(c, r, x, floor); else whole.room(c, r, x); },
    wayside(s, k, i, side, half) { (l.wayside ?? whole.wayside)(s, k, i, side, half); },
    finish(c, p) { l.finish?.(c, p); if (l.along) drawAt(c, c.rng, { x: 0, z: 0, id: -1 }, l.along); whole.finish(c, p); for (const q of c.props) if (ICED.has(q.kind) && (q.variant ?? 0) < THAWED) q.variant = THAWED; /* hier unten ist nichts vereist */ },
  };
}
export { BACK, SOLID, sdBox, sdCircle, sdEllipse } from '../canvas';
export { arch, blob, bowl, court, fwd, hero, lake, posts, row, scenes, set, square, type Scene, type Shape } from './ashlands_kit';
export { box, cross, niches, round } from './valtheris_draw';
export { at, facing, plus } from './valtheris_plan';
export { U };
export type { MapCanvas, Plan, RoomCtx };
