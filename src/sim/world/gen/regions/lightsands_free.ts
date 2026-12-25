/** Räume der freien Aufträge und des Wunsches im Wüstenkapitel. Grundrisse unter denselben Kennungen und Raumzeichen in gen/sections/lightsands.ts. */
import type { SandLook } from './lightsands_kit';
import { G, L, P, SOLID, arch, bowl, court, fwd, hero, lake, posts, rim, room, row, scenes, set, square, sunSpot, type Scene } from './lightsands_kit';

// Dörfer
const yard = set([G.path, 3], ['table', -1.4, -1.6, 0.1, 0.9], ['urn', 0.4, -2], ['urn', 1, -1.6, 0, 0.8], ['fur_rug', -1.2, 0, 0.3], ['fence', 3, -1.4, -0.5], ['brass_lamp', -3, -1.6]);
const toys = set([G.path, 2.8], ['swing', 0, -2], ['urn', 2.2, -0.8, 0, 0.7], ['log', -2.4, -0.6, 0.9, 0.7, 0]);
const hut: Scene = (s) => { if (!s.put('house_ruin', 0, -2.4, 0, { scale: 0.8 })) s.put('wall_ruin', 0, -2.2); s.put('sand_drift', -2.4, -0.6, 0.4, { scale: 0.9 }); s.put('urn', 2.6, -0.8); };
// Linsenmauer
const rack = set([G.tile, 3], ['blind_mirror', -2, -2, 0.1, 1], ['blind_mirror', 0, -2.3, 0, 1.2], ['blind_mirror', 2, -2, -0.1, 1], ['barrel', 3.2, -0.6], ['urn', -3, -0.4]);
const polish = set([G.slab, 3], ['table', -0.6, -1.6, 0.1], ['barrel', 1.8, -2], ['urn', 2.6, -1.2], ['cloth_line', -0.4, -3, 0, 0.8]);
// Brunnen
const troughs = set([G.dirt, 3], ['log', -1.4, -1.6, 0.1, 0.9, 0], ['log', 1.6, -1.8, -0.1, 0.9, 0], ['urn', 0, -2.6], ['urn', 0.6, -2.2, 0, 0.8], ['bones', -3, -0.6, 0.4]);
const family = set([G.path, 3.2], ['cart', -1.8, -2, 0.4], ['dune_tent', 1.8, -2.2, -0.2, 0.9], ['straw_mat', 0, -0.4, 0.2], ['crate', 3.4, -0.8, 0.3], ['urn', -3.4, -0.6]);
const givenUpCamp = set([G.path, 3], ['dune_tent', -1.6, -2, 0.2], ['straw_mat', 1.2, -1.2, 0.6], ['straw_mat', 2.6, -2, -0.3], ['urn', 0, -2.4, 0.4, 0.9], ['bones', 0.4, 0.2]);
// Stadt
const alley = set([G.slab, 3], ['wall_ruin', -1.6, -2.4, 0, 0.9, 0], ['pillar_broken', 1.2, -2.4], ['crate', 2.6, -1.4, 0.3], ['urn', -3, -1], ['sand_drift', 0.4, -0.8, 0, 0.9]);
const links = set([G.stone, 3.2], ['chain_link', -1.8, -1.8, 0.5], ['chain_link', 1.4, -2.2, -0.6, 1.1], ['rubble', 3, -1], ['chain_pillar', -3.4, -0.8, 0, 0.8]);
// Lampental
const poles: Scene = (s) => { for (const k of [-1, 0, 1]) s.put('brass_lamp', k * 1.9, -2 - (k ? 0 : 0.7), 0, { light: false, scale: 1.15 }); s.put('urn', 1, -0.6, 0, { scale: 0.8 }); s.put('bones', -1.4, -0.2, 0.6); };
const cocoon = set([G.dirt, 3], ['giant_ribs', 0, -2, 0.2, 0.8], ['skull_pile', 2.4, -0.8, 0, 0.8], ['brass_lamp', -2.4, -1, 0.6, 0.9], ['straw_mat', -0.8, 0, 0.7]);
// Hafen
const pier: Scene = (s) => { L.floor(s, 2, 3.2, G.wood, -1.2); for (const k of [-1, 1]) for (const z of [-3.6, -1.4]) s.put('mooring', k * 2.3, z); s.put('crate', 0.6, -2.4, 0.3); s.put('barrel', -0.8, -2.8); };
const freight = set([G.wood, 3.2], ['crate', -1.8, -2.2, 0.1], ['crate', -0.6, -2.4, 0.3], ['crate', -1.2, -1.2, 0.7, 0.8], ['sacks', 1.6, -2], ['anchor', 3.2, -0.9, -0.4], ['nets', -3.4, -0.6, 0.3]);
// Senke
const hollow = set([G.corrupted, 3], ['rock_large', -1.6, -2.2], ['skull_pile', 1.2, -1.8], ['bones', 2.6, -0.6, 0.5], ['brass_lamp', -3.2, -0.8, 0.8, 0.9]);
const lostRest: Scene = (s) => { s.paint(3, G.dirt, 1, 0, -1); s.put('dune_tent', -1.4, -2, 0.2); s.put('campfire', 1.2, -1, 0, { light: false, variant: 1 }); s.put('brass_lamp', 2.8, -1.8, 0.4, { light: false }); s.put('bones', 0.6, 0.2, 0.7); };
// Tempel der Maler
const paints = set([G.tile, 3], ['easel', -1.8, -1.6, 0.3], ['easel', 0.4, -2.2, -0.1], ['urn', 1.8, -1.4], ['urn', 2.4, -0.9, 0, 0.8], ['urn', 2, -2.2, 0, 1.2], ['table', -3.2, -0.6, 0.5, 0.8]);
const painted: Scene = (s) => { L.floor(s, 3.6, 1.8, G.tile, -1.8); s.put('statue', -2, -2.2, 0.1, { scale: 1.2 }); s.put('statue', 2, -2.2, -0.1, { scale: 1.2 }); s.put('obelisk', 0, -2.8, 0, { scale: 1 }); s.put('candles', 0, -1); };

export const FREE: Record<string, SandLook> = {
  // ------------------------------------------------------------ Licht für sieben Dörfer: runde Lehmplätze um einen trockenen Teich
  sands_village: {
    land(c) { lake(c, { x: 76, z: 56 }, 20, SOLID.ruin, 2.4); lake(c, { x: 74, z: 58 }, 11, SOLID.cliff, 2); lake(c, { x: 144, z: 76 }, 9, SOLID.cliff, 2); },
    rooms: {
      S: room('Der letzte Wegweiser zum Dorf', (x) => { hero(x, 'dead_palm', 0.5, { scale: 1.7 }); scenes(x, 2.4, P.wagon); rim(x, 9, ['fence', 'rock', null]); }),
      A: room('Das Dorf der Weber', (x) => { hero(x, 'house_ruin', 2.8, { scale: 0.9 }); scenes(x, 3, yard, hut); rim(x, 12, ['fence', 'urn', null, 'brass_lamp']); }, { mark: sunSpot, shape: (x) => { x.mid().paint(5.6, G.path, 1.4); } }),
      K: room('Der leere Hühnerhof', (x) => { scenes(x, 2.4, toys, yard); rim(x, 9, ['fence', 'fence', null]); }),
      B: room('Am trockenen Teich', (x) => { scenes(x, 2.8, P.boat, P.grove); rim(x, 10, ['rock', null, 'dead_palm']); }, { shape: (x) => { x.mid().paint(5, G.dirt, 1.8); } }),
      C: room('Der Dorfplatz', (x) => { hero(x, 'dune_tent', 1.5, { scale: 1.3 }); scenes(x, 3, P.stall, toys); rim(x, 13, ['urn', 'crate', null, 'brass_lamp']); }, { mark: sunSpot, shape: (x) => { L.paved(x, 0.76, G.slab, 1.4); } }),
      E: room('Platz der drei Brunnen', (x) => { hero(x, 'house_ruin', 2.8, { scale: 1 }); scenes(x, 3, hut, P.tents); rim(x, 14, ['urn', 'fence', null, 'barrel']); }, { mark: sunSpot, shape: (x) => { L.paved(x, 0.8, G.slab, 1.4); } }),
    },
    wayside(s, l, i, side, half) { if (l.a.slot === 'start' && i < 2) return; if (i % 3 === 0) s.put('fence', side * (half + 0.3), 0, 1.57, { inSolid: true }); else if (i % 6 === 2 && side > 0) s.put('brass_lamp', half + 0.1, 0); else if (i % 3 === 1) s.put('urn', side * (half + 0.4), 0.4, 0, { scale: 0.8, inSolid: true }); },
  },
  // ------------------------------------------------------------ Tarik putzt Spiegel: Höfe an einer hohen Mauer, in der die Linsen hingen
  sands_polish: {
    base: SOLID.ruin, route: 'ortho', bare: true,
    land(c, p) { L.channels(c, p); lake(c, { x: 86, z: 116 }, 14, SOLID.forest, 2); lake(c, { x: 22, z: 74 }, 11, SOLID.forest, 2); },
    shape: { S: court(0.96, 0.9, 0.3, 0.6), A: square(1.02, 0.9, 0.2), B: square(0.9, 1.06, 0.2), C: square(1.02, 0.92, 0.2), E: square(0.96, 1, 0.3), X: square(1, 0.96, 0.35) },
    rooms: {
      S: room('Tariks Werkzeugzelt', (x) => { hero(x, 'dune_tent', 1.5, { scale: 1.1 }); scenes(x, 2.4, P.lampBench); rim(x, 9, ['brass_lamp', 'crate', null]); }),
      A: room('Der versunkene Linsenhof', (x) => { hero(x, 'wall_ruin', 1.2, { scale: 1.3, variant: 0 }); scenes(x, 3, rack, polish); rim(x, 12, ['pillar', 'urn', null, 'rubble']); }, { crank: false, shape: (x) => { L.paved(x, 0.8, G.slab, 1.4); } }),
      B: room('Treppe zwischen den Mauern', (x) => { scenes(x, 2.6, P.columns, rack); rim(x, 10, ['pillar', null, 'pillar_broken']); }, { shape: (x) => { L.paved(x, 0.8, G.stone, 1); } }),
      C: room('Der glühende Hof', (x) => { hero(x, 'obelisk', 0.7, { scale: 1.8 }); scenes(x, 3, rack, P.fallenMirror); rim(x, 13, ['pillar', 'blind_mirror', null, 'urn']); }, { stones: 2, shape: (x) => { L.paved(x, 0.86, G.tile, 0.8); } }),
      E: room('Nesrins alte Putzkammer', (x) => { hero(x, 'archive_shelf', 0.9, { scale: 1.1 }); scenes(x, 3, polish, P.jars); rim(x, 13, ['barrel', 'crate', null, 'urn']); }, { shape: (x) => { L.paved(x, 0.8, G.slab, 1); } }),
      X: room('Das Zelt der Lampenmacher am Turmweg', (x) => { hero(x, 'dune_tent', 1.5, { scale: 1.4 }); P.lampRing(x, 8, x.room.r * 0.8, 1); scenes(x, 3, P.tents, P.lampBench); rim(x, 11, ['urn', 'brass_lamp', null]); }, { shape: (x) => { x.mid().paint(5.6, G.path, 1.2); } }),
    },
    wayside(s, _l, i, side, half) { if (i % 2 === 0) s.put(i % 4 ? 'pillar' : 'blind_mirror', side * (half + 0.2), 0, -side * 1.57, { inSolid: true }); else if (i % 4 === 1 && side > 0) s.put('brass_lamp', half, 0); },
  },
  // ------------------------------------------------------------ Wasser für die Reisenden: ein Kessel aus Fels, es geht in Kehren hinunter
  sands_well: {
    base: SOLID.cliff,
    land(c) { lake(c, { x: 78, z: 76 }, 11, SOLID.void, 2); lake(c, { x: 30, z: 20 }, 14, SOLID.forest, 3); lake(c, { x: 116, z: 40 }, 13, SOLID.forest, 3); },
    shape: { E: bowl(SOLID.wall, 2) },
    rooms: {
      S: room('Rast der drei Familien', (x) => { hero(x, 'dune_tent', 1.5, { scale: 1.2 }); scenes(x, 2.4, family); rim(x, 9, ['urn', 'crate', null]); }),
      A: room('Der Schakalbau', (x) => { hero(x, 'giant_skull', 2, { scale: 0.8 }); scenes(x, 3, P.ribs, cocoon); rim(x, 12, ['bones', 'rock', null, 'rock_large']); }, { shape: (x) => { x.mid().paint(5, G.dirt, 1.6); } }),
      B: room('Kehre über dem Abgrund', (x) => { scenes(x, 2.6, P.grove, troughs); rim(x, 10, ['rock', 'rock_large', null]); }),
      K: room('Die leere Tränke', (x) => { scenes(x, 2.2, troughs); rim(x, 8, ['rock', null, 'urn']); }),
      C: room('Lager der Durstigen', (x) => { hero(x, 'dead_palm', 0.5, { scale: 2 }); scenes(x, 3, givenUpCamp, troughs); rim(x, 13, ['rock', 'urn', null, 'bones']); }, { shape: (x) => { L.tongues(x, 1, SOLID.cliff, 0.7); } }),
      E: room('Der tiefe Brunnenhof', (x) => { P.arcade(x, 0, x.room.r * 0.84, 5); scenes(x, 3.4, family, P.jars); rim(x, 14, ['urn', 'barrel', null]); }, { shape: (x) => { L.paved(x, 0.86, G.slab, 1); x.mid().paint(4, G.tile, 0.3); } }),
    },
    wayside(s, _l, i, side, half) { if (i % 2) s.put('rock', side * (half + 0.7), 0, i, { scale: 1.1, inSolid: true }); else if (i % 4 === 0 && side > 0) s.put('brass_lamp', half, 0); else s.put('rock_large', side * (half + 1.4), 0, i, { inSolid: true, scale: 0.8 }); },
  },
  // ------------------------------------------------------------ Reste der Kette: Gassen, Tore und Plätze, bis zu den Fenstern im Sand
  sands_chains: {
    base: SOLID.wall, route: 'ortho', bare: true,
    land(c) { lake(c, { x: 50, z: 48 }, 11, SOLID.ruin, 2); lake(c, { x: 112, z: 72 }, 12, SOLID.ruin, 2); lake(c, { x: 120, z: 12 }, 14, SOLID.forest, 3); lake(c, { x: 20, z: 104 }, 10, SOLID.forest, 2); },
    shape: { _: square(1, 0.94, 0.12), S: court(0.96, 0.9, 0.2), X: square(1, 1, 0.3), E: square(1.04, 0.96, 0.3) },
    rooms: {
      S: room('Das halbe Stadttor', (x) => { arch(x, 8.6, 1.4); scenes(x, 2.4, alley); rim(x, 9, ['pillar_broken', 'rubble', null]); }),
      A: room('Platz des ersten Kettenstücks', (x) => { hero(x, 'tower_ruin', 2.6, { scale: 0.95 }); scenes(x, 3, links, alley); rim(x, 13, ['pillar', 'rubble', null, 'urn']); }, { stones: 2, shape: (x) => { L.paved(x, 0.82, G.slab, 1.4); } }),
      C: room('Der Hof der drei Särge', (x) => { hero(x, 'statue', 0.8, { scale: 1.8 }); scenes(x, 3, P.tombs, links); rim(x, 13, ['urn', 'pillar', null, 'brass_lamp']); }, { shape: (x) => { L.paved(x, 0.8, G.tile, 1); } }),
      D: room('Die Gasse der Händler', (x) => { scenes(x, 2.6, P.stall, alley); rim(x, 10, ['crate', 'urn', null]); }, { shape: (x) => { L.paved(x, 0.8, G.slab, 1.6); } }),
      E: room('Der Platz der glühenden Glieder', (x) => { hero(x, 'cold_forge', 1.4, { scale: 1.1 }); scenes(x, 3, links, links); rim(x, 13, ['chain_link', 'rubble', null, 'pillar_broken']); }, { shape: (x) => { L.paved(x, 0.8, G.stone, 1.2); } }),
      X: room('Das Südtor der Stadt', (x) => { hero(x, 'gatehouse', 2.6, { scale: 0.85 }); posts(x, 6, 4, (s) => s.put('brass_lamp', 0, 0)); scenes(x, 3, P.house); rim(x, 11, ['pillar', 'rubble', null]); }, { shape: (x) => { L.paved(x, 0.8, G.slab, 1.4); } }),
    },
    wayside(s, _l, i, side, half) { if (i % 3 === 0) s.put('wall_ruin', side * (half + 0.7), 0, 1.57, { variant: 0, scale: 0.8, inSolid: true }); else if (i % 3 === 1) s.put(side > 0 ? 'urn' : 'pillar_broken', side * (half + 0.2), 0, 0, { inSolid: true }); },
  },
  // ------------------------------------------------------------ Der Lampenfresser: ein Tal voller Lampenpfähle, die alle aus sind
  sands_moth: {
    land(c) { lake(c, { x: 116, z: 104 }, 20, SOLID.cliff, 3); lake(c, { x: 24, z: 72 }, 15, SOLID.cliff, 3); lake(c, { x: 90, z: 14 }, 10, SOLID.cliff, 2); },
    rooms: {
      S: room('Die einzige brennende Lampe', (x) => { P.threshold(x); }, { shape: (x) => { x.mid().paint(4, G.path, 1.4); } }),
      A: room('Der leer getrunkene Rastplatz', (x) => { hero(x, 'dune_tent', 1.5, { scale: 1.1 }); scenes(x, 3, poles, P.caravan); rim(x, 13, ['brass_lamp', 'rock', null, 'urn'], 0.95); }, { shape: (x) => { x.mid().paint(5.4, G.path, 1.6); } }),
      B: room('Allee der Lampenpfähle', (x) => { const s = x.mid(fwd(x)); for (const k of [-1, 1]) row(s, 'brass_lamp', 4, k * 6.6, -6.6, k * 6.6, 6.6, 0, { light: false, scale: 1.2 }); scenes(x, 2.4, poles); rim(x, 9, ['rock', null, 'bones']); }, { stones: 2 }),
      C: room('Der staubige Windbruch', (x) => { hero(x, 'dead_palm', 0.5, { scale: 2.1 }); scenes(x, 3, P.grove, cocoon); rim(x, 13, ['dead_palm', 'stump', null, 'rock']); }, { shape: (x) => { L.tongues(x, 2); } }),
      D: room('Die Spur aus Öl', (x) => { scenes(x, 2.6, P.jars, poles); rim(x, 10, ['urn', null, 'barrel', 'rock']); }),
      E: room('Das Nest des Lampenfressers', (x) => { hero(x, 'giant_ribs', 1.8, { scale: 1.2 }); scenes(x, 3.2, cocoon, poles, cocoon); rim(x, 15, ['rock_large', 'brass_lamp', null, 'skull_pile', 'rock']); }, { shape: (x) => { L.form(x, L.windblown(x, 1.04, undefined, 0.08), G.sand, SOLID.cliff, 1); x.mid().paint(6, G.dirt, 1.8); } }),
    },
    wayside(s, l, i, side, half) { if (l.a.slot === 'start') { if (i % 2 === 0) s.put('brass_lamp', side * (half + 0.1), 0); return; } if (i % 2 === 0) s.put('brass_lamp', side * (half + 0.2), 0, 0, { light: false }); else if (i % 4 === 1) s.put(side > 0 ? 'rock' : 'bones', side * (half + 0.5), 0, 0, { inSolid: true }); },
  },
  // ------------------------------------------------------------ Die Händler ohne Lampe: Stege, Schiffe und Kräne auf trockenem Grund
  sands_traders: {
    base: SOLID.ruin,
    land(c) { lake(c, { x: 44, z: 42 }, 15, SOLID.forest, 3); lake(c, { x: 90, z: 62 }, 9, SOLID.cliff, 2); lake(c, { x: 84, z: 14 }, 12, SOLID.forest, 3); lake(c, { x: 146, z: 90 }, 9, SOLID.cliff, 2); },
    shape: { _: court(1.02, 0.92, 0.35, 0.8), S: court(0.96, 0.92, 0.3, 0.6) },
    rooms: {
      S: room('Die Hafentreppe', (x) => { hero(x, 'stairs', 1.8, { scale: 0.9 }); scenes(x, 2.4, freight); rim(x, 9, ['mooring', 'crate', null]); }),
      A: room('Der Käfigsteg', (x) => { hero(x, 'crane', 1.6); scenes(x, 3, pier, freight); rim(x, 13, ['mooring', 'barrel', null, 'net_rack']); }, { shape: (x) => { x.mid().paint(5, G.dirt, 2); } }),
      B: room('Zwischen den Kielen', (x) => { hero(x, 'ship_rib', 1.6, { scale: 0.9 }); scenes(x, 2.6, P.boat); rim(x, 10, ['mooring', 'driftwood', null, 'bones']); }, { shape: (x) => { x.mid().paint(5, G.dirt, 1.8); } }),
      C: room('Unter dem umgestürzten Mast', (x) => { hero(x, 'boat_wreck', 2, { scale: 1.2 }); scenes(x, 3, freight, pier); rim(x, 13, ['mooring', 'crate', null, 'net_rack']); }, { shape: (x) => { x.mid().paint(5.4, G.dirt, 1.6); } }),
      E: room('Das Trockendock der Wachen', (x) => { hero(x, 'boat_wreck', 2, { scale: 1.1, turn: 0.8 }); scenes(x, 3, P.depot, P.boat); rim(x, 13, ['fence', 'mooring', null, 'barrel']); }, { shape: (x) => { x.mid().paint(6, G.dirt, 1.6); } }),
      X: room('Die alte Mole', (x) => { hero(x, 'tower_ruin', 2.6, { scale: 0.85 }); scenes(x, 3, pier, P.house); rim(x, 12, ['mooring', 'driftwood', null, 'barrel']); }, { shape: (x) => { L.paved(x, 0.8, G.slab, 1.4); } }),
    },
    wayside(s, _l, i, side, half) { if (i % 2 === 0) s.put('mooring', side * (half + 0.1), 0); else if (i % 4 === 1) s.put(side > 0 ? 'driftwood' : 'barrel', side * (half + 0.5), 0, 0.6, { inSolid: true }); },
  },
  // ------------------------------------------------------------ Dunkler als dunkel: rund um ein Loch, in das kein Licht fällt
  sands_dark: {
    base: SOLID.cliff, bare: true,
    land(c) { lake(c, { x: 74, z: 62 }, 21, SOLID.void, 3); lake(c, { x: 136, z: 104 }, 10, SOLID.forest, 2); lake(c, { x: 12, z: 116 }, 10, SOLID.forest, 2); },
    rooms: {
      S: room('Das Tor zur Senke', (x) => { arch(x, 9, 1.3, 'arch_broken'); scenes(x, 2.4, lostRest); rim(x, 9, ['rock', 'rubble', null]); }),
      A: room('Das Knochenfeld', (x) => { hero(x, 'giant_skull', 2, { scale: 0.9 }); scenes(x, 3, hollow, P.ribs); rim(x, 12, ['skull_pile', 'rock', null, 'bones']); }, { shape: (x) => { x.mid().paint(5, G.corrupted, 1.8); } }),
      B: room('Letztes Lager der Lampenlosen', (x) => { scenes(x, 2.6, lostRest, P.graves); rim(x, 10, ['rock', 'rock_large', null]); }),
      C: room('Unter der rutschenden Wand', (x) => { hero(x, 'monolith', 0.8, { scale: 1.6 }); scenes(x, 3, hollow, hollow); rim(x, 14, ['rock_large', 'rock', null, 'rubble']); }, { stones: 2, shape: (x) => { L.tongues(x, 1, SOLID.cliff, 0.7); } }),
      D: room('Der Grat über dem Loch', (x) => { scenes(x, 2.6, P.grove, lostRest); rim(x, 10, ['rock', null, 'dead_palm']); }),
      E: room('Die vier schwarzen Löcher', (x) => { hero(x, 'buried_colossus', 2.3, { scale: 0.9 }); scenes(x, 3, hollow, P.colossus); rim(x, 14, ['rock', 'skull_pile', null, 'rock_large']); }, { shape: (x) => { x.mid().paint(6, G.corrupted, 1.8); } }),
    },
    wayside(s, _l, i, side, half) { if (i % 2) s.put('rock_large', side * (half + 1.3), 0, i, { inSolid: true, scale: 0.8 }); else if (i % 4 === 0) s.put('bones', side * (half + 0.3), 0, i); else if (side > 0) s.put('brass_lamp', half, 0, 0, { light: false }); },
  },
  // ------------------------------------------------------------ Drei Farben für Jorid: bemalte Höfe, Säulen und Treppen
  sands_colors: {
    base: SOLID.wall, floor: G.sand, route: 'ortho', bare: true,
    land(c) { lake(c, { x: 80, z: 88 }, 11, SOLID.ruin, 1.6); lake(c, { x: 126, z: 76 }, 15, SOLID.forest, 3); lake(c, { x: 16, z: 124 }, 13, SOLID.forest, 3); },
    shape: { _: square(0.98, 0.98, 0.15), S: court(0.94, 0.94, 0.3, 0.5), E: square(1.02, 0.96, 0.5) },
    rooms: {
      S: room('Der bemalte Torweg', (x) => { arch(x, 8.6, 1.4); scenes(x, 2.4, painted); rim(x, 9, ['pillar', 'urn', null]); }, { shape: (x) => { L.paved(x, 0.76, G.tile, 1); } }),
      A: room('Der Hof der Sonnenuhren', (x) => { hero(x, 'statue_giant', 1.6, { scale: 0.8 }); scenes(x, 3, painted, paints); rim(x, 13, ['pillar', 'urn', null, 'brass_lamp']); }, { shape: (x) => { L.paved(x, 0.86, G.tile, 0.8); } }),
      B: room('Der Säulengang der Maler', (x) => { P.arcade(x, 0, x.room.r * 0.74, 3.6); scenes(x, 2.4, paints); }, { stones: 2, shape: (x) => { L.paved(x, 0.86, G.tile, 0.8); } }),
      C: room('Die Farbküche', (x) => { hero(x, 'glass_kiln', 1.8, { scale: 0.9 }); scenes(x, 3, paints, P.jars); rim(x, 13, ['urn', 'barrel', null, 'crate']); }, { shape: (x) => { L.paved(x, 0.82, G.slab, 1); } }),
      K: room('Die Schlafkammer des Malers', (x) => { scenes(x, 2.4, P.clerk, paints); rim(x, 9, ['urn', null, 'pillar']); }, { shape: (x) => { L.paved(x, 0.7, G.tile, 0.8); } }),
      E: room('Der Saal mit dem bemalten Dach', (x) => { P.arcade(x, 0, x.room.r * 0.76, 4.4); scenes(x, 3, painted, paints); rim(x, 12, ['brass_lamp', null, 'urn']); }, { stones: 2, shape: (x) => { L.paved(x, 0.92, G.tile, 0.6); } }),
    },
    wayside(s, _l, i, side, half) { if (i % 2 === 0) s.put(i % 4 ? 'pillar_broken' : 'pillar', side * (half + 0.2), 0, 0, { inSolid: true }); else if (i % 4 === 1 && side > 0) s.put('urn', half + 0.1, 0.2); },
  },
};
