/** Aschelande, Rückweg des Kapitels im Land im Morgen: die Straße, auf der vor hundert Jahren das Glas für Linns Zimmer stehen blieb, drei Tage zu spät. */
import { G, SOLID, band, blob, court, hero, lake, line, room, scenes, set, square, type Look } from './ashlands_kit';

const strawCrates = set([G.wood, 3], ['crate', -1.7, -2, 0.1], ['crate', -0.6, -2.2, 0.3, 0.9], ['crate', -1.2, -1.1, 0.6, 0.8], ['haystack', 1.8, -1.9, 0.2, 0.7], ['barrel', 3, -0.9]);
const strandedCart = set([G.dirt, 3.2], ['cart', 0, -1.8, 0.5], ['crate', 2.2, -1.4, 0.4], ['log', -2.4, -1.6, 0.6, 0.8, 0], ['rock', 3.2, -0.6, 0.3, 0.9]);
const glassBench = set([G.tile, 3], ['table', 0, -1.7, 0.05], ['glass_orbs', -2.1, -1.9, 0, 0.9, 0], ['crate', 2, -1.8, 0.2], ['lantern', 3, -0.8]);
const drivers = set([G.dirt, 3], ['tent', 0, -2, 0, 0.9], ['campfire', 2.1, -0.8], ['log', -2.2, -0.9, 0.9, 0.8, 0], ['urn', 3.2, -2]);
const slag = set([G.ember, 3], ['coal_heap', -1.6, -2, 0.2, 0.8, 0], ['blocks', 1.4, -1.9, 0.2], ['bellows', 2.8, -0.8, -0.5, 0.8], ['barrel', -3, -0.6]);

export const MORNING_LOOK: Record<string, Look> = {
  morning_glass: {
    base: SOLID.cliff, floor: G.ash, way: { half: 3.5, ground: G.dirt, rough: 0.8, trail: G.path },
    land(c, p, at) { band(c, p, SOLID.cliff, 4, 0.8); lake(c, at(70, 52), 22, SOLID.lava, 2); lake(c, at(120, 100), 13, SOLID.lava, 1.6); lake(c, at(48, 18), 14, SOLID.ruin, 1.6); },
    shape: { _: blob(1.5), A: court(1.02, 0.94, 0.16), C: blob(1.7), E: square(0.98, 0.94, 0.12), X: court(1, 1, 0.24) },
    rooms: {
      S: room('Der Schlagbaum der Glasstraße', (x) => { hero(x, 'toll_bar', 1, { scale: 1.1 }); scenes(x, 2.4, drivers); line(x, 9, 0.9, ['rock', null, 'crate']); }),
      A: room('Der Hof der Glasgießer', (x) => { hero(x, 'glass_kiln', 1.5, { scale: 1.1 }); scenes(x, 3, slag, glassBench); line(x, 12, 0.9, ['blocks', 'barrel', null, 'crate']); }, { shape: (x) => { x.mid().paint(8, G.tile, 0.4); } }),
      B: room('Der erste liegen gebliebene Wagen', (x) => { scenes(x, 2.8, strandedCart, drivers); line(x, 10, 0.9, ['rock', 'rubble', null]); }),
      C: room('Die Kurve unter dem Steilhang', (x) => { hero(x, 'rock_large', 1.3, { scale: 1.6 }); scenes(x, 3.2, strandedCart, strawCrates); line(x, 13, 0.9, ['rock', 'rubble', null, 'charred_tree']); }, { shape: (x) => { x.mid().paint(6, G.dirt, 1.6); } }),
      E: room('Das Lager am Seilzug', (x) => { hero(x, 'crane', 1.4, { scale: 1 }); scenes(x, 3.2, strawCrates, glassBench, strawCrates); line(x, 13, 0.9, ['crate', 'barrel', null, 'crate']); }, { shape: (x) => { x.mid().paint(7, G.wood, 0.4); } }),
      X: room('Die Verladerampe nach Osten', (x) => { hero(x, 'gatehouse', 1.8, { scale: 0.8 }); scenes(x, 3, drivers, strandedCart); line(x, 13, 0.9, ['crate', 'pillar_broken', null, 'lantern']); }, { shape: (x) => { x.mid().paint(9, G.path, 0.6); } }),
    },
    wayside(s, _l, i, side, half) { if (i % 4 === 0) s.put('crate', side * (half + 0.2), 0, 0.3 * side, { inSolid: true, scale: 0.8 }); else if (i % 4 === 1 && side > 0) s.put('lantern', half + 0.2, 0, 0, { inSolid: true }); else if (i % 4 === 2) s.put('rock', side * (half + 0.4), 0, i, { inSolid: true }); },
    rims: [[SOLID.cliff, ['rock', 'rock_large', 'charred_tree'], 0.34], [SOLID.ruin, ['rubble', 'pillar_broken'], 0.4]],
  },
};
