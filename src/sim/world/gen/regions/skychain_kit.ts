/**
 * Bausatz der Kette: Glieder, Halteringe und kleine Szenen, dazu die Abschnitte der Aufträge (docs/MISSIONEN.md).
 * Grundrisse: gen/sections/skychain, Räume dort unter denselben Zeichen in skychain_story und skychain_free. Den Zusammenbau übernimmt der Bausatz der Jagden.
 */
import { exact } from '../../../../core/exact';
import { TAU, dist, wrapAngle } from '../../../../core/math';
import { GROUND, SOLID, sdBox, sdCircle, type MapCanvas, type Sdf } from '../canvas';
import type { GenLink, Plan } from '../plan';
import { Stage, type RoomCtx } from '../stage';
import { both, crag, lay, polar, splits, tone } from './citadel_scenes';
import { trek, type HuntLook } from './hunts/kit';
import { lining, wall } from './shared';
import type { RegionGen, RoomModule } from './types';

export const G = GROUND;
/** Richtung des Wegs durch diesen Platz: Die langen Seiten des Glieds liegen in Zugrichtung. */
export const along = (x: RoomCtx) => { const [a = 0, b = a + Math.PI] = x.exits; return exact.atan2(exact.sin(a) - exact.sin(b), exact.cos(a) - exact.cos(b)); };
/** Länglicher Umriss mit runden Enden */
export const oval = (x: RoomCtx, half: number, wide: number): Sdf => { const r = x.room, a = along(x), p = polar(r, a, half), q = polar(r, a + Math.PI, half); return both(sdBox(r.x, r.z, wide, half, a), sdCircle(p.x, p.z, wide), sdCircle(q.x, q.z, wide)); };
/** Geschmiedetes Glied: heller Rand aus Eisen, dunklere Fläche, eine Naht quer darüber */
export function link(x: RoomCtx, half = 0.3, wide = 0.92) {
  const r = x.room.r, sd = oval(x, r * half, r * wide); lay(x, sd, G.stone, 0.12); tone(x, (px, pz) => sd(px, pz) + 1.7, G.tile); const a = along(x) + Math.PI / 2, p = polar(x.room, a, r * wide), q = polar(x.room, a + Math.PI, r * wide);
  tone(x, sdBox((p.x + q.x) / 2, (p.z + q.z) / 2, 0.5, r * wide, a), G.path);
}
/** Halteringe und Bolzen: Ringe auf zwei Dritteln des Radius, Bolzen weiter außen dazwischen; Ausgänge bleiben frei. */
export function fittings(x: RoomCtx, rings = 4, bolts = true) {
  const { room: r } = x, off = x.rng.range(0, 1.2), taken: number[] = [], free = (a: number, gap: number, apart: number) => x.exits.every((e) => Math.abs(wrapAngle(e - a)) > gap) && taken.every((t) => Math.abs(wrapAngle(t - a)) > apart);
  const spot = (want: number, far: number, gap: number) => { for (const [d, apart] of [[far, 0.5], [far, 0.36], [far * 0.8, 0.3]] as const) for (let k = 0; k < 48; k++) { const a = want + (k % 2 ? 1 : -1) * Math.ceil(k / 2) * 0.13; if (!free(a, gap, apart)) continue; const s = x.at(a, Math.min(d, wall(x, a) - 1.4)); if (!x.c.clear(s.x, s.z, 0.9, { lane: true })) continue; taken.push(a); return s; } return null; };
  for (let i = 0; i < rings; i++) spot(off + (i / rings) * TAU, r.r * 0.62, 0.34)?.thing('hold_ring', 0, 0, { radius: 0.5 });
  if (bolts) for (let i = 0; i < 3; i++) spot(off + 0.6 + (i / 3) * TAU, r.r * 0.8, 0.4)?.thing('chain_bolt', 0, 0, { radius: 1.3, hold: 1.6, data: { n: i } });
}
/** Mitte eines Rings aussparen: Durch das Glied sieht man in die Tiefe. */
export const hole = (x: RoomCtx, k = 1) => { const p = x.room; x.c.block(sdCircle(p.x, p.z, 3 * k), p, 5, SOLID.void, 0.15); };
export const rim = (x: RoomCtx, n: number, kinds: (Parameters<Stage['put']>[0] | null)[], scale = 1) => lining(x, n, 0.9, (s, i) => { const k = kinds[i % kinds.length]; if (k) s.put(k, 0, 0, s.rng.range(-0.2, 0.2), { scale }); });

const FLAT = { collide: 0 } as const;
// ------------------------------------------------------------ Kleine Szenen
export const tools = (s: Stage) => { s.paint(2.6, G.dirt, 0.6); s.put('table', 0, -0.8, 0.1); s.put('weapon_rack', -2.2, -0.9, 0.4); s.put('crate', 1.9, -1, 0.3); s.put('barrel', 2.3, 0.1); s.put('candles', 0.9, 0.5); };
export const spares = (s: Stage) => { s.put('chain_link', 0, -0.9, 0.3); s.put('chain_link', 2.3, -0.5, 1.2, { scale: 0.75 }); s.put('crate', -2, -0.6, 0.6); s.litter(['rubble'], 3, 1.6, 0, 0.6, { ...FLAT, scale: 0.5 }); };
export const bunks = (s: Stage) => { s.put('tent', 0, -1.2); s.put('fur_rug', -2.4, 0, 0.5); s.put('fur_rug', 2.3, 0.1, -0.4); s.put('lantern', 1.4, 0.8); s.put('urn', -1.5, 0.9); };
export const fireplace = (s: Stage) => { s.paint(2.8, G.ash, 0.8); s.put('cold_forge', 0, -1.1); s.put('bellows', 2.4, -0.6, -0.5); s.put('barrel', -2.2, -0.4); s.put('brazier', -1.5, 0.9); };
export const winch = (s: Stage) => { s.put('gearwork', 0, -1); s.put('chain_pillar', -2.4, -0.7); s.put('crate', 2.1, -0.4, 0.4, { scale: 0.9 }); };
export const slag = (s: Stage) => { s.paint(3, G.ash, 1.2); s.put('obsidian', 0, -1.1, 0.2); s.put('obsidian', 1.7, -0.7, 1, { scale: 0.7 }); s.put('rubble', -1.7, -0.5); s.litter(['rubble', 'rock'], 4, 1.9, 0, 0.5, { ...FLAT, scale: 0.6 }); };
export const watch = (s: Stage) => { s.put('banner', -1.6, -0.9, 0.1); s.put('banner', 1.6, -1, -0.1); s.put('brazier', 0, -1); s.put('weapon_rack', 2.9, -0.3, -0.5); };
export const graves = (s: Stage) => { for (const k of [-1, 0, 1]) s.put('gravestone', k * 1.5, -0.9 - Math.abs(k) * 0.2, k * 0.1); s.put('candles', 0.7, 0.4); s.put('urn', -0.9, 0.5); };
export const press = (s: Stage) => { s.put('drop_hammer', 0, -1.1); s.put('barrel', 2.4, -0.4); s.put('chain_link', -2.6, -0.4, 0.8, { scale: 0.7 }); };


// ------------------------------------------------------------ Wege
/** Steg aus Kettenplatten: quer liegende Fugen im gleichen Abstand */
export function plates(c: MapCanvas, l: GenLink) {
  c.carvePath(l.pts, 2.9, G.stone, 0.1); c.paintPath(l.pts, 1.9, G.tile);
  for (let i = 2; i < l.pts.length - 2; i += 2) { const p = l.pts[i]!, q = l.pts[i + 1]!; c.paint(sdBox(p.x, p.z, 2.6, 0.45, exact.atan2(q.x - p.x, q.z - p.z)), p, 4, G.path); }
}
/** Neben den Stegen hängen lose Glieder, damit die Kette auch zwischen den Plätzen zu sehen ist */
export function hangLinks(c: MapCanvas, p: Plan, scale = 1.25) {
  for (const l of p.links) { const m = l.pts[Math.floor(l.pts.length / 2)]!, n = l.pts[Math.floor(l.pts.length / 2) + 1]!, a = exact.atan2(n.x - m.x, n.z - m.z); for (const k of [-1, 1]) { const q = polar(m, a + (k * Math.PI) / 2, 4.6); if (!c.open(q.x, q.z)) new Stage(c, c.rng, q.x, q.z, a).put('chain_link', 0, 0, 0, { inSolid: true, tall: true, scale, collide: 0 }); } }
}

// ------------------------------------------------------------ Abschnitte der Aufträge
export interface ChainRoom extends RoomModule { /** Halteringe im Raum: Nur dort zieht die Kette an (sim/world/climb/pull) */ rings?: number }
export interface ChainLook extends Omit<HuntLook, 'rooms'> { rooms: Record<string, ChainRoom>; /** Größe der losen Glieder neben den Stegen, 0 = keine */ loose?: number }
export const room = (name: string, dress: (x: RoomCtx) => void, o: Partial<ChainRoom> = {}): ChainRoom => ({ name, dress, ...o });
export function chain(l: ChainLook, whole: RegionGen): RegionGen {
  const rooms = Object.fromEntries(Object.entries(l.rooms).map(([k, m]) => [k, { ...m, shape(x: RoomCtx) { m.shape?.(x); if (m.rings) fittings(x, m.rings, false); } }]));
  return trek({ ...l, rooms, finish(c, p) { if (l.loose !== 0) hangLinks(c, p, l.loose); l.finish?.(c, p); } }, whole);
}
export { SOLID, sdCircle, sdBox, crag, lay, tone, splits, both, polar, wall };
export { BACK } from '../canvas';
export { band, blob, bowl, court, fwd, hero, hole as pit, lake, line, out, posts, rails, row, scenes, set, square, type Scene, type Shape } from './ashlands_kit';
export type { HuntLook, RoomCtx, Stage };
