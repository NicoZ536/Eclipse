/**
 * Bausatz für die Abschnitte der Wüste: Jeder Auftrag beschreibt Umland, Wege, Raumformen und Räume selbst (docs/MISSIONEN.md). Grundrisse: gen/sections/lightsands.ts, die Räume
 * tragen hier dieselben Zeichen. Was überall gilt, macht der Bausatz: Jeder Kampf- und Zielraum bekommt Windsteine und eine Kurbel, der Turm steht, wo der Grundriss ihn hinsetzt.
 */
import { exact } from '../../../../core/exact';
import type { PropKind } from '../../../../contracts/ids';
import type { PropPlacement } from '../../../../contracts/sim';
import { TAU, dist } from '../../../../core/math';
import { SHADES, SHADE_LEN, WALL_SHADE } from '../../beam';
import { BACK, GROUND, SOLID, sdCircle, type MapCanvas, type Pt } from '../canvas';
import { jammed, propSpot, thingSpot } from '../outline';
import type { GenRoom, Plan } from '../plan';
import { Stage, type RoomCtx } from '../stage';
import { calm } from './ashlands_scenes';
import type { Shape } from './ashlands_kit';
import * as L from './lightsands_scenes';
import type { RegionGen, RoomModule } from './types';

export interface SandRoom extends RoomModule { /** Windsteine im Raum, sonst drei */ stones?: number; /** ohne Kurbel: Der Ablauf bringt seine eigene mit, oder hier fällt kein Licht */ crank?: false }
export interface SandLook {
  /** was zwischen den Räumen liegt, solange `land` nichts anderes malt; sonst Dünen */ base?: number; /** Boden, sonst Sand */ floor?: number;
  land?(c: MapCanvas, p: Plan): void; /** Raumform je Zeichen, `_` für alle übrigen; sonst vom Wind geformt */ shape?: Record<string, Shape>; route?: RegionGen['route'];
  rooms: Record<string, SandRoom>; /** Szenen am Wegrand; sonst Lampen, Säulen und Spiegel wie im ganzen Gebiet */ wayside?: RegionGen['wayside']; finish?(c: MapCanvas, p: Plan): void;
  /** Zwischenboss dieses Abschnitts und sein Raum */ mini?: string; /** keine alten Lichtrinnen und Buchten im Umland */ bare?: true;
}
const signOf = (p: Plan, r: GenRoom) => Object.keys(p.byKey).find((k) => p.byKey[k] === r)!;
/** Raum: Name, Einrichtung und, wo nötig, Form des Bodens, Zahl der Steine, Platz des Ziels */
export const room = (name: string, dress: (x: RoomCtx) => void, o: Partial<SandRoom> = {}): SandRoom => ({ name, dress, ...o });
export const rim = (x: RoomCtx, n: number, kinds: readonly (PropKind | null)[], scale = 1) => x.rim(n, x.room.r - 0.6, (s, i) => L.row(s, kinds, i, scale));

export function sands(l: SandLook, whole: RegionGen): RegionGen {
  const floor = l.floor ?? whole.ground, fitted = new Map<string, RoomModule>();
  for (const [k, m] of Object.entries(l.rooms)) fitted.set(k, { ...m, shape(x) { m.shape?.(x); const s = x.room.slot; if (s !== 'fight' && s !== 'key') return; if (m.stones !== 0) L.stones(x, m.stones ?? 3); if (m.crank !== false) L.crank(x); } });
  return {
    ...whole, sections: undefined, base: l.base ?? SOLID.forest, ground: floor, route: l.route ?? 'organic', module: (p, r) => fitted.get(signOf(p, r)), ...(l.mini ? { mini: { ...fitted.get(l.mini)!, boss: whole.mini!.boss } } : { mini: undefined }),
    land(c, p) {
      L.ridges(c); if (!l.bare) L.channels(c, p); const t = L.towerOf(p); c.tint(sdCircle(t.x, t.z, 9), t, 12, SOLID.ruin, 1); l.land?.(c, p); if (p.boss.slot === 'boss') L.headland(c, p); calm(c); if (!l.bare) L.wayBays(c, p, 4);
    },
    room(c, r, x) { const s = l.shape?.[signOf(x.plan, r)] ?? (r.slot === 'boss' ? undefined : l.shape?._); if (s) s(c, r, x, floor); else whole.room(c, r, x); },
    wayside(s, k, i, side, half) { (l.wayside ?? whole.wayside)(s, k, i, side, half); },
    finish(c, p) { whole.finish(c, p); l.finish?.(c, p); untangle(c); },
  };
}

/** Zuletzt: Was flach neben Kurbel, Spiegel oder Brunnen liegt und in sie hineinragt, entfällt. Ein Windstein, der zu dicht steht, rückt weg, denn seinen Schatten braucht der Raum. */
function untangle(c: MapCanvas) {
  const things = c.interactables.flatMap((i) => (i.kind === 'breakable' ? [] : thingSpot(i) ?? [])), hit = (p: PropPlacement) => { const s = propSpot(p); return s ? things.find((t) => jammed(t, s)) : undefined; }, gone = new Set<PropPlacement>();
  for (const p of c.props) {
    if (p.hidden) continue; const t = hit(p); if (!t) continue; if (p.kind !== 'wind_stone') { if (p.collide <= 0) gone.add(p); continue; }
    const { x, z } = p, away = exact.atan2(x - t.x, z - t.z), free = () => !hit(p) && !c.lane[c.idx(p.x, p.z)] && c.props.every((o) => o === p || o.collide <= 0 || dist(o.x, o.z, p.x, p.z) > o.collide + p.collide); let ok = false;
    for (let d = 0.3; d <= 1.8 && !ok; d += 0.3) for (const turn of [0, 0.5, -0.5, 1, -1]) { p.x = x + exact.sin(away + turn) * d; p.z = z + exact.cos(away + turn) * d; if ((ok = free())) break; }
    if (!ok) { p.x = x; p.z = z; }
  }
  if (gone.size) c.props = c.props.filter((p) => !gone.has(p));
}

/** Wirft dieser Stein seinen Schatten auf den Punkt? Etwas breiter gerechnet als im Spiel, damit der ganze Spiegel frei steht */
function hides(p: Pt & { collide: number }, t: Pt, q: Pt): boolean { const l = dist(p.x, p.z, t.x, t.z) || 1, ux = (p.x - t.x) / l, uz = (p.z - t.z) / l, dx = q.x - p.x, dz = q.z - p.z, along = dx * ux + dz * uz; return along > -0.5 && along < SHADE_LEN + 0.5 && Math.abs(dx * uz - dz * ux) < p.collide + 0.4; }
/** Platz für einen großen Spiegel, der Turmlicht fangen soll: halb hinten im Raum, ohne Wand oder Stein zwischen ihm und dem Turm */
export function sunSpot(x: RoomCtx): Stage {
  const { c, room: r } = x, t = L.towerOf(x.plan), lit = (q: Pt) => { const a = exact.atan2(t.x - q.x, t.z - q.z); for (let k = 0; k <= WALL_SHADE + 1.5; k += 0.5) if (!c.open(q.x + exact.sin(a) * k, q.z + exact.cos(a) * k)) return false; return !c.props.some((p) => SHADES.has(p.kind) && !p.hidden && hides(p, t, q)); };
  let best: Pt | null = null, near = Infinity; for (let d = r.core ? r.core + 1.8 : 1; d < r.r - 3.4; d += 0.6) for (let i = 0; i < 24; i++) { const a = (i / 24) * TAU, q = x.at(a, d); if (!c.clear(q.x, q.z, 1.7, { lane: true }) || !lit(q) || c.interactables.some((o) => dist(o.x, o.z, q.x, q.z) < 3.4)) continue; const far = Math.abs(d - r.r * 0.42) - exact.cos(a - BACK) * 1.6; if (far < near) { near = far; best = q; } }
  const q = best ?? x.at(BACK, r.r * 0.3), s = new Stage(c, x.rng, q.x, q.z, BACK + Math.PI, r.id); s.paint(2.4, GROUND.slab, 0.3); s.put('urn', 1.9, 0.4, 0.4, { scale: 0.8 }); s.put('rubble', -2, 0.5, 0, { scale: 0.6 }); return s;
}
export { BACK, GROUND as G, SOLID, sdBox, sdCircle, sdEllipse } from '../canvas';
export { arch, band, blob, bowl, court, fwd, hero, lake, line, posts, row, scenes, set, square, type Scene, type Shape } from './ashlands_kit';
export { landmark } from './shared';
export { L };
export * as P from './lightsands_scenes2';
export type { MapCanvas, Plan, Pt, RoomCtx };
