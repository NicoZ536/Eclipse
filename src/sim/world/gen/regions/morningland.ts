/** Das Land im Morgen (docs/MORGENLAND.md): ein Tal im Osten, in dem es zuerst hell wird. Unten Felder und Bleiche, dann das Dorf, oben das Sommerhaus von Karhaz mit seinem Garten. */
import '../sections/morninglandPlans';
import { dist } from '../../../../core/math';
import { BACK, GROUND, SOLID, sdCircle, sdEllipse, type MapCanvas } from '../canvas';
import type { GenLink, GenRoom, Plan } from '../plan';
import type { Stage } from '../stage';
import { calm } from './ashlands_scenes';
import { cast, denOf, isWhole } from './free_kit';
import { arenaLight, clearCovers, walled, wayCloth, yard } from './morningland_light';
import { FREE } from './morningland_free';
import { vale, type Prepare, type ValeRoom } from './morningland_kit';
import { DEN, MORNING_POOL } from './morningland_pool';
import * as T from './morningland_scenes2';
import { STORY } from './morningland_story';
import { edge, focus, landmass, lowFront, scatter, type Focus } from './shared';
import type { RegionGen, RoomModule } from './types';
import { brook, crossings } from './woods_scenes';

const G = GROUND, HEDGE = SOLID.forest;
/** Was `land` festlegt und spätere Schritte brauchen */
interface Memo { plan: Plan; water: Uint8Array; ways: Map<GenLink, T.Way>; lit: Set<GenLink>; nook: number }
const memo = new WeakMap<MapCanvas, Memo>();
/** Was hinter einem Raum aufragt, dessen Szenen keinen Blickfang haben */
const TREE: Focus = { kind: 'apple_tree', size: 0.6, scale: 1.6 }, HOME: Focus = { kind: 'farmhouse', size: 3.2, scale: 0.9 }, KING: Focus = { kind: 'statue', size: 0.8, scale: 1.6 };
const built = (c: MapCanvas, r: { x: number; z: number; r: number }) => c.props.some((q) => q.kind === 'farmhouse' && dist(q.x, q.z, r.x, r.z) < r.r + 5);
const loom = (c: MapCanvas, r: GenRoom): Focus => (built(c, r) || r.slot === 'camp' ? TREE : r.depth > 0.75 ? KING : r.depth > 0.25 ? HOME : TREE);
/** Alle Orte einer Art, für Karten aus Ausschnitten (alte Aufträge) und Ereignisse */ const all = (l: readonly { m: RoomModule }[]) => l.map((q) => q.m), P = MORNING_POOL;

export const morningland: RegionGen = {
  glow: ['#ffcf7a', '#9cc0ee'],
  route: 'organic', base: SOLID.forest, ground: G.grass, gate: 'portcullis', fights: all(P.fight), keys: all(P.key),
  module: (p, r) => (isWhole(p) && r.slot !== 'boss' ? cast(p, P).get(r) : undefined),
  land(c, p) {
    // Sanfte Hügel zwischen den Höfen, der Mühlbach läuft quer durchs Tal
    landmass(c, SOLID.cliff, 40, 0.74, 61); const water = brook(c, p); memo.set(c, { plan: p, water, ways: T.castWays(c, p), lit: new Set(), nook: c.rng.int(0, 5) }); calm(c);
  },
  room(c, r, x) {
    if (r.slot === 'boss') { c.tint(sdCircle(r.x, r.z, r.r + 7), r, r.r + 10, HEDGE, 1.2); c.carve(sdCircle(r.x, r.z, r.r), r, r.r + 1, G.tile, 0, r.id + 1);
      /* Vorn liegt ein Spiegelbecken statt Hecke: Nichts ragt vor die Arena */ c.tint((px, pz) => Math.max(dist(px, pz, r.x, r.z) - r.r - 7.5, 4 - (px - r.x + pz - r.z) * Math.SQRT1_2), r, r.r + 10, SOLID.water, 0.5); return; }
    const own = isWhole(x.plan) ? ((r.slot === 'key' && r === denOf(x.plan) ? DEN : cast(x.plan, P).get(r)) as ValeRoom | undefined)?.umriss : undefined; if (own) return own(c, r, G.grass);
    if (r.slot === 'secret') { yard(x, G.wood, { cut: 0.2 }); return; }
    const a = c.rng.range(0, 3); c.carve(sdEllipse(r.x, r.z, r.r * 1.07, r.r * c.rng.range(0.94, 1.02), a), r, r.r + 4, G.grass, r.r > 9 ? 1.5 : 1, r.id + 1);
  },
  link(c, l) {
    const m = memo.get(c)!; c.carvePath(l.pts, l.width / 2 + 0.6, G.grass, 1);
    // Zwischen den Höfen öffnet sich das Land: Der Weg bekommt breite Ränder, an den Toren bleibt er schmal
    const wide = l.pts.filter((q) => dist(q.x, q.z, l.a.x, l.a.z) > l.a.r + 7 && dist(q.x, q.z, l.b.x, l.b.z) > l.b.r + 7); if (l.kind !== 'secret' && wide.length > 2) c.carvePath(wide, l.width / 2 + 3, m.ways.get(l)?.name === 'Weg durchs Korn' ? G.field : G.grass, 1.6);
    c.keepPath(l.pts, l.kind === 'main' ? 2.3 : l.kind === 'side' ? 2 : 1.2); c.paintPath(l.trail, l.kind === 'main' ? 1.5 : l.kind === 'side' ? 1 : 0.4, l.kind === 'main' ? G.path : G.dirt, 0.7);
    if (l === m.plan.links[m.plan.links.length - 1]) crossings(c, m.plan, m.water);
  },
  start: P.start[0]!.m, camp: P.camp[0]!.m, secret: P.secret[1]!.m,
  boss: { name: 'Der Wintergarten', shape: (x) => { const rot = arenaLight(x); T.hallFloor(x, rot); }, dress: T.hallDress },
  mini: { ...DEN, boss: 'cloth_weaver' }, sides: Object.fromEntries(Object.entries(P.sides).map(([k, l]) => [k, all(l!)])),
  wayside(s: Stage, l, i, side, half) {
    const { c } = s, m = memo.get(c)!; if (!m.lit.has(l)) { m.lit.add(l); const n = wayCloth(c, l); if (n) T.NOOKS[m.nook++ % T.NOOKS.length]!(n); }
    if (m.water[c.idx(s.x, s.z)]) return;
    if (l.kind === 'secret') { if (side > 0 === (i % 2 === 0)) s.put('straw_mat', side * (half + 0.1), 0, 0, { scale: 0.6 }); return; }
    // vor Sonnenaufgang haben die Diener an jedem Weg Laternen stehen lassen
    if (i % 5 === 1 && side > 0) s.put('lantern', side * (half + 0.35), 0.6);
    m.ways.get(l)?.dress(s, i, side, side * (half + 0.1));
  },
  finish(c, p) {
    T.tracks(c, p); T.meadows(c); focus(c, { ...p, rooms: p.rooms.filter((r) => !walled.has(r)) } /* Säle tragen ihre Mauern, dort gräbt nichts Nischen neben die Läden */, G.moss, (r) => loom(c, r)); lowFront(c);
    edge(c, 3, 0.26, ['bush', 'apple_tree', 'bush', 'stump'], { fill: [SOLID.forest], scale: [0.8, 1.15] }); edge(c, 3, 0.3, ['rock', 'rock_large', 'bush'], { fill: [SOLID.cliff], scale: [0.7, 1] }); edge(c, 2.4, 0.42, ['reeds'], { fill: [SOLID.water] });
    const still = (x: number, z: number) => p.rooms.some((r) => dist(x, z, r.x, r.z) < r.r * (r === p.boss ? 1.1 : 0.62)); scatter(c, 3, 0.3, 9, 23, ['fern', 'bush', 'fern'], (g, x, z) => (g === G.grass || g === G.moss) && !still(x, z), [0.5, 0.85]);
    const b = p.boss; if (b.slot === 'boss') c.removeProps((q) => (q.kind === 'reeds' || q.kind === 'bush' || q.kind === 'apple_tree') && dist(q.x, q.z, b.x, b.z) < b.r + 1); // kein Wildwuchs im Wintergarten
    clearCovers(c);
  },
};
// Je Auftrag ein eigenes Stück des Tals (gen/sections/morningland)
const prepare: Prepare = (c, p, water, ways) => { memo.set(c, { plan: p, water, ways, lit: new Set(), nook: c.rng.int(0, 5) }); };
morningland.sections = Object.fromEntries(Object.entries({ ...STORY, ...FREE }).map(([id, l]) => [`q_${id}`, vale(l, morningland, prepare)]));
