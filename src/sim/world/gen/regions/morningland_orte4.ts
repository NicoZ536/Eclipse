/** Handgesetzte Orte im Land im Morgen, vierter Teil: Reesas Hügel, Säle der Diener, Wiese der neuen Namen, Park. Aufbau: morningland_platz.ts. */
import { G, SOLID, lake, type ValeLook } from './morningland_kit';
import { matten, platz, zaun, type Piece } from './morningland_platz';
import { amWeg } from './orte_kit';

const Q = Math.PI / 2;

/** Ein Feuer auf dem Hügel: in einer Schnecke hinauf, links und rechts geht es hinunter. Licht: unten Laternen, oben das Feuer. */
export const BEACON: ValeLook = {
  base: SOLID.cliff, ways: ['Zaun mit Milchkannen', 'Hohlweg mit Feldsteinen', 'Allee der Apfelbäume', 'Hohlweg mit Feldsteinen', 'Pfad der Wegsteine'],
  land(c) { lake(c, { x: 28, z: 28 }, 18, SOLID.forest, 2.2); lake(c, { x: 144, z: 118 }, 14, SOLID.forest, 2); lake(c, { x: 94, z: 78 }, 9, SOLID.forest, 1.6); },
  rooms: {
    // Die ersten Stufen hat jemand in den Fels gehauen, der sehr früh aufstehen wollte
    S: platz('Der Fuß des Hügels', {
      umriss: [[0, 0, 9.8, 7, 0, 'rund'], [0, -5, 8, 3.4, 0]], rau: 1.2,
      floor: [[G.stone, -2, -5, 4, 2, 0.6], [G.moss, 6, -2, 4, 4, 1.4, 0, 'rund'], [G.path, -1, 2, 3, 5, 0.9, 0.1, 'rund']],
      tall: [['stairs', -1.6, -7.2, 0, 1.3, 0], ['rock_large', -7.8, -5.4, 0.3, 1.3, 3], ['rock_large', 4.2, -7.2, 0.9, 1.1, 1]],
      set: [['cart', 7.8, -2.6, -0.7, 1.1, 0], ['firewood', 8, 0.4, -1, 1.1, 0], ['rune_stone', 6.4, 3.6, -0.6, 1.2, 0], ['lantern', -6.4, -2.2, 0, 1.1, 0], ['bush', -8.2, 2], ['log', 6, 5.4, 0.7, 0.8, 0]],
    }),
    // Sie fressen kein Holz, sie mögen nur, wie es riecht
    A: platz('Der Holzstapel der Falter', {
      umriss: [[0, 0, 12.8, 8.6, 0], [-5, -4, 7, 5, 0]], rau: 0.9,
      mark: [6.8, -2],
      floor: [[G.dirt, 6, -1, 6, 5, 1.2, 0, 'rund'], [G.wood, -8, -5, 5, 1.8, 0.1], [G.moss, -8, 4, 4, 3, 1.2, 0, 'rund']],
      tall: [['woodpile', -10, -5.6, 0.1, 1.7, 1], ['woodpile', -5.6, -6, -0.05, 1.7, 0], ['tree_pine', 9.6, -7, 0, 1.1, 0]],
      set: [['log', 10.4, -4.4, 0.2, 1, 0], ['log', 10.6, -2.8, 0.15, 1, 1], ['lantern', -8, -2.4, 0, 1.3, 2], ['stump', -5.4, -2.6, 0.3, 1.1, 0], ['stump', 11, 5, 0.6, 1, 1], ['cart', -9.6, 2.4, 0.8, 1.2, 0], ['bush', -11.6, 6]],
      tuch: [[-5, 0.6], [4.4, -5.4], [6.4, 3.4], [-5.4, 5.8]],
    }),
    // Wer hier rastet, legt einen Stein dazu. Es sind schon viele
    B: platz('Die Kehre am Bildstock', {
      umriss: [[0, 0, 10.4, 7, 0, 'rund'], [2, -4, 7, 4, 0]], rau: 1.2,
      riss: [[SOLID.void, -6.4, 5.4, 4, 2, 0.4, 0.2, 'rund']],
      floor: [[G.stone, 1, -4.6, 3.6, 2, 0.6, 0, 'rund'], [G.path, 3, 0.6, 7, 2.2, 0.9, 0, 'rund'], [G.moss, -3, 2, 3, 2, 1.2, 0, 'rund']],
      tall: [['statue', 0.4, -6, 0, 1.6, 0], ['pillar', 4.6, -6.6, 0, 1, 1]],
      set: [['candles', -1.2, -4.8, 0, 1.1, 0], ['candles', 2, -4.8, 0, 1, 1], ['rock', 3.4, -4.6, 0.4, 0.8, 0], ['rock', 5.6, -4.8, 1, 0.9, 1], ['rock', 6.8, -5.8, 0, 1, 2], ['garden_bench', -3, -5.4, 0.4, 1, 0], ...zaun(-9, 2.6, -2.8, 3.2, 0), ['lantern', -1.6, 3.4, 0, 1.1, 0]],
      tuch: [[-1.4, -1.8], [-4.2, 0.6], [2.6, 4.6]],
    }),
    // Unten liegt das Holz, oben steht der Kran. Dazwischen ist Luft
    C: platz('Der Holzschlag am Steilhang', {
      umriss: [[0, 0, 12.8, 8.6, 0], [7, -1, 7, 8, 0]], rau: 1,
      riss: [[SOLID.void, 11, 6, 4.4, 3, 0.4, 0, 'rund']],
      mark: [6, 1.4],
      floor: [[G.dirt, 5, 1, 7, 4, 1.2, 0, 'rund'], [G.moss, -6, 6, 5, 2.4, 1.2, 0, 'rund'], [G.wood, 10.8, 0, 2.4, 2.4, 0.1]],
      tall: [['crane', 10.6, -1.4, -0.7, 1.3, 1], ['tree_pine', 13, -6, 0.4, 1.2, 1], ['tree_pine', -10.6, 5, 1, 1.1, 2]],
      set: [['log', 1.6, 6.6, 0.1, 1, 0], ['log', -1.8, 6.8, 0.2, 0.9, 1], ['stump', -7.4, 4.8, 0.3, 1.2, 0], ['stump', -4.4, 6.4, 0.8, 1.1, 1], ['stump', -9, 7, 1.4, 1, 0], ['firewood', 12.6, -3.6, -0.8, 1.1, 0], ['weapon_rack', 9, 3, -0.9, 0.9, 2]],
      tuch: [[-2.6, 3.8], [4.4, 3.8], [8.4, -4.4], [-7.4, 2.6]],
    }),
    // Von hier geht kein Schaf freiwillig weiter hinauf. Wendels Zelt steht noch
    D: platz('Die letzte Weide vor dem Gipfel', {
      umriss: [[0, 0, 11, 7.4, 0, 'rund'], [5, -2, 6.4, 6, 0]], rau: 1,
      floor: [[G.moss, 6, -1, 5, 5, 1.2, 0, 'rund'], [G.dirt, 6.4, -3.4, 3.4, 2, 1, 0, 'rund'], [G.path, -3, 1, 3, 6, 1, 0.3, 'rund']],
      tall: [['tent', 6.6, -5.4, -0.2, 1.2, 1]],
      set: [['campfire', 7.6, -1.2, 0, 0.9, 1], ['log', 9.6, -0.4, 1.6, 0.7, 0], ...zaun(10.6, 1.6, 7.4, 6, 0), ...zaun(2.6, 6.8, 6, 6.8, 0), ['bath_tub', 5.6, 3.6, 0.3, 1, 1021], ['haystack', 9, 3, 0.4, 0.9, 1], ['fence', 2.2, -6.6, 0.1, 1, 2]],
      tuch: [[3, -2.8], [2.6, 4.2], [-6, 2.6]],
    }),
    // Eine Bank, eine Schale und der ganze Osten. Hier hat ein Kind den letzten Morgen gesehen
    E: platz('Der Gipfel mit der Bank', {
      umriss: [[0, 0, 15, 10.4, 0, 'rund'], [0, -4, 11, 7, 0, 'rund']], rau: 0.8,
      riss: [[SOLID.void, -12, 5, 4, 4.4, 0.4, 0.3, 'rund'], [SOLID.void, 3, 10, 5, 2.4, 0.4, 0, 'rund']],
      mark: [-1.6, -4.4],
      floor: [[G.moss, 0, 0, 12, 8, 1.2, 0, 'rund'], [G.stone, -1.6, -4, 4.6, 3, 0.4, 0, 'rund'], [G.path, 5, 1.6, 7, 2.4, 0.8, 0.4, 'rund'], [G.tile, 8, -4.6, 2.6, 1.8, 0.3, 0, 'rund']],
      tall: [['obelisk', -6.8, -6.4, 0.2, 1.1, 0], ['telescope', 10.6, -5.4, -0.5, 1, 0], ['monolith', 3.8, -7.2, -0.2, 1.1, 0]],
      set: [['garden_bench', 7.2, -4.6, 0.2, 1.4, 0], ['firewood', -5.4, -3.8, 0.4, 1.1, 0], ['firewood', 1.8, -5.8, -0.3, 1.1, 2], ['rune_stone', -9.6, -3, 0.7, 1.2, 0], ['rune_stone', 12.6, -2, -0.9, 1.2, 2], ['flower_bed', 5.4, -6.4, 0, 1, 1], ['lantern', 9.2, -2.8, 0, 1.2, 0], ['rock', -10.4, -0.4, 0, 1.2, 0]],
      tuch: [[-7, 1], [4, -2], [-3, 5.4], [11, -0.4]],
    }),
  },
  legs(c, p) { for (const [a, b] of [['A', 'B'], ['C', 'D']] as const) amWeg(c, p, a, b, 0.5, ['firewood', 3.1, 0, Q, 1, 0], ['rock_large', -3.9, 0, 0.4, 0.7, 1]); amWeg(c, p, 'D', 'E', 0.4, ['lantern', 3, 0, 0, 1.2, 0]); amWeg(c, p, 'D', 'E', 0.7, ['lantern', -3, 0, 0, 1.2, 0]); },
};

/** Wer läutet da die ganze Nacht? Säle Wand an Wand, gedeckt, gebohnert und übermüdet. Licht: Kerzen, überall Kerzen. */
export const BELLS: ValeLook = {
  base: SOLID.wall, floor: G.tile, ways: ['Weg der Laternen', 'Prozessionsweg zur Kapelle', 'Weg der Laternen', 'Prozessionsweg zur Kapelle', 'Heckenweg im Schlossgarten'],
  land(c) { lake(c, { x: 22, z: 72 }, 19, SOLID.forest, 1.8); lake(c, { x: 98, z: 114 }, 20, SOLID.forest, 2); },
  rooms: {
    // Dreißig Haken, dreißig Mäntel. Keiner hat Feierabend
    S: platz('Die Garderobe der Diener', {
      rand: [SOLID.wall, 3], umriss: [[0, 0, 10, 7.4, 0]], rau: 0,
      floor: [[G.wood, 0, -3.4, 11, 5, 0], [G.path, 3.4, 3.4, 3, 6, 0.4, -0.78]],
      tall: [['pelt_rack', -6.4, -6.2, 0, 1.3, 1022], ['pelt_rack', -2.2, -6.4, 0, 1.3, 1020], ['pelt_rack', 2, -6.4, 0, 1.3, 1022], ['bookshelf', 6.4, -6.2, 0, 1.1, 2]],
      set: [['garden_bench', -8.4, -1, Q, 1.1, 0], ['garden_bench', -8.4, 2, Q, 1.1, 2], ['candles', 8.4, -4.6, 0, 1.2, 2], ['crate', 8.6, -1.2, 0.2, 1, 2], ['urn', -8.6, 5, 0, 1.2], ['table', 7.6, 1, -Q, 1, 2]],
    }),
    // Sechs Betten, sechs Paar offene Augen. Die Klingel steht direkt daneben
    A: platz('Der Schlafsaal, in dem keiner schläft', {
      rand: [SOLID.wall, 3], umriss: [[0, 0, 12, 7.8, 0]], rau: 0,
      mark: [2.4, -4.4],
      floor: [[G.wood, 0, 0, 14, 10, 0], [G.tile, 2.4, -4.4, 2.6, 2, 0], [G.path, 0, 0, 2, 12, 0.3, 0.78]],
      tall: [['bunk', 6, -6.4, 0, 1.3, 0], ['bunk', 9.4, -6.2, 0, 1.3, 2], ['bunk', -10.8, 1.4, Q, 1.25, 0], ['bunk', -10.8, 4.6, Q, 1.25, 2]],
      set: [['fur_rug', 7.8, -3.6, 0.2, 0.7, 1020], ['candles', 8, -4.4, 0, 1.1, 2], ['candles', -8.4, 3, 0, 1.1, 2], ['crate', 11, 0.4, 0.2, 1, 0], ['urn', -8.8, 6.4, 0, 1.2], ['table', -5.4, 6.2, 0.1, 1, 0]],
      laden: [[-0.8, -7, 0], [11.4, 3, -Q]], tuch: [[-6, 3.6], [1.6, 5.4]],
    }),
    // Für jedes Zimmer eine Schnur. An dreien zieht noch jemand
    B: platz('Der Gang mit den Klingelschnüren', {
      rand: [SOLID.wall, 2.8], umriss: [[0, 0, 10, 7, 0]], rau: 0,
      floor: [[G.tile, 0, 0, 12, 9, 0], [G.wood, 4.6, -4.6, 6, 1.8, 0], [G.path, -1.4, 2, 2, 7, 0.4, 0.5]],
      tall: [...[1.2, 3.4, 5.6, 7.8].map((r, i): Piece => ['bell_rope', r, -5.6, 0, 1.15, i % 2]), ['pillar', 9.4, -5.6, 0, 1, 1]],
      set: [['bell_frame', 7, 1.6, -0.6, 1, 1021], ['bookshelf', -8.8, 4.6, Q, 1, 2], ['candles', 2.4, -4.2, 0, 1.1, 2], ['candles', 6.6, -4.2, 0, 1.1, 2], ['garden_bench', -8.4, 1.6, Q, 1, 1], ['urn', 8.8, 5, 0, 1.3], ['crate', 4.4, 5.8, 0.2, 1, 2]],
      laden: [[9.4, -1.6, -Q]], tuch: [[-6, 2.4], [2.6, 4.4]],
    }),
    // Zwölf Teller mit Goldrand, zwölf leere Stühle und eine Klingel, die man bis in den Keller hört
    C: platz('Der Saal des guten Geschirrs', {
      rand: [SOLID.wall, 3], umriss: [[0, 0, 12.8, 9, 0]], rau: 0,
      mark: [7, 1],
      floor: [[G.tile, 0, 0, 15, 11, 0], [G.wood, -1.6, 4.6, 6.4, 2, 0], [G.stone, -0.8, -5.4, 3, 3, 0]],
      tall: [['hearth', -0.8, -7.2, 0, 1.4, 1020], ['archive_shelf', -12, -3, Q, 1, 1020], ['archive_shelf', -12, 0.2, Q, 1, 1021]],
      set: [['long_table', -5, 4.6, 0, 1.2, 0], ['long_table', -0.8, 4.6, 0, 1.2, 1], ['garden_bench', -5, 6.6, Math.PI, 1, 1], ['garden_bench', -0.8, 6.8, Math.PI, 1, 1], ['candles', -2.9, 4.4, 0, 1.3, 2], ['candles', 1.8, 4.6, 0, 1.3, 2], ['bookshelf', 12, 4, -Q, 1.1, 2], ['urn', -11.4, 5.4, 0, 1.4], ['urn', 11.6, 6.4, 0, 1.4]],
      laden: [[12.2, 0.8, -Q], [-12.2, 6.6, Q]], tuch: [[-6, 0.6], [2.4, 1.6]],
    }),
    // Was von den Kerzen übrig bleibt, wird hier zu neuen. Die Luft ist warm und klebt
    E: platz('Die Kammer der Wachsreste', {
      rand: [SOLID.wall, 3], umriss: [[0, 0, 12.8, 8.6, 0]], rau: 0,
      mark: [5, -3],
      floor: [[G.wood, 0, 0, 15, 11, 0], [G.tile, 5.6, -4.6, 6, 2.8, 0], [G.path, 1, 1, 2, 13, 0.3, 0.78]],
      tall: [['candle_wall', 1.8, -7.2, 0, 1.5, 0], ['candle_wall', 5, -7.4, 0, 1.5, 1], ['candle_wall', 8.2, -7.2, 0, 1.5, 0], ['bath_stove', 11.4, -5, -0.6, 1.1, 1020]],
      set: [['bath_tub', 10.6, -1, -0.4, 1.3, 1021], ['barrel', 11.8, 1.4, 0, 1.2, 1], ['candles', 7.6, -4.6, 0, 1.3, 0], ['candles', 2.4, -4.6, 0, 1.3, 1], ['candles', -5, 5.4, 0, 1.2, 0], ['table', -8.6, 5.2, 0.6, 1.1, 0], ['crate', -4.4, 7, 0.2, 1, 2], ['candles', -2.6, 6.8, 0, 1.2, 2]],
      laden: [[-1.4, -7.8, 0], [-11.8, 4, Q]], tuch: [[7, 1.4], [0.4, 5.4]],
    }),
    // Der einzige Ort im Haus, an dem man die Klingeln nicht hört
    X: platz('Der stille Hof', {
      rand: [SOLID.forest, 3.4], umriss: [[0, 0, 13, 8.6, 0, 'rund'], [-3, -3, 9, 6, 0]], rau: 0.4,
      floor: [[G.grass, 0, 0, 15, 11, 0.4], [G.stone, -2.4, -3, 4.4, 3, 0.4, 0, 'rund'], [G.path, 5, 2, 7, 2, 0.6, 0.2, 'rund'], [G.moss, -8, 3, 4, 3, 1, 0, 'rund']],
      tall: [['well', -2.4, -4.4, 0, 1.6, 0], ['apple_tree', -9, -5, 0.4, 1.7, 1], ['apple_tree', 5, -7, 1.6, 1.4, 0]],
      set: [['garden_bench', -6, -3, 0.7, 1.1, 0], ['garden_bench', 1.4, -4.4, -0.6, 1.1, 2], ['flower_bed', -10.6, 0.4, 1.3, 1.1, 1], ['flower_bed', -9.4, 4, 2, 1.1, 2], ['flower_bed', 4.6, -4.6, -0.2, 1.1, 0], ...matten(2, -5.4, 4.4, -2.6, 5.6), ['urn', -5, -6.4, 0, 1.3], ['lantern', 1, -7, 0, 1.2, 0]],
      tuch: [[-7, 0.8], [3, -2], [1, 5.6]],
    }),
  },
  legs(c, p) { for (const [a, b] of [['A', 'B'], ['B', 'C'], ['C', 'E']] as const) amWeg(c, p, a, b, 0.5, ['candles', 2.9, 0, 0, 1.2, 2], ['candles', -2.9, 0, 0, 1.2, 2]); amWeg(c, p, 'E', 'X', 0.5, ['flower_bed', 3, 0, Q, 1.1, 1], ['urn', -2.9, 0, 0, 1.3]); },
};

/** Die Namen auf den Steinen: jeder Raum erzählt von dem, der dort liegt. Licht: eine Kerze je Stein. */
export const NAMES: ValeLook = {
  ways: ['Blumenrain', 'Pfad der Wegsteine', 'Prozessionsweg zur Kapelle', 'Pfad der Wegsteine', 'Blumenrain'],
  land(c) { lake(c, { x: 82, z: 54 }, 21, SOLID.cliff, 2.4); lake(c, { x: 148, z: 104 }, 14, SOLID.water, 1.8); },
  rooms: {
    // Ein Tor ohne Zaun. Wer hindurchgeht, wird leiser
    S: platz('Der Weg der letzten Schritte', {
      umriss: [[0, 0, 10, 7, 0, 'rund'], [3, -4, 7, 3.8, 0]], rau: 0.8,
      floor: [[G.stone, 2.6, -4.4, 4, 2.4, 0.5, 0, 'rund'], [G.path, -3, 1, 7, 2.4, 0.8, -0.4, 'rund'], [G.moss, 6, 3, 3, 3, 1.2, 0, 'rund']],
      tall: [['sun_gate', 3.4, -7.4, -0.1, 1.5, 1], ['statue', 8.6, -4.2, -0.5, 1.4, 1]],
      set: [['candles', 0, -6, 0, 1.1, 0], ['candles', 5.4, -6, 0, 1.1, 1], ['gravestone', 8.6, -0.6, -0.8, 1.1, 1], ['gravestone', 8.2, 2, -1, 1.1, 3], ['flower_bed', 6, 5, 0.6, 1, 2], ['flower_bed', -3.4, -6, 0.2, 1, 0], ['garden_bench', -7.4, -3.8, 0.6, 1, 1]],
    }),
    // Tilda hat bis zuletzt gebacken. Der Ofen ist noch warm
    A: platz('Der Stein der Bäckerin', {
      umriss: [[0, 0, 12, 8, 0, 'rund'], [1, -5, 8, 4, 0]], rau: 0.8,
      mark: [-0.6, -5.4],
      floor: [[G.moss, 0, 5, 8, 3, 1.2, 0, 'rund'], [G.tile, 2, -6.4, 4, 2, 0.3], [G.path, 0, -1, 11, 2.2, 0.9, 0, 'rund']],
      tall: [['hearth', 2.8, -7.4, 0, 1.2, 1020]],
      set: [['flour_sacks', -3.4, -7.6, 0.3, 1, 1], ['table', -2.4, -7.6, 0, 1, 1], ['gravestone', -6.4, 4.4, 0.1, 1.15, 0], ['gravestone', -3.8, 5.4, 0, 1.15, 2], ['gravestone', 3.4, 5.4, 0, 1.15, 1], ['gravestone', 6, 4.4, -0.1, 1.15, 4], ['flower_bed', -5, 6.6, 0, 0.8, 1], ['flower_bed', 4.6, 6.6, 0, 0.8, 2], ['candles', 0, 6, 0, 1.1, 1], ['garden_bench', -9.4, 3, 1.3, 1, 0]],
      tuch: [[-4.6, 2.8], [2.4, 3.4], [8.4, 2.4]],
    }),
    // Der nächste Stein ist schon grob behauen. Er wartet nur noch auf den Namen
    B: platz('Der Platz des Steinmetzen', {
      umriss: [[0, 0, 10.4, 7, 0, 'rund'], [3, -5, 7, 3.4, 0]], rau: 0.9,
      floor: [[G.stone, 4, -5, 5, 2.4, 0.6, 0, 'rund'], [G.dirt, 0, 4.6, 6, 2.4, 1, 0, 'rund'], [G.path, 0, -1, 9, 2, 0.9, 0, 'rund']],
      tall: [['monolith', 3.6, -7, 0.1, 1.1, 0], ['obelisk', 8, -7, -0.4, 0.8, 1]],
      set: [['blocks', 0.8, -7, 0.2, 1.2, 0], ['blocks', -5.4, 4.6, 0.6, 1.1, 0], ['gravestone', -2.8, 4.6, 0.2, 1.2, 0], ['gravestone', -0.6, 5.2, 0, 1.2, 0], ['table', 2.2, 5, -0.2, 1, 2], ['weapon_rack', 5.4, 4.4, -0.5, 0.9, 2], ['rubble', 7.6, 3.4, 0.4, 0.8], ['lantern', 5.8, -5, 0, 1.1, 0]],
      tuch: [[1.4, -4.2], [-5, 2], [4.4, 2.2]],
    }),
    // Vater, Mutter und drei kleine. Vor dem kleinsten Stein sitzt ein Hund aus Holz
    C: platz('Die Reihe der Familie Brandt', {
      umriss: [[0, 0, 12.8, 8.6, 0], [6, -4, 7.4, 5, 0]], rau: 0.7,
      mark: [-6.4, 2.2],
      floor: [[G.moss, 6.8, -4.4, 6.4, 2.6, 0.8, 0, 'rund'], [G.path, 3, 1.4, 8, 2.2, 0.9, 0.3, 'rund'], [G.moss, -7, 3, 4, 3.4, 1.2, 0, 'rund']],
      tall: [['apple_tree', 8, -7.4, 0.4, 1.8, 1], ['pillar', 1.8, -6.8, 0, 1, 1]],
      set: [['gravestone', 3.2, -5, 0, 1.4, 1], ['gravestone', 5.4, -5, 0, 1.35, 3], ['gravestone', 7.4, -4.8, 0, 1.05, 0], ['gravestone', 9, -4.8, 0, 0.9, 0], ['gravestone', 10.4, -4.8, 0, 0.75, 0], ['blocks', 11.6, -3, -0.5, 0.6, 0], ['candles', 6.4, -3.4, 0, 1, 0], ['flower_bed', 4.4, -3, 0, 0.8, 1], ['flower_bed', 8.4, -3, 0, 0.8, 2], ['garden_bench', -11, 0, 1.4, 1.1, 0], ['fence', 12.4, -6, -0.8, 1, 1]],
      tuch: [[-8.6, -4], [-4.4, 5.6], [9.8, -0.8]],
    }),
    // Zwei Leute passen darauf, und zwischen ihnen ein sehr kleiner Hund
    D: platz('Die Bank mit dem Holzhund', {
      umriss: [[0, 0, 11, 7, 0, 'rund'], [-5, -3, 6, 4.4, 0]], rau: 0.9,
      floor: [[G.stone, -5, -3, 3.4, 2, 0.5, 0, 'rund'], [G.moss, -7, 2, 4, 3, 1.2, 0, 'rund'], [G.path, 5, 0, 6, 2.6, 0.9, 0, 'rund']],
      tall: [['tree_twisted', -8.6, -5.4, 0.4, 1.25, 1], ['statue', 1.4, -6.8, -0.1, 1.4, 0]],
      set: [['garden_bench', -5, -3.8, 0.2, 1.5, 0], ['blocks', -2.8, -3, 0.5, 0.55, 0], ['flower_bed', -7.8, -1.8, 0.8, 1, 0], ['flower_bed', -2.4, -5.4, -0.1, 1, 2], ['gravestone', -8.4, 2.4, 0.8, 1.1, 2], ['gravestone', -7.4, 4.6, 0.6, 1.1, 1], ['candles', -6.4, 3, 0, 1, 1], ['rock_large', 8.6, 5, 0.4, 0.7, 2]],
      tuch: [[-3.4, 0.6], [3, -3.6], [-4, 5]],
    }),
    // Neun Steine im Halbkreis haben einen Namen, der große in der Mitte noch nicht
    E: platz('Der letzte freie Stein', {
      umriss: [[0, 0, 15, 9.8, 0, 'rund'], [2, -4, 11, 6, 0]], rau: 0.8,
      mark: [3, -3],
      floor: [[G.moss, 3, -3, 10, 5, 1.2, 0, 'rund'], [G.stone, 3, -4.4, 3.4, 2.4, 0.4, 0, 'rund'], [G.path, -6, 2, 7, 2.4, 0.9, -0.3, 'rund']],
      tall: [['monolith', 3, -6.6, 0, 1.5, 2], ['statue', -6, -6, 0.3, 1.6, 1], ['apple_tree', 12.4, -5.6, 0.8, 1.6, 0]],
      set: [...([[-3.4, -5.8, 0.4], [-0.6, -6.8, 0.2], [6.8, -6.6, -0.2], [9.4, -5, -0.4], [11.4, -2.6, -0.8], [12, 0.4, -1.2], [10.6, 3.4, -1.6]] as const).map(([r, f, a], i): Piece => ['gravestone', r, f, a, 1.2, i % 5]), ['candles', 1, -5, 0, 1.2, 0], ['candles', 5, -5, 0, 1.2, 1], ['candles', 8, -5.4, 0, 1, 0], ['candles', 10, -2.4, 0, 1, 1], ['flower_bed', -8.4, -4.4, 0.6, 1.1, 1], ['garden_bench', 6.6, 6, 2.8, 1.1, 1], ['flower_bed', 1.6, 7.6, 0, 1.1, 2]],
      tuch: [[-3, -2.4], [8.4, 0.2], [4.6, 3.4], [-1.4, 6]],
    }),
  },
  legs(c, p) { for (const [a, b] of [['S', 'A'], ['B', 'C'], ['C', 'D'], ['D', 'E']] as const) amWeg(c, p, a, b, 0.5, ['gravestone', 3, 0, -Q, 1.1, 1], ['candles', 2.8, 1.4, 0, 0.9, 0], ['flower_bed', -3, 0, Q, 1, 2]); },
};

/** Maera schläft aus: ein Park mit Betten in jeder Härte. Licht: weiches Morgengrau, Laternen nur für die, die sich fürchten. */
export const NAP: ValeLook = {
  ways: ['Heckenweg im Schlossgarten', 'Rosenbögen', 'Blumenrain', 'Allee der Apfelbäume', 'Blumenrain'], brooks: [[[100, 154], [104, 122], [96, 100], [126, 88], [156, 92]]], wide: 1.8,
  land(c) { lake(c, { x: 28, z: 80 }, 20, SOLID.water, 2.2); lake(c, { x: 124, z: 120 }, 16, SOLID.cliff, 2); lake(c, { x: 48, z: 40 }, 17, SOLID.cliff, 1.8); },
  rooms: {
    // Der Pförtner ist im Stehen eingeschlafen. Seither ist das Tor offen
    S: platz('Der Parkeingang im Halbschlaf', {
      rand: [SOLID.forest, 3], umriss: [[0, 0, 10, 7, 0], [0, -4, 7, 4, 0]], rau: 0.5,
      floor: [[G.path, 1, 0, 9, 3, 0.5, 0.15, 'rund'], [G.stone, -1.6, -4.6, 4, 2, 0.3], [G.moss, -7, 4, 3, 2.4, 1, 0, 'rund']],
      tall: [['sun_gate', -2.8, -7.2, 0.1, 1.5, 1], ['statue', 6, -6.2, -0.2, 1.4, 0]],
      set: [['flower_bed', -5.6, -6, 0.1, 1.1, 0], ['flower_bed', 2.6, -6.2, -0.1, 1.1, 1], ['garden_bench', -8.4, -1.6, Q, 1.1, 0], ['urn', -8.4, 1, 0, 1.3], ['lantern', 8, -3.6, 0, 1.2, 0], ['flower_bed', -7, 5, 0.6, 1.1, 2]],
    }),
    // Frisch aufgeschüttet, sagt der Gärtner. Es piekst trotzdem
    A: platz('Vier Strohbetten im Heckenhof', {
      rand: [SOLID.forest, 3.4], umriss: [[0, 0, 12, 8.2, 0]], rau: 0.4,
      mark: [4.2, 3.6],
      floor: [[G.grass, 0, 0, 14, 10, 0.4], [G.dirt, 0, 4.6, 9, 2.6, 0.6, 0, 'rund'], [G.path, 0, -1, 9, 2.4, 0.8, 0, 'rund']],
      tall: [['haystack', -8.8, 3, 0.4, 1.6, 0], ['haystack', 9.2, 3.4, 0.9, 1.4, 0], ['statue', 0.8, -7.4, 0, 1.4, 2]],
      set: [['flower_bed', -1.4, -7.2, 0, 1, 0], ['flower_bed', 3, -7.2, 0, 1, 1], ['fence', -7.4, 6.6, 0.1, 1, 0], ['fence', 7.4, 6.8, -0.1, 1, 0], ['lantern', -9.8, 0.4, 0, 1.1, 0]],
      tuch: [[0.6, -4.4], [-1.4, 3], [7.6, 0.8]],
    }),
    // Fünf Bänke, fünf Leute mit offenem Mund
    B: platz('Der Weg der Gähnenden', {
      umriss: [[0, 0, 10.4, 6.8, 0], [-3, -3, 7.4, 4.6, 0]], rau: 0.7,
      floor: [[G.path, 0, -3.4, 10, 1.6, 0.4], [G.path, 1, 2, 7, 2.4, 0.9, 0.2, 'rund'], [G.moss, -7, 3, 3, 3, 1.2, 0, 'rund']],
      tall: [['statue', -8.4, -6, 0.1, 1.6, 0], ['statue', 0.4, -6.4, 0, 1.6, 2], ['statue', 8.6, -5.6, -0.2, 1.6, 0]],
      set: [['garden_bench', -5.6, -5.4, 0, 1.2, 2], ['garden_bench', -2.6, -5.6, 0, 1.2, 0], ['garden_bench', 3.6, -5.4, 0, 1.2, 2], ['garden_bench', 6, -5.2, -0.1, 1.2, 1], ['fur_rug', -6.6, 2.4, 0.3, 0.9, 1020], ['crate', -8.2, 3.4, 0.4, 0.8, 1], ['urn', -4.8, 3.4, 0, 1], ['lantern', -9, -3, 0, 1.1, 0]],
      tuch: [[2, -2.6], [-6, -0.4], [2.8, 5.4]],
    }),
    // Moos, dick wie eine Matratze. Leider hat sich das herumgesprochen
    C: platz('Das weiche Rondell', {
      rand: [SOLID.forest, 3.4], umriss: [[0, 0, 13, 9, 0, 'rund'], [0, -4, 8, 5, 0, 'rund']], rau: 0.3,
      mark: [0, -4.4],
      floor: [[G.path, 0, 0, 10, 7, 0.3, 0, 'rund'], [G.moss, 0, 0, 7.6, 5.2, 0.3, 0, 'rund'], [G.grass, 0, 0, 3.4, 2.4, 0.4, 0, 'rund']],
      tall: [['statue', 0, -7.6, 0, 1.7, 1]],
      set: [...matten(3, -5.4, 3.4, -1.4, 5), ...matten(2, -5.4, 5.8, -3.2, 7), ['flower_bed', -3.4, -6.8, 0.2, 1.1, 0], ['flower_bed', 3.4, -6.8, -0.2, 1.1, 1], ['flower_bed', -10.4, 4, 1.9, 1.1, 2], ['flower_bed', -7.8, 6.8, 2.4, 1.1, 0], ['flower_bed', 3.8, 7.4, 3, 1.1, 1], ['garden_bench', 10.6, -4.4, -0.7, 1.1, 1], ['garden_bench', -10.4, -5, 0.7, 1.1, 1], ['candles', -3.6, 3, 0, 0.9, 1]],
      tuch: [[-3.4, -3.2], [3.8, -4], [-8, 3.4], [2.4, 5]],
    }),
    // Der Ast ist genau so breit wie Maera. Das kann kein Zufall sein
    E: platz('Der beste Apfelbaum im Tal', {
      umriss: [[0, 0, 12.8, 8.8, 0, 'rund'], [6, -3, 7, 6, 0]], rau: 1,
      mark: [5.6, 0.2],
      floor: [[G.moss, 7, -1, 6, 5, 1, 0, 'rund'], [G.dirt, 8.6, -4, 2.6, 1.6, 0.8, 0, 'rund'], [G.path, -5, 0, 7, 2.6, 0.9, 0, 'rund']],
      tall: [['apple_tree', 8.6, -4.6, 0.3, 2.3, 2]],
      set: [['fur_rug', 10, 1.4, 0.3, 0.9, 1020], ['crate', 11.4, -2, 0.3, 1, 1], ['crate', 11.8, -0.6, 0.8, 1, 1], ['flower_bed', 9.6, 4.6, 0.3, 1.1, 0], ['flower_bed', 6.4, 6.2, 0.1, 1.1, 1], ['garden_bench', 1, 6.4, 2.8, 1.1, 0], ['bush', -7, 5.6], ['laundry', -4.4, 7, 0.1, 1]],
      tuch: [[-4, 4.4], [2.6, 3.6], [10.6, 2.8], [5.4, -6.6]],
    }),
    // Honigbrot, Eier, Tee. Alles ist fertig, nur der Gast schläft noch
    X: platz('Das Frühstück auf der Wiese', {
      umriss: [[0, 0, 13, 8.4, 0, 'rund'], [0, -4, 11, 4.8, 0]], rau: 0.8,
      floor: [[G.moss, 0, -3, 11, 4, 1, 0, 'rund'], [G.stone, 0, -5, 8, 1.8, 0.4], [G.path, 2, 3, 3, 5, 0.9, -0.2, 'rund']],
      tall: [['bunting', -4.2, -6.6, 0.03, 1.1, 0], ['bunting', 4.2, -6.6, -0.03, 1.1, 0], ['apple_tree', -11.6, -4.4, 0.4, 1.4, 1], ['apple_tree', 11.8, -4.8, 1.4, 1.4, 0]],
      set: [['long_table', -4.4, -4.8, 0, 1.25, 0], ['feast', -0.4, -5, 0, 1.3, 0], ['long_table', 3.8, -4.8, 0, 1.25, 1], ['garden_bench', -8, -4, 0.8, 1.1, 1], ['beehive', 8.4, -5, -0.3, 1.2, 0], ['beehive', 9.8, -3.8, -0.6, 1.2, 1], ['flower_bed', -9.6, 1.6, 1.4, 1.1, 2], ['flower_bed', 9.6, 1.4, -1.4, 1.1, 0], ['fur_rug', -6, 4.4, 0.4, 1, 1020], ['urn', 6.6, -3.4, 0, 1.1]],
      tuch: [[-6, -1], [6.4, 0.6], [-3, 5]],
    }),
  },
  legs(c, p) { for (const [a, b] of [['S', 'A'], ['A', 'B'], ['C', 'E'], ['E', 'X']] as const) amWeg(c, p, a, b, 0.5, ['garden_bench', 3.2, 0, -Q, 1, 0], ['flower_bed', -3, 0, Q, 1, 1]); },
};
