/** Wälder, Rückweg aus der Unterstadt: Im Froschmoos. Eine nasse Senke voller Polster, in der man seine eigenen Schritte nicht hört, dafür umso mehr Frösche. */
import { GROUND as G, SOLID } from '../../canvas';
import * as S from '../../scenes';
import * as W from '../woods_scenes';
import { band, far, floor, lay, patch, room, scene, type Place } from './kit';
import * as K from './sets';

const cushion = scene([G.moss, 3.2], [['fern', -1.6, -2], ['fern', 1.4, -2.3], ['mushroom_glow', 0, -1.6], ['rock', 3, -1.2, 0.4], ['reeds', -3.2, -1]]);
const berryCart = scene([G.moss, 3.6], [['!cart', 0, -1.2, 0.5, 1.2, 0], ['sacks', -2, 0, 0.3], ['sacks', -1, 0.9, 0.8, 0.9], ['lantern', 1.8, 0.8], ['reeds', 3, -0.4], ['fern', -3, 0.8]]);
const pond = scene([G.shallow, 2.6], [['reeds', -2, -1.8], ['reeds', 1.8, -2], ['log', 0, -2.6, 0.1, 0.9, 1], ['rock', 3, -0.8]]);
const pickers = scene([G.moss, 3], [['sacks', -1.6, -2, 0.3], ['sacks', -0.6, -2.3, 0.8, 0.9], ['cart', 1.8, -1.8, 0.6, 0.9], ['lantern', 3.4, -0.8]]);
const bed = scene([G.moss, 3.4], [['roots', 0, -2.4], ['bones', 1.8, -1.6, 0.5], ['fern', -2.2, -1.4], ['fern', 3.2, -2]]);
export const froschmoos: Place = {
  soil: G.moss, track: 'earth', wide: 6.6, mottle: [[G.shallow, 5, 0.68], [G.grass, 7, 0.55]], sight: { kind: 'tree_twisted', size: 0.6, scale: 1.5 },
  land(c) { patch(c, SOLID.water, 66, 68, 13, 2); patch(c, SOLID.water, 110, 72, 9, 2); band(c, SOLID.water, [[10, 18], [32, 24], [40, 12]], 6, 2); far(c, [['tree_giant', 78, 72, 0, 1], ['boat_wreck', 112, 74, 0.4, 0.8]]); },
  forms: { A: { k: 'blobs', of: [[0, 0, 0.9], [0.5, 0.35, 0.55], [-0.5, -0.3, 0.55]] }, B: { k: 'oval', w: 1.15, d: 0.88 }, C: { k: 'oval', w: 1.06, d: 0.96, rough: 1.6 }, E: { k: 'blobs', of: [[0, 0, 0.95], [-0.45, 0.4, 0.6]] }, X: { k: 'oval', w: 1.08, d: 0.98, rough: 1.4 } },
  strew: { kinds: ['fern', 'rock', 'reeds'], gap: 4.4, chance: 0.28 },
  rooms: {
    S: room('Der Rand der Froschwiese', lay(2, [berryCart], [7, 1.1, ['fern', 'stump', null]])),
    A: room('Das weiche Bett der Bestien', lay(3, [K.den, cushion, bed], [9, 1.2, ['fern', 'bush', null, 'roots']])),
    B: room('Die Trittsteine', lay(2.8, [K.wreckedBoat, W.stumps, pond], [8, 1.2, ['reeds', 'rock', null]])),
    C: room('Der Ring der Schlafpilze', lay(3, [K.mushroomThrone, S.deadfall, cushion], [9, 1.2, ['fern', 'mushroom_glow', null, 'rock']])),
    E: room('Der Tümpel mit dem Dach aus Moos', lay(3, [K.deadWillows, cushion, pond], [10, 1.2, ['reeds', 'fern', null, 'bush']]), floor(G.moss, 5)),
    X: room('Das große Quaken', lay(3, [K.mushroomLog, pickers, pond], [9, 1.1, ['reeds', 'fern', null, 'stump']]), floor(G.shallow, 3.4)),
  },
  rim: { kinds: ['bush', 'fern', 'reeds', 'tree_twisted'], chance: 0.46 }, litter: { kinds: ['fern', 'mushroom_glow'], chance: 0.16 },
  side(s, _l, i, side, half) { if (i % 3 === 0) s.put('reeds', side * (half + 0.4), 0); else if (i % 3 === 1) s.put('fern', side * (half + 0.2), 0); else if (i % 6 === 2 && side > 0) s.put('lantern', half, 0); },
};
