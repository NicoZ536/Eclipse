/**
 * Bausatz für die Abschnitte der Frostkrone: Jeder Auftrag beschreibt Umland, Wege, Raumformen und Räume selbst (docs/MISSIONEN.md).
 * Der Grundriss steht in gen/sections/frostcrown.ts, die Räume tragen hier dieselben Zeichen. Formen und kleine Helfer kommen aus dem Bausatz der Aschelande.
 */
import type { PropKind } from '../../../../contracts/ids';
import { dist, hypot } from '../../../../core/math';
import { GROUND, SOLID, type MapCanvas, type Pt } from '../canvas';
import type { GenLink, GenRoom, Plan } from '../plan';
import { siteOf } from '../sites';
import type { RoomCtx } from '../stage';
import { calm } from './ashlands_scenes';
import { blob, type Shape } from './ashlands_kit';
import * as C from './frostcrown_scenes';
import * as P from './frostcrown_scenes2';
import { lowFront, scatter } from './shared';
import type { RegionGen, RoomModule } from './types';

export interface FrostRoom extends RoomModule { /** Feuerschalen im Raum, sonst eine. Wo jemand Wärme mitbringt (Schlitten), genügt keine */ fires?: number }
export interface FrostLook {
  /** was zwischen den Räumen liegt, solange `land` nichts anderes malt; sonst Fels */ base?: number; /** Boden, sonst Schnee */ floor?: number;
  /** Umland; `at` rechnet Koordinaten des Grundrisses in die der Karte um */ land?(c: MapCanvas, p: Plan, at: (x: number, z: number) => Pt): void;
  /** Raumform je Zeichen, `_` für alle übrigen; sonst eine unregelmäßige Fläche */ shape?: Record<string, Shape>;
  route?: RegionGen['route']; /** eigener Bau der Wege; sonst verschneite Straße, über Abgründen eine Steinbrücke */ lay?(c: MapCanvas, l: GenLink): void;
  rooms: Record<string, FrostRoom>;
  /** Szenen am Wegrand, alle sechs Meter und auf beiden Seiten; sonst Fackeln, Wehen und Tannen */ wayside?: RegionGen['wayside'];
  /** Pflaster bleibt vom Schnee frei, etwa in Sälen */ swept?: boolean; /** Kleinteile auf dem Schnee */ crumbs?: PropKind[];
  finish?(c: MapCanvas, p: Plan): void;
}
const signOf = (p: Plan, r: GenRoom) => Object.keys(p.byKey).find((k) => p.byKey[k] === r)!;
const strung = new WeakSet<GenLink>();

/** Raum: Name, Einrichtung und, wo nötig, Boden und Zahl der Feuerschalen */
export const room = (name: string, dress: (x: RoomCtx) => void, o: Partial<FrostRoom> = {}): FrostRoom => ({ name, dress, ...o });
/** Reihe entlang der Wand, vom Schnee halb begraben */
export const rim = (x: RoomCtx, n: number, kinds: readonly (PropKind | null)[], scale = 1, margin = 0.6) => x.rim(n, x.room.r - margin, (s, i) => C.row(s, kinds, i, scale));

export function frost(l: FrostLook, whole: RegionGen): RegionGen {
  const floor = l.floor ?? GROUND.snow, def = blob(), fitted = new Map<string, RoomModule>();
  for (const [k, m] of Object.entries(l.rooms)) fitted.set(k, { ...m, shape(x) { m.shape?.(x); if (m.fires !== 0) C.bowls(x, m.fires ?? 1, x.room.slot === 'start' ? 1 : 0); } });
  return {
    ...whole, sections: undefined, base: l.base ?? SOLID.cliff, ground: floor, route: l.route ?? 'organic', module: (p, r) => fitted.get(signOf(p, r)),
    land(c, p) {
      const n = siteOf(p.layout)!.layout!, s = p.start, [, sx, sz] = n.nodes[n.start!]!, turned = hypot(s.x - sx, s.z - sz) > hypot(s.x - sz, s.z - sx);
      l.land?.(c, p, (x, z) => (turned ? { x: z, z: x } : { x, z })); calm(c);
    },
    room(c, r, x) { const s = l.shape?.[signOf(x.plan, r)]; if (r.slot === 'boss' && !s) return whole.room(c, r, x); (s ?? l.shape?._ ?? def)(c, r, x, floor); },
    link(c, k) {
      if (!l.lay || k.kind === 'secret') return whole.link(c, k); l.lay(c, k);
      c.carvePath(k.pts, 2.6, floor); c.keepPath(k.pts.filter((q) => dist(q.x, q.z, k.a.x, k.a.z) > k.a.r * 0.75 && dist(q.x, q.z, k.b.x, k.b.z) > k.b.r * 0.75), 2.3);
    },
    // Auf langen Wegen steht eine Feuerschale in einer Bucht
    wayside(s, k, i, side, half) { if (!l.wayside) return whole.wayside(s, k, i, side, half); if (!strung.has(k)) { strung.add(k); C.wayBowl(s.c, k); } l.wayside(s, k, i, side, half); },
    finish(c, p) {
      P.hardy(c); P.roads(c, p); if (!l.swept) P.snowfall(c, p); l.finish?.(c, p); lowFront(c); P.verge(c);
      const calmly = (x: number, z: number) => p.rooms.some((r) => dist(x, z, r.x, r.z) < r.r * (r.slot === 'boss' ? 1.1 : 0.6)); scatter(c, 3.4, 0.3, 9, 23, l.crumbs ?? ['rock', 'snow_drift', 'rock'], (g, x, z) => g === GROUND.snow && !calmly(x, z), [0.22, 0.4]);
      P.hardy(c); C.clearBowls(c);
    },
  };
}
export { BACK, GROUND as G, SOLID, sdBox, sdCircle, sdEllipse } from '../canvas';
export { arch, band, blob, bowl, court, fwd, hero, hole, lake, line, out, posts, row, scenes, set, square, type Item, type Scene, type Shape } from './ashlands_kit';
export { landmark, wall } from './shared';
export { C, P };
export type { GenLink, GenRoom, MapCanvas, Plan, Pt, RoomCtx };
