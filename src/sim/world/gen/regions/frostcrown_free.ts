/** Abschnitte der freien Aufträge und des Wunsches in der Frostkrone, ohne „Suppe bergauf“. Muster: frostcrown_sled.ts. */
import type { FrostLook, RoomCtx } from './frostcrown_kit';
import { C, G, P, SOLID, band, blob, court, fwd, hero, lake, line, posts, rim, room, row, scenes, set, square, type Scene } from './frostcrown_kit';

const torches = (x: RoomCtx, d: number, gap: number) => posts(x, d, gap, (s) => s.put('torch', 0, 0, 0, { tall: true }));

// Wehrmauer
const cages: Scene = (s) => { s.paint(3, G.stone, 0.5, 0, -1); s.put('cage', -1.7, -1.8, 0.1); s.put('cage', 1.3, -2, -0.1); s.put('chain_pillar', 3.4, -1.2, 0, { scale: 0.8 }); s.put('bones', -0.2, 0.3); };
const guardroom = set([G.wood, 3], ['table', 0, -1.4, 0.1], ['log', 0, 0.2, 0, 0.7, 0], ['weapon_rack', -2.8, -2], ['barrel', 2.6, -1.8], ['barrel', 3, -0.8], ['candles', 1.9, 0]);
const merlons = (x: RoomCtx) => { const s = x.mid(fwd(x)), r = x.room.r; for (const k of [-1, 1]) for (const z of [-0.55, 0, 0.55]) s.put('wall_ruin', k * r * 0.86, z * r, Math.PI / 2, { variant: 0, scale: 0.8 }); };
// Schaufler
const shovelRest = set([G.dirt, 3], ['log', -1.7, -0.4, 0.3, 0.8, 0], ['weapon_rack', 0.8, -1.9, 0.1], ['barrel', 2.7, -1], ['snow_drift', -2.8, -2.2, 0.5, 1.4], ['lantern', 2.2, 0.5]);
const snowHeap: Scene = (s) => { s.put('snow_drift', 0, -2.2, 0, { scale: 2.1 }); s.put('snow_drift', -2.6, -1.4, 0.8, { scale: 1.4 }); s.put('snow_drift', 2.7, -1.2, 0.4, { scale: 1.5 }); s.put('fence', 0.6, 0.4, 0.1, { scale: 0.8 }); };
const farmHut: Scene = (s) => { s.paint(3.4, G.dirt, 0.8, 0, -1); s.put('house_ruin', 0, -2, 0.1, { scale: 0.85 }); s.put('firewood', 3.4, -0.6, 0.2); s.put('barrel', -3.2, 0); };
// Eiskeller
const iceShelf: Scene = (s) => { s.paint(3.2, G.ice, 0.6, 0, -1.2); for (const z of [-2.6, -1.3]) for (const k of [-1, 0, 1]) s.put('crate', k * 1.35, z, 0, { scale: 0.95 }); s.put('ice_spire', 3, -1.6, 0.2, { scale: 1.2, light: false }); s.put('barrel', -3, -0.6); };
const saws = set([G.wood, 3], ['table', -0.8, -1.4, 0.1], ['weapon_rack', 2.2, -2], ['barrel', -3, -1.6], ['ice_spire', 1.9, 0.1, 0.4, 0.8], ['sledge', -1, 0.9, 1.4, 0.6]);
const vault = (x: RoomCtx) => { const r = x.room.r, s = x.mid(0); for (const a of [-1, 1]) for (const b of [-1, 1]) s.put('pillar', a * r * 0.62, b * r * 0.62, 0, { scale: 1.1, tall: true }); };
// Zwinger
const dogHut: Scene = (s) => { s.paint(3, G.dirt, 1, 0, -0.8); s.put('tent', -1.4, -1.8, 0.1, { scale: 0.7 }); s.put('tent', 1.8, -2, -0.1, { scale: 0.7 }); s.put('bones', 0.2, -0.2, 0.7); s.put('urn', -2.9, -0.4, 0, { scale: 0.7 }); s.put('fence', 3.7, -0.8, 1.3); };
const sledRow: Scene = (s) => { s.paint(3.4, G.wood, 0.6, 0, -1.2); for (const k of [-1, 0, 1]) s.put('sledge', k * 2.2, -1.8, 0.08 * k, { scale: 0.8 }); s.put('lantern', 3.4, 0.2); s.put('firewood', -3.5, -0.2, 0.3, { scale: 0.8 }); };
// Eisbrücke
const snowballs: Scene = (s) => { s.put('snow_drift', -1.4, -1.6, 0.4, { scale: 2 }); s.put('snow_drift', 1.8, -2, 1.1, { scale: 1.8 }); s.put('snow_drift', 0.4, 0.2, 0.2, { scale: 1.1 }); s.put('fence', 3.2, -0.4, 0.9, { scale: 0.8 }); };
const icePile: Scene = (s) => { s.paint(3, G.ice, 0.8, 0, -1); s.put('ice_spire', 0, -2.4, 0, { scale: 2 }); s.put('ice_spire', -2, -1.4, 0.4, { scale: 1.3 }); s.put('rock_large', 2.4, -1.8); s.put('rock', 1.2, 0.2); };
const tollHouse = set([G.stone, 3.2], ['house_ruin', 0, -2.2, 0, 0.8], ['barrel', 3, -0.8], ['banner_torn', -3, -0.6, 0.2], ['crate', 2.6, 0.5, 0.3]);
// Schwarze Nadel
const blackIce: Scene = (s) => { s.paint(3.2, G.corrupted, 1, 0, -1); for (const [x, z, k] of [[0, -2.4, 1.8], [-1.9, -1.6, 1.3], [2, -1.9, 1.4], [3.1, -0.4, 0.8]] as const) s.put('ice_spire', x, z, 0.3 * x, { scale: k, light: false }); s.put('skull_pile', -2.8, 0.2, 0, { scale: 0.8 }); };
const lostWalkers: Scene = (s) => { s.put('frozen_traveler', -1.4, -1.4, 0.4); s.put('frozen_traveler', 0.2, -1.9, 0.1, { scale: 0.95 }); s.put('frozen_traveler', 1.6, -1.2, -0.5, { scale: 0.85 }); s.put('lantern', 0.2, -0.2, 0, { light: false }); s.put('snow_drift', 3, -1.8, 0.4, { scale: 1.2 }); s.put('snow_drift', -3, -1.8, 0.9); };
// Bibliothek
const shelves: Scene = (s) => { C.slab(s, 4, 2.6, G.wood, -1); for (const k of [-1, 0, 1]) s.put('bookshelf', k * 2.4, -2.6, 0, { tall: true }); s.put('table', -0.6, -0.4, 0.1, { scale: 0.85 }); s.put('candles', 1.6, -0.3); };
const readingDesk = set([G.wood, 3], ['table', -1.3, -1.3, 0], ['table', 1.3, -1.3, 0], ['log', -1.3, 0.1, 0, 0.7, 0], ['log', 1.4, 0.1, 0, 0.7, 0], ['candles', 3.1, -1.2], ['candles', -3.1, -1.2]);
const books = (n: number, scale = 1) => (x: RoomCtx) => line(x, n, 0.9, ['bookshelf', 'bookshelf', null, 'pillar', 'bookshelf', 'banner'], scale);

export const FREE: Record<string, FrostLook> = {
  // ------------------------------------------------------------ Schon wieder dieselben drei: oben auf der Wehrmauer, beiderseits geht es hinunter
  frost_heralds: {
    base: SOLID.cliff, floor: G.stone, route: 'ortho',
    land(c, p, at) { lake(c, at(80, 8), 34, SOLID.void, 4); lake(c, at(40, 74), 14, SOLID.void, 2); lake(c, at(84, 52), 9, SOLID.void, 2); lake(c, at(134, 74), 22, SOLID.void, 3); band(c, p, SOLID.wall, 3.4); },
    shape: { _: square(0.96, 0.96, 0.24), S: blob(1.2) },
    rooms: {
      S: room('Aufstieg zur Mauer', (x) => { hero(x, 'tower_ruin', 2.6, { scale: 0.9 }); scenes(x, 2.8, C.armoury); rim(x, 9, ['snow_drift', 'barrel', null]); }),
      A: room('Die Schließerstube', (x) => { hero(x, 'tower_ruin', 2.6, { scale: 1 }); scenes(x, 3, guardroom, cages); rim(x, 10, ['banner', 'snow_drift', null, 'barrel']); }),
      B: room('Zwischen den Zinnen', (x) => { merlons(x); scenes(x, 2.6, C.parapet); rim(x, 8, ['snow_drift', null, 'banner_torn']); }),
      C: room('Der hängende Käfig', (x) => { hero(x, 'crane', 1.6, { scale: 0.95 }); scenes(x, 3, cages, C.parapet); rim(x, 11, ['snow_drift', 'banner', null, 'crate']); }, { shape: (x) => { x.mid().paint(4.6, G.wood, 0.3); } }),
      D: room('Der eingeschneite Wehrgang', (x) => { merlons(x); scenes(x, 2.6, snowHeap); rim(x, 8, ['snow_drift', 'snow_drift', null], 1.2); }),
      E: room('Das Verlies im Eis', (x) => { hero(x, 'ice_spire', 0.7, { scale: 2.8 }); scenes(x, 3, cages, P.spires); rim(x, 11, ['ice_spire', 'snow_drift', null, 'chain_pillar']); }, { fires: 0, shape: (x) => { x.mid().paint(7, G.ice, 1.8); } }),
      X: room('Am Schneetor der Mauer', (x) => { hero(x, 'tower_ruin', 2.6, { scale: 1.1 }); scenes(x, 3, snowHeap, snowHeap); rim(x, 11, ['snow_drift', 'banner', null], 1.2); }),
    },
    wayside(s, _l, i, side, half) { if (i % 2) s.put('snow_drift', side * (half + 0.5), 0, 0, { inSolid: true }); else s.put(i % 4 ? 'torch' : 'banner', side * (half + 0.3), 0, 0, { inSolid: true }); },
    crumbs: ['rock', 'snow_drift', 'rubble'],
  },

  // ------------------------------------------------------------ Ein Feuer für die Schaufler: geräumte Bahnen zwischen Bergen von Schnee, unten Wald
  frost_shovels: {
    base: SOLID.cliff,
    land(c, _p, at) { lake(c, at(66, 90), 15, SOLID.forest, 3); lake(c, at(104, 122), 30, SOLID.forest, 4); lake(c, at(12, 140), 22, SOLID.forest, 4); },
    shape: { _: blob(1.8), E: blob(1, 1.02, 1) },
    rooms: {
      S: room('Das unterste Feld', (x) => { hero(x, 'house_ruin', 2.8, { scale: 0.85 }); scenes(x, 2.8, shovelRest); rim(x, 9, ['fence', 'snow_drift', 'tree_pine', null]); }),
      A: room('Holzlager der Schaufler', (x) => { hero(x, 'tree_pine', 0.7, { scale: 2 }); scenes(x, 3, P.woodpile, P.felling); rim(x, 10, ['tree_pine', 'stump', null, 'snow_drift'], 1.1); }),
      K: room('Schlafplatz im Schnee', (x) => { hero(x, 'tent', 1.3, { scale: 1.1 }); scenes(x, 2.4, shovelRest); rim(x, 7, ['snow_drift', null, 'tree_pine']); }),
      B: room('Die frisch geräumte Bahn', (x) => { scenes(x, 2.8, snowHeap, snowHeap); rim(x, 12, ['snow_drift', 'snow_drift', null, 'fence'], 1.4); }, { shape: (x) => { x.mid().paint(7, G.stone, 1.6); } }),
      C: room('Die eingefrorene Scheune', (x) => { hero(x, 'house_ruin', 2.8, { scale: 1.1 }); scenes(x, 3, P.iceBlocks, P.woodpile); rim(x, 11, ['ice_spire', 'snow_drift', null, 'fence']); }, { fires: 0 }),
      E: room('Der Feuerplatz am Hang', (x) => { hero(x, 'house_ruin', 2.8, { scale: 1 }); scenes(x, 3, shovelRest, farmHut); rim(x, 14, ['snow_drift', 'fence', null, 'rock', 'snow_drift'], 1.3); }, { shape: (x) => { x.mid().paint(6.4, G.dirt, 1.6); } }),
    },
    wayside(s, _l, i, side, half) { s.put('snow_drift', side * (half + 0.7), 0, i, { scale: 1.3 + (i % 3) * 0.25, inSolid: true }); if (i % 4 === 1 && side > 0) s.put('lantern', half - 0.5, 1.8); },
  },

  // ------------------------------------------------------------ Eis für den Sommer: gemauerte Gewölbe, blankes Eis, in der Mitte der Brunnenhof
  frost_ice: {
    base: SOLID.cliff, floor: G.stone, route: 'ortho', swept: true,
    land(c, p, at) { band(c, p, SOLID.wall, 4); lake(c, at(64, 48), 8, SOLID.cliff, 2); },
    shape: { _: square(0.98, 0.98, 0.1), X: square(1, 1, 0.42) },
    rooms: {
      S: room('Kellertreppe', (x) => { hero(x, 'house_ruin', 2.8, { scale: 0.75 }); scenes(x, 2.6, C.larder); rim(x, 8, ['barrel', null, 'crate']); }),
      A: room('Die Eiskammer', (x) => { vault(x); scenes(x, 3, iceShelf, iceShelf); rim(x, 10, ['crate', null, 'ice_spire', 'barrel']); }, { shape: (x) => { x.mid().paint(6, G.ice, 1); } }),
      B: room('Gang der Eissäger', (x) => { scenes(x, 2.6, saws, C.larder); rim(x, 9, ['barrel', 'crate', null]); }),
      C: room('Das tropfende Gewölbe', (x) => { hero(x, 'ice_spire', 0.7, { scale: 2.6 }); scenes(x, 2.8, P.iceBlocks, P.spires); rim(x, 11, ['ice_spire', null, 'ice_spire', 'rubble']); }, { shape: (x) => { x.mid().paint(7, G.ice, 1.4); } }),
      D: room('Weinkeller der Königinnen', (x) => { vault(x); scenes(x, 2.6, C.larder, saws); rim(x, 10, ['barrel', 'barrel', null, 'urn']); }),
      E: room('Unter dem Brunnen', (x) => { vault(x); scenes(x, 2.8, iceShelf, P.iceBlocks); rim(x, 10, ['ice_spire', 'crate', null]); }, { shape: (x) => { x.mid().paint(5.4, G.ice, 0.8); } }),
      X: room('Der zugefrorene Brunnenhof', (x) => { hero(x, 'frozen_fountain', 2, { scale: 1.05 }); scenes(x, 3, C.kings); rim(x, 12, ['banner', 'snow_drift', null, 'pillar']); }, { shape: (x) => { x.mid().paint(10, G.ice, 0.8); } }),
    },
    wayside(s, _l, i, side, half) { if (i % 2) s.put(i % 4 === 1 ? 'barrel' : 'crate', side * (half - 0.2), 0, i); else s.put('torch', side * (half + 0.1), 0, 0, { inSolid: true }); },
    crumbs: ['rubble', 'rock'],
  },

  // ------------------------------------------------------------ Schellen für den Schlitten: weite Hundehöfe hinter Zäunen, ringsum Tannen
  frost_bells: {
    base: SOLID.forest,
    land(c, _p, at) { lake(c, at(20, 100), 22, SOLID.cliff, 4); lake(c, at(150, 18), 34, SOLID.cliff, 5); lake(c, at(72, 100), 13, SOLID.cliff, 3); },
    shape: { _: blob(1.2, 1.06, 0.96), A: court(0.98, 0.94, 0.4), C: blob(1, 1, 1), E: court(1, 0.98, 0.44) },
    rooms: {
      S: room('Am Futterplatz', (x) => { hero(x, 'house_ruin', 2.8, { scale: 0.8 }); scenes(x, 2.8, dogHut); rim(x, 9, ['fence', 'snow_drift', null, 'tree_pine']); }),
      A: room('Der große Hundehof', (x) => { hero(x, 'tower_ruin', 2.6, { scale: 0.9 }); scenes(x, 3.2, C.kennel, dogHut); rim(x, 16, ['fence', 'fence', 'snow_drift', 'fence', null]); }, { shape: (x) => { x.mid().paint(6, G.dirt, 2.4); } }),
      B: room('Der Schlittenschuppen', (x) => { hero(x, 'house_ruin', 2.8, { scale: 0.9 }); scenes(x, 2.8, sledRow); rim(x, 10, ['tree_pine', 'snow_drift', null]); }),
      K: room('Bei den vergrabenen Knochen', (x) => { hero(x, 'tree_dead', 0.8, { scale: 1.5 }); scenes(x, 2.2, set([G.dirt, 2.4], ['bones', -0.8, -0.6], ['bones', 0.9, -1, 1], ['skull_pile', 0, -1.8, 0, 0.8])); rim(x, 7, ['snow_drift', 'tree_pine', null]); }),
      C: room('Schlafplatz der Meute', (x) => { hero(x, 'statue', 0.8, { scale: 1.7 }); scenes(x, 3, dogHut, P.pines); rim(x, 13, ['tree_pine', 'snow_drift', null, 'fence'], 1.1); }, { shape: (x) => { x.mid().paint(5.4, G.dirt, 2); } }),
      D: room('Die Übungsbahn', (x) => { scenes(x, 2.8, C.harness, P.buriedSledge); rim(x, 11, ['fence', 'snow_drift', 'fence', null]); }),
      E: room('Hof des Leithundes', (x) => { hero(x, 'house_ruin', 2.8, { scale: 1.1 }); scenes(x, 3.2, sledRow, C.kennel); rim(x, 16, ['fence', 'fence', null, 'snow_drift']); }, { shape: (x) => { x.mid().paint(7, G.dirt, 2.4); } }),
    },
    wayside(s, _l, i, side, half) { if (i % 3 === 2) s.put('tree_pine', side * (half + 1), 0, i, { scale: 1.3, inSolid: true }); else s.put('fence', side * (half - 0.2), 0, Math.PI / 2, { scale: 0.95 }); },
    crumbs: ['bones', 'snow_drift', 'rock'],
  },

  // ------------------------------------------------------------ Der Brückenriese: Steinbrücke über die Schlucht, auf den Pfeilern liegt, was er geworfen hat
  frost_giant: {
    base: SOLID.void, floor: G.snow, route: 'straight',
    land(c, _p, at) { lake(c, at(34, 146), 42, SOLID.cliff, 4); lake(c, at(84, 66), 20, SOLID.cliff, 2); lake(c, at(78, 104), 14, SOLID.cliff, 1); lake(c, at(142, 18), 36, SOLID.cliff, 4); lake(c, at(120, 54), 14, SOLID.cliff, 1); },
    shape: { _: blob(1), B: square(0.9, 0.9, 0.5), D: square(0.9, 0.9, 0.5), E: blob(1.4, 1.02, 1) },
    rooms: {
      S: room('Tallas Kuhweide', (x) => { hero(x, 'house_ruin', 2.8, { scale: 0.85 }); scenes(x, 2.8, set([G.dirt, 2.8], ['cart', -0.8, -1.4, 0.4], ['barrel', 1.8, -1.6], ['fence', 0, 0.8, 0.1])); rim(x, 9, ['fence', 'snow_drift', null, 'tree_pine']); }),
      A: room('Vor der Eisbrücke', (x) => { hero(x, 'ice_spire', 0.7, { scale: 2.8 }); scenes(x, 3, snowballs, tollHouse); rim(x, 12, ['snow_drift', 'rock', null, 'ice_spire'], 1.2); posts(x, x.room.r - 1.2, 4.2, (s) => s.put('statue', 0, 0, 0, { scale: 1.3, tall: true })); }, { shape: (x) => { x.mid(fwd(x)).paint(6.4, G.stone, 1.4, 0, 3); } }),
      B: room('Erster Brückenpfeiler', (x) => { torches(x, 7, 4); scenes(x, 2.4, snowballs); rim(x, 7, ['pillar_broken', null, 'ice_spire']); }, { shape: (x) => { x.mid().paint(9, G.stone, 0.6); } }),
      C: room('Sein Sitzplatz auf der Brücke', (x) => { hero(x, 'statue_broken', 0.9, { scale: 1.8 }); scenes(x, 3, icePile, snowballs); rim(x, 11, ['ice_spire', 'snow_drift', null, 'rock_large']); }, { shape: (x) => { x.mid().paint(9.4, G.stone, 1.2); } }),
      D: room('Zweiter Brückenpfeiler', (x) => { torches(x, 7, 4); scenes(x, 2.4, icePile); rim(x, 7, ['pillar_broken', null, 'snow_drift']); }, { shape: (x) => { x.mid().paint(9, G.stone, 0.6); } }),
      E: room('Die Höhle des Riesen', (x) => { for (const k of [2.9, 2.4]) hero(x, 'ice_spire', 0.7, { scale: k }); scenes(x, 3, snowballs, icePile); rim(x, 14, ['rock_large', 'ice_spire', null, 'snow_drift'], 1.2); }, { shape: (x) => { x.mid().paint(8.6, G.ice, 2.4); } }),
    },
    wayside(s, _l, i, side, half) { if (i % 2) s.put('pillar_broken', side * (half - 0.1), 0, 0, { scale: 0.8 }); else s.put('ice_spire', side * (half + 0.2), 0, 0, { scale: 0.8, inSolid: true, light: false }); },
  },

  // ------------------------------------------------------------ Nacht über dem Pass: Rundweg um eine schwarze Felsnadel
  frost_dark: {
    base: SOLID.cliff, floor: G.snow,
    land(c, _p, at) { lake(c, at(64, 70), 17, SOLID.void, 3); lake(c, at(66, 70), 8, SOLID.cliff, 1); lake(c, at(112, 112), 20, SOLID.forest, 4); lake(c, at(12, 124), 16, SOLID.forest, 3); },
    shape: { _: blob(1.7), B: blob(1.2), E: blob(1.3, 1, 1) },
    rooms: {
      S: room('Die letzte Laterne am Pass', (x) => { hero(x, 'statue', 0.8, { scale: 1.6 }); scenes(x, 2.8, shovelRest); rim(x, 9, ['lantern', 'snow_drift', null, 'tree_pine']); }),
      A: room('Wo der Himmel bröckelt', (x) => { hero(x, 'ice_spire', 0.7, { scale: 2.6 }); scenes(x, 3, blackIce, P.spires); rim(x, 11, ['ice_spire', 'rock', null, 'snow_drift']); }),
      B: room('Hütte der Bergführer', (x) => { hero(x, 'house_ruin', 2.8, { scale: 1 }); scenes(x, 2.8, P.woodpile); rim(x, 10, ['fence', 'snow_drift', null, 'lantern']); }),
      C: room('Das Schattennest', (x) => { hero(x, 'statue_broken', 0.9, { scale: 1.7 }); scenes(x, 3, blackIce, lostWalkers); rim(x, 12, ['rock_large', 'skull_pile', null, 'ice_spire']); }, { shape: (x) => { x.mid().paint(6, G.corrupted, 2.4); } }),
      D: room('Die stehen gebliebenen Wanderer', (x) => { scenes(x, 2.8, lostWalkers, P.lastCamp); rim(x, 10, ['frozen_traveler', 'snow_drift', null, 'rock']); }),
      E: room('Der Riss aus schwarzem Eis', (x) => { for (const k of [2.8, 2.3]) hero(x, 'ice_spire', 0.7, { scale: k }); scenes(x, 3, blackIce, blackIce); rim(x, 12, ['ice_spire', null, 'rock_large', 'snow_drift'], 1.1); }, { fires: 0 }),
    },
    wayside(s, _l, i, side, half) { s.put(i % 3 === 0 ? 'ice_spire' : i % 3 === 1 ? 'rock_large' : 'snow_drift', side * (half + 0.8), 0, i, { scale: 1.1, inSolid: true, light: false }); if (i % 5 === 2 && side < 0) s.put('lantern', -(half - 0.5), 1.8); },
  },

  // ------------------------------------------------------------ Das Burgbuch: Lesesäle aus Holz und Stein, der Schnee ist nur durch die Dächer gefallen
  frost_guestbook: {
    base: SOLID.cliff, floor: G.wood, route: 'ortho', swept: true,
    land(c, p, at) { band(c, p, SOLID.wall, 4); lake(c, at(92, 116), 16, SOLID.void, 3); lake(c, at(52, 40), 20, SOLID.void, 4); },
    shape: { _: square(1, 0.96, 0.08), E: square(0.94, 0.94, 0.4), X: square(1, 1, 0.16) },
    rooms: {
      S: room('Die Garderobe der Burg', (x) => { hero(x, 'statue', 0.8, { scale: 1.5 }); scenes(x, 2.8, P.gifts); rim(x, 9, ['banner', 'crate', null]); }),
      A: room('Der stille Lesesaal', (x) => { hero(x, 'bookshelf', 1, { scale: 1.2 }); scenes(x, 3, readingDesk, shelves); books(13)(x); }, { shape: (x) => { x.mid().paint(5.4, G.tile, 0.4); } }),
      B: room('Regale der Kochbücher', (x) => { scenes(x, 2.8, shelves, C.larder); books(10)(x); }),
      K: room('Die Buchbinderei', (x) => { hero(x, 'bookshelf', 1, { scale: 1.1 }); scenes(x, 2.4, guardroom); rim(x, 7, ['crate', null, 'candles']); }),
      C: room('Der eingeschneite Saal', (x) => { hero(x, 'ice_spire', 0.7, { scale: 2.4 }); scenes(x, 3, shelves, P.iceBlocks); rim(x, 12, ['bookshelf', 'snow_drift', null, 'ice_spire']); }, { fires: 0, shape: (x) => { x.mid().paint(7, G.snow, 2.6); } }),
      D: room('Galerie der Gäste', (x) => { const s = x.mid(fwd(x)); for (const k of [-1, 1]) row(s, 'statue', 3, k * 7.4, -5, k * 7.4, 5, -k * 1.57, { scale: 1.1, tall: true }); scenes(x, 2.6, readingDesk); rim(x, 8, ['banner', null, 'candles']); }),
      E: room('Der Bücherturm', (x) => { hero(x, 'bookshelf', 1, { scale: 1.35 }); scenes(x, 2.8, shelves, readingDesk); books(12, 1.1)(x); }, { shape: (x) => { x.mid().paint(5, G.tile, 0.4); } }),
      X: room('Saal der alten Gäste', (x) => { hero(x, 'statue', 0.8, { scale: 1.7 }); scenes(x, 3, C.feast, C.headTable); rim(x, 13, ['banner', 'frozen_traveler', null, 'pillar']); }, { shape: (x) => { x.mid().paint(7, G.tile, 0.4); } }),
    },
    wayside(s, _l, i, side, half) { if (i % 3 === 1) s.put('bookshelf', side * (half + 0.1), 0, -side * Math.PI / 2, { inSolid: true, scale: 0.9 }); else s.put(i % 3 ? 'candles' : 'banner', side * (half - 0.1), 0, 0, { inSolid: true }); },
    crumbs: ['rubble'],
  },
};
