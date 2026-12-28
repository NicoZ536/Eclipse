/** Orte der Geschichte in Kapitel 1: vom Waldrand bis zur Geweihlichtung */
import { BACK, GROUND as G, SOLID } from '../../canvas';
import * as S from '../../scenes';
import { lining } from '../shared';
import * as T from '../woods_scenes2';
import * as W from '../woods_scenes';
import { band, compose, far, floor, lay, patch, room, scene, type Place } from './kit';
import * as K from './sets';

// ------------------------------------------------------------ Am Nebelgraben
/** Wer sich hier verläuft, geht im Kreis: ausgetretener Ring, in der Mitte die, die zu lange gingen */
const circles = scene([G.moss, 3], [['lantern', -2.4, 0.6], ['bones', -0.6, 0.4], ['bones', 1.3, 1], ['log', 2.8, -0.6, 1.2], ['banner_torn', -1.6, -1.6, 0.2]]);
const brink = scene([G.dirt, 3.2], [['!tree_giant', 0, -1.2, 0, 1.1], ['roots', -2.8, 0.6, 0.5, 1.5], ['roots', 2.7, 0.4, 2, 1.5], ['rock', -3.8, -0.6], ['mushroom_glow', 1.6, 1.8]]);
export const fog: Place = {
  wild: true, track: 'procession', tracks: { 'B-D': 'moss', 'D-C': 'moss' }, glades: true,
  land(c) { band(c, SOLID.cliff, [[76, 2], [98, 48], [118, 88], [119, 122], [128, 156]], 11, 3); patch(c, SOLID.water, 64, 84, 10); patch(c, SOLID.ruin, 112, 12, 15); },
  courses: [{ fill: SOLID.void, pts: [[76, 0], [98, 48], [118, 88], [119, 122], [128, 158]], half: 6, span: 'trunk' }],
  strew: { kinds: ['rock', 'tree_twisted', 'gravestone', 'roots'], gap: 4.4, chance: 0.3 },
  rooms: {
    A: room('Der Irrkreis', lay(2.8, [K.lanternTree, circles, S.graves], [9, 1.3, ['tree_twisted', 'rock', 'roots']]), (x) => { const m = x.mid(); m.paint(7, G.dirt, 0.4); m.paint(5, G.moss, 0.4); }),
    F: room('Die Nebelmulde', lay(2.8, [K.robberCamp, S.rocks], [8, 1.2, ['fern', 'tree_dead', 'roots']]), (x) => { if (x.spots[1] !== undefined) W.pool(x, x.spots[1], 3.2); }),
    B: room('Der Rand des Grabens', lay(3, [brink, T.sidePortal, K.milestone], [8, 1.3, ['tree_twisted', 'rock']]), floor(G.stone, 5)),
    D: room('Unter dem Wurzelteller', lay(2.8, [W.fallenGiant, S.deadfall, K.mushroomLog], [8, 1.3, ['roots', 'tree_pine', 'fern']])),
    H: room('Die stillen Steine', lay(2.4, [K.stoneRing, S.deadfall, T.colonnade], [8, 1.3, ['pillar_broken', 'fern', 'tree_pine']]), floor(G.stone, 4)),
    E: room('Der letzte Wegstein', (x) => { compose([[K.sunkenTemple, 0.1, 0.66], [T.colonnade, 0.74, 0.12], [T.sidePortal, -0.76, 0.05]])(x); lining(x, 10, 1.4, (s, i) => s.put(i % 3 ? 'obelisk' : 'rune_stone', 0, 0, 0, { scale: 0.8 })); }, (x) => { T.precinct(x, BACK, 1.1); x.mid().paint(7, G.moss, 1.4); x.mid().paint(3.4, G.stone, 0.8); }),
  },
};

// ------------------------------------------------------------ Im großen Kahlschlag
const stack = scene([G.dirt, 4], [['log', -1.4, -2.6, 0, 1.1, 1], ['log', -1.2, -1.5, 0.04, 1.1, 1], ['log', -1.5, -0.4, -0.05, 1.1, 1], ['log', 2.6, -2.2, 0.1, 1, 1], ['log', 2.7, -1.1, 0, 1, 1], ['fence', -4, 0.6, 1.57], ['fence', 4.7, 0.2, 1.57]]);
/** Holzkran: Galgen, Seil, Gegengewicht */
const crane = scene([G.dirt, 4.4], [['!drop_hammer', 0, -1, 0, 1.35], ['chain_pillar', -3.4, -0.8, 0.3, 0.8], ['log', 3.4, -1.4, 1.2, 1.1, 1], ['log', 4.2, 0.4, 1.1, 0.9, 1], ['barrel', -3.8, 1], ['torch', 2, 1.4]]);
const tents = scene([G.dirt, 4], [['!tent', -2.2, -1.4, 0.4], ['!tent', 2.2, -1.6, -0.3], ['weapon_rack', 0, -2.2], ['barrel', 4.2, -0.4], ['crate', -4.3, 0, 0.4], ['log', 0.4, 1, 1.4, 0.8]]);
const sawpit = scene([G.wood, 3.4], [['!farmhouse', 0, -2.6, 0, 0.8], ['log', -3.6, 1.6, 1.4, 1, 1], ['long_table', 3.8, 1.2, 0.3], ['lantern', -2, 2.6], ['woodpile', 2, 2.6, 0.2]]);
export const cutters: Place = {
  soil: G.dirt, track: 'cart', wide: 8, sight: { kind: 'tree_pine', size: 0.45, scale: 1.7 },
  land(c) { patch(c, SOLID.cliff, 78, 72, 11); patch(c, SOLID.cliff, 18, 62, 11); },
  forms: { A: { k: 'blobs', of: [[0, 0, 0.95], [-0.5, 0.5, 0.6], [0.6, -0.3, 0.6]] }, B: { k: 'oval', w: 1.25, d: 0.85 }, C: { k: 'blobs', of: [[0, 0, 1], [0.35, -0.55, 0.6], [-0.5, -0.4, 0.6]] }, E: { k: 'oval', w: 1.2, d: 0.95, rot: 0.3 }, F: { k: 'box', w: 1.1, d: 0.85, cut: 4, rough: 1.2 } },
  strew: { kinds: ['stump', 'stump', 'stump', 'log'], gap: 3.2, chance: 0.66 }, mottle: [[G.grass, 7, 0.5], [G.moss, 5, 0.68], [G.path, 6, 0.74]],
  rooms: {
    S: room('Der Holzfällerweg', lay(2, [K.timberGate, W.stumps], [7, 1.1, ['stump', 'tree_pine']])),
    A: room('Der erste Schlag', lay(3.2, [K.giantStump, S.hunterBlind, W.stumps], [10, 1.2, ['stump', 'stump', 'log'], 0.95])),
    B: room('Das Lager der Wächter', lay(3.2, [K.lumberCamp, S.garrison, W.stumps], [9, 1.2, ['stump', 'fence', null]])),
    C: room('Der Stapelplatz', lay(3.6, [stack, W.timberYard, K.brokenHaul], [9, 1.2, ['stump', null, 'log']])),
    E: room('Am Holzkran', lay(3.4, [K.logCrane, stack, S.wreck], [9, 1.2, ['stump', 'woodpile', null]])),
    H: room('Die Schleifspur', lay(3, [K.brokenHaul, W.stumps, stack], [9, 1.2, ['stump', 'log', null]])),
    F: room('Der Sägeplatz', lay(3.4, [K.sawmill, stack, W.stumps], [8, 1.2, ['stump', 'lantern', 'fence']]), floor(G.wood, 4.6, 1)),
    G: room('Unter der letzten Kiefer', lay(2.6, [K.lonePine], [8, 1.1, ['tree_pine', 'fern']])),
  },
  rim: { kinds: ['stump', 'stump', 'tree_pine', 'log', 'stump'], chance: 0.42 }, litter: { kinds: ['fern', 'bush'], chance: 0.16 },
  side(s, _l, i, side, half) { if (i % 3 === 0) s.put('stump', side * (half + 0.4), 0); else if (i % 3 === 1 && side > 0) s.put('log', half + 1, 0, 1.4, { variant: 1, scale: 0.9 }); else if (i % 6 === 2) s.put('lantern', side * half, 0); },
};

// ------------------------------------------------------------ Im Rabenhorst
const traps = scene([G.dirt, 3.4], [['cage', -2.3, -1.4, 0.3], ['cage', 2.2, -1.6, -0.4], ['pelt_rack', 0, -2, 0], ['bones', -0.6, 0.6], ['bones', 1.4, 0.9], ['skull_pile', -3.4, 0.4]]);
/** Ansitz auf dem Grabenrand: Von hier schießt er */
const perch = scene([G.stone, 2.6], [['!tower_ruin', 0, -1.4, 0, 0.8], ['banner_torn', -2.6, 0.6, 0.2], ['banner_torn', 2.6, 0.5, -0.2], ['skull_pile', 1.4, 1.8], ['torch', -1.6, 2]]);
export const hunter: Place = {
  fill: SOLID.forest, soil: G.dirt, track: 'hollow', sight: { kind: 'tree_dead', size: 0.4, scale: 1.8 },
  land(c, p) { for (const l of p.links) band(c, SOLID.cliff, l.pts.filter((_, i) => i % 4 === 0 || i === l.pts.length - 1).map((q) => [q.x, q.z]), 9, 3); patch(c, SOLID.cliff, 128, 126, 22, 3); far(c, [['tree_dead', 84, 48, 0, 1.5], ['tree_dead', 24, 92, 0, 1.5], ['giant_ribs', 88, 100, 1, 1.4], ['tree_twisted', 130, 88, 0, 1.8]]); },
  forms: { B: { k: 'oval', w: 1.2, d: 0.8, rot: -0.7 }, C: { k: 'oval', w: 1.15, d: 0.8, rot: 0.6 }, D: { k: 'oval', w: 1.25, d: 0.8, rot: -0.5 }, E: { k: 'oval', w: 1.05, d: 1, rough: 1 } },
  strew: { kinds: ['bones', 'rock', 'tree_dead', 'stump'], gap: 4.2, chance: 0.4 },
  rooms: {
    S: room('Die letzte Warnung', lay(1.8, [scene([G.dirt, 3], [['!banner_torn', 0, -1, 0, 1.3], ['cage', -1.8, -0.4, 0.3], ['cage', 1.9, -0.6, -0.4], ['skull_pile', 0, 0.6], ['lantern', 2.6, 0.8], ['bones', -1.2, 1]])], [8, 1, ['tree_dead', 'skull_pile']])),
    A: room('Der erste Köder', lay(2.6, [K.hangingCages, traps, S.deadfall], [8, 1.2, ['tree_dead', 'bones', 'tree_twisted']])),
    B: room('Fallenplatz im Graben', lay(2.6, [K.trapYard, S.cages, S.deadCamp], [8, 1.2, ['tree_dead', 'skull_pile']])),
    C: room('Unter dem Ansitz', lay(2.6, [K.lookout, S.rocks, traps], [8, 1.2, ['rock', 'tree_dead', 'bones']])),
    D: room('Die Schießgasse', lay(2.6, [K.breach, W.palisade, perch], [8, 1.2, ['rock', 'fence', 'tree_dead']])),
    F: room('Die Gasse der Käfige', lay(2.4, [K.den, S.cages, S.rocks], [8, 1.2, ['rock', 'tree_dead', 'skull_pile']])),
    E: room('Der Rabenturm im Graben', lay(3, [K.ravenTower, T.hangTree, W.palisade], [12, 1.2, ['fence', 'fence', 'tree_dead', 'torch']]), floor(G.stone, 6, 2.4)),
  },
  rim: { kinds: ['tree_dead', 'tree_dead', 'tree_twisted', 'roots'], chance: 0.5 }, litter: { kinds: ['bones', 'fern'], chance: 0.1, step: 4 },
};

// ------------------------------------------------------------ In der Dornenhecke
const briar = scene([G.corrupted, 3], [['thorns', -2.4, -0.6, 0, 1.6], ['thorns', -1.1, -1.6, 1, 1.7], ['thorns', 0.6, -1.7, 2, 1.6], ['thorns', 2.2, -0.8, 3, 1.5], ['roots', 0, 0.2, 0, 1.6], ['bones', 1, 1.4], ['mushroom_glow', -1.6, 1]]);
const eaten = scene([G.corrupted, 3.4], [['!statue_broken', 0, -1, 0, 1.4], ['thorns', -1.9, -0.6, 0, 1.5], ['thorns', 1.8, -0.8, 2, 1.5], ['banner_torn', -3, 0, 0.2], ['bones', -0.6, 1.4], ['weapon_rack', 3.2, 0.2, -0.4]]);
export const thorns: Place = {
  track: 'moss', soil: G.moss, tracks: { 'D-E': 'earth' }, sight: { kind: 'tree_twisted', size: 0.55, scale: 2 },
  land(c) { patch(c, SOLID.cliff, 26, 24, 14); patch(c, SOLID.cliff, 146, 142, 14); },
  via: { 'S-A': [[34, 122]], 'A-B': [[80, 140]], 'B-C': [[126, 112]], 'C-F': [[128, 58]], 'F-D': [[90, 62]] },
  forms: { A: { k: 'oval', w: 1.05, d: 0.95 }, C: { k: 'oval', w: 0.95, d: 1.1 }, D: { k: 'oval', w: 1, d: 1, rough: 0.6 } },
  strew: { kinds: ['thorns', 'roots', 'thorns', 'rock'], gap: 4, chance: 0.4, scale: [1.1, 1.5] },
  mottle: [[G.corrupted, 6, 0.68], [G.grass, 7, 0.66]],
  rooms: {
    S: room('Die ersten Dornen', lay(1.8, [scene([G.moss, 2.4], [['!statue_broken', 0, -0.6, 0, 1.2], ['thorns', -1.7, 0, 0, 1.3], ['thorns', 1.8, -0.2, 1, 1.4], ['lantern', 1.2, 1.2]])], [8, 1, ['thorns', 'tree_pine'], 1.2])),
    A: room('Das Nest in der Hecke', lay(2.6, [K.eatenKnight, briar, S.deadfall], [14, 1, ['thorns', 'thorns', 'roots'], 1.5])),
    B: room('Der Dornengang', lay(2.6, [K.eatenStatue, briar, eaten], [14, 1, ['thorns', 'roots', 'thorns'], 1.5])),
    C: room('Drei verwachsene Steine', lay(2.6, [T.colonnade, briar, K.stoneRing], [14, 1, ['thorns', 'thorns', 'pillar_broken'], 1.3]), floor(G.stone, 4.4)),
    F: room('Die verschluckte Mauer', lay(2.6, [K.eatenWall, briar, T.colonnade], [13, 1, ['thorns', 'roots'], 1.5])),
    D: room('Das Herz der Hecke', lay(2.6, [K.thornHeart, briar, briar], [18, 1, ['thorns'], 1.6]), floor(G.corrupted, 7, 1.6)),
    E: room('Vor der Hecke', lay(2.8, [K.stoneGate, S.graves, K.lonePine], [8, 1.2, ['tree_pine', 'fern', 'rock']])),
    G: room('Rast unter Dornen', lay(2.4, [W.shelter], [9, 1.1, ['thorns', 'lantern'], 1.3])),
  },
  rim: { kinds: ['thorns', 'thorns', 'roots', 'thorns', 'tree_twisted'], chance: 0.62, step: 2.4, scale: [1.2, 1.7] }, litter: { kinds: ['roots', 'fern'], chance: 0.16 },
};

// ------------------------------------------------------------ Auf der Geweihlichtung
const kneeling = scene([G.moss, 3.6], [['~giant_ribs', 0, -2.4, 0, 1.4, 1], ['candles', -1.8, 1.2], ['candles', 1.8, 1.2], ['skull_pile', 0, 0.4], ['gravestone', -3, 0.2, 0.2], ['gravestone', 3, 0.2, -0.2]]);
export const stag: Place = {
  wild: true, track: 'procession', wide: 7,
  via: { 'A-L': [[84, 116]], 'A-R': [[116, 84]], 'M-X': [[32, 66]], 'N-X': [[66, 32]] },
  land(c) { patch(c, SOLID.ruin, 40, 40, 32, 4); patch(c, SOLID.water, 82, 82, 12); patch(c, SOLID.cliff, 14, 116, 11); patch(c, SOLID.cliff, 116, 14, 11); },
  strew: { kinds: ['gravestone', 'tree_dead', 'candles'], gap: 4.2, chance: 0.35 },
  rooms: {
    S: room('Das Hirschtor', lay(1.8, [scene([G.stone, 3], [['~giant_ribs', 0, -2, 0, 1.3, 1], ['candles', -1.6, 0.8], ['candles', 1.6, 0.8], ['rune_stone', -2.6, 0], ['rune_stone', 2.6, 0]])], [8, 1, ['tree_dead', 'lantern']])),
    A: room('Wo sich der Weg teilt', lay(2.8, [K.idol, W.antlerShrine, S.graves], [10, 1.3, ['gravestone', 'candles', 'tree_dead']]), floor(G.stone, 5)),
    L: room('Die linke Stange', lay(2.8, [K.deadBeast, S.graves], [9, 1.3, ['tree_dead', 'gravestone']])),
    R: room('Die rechte Stange', lay(2.8, [K.sunkenTemple, T.colonnade], [9, 1.3, ['tree_dead', 'pillar_broken']])),
    M: room('Die letzten Opfergaben', lay(2.4, [W.antlerShrine, K.graveRows], [8, 1.3, ['tree_dead', 'candles']])),
    N: room('Die umgestürzten Götter', lay(2.4, [T.mossIdol, K.lookoutWrecked], [8, 1.3, ['pillar_broken', 'tree_dead']])),
  },
  rim: { kinds: ['tree_dead', 'tree_dead', 'tree_pine', 'roots'], chance: 0.4 },
};
