/** Räume der fünf Schritte des Kapitels in der Unterstadt und des Wegs zu Osric. Grundrisse unter denselben Kennungen und Raumzeichen in gen/sections/undercity.ts. */
import { G, SOLID, U, arch, blob, bowl, court, fwd, hero, lake, rim, room, row, scenes, set, square, type CellarLook } from './undercity_kit';

// Die Weberstraße: Man wohnte Tür an Tür, auch im Keller
const loomCorner = set([G.wood, 3], ['loom', -1.2, -1.8, 0.2, 0.9], ['sacks', 1.6, -2, 0.4, 0.8], ['cloth_line', 2.8, -0.8, 0.6, 0.8], ['stump', -0.2, -0.2, 0, 0.7]);
const washing = set([G.stone, 3], ['bath_tub', -1.6, -1.8, 0.1], ['cloth_line', 1.6, -2.2, 0], ['barrel', 3, -1], ['urn', -3.2, -0.8]);
const plumbing = set([G.stone, 2.8], ['pipes', -1.2, -2.2, 0], ['pipes', 1.8, -2.2, 0], ['barrel', 3.2, -1.2, 0, 0.9], ['stump', 0.4, -0.4, 0, 0.7]);
const bedNook = set([G.wood, 3], ['bunk', -1.8, -2, 0], ['bunk', 1.4, -2, 0], ['candles', 3, -1], ['crate', -3.4, -0.6, 0.3, 0.7]);
// Wenzel: Alles hier schaut zu einem Podest
const benches = set([G.wood, 3.2], ['log', -1.6, -2.2, 0, 0.75, 0], ['log', 1.6, -2.2, 0, 0.75, 0], ['log', -1.6, -0.8, 0, 0.75, 0], ['log', 1.6, -0.8, 0, 0.75, 0], ['urn', 3.4, -1.6]);
const placards = set([G.tile, 3], ['banner', -1.8, -2.3, 0.1], ['banner_torn', 0, -2.5], ['banner', 1.8, -2.3, -0.1], ['lectern', 0, -0.9], ['book_pile', 2.7, -0.8, 0.5, 0.8]);
const printing = set([G.wood, 3], ['gearwork', -1.2, -2, 0.2, 0.8], ['table', 1.6, -1.8, -0.1], ['book_pile', 3, -0.8, 0.4], ['crate', -3, -0.8, 0.2, 0.8]);
// Speisekeller
const settled = set([G.wood, 3.4], ['long_table', 0, -1.8, 0, 0.9], ['stump', -1.6, -3, 0, 0.7], ['stump', 0.4, -3.1, 0, 0.7], ['stump', -0.8, -0.4, 0, 0.7], ['stump', 1.4, -0.4, 0, 0.7], ['candles', 3, -1.8]);
const dishes = set([G.tile, 3], ['bath_tub', -1.8, -1.8, 0.2, 0.9], ['bookshelf', 1, -2.6, 0, 0.9], ['urn', 2.8, -1.8], ['urn', 3.4, -1, 0, 0.8], ['crate', -3.4, -0.6, 0.3, 0.8]);
const emptyKegs = set([G.stone, 3], ['cask', -1.4, -2, 0.3, 0.8], ['barrel', 1.2, -2.4], ['barrel', 2.4, -2.1], ['barrel', 1.8, -1, 0.4, 0.9], ['crate', -3.4, -0.8, 0.2, 0.8]);
// Backkeller
const dough = set([G.tile, 3], ['table', -1.4, -1.8, 0.05], ['table', 1.4, -1.8, -0.05], ['flour_sacks', 3.2, -2, 0.4], ['urn', -3.2, -1], ['firewood', 0.2, -3, 0.1, 0.8]);
const coalHole = set([G.dirt, 3], ['coal_heap', -1.2, -2, 0.3, 0.8], ['firewood', 1.6, -2.2, 0.2], ['firewood', 2.8, -1.2, 0.7, 0.8], ['bellows', -3.2, -0.8, 0.6, 0.9]);
const racks = set([G.tile, 3], ['bookshelf', -1.6, -2.5, 0, 0.9], ['bookshelf', 1.4, -2.5, 0, 0.9], ['sacks', 3.4, -1.2, 0.4], ['crate', -3.4, -1, 0.2]);
// Weg zur großen Tür
const farewell = set([G.stone, 3], ['garden_bench', -1.4, -2, 0], ['sacks', 1.2, -2, 0.3, 0.8], ['crate', 2.2, -1.4, 0.2, 0.8], ['urn', -3, -1], ['lantern', 3, -0.4]);
const toys = set([G.wood, 2.8], ['child_bed', -1.8, -2, 0.1], ['child_bed', 1.6, -2.1, -0.1], ['blocks', 0, -0.8, 0.3, 0.8], ['stump', 3, -0.8, 0, 0.7]);
// Rat
const benchRow = set([G.wood, 3.2], ['garden_bench', -1.8, -2.2, 0], ['garden_bench', 1.8, -2.2, 0], ['banner', 0, -3.1], ['urn', -3.6, -1.4], ['urn', 3.6, -1.4]);
const clerkDesk = set([G.tile, 3], ['drafting_table', -1.4, -1.8, 0.1], ['archive_shelf', 1.6, -2.6, 0], ['book_pile', 3.2, -1.2, 0.5], ['lectern', -3.4, -1, 0.5]);
const strongroom = set([G.stone, 3], ['gearwork', 0, -2.4, 0, 0.9], ['chain_pillar', -2.6, -2, 0, 0.8], ['chain_pillar', 2.6, -2, 0, 0.8], ['crate', 1.2, -0.6, 0.3, 0.8]);

export const STORY: Record<string, CellarLook> = {
  // ------------------------------------------------------------ Dreimal kurz: gemauerte Gasse unter den Häusern, Wohnungstür an Wohnungstür
  cellar_knocks: {
    base: SOLID.wall, land(c) { lake(c, { x: 64, z: 56 }, 13, SOLID.cliff, 1.4); lake(c, { x: 98, z: 54 }, 12, SOLID.cliff, 1.4); },
    shape: { _: square(0.98, 0.94, 0.1), S: square(1, 0.96, 0.24), C: court(1, 0.94, 0.2), E: square(1.02, 0.94, 0.16) },
    rooms: {
      S: room('Unter dem Haus der Weber', U.descent, { shape: (x) => { x.mid().paint(5, G.moss, 1.4); } }),
      A: room('Die vier Waschkeller', (x) => { hero(x, 'bath_stove', 1.1, { scale: 1 }); scenes(x, 3, washing, plumbing); rim(x, 13, ['barrel', 'pillar', null, 'urn']); }, { shape: (x) => { U.cellar(x, G.tile, 0.84); U.puddle(x, 2.2, 1.6, 0.34); } }),
      B: room('Gasse der geschlossenen Läden', (x) => { scenes(x, 2.6, U.doorstep, loomCorner); rim(x, 10, ['cellar_door', null, 'barrel', 'candle_wall']); }, { quiet: G.dirt }),
      C: room('Der Schlafkeller am Rohr', (x) => { hero(x, 'bunk', 1, { scale: 1.2 }); scenes(x, 3, bedNook, bedNook); rim(x, 13, ['bunk', 'crate', null, 'candle_wall']); }, { soft: 6, quiet: G.dirt, bells: 1, shape: (x) => { U.cellar(x, G.wood, 0.84); } }),
      D: room('Der Hof der Wäscheleinen', (x) => { scenes(x, 2.6, U.laundry, loomCorner); rim(x, 10, ['pillar', 'barrel', null]); }, { shape: (x) => { x.mid().paint(6, G.tile, 0.4); } }),
      E: room('Der Keller unter dem Webstuhl', (x) => { hero(x, 'loom', 1.4, { scale: 1.3 }); scenes(x, 3.2, plumbing, U.tally, loomCorner); rim(x, 16, ['pillar', 'prop_beam', null, 'chalk_wall', 'rubble']); }, { quiet: G.dirt, shape: (x) => { U.cellar(x, G.stone, 0.88); x.mid().paint(4.4, G.tile, 0.4); } }),
    },
    wayside(s, l, i, side, half) { if (l.a.slot === 'start' && i < 1) return; if (i % 3 === 0) s.put('cellar_door', side * (half + 0.3), 0, -side * 1.57, { inSolid: true, variant: 1 }); else if (i % 3 === 1) s.put(side > 0 ? 'barrel' : 'candle_wall', side * (half + 0.1), 0, -side * 1.57, { inSolid: true }); else if (side < 0) s.put('pipes', side * (half + 0.3), 0, 1.57, { inSolid: true, scale: 0.8 }); },
  },
  // ------------------------------------------------------------ Der lauteste Mann der Stadt: runde Hörsäle, alles voller Fahnen und Aushänge
  cellar_crier: {
    base: SOLID.cliff, mini: 'E', land(c) { lake(c, { x: 82, z: 108 }, 17, SOLID.wall, 1.6); lake(c, { x: 26, z: 96 }, 15, SOLID.void, 2); },
    shape: { _: bowl(SOLID.wall, 1.6), S: blob(1.2), B: court(1, 0.92, 0.3), D: court(1, 0.92, 0.3), E: bowl(SOLID.wall, 2.4) },
    rooms: {
      S: room('Der erste Aushang im Dunkeln', (x) => { hero(x, 'stairs', 1.4, { scale: 0.95 }); scenes(x, 2.4, placards); rim(x, 9, ['banner_torn', 'rock', null]); }, { shape: (x) => { x.mid().paint(4.6, G.moss, 1.4); } }),
      A: room('Der Platz der Neuigkeiten', (x) => { hero(x, 'gearwork', 1.2, { scale: 1.4 }); scenes(x, 3, placards, benches); rim(x, 13, ['banner', 'pillar', null, 'banner_torn']); }, { shape: (x) => { x.mid().paint(9, G.tile, 0.3); x.mid().paint(3.6, G.wood, 0.2); } }),
      B: room('Die Druckerei der Aushänge', (x) => { scenes(x, 2.6, printing, placards); rim(x, 10, ['book_pile', 'crate', null, 'banner_torn']); }, { quiet: G.dirt }),
      C: room('Der Saal der Zuhörer', (x) => { hero(x, 'statue', 0.8, { scale: 1.7 }); scenes(x, 3, benches, benches); rim(x, 13, ['pillar', 'banner', null, 'log'], 0.9); }, { shape: (x) => { x.mid().paint(9.4, G.wood, 0.3); x.mid().paint(3.4, G.tile, 0.3); } }),
      D: room('Der Gang mit dem Echo', (x) => { const s = x.mid(fwd(x)); for (const k of [-1, 1]) row(s, 'pillar', 3, k * 6.2, -5, k * 6.2, 5); scenes(x, 2.4, U.tally); rim(x, 9, ['banner_torn', null, 'rubble']); }, { shape: (x) => { x.mid().paint(7, G.tile, 0.4); } }),
      E: room('Wenzels Podest', (x) => { scenes(x, 3.4, U.podium); scenes(x, 3, U.audience, benches); rim(x, 19, ['pillar', 'banner_torn', null, 'candle_wall', 'banner'], 1, 0.35); }, { quiet: G.dirt, shape: (x) => { x.mid().paint(12, G.tile, 0.4); x.mid().paint(4.4, G.wood, 0.2); } }),
      X: room('Hinter der Bühne', (x) => { hero(x, 'cask', 1.3, { scale: 0.9 }); scenes(x, 2.8, printing, emptyKegs); rim(x, 11, ['crate', 'banner_torn', null, 'barrel']); }, { bells: 2, shape: (x) => { x.mid().paint(7, G.wood, 0.5); } }),
    },
    wayside(s, _l, i, side, half) { if (i % 3 === 0) s.put('banner_torn', side * (half + 0.2), 0, -side * 1.57, { inSolid: true }); else if (i % 3 === 1 && side > 0) s.put('torch', half + 0.1, 0, -1.57, { inSolid: true }); else if (i % 6 === 2) s.put('prop_beam', side * (half + 0.3), 0, -side * 1.57, { inSolid: true }); },
  },
  // ------------------------------------------------------------ Wer hat die Essensglocke: lange Säle, ein Tisch hinter dem anderen
  cellar_bell: {
    base: SOLID.wall, floor: G.tile, land(c) { lake(c, { x: 98, z: 62 }, 21, SOLID.cliff, 2); },
    shape: { _: court(1.04, 0.9, 0.12), S: blob(1.1), E: square(1.06, 0.94, 0.1) },
    rooms: {
      S: room('Die Garderobe der Speisekeller', (x) => { hero(x, 'cloth_line', 1.2, { scale: 1.1 }); scenes(x, 2.4, U.larder); rim(x, 9, ['crate', 'barrel', null]); }, { shape: (x) => { x.mid().paint(4.6, G.moss, 1.2); } }),
      A: room('Der Tisch der Handwerker', (x) => { hero(x, 'bell_frame', 1.3, { scale: 0.8 }); scenes(x, 3.2, settled, emptyKegs); rim(x, 13, ['pillar', 'candle_wall', null, 'barrel']); }, { soft: 6.4, bells: 1, shape: (x) => { x.mid().paint(9, G.wood, 0.3); } }),
      B: room('Die Spülküche', (x) => { scenes(x, 2.6, dishes, U.cistern); rim(x, 10, ['urn', 'barrel', null, 'pillar']); }, { shape: (x) => { U.puddle(x, 0.8, 1.8, 0.3); } }),
      C: room('Der Weinkeller der Weber', (x) => { hero(x, 'cask', 1.3, { scale: 1.1 }); scenes(x, 3, emptyKegs, emptyKegs); rim(x, 13, ['barrel', 'barrel', null, 'pillar'], 1.05); }, { shape: (x) => { x.mid().paint(9, G.stone, 0.4); } }),
      D: room('Die Durchreiche', (x) => { scenes(x, 2.6, dishes, settled); rim(x, 10, ['crate', null, 'pillar']); }, { quiet: G.dirt }),
      E: room('Der Tisch für sechzig Leute', (x) => { hero(x, 'hearth', 1.3, { scale: 1.4 }); const s = x.mid(fwd(x)); for (const k of [-1, 1]) row(s, 'long_table', 2, k * 7.6, -4.6, k * 7.6, 4.6, 1.57, { scale: 0.95 }); scenes(x, 3, U.candles); rim(x, 18, ['pillar', 'candle_wall', null, 'stump', 'banner_torn']); }, { shape: (x) => { x.mid().paint(11, G.wood, 0.3); x.mid().paint(4.6, G.tile, 0.2); } }),
    },
    wayside(s, _l, i, side, half) { if (i % 3 === 0) s.put('pillar', side * (half + 0.3), 0, 0, { inSolid: true }); else if (i % 3 === 1) s.put(side > 0 ? 'candle_wall' : 'barrel', side * (half + 0.1), 0, -side * 1.57, { inSolid: true }); },
  },
  // ------------------------------------------------------------ Frisches Brot: rechtwinklige Vorratsgassen, Mehlstaub am Boden, am Ende der große Ofen
  cellar_oven: {
    base: SOLID.wall, land(c) { lake(c, { x: 58, z: 52 }, 17, SOLID.cliff, 1.6); },
    shape: { _: square(0.98, 0.96, 0.08), S: square(1, 1, 0.3), E: square(1.02, 0.98, 0.22), K: square(0.96, 0.96, 0.2) },
    rooms: {
      S: room('Der Lieferanteneingang', (x) => { hero(x, 'stairs', 1.4, { scale: 0.95 }); scenes(x, 2.4, racks); rim(x, 9, ['crate', 'sacks', null]); }, { shape: (x) => { x.mid().paint(4.8, G.moss, 1.2); } }),
      A: room('Unter der ersten Luke', (x) => { hero(x, 'haystack', 1.1, { scale: 0.9 }); scenes(x, 3, racks, coalHole); rim(x, 12, ['flour_sacks', 'crate', null, 'barrel']); }, { quiet: G.dirt, shape: (x) => { x.mid().paint(5, G.wood, 0.3); } }),
      B: room('Die Mehlgasse', (x) => { scenes(x, 2.6, dough, U.doorstep); rim(x, 10, ['sacks', 'pillar', null, 'crate']); }),
      K: room('Das Mauseloch', (x) => { scenes(x, 2.4, racks); rim(x, 8, ['sacks', 'crate', null]); }, { shape: (x) => { x.mid().paint(4, G.wood, 0.4); } }),
      C: room('Vor der Tür der Nachbarn', (x) => { hero(x, 'well', 1, { scale: 1.2 }); scenes(x, 3, U.doorstep, washing); rim(x, 13, ['pillar', 'barrel', null, 'candle_wall']); }, { quiet: G.dirt, shape: (x) => { x.mid().paint(9.4, G.stone, 0.3); } }),
      D: room('Der Holzkeller', (x) => { scenes(x, 2.6, coalHole, coalHole); rim(x, 10, ['firewood', 'pillar', null, 'log'], 0.9); }, { quiet: G.dirt, shape: (x) => { x.mid().paint(6, G.dirt, 1); } }),
      E: room('Gretas Ofenkeller', (x) => { hero(x, 'chimney', 1.3, { scale: 1 }); scenes(x, 3.2, dough, U.bakery, racks); rim(x, 17, ['flour_sacks', 'pillar', null, 'firewood', 'crate']); }, { shape: (x) => { U.cellar(x, G.tile, 0.9); x.mid().paint(5.6, G.wood, 0.3); } }),
    },
    wayside(s, _l, i, side, half) { if (i % 4 === 0) s.put('flour_sacks', side * (half + 0.2), 0, -side * 1.57, { inSolid: true, scale: 0.9 }); else if (i % 4 === 1) s.put('pillar', side * (half + 0.3), 0, 0, { inSolid: true }); else if (i % 4 === 2 && side > 0) s.put('candle_wall', half + 0.1, 0, -1.57, { inSolid: true }); },
  },
  // ------------------------------------------------------------ Alle an die Hand: vom engen Schlafsaal in die breite Straße, auf der alle nebeneinander gehen können
  cellar_walk: {
    base: SOLID.cliff, land(c) { lake(c, { x: 78, z: 84 }, 17, SOLID.water, 1.6); lake(c, { x: 124, z: 20 }, 11, SOLID.void, 1.6); },
    shape: { _: blob(1.1), A: court(1, 0.96, 0.14), C: blob(1.7, 1.04, 1), E: square(0.98, 0.96, 0.12), X: square(1.06, 0.94, 0.1) },
    rooms: {
      S: room('Der Sammelplatz am Abstieg', (x) => { hero(x, 'stairs', 1.5, { scale: 1 }); scenes(x, 2.4, farewell); rim(x, 9, ['candle_wall', 'rock', null, 'crate']); }, { shape: (x) => { x.mid().paint(5.4, G.moss, 1.4); } }),
      A: room('Der große Schlafsaal', (x) => { hero(x, 'bunk', 1, { scale: 1.3 }); scenes(x, 3, bedNook, bedNook); rim(x, 14, ['bunk', 'bunk', null, 'candle_wall']); }, { soft: 6.4, quiet: G.dirt, bells: 1, shape: (x) => { x.mid().paint(9.6, G.wood, 0.3); } }),
      B: room('Die Brücke über den Abwasserkanal', (x) => { scenes(x, 2.6, U.cistern, U.doorstep); rim(x, 10, ['barrel', 'pillar', null]); }, { shape: (x) => { U.puddle(x, 2, 2, 0.36); } }),
      C: room('Die verschüttete Gasse', (x) => { hero(x, 'rock_large', 1.2, { scale: 1.6 }); scenes(x, 3, U.caveIn, U.digging); rim(x, 13, ['rubble', 'prop_beam', null, 'dug_earth']); }, { quiet: G.dirt, shape: (x) => { x.mid().paint(6, G.dirt, 2); } }),
      D: room('Der Friedhof der ersten Winter', (x) => { scenes(x, 2.8, U.graves, U.shrine); rim(x, 10, ['gravestone', 'candle_wall', null]); }, { quiet: G.dirt }),
      E: room('Der Kinderkeller', (x) => { hero(x, 'chalk_wall', 1, { scale: 1.3 }); scenes(x, 3, toys, toys); rim(x, 13, ['child_bed', 'crate', null, 'candle_wall'], 0.95); }, { shape: (x) => { x.mid().paint(9.4, G.wood, 0.3); x.mid().paint(3.6, G.moss, 0.5); } }),
      X: room('Die Straße vor der großen Tür', (x) => { hero(x, 'cellar_door', 1.5, { scale: 1.7 }); const s = x.mid(fwd(x)); for (const k of [-1, 1]) row(s, 'candle_wall', 3, k * 9.4, -6, k * 9.4, 6, -k * 1.57); scenes(x, 3, farewell, farewell); rim(x, 15, ['pillar', 'torch', null, 'garden_bench']); }, { bells: 2, shape: (x) => { x.mid().paint(11, G.tile, 0.3); } }),
    },
    wayside(s, l, i, side, half) { if (l.b.slot === 'fight' && l.b.tags.includes('end')) { if (i % 2 === 0) s.put('candle_wall', side * (half + 0.2), 0, -side * 1.57, { inSolid: true }); return; } U.shored(s, l, i, side, half); },
  },
  // ------------------------------------------------------------ Osric: die Amtsstuben des Rats, Ziegelböden, Säulen und Regeln an jeder Wand
  cellar_osric: {
    base: SOLID.wall, floor: G.tile, land(c) { lake(c, { x: 96, z: 96 }, 20, SOLID.cliff, 1.8); lake(c, { x: 122, z: 40 }, 16, SOLID.void, 2); },
    shape: { _: court(1, 0.94, 0.14), S: square(1, 0.96, 0.2), C: blob(0.8), K: square(0.96, 0.96, 0.1) },
    rooms: {
      S: room('Das Vorzimmer des Rats', (x) => { arch(x, 8.4, 1.3); scenes(x, 2.4, benchRow); rim(x, 9, ['banner', 'pillar', null]); }, { shape: (x) => { x.mid().paint(4.6, G.moss, 1); } }),
      A: room('Die Stube der drei Unterschriften', (x) => { hero(x, 'archive_shelf', 0.9, { scale: 1.2 }); scenes(x, 3, clerkDesk, benchRow); rim(x, 12, ['pillar', 'bookshelf', null, 'banner']); }, { shape: (x) => { x.mid().paint(8.4, G.wood, 0.3); } }),
      B: room('Der Saal der zwei Glocken', (x) => { hero(x, 'bell_frame', 1.3, { scale: 1 }); scenes(x, 3, strongroom, benchRow); rim(x, 12, ['pillar', 'banner', null, 'chain_pillar'], 0.95); }, { bells: 2, shape: (x) => { x.mid().paint(8.4, G.stone, 0.3); x.mid().paint(3.4, G.tile, 0.2); } }),
      K: room('Osrics Kleiderkammer', (x) => { scenes(x, 2.4, clerkDesk); rim(x, 8, ['pelt_rack', 'crate', null]); }, { shape: (x) => { x.mid().paint(5, G.wood, 0.3); } }),
      C: room('Osrics Feldbett', (x) => { hero(x, 'bunk', 1, { scale: 1.1 }); scenes(x, 2.2, set([G.wood, 2.6], ['table', -1.2, -1.6, 0.1, 0.9], ['book_pile', 1, -1.6, 0.3], ['candles', 0, -0.6], ['urn', 2.4, -0.8])); rim(x, 9, ['chalk_wall', 'pillar', null]); }, { shape: (x) => { x.mid().paint(4.8, G.moss, 1); } }),
      X: room('Der Ratssaal an der Kellertür', U.doorHall, { shape: (x) => { x.mid().paint(x.room.r * 0.8, G.tile, 0.4); x.mid().paint(4.2, G.stone, 0.3); U.arenaChimes(x); } }),
    },
    wayside(s, _l, i, side, half) { if (i % 2 === 0) s.put('pillar', side * (half + 0.3), 0, 0, { inSolid: true }); else if (i % 4 === 1) s.put('banner', side * (half + 0.2), 0, -side * 1.57, { inSolid: true }); },
  },
};

