/** Wälder, Rückweg aus der Wüste: Am Hang des Drechslers. Ein sonniger Südhang mit Bienenkörben, Sägegrube und Werkstatt, wo das Holz ganz trocken wird. */
import { GROUND as G, SOLID } from '../../canvas';
import * as S from '../../scenes';
import * as W from '../woods_scenes';
import { band, far, floor, lay, patch, room, scene, type Place } from './kit';
import * as K from './sets';

const stack = scene([G.dirt, 3.2], [['woodpile', -1.4, -2, 0.05], ['woodpile', 1.8, -2.2, -0.05], ['firewood', 3.8, -0.8, 0.4], ['stump', -3.6, -0.4]]);
const drying = scene([G.dirt, 3], [['log', -1.8, -1.8, 0.05, 0.9, 1], ['log', -1.7, -0.9, 0.1, 0.9, 1], ['fence', 1.6, -2.2, 0.1], ['fence', 3.6, -1.6, 0.6], ['firewood', 2, -0.6, -0.3]]);
const hives = scene([G.grass, 3], [['beehive', -1.6, -2], ['beehive', 0.2, -2.3], ['flower_bed', 2.4, -1.4, 0.2], ['flower_bed', -3.4, -0.8, 0.6], ['garden_bench', 1, 0, 0.2]]);
const pit = scene([G.dirt, 3.2], [['!crane', 0, -1.4, 0, 0.9], ['log', 3, -1, 1.2, 0.8, 1], ['barrel', -3, -0.8], ['crate', -3.4, 0.4, 0.4, 0.8]]);
const loading = scene([G.dirt, 4], [['!crane', 0, -1.4, 0.2, 1.3, 0], ['cart', -2.8, 0.4, 0.4, 1.1, 0], ['woodpile', 3, -0.6, -0.1, 1.1, 1], ['crate', 1.4, 1, 0.2], ['lantern', -1, 1.4], ['fence', 4.4, 1, 1, 1, 0]]);
const lathe = scene([G.wood, 3.2], [['gearwork', -1.8, -1.8, 0.2, 0.8], ['table', 0.6, -2, 0], ['long_table', 3, -1.4, -0.5, 0.8], ['barrel', -3.6, -0.6], ['firewood', 1.6, -0.2, 0.4]]);
export const drechsler: Place = {
  soil: G.dirt, track: 'cart', wide: 6.6, sight: { kind: 'tree_pine', size: 0.45, scale: 1.7 },
  land(c) { patch(c, SOLID.cliff, 100, 76, 17, 3); band(c, SOLID.cliff, [[8, 110], [34, 126], [62, 138]], 8, 3); far(c, [['tree_giant', 98, 74, 0, 1.1], ['tower_ruin', 14, 118, 0.4, 0.9], ['haystack', 60, 62, 0, 1.2], ['haystack', 54, 58, 1, 1]]); },
  forms: { A: { k: 'oval', w: 1.08, d: 0.94, rough: 1.4 }, B: { k: 'oval', w: 1.2, d: 0.85 }, C: { k: 'blobs', of: [[0, 0, 0.95], [0.5, -0.35, 0.6], [-0.4, 0.45, 0.6]] }, E: { k: 'box', w: 1, d: 0.94, cut: 4, rough: 1.2 }, X: { k: 'box', w: 1.02, d: 0.92, cut: 4, rough: 1 } },
  strew: { kinds: ['stump', 'stump', 'rock', 'fern'], gap: 4.4, chance: 0.26 },
  rooms: {
    S: room('Der Holzweg zum Südhang', lay(2, [K.brokenHaul], [7, 1.1, ['fence', 'stump', null]])),
    A: room('Die Bienenwiese', lay(3, [K.beeGarden, drying, hives], [9, 1.2, ['fence', 'bush', null, 'flower_bed']]), floor(G.grass, 6)),
    B: room('Kahlschlag im Morgenlicht', lay(2.8, [K.giantStump, W.stumps, S.deadfall], [8, 1.2, ['stump', 'log', null]])),
    C: room('Die Sägegrube', lay(3, [K.logCrane, stack, pit], [9, 1.2, ['stump', 'firewood', null, 'rock']]), floor(G.dirt, 6)),
    E: room('Vor der Drechslerhütte', lay(3, [K.sawmill, lathe, stack], [10, 1.2, ['fence', 'barrel', null, 'firewood']]), floor(G.dirt, 6)),
    X: room('Der Ladeplatz am Hang', lay(3, [loading, stack, hives], [9, 1.1, ['fence', 'stump', null, 'lantern']]), floor(G.dirt, 7)),
  },
  rim: { kinds: ['tree_pine', 'bush', 'fern', 'tree_pine'], chance: 0.5 }, litter: { kinds: ['fern', 'bush'], chance: 0.18 },
  side(s, _l, i, side, half) { if (i % 3 === 0) s.put('stump', side * (half + 0.4), 0); else if (i % 6 === 1 && side > 0) s.put('lantern', half, 0); else if (i % 3 === 2) s.put('fence', side * (half + 0.3), 0, 1.57); },
};
