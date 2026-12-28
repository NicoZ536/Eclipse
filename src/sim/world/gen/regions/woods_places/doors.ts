/** Orte des Türen-Kapitels in den Wäldern: Mühlbach, Jagdrevier der Zeugin, Vorratskeller, Holzlager. Im letzten Raum vor einer Tür steht nichts Hohes hinten an der Wand: Dort sitzt sie. */
import { GROUND as G, SOLID, THAWED } from '../../canvas';
import * as S from '../../scenes';
import * as W from '../woods_scenes';
import { band, compose, far, floor, lay, patch, room, frosty, type Place } from './kit';
import * as K from './sets';

const WARM = THAWED;
// ------------------------------------------------------------ Am gefrorenen Mühlbach: ein vereister Bach, darüber drei Stege, dahinter die Mühle
const sacks = frosty([G.dirt, 3], [['flour_sacks', -1.6, -1.8, 0.2], ['flour_sacks', 0.6, -2.2, -0.2], ['cart', 3.2, -1.4, -0.4], ['crate', -3.4, -0.6, 0.4]]);
/** Gunnars Pfandlager: Alles, was die Leute hergeben mussten */
const pawned = frosty([G.dirt, 3.4], [['long_table', 0, -2, 0], ['loom', -3.2, -1.6, 0.4], ['urn', -1, -0.4], ['urn', -0.2, -0.6], ['crate', 2.8, -1.8, 0.2], ['crate', 3.6, -0.6, 0.7, 0.8], ['lantern', 1.4, -0.4]]);
const stones = frosty([G.stone, 3], [['millstone', -1.8, -1.6, 0.2], ['millstone', 1.6, -2, 0.9, 0.85], ['gearwork', 3.6, -1, -0.3, 0.8, WARM], ['log', -3.8, 0, 1.2, 0.8, 1]]);
const flourCart = frosty([G.dirt, 3.6], [['!cart', 0, -1.2, 0.5, 1.3, 1], ['flour_sacks', -2.4, -0.4, 0.2], ['flour_sacks', 2.4, -0.2, -0.3], ['lantern', 1.4, 1], ['crate', -1.4, 1, 0.4], ['snow_drift', 3.6, 0.8]]);
/** Zahnräder und zersprungene Mühlsteine aus einem ganzen Jahrhundert */
const scrap = frosty([G.stone, 4], [['!gearwork', 0, -1.4, 0.1, 1.5, 0], ['millstone', -3.4, -0.4, 0.3, 1.1, 1], ['millstone', 3.2, 0, 0.9, 1, 1], ['chain_link', -1.6, 1.2, 0.4, 0.7], ['log', 2.2, 1.6, 1.2, 0.8, 1], ['snow_drift', -4.2, 1]]);
const pawnTent = frosty([G.dirt, 4], [['!tent', 0, -1.6, 0, 1.3, 1], ['long_table', -3, 0.6, 0.3], ['loom', 3.4, -0.4, -0.5], ['urn', 1.4, 0.8], ['urn', 1.9, 1.3], ['crate', 0.4, 1.4, 0.3], ['bookshelf', -3.8, -1.4, 0.5], ['lantern', -1.2, 1]]);
const winterHay = frosty([G.dirt, 3.4], [['!haystack', 0, -1, 0, 1.6, 0], ['haystack', -2.4, 0.2, 1, 1, 1], ['fence', 2.8, 0, -0.4, 1, 2], ['weapon_rack', 1.4, 1, 0, 0.9, 2], ['snow_drift', -1, 1.4]]);
const threshing = frosty([G.wood, 4], [['!farmhouse', 0, -2, 0, 0.95, 0], ['haystack', -4, 0, 0, 1.1, 2], ['haystack', 3.8, 0.2, 0.8, 1, 0], ['weapon_rack', -1.6, 1.2, 0.3, 1, 2], ['flour_sacks', 1.8, 1.2]]);
const wheel = frosty([G.ice, 3.4], [['!gearwork', 0, -1.6, 0, 1.7], ['ice_spire', -3, -1, 0.2, 0.9], ['ice_spire', 2.8, -1.4, 1, 1.1], ['fence', -4.4, 0.6, 1.4], ['reeds', 3.6, 0.6]]);
export const mill: Place = {
  soil: G.dirt, track: 'cart', wide: 6.6, sight: { kind: 'tree_pine', size: 0.45, scale: 1.6 },
  land(c) { patch(c, SOLID.water, 94, 106, 13, 2); band(c, SOLID.cliff, [[6, 90], [10, 40], [30, 8]], 8, 3); far(c, [['farmhouse', 14, 92, 0.4, 1], ['haystack', 80, 50, 0, 1.2], ['haystack', 86, 46, 1, 1], ['ice_spire', 92, 104, 0, 1.6], ['ice_spire', 99, 109, 1, 1.2]]); },
  courses: [{ fill: SOLID.water, pts: [[156, 60], [116, 88], [94, 106], [78, 104], [44, 100], [0, 112]], half: 4, span: 'plank' }],
  forms: { C: { k: 'oval', w: 1.05, d: 0.95, rough: 1.2 }, E: { k: 'oval', w: 1, d: 1, rough: 0.6 }, X: { k: 'box', w: 1, d: 0.95, cut: 5, rough: 1 }, B: { k: 'oval', w: 1.2, d: 0.85 } },
  strew: { kinds: ['stump', 'rock', 'fern', 'stump'], gap: 4.2, chance: 0.28 },
  rooms: {
    S: room('Der Mühlenweg', lay(2, [flourCart], [7, 1.1, ['fence', 'bush', null]])),
    A: room('Der Schrottplatz', lay(3, [scrap, stones, sacks], [10, 1.2, ['fence', 'rock', null]]), floor(G.stone, 4)),
    B: room('Gunnars Pfandlager', lay(3, [pawnTent, pawned, S.garrison], [8, 1.2, ['fence', 'barrel', null]])),
    K: room('Das vergessene Feld', lay(2.4, [winterHay], [6, 1.1, ['wheat', 'fence', null]])),
    C: room('Am Mühlteich', lay(3, [wheel, sacks], [9, 1.2, ['reeds', 'rock', 'fern']]), floor(G.stone, 4)),
    D: room('Der Hohlweg', lay(2.8, [W.fallenGiant, stones], [8, 1.2, ['roots', 'fern', 'tree_pine']])),
    E: room('Der Dreschplatz', lay(3.2, [threshing, pawned], [11, 1.1, ['fence', null, 'wheat']]), (x) => { const m = x.mid(); m.paint(10, G.dirt, 0.6); m.paint(8.4, G.wood, 0.2); }),
    X: room('Vor der Mühle', compose([[sacks, 0.74, 0.1], [flourCart, -0.76, 0]], [7, 1.1, ['fence', 'barrel', null, 'lantern']]), floor(G.stone, 5)),
  },
  rim: { kinds: ['tree_pine', 'bush', 'fern', 'reeds'], chance: 0.5 }, litter: { kinds: ['fern', 'bush'], chance: 0.2 },
  side(s, _l, i, side, half) { if (i % 3 === 0) s.put('fence', side * (half + 0.3), 0, 1.57); else if (i % 6 === 1 && side > 0) s.put('lantern', half, 0); else if (i % 4 === 2) s.put('bush', side * (half + 0.8), 0.4); },
};

// ------------------------------------------------------------ Jorids Revier: enge Wildwechsel im Dickicht, überall Fallen, Felle und Ansitze
const blind = frosty([G.moss, 2.8], [['!tree_giant', 0, -1.4, 0, 0.9], ['pelt_rack', -2.6, 0, 0.4], ['stump', 2.4, 0.2], ['bones', 1, 1]]);
const snares = frosty([G.dirt, 3], [['cage', -1.8, -1.6, 0.3], ['cage', 1.4, -2, -0.3], ['chain_link', 3.4, -0.8, 0.4, 0.7, WARM], ['skull_pile', -3.4, -0.4]]);
const trapStore = frosty([G.dirt, 4], [['!pelt_rack', -1.8, -1.6, 0.1, 1.3, 0], ['!pelt_rack', 2, -1.8, -0.1, 1.3, 1], ['cage', -3.8, 0.4, 0.4, 1.2], ['cage', 3.8, 0.4, -0.4, 1.2], ['chain_link', 0, 0.6, 0.4, 0.8, WARM], ['stump', 1.6, 1.2, 0, 1, 0], ['skull_pile', -1.4, 1.2]]);
const foxden = frosty([G.dirt, 4], [['!tree_twisted', 0, -1.4, 0.2, 1.8, 0], ['roots', -2.4, 0.2, 0.5, 2], ['roots', 2.4, 0.4, 2, 1.8], ['dug_earth', 0.2, 1, 0, 1.1, 1], ['bones', -1.4, 1.6], ['snow_drift', 3.8, -0.4]]);
const hide = frosty([G.dirt, 3], [['pelt_rack', -1.4, -1.8, 0.1], ['pelt_rack', 1.4, -2, -0.1], ['log', 0, 0, 1.5, 0.8, 0], ['firewood', 3.2, -0.8, 0.4]]);
export const lodge: Place = {
  fill: SOLID.forest, soil: G.moss, track: 'earth', wide: 5, mottle: [[G.grass, 8, 0.55], [G.dirt, 6, 0.68]], sight: { kind: 'tree_twisted', size: 0.5, scale: 1.7 },
  land(c) { patch(c, SOLID.cliff, 80, 118, 15, 3); patch(c, SOLID.cliff, 14, 60, 13, 2); patch(c, SOLID.cliff, 140, 126, 15, 2); far(c, [['tower_ruin', 80, 116, 0.6, 0.9], ['tree_giant', 60, 44, 0, 1.2], ['tree_giant', 120, 24, 1, 1.1], ['tree_dead', 18, 62, 0, 1.6]]); },
  forms: { A: { k: 'blobs', of: [[0, 0, 0.95], [0.5, 0.4, 0.6], [-0.5, -0.3, 0.6]] }, B: { k: 'oval', w: 0.85, d: 1.2 }, C: { k: 'blobs', of: [[0, 0, 0.95], [-0.45, 0.5, 0.6], [0.5, 0.35, 0.65]] }, D: { k: 'oval', w: 1.2, d: 0.85, rot: 0.4 }, E: { k: 'oval', w: 1, d: 1.05, rough: 1.2 }, X: { k: 'box', w: 1.05, d: 0.9, cut: 4, rough: 1.2 } },
  strew: { kinds: ['tree_twisted', 'roots', 'rock', 'bush'], gap: 4.4, chance: 0.3 },
  rooms: {
    S: room('Der letzte Wegweiser', lay(2, [K.milestone, S.deadCamp], [7, 1.1, ['fern', 'bush', 'tree_pine']])),
    A: room('Der Eulenbaum', lay(3, [blind, snares, hide], [9, 1.2, ['tree_twisted', 'fern', 'roots']]), floor(G.dirt, 4)),
    B: room('Der Wildwechsel', lay(2.8, [K.hangingCages, S.hunterBlind, S.deadfall], [8, 1.2, ['fern', 'bush', 'tree_pine']])),
    C: room('Lager der Bestien', lay(3, [K.den, snares, S.deadfall], [9, 1.2, ['roots', 'bones', 'tree_dead']]), floor(G.dirt, 6)),
    D: room('Ulfs Fallenlager', lay(3, [trapStore, snares, S.garrison], [8, 1.2, ['fence', 'stump', null]])),
    E: room('Am Fuchsbau', lay(3.2, [foxden, hide, S.rocks], [10, 1.2, ['tree_twisted', 'rock', 'roots']]), floor(G.dirt, 5)),
    X: room('Vor dem Jägerhaus', compose([[hide, 0.74, 0.1], [trapStore, -0.76, 0]], [8, 1.1, ['woodpile', 'fence', null, 'pelt_rack']]), floor(G.dirt, 6)),
  },
  rim: { kinds: ['tree_pine', 'tree_twisted', 'bush', 'fern'], chance: 0.6 }, litter: { kinds: ['fern', 'mushroom_glow', 'bush'], chance: 0.24 },
  side(s, _l, i, side, half) { if (i % 2 === 0) s.put(i % 4 ? 'bush' : 'tree_pine', side * (half + 1), 0); else if (i % 5 === 1 && side > 0) s.put('stump', half + 0.4, 0); },
};

// ------------------------------------------------------------ Vorratskeller: Hügel mit Kellertüren, Zäune, ein Imkergarten
const cellar = frosty([G.dirt, 3], [['!roof_buried', 0, -1.6, 0, 0.9], ['barrel', -2.6, 0], ['flour_sacks', 2.4, -0.2, 0.3], ['lantern', 1.2, 0.8]]);
const shrooms = frosty([G.moss, 3], [['mushroom_glow', -1.4, -1.4, 0, 1.4], ['mushroom_glow', 0.8, -2, 1, 1.8], ['mushroom_glow', 2.4, -0.8, 2, 1.2], ['stump', -3, -0.4]]);
const oldGarden = frosty([G.dirt, 3.6], [['!apple_tree', 0, -1.4, 0, 1.6, 0], ['swing', 2.6, -0.2, -0.3], ['flower_bed', -2.2, 0], ['flower_bed', -1, 1.2, 0.4], ['garden_bench', 1, 1.4, 3], ['snow_drift', -3.6, 1]]);
const hives = frosty([G.grass, 3], [['beehive', -1.8, -1.8], ['beehive', 0, -2.2], ['beehive', 1.8, -1.8], ['flower_bed', 3.6, -0.6, 0.3], ['fence', -4, -0.4, 1.4]]);
export const dough: Place = {
  soil: G.grass, track: 'cart', wide: 6, sight: { kind: 'apple_tree', size: 0.5, scale: 1.2 },
  land(c) { patch(c, SOLID.cliff, 80, 66, 16, 3); far(c, [['roof_buried', 78, 62, 0.4, 1.2], ['tree_giant', 86, 72, 0, 1], ['farmhouse', 20, 84, 0.6, 1], ['haystack', 30, 92, 0, 1.1]]); },
  forms: { A: { k: 'oval', w: 1.1, d: 0.9 }, C: { k: 'box', w: 0.95, d: 1, cut: 5, rough: 0.8 }, E: { k: 'blobs', of: [[0, 0, 1], [0.5, 0.4, 0.55]] }, X: { k: 'oval', w: 1.15, d: 0.9 } },
  strew: { kinds: ['bush', 'stump', 'fern'], gap: 4.6, chance: 0.25 },
  rooms: {
    S: room('Bertils alter Garten', lay(2, [oldGarden], [7, 1.1, ['fence', 'bush', null]])),
    A: room('Der Pilzkeller', lay(3, [cellar, shrooms, shrooms], [9, 1.2, ['mushroom_glow', 'fern', 'roots']]), floor(G.moss, 5)),
    B: room('Der Hohlweg', lay(2.6, [S.deadfall], [7, 1.1, ['roots', 'fern', 'rock']])),
    C: room('Der Mehlkeller', lay(3, [cellar, sacks, flourCart], [9, 1.2, ['barrel', 'crate', null]]), floor(G.wood, 6, 0.4)),
    E: room('Der Imkergarten', lay(3, [K.beeGarden, cellar, hives], [10, 1.2, ['fence', 'flower_bed', null]])),
    X: room('Der volle Schuppen', compose([[frosty([G.wood, 3.4], [['!farmhouse', 0, -2.4, 0, 0.85], ['flour_sacks', -3.6, 0.4], ['flour_sacks', 3.4, 0.6, 1]]), 0.74, 0.1], [flourCart, -0.76, 0]], [8, 1.1, ['fence', 'barrel', null]])),
  },
  rim: { kinds: ['bush', 'fern', 'tree_pine', 'bush'], chance: 0.45 }, litter: { kinds: ['fern', 'bush'], chance: 0.2 },
  side(s, _l, i, side, half) { if (i % 2 === 0) s.put('fence', side * (half + 0.3), 0, 1.57); else if (i % 5 === 1 && side > 0) s.put('flower_bed', half + 1, 0, 1.57, { scale: 0.8 }); },
};

// ------------------------------------------------------------ Holzlager: Stapel wie Häuserwände, dazwischen alles, was aus Holz war
const pile = frosty([G.dirt, 3.2], [['woodpile', -2, -1.8, 0.1, 1.2], ['woodpile', 0.4, -2.2, -0.05, 1.3], ['log', 2.8, -1.8, 0.1, 1, 1], ['log', 2.9, -0.8, 0.05, 0.9, 1]]);
/** Türme aus Möbeln: Alles, was einmal ein Zuhause war, liegt hier auf einem Haufen */
const junkHill = frosty([G.dirt, 4.2], [['!woodpile', 0, -1.8, 0, 1.9, 0], ['bookshelf', -3, -1.2, 0.4], ['loom', 3, -1, -0.5], ['table', -1.4, 0.6, 0.6, 1, 2], ['garden_bench', 1.2, 0.8, 2.8], ['child_bed', 3.2, 1, 0.8, 0.9], ['cart', -4, 1, 0.9, 1, 1]]);
const tallasDen = frosty([G.dirt, 3], [['!tent', 0, -1, 0.2, 1, 2], ['firewood', 2.2, 0, 0.3, 1, 1], ['lantern', -1.6, 0.8], ['crate', 1.2, 1, 0.4], ['banner', -2.4, -0.8]]);
const loot = frosty([G.dirt, 3.2], [['table', -2, -1.8, 0.7], ['garden_bench', 0.2, -2, 2.6], ['loom', 2.4, -1.8, -0.6], ['bookshelf', -3.6, -0.6, 0.9, 0.9], ['cart', 4, -0.2, 1.2, 0.9]]);
export const collector: Place = {
  soil: G.dirt, track: 'cart', wide: 7, sight: { kind: 'woodpile', size: 1, scale: 1.6 },
  land(c) { patch(c, SOLID.cliff, 70, 86, 14, 3); patch(c, SOLID.water, 140, 26, 14, 2); far(c, [['tree_dead', 64, 82, 0, 1.4], ['tree_dead', 76, 92, 1, 1.2], ['boat_wreck', 138, 24, 0.7, 1.1]]); },
  forms: { A: { k: 'blobs', of: [[0, 0, 0.95], [0.45, 0.5, 0.6], [-0.45, 0.4, 0.55]] }, B: { k: 'box', w: 1.2, d: 0.8, cut: 4, rough: 1 }, C: { k: 'oval', w: 0.95, d: 1.1 }, E: { k: 'oval', w: 1.05, d: 1, rough: 1 } },
  strew: { kinds: ['stump', 'stump', 'log'], gap: 3.8, chance: 0.4 },
  rooms: {
    S: room('Der Schleifweg', lay(2, [K.brokenHaul], [7, 1.1, ['stump', 'stump', null]])),
    A: room('Wo die Bänke stehen', lay(3, [junkHill, loot, pile], [10, 1.2, ['stump', 'garden_bench', null]])),
    K: room('Tallas Versteck', lay(2.2, [tallasDen], [6, 1, ['bush', 'stump', null]])),
    B: room('Die Zaungasse', lay(2.8, [K.breach, pile, W.stumps], [9, 1.2, ['fence', 'fence', 'stump']])),
    C: room('Der Türenstapel', lay(3, [junkHill, pile, W.timberYard], [9, 1.2, ['log', 'stump', null]])),
    D: room('Der schmale Durchgang', lay(2.4, [K.timberGate, pile], [7, 1.1, ['log', 'stump', null]])),
    E: room('Der große Haufen', lay(3.4, [frosty([G.dirt, 4.4], [['!woodpile', 0, -1.8, 0, 2.2], ['woodpile', -4, -0.6, 0.3, 1.4], ['woodpile', 4, -0.8, -0.3, 1.5], ['long_table', 0, 0.8, 0.2]]), loot, pile], [11, 1.2, ['stump', 'crate', null]])),
  },
  rim: { kinds: ['stump', 'stump', 'log', 'tree_pine'], chance: 0.4 }, litter: { kinds: ['fern'], chance: 0.12 },
  side(s, _l, i, side, half) { if (i % 3 === 0) s.put('woodpile', side * (half + 1.2), 0, 1.57); else if (i % 3 === 1) s.put('stump', side * (half + 0.4), 0); },
};
