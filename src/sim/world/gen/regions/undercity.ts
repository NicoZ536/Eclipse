/** Die Unterstadt von Valtheris: Keller, in die sechzig Leute flohen, und die Gänge, die sie gruben, um wieder hinauszukommen. */
import { exact } from '../../../../core/exact';
import { dist } from '../../../../core/math';
import { BACK, GROUND, SOLID, sdCircle, type MapCanvas } from '../canvas';
import type { GenLink } from '../plan';
import * as S from '../scenes';
import type { RoomCtx } from '../stage';
import { calm } from './ashlands_scenes';
import { focus, lining, lowFront, place, scatter, type Focus } from './shared';
import type { RegionGen, RoomModule } from './types';
import { FREE } from './undercity_free';
import { cellar } from './undercity_kit';
import * as U from './undercity_scenes';
import { STORY } from './undercity_story';

const G = GROUND;
/** Glocken zuerst, dann der leise Weg: Ein Raum mit Toren bekommt zwei Glocken. */
const rule = (x: RoomCtx, quiet: number = G.moss) => { U.quietWay(x, quiet); U.chimes(x, x.room.lock ? 2 : x.rng.int(1, 2)); };

const fights: RoomModule[] = [
  {
    // Einmal am Tag läutete es zum Essen. Dann saßen hier alle sechzig.
    name: 'Der lange Tisch', shape: (x) => { U.cellar(x, G.tile); rule(x); },
    dress: (x) => { place(x, 4, U.longTable, U.longTable, U.larder); lining(x, 18, 0.4, (s, i) => U.row(s, ['pillar', 'candle_wall', 'barrel', null], i)); },
  },
  {
    // Die Betten sind gemacht. Aufgestanden ist hier niemand mehr.
    name: 'Schlafkeller der Weberfamilien', shape: (x) => { U.cellar(x, G.wood); rule(x, G.dirt); },
    dress: (x) => { place(x, 4, U.bunks, U.bunks, U.laundry); lining(x, 16, 0.4, (s, i) => U.row(s, ['crate', 'pillar', 'sacks', null], i)); },
  },
  {
    // Als das Mehl aufgebraucht war, hat Greta den Ofen trotzdem jeden Morgen ausgefegt.
    name: 'Gretas Backkeller', shape: (x) => { U.cellar(x, G.tile); rule(x); },
    dress: (x) => { place(x, 4, U.bakery, U.larder, U.longTable); lining(x, 16, 0.4, (s, i) => U.row(s, ['flour_sacks', 'pillar', 'barrel', null, 'crate'], i)); },
  },
  {
    // Für jeden Tag ein Strich. Nach dem achtzigsten hören sie auf.
    name: 'Wand der hundert Striche', shape: (x) => { U.cellar(x, G.stone); rule(x); },
    dress: (x) => { place(x, 3.8, U.tally, U.candles, U.tally); lining(x, 20, 0.4, (s, i) => U.row(s, ['chalk_wall', 'pillar', null, 'chalk_wall', 'pillar_broken'], i)); },
  },
  {
    // Hier gaben die Männer auf, weil über ihnen Wasser rauschte.
    name: 'Tropfender Vortrieb', shape: (x) => { x.mid().paint(5.2, G.stone, 2); U.puddle(x, 0.6, 2.6, 0.2); U.puddle(x, 3.4, 2.1, 0.42); rule(x, G.dirt); },
    dress: (x) => { place(x, 4, U.digging, U.caveIn, U.props); lining(x, 16, 0.5, (s, i) => U.row(s, ['rock', 'prop_beam', 'dug_earth', null, 'roots'], i, 1.1)); },
  },
  {
    name: 'Halle der gebrochenen Stützen', shape: (x) => { x.mid().paint(6, G.stone, 2.4); rule(x, G.dirt); },
    dress: (x) => { place(x, 4, U.caveIn, U.props, U.digging); x.mid().litter(['rubble'], 4, 7, 0, 0, { scale: 0.7 }); lining(x, 18, 0.5, (s, i) => U.row(s, ['prop_beam', 'rock', 'prop_beam', 'rubble', null], i, 1.1)); },
  },
  {
    // Zuerst war das Wasser knapp, dann kam es von selbst.
    name: 'Die Zisterne', core: 3.4, shape: (x) => { U.cellar(x, G.stone); x.mid().paint(5.4, G.shallow, 0.8); x.c.block(sdCircle(x.room.x, x.room.z, 3.1), x.room, 5, SOLID.water, 0.3); rule(x); },
    dress: (x) => { for (let i = 0; i < 8; i++) { const a = (i + 0.5) * (Math.PI / 4), back = exact.cos(a - BACK); if (back > -0.2) x.at(a, 7.4).put(i % 3 ? 'pillar' : 'pillar_broken', 0, 0, 0, { scale: 1.1 }); } place(x, 3.6, U.cistern, U.larder); lining(x, 16, 0.4, (s, i) => U.row(s, ['barrel', 'pillar', 'urn', null], i)); },
  },
  {
    name: 'Gasse unter der Weberstraße', shape: (x) => { U.cellar(x, G.stone); rule(x, G.dirt); },
    dress: (x) => { place(x, 3.4, U.doorstep, U.doorstep, U.laundry, U.doorstep); lining(x, 16, 0.4, (s, i) => U.row(s, ['barrel', null, 'crate', 'candle_wall'], i)); },
  },
  {
    // Die ersten bekamen noch einen Stein mit Namen.
    name: 'Der stille Friedhof', shape: (x) => { x.mid().paint(x.room.r * 0.9, G.dirt, 2); x.mid().paint(4.6, G.stone, 0.8); U.chimes(x, x.room.lock ? 2 : 1); },
    dress: (x) => { place(x, 4, U.graves, U.graves, U.shrine); lining(x, 16, 0.5, (s, i) => U.row(s, ['gravestone', 'candle_wall', 'rock', null], i)); },
  },
  {
    name: 'Weinkeller des Rats', shape: (x) => { U.cellar(x, G.tile); U.puddle(x, 1.8, 2.2, 0.3); rule(x); },
    dress: (x) => { place(x, 3.8, U.larder, U.larder, U.cistern); lining(x, 20, 0.4, (s, i) => U.row(s, ['barrel', 'barrel', 'pillar', 'barrel', null], i, 1.15)); },
  },
  {
    // Sieben Gänge fangen hier an. Sechs enden nach zehn Schritten.
    name: 'Knoten der sieben Gänge', shape: (x) => { x.mid().paint(x.room.r * 0.8, G.dirt, 2); x.mid().paint(3.4, G.stone, 1); U.chimes(x, 2); },
    dress: (x) => { place(x, 3.6, U.digging, U.digging, U.props, U.caveIn); lining(x, 14, 0.5, (s, i) => U.row(s, ['dug_earth', 'prop_beam', 'rock', null], i, 1.15)); },
  },
];

const keys: RoomModule[] = [
  {
    // Der Riegel lässt sich nur von hier lösen. Osric wusste das, die anderen nicht.
    name: 'Riegelkammer am Schwungrad', shape: (x) => { U.cellar(x, G.stone); U.quietWay(x); U.chimes(x, 2); },
    dress: (x) => { place(x, 4, (s) => { U.slab(s, 3.6, 2.6, G.tile, -1.4); s.put('gearwork', 0, -2.6); s.put('pillar', -2.9, -2.4); s.put('pillar', 2.9, -2.4); s.put('lantern', 1.7, -0.6); }, U.larder, U.tally); lining(x, 18, 0.4, (s, i) => U.row(s, ['pillar', 'banner_torn', 'crate', null], i)); },
  },
  {
    // Hier stimmte der Rat ab. Von neun Stühlen ist nur einer umgeworfen.
    name: 'Kleiner Ratssaal', shape: (x) => { U.cellar(x, G.tile); U.quietWay(x); U.chimes(x, 2); },
    dress: (x) => { place(x, 4, (s) => { U.slab(s, 4, 2.6, G.wood, -1.3); s.put('table', -1.1, -1.8); s.put('table', 1.1, -1.8); for (const k of [-3, -1.5, 0, 1.5, 3]) s.put('stump', k, -3.1, 0, { scale: 0.75 }); s.put('banner', -3.8, -2.6); s.put('banner', 3.8, -2.6); s.put('candles', 0, -0.6); }, U.shrine, U.candles); lining(x, 18, 0.4, (s, i) => U.row(s, ['pillar', 'banner', 'bookshelf', null], i)); },
  },
  {
    // Neben der Glocke hängt ein Zettel: „Bitte nur zum Essen läuten.“
    name: 'Glockenkeller', core: 2.6, shape: (x) => { U.cellar(x, G.stone); U.quietWay(x, G.dirt); U.chimes(x, 2); },
    dress: (x) => { x.mid(BACK + Math.PI).put('bell_frame', 0, 0, 0, { scale: 1, tall: true }); place(x, 3.8, U.candles, U.doorstep, U.shrine); lining(x, 18, 0.4, (s, i) => U.row(s, ['pillar', 'candle_wall', null, 'barrel'], i)); },
  },
];

/** Was hinter einem Raum aufragt, dessen Szenen keinen Blickfang haben */
const LOOM: Record<string, Focus> = { 'Der stille Friedhof': { kind: 'statue', size: 0.8, scale: 1.5 }, 'Tropfender Vortrieb': { kind: 'rock_large', size: 1.2, scale: 1.4 }, 'Halle der gebrochenen Stützen': { kind: 'rock_large', size: 1.2, scale: 1.5 }, 'Knoten der sieben Gänge': { kind: 'rock_large', size: 1.2, scale: 1.4 }, 'Kammer der Kinder': { kind: 'bookshelf', size: 0.8, scale: 0.9 } };
const strung = new WeakSet<GenLink>();
const edge = (kinds: Parameters<typeof U.row>[1], n = 12) => (x: RoomCtx) => lining(x, n, 0.4, (s, i) => U.row(s, kinds, i));

export const undercity: RegionGen = {
  glow: ['#ffc04a', '#ffcf6a'],
  route: 'organic', base: SOLID.cliff, ground: G.stone, gate: 'portcullis', fights, keys,
  land(c, p) { for (const r of p.rooms) if (r.slot !== 'camp') c.tint(sdCircle(r.x, r.z, r.r + 7), r, r.r + 10, SOLID.wall, 2); calm(c); },
  room(c, r) {
    if (r.slot === 'boss') { c.tint(sdCircle(r.x, r.z, r.r + 8), r, r.r + 11, SOLID.wall, 0.6); c.carve(sdCircle(r.x, r.z, r.r), r, r.r + 1, G.stone, 0, r.id + 1); return; }
    c.carve(sdCircle(r.x, r.z, r.r * 0.97), r, r.r + 3, r.slot === 'camp' ? G.dirt : G.stone, r.r > 9 ? 0.9 : 0.6, r.id + 1);
  },
  link(c, l) {
    c.carvePath(l.pts, l.width / 2 + 0.4, G.dirt, 0.6); if (l.kind !== 'secret') c.keepPath(l.pts.filter((q) => dist(q.x, q.z, l.a.x, l.a.z) > l.a.r * 0.75 && dist(q.x, q.z, l.b.x, l.b.z) > l.b.r * 0.75), 2.3);
    // Die alten Gassen sind gepflastert und laut; gegrabene Nebengänge sind weich
    if (l.kind === 'main') c.paintPath(l.trail, 1.5, G.path, 0.6);
  },
  start: { name: 'Abstieg unter der Weberstraße', shape: (x) => { x.mid().paint(5, G.moss, 1.4); U.chimes(x, 1); }, dress: U.descent },
  camp: { name: 'Wurzelhöhle der Gräber', shape: (x) => x.c.keep(sdCircle(x.room.x, x.room.z, 5.2), x.room, 7), dress: (x) => { place(x, 2.4, U.props, U.digging, U.bunks); lining(x, 12, 0.5, (s, i) => U.row(s, ['roots', 'rock', 'prop_beam', null], i)); } },
  secret: { name: 'Kammer der Kinder', shape: (x) => { x.mid().paint(3.4, G.wood, 0.3); }, dress: U.nursery },
  boss: { name: 'Saal vor der Kellertür', shape: (x) => { x.mid().paint(x.room.r * 0.8, G.tile, 0.4); x.mid().paint(4.2, G.stone, 0.3); U.arenaChimes(x); }, dress: U.doorHall },
  mini: {
    // Von dieser Treppe hat er gerufen, und alle sind gekommen.
    name: 'Wenzels Treppe', boss: 'town_crier', shape: (x) => { U.cellar(x, G.tile, 0.92); U.quietWay(x, G.dirt, 0.72); U.chimes(x, 2); },
    dress: (x) => { place(x, 3.4, U.podium); place(x, 3, U.audience); lining(x, 18, 0.3, (s, i) => U.row(s, ['pillar', 'banner_torn', null, 'candle_wall'], i), 0.36); },
  },
  sides: {
    treasure: [
      { name: 'Truhe des Ratsschreibers', shape: (x) => U.cellar(x, G.tile), dress: (x) => { place(x, 3.2, U.larder, U.shrine); edge(['pillar', 'bookshelf', null])(x); } },
      { name: 'Brautkammer mit dem Hochzeitswein', shape: (x) => U.cellar(x, G.wood), dress: (x) => { place(x, 3.2, U.larder, U.candles); edge(['barrel', 'pillar', null])(x); } },
      { name: 'Verschüttete Goldschmiede', dress: (x) => { place(x, 3.2, U.caveIn, U.larder); edge(['rock', 'crate', 'rubble'])(x); } },
    ],
    shrine: [
      { name: 'Betkeller', shape: (x) => U.cellar(x, G.tile), dress: (x) => { place(x, 3.2, U.shrine, U.candles); edge(['pillar', 'candle_wall', null])(x); } },
      { name: 'Nische der Schutzheiligen', shape: (x) => x.mid().paint(3.6, G.stone, 1), dress: (x) => { place(x, 3.2, U.shrine, U.graves); edge(['rock', 'candle_wall', null])(x); } },
    ],
    event: [
      { name: 'Kammer am kalten Herd', shape: (x) => U.cellar(x, G.wood), dress: (x) => { place(x, 3.4, U.bakery); edge(['crate', 'pillar', null])(x); } },
      { name: 'Blinder Stollen', shape: (x) => x.mid().paint(4, G.dirt, 1), dress: (x) => { place(x, 3.4, U.props, U.digging); edge(['rock', 'dug_earth', null])(x); } },
      { name: 'Kellerflur mit sechs Türen', shape: (x) => U.cellar(x, G.stone), dress: (x) => { place(x, 3.2, U.doorstep, U.doorstep); edge(['barrel', 'candle_wall', null])(x); } },
    ],
    merchant: [{ name: 'Tauschkeller', shape: (x) => U.cellar(x, G.wood), dress: (x) => { place(x, 3.2, U.larder, U.laundry); edge(['sacks', 'crate', 'lantern'], 10)(x); } }],
    puzzle: [{ name: 'Kammer der Klopfrohre', shape: (x) => U.cellar(x, G.tile), dress: (x) => { place(x, 2.9, U.shrine, S.shrineNook); edge(['pillar', 'chalk_wall', null])(x); } }],
  },
  wayside(s, l, i, side, half) { if (!strung.has(l)) { strung.add(l); U.wayChime(s.c, l); } U.shored(s, l, i, side, half); },
  finish(c: MapCanvas, p) {
    focus(c, p, G.stone, (r) => LOOM[r.name] ?? { kind: 'pillar', size: 0.7, scale: 1.5 }); lowFront(c);
    const calmly = (x: number, z: number) => p.rooms.some((r) => dist(x, z, r.x, r.z) < r.r * (r === p.boss ? 1.1 : 0.6)); scatter(c, 3.4, 0.28, 9, 29, ['rock', 'rubble', 'rock'], (g, x, z) => (g === G.dirt || g === G.stone) && !calmly(x, z), [0.2, 0.38]);
    U.clearChimes(c);
  },
};
// Je Auftrag ein eigenes Stück der Keller (gen/sections/undercity)
undercity.sections = Object.fromEntries(Object.entries({ ...STORY, ...FREE }).map(([id, l]) => [`q_${id}`, cellar(l, undercity)]));
