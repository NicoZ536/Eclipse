/** Handgesetzte Orte im Land im Morgen, zweiter Teil: Kapelle am Mühlbach, Weg der Laternen, Sommerhaus. Aufbau: morningland_platz.ts. */
import { G, SOLID, arch, bowl, lake, type ValeLook } from './morningland_kit';
import { matten, platz, zaun, type Piece } from './morningland_platz';
import { amWeg } from './orte_kit';

const Q = Math.PI / 2;

/** Die Morgenglocke: Der Mühlbach läuft durch das ganze Bild, oben steht die Kapelle. Licht: Kerzen, je näher an der Kapelle, desto mehr. */
export const BELL: ValeLook = {
  ways: ['Schilfpfad am Bach', 'Hohlweg mit Feldsteinen', 'Schilfpfad am Bach', 'Prozessionsweg zur Kapelle', 'Prozessionsweg zur Kapelle'], brooks: [[[4, 62], [34, 66], [58, 62], [84, 62], [98, 70], [128, 72]], [[58, 62], [54, 84], [70, 104], [74, 120], [100, 122], [128, 116]]], wide: 2.2,
  land(c) { lake(c, { x: 20, z: 128 }, 17, SOLID.cliff, 2); lake(c, { x: 112, z: 130 }, 12, SOLID.water, 1.8); lake(c, { x: 116, z: 16 }, 13, SOLID.cliff, 1.8); },
  rooms: {
    // Vier Säcke warten auf den Müller, seit gestern Abend
    S: platz('Die Mühlwiese im Dunst', {
      umriss: [[0, 0, 10, 7.2, 0.1, 'rund'], [1, -3.6, 9.6, 3.8, 0]],
      floor: [[G.moss, -5, 3, 4, 3, 1.2, 0, 'rund'], [G.dirt, -3, -5, 5, 2.6, 0.9, 0, 'rund'], [G.path, 3, 1.4, 5, 1.8, 0.8, -0.5, 'rund']],
      tall: [['millstone', -2.6, -7, 0.2, 1.15, 1020]],
      set: [['flour_sacks', -7, -4, 0.5, 1.2, 1], ['flour_sacks', 1.6, -6.8, -0.3, 1.2, 0], ['cart', 7.4, -4.6, 0.8, 1.2, 1], ['reeds', -9, 1.4], ['reeds', -8.4, 3.2], ['reeds', -6.8, 5], ['lantern', 4, -7, 0, 1.1, 0], ['haystack', 9.2, -1.4, 0.3, 1.1, 1], ['fence', -7.6, -1.4, 1.3, 1, 2]],
    }),
    // Ein Seil, dick wie ein Arm, läuft vom Kran über das Wehr bis zur alten Zugbrücke
    A: platz('Das Wehr mit dem langen Seil', {
      umriss: [[0, 0, 12.6, 8.8, 0], [7, -4, 6, 5, 0]], rau: 0.8,
      riss: [[SOLID.water, -9.6, -3, 3.6, 5, 0.35, 0.3, 'rund']],
      mark: [-6.4, 4],
      floor: [[G.wood, 6.4, -4.4, 5, 3, 0.1], [G.dirt, 0, 0, 6, 5, 1.2, 0, 'rund'], [G.stone, -6, 4.6, 4, 2.4, 0.8, 0, 'rund']],
      tall: [['gearwork', 3, -7, 0, 1.4, 1020], ['pillar', 10.6, -6.6, 0, 1, 1]],
      set: [['log', 8.8, -6.8, 0.1, 0.8, 0], ['barrel', 11.4, -2, 0, 1.2, 1], ['crate', 11, 0.4, 0.3, 1, 2], ['reeds', -6.4, -4.8], ['reeds', -5.8, -1], ['reeds', -7.6, 1], ['boat', -10.4, -1.6, 0.5, 1.1, 0], ['garden_bench', -9.4, 6.4, 2.4, 1, 0], ['rock_large', 8, 7, 0.4, 0.7, 2]],
      tuch: [[-2.6, -4.2], [8.6, -0.6], [-3, 7], [4.4, 5]],
    }),
    // Das Rad steht. Der Müller hat die Tür offen gelassen, falls jemand Mehl holen will
    B: platz('Das Haus des Müllers', {
      umriss: [[0, 0, 10.2, 7.4, 0], [4, -4.4, 7, 4, 0]], rau: 0.7,
      floor: [[G.dirt, 3, -2.4, 6, 3, 0.8, 0, 'rund'], [G.wood, 7, 3.6, 3, 2.4, 0.1, 0.2], [G.path, -3, 0, 5, 2, 0.8, 0.3, 'rund']],
      haus: [[3.4, -6.8, 0, 1.05, -1]],
      set: [['millstone', 8.2, 0.4, -0.6, 1, 1021], ['flour_sacks', 7.4, -3, 0.2, 1.1, 0], ['cart', 8.4, 5, -0.8, 1.2, 0], ['lantern', -1.4, -5.2, 0, 1.1, 0], ['garden_bench', 9.6, -1.6, -Q, 1, 2], ['hen', 4.4, 1, 0.4], ['hen', 5, 4, 2], ['hen', 2, -3.2, 4]],
      tuch: [[-6, -3.4], [0.6, 5.4]],
    }),
    // Hundert Jahre Gärung. Aus den Spundlöchern pfeift es schon
    C: platz('Der Mostkeller unter freiem Himmel', {
      rand: [SOLID.wall, 2.8], umriss: [[0, 0, 12.6, 8.4, 0], [0, 3, 9, 7, 0]], rau: 0.1,
      mark: [0.6, -3.6],
      floor: [[G.stone, 0, 0, 14, 11, 0.1], [G.tile, 0, -4.6, 6, 3, 0.1], [G.dirt, 7, 4, 4, 3, 1, 0, 'rund']],
      tall: [['cask', -1, -7.4, 0, 1.2, 0], ['cask', -11.4, 3.8, Q, 1.1, 0], ['cask', 11, 4, -Q, 1.1, 0]],
      set: [['millstone', 7.4, 6.4, -0.4, 1, 1021], ['crate', 5, 5, 0.7, 1, 1], ['table', -6.6, 6.6, 0.3, 1.1, 1], ['candles', 1, -6.6, 0, 1.1, 2], ['barrel', 4.6, 7.6, 0, 1, 2], ['sacks', -8.8, -1.4, 0.4, 0.9]],
      laden: [[-12, -1.8, Q], [12, -1.4, -Q]], tuch: [[-5, 3.8], [1.4, 5.4]],
    }),
    // Die Mauer der Kapelle, und davor liegen die, die ihr Lied kannten
    D: platz('Der Friedhof an der Kapellenmauer', {
      umriss: [[0, 0, 11, 7.2, 0, 'rund'], [0, -4, 9.4, 4, 0]], rau: 0.6,
      floor: [[G.moss, 0, -3.6, 9, 3.4, 1, 0, 'rund'], [G.stone, 0, -6.6, 9, 1.4, 0.2], [G.path, 1, 2.6, 8, 1.6, 0.8, 0.1, 'rund']],
      tall: [['statue', 0, -6.4, 0, 1.6, 1], ['pillar', -5.4, -7, 0, 1.1, 1], ['pillar', 5.4, -7, 0, 1.1, 2]],
      set: [...([-7.6, -5, -2.4, 2.6, 5.2, 7.8] as const).map((r, i): Piece => ['gravestone', r, -3.8 - (i % 2) * 0.4, (i % 3) * 0.08 - 0.08, 1.15, i % 5]), ['flower_bed', -5, -1.8, 0, 0.6, 1], ['flower_bed', 5.2, -1.8, 0, 0.6, 2], ['candles', -1.4, -4.6, 0, 1.1, 0], ['candles', 1.4, -4.6, 0, 1.1, 1], ['coffin', -9, 0.6, 1.2, 0.9, 1], ['bush', 9.6, -1.6]],
      tuch: [[-6.4, 1.6], [2.4, 5.2], [7.2, 0]],
    }),
    // Bänke für das halbe Tal. Vorn, wo der Altar steht, hängt die Glocke
    E: platz('Der Kapellenhof', {
      umriss: [[0, 0, 15, 10.4, 0], [0, -5, 11, 7.4, 0]], rau: 0.2,
      mark: [-4.4, -4.2],
      floor: [[G.tile, 0, 0, 16, 13, 0.2], [G.stone, 0, 0.4, 6.4, 5, 0.1, 0, 'rund'], [G.path, 1.4, -5, 1.6, 8, 0.2, 0.2], [G.moss, -13, 4, 3, 4, 1, 0, 'rund'], [G.moss, 13, 5, 3, 3.4, 1, 0, 'rund']],
      tall: [['pillar', -13.4, -5, 0, 1.2, 0], ['pillar', -7.4, -7.4, 0, 1.2, 1], ['pillar', -1.4, -7.6, 0, 1.2, 2], ['pillar', 11.4, -6.4, 0, 1.2, 0], ['statue', -10.4, -6.2, 0.2, 1.7, 1], ['statue', 13.4, -4, -0.5, 1.5, 0]],
      set: [['altar', -10.2, -3.6, 0.2, 1.1, 0], ['candle_wall', 14, -1.4, -1.2, 1.1, 0], ...([-9.4, 9.4] as const).flatMap((r, k): Piece[] => [1.6, 4].map((f, i): Piece => ['garden_bench', r + (k ? 0.3 : -0.3) * i, f, k ? -2.2 : 2.2, 1.1, (i + k) % 3])), ['candles', -8.2, -3.8, 0, 1.2, 2], ['candles', -12.2, -3.2, 0, 1.2, 2], ['candles', -1.6, -5, 0, 1.1, 0], ['candles', 11.6, -3.6, 0, 1.1, 1], ['lectern', -7.4, -5.4, 0, 1.2, 1020], ['urn', -13.6, -1, 0, 1.4], ['flower_bed', -13, 1.4, Q, 1.1, 1], ['flower_bed', 13, 1.6, Q, 1.1, 2]],
      tuch: [[-8.4, -0.4], [10.4, -0.6], [-6.6, 6.4], [6.4, 6.4]],
    }),
  },
  legs(c, p) {
    amWeg(c, p, 'A', 'B', 0.5, ['flour_sacks', 3.2, 0, 0.4, 1, 1], ['reeds', -3, 0], ['reeds', -3.2, 1.6]);
    amWeg(c, p, 'C', 'D', 0.5, ['gravestone', 3, 0, -Q, 1, 1], ['candles', -2.8, 0, 0, 1, 0]);
    amWeg(c, p, 'D', 'E', 0.4, ['statue', 3.4, 0, -Q, 1.1, 0], ['statue', -3.4, 0, Q, 1.1, 2]); amWeg(c, p, 'D', 'E', 0.75, ['candles', 2.8, 0, 0, 1.1, 2], ['candles', -2.8, 0, 0, 1.1, 2]);
  },
};

/** Linns Laterne geht nach Hause: aus der Nacht vor der Kapelle in den hellsten Garten des Tals. Licht: Laternen, von Halt zu Halt eine mehr. */
export const LANTERN: ValeLook = {
  ways: ['Weg der Laternen', 'Hier haben sie gerastet', 'Weg der Laternen', 'Pfad der Wegsteine', 'Heckenweg im Schlossgarten', 'Rosenbögen'],
  land(c) { lake(c, { x: 88, z: 74 }, 22, SOLID.cliff, 2.2); lake(c, { x: 142, z: 70 }, 16, SOLID.water, 2); },
  rooms: {
    // Zwei Reihen Lichter vor der Tür. Hier hat Brannoc auf die anderen gewartet
    S: platz('Vor der Kapelle, noch vor Tag', {
      umriss: [[0, 0, 9.6, 7, 0], [-3, -5, 6, 4, 0]], rau: 0.5,
      floor: [[G.stone, 1.6, 0, 7.4, 5.6, 0.4], [G.path, -2, -3.4, 2, 6, 0.6, 0.35], [G.moss, -8, 3, 3, 3, 1, 0, 'rund']],
      tall: [['arch', 5.6, -7, -0.2, 1, 0], ['statue', 9.2, -4.4, -0.5, 1.5, 1]],
      set: [['candles', 3, -6.4, 0, 1.2, 0], ['candles', 8.2, -2, 0, 1.2, 1], ['lantern', 7.8, 1.4, 0, 1.1, 0], ['lantern', -7.4, -1.6, 0, 1.1, 0], ['garden_bench', 6.6, 4.6, -2.2, 1, 1], ['urn', -6.4, 3.8, 0, 1.2], ['flower_bed', -8.2, 1.4, Q, 1, 2]],
    }),
    // Die letzte Kutsche ist längst fort. Die Leute sitzen immer noch da
    A: platz('Die Haltestelle der Kutschen', {
      umriss: [[0, 0, 12.8, 8.2, 0.05], [2, -4, 8, 5, 0]], rau: 0.6,
      mark: [6.6, -1.6],
      floor: [[G.path, 0, 1, 14, 3, 0.4, 0.05], [G.stone, 3.6, -4.8, 6.4, 2.6, 0.2], [G.dirt, -8, 5, 4, 2, 1, 0, 'rund']],
      tall: [...([1.2, 5] as const).map((r, i): Piece => ['prop_beam', r, -6.6, 0, 1.3, i % 2]), ['cart', 10.8, -4.6, 0.3, 1.5, 1]],
      set: [['garden_bench', 0.6, -4.8, 0, 1.1, 2], ['garden_bench', 3.2, -4.8, 0, 1.1, 0], ['garden_bench', 5.8, -4.8, 0, 1.1, 1], ['lantern', 7.8, -5, 0, 1.2, 2], ['barrel', -11.4, 3.6, 0, 1.1, 0], ['log', -8.4, 5.6, 0.2, 0.8, 0], ['banner_torn', 11.6, 1.8, -0.4, 1, 0], ['urn', 10.8, 4.4, 0, 1.1]],
      tuch: [[-3.6, -2.8], [10.4, 3.2], [-8.4, 2.8], [1.4, 6]],
    }),
    // Tief unten, wo die Schatten den Weg kreuzen. Jemand hat Steine gelegt, damit man ihn findet
    B: platz('Die Senke der wandernden Schatten', {
      rand: [SOLID.cliff, 4], umriss: [[0, 0, 10.6, 7, -0.1, 'rund'], [-4, 3, 5, 4, 0.3]], rau: 1.4,
      riss: [[SOLID.cliff, -5.4, 4.8, 3, 1.4, 0.4, -0.3, 'rund']],
      floor: [[G.corrupted, -3, -3, 6, 3, 1.4, 0, 'rund'], [G.dirt, 4, 3, 5, 3, 1.4, 0, 'rund']],
      tall: [['tree_dead', 4.8, -5.8, 0.3, 1.2, 0], ['rock_large', -9.6, -1.4, 0.4, 1.3, 3]],
      set: [['rune_stone', 8.6, -1.4, -0.7, 1.3, 0], ['rock', -1.2, 5.8, 0, 1.2, 0], ['lantern', 7.4, -4, -0.2, 1.1, 0], ['log', 9, 0.6, 1.2, 0.8, 1], ['thorns', 9.4, 1.8, 0, 1.2]],
      tuch: [[2.4, -3.4], [-5.6, 1.4], [4.6, 3.2]],
    }),
    // Edda wollte hier Holz holen, damals. Es liegt noch da, sauber gestapelt
    C: platz('Der Holzplatz am Waldrand', {
      umriss: [[0, 0, 12.6, 8.8, 0, 'rund'], [-6, -3, 7, 5.6, 0]],
      mark: [6.6, -1.6],
      floor: [[G.dirt, -3, -1, 9, 5, 1.2, 0, 'rund'], [G.moss, 7, 4, 4, 3, 1.2, 0, 'rund'], [G.wood, -7.6, -5, 4.4, 1.8, 0.1]],
      tall: [['woodpile', -9.4, -5, 0.35, 1.5, 0], ['woodpile', -4.6, -6, 0, 1.6, 1], ['tree_pine', 6.6, -7.2, 0, 1.2, 1]],
      set: [['log', -10, -0.6, 0.2, 1, 0], ['log', -9.8, 1.2, 0.15, 1, 1], ['firewood', -8, 3, 0.3, 1.2, 2], ['stump', -6.6, -1.8, 0.4, 1, 0], ['sledge', 10.4, -4, 0.5, 1, 0], ['lantern', 3.6, -5.8, 0, 1.2, 0], ['stump', 10.6, 2.4, 0.3, 1.1, 1], ['log', 8, 6.4, 0.5, 0.8, 0], ['tree_pine', 12.4, -2, 0, 1, 2]],
      tuch: [[-1.4, -3.6], [10.4, 0.4], [-7, 4.2], [1.6, 6.4]],
    }),
    // Der Fuhrmannsheilige hat ein Dach, sein Pferd nicht
    D: platz('Der Bildstock der Fuhrleute', {
      umriss: [[0, 0, 11, 6.6, 0, 'rund'], [0, -4, 6, 4, 0]],
      floor: [[G.stone, 0, -4, 3.6, 2.6, 0.4, 0, 'rund'], [G.path, 2, 1, 8, 2, 0.8, 0, 'rund'], [G.moss, -7, -1, 3, 3, 1, 0, 'rund']],
      tall: [['statue', -0.4, -5.6, 0, 1.7, 0], ['apple_tree', -7, -4.6, 0.5, 1.4, 0]],
      set: [['candles', -2, -3.6, 0, 1.1, 0], ['candles', 1.2, -3.6, 0, 1.1, 1], ['flower_bed', -3.6, -4.2, 0.3, 0.9, 1], ['flower_bed', 2.8, -4.4, -0.3, 0.9, 2], ['cart', -8, 2.4, 0.8, 1.2, 0], ['lantern', 5, -5.8, 0, 1.2, 2], ['rock', -5.4, 5.6, 0, 1.2, 1]],
      tuch: [[-4.4, 0.4], [8.4, -3], [2.4, 4.6]],
    }),
    // Gedeckt für vier. Der Oberdiener rückt jeden Stuhl zurecht, bevor er zuschlägt
    E: platz('Die Terrasse vor dem Gartentor', {
      rand: [SOLID.forest, 3], umriss: [[0, 0, 12.8, 8.4, 0], [0, -3, 9, 7, 0]], rau: 0.2,
      mark: [-5, 3.4], core: 0,
      floor: [[G.stone, 0, 0, 14, 10, 0.1], [G.tile, 0, 0, 7, 5, 0, 0, 'rund'], [G.grass, -11, 5, 3, 3.4, 0.5], [G.grass, 11.4, 5, 3, 3.4, 0.5]],
      tall: [['sun_gate', 4.6, -6.4, 0, 1.6, 1], ['statue', -0.6, -7, 0, 1.6, 1], ['pillar', 9.6, -6.4, 0, 1.1, 1]],
      set: [['long_table', 11, -3.4, -1.3, 1.1, 0], ['flower_bed', -3.6, -7, 0, 1.1, 0], ['flower_bed', 1.8, -7.4, 0, 1.1, 1], ['urn', 2.2, -5.6, 0, 1.4], ['urn', 7, -5.6, 0, 1.4], ['lantern', -10.6, -7, 0, 1.2, 2], ['lantern', 11.8, 1.4, 0, 1.2, 0], ['urn', -11.6, 1, 0, 1.4], ['flower_bed', -11.4, 3.4, Q, 1.1, 2], ['flower_bed', 11.4, 4.4, Q, 1.1, 0]],
      tuch: [[-4.6, -3.4], [6.6, -1.6], [-10, 0], [6.6, 4.8]],
    }),
    // Ihre Schaukel, ihre Beete, und in der Mitte der Platz, an dem die Laterne stehen bleibt
    X: platz('Linns Garten', {
      rand: [SOLID.forest, 4], umriss: [[0, 0, 14.6, 8.6, 0, 'rund'], [0, 0, 8.6, 11, 0, 'rund'], [0, 0, 11, 8.6, 0]], rau: 0.4,
      floor: [[G.grass, 0, 0, 16, 13, 0.4], [G.path, 0, 0, 7.4, 5.6, 0.2, 0, 'rund'], [G.moss, 0, 0, 4.6, 3.4, 0.4, 0, 'rund'], [G.dirt, 5.6, -6, 2.4, 1.4, 0.6, 0, 'rund']],
      tall: [['apple_tree', 0.4, -8.4, 0, 1.5, 0], ['apple_tree', 10.4, -6.6, 1, 1.4, 1], ['swing', 5.2, -5, 0, 1.5]],
      set: [...([-9.6, -6.8] as const).map((r, i): Piece => ['flower_bed', r, -5.2 + i * -0.6, 0.35, 1.1, i]), ['flower_bed', 9.2, -3.6, -0.5, 1.1, 2], ['flower_bed', 11.8, -1.6, -1, 1.1, 0], ['flower_bed', -12, -0.4, 1.4, 1.1, 1], ['flower_bed', -11, 3.4, 2, 1.1, 2], ['flower_bed', 11.4, 3.2, -2, 1.1, 1], ['flower_bed', 4, 8, 3, 1.1, 0], ['flower_bed', -4, 8, 3, 1.1, 2], ['garden_bench', 0.4, -5.6, 0.2, 1.1, 1], ['blocks', 8.4, -3.6, -0.4, 0.8, 0], ['beehive', -13, 1.6, 1.2, 1.2, 0], ['lantern', 0, -8.6, 0, 1.2, 0]],
      tuch: [[-7.6, -1.4], [7.4, -0.6], [-6.4, 5], [6.4, 5.4]],
      more(s) { s.put('sun_gate', -6.4, -7.4, 0.75, { onLane: true, tall: true, scale: 1.5, variant: 1 }); },
    }),
  },
  legs(c, p) {
    amWeg(c, p, 'S', 'A', 0.5, ['lantern', 2.9, 0, 0, 1.1, 0], ['lantern', -2.9, 0, 0, 1.1, 0]);
    amWeg(c, p, 'B', 'C', 0.5, ['firewood', 3, 0, 0.4, 1.1, 0], ['rock_large', -3.8, 0, 0.3, 0.7, 1]);
    amWeg(c, p, 'E', 'X', 0.5, ['flower_bed', 2.9, 0, Q, 1.1, 0], ['flower_bed', -2.9, 0, Q, 1.1, 1]);
  },
};

/** Albrecht: durch das Sommerhaus in den Wintergarten. Alles ist gedeckt, geharkt und verhängt. Licht: nur seine sechs Kerzen, bis man die Läden öffnet. */
export const ALBRECHT: ValeLook = {
  ways: ['Heckenweg im Schlossgarten', 'Rosenbögen', 'Blumenrain', 'Weg der Laternen', 'Blumenrain'],
  land(c) { lake(c, { x: 58, z: 96 }, 19, SOLID.water, 2); lake(c, { x: 122, z: 40 }, 17, SOLID.cliff, 2); }, shape: { X: bowl(SOLID.forest, 2) },
  rooms: {
    // Frisch geharkter Kies, und am Ende das Haus
    S: platz('Der Kiesweg vor dem Haus', {
      rand: [SOLID.forest, 3], umriss: [[0, 0, 10, 7, 0], [0, -4, 7, 4, 0]], rau: 0.4,
      floor: [[G.path, 0, 0, 11, 8, 0.3], [G.grass, -7.4, 4.6, 3, 2.4, 0.3], [G.moss, 0, -5, 6, 1.6, 0.3]],
      tall: [['farmhouse', -1.6, -9.8, 0, 1.2, 0], ['sun_gate', 7.4, -4.6, -0.3, 1.3, 1]],
      set: [['urn', -6.6, -5, 0, 1.4], ['urn', 3.4, -5.6, 0, 1.4], ['flower_bed', -8.6, -1.6, Q, 1.1, 0], ['flower_bed', -8.6, 1.6, Q, 1.1, 1], ['garden_bench', -6.4, 5, 2.4, 1.1, 1], ['lantern', 8.8, -1.8, 0, 1.2, 2], ['flower_bed', 8.6, 5.4, 0.8, 1.1, 2]],
    }),
    // Die Uhr geht nach der Sonne. Darum steht sie
    A: platz('Der Hof der acht Läden', {
      rand: [SOLID.wall, 3], umriss: [[0, 0, 11.8, 8, 0], [0, 3, 8, 7, 0]], rau: 0,
      riss: [[SOLID.water, -4.4, 5, 3.4, 1.7, 0.35, 0, 'rund']],
      floor: [[G.stone, 0, 0, 13, 11, 0], [G.tile, 3.2, -2.8, 3.6, 2.8, 0, 0, 'rund'], [G.moss, -9.6, 5.4, 2, 2, 0.6, 0, 'rund']],
      tall: [['sundial', 3.2, -4.2, 0, 2.2, 1], ['pillar', 11, -7, 0, 1.1, 2]],
      set: [['urn', -0.4, -7, 0, 1.4], ['urn', 7, -7, 0, 1.4], ['flower_bed', 10.6, -4.6, Q, 1.1, 0], ['garden_bench', 0.6, 7.8, 3, 1.1, 1], ['urn', -9.4, 4, 0, 1.3]],
      laden: [[3.2, -7.4, 0], [-11, 1, Q], [11, 0, -Q]], tuch: [[0.8, 6]],
    }),
    // Zwölf Gedecke, jeden Morgen neu. Gegessen hat hier seit hundert Jahren niemand
    B: platz('Der Speisesaal ohne Gäste', {
      rand: [SOLID.wall, 3], umriss: [[0, 0, 11.6, 8, 0]], rau: 0,
      floor: [[G.tile, 0, 0, 13, 10, 0], [G.wood, -6, -5.6, 6, 2, 0], [G.wood, 8.6, 3, 2.6, 3.4, 0]],
      tall: [['hearth', -1.6, -6.8, 0, 1.3, 1020]],
      set: [['long_table', -9.6, -5.6, 0, 1.15, 0], ['long_table', -5.6, -5.6, 0, 1.15, 1], ['garden_bench', -8.6, -7.2, 0, 0.95, 1], ['garden_bench', -5.6, -7.2, 0, 0.95, 1], ['candles', -7.6, -5.4, 0, 1.3, 2], ['long_table', 8.6, 2.2, -Q, 1.15, 0], ['garden_bench', 10.4, 2.2, -Q, 0.95, 1], ['urn', 10.6, 0, 0, 1.4], ['urn', -10.4, 2, 0, 1.4], ['pillar_broken', -9, 7, 0, 1, 0]],
      laden: [[-10.8, 4.6, Q], [10.8, 6, -Q]], tuch: [[-6, 2.6], [5, 5]],
    }),
    // Bauklötze, ein halber Turm. Jemand staubt ihn ab, aber niemand baut weiter
    K: platz('Linns Spielecke', {
      rand: [SOLID.forest, 3], umriss: [[0, 0, 8, 5.6, 0, 'rund'], [0, -3, 5, 4, 0]], rau: 0.4,
      floor: [[G.moss, 0, 0, 5, 4, 0.6, 0, 'rund'], [G.tile, -4.6, -1, 2.4, 3, 0.2]],
      tall: [['swing', -5.6, -2.6, 0.6, 1.3]],
      set: [['blocks', -5.4, 1.4, 0.6, 0.9, 0], ['blocks', -3.4, 3.4, 1.3, 0.7, 0], ['garden_bench', 6, -2, -0.9, 1, 2], ['flower_bed', 5, 2.6, -1.2, 0.9, 1], ['urn', -6.6, -2, 0, 1.1]],
    }),
    // Von dieser Bank sieht man die Einfahrt. Halvar, Edda und Berta sitzen schon da
    C: platz('Die Bank, auf der alle warten', {
      umriss: [[0, 0, 10.4, 6.6, 0, 'rund'], [-4, -4, 5.6, 4, 0]], rau: 0.6,
      floor: [[G.path, 0, 0, 5.4, 4, 0.4, 0, 'rund'], [G.stone, -5.6, -3.6, 3.4, 2, 0.3, 0, 'rund'], [G.moss, 7, 2, 3, 3, 1, 0, 'rund']],
      tall: [['apple_tree', -7.4, -5.4, 0.4, 1.6, 1]],
      set: [['garden_bench', -5.6, -3.6, 0.35, 1.4, 1], ['flower_bed', -8.4, -1.4, 1, 1, 2], ['flower_bed', -2.6, -5.4, 0.1, 1, 0], ['lantern', 7, -4.4, 0, 1.2, 2], ['urn', 7.8, -1, 0, 1.3], ['garden_bench', 7.4, 3, -1.8, 1.1, 0], ['rune_stone', 5, -5.4, -0.2, 1, 1]],
      tuch: [[-3.2, 4]],
    }),
    X: { name: 'Albrechts Wintergarten', dress: () => undefined },
  },
  legs(c, p) {
    amWeg(c, p, 'S', 'A', 0.5, ['urn', 2.9, 0, 0, 1.4], ['urn', -2.9, 0, 0, 1.4]); amWeg(c, p, 'A', 'B', 0.5, ['flower_bed', 2.9, 0, Q, 1.1, 0], ['flower_bed', -2.9, 0, Q, 1.1, 1]);
    amWeg(c, p, 'C', 'X', 0.4, ['statue', 3.4, 0, -Q, 1.2, 1], ['statue', -3.4, 0, Q, 1.2, 1]);
  },
};
void [arch, matten, zaun];
