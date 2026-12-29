/** Orte auf festem Boden: Kloster, Grenzwall, Friedhof, Weiden, Obsthof, Straße, Klamm, Höhlen, Riesenbaum, Pilzgrund, Köhlerplatz, Schollen */
import { BACK, GROUND as G, SOLID } from '../../canvas';
import * as S from '../../scenes';
import { lining, place } from '../shared';
import * as T from '../woods_scenes2';
import * as W from '../woods_scenes';
import { band, far, inView, floor, lay, patch, room, scene, type Place, type Spot } from './kit';
import * as K from './sets';

// ------------------------------------------------------------ Im alten Klostergarten
const bed = scene([G.field, 3], [['flower_bed', -1.8, -0.8], ['flower_bed', 0, -1.2], ['flower_bed', 1.8, -0.8], ['garden_bench', -3.6, 0.2, 0.8], ['urn', 3, 0.4]]);
const cloister = scene([G.tile, 3.4], [['arch', 0, -1.8, 0, 1], ['pillar', -3, -0.8], ['pillar', 3, -0.8], ['statue', -4.6, -0.2, 0.3, 0.9], ['candles', 0, 0.6], ['bush', 1.6, 0.4]]);
const glass = scene([G.tile, 3], [['greenhouse_wall', -1.5, -1.4], ['greenhouse_wall', 1.5, -1.4], ['flower_bed', -1, 0.2], ['flower_bed', 1.2, 0.2], ['urn', 3.2, 0.2]]);
const court = (w: number, d: number) => ({ k: 'box' as const, w, d, cut: 0, rough: 0.15 });
export const garden: Place = {
  fill: SOLID.ruin, track: 'temple', wide: 6, sight: { kind: 'statue', size: 0.8, scale: 1.4 },
  land(c) { patch(c, SOLID.forest, 24, 54, 12); patch(c, SOLID.forest, 24, 112, 12); patch(c, SOLID.forest, 132, 88, 18); patch(c, SOLID.forest, 104, 24, 20); far(c, [['bell_tower', 128, 58, 0.2, 1], ['tree_giant', 22, 54, 0, 1.1]]); },
  strew: { kinds: ['flower_bed', 'flower_bed', 'bush', 'sundial', 'garden_bench'], gap: 3.8, chance: 0.42, rows: true }, mottle: [[G.tile, 7, 0.55]],
  forms: { S: court(1, 1), A: court(1.05, 0.9), B: court(0.9, 1.1), C: court(1, 1), D: court(1, 0.95), E: court(1, 1), G: court(1, 1) },
  rooms: {
    S: room('Die Klosterpforte', lay(1.8, [K.stoneGate], [8, 1, ['pillar_broken', 'bush']])),
    A: room('Hof der Schläfer', lay(2.6, [K.sleepersYard, bed, cloister], [10, 1.1, ['bush', 'pillar_broken', 'flower_bed']]), floor(G.tile, 4)),
    B: room('Der Kreuzgang', (x) => { T.nave(x.mid(), x.room.r); place(x, 2.4, cloister); }, floor(G.tile, 6)),
    C: room('Das verwilderte Beet', lay(2.6, [K.wildBed, bed, bed], [10, 1.1, ['bush', 'roots', 'thorns']]), floor(G.field, 6)),
    D: room('Das Glashaus', lay(2.6, [K.glassHouse, bed, cloister], [10, 1.1, ['flower_bed', 'pillar', 'bush']]), floor(G.tile, 6)),
    E: room('Das Gartentor', lay(2.6, [K.cloisterWell, bed], [8, 1.1, ['bush', 'lantern']])),
  },
  rim: { kinds: ['bush', 'pillar_broken', 'vines', 'bush'], chance: 0.4 },
};

// ------------------------------------------------------------ Auf dem alten Grenzwall
const WALLWAY: Spot[] = [[8, 156], [48, 120], [78, 96], [102, 72], [124, 46], [160, 8]];
const watch = scene([G.stone, 3.4], [['!tower_ruin', 0, -1.4], ['brazier', -2.4, 1.4], ['weapon_rack', 2.6, 0.8, -0.3], ['banner', -3.6, 0], ['stairs', 0, 1.8, 0, 0.7]]);
export const rampart: Place = {
  fill: SOLID.forest, soil: G.stone, track: 'earth', wide: 9, sight: { kind: 'tower_ruin', size: 2.6, scale: 0.8 },
  courses: [{ fill: SOLID.void, pts: WALLWAY.map(([x, z]): Spot => [x - 13, z - 13]), half: 7, span: 'earth' }, { fill: SOLID.void, pts: WALLWAY.map(([x, z]): Spot => [x + 15, z + 15]), half: 9, span: 'earth' }],
  land(c) { band(c, SOLID.wall, WALLWAY, 14, 0.4); patch(c, SOLID.cliff, 40, 40, 18, 4); patch(c, SOLID.cliff, 130, 130, 20, 4); },
  strew: { kinds: ['rubble', 'fence', 'crate', 'bones', 'pillar_broken'], gap: 4, chance: 0.34, scale: [0.7, 1] }, mottle: [[G.dirt, 8, 0.55], [G.grass, 5, 0.7]],
  forms: { S: { k: 'box', rot: 0.785, cut: 2, rough: 0.3 }, A: { k: 'box', w: 1.1, d: 0.9, rot: 0.785, cut: 3, rough: 0.3 }, B: { k: 'box', w: 1.1, d: 0.9, rot: 0.785, cut: 3, rough: 0.3 }, C: { k: 'box', rot: 0.785, cut: 2, rough: 0.3 }, D: { k: 'box', w: 1.1, d: 0.95, rot: 0.785, cut: 3, rough: 0.3 }, E: { k: 'box', rot: 0.785, cut: 2, rough: 0.3 } },
  rooms: {
    S: room('Der Aufgang zum Wall', lay(1.8, [scene([G.stone, 2.6], [['stairs', 0, -0.4, 0, 0.8], ['banner', -1.8, 0], ['banner', 1.8, 0], ['torch', 1.2, 1.2]])], [8, 1, ['fence', 'rubble']])),
    A: room('Der erste Signalturm', lay(2.6, [K.lookout, S.garrison, W.palisade], [10, 1.1, ['fence', 'rubble', 'fence']])),
    B: room('Die Bresche', lay(2.6, [K.breach, S.battlefield, S.wreck], [10, 1.1, ['rubble', 'fence', 'bones']])),
    C: room('Die Wachstube', lay(2.4, [K.barnHole, S.garrison], [8, 1.1, ['fence', 'torch']])),
    D: room('Der hohe Turm', lay(2.8, [K.ravenTower, W.lastStand, W.palisade], [10, 1.1, ['fence', 'torch', 'rubble']])),
    E: room('Das Ende des Walls', lay(2.6, [K.gatePost, S.garrison], [8, 1.1, ['fence', 'rubble']])),
  },
  rim: { kinds: ['rubble', 'bush'], chance: 0.25 }, litter: { kinds: ['bones', 'fern'], chance: 0.1, step: 3.4 },
  side(s, _l, i, side, half) { if (i % 2 === 0) s.put('fence', side * (half - 0.2), 0, 1.57); else if (i % 4 === 1 && side > 0) s.put('torch', half - 0.4, 0); },
};

// ------------------------------------------------------------ Auf dem Friedhof am Hang
const rows = scene([G.dirt, 4], [['gravestone', -3, -1.6], ['gravestone', -1, -1.6], ['gravestone', 1, -1.6], ['gravestone', 3, -1.6], ['gravestone', -2, 0.2], ['gravestone', 0, 0.2], ['gravestone', 2, 0.2], ['candles', -1, 1], ['urn', 1, 1], ['fence', 0, -3, 0, 1, 1]]);
const crypt = scene([G.stone, 3.4], [['!altar', 0, -1.2, 0, 1.2], ['arch', 0, -2.6, 0, 1.1], ['coffin', -2.4, 0, 0.2], ['coffin', 2.4, 0, -0.2], ['candles', -1.2, 1], ['candles', 1.2, 1], ['statue', 4, -0.8, -0.3, 0.9]]);
export const graves: Place = {
  track: 'procession', sight: { kind: 'statue', size: 0.8, scale: 1.5 },
  land(c) { band(c, SOLID.cliff, [[56, 108], [100, 106], [128, 100]], 6, 1.6); band(c, SOLID.cliff, [[8, 66], [40, 62], [80, 60], [126, 52]], 6, 1.6); band(c, SOLID.cliff, [[20, 14], [52, 14], [86, 20]], 10, 2); },
  strew: { kinds: ['gravestone', 'gravestone', 'gravestone', 'coffin', 'candles', 'urn'], gap: 3.2, chance: 0.5, rows: true, scale: [0.85, 1.05] },
  forms: { A: { k: 'box', w: 1.2, d: 0.85, cut: 3, rough: 0.7 }, C: { k: 'box', w: 1.2, d: 0.85, cut: 3, rough: 0.7 }, D: { k: 'oval', w: 1.1, d: 0.95 } },
  rooms: {
    S: room('Das Friedhofstor', lay(1.8, [K.stoneGate], [8, 1, ['gravestone', 'tree_dead']])),
    A: room('Die unterste Reihe', lay(2.6, [K.graveRows, crypt, rows], [10, 1.2, ['fence', 'tree_dead', 'gravestone']])),
    B: room('Die vergessene Reihe', lay(2.4, [K.freshGraves, S.crypt, rows], [9, 1.2, ['gravestone', 'tree_dead']])),
    C: room('Die mittlere Reihe', lay(2.6, [K.openCrypt, rows, rows], [10, 1.2, ['gravestone', 'tree_dead', 'fence']])),
    D: room('Die drei Grabhügel', (x) => { const hills = T.high(x).slice(0, 3); for (const a of hills) W.barrowMouth(x.at(a, x.room.r - 3)); lining(x, 10, 1.3, (s, i) => s.put(i % 3 ? 'gravestone' : 'tree_dead', 0, 0)); }, (x) => T.high(x).slice(0, 3).forEach((a, i) => W.barrow(x, a, i ? 0.8 : 1))),
    G: room('Die Kapelle', lay(2.4, [W.mossChapel], [7, 1.1, ['gravestone', 'lantern']])),
  },
  rim: { kinds: ['tree_dead', 'tree_pine', 'gravestone', 'bush'], chance: 0.4 },
};

// ------------------------------------------------------------ Auf den Winterweiden
const barnhole = scene([G.wood, 3.6], [['!farmhouse', 0, -1.6, 0, 1], ['haystack', -4, 0.8], ['rubble', 1.6, 1.6], ['fence', 4.6, 0.8, 0.9], ['cart', 3.4, 2.4, 1.2, 0.9]]);
const fold = scene([G.field, 3.4], [['haystack', -1.8, -1], ['haystack', 0.6, -1.4, 0, 0.85], ['fence', 3, -0.6, 0.4], ['fence', -4, 0, 1.2], ['wheat', 2, 0.6], ['wheat', -0.6, 0.6], ['bones', 1, 1.4]]);
export const pastures: Place = {
  soil: G.field, track: 'earth', wide: 9, sight: { kind: 'apple_tree', size: 0.35, scale: 1.4 },
  land(c) { patch(c, SOLID.water, 34, 66, 8); patch(c, SOLID.cliff, 140, 68, 11); patch(c, SOLID.cliff, 24, 130, 14); },
  strew: { kinds: ['haystack', 'fence', 'wheat', 'wheat', 'wheat', 'fence'], gap: 3.8, chance: 0.42, scale: [0.8, 1] }, mottle: [[G.grass, 12, 0.5], [G.dirt, 6, 0.72]],
  forms: { A: { k: 'box', w: 1.25, d: 0.95, rot: 0.12, cut: 4, rough: 0.8 }, B: { k: 'box', w: 1.15, d: 1, rot: -0.1, cut: 4, rough: 0.8 }, C: { k: 'box', w: 1.2, d: 1, rot: 0.15, cut: 4, rough: 0.8 }, D: { k: 'box', w: 1.15, d: 1.05, rot: -0.12, cut: 5, rough: 0.8 } },
  rooms: {
    S: room('Der Weidezaun', lay(1.8, [scene([G.dirt, 2.6], [['fence', -1.4, -0.4, 0.3], ['fence', 1.6, 0, -0.5], ['haystack', 0, -1.4], ['lantern', 2, 1]])], [8, 1, ['fence', 'tree_pine']])),
    A: room('Die umgerannten Zäune', lay(2.8, [K.trampled, fold, S.wreck], [12, 1.2, ['fence', 'fence', 'wheat']])),
    B: room('Die Scheune', lay(3.2, [K.barnHole, fold, K.hayField], [12, 1.2, ['fence', 'haystack', 'fence']])),
    C: room('Die Fallgrubenweide', lay(3, [K.sheepfold, W.palisade, K.hayField], [12, 1.2, ['fence', 'wheat', 'fence']])),
    E: room('Der zertrampelte Acker', lay(2.6, [K.trampled, fold, S.deadfall], [11, 1.2, ['wheat', 'fence']])),
    D: room('Die letzte Weide', lay(3.2, [K.farm, fold, S.ribcage], [13, 1.2, ['fence', 'fence', 'tree_dead']])),
    F: room('Die Hirtenhütte', lay(2.4, [K.sheepfold], [8, 1.1, ['fence', 'lantern']])),
  },
  rim: { kinds: ['bush', 'fence', 'tree_pine', 'bush'], chance: 0.42 }, litter: { kinds: ['wheat', 'fern', 'wheat'], chance: 0.24 },
  side(s, _l, i, side, half) { if (i % 2) s.put('fence', side * (half + 0.2), 0, 1.57); else s.put('wheat', side * (half + 0.6), 0); },
};

// ------------------------------------------------------------ Im Obsthof des Imkers
const hives = scene([G.moss, 3.2], [['beehive', -2.4, -0.8], ['beehive', -0.8, -1.2], ['beehive', 0.9, -1.2], ['beehive', 2.5, -0.8], ['flower_bed', -1.6, 0.6], ['flower_bed', 1.6, 0.6], ['garden_bench', 3.8, 0.6, -0.8]]);
const keeper = scene([G.wood, 3.4], [['!farmhouse', 0, -1.8, 0, 0.8], ['urn', -2.4, 1.6, 0, 1.3], ['long_table', 2.6, 1.6, 0.2], ['beehive', -4, 0.6], ['lantern', 1, 2.6]]);
const plot = (w = 1, d = 1) => ({ k: 'box' as const, w, d, cut: 1.5, rough: 0.35 });
export const orchard: Place = {
  track: 'earth', wide: 6, sight: { kind: 'apple_tree', size: 0.35, scale: 1.5 },
  land(c) { patch(c, SOLID.water, 80, 92, 7); patch(c, SOLID.cliff, 108, 26, 16); far(c, [['apple_tree', 40, 90, 0, 1.4], ['apple_tree', 78, 48, 1, 1.4], ['apple_tree', 82, 40, 2, 1.3], ['apple_tree', 32, 40, 2, 1.4]]); },
  strew: { kinds: ['apple_tree', 'apple_tree', 'apple_tree', 'apple_tree', 'beehive'], gap: 4.4, chance: 0.92, rows: true, scale: [0.9, 1.15] }, mottle: [[G.field, 9, 0.62]],
  forms: { S: plot(), A: plot(1.1, 0.95), B: plot(), C: plot(0.95, 1.1), F: plot(), D: plot(1.1, 1) },
  rooms: {
    S: room('Die Obstwiese', lay(1.8, [scene([G.grass, 2.4], [['apple_tree', 0, -0.8], ['beehive', -1.6, 0.2], ['crate', 1.6, 0], ['lantern', 1.2, 1.2]])], [8, 1, ['bush', 'fence']])),
    A: room('Die Topfreihe', lay(2.6, [K.beeGarden, hives, S.wreck], [12, 1.1, ['fence', 'bush', 'flower_bed']])),
    B: room('Die Mosterei', lay(2.6, [K.press, hives], [12, 1.1, ['fence', 'barrel', 'bush']])),
    C: room('Unter den Apfelbäumen', lay(2.6, [K.hayField, hives, S.hunterBlind], [12, 1.1, ['fence', 'bush']])),
    F: room('Die Blumenwiese', lay(2.6, [K.wildBed, hives, S.well], [12, 1.1, ['flower_bed', 'fence', 'flower_bed']]), floor(G.moss, 5)),
    D: room('Das Haus des Imkers', lay(3, [K.farm, hives, hives], [12, 1.1, ['fence', 'beehive', 'flower_bed']])),
  },
  rim: { kinds: ['bush', 'bush', 'flower_bed', 'fence'], chance: 0.5 }, litter: { kinds: ['fern', 'flower_bed'], chance: 0.2 },
  side(s, _l, i, side, half) { if (i % 3 === 1) s.put('apple_tree', side * (half + 1), 0); else s.put(i % 3 ? 'fence' : 'bush', side * (half + 0.2), 0, 1.57); },
};

// ------------------------------------------------------------ An der Straße der Neuen
const camp = scene([G.dirt, 3.6], [['!tent', -2.4, -1, 0.4], ['!tent', 2.4, -1.2, -0.4], ['log', -1.6, 1, 0.4, 0.8], ['weapon_rack', 0, -1.8], ['barrel', 4, 0.4], ['skull_pile', -4, 0.4]]);
const luggage = scene([G.dirt, 3], [['cart', -1, -0.8, 0.8], ['sacks', 1.2, 0], ['crate', 2.2, -0.8, 0.4], ['child_bed', 3, 0.6, 0.6, 0.8], ['banner_torn', -3, -0.4]]);
const boulders = scene([G.dirt, 3.4], [['!rock_large', -1.8, -1, 0, 1.2], ['!rock_large', 1.8, -1.2, 1, 1.3], ['rock', 0, 0.4, 0, 1.2], ['rock', -3.4, 0.6], ['tree_dead', 3.8, 0]]);
export const road: Place = {
  track: 'temple', wide: 9, tracks: { 'S-A': 'temple' }, via: { 'A-B': [[84, 20]], 'B-C': [[104, 52]], 'C-D': [[52, 78]], 'D-E': [[74, 116]] },
  land(c) { band(c, SOLID.cliff, [[4, 52], [40, 54], [70, 48]], 10, 3); band(c, SOLID.cliff, [[108, 82], [134, 80], [158, 88]], 11, 3); patch(c, SOLID.cliff, 22, 104, 13); },
  strew: { kinds: ['rubble', 'stump', 'bones', 'crate', 'rock'], gap: 4.4, chance: 0.32 },
  forms: { A: { k: 'oval', w: 1.15, d: 0.9 }, C: { k: 'oval', w: 1.15, d: 0.85, rot: 0.6 }, D: { k: 'oval', w: 0.95, d: 1.1 } },
  rooms: {
    S: room('Das verlassene Gepäck', lay(1.8, [luggage], [8, 1, ['lantern', 'tree_pine']])),
    A: room('Das schlafende Lager', lay(2.8, [K.robberCamp, luggage, camp], [10, 1.2, ['fence', 'tree_pine', 'log']]), floor(G.stone, 5)),
    B: room('Der Meilenstein', lay(2.8, [K.milestone, luggage], [9, 1.2, ['pillar_broken', 'tree_pine']]), floor(G.stone, 5)),
    C: room('Das Fässerlager', lay(2.8, [K.caskYard, S.garrison, camp], [10, 1.2, ['barrel', 'fence', 'tree_pine']]), floor(G.stone, 5)),
    D: room('Unter dem Felshang', lay(2.8, [K.rockfall, camp, boulders], [10, 1.2, ['rock', 'rock_large', 'tree_dead'], 0.9]), floor(G.stone, 5)),
    E: room('Das Ende der Straße', lay(2.8, [K.stoneGate, S.well, S.rocks], [8, 1.2, ['lantern', 'tree_pine']]), floor(G.stone, 6)),
  },
};

// ------------------------------------------------------------ Am Rand der Klamm
const coach = scene([G.stone, 3.4], [['!drop_hammer', 0, -1, 0, 1.2], ['cart', -2.8, 0.2, 0.9], ['chain_pillar', 3.2, -0.4, -0.3, 0.8], ['crate', 2, 1.2, 0.4], ['sacks', -1.4, 1.6]]);
export const gorge: Place = {
  fill: SOLID.cliff, track: 'hollow', wide: 7, via: { 'S-A': [[26, 50]], 'A-B': [[68, 20]], 'B-C': [[118, 28]], 'C-D': [[138, 78]] },
  courses: [{ fill: SOLID.void, pts: [[62, 148], [66, 104], [78, 74], [94, 62], [98, 72], [88, 96]], half: 17, span: 'plank', rough: 3 }],
  land(c) { patch(c, SOLID.forest, 20, 122, 26, 4); patch(c, SOLID.forest, 148, 20, 18, 4); patch(c, SOLID.forest, 60, 4, 14); far(c, [['tree_pine', 24, 112, 0, 1.6], ['tree_pine', 14, 128, 0, 1.4]]); },
  strew: { kinds: ['rock', 'rock_large', 'tree_pine', 'log'], gap: 4.4, chance: 0.32, scale: [0.6, 0.95] }, mottle: [[G.stone, 7, 0.5]],
  forms: { A: { k: 'oval', w: 1.05, d: 0.95, rot: 0.6 }, B: { k: 'oval', w: 1.3, d: 0.8 }, C: { k: 'oval', w: 0.9, d: 1.2 }, D: { k: 'oval', w: 1.15, d: 0.95, rot: 0.5 } },
  rooms: {
    S: room('Die Radspuren', lay(1.8, [S.wreck], [8, 1, ['rock', 'tree_pine']])),
    A: room('Die Steinschlagkurve', lay(2.6, [K.rockfall, S.rocks, S.wreck], [10, 1.2, ['rock', 'rock_large', 'tree_dead'], 0.8])),
    B: room('Der schmale Sims', lay(2.4, [K.lookoutWrecked, S.hunterBlind], [9, 1.2, ['rock', 'fence']]), floor(G.stone, 5)),
    C: room('Die Räuber schlafen', lay(2.6, [K.robberCamp, S.deadCamp, K.caskYard], [10, 1.2, ['rock', 'tree_pine', 'barrel']])),
    D: room('Die hängende Kutsche', lay(2.8, [K.hangingCoach, boulders, S.wreck], [11, 1.2, ['rock', 'fence', 'rock_large'], 0.9]), floor(G.stone, 6)),
  },
  rim: { kinds: ['rock', 'bush'], chance: 0.3 },
};

// ------------------------------------------------------------ In den Wolfshöhlen
const den = scene([G.dirt, 3.2], [['fur_rug', 0, -0.2, 0.3, 1.3], ['bones', -1.8, 0.4], ['bones', 1.9, 0.6, 1], ['skull_pile', 0, -1.4], ['pelt_rack', -2.8, -1, 0.5], ['candles', 2.6, -0.8]]);
const larder = scene([G.dirt, 3.4], [['pelt_rack', -2.2, -1, 0.3], ['pelt_rack', 2.2, -1, -0.3], ['hearth', 0, -1.8], ['weapon_rack', 4, 0, -0.7], ['fur_rug', 0, 0.8, 0, 1.2], ['crate', -4, 0.4]]);
export const caves: Place = {
  fill: SOLID.cliff, soil: G.stone, track: 'hollow', sight: { kind: 'monolith', size: 1.1, scale: 1 },
  via: { 'S-A': [[98, 22]], 'A-B': [[60, 34]], 'E-C': [[46, 96]], 'C-D': [[82, 100]] },
  land(c) { patch(c, SOLID.forest, 122, 16, 22, 4); patch(c, SOLID.forest, 126, 94, 10, 4); patch(c, SOLID.void, 24, 118, 10, 3); },
  strew: { kinds: ['rock', 'bones', 'rock_large', 'mushroom_glow'], gap: 4, chance: 0.36, scale: [0.6, 1] }, mottle: [[G.dirt, 7, 0.45], [G.moss, 5, 0.7]],
  forms: { A: { k: 'blobs', of: [[0, 0, 0.9], [0.5, 0.5, 0.55]], rough: 1 }, B: { k: 'blobs', of: [[0, 0, 0.95], [-0.5, -0.5, 0.6]], rough: 1 }, C: { k: 'blobs', of: [[0, 0, 1], [0.6, -0.3, 0.6], [-0.5, 0.5, 0.6]], rough: 1 }, D: { k: 'blobs', of: [[0, 0, 0.95], [0.5, 0.3, 0.7], [-0.5, 0.4, 0.6]], rough: 1 } },
  rooms: {
    S: room('Vor dem Höhlenmaul', lay(1.8, [scene([G.grass, 2.4], [['!rock_large', 0, -0.8, 0, 1.2], ['skull_pile', -1.8, 0.2], ['torch', 1.8, 0.2]])], [8, 1, ['tree_pine', 'rock']])),
    A: room('Der Schießstand', lay(2.4, [K.trapYard, S.hunterBlind], [9, 1.1, ['rock', 'bones', 'torch']])),
    B: room('Der Knochengang', lay(2.4, [K.den, S.ribcage], [9, 1.1, ['rock', 'bones']])),
    E: room('Die tropfende Höhle', lay(2.4, [K.deadBeast, S.rocks], [9, 1.1, ['rock', 'mushroom_glow']]), (x) => { if (x.spots[1] !== undefined) W.pool(x, x.spots[1], 3); }),
    C: room('Die Schlafhöhle der Hunde', lay(2.4, [K.hangingCages, den, den], [10, 1.1, ['rock', 'mushroom_glow', 'bones']])),
    D: room('Die Höhle des Wilderers', lay(2.8, [K.wildererHome, den, S.cages], [11, 1.1, ['rock', 'torch', 'bones']])),
  },
  rim: { kinds: ['rock', 'bones'], chance: 0.3 }, litter: { kinds: ['bones', 'fern'], chance: 0.12, step: 3.4 },
};

// ------------------------------------------------------------ Im hohlen Riesen
const resin = scene([G.moss, 3], [['!tree_giant', 0, -1.4, 0, 0.9], ['roots', -2.4, 0.4, 0.4, 1.7], ['roots', 2.4, 0.3, 2, 1.7], ['barrel', 3.4, 1], ['candles', -1, 1.6]]);
export const giant: Place = {
  track: 'moss', soil: G.moss, via: { 'S-A': [[28, 104]], 'A-B': [[24, 58]], 'B-C': [[56, 24]], 'C-E': [[102, 28]], 'E-D': [[98, 66]] },
  land(c) { patch(c, SOLID.ruin, 74, 74, 26, 1);  patch(c, SOLID.cliff, 128, 20, 13); patch(c, SOLID.water, 24, 120, 8); },
  strew: { kinds: ['roots', 'mushroom_glow', 'fern', 'roots', 'stump'], gap: 3.8, chance: 0.4, scale: [1, 1.5] }, mottle: [[G.grass, 8, 0.55], [G.dirt, 6, 0.7]],
  forms: { D: { k: 'oval', w: 1, d: 1, rough: 0.5 } },
  rooms: {
    S: room('Die ersten Wurzeln', lay(1.8, [scene([G.moss, 2.4], [['!tree_twisted', 0, -0.8, 0, 1.8], ['roots', -1.8, 0, 0.5, 1.4], ['lantern', 1.6, 0.6]])], [8, 1, ['roots', 'fern'], 1.3])),
    A: room('Die Brutrinde', lay(2.6, [K.resinTree, S.deadfall], [10, 1.2, ['roots', 'mushroom_glow', 'roots'], 1.4])),
    B: room('Die Wurzelbögen', lay(2.6, [T.faceTree, W.fallenGiant], [9, 1.2, ['roots', 'fern'], 1.4])),
    C: room('Drei tropfende Wurzeln', lay(2.6, [W.fallenGiant, K.mushroomLog, resin], [10, 1.2, ['roots', 'roots', 'fern'], 1.4])),
    E: room('Der Spalt in der Rinde', lay(2.6, [K.springTree, T.colonnade], [9, 1.2, ['roots', 'mushroom_glow'], 1.4])),
    // Innen: Holz statt Moos, ringsum die Wand des Stamms
    D: room('Im Stamm des Riesen', (x) => { /* Laternen der Harzsammler: Unter dem Laubdach wäre es sonst stockfinster */ for (const k of [-1, 1]) for (const [r, h] of [[5.5, 4], [6.5, 4.6], [7.5, 3], [4.6, 5.6], [8.4, 1.4]] as const) { const q = inView(x.room, k * r, h), l = x.c.prop('lantern', q.x, q.z, { rot: BACK + Math.PI, tall: true, variant: 0, light: '#ffb35c' }); if (l) { Object.assign(x.c.lights.at(-1)!, { intensity: 16, range: 12, y: 2.6 }); break; } } lining(x, 20, 0.7, (s, i) => s.put(i % 4 ? 'roots' : 'mushroom_glow', 0, 0, 0, { scale: 1.7 })); place(x, 2.4, scene([G.wood, 3], [['candles', -1.6, 0], ['candles', 1.6, 0], ['skull_pile', 0, -1], ['urn', 2.6, -0.6]])); }, (x) => { x.mid().paint(15, G.wood, 0.4); x.mid().paint(4, G.moss, 1.4); for (const [a, d] of [[-1.1, 17], [-0.55, 18], [0, 18.5], [0.55, 18], [1.1, 17]] as const) x.at(BACK + a, d).put('tree_giant', 0, 0, 0, { inSolid: true, tall: true, scale: 1.7 }); }),
  },
  rim: { kinds: ['roots', 'roots', 'tree_twisted', 'fern'], chance: 0.5, scale: [1.2, 1.8] },
};

// ------------------------------------------------------------ Im Pilzgrund
const shrooms = scene([G.moss, 3.2], [['mushroom_glow', -2, -0.8, 0, 2.2], ['mushroom_glow', 0.2, -1.4, 1, 2.8], ['mushroom_glow', 2.2, -0.6, 2, 2], ['mushroom_glow', -3.2, 0.4, 0, 1.4], ['fern', 1.2, 0.4], ['fern', -1, 0.6]]);
const baskets = scene([G.dirt, 2.8], [['crate', -1, -0.6, 0.3, 0.8], ['crate', 0.8, -0.8, 0.9, 0.8], ['urn', 2, 0], ['mushroom_glow', -2.2, 0, 0, 1.4], ['lantern', 1.4, 0.8], ['tent', 0, -2.2, 0.2]]);
export const fungus: Place = {
  soil: G.moss, track: 'moss', via: { 'S-A': [[110, 20]], 'A-B': [[74, 42]], 'B-C': [[34, 42]], 'C-D': [[52, 86]], 'D-E': [[96, 90]] }, sight: { kind: 'tree_twisted', size: 0.55, scale: 2.2 },
  land(c) { patch(c, SOLID.water, 72, 56, 7); patch(c, SOLID.cliff, 112, 66, 14); patch(c, SOLID.cliff, 62, 120, 15); },
  strew: { kinds: ['mushroom_glow', 'mushroom_glow', 'fern', 'roots', 'stump'], gap: 3.2, chance: 0.4, scale: [1, 1.9] }, mottle: [[G.shallow, 5, 0.72], [G.corrupted, 7, 0.76]],
  forms: { A: { k: 'blobs', of: [[0, 0, 0.9], [0.5, -0.4, 0.55], [-0.6, 0.3, 0.55]] }, B: { k: 'blobs', of: [[0, 0, 0.9], [-0.5, 0.5, 0.6]] }, C: { k: 'blobs', of: [[0, 0, 0.9], [-0.5, -0.4, 0.6], [0.4, 0.5, 0.6]] }, D: { k: 'blobs', of: [[0, 0, 0.95], [0.6, 0.3, 0.6], [-0.5, 0.5, 0.6]] }, E: { k: 'oval', w: 1.1, d: 0.95 } },
  rooms: {
    S: room('Die verlorenen Körbe', lay(1.8, [baskets], [8, 1, ['mushroom_glow', 'tree_pine']])),
    A: room('Die rufenden Käfige', lay(2.4, [K.hangingCages, shrooms], [9, 1.1, ['mushroom_glow', 'fern', 'roots'], 1.4])),
    B: room('Der Hexenring', lay(2.4, [K.mushroomThrone, baskets], [9, 1.1, ['fern', 'mushroom_glow'], 1.4]), (x) => { x.mid().paint(5, G.corrupted, 0.6); x.mid().paint(3.6, G.moss, 0.6); }),
    C: room('Die Schlafmulde', lay(2.4, [K.mushroomLog, W.shelter, shrooms], [10, 1.1, ['mushroom_glow', 'roots', 'fern'], 1.6])),
    D: room('Die Schlafpilze', lay(2.6, [K.lanternTree, shrooms, K.mushroomThrone], [10, 1.1, ['mushroom_glow', 'fern'], 1.9]), floor(G.corrupted, 5)),
    E: room('Der Rand des Pilzgrunds', lay(2.6, [K.lonePine, baskets, S.deadfall], [9, 1.1, ['tree_pine', 'mushroom_glow', 'fern']])),
  },
  rim: { kinds: ['mushroom_glow', 'fern', 'roots', 'bush', 'tree_twisted'], chance: 0.42, scale: [1, 1.7] },
};

// ------------------------------------------------------------ Auf dem Köhlerplatz
const kiln = scene([G.ash, 4], [['!charcoal_kiln', 0, -1, 0, 1.3], ['woodpile', -3.4, 0.2, 0.4], ['log', 3.2, -0.4, 1.2, 0.9, 1], ['bellows', 1.9, 1.2, -0.4], ['barrel', -2, 1.6]]);
const burnt = scene([G.ash, 3.2], [['charred_tree', -1.8, -1, 0, 1.3], ['charred_tree', 1.8, -1.2, 1, 1.4], ['stump', 0, -0.2], ['bones', 1, 1], ['woodpile', 3.2, 0.4, 0.8]]);
export const kilns: Place = {
  soil: G.ash, track: 'ash', wide: 7, via: { 'S-A': [[30, 76]], 'A-B': [[60, 84]], 'B-C': [[100, 80]], 'C-E': [[140, 66]] }, sight: { kind: 'charred_tree', size: 0.4, scale: 1.8 },
  land(c) { patch(c, SOLID.cliff, 114, 108, 14); patch(c, SOLID.cliff, 22, 26, 15); far(c, [['charred_tree', 62, 66, 0, 1.6], ['charred_tree', 106, 88, 1, 1.5], ['charred_tree', 28, 116, 2, 1.4], ['charcoal_kiln', 60, 28, 0, 1.3], ['charred_tree', 146, 60, 0, 1.6]]); },
  strew: { kinds: ['charred_tree', 'charcoal_kiln', 'log', 'charcoal_kiln', 'stump'], gap: 4.6, chance: 0.45, scale: [0.8, 1.15] }, mottle: [[G.ember, 4, 0.84], [G.dirt, 8, 0.74]],
  forms: { A: { k: 'oval', w: 1.05, d: 1 }, B: { k: 'oval', w: 1.1, d: 0.9 }, C: { k: 'oval', w: 1.05, d: 1, rough: 2.2 } },
  rooms: {
    S: room('Der Ascheweg', lay(1.8, [K.colliersHut], [8, 1, ['charred_tree', 'stump']])),
    A: room('Die drei Meiler', lay(3, [K.kilnRow, burnt, kiln], [9, 1.2, ['charred_tree', 'stump', 'log']])),
    B: room('Der Glutplatz', lay(3, [K.charKiln, burnt, S.wreck], [9, 1.2, ['charred_tree', 'woodpile', 'stump']])),
    C: room('Die Brutmeiler', lay(3, [K.burntHouse, S.cages, kiln], [9, 1.2, ['charred_tree', 'log', 'torch']])),
    E: room('Der Kohlenweg', lay(2.8, [K.colliersHut, kiln], [8, 1.2, ['stump', 'lantern', 'charred_tree']])),
  },
  rim: { kinds: ['charred_tree', 'charred_tree', 'stump', 'tree_dead'], chance: 0.46 }, litter: { kinds: ['bones', 'fern'], chance: 0.08, step: 3.6 },
  side(s, _l, i, side, half) { if (i % 3 === 0) s.put('charred_tree', side * (half + 0.4), 0); else if (i % 3 === 1 && side > 0) s.put('torch', half - 0.2, 0); else s.put('stump', side * (half + 0.2), 0, 0, { scale: 0.8 }); },
};

// ------------------------------------------------------------ Wo der Wald zerbricht
const wound = scene([G.corrupted, 3.2], [['crystal_violet', -2.4, -0.8, 0.4, 1.1], ['crystal_violet', 2.3, -1, 1.4, 1.3], ['rubble', 0, -1.6], ['roots', -1, 0.4, 0.6, 1.5], ['skull_pile', 3.2, 0.6]]);
const torn = scene([G.grass, 3.2], [['!tree_giant', 0, -1, 0, 0.8], ['roots', -2.6, 0.4, 0, 2], ['roots', 2.4, 0.6, 2, 2], ['rock', 3.6, -0.4], ['fern', -1, 1.6]]);
const slab = (w: number, d: number, rot: number) => ({ k: 'box' as const, w, d, rot, cut: 5, rough: 0.7 });
export const shards: Place = {
  fill: SOLID.void, track: 'moss', wide: 6, via: { 'A-B': [[82, 34]], 'C-D': [[76, 92]] },
  courses: [{ fill: SOLID.void, pts: [[0, 73], [152, 73]], half: 200, span: 'earth', rough: 0 }],
  land(c) { for (const [x, z, r] of [[20, 70, 9], [78, 60, 7], [128, 100, 11], [20, 124, 10], [134, 20, 9], [58, 16, 6], [128, 128, 8]] as const) patch(c, SOLID.forest, x, z, r, 1.4); far(c, [['eclipse_shard', 78, 60, 0, 1.4], ['tree_giant', 128, 100, 0, 1], ['tree_pine', 20, 70, 0, 1.5], ['tree_dead', 20, 124, 0, 1.6], ['tree_pine', 134, 20, 0, 1.4], ['eclipse_shard', 58, 16, 1, 1]]); },
  strew: { kinds: ['crystal_violet', 'roots', 'rock', 'tree_dead', 'stump'], gap: 4.2, chance: 0.34, scale: [0.6, 1] }, mottle: [[G.corrupted, 8, 0.6], [G.moss, 7, 0.6]],
  forms: { S: slab(1, 0.9, 0.3), A: slab(1.1, 0.9, -0.5), B: slab(1, 0.95, 0.7), C: slab(1.05, 0.9, 0.2), D: slab(1, 1, -0.3), E: slab(1.15, 0.9, 0.5), G: slab(1, 0.9, -0.6) },
  rooms: {
    S: room('Die letzte Scholle', lay(1.8, [scene([G.grass, 2.4], [['!tree_twisted', 0, -0.6, 0, 1.6], ['crystal_violet', -1.8, 0.2, 0, 0.7], ['lantern', 1.6, 0.6]])], [7, 1, ['roots', 'rock']])),
    A: room('Der erste Riss', lay(2.4, [K.crystalWound, torn], [9, 1.1, ['rock', 'roots', 'tree_dead']])),
    B: room('Zwischen den Schollen', lay(2.4, [K.sunkenTemple, torn], [9, 1.1, ['roots', 'rock']])),
    C: room('Die Brutscholle', lay(2.4, [K.splitHouse, wound, wound], [9, 1.1, ['crystal_violet', 'rock', 'roots'], 0.8]), floor(G.corrupted, 5)),
    D: room('Der tiefste Riss', lay(2.6, [K.eatenWall, wound, K.crystalWound], [9, 1.1, ['rock', 'tree_dead', 'roots']]), (x) => { x.mid().paint(6, G.corrupted, 1.8); }),
    E: room('Fester Boden', lay(2.6, [K.farm, torn], [9, 1.1, ['tree_pine', 'fern', 'fence']])),
  },
  rim: { kinds: ['rock', 'roots', 'bush'], chance: 0.3 },
};

// ------------------------------------------------------------ Im Windbruch am Harzhang (Rückweg der Frostkrone)
/** Umgeworfene Kiefern, alle in dieselbe Richtung */
const felled = scene([G.dirt, 3.4], [['log', -2.2, -1.8, 0.5, 1.1, 1], ['log', 0.6, -1.4, 0.6, 1.1, 1], ['roots', 3, -1.4, 0.4], ['stump', -3.6, -0.2], ['stump', 2.2, 0.8, 1, 0.8]]);
/** Hier kochten die Harzsieder: Fässer, Kessel, Feuerholz */
const boilery = scene([G.dirt, 3.2], [['!house_ruin', 0, -2, 0, 0.8], ['barrel', -3, 0], ['barrel', -3.4, 1.2], ['brazier', 0, 1.4, 0, 1.1], ['log', 2.8, 0.8, 0.3, 0.8]]);
const tapped = scene([G.moss, 3], [['!tree_pine', -1.8, -1.2, 0, 1.7], ['!tree_pine', 1.6, -1.6, 1, 1.6], ['urn', -0.6, 0], ['barrel', 2.6, 0.2, 0, 0.8], ['fern', -2.8, 0.6]]);
const boulder = scene([G.dirt, 3.2], [['!rock_large', -1.4, -1, 0, 1.4], ['!rock_large', 1.8, -1.2, 1, 1.1], ['rock', 0.2, 0.4], ['bones', -2.8, 0.6]]);
export const windfall: Place = {
  fill: SOLID.forest, soil: G.dirt, track: 'hollow', wide: 7, sight: { kind: 'tree_pine', size: 0.6, scale: 1.7 },
  via: { 'S-A': [[32, 80]], 'B-C': [[102, 92]], 'C-E': [[114, 52]], 'E-D': [[80, 30]] },
  land(c) { band(c, SOLID.cliff, [[54, 66], [72, 67], [88, 68]], 7, 2.4); patch(c, SOLID.cliff, 26, 22, 17, 4); patch(c, SOLID.cliff, 132, 26, 13, 3); far(c, [['tree_pine', 70, 84, 0, 1.7], ['tree_pine', 78, 82, 1, 1.5], ['tree_pine', 134, 90, 0, 1.6]]); },
  strew: { kinds: ['stump', 'stump', 'log', 'rock', 'fern'], gap: 4.2, chance: 0.36, scale: [0.7, 1] }, mottle: [[G.moss, 9, 0.52], [G.grass, 6, 0.7]],
  forms: { A: { k: 'oval', w: 1.12, d: 0.96, rot: 0.5 }, B: { k: 'oval', w: 1.1, d: 0.9 }, C: { k: 'blobs', of: [[-0.2, 0.1, 0.86], [0.3, -0.3, 0.72]] }, D: { k: 'oval', w: 1.12, d: 0.96, rot: -0.3 } },
  rooms: {
    S: room('Der Holzweg', lay(1.8, [scene([G.dirt, 2.6], [['cart', -0.6, -1, 0.5, 0.9], ['log', 1.8, -0.4, 0.2, 0.8, 1], ['lantern', -2.4, 0.4]])], [8, 1, ['stump', 'tree_pine']])),
    A: room('Unter dem Steinhang', lay(2.6, [K.rockfall, felled], [10, 1.2, ['rock', 'stump', 'rock_large'], 0.9])),
    B: room('Die umgeworfenen Kiefern', lay(2.6, [K.stormFall, felled], [10, 1.2, ['stump', 'tree_pine', 'roots']])),
    G: room('Das Harzlager', lay(2.4, [scene([G.wood, 2.6], [['barrel', -1.2, -1], ['barrel', 0, -1.3], ['barrel', 1.2, -1], ['sacks', 2.4, 0], ['lantern', -2.4, 0]])], [7, 1.1, ['barrel', 'stump']])),
    C: room('Hütte der Harzsieder', lay(3, [K.boilery, tapped, felled], [11, 1.2, ['barrel', 'tree_pine', 'stump']]), floor(G.dirt, 6)),
    E: room('Die angezapften Bäume', lay(2.4, [tapped, K.brokenHaul], [9, 1.2, ['tree_pine', 'urn', 'stump']])),
    D: room('Die große Harzwurzel', lay(3, [K.resinTree, boulder, felled], [12, 1.2, ['rock_large', 'tree_pine', 'stump', 'roots'], 0.9])),
  },
  rim: { kinds: ['tree_pine', 'stump', 'tree_pine', 'fern'], chance: 0.45 }, litter: { kinds: ['fern', 'fern', 'rock'], chance: 0.14 },
  side(s, _l, i, side, half) { if (i % 3 === 0) s.put('stump', side * (half + 0.2), 0); else if (i % 3 === 1) s.put('tree_pine', side * (half + 1), 0, i, { scale: 1.2 }); else s.put('log', side * (half + 0.6), 0, 1.57, { scale: 0.8, variant: 1 }); },
};
