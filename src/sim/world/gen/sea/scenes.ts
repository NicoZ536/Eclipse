/** Szenen der Inseln: Fischerdorf, Riff, Strandgut und das gestrandete Flaggschiff. Vorn (0, +z) liegt die Raummitte. */
import { exact as Math } from '../../../../core/exact';
import type { PropKind } from '../../../../contracts/ids';
import { GROUND as G, sdBox, sdCircle } from '../canvas';
import { place, lining } from '../regions/shared';
import type { RoomModule } from '../regions/types';
import type { RoomCtx, Stage } from '../stage';

type Scene = (s: Stage) => void;
const planks = (s: Stage, hw: number, hd: number, lz = 0) => { const p = s.w(0, lz); s.c.paint(sdBox(p.x, p.z, hw, hd, s.rot), p, hw + hd + 1, G.wood); };

// ---------------------------------------------------------------- Heringsholm
export const hut: Scene = (s) => { planks(s, 3.4, 2.6, -1.6); s.put('stilt_hut', 0, -2.4); s.put('lantern', 2.6, 0.2); s.put('barrel', -2.7, -0.2); s.put('crate', -2.6, 0.9, 0.4, { scale: 0.8 }); };
export const smokehouse: Scene = (s) => { s.paint(3, G.dirt, 0.8); s.put('smoke_hut', 0, -2.1); s.put('fish_rack', -2.8, -0.8, 0.5); s.put('firewood', 2.5, -0.9, -0.4); s.put('barrel', 2.5, 0.6); };
export const drying: Scene = (s) => { for (const x of [-2.4, 0, 2.4]) s.put('fish_rack', x, -1.6 + Math.abs(x) * 0.25, x * 0.12); s.put('crate', -1.2, 0.3, 0.5, { scale: 0.8 }); s.litter(['shells'], 3, 2.2, 0, 0.4, { collide: 0 }); };
export const netYard: Scene = (s) => { s.put('net_rack', -1.6, -1.4, 0.2); s.put('net_rack', 1.6, -1.6, -0.25); s.put('barrel', 3, -0.2); s.put('mooring', -3, 0.1); };
export const slipway: Scene = (s) => { planks(s, 2, 3.4, -1); s.put('boat', 0, -1.8, 1.57); s.put('mooring', -2.4, 0.6); s.put('crate', 2.5, 0.2, 0.3); s.put('lantern', 2.4, -2.2); };
export const kitchen: Scene = (s) => { planks(s, 3, 2.2, -1); s.put('hearth', 0, -2.3); s.put('table', -1.8, 0, 0.2); s.put('barrel', 2.4, -0.8); s.put('sacks', 2.6, 0.6, 0.4); };
export const memorial: Scene = (s) => { s.paint(2.6, G.stone, 0.6); s.put('figurehead', 0, -1.8); s.put('candles', -1.5, -0.4); s.put('candles', 1.5, -0.4); s.put('anchor', 2.5, -1.4, 0.5); };
export const boatShed: Scene = (s) => { planks(s, 3.4, 3, -1.4); s.put('sail_tent', -1.8, -2.2); s.put('boat', 1.8, -1.6, 0.4); s.put('woodpile', -2.7, 0.4, 0.3); };
export const market: Scene = (s) => { planks(s, 3.2, 2, -0.8); s.put('sail_tent', 0, -1.9); s.put('table', -2.4, -0.4, 0.4); s.put('barrel', 2.4, -0.7); s.put('fish_rack', 3.2, -2, -0.3); };

// ---------------------------------------------------------------- Glockenriff
export const stacks: Scene = (s) => { s.put('sea_stack', -1.3, -2.2, 0, { scale: 1.15 }); s.put('sea_stack', 1.7, -1.7, 1.2, { scale: 0.8 }); s.put('rock', 0.2, 0.2); s.put('kelp', -2.8, 0, 0, { collide: 0 }); };
export const tidepool: Scene = (s) => { s.paint(2.6, G.shallow, 0.9, 0, -0.8); s.put('coral', -1.8, -1.6); s.put('coral', 1.9, -1.2, 0, { scale: 0.8 }); s.litter(['shells', 'kelp'], 5, 2.2, 0, -0.5, { collide: 0 }); };
export const bellBuoy: Scene = (s) => { s.put('buoy', 0, -1.6, 0.2, { scale: 1.3 }); s.put('mooring', -1.9, -0.6); s.put('rock', 2, -1); s.put('kelp', 1.2, 0.4, 0, { collide: 0 }); };
export const cave: Scene = (s) => { s.put('rock_large', -2.2, -1.9); s.put('rock_large', 2.2, -2.1, 0.8); s.put('sea_stack', 0, -3.2, 0, { scale: 1.2 }); s.put('crystal_blue', 0.9, -1.2, 0, { scale: 0.7 }); s.put('shells', -0.6, -0.4, 0, { collide: 0 }); };
export const ropes: Scene = (s) => { s.put('bell_frame', 0, -2); s.put('bell_rope', -2.4, -0.7); s.put('lantern', 2.3, -0.9); };
export const nests: Scene = (s) => { s.put('rock_large', 0, -2); s.litter(['bones', 'driftwood', 'shells'], 5, 2.4, 0, -0.3, { collide: 0 }); s.put('sea_stack', 2.6, -2.4, 0, { scale: 0.8 }); };
export const signalStones: Scene = (s) => { s.ring('rune_stone', 5, 2.1, { from: 1.9, to: 4.4 }); s.put('brazier', 0, -1); };
export const driftCross: Scene = (s) => { s.put('driftwood', -1.1, -1.5, 0.6); s.put('driftwood', 1.2, -1.7, -0.5); s.put('buoy', 0, -2.8, 0, { scale: 0.9 }); s.put('kelp', 0, 0, 0, { collide: 0 }); };

// ---------------------------------------------------------------- Wrackstrand
export const ribs: Scene = (s) => { for (const k of [-1, 1]) for (let i = 0; i < 3; i++) s.put('ship_rib', k * 2.1, -3.2 + i * 1.7, k < 0 ? 0.2 : Math.PI + 0.2, { scale: 1 - i * 0.1 }); planks(s, 1.4, 2.6, -1.6); s.litter(['driftwood', 'crate'], 2, 1.2, 0, -0.4, { scale: 0.7 }); };
export const sternwreck: Scene = (s) => { s.put('ship_stern', 0, -2.6, 0.2); s.put('driftwood', -3.4, -0.4, 0.8); s.put('barrel', 3.1, -0.4); s.put('lantern', 2.4, 0.8); };
export const fallenMast: Scene = (s) => { s.put('mast', -1.8, -2.2, 0.3); s.put('driftwood', 1.4, -1.6, 1.3); s.put('net_rack', 3, -1.8, -0.3); s.put('shells', 0, 0.2, 0, { collide: 0 }); };
export const cargo: Scene = (s) => { s.put('crate', -1.3, -1.6, 0.2); s.put('crate', -0.2, -2.1, -0.3); s.put('barrel', 1.2, -1.5); s.put('crate', 1.9, -2.3, 0.7, { scale: 0.8 }); s.put('sacks', -2.5, -0.8, 0.4); };
export const breakers: Scene = (s) => { s.paint(3, G.dirt, 0.8); s.put('woodpile', -2.2, -1.8, 0.2); s.put('woodpile', 2.2, -1.7, -0.3); s.put('weapon_rack', 0, -2.4); s.put('stump', 0.3, -0.2); };
export const figureheads: Scene = (s) => { s.put('figurehead', -2.2, -1.7, 0.3); s.put('figurehead', 0, -2.4); s.put('figurehead', 2.2, -1.8, -0.3); s.put('candles', 0, -0.6); };
export const anchors: Scene = (s) => { s.put('anchor', -1.7, -1.6, 0.4); s.put('anchor', 1.8, -2, -0.6, { scale: 1.2 }); s.put('chain_link', 0, -0.7, 0.8, { scale: 0.7 }); };
export const survivorCamp: Scene = (s) => { s.put('sail_tent', 0, -2.2); s.put('barrel', 2.4, -1); s.put('driftwood', -2.4, -0.5, 1.1); s.put('candles', 0.4, -0.1); };

// ---------------------------------------------------------------- Runas Wacht
export const deckRail: Scene = (s) => { planks(s, 4, 2.2, -1.4); for (const x of [-3, -1, 1, 3]) s.put('bridge_rail', x, -2.6, 0); s.put('barrel', -2.6, -0.8); s.put('lantern', 2.6, -1); };
export const chartTable: Scene = (s) => { planks(s, 3, 2.4, -1.2); s.put('table', 0, -1.4); s.put('lectern', 2, -1.8, -0.4); s.put('book_pile', -2, -1.6); s.put('candles', 0.2, -0.2); };
export const crewHammocks: Scene = (s) => { planks(s, 3.4, 2.4, -1.2); s.put('mast', -2.4, -2.2); s.put('mast', 2.4, -2.2); s.put('sacks', 0, -1.4); s.put('crate', 1, 0.1, 0.4, { scale: 0.8 }); };
export const flagStaff: Scene = (s) => { s.put('banner', 0, -2.2, 0, { scale: 1.3 }); s.put('anchor', -2, -1.2, 0.4); s.put('barrel', 1.8, -1); };
export const graves: Scene = (s) => { for (const x of [-2.4, 0, 2.4]) s.put('gravestone', x, -1.6 - (x ? 0 : 0.5), 0); s.put('candles', -1.2, -0.3); s.put('driftwood', 2, 0.2, 1.2, { scale: 0.7 }); };
export const powderStore: Scene = (s) => { planks(s, 2.8, 2, -1.3); for (const [x, z] of [[-1.6, -1.8], [-0.6, -2.3], [0.5, -1.9], [1.5, -2.4]] as const) s.put('barrel', x, z); s.put('crate', 2.3, -0.9, 0.3); };

const row = (kinds: readonly (PropKind | null)[]) => (s: Stage, i: number) => { const k = kinds[i % kinds.length]; if (k && s.rng.chance(0.82)) s.put(k, s.rng.range(-0.3, 0.3), s.rng.range(-0.2, 0.3), s.rng.range(-0.4, 0.4), k === 'shells' || k === 'kelp' || k === 'reeds' ? { collide: 0 } : {}); };
interface Look { ground?: number; /** Fläche in der Mitte: Halbmesser */ floor?: number; /** Tümpel in der ersten freien Richtung */ pool?: number; rim: readonly (PropKind | null)[]; n?: number; margin?: number; core?: number; mid?: (x: RoomCtx) => void }
/** Raumbaustein aus einer Reihe von Szenen, von hinten im Bild nach vorn verteilt */
export const mod = (name: string, scenes: Scene[], o: Look): RoomModule => ({
  name, ...(o.core ? { core: o.core } : {}),
  shape: (x) => { if (o.floor) x.mid().paint(o.floor, o.ground ?? G.dirt, 1.4); if (o.pool) { const a = x.spots[x.spots.length - 1]!, r = x.room, q = { x: r.x + Math.sin(a) * r.r * 0.66, z: r.z + Math.cos(a) * r.r * 0.66 }; x.c.paint(sdCircle(q.x, q.z, o.pool), q, o.pool + 3, G.shallow, 1); } },
  dress: (x) => { o.mid?.(x); place(x, o.margin ?? 3.4, ...scenes); lining(x, o.n ?? 14, 0.5, row(o.rim)); },
});
