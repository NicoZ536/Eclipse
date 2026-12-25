/**
 * Bausatz für die Abschnitte der Jagden: Umland, Wege, Raumformen und Räume beschreibt jede Jagd selbst, der Bausatz setzt sie zusammen und zieht den Bewuchs ein.
 * Grundrisse: gen/sections/hunts. Formen und kleine Helfer kommen aus dem Bausatz der Aschelande. Ottmars Keller nutzen den der Frostkrone, denn dort gilt die Kälte.
 */
import type { PropKind } from '../../../../../contracts/ids';
import { dist } from '../../../../../core/math';
import { GROUND as G, ICED, SOLID, THAWED, type MapCanvas, type Pt } from '../../canvas';
import type { GenLink, GenRoom, Plan } from '../../plan';
import { calm } from '../ashlands_scenes';
import { blob, type Shape } from '../ashlands_kit';
import { edge, lowFront, scatter } from '../shared';
import type { RegionGen, RoomModule } from '../types';

export interface HuntLook {
  /** zwischen den Räumen, solange `land` nichts anderes malt */ base: number; floor: number;
  land?(c: MapCanvas, p: Plan, at: (x: number, z: number) => Pt): void;
  shape?: Record<string, Shape>; /** halbe Breite und Belag der Wege, Spur in ihrer Mitte */ way: { half: number; ground: number; rough?: number; trail?: number; lay?(c: MapCanvas, l: GenLink): void };
  rooms: Record<string, RoomModule>; wayside?: RegionGen['wayside'];
  /** Flecken im Boden: von, nach, Größe, Schwelle */ mottle?: [number, number, number, number][];
  /** Bewuchs an den Rändern: Füllung, Arten, Dichte */ rims: [number, PropKind[], number][];
  /** Kleinteile: Arten, Dichte, Größe, nur auf diesen Böden */ crumbs?: [PropKind[], number, [number, number], number[]?][];
  finish?(c: MapCanvas, p: Plan): void;
}
const signOf = (p: Plan, r: GenRoom) => Object.keys(p.byKey).find((k) => p.byKey[k] === r)!;

export function trek(l: HuntLook, whole: RegionGen): RegionGen {
  const def = blob(), w = l.way;
  return {
    ...whole, sections: undefined, chart: undefined, mini: undefined, base: l.base, ground: l.floor, route: 'organic', module: (p, r) => l.rooms[signOf(p, r)],
    land(c, p) { l.land?.(c, p, (x, z) => ({ x, z })); calm(c); },
    room(c, r, x) { (l.shape?.[signOf(x.plan, r)] ?? l.shape?._ ?? def)(c, r, x, l.floor); },
    link(c, k) {
      if (k.kind !== 'secret' && w.lay) w.lay(c, k); else c.carvePath(k.pts, k.kind === 'main' ? w.half : Math.min(3, w.half), w.ground, w.rough ?? 0.8);
      c.carvePath(k.pts, 2.6, w.ground); c.keepPath(k.pts.filter((q) => dist(q.x, q.z, k.a.x, k.a.z) > k.a.r * 0.75 && dist(q.x, q.z, k.b.x, k.b.z) > k.b.r * 0.75), 2.3);
    },
    wayside(s, k, i, side, half) { l.wayside?.(s, k, i, side, half); },
    finish(c, p) {
      (l.mottle ?? []).forEach(([a, b, size, t], i) => c.speckle(a, b, size, t, 81 + i));
      if (w.trail !== undefined) for (const k of p.links) if (k.kind === 'main') c.paintPath(k.pts, 1.5, w.trail, 0.5);
      calm(c, 1); l.finish?.(c, p); lowFront(c); for (const q of c.props) if (ICED.has(q.kind) && (q.variant ?? 0) < THAWED) q.variant = THAWED; // hier ist nichts vereist
      for (const [fill, kinds, chance] of l.rims) edge(c, 3, chance, kinds, { fill: [fill], scale: [0.8, 1.25] });
      const middle = (x: number, z: number) => p.rooms.some((r) => dist(x, z, r.x, r.z) < r.r * 0.55);
      (l.crumbs ?? []).forEach(([kinds, chance, size, on], i) => scatter(c, 3.2, chance, 8, 23 + i, kinds, (g, x, z) => (!on || on.includes(g)) && !middle(x, z), size));
    },
  };
}
export { G, SOLID };
export { BACK, sdBox, sdCircle, sdEllipse } from '../../canvas';
export { arch, band, blob, bowl, court, fwd, hero, hole, lake, line, out, posts, rails, room, row, scenes, set, square, type Shape } from '../ashlands_kit';
export type { MapCanvas, Plan, GenLink, Pt };
export type { RoomCtx, Stage } from '../../stage';
