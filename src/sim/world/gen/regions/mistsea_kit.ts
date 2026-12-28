/**
 * Bausatz für die Abschnitte des Nebelmeers: Jeder Auftrag beschreibt Umland, Wege, Raumformen und Räume selbst (docs/MISSIONEN.md). Grundrisse: gen/sections/mistsea, die Räume tragen
 * hier dieselben Zeichen. Rundherum liegt Meer. Strecken mit dem Boot legt gen/sea/launch an, flache Stellen (`G.shallow`) sind Watt: Bei Flut watet man hindurch.
 */
import type { IsleId } from '../../../../contracts/ids';
import type { PropKind } from '../../../../contracts/ids';
import { dist } from '../../../../core/math';
import { GROUND as G, SOLID, sdCircle, sdEllipse, type MapCanvas, type Pt } from '../canvas';
import { launch, type Course } from '../sea/launch';
import { sample, type Plan } from '../plan';
import type { RoomCtx } from '../stage';
import { trek, type HuntLook } from './hunts/kit';
import type { RegionGen, RoomModule } from './types';
import { coreOf, ground, off, things } from './wasser_kit';

export interface SeaLook extends HuntLook { isle: IsleId; /** Fahrwasser je Bootsstrecke, in der Reihenfolge des Grundrisses */ courses?: Course[] }

export function sea(l: SeaLook, whole: RegionGen): RegionGen {
  const g = trek(l, whole);
  return {
    ...g,
    link(c, k) { if (!k.sail) return g.link(c, k); c.carvePath(k.pts, 2.6, G.shallow); c.keepPath(k.pts.filter((q) => [k.a, k.b].every((r) => dist(q.x, q.z, r.x, r.z) > r.r * 0.9)), 3); },
    wayside(s, k, i, side, half) { if (!k.sail) g.wayside(s, k, i, side, half); },
    last: (m, p, rng) => launch(m, p, l.isle, rng, l.courses),
  };
}
/** Festland zwischen den genannten Räumen: Hügel aus `fill`, die sich nie bis an den Außenrand schieben */
export function ridge(c: MapCanvas, fill: number, rough: number, ...at: [number, number, number][]) { for (const [x, z, r] of at) c.tint(sdCircle(x, z, r), { x, z }, r + 4, fill, rough); }
/** Saum aus Fels oder Dünen um die genannten Räume, zum Meer hin offen */
export function shore(c: MapCanvas, p: Plan, keys: string, fill: number, wide = 2.4, rough = 1.6) { for (const k of keys) { const r = p.byKey[k]; if (r) c.tint(sdCircle(r.x, r.z, r.r + wide), r, r.r + wide + 3, fill, rough); } }
/** Watt entlang des Wegs zwischen zwei Räumen */
export function flats(c: MapCanvas, p: Plan, pairs: string, half = 3) { for (const s of pairs.split(' ')) for (const l of p.links) if ((l.a === p.byKey[s[0]!] && l.b === p.byKey[s[1]!]) || (l.b === p.byKey[s[0]!] && l.a === p.byKey[s[1]!])) c.paintPath(sample(l.pts, 1).filter((q) => [l.a, l.b].every((r) => dist(q.x, q.z, r.x, r.z) > r.r * 0.8)), half, G.shallow, 0.5); }
/** Flache Senke im Raum, `u`/`v` in Metern von der Mitte: bei Flut unter Wasser */
export const pool = (u: number, v: number, w: number, d = w, turn = 0) => (x: RoomCtx) => { const at: Pt = { x: x.room.x + u, z: x.room.z + v }; x.c.paint(sdEllipse(at.x, at.z, w, d, turn), at, Math.max(w, d) + 3, G.shallow, 0.7); };
export const floor = (r: number, ground: number, rough = 1.2) => (x: RoomCtx) => x.mid().paint(r, ground, rough);
/** mehrere Bodenflächen nacheinander */
export const lay = (...f: ((x: RoomCtx) => void)[]) => ({ shape: (x: RoomCtx) => { for (const q of f) q(x); } });
export const rim = (x: RoomCtx, n: number, kinds: readonly (PropKind | null)[], scale = 1) => line(x, n, 0.8, kinds, scale);
/** Raum in Kurzschrift (wasser_kit): Boden und Dinge in Bildmaßen, `mark` = Platz des Ziels. `S` ist Watt und steht bei Flut unter Wasser, `B` bleibt immer tief */
export const spot = (name: string, soil: string, list: string, mark?: [number, number]): RoomModule => ({ name, ...coreOf(soil), shape: (x) => ground(x, soil), dress: (x) => things(x, list), ...(mark ? { mark: off(...mark) } : {}) });
import { line } from './ashlands_kit';
export { SOLID, G };
export { arch, blob, bowl, court, fwd, hero, hole, lake, line, out, posts, room, row, scenes, set, square, type Shape } from './ashlands_kit';
export * as S from '../sea/scenes';
export type { MapCanvas, Plan, RoomCtx };
