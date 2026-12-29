/** Handgesetzte Orte im Land im Morgen, dritter Teil: hohes Korn, Obstwiesen, Senke ohne Morgen, Weg zur Schlafwiese. Aufbau: morningland_platz.ts. */
import { G, SOLID, lake, type ValeLook } from './morningland_kit';
import { korn, matten, platz, zaun, type Piece } from './morningland_platz';
import { amWeg, type Patch } from './orte_kit';

const Q = Math.PI / 2;
/** Breite Fußstapfen im Korn, von (r0, f0) nach (r1, f1) */
const stapfen = (n: number, r0: number, f0: number, r1: number, f1: number): Patch[] => Array.from({ length: n }, (_, i): Patch => { const t = i / (n - 1), side = i % 2 ? 0.8 : -0.8; return [G.dirt, r0 + (r1 - r0) * t, f0 + (f1 - f0) * t + side, 1.15, 0.75, 0.2, 0.3 * side, 'rund']; });

/** Die Vogelscheuche läuft weg: Korn, so weit man sieht, und mittendrin breite Fußstapfen. Licht: der freie Himmel, sonst nichts. */
export const SCARECROW: ValeLook = {
  floor: G.field, ways: ['Weg durchs Korn'], brooks: [[[70, 120], [84, 98], [84, 70], [70, 60], [20, 64]]], wide: 1.6,
  land(c) { lake(c, { x: 92, z: 62 }, 14, SOLID.cliff, 1.8); lake(c, { x: 18, z: 20 }, 16, SOLID.cliff, 1.6); },
  rooms: {
    // Hier stand sie dreißig Jahre. Das Seil hängt noch, die Krähen wissen auch nichts
    S: platz('Der leere Pfahl', {
      umriss: [[0, 0, 10, 7.4, 0]], rau: 0.7,
      floor: [[G.dirt, -1, -5.6, 3, 1.8, 0.8, 0, 'rund'], ...stapfen(6, 0, -3.6, 8, 2)],
      tall: [['banner_torn', -1, -6.6, 0, 1.6, 0], ['haystack', -7.6, -5.4, 0.3, 1.4, 1]],
      set: [...korn(2.6, -7, 9.6, -4.8), ...korn(-9.8, 1.4, -6.2, 6.8), ['sacks', -3.4, -6, 0.5, 0.9], ['fence', -8.6, -1.6, 1.3, 1, 2], ['weapon_rack', 7.4, -2.6, -0.5, 0.9, 2]],
    }),
    // Der größte Schober des Tals, und jemand ist mitten hindurchgelaufen
    A: platz('Das zertretene Weizenfeld', {
      umriss: [[0, 0, 13, 9, 0]], rau: 0.8,
      floor: [[G.path, 0, 0, 5, 3, 1, 0, 'rund'], ...stapfen(8, -10, 6.4, 10, 1.6)],
      tall: [['haystack', -1.2, -6.8, 0.2, 1.9, 0]],
      set: [...korn(-12.4, 4, -4, 8.6, 5), ...korn(2.4, 4, 12.4, 8.6, 6), ...korn(10.4, -3, 12.6, 1), ['haystack', 2, -7.4, 0.8, 1, 1], ['haystack', -11.6, 1.8, 0.3, 1, 1], ['cart', 9.4, -0.6, -0.5, 1.1, 1]],
      tuch: [[-6, 2], [2.6, -4], [-3, 6.6], [8.4, 3.4]],
    }),
    // Der einzige Baum weit und breit gehört ihnen
    B: platz('Der Rastplatz der Krähen', {
      umriss: [[0, 0, 10.4, 7, 0, 'rund'], [-4, -4, 6, 4, 0]], rau: 1.2,
      floor: [[G.dirt, -4, -3.4, 5, 3, 1, 0, 'rund'], [G.moss, -7, 3, 3, 3, 1.2, 0, 'rund'], [G.path, 3, 2, 6, 2, 0.9, 0.2, 'rund']],
      tall: [['tree_dead', -4.4, -5.6, 0.3, 1.35, 1], ['rock_large', -9, -2.4, 0.5, 1.1, 0]],
      set: [['bones', -2.2, -3.8, 0.4, 0.9, 2], ['bones', -6.6, -2.4, 1.6, 0.8, 1], ['fence', 1.4, -6, -0.1, 1, 2], ['fence', 4.8, -5.8, 0.1, 1, 0], ['haystack', 8.4, -4.8, 0.4, 0.8, 1], ['stump', -7.6, 1.6, 0.3, 1.1, 1], ['rock', -6, 5.4, 0, 1.1, 2]],
      tuch: [[3.4, -3.2], [-5.4, 2.4], [6, 4.6]],
    }),
    // Auf der Tenne liegt noch das Stroh vom letzten Schlag
    C: platz('Der Hof der Drescher', {
      umriss: [[0, 0, 12.8, 8.6, 0], [4, -4, 8.6, 5.4, 0]], rau: 0.6,
      floor: [[G.dirt, 3, -1, 9, 6, 0.8, 0, 'rund'], [G.tile, 5, -1.6, 4, 2.8, 0.3, 0, 'rund'], [G.stone, 4, -4.6, 6, 1.2, 0.3]],
      haus: [[3.4, -7.2, 0, 1.03, -1, 1]],
      set: [['haystack', 9.4, -5.6, 0.3, 1.4, 2], ['flour_sacks', 8.2, -3.4, 0.3, 1.1, 1], ['millstone', 10.4, 1, -0.8, 1.1, 1021], ['cart', 9.8, 5, -0.8, 1.2, 0], ['weapon_rack', -1.6, -5.4, 0.2, 1, 2], ['barrel', 11.4, -2.6, 0, 1.1, 1], ...korn(-12, 4.4, -5.6, 8, 5), ['haystack', 5, 6.4, 0.4, 0.9, 1]],
      tuch: [[-4, 3], [6.4, 3.4]],
    }),
    // Ein Hut, so groß wie ein Wagenrad, lag genau hier
    D: platz('Die Hutspur im Korn', {
      umriss: [[0, 0, 11, 7.6, 0]], rau: 0.7,
      floor: [[G.path, -2, -1, 4, 5, 1, 0.3, 'rund'], [G.dirt, 6, 0.4, 2.4, 1.8, 0.6, 0, 'rund'], ...stapfen(5, 1, -3, 8, 3.4)],
      tall: [['haystack', 4.6, -5.8, 0.2, 1.8, 2]],
      set: [...korn(7.6, -7, 11, -2, 7), ...korn(3.4, 3.4, 10.6, 7.4, 8), ...korn(-10.8, -6.4, -7.4, -2.6), ['straw_mat', 6, 0.4, 0.3, 0.7, 1], ['fence', 9.8, 1.4, 1.4, 1, 2]],
      tuch: [[2.6, -2.8], [-6, -1.4], [0.8, 5.6]],
    }),
    // Ihr eigenes Feld. Sie hat es rundherum stehen lassen und in der Mitte getanzt
    E: platz('Das Feld, auf dem sie wohnt', {
      umriss: [[0, 0, 15.4, 10.6, 0, 'rund'], [-3, -5, 9, 5, 0]], rau: 0.9,
      floor: [[G.dirt, 0, 0, 7, 5, 1, 0, 'rund'], [G.path, 4, -1, 5, 2.4, 1, 0.5, 'rund'], ...stapfen(5, -9, 3, -2, -3)],
      tall: [['tree_dead', -3.4, -6.8, 0.2, 1.7, 0], ['banner_torn', -8, -5.4, 0.3, 1.5, 1]],
      set: [...korn(-13.6, -4, -9.6, 5, 6), ...korn(-8, 6, 8, 9.6, 7), ...korn(10.4, 2.6, 13.8, 6, 5), ...korn(0.6, -8.8, 5, -6.6), ['bones', -5.4, -4.4, 0.5, 0.9, 2], ['haystack', -10.6, -5.6, 0.4, 1.2, 1], ['fence', 1.4, -5.8, 0, 1, 2], ['sacks', -6.6, -6.8, 0.5]],
      tuch: [[-5, -2.4], [-7.6, 4], [5, 5], [11.4, 1.6]],
    }),
  },
  legs(c, p) { amWeg(c, p, 'A', 'B', 0.5, ['haystack', 3.6, 0, 0.3, 1.1, 1], ['sacks', -3, 0, 0.4]); amWeg(c, p, 'D', 'E', 0.5, ['banner_torn', 3.2, 0, Q, 1.2, 0], ['haystack', -3.6, 0.6, 0.4, 1, 1]); },
};

/** Äpfel für alle: Baumreihe über Baumreihe am Hang, dazwischen Bienen. Licht: was durch die Kronen fällt, dazu das Herdfeuer der Köchin. */
export const APPLES: ValeLook = {
  ways: ['Allee der Apfelbäume', 'Bienenweg', 'Allee der Apfelbäume', 'Weg der Fuhrwerke', 'Allee der Apfelbäume'],
  land(c) { lake(c, { x: 88, z: 20 }, 15, SOLID.cliff, 1.8); lake(c, { x: 74, z: 90 }, 17, SOLID.cliff, 2); },
  rooms: {
    // Drei Bäume Schatten, dann beginnt der Hang
    S: platz('Der Karrenweg unter den Bäumen', {
      umriss: [[0, 0, 10, 7, 0, 'rund'], [0, -5, 9.6, 3.4, 0]],
      floor: [[G.moss, -4, -4, 7, 3, 1.2, 0, 'rund'], [G.path, 4, 1, 7, 2.2, 0.8, 0.2, 'rund'], [G.dirt, -7, 3, 3, 2, 1, 0, 'rund']],
      tall: [['apple_tree', -7.4, -4.8, 0.3, 1.5, 1], ['apple_tree', -1.4, -7, 1.2, 1.5, 2], ['apple_tree', 5.4, -6.6, 2, 1.5, 0]],
      set: [['cart', -8, 1.4, 0.7, 1.2, 0], ['crate', -4, -5.6, 0.2, 1, 1], ['crate', 2.2, -6.2, 0.5, 1, 1], ['barrel', 8.4, -4.4, 0, 1, 0], ['fence', -5.8, 5.4, 0.5, 1, 0]],
    }),
    // Sie summen lauter, wenn die Verlorenen kommen
    A: platz('Die Wiese der Bienenkörbe', {
      umriss: [[0, 0, 12, 8.4, 0, 'rund'], [6, -4, 6.4, 5, 0]],
      mark: [4.6, -3.6],
      floor: [[G.moss, 6, -3, 6, 4.4, 1.2, 0, 'rund'], [G.dirt, 4.6, -3.6, 2, 1.6, 0.8, 0, 'rund'], [G.path, -3, 0.6, 7, 2, 1, 0, 'rund']],
      tall: [['apple_tree', 10.4, -5, 0.4, 1.8, 2], ['apple_tree', 3.4, -7.6, 1.4, 1.4, 1]],
      set: [['flower_bed', 7.4, -5.4, 0.1, 1.1, 0], ['flower_bed', 7.6, 0.4, 0.3, 1.1, 1], ['flower_bed', 10, 1.4, 0.5, 1.1, 2], ['garden_bench', 11, -1.4, -1.2, 1, 0], ['beehive', 8.8, -2.4, -0.4, 1.2, 0], ['fence', 1.2, -6.6, 0.1, 1, 0], ['barrel', 9.6, 3.8, 0, 1, 1]],
      tuch: [[1, -3.8], [9.4, 5.4], [-4.4, 3.6]],
    }),
    // Eine Plattform im Baum, zwei Kisten, ein Fernrohr aus Pappe
    K: platz('Das vergessene Baumhaus', {
      umriss: [[0, 0, 8, 5.8, 0, 'rund'], [-3, -3.4, 4.6, 3, 0]],
      floor: [[G.moss, -3, -2, 4.4, 3.4, 1, 0, 'rund'], [G.wood, -4.6, -2.4, 2, 1.4, 0.2]],
      tall: [['tree_twisted', -5, -4.6, 0.4, 1.2, 2], ['prop_beam', -2.4, -4.2, 0, 1.1, 0]],
      set: [['blocks', -6.6, 0.6, 0.7, 0.8, 0], ['crate', -4.4, 1.6, 0.3, 1, 1], ['bush', 2.6, 4.6]],
    }),
    // Gedeckt für die ganze Mannschaft. Die Wimpel hat Linn genäht
    B: platz('Der gedeckte Erntetisch', {
      umriss: [[0, 0, 10.4, 7, 0], [3, -4, 8, 4, 0]], rau: 0.8,
      floor: [[G.dirt, 5, -3.6, 6, 2.4, 0.8, 0, 'rund'], [G.moss, -7, 1, 3.4, 4, 1, 0, 'rund'], [G.path, 1, 1, 6, 2, 0.9, 0.2, 'rund']],
      tall: [['bunting', 4.6, -5.9, -0.05, 1.1, 0], ['apple_tree', 11.4, -5, 0.5, 1.3, 1], ['apple_tree', -8.4, -4.8, 0.2, 1.6, 0]],
      set: [['long_table', 3.2, -4.4, -0.05, 1.15, 0], ['feast', 6.8, -4.5, 0.05, 1.2, 0], ['long_table', -7.6, 0.6, 1.3, 1.1, 1], ['barrel', -5.4, 4.4, 0, 1.1, 2], ['crate', -8, 4.4, 0.3, 1, 1], ['haystack', 9, -1.8, 0.4, 0.7, 1]],
      tuch: [[2, -1.8], [-4.4, 2], [3.4, 5.6]],
    }),
    // Ein Mahlgang, höher als ein Haus. Was darunterkommt, wird Most
    C: platz('Die alte Apfelpresse', {
      umriss: [[0, 0, 12.8, 8.4, 0], [4, -4, 8, 5, 0]], rau: 0.6,
      mark: [5.4, -1.4],
      floor: [[G.stone, 4, -2, 8.6, 5, 0.5, 0, 'rund'], [G.tile, 3, -5, 4, 2, 0.2], [G.dirt, -5, 5, 4, 2.6, 1, 0, 'rund']],
      tall: [['millstone', 2.4, -6.4, 0, 1.45, 1020], ['cask', 8.4, -6, -0.2, 1.15, 0], ['cask', 12, -3.6, -0.9, 1.1, 0]],
      set: [['crate', -0.8, -5.4, 0.2, 1, 1], ['crate', 5.4, -5.4, 0.6, 1, 1], ['barrel', 11, 0, 0, 1.2, 0], ['barrel', 10.8, 1.6, 0, 1.1, 0], ['cart', 9.6, 5, -0.8, 1.2, 1], ['sacks', -10.6, 4, 0.4, 1.1]],
      tuch: [[-1.4, -3.2], [7.6, 3], [-5, 3.4]],
    }),
    // Vier Töpfe, ein Löffel. Es riecht im halben Tal nach Zimt
    E: platz('Der Garten der Marmeladenköchin', {
      rand: [SOLID.forest, 3], umriss: [[0, 0, 12.8, 9.8, 0], [4, 0, 9.4, 11, 0]], rau: 0.6,
      mark: [-1.4, 5],
      floor: [[G.grass, 0, 0, 15, 12, 0.5], [G.stone, 4.8, -2, 4.4, 2.8, 0.4, 0, 'rund'], [G.field, 11, 3, 2, 5, 0.3], [G.path, -3, 0.6, 7, 2, 0.8, 0, 'rund']],
      tall: [['hearth', 5, -2.8, 0, 1.15, 1020], ['farmhouse', 11, -8.4, -0.3, 0.95, 1]],
      set: [['table', 2.4, 1, 0.1, 1.1, 1], ['urn', 3, -1.6, 0, 1.2], ['urn', 7, -1.4, 0, 1.2], ['urn', 7.4, -2.8, 0, 1], ['crate', 2.2, -3.2, 0.3, 1, 1], ['firewood', 5.4, 0.4, 0.2, 0.9, 0], ...[-1.6, 1, 3.6, 6.2].map((f, i): Piece => ['flower_bed', 11.6, f, Q, 1.1, i % 3]), ['beehive', -11, 5.6, 0.9, 1.2, 1], ['beehive', -10, 7.2, 0.6, 1.2, 0]],
      tuch: [[-5.4, 3.6], [5.6, 5], [9.6, 0.6]],
    }),
    // Diese Sorten hat noch der Urgroßvater von Karhaz gepflanzt
    X: platz('Der Hang mit den ältesten Bäumen', {
      umriss: [[0, 0, 14.4, 9.4, 0, 'rund'], [-3, -5, 11, 4.6, 0]], rau: 1.2,
      floor: [[G.moss, -4, -4, 10, 4.4, 1.2, 0, 'rund'], [G.dirt, -8, 3, 4, 3, 1.2, 0, 'rund'], [G.path, 5, 0, 8, 2.6, 0.9, 0, 'rund']],
      tall: [['tree_twisted', -4, -6.6, 0.2, 1.35, 1], ['apple_tree', -11, -4.6, 1, 1.8, 0], ['apple_tree', 3.6, -7, 2, 1.8, 2], ['apple_tree', 10.6, -6, 0.5, 1.6, 1]],
      set: [['cart', -9.6, 1.4, 0.5, 1.3, 0], ['crate', -7, 0.6, 0.2, 1, 1], ['crate', -7.4, 2.8, 0.6, 1, 1], ['crate', 0.4, -5.6, 0.3, 1, 1], ['garden_bench', 6.6, -5, -0.2, 1, 0], ['fence', -9, 6.6, 0.5, 1, 0], ['fence', -5.8, 7.8, 0.2, 1, 2], ['rock_large', 7, 7, 0.4, 0.7, 2]],
      tuch: [[-1, -3.4], [-4.6, 5], [6, 4.8]],
    }),
  },
  legs(c, p) { for (const [a, b] of [['S', 'A'], ['B', 'C'], ['E', 'X']] as const) amWeg(c, p, a, b, 0.5, ['crate', 3, 0, 0.3, 1, 1], ['crate', 3.2, 1.3, 0.8, 1, 0], ['barrel', -3, 0, 0, 1, 0]); amWeg(c, p, 'C', 'E', 0.5, ['cart', 3.8, 0, 0.3, 1.1, 0]); },
};

/** Drei Stellen ohne Morgen: eine kahle Senke um ein schwarzes Loch. Licht: Violett aus den Rissen; jede Laterne hier ist ausgegangen. */
export const DARK: ValeLook = {
  base: SOLID.cliff, ways: ['Hohlweg mit Feldsteinen', 'Pfad der Wegsteine', 'Hohlweg mit Feldsteinen', 'Hier haben sie gerastet', 'Pfad der Wegsteine', 'Hohlweg mit Feldsteinen'],
  land(c) { lake(c, { x: 66, z: 64 }, 18, SOLID.void, 2); lake(c, { x: 114, z: 116 }, 15, SOLID.forest, 2); },
  rooms: {
    // Bis hierher wächst Gras. Dahinter hört es einfach auf
    S: platz('Der Rand der Senke', {
      umriss: [[0, 0, 9.8, 7, 0, 'rund'], [4, -4, 6, 3.6, 0]], rau: 1.4,
      riss: [[SOLID.void, 8.6, 4.8, 3.4, 2.4, 0.4, 0, 'rund']],
      floor: [[G.moss, 3, -4, 6, 3, 1.4, 0, 'rund'], [G.corrupted, 5, 3, 5, 3, 1.4, 0, 'rund']],
      tall: [['rock_large', 4.6, -7.4, 0.3, 1.5, 3], ['tree_dead', 8.8, -4.6, 0.4, 1.1, 2]],
      set: [['garden_bench', 7, -2.4, -0.8, 1.1, 0], ['fence', 6.6, 1, -0.4, 1, 2], ['crystal_violet', 9.6, 1.2, 0.3, 0.9, 1], ['rock', 5.4, 5.4, 0, 1.2, 0]],
    }),
    // Der Hahn hat dreimal angesetzt und es dann gelassen
    A: platz('Die Weide ohne Hahnenschrei', {
      umriss: [[0, 0, 12, 8, 0, 'rund'], [0, -5, 9, 4, 0]], rau: 1.2,
      mark: [6.4, -3],
      floor: [[G.corrupted, 5, -2, 6, 4, 1.4, 0, 'rund'], [G.dirt, -4, -4.6, 5, 2.4, 1, 0, 'rund'], [G.moss, -7, 3, 4, 3, 1.4, 0, 'rund']],
      tall: [['house_ruin', -1.8, -7.2, 0.1, 0.75, 0]],
      set: [['fence', -8.2, -4.2, 0.1, 1, 0], ['fence', -10, -1.4, Q, 1, 2], ['hen', -7.4, -2.4, 0.4], ['hen', -5.6, -2.8, 2], ['hen', -3.4, -3, 4], ['bath_tub', 1.4, -5.4, 0.2, 1, 1021], ['crystal_violet', 9.8, -4, 0.4, 1, 0], ['crystal_violet', 4, -6.4, 1, 0.8, 2]],
      tuch: [[-6, 0.6], [2.6, -3], [10, 0.6], [0, 5.4]],
    }),
    // Der letzte Block hängt noch am Kran. Dann ging das Licht aus
    B: platz('Der Steinbruch im Halbdunkel', {
      umriss: [[0, 0, 10.2, 7, 0], [-4, -4, 6.4, 4, 0]], rau: 1.3,
      floor: [[G.stone, -4, -3.4, 6, 3.4, 0.6], [G.corrupted, 6, 4, 4, 3, 1.4, 0, 'rund'], [G.dirt, 1, 1, 5, 3, 1.2, 0, 'rund']],
      tall: [['crane', -1.8, -5.4, 0.5, 1.25, 1], ['stairs', -7.4, -5.6, 0.1, 1.05, 1]],
      set: [['blocks', -4.4, -4, 0.2, 1.2, 0], ['blocks', 1.4, -5.2, 0.1, 1.3, 0], ['rock_large', -9.4, -2.4, 0.5, 0.9, 2], ['rock_large', 8.6, 3.2, 0.7, 0.8, 1], ['crystal_violet', 8, 1.2, 0.2, 0.9, 0], ['cart', 6.4, 5.6, -0.6, 1, 1]],
      tuch: [[-4.4, -1.8], [6.4, -1], [2.4, 5]],
    }),
    // In einem Turm ohne Dach sitzen neun Eulen und warten auf die Nacht, die nie aufhört
    K: platz('Das Nest der Eulen', {
      umriss: [[0, 0, 8, 6, 0, 'rund'], [-3, -2, 5, 4, 0]], rau: 1.2,
      floor: [[G.corrupted, -2, -1, 5, 3.4, 1.2, 0, 'rund']],
      tall: [['tower_ruin', -5.6, -4.4, 0.3, 0.7, 0]],
      set: [['bones', -3, 0.4, 0.4, 0.9, 1], ['rock', 5.4, 3, 0, 1.1, 1], ['crystal_violet', -6.4, 1.6, 0.6, 0.8, 1]],
    }),
    // Acht Särge, alle offen. Die Bewohner sitzen daneben und sagen, sie seien nicht müde
    C: platz('Der Platz der wachen Toten', {
      umriss: [[0, 0, 12.8, 8.6, 0, 'rund'], [-5, -3, 7, 6, 0]], rau: 1.2,
      mark: [6, -5],
      floor: [[G.corrupted, 4, -3, 7, 4, 1.4, 0, 'rund'], [G.stone, -7.4, -1, 5, 5, 0.6, 0, 'rund'], [G.dirt, -7.4, -1, 2, 1.6, 0.8, 0, 'rund']],
      tall: [['statue', -9.4, -5.8, 0.3, 1.8, 2]],
      set: [['campfire', -7.6, -0.8, 0, 0.9, 1], ['coffin', -11, -2, 0.9, 1, 2], ['coffin', -10.8, 1.4, 1.5, 1, 2], ['coffin', -8.4, 3.6, 2.4, 1, 2], ['log', -5, 1.4, 2, 0.75, 0], ['log', -7, -3.6, 0.2, 0.75, 1], ['gravestone', -5.6, 6, 0.3, 1.1, 2], ['gravestone', 9.6, -6.4, -0.3, 1.1, 1], ['crystal_violet', 11, -4, 0.4, 1, 0], ['crystal_violet', 3.4, -7.6, 1, 0.9, 2]],
      tuch: [[1.4, -4], [-3.4, 4.6], [8.6, -1.2], [0.8, 6.8]],
    }),
    // Das Glas ist nach innen gefallen. In den Beeten wachsen nur noch Splitter
    E: platz('Der dunkelste Garten im Tal', {
      umriss: [[0, 0, 13.8, 9, 0], [4, 3, 9.4, 7, 0]], rau: 1,
      riss: [[SOLID.void, 0, 8.4, 4.4, 1.8, 0.4, 0, 'rund']],
      mark: [8.6, -2.4],
      floor: [[G.corrupted, 7, -1, 7, 6, 1.4, 0, 'rund'], [G.tile, 9.6, -4, 4.4, 2.4, 0.4, -0.2], [G.field, -7.4, 5, 4, 2, 0.3], [G.corrupted, -10, -1, 4, 4, 1.6, 0, 'rund'], [G.field, 5, 5, 3, 1.4, 0.3], [G.field, 10.6, 4.4, 2.4, 1.6, 0.3]],
      tall: [['greenhouse_wall', 9.4, -5.6, 0.1, 1.3, 1], ['greenhouse_wall', 12.8, -4, -0.6, 1.3, 1]],
      set: [['crystal_violet', 5.4, -4.6, 0.4, 1.1, 2], ['crystal_violet', 12, 0.8, 1, 1, 0], ['thorns', 4.4, 5, 0, 1.2, 0], ['thorns', 6.6, 5.2, 1, 1.2, 1], ['thorns', 10, 4.6, 2, 1.2, 2], ['urn', 8, 2.4, 0, 1.3], ['garden_bench', 12.4, 3, -Q, 1.1, 0], ['well', -6.6, 5.4, 0.3, 1.2, 1], ['thorns', -9.6, 5, 0, 1.2, 0], ['thorns', -4, 6.6, 1, 1.1, 2], ['crystal_violet', -12, 2, 0.3, 1, 1], ['fence', -10.6, 6.6, 0.8, 1, 2]],
      tuch: [[5, 1.6], [10.4, 2], [-6, 4.6], [3, -2.4]],
    }),
  },
  legs(c, p) { for (const [a, b] of [['S', 'A'], ['B', 'C'], ['C', 'E']] as const) amWeg(c, p, a, b, 0.5, ['crystal_violet', 3.2, 0, 0.3, 0.9, 0], ['rock_large', -3.9, 0, 0.5, 0.7, 2]); },
};

/** Drei, die nicht schlafen können: Wiesen, auf denen schon hundert andere liegen. Licht: Nachtlichter zwischen den Matten. */
export const SLEEPLESS: ValeLook = {
  ways: ['Hier haben sie gerastet', 'Blumenrain', 'Pfad der Wegsteine', 'Hier haben sie gerastet', 'Blumenrain'], brooks: [[[4, 104], [40, 104], [50, 116], [58, 150]]], wide: 1.8,
  land(c) { lake(c, { x: 74, z: 38 }, 19, SOLID.water, 2.2); lake(c, { x: 142, z: 30 }, 14, SOLID.cliff, 1.8); },
  rooms: {
    // Fünf sind heute dazugekommen. Einer hat seine Mütze an den Ast gehängt
    S: platz('Die Wiese der frisch Eingeschlafenen', {
      umriss: [[0, 0, 10, 7.2, 0, 'rund'], [3, -4, 7, 4, 0]],
      floor: [[G.moss, 3, -4, 7, 3.6, 1.2, 0, 'rund'], [G.path, -3, 3, 5, 2.4, 1, -0.6, 'rund']],
      tall: [['apple_tree', -1.6, -7.2, 0.4, 1.6, 0]],
      set: [...matten(4, 2, -4.6, 8.8, -4.4), ...matten(2, 7.4, -1.4, 8.6, 1.2), ['lantern', 5, -6.6, 0, 1.1, 0], ['candles', 6, -3, 0, 0.9, 0], ['flower_bed', -7.4, -3.4, 0.5, 1, 1], ['garden_bench', -8.4, 0.4, 1.2, 1, 2]],
    }),
    // Die Kette zog einmal die Sonne. Er zieht noch, obwohl das andere Ende lose ist
    A: platz('Bodos Kettenwinde', {
      umriss: [[0, 0, 12.8, 8.6, 0], [-5, -3, 8, 6, 0]], rau: 0.7,
      mark: [-3.4, -2.6],
      floor: [[G.stone, -5, -2, 7, 4.6, 0.5, 0, 'rund'], [G.dirt, 8, 3, 4, 3, 1, 0, 'rund'], [G.path, 1, 1, 2.4, 7, 0.9, 0.1, 'rund']],
      tall: [['chain_pillar', -10.4, -5, 0.5, 1.5, 0], ['chain_link', -6, -6.4, 0.1, 1.5, 1021], ['chain_link', 9.6, 2, -0.6, 1.3, 1020]],
      set: [['chain_link', -11.4, 0.4, 1.3, 1.1, 1022], ['chain_link', 8.6, 5.4, -0.2, 1, 1021], ['log', -9, 5, 0.3, 0.8, 0], ['crate', -6.4, 6, 0.2, 1, 2], ['barrel', 11, -2, 0, 1.1, 0], ['lantern', -2.6, -6.6, 0, 1.2, 0], ['rock', 6.8, 7, 0, 1.2, 2]],
      tuch: [[-6.4, 2.4], [6.4, 0], [-0.6, -5], [5.4, 6]],
    }),
    // Wer hier liegt, schläft auch nicht, aber er schaukelt
    B: platz('Der Platz mit der Hängematte', {
      umriss: [[0, 0, 10.4, 7, 0, 'rund'], [5, -4, 6, 4, 0]],
      floor: [[G.moss, 5, -4, 6, 3, 1.2, 0, 'rund'], [G.dirt, -7, 3, 3, 2.4, 1, 0, 'rund'], [G.path, 3, 2, 6, 2, 0.9, 0.2, 'rund']],
      tall: [['apple_tree', 2.4, -6.8, 0.2, 1.4, 1], ['apple_tree', 9.6, -6, 1, 1.4, 0], ['laundry', 5.8, -4.6, -0.1, 1]],
      set: [['fur_rug', 6, -2.8, 0.2, 0.9, 1020], ['urn', 8.4, -3, 0, 1], ['campfire', -7.4, 2.4, 0, 0.9, 1], ['log', -9.4, 1.4, 1, 0.7, 0], ['log', -5.8, 4.8, 0.3, 0.7, 1], ['lantern', -8, -3, 0, 1.1, 0], ['stump', -9, 4.6, 0.3, 1, 0]],
      tuch: [[10, -2.4], [-4.4, 0.4], [2.2, 5.4]],
    }),
    // Ordentlich nach Länge gestapelt. Er zählt jede Nacht nach, für wen es reicht
    C: platz('Egils Holzstapel', {
      umriss: [[0, 0, 12.8, 10, 0, 'rund'], [5, 0, 8.6, 9, 0]], rau: 0.9,
      mark: [4.6, 3.4],
      floor: [[G.dirt, 3, -1, 7, 5.4, 1.2, 0, 'rund'], [G.ember, 3.4, -3.4, 2.6, 1.8, 0.6, 0, 'rund'], [G.moss, -7, 5, 4, 3, 1.2, 0, 'rund']],
      tall: [['charcoal_kiln', 3.4, -3.8, 0, 1.15, 1020], ['woodpile', 11, -5, -0.7, 1.5, 0], ['woodpile', 12, -0.6, -1.4, 1.5, 1]],
      set: [['firewood', 6.6, -3, -0.3, 1.1, 0], ['firewood', 11.4, 3.4, -1.3, 1.1, 0], ['log', 5.4, -8.8, 0.1, 1, 0], ['log', 1.6, -9, 0, 1, 1], ['lantern', 6.4, -5, 0, 1.1, 0]],
      tuch: [[-0.6, -4.4], [5.8, 0.4], [-6.4, 4.4], [7, -6.2]],
    }),
    // Alle liegen im Kreis um den Baum. Nur unter dem einen Tuch raschelt es
    E: platz('Die Wiese, auf der man flüstert', {
      umriss: [[0, 0, 12.8, 9, 0, 'rund'], [6, -4, 7, 5, 0]],
      mark: [6, -0.6],
      floor: [[G.moss, 6, -3, 7, 5, 1.2, 0, 'rund'], [G.dirt, 8, -5, 3, 2, 1, 0, 'rund'], [G.path, -4, 0, 6, 2.4, 1, 0.1, 'rund']],
      tall: [['tree_twisted', 8.4, -5.8, 0.3, 1.3, 2]],
      set: [...matten(2, 5, -5, 5.6, -7.2), ...matten(3, 11, -3.6, 11.4, 1.4), ...matten(3, 1.4, 5.6, 8.4, 5.4), ['lantern', 12.4, 3.4, 0, 1.1, 0], ['candles', 9.4, 3.8, 0, 1, 0], ['flower_bed', 4.4, 8, 0, 1, 1], ['garden_bench', -8, 6, 2.3, 1, 0], ['bush', -4.4, 7.4]],
      tuch: [[1.4, -4], [-3.6, 4.4], [9.6, 1.4], [5, 7]],
    }),
    // So viele, dass man die Wiese kaum noch sieht. Durch das Tor kommt morgens das erste Licht
    X: platz('Die große Schlafwiese', {
      umriss: [[0, 0, 14.4, 9.4, 0, 'rund'], [0, -5, 11, 4.6, 0]], rau: 1.1,
      floor: [[G.moss, -4, 0, 11, 8, 1.2, 0, 'rund'], [G.stone, -1, -6, 3, 1.8, 0.4], [G.path, 5, 0, 8, 2.4, 1, 0, 'rund']],
      tall: [['sun_gate', -1, -6.8, 0, 1.8, 1], ['apple_tree', -10.6, -5.6, 0.4, 1.5, 0], ['apple_tree', 9, -7, 1.6, 1.4, 1]],
      set: [...matten(3, -8, -3.4, -3.6, -3.8), ...matten(4, -11.6, 0, -4.4, 0.4), ...matten(4, -10, 3.4, -2.8, 3.8), ...matten(3, 2.8, -5, 7.4, -5.2), ...matten(3, 1, 6.6, 6.6, 6.4), ['flower_bed', -4.6, -6.6, 0.1, 1.1, 0], ['flower_bed', 2.8, -7, -0.1, 1.1, 2], ['lantern', -9.4, -2, 0, 1.1, 0], ['candles', -6.2, 2, 0, 1, 0], ['candles', 5, -4, 0, 1, 1], ['urn', -13, 2, 0, 1.1]],
      tuch: [[-1.4, -2.2], [-8, 6.2], [4, 4.4], [10.4, 5]],
    }),
  },
  legs(c, p) { for (const [a, b] of [['S', 'A'], ['A', 'B'], ['C', 'E'], ['E', 'X']] as const) amWeg(c, p, a, b, 0.5, ...matten(2, 3.1, -1, 3.3, 1.2), ['candles', -2.8, 0, 0, 1, 0]); },
};
