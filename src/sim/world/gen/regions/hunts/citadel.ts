/** Jagden in der Zitadelle: Selmas Wachtürme über dem Abgrund und Hannos Spiegelflügel. */
import { G, SOLID, bowl, court, hero, lake, line, room, scenes, set, square, type HuntLook } from './kit';

const lookout = set([G.stone, 2.8], ['weapon_rack', 0, -1.8], ['crate', -2, -1.2, 0.3], ['brazier', 1.8, -1.2], ['barrel', 2.8, 0]);
const gabions = set([G.dirt, 3], ['urn', -2.4, -1.2, 0, 1.2], ['urn', -1.2, -1.6, 0, 1.2], ['rubble', 0.6, -1.6], ['urn', 2, -1.4, 0, 1.2], ['banner_torn', 0, -2.6]);
const quarters = set([G.wood, 3], ['bunk', -1.8, -1.8, 0.1], ['table', 1.2, -1.2, 0.2], ['candles', 2.4, -0.2], ['bookshelf', 0.4, -2.6]);
const mirrors = set([G.tile, 3], ['blind_mirror', -2, -1.6, 0.4], ['blind_mirror', 0, -2.2], ['blind_mirror', 2, -1.6, -0.4], ['candles', 0, 0]);
const wardrobe = set([G.wood, 3], ['bookshelf', -1.6, -2.2], ['easel', 1, -1.6, 0.2], ['cloth_line', 2.6, -2, -0.4], ['crate', -2.8, -0.2, 0.5], ['table', 0.6, 0, 0.1, 0.8]);
const glass = set([G.corrupted, 2.8], ['crystal_violet', -1.8, -1.4, 0, 0.9], ['crystal_violet', 1.4, -1.8, 1, 0.7], ['rubble', 0, -0.6, 0, 0.7]);
const dust: HuntLook['crumbs'] = [[['rubble', 'rubble', 'bones'], 0.24, [0.35, 0.7], [G.ash, G.stone]]];

export const CITADEL: Record<string, HuntLook> = {
  // ------------------------------------------------------------ Selma: runde Turmplatten, dazwischen Wehrgänge ohne Geländer, ringsum nichts als Leere
  watcher: {
    base: SOLID.void, floor: G.stone, way: { half: 3.2, ground: G.stone, rough: 0.1, trail: G.tile }, mottle: [[G.stone, G.ash, 6, 0.72]],
    land(c, p, at) { lake(c, at(106, 130), 14, SOLID.cliff, 3); lake(c, at(20, 66), 12, SOLID.cliff, 3); void p; },
    shape: { S: bowl(SOLID.wall, 2), A: court(1, 1, 0.35), B: bowl(SOLID.wall, 2), C: court(1, 1, 0.42), D: bowl(SOLID.wall, 2), E: bowl(SOLID.wall, 3) },
    rooms: {
      S: room('Der untere Turm', (x) => { hero(x, 'tower_ruin', 2.4, { scale: 0.75 }); scenes(x, 2.4, lookout); line(x, 8, 0.8, ['brazier', 'rubble', null]); }),
      A: room('Platz des Spähers', (x) => { hero(x, 'statue', 0.8, { scale: 1.7 }); scenes(x, 2.8, gabions); line(x, 9, 0.8, ['chain_pillar', 'urn', null]); }),
      B: room('Der Bolzenturm', (x) => { hero(x, 'obelisk', 0.7, { scale: 1.4 }); scenes(x, 2.6, lookout); line(x, 8, 0.8, ['weapon_rack', 'rubble', null]); }),
      C: room('Selmas Quartier', (x) => { hero(x, 'tower_ruin', 2.6, { scale: 0.9 }); scenes(x, 3.2, quarters, gabions, lookout); line(x, 12, 0.8, ['banner', 'brazier', null, 'crate']); }, { shape: (x) => { x.mid().paint(8, G.tile, 0.4); } }),
      D: room('Der Wehrgang im Wind', (x) => { hero(x, 'chain_pillar', 0.7, { scale: 1.6 }); scenes(x, 2.6, gabions); line(x, 8, 0.8, ['rubble', 'banner_torn', null]); }),
      E: room('Der letzte Turm', (x) => { hero(x, 'tower_ruin', 2.6, { scale: 1.1 }); scenes(x, 3.2, gabions, lookout); line(x, 16, 0.9, ['pillar_broken', 'brazier', 'rubble', null]); }, { shape: (x) => { x.mid().paint(11, G.tile, 0.3); x.mid().paint(5, G.stone, 0.3); } }),
    },
    wayside(s, _l, i, side, half) { if (i % 2 === 0) s.put('bridge_rail', side * (half + 0.2), 0, 1.57, { inSolid: true }); else if (side > 0) s.put('lantern', half - 0.2, 0, 0, { light: false }); },
    rims: [[SOLID.wall, ['banner_torn', 'rubble'], 0.12], [SOLID.cliff, ['rock'], 0.3]], crumbs: dust,
  },
  // ------------------------------------------------------------ Hanno: zwei gleiche Flügel; was links steht, steht auch rechts, nur nicht ganz so echt
  twins: {
    base: SOLID.wall, floor: G.tile, way: { half: 3.4, ground: G.tile, rough: 0, trail: G.stone }, mottle: [[G.tile, G.corrupted, 6, 0.8]],
    land(c, p, at) { lake(c, at(83, 92), 24, SOLID.void, 1); lake(c, at(10, 10), 10, SOLID.void, 1); lake(c, at(156, 10), 10, SOLID.void, 1); void p; },
    shape: { S: square(1, 0.95, 0.2), A: square(1, 1, 0.3), B: square(1, 0.95, 0.2), C: square(1.05, 1, 0.3), D: square(1, 0.95, 0.2), E: square(1, 1, 0.35) },
    rooms: {
      S: room('Hannos Kostümkammer', (x) => { hero(x, 'statue', 0.8, { scale: 1.5 }); scenes(x, 2.4, wardrobe); line(x, 8, 0.8, ['candles', 'banner', null]); }),
      A: room('Saal der Boten', (x) => { hero(x, 'statue_giant', 2, { scale: 0.7 }); scenes(x, 3, mirrors, wardrobe); line(x, 10, 0.8, ['pillar', 'banner', null]); }),
      B: room('Der linke Gang', (x) => { hero(x, 'blind_mirror', 0.8, { scale: 1.5 }); scenes(x, 2.6, glass); line(x, 8, 0.8, ['pillar', 'candles', null]); }),
      C: room('Hannos Ankleidezimmer', (x) => { hero(x, 'blind_mirror', 0.8, { scale: 1.9 }); scenes(x, 3.2, wardrobe, wardrobe, mirrors); line(x, 11, 0.8, ['candles', 'banner', null, 'urn']); }, { shape: (x) => { x.mid().paint(7, G.wood, 0.3); } }),
      D: room('Der rechte Gang', (x) => { hero(x, 'blind_mirror', 0.8, { scale: 1.5 }); scenes(x, 2.6, glass); line(x, 8, 0.8, ['pillar', 'candles', null]); }),
      E: room('Der Spiegelsaal', (x) => { hero(x, 'blind_mirror', 0.8, { scale: 2 }); scenes(x, 3.2, mirrors, mirrors, glass); line(x, 16, 0.8, ['blind_mirror', 'pillar', 'candles', null], 0.95); }, { shape: (x) => { x.mid().paint(11, G.stone, 0.2); x.mid().paint(8.5, G.tile, 0.2); x.mid().paint(3, G.corrupted, 0.4); } }),
    },
    wayside(s, _l, i, side, half) { s.put(i % 2 ? 'pillar' : 'candles', side * (half - 0.4), 0, 0, i % 2 ? { scale: 0.9 } : { light: false }); },
    rims: [[SOLID.wall, ['banner'], 0.08], [SOLID.void, ['rubble'], 0.12]], crumbs: dust,
  },
};
