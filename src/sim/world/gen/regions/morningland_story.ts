/** Räume der fünf Schritte des letzten Kapitels und des Wegs zu Albrecht. Grundrisse unter denselben Kennungen und Raumzeichen in gen/sections/morningland.ts. */
import { G, S, SOLID, T, arch, blob, bowl, court, hero, lake, rim, room, scenes, set, square, type ValeLook } from './morningland_kit';

// Felder: Hier haben Verlorene übernachtet und morgens aufgeräumt
const shoes = set([G.moss, 2.8], ['straw_mat', -1.8, -1.8, 0.1], ['straw_mat', 0, -1.9, -0.05], ['straw_mat', 1.8, -1.8, 0.05], ['urn', 3, -1.4, 0, 0.7], ['lantern', -3.2, -1.2]);
const scythes = set([G.field, 3], ['weapon_rack', 0, -2.4, 0, 0.9], ['haystack', -2.6, -1.8, 0.4, 0.8], ['barrel', 2.4, -1.9], ['crate', 3, -0.9, 0.3, 0.8]);
const oldShelter = set([G.dirt, 3], ['tent', 0, -2, 0, 0.95], ['straw_mat', -2.4, -1, 0.5], ['log', 2.4, -1, 1.2, 0.8, 0], ['barrel', 3.4, -2]);
// Weberdorf: Garn, Tuch und noch mehr Tuch
const spinning = set([G.wood, 3], ['loom', 0, -2.2, 0, 0.9], ['urn', -2, -1.8], ['crate', 2, -1.8, 0.3, 0.8], ['garden_bench', -3.2, -0.8, 0.8, 0.8]);
const wool = set([G.dirt, 3], ['sacks', -1.6, -2, 0.3], ['sacks', 0, -2.3, 0.8, 0.9], ['cart', 2.2, -1.6, 0.6, 0.85], ['crate', -3.2, -0.9, 0.3, 0.8]);
const bolts = set([G.wood, 3], ['bookshelf', -1.4, -2.6, 0, 0.9], ['bookshelf', 1.2, -2.6, 0, 0.9], ['table', 0, -0.9, 0.05], ['crate', 3, -1.4, 0.4, 0.8]);
// Gesindehof
const stalls = set([G.dirt, 3.4], ['fence', -1.8, -1.4, 1.57], ['fence', 1.8, -1.4, 1.57], ['haystack', 0, -2.5, 0.3, 0.9], ['barrel', 3, -2], ['urn', -3, -1]);
const washday = set([G.tile, 3], ['bath_tub', -1.6, -1.9, 0.1], ['bath_tub', 1.2, -2.1, -0.1], ['cloth_line', 0, -3.1, 0], ['crate', 3, -1, 0.3, 0.8]);
const larder = set([G.tile, 3], ['bookshelf', 0, -2.6, 0, 0.9], ['barrel', -2, -2], ['flour_sacks', 2.2, -2, 0.2], ['urn', 3.2, -0.9], ['urn', -3.2, -0.9]);
const tack = set([G.wood, 3], ['weapon_rack', -1.4, -2.4, 0, 0.9], ['log', 1.6, -2, 0.1, 0.8, 0], ['cart', 3.2, -0.8, 1, 0.8], ['crate', -3, -0.9, 0.3, 0.8]);
// Kapelle
const hymn = set([G.tile, 3], ['lectern', 0, -2, 0], ['garden_bench', -2, -1.2, 0.2, 0.85], ['garden_bench', 2, -1.2, -0.2, 0.85], ['candles', 3.2, -2.2]);
const millrace = set([G.stone, 3], ['millstone', -1.4, -2, 0.3], ['barrel', 1.2, -2.3], ['flour_sacks', 2.6, -1.8, 0.4, 0.9], ['fence', 0, -3.2, 0]);
// Weg der Laternen
const lamps = set([G.path, 2.8], ['lantern', -1.4, -2], ['lantern', 1.4, -2], ['garden_bench', 0, -2.4, 0], ['flower_bed', 0, -0.9, 0, 0.7]);
const waited = set([G.moss, 3], ['garden_bench', -1.4, -1.8, 0.1], ['garden_bench', 1.4, -1.8, -0.1], ['straw_mat', 0, -0.4, 0.2], ['urn', 3, -1.2, 0, 0.8]);
// Garten des Sommerhauses
const toyCorner = set([G.path, 3], ['swing', 0, -2.4, 0, 0.9], ['blocks', -2.2, -1, 0.4, 0.8], ['garden_bench', 2.6, -1.2, -0.5, 0.85], ['flower_bed', -3.2, -2.2, 0.4, 0.8]);
const lemon = set([G.tile, 3], ['urn', -2.2, -1.8], ['apple_tree', 0, -2.4, 0, 0.7], ['urn', 2.2, -1.8], ['garden_bench', 0, -0.6, 0, 0.85]);

export const STORY: Record<string, ValeLook> = {
  // ------------------------------------------------------------ Wohin gehen sie alle? Weite Felder, ein flacher Bach, und an jedem Rastplatz liegen Matten in Reihe
  morning_trail: {
    ways: ['Weg durchs Korn', 'Hier haben sie gerastet', 'Weg zwischen Heuhaufen', 'Hohlweg mit Feldsteinen', 'Hier haben sie gerastet'], brooks: [[[110, 112], [116, 86], [108, 62], [126, 44], [172, 34]]], wide: 1.8,
    land(c) { lake(c, { x: 40, z: 40 }, 20, SOLID.cliff, 2); lake(c, { x: 116, z: 92 }, 11, SOLID.water, 1.8); },
    shape: { _: blob(1.4, 1.06, 0.98), D: blob(1.2, 1.1, 0.92) },
    rooms: {
      S: room('Der Hohlweg am Talrand', (x) => { hero(x, 'rune_stone', 0.8, { scale: 1.5 }); scenes(x, 2.4, S.shepherd); rim(x, 9, ['fence', 'rock', null, 'bush']); }, { shape: (x) => { x.mid().paint(4.6, G.moss, 1.4); } }),
      A: room('Das Nachtlager im Stoppelfeld', (x) => { hero(x, 'haystack', 1.3, { scale: 1.7 }); scenes(x, 3.4, S.sleepers, shoes); rim(x, 12, ['haystack', null, 'fence', 'bush'], 0.8); }, { shape: (x) => { x.mid().paint(9, G.field, 1); } }),
      B: room('Die liegen gelassene Ernte', (x) => { scenes(x, 3, scythes, S.harvestCart); rim(x, 10, ['haystack', null, 'fence']); }, { shape: (x) => { x.mid().paint(7, G.field, 1); } }),
      C: room('Neun Paar Schuhe', (x) => { hero(x, 'apple_tree', 0.7, { scale: 1.6 }); scenes(x, 3.4, shoes, S.sheaves, shoes); rim(x, 13, ['bush', 'flower_bed', null, 'rock']); }, { shape: (x) => { x.mid().paint(6, G.moss, 1.6); } }),
      D: room('Der Unterstand der Schnitter', (x) => { scenes(x, 3, oldShelter, S.vesper); rim(x, 10, ['rock', 'fence', null]); }),
      E: room('Das Lager unter dem großen Tuch', (x) => { hero(x, 'cloth_line', 1.4, { scale: 1.6 }); scenes(x, 3.6, S.sleepers, S.emptyStake, S.sleepers); rim(x, 15, ['fence', 'haystack', null, 'bush', 'cloth_line'], 0.9); }, { cloths: 4, shape: (x) => { x.mid().paint(11, G.field, 1); x.mid().paint(4.6, G.moss, 1); } }),
    },
  },
  // ------------------------------------------------------------ Zweihundertzwölf Tücher: ein Dorf um den Teich, in jedem Haus klappert es
  morning_looms: {
    ways: ['Wäsche am Wegrand', 'Weg der Fuhrwerke', 'Wäsche am Wegrand', 'Zaun mit Milchkannen', 'Wäsche am Wegrand', 'Blumenrain'], mini: 'E',
    land(c) { lake(c, { x: 80, z: 84 }, 23, SOLID.water, 2); lake(c, { x: 14, z: 134 }, 14, SOLID.cliff, 1.6); },
    shape: { _: court(1, 0.96, 0.3), S: blob(1.2), B: blob(1.3), D: blob(1.3), X: blob(1.4) },
    rooms: {
      S: room('Der Dorfeingang mit den Leinen', (x) => { hero(x, 'cloth_line', 1.3, { scale: 1.5 }); scenes(x, 2.4, wool); rim(x, 9, ['fence', 'barrel', null, 'bush']); }, { shape: (x) => { x.mid().paint(4.8, G.path, 1); } }),
      A: room('Die Spinnstube', (x) => { hero(x, 'loom', 1.4, { scale: 1.3 }); scenes(x, 3.2, spinning, S.tubs); rim(x, 13, ['crate', 'urn', null, 'pillar'], 0.95); }, { walls: { ground: G.wood, cut: 0.2, panes: 2 } }),
      B: room('Die Straße der Wollhändler', (x) => { scenes(x, 3, S.stalls, wool); rim(x, 10, ['barrel', 'fence', null, 'flower_bed']); }, { homes: [1], shape: (x) => { x.mid().paint(6, G.stone, 1.2); } }),
      C: room('Der Hof der Färberei', (x) => { hero(x, 'well', 1, { scale: 1.3 }); scenes(x, 3.4, T.vats, S.drying, T.vats); rim(x, 13, ['barrel', 'crate', null, 'urn']); }, { walls: { ground: G.stone, cut: 0.26, panes: 2 } }),
      D: room('Die Trockenwiese am Teich', (x) => { scenes(x, 3, S.drying, S.jetty); rim(x, 10, ['reeds', 'fence', null, 'bush']); }),
      E: room('Mechthilds großes Webhaus', (x) => { hero(x, 'loom', 1.5, { scale: 1.7 }); scenes(x, 2.2, T.weaving, T.finished, bolts); rim(x, 17, ['loom', 'crate', 'urn', null, 'pillar'], 0.8, 0.6); }, { cloths: 4, walls: { ground: G.wood, cut: 0.3 } }),
      X: room('Die Bleiche hinter dem Webhaus', (x) => { hero(x, 'cart', 1.2, { scale: 1.2 }); scenes(x, 3, S.drying, S.tubs); rim(x, 12, ['bush', 'crate', null, 'barrel']); }),
    },
  },
  // ------------------------------------------------------------ Drei, die sich erinnern: gemauerte Höfe hinter dem Haus, alle Läden zu
  morning_witness: {
    base: SOLID.wall, floor: G.stone, ways: ['Weg der Laternen', 'Weg der Fuhrwerke', 'Zaun mit Milchkannen', 'Weg der Fuhrwerke', 'Weg der Laternen', 'Heckenweg im Schlossgarten'],
    land(c) { lake(c, { x: 74, z: 116 }, 18, SOLID.forest, 2); lake(c, { x: 104, z: 32 }, 19, SOLID.forest, 2); },
    shape: { _: square(0.98, 0.96, 0.12), S: square(1, 0.96, 0.3), X: square(1.02, 0.96, 0.34) },
    rooms: {
      S: room('Die Pforte für Lieferanten', (x) => { arch(x, 8.4, 1.2, 'sun_gate'); scenes(x, 2.4, S.stalls); rim(x, 9, ['crate', 'barrel', null]); }),
      A: room('Bertas Küche', (x) => { hero(x, 'hearth', 1.3, { scale: 1.3 }); scenes(x, 3.2, T.staffTable, larder, S.bakery); rim(x, 13, ['barrel', 'urn', null, 'crate']); }, { walls: { ground: G.tile, cut: 0.16, panes: 2, rot: 0 } }),
      B: room('Der Hof mit den Regentonnen', (x) => { scenes(x, 3, S.wellPlace, washday); rim(x, 10, ['barrel', 'barrel', null, 'flower_bed']); }),
      C: room('Der Pferdestall', (x) => { hero(x, 'cart', 1.3, { scale: 1.5 }); scenes(x, 3.2, stalls, tack, stalls); rim(x, 13, ['haystack', 'fence', null, 'barrel'], 0.75); }, { walls: { ground: G.dirt, cut: 0.12, panes: 2, rot: 0 } }),
      D: room('Die Remise ohne Schlitten', (x) => { scenes(x, 3, T.coaches, tack); rim(x, 10, ['crate', null, 'lantern', 'barrel']); }),
      E: room('Die Wäschekammer am Speiseaufzug', (x) => { hero(x, 'gearwork', 1.2, { scale: 1.2 }); scenes(x, 3.2, T.linen, washday, T.pantry); rim(x, 13, ['crate', 'cloth_line', null, 'urn'], 0.9); }, { walls: { ground: G.wood, cut: 0.16, panes: 2, rot: 0 } }),
      X: room('Der Kräutergarten der Köchin', (x) => { hero(x, 'greenhouse_wall', 1.2, { scale: 1.4 }); scenes(x, 3, S.kitchenGarden, S.beds, S.hives); rim(x, 13, ['flower_bed', 'urn', null, 'bush'], 0.9); }, { shape: (x) => { x.mid().paint(9, G.grass, 0.6); } }),
    },
  },
  // ------------------------------------------------------------ Die Morgenglocke: der Mühlbach läuft durch das ganze Bild, zweimal führt eine Brücke hinüber
  morning_bell: {
    ways: ['Schilfpfad am Bach', 'Hohlweg mit Feldsteinen', 'Schilfpfad am Bach', 'Prozessionsweg zur Kapelle', 'Prozessionsweg zur Kapelle'], brooks: [[[4, 62], [34, 66], [58, 62], [84, 62], [98, 70], [128, 72]], [[58, 62], [54, 84], [70, 104], [74, 120], [100, 122], [128, 116]]], wide: 2.2,
    land(c) { lake(c, { x: 20, z: 128 }, 17, SOLID.cliff, 2); lake(c, { x: 112, z: 130 }, 12, SOLID.water, 1.8); lake(c, { x: 116, z: 16 }, 13, SOLID.cliff, 1.8); },
    shape: { _: blob(1.4), C: court(0.98, 0.98, 0.24), E: court(1.02, 0.94, 0.34) },
    rooms: {
      S: room('Die Mühlwiese im Dunst', (x) => { hero(x, 'haystack', 1.2, { scale: 1.4 }); scenes(x, 2.4, S.fold); rim(x, 9, ['fence', 'bush', null, 'reeds']); }),
      A: room('Das Wehr mit dem langen Seil', (x) => { hero(x, 'crane', 1.4, { scale: 0.9 }); scenes(x, 3.2, S.millYard, millrace, S.jetty); rim(x, 12, ['reeds', 'barrel', null, 'rock']); }, { shape: (x) => { x.mid().paint(6, G.dirt, 1.6); } }),
      B: room('Das Haus des Müllers', (x) => { scenes(x, 3, millrace, S.kitchenGarden); rim(x, 10, ['fence', 'flour_sacks', null, 'bush'], 0.9); }, { homes: [1] }),
      C: room('Der Mostkeller unter freiem Himmel', (x) => { hero(x, 'cask', 1.3, { scale: 1 }); scenes(x, 3.2, S.press, S.press, S.picking); rim(x, 13, ['barrel', 'crate', null, 'barrel']); }, { walls: { ground: G.stone, cut: 0.24, panes: 1 }, cloths: 3 }),
      D: room('Der Friedhof an der Kapellenmauer', (x) => { scenes(x, 3, S.names, T.farewell); rim(x, 10, ['gravestone', 'flower_bed', null, 'bush'], 0.9); }),
      E: room('Der Kapellenhof', (x) => { hero(x, 'statue', 0.9, { scale: 1.7 }); scenes(x, 3.6, T.pews, hymn, T.altar); rim(x, 16, ['pillar', 'candles', null, 'flower_bed', 'pillar'], 0.95); }, { cloths: 4, shape: (x) => { x.mid().paint(11, G.tile, 0.4); x.mid().paint(5, G.stone, 0.3); } }),
    },
  },
  // ------------------------------------------------------------ Linns Laterne geht nach Hause: aus dem Schatten der Hecken in den hellsten Garten des Tals
  morning_lantern: {
    ways: ['Weg der Laternen', 'Hier haben sie gerastet', 'Weg der Laternen', 'Pfad der Wegsteine', 'Heckenweg im Schlossgarten', 'Rosenbögen'],
    land(c) { lake(c, { x: 88, z: 74 }, 22, SOLID.cliff, 2.2); lake(c, { x: 142, z: 70 }, 16, SOLID.water, 2); },
    shape: { _: blob(1.3), E: court(1, 0.96, 0.4), X: court(1.02, 0.98, 0.5) },
    rooms: {
      S: room('Vor der Kapelle, noch vor Tag', (x) => { hero(x, 'statue', 0.8, { scale: 1.3 }); scenes(x, 2.4, lamps); rim(x, 9, ['candles', 'bush', null, 'flower_bed']); }, { shape: (x) => { x.mid().paint(5, G.stone, 0.8); } }),
      A: room('Die Haltestelle der Kutschen', (x) => { hero(x, 'cart', 1.3, { scale: 1.4 }); scenes(x, 3.4, waited, T.coaches); rim(x, 13, ['fence', 'lantern', null, 'bush']); }, { shape: (x) => { x.mid().paint(8.4, G.path, 1); } }),
      B: room('Die Senke der wandernden Schatten', (x) => { scenes(x, 3, waited, S.emptyStake); rim(x, 10, ['rock', 'bush', null, 'tree_dead'], 0.9); }),
      C: room('Der Holzplatz am Waldrand', (x) => { hero(x, 'firewood', 1.2, { scale: 1.8 }); scenes(x, 3.4, set([G.dirt, 3.2], ['firewood', -1.8, -2.2, 0.2], ['firewood', 0.6, -2.4, 0.6, 0.9], ['log', 2.6, -1.4, 0.5, 0.9, 0], ['stump', -3, -0.8]), waited); rim(x, 13, ['log', 'bush', null, 'stump'], 0.9); }, { shape: (x) => { x.mid().paint(7, G.dirt, 1.4); } }),
      D: room('Der Bildstock der Fuhrleute', (x) => { scenes(x, 3, S.names, lamps); rim(x, 10, ['rock', 'flower_bed', null, 'bush']); }),
      E: room('Die Terrasse vor dem Gartentor', (x) => { arch(x, 11, 1.4, 'sun_gate'); scenes(x, 3.4, S.breakfast, S.beds, S.breakfast); rim(x, 13, ['urn', 'flower_bed', null, 'garden_bench'], 0.95); }, { shape: (x) => { x.mid().paint(10, G.stone, 0.4); } }),
      X: room('Linns Garten', (x) => { hero(x, 'swing', 1.2, { scale: 1.2 }); scenes(x, 3.6, S.beds, T.bower, S.beds); rim(x, 17, ['flower_bed', 'urn', 'flower_bed', null, 'bush'], 0.95); }, { cloths: 4, walls: { ground: G.grass, cut: 0.5, hedge: true }, shape: () => undefined }),
    },
  },
  // ------------------------------------------------------------ Albrecht: Kies, Rosen und Glas, und an jedem Fenster ein Laden
  morning_albrecht: {
    ways: ['Heckenweg im Schlossgarten', 'Rosenbögen', 'Blumenrain', 'Weg der Laternen', 'Blumenrain'],
    land(c) { lake(c, { x: 58, z: 96 }, 19, SOLID.water, 2); lake(c, { x: 122, z: 40 }, 17, SOLID.cliff, 2); },
    shape: { _: court(1, 0.96, 0.4), S: blob(1.1), C: blob(1.1), K: bowl(SOLID.forest, 2) },
    rooms: {
      S: room('Der Kiesweg vor dem Haus', (x) => { arch(x, 8.4, 1.3, 'sun_gate'); scenes(x, 2.4, lemon); rim(x, 9, ['urn', 'bush', null, 'flower_bed']); }, { shape: (x) => { x.mid().paint(6, G.path, 0.6); } }),
      A: room('Der Hof der acht Läden', (x) => { hero(x, 'sundial', 1.2, { scale: 1.8 }); scenes(x, 3, T.monument, lemon); rim(x, 12, ['urn', 'pillar', null, 'flower_bed']); }, { cloths: 2, walls: { ground: G.stone, cut: 0.3, panes: 2 } }),
      B: room('Der Speisesaal ohne Gäste', (x) => { hero(x, 'long_table', 1.3, { scale: 1.3 }); scenes(x, 3, S.breakfast, T.pantry); rim(x, 12, ['pillar', 'garden_bench', null, 'candles'], 0.95); }, { cloths: 2, walls: { ground: G.tile, cut: 0.2, panes: 2 } }),
      K: room('Linns Spielecke', (x) => { scenes(x, 2.2, toyCorner); rim(x, 8, ['flower_bed', 'urn', null], 0.85); }, { shape: (x) => { x.mid().paint(4, G.moss, 0.6); } }),
      C: room('Die Bank, auf der alle warten', (x) => { hero(x, 'apple_tree', 0.7, { scale: 1.5 }); scenes(x, 2.4, lemon); rim(x, 9, ['flower_bed', 'bush', null, 'urn'], 0.9); }, { shape: (x) => { x.mid().paint(4.6, G.path, 0.8); } }),
      X: room('Albrechts Wintergarten', () => undefined),
    },
  },
};
