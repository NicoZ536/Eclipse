/** Wälder, Rückweg aus dem Land im Morgen: Bei den wilden Rosen. Eine Kette von Lichtungen, auf denen die Sonne seit einem Jahr wieder den Boden erreicht. */
import { GROUND as G, SOLID } from '../../canvas';
import * as S from '../../scenes';
import * as W from '../woods_scenes';
import { band, far, floor, lay, patch, room, scene, type Place } from './kit';

const bramble = scene([G.moss, 3.2], [['thorns', -1.6, -2.1], ['thorns', 1.4, -2.3], ['flower_bed', 0, -1.4, 0, 0.8], ['fern', 3, -1.2], ['rock', -3.2, -1]]);
const planted = scene([G.dirt, 3], [['flower_bed', -1.6, -1.9, 0.1, 0.9], ['flower_bed', 1.6, -1.9, -0.1, 0.9], ['sacks', 3, -1, 0.4, 0.8], ['stump', -3, -0.8]]);
const gardener = scene([G.dirt, 3], [['cart', -1.4, -1.9, 0.5, 0.9], ['urn', 1.2, -2.1], ['urn', 2, -1.6, 0, 0.8], ['weapon_rack', 3.2, -1, -0.5, 0.8], ['lantern', -3.4, -0.8]]);
const lair = scene([G.moss, 3.4], [['roots', 0, -2.4], ['bones', 1.8, -1.6, 0.5], ['thorns', -2.6, -1.8], ['fern', 3.2, -2]]);
export const rosen: Place = {
  soil: G.moss, track: 'moss', wide: 6.4, sight: { kind: 'tree_giant', size: 0.8, scale: 1.1 },
  land(c) { patch(c, SOLID.cliff, 58, 54, 12, 2); patch(c, SOLID.water, 84, 124, 13, 2); band(c, SOLID.water, [[108, 78], [100, 104], [84, 124]], 5, 2); far(c, [['tree_giant', 58, 54, 0, 0.9], ['arch_broken', 84, 126, 0.3, 1]]); },
  forms: { A: { k: 'oval', w: 1.06, d: 0.96, rough: 1.4 }, C: { k: 'blobs', of: [[0, 0, 0.95], [0.45, -0.35, 0.58], [-0.4, 0.4, 0.55]] }, E: { k: 'oval', w: 1.04, d: 1, rough: 1.6 } },
  strew: { kinds: ['fern', 'rock', 'bush'], gap: 4.4, chance: 0.26 },
  rooms: {
    S: room('Tallas Abkürzung', lay(2, [gardener], [7, 1.1, ['fern', 'stump', null]])),
    A: room('Die Lichtung der Schlafpilze', lay(3, [bramble, S.deadfall], [9, 1.2, ['fern', 'mushroom_glow', null, 'thorns']]), floor(G.moss, 7)),
    B: room('Der Wildwechsel der Bestien', lay(2.8, [lair, W.stumps], [8, 1.2, ['fern', 'rock', null]])),
    C: room('Die Hecke mit den drei Nestern', lay(3, [bramble, planted], [10, 1.2, ['thorns', 'bush', null, 'fern']]), floor(G.moss, 6)),
    D: room('Der umgegrabene Waldboden', lay(2.8, [gardener, planted], [8, 1.2, ['stump', 'rock', null]])),
    E: room('Die Mauer voller Rosen', lay(3, [planted, bramble, lair], [11, 1.2, ['flower_bed', 'thorns', null, 'bush']]), floor(G.moss, 7)),
  },
  rim: { kinds: ['bush', 'thorns', 'fern', 'tree_twisted'], chance: 0.46 }, litter: { kinds: ['fern', 'flower_bed'], chance: 0.12 },
  side(s, _l, i, side, half) { if (i % 3 === 0) s.put('thorns', side * (half + 0.4), 0); else if (i % 3 === 1) s.put('fern', side * (half + 0.2), 0); else if (i % 6 === 2 && side > 0) s.put('lantern', half, 0); },
};
