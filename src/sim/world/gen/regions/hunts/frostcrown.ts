/** Ottmars Vorratskeller: verschneit ist nur der Eingang, dahinter stapeln sich Holz, Käse und Pelze bis unter die Decke. */
import { BACK, G, SOLID, band, hero, lake, rim, room, scenes, set, square, type FrostLook } from '../frostcrown_kit';

const wood = set([G.wood, 3], ['firewood', -2, -1.6, 0.1], ['firewood', 0, -1.9], ['firewood', 2, -1.6, -0.1], ['woodpile', -3.2, 0, 1.2, 0.9]);
const food = set([G.wood, 3], ['barrel', -2.2, -1.6], ['barrel', -1.2, -2], ['sacks', 0.4, -1.8], ['crate', 2, -1.6, 0.3], ['flour_sacks', 3, -0.4, 0.4]);
const furs = set([G.wood, 3], ['pelt_rack', -2, -1.8, 0.2], ['pelt_rack', 0.6, -2], ['fur_rug', 0, 0], ['crate', 2.8, -0.8, 0.4]);
const feast = set([G.wood, 3], ['long_table', 0, -1.6], ['barrel', -3, -0.4], ['candles', 2.8, -0.4], ['sacks', 3, -2, 0.4]);
const empties = set([G.stone, 2.8], ['crate', -1.6, -1.4, 0.6, 0.9], ['rubble', 1, -1.6, 0, 0.8], ['snow_drift', 2.6, -0.6, 0, 0.8]);

export const FROSTCROWN: Record<string, FrostLook> = {
  quarter: {
    base: SOLID.wall, floor: G.stone, swept: true, crumbs: ['rock', 'rubble'],
    land(c, p, at) { band(c, p, SOLID.wall, 6, 0.2); lake(c, at(134, 84), 14, SOLID.cliff, 2); lake(c, at(22, 118), 18, SOLID.cliff, 2); lake(c, at(20, 22), 12, SOLID.cliff, 2); },
    shape: { S: square(1, 0.95, 0.2), A: square(1, 0.95), B: square(1, 1), C: square(1, 1, 0.12), K: square(1, 0.9), D: square(1, 0.95), E: square(1.02, 1, 0.1) },
    rooms: {
      S: room('Die Kellertreppe', (x) => { hero(x, 'statue', 0.8, { scale: 1.5 }); scenes(x, 2.4, empties); rim(x, 8, ['snow_drift', 'barrel', null]); }, { shape: (x) => { x.mid().paint(9, G.snow, 1); } }),
      A: room('Kammer eins, wirklich leer', (x) => { hero(x, 'ice_spire', 0.8, { scale: 1.8 }); scenes(x, 2.8, empties, empties); rim(x, 9, ['crate', 'snow_drift', null]); }, { fires: 2 }),
      B: room('Der Käsekeller', (x) => { hero(x, 'long_table', 1.2, { scale: 1.1 }); scenes(x, 2.8, food, food); rim(x, 9, ['barrel', 'sacks', null]); }),
      C: room('Ottmars gute Stube', (x) => { hero(x, 'cold_forge', 1.4, { scale: 1.1 }); scenes(x, 3.2, feast, furs, wood); rim(x, 11, ['firewood', 'barrel', null, 'torch']); }, { fires: 2, shape: (x) => { x.mid().paint(9, G.wood, 0.3); } }),
      K: room('Das Pelzlager', (x) => { hero(x, 'pelt_rack', 0.9, { scale: 1.4 }); scenes(x, 2.2, furs); rim(x, 7, ['crate', null]); }),
      D: room('Der Holzgang', (x) => { hero(x, 'woodpile', 1, { scale: 1.5 }); scenes(x, 2.8, wood, wood); rim(x, 8, ['firewood', 'crate', null]); }),
      E: room('Kammer drei, angeblich leer', (x) => { const s = x.at(BACK, 11.5); s.put('arch', 0, 0, 0, { scale: 1.4, inSolid: true, tall: true }); scenes(x, 3, food, furs, wood, feast); rim(x, 15, ['barrel', 'sacks', 'firewood', null]); }, { fires: 2, shape: (x) => { x.mid().paint(10, G.wood, 0.3); } }),
    },
    wayside(s, _l, i, side, half) { s.put(i % 3 === 0 ? 'torch' : i % 3 === 1 ? 'barrel' : 'firewood', side * (half - 0.3), 0, -side * 1.57, { scale: 0.9 }); },
  },
};
