/**
 * Freie Expeditionen im Land im Morgen: der Vorrat, aus dem der Startwert die Orte zieht (free_kit). Die meisten stammen aus den Karten der Aufträge, die übrigen gibt es nur hier.
 * Wohin die Wege führen, weiß ein Ort erst auf der fertigen Karte: `frei` (morningland_platz) lässt weg, was auf einem Weg stünde, und baut ihn auf Wunsch spiegelverkehrt.
 */
import type { RoomType } from '../../../../contracts/sim';
import type { Piece as Ort, Pool } from './free_kit';
import { FREE } from './morningland_free';
import { G, SOLID } from './morningland_kit';
import { frei, korn, matten, platz, type Hof, type Piece } from './morningland_platz';
import { MORE_FIGHTS, MORE_KEYS, MORE_SIDES } from './morningland_rooms';
import { STORY } from './morningland_story';
import * as T from './morningland_scenes2';
import type { RoomModule } from './types';

const Q = Math.PI / 2;

/** Orte, die es nur in freien Expeditionen gibt */
const ALONE: Record<string, Hof> = {
  // ------------------------------------------------------------ Kampfräume
  // Die Schaukel bewegt sich noch, wenn der Wind von Osten kommt
  swing: platz('Linns Schaukel', {
    umriss: [[0, 0, 12, 8.4, 0, 'rund'], [0, -5, 8, 4, 0]], floor: [[G.moss, 0, -3, 8, 4, 1.2, 0, 'rund'], [G.dirt, 0, -4.4, 2.6, 1.6, 0.6, 0, 'rund'], [G.path, 0, 1.6, 7, 2, 0.9, 0.1, 'rund']],
    tall: [['swing', 0, -5, 0, 1.7], ['apple_tree', -5.4, -6, 0.4, 1.6, 0], ['apple_tree', 5.4, -6.2, 1.2, 1.6, 1]],
    set: [['garden_bench', 7.4, -2.4, -0.8, 1.1, 0], ['flower_bed', -7, -2.4, 0.5, 1.1, 1], ['blocks', 3, -3.6, 0.4, 0.7, 0], ['flower_bed', -9, 2, 1.3, 1, 2], ['crate', 9, 1.4, 0.3, 1, 1], ['bush', -6, 6]], tuch: [[-4, -1.4], [8, 2.6], [-5, 4], [3, 5.4]],
  }),
  // Hier hat Berta das Rechnen gelernt und Jost das Schwänzen
  school: platz('Schule unter freiem Himmel', {
    umriss: [[0, 0, 12, 8, 0], [0, -4, 9, 5, 0]], rau: 0.6, floor: [[G.dirt, 0, -2, 8, 4.4, 0.8, 0, 'rund'], [G.stone, 0, -6, 6, 1.4, 0.3], [G.moss, 8, 4, 3, 3, 1.2, 0, 'rund']],
    tall: [['chalk_wall', 0, -6.4, 0, 1.5, 0], ['bell_frame', -6.6, -6, 0.3, 0.9, 1020]],
    set: [...([-3, 0, 3] as const).flatMap((r, i): Piece[] => [['garden_bench', r, -3.4, Math.PI, 0.95, i], ['garden_bench', r, -1.6, Math.PI, 0.95, (i + 1) % 3]]), ['lectern', 2.8, -5.6, -0.2, 1.1, 1020], ['book_pile', 5, -5.4, 0.4, 0.9, 1020], ['flower_bed', 9.4, -2, -1.2, 1.1, 0], ['sacks', -9.4, 1.4, 0.4]], tuch: [[-6.4, -1], [6.4, 0.4], [0, 4.6]],
  }),
  // Getanzt wurde bis zum Umfallen. Manche sind liegen geblieben
  feast: platz('Festplatz des Erntefests', {
    umriss: [[0, 0, 12, 9, 0, 'rund'], [0, -5, 9, 4, 0]], floor: [[G.dirt, 0, 0, 8, 5.6, 0.8, 0, 'rund'], [G.wood, 0, 0.4, 4, 3, 0.1, 0, 'rund'], [G.moss, -8, 4, 3, 3, 1.2, 0, 'rund']],
    tall: [['bunting', -4.4, -6, 0.1, 1.2, 0], ['bunting', 4.4, -6, -0.1, 1.2, 0], ['haystack', 0, -6.8, 0.2, 1.4, 1]],
    set: [['long_table', -4.6, -4.6, 0.1, 1.15, 0], ['feast', 4.6, -4.6, -0.1, 1.2, 0], ['haystack', -8.4, -2.4, 0.3, 0.8, 1], ['haystack', 8.6, -2.2, 0.8, 0.8, 1], ['barrel', 7.6, -4, 0, 1.1, 0], ['cask', -10, 1.6, Q, 1, 0], ['lantern', 9.6, 2, 0, 1.2, 2]], tuch: [[-6, 1.4], [6.4, 1.4], [0, 5.8]],
  }),
  // Karhaz wollte Musik zum Frühstück. Die Stühle stehen noch im Halbkreis
  music: platz('Musikplatz im Park', {
    rand: [SOLID.forest, 3], umriss: [[0, 0, 12, 8.6, 0, 'rund'], [0, -3, 8, 6, 0]], rau: 0.4, floor: [[G.grass, 0, 0, 14, 11, 0.4], [G.tile, 0, -4, 5, 3, 0.1, 0, 'rund'], [G.path, 0, 2, 8, 2.2, 0.6, 0, 'rund']],
    tall: [...([[-4.4, -4], [-2.8, -6.2], [0, -7], [2.8, -6.2], [4.4, -4]] as const).map(([r, f], i): Piece => ['pillar', r, f, 0, 1.05, i % 3])],
    set: [['lectern', 0, -4.6, 0, 1.2, 1020], ['garden_bench', -3.4, -0.8, 2.7, 1.1, 0], ['garden_bench', 3.4, -0.8, -2.7, 1.1, 1], ['flower_bed', -7.4, -4, 0.7, 1.1, 0], ['flower_bed', 7.4, -4, -0.7, 1.1, 1], ['urn', -8.8, 1, 0, 1.4], ['urn', 8.8, 1, 0, 1.4]], tuch: [[-6.4, -1.4], [6.4, -1.4], [-5, 4.6], [5, 4.6]],
  }),
  // Die Enten sind fort. Das Boot sucht sie jeden Tag
  pond: platz('Ententeich im Park', {
    umriss: [[0, 0, 12.4, 8.4, 0, 'rund'], [0, 4, 9, 5, 0, 'rund']], riss: [[SOLID.water, 0, 3.6, 7, 3, 0.35, 0, 'rund']], floor: [[G.moss, 0, -3, 9, 4, 1.2, 0, 'rund'], [G.path, 0, -1.6, 10, 1.5, 0.6], [G.wood, -3, 0.6, 1.4, 1.8, 0]],
    tall: [['statue', 0, -6, 0, 1.6, 1], ['tree_twisted', -8, -5.4, 0.3, 1.1, 0]],
    set: [['boat', 2.6, 3.8, 1, 1.2, 0], ['garden_bench', 3.6, -5, -0.1, 1.1, 0], ['garden_bench', -3.6, -5, 0.1, 1.1, 2], ['reeds', -6.4, 3], ['reeds', 6.2, 4.6], ['reeds', 7.4, 2.6], ['flower_bed', 7.4, -4.4, -0.4, 1.1, 1], ['lantern', 9.4, -1, 0, 1.2, 0]], tuch: [[-6, -2], [6.4, -2.4], [-9, 2]],
  }),
  // Zitronen im Winter, das war Linns Idee
  glass: platz('Hof der Gewächshäuser', {
    rand: [SOLID.wall, 2.6], umriss: [[0, 0, 12, 8, 0]], rau: 0.1, floor: [[G.tile, 0, 0, 14, 10, 0], [G.field, -7, 3.6, 3, 2, 0.1], [G.field, 7, 3.6, 3, 2, 0.1], [G.stone, 0, 0, 3, 9, 0.1]],
    tall: [...([-7.4, -3.7, 3.7, 7.4] as const).map((r, i): Piece => ['greenhouse_wall', r, -6, 0, 1.2, i % 3]), ['apple_tree', 0, -7, 0, 1, 2]],
    set: [['flower_bed', -8, 3, 0, 1, 0], ['flower_bed', -5.6, 3, 0, 1, 1], ['flower_bed', -8, 5, 0, 1, 2], ['flower_bed', 5.6, 3, 0, 1, 1], ['flower_bed', 8, 3, 0, 1, 2], ['flower_bed', 8, 5, 0, 1, 0], ['urn', -5.4, -4, 0, 1.2], ['urn', 5.4, -4, 0, 1.2], ['table', 9.8, -2.6, -Q, 1, 2], ['barrel', -10, -2.4, 0, 1.1, 1]], laden: [[-11.4, 0.4, Q], [11.4, 0.4, -Q]], tuch: [[-3.4, 0], [3.6, 5.6]],
  }),
  // Er zählt sie jeden Abend. Es fehlt immer eins
  sheep: platz('Wendels Schafweide', {
    umriss: [[0, 0, 12, 8.4, 0, 'rund'], [4, -3, 8, 5, 0]], floor: [[G.moss, 0, 0, 10, 6, 1.4, 0, 'rund'], [G.dirt, 6, -3.6, 4, 2.6, 1, 0, 'rund'], [G.path, -3, 2, 6, 2, 1, 0.2, 'rund']],
    tall: [['tent', -5.4, -6, 0.3, 1.2, 1], ['apple_tree', 10, -6, 0.4, 1.4, 0]],
    set: [['fence', 3.6, -6, 0, 1, 0], ['fence', 7, -6, 0, 1, 0], ['fence', 2, -4.2, Q, 1, 0], ['fence', 9, -4, Q, 1, 0], ['fence', 7.2, -1.8, 0, 1, 2], ['haystack', 5.4, -4, 0.3, 0.9, 1], ['bath_tub', 3.6, -2.6, 0.2, 0.9, 1021], ['campfire', -7, -2.6, 0, 0.9, 1], ['log', -9.2, -2, 1.2, 0.7, 0], ['rock_large', -9, 3.6, 0.5, 0.8, 2]], tuch: [[-2.4, -2.4], [-5, 3.6], [6, 3]],
  }),
  // Das Rad dreht sich nur noch, wenn niemand hinsieht
  mill: platz('Mühle am Bach', {
    umriss: [[0, 0, 12, 8, 0], [-3, -4, 9, 5, 0]], rau: 0.7, riss: [[SOLID.water, 8.4, -1, 3, 5, 0.35, 0.2, 'rund']], floor: [[G.dirt, -3, -1, 7, 5, 1, 0, 'rund'], [G.stone, -3, -4.4, 6, 1.4, 0.3], [G.wood, 5, -5, 2.4, 1.6, 0.1]],
    haus: [[-3.6, -7, 0, 1, 1]], tall: [['gearwork', 5.4, -6, 0, 1.3, 1020]],
    set: [['millstone', -9.4, -3, 0.5, 1, 1021], ['flour_sacks', 0.6, -4.2, 0.2, 1.1, 0], ['flour_sacks', -8.6, 0.4, 0.8, 1, 1], ['cart', -8.6, 3.6, 0.7, 1.2, 0], ['reeds', 6, 2.6], ['reeds', 7.6, 4], ['barrel', 2.6, -5, 0, 1.1, 1], ['crate', 3, 5.6, 0.3, 1, 2]], tuch: [[2, -0.6], [-4.6, 3]],
  }),
  // Von hier sieht man das ganze Tal, und wer kommt
  hill: platz('Reesas Hügel', {
    umriss: [[0, 0, 12.4, 8.4, 0, 'rund'], [0, -4, 8, 5, 0, 'rund']], rau: 1, riss: [[SOLID.cliff, -9.4, 5, 3.4, 2.4, 0.4, 0, 'rund'], [SOLID.cliff, 9.8, 5, 3.4, 2.4, 0.4, 0, 'rund']], floor: [[G.moss, 0, 0, 10, 6.4, 1.2, 0, 'rund'], [G.stone, 0, -4.4, 4, 2.4, 0.5, 0, 'rund']],
    tall: [['monolith', -3.4, -6.4, 0.2, 1.2, 0], ['apple_tree', 6.4, -6, 0.3, 1.7, 1]],
    set: [['garden_bench', 0.4, -4.8, 0, 1.4, 0], ['rune_stone', -6.4, -4, 0.6, 1.2, 1], ['lantern', 2.8, -5, 0, 1.2, 0], ['flower_bed', -8.4, -1, 1.1, 1, 0], ['flower_bed', 8.8, -1.4, -1.1, 1, 2], ['rock', -4, 5.8, 0, 1.2, 1]], tuch: [[-5, 0], [5.4, -0.4], [0, 5]],
  }),
  green: platz('Dorfanger am Brunnen', {
    umriss: [[0, 0, 12, 8, 0], [0, -4, 10, 5, 0]], rau: 0.5, floor: [[G.stone, 0, -1, 9, 5, 0.6, 0, 'rund'], [G.path, 0, 1.6, 11, 1.7, 0.6], [G.moss, -8, 4, 3, 2.4, 1, 0, 'rund']],
    haus: [[-6, -7, 0.15, 1, 1], [6, -7, -0.15, 1, 1]], tall: [['well', 0, -4.6, 0, 1.5, 0]],
    set: [['garden_bench', -9.6, -1.6, Q, 1, 0], ['lantern', 2.6, -5.6, 0, 1.2, 2], ['table', 9.4, -1, -1.2, 1, 1], ['crate', 9.4, 1.6, 0.3, 1, 1], ['hen', -2.6, -2.4, 0.4], ['hen', 3, -2.6, 2], ['cart', 8.2, 4.6, -0.7, 1.1, 0], ['flower_bed', -6.6, 5, 0.4, 1, 2]], tuch: [[-3.6, 3.6], [4, 4]],
  }),
  // ------------------------------------------------------------ Siegelräume
  // Vier Kerzen brennen. Die fünfte hat er ausgeblasen
  chapel: platz('Kapelle der letzten Nacht', {
    rand: [SOLID.wall, 3], umriss: [[0, 0, 13, 8.8, 0], [0, -4, 6, 7, 0]], rau: 0, floor: [[G.tile, 0, 0, 15, 12, 0], [G.path, 0, 0, 1.6, 10, 0.1], [G.stone, 0, -6, 5, 3, 0]],
    tall: [['statue', 0, -8, 0, 1.8, 1], ['pillar', -4.6, -6.6, 0, 1.2, 0], ['pillar', 4.6, -6.6, 0, 1.2, 1], ['candle_wall', -8.4, -7, 0.1, 1.3, 0], ['candle_wall', 8.4, -7, -0.1, 1.3, 1]],
    set: [['altar', 0, -5.6, 0, 1.2, 0], ...([-7.4, 7.4] as const).flatMap((r, k): Piece[] => [-2.6, 0, 2.6].map((f, i): Piece => ['garden_bench', r, f, Math.PI, 1.15, (i + k) % 3])), ['candles', -2.4, -5.4, 0, 1.3, 2], ['candles', 2.4, -5.4, 0, 1.3, 2], ['urn', -11.4, -4, 0, 1.4], ['urn', 11.4, -4, 0, 1.4]], laden: [[-12.2, 2, Q], [12.2, 2, -Q]], tuch: [[-4, 4.6], [4, 4.6]],
  }),
  // Sie zeigt immer dieselbe Stunde: kurz vor der Abfahrt
  dial: platz('Garten der großen Sonnenuhr', {
    rand: [SOLID.forest, 3.4], umriss: [[0, 0, 13, 9, 0, 'rund'], [0, 0, 8, 10, 0, 'rund']], rau: 0.3, floor: [[G.grass, 0, 0, 15, 12, 0.4], [G.stone, 0, -4.4, 5.4, 3.4, 0.1, 0, 'rund'], [G.tile, 0, -4.4, 3.4, 2, 0, 0, 'rund'], [G.path, 0, 1.6, 10, 2, 0.4, 0, 'rund']],
    tall: [['sundial', 0, -5, 0, 2.8, 1], ['apple_tree', -9.4, -5.4, 0.4, 1.6, 0], ['apple_tree', 9.4, -5.4, 1.4, 1.6, 1]],
    set: [['flower_bed', -4.6, -6.4, 0.4, 1.1, 0], ['flower_bed', 4.6, -6.4, -0.4, 1.1, 1], ['flower_bed', -5.6, -3, 1, 1.1, 2], ['flower_bed', 5.6, -3, -1, 1.1, 0], ['urn', -10.6, 0, 0, 1.4], ['urn', 10.6, 0, 0, 1.4], ['garden_bench', -8.6, 5.4, 2.4, 1.1, 1], ['garden_bench', 8.6, 5.4, -2.4, 1.1, 0]], tuch: [[-7, -1], [7, -1], [-4.4, 5.6], [4.4, 5.6]],
  }),
  // Jeden Abend schließt er ab, jeden Morgen zählt er die Schlüssel
  square: platz('Dorfplatz vor dem Gartentor', {
    umriss: [[0, 0, 13, 8.6, 0], [0, -5, 11, 5, 0]], rau: 0.4, floor: [[G.stone, 0, 0, 14, 9, 0.4], [G.tile, 0, -1, 6, 4, 0.1, 0, 'rund'], [G.moss, -11, 5, 3, 3, 1, 0, 'rund']],
    haus: [[-7.4, -7.4, 0.1, 1, 1], [7.4, -7.4, -0.1, 1, 1]], tall: [['sun_gate', 0, -7.6, 0, 1.6, 1]],
    set: [['flower_bed', -3.6, -7, 0, 1, 0], ['flower_bed', 3.6, -7, 0, 1, 1], ['well', 10.8, -1, -0.5, 1.3, 0], ['table', -10.6, 0, Q, 1.1, 1], ['crate', -10.8, 2.4, 0.3, 1, 1], ['lantern', -2.8, -5, 0, 1.2, 0], ['lantern', 2.8, -5, 0, 1.2, 0], ['cart', 10, 4.4, -0.8, 1.2, 0]], tuch: [[-6, 4], [5.4, 4.4]],
  }),
  // Jeden Tag ein neues Tuch, damit keiner von ihnen im Licht verschwindet. So hat Albrecht es ihr erklärt
  den: platz('Mechthilds Webhaus', {
    rand: [SOLID.wall, 3], umriss: [[0, 0, 14, 11, 0]], rau: 0, floor: [[G.tile, 0, 0, 16, 13, 0], [G.wood, 0, 0, 12.4, 9.4, 0]],
    tall: [['loom', -4.4, -9, 0.1, 2, 1], ['loom', 4.4, -9, -0.1, 2, 0], ['bookshelf', -12.4, -4, Q, 1.2, 2], ['bookshelf', 12.4, -4, -Q, 1.2, 0], ['loom', -11, -8.4, 0.6, 1.4, 0], ['loom', 11, -8.4, -0.6, 1.4, 1]],
    set: [['candles', 0, -9.6, 0, 1.4, 2], ['sacks', -12.4, 0, 0.4, 1.1], ['sacks', 12.4, 0, 0.8, 1.1], ['crate', -12.4, 3, 0.2, 1, 2], ['crate', 12.4, 3, 0.5, 1, 2], ['urn', -7.6, -10, 0, 1.2], ['urn', 7.6, -10, 0, 1.2]], tuch: [[-8.4, -4.4], [8.4, -4.4], [-8, 5], [8, 5]],
  }),
  // ------------------------------------------------------------ Rast: Das Feuer brennt in der Mitte
  campTree: platz('Lagerplatz unter dem Apfelbaum', { umriss: [[0, 0, 10, 6.8, 0, 'rund'], [0, -4, 6, 4, 0]], floor: [[G.moss, 0, -4, 7, 3, 1.2, 0, 'rund'], [G.dirt, 0, 0, 4.4, 3.2, 1, 0, 'rund']], tall: [['apple_tree', -0.6, -6.4, 0.3, 1.8, 2]], set: [['crate', 4, -5.4, 0.3, 1, 1], ['fur_rug', -5.4, -3, 0.4, 0.8, 1020], ['garden_bench', 6.6, -2.6, -0.9, 1, 0], ['barrel', -7.4, 0.4, 0, 1, 0]], tuch: [[6.6, 2]] }),
  campHay: platz('Rast am Heuwagen', { umriss: [[0, 0, 10, 6.8, 0], [0, -4, 7, 3.4, 0]], rau: 0.8, floor: [[G.field, 0, -1, 11, 7, 0.6, 0, 'rund'], [G.dirt, 0, 0, 4.4, 3.2, 1, 0, 'rund']], tall: [['cart', -4, -5.4, 1.2, 1.5, 1], ['haystack', 2.4, -6.2, 0.3, 1.6, 0]], set: [...matten(2, 5.6, -4.4, 7.6, -3), ['sacks', -7.4, -3.6, 0.4], ['lantern', 7.6, 0, 0, 1.1, 0], ...korn(-10, 3.4, -6.4, 6)], tuch: [[-6.4, 1.2]] }),
  campWell: platz('Rast am Dorfbrunnen', { umriss: [[0, 0, 10, 6.6, 0], [0, -4, 7, 3.6, 0]], rau: 0.4, floor: [[G.stone, 0, -1, 9, 6, 0.6, 0, 'rund'], [G.dirt, 0, 0.4, 4, 3, 0.8, 0, 'rund']], tall: [['well', -4.6, -5, 0.2, 1.4, 0], ['apple_tree', 5.4, -6, 0.5, 1.4, 1]], set: [['garden_bench', 1, -6, 0, 1.1, 2], ['barrel', -7.4, -3, 0, 1.1, 1], ['flower_bed', 7.4, -3, -0.6, 1, 0], ['urn', -8, 0.6, 0, 1.2]], tuch: [[6.6, 1.4]] }),
  // ------------------------------------------------------------ Schätze
  cellar: platz('Apfelkeller', { rand: [SOLID.wall, 2.4], umriss: [[0, 0, 8.6, 6.4, 0]], rau: 0, floor: [[G.stone, 0, 0, 10, 8, 0], [G.dirt, 0, 0, 4, 3, 0.8, 0, 'rund']], tall: [['cask', -5, -5, 0.2, 1, 0], ['cask', 5, -5, -0.2, 1, 0]], set: [['crate', -7.4, -1.4, 0.2, 1, 1], ['crate', -7.2, 0.4, 0.5, 1, 1], ['crate', 7.4, -1, 0.3, 1, 1], ['barrel', 7.2, 1.4, 0, 1, 0], ['candles', 0, -5.6, 0, 1.1, 2]] }),
  flour: platz('Mehlkammer der Müllerin', { rand: [SOLID.wall, 2.4], umriss: [[0, 0, 8.4, 6.2, 0]], rau: 0, floor: [[G.wood, 0, 0, 10, 8, 0]], tall: [['millstone', 3.6, -4.8, -0.2, 1, 1020], ['bookshelf', -4.8, -5.2, 0, 1, 2]], set: [['flour_sacks', -2, -4.6, 0.3, 1.1, 0], ['flour_sacks', -6.6, -2, 0.9, 1, 1], ['flour_sacks', 6.8, -1.4, 0.4, 1, 0], ['barrel', 7, 1.6, 0, 1, 0]] }),
  linen: platz('Leinenkammer', { rand: [SOLID.wall, 2.4], umriss: [[0, 0, 8.4, 6.2, 0]], rau: 0, floor: [[G.wood, 0, 0, 10, 8, 0]], tall: [['archive_shelf', -4.6, -5.2, 0, 0.95, 1020], ['archive_shelf', -1.6, -5.2, 0, 0.95, 1021], ['loom', 4.4, -4.6, -0.2, 1.3, 1]], set: [['cloth_line', -6, 1.6, 0.9, 0.9, 0], ['crate', 7, -0.6, 0.3, 1, 2], ['urn', 6.8, 1.6, 0, 1.1]] }),
  shed: platz('Schuppen des Gärtners', { rand: [SOLID.forest, 2.6], umriss: [[0, 0, 8.4, 6.2, 0]], rau: 0.4, floor: [[G.tile, 0, -2, 9, 4, 0.1], [G.field, 0, 4, 7, 1.8, 0.3]], tall: [['greenhouse_wall', -4.4, -5.2, 0, 1.1, 0], ['prop_beam', 4, -5, 0, 1.2, 0]], set: [['urn', -2, -4.4, 0, 1.2], ['weapon_rack', 4, -3.6, 0, 0.9, 2], ['flower_bed', -5, 3.6, 0, 1, 1], ['flower_bed', 5, 3.6, 0, 1, 2], ['barrel', 7, -1.6, 0, 1, 1]] }),
  // ------------------------------------------------------------ Schreine
  stock: platz('Bildstock am Feldrain', { umriss: [[0, 0, 9, 6.4, 0, 'rund'], [0, -3.4, 5, 3.6, 0]], floor: [[G.moss, 0, -3, 5, 3, 1.2, 0, 'rund'], [G.stone, 0, -4.4, 2.4, 1.6, 0.4, 0, 'rund']], tall: [['statue', -4, -4.8, 0.3, 1.5, 0]], set: [['flower_bed', -6.4, -2.4, 0.8, 1, 1], ['flower_bed', 5, -4, -0.5, 1, 2], ...korn(-8.4, 2.4, -5.4, 5), ...korn(5.6, 2.4, 8.4, 5), ['gravestone', 6.8, -1, -0.8, 1.1, 2]] }),
  spring: platz('Quelle im Apfelgarten', { umriss: [[0, 0, 9, 6.4, 0, 'rund'], [0, -3, 6, 4, 0]], riss: [[SOLID.water, 4.4, 2.6, 3, 2, 0.35, 0, 'rund']], floor: [[G.moss, 0, -2, 7, 4, 1.2, 0, 'rund']], tall: [['apple_tree', -5.4, -5, 0.4, 1.5, 0], ['apple_tree', 5.4, -5, 1.4, 1.5, 2]], set: [['reeds', 7, 1.2], ['reeds', 2, 4.4], ['rock', 6.4, 4.6, 0, 1.1, 1], ['crate', -7, 0.6, 0.3, 1, 1]] }),
  prayer: platz('Andacht der Schnitter', { umriss: [[0, 0, 8.6, 6.4, 0]], rau: 0.6, floor: [[G.stone, 0, -2, 7, 3.6, 0.4], [G.field, 0, 4.6, 8, 2, 0.4]], tall: [['sun_gate', -3.6, -5, 0.2, 1.2, 1]], set: [['garden_bench', -4.6, -1.4, Math.PI, 1, 0], ['garden_bench', 4.6, -1.4, Math.PI, 1, 1], ['haystack', 6.4, -4.6, 0.3, 1.1, 1], ['candles', -1.4, -4.6, 0, 1.1, 0], ...korn(-7.6, 4, -4.4, 5.6)] }),
  // ------------------------------------------------------------ Ereignisse: Die Mitte gehört dem Ereignis
  yard: platz('Garten hinter dem Haus', { umriss: [[0, 0, 9.4, 6.6, 0], [0, -4, 7, 3.4, 0]], rau: 0.6, floor: [[G.grass, 0, 0, 10, 8, 0.4], [G.field, -5.6, 3.4, 3, 2, 0.2], [G.path, 0, -1, 3, 5, 0.6]], tall: [['farmhouse', 4.4, -7.4, -0.1, 0.9, 1]], set: [['flower_bed', -7, 2.8, 0, 1, 0], ['flower_bed', -4.6, 2.8, 0, 1, 1], ['flower_bed', -6, 4.8, 0, 1, 2], ['laundry', -5.4, -4.6, 0.1, 1], ['barrel', 8, -3, 0, 1.1, 1]] }),
  brook: platz('Wiese am Bach', { umriss: [[0, 0, 9.6, 6.4, 0, 'rund'], [2, -2, 7, 4.4, 0]], riss: [[SOLID.water, -6.4, 1.4, 2.4, 4, 0.35, 0.2, 'rund']], floor: [[G.moss, 2, -2, 6, 4, 1.2, 0, 'rund']], tall: [['tree_twisted', 5.6, -5.4, 0.4, 1.1, 2]], set: [['beehive', 8, -2, -0.6, 1.2, 0], ['beehive', 8.4, 0, -1, 1.2, 1], ['reeds', -4, 4], ['reeds', -4.2, -2.4], ['garden_bench', -1.6, -5.4, 0.1, 1, 0]] }),
  court: platz('Alter Hof', { umriss: [[0, 0, 9, 6.6, 0]], rau: 0.4, floor: [[G.stone, 0, 0, 10, 7, 0.5, 0, 'rund'], [G.dirt, -6, 4, 3, 2, 1, 0, 'rund']], tall: [['house_ruin', -4, -6.6, 0.1, 0.8, 0]], set: [['cart', 6.8, -3.6, -0.5, 1.2, 0], ['barrel', 7.8, 0, 0, 1, 2], ['haystack', -7.4, 1, 0.3, 0.9, 1], ['fence', 6.4, 4.8, -0.6, 1, 2]] }),
  porch: platz('Platz vor der Kapelle', { umriss: [[0, 0, 9, 6.6, 0], [0, -4, 6, 3.6, 0]], rau: 0.2, floor: [[G.stone, 0, 0, 10, 8, 0.2], [G.tile, 0, -1, 4, 3, 0, 0, 'rund']], tall: [['pillar', -5.6, -4.8, 0, 1.2, 1], ['pillar', 5.6, -4.8, 0, 1.2, 0], ['statue', -7.4, -2.4, 0.7, 1.4, 1]], set: [['candles', -4, -4.4, 0, 1.2, 0], ['candles', 4, -4.4, 0, 1.2, 1], ['flower_bed', 7.4, -1, Q, 1, 2], ['garden_bench', 6.6, 3.4, -2, 1, 1]] }),
  arbour: platz('Laube im Park', { rand: [SOLID.forest, 2.8], umriss: [[0, 0, 8.6, 6.2, 0, 'rund'], [0, -3, 5, 4, 0]], rau: 0.4, floor: [[G.grass, 0, 0, 10, 8, 0.4], [G.path, 0, 0, 4, 3, 0.4, 0, 'rund']], tall: [['sun_gate', -4.4, -4.6, 0.3, 1.2, 1], ['sun_gate', 4.4, -4.6, -0.3, 1.2, 0]], set: [['flower_bed', -7, -1, 1.2, 1, 0], ['flower_bed', 7, -1, -1.2, 1, 1], ['urn', -6, 3, 0, 1.3], ['urn', 6, 3, 0, 1.3]] }),
  // ------------------------------------------------------------ Händler
  market: platz('Marktplatz', { umriss: [[0, 0, 9.4, 6.6, 0], [0, -4, 7, 3.4, 0]], rau: 0.3, floor: [[G.stone, 0, 0, 10, 8, 0.4], [G.tile, 0, 0.4, 4, 3, 0.1, 0, 'rund']], tall: [['dune_tent', -5, -5.2, 0.2, 1, 2], ['bunting', 3, -5.6, -0.05, 1, 0]], set: [['table', 4.6, -4.4, -0.1, 1.1, 1], ['crate', 7, -4, 0.3, 1, 1], ['crate', -7.8, -1.6, 0.4, 1, 2], ['barrel', 8, -1, 0, 1, 2], ['sacks', -7.6, 1.4, 0.4]] }),
  halt: platz('Rastplatz am Fuhrweg', { umriss: [[0, 0, 9.6, 6.4, 0, 'rund'], [0, -3, 7, 4, 0]], floor: [[G.dirt, 0, 0, 7, 4.4, 1, 0, 'rund'], [G.path, 0, 1.6, 9, 1.6, 0.7]], tall: [['cart', -5.4, -4.6, 0.9, 1.5, 1], ['prop_beam', 4.6, -5.2, 0, 1.3, 1]], set: [['haystack', 7.6, -3.4, 0.4, 0.9, 1], ['garden_bench', 4.6, -3.6, 0, 1, 0], ['lantern', 1.6, -5.6, 0, 1.2, 2], ['barrel', -8, -1, 0, 1.1, 1]] }),
  bakery: platz('Backhaus', { rand: [SOLID.wall, 2.4], umriss: [[0, 0, 8.8, 6.4, 0]], rau: 0, floor: [[G.tile, 0, 0, 10, 8, 0], [G.wood, 5.4, 1.4, 2.6, 3, 0]], tall: [['hearth', -4.4, -4.8, 0.1, 1.4, 1020]], set: [['flour_sacks', -7, -1.4, 0.6, 1.1, 0], ['table', 5.4, -4.4, -0.1, 1.1, 1], ['long_table', 6.8, 1.4, -Q, 1, 0], ['flour_sacks', 3, -5, 0.3, 0.9, 1], ['candles', 7.4, -4.6, 0, 1.1, 2]] }),
  // ------------------------------------------------------------ Rätsel: Die Platten brauchen Platz, alles steht am Rand
  clock: platz('Hof der Turmuhr', { umriss: [[0, 0, 9.4, 7.4, 0], [0, -4, 5, 5, 0]], rau: 0.2, floor: [[G.stone, 0, 0, 11, 9, 0.2], [G.tile, 0, 0, 6, 4.6, 0, 0, 'rund']], tall: [['tower_ruin', 0, -9, 0, 0.8, 1], ['gearwork', -6, -6.6, 0.3, 1, 1020]], set: [['bell_frame', 7.4, -6, -0.5, 0.8, 1021], ['urn', -8.4, -3, 0, 1.3], ['urn', 8.4, -3, 0, 1.3]] }),
  dance: platz('Tanzplatz der Dorfkinder', { umriss: [[0, 0, 9.6, 7.4, 0, 'rund'], [0, -4, 6, 4.4, 0]], floor: [[G.dirt, 0, 0, 7, 5.4, 0.8, 0, 'rund'], [G.wood, 0, 0, 3.6, 2.8, 0, 0, 'rund']], tall: [['bunting', -3.6, -7, 0.1, 1, 0], ['bunting', 3.6, -7, -0.1, 1, 0], ['swing', 0, -7.4, 0, 1.2]], set: [['haystack', -8.2, -3.4, 0.3, 0.9, 1], ['haystack', 8.2, -3.4, 0.8, 0.9, 1], ['blocks', -8, 3.4, 0.6, 0.8, 0]] }),
  hedges: platz('Heckengarten', { rand: [SOLID.forest, 3], umriss: [[0, 0, 9, 7.4, 0]], rau: 0.2, floor: [[G.grass, 0, 0, 11, 9, 0.3], [G.path, 0, 0, 7, 5.4, 0.1, 0, 'rund'], [G.moss, 0, 0, 4.6, 3.4, 0.2, 0, 'rund']], tall: [['statue', 0, -6.6, 0, 1.7, 1]], set: [['flower_bed', -3.4, -6.4, 0.2, 1.1, 0], ['flower_bed', 3.4, -6.4, -0.2, 1.1, 1], ['urn', -8, -5, 0, 1.3], ['urn', 8, -5, 0, 1.3], ['flower_bed', -8, 3, Q, 1.1, 2], ['flower_bed', 8, 3, Q, 1.1, 0]] }),
  // ------------------------------------------------------------ Verstecke
  loft: platz('Der Boden über dem Stall', { rand: [SOLID.wall, 2.4], umriss: [[0, 0, 6.6, 5.2, 0]], rau: 0, floor: [[G.wood, 0, 0, 8, 7, 0], [G.field, -3, -3, 3, 1.6, 0.4, 0, 'rund']], tall: [['haystack', -4.2, -3.4, 0.3, 1.2, 0]], set: [['blocks', 4.8, 0.4, -0.8, 0.8, 0], ['crate', 4.6, -3.6, 0.3, 1, 2], ['lantern', -5.4, 0.6, 0, 1, 1], ['straw_mat', -1, 2.6, 0.4, 0.6, 1]] }),
};

const ALL = { ...STORY, ...FREE };
/** Zieht den Ort `Auftrag.Zeichen` aus den Karten der Aufträge, sonst einen eigenen; Bauart ist die Karte */
const p = (list: string, gate = false): Ort[] => list.split(' ').map((s) => {
  const [id, k] = s.split('.') as [string, string?], look = k ? ALL[`morning_${id}`] : undefined, m = k ? (look?.rooms[k] as Hof | undefined) : ALONE[id]; if (!m) throw new Error(`Ort fehlt: ${s}`);
  return { ...frei(m, look?.floor ?? G.grass, gate ? T.gardenGate : undefined), kin: id };
});
const own = (l: readonly RoomModule[]): Ort[] => l.map((m) => ({ m, kin: m.name, hero: /* richtet sich selbst nach den Ausgängen */ [[40, 40]] }));
const sides: Partial<Record<RoomType, Ort[]>> = {
  treasure: [...p('cellar flour linen shed apples.K dark.K albrecht.K'), ...own(MORE_SIDES.treasure)], shrine: [...p('stock spring prayer'), ...own(MORE_SIDES.shrine)],
  event: p('yard brook court porch arbour bells.S albrecht.S'), merchant: p('market halt bakery witness.S'), puzzle: [...p('clock dance hedges'), ...own(MORE_SIDES.puzzle)],
};
export const MORNING_POOL: Pool = {
  start: p('trail.S looms.S bell.S lantern.S scarecrow.S apples.S sleepless.S beacon.S names.S nap.S'),
  fight: [
    ...p('swing school feast music pond glass sheep mill hill green'),
    ...p('trail.B trail.C trail.D looms.B looms.C looms.D looms.X witness.B witness.C witness.D bell.A bell.B bell.C bell.D lantern.A lantern.B lantern.C lantern.D albrecht.A albrecht.B scarecrow.A scarecrow.B scarecrow.C scarecrow.D apples.A apples.B apples.C dark.A dark.B sleepless.A sleepless.B sleepless.C beacon.B beacon.C beacon.D bells.A bells.B names.A names.B names.C names.D nap.A nap.B nap.E'), ...own(MORE_FIGHTS),
  ],
  key: [...p('chapel dial square witness.A witness.X lantern.E dark.C bells.C bells.E nap.C nap.X sleepless.E', true), ...own(MORE_KEYS)],
  camp: p('campTree campHay campWell albrecht.C'), secret: [...p('loft'), { m: { name: 'Linns Versteck im Heu', dress: T.hayloft }, kin: 'hayloft' }], sides,
};
/** Webhaus des Zwischenbosses */ export const DEN = frei(ALONE.den!, G.grass, T.gardenGate).m;
