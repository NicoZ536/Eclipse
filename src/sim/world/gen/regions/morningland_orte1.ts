/** Handgesetzte Orte im Land im Morgen, erster Teil: Felder am Talrand, Weberdorf, Gesindehof. Aufbau: morningland_platz.ts. */
import { G, SOLID, lake, type ValeLook } from './morningland_kit';
import { korn, matten, platz, type Piece } from './morningland_platz';
import { amWeg } from './orte_kit';

const Q = Math.PI / 2;

/** Über die Felder nach Osten, immer den Schlafenden nach. Licht: An jedem Lager brennt noch die Laterne derer, die sich hingelegt haben. */
export const TRAIL: ValeLook = {
  ways: ['Weg durchs Korn', 'Hier haben sie gerastet', 'Weg zwischen Heuhaufen', 'Hohlweg mit Feldsteinen', 'Hier haben sie gerastet'], brooks: [[[110, 112], [116, 86], [108, 62], [126, 44], [172, 34]]], wide: 1.8,
  land(c) { lake(c, { x: 40, z: 40 }, 20, SOLID.cliff, 2); lake(c, { x: 116, z: 92 }, 11, SOLID.water, 1.8); },
  rooms: {
    // Wendel, der Hirte, hat hier gezählt, wer nachts vorbeigeht
    S: platz('Der Hohlweg am Talrand', {
      rand: [SOLID.cliff, 5], umriss: [[-1, -1.5, 9.6, 6.6, 0.15, 'rund'], [5, 5, 4, 6, 0.8]],
      floor: [[G.dirt, -5, -4, 5, 3.4, 1, 0, 'rund'], [G.moss, 6, -3, 4, 3, 1.2, 0, 'rund'], [G.path, 1, 1, 4, 2.6, 1, -0.7, 'rund']],
      tall: [['tree_twisted', -4.4, -7, 0.4, 1.15, 0], ['cart', 3, -7, 1.3, 1.25, 1]],
      set: [['campfire', -7, -2.2, 0, 0.9, 1], ['log', -8.6, 0.6, 1.1, 0.7, 0], ['fur_rug', -4, -3.4, 0.3, 0.7, 1020], ['sacks', 6.2, -5, 0.4], ['lantern', 7.6, -3.6, -0.3, 1.1, 0], ['bush', -8, 3.4], ['rock', -5, 5.4, 0.4, 1.1, 0], ['rune_stone', 8.4, 1.4, -0.5, 1, 1]],
    }),
    // Zwei Reihen Matten, sauber ausgerichtet nach Osten. Der Heuschober hielt den Wind ab
    A: platz('Das Nachtlager im Stoppelfeld', {
      umriss: [[0, 0, 13, 9.4, 0], [4, -6, 7, 5, 0]], rau: 0.7,
      mark: [6.6, -2.6],
      floor: [[G.field, 0, 0, 13, 11, 0.3], [G.moss, 6, -3, 6, 4, 0.8, 0, 'rund'], [G.dirt, -7, 3, 4, 3, 1, 0, 'rund']],
      tall: [['haystack', -8.4, -4.4, 0.5, 1.7, 0]],
      set: [...matten(3, 5, -6, 9.8, -5.8), ...matten(2, 3, 0.4, 10.4, -0.2), ['lantern', 11.4, -3, -0.4, 1.1, 0], ['urn', 7.4, -4.9, 0, 0.8], ...korn(-12, 4.6, -6, 9), ...korn(8.8, 4.4, 12.4, 7.4), ['garden_bench', -10.4, 0.6, 1.1, 1, 0]],
      tuch: [[-4.4, -3.4], [11, 2], [-3.6, 6], [3.8, 4.6]],
    }),
    // Bis hierher haben sie gemäht. Dann kam die Nacht, und keiner machte weiter
    B: platz('Die liegen gelassene Ernte', {
      umriss: [[0, 0, 11, 8, -0.1]], rau: 0.8,
      floor: [[G.field, 0, 0, 12, 10, 0.4], [G.dirt, -2, -4, 5, 2, 0.8, 0.2, 'rund']],
      tall: [['cart', -4.6, -5.8, 1.2, 1.5, 0], ['haystack', -9.6, -6.4, 0.3, 1.3, 1]],
      set: [...korn(2.6, 2.6, 10.6, 7.6), ...korn(-10.6, 4, -6, 7.4), ['weapon_rack', -0.6, -6, -0.2, 1, 2], ['haystack', -8.8, 1.4, 0.4, 1, 1], ['haystack', -1.8, 5.2, 0.9, 1, 1], ['sacks', 0.6, 5.8, 0.4], ['stump', 9.6, -1.4, 0.3]],
      tuch: [[1.6, -3], [-5.6, 2.6], [7.8, 0.2]],
    }),
    // Neun Paar Schuhe standen unter der Eiche, ordentlich nebeneinander
    C: platz('Neun Paar Schuhe', {
      umriss: [[0, 0, 13, 9, 0, 'rund'], [0, -6, 8, 5, 0, 'rund'], [7, 5, 5, 5, 0.6]],
      mark: [6.8, -2.6],
      floor: [[G.moss, 0, -4, 10, 5, 1.2, 0, 'rund'], [G.dirt, 0, -5, 4, 2.4, 0.8, 0, 'rund'], [G.path, 0, 3.4, 7, 2.4, 1, 0, 'rund']],
      tall: [['apple_tree', -1.4, -5.6, 0.2, 1.9, 1]],
      set: [['garden_bench', -4.4, -4.6, 0.5, 1, 2], ['garden_bench', 2, -4.8, -0.3, 1, 0], ['lantern', 4.2, -6, -0.3, 1.1, 0], ['laundry', -9.6, -3.4, 0.8, 1], ['flower_bed', -11, 2.6, Q, 1, 1], ['rock_large', 11.4, -4.4, 0.3, 0.8, 2], ['bush', -9.6, 5.4], ['log', 10.4, 2.6, 0.5, 0.8, 1]],
      tuch: [[-5.6, -1], [11, 0], [-8.4, 4], [2.4, 6.6]],
    }),
    // Ein Dach auf Pfosten, darunter Tisch und Fass: Hier wurde Pause gemacht, wenn es regnete
    D: platz('Der Unterstand der Schnitter', {
      umriss: [[0, 0, 11, 7.4, 0.1], [2, -5, 6, 4, 0]], rau: 0.7,
      floor: [[G.dirt, 1.4, -4.6, 6, 2.8, 0.6], [G.field, -6, 4, 6, 4, 0.8, 0.1], [G.field, 8, 3, 4, 4, 0.8]],
      tall: [...([-2.2, 1.4, 5] as const).map((r, i): Piece => ['prop_beam', r, -5.8, 0, 1.3, i % 2])],
      set: [['table', 0, -3.8, 0.05, 1.1, 1], ['barrel', 3, -3.9, 0, 1.1, 1], ['haystack', 8.2, -4.8, 0.3, 1.2, 0], ['weapon_rack', 5.6, -3.9, -0.3, 0.9, 2], ...korn(-9.6, 4, -5, 7), ['cart', 9.2, 1.4, -0.6, 1.1, 1], ['lantern', -4.8, -4.6, 0.3, 1.1, 0], ['stump', 6.4, 5.6, 0.3, 1, 0]],
      tuch: [[-7.4, 1], [6.4, -1.4], [2.4, 5]],
    }),
    // Zwanzig Leute haben sich hierher gelegt. Dann hat jemand den Himmel zugehängt
    E: platz('Das Lager unter dem großen Tuch', {
      umriss: [[0, 0, 15.4, 11, 0, 'rund'], [0, -7, 11, 5, 0], [-9, 7, 5, 4, 0.3]],
      mark: [5, -2.4],
      floor: [[G.field, 0, 0, 15, 12, 0.6, 0, 'rund'], [G.moss, 5, -4, 7.4, 4, 0.8, 0, 'rund'], [G.path, -1, 2.6, 5, 2.6, 1, 0, 'rund']],
      tall: [['cloth_line', 7.4, -6.8, 0, 1.9, 0], ['cloth_line', 13.8, -3.6, -0.7, 1.6, 2], ['cloth_line', -6.6, -6, 0.35, 1.8, 1]],
      set: [...matten(3, 4.6, -5.2, 9.6, -5.2), ...matten(2, 9, -1.4, 9.4, 1.4), ['lantern', 9.8, -4, -0.3, 1.1, 2], ['candles', 2.6, -3, 0, 1, 0], ['haystack', -12, -2.4, 0.6, 1.3, 1], ['haystack', -11, 0.4, 1.2, 0.9, 1], ...korn(7, 6.4, 13, 9), ['garden_bench', -9.6, 5.2, 2.4, 1, 0], ['urn', 7, -3.6, 0, 0.9], ['cart', -5, 8, 0.8, 1.1, 0]],
      tuch: [[-4.4, -2.8], [12, 3], [-8, 2.6], [3, 6.2]],
    }),
  },
  legs(c, p) {
    amWeg(c, p, 'S', 'A', 0.5, ...matten(2, 3.2, -1, 3.2, 1.4), ['lantern', -3, 0, Q, 1.1, 0]);
    amWeg(c, p, 'B', 'C', 0.5, ['haystack', 3.8, 0, 0, 1.1, 2], ['urn', -2.9, 0.6, 0, 0.9]);
    amWeg(c, p, 'D', 'E', 0.5, ['cloth_line', 3.8, 0, Q, 1.2, 1], ...matten(2, -3.2, -1.2, -3.2, 1.2));
  },
};

/** Zweihundertzwölf Tücher: ein Dorf um den Teich, in jedem Haus klappert es. Licht: Es kommt aus den Häusern, draußen ist alles weiß verhängt. */
export const LOOMS: ValeLook = {
  ways: ['Wäsche am Wegrand', 'Weg der Fuhrwerke', 'Wäsche am Wegrand', 'Zaun mit Milchkannen', 'Wäsche am Wegrand', 'Blumenrain'], mini: 'E',
  land(c) { lake(c, { x: 80, z: 84 }, 23, SOLID.water, 2); lake(c, { x: 14, z: 134 }, 14, SOLID.cliff, 1.6); },
  rooms: {
    // Wer ins Dorf will, muss zwischen den Laken hindurch
    S: platz('Der Dorfeingang mit den Leinen', {
      umriss: [[0, 0, 10, 7.4, 0, 'rund'], [0, -6, 9, 3.4, 0]],
      floor: [[G.path, 0, -2, 2.4, 7, 0.6], [G.stone, 0, 0, 5, 3.6, 1, 0, 'rund'], [G.moss, -7, 3, 3, 3, 1, 0, 'rund']],
      tall: [['cloth_line', 5.6, -6.6, -0.1, 1.7, 2], ['cloth_line', -9, -1.6, 1, 1.4, 0]],
      set: [['cart', 8.4, 0.4, -0.9, 1.1, 0], ['sacks', 7, 3.6, 0.4], ['sacks', 5.4, 5, 0.9, 0.9], ['barrel', -7, 4, 0, 1, 1], ['crate', -5.6, 5.4, 0.3, 1, 0], ['lantern', -3, -6.6, 0, 1.1, 0], ['lantern', 3, -6.6, 0, 1.1, 0]],
    }),
    // Ein großes Rad an der Wand, drei Riemen laufen davon zu den kleinen Stühlen
    A: platz('Die Spinnstube', {
      rand: [SOLID.wall, 3], umriss: [[-1, -0.4, 12, 7.8, 0]], rau: 0,
      mark: [-4, -3.4],
      floor: [[G.wood, -1, 0, 13, 9, 0], [G.tile, -9.6, -4.6, 3, 2.6, 0], [G.stone, 7, 4, 3, 4, 0.4, 0.6]],
      tall: [['gearwork', -4.4, -6.6, 0, 1.35, 1020], ['hearth', -10.2, -5.8, 0.2, 1.2, 1020], ['sacks', 9.6, -3.4, 0.4, 1.3]],
      set: [['sacks', -11.6, 0.4, 0.4, 1], ['sacks', -11, 2.2, 1, 0.9], ['urn', -8, -6.8, 0, 1], ['table', -7.6, 4.4, 0.3, 1.1, 2], ['crate', -11.4, 5.4, 0.2, 1, 2], ['garden_bench', -5.6, 5.8, 3, 1, 2], ['candles', -7.4, -5.6, 0, 1, 2]],
      laden: [[10.8, 0.6, -Q], [-12, -1, Q]], tuch: [[-1.6, 5.6], [2.4, -4.4]],
    }),
    // Zwei Läden nebeneinander, vor jedem ein Berg Wolle
    B: platz('Die Straße der Wollhändler', {
      umriss: [[0, 0, 10.6, 7, 0], [-1, -5, 9.6, 3, 0]], rau: 0.4,
      floor: [[G.stone, 0, 0, 11, 8, 0.5], [G.path, 1, 1.4, 9, 1.8, 0.5, 0.1], [G.dirt, -5, 5, 4, 2.4, 1, 0, 'rund']],
      haus: [[-5.6, -7.2, 0.1, 1, 1], [1.4, -7.6, -0.05, 0.95]],
      set: [['sacks', -1.4, -3.4, 0.2, 1.2], ['sacks', 0.4, -4.4, 0.9, 1.1], ['sacks', 2, -4.8, 1.6, 1.2], ['table', -9.4, 4.4, 1, 1.1, 1], ['cart', -8.6, 1.4, 0.4, 1.2, 0], ['crate', 8, 4.6, 0.2, 1, 2], ['laundry', 4.4, 6, 0.1, 1], ['lantern', -2.4, -4.6, 0, 1.1, 0], ['barrel', -8.4, -3.2, 0, 1, 1], ['garden_bench', -6, 5, 2.6, 1, 1]],
      tuch: [[-4.6, 3], [6, 3.4]],
    }),
    // Bottiche in Weiß, Grau und Taubenblau. Der Boden hat von allem etwas abbekommen
    C: platz('Der Hof der Färberei', {
      rand: [SOLID.wall, 2.6], umriss: [[0, 0, 13, 7.6, 0], [0, -4, 9, 5, 0]], rau: 0.2,
      riss: [[SOLID.water, 0.6, 5.6, 5, 1.5, 0.35, 0, 'rund']],
      mark: [5.4, -3],
      floor: [[G.stone, 0, 0, 14, 10, 0.2], [G.tile, -3, -4.6, 5, 2.6, 0.3], [G.path, 0, 1.6, 13, 1.6, 0.6], [G.moss, -10, -3, 2.4, 2, 1, 0, 'rund']],
      tall: [['cloth_line', -4.4, -7, 0.05, 1.6, 0], ['cloth_line', 2.8, -7.2, -0.05, 1.6, 2]],
      set: [['bath_tub', -5.6, -4, 0.1, 1.5, 1020], ['bath_tub', -2, -4.6, 0.8, 1.5, 1022], ['bath_tub', 1.4, -4, 1.4, 1.3, 1020], ['barrel', -8.4, -4.6, 0, 1.3, 1], ['well', 11, -4.8, -0.3, 1.2, 0], ['barrel', 7.4, 5.4, 0, 1.2, 1], ['barrel', 8.8, 5, 0, 1.2, 1], ['laundry', -8.4, 6, 0, 1]],
      laden: [[8.2, -7, 0], [-10, -7, 0]], tuch: [[-3.6, 6], [7, 5.4]],
    }),
    // Hier trocknen sie, was am Morgen wieder hängen muss
    D: platz('Die Trockenwiese am Teich', {
      umriss: [[0, 0, 11, 8, 0, 'rund'], [5, 4, 5, 4, 0.4]],
      riss: [[SOLID.water, -6.4, 5.4, 4.6, 2.4, 0.35, 0, 'rund']],
      floor: [[G.moss, 3, -3, 6, 3.6, 1.2, 0, 'rund'], [G.wood, -3.2, 3.4, 1.4, 1.6, 0, 0.5], [G.path, 0, 0, 4, 3, 1, 0.6, 'rund']],
      tall: [['cloth_line', 0.6, -6.6, 0, 1.5, 0], ['cloth_line', 7, -5.6, -0.2, 1.5, 1], ['cloth_line', 5, -2.6, -0.1, 1.2, 2]],
      set: [['boat', -8.8, 3.4, 1.1, 1.1, 0], ['crate', 3.2, -5, 0.3, 1, 0], ['bath_tub', 8.6, 4.8, 0.2, 1, 1021], ['reeds', -9.8, 1.6], ['reeds', -2.8, 7], ['garden_bench', 9.6, 2, -1.2, 1, 0], ['bush', 9.8, -2.4]],
      tuch: [[-5.4, 0.4], [1.6, 5.8], [9, -0.6]],
    }),
    // Hier entsteht jedes Tuch im Tal. Sie sitzt am größten Stuhl und schaut nicht auf
    E: platz('Mechthilds großes Webhaus', {
      rand: [SOLID.wall, 3], umriss: [[0, 0, 15.6, 10.6, 0], [0, -4, 13, 9, 0]], rau: 0,
      mark: [6.4, -5.8],
      floor: [[G.tile, 0, 0, 17, 14, 0], [G.wood, 0, -0.4, 13.4, 9.4, 0], [G.stone, 0, -8, 2, 6, 0.2]],
      tall: [['loom', -8, -6.6, 0.2, 2, 1], ['loom', 11.8, -5.4, -0.4, 1.9, 0], ['pillar', 3.9, -8.2, 0, 1, 1], ['bookshelf', -12.4, -5, 0.5, 1.2, 2]],
      set: [['cloth_line', -12.6, -2, Q - 0.2, 1.4, 0], ['sacks', -10.4, -3.8, 0.3, 1.1], ['sacks', 9, -7, 0.8, 1.1], ['crate', -3.4, -5.8, 0.3, 1, 0], ['candles', 3.8, -5, 0, 1.2, 2], ['candles', 9.2, -4.4, 0, 1.2, 2], ['table', 13.4, 0.6, -Q, 1.1, 2], ['crate', 13, 4.6, 0.2, 1, 2], ['urn', -13, 2, 0, 1.1], ['bookshelf', 14, 2.8, -Q, 1, 0], ['pillar_broken', -9, 9, 0.2, 1, 0], ['pillar_broken', 9, 9, 0.4, 1, 0]],
      tuch: [[-6.4, -2.6], [9.8, 0.6], [-6, 5.8], [4.4, 6.6]],
    }),
    // Reihe hinter Reihe weiße Laken. Man sieht nie, wer dahinter steht
    X: platz('Die Bleiche hinter dem Webhaus', {
      umriss: [[0, 0, 12.4, 8.6, 0], [-3, -5, 9, 5, 0]], rau: 0.8,
      floor: [[G.moss, -3, -3.4, 8.6, 4, 1.2, 0, 'rund'], [G.path, 4, -3, 2.4, 6, 0.8, -0.6], [G.dirt, 6, 4, 4, 2.6, 1, 0, 'rund']],
      tall: [['cloth_line', -9.6, -6, 0, 1.6, 0], ['cloth_line', -2.6, -6, 0, 1.6, 1], ['cloth_line', -6, -2.8, 0, 1.4, 2]],
      set: [['cart', 9.4, 4.6, -0.7, 1.3, 1], ['bath_tub', 10, 1.6, 0.2, 1.3, 1020], ['barrel', 8, 2.4, 0, 1, 1], ['crate', 6.8, 5.4, 0.3, 1, 0], ['laundry', -8.2, 6.4, -0.1, 1], ['garden_bench', -11, 1.6, 1.3, 1, 0], ['flower_bed', 1.6, 7.2, 0, 1, 1]],
      tuch: [[-1.4, 1.8], [-8.4, 1.8], [4.6, 4]],
    }),
  },
  legs(c, p) {
    amWeg(c, p, 'S', 'A', 0.5, ['cloth_line', 3.6, 0, Q, 1.3, 0], ['cloth_line', -3.6, 0, Q, 1.3, 2]);
    amWeg(c, p, 'B', 'C', 0.5, ['sacks', 3.2, 0, 0.4, 1.1], ['garden_bench', -3.2, 0, Q, 1, 0]);
    amWeg(c, p, 'E', 'X', 0.5, ['cloth_line', 3.6, 0, Q, 1.3, 1], ['cloth_line', -3.6, 0, Q, 1.3, 0]);
  },
};

/** Drei, die sich erinnern: die Höfe hinter dem Haus, wohin nie ein Gast kommt. Licht: Herdfeuer und Stalllaternen, alle Läden sind zu. */
export const WITNESS: ValeLook = {
  base: SOLID.wall, floor: G.stone, ways: ['Weg der Laternen', 'Weg der Fuhrwerke', 'Zaun mit Milchkannen', 'Weg der Fuhrwerke', 'Weg der Laternen', 'Heckenweg im Schlossgarten'],
  land(c) { lake(c, { x: 74, z: 116 }, 18, SOLID.forest, 2); lake(c, { x: 104, z: 32 }, 19, SOLID.forest, 2); },
  rooms: {
    S: platz('Die Pforte für Lieferanten', {
      umriss: [[0, 0, 10, 7.4, 0]], rau: 0.2,
      floor: [[G.path, -3, 2, 6, 3, 0.8, -0.6, 'rund'], [G.dirt, 6, -3, 4, 3, 1, 0, 'rund']],
      tall: [['gatehouse', -1, -7.8, 0, 0.75, 0]],
      set: [['cart', 7.6, -3.4, 0.9, 1.3, 0], ['crate', 8.4, 0.6, 0.2, 1, 2], ['crate', 8.6, 2.4, 0.6, 1, 0], ['barrel', 7, 4, 0, 1, 2], ['flour_sacks', 4.8, 5.8, 0.4, 1, 0], ['lantern', -8.6, -3, 0.4, 1.2, 0], ['toll_bar', -8.8, 0.6, 0.6, 0.8, 1]],
    }),
    // Ein Herd mitten im Raum, um den man ganz herumlaufen kann. Zwölf Leute haben hier gekocht
    A: platz('Bertas Küche', {
      rand: [SOLID.wall, 3], umriss: [[0, 0, 12.6, 10, 0]], rau: 0, core: 0,
      mark: [4.6, 2.6],
      floor: [[G.tile, 0, 0, 14, 12, 0], [G.stone, 0, -5.4, 5, 2.8, 0], [G.wood, -4.6, 3.4, 3.2, 2, 0]],
      tall: [['hearth', 0, -6.2, 0, 1.75, 1020], ['bookshelf', -11.4, -3, Q, 1.1, 2], ['bookshelf', 11.4, -3, -Q, 1.1, 0]],
      set: [['long_table', -4.4, 3.2, 0.1, 1.15, 1], ['flour_sacks', -5, -7.8, 0.4, 1, 0], ['barrel', 4.4, -7.4, 0, 1.1, 1], ['urn', 0.4, -3.4, 0, 1.1], ['crate', 11.4, 4.4, 0.2, 1, 1], ['crate', 11.2, 6, 0.6, 1, 0], ['barrel', -11.2, 5, 0, 1, 0], ['candles', -1.8, 5, 0, 1, 2]],
      laden: [[-12, 1.4, Q], [12, 0.8, -Q]], tuch: [[-6, -0.4], [1.4, 6]],
    }),
    // Acht Tonnen unter der Traufe. Bei Regen klingt jede anders
    B: platz('Der Hof mit den Regentonnen', {
      umriss: [[0, 0, 10, 7, 0], [3, -4, 7, 4, 0]], rau: 0.2,
      floor: [[G.tile, 3, -3.4, 6, 1.6, 0.4], [G.moss, -7, 3, 3, 3, 1, 0, 'rund'], [G.path, 0, 0, 3, 6, 0.8, -0.78]],
      haus: [[4.4, -7.6, 0, 1.1, -1]],
      set: [...([7.4, 8.8] as const).map((r, i): Piece => ['barrel', r, -4 - (i % 2) * 0.3, 0, 1.25, 1]), ['barrel', 0.4, -4.4, 0, 1.25, 1], ['barrel', -1, -4.8, 0, 1.15, 1], ['well', 8.4, 0.8, -0.4, 1.3, 0], ['bath_tub', -8, 2.6, 0.3, 1.2, 1021], ['laundry', -5, 6, 0.1, 1], ['garden_bench', 9, 3.4, -1.3, 1, 0], ['lantern', -4.8, -5.4, 0, 1.2, 0]],
      tuch: [[-4, -1.8], [1.6, 4.8]],
    }),
    // Vier Boxen, vier Namen an der Tür. Die Pferde sind mit dem Schlitten fort
    C: platz('Der Pferdestall', {
      rand: [SOLID.wall, 2.8], umriss: [[0, 0, 12.6, 8.8, 0]], rau: 0.1,
      mark: [-6.4, 2.2],
      floor: [[G.dirt, 0, 0, 14, 10, 0.2], [G.wood, 2.6, -5.6, 8.6, 2.6, 0.1], [G.stone, 0, 0.6, 12, 1.6, 0.2]],
      tall: [...([-3, 1, 5, 9] as const).map((r, i): Piece => ['prop_beam', r + 1.4, -6.6, 0, 1.3, i % 2])],
      set: [...([-1.2, 2.8, 6.8] as const).map((r): Piece => ['fence', r + 0.6, -5, Q, 0.9, 0]), ['haystack', 9.6, -5.4, 0.4, 0.8, 0], ['weapon_rack', -10.8, 1, Q, 1, 2], ['barrel', 11, 2, 0, 1.1, 1], ['sacks', 11, 4, 0.4, 1], ['lantern', -8, -6.6, 0, 1.2, 0], ['sacks', 8.6, 6.6, 0.6, 1.1]],
      laden: [[-12.2, -4, Q], [12.2, -1, -Q]], tuch: [[-3, 5.6], [5, 2.4]],
    }),
    // Drei Wagen unter dem Dach, und in der Mitte ein leerer Platz mit einer Kerze
    D: platz('Die Remise ohne Schlitten', {
      umriss: [[2, 0, 12.4, 7.2, 0]], rau: 0.2,
      floor: [[G.wood, 9, -4.4, 5.6, 2.8, 0.1], [G.tile, 9, -3.6, 1.4, 2.2, 0], [G.path, -1, 0, 2.6, 7, 0.6, 0.3]],
      tall: [...([5.6, 9.2, 12.8] as const).map((r, i): Piece => ['prop_beam', r, -6, 0, 1.35, (i + 1) % 2]), ['cart', 5.4, -3.4, 0.1, 1.2, 1], ['cart', 12.4, -3.4, -0.1, 1.2, 0]],
      set: [['candles', 9, -4, 0, 1.2, 0], ['flower_bed', 9, -5, 0, 0.7, 1], ['crate', -8.6, -2.6, 0.3, 1, 2], ['barrel', -8.8, -4.6, 0, 1.1, 0], ['millstone', -8.8, 3.6, 0.5, 0.8, 1021], ['log', -5.4, 6, 0.2, 0.8, 0], ['lantern', -9, 0, 0.2, 1.2, 0], ['garden_bench', 12, 2, -1.3, 1, 1]],
      tuch: [[-5.6, 2.4], [6.4, 1.4], [1.4, 5.4]],
    }),
    // Wäsche bis unter die Decke, und in der Ecke ein Schacht, aus dem jemand klopft
    E: platz('Die Wäschekammer am Speiseaufzug', {
      rand: [SOLID.wall, 3], umriss: [[0, 0, 12.6, 9, 0]], rau: 0,
      riss: [[SOLID.void, 1.6, -7, 1.7, 1.2, 0, 0]],
      mark: [1.4, -3.6],
      floor: [[G.wood, 0, 0, 14, 11, 0], [G.stone, 1.4, -5.4, 3.6, 3.4, 0], [G.tile, -8.4, 3.4, 3.4, 3, 0]],
      tall: [['crane', 4.8, -5.6, -0.5, 1.15, 0], ['archive_shelf', -3.8, -7.8, 0, 1, 1020], ['archive_shelf', -7, -7.8, 0, 1, 1021], ['archive_shelf', 8, -7.8, 0, 1, 1020]],
      set: [['cloth_line', -8.6, 1.4, 0.1, 1.2, 0], ['bath_tub', -9.6, 4.6, 0.3, 1.3, 1020], ['barrel', -6.6, 5, 0, 1.1, 1], ['crate', 11, -4.4, 0.2, 1, 2], ['sacks', 11.2, -1.6, 0.4, 1.1], ['sacks', 11.2, 0.4, 1.2, 1], ['table', -11.2, -2.4, Q, 1.1, 2], ['candles', -1.6, -5.6, 0, 1.1, 2]],
      laden: [[-10.2, -8.4, 0], [12.2, 3, -Q]], tuch: [[-4.6, -3.4], [3, 5.4]],
    }),
    // Thymian, Salbei, Minze. Berta kommt jeden Morgen, auch wenn es keinen Morgen gibt
    X: platz('Der Kräutergarten der Köchin', {
      rand: [SOLID.forest, 3.4], umriss: [[0, 0, 12.8, 9, 0], [0, 0, 9, 11, 0]], rau: 0.4,
      floor: [[G.grass, 0, 0, 14, 12, 0.4], [G.tile, 3.4, -5.4, 7, 2, 0.1], [G.path, 0, 0.4, 11, 1.3, 0.3], [G.path, -1, 0, 1.3, 9, 0.3], [G.field, 5.6, 4.4, 5, 2.6, 0.2], [G.field, -6.6, 4.6, 4, 2.6, 0.2]],
      tall: [...([-0.4, 3.4, 7.2] as const).map((r, i): Piece => ['greenhouse_wall', r, -7, 0, 1.25, i])],
      set: [...([3, 5.6, 8.2] as const).flatMap((r, i): Piece[] => [['flower_bed', r, 3.4, 0, 1, i], ['flower_bed', r, 5.6, 0, 1, (i + 1) % 3]]), ...([-8, -5.4] as const).flatMap((r, i): Piece[] => [['flower_bed', r, 3.6, 0, 1, i], ['flower_bed', r, 5.8, 0, 1, i + 1]]), ['urn', 1.6, -5, 0, 1.2], ['urn', 5.4, -5, 0, 1.2], ['beehive', 10.6, -4, -0.4, 1.2, 0], ['beehive', 11.2, -2, -0.8, 1.2, 1], ['table', -10, 1, 1.2, 1, 1], ['barrel', -10.8, -1, 0, 1.1, 1], ['garden_bench', 11, 1.6, -Q, 1, 0]],
      tuch: [[-4.4, -4.4], [4.6, -2], [-3.6, 1.8]],
    }),
  },
  legs(c, p) {
    amWeg(c, p, 'A', 'B', 0.5, ['barrel', 3, 0, 0, 1.1, 0], ['crate', -3, 0, 0.2, 1, 2]);
    amWeg(c, p, 'C', 'D', 0.5, ['haystack', 3.4, 0, 0.4, 0.9, 1], ['sacks', -3, 0, 0.5, 1]);
    amWeg(c, p, 'E', 'X', 0.5, ['flower_bed', 3, 0, Q, 1, 1], ['flower_bed', -3, 0, Q, 1, 2]);
  },
};
