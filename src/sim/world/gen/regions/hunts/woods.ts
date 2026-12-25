/** Jagden in den Wäldern: Ruriks Zwinger, Gerlinds Jubelhügel und der Waldrand, an dem Jorid alles gesehen hat. */
import { G, SOLID, arch, band, blob, court, fwd, hero, lake, line, room, row, scenes, set, type HuntLook } from './kit';

const pack = set([G.dirt, 2.8], ['bones', -1.2, -0.6], ['bones', 1, -1.2, 1], ['skull_pile', 0, -2.2, 0, 0.8], ['stump', -2.4, -1.8, 0, 0.8]);
const kennel = set([G.dirt, 3], ['cage', -2, -1.6, 0.3], ['cage', 0.6, -2.2], ['fence', 3.2, -1.4, -0.6], ['bones', -0.6, 0.4], ['barrel', 3, 0.4, 0, 0.9]);
const butcher = set([G.wood, 2.8], ['table', 0, -1.6, 0.1], ['pelt_rack', -2.4, -1.4, 0.4, 0.9], ['weapon_rack', 2.3, -1.8, -0.3], ['barrel', 1.8, 0.2], ['bones', -1, 0.4]);
const blind = set([G.moss, 2.6], ['log', 0, -0.8, 1.57], ['bush', -2, -1.6], ['bush', 2.2, -1.8], ['lantern', 1.4, -1.8], ['stump', -1.6, 0.3, 0, 0.8]);
const pines = set(null, ['tree_pine', -1.6, -1.4, 0, 1.1], ['tree_pine', 1.2, -2, 1, 1.25], ['fern', 0, 0.2], ['rock', 2.4, -0.6]);
const stand = set([G.wood, 3], ['fence', -2.4, -2.2, 0], ['fence', 1, -2.2, 0], ['garden_bench', -1.8, -0.8], ['garden_bench', 1.4, -0.8], ['banner', 3.4, -1.8]);
const tents = set([G.dirt, 3.4], ['tent', -2.2, -1.6, 0.4], ['tent', 1.8, -2, -0.3], ['crate', 3.6, -0.8, 0.4], ['weapon_rack', -0.2, -2.6]);
const hoist = set([G.dirt, 3.2], ['gearwork', 0, -1.8, 0, 1.1], ['chain_link', -2.4, -1, 0.8, 0.9], ['log', 2.4, -1.6, 0.6], ['crate', 2.8, 0.2, 0.3, 0.9]);
const graves = set([G.moss, 3], ['gravestone', -1.8, -1.2, 0.1], ['gravestone', 0, -1.7, -0.05], ['gravestone', 1.8, -1.2, -0.12], ['candles', -0.8, 0.2], ['fern', 2.6, 0]);
const green: HuntLook['crumbs'] = [[['fern', 'fern', 'bush', 'fern'], 0.34, [0.8, 1.2], [G.grass, G.moss]], [['rock', 'fern'], 0.2, [0.4, 0.7]]];

export const WOODS: Record<string, HuntLook> = {
  // ------------------------------------------------------------ Rurik: ein Pirschweg um den Schwanenteich, dann Zwinger an Zwinger und die ausgehobene Wolfsgrube
  houndmaster: {
    base: SOLID.forest, floor: G.grass, way: { half: 3, ground: G.dirt, rough: 1.1 }, mottle: [[G.grass, G.moss, 9, 0.6], [G.grass, G.dirt, 6, 0.78]],
    land(c, p, at) { lake(c, at(78, 74), 17, SOLID.water, 3); lake(c, at(20, 28), 16, SOLID.cliff, 3); lake(c, at(142, 26), 14, SOLID.cliff, 2); void p; },
    shape: { C: court(1, 0.95, 0.2, 0.3), E: blob(0.6, 1, 1) },
    rooms: {
      S: room('Jorids Hochsitz', (x) => { hero(x, 'tree_giant', 1.6, { scale: 0.9 }); scenes(x, 2.6, blind); line(x, 9, 1, ['tree_pine', 'fern', null, 'bush']); }),
      A: room('Der Fressplatz', (x) => { hero(x, 'tree_twisted', 0.6, { scale: 1.9 }); scenes(x, 3, pack, pack); line(x, 11, 1, ['bones', 'bush', null, 'stump']); }),
      B: room('Wildwechsel', (x) => { hero(x, 'rock_large', 1.2, { scale: 1.6 }); scenes(x, 3, blind, pines); line(x, 10, 1, ['tree_pine', 'rock', null, 'fern']); }),
      K: room('Das Kaninchenversteck', (x) => { hero(x, 'roots', 0.8, { scale: 2 }); scenes(x, 2.4, pines); line(x, 7, 0.8, ['fern', 'bush', null]); }),
      C: room('Ruriks Hundezwinger', (x) => { const s = x.mid(fwd(x)); for (const k of [-1, 1]) row(s, 'cage', 3, k * 10.4, -5, k * 10.4, 5, -k * 1.57, { scale: 1.1 }); scenes(x, 3, butcher, kennel); line(x, 12, 0.8, ['fence', 'fence', null, 'torch']); }, { shape: (x) => { x.mid().paint(9, G.dirt, 1.6); } }),
      D: room('Hohlweg der Meute', (x) => { hero(x, 'tree_dead', 0.5, { scale: 1.8 }); scenes(x, 3, pack, pines); line(x, 10, 1, ['roots', 'rock', null, 'tree_dead']); }),
      E: room('Die Wolfsgrube', (x) => { hero(x, 'tree_giant', 1.6, { scale: 1.1 }); scenes(x, 3.2, pack, kennel); line(x, 16, 0.8, ['log', 'fence', 'thorns', null]); }, { shape: (x) => { x.mid().paint(11, G.dirt, 2); x.mid().paint(5, G.moss, 1.4); } }),
    },
    wayside(s, _l, i, side, half) { if (i % 4 === 1 && side > 0) s.put('lantern', half + 0.2, 0, 0, { light: false }); else s.put(i % 3 ? 'fern' : 'fence', side * (half + 0.3), 0, 1.57, { inSolid: true }); },
    rims: [[SOLID.forest, ['tree_pine', 'tree_dead', 'tree_pine', 'bush'], 0.36], [SOLID.cliff, ['rock', 'rock_large'], 0.35], [SOLID.water, ['reeds'], 0.45]], crumbs: green,
  },
  // ------------------------------------------------------------ Gerlind: kahler Hügel über dem Wald, Tribünen, Wimpelreihen und zuletzt der große Mast
  banner: {
    base: SOLID.cliff, floor: G.grass, way: { half: 3.4, ground: G.dirt, rough: 0.8, trail: G.stone }, mottle: [[G.grass, G.dirt, 8, 0.66]],
    land(c, p, at) { band(c, p, SOLID.cliff, 6); lake(c, at(116, 100), 26, SOLID.forest, 3); lake(c, at(64, 88), 14, SOLID.cliff, 2); lake(c, at(12, 20), 18, SOLID.forest, 3); lake(c, at(10, 158), 16, SOLID.forest, 3); },
    shape: { S: blob(1.2), B: court(0.95, 1.05, 0.3), E: blob(0.4, 1, 1) },
    rooms: {
      S: room('Am Fuß des Hügels', (x) => { hero(x, 'cart', 1.4, { scale: 1.2 }); scenes(x, 2.6, pines); line(x, 9, 1, ['fence', 'bush', null]); }),
      A: room('Platz der vier Fahnen', (x) => { hero(x, 'statue_broken', 0.8, { scale: 1.6 }); scenes(x, 3, stand); line(x, 11, 0.9, ['banner_torn', 'fence', null, 'rock']); }, { shape: (x) => { x.mid().paint(6, G.dirt, 1.2); } }),
      B: room('Die Jubeltribüne', (x) => { scenes(x, 3, stand, stand); hero(x, 'banner', 0.4, { scale: 1.9 }); line(x, 10, 0.8, ['banner', 'fence', null]); }, { shape: (x) => { x.mid().paint(7, G.stone, 0.8); } }),
      C: room('Gerlinds Feldlager', (x) => { hero(x, 'tent', 1.6, { scale: 1.5 }); scenes(x, 3.2, tents, butcher); line(x, 12, 0.9, ['banner', 'weapon_rack', null, 'crate']); }, { shape: (x) => { x.mid().paint(8, G.dirt, 1.6); } }),
      D: room('Gasse der Wimpel', (x) => { const s = x.mid(fwd(x)); for (const k of [-1, 1]) row(s, 'banner', 4, k * 7, -6, k * 7, 6, -k * 1.57, { tall: true }); scenes(x, 3, pines); line(x, 8, 1, ['rock', 'bush', null]); }),
      E: room('Unter dem großen Mast', (x) => { hero(x, 'mast', 1, { scale: 1.3 }); scenes(x, 3.4, stand, tents); line(x, 16, 0.9, ['banner', 'torch', 'fence', null]); }, { shape: (x) => { x.mid().paint(10, G.stone, 1); x.mid().paint(4, G.tile, 0.4); } }),
    },
    wayside(s, _l, i, side, half) { if (i % 2) s.put('banner_torn', side * (half + 0.3), 0, -side * 1.57, { inSolid: true }); else s.put('rock', side * (half + 0.5), 0, i, { inSolid: true, scale: 0.8 }); },
    rims: [[SOLID.cliff, ['rock', 'rock_large', 'bush'], 0.34], [SOLID.forest, ['tree_pine', 'bush'], 0.4]], crumbs: green,
  },
  // ------------------------------------------------------------ Der letzte Zettel: Jorids Stein, der zertretene Zugplatz mit der Winde, das leere Lager
  last: {
    base: SOLID.forest, floor: G.moss, way: { half: 3.8, ground: G.grass, rough: 0.8, trail: G.dirt }, mottle: [[G.moss, G.grass, 10, 0.5], [G.grass, G.dirt, 6, 0.8]],
    land(c, p, at) { lake(c, at(96, 66), 24, SOLID.cliff, 3); lake(c, at(150, 78), 18, SOLID.water, 3); lake(c, at(12, 12), 14, SOLID.water, 2); void p; },
    shape: { C: court(1, 1.05, 0.3, 0.6), D: blob(1.8, 0.95, 1.05), X: court(1, 1, 0.35, 0.4) },
    rooms: {
      S: room('Wo der Wald anfängt', (x) => { hero(x, 'tree_giant', 1.6, { scale: 0.85 }); scenes(x, 2.4, pines); line(x, 8, 1, ['bush', 'fern', null]); }),
      A: room('Jorids Unterstand', (x) => { hero(x, 'tree_twisted', 0.6, { scale: 2 }); scenes(x, 3, blind, graves); line(x, 11, 1, ['bush', 'tree_pine', null, 'fern']); }),
      B: room('Der letzte Baum', (x) => { hero(x, 'tree_dead', 0.5, { scale: 2 }); scenes(x, 3, pines); line(x, 9, 1, ['stump', 'stump', null, 'log']); }),
      C: room('Der Zugplatz', (x) => { hero(x, 'crane', 1.6, { scale: 1.1 }); scenes(x, 3.2, hoist, set([G.dirt, 3], ['chain_link', -1.4, -1, 0.4, 1.1], ['chain_link', 1.4, -1.4, 1.2, 1.1], ['rubble', 3, -0.4])); line(x, 12, 0.9, ['stump', 'chain_pillar', null, 'rock']); }, { shape: (x) => { x.mid().paint(11, G.dirt, 1.8); } }),
      D: room('Der Hohlweg', (x) => { hero(x, 'rock_large', 1.2, { scale: 1.7 }); scenes(x, 2.8, pines); line(x, 10, 0.9, ['roots', 'fern', null, 'rock']); }),
      E: room('Vor der Palisade', (x) => { hero(x, 'tower_ruin', 2.6, { scale: 0.8 }); scenes(x, 3, tents); line(x, 13, 0.8, ['fence', 'fence', 'torch', null]); }, { shape: (x) => { x.mid().paint(8, G.dirt, 1.4); } }),
      X: room('Das letzte Lager', (x) => { hero(x, 'tent', 1.6, { scale: 1.8 }); scenes(x, 3.4, tents, butcher, tents); arch(x, 2, 1.2, 'arch_broken'); line(x, 14, 0.8, ['fence', 'banner_torn', 'crate', null]); }, { shape: (x) => { x.mid().paint(10, G.dirt, 1.4); } }),
    },
    wayside(s, _l, i, side, half) { if (i % 3 === 0) s.put('stump', side * (half + 0.3), 0, i, { inSolid: true, scale: 0.8 }); else s.put(i % 2 ? 'fern' : 'bush', side * (half + 0.4), 0, i, { inSolid: true }); },
    rims: [[SOLID.forest, ['tree_pine', 'tree_pine', 'tree_twisted', 'bush'], 0.38], [SOLID.cliff, ['rock', 'rock_large'], 0.35], [SOLID.water, ['reeds'], 0.45]], crumbs: green,
  },
};
