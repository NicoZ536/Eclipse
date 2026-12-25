/** Jagden im Versunkenen Heiligtum: Imkes Kettenflöße und Doktor Veits Lazarett. */
import { G, SOLID, blob, court, fwd, hero, lake, line, room, row, scenes, set, square, type HuntLook } from './kit';

const quay = set([G.wood, 2.8], ['mooring', -2, -1.2], ['barrel', 0, -1.8], ['crate', 1.4, -1.6, 0.4], ['nets', 2.6, -0.4, 0.4], ['lantern', -0.8, -0.2]);
const cargo = set([G.wood, 3], ['chain_link', -1.8, -1.4, 0.4, 1], ['chain_link', 0.8, -1.8, 1, 1], ['anchor', 2.8, -1, 0.3], ['barrel', -3, 0.2]);
const wrecks = set([G.shallow, 3], ['boat_wreck', 0, -1.6, 0.6], ['driftwood', 2.4, -0.4, 1], ['nets', -2.4, -0.4, 0.8], ['reeds', -3, -1.8]);
const reef = set(null, ['coral', -1.4, -1.2, 0, 1.2], ['coral', 1.2, -1.6, 1, 1], ['reeds', 0, -0.2], ['shells', 2.2, -0.2]);
const beds = set([G.tile, 3.2], ['straw_mat', -2, -1.4, 0.1], ['straw_mat', 0, -1.6], ['straw_mat', 2, -1.4, -0.1], ['urn', 3.2, -0.4], ['candles', -3.2, -0.6]);
const drugs = set([G.tile, 2.8], ['archive_shelf', -1.4, -2, 0, 0.9], ['archive_shelf', 1.2, -2, 0, 0.9], ['table', 2.6, -0.2, 0.3, 0.9], ['urn', -2.8, -0.6], ['urn', -2.2, 0.2, 0, 0.8]);
const washing = set([G.shallow, 2.8], ['bath_tub', -1.6, -1.4, 0.3], ['laundry', 1.2, -1.6], ['barrel', 2.8, -0.2]);
const water: HuntLook['crumbs'] = [[['reeds'], 0.34, [0.7, 1.1], [G.shallow]], [['fern', 'vines'], 0.36, [0.6, 1], [G.moss]]];

export const SANCTUM: Record<string, HuntLook> = {
  // ------------------------------------------------------------ Imke: Kaimauern, Stege über offenem Wasser, zuletzt ein Floß, groß wie ein Marktplatz
  ferryman: {
    base: SOLID.water, floor: G.stone, way: { half: 3, ground: G.wood, rough: 0.1 }, mottle: [[G.stone, G.shallow, 8, 0.68], [G.stone, G.moss, 6, 0.76]],
    land(c, p, at) { lake(c, at(16, 60), 20, SOLID.ruin, 2); lake(c, at(82, 72), 14, SOLID.cliff, 3); lake(c, at(156, 18), 14, SOLID.ruin, 2); lake(c, at(60, 112), 16, SOLID.cliff, 3); void p; },
    shape: { S: court(1, 0.95, 0.25), A: blob(1, 1.05, 0.98), B: court(1, 0.9, 0.1), C: court(1, 1, 0.12), D: blob(1.2), K: blob(1), E: square(1, 0.95) },
    rooms: {
      S: room('Der alte Kai', (x) => { hero(x, 'statue', 0.8, { scale: 1.6 }); scenes(x, 2.6, quay); line(x, 8, 0.9, ['mooring', 'barrel', null]); }),
      A: room('Die Gezeitentreppe', (x) => { hero(x, 'arch_broken', 1.6, { scale: 1.3 }); scenes(x, 3, reef, quay); line(x, 10, 1, ['coral', 'reeds', null]); }, { shape: (x) => { x.mid().paint(9, G.shallow, 1.2); } }),
      K: room('Das Versteck der Fischer', (x) => { hero(x, 'stilt_hut', 1.8, { scale: 0.8 }); scenes(x, 2.4, wrecks); line(x, 7, 0.8, ['reeds', 'nets', null]); }),
      B: room('Der Lagersteg', (x) => { scenes(x, 2.6, cargo, quay); hero(x, 'crane', 1.4, { scale: 0.9 }); line(x, 8, 0.8, ['bridge_rail', 'barrel', null]); }, { shape: (x) => { x.mid().paint(9, G.wood, 0.2); } }),
      C: room('Imkes Ankerplatz', (x) => { hero(x, 'ship_stern', 2, { scale: 0.9 }); scenes(x, 3.2, cargo, quay); line(x, 11, 0.9, ['mooring', 'torch', null, 'crate']); }),
      D: room('Die drei Boote', (x) => { hero(x, 'sea_stack', 1.4, { scale: 1.1 }); scenes(x, 2.8, wrecks, wrecks); line(x, 9, 0.9, ['reeds', 'driftwood', null]); }, { shape: (x) => { x.mid().paint(7, G.shallow, 1.2); } }),
      E: room('Auf dem großen Floß', (x) => { hero(x, 'mast', 1, { scale: 1.2 }); scenes(x, 3, cargo, cargo); line(x, 14, 0.8, ['bridge_rail', 'bridge_rail', 'barrel', null]); }, { shape: (x) => { x.mid().paint(16, G.wood, 0); } }),
    },
    wayside(s, _l, i, side, half) { if (i % 2 === 0) s.put('bridge_rail', side * (half + 0.2), 0, 1.57, { inSolid: true }); else if (i % 4 === 1 && side > 0) s.put('lantern', half - 0.1, 0); },
    rims: [[SOLID.water, ['reeds', 'coral'], 0.14], [SOLID.ruin, ['rubble', 'pillar_broken'], 0.35], [SOLID.cliff, ['rock', 'coral'], 0.3]], crumbs: water,
  },
  // ------------------------------------------------------------ Veit: ein Pflegehof, Saal um Saal um den Innenhof, und zuletzt der Schlafsaal ohne Schlaf
  surgeon: {
    base: SOLID.wall, floor: G.tile, way: { half: 3.8, ground: G.tile, rough: 0, trail: G.stone }, mottle: [[G.tile, G.stone, 7, 0.68], [G.stone, G.moss, 6, 0.74]],
    land(c, p, at) { lake(c, at(74, 112), 22, SOLID.water, 2); lake(c, at(128, 124), 14, SOLID.ruin, 2); lake(c, at(12, 12), 12, SOLID.water, 2); lake(c, at(66, 50), 5, SOLID.water, 1); void p; },
    shape: { S: blob(0.4, 1, 1), A: court(1, 0.95, 0.15), B: court(1.05, 0.95, 0.2), C: square(1.02, 0.95, 0.15), D: court(1, 0.95, 0.2), E: court(1.05, 1, 0.3) },
    rooms: {
      S: room('Brunnenhof', (x) => { hero(x, 'well', 1.2, { scale: 1.4 }); scenes(x, 2.6, washing); line(x, 8, 0.8, ['pillar', 'vines', null]); }, { shape: (x) => { x.mid().paint(6, G.moss, 1); } }),
      A: room('Der Aufnahmesaal', (x) => { hero(x, 'statue', 0.8, { scale: 1.6 }); scenes(x, 2.8, drugs, beds); line(x, 9, 0.8, ['urn', 'candles', null]); }),
      B: room('Die Waschküche', (x) => { hero(x, 'bath_stove', 1.4, { scale: 1 }); scenes(x, 2.8, washing, washing); line(x, 8, 0.8, ['barrel', 'vines', null]); }, { shape: (x) => { x.mid().paint(5, G.shallow, 1); } }),
      C: room('Doktor Veits Praxis', (x) => { hero(x, 'bookshelf', 1, { scale: 1.6 }); scenes(x, 3.2, drugs, drugs, beds); line(x, 11, 0.8, ['urn', 'coral', null, 'candles']); }),
      D: room('Der Gang der Müden', (x) => { const s = x.mid(fwd(x)); for (const k of [-1, 1]) row(s, 'pillar', 3, k * 6, -5, k * 6, 5, 0, { tall: true }); scenes(x, 2.6, beds); line(x, 7, 0.8, ['urn', null]); }),
      E: room('Der Schlafsaal', (x) => { hero(x, 'altar', 1, { scale: 1.6 }); scenes(x, 3.4, beds, beds, beds); line(x, 14, 0.8, ['pillar', 'candles', 'urn', null]); }, { shape: (x) => { x.mid().paint(9, G.moss, 1); } }),
    },
    wayside(s, _l, i, side, half) { s.put(i % 3 === 0 ? 'candles' : i % 3 === 1 ? 'pillar_broken' : 'urn', side * (half - 0.3), 0, 0, { scale: 0.9 }); },
    rims: [[SOLID.wall, ['vines'], 0.12], [SOLID.water, ['reeds', 'coral'], 0.2], [SOLID.ruin, ['rubble'], 0.3]], crumbs: water,
  },
};
