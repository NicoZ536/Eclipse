/** Orte am Wasser: Bachbett, Furt, Mühlbach, Quelle, Moor und Floßplatz */
import { GROUND as G, SOLID } from '../../canvas';
import * as S from '../../scenes';
import * as T from '../woods_scenes2';
import * as W from '../woods_scenes';
import { far, floor, lay, patch, room, scene, type Place, type Spot } from './kit';

const driftBank = scene([G.shallow, 3], [['driftwood', -1.8, -1.2, 0.6], ['driftwood', 1.9, -0.8, 2], ['reeds', -3, 0], ['reeds', 3, 0.2], ['rock', 0.4, -1.8], ['crate', 0.4, 0.4, 0.3, 0.8]]);
const fisher = scene([G.dirt, 3], [['!smoke_hut', 0, -1.4], ['fish_rack', -3.2, 0.4, 0.4], ['net_rack', 3.2, 0.2, -0.4], ['boat', 1.6, 2.2, 1.2], ['barrel', -1.7, 1.4]]);

// ------------------------------------------------------------ Im Kiesbett des Totenbachs
const BROOK: Spot[] = [[0, 112], [20, 98], [48, 66], [84, 90], [122, 78], [152, 60], [128, 26], [116, 0]];
export const letters: Place = {
  soil: G.shallow, track: 'stream', wide: 7, via: { 'S-A': [[30, 76]], 'A-B': [[64, 64], [74, 92]], 'B-C': [[102, 100]], 'E-D': [[158, 36]] },
  courses: [{ fill: SOLID.water, pts: BROOK, half: 18, span: 'ford', rough: 3 }],
  land(c) { patch(c, SOLID.cliff, 92, 118, 13); patch(c, SOLID.cliff, 40, 28, 13); patch(c, SOLID.cliff, 158, 100, 13); },
  strew: { kinds: ['rock', 'driftwood', 'reeds', 'rock'], gap: 3.8, chance: 0.4, scale: [0.6, 1.1] }, mottle: [[G.dirt, 9, 0.5], [G.moss, 6, 0.74]],
  rooms: {
    S: room('Die weggespülte Brücke', lay(1.8, [scene([G.dirt, 2.6], [['arch_broken', 0, -1.2, 0, 1], ['bridge_rail', -2.2, 0.2, 1.2], ['lantern', 2, 0.6], ['crate', 1.4, -0.4, 0.4, 0.8]])], [8, 1, ['reeds', 'rock']])),
    A: room('Die erste Kiesbank', lay(2.6, [fisher, driftBank], [10, 1.2, ['reeds', 'rock', 'tree_twisted']]), floor(G.dirt, 6.5, 2.4)),
    B: room('Der Biberdamm', lay(2.6, [W.fallenGiant, driftBank], [9, 1.2, ['reeds', 'log', 'rock']]), floor(G.dirt, 6, 2.4)),
    C: room('Lager auf der Sandbank', lay(2.6, [S.deadCamp, W.shelter], [9, 1.2, ['reeds', 'driftwood', 'rock']]), floor(G.dirt, 7, 2.2)),
    E: room('Die Stromschnelle', lay(2.4, [S.rocks, driftBank], [9, 1.2, ['rock', 'rock', 'reeds']]), floor(G.dirt, 5, 2.4)),
    D: room('Der alte Fischplatz', lay(3, [scene([G.wood, 3.6], [['!stilt_hut', 0, -1.4], ['fish_rack', -4, 0.8, 0.6], ['net_rack', 4, 0.6, -0.5], ['boat', -2.4, 2.6, 1.4], ['lantern', 2, 2.2]]), driftBank], [10, 1.2, ['reeds', 'rock']]), floor(G.dirt, 7.5, 2.2)),
  },
  rim: { kinds: ['reeds', 'rock', 'bush', 'tree_twisted'], chance: 0.35 }, litter: { kinds: ['reeds', 'fern'], chance: 0.14 },
  side(s, _l, i, side, half) { if ((i + (side > 0 ? 1 : 0)) % 2) s.put(i % 3 ? 'rock' : 'driftwood', side * (half - 0.2), 0, 0.4, { scale: 0.7 }); else s.put('reeds', side * half, 0.4); },
};

// ------------------------------------------------------------ An der Furt
const wagon = scene([G.dirt, 3.4], [['!cart', -1.6, -1, 0.7], ['cart', 2.4, -0.6, 1.8, 0.9], ['sacks', 0.4, 0.8], ['barrel', 4, 0.4], ['crate', -3.8, 0.4, 0.5], ['bones', 1.4, 1.6]]);
const toll = scene([G.stone, 3.6], [['!gatehouse', 0, -1.6, 0, 0.9], ['banner_torn', -3.2, 0.4, 0.2], ['banner_torn', 3.2, 0.4, -0.2], ['brazier', -2, 2], ['weapon_rack', 3.8, 1.4, -0.6]]);
export const ford: Place = {
  track: 'cart', wide: 7, tracks: { 'A-B': 'earth' }, via: { 'A-B': [[56, 60]], 'B-C': [[100, 52]] },
  courses: [{ fill: SOLID.water, pts: [[46, 0], [54, 30], [58, 66], [52, 100], [60, 136]], half: 8, span: 'ford', rough: 2 }, { fill: SOLID.water, pts: [[88, 0], [100, 30], [102, 60], [106, 100], [98, 136]], half: 8, span: 'plank', rough: 2 }],
  strew: { kinds: ['stump', 'barrel', 'rock', 'crate'], gap: 4.4, chance: 0.32, scale: [0.7, 1] }, land(c) { patch(c, SOLID.cliff, 18, 34, 13); },
  forms: { B: { k: 'blobs', of: [[0, 0, 0.95], [-0.2, 0.7, 0.6]] }, E: { k: 'oval', w: 1.15, d: 0.9 } },
  rooms: {
    S: room('Die Karrenspur', lay(1.8, [S.wreck], [8, 1, ['fence', 'tree_pine']])),
    A: room('Der überfallene Wagen', lay(2.8, [wagon, S.cages], [9, 1.2, ['fence', 'tree_pine', 'bush']]), floor(G.dirt, 6)),
    B: room('Die Insel im Fluss', lay(2.6, [T.sidePortal, driftBank, fisher], [9, 1.2, ['reeds', 'tree_twisted', 'rock']]), floor(G.moss, 5)),
    C: room('Das Zollhaus', lay(3, [toll, W.palisade], [10, 1.2, ['fence', 'torch', 'fence']]), floor(G.stone, 6)),
    H: room('Die Lagerhütten', lay(2.6, [S.garrison, wagon], [8, 1.2, ['fence', 'barrel', 'tree_pine']])),
    E: room('Der Anleger', lay(2.8, [scene([G.wood, 3.6], [['!stilt_hut', 0, -1.4], ['mooring', -3.4, 1], ['mooring', 3.4, 1], ['boat', 2.4, 2.4, 1.3], ['lantern', -2, 2]]), S.well], [8, 1.2, ['reeds', 'fence', 'lantern']])),
  },
};

// ------------------------------------------------------------ An der Mühle am Totenbach
const mill = scene([G.wood, 4], [['!farmhouse', 0, -1.6, 0, 1], ['millstone', -4.2, 1.6, 0.3], ['flour_sacks', 3.8, 1.8, -0.3], ['gearwork', 5.4, 0, 1.4], ['lantern', 1.4, 3]]);
const barn = scene([G.wood, 3.6], [['!farmhouse', 0, -1.8, 0, 0.85], ['flour_sacks', -3, 1.6], ['flour_sacks', 3, 1.5, 1], ['sacks', 0.8, 2.4], ['haystack', 4.6, 0.6]]);
export const flour: Place = {
  track: 'cart', wide: 8, via: { 'S-A': [[36, 30]], 'A-B': [[70, 62]], 'B-C': [[104, 54]], 'C-D': [[142, 52]] },
  courses: [{ fill: SOLID.water, pts: [[84, 0], [80, 26], [72, 50], [70, 66], [80, 98], [112, 108], [116, 126]], half: 3.6, span: 'plank' }, { fill: SOLID.water, pts: [[116, 100], [118, 108]], half: 9, span: 'plank' }],
  strew: { kinds: ['haystack', 'sacks', 'barrel', 'fence', 'wheat', 'wheat'], gap: 4, chance: 0.42, scale: [0.7, 0.95] }, mottle: [[G.field, 11, 0.56]], land(c) { patch(c, SOLID.cliff, 24, 86, 15); patch(c, SOLID.cliff, 156, 22, 12); },
  forms: { A: { k: 'oval', w: 1.15, d: 0.9 }, C: { k: 'box', w: 1.05, d: 0.95, cut: 5, rough: 1 }, D: { k: 'box', w: 1.1, d: 1, cut: 5, rough: 1 } },
  rooms: {
    S: room('Der Mühlweg', lay(1.8, [scene([G.dirt, 2.6], [['!cart', 0, -0.6, 0.4], ['sacks', -1.8, 0.4], ['lantern', 1.8, 0.4]])], [8, 1, ['fence', 'tree_pine']])),
    A: room('Die Kiste im Bach', lay(2.8, [scene([G.dirt, 3.2], [['!drop_hammer', 0, -0.8, 0, 1], ['barrel', -2.6, 0.6], ['sacks', 2.4, 0.4], ['reeds', 3.4, -0.6]]), S.wreck], [9, 1.2, ['fence', 'reeds', 'tree_pine']]), (x) => { if (x.spots[1] !== undefined) W.pool(x, x.spots[1], 4); }),
    B: room('Der alte Kornspeicher', lay(3, [barn, S.well], [9, 1.2, ['fence', 'fence', 'haystack']]), floor(G.field, 6)),
    C: room('Die Mehlscheune', lay(3, [barn, scene([G.field, 3], [['haystack', -1.6, -0.8], ['haystack', 1.4, -1, 0, 0.8], ['wheat', 0, 0.6], ['wheat', 2.6, 0.4], ['fence', -3.6, 0.4, 1.3]])], [9, 1.2, ['fence', 'wheat', 'fence']]), floor(G.wood, 5, 1)),
    D: room('Der Mühlhof', lay(3.2, [mill, S.wreck, S.well], [9, 1.2, ['fence', 'lantern', 'fence']]), floor(G.stone, 6)),
  },
  side(s, _l, i, side, half) { if (i % 4 === 0 && side > 0) s.put('lantern', half - 0.2, 0, -1.57); else if (i % 2) s.put('fence', side * (half + 0.2), 0, 1.57); else s.put('wheat', side * (half + 0.8), 0); },
};

// ------------------------------------------------------------ An der kranken Quelle
const sick = scene([G.corrupted, 3], [['!tree_dead', 0, -1, 0, 2], ['roots', -1.8, 0, 0.5, 1.7], ['roots', 1.9, -0.2, 2, 1.7], ['mushroom_glow', -2.8, 0.8], ['reeds', 3, 0.4], ['skull_pile', 1.4, 1.4]]);
const weir = scene([G.wood, 3.4], [['!gearwork', 0, -0.8, 0, 1.2], ['prop_beam', -2.8, -0.2, 0.3], ['prop_beam', 2.8, -0.3, -0.3], ['reeds', -4, 0.4], ['reeds', 4, 0.3], ['lantern', 1.6, 1.6]]);
export const spring: Place = {
  soil: G.moss, track: 'moss', via: { 'S-A': [[64, 148]] },
  courses: [{ fill: SOLID.water, pts: [[62, 170], [68, 140], [66, 122], [72, 102], [68, 80], [70, 60], [72, 38], [54, 28]], half: 5.2, span: 'ford', rough: 2.2 }],
  land(c) { patch(c, SOLID.water, 28, 86, 11, 4); patch(c, SOLID.water, 112, 110, 10, 4); patch(c, SOLID.cliff, 100, 18, 14); patch(c, SOLID.cliff, 40, 8, 11); },
  strew: { kinds: ['reeds', 'mushroom_glow', 'roots', 'tree_dead', 'stump'], gap: 3.8, chance: 0.36, scale: [0.7, 1.1] }, mottle: [[G.shallow, 6, 0.66], [G.corrupted, 8, 0.72]],
  rooms: {
    S: room('Der trübe Bach', lay(1.8, [scene([G.shallow, 2.6], [['well', 0, -0.4], ['barrel', -1.8, 0], ['reeds', 1.9, 0.2], ['lantern', -1, 1.2]])], [8, 1, ['reeds', 'tree_pine']])),
    A: room('Fauler Regen', lay(2.6, [sick, S.deadfall], [10, 1.2, ['tree_dead', 'reeds', 'roots']])),
    B: room('Zwischen den Tümpeln', lay(2.4, [S.rocks, W.elderTree], [9, 1.2, ['reeds', 'fern']]), (x) => { if (x.spots[0] !== undefined) W.pool(x, x.spots[0], 3); }),
    C: room('Die Brutwurzel', lay(2.6, [sick, sick], [10, 1.2, ['roots', 'tree_dead', 'mushroom_glow']]), floor(G.corrupted, 5)),
    H: room('Die toten Weiden', lay(2.4, [S.deadfall, sick], [9, 1.2, ['tree_dead', 'reeds', 'fern']])),
    D: room('Das alte Wehr', lay(2.8, [weir, S.rocks], [10, 1.2, ['reeds', 'roots', 'rock']]), floor(G.shallow, 5)),
    E: room('Die Quelle', lay(2.8, [W.elderTree, W.mossChapel], [9, 1.2, ['fern', 'rock', 'mushroom_glow']]), (x) => { x.mid().paint(6, G.shallow, 1.4); x.mid().paint(3, G.stone, 0.8); }),
  },
  rim: { kinds: ['reeds', 'roots', 'tree_dead', 'bush', 'tree_twisted'], chance: 0.42 },
};

// ------------------------------------------------------------ Im Moor mit den Stegen
const drowned = scene([G.shallow, 3], [['tree_dead', -2.2, -1, 0, 1.4], ['candles', 0, 0.4], ['candles', -1.2, 1], ['reeds', 2.2, -0.6], ['reeds', 3, 0.4], ['skull_pile', 1.2, -1]]);
const bogHut = scene([G.wood, 3.4], [['!stilt_hut', 0, -1.4], ['candles', -2.6, 1.4], ['candles', 2.6, 1.4], ['net_rack', -4, 0.4, 0.7], ['bones', 1.2, 2.4]]);
export const bog: Place = {
  fill: SOLID.water, soil: G.moss, track: 'boards', via: { 'S-A': [[34, 98]], 'A-B': [[52, 68]], 'B-C': [[54, 32]], 'C-D': [[98, 38]], 'D-E': [[116, 84]] },
  courses: [{ fill: SOLID.water, pts: [[0, 71], [152, 71]], half: 200, span: 'plank', rough: 0 }],
  land(c) { for (const [x, z, r] of [[14, 74, 9], [76, 62, 7], [70, 118, 10], [138, 66, 9], [18, 18, 10], [140, 124, 8], [108, 10, 5]] as const) patch(c, SOLID.forest, x, z, r, 2.6); far(c, [['tree_dead', 76, 62, 0, 1.6], ['tree_twisted', 70, 116, 0, 1.8], ['tree_dead', 66, 122, 1, 1.3], ['giant_ribs', 84, 92, 0.6, 1.4], ['tree_dead', 138, 66, 0, 1.6], ['boat', 78, 78, 0.8, 1], ['tree_dead', 14, 74, 0, 1.5], ['tower_ruin', 18, 18, 0.4, 1]]); },
  strew: { kinds: ['reeds', 'mushroom_glow', 'candles', 'tree_dead', 'reeds'], gap: 3.6, chance: 0.36 }, mottle: [[G.shallow, 6, 0.52]],
  forms: { A: { k: 'blobs', of: [[0, 0, 0.9], [0.5, 0.35, 0.5]] }, B: { k: 'oval', w: 1.15, d: 0.85, rot: 0.6 }, C: { k: 'oval', w: 1.2, d: 0.85, rot: -0.3 }, D: { k: 'blobs', of: [[0, 0, 0.9], [-0.5, -0.4, 0.5]] }, E: { k: 'oval', w: 1.05, d: 1, rough: 2 } },
  rooms: {
    S: room('Der letzte feste Boden', lay(1.8, [scene([G.moss, 2.4], [['tree_dead', 0, -0.8, 0, 1.3], ['lantern', 1.4, 0.4], ['skull_pile', -1.4, 0.2], ['reeds', 2.2, -0.6]])], [8, 1, ['reeds', 'stump']])),
    A: room('Die Lichterinsel', lay(2.4, [drowned, S.deadfall], [9, 1.1, ['reeds', 'candles', 'tree_dead']])),
    B: room('Wo drei singen', lay(2.4, [drowned, drowned], [10, 1.1, ['reeds', 'tree_dead', 'mushroom_glow']])),
    C: room('Die Insel der Schläfer', lay(2.4, [S.graves, bogHut], [9, 1.1, ['reeds', 'candles', 'gravestone']])),
    D: room('Der halbe Kahn', lay(2.4, [S.sunkenBoats, drowned], [9, 1.1, ['reeds', 'tree_dead']])),
    E: room('Das Haus der Nebelfrau', lay(2.8, [bogHut, drowned, T.hangTree], [12, 1.1, ['reeds', 'tree_dead', 'candles']]), floor(G.shallow, 6)),
  },
  rim: { kinds: ['reeds', 'tree_dead'], chance: 0.4 }, litter: { kinds: ['reeds', 'fern'], chance: 0.2 },
};

// ------------------------------------------------------------ Am Floßplatz
const LAKE: Spot[] = [[164, 146], [130, 128], [104, 104], [120, 70], [150, 50], [164, 40]];
const beams = scene([G.wood, 3.4], [['woodpile', -2.4, -1.2, 0.1, 1.3], ['woodpile', 0, -1.6, 0, 1.3], ['woodpile', 2.4, -1.2, -0.1, 1.3], ['long_table', -0.6, 0.8, 0.2], ['log', 3.8, 0.8, 1.4, 1, 1]]);
const dockCrane = scene([G.wood, 3.6], [['!drop_hammer', 0, -0.8, 0, 1.3], ['mooring', -3, 0.8], ['mooring', 3, 0.8], ['woodpile', -4, -0.8, 0.4], ['chain_pillar', 3.8, -0.6, -0.3, 0.7]]);
export const raft: Place = {
  track: 'earth', wide: 7, tracks: { 'B-C': 'boards', 'C-E': 'boards' }, via: { 'S-A': [[38, 28]], 'A-B': [[52, 68]], 'B-C': [[84, 100]], 'C-E': [[122, 88]] },
  courses: [{ fill: SOLID.water, pts: LAKE, half: 30, span: 'plank', rough: 3 }],
  land(c) { patch(c, SOLID.cliff, 22, 76, 14); patch(c, SOLID.forest, 150, 130, 9); far(c, [['mast', 120, 126, 0.6, 1.4], ['boat', 84, 122, 1, 1.3], ['sea_stack', 146, 104, 0, 1], ['boat', 122, 56, 0.3, 1.2], ['tree_pine', 150, 130, 0, 1.6]]); },
  strew: { kinds: ['stump', 'woodpile', 'barrel', 'log'], gap: 4, chance: 0.36, scale: [0.75, 1] },
  forms: { C: { k: 'box', w: 1, d: 0.95, cut: 3, rough: 0.2 }, E: { k: 'oval', w: 1.1, d: 0.95 }, B: { k: 'oval', w: 1, d: 1.15 } },
  rooms: {
    S: room('Der Balkenweg', lay(1.8, [beams], [8, 1, ['stump', 'tree_pine']])),
    A: room('Der Kran am Ufer', lay(2.8, [dockCrane, beams], [9, 1.2, ['stump', 'log', 'tree_pine']]), floor(G.wood, 5, 1)),
    B: room('Die Schleusenrinne', lay(2.8, [weir, W.timberYard], [9, 1.2, ['reeds', 'stump', 'fence']])),
    C: room('Das große Floß', lay(2.2, [scene([G.wood, 3], [['mast', 0, -0.8, 0, 1.3], ['crate', -2, 0, 0.3], ['barrel', 1.9, -0.2]]), S.garrison], [12, 0.9, ['mooring', null, 'barrel', null]]), floor(G.wood, 14, 0.1)),
    E: room('Das Bootshaus', lay(2.8, [scene([G.wood, 3.6], [['!stilt_hut', 0, -1.4, 0, 1.1], ['boat', -3.4, 1.8, 1.2], ['net_rack', 4, 0.6, -0.6], ['lantern', 1.8, 2]]), beams], [9, 1.2, ['reeds', 'mooring', 'tree_pine']])),
  },
};
