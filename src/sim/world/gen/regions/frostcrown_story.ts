/** Abschnitte der Geschichte in der Frostkrone, Schritte 1 bis 4: `frost_flags`, `frost_pass`, `frost_gate`, `frost_things`. Muster: frostcrown_sled.ts. */
import type { FrostLook, RoomCtx } from './frostcrown_kit';
import { BACK, C, G, P, SOLID, band, blob, court, fwd, hero, lake, out, posts, rim, room, row, scenes, sdBox, set, square, type Scene } from './frostcrown_kit';

// Fahnengrat
/** Steinmännchen, wie man sie auf Bergwegen stapelt */
const cairn: Scene = (s) => { s.paint(2.6, G.stone, 1, 0, -1); s.put('rock_large', 0, -2, 0.2, { scale: 0.9 }); s.put('rock', -1.7, -1.4, 0.8); s.put('rock', 1.7, -1.5, 0.3, { scale: 0.9 }); s.put('lantern', 0.3, 0, 0, { light: false }); };
const torn = set(null, ['banner_torn', -1.6, -2, 0.2], ['snow_drift', 0.4, -2, 0.4, 1.3], ['log', 1.9, -0.6, 1.2, 0.8, 0], ['crate', -2.8, -0.6, 0.4, 0.8]);
const den: Scene = (s) => { s.paint(2.8, G.dirt, 1, 0, -1); s.put('tent', 0, -2, 0.1, { scale: 0.85 }); s.put('bones', -1.9, -0.6, 0.4); s.put('bones', 1.8, -0.4, 1.4); s.put('fence', -3.2, -1.6, 1.2, { scale: 0.8 }); };
/** Was der Wärmedieb schon alles heimgetragen hat */
const hoard = set([G.wood, 3], ['tent', -1.6, -2, 0.2, 0.9], ['sacks', 1, -2], ['firewood', 2.7, -1.6, 0.3], ['crate', 2.6, 0, 0.5, 0.8], ['urn', -3.2, -0.6, 0, 0.9], ['brazier', 0.4, 0, 0, 0.8]);
// Halvars Pass
/** Geräumter Schnee, ordentlich zur Seite geschoben */
const shoved: Scene = (s) => { for (const [x, z, k] of [[-2.8, -1.6, 1.5], [0, -2.2, 2], [2.9, -1.6, 1.6]] as const) s.put('snow_drift', x, z, x * 0.2, { scale: k }); s.put('fence', -1.2, 0, 0.1, { scale: 0.8 }); };
const powder = set([G.dirt, 3], ['barrel', -1, -2], ['barrel', 0.2, -2.1], ['barrel', -0.4, -1], ['cart', 2.7, -1.6, 0.5, 0.9], ['crate', -2.8, -1.2, 0.3], ['fence', -2.6, 0.4, 0.4, 0.8]);
const stable = set([G.dirt, 3.2], ['house_ruin', 0, -2.4, 0, 0.8], ['sledge', 3.2, -0.6, 1.2, 0.7], ['firewood', -3.2, -0.4, 0.3, 0.9], ['barrel', -1.6, 0.4]);
// Torzwinger
const guards = set([G.stone, 3], ['weapon_rack', -1.6, -2.2], ['weapon_rack', 0.8, -2.2], ['table', 2.9, -1.2, 0.4, 0.8], ['barrel', -3.2, -1.2], ['candles', 1.6, -0.4]);
/** Eiswand: Was sich darin spiegelt, sieht aus wie ein zweiter Wächter */
const mirrorIce: Scene = (s) => { s.paint(3, G.ice, 0.6, 0, -1); for (const [x, k] of [[-2.2, 1.6], [0, 2.1], [2.2, 1.7]] as const) s.put('ice_spire', x, -2, 0.1 * x, { scale: k, light: false }); s.put('banner_torn', -3.6, -0.6, 0.3); };
const chainWork = set([G.stone, 3], ['chain_pillar', -2, -1.8, 0.2, 0.9], ['chain_pillar', 2, -1.8, -0.2, 0.9], ['crate', 0, -2.2, 0.1], ['barrel', 3.2, -0.2], ['snow_drift', -3.2, -0.2, 0.4]);
const lane = (x: RoomCtx, kind: 'banner' | 'statue' | 'pillar', off: number, n: number, scale = 1) => { const s = x.mid(fwd(x)), l = x.room.r * 0.62; for (const k of [-1, 1]) row(s, kind, n, k * off, -l, k * off, l, -k * 1.57, { scale, tall: true }); };
// Kinderflügel
const washroom = set([G.tile, 3], ['well', -1.8, -1.8, 0, 0.8], ['table', 1.2, -2, 0, 0.9], ['sacks', 3, -1.4], ['barrel', -3.4, -0.4], ['fence', 0.6, 0.2, 0, 0.7]);
const schoolroom = set([G.wood, 3.2], ['bookshelf', -1.6, -2.6], ['bookshelf', 0.9, -2.6], ['table', -1.2, -0.6, 0.1, 0.75], ['table', 1.2, -0.6, -0.1, 0.75], ['candles', 3.1, -1.6]);
const toys = set([G.tile, 2.8], ['sled', -1.8, -1.6, 0.5, 0.7], ['crate', 0.2, -2.2, 0.1, 0.7], ['crate', 1.3, -2, 0.4, 0.55], ['urn', 2.4, -1.4, 0, 0.7], ['log', -0.2, -0.3, 1.5, 0.5, 0]);
const cradle: Scene = (s) => { s.paint(2.8, G.tile, 0.4, 0, -1); s.put('child_bed', -0.6, -1.8, 0, { tall: true }); s.put('bookshelf', 1.9, -2.3, 0, { scale: 0.8 }); s.put('candles', -2.4, -1.4); s.put('urn', 2.8, -0.6, 0, { scale: 0.7 }); };
const playYard = set([G.snow, 3], ['snow_drift', -1.8, -2, 0.2, 1.7], ['sled', 0.6, -1.6, 0.8, 0.8], ['fence', 2.8, -1.8, -0.2, 0.9], ['lantern', -0.2, 0, 0, 1]);

export const STORY: Record<string, FrostLook> = {
  // ------------------------------------------------------------ Fahnen im Schnee: ein schmaler Grat, beiderseits geht es hinunter, unten steht noch Wald
  frost_flags: {
    base: SOLID.cliff,
    land(c, _p, at) { lake(c, at(76, 74), 20, SOLID.void, 3); lake(c, at(128, 84), 20, SOLID.void, 4); lake(c, at(24, 92), 9, SOLID.void, 2); lake(c, at(136, 142), 24, SOLID.forest, 4); lake(c, at(66, 138), 20, SOLID.forest, 4); },
    shape: { _: blob(1.7), E: blob(1.2, 1.04, 1) },
    rooms: {
      S: room('Die letzte Hütte vor dem Pass', (x) => { hero(x, 'house_ruin', 2.8, { scale: 0.8 }); scenes(x, 2.8, P.woodpile); rim(x, 10, ['tree_pine', 'snow_drift', null, 'fence'], 1.1); }),
      A: room('Wo das Rudel schläft', (x) => { hero(x, 'tree_dead', 0.8, { scale: 1.6 }); scenes(x, 3, den, P.pines); rim(x, 13, ['tree_pine', 'snow_drift', null, 'rock'], 1.1); }, { shape: (x) => { x.mid().paint(5, G.dirt, 2.2); } }),
      B: room('Die eingeschneiten Steinmännchen', (x) => { scenes(x, 2.8, cairn, torn); rim(x, 11, ['snow_drift', 'rock', null, 'rock_large']); }),
      K: room('Schutzhöhle der Boten', (x) => { hero(x, 'rock_large', 1.2, { scale: 1.5 }); scenes(x, 2.4, set([G.dirt, 2.4], ['log', -1.4, -0.8, 0.4, 0.8, 0], ['sacks', 1, -1.4], ['crate', 2.2, -0.6, 0.3, 0.8])); rim(x, 7, ['snow_drift', 'rock', null]); }),
      C: room('Nest des Wärmediebs', (x) => { hero(x, 'tower_ruin', 2.6, { scale: 0.9 }); scenes(x, 3, hoard, torn); rim(x, 12, ['rock', 'snow_drift', null, 'ice_spire']); }),
      D: room('Der Windkamm', (x) => { hero(x, 'statue_broken', 0.9, { scale: 1.6 }); scenes(x, 2.8, cairn, P.lastCamp); rim(x, 10, ['ice_spire', 'rock', null, 'snow_drift']); }),
      E: room('Der große Fahnenmast am Joch', (x) => { hero(x, 'crane', 1.6, { scale: 1 }); scenes(x, 3, torn, cairn, torn); rim(x, 14, ['rock_large', 'snow_drift', null, 'ice_spire']); }, { shape: (x) => { x.mid().paint(7, G.stone, 2); } }),
    },
    wayside(s, _l, i, side, half) { if (i % 3 === 0 && side > 0) s.put('banner_torn', half + 0.2, 0, -0.3, { inSolid: true, scale: 0.9 }); else s.put(i % 2 ? 'rock' : 'snow_drift', side * (half + 0.6), 0, i, { scale: 1.1, inSolid: true }); },
  },

  // ------------------------------------------------------------ Der Mann mit der Schaufel: sauber geräumte Straße zwischen Bergen von Schnee
  frost_pass: {
    base: SOLID.cliff,
    land(c, p, at) { band(c, p, SOLID.cliff, 6); lake(c, at(20, 112), 17, SOLID.void, 3); lake(c, at(94, 78), 14, SOLID.void, 3); lake(c, at(100, 164), 18, SOLID.forest, 4); const w = at(104, 12); c.tint(sdBox(w.x, w.z, 20, 7, 0, 2), w, 28, SOLID.wall, 0.4); },
    shape: { _: court(1, 0.96, 0.4, 0.8), S: blob(1.2), X: court(0.96, 0.96, 0.3) },
    rooms: {
      S: room('Halvars alter Stall', (x) => { scenes(x, 2.8, stable, P.pines); rim(x, 9, ['tree_pine', 'snow_drift', null, 'fence'], 1.1); }),
      A: room('Der vereiste Wall', (x) => { hero(x, 'ice_spire', 0.7, { scale: 2.6 }); scenes(x, 3, shoved, P.iceBlocks); rim(x, 13, ['snow_drift', 'snow_drift', null, 'ice_spire'], 1.4); }, { fires: 0, shape: (x) => { x.mid(fwd(x)).paint(6.4, G.stone, 1.2); } }),
      B: room('Der zur Seite geschobene Karren', (x) => { scenes(x, 2.8, P.stuckCart, shoved); rim(x, 11, ['snow_drift', 'rock', null, 'snow_drift'], 1.3); }),
      C: room('Lager der Straßenräumer', (x) => { hero(x, 'house_ruin', 2.8, { scale: 0.9 }); scenes(x, 3, powder, shoved); rim(x, 13, ['snow_drift', 'barrel', null, 'snow_drift'], 1.2); }, { shape: (x) => { x.mid().paint(6.4, G.dirt, 1.6); } }),
      D: room('Die weggeschobenen Reisenden', (x) => { scenes(x, 2.8, P.spared, P.buriedSledge); rim(x, 11, ['snow_drift', 'frozen_traveler', null, 'snow_drift'], 1.2); }),
      // E ist der Kampfplatz von Halvar, dem Zwischenboss: Raum und Einrichtung kommen aus `mini` in frostcrown.ts
      X: room('Vor der Winterburg', (x) => { posts(x, 5.5, 4.2, (s) => s.put('statue', 0, 0, 0, { scale: 1.3, tall: true })); hero(x, 'tower_ruin', 2.6, { scale: 1 }); scenes(x, 2.8, C.parapet); rim(x, 10, ['snow_drift', 'banner', null, 'torch']); }, { shape: (x) => { x.mid().paint(7, G.stone, 1); } }),
    },
    wayside(s, _l, i, side, half) { s.put('snow_drift', side * (half + 0.8), 0, i, { scale: 1.6 + (i % 2) * 0.3, inSolid: true }); if (i % 4 === 2 && side < 0) s.put('lantern', -(half - 0.3), 1.8, 0, { light: false }); },
  },

  // ------------------------------------------------------------ Der Torwächter: Mauern, Türme und Torhöfe, hinten das verschlossene Burgtor
  frost_gate: {
    base: SOLID.cliff, floor: G.stone, route: 'ortho',
    land(c, p, at) { band(c, p, SOLID.wall, 4.4); lake(c, at(28, 134), 24, SOLID.void, 4); lake(c, at(132, 134), 12, SOLID.forest, 3); lake(c, at(72, 74), 9, SOLID.void, 1.6); lake(c, at(22, 20), 16, SOLID.void, 3); },
    shape: { _: square(0.96, 0.96, 0.2), S: blob(1.2), C: square(1, 0.96, 0.36), E: square(1, 0.98, 0.16) },
    rooms: {
      S: room('Am Ende der Passstraße', (x) => { torchPair(x); hero(x, 'statue', 0.8, { scale: 1.7 }); scenes(x, 2.8, P.pines, P.buriedSledge); rim(x, 9, ['tree_pine', 'snow_drift', null, 'rock']); }),
      A: room('Der Spiegelhof', (x) => { hero(x, 'tower_ruin', 2.6, { scale: 1 }); scenes(x, 3, mirrorIce, mirrorIce); rim(x, 11, ['ice_spire', 'snow_drift', null, 'banner']); }, { shape: (x) => { x.mid().paint(7, G.ice, 1); } }),
      K: room('Kammer der alten Schlüssel', (x) => { scenes(x, 2.4, guards); rim(x, 7, ['crate', null, 'barrel']); }),
      B: room('Gang der Schildwachen', (x) => { lane(x, 'statue', 7, 3, 1.1); scenes(x, 2.8, guards); rim(x, 8, ['banner', null, 'snow_drift']); }),
      C: room('Der zugefrorene Zwinger', (x) => { hero(x, 'tower_ruin', 2.6, { scale: 0.95 }); scenes(x, 3, chainWork, P.spires); rim(x, 12, ['snow_drift', 'pillar_broken', null, 'ice_spire']); }, { shape: (x) => { x.mid().paint(9, G.ice, 1.4); } }),
      D: room('Unter dem Wehrgang', (x) => { lane(x, 'pillar', 7, 3, 1.1); scenes(x, 2.8, C.armoury); rim(x, 9, ['snow_drift', 'banner_torn', null]); }),
      E: room('Vor dem Burgtor', (x) => { const s = x.at(BACK, x.room.r * 0.95); s.put('arch', 0, 0, 0, { scale: 1.8, inSolid: true, onLane: true, tall: true }); for (const k of [-1, 1]) { s.put('statue', k * 4.4, 1.4, 0, { scale: 1.4, tall: true }); s.put('torch', k * 2.6, 2.4, 0, { tall: true }); } scenes(x, 3, C.parapet, guards); rim(x, 14, ['banner', 'snow_drift', null, 'pillar']); }, { fires: 2, shape: (x) => { x.mid().paint(9, G.tile, 0.8); } }),
    },
    wayside(s, _l, i, side, half) { if (i % 2) s.put('banner', side * (half + 0.1), 0, -side * 1.57, { inSolid: true }); else s.put(i % 4 ? 'torch' : 'snow_drift', side * (half + 0.3), 0, 0, { inSolid: true }); },
    crumbs: ['rubble', 'snow_drift', 'rock'],
  },

  // ------------------------------------------------------------ Linns Sachen: warme Holzböden, kleine Möbel, hereingewehter Schnee
  frost_things: {
    base: SOLID.cliff, floor: G.wood, route: 'ortho', swept: true,
    land(c, p, at) { band(c, p, SOLID.wall, 4); lake(c, at(116, 34), 22, SOLID.void, 4); lake(c, at(52, 72), 6, SOLID.cliff, 1); lake(c, at(132, 128), 9, SOLID.forest, 2); },
    shape: { _: square(0.98, 0.96, 0.1), S: square(1, 1, 0.42), X: square(1, 0.96, 0.4) },
    rooms: {
      S: room('Das große Treppenhaus', (x) => { hero(x, 'statue', 0.8, { scale: 1.6 }); scenes(x, 2.8, C.headTable); rim(x, 9, ['banner', 'pillar', null]); }, { shape: (x) => { x.mid().paint(6, G.tile, 0.4); } }),
      A: room('Die Wäschekammer', (x) => { scenes(x, 3, washroom, C.hearth, washroom); rim(x, 12, ['crate', 'banner', null, 'barrel']); }, { shape: (x) => { x.mid().paint(5.4, G.tile, 0.4); } }),
      B: room('Der Flur der Ammen', (x) => { scenes(x, 2.6, cradle); rim(x, 9, ['banner', 'candles', null, 'pillar']); }),
      C: room('Linns Lernzimmer', (x) => { hero(x, 'bookshelf', 1, { scale: 1.2 }); scenes(x, 3, schoolroom, P.spires); rim(x, 12, ['bookshelf', 'snow_drift', null, 'ice_spire']); }, { fires: 0, shape: (x) => { x.mid().paint(6.6, G.snow, 2.6); } }),
      D: room('Der Spielzeugflur', (x) => { scenes(x, 2.6, toys); rim(x, 9, ['crate', null, 'banner', 'urn'], 0.8); }),
      E: room('Linns Kinderzimmer', (x) => { hero(x, 'bookshelf', 1, { scale: 1.1 }); scenes(x, 3, cradle, toys, P.gifts); rim(x, 12, ['banner', 'candles', null, 'pillar']); }, { shape: (x) => { x.mid().paint(5.4, G.tile, 0.5); } }),
      X: room('Der Spielhof unter Eddas Turm', (x) => { hero(x, 'tower_ruin', 2.6, { scale: 1.25 }); scenes(x, 3, playYard, playYard); rim(x, 13, ['fence', 'snow_drift', null, 'lantern']); }, { fires: 3, shape: (x) => { x.mid().paint(x.room.r, G.snow, 1); x.mid().paint(6, G.stone, 1.4); } }),
    },
    wayside(s, _l, i, side, half) { if (i % 3 === 0) s.put('candles', side * (half - 0.1), 0, 0, { inSolid: true }); else s.put(i % 3 === 1 ? 'banner' : 'snow_drift', side * (half + 0.2), 0, -side * 1.57, { inSolid: true, scale: 0.9 }); },
    crumbs: ['rubble'],
  },
};
/** Zwei Fackeln am Weg nach vorn */
function torchPair(x: RoomCtx) { const s = x.at(out(x), 7); for (const k of [-1, 1]) s.put('torch', k * 3.6, 0, 0, { tall: true }); }
