/** Abschnitte freier Aufträge in den Aschelanden, Teil 2: Kaserne, Schlote, Urnenhöhle, Knochenschlucht, Glutinseln, Tagebau, Gasse der Meister, Urtier, Kohlehalden. */
import * as S from '../scenes';
import { ARSENAL, VENTS, URNS, TUSK, CALLER, GIANT } from './ashlands_orte4';
import { A, F, G, SOLID, arch, band, blob, bowl, court, fwd, hero, lake, line, rails, room, row, sample, scenes, sdBox, sdCircle, set, square, type Look, type Scene } from './ashlands_kit';

const bunks = set([G.wood, 3], ['tent', -1.8, -1.6, 0.1, 0.9], ['tent', 1.8, -1.6, -0.1, 0.9], ['crate', 0, -2.2], ['weapon_rack', 3.8, -0.6, -0.4]);
const armory: Scene = (s) => { s.paint(3.2, G.stone, 0.3, 0, -1); for (const i of [-1, 0, 1]) s.put('weapon_rack', i * 2, -2.2); s.put('crate', -2.4, -0.6, 0.2); s.put('banner', 0, -3.2); };
const boneAltar = set([G.corrupted, 3], ['altar', 0, -1.6], ['skull_pile', -1.7, -1.4], ['skull_pile', 1.7, -1.4], ['candles', -0.8, -0.4], ['candles', 0.9, -0.4], ['urn', -2.6, -0.6], ['urn', 2.6, -0.6]);
const crushed = set([G.dirt, 3.2], ['cart', -1.4, -1.2, 1.1, 1, 2], ['cart', 2, -1.6, -0.7, 0.9, 2], ['crate', 0.4, 0, 0.6], ['barrel', -3, 0.2], ['bones', 1.2, 0.8]);
const smokeAltar = set([G.ember, 2.8], ['brazier', 0, -1.2, 0, 1.3], ['skull_pile', -1.7, -1.2], ['skull_pile', 1.7, -1.2], ['rune_stone', 0, -2.8], ['banner_torn', 2.8, -1.8]);
const digFace: Scene = (s) => { s.paint(3.4, G.dirt, 1); s.put('ore_cart', -1.6, -0.8, 0.5, { variant: 0 }); s.put('rock_large', 1.4, -2, 0); s.put('crate', 2.6, -0.4, 0.4); s.put('rock', 0.2, -1.6); s.put('lantern', -3, -0.6); };
const workshop = (v: number): Scene => set([G.tile, 3], ['trip_hammer', 0, -1.2, 0, 0.95, v], ['crate', 2.2, -0.6, 0.3], ['barrel', -2.1, -0.4], ['weapon_rack', -2.6, -2, 0.5]);
const coalYard = (v: number): Scene => set([G.dirt, 3.4], ['coal_heap', 0, -1.4, 0, 1, v], ['ore_cart', 2.9, -0.8, 0.5, 1, 2], ['barrel', -2.6, -0.4]);
/** Behauene Steine, in Kisten und auf Stapeln */
const stoneStack = set([G.dirt, 3], ['rock_large', -1.4, -1.8, 0.2, 0.9], ['crate', 0.9, -2, 0.1], ['crate', 2.7, -1.7, 0.3], ['rock', 0, -0.4, 0.5], ['rock', -2.9, -0.6, 1.2, 0.8]);
const masons = set([G.stone, 3.2], ['table', -1, -1.6, 0.1], ['weapon_rack', 1.6, -2.2, 0.1], ['rock_large', 3, -0.8, 0.6, 0.7], ['rubble', -2.9, -0.8], ['crate', 0.4, 0.2, 0.5, 0.8]);

export const FREE2: Record<string, Look> = {
  /** ashlands_orte4 */ ash_arsenal: ARSENAL,

  /** ashlands_orte4 */ ash_vents: VENTS,

  /** ashlands_orte4 */ ash_urns: URNS,

  /** ashlands_orte4 */ ash_tusk: TUSK,

  /** ashlands_orte4 */ ash_caller: CALLER,

  /** ashlands_orte4 */ ash_giant: GIANT,

  // ------------------------------------------------------------ Gasse der Meister: enge gepflasterte Gasse, an jedem Knick ein Werkhof
  ash_hammer: {
    base: SOLID.ruin, floor: G.tile, swept: true, route: 'ortho', way: { half: 2.8, ground: G.stone, rough: 0 },
    land(c, p, at) { band(c, p, SOLID.wall, 4, 0); lake(c, at(20, 90), 14, SOLID.cliff, 3); lake(c, at(106, 20), 18, SOLID.lava, 2); },
    shape: { _: square(0.95, 0.95), S: square(1, 1, 0.3), B: square(0.9, 0.9), D: square(0.9, 0.9) },
    rooms: {
      S: room('Der Gassenanfang', (x) => { arch(x, 8.6, 1.3); line(x, 9, 1, ['crate', 'barrel', null]); }),
      A: room('Werkhof der Nagelschmiede', (x) => { scenes(x, 2.8, A.smithy, workshop(1)); line(x, 11, 1, ['crate', 'lantern', null, 'barrel']); }),
      B: room('Das Zunftzeichen', (x) => { hero(x, 'statue', 0.8, { scale: 1.6 }); line(x, 9, 1, ['banner', 'urn', null]); }),
      C: room('Hof der drei Hämmer', (x) => { scenes(x, 2.8, workshop(0), workshop(0), workshop(1)); line(x, 11, 1, ['chain_pillar', null, 'crate']); }),
      D: room('Die Kohlenluke', (x) => { scenes(x, 2.2, set(null, ['coal_heap', 0, -0.8, 0, 0.8, 0])); line(x, 8, 1, ['crate', null, 'barrel']); }),
      E: room('Werkstatt des Urgroßvaters', (x) => { x.mid().paint(5, G.wood, 0.3); scenes(x, 3, A.smithy, set([G.wood, 3], ['bookshelf', -1.2, -2.4], ['table', 1, -1.6, 0.1], ['candles', 1.8, -0.8], ['weapon_rack', 3, -2]), workshop(0)); line(x, 12, 1, ['pillar', 'crate', null, 'lantern']); }),
    },
    wayside(s, _l, i, side, half) { if (i % 2) s.put('lantern', side * (half - 0.2), 0); else s.put(i % 4 ? 'barrel' : 'crate', side * (half - 0.1), 0, 0.3); },
    rims: [[SOLID.wall, ['crate', 'barrel', 'urn'], 0.14], [SOLID.ruin, ['rubble', 'crate'], 0.25]], crumbs: ['rock'],
  },

  // ------------------------------------------------------------ Urtier: ein einziges Gerippe, der Weg ist sein Rückgrat
  cit_beast: {
    base: SOLID.cliff, floor: G.ash, way: { half: 4, ground: G.ash, rough: 1.2 },
    land(c, _p, at) { lake(c, at(48, 14), 13, SOLID.lava, 2); lake(c, at(118, 74), 14, SOLID.lava, 2); },
    shape: { _: blob(1.5), B: blob(1.6, 1.2, 0.9) },
    rooms: {
      S: room('Das Schwanzende', (x) => { line(x, 8, 1.2, ['bones', 'rock', null]); }),
      A: room('Die Schwanzwirbel', (x) => { const s = x.mid(fwd(x)); for (const z of [-5.6, 5]) s.put('giant_ribs', -3.6, z, 0, { scale: 1.1, variant: 2, onLane: true, tall: true }); scenes(x, 2.6, S.battlefield); line(x, 9, 1.2, ['bones', 'rock', null]); }),
      B: room('Der Brustkorb', (x) => { const s = x.mid(fwd(x)); for (const z of [-8.6, 8.6]) s.put('giant_ribs', -3.6, z, 0, { scale: 2.6, variant: 0, onLane: true, tall: true }); scenes(x, 3, A.digSite); line(x, 11, 1.2, ['rock', 'bones', null]); x.mid().litter(['bones'], 8, 11); }),
      C: room('Der Hals', (x) => { const s = x.mid(fwd(x)); s.put('giant_ribs', -4, 0, 0, { scale: 1.3, variant: 2, onLane: true, tall: true }); line(x, 8, 1, ['bones', 'rock', null]); }),
      D: room('Der Schädel', (x) => { hero(x, 'giant_skull', 2.8, { scale: 1.35 }); x.rim(16, x.room.r - 1.6, (s, i) => s.put(i % 2 ? 'skull_pile' : 'rock_large', 0, 0, 0, { scale: i % 2 ? 1.2 : 0.9 })); scenes(x, 3.4, S.ribcage); x.mid().litter(['bones'], 7, 10); }),
    },
    wayside(s, _l, i, side, half) { if (i % 2) s.put('bones', side * (half - 0.4), 0); else s.put('rock', side * (half + 0.5), 0); },
    rims: [[SOLID.cliff, ['rock', 'rock_large', 'bones'], 0.4], [SOLID.lava, ['obsidian'], 0.3]], crumbs: ['bones', 'bones', 'rock'],
  },

  // ------------------------------------------------------------ Kohlehalden: schwarze Haufen, Gleise, am Ende der Turm
  cit_coal: {
    base: SOLID.cliff, floor: G.dirt, way: { half: 4, ground: G.dirt, rough: 0.8, trail: G.stone },
    land(c, _p, at) { lake(c, at(68, 72), 14, SOLID.void, 2); lake(c, at(34, 28), 20, SOLID.ruin, 3); lake(c, at(132, 112), 12, SOLID.lava, 2); },
    shape: { _: blob(1.4), E: court(1, 1, 0.3, 0.4) },
    rooms: {
      S: room('Das Haldentor', (x) => { scenes(x, 2.4, coalYard(0)); line(x, 8, 1.2, ['rock', 'crate', null]); }),
      A: room('Rutschende Halde', (x) => { hero(x, 'coal_heap', 1.75, { variant: 0, scale: 1.4 }); hero(x, 'coal_heap', 1.75, { variant: 0, scale: 1.2 }); scenes(x, 2.8, coalYard(0)); line(x, 9, 1.2, ['rock', 'barrel', null]); }),
      B: room('Die Kohlenwaage', (x) => { hero(x, 'crane', 1.4, { variant: 1 }); scenes(x, 2.8, coalYard(1)); line(x, 9, 1.2, ['crate', 'rock', null]); }),
      C: room('Karrenplatz', (x) => { hero(x, 'coal_heap', 1.75, { variant: 0, scale: 1.2 }); scenes(x, 2.8, set([G.dirt, 3], ['ore_cart', -1.6, -1.2, 0.3, 1, 2], ['ore_cart', 1.4, -1.4, -0.2, 1, 1], ['crate', 3, -0.4, 0.4]), coalYard(0)); line(x, 9, 1.2, ['barrel', null, 'rock']); }),
      D: room('Schwelende Meiler', (x) => { scenes(x, 2.6, coalYard(1), coalYard(1)); line(x, 8, 1.2, ['rock', null, 'stump']); }),
      E: room('Der Kohleturm', (x) => { x.mid().paint(7, G.stone, 0.6); hero(x, 'chimney', 1.6, { variant: 0, scale: 1.25 }); hero(x, 'coal_heap', 1.75, { variant: 0, scale: 1.4 }); hero(x, 'coal_heap', 1.75, { variant: 1, scale: 1.1 }); scenes(x, 3, coalYard(0)); line(x, 11, 1.2, ['crate', 'rock', null, 'barrel']); }),
    },
    wayside(s, _l, i, side, half) { if (i % 3 === 0) s.put('coal_heap', side * (half + 1.8), 0, 0, { inSolid: true, variant: 0, scale: 0.9 }); else if (i % 3 === 1) s.put('lantern', side * (half + 0.2), 0); else s.put('barrel', side * (half + 0.4), 0); },
    rims: [[SOLID.cliff, ['rock', 'rock_large', 'rock'], 0.4], [SOLID.ruin, ['crate', 'rubble'], 0.3], [SOLID.void, ['rock'], 0.3]], crumbs: ['rock', 'obsidian', 'rock'],
    finish(c, p) { const k = p.byKey; rails(c, p.links.filter((l) => l.a === k.B || l.a === k.C).flatMap((l) => l.pts), 0.25); },
  },

  // ------------------------------------------------------------ Steinbruch der warmen Steine (Rückweg der Frostkrone): helle Stufen, aus den Ritzen dampft es
  frost_stones: {
    base: SOLID.cliff, floor: G.stone, way: { half: 3.8, ground: G.dirt, rough: 0.6, trail: G.path },
    land(c, p, at) { band(c, p, SOLID.ruin, 4, 1); lake(c, at(112, 50), 21, SOLID.lava, 3); lake(c, at(26, 124), 16, SOLID.cliff, 3); lake(c, at(136, 22), 16, SOLID.cliff, 3); },
    shape: { _: court(1, 0.96, 0.4, 0.6), S: blob(1.2), C: bowl(SOLID.ruin, 2.4), E: court(1, 1, 0.24, 0.3) },
    rooms: {
      S: room('Der Rand des Steinbruchs', (x) => { hero(x, 'crane', 1.4, { variant: 0 }); scenes(x, 2.4, stoneStack); line(x, 8, 1.2, ['rock', 'fence', null]); }),
      A: room('Das glühende Lager', (x) => { x.mid().paint(4.6, G.ember, 1.4); scenes(x, 3, stoneStack, A.vents); hero(x, 'rock_large', 1.2, { scale: 1.5 }); line(x, 12, 1.1, ['rock', 'crate', null, 'rock_large']); }),
      B: room('Bank der Steinmetze', (x) => { scenes(x, 2.8, masons, stoneStack); line(x, 10, 1.1, ['rubble', 'rock', null, 'crate']); }),
      K: room('Die warme Grotte', (x) => { x.mid().paint(3, G.ember, 1); scenes(x, 2.2, set([G.dirt, 2.4], ['log', -1.4, -0.6, 0.3, 0.8], ['log', 1.4, -0.6, -0.3, 0.8], ['lantern', 0, -1.6])); line(x, 7, 1, ['rock_large', null, 'rock']); }),
      C: room('Am alten Förderschacht', (x) => { hero(x, 'crane', 1.4, { variant: 1, scale: 1.15 }); scenes(x, 3, digFace, stoneStack); line(x, 11, 1, ['chain_pillar', 'rock', null, 'rubble']); }),
      E: room('Der Verladeplatz', (x) => { hero(x, 'tower_ruin', 2.6, { scale: 0.9 }); scenes(x, 3, digFace, stoneStack); line(x, 12, 1.1, ['crate', 'rock', null, 'barrel']); }),
      X: room('Die Rampe zur Fahrstraße', (x) => { hero(x, 'statue', 0.8, { scale: 1.7 }); scenes(x, 3, masons, A.watchpost); line(x, 11, 1.1, ['rock', 'banner_torn', null, 'crate']); }),
    },
    wayside(s, _l, i, side, half) { if (i % 3 === 0) s.put('lantern', side * (half - 0.1), 0); else s.put(i % 3 === 1 ? 'rock_large' : 'rock', side * (half + 0.7), 0, i, { inSolid: true }); },
    rims: [[SOLID.cliff, ['rock', 'rock_large'], 0.4], [SOLID.ruin, ['rock', 'rubble', 'rock'], 0.35], [SOLID.lava, ['obsidian'], 0.3]], crumbs: ['rock', 'rubble', 'rock'],
  },
};
