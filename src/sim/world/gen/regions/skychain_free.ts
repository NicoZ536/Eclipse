/** Abschnitte der freien Aufträge auf der Kette und des Wunsches. Grundrisse: gen/sections/skychain. */
import { G, SOLID, blob, bowl, bunks, court, crag, graves, hero, hole, lake, lay, line, link, room, scenes, set, slag, spares, splits, square, tools, watch, winch, type ChainLook, type RoomCtx } from './skychain_kit';

const dust: ChainLook['crumbs'] = [[['rubble', 'rubble', 'rock'], 0.22, [0.3, 0.6], [G.stone, G.ash, G.dirt]]];
const railing = (s: Parameters<NonNullable<ChainLook['wayside']>>[0], side: number, half: number) => s.put('bridge_rail', side * (half + 0.3), 0, Math.PI / 2, { inSolid: true });

// Rastplatz
const cookout = set([G.wood, 3], ['table', -1.6, -1.4, 0.1], ['garden_bench', 0.8, -1.8, 0], ['barrel', 2.6, -1.4], ['firewood', -3.2, -0.4, 0.3]);
const awning = set([G.wood, 3], ['tent', 0, -1.6, 0, 0.9], ['fur_rug', -2, 0.2, 0.4], ['fur_rug', 1.8, 0.3, -0.3], ['lantern', 3, -0.8]);
// Schlafsäle
const beds = set([G.wood, 3], ['bunk', -1.8, -1.8, 0], ['bunk', 1.2, -1.8, 0], ['candles', 3, -1], ['urn', -3.4, -0.6]);
const locker = set([G.wood, 2.8], ['weapon_rack', -1.4, -1.8], ['crate', 0.8, -1.6, 0.2], ['crate', 1.9, -1.2, 0.6, 0.8], ['cloth_line', -2.8, -0.2, 0.8, 0.8]);
// Schattenseite
const blackIron = set([G.corrupted, 3], ['chain_link', 0, -1.8, 0.3], ['crystal_violet', -2, -1.2, 0, 0.8], ['crystal_violet', 2.2, -1.4, 1, 0.6], ['skull_pile', 0.8, 0.2, 0, 0.7]);
const lightless = set([G.stone, 2.8], ['lantern', -1.6, -1.6, 0.3], ['lantern', 0.6, -1.9, -0.4], ['bones', 2, -0.8], ['banner_torn', 3, -1.4]);
// Nietenlager
const kegs = set([G.stone, 3], ['barrel', -2.2, -1.8], ['barrel', -1.1, -2], ['barrel', 0, -1.8], ['crate', 1.6, -1.8, 0.1], ['crate', 2.7, -1.4, 0.5], ['sacks', -3.2, -0.6]);
const scales = set([G.tile, 2.8], ['table', 0, -1.4, 0], ['crate', -2, -1.4, 0.2, 0.9], ['cask', 2.8, -1.4, 0.4, 0.7]);
// Wurmgang
const gnawed = set([G.dirt, 3], ['chain_link', -1.4, -1.6, 0.8, 0.8], ['chain_link', 1.2, -1.9, 2, 0.6], ['rubble', 2.6, -0.8], ['rubble', -2.8, -0.4, 1, 0.8]);
const nestOfRings = set([G.ash, 3], ['obsidian', 0, -2, 0.3, 0.9], ['chain_link', -2, -1, 1.2, 0.7], ['chain_link', 2.1, -1.1, 0.4, 0.7], ['bones', 0.2, 0]);
// Windkanzeln
const lampRack = set([G.wood, 2.8], ['weapon_rack', 0, -1.8], ['lantern', -1.6, -1.2, 0.2], ['lantern', 1.6, -1.2, -0.2], ['barrel', 2.9, -0.6]);
const windmast = set([G.stone, 2.8], ['mast', 0, -1.8, 0, 0.8], ['banner_torn', -1.8, -1.2, 0.3], ['crate', 2, -1, 0.4]);
const cliffs = (x: RoomCtx, lo = 0.88, hi = 1.12) => lay(x, crag(x.c, x.room, x.room.r * lo, x.room.r * hi), G.stone, 0.3);

export const FREE: Record<string, ChainLook> = {
  // ------------------------------------------------------------ Ein Rastplatz für alle: Holzplatten, Zelte, in der Mitte die Feuerstelle
  chain_break: {
    base: SOLID.void, floor: G.wood, way: { half: 3.2, ground: G.stone, rough: 0.1, trail: G.wood }, mottle: [[G.wood, G.dirt, 6, 0.72]],
    shape: { _: bowl(SOLID.void, 0), E: bowl(SOLID.void, 0) },
    rooms: {
      S: room('Der alte Aufzug', (x) => { hero(x, 'gearwork', 1.2, { scale: 1.2 }); scenes(x, 2.4, winch); line(x, 8, 0.8, ['crate', 'lantern', null]); }),
      A: room('Das Kohlenbrett', (x) => { hero(x, 'crane', 1.6, { scale: 0.9 }); scenes(x, 2.8, cookout, tools); line(x, 10, 0.8, ['firewood', 'barrel', null]); }),
      K: room('Das Zelt der Nachtschicht', (x) => { hero(x, 'tent', 1.3, { scale: 1 }); scenes(x, 2, awning); line(x, 6, 0.7, ['lantern', null]); }),
      B: room('Das windige Glied', (x) => { scenes(x, 2.6, spares, watch); line(x, 11, 0.9, ['banner_torn', null, 'chain_pillar', null]); }, { rings: 4, shape: (x) => { x.mid().paint(20, G.stone); link(x); } }),
      C: room('Der umgewehte Unterstand', (x) => { hero(x, 'sail_tent', 1.4, { scale: 0.9 }); scenes(x, 3, awning, cookout); line(x, 11, 0.8, ['crate', null, 'barrel']); }),
      E: room('Der erste Rastplatz', (x) => { hero(x, 'bell_frame', 1.4, { scale: 1.1 }); scenes(x, 3.2, awning, cookout); line(x, 14, 0.9, ['lantern', null, 'crate', null]); }, { shape: (x) => { x.mid().paint(6, G.stone, 0.3); x.mid().paint(3, G.ash, 0.5); } }),
    },
    wayside(s, _l, i, side, half) { if (i % 2 === 0) railing(s, side, half); else if (side > 0 && i % 4 === 1) s.put('lantern', half - 0.3, 0, 0, { light: false }); },
    rims: [[SOLID.void, ['crate', 'chain_pillar'], 0.05]], crumbs: [[['log', 'rubble'], 0.16, [0.25, 0.4], [G.wood]]],
  },
  // ------------------------------------------------------------ An die Werkbank gekettet: schmale Holzsäle voller Betten, in denen keiner liegt
  chain_crew: {
    base: SOLID.void, floor: G.wood, way: { half: 3.2, ground: G.wood, rough: 0, trail: G.tile },
    land(c, _p, at) { for (const [x, z, r] of [[30, 66, 17], [84, 40, 18], [134, 62, 18]] as const) lake(c, at(x, z), r, SOLID.wall, 0.4); },
    shape: { _: square(1, 0.94, 0.08), B: bowl(SOLID.void, 0), D: bowl(SOLID.void, 0), X: court(1, 0.96, 0.24) },
    rooms: {
      S: room('Der Waschplatz', (x) => { hero(x, 'well', 1, { scale: 1.2 }); scenes(x, 2.4, locker); line(x, 8, 0.8, ['barrel', 'cloth_line', null]); }),
      A: room('Schlafsaal der Frühschicht', (x) => { hero(x, 'bunk', 1, { scale: 1.2 }); scenes(x, 2.8, beds, locker); line(x, 10, 0.8, ['bunk', null, 'crate']); }),
      B: room('Der kurze Weg zur Arbeit', (x) => { scenes(x, 2.4, spares); line(x, 9, 0.9, ['chain_pillar', null, 'lantern']); }, { rings: 3, shape: (x) => { x.mid().paint(20, G.stone); link(x, 0.3, 0.94); } }),
      C: room('Schlafsaal der Nachtschicht', (x) => { hero(x, 'bunk', 1, { scale: 1.2 }); scenes(x, 3, beds, beds); line(x, 11, 0.8, ['bunk', 'candles', null]); }),
      D: room('Der Pausenbalkon', (x) => { scenes(x, 2.4, cookout); line(x, 9, 0.9, ['lantern', null, 'chain_pillar']); }, { rings: 3, shape: (x) => { x.mid().paint(20, G.stone); link(x, 0.24, 0.96); } }),
      E: room('Die Werkbänke', (x) => { hero(x, 'cold_forge', 1.3, { scale: 1.2 }); scenes(x, 3, tools, tools); line(x, 11, 0.8, ['weapon_rack', 'barrel', null]); }, { shape: (x) => { x.mid().paint(6, G.ash, 1); } }),
      X: room('Das Tor zur Freiheit', (x) => { hero(x, 'gearwork', 1.2, { scale: 1.5 }); scenes(x, 2.8, winch); line(x, 12, 0.8, ['chain_pillar', null, 'crate']); }, { rings: 4, shape: (x) => { x.mid().paint(8, G.stone, 0.2); } }),
    },
    wayside(s, _l, i, side, half) { if (i % 2) railing(s, side, half); },
    rims: [[SOLID.wall, ['crate', 'barrel'], 0.08], [SOLID.void, ['chain_pillar'], 0.05]], crumbs: [[['log', 'bones'], 0.14, [0.25, 0.4], [G.wood]]],
  },
  // ------------------------------------------------------------ Die Rückseite des Mondscheins: schwarzes Eisen, violettes Licht, kein Geländer
  chain_night: {
    base: SOLID.void, floor: G.stone, way: { half: 3, ground: G.stone, rough: 0.6, trail: G.corrupted }, mottle: [[G.stone, G.corrupted, 6, 0.62]],
    shape: { _: bowl(SOLID.void, 0), B: blob(1.2), E: blob(1.4) },
    rooms: {
      S: room('Die letzte helle Laterne', (x) => { hero(x, 'chain_pillar', 0.7, { scale: 1.6 }); scenes(x, 2.4, spares); line(x, 8, 0.8, ['lantern', null, 'rubble']); }, { shape: (x) => link(x, 0.2, 0.96) }),
      A: room('Das Glied ohne Schatten', (x) => { hero(x, 'eclipse_shard', 1, { scale: 1 }); scenes(x, 3, blackIron, lightless); line(x, 11, 0.9, ['crystal_violet', null, 'rubble', null]); }, { shape: (x) => { link(x, 0.26, 0.96); x.mid().paint(5, G.corrupted, 1.6); } }),
      K: room('Der blinde Fleck', (x) => { hero(x, 'crystal_violet', 0.7, { scale: 1.8 }); scenes(x, 2, lightless); line(x, 6, 0.7, ['bones', null]); }),
      B: room('Das Lager der Lampenwärter', (x) => { hero(x, 'tent', 1.3, { scale: 1 }); scenes(x, 2.6, lightless, bunks); line(x, 9, 0.8, ['lantern', null, 'crate']); }),
      C: room('Das ausgehöhlte Glied', (x) => { scenes(x, 3, blackIron, slag); line(x, 12, 0.9, ['chain_pillar', null, 'crystal_violet', null]); }, { core: 3.4, shape: (x) => { link(x, 0.3, 0.98); hole(x, 1.1); } }),
      D: room('Der Friedhof der Lampen', (x) => { hero(x, 'statue_broken', 0.9, { scale: 1.4 }); scenes(x, 2.6, graves, lightless); line(x, 10, 0.9, ['lantern', 'rubble', null]); }, { rings: 4, shape: (x) => { cliffs(x); } }),
      E: room('Wo die Nacht an der Kette zieht', (x) => { hero(x, 'eclipse_shard', 1, { scale: 1.3 }); scenes(x, 3, blackIron, blackIron); line(x, 11, 0.9, ['crystal_violet', null, 'chain_pillar', null]); }, { shape: (x) => { x.mid().paint(7, G.corrupted, 2); } }),
    },
    wayside(s, _l, i, side, half) { if (i % 3 === 0) s.put('crystal_violet', side * (half + 0.4), 0, i, { scale: 0.6, inSolid: true, ...(i % 6 ? { light: false as const } : {}) }); },
    rims: [[SOLID.void, ['rubble', 'chain_pillar'], 0.06]], crumbs: dust,
  },
  // ------------------------------------------------------------ Corvins Nieten: rechteckige Lagerplatten im Raster, Fässer in Reih und Glied
  chain_rivets: {
    base: SOLID.void, floor: G.stone, way: { half: 3.4, ground: G.tile, rough: 0, trail: G.stone }, mottle: [[G.stone, G.dirt, 6, 0.74]],
    shape: { _: square(0.98, 0.98, 0.04), X: square(1, 1, 0.12) },
    rooms: {
      S: room('Die Warenannahme', (x) => { hero(x, 'crane', 1.6, { scale: 0.95 }); scenes(x, 2.4, scales); line(x, 8, 0.8, ['crate', 'barrel', null]); }),
      A: room('Regal für große Nieten', (x) => { hero(x, 'cask', 1.3, { scale: 1 }); scenes(x, 2.8, kegs, scales); line(x, 11, 0.8, ['barrel', 'crate', null, 'barrel']); }, { shape: (x) => { x.mid().paint(5, G.tile, 0.1); } }),
      B: room('Der Rollgang', (x) => { scenes(x, 2.4, kegs); line(x, 9, 0.8, ['chain_pillar', null, 'barrel']); }, { rings: 3 }),
      C: room('Regal für kleine Nieten', (x) => { hero(x, 'cask', 1.3, { scale: 0.9 }); scenes(x, 2.8, kegs, tools); line(x, 11, 0.8, ['crate', 'crate', null]); }, { shape: (x) => { x.mid().paint(5, G.tile, 0.1); } }),
      D: room('Das leere Fach', (x) => { scenes(x, 2.4, spares, winch); line(x, 9, 0.8, ['chain_pillar', null, 'crate', null]); }, { rings: 3 }),
      E: room('Der goldene Ausschuss', (x) => { hero(x, 'gearwork', 1.2, { scale: 1.3 }); scenes(x, 2.8, scales, kegs); line(x, 11, 0.8, ['barrel', null, 'crate']); }, { shape: (x) => { x.mid().paint(4.4, G.ember, 0.4); x.mid().paint(3.6, G.tile, 0.2); } }),
      X: room('Der Lastenhof', (x) => { hero(x, 'crane', 1.6, { scale: 1.1 }); scenes(x, 3, kegs, winch); line(x, 13, 0.8, ['barrel', null, 'chain_pillar', null]); }, { shape: (x) => { x.mid().paint(8.6, G.tile, 0.1); } }),
    },
    wayside(s, _l, i, side, half) { if (i % 2 === 0) railing(s, side, half); else if (i % 4 === 1) s.put('barrel', side * (half - 0.5), 0); },
    rims: [[SOLID.void, ['crate', 'barrel'], 0.05]], crumbs: dust,
  },
  // ------------------------------------------------------------ Der Ringfresser: angefressene Glieder, Löcher im Boden, Schlacke
  chain_worm: {
    base: SOLID.void, floor: G.dirt, way: { half: 3.2, ground: G.stone, rough: 1, trail: G.dirt }, mottle: [[G.dirt, G.ash, 5, 0.6]],
    shape: { _: blob(1.8), S: bowl(SOLID.void, 0), E: blob(1.5, 1.02, 1) },
    rooms: {
      S: room('Das Schild „Hier fehlen Ringe“', (x) => { hero(x, 'chain_pillar', 0.7, { scale: 1.6 }); scenes(x, 2.4, tools); line(x, 8, 0.8, ['lantern', 'rubble', null]); }, { shape: (x) => { x.mid().paint(20, G.stone); link(x, 0.2, 0.96); } }),
      A: room('Das angeknabberte Glied', (x) => { hero(x, 'chain_pillar', 0.7, { scale: 1.9 }); scenes(x, 3, gnawed, spares); line(x, 11, 0.8, ['rubble', null, 'chain_pillar', null]); }, { shape: (x) => { splits(x, 3, 3.4); } }),
      B: room('Der enge Fraßgang', (x) => { scenes(x, 2.6, gnawed); line(x, 9, 0.8, ['rock', 'rubble', null]); }, { rings: 2 }),
      C: room('Die Höhle aus Eisen', (x) => { hero(x, 'giant_ribs', 2, { scale: 0.7 }); scenes(x, 3, nestOfRings, slag); line(x, 11, 0.8, ['obsidian', 'rubble', null], 0.8); }, { shape: (x) => { x.mid().paint(6.4, G.ash, 2); } }),
      D: room('Der leere Werkzeugkarren', (x) => { hero(x, 'cart', 1.2, { scale: 1.1 }); scenes(x, 2.6, tools); line(x, 9, 0.8, ['crate', null, 'rubble']); }),
      E: room('Das Nest des Ringfressers', (x) => { hero(x, 'giant_ribs', 2, { scale: 0.9 }); scenes(x, 3.2, nestOfRings, gnawed); line(x, 14, 0.8, ['obsidian', 'chain_link', null, 'rubble'], 0.7); }, { shape: (x) => { x.mid().paint(8.6, G.ash, 2.2); } }),
    },
    wayside(s, _l, i, side, half) { if (i % 3 !== 2) s.put(i % 3 ? 'rubble' : 'rock', side * (half + 0.4), 0, i, { inSolid: true }); },
    rims: [[SOLID.void, ['rock', 'rubble'], 0.1]], crumbs: dust,
  },
  // ------------------------------------------------------------ Laternen für ganz oben: schroffe Kanzeln, Masten und zerrissene Fahnen
  chain_lanterns: {
    base: SOLID.void, floor: G.stone, way: { half: 2.9, ground: G.stone, rough: 0.3, trail: G.tile }, mottle: [[G.stone, G.moss, 7, 0.68]],
    shape: { _: blob(1.3), A: bowl(SOLID.void, 0), C: bowl(SOLID.void, 0), E: bowl(SOLID.void, 0) },
    rooms: {
      S: room('Der Steg der Laternenträger', (x) => { hero(x, 'mast', 0.8, { scale: 1 }); scenes(x, 2.4, lampRack); line(x, 8, 0.8, ['lantern', null, 'crate']); }),
      A: room('Die untere Windkanzel', (x) => { hero(x, 'mast', 0.8, { scale: 1.3 }); scenes(x, 3, windmast, lampRack); line(x, 11, 0.9, ['banner_torn', null, 'rubble', null]); }, { shape: (x) => { cliffs(x); x.mid().paint(5, G.wood, 0.3); } }),
      B: room('Die Seilbrücke', (x) => { scenes(x, 2.6, watch, windmast); line(x, 10, 0.9, ['banner', null, 'chain_pillar', null]); }, { rings: 4, shape: (x) => { link(x, 0.34, 0.88); } }),
      K: room('Das Vogelnest', (x) => { hero(x, 'haystack', 1.1, { scale: 1 }); scenes(x, 2, lampRack); line(x, 6, 0.7, ['rubble', null]); }),
      C: room('Die mittlere Windkanzel', (x) => { hero(x, 'mast', 0.8, { scale: 1.4 }); scenes(x, 3, windmast, watch); line(x, 11, 0.9, ['banner_torn', null, 'chain_pillar', null]); }, { shape: (x) => { cliffs(x, 0.86, 1.14); x.mid().paint(5, G.wood, 0.3); } }),
      D: room('Das schaukelnde Glied', (x) => { scenes(x, 2.6, spares); line(x, 11, 0.9, ['chain_pillar', null, null, 'lantern']); }, { rings: 4, shape: (x) => { link(x, 0.3, 0.92); } }),
      E: room('Die höchste Windkanzel', (x) => { hero(x, 'mast', 0.8, { scale: 1.6 }); scenes(x, 3.2, windmast, lampRack); line(x, 14, 0.9, ['banner', null, 'banner_torn', null]); }, { rings: 3, shape: (x) => { cliffs(x, 0.92, 1.1); x.mid().paint(7, G.wood, 0.3); } }),
    },
    wayside(s, _l, i, side, half) { if (i % 3 === 0) s.put('banner_torn', side * (half + 0.3), 0, 0, { inSolid: true }); else if (i % 3 === 1) railing(s, side, half); },
    rims: [[SOLID.void, ['rubble'], 0.08]], crumbs: dust,
  },
};
