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
import type { RegionGen, RoomModule } from './types';
import * as U from './undercity_scenes';

export const G = GROUND;
export interface CellarRoom extends RoomModule {
  /** Belag des leisen Wegs, `false` = keiner */ quiet?: number | false; /** Glocken im Raum, sonst zwei an Zielen und eine in Kampfräumen */ bells?: number;
  /** weiche Fläche rund um die Mitte, m: Hier schlafen welche, und man soll leise ans Ziel kommen */ soft?: number;
}
export interface CellarLook {
  /** was zwischen den Räumen liegt, solange `land` nichts anderes malt */ base?: number; /** Boden, sonst Stein */ floor?: number;
  land?(c: MapCanvas, p: Plan): void; /** Raumform je Zeichen, `_` für alle übrigen */ shape?: Record<string, Shape>;
  rooms: Record<string, CellarRoom>; /** Szenen am Wegrand; sonst Stützen, Erde und Kerzen wie im ganzen Gebiet */ wayside?: RegionGen['wayside']; finish?(c: MapCanvas, p: Plan): void;
  /** Raum des Zwischenbosses */ mini?: string;
}
const signOf = (p: Plan, r: GenRoom) => Object.keys(p.byKey).find((k) => p.byKey[k] === r)!;
export const room = (name: string, dress: (x: RoomCtx) => void, o: Partial<CellarRoom> = {}): CellarRoom => ({ name, dress, ...o });
/** Rand entlang der Wand, der hier und da Stücke fehlen */
export const rim = (x: RoomCtx, n: number, kinds: readonly (PropKind | null)[], scale = 1, margin = 0.45) => lining(x, n, margin, (s, i) => U.row(s, kinds, i, scale));

export function cellar(l: CellarLook, whole: RegionGen): RegionGen {
  const floor = l.floor ?? whole.ground, fitted = new Map<string, RoomModule>();
  for (const [k, m] of Object.entries(l.rooms)) fitted.set(k, { ...m, shape(x) {
    m.shape?.(x); const s = x.room.slot, goal = s === 'key'; if (s !== 'fight' && !goal && s !== 'start') return;
    if (m.soft) { x.mid().paint(m.soft, m.quiet || G.moss, 1.2); } if (m.quiet !== false && s !== 'start') U.quietWay(x, m.quiet ?? G.moss); const n = m.bells ?? (goal ? 2 : 1); if (n) U.chimes(x, n);
  } });
  return {
    ...whole, sections: undefined, base: l.base ?? SOLID.cliff, ground: floor, module: (p, r) => fitted.get(signOf(p, r)), ...(l.mini ? { mini: { ...fitted.get(l.mini)!, boss: whole.mini!.boss } } : { mini: undefined }),
    land(c, p) { for (const r of p.rooms) c.tint(sdCircle(r.x, r.z, r.r + 6), r, r.r + 9, SOLID.wall, 1.4); l.land?.(c, p); calm(c); },
    room(c, r, x) { const s = r.slot === 'boss' ? undefined : l.shape?.[signOf(x.plan, r)] ?? l.shape?._; if (s) s(c, r, x, floor); else whole.room(c, r, x); },
    wayside(s, k, i, side, half) { (l.wayside ?? whole.wayside)(s, k, i, side, half); },
    finish(c, p) { l.finish?.(c, p); whole.finish(c, p); for (const q of c.props) if (ICED.has(q.kind) && (q.variant ?? 0) < THAWED) q.variant = THAWED; /* hier unten ist nichts vereist */ },
  };
}
export { BACK, SOLID, sdBox, sdCircle, sdEllipse } from '../canvas';
export { arch, blob, bowl, court, fwd, hero, lake, posts, row, scenes, set, square, type Scene, type Shape } from './ashlands_kit';
export { U };
export type { MapCanvas, Plan, RoomCtx };
