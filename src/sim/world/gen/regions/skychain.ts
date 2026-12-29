/** Die Kette hinauf: riesige Glieder über dem Abgrund. Jeder Platz ist ein Glied, dazwischen spannt sich ein Steg aus Kettenplatten. */
import { exact } from '../../../../core/exact';
import { allEvents, eventDef } from '../../events/registry';
import { BACK, SOLID, sdCircle } from '../canvas';
import type { RoomCtx } from '../stage';
import { cast, lamps, type Piece } from './free_kit';
import { G, chain, plates } from './skychain_kit';
import { chainPool, crownChain } from './skychain_pool';
import { YARDS } from './skychain_yards';
import { STAIRS } from './skychain_stairs';
import { WORKS } from './skychain_works';
import type { RegionGen } from './types';

/** Was die Schmiede hier stehen gelassen haben (data/events/chain) */
const leftover = (x: RoomCtx) => { const id = x.room.tags.find((t) => t.startsWith('event:'))?.slice(6), a = x.spot(); if (id && a !== undefined) eventDef(id)!.place(x.at(a, x.room.r - (x.room.slot === 'start' ? 2.2 : 3.2)), x); /* am Start bleiben 5,6 m um die Helden frei */ };

const fire = (x: RoomCtx) => { const s = x.mid(BACK); s.put('campfire', 0, 0, 0, { onLane: true }); s.thing('campfire', 0, 0, { prompt: 'Am Feuer rasten', hold: 1, radius: 1.2, data: { prop: true } }); leftover(x); };
const POOL = chainPool(fire, leftover), modules = (l: readonly Piece[]) => l.map((q) => q.m);

export const skychain: RegionGen = {
  glow: ['#ffc45a', '#7fa8ff'], route: 'straight', base: SOLID.void, ground: G.stone, gate: 'portcullis', fights: modules(POOL.fight), keys: modules(POOL.key), sides: {},
  module: (p, r) => (p.free ? cast(p, POOL).get(r) : undefined),
  land(c, p) { const pool = c.rng.shuffle(allEvents().filter((e) => e.regions?.includes('skychain'))), rests = p.rooms.filter((r) => r.slot === 'start' || r.slot === 'camp'); rests.forEach((r, k) => { const e = pool[k]; if (e) r.tags.push(`event:${e.id}`); }); for (const r of p.rooms) r.lock = r.slot === 'fight' || r.slot === 'key'; for (let i = 0; i < c.fill.length; i++) c.fill[i] = SOLID.void; },
  room(c, r, x) { c.carve(sdCircle(r.x, r.z, x.plan.free ? 4 : r.r * 0.7), r, r.r + 1, G.stone, 0, r.id + 1); }, // den Umriss legt der gezogene Ort
  link: plates,
  start: POOL.start[0]!.m, camp: POOL.camp[0]!.m,
  boss: { name: 'Unbenutzt', dress: () => {} }, secret: { name: 'Unbenutzt', dress: () => {} },
  wayside(s, l, i, side) { if (i % 2) return; const c = s.c, q = s.w(side * 3.6, 0); if (c.inside(q.x, q.z) && !c.open(q.x, q.z)) s.put('bridge_rail', side * 3, 0, Math.PI / 2, { inSolid: true }); if (i % 6 === 2 && side > 0) /* Das Licht braucht seine Laterne am Wegrand */ { const at = [2.5, 2.1, 2.9, 3.4].find((d) => { const p = s.w(side * d, 0); return c.open(p.x, p.z) && c.clear(p.x, p.z, 0.75, { lane: true }) && l.pts.every((o) => exact.hypot(o.x - p.x, o.z - p.z) > 1.7); }); if (at) s.put('lantern', side * at, 0, -side * Math.PI / 2, { variant: i % 2, onLane: true }); } void l; },
  finish(c, p) { if (p.free) { lamps(c, p, 'lantern'); crownChain(c, p); } },
};
// Je Auftrag ein eigenes Stück der Kette (gen/sections/skychain)
skychain.sections = Object.fromEntries(Object.entries({ ...WORKS, ...STAIRS, ...YARDS }).map(([id, l]) => [`q_${id}`, chain(l, skychain)]));
