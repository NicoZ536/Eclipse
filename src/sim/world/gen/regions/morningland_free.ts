/** Räume der freien Aufträge des letzten Kapitels und des Wunschs. Grundrisse unter denselben Kennungen und Raumzeichen in gen/sections/morningland.ts. */
import { G, S, SOLID, T, arch, blob, bowl, court, hero, lake, rim, room, scenes, set, square, type RoomCtx, type ValeLook } from './morningland_kit';

const lay = (x: RoomCtx) => x.exits[0]! + Math.PI / 2;
// Vogelscheuche
const lostHat = set([G.field, 3], ['banner_torn', 0, -2], ['haystack', -2.2, -1.8, 0.3, 0.7], ['straw_mat', 1.4, -1.2, 0.7], ['fence', 3, -2, -0.3]);
const crowsNest = set([G.dirt, 3], ['tree_dead', 0, -2.6], ['bones', 1.8, -1.2, 0.5, 0.7], ['fence', -2.4, -2, 0.2], ['rock', 3, -1.8]);
// Obstwiesen
const ladder = set([G.grass, 3], ['apple_tree', 0, -2.6, 0, 1.1], ['crate', -1.8, -1.4, 0.2], ['crate', 1.9, -1.5, 0.5, 0.8], ['barrel', 3, -0.8, 0, 0.9]);
const jam = set([G.stone, 3], ['hearth', 0, -2.6, 0, 0.8], ['urn', -1.8, -2], ['urn', -2.6, -1.4, 0, 0.8], ['table', 2.2, -1.6, -0.2, 0.9]);
// Senke
const hollow = set([G.corrupted, 3], ['tree_dead', -1.2, -2.4], ['gravestone', 1.4, -1.8, 0.2], ['bones', 0, -0.8, 0.6, 0.8], ['rock', 3, -1, 0.4]);
const blownOut = set([G.dirt, 3], ['lantern', -1.6, -2], ['lantern', 0, -2.3], ['lantern', 1.6, -2], ['garden_bench', 0, -0.8, 0, 0.85], ['urn', 3.2, -1.2]);
// Schlafwiese
const hammock = set([G.moss, 3], ['laundry', 0, -2, 0], ['straw_mat', -2.2, -0.8, 0.4], ['flower_bed', 2.4, -1.2, -0.3, 0.8], ['urn', 3.4, -2]);
const wakeful = set([G.dirt, 3], ['campfire', 0, -1.4], ['log', -2, -1.8, 0.5, 0.75, 0], ['log', 2, -1.8, -0.5, 0.75, 0], ['urn', 0, -2.8, 0, 0.8]);
const shackle = set([G.stone, 3], ['chain_link', 0, -2.2, 0.4, 0.8], ['log', -2.4, -1.4, 0.3, 0.8, 0], ['rock', 2.6, -1.8, 0.5], ['crate', 2.2, -0.6, 0.3, 0.8]);
// Hügel
const logging = set([G.dirt, 3.2], ['log', -1.6, -2, 0.1, 0.9, 0], ['log', -1.5, -1, 0.05, 0.9, 0], ['firewood', 1.6, -2.2, 0.2], ['stump', 3, -0.8], ['cart', -3.4, -0.4, 1, 0.8]);
const outlook = set([G.stone, 3], ['garden_bench', 0, -2, 0], ['telescope', 2.2, -1.8, -0.4, 0.8], ['lantern', -2, -1.8], ['rock', -3.2, -0.8]);
// Säle der Diener
const cutlery = set([G.tile, 3], ['long_table', 0, -2, 0, 0.9], ['urn', -2.6, -1.4], ['candles', 2.6, -1.6], ['crate', 3.4, -0.6, 0.2, 0.8]);
const servantBeds = set([G.wood, 3], ['bunk', -1.6, -2.2, 0], ['bunk', 1.4, -2.2, 0], ['crate', 3.2, -1, 0.3, 0.8], ['candles', 0, -0.7, 0, 0.8]);
const cloakroom = set([G.wood, 3], ['pelt_rack', -1.4, -2.3, 0], ['cloth_line', 1.6, -2.4, 0, 0.85], ['garden_bench', 0, -0.8, 0, 0.85], ['urn', -3.2, -1]);
// Neue Namen
const chisel = set([G.stone, 3], ['gravestone', -1.6, -2, 0.1, 1.1], ['table', 1.4, -1.8, -0.1, 0.85], ['rubble', 3, -1, 0.4, 0.7], ['stump', 0, -0.6, 0, 0.7]);
const wreaths = set([G.moss, 3], ['flower_bed', -1.8, -2, 0.1, 0.85], ['flower_bed', 1.8, -2, -0.1, 0.85], ['candles', 0, -1.6], ['garden_bench', 0, -3, 0, 0.9]);
// Park
const softest = set([G.moss, 3], ['haystack', -1.8, -2, 0.2, 0.8], ['straw_mat', 0.4, -1.4, 0.1, 1.2], ['flower_bed', 2.4, -2, -0.2, 0.8], ['lantern', -3.2, -1]);
const picnic = set([G.grass, 3], ['fur_rug', 0, -1.4, 0.1, 1.1], ['urn', -1.8, -1.6, 0, 0.8], ['crate', 1.8, -1.8, 0.3, 0.7], ['apple_tree', 0, -3.2, 0, 0.9]);

export const FREE: Record<string, ValeLook> = {
  // ------------------------------------------------------------ Die Vogelscheuche läuft weg: Korn, so weit man sieht, und mittendrin breite Fußspuren
  morning_scarecrow: {
    floor: G.field, ways: ['Weg durchs Korn'], brooks: [[[70, 120], [84, 98], [84, 70], [70, 60], [20, 64]]], wide: 1.6,
    land(c) { lake(c, { x: 92, z: 62 }, 14, SOLID.cliff, 1.8); lake(c, { x: 18, z: 20 }, 16, SOLID.cliff, 1.6); },
    shape: { _: blob(1.2, 1.06, 0.98), E: blob(1.4, 1.02, 1) },
    rooms: {
      S: room('Der leere Pfahl', (x) => { hero(x, 'banner_torn', 0.7, { scale: 1.6 }); scenes(x, 2.4, lostHat); rim(x, 9, ['fence', null, 'haystack'], 0.8); }),
      A: room('Das zertretene Weizenfeld', (x) => { hero(x, 'haystack', 1.3, { scale: 1.6 }); S.wheat(x, lay(x), 0.6, 0.35); scenes(x, 3.2, S.sheaves, lostHat); rim(x, 11, ['fence', null, 'bush'], 0.9); }),
      B: room('Der Rastplatz der Krähen', (x) => { scenes(x, 3, crowsNest, S.harvestCart); rim(x, 10, ['rock', 'fence', null]); }),
      C: room('Der Hof der Drescher', (x) => { hero(x, 'cart', 1.3, { scale: 1.4 }); scenes(x, 3.2, S.millYard, S.sheaves, S.vesper); rim(x, 12, ['haystack', 'barrel', null, 'fence'], 0.8); }, { homes: [1], cloths: 3, shape: (x) => { x.mid().paint(7, G.dirt, 1.4); } }),
      D: room('Die Hutspur im Korn', (x) => { S.wheat(x, lay(x), 0.66, 0.3); scenes(x, 3, lostHat); rim(x, 9, ['fence', 'bush', null]); }),
      E: room('Das Feld, auf dem sie wohnt', (x) => { hero(x, 'tree_dead', 0.8, { scale: 1.5 }); S.wheat(x, lay(x), 0.74, 0.2); scenes(x, 3.6, S.emptyStake, crowsNest); rim(x, 14, ['fence', 'haystack', null, 'rock'], 0.8); }, { cloths: 4 }),
    },
  },
  // ------------------------------------------------------------ Äpfel für alle: Baumreihe über Baumreihe am Hang, dazwischen Bienen
  morning_apples: {
    ways: ['Allee der Apfelbäume', 'Bienenweg', 'Allee der Apfelbäume', 'Weg der Fuhrwerke', 'Allee der Apfelbäume'],
    land(c) { lake(c, { x: 88, z: 20 }, 15, SOLID.cliff, 1.8); lake(c, { x: 74, z: 90 }, 17, SOLID.cliff, 2); },
    shape: { _: blob(1.4), E: court(1, 0.96, 0.24), K: blob(1) },
    rooms: {
      S: room('Der Karrenweg unter den Bäumen', (x) => { hero(x, 'apple_tree', 0.7, { scale: 1.6 }); scenes(x, 2.4, S.picking); rim(x, 9, ['fence', 'crate', null, 'bush']); }),
      A: room('Die Wiese der Bienenkörbe', (x) => { hero(x, 'apple_tree', 0.7, { scale: 1.4 }); scenes(x, 3.2, S.hives, S.beds); rim(x, 12, ['flower_bed', 'apple_tree', null, 'bush'], 0.9); }, { cloths: 3, shape: (x) => { x.mid().paint(5, G.moss, 1.8); } }),
      K: room('Das vergessene Baumhaus', (x) => { scenes(x, 2.4, ladder); rim(x, 8, ['bush', 'crate', null]); }),
      B: room('Der gedeckte Erntetisch', (x) => { scenes(x, 3, S.feastTable, ladder); rim(x, 10, ['crate', 'fence', null, 'barrel']); }),
      C: room('Die alte Apfelpresse', (x) => { hero(x, 'millstone', 1.2, { scale: 1.6 }); scenes(x, 3.2, S.press, jam, S.press); rim(x, 13, ['barrel', 'crate', null, 'barrel']); }, { cloths: 3, shape: (x) => { x.mid().paint(7, G.stone, 1); } }),
      E: room('Der Garten der Marmeladenköchin', (x) => { hero(x, 'hearth', 1.2, { scale: 1.1 }); scenes(x, 3.2, S.kitchenGarden, jam, S.beds); rim(x, 13, ['flower_bed', 'fence', null, 'urn']); }, { homes: [1], cloths: 3 }),
      X: room('Der Hang mit den ältesten Bäumen', (x) => { S.orchard(x, 0.4, 0.8); scenes(x, 3.2, S.picking, ladder); rim(x, 12, ['fence', 'bush', null, 'apple_tree'], 0.95); }, { cloths: 3 }),
    },
  },
  // ------------------------------------------------------------ Drei Stellen ohne Morgen: eine kahle Senke, in der jede Laterne ausgegangen ist
  morning_dark: {
    base: SOLID.cliff, ways: ['Hohlweg mit Feldsteinen', 'Pfad der Wegsteine', 'Hohlweg mit Feldsteinen', 'Hier haben sie gerastet', 'Pfad der Wegsteine', 'Hohlweg mit Feldsteinen'],
    land(c) { lake(c, { x: 66, z: 64 }, 18, SOLID.void, 2); lake(c, { x: 114, z: 116 }, 15, SOLID.forest, 2); },
    shape: { _: blob(1.7), E: blob(1.5, 1.02, 1) },
    rooms: {
      S: room('Der Rand der Senke', (x) => { hero(x, 'rock_large', 1.2, { scale: 1.4 }); scenes(x, 2.4, blownOut); rim(x, 9, ['rock', 'bush', null]); }),
      A: room('Die Weide ohne Hahnenschrei', (x) => { hero(x, 'tree_dead', 0.8, { scale: 1.5 }); scenes(x, 3, S.fold, hollow); rim(x, 12, ['fence', 'rock', null, 'tree_dead'], 0.9); }, { shape: (x) => { x.mid().paint(5, G.corrupted, 2); } }),
      B: room('Der Steinbruch im Halbdunkel', (x) => { scenes(x, 3, hollow, blownOut); rim(x, 10, ['rock', 'rock_large', null], 0.8); }),
      K: room('Das Nest der Eulen', (x) => { scenes(x, 2.2, hollow); rim(x, 8, ['rock', 'bush', null]); }),
      C: room('Der Platz der wachen Toten', (x) => { hero(x, 'statue', 0.8, { scale: 1.4 }); scenes(x, 3.2, S.sleepers, hollow, wakeful); rim(x, 13, ['gravestone', 'rock', null, 'fence'], 0.9); }, { shape: (x) => { x.mid().paint(6, G.corrupted, 2); } }),
      E: room('Der dunkelste Garten im Tal', (x) => { hero(x, 'greenhouse_wall', 1.2, { scale: 1.4 }); scenes(x, 3.4, blownOut, hollow, S.kitchenGarden); rim(x, 14, ['tree_dead', 'rock', null, 'fence'], 0.85); }, { shape: (x) => { x.mid().paint(7, G.corrupted, 2); } }),
    },
  },
  // ------------------------------------------------------------ Drei, die nicht schlafen können: Wiesen, auf denen schon hundert andere liegen
  morning_sleepless: {
    ways: ['Hier haben sie gerastet', 'Blumenrain', 'Pfad der Wegsteine', 'Hier haben sie gerastet', 'Blumenrain'], brooks: [[[4, 104], [40, 104], [50, 116], [58, 150]]], wide: 1.8,
    land(c) { lake(c, { x: 74, z: 38 }, 19, SOLID.water, 2.2); lake(c, { x: 142, z: 30 }, 14, SOLID.cliff, 1.8); },
    shape: { _: blob(1.4), A: court(0.98, 0.98, 0.2), X: blob(1.2, 1.08, 1) },
    rooms: {
      S: room('Die Wiese der frisch Eingeschlafenen', (x) => { hero(x, 'lantern', 0.5, { scale: 1.6 }); scenes(x, 2.4, S.sleepers); rim(x, 9, ['bush', 'flower_bed', null]); }),
      A: room('Bodos Kettenwinde', (x) => { hero(x, 'chain_pillar', 0.8, { scale: 1.3 }); scenes(x, 3.2, shackle, shackle); rim(x, 12, ['rock', 'chain_pillar', null, 'crate'], 0.85); }, { shape: (x) => { x.mid().paint(7, G.stone, 1); } }),
      B: room('Der Platz mit der Hängematte', (x) => { scenes(x, 3, hammock, wakeful); rim(x, 10, ['bush', 'log', null, 'flower_bed'], 0.9); }),
      C: room('Egils Holzstapel', (x) => { hero(x, 'charcoal_kiln', 1.3, { scale: 0.9 }); scenes(x, 3.2, logging, wakeful); rim(x, 13, ['firewood', 'stump', null, 'bush'], 0.9); }, { shape: (x) => { x.mid().paint(7, G.dirt, 1.4); } }),
      E: room('Die Wiese, auf der man flüstert', (x) => { hero(x, 'apple_tree', 0.7, { scale: 1.6 }); scenes(x, 3.2, S.sleepers, S.sleepers, hammock); rim(x, 13, ['flower_bed', 'bush', null, 'urn'], 0.9); }, { shape: (x) => { x.mid().paint(6, G.moss, 2); } }),
      X: room('Die große Schlafwiese', (x) => { hero(x, 'sun_gate', 1.2, { scale: 1.4 }); scenes(x, 3.2, S.sleepers, S.sleepers, S.beds); rim(x, 14, ['flower_bed', 'apple_tree', null, 'bush'], 0.9); }, { cloths: 4, shape: (x) => { x.mid().paint(8, G.moss, 2); } }),
    },
  },
  // ------------------------------------------------------------ Ein Feuer auf dem Hügel: in einer Schnecke hinauf, oben steht eine Bank mit Blick nach Osten
  morning_beacon: {
    base: SOLID.cliff, ways: ['Zaun mit Milchkannen', 'Hohlweg mit Feldsteinen', 'Allee der Apfelbäume', 'Hohlweg mit Feldsteinen', 'Pfad der Wegsteine'],
    land(c) { lake(c, { x: 28, z: 28 }, 18, SOLID.forest, 2.2); lake(c, { x: 144, z: 118 }, 14, SOLID.forest, 2); lake(c, { x: 94, z: 78 }, 9, SOLID.forest, 1.6); },
    shape: { _: blob(1.5), E: bowl(SOLID.cliff, 2) },
    rooms: {
      S: room('Der Fuß des Hügels', (x) => { hero(x, 'rune_stone', 0.8, { scale: 1.4 }); scenes(x, 2.4, S.shepherd); rim(x, 9, ['fence', 'bush', null, 'rock']); }),
      A: room('Der Holzstapel der Falter', (x) => { hero(x, 'firewood', 1.2, { scale: 1.8 }); scenes(x, 3.2, logging, S.fold); rim(x, 12, ['stump', 'log', null, 'bush'], 0.85); }, { shape: (x) => { x.mid().paint(6, G.dirt, 1.6); } }),
      B: room('Die Kehre am Bildstock', (x) => { scenes(x, 3, S.names, S.shepherd); rim(x, 10, ['rock', 'flower_bed', null]); }),
      C: room('Der Holzschlag am Steilhang', (x) => { hero(x, 'crane', 1.4, { scale: 0.9 }); scenes(x, 3.2, logging, logging); rim(x, 13, ['stump', 'rock', null, 'log'], 0.85); }, { shape: (x) => { x.mid().paint(7, G.dirt, 1.6); } }),
      D: room('Die letzte Weide vor dem Gipfel', (x) => { scenes(x, 3, S.fold, S.shepherd); rim(x, 10, ['fence', 'rock', null, 'bush']); }),
      E: room('Der Gipfel mit der Bank', (x) => { S.lookout(x); scenes(x, 3.4, outlook, S.shepherd); rim(x, 15, ['rock', 'flower_bed', null, 'bush', 'rock'], 0.9); }, { cloths: 4, shape: (x) => { x.mid().paint(7, G.moss, 1.6); x.mid().paint(3.6, G.stone, 0.4); } }),
    },
  },
  // ------------------------------------------------------------ Wer läutet da: Säle Wand an Wand, in jedem ein gedeckter Tisch und eine viel zu große Klingel
  morning_bells: {
    base: SOLID.wall, floor: G.tile, ways: ['Weg der Laternen', 'Prozessionsweg zur Kapelle', 'Weg der Laternen', 'Prozessionsweg zur Kapelle', 'Heckenweg im Schlossgarten'],
    land(c) { lake(c, { x: 22, z: 72 }, 19, SOLID.forest, 1.8); lake(c, { x: 98, z: 114 }, 20, SOLID.forest, 2); },
    shape: { _: square(0.98, 0.96, 0.14), S: square(1, 0.96, 0.3), X: square(1, 0.98, 0.3) },
    rooms: {
      S: room('Die Garderobe der Diener', (x) => { arch(x, 8.4, 1.2, 'sun_gate'); scenes(x, 2.4, cloakroom); rim(x, 9, ['urn', 'crate', null]); }),
      A: room('Der Schlafsaal, in dem keiner schläft', (x) => { hero(x, 'bunk', 1, { scale: 1.3 }); scenes(x, 3, servantBeds, servantBeds); rim(x, 12, ['bunk', 'crate', null, 'urn']); }, { walls: { ground: G.wood, cut: 0.14, panes: 2, rot: 0 }, cloths: 1 }),
      B: room('Der Gang mit den Klingelschnüren', (x) => { scenes(x, 3, cutlery, cloakroom); rim(x, 10, ['pillar', 'urn', null, 'candles']); }),
      C: room('Der Saal des guten Geschirrs', (x) => { hero(x, 'long_table', 1.3, { scale: 1.4 }); scenes(x, 3.2, cutlery, T.pantry, S.breakfast); rim(x, 13, ['pillar', 'urn', null, 'garden_bench'], 0.9); }, { walls: { ground: G.tile, cut: 0.16, panes: 2, rot: 0 } }),
      E: room('Die Kammer der Wachsreste', (x) => { hero(x, 'bookshelf', 0.9, { scale: 1.4 }); scenes(x, 3.2, T.linen, T.staffTable, servantBeds); rim(x, 13, ['candles', 'crate', null, 'barrel'], 0.95); }, { walls: { ground: G.wood, cut: 0.16, panes: 2, rot: 0 } }),
      X: room('Der stille Hof', (x) => { hero(x, 'well', 1, { scale: 1.3 }); scenes(x, 3, T.bower, S.beds); rim(x, 13, ['flower_bed', 'bush', null, 'garden_bench'], 0.9); }, { shape: (x) => { x.mid().paint(9, G.grass, 0.6); } }),
    },
  },
  // ------------------------------------------------------------ Die Namen auf den Steinen: eine helle Wiese voller Steine, jeder mit einer anderen Handschrift
  morning_names: {
    ways: ['Blumenrain', 'Pfad der Wegsteine', 'Prozessionsweg zur Kapelle', 'Pfad der Wegsteine', 'Blumenrain'],
    land(c) { lake(c, { x: 82, z: 54 }, 21, SOLID.cliff, 2.4); lake(c, { x: 148, z: 104 }, 14, SOLID.water, 1.8); },
    shape: { _: blob(1.3), C: court(1, 0.94, 0.3), E: blob(1.2, 1.04, 1) },
    rooms: {
      S: room('Der Weg der letzten Schritte', (x) => { hero(x, 'sun_gate', 1.2, { scale: 1.3 }); scenes(x, 2.4, S.beds); rim(x, 9, ['flower_bed', 'bush', null]); }),
      A: room('Der Stein der Bäckerin', (x) => { hero(x, 'statue', 0.8, { scale: 1.3 }); scenes(x, 3, S.names, wreaths); rim(x, 12, ['gravestone', 'flower_bed', null, 'candles'], 0.9); }, { cloths: 3 }),
      B: room('Der Platz des Steinmetzen', (x) => { scenes(x, 3, chisel, S.vesper); rim(x, 10, ['rock', 'gravestone', null, 'bush'], 0.9); }),
      C: room('Die Reihe der Familie Brandt', (x) => { hero(x, 'apple_tree', 0.7, { scale: 1.5 }); scenes(x, 3.2, S.names, wreaths, S.names); rim(x, 13, ['gravestone', 'bush', null, 'flower_bed'], 0.9); }, { cloths: 3, walls: { ground: G.grass, cut: 0.4, hedge: true } }),
      D: room('Die Bank mit dem Holzhund', (x) => { scenes(x, 3, wreaths, chisel); rim(x, 10, ['flower_bed', 'rock', null, 'bush'], 0.9); }),
      E: room('Der letzte freie Stein', (x) => { hero(x, 'rune_stone', 0.8, { scale: 1.9 }); scenes(x, 3.4, S.names, T.farewell, S.names); rim(x, 14, ['gravestone', 'flower_bed', null, 'candles', 'bush'], 0.9); }, { cloths: 4, shape: (x) => { x.mid().paint(6, G.moss, 1.8); } }),
    },
  },
  // ------------------------------------------------------------ Maera schläft aus: Park mit Betten in jeder Härte
  morning_nap: {
    ways: ['Heckenweg im Schlossgarten', 'Rosenbögen', 'Blumenrain', 'Allee der Apfelbäume', 'Blumenrain'], brooks: [[[100, 154], [104, 122], [96, 100], [126, 88], [156, 92]]], wide: 1.8,
    land(c) { lake(c, { x: 28, z: 80 }, 20, SOLID.water, 2.2); lake(c, { x: 124, z: 120 }, 16, SOLID.cliff, 2); lake(c, { x: 48, z: 40 }, 17, SOLID.cliff, 1.8); },
    shape: { _: blob(1.3), A: court(1, 0.96, 0.4), C: bowl(SOLID.forest, 2.4) },
    rooms: {
      S: room('Der Parkeingang im Halbschlaf', (x) => { hero(x, 'sun_gate', 1.2, { scale: 1.3 }); scenes(x, 2.4, T.bower); rim(x, 9, ['bush', 'urn', null, 'flower_bed'], 0.9); }),
      A: room('Vier Strohbetten im Heckenhof', (x) => { hero(x, 'haystack', 1.3, { scale: 1.5 }); scenes(x, 3, softest, S.sheaves); rim(x, 12, ['haystack', 'fence', null, 'bush'], 0.75); }, { cloths: 3, walls: { ground: G.grass, cut: 0.4, hedge: true } }),
      B: room('Der Weg der Gähnenden', (x) => { scenes(x, 3, picnic, S.jetty); rim(x, 10, ['reeds', 'garden_bench', null, 'bush'], 0.9); }),
      C: room('Das weiche Rondell', (x) => { hero(x, 'statue', 0.8, { scale: 1.4 }); scenes(x, 3.2, S.sleepers, softest, S.beds); rim(x, 13, ['flower_bed', 'bush', null, 'urn'], 0.9); }, { shape: (x) => { x.mid().paint(7, G.moss, 1); } }),
      E: room('Der beste Apfelbaum im Tal', (x) => { hero(x, 'apple_tree', 0.7, { scale: 2 }); scenes(x, 3.2, picnic, S.linnsSwing); rim(x, 13, ['flower_bed', 'bush', null, 'apple_tree'], 0.9); }, { shape: (x) => { x.mid().paint(6, G.moss, 2); } }),
      X: room('Das Frühstück auf der Wiese', (x) => { hero(x, 'long_table', 1.3, { scale: 1.2 }); scenes(x, 3, S.breakfast, S.feastTable); rim(x, 13, ['flower_bed', 'garden_bench', null, 'bush'], 0.9); }),
    },
  },
};
