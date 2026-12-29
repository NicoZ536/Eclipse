/** Die Unterstadt von Valtheris: Keller, in die sechzig Leute flohen, und die Gänge, die sie gruben, um wieder hinauszukommen. */
import { exact } from '../../../../core/exact';
import { dist } from '../../../../core/math';
import { BACK, GROUND, SOLID, sdCircle, type MapCanvas } from '../canvas';
import type { GenLink } from '../plan';
import { LANDMARKS } from '../room';
import { calm } from './ashlands_scenes';
import { focus, lining, lowFront, place, scatter, type Focus } from './shared';
import type { RegionGen, RoomModule } from './types';
import { FREE } from './undercity_free';
import { cast, denOf, lamps, type Piece } from './free_kit';
import { cellar } from './undercity_kit';
import { carveCellar, cellarPool, crownCellar } from './undercity_pool';
import * as U from './undercity_scenes';
import { STORY } from './undercity_story';

const G = GROUND;
const start: RoomModule = { name: 'Abstieg unter der Weberstraße', shape: (x) => { x.mid().paint(5, G.moss, 1.4); U.chimes(x, 1); }, dress: U.descent };
const camp: RoomModule = { name: 'Wurzelhöhle der Gräber', shape: (x) => x.c.keep(sdCircle(x.room.x, x.room.z, 5.2), x.room, 7), dress: (x) => { place(x, 2.4, U.props, U.digging, U.bunks); lining(x, 12, 0.5, (s, i) => U.row(s, ['roots', 'rock', 'prop_beam', null], i)); } };
const secret: RoomModule = { name: 'Kammer der Kinder', shape: (x) => { x.mid().paint(3.4, G.wood, 0.3); }, dress: U.nursery };
const POOL = cellarPool({ start, camp, secret }), modules = (l: readonly Piece[]) => l.map((q) => q.m);
/** Was hinter einem Raum aufragt, dessen Szenen keinen Blickfang haben */
const LOOM: Record<string, Focus> = { 'Kammer der Kinder': { kind: 'bookshelf', size: 0.8, scale: 0.9 } };
const strung = new WeakSet<GenLink>();

export const undercity: RegionGen = {
  glow: ['#ffc04a', '#ffcf6a'],
  route: 'organic', base: SOLID.cliff, ground: G.stone, gate: 'portcullis', fights: modules(POOL.fight), keys: modules(POOL.key),
  module: (p, r) => (p.free ? cast(p, POOL).get(r) : undefined),
  land(c, p) { for (const r of p.rooms) if (r.slot !== 'camp') c.tint(sdCircle(r.x, r.z, r.r + 7), r, r.r + 10, SOLID.wall, 2); calm(c); },
  room(c, r, x) {
    if (r.slot === 'boss') { c.tint(sdCircle(r.x, r.z, r.r + 8), r, r.r + 11, SOLID.wall, 0.6); c.carve(sdCircle(r.x, r.z, r.r), r, r.r + 1, G.stone, 0, r.id + 1); return; }
    if (x.plan.free && r !== denOf(x.plan) && carveCellar(c, x.plan, r, POOL)) return;
    c.carve(sdCircle(r.x, r.z, r.r * 0.97), r, r.r + 3, r.slot === 'camp' ? G.dirt : G.stone, r.r > 9 ? 0.9 : 0.6, r.id + 1);
  },
  link(c, l) {
    c.carvePath(l.pts, l.width / 2 + 0.4, G.dirt, 0.6); if (l.kind !== 'secret') c.keepPath(l.pts.filter((q) => dist(q.x, q.z, l.a.x, l.a.z) > l.a.r * 0.75 && dist(q.x, q.z, l.b.x, l.b.z) > l.b.r * 0.75), 2.3);
    // Die alten Gassen sind gepflastert und laut; gegrabene Nebengänge sind weich
    if (l.kind === 'main') c.paintPath(l.trail, 1.5, G.path, 0.6);
  },
  start, camp, secret,
  boss: { name: 'Saal vor der Kellertür', shape: (x) => { x.mid().paint(x.room.r * 0.8, G.tile, 0.4); x.mid().paint(4.2, G.stone, 0.3); U.arenaChimes(x); }, dress: U.doorHall },
  mini: {
    // Von dieser Treppe hat er gerufen, und alle sind gekommen.
    name: 'Wenzels Treppe', boss: 'town_crier', shape: (x) => { U.cellar(x, G.tile, 0.92); U.quietWay(x, G.dirt, 0.72); U.chimes(x, 2); },
    dress: (x) => { place(x, 3.4, U.podium); place(x, 3, U.audience); lining(x, 18, 0.3, (s, i) => U.row(s, ['pillar', 'banner_torn', null, 'candle_wall'], i), 0.36); },
  },
  sides: Object.fromEntries(Object.entries(POOL.sides).map(([k, l]) => [k, modules(l!)])),
  wayside(s, l, i, side, half) { if (!strung.has(l)) { strung.add(l); U.wayChime(s.c, l); } U.shored(s, l, i, side, half); },
  finish(c: MapCanvas, p) {
    if (p.free) { lamps(c, p, 'lantern'); crownCellar(c, p); }
    focus(c, p, G.stone, (r) => LOOM[r.name] ?? { kind: 'pillar', size: 0.7, scale: 1.5 }, (r) => !!p.free && c.props.some((q) => LANDMARKS.has(q) && dist(q.x, q.z, r.x, r.z) < r.r + 3)); lowFront(c);
    const calmly = (x: number, z: number) => p.rooms.some((r) => dist(x, z, r.x, r.z) < r.r * (r === p.boss ? 1.1 : 0.6)); scatter(c, 3.4, 0.28, 9, 29, ['rock', 'rubble', 'rock'], (g, x, z) => (g === G.dirt || g === G.stone) && !calmly(x, z), [0.2, 0.38]);
    U.clearChimes(c);
  },
};
// Je Auftrag ein eigenes Stück der Keller (gen/sections/undercity)
undercity.sections = Object.fromEntries(Object.entries({ ...STORY, ...FREE }).map(([id, l]) => [`q_${id}`, cellar(l, undercity)]));
