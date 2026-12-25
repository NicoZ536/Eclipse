/** Räume der freien Aufträge des Kapitels in der Unterstadt und des Wunschs. Grundrisse unter denselben Kennungen und Raumzeichen in gen/sections/undercity.ts. */
import { G, SOLID, U, blob, bowl, court, fwd, hero, lake, rim, room, row, scenes, set, square, type CellarLook } from './undercity_kit';

// Schatzsucher
const mapTable = set([G.dirt, 3], ['table', 0, -1.8, 0.1], ['book_pile', 1.6, -1.6, 0.4, 0.8], ['lantern', -1.8, -1.2], ['weapon_rack', -3, -1.8, 0.3, 0.9], ['crate', 2.8, -0.8, 0.5, 0.8]);
const deadEnd = set([G.dirt, 3.2], ['prop_beam', 0, -2.8], ['dug_earth', -2, -1.8, 0.3, 1.2], ['dug_earth', 2.2, -1.9, 1.2], ['ore_cart', 0.4, -0.8, 0.4, 0.8], ['rock', -3.4, -0.8, 0.4]);
const campBed = set([G.dirt, 2.8], ['tent', 0, -1.8, 0, 0.85], ['fur_rug', -2, 0, 0.4], ['campfire', 1.8, -0.4], ['urn', 3, -1.4]);
// Akten
const stacks = set([G.wood, 3.2], ['archive_shelf', -1.8, -2.5, 0], ['archive_shelf', 1.8, -2.5, 0], ['book_pile', -3.3, -1, 0.4], ['book_pile', 0, -0.8, 1.1, 0.8], ['lectern', 3.2, -0.9, -0.4]);
const copyDesk = set([G.wood, 3], ['drafting_table', -1.4, -1.8, 0.1], ['drafting_table', 1.5, -1.8, -0.1], ['book_pile', 3, -1, 0.6], ['candles', 0, -2.8], ['stump', -1.2, -0.3, 0, 0.7]);
const cookieStore = set([G.tile, 3], ['bookshelf', 0, -2.6, 0, 0.9], ['crate', -1.9, -2, 0.1], ['crate', -2.7, -1.2, 0.4, 0.8], ['urn', 1.9, -1.8], ['urn', 2.6, -1.1, 0, 0.8]);
// Türenviertel
const porch = set([G.stone, 3], ['cellar_door', 0, -2.6, 0, 1.1, 1], ['urn', -1.8, -1.6], ['garden_bench', 2.4, -1.4, -0.4, 0.9], ['fur_rug', 0, -1, 0]);
const locksmith = set([G.wood, 3], ['table', -1.2, -1.8, 0.1], ['weapon_rack', 1.4, -2.3, 0], ['gearwork', 3.2, -1.2, -0.5, 0.7], ['crate', -3.2, -1, 0.3, 0.8]);
const oilJars = set([G.tile, 3], ['urn', -1.8, -2.2], ['urn', -0.9, -2.5], ['urn', 0, -2.2, 0, 0.9], ['barrel', 1.6, -2.2], ['crate', 2.8, -1.4, 0.3, 0.8]);
// Morsche Stollen
const gap = set([G.dirt, 3.2], ['rubble', -1.4, -2, 0.3, 1.3], ['rubble', 1.6, -2.4, 1.1, 1.2], ['log', 0.2, -0.8, 0.5, 0.9, 0], ['rock', 3, -1, 0.4], ['roots', -3.2, -2.4]);
const timber = set([G.wood, 3], ['log', -1.6, -2, 0.05, 0.9, 0], ['log', -1.5, -1.1, 0.1, 0.9, 0], ['log', 1.6, -2.1, -0.05, 0.9, 0], ['prop_beam', 3.4, -1.8, 0.6, 1, 1]);
// Kerzenwand
const burnt = set([G.corrupted, 3], ['candle_wall', -1.6, -2.4, 0.1], ['candle_wall', 1.6, -2.4, -0.1, 1, 1], ['gravestone', 0, -1.4, 0, 0.9], ['urn', 3, -1], ['bones', -2.8, -0.6, 0.4, 0.8]);
const mourners = set([G.stone, 3], ['garden_bench', -1.6, -1.6, 0.1], ['garden_bench', 1.6, -1.6, -0.1], ['statue', 0, -2.8, 0, 0.9], ['candles', 0, -0.6, 0, 0.8]);
// Familie Lindner
const parlour = set([G.wood, 3.2], ['table', 0, -1.9, 0], ['garden_bench', -2, -1.8, 1.4, 0.8], ['garden_bench', 2, -1.8, -1.4, 0.8], ['fur_rug', 0, -0.2, 0.1], ['bookshelf', 3.6, -2.6, -0.5, 0.85]);
const nursery = set([G.wood, 3], ['child_bed', -1.8, -2, 0.1], ['child_bed', 0.2, -2.2, 0], ['blocks', 2.2, -1.4, 0.4, 0.8], ['stump', -0.6, -0.4, 0, 0.6], ['cloth_line', 3.4, -0.8, 0.8, 0.7]);
const kitchen = set([G.tile, 3], ['hearth', 0, -2.8, 0, 0.9], ['table', -2.2, -1.2, 0.4, 0.9], ['barrel', 2.4, -2.2], ['urn', 3, -1.2], ['firewood', 1.4, -0.8, 0.4, 0.7]);
const grandpa = set([G.wood, 3], ['bunk', -1.6, -2, 0], ['garden_bench', 1.4, -1.8, 0, 0.9], ['book_pile', 3, -1.2, 0.4, 0.8], ['candles', 0.2, -2.8], ['urn', -3.2, -0.8]);
// Glockenturm
const droppings = set([G.stone, 3], ['bones', -1.4, -1.6, 0.4, 0.9], ['bones', 1.6, -1.8, 1.4, 0.8], ['straw_mat', 0, -0.8, 0.3], ['rubble', 3, -1.4], ['rubble', -3.2, -1.2, 0.5, 0.8]);
const ropes = set([G.wood, 3], ['bell_rope', -1.4, -2, 0], ['bell_rope', 1.4, -2, 0], ['crate', 3, -1.2, 0.3, 0.8], ['lectern', -3, -1, 0.4, 0.9]);
const spareBells = set([G.tile, 3], ['bell_frame', 0, -2.4, 0, 0.8], ['chain_link', -2.6, -1.2, 0.6, 0.6], ['table', 2.8, -1.4, -0.4, 0.9]);
// Schlosskammern
const vault = set([G.tile, 3], ['gearwork', 0, -2.3, 0, 1], ['pillar', -2.8, -2.2], ['pillar', 2.8, -2.2], ['crate', -1.6, -0.6, 0.3, 0.8], ['urn', 1.8, -0.6]);
const drawings = set([G.wood, 3], ['drafting_table', 0, -1.9, 0], ['archive_shelf', -2.8, -2.5, 0.1, 0.9], ['book_pile', 2, -1.4, 0.5], ['anvil', 3.2, -0.8, -0.4, 0.8]);
const chains = set([G.stone, 3], ['chain_pillar', -1.8, -2, 0.1, 0.9], ['chain_pillar', 1.8, -2, -0.1, 0.9], ['chain_link', 0, -1, 0.4, 0.7], ['barrel', 3.4, -1, 0, 0.9]);

export const FREE: Record<string, CellarLook> = {
  // ------------------------------------------------------------ Dreimal dieselbe Karte: frisch gegrabene Löcher, überall Schaufeln
  cellar_seekers: {
    floor: G.dirt, land(c) { lake(c, { x: 58, z: 72 }, 8, SOLID.water, 1.4); lake(c, { x: 118, z: 84 }, 18, SOLID.void, 2); },
    shape: { _: blob(1.9), K: blob(1), S: blob(1.4) },
    rooms: {
      S: room('Das Zelt der drei Schatzsucher', (x) => { hero(x, 'tent', 1.3, { scale: 1.1 }); scenes(x, 2.4, mapTable); rim(x, 9, ['dug_earth', 'crate', null]); }, { shape: (x) => { x.mid().paint(4.8, G.moss, 1.4); } }),
      A: room('Der Stollen „Hier graben“', (x) => { hero(x, 'rock_large', 1.2, { scale: 1.5 }); scenes(x, 3, deadEnd, U.digging); rim(x, 12, ['dug_earth', 'prop_beam', null, 'rock']); }, { quiet: G.moss, shape: (x) => { x.mid().paint(4.4, G.stone, 1.4); } }),
      K: room('Die geplünderte Truhenkammer', (x) => { scenes(x, 2.2, mapTable); rim(x, 7, ['rock', 'dug_earth', null]); }),
      B: room('Der Gang mit den falschen Pfeilen', (x) => { scenes(x, 2.6, U.tally, U.props); rim(x, 10, ['chalk_wall', 'prop_beam', null, 'rock']); }, { shape: (x) => { x.mid().paint(5, G.stone, 1.6); } }),
      C: room('Das Lager der Käfigwärter', (x) => { hero(x, 'tent', 1.3, { scale: 1.2 }); scenes(x, 3, campBed, mapTable); rim(x, 13, ['crate', 'rock', null, 'dug_earth']); }, { quiet: G.moss, shape: (x) => { x.mid().paint(6, G.stone, 1.4); } }),
      E: room('Der tiefe Schacht', (x) => { hero(x, 'crane', 1.6, { scale: 1 }); scenes(x, 3, deadEnd, timber); rim(x, 13, ['prop_beam', 'rubble', null, 'dug_earth']); }, { quiet: G.moss, shape: (x) => { x.mid().paint(6, G.stone, 1.4); } }),
      X: room('Die Stelle mit dem Kreuz', (x) => { hero(x, 'rock_large', 1.2, { scale: 1.6 }); scenes(x, 2.8, deadEnd, U.digging); rim(x, 12, ['dug_earth', 'rock', null, 'dug_earth']); }, { bells: 2, shape: (x) => { x.mid().paint(5, G.stone, 1); } }),
    },
    wayside(s, _l, i, side, half) { if (i % 4 === 0) s.put('prop_beam', side * (half + 0.3), 0, -side * 1.57, { inSolid: true, variant: (i >> 2) % 3 }); else if (i % 4 === 1) s.put('dug_earth', side * (half + 0.2), 0, i, { inSolid: true, scale: 0.9 }); else if (i % 4 === 2 && side > 0) s.put('lantern', half, 0); },
  },
  // ------------------------------------------------------------ Akten, Akten, Akten: Regale bis zur Decke, Holzdielen, rechte Winkel
  cellar_files: {
    base: SOLID.wall, floor: G.wood, shape: { _: square(0.98, 0.98, 0.04), S: square(1, 1, 0.2), X: square(1.02, 0.98, 0.06) },
    land(c) { lake(c, { x: 82, z: 104 }, 22, SOLID.cliff, 1.8); lake(c, { x: 22, z: 34 }, 16, SOLID.cliff, 1.6); },
    rooms: {
      S: room('Der Schalter für Anfragen', (x) => { hero(x, 'archive_shelf', 0.9, { scale: 1.1 }); scenes(x, 2.4, copyDesk); rim(x, 9, ['crate', 'book_pile', null]); }, { shape: (x) => { x.mid().paint(4.6, G.moss, 1); } }),
      A: room('Die Abteilung Beschwerden', (x) => { hero(x, 'archive_shelf', 0.9, { scale: 1.2 }); scenes(x, 3, stacks, copyDesk); rim(x, 12, ['archive_shelf', 'pillar', null, 'book_pile'], 0.95); }, { quiet: G.dirt }),
      B: room('Der Flur der Laufburschen', (x) => { scenes(x, 2.6, stacks); rim(x, 10, ['pillar', 'crate', null, 'book_pile']); }, { shape: (x) => { x.mid().paint(6, G.tile, 0.2); } }),
      C: room('Der Lesesaal voller Nester', (x) => { hero(x, 'bookshelf', 0.9, { scale: 1.3 }); scenes(x, 3.2, stacks, U.larder); rim(x, 13, ['bookshelf', 'pillar', null, 'rubble'], 0.95); }, { quiet: G.dirt, shape: (x) => { x.mid().paint(5, G.tile, 0.2); } }),
      E: room('Die Nachtwache des Archivs', (x) => { hero(x, 'archive_shelf', 0.9, { scale: 1.2 }); scenes(x, 3, cookieStore, copyDesk); rim(x, 13, ['archive_shelf', 'candle_wall', null, 'crate'], 0.95); }, { soft: 6.2, quiet: G.moss, bells: 1 }),
      X: room('Die Poststelle der Ratsherren', (x) => { hero(x, 'gearwork', 1.2, { scale: 1.2 }); scenes(x, 3, cookieStore, stacks); rim(x, 14, ['pillar', 'book_pile', null, 'crate', 'banner']); }, { bells: 2, shape: (x) => { x.mid().paint(7.6, G.tile, 0.2); } }),
    },
    wayside(s, _l, i, side, half) { if (i % 2 === 0) s.put('archive_shelf', side * (half + 0.4), 0, -side * 1.57, { inSolid: true, scale: 0.9 }); else if (i % 4 === 1 && side > 0) s.put('candle_wall', half + 0.1, 0, -1.57, { inSolid: true }); },
  },
  // ------------------------------------------------------------ Drei Türen quietschen: ein Hof mit Brunnen, ringsum Haustüren und Vorgärten aus Moos
  cellar_hinges: {
    base: SOLID.wall, shape: { _: court(0.98, 0.94, 0.26), S: blob(1), E: bowl(SOLID.wall, 2) },
    land(c) { lake(c, { x: 66, z: 72 }, 18, SOLID.water, 1.4); },
    rooms: {
      S: room('Der Laden für Türklinken', (x) => { hero(x, 'cellar_door', 1.2, { scale: 1.2 }); scenes(x, 2.4, locksmith); rim(x, 9, ['crate', 'pillar', null]); }, { shape: (x) => { x.mid().paint(4.6, G.moss, 1.2); } }),
      A: room('Vor der dicken Eichentür', (x) => { hero(x, 'cellar_door', 1.2, { scale: 1.4 }); scenes(x, 3, porch, oilJars); rim(x, 12, ['barrel', 'pillar', null, 'urn']); }, { shape: (x) => { x.mid().paint(8, G.tile, 0.3); } }),
      B: room('Der Hinterhof der Glaser', (x) => { scenes(x, 2.6, porch, locksmith); rim(x, 10, ['cellar_door', null, 'crate', 'candle_wall']); }, { quiet: G.dirt }),
      C: room('Unter dem Riss in der Decke', (x) => { hero(x, 'rock_large', 1.2, { scale: 1.4 }); scenes(x, 3, U.caveIn, porch); rim(x, 13, ['prop_beam', 'rubble', null, 'pillar']); }, { quiet: G.moss, shape: (x) => { x.mid().paint(7, G.stone, 0.6); } }),
      D: room('Die Treppe zur Waschfrau', (x) => { hero(x, 'stairs', 1.3, { scale: 0.85 }); scenes(x, 2.4, U.laundry); rim(x, 9, ['barrel', 'pillar', null]); }, { quiet: G.dirt }),
      E: room('Der Platz der drei Nachbarn', (x) => { hero(x, 'well', 1, { scale: 1.3 }); scenes(x, 3.2, porch, porch, porch); rim(x, 15, ['pillar', 'candle_wall', null, 'garden_bench']); }, { shape: (x) => { x.mid().paint(11, G.tile, 0.3); x.mid().paint(4, G.moss, 0.6); } }),
    },
    wayside(s, _l, i, side, half) { if (i % 3 === 0) s.put('cellar_door', side * (half + 0.3), 0, -side * 1.57, { inSolid: true, variant: 1 }); else if (i % 3 === 1 && side > 0) s.put('urn', half - 0.1, 0); else if (i % 6 === 2) s.put('torch', side * (half + 0.1), 0, -side * 1.57, { inSolid: true }); },
  },
  // ------------------------------------------------------------ Der Balkendieb: Höhlen, in denen die Decke schon halb unten liegt
  cellar_beams: {
    floor: G.stone, shape: { _: blob(2.1), D: blob(1), S: blob(1.4), E: blob(1.8, 1.04, 1) },
    land(c) { lake(c, { x: 76, z: 86 }, 15, SOLID.void, 2); lake(c, { x: 104, z: 22 }, 12, SOLID.water, 1.6); },
    rooms: {
      S: room('Das Schild „Nicht anlehnen“', (x) => { hero(x, 'prop_beam', 0.6, { scale: 1.6 }); scenes(x, 2.4, timber); rim(x, 9, ['prop_beam', 'rock', null]); }, { shape: (x) => { x.mid().paint(4.8, G.moss, 1.4); } }),
      A: room('Die Halle ohne Stützen', (x) => { hero(x, 'rock_large', 1.2, { scale: 1.7 }); scenes(x, 3, gap, gap); rim(x, 13, ['rubble', 'rock', null, 'roots']); }, { quiet: G.dirt }),
      B: room('Das Holzlager der Gräber', (x) => { scenes(x, 2.6, timber, U.props); rim(x, 10, ['log', 'prop_beam', null, 'rock'], 0.95); }, { quiet: G.dirt, shape: (x) => { x.mid().paint(5, G.wood, 1); } }),
      C: room('Der Stollen hinter der Bretterwand', (x) => { hero(x, 'giant_ribs', 2, { scale: 0.7 }); scenes(x, 3, U.digging, gap); rim(x, 13, ['prop_beam', 'dug_earth', null, 'rock']); }, { quiet: G.moss, shape: (x) => { x.mid().paint(6, G.dirt, 2); } }),
      D: room('Die letzte trockene Nische', (x) => { scenes(x, 2.2, campBed); rim(x, 9, ['rock', 'roots', null]); }, { shape: (x) => { x.mid().paint(4.6, G.moss, 1.2); } }),
      E: room('Die Höhle des Balkendiebs', (x) => { hero(x, 'buried_colossus', 2, { scale: 0.8 }); scenes(x, 3.2, timber, gap, timber); rim(x, 16, ['prop_beam', 'rubble', null, 'log', 'rock']); }, { quiet: G.dirt, shape: (x) => { x.mid().paint(7, G.dirt, 2); } }),
    },
  },
  // ------------------------------------------------------------ Wo keine Kerze brennt: schwarzer Boden, erloschene Kerzen, dazwischen Gräber
  cellar_dark: {
    base: SOLID.wall, shape: { _: bowl(SOLID.wall, 1.6), S: blob(1.1), B: court(1, 0.92, 0.2), K: blob(0.8) },
    land(c) { lake(c, { x: 58, z: 66 }, 16, SOLID.void, 1.6); },
    rooms: {
      S: room('Die letzte brennende Kerze', (x) => { hero(x, 'statue', 0.8, { scale: 1.4 }); scenes(x, 2.4, mourners); rim(x, 9, ['candle_wall', 'gravestone', null]); }, { shape: (x) => { x.mid().paint(4.8, G.moss, 1.2); } }),
      A: room('Die Gruft der Kerzenzieher', (x) => { hero(x, 'coffin', 1, { scale: 1.3 }); scenes(x, 3, burnt, U.candles); rim(x, 12, ['candle_wall', 'gravestone', null, 'pillar']); }, { quiet: G.dirt, shape: (x) => { x.mid().paint(6, G.corrupted, 1.4); } }),
      B: room('Der Gang der Namen', (x) => { const s = x.mid(fwd(x)); for (const k of [-1, 1]) row(s, 'candle_wall', 3, k * 6.4, -5, k * 6.4, 5, -k * 1.57); scenes(x, 2.4, mourners); rim(x, 9, ['gravestone', null, 'chalk_wall']); }, { quiet: G.dirt }),
      C: room('Der Riss unter dem Altar', (x) => { hero(x, 'altar', 1.1, { scale: 1.3 }); scenes(x, 3, burnt, burnt); rim(x, 13, ['candle_wall', 'pillar_broken', null, 'urn']); }, { shape: (x) => { x.mid().paint(7, G.corrupted, 1.6); } }),
      K: room('Die Wachskammer', (x) => { scenes(x, 2.2, U.larder); rim(x, 7, ['candles', 'crate', null]); }),
      E: room('Die Wand der hundert Kerzen', (x) => { hero(x, 'statue_giant', 1.6, { scale: 0.8 }); scenes(x, 3, burnt, U.candles, burnt); rim(x, 15, ['candle_wall', 'candle_wall', null, 'gravestone']); }, { quiet: G.dirt, shape: (x) => { x.mid().paint(7.4, G.corrupted, 1.6); } }),
    },
    wayside(s, _l, i, side, half) { if (i % 2 === 0) s.put('candle_wall', side * (half + 0.2), 0, -side * 1.57, { inSolid: true }); else if (i % 4 === 1 && side > 0) s.put('gravestone', half + 0.2, 0, -1.57, { scale: 0.8 }); },
  },
  // ------------------------------------------------------------ Besuch für Familie Lindner: warme Holzböden, Teppiche, zu viele Stühle
  cellar_family: {
    base: SOLID.wall, floor: G.wood, shape: { _: square(0.98, 0.94, 0.12), S: square(1, 0.96, 0.24), X: court(1.02, 0.96, 0.2) },
    land(c) { lake(c, { x: 66, z: 102 }, 14, SOLID.cliff, 1.4); lake(c, { x: 34, z: 34 }, 20, SOLID.cliff, 1.8); },
    rooms: {
      S: room('Die Fußmatte der Lindners', (x) => { hero(x, 'cellar_door', 1.2, { scale: 1.2 }); scenes(x, 2.4, porch); rim(x, 9, ['urn', 'crate', null]); }, { shape: (x) => { x.mid().paint(4.6, G.moss, 1); } }),
      A: room('Der Flur der Tanten', (x) => { hero(x, 'bookshelf', 0.9, { scale: 1.2 }); scenes(x, 3, porch, parlour); rim(x, 12, ['cellar_door', 'urn', null, 'pillar']); }, { quiet: G.dirt, shape: (x) => { x.mid().paint(5, G.tile, 0.2); } }),
      B: room('Die Speisekammer', (x) => { scenes(x, 2.6, U.larder, kitchen); rim(x, 10, ['barrel', 'crate', null, 'sacks']); }, { shape: (x) => { x.mid().paint(6, G.tile, 0.3); } }),
      C: room('Großvaters Stube', (x) => { hero(x, 'hearth', 1.3, { scale: 1.1 }); scenes(x, 3, parlour, grandpa); rim(x, 13, ['bookshelf', 'urn', null, 'pillar'], 0.95); }, { quiet: G.moss }),
      E: room('Das Zimmer der Vettern', (x) => { hero(x, 'child_bed', 0.9, { scale: 1.3 }); scenes(x, 3, nursery, parlour); rim(x, 13, ['child_bed', 'crate', null, 'candle_wall'], 0.95); }, { quiet: G.dirt }),
      X: room('Die gute Stube', (x) => { hero(x, 'hearth', 1.3, { scale: 1.3 }); const s = x.mid(fwd(x)); s.put('long_table', -7, 0, 1.57, { scale: 0.9 }); scenes(x, 3, parlour, kitchen); rim(x, 14, ['pillar', 'garden_bench', null, 'candle_wall']); }, { bells: 2, shape: (x) => { x.mid().paint(6, G.tile, 0.3); } }),
    },
    wayside(s, _l, i, side, half) { if (i % 3 === 0) s.put('cellar_door', side * (half + 0.3), 0, -side * 1.57, { inSolid: true, variant: 1 }); else if (i % 3 === 1) s.put(side > 0 ? 'urn' : 'candle_wall', side * (half + 0.1), 0, -side * 1.57, { inSolid: true }); },
  },
  // ------------------------------------------------------------ Fledermäuse in den Glocken: runde Schächte, in denen die Glocken bis zum Boden hängen
  cellar_bats: {
    shape: { _: bowl(SOLID.wall, 2.2), D: blob(1.2), S: blob(1.1) }, land(c) { lake(c, { x: 70, z: 88 }, 22, SOLID.void, 2); },
    rooms: {
      S: room('Der Seilboden des Glöckners', (x) => { hero(x, 'bell_rope', 0.6, { scale: 1.4 }); scenes(x, 2.4, ropes); rim(x, 9, ['crate', 'pillar', null]); }, { shape: (x) => { x.mid().paint(4.8, G.moss, 1.2); } }),
      A: room('Die Glocke für die Nacht', (x) => { hero(x, 'bell_frame', 1.4, { scale: 1.2 }); scenes(x, 3, droppings, spareBells); rim(x, 13, ['pillar', 'rubble', null, 'bones'], 0.95); }, { quiet: G.dirt, shape: (x) => { x.mid().paint(5.4, G.tile, 0.2); } }),
      C: room('Die Glocke für den Sturm', (x) => { hero(x, 'tower_ruin', 2.4, { scale: 0.8 }); scenes(x, 3, U.caveIn, droppings); rim(x, 13, ['prop_beam', 'rubble', null, 'pillar_broken']); }, { quiet: G.moss, shape: (x) => { x.mid().paint(6, G.stone, 0.8); } }),
      D: room('Die eingefallene Wendeltreppe', (x) => { hero(x, 'stairs', 1.4, { scale: 0.9 }); scenes(x, 2.6, droppings); rim(x, 10, ['rubble', 'rock', null, 'pillar_broken']); }, { quiet: G.dirt }),
      E: room('Die Glocke für die Hochzeit', (x) => { hero(x, 'bell_frame', 1.4, { scale: 1.2 }); scenes(x, 3, ropes, spareBells); rim(x, 13, ['pillar', 'candle_wall', null, 'banner_torn']); }, { quiet: G.dirt, shape: (x) => { x.mid().paint(6.6, G.wood, 0.2); } }),
      X: room('Die Halle unter dem Geläut', (x) => { hero(x, 'bell_frame', 1.4, { scale: 1.3 }); scenes(x, 3, spareBells, droppings); rim(x, 14, ['pillar', 'rubble', null, 'bones', 'pillar']); }, { bells: 2, shape: (x) => { x.mid().paint(8, G.tile, 0.3); } }),
    },
  },
  // ------------------------------------------------------------ Urgroßvaters Schlösser: Tresorräume hintereinander, Zahnräder in jeder Wand
  cellar_locks: {
    base: SOLID.wall, floor: G.tile, shape: { _: court(1, 0.96, 0.18), S: square(1, 0.96, 0.2), E: square(0.98, 0.98, 0.3), X: square(1.02, 0.96, 0.14) },
    land(c) { lake(c, { x: 56, z: 34 }, 14, SOLID.cliff, 1.6); lake(c, { x: 110, z: 84 }, 13, SOLID.cliff, 1.6); },
    rooms: {
      S: room('Das Schaufenster der Schlosserei', (x) => { hero(x, 'gearwork', 1.2, { scale: 1.1 }); scenes(x, 2.4, drawings); rim(x, 9, ['chain_pillar', 'crate', null], 0.9); }, { shape: (x) => { x.mid().paint(4.6, G.moss, 1); } }),
      A: room('Das Schloss mit drei Riegeln', (x) => { hero(x, 'gearwork', 1.2, { scale: 1.3 }); scenes(x, 3, vault, chains); rim(x, 12, ['pillar', 'chain_pillar', null, 'crate'], 0.95); }, { quiet: G.dirt }),
      B: room('Der Gang der Probeschlüssel', (x) => { scenes(x, 2.6, drawings, chains); rim(x, 10, ['pillar', 'weapon_rack', null]); }, { shape: (x) => { x.mid().paint(6, G.stone, 0.3); } }),
      C: room('Das Schloss an der Seitentür', (x) => { hero(x, 'cellar_door', 1.3, { scale: 1.3 }); scenes(x, 3, U.doorstep, vault); rim(x, 13, ['pillar', 'barrel', null, 'candle_wall']); }, { quiet: G.moss, shape: (x) => { x.mid().paint(8, G.stone, 0.3); } }),
      E: room('Das schönste Schloss der Stadt', (x) => { hero(x, 'gearwork', 1.2, { scale: 1.6 }); scenes(x, 3, vault, drawings); rim(x, 13, ['chain_pillar', 'pillar', null, 'banner'], 0.95); }, { quiet: G.dirt, shape: (x) => { x.mid().paint(5.6, G.wood, 0.2); } }),
      X: room('Urgroßvaters Werkbank', (x) => { hero(x, 'cold_forge', 1.3, { scale: 1.2 }); scenes(x, 3, drawings, locksmith, chains); rim(x, 14, ['pillar', 'crate', null, 'chain_pillar'], 0.95); }, { bells: 2, shape: (x) => { x.mid().paint(7.6, G.stone, 0.3); } }),
    },
    wayside(s, _l, i, side, half) { if (i % 3 === 0) s.put('chain_pillar', side * (half + 0.3), 0, 0, { inSolid: true, scale: 0.9 }); else if (i % 3 === 1 && side > 0) s.put('candle_wall', half + 0.1, 0, -1.57, { inSolid: true }); else if (i % 6 === 2) s.put('gearwork', side * (half + 0.4), 0, -side * 1.57, { inSolid: true, scale: 0.7 }); },
  },
};
