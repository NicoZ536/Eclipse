/** Jagden in Valtheris: Baldurs Torwache und das Theater, in dem Tjark den Takt übt. */
import { G, SOLID, band, bowl, court, fwd, hero, lake, line, room, row, scenes, set, square, type HuntLook } from './kit';

const post = set([G.stone, 2.8], ['weapon_rack', 0, -1.8], ['barrel', -1.8, -1.4], ['crate', 1.9, -1.4, 0.3], ['brazier', 2.6, 0]);
const splinters = set([G.dirt, 2.8], ['rubble', -1.4, -1.2], ['log', 1, -1.6, 0.4, 0.9, 1], ['rubble', 2.4, -0.2, 1, 0.8], ['crate', -2.6, 0, 0.8, 0.8]);
const wheels = set([G.wood, 3], ['gearwork', -1.6, -1.8, 0.2, 1.1], ['chain_pillar', 1, -2], ['chain_link', 2.6, -0.8, 0.8, 0.8], ['barrel', -3, 0]);
const barracks = set([G.wood, 3], ['bunk', -2, -1.8, 0.1], ['bunk', 1.2, -2, 0], ['table', 3, -0.4, 0.4, 0.8], ['candles', 0, 0.2]);
const drapes = set([G.wood, 3], ['easel', -2, -1.2, 0.3], ['cloth_line', 0.8, -2, 0], ['crate', 2.8, -0.8, 0.4], ['banner', -0.6, -2.4]);
const props = set([G.wood, 2.8], ['statue_broken', -2, -1.4, 0.4], ['cart', 1.4, -1.6, 0.8, 0.8], ['urn', 0, -0.4], ['urn', 0.8, 0.2, 0, 0.8], ['crate', 3, -0.2, 0.3]);
const seats = set([G.stone, 3.2], ['garden_bench', -2, -1.8], ['garden_bench', 0.6, -2], ['garden_bench', -2, -0.2], ['garden_bench', 0.6, -0.4], ['candles', 2.6, -1]);
const coffins = set([G.dirt, 2.8], ['coffin', -1.8, -1.2, 0.2], ['coffin', 1.4, -1.6, -0.3], ['candles', 0, 0]);

export const VALTHERIS: Record<string, HuntLook> = {
  // ------------------------------------------------------------ Baldur: Fallgitter, Wachstuben, Mauerstraße und der Torbogen, dem der Flügel fehlt
  shield: {
    base: SOLID.wall, floor: G.stone, way: { half: 3.8, ground: G.stone, rough: 0, trail: G.path }, mottle: [[G.stone, G.moss, 6, 0.76], [G.stone, G.dirt, 9, 0.8]],
    land(c, p, at) { band(c, p, SOLID.wall, 7, 0.2); lake(c, at(20, 100), 22, SOLID.ruin, 2); lake(c, at(148, 104), 18, SOLID.void, 2); lake(c, at(78, 8), 10, SOLID.ruin, 1); },
    shape: { S: square(1, 0.9), A: square(1, 0.9, 0.2), B: square(0.95, 1), C: square(1.05, 0.95, 0.15), D: square(0.9, 1), K: square(1, 0.9), E: square(1, 1, 0.12) },
    rooms: {
      S: room('Vor dem Vorwerk', (x) => { hero(x, 'statue', 0.8, { scale: 1.6 }); scenes(x, 2.4, post); line(x, 8, 0.8, ['rubble', 'brazier', null]); }),
      A: room('Das Fallgitter', (x) => { hero(x, 'tower_ruin', 2.6, { scale: 0.9 }); scenes(x, 3, wheels, post); line(x, 10, 0.8, ['banner', 'pillar', null]); }),
      B: room('Die zerkratzte Straße', (x) => { x.mid(fwd(x)).paint(3, G.dirt, 0.8); hero(x, 'house_ruin', 2.6, { scale: 0.9 }); scenes(x, 3, splinters); line(x, 9, 0.8, ['rubble', 'pillar_broken', null, 'barrel']); }),
      C: room('Baldurs Wachstube', (x) => { hero(x, 'gatehouse', 2.8, { scale: 0.8 }); scenes(x, 3.2, barracks, post); line(x, 11, 0.8, ['weapon_rack', 'torch', null, 'crate']); }, { shape: (x) => { x.mid().paint(8, G.wood, 0.4); } }),
      K: room('Die Kammer des Torwarts', (x) => { hero(x, 'hearth', 1.2, { scale: 1 }); scenes(x, 2.2, barracks); line(x, 7, 0.7, ['crate', 'barrel', null]); }),
      D: room('Säulengang der Wache', (x) => { const s = x.mid(fwd(x)); for (const k of [-1, 1]) row(s, 'pillar', 4, k * 6, -6, k * 6, 6, 0, { tall: true }); scenes(x, 2.6, splinters); line(x, 8, 0.7, ['rubble', null]); }),
      E: room('Der leere Torbogen', (x) => { hero(x, 'arch', 1.8, { scale: 2 }); scenes(x, 3.2, wheels, splinters); line(x, 14, 0.8, ['chain_pillar', 'banner_torn', 'statue', null]); }, { shape: (x) => { x.mid().paint(9, G.tile, 0.3); } }),
    },
    wayside(s, _l, i, side, half) { s.put(i % 3 === 0 ? 'brazier' : i % 3 === 1 ? 'pillar_broken' : 'rubble', side * (half - 0.4), 0, 0, i % 3 ? { scale: 0.8 } : {}); },
    rims: [[SOLID.ruin, ['rubble', 'pillar_broken', 'bush'], 0.3], [SOLID.wall, ['banner_torn', 'rubble'], 0.08]], crumbs: [[['fern', 'bush'], 0.4, [0.5, 0.9], [G.moss]], [['rubble', 'rock'], 0.2, [0.3, 0.6]]],
  },
  // ------------------------------------------------------------ Tjark: Requisitenhöfe hinter dem Theater, die Zuschauerränge und die Bühne in der Mitte
  drummer: {
    base: SOLID.ruin, floor: G.path, way: { half: 3.2, ground: G.stone, rough: 0.3 }, mottle: [[G.path, G.dirt, 7, 0.7], [G.stone, G.moss, 6, 0.78]],
    land(c, p, at) { band(c, p, SOLID.wall, 5, 0.4); lake(c, at(116, 30), 26, SOLID.ruin, 3); lake(c, at(12, 20), 16, SOLID.forest, 2); lake(c, at(14, 138), 12, SOLID.forest, 2); },
    shape: { S: court(1, 0.95, 0.2), A: court(1, 1, 0.15), B: court(1, 0.95, 0.2), C: court(1, 1, 0.3), D: court(1, 0.95, 0.2), E: bowl(SOLID.wall, 4) },
    rooms: {
      S: room('Die Theaterkasse', (x) => { hero(x, 'statue', 0.8, { scale: 1.7 }); scenes(x, 2.4, seats); line(x, 8, 0.8, ['lantern', 'urn', null]); }),
      A: room('Der Sarglagerraum', (x) => { hero(x, 'monolith', 1.1, { scale: 1.1 }); scenes(x, 2.8, coffins, coffins); line(x, 9, 0.8, ['gravestone', 'candles', null]); }),
      B: room('Der Kulissenhof', (x) => { hero(x, 'house_ruin', 2.6, { scale: 0.85 }); scenes(x, 3, drapes, props); line(x, 9, 0.8, ['crate', 'banner', null]); }, { shape: (x) => { x.mid().paint(6, G.wood, 0.4); } }),
      C: room('Tjarks Probenraum', (x) => { hero(x, 'bell_frame', 1.4, { scale: 1.2 }); scenes(x, 3.2, seats, barracks); line(x, 12, 0.8, ['torch', 'banner', null, 'barrel']); }, { shape: (x) => { x.mid().paint(9, G.wood, 0.4); } }),
      D: room('Der Bühnengang', (x) => { const s = x.mid(fwd(x)); for (const k of [-1, 1]) row(s, 'pillar', 3, k * 6.4, -5, k * 6.4, 5, 0, { tall: true }); scenes(x, 2.8, drapes); line(x, 8, 0.8, ['lantern', 'crate', null]); }),
      E: room('Auf der Bühne', (x) => { hero(x, 'statue_giant', 2, { scale: 0.9 }); scenes(x, 3.2, seats, seats, drapes); line(x, 18, 0.9, ['pillar', 'brazier', 'banner', null]); }, { shape: (x) => { x.mid().paint(12, G.tile, 0.3); x.mid().paint(9.5, G.wood, 0.2); } }),
    },
    wayside(s, _l, i, side, half) { s.put(i % 3 === 0 ? 'lantern' : i % 3 === 1 ? 'pillar_broken' : 'urn', side * (half - 0.3), 0, 0, i % 3 === 0 ? {} : { scale: 0.8 }); },
    rims: [[SOLID.wall, ['banner', 'rubble'], 0.1], [SOLID.ruin, ['rubble', 'bush'], 0.3]], crumbs: [[['fern', 'bush'], 0.4, [0.5, 0.9], [G.moss]], [['rubble'], 0.16, [0.3, 0.6]]],
  },
};
