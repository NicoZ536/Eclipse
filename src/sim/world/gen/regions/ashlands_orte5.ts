/** Handgesetzte Orte der Aschelande, fünfter Teil: Gasse der Meister, Lazarett, Felsentheater, Weinkeller. Aufbau: orte_kit.ts. */
import { G, SOLID, arch, band, blob, bowl, court, lake, square, thaw, type Look } from './ashlands_kit';
import { amWeg, bogen, ort, reihe, type Piece } from './orte_kit';

const Q = Math.PI / 2;

/** In der Gasse der Meister. Jeder Werkhof gehört einem anderen Handwerk, am Ende steht die Werkstatt, in der die Sonnenkette begann. Licht: Schmiedefeuer in den Höfen, Laternen in der Gasse. */
export const HAMMER: Look = {
  base: SOLID.ruin, floor: G.stone, swept: true, route: 'ortho', way: { half: 2.8, ground: G.stone, rough: 0, trail: G.tile, track: 1.3 },
  land(c, p, at) { band(c, p, SOLID.wall, 4, 0); lake(c, at(20, 90), 14, SOLID.cliff, 3); lake(c, at(106, 20), 18, SOLID.lava, 2); lake(c, at(128, 100), 14, SOLID.cliff, 2); },
  shape: { _: square(0.95, 0.95), S: square(1, 1, 0.3), B: square(0.95, 0.95, 0.3) },
  rooms: {
    // Hier warteten die Fuhrleute, bis ihre Hufeisen fertig waren
    S: ort('Der Gassenanfang', {
      floor: [[G.dirt, -3, 3, 6, 4, 1, 0, 'rund'], [G.tile, 1, -3.4, 7, 1.5, 0.2]],
      tall: [['house_ruin', -8.6, -4.6, 0.7, 0.8, 1], ['house_ruin', 2, -9, 0, 0.8, 0]],
      set: [['cart', 8.2, -1.4, -0.9, 1, 0], ['well', -7.8, 3.6, 0.7, 0.9], ['lantern', 5, -4.8, 0, 1.2, 0], ['barrel', 7.2, -4, 0, 1, 0], ['haystack', -5, 6.6, 0.3, 0.7], ['stump', -1.4, 7]],
      more(_s, x) { arch(x, 8.4, 1.4); },
    }),
    // Tausend Nägel am Tag: ein Feuer, vier Ambosse im Kreis, und jeder hatte seinen Eimer
    A: ort('Werkhof der Nagelschmiede', {
      core: 3,
      mark: [-5, 4.6],
      floor: [[G.tile, 0, 0, 9, 7, 0.4, 0, 'rund'], [G.ember, 0, 0, 3.6, 3, 0.8, 0, 'rund'], [G.dirt, -6, 5, 4, 3, 0.8, 0, 'rund']],
      riss: [[SOLID.water, 8.4, 5, 2.2, 1.2, 0.35, 0, 'rund']],
      tall: [['forge_ruin', 0, 0, 0, 0.85, 0], ['chimney', 7.4, -6.4, -0.4, 0.8, 1]],
      set: [['anvil', 3.4, -4.6, -0.5, 1.4], ['anvil', -0.6, -5.6, 0.1, 1.4], ['anvil', 4, 6.4, -2.4, 1.4], ['anvil', 0, 5.8, 3, 1.4], ['barrel', 2, -6, 0, 1, 0], ['barrel', 5.6, -4, 0, 1, 0], ['bellows', -4.2, 0.6, 1.3, 1, 1020], ['crate', 9.6, 2.6, 0.2, 1, 3], ['crate', 9.8, -2.8, 0.1, 1, 2], ['weapon_rack', 3.4, -9, 0, 1.1, 1], ['barrel', -8.6, 0.6, 0, 1, 3]],
    }),
    // Hier schworen die Lehrlinge. Die Tafeln der sechs Zünfte stehen noch im Kreis um den Gründer
    B: ort('Das Zunftzeichen', {
      floor: [[G.tile, 0, 0, 7.4, 6.6, 0.1, 0, 'rund'], [G.stone, 0, 0, 5.2, 4.6, 0.1, 0, 'rund'], [G.tile, -0.8, -5, 2.4, 2.4, 0.1]],
      riss: [[SOLID.ruin, 2.4, 6.4, 3.4, 1.1, 0.35, 0.2]],
      tall: [['statue', -0.8, -5.4, 0.05, 1.8, 0], ['banner', -4, -5.6, 0.3, 1.3], ['banner', 2.4, -7, -0.1, 1.3]],
      set: [['anvil', -0.8, -3.6, 0, 1.2], ['candles', -2.2, -4.2], ['candles', 0.6, -4.4], ['rune_stone', -6.6, 0.8, 1.3, 1.1], ['rune_stone', -5.4, 4, 2, 1.1], ['rune_stone', -2.4, 6.2, 2.7, 1.1], ['rune_stone', 6.6, 0, -1.4, 1.1], ['rune_stone', 6, 3.4, -2, 1.1], ['brazier', 5.4, -2.2, 0, 1.2]],
    }),
    // Ein Wasserrad trieb einst alle drei. Sie schlagen noch immer im Takt
    C: ort('Hof der drei Hämmer', {
      mark: [6.6, 3.6],
      floor: [[G.tile, 2.6, -5, 9, 2.2, 0.1], [G.ember, 2, -3.4, 7, 1, 0.8], [G.dirt, -3, 6, 5, 2.4, 0.8, 0, 'rund']],
      riss: [[SOLID.lava, 0, 7.6, 3, 1, 0.3, 0]],
      tall: [['trip_hammer', 0.6, -6.4, 0, 1.15, 0], ['trip_hammer', 4.4, -5.8, -0.1, 1.15, 0], ['trip_hammer', 8, -4.4, -0.3, 1.15, 1], ['gearwork', 10.8, -0.6, -1, 1.2, 1020]],
      set: [['chain_pillar', 9.6, 6.6, -0.9, 1], ['ore_cart', -9, 1.4, 0.4, 1, 1], ['barrel', -8, 3.6, 0, 1, 0], ['crate', 0.8, -8.8, 0.1, 1, 3], ['anvil', 5.2, -3.4, -0.2, 1.1]],
    }),
    // Eine Klappe im Boden, ein Kran, ein Haufen: So kam die Kohle in die Gasse
    D: ort('Die Kohlenluke', {
      floor: [[G.wood, -5.2, 0.6, 3.8, 3.4, 0.1], [G.ash, 0, -5, 6, 3, 1, 0, 'rund']],
      riss: [[SOLID.void, -5.8, 1, 2.6, 2, 0.1]],
      tall: [['crane', -7.2, -2.6, 0.7, 1, 1], ['coal_heap', -2, -6.6, 0.2, 1.15, 0]],
      set: [['ore_cart', 2, -6.8, 0.5, 1, 0], ['bridge_rail', -5.8, 4, 0, 0.9], ['barrel', -8, 4, 0, 1, 3], ['sacks', -3, 6.4, 0.4], ['garden_bench', 0.8, 5.4, 2.8], ['lantern', -1.8, -3.6, 0, 1.1, 0]],
    }),
    // Unter dem größten Hammer der Gasse liegt noch das erste Glied der Sonnenkette, halb fertig. Danach ging er fort
    E: ort('Werkstatt des Urgroßvaters', {
      mark: [-3.6, -4.6],
      floor: [[G.wood, 0, -1, 11, 8, 0.1], [G.tile, 5.4, -4.4, 4.6, 3.6, 0.1], [G.ember, 5.4, -3, 2.4, 1.6, 0.6, 0, 'rund']],
      riss: [[SOLID.lava, 8.4, 6.6, 3, 1.4, 0.3, 0, 'rund']],
      tall: [['drop_hammer', 5.4, -5.4, -0.1, 1.45, 1020], ['sun_link', 9.4, -1.4, -0.5, 1.05, 0], ['bookshelf', -9.6, -3.4, 1, 1.1, 0], ['bookshelf', -8.2, -6, 0.7, 1.1, 1]],
      set: [['anvil', 2.2, -4.4, 0.2, 1.7], ['drafting_table', -9.4, 0, 1.2, 1.1], ['book_pile', -8.4, 2, 0.4, 0.8, 1020], ['weapon_rack', 0.6, -8.6, 0, 1.1, 1], ['chain_link', 10.2, 2.8, -0.9, 1, 1021], ['bellows', 8.6, -5.8, -0.9, 1.1, 1020], ['lantern', -6.6, -6.6, 0, 1.2, 0], ['garden_bench', -3, 7.4, 2.9], ['barrel', 1.6, 8, 0, 1, 0], ['crate', 3, 8.4, 0.2, 1, 3]],
    }),
  },
  legs(c, p) {
    const at = (a: string, b: string, t: number, ...l: Piece[]) => amWeg(c, p, a, b, t, ...l);
    at('S', 'A', 0.5, ['lantern', 2.9, 0, 0, 1.2, 0], ['cart', -3.8, 0.4, 0.1, 0.9, 0], ['barrel', -3.2, 3, 0, 1, 0]); at('A', 'B', 0.5, ['banner', 3, 0, 0], ['banner', -3, 0, 0], ['crate', 3.1, 2, 0.2, 1, 3]);
    at('B', 'C', 0.35, ['lantern', -2.9, 0, 0, 1.2, 0], ['anvil', 3, 0.4, 0.3, 1.2], ['barrel', 3.1, 1.8, 0, 1, 0]); at('B', 'C', 0.8, ['chain_link', 3.4, 0, Q, 0.9, 1020], ['crate', -3.1, 0, 0.2, 1, 2]);
    at('C', 'D', 0.5, ['coal_heap', 4.2, 0, 0, 0.8, 0], ['lantern', -2.9, 0, 0, 1.2, 0]); at('D', 'E', 0.35, ['ore_cart', 3.6, 0, 0.1, 1, 0], ['lantern', -2.9, 0.4, 0, 1.2, 0]); at('D', 'E', 0.75, ['chain_link', 3.6, 0, Q, 0.9, 1020], ['rubble', -3.2, 0, 0.3]);
  },
  rims: [[SOLID.wall, ['crate', 'barrel', 'urn'], 0.1], [SOLID.ruin, ['rubble', 'crate'], 0.2], [SOLID.cliff, ['rock'], 0.3]], crumbs: ['rock'], finish: thaw,
};

/** Im alten Lazarett. Zelte, Betten und viel Leinen; alles ist noch gefaltet, nur die Kranken sind nicht mehr krank. Licht: warme Lampen in den Zelten, draußen grau. */
export const BANDAGES: Look = {
  base: SOLID.cliff, floor: G.dirt, swept: true, way: { half: 3.8, ground: G.dirt, rough: 0.6, trail: G.wood, track: 1.4 },
  land(c, _p, at) { lake(c, at(96, 52), 19, SOLID.ruin, 3); lake(c, at(20, 60), 13, SOLID.lava, 2); lake(c, at(70, 112), 12, SOLID.ruin, 2); },
  shape: { _: court(1.02, 0.95, 0.25, 0.4), S: blob(1.4), D: blob(1.2), E: court(1, 1, 0.4) },
  rooms: {
    // Die Tragen stehen Schlange. Der letzte Karren wurde nie ausgeladen
    S: ort('Der Krankenweg', {
      floor: [[G.ash, -3, -4, 6, 3, 1.2, 0, 'rund'], [G.path, 1, 1, 4, 4, 1, 0, 'rund']],
      tall: [['tent', 9.8, -4.4, -0.6, 1.3, 2], ['cart', -9.8, -1.2, 0.9, 1.1, 0], ['banner', 1.4, -7.4, 0, 1.2]],
      set: [['bunk', -4.4, -5.6, 0.3, 0.9, 1], ['bunk', -1.6, -6.8, 0.1, 0.9, 1], ['bunk', -7.6, 3, 1.3, 0.9, 1], ['lantern', 5, -4.8, 0, 1.2, 0], ['urn', 9.6, -0.2, 0, 1.2], ['urn', 9.4, 1.2, 0, 1], ['fence', -6.4, 6.2, 0.8, 1, 0], ['skull_pile', 7.4, 3.4]],
    }),
    // Zwei Reihen Betten unter einer Plane. Wer hier liegt, schläft nur
    A: ort('Der Schlafsaal', {
      mark: [-7.4, 1],
      floor: [[G.wood, 3, -1, 8, 7, 0.1], [G.tile, -7.4, 1, 2.6, 3, 0.4]],
      riss: [[SOLID.void, 7, 8.4, 5, 1.6, 0.35, 0, 'rund']],
      tall: [['sail_tent', 8.8, -6.4, -0.3, 1.5, 0], ['bunk', 0.2, -6.8, 0, 1, 0], ['bunk', 2.8, -6.8, 0, 1, 0], ['bunk', 5.4, -6.8, 0, 1, 0]],
      set: [['bunk', 4, 3, Math.PI, 1, 1], ['bunk', 6.6, 2.8, Math.PI, 1, 1], ['bunk', 9.2, 2.4, Math.PI, 1, 1], ['lantern', 7, -3.6, 0, 1.2, 0], ['table', 9.8, -1.6, -1.2, 0.9], ['urn', 1.4, 5.6, 0, 1.2], ['candles', 1.6, -4.8]],
    }),
    // Das Wasser ist noch trüb, die Laken hängen seit hundert Jahren zum Trocknen
    B: ort('Die Wäscherei', {
      floor: [[G.stone, 0, -4, 8, 3, 0.4], [G.tile, -5, 3.6, 4, 3, 0.4, 0, 'rund']],
      riss: [[SOLID.water, -5.6, 4.2, 3.4, 2, 0.35, 0, 'rund']],
      tall: [['cloth_line', -2.6, -5.4, 0.05, 1.5, 0], ['cloth_line', 9, -5, -0.7, 1.4, 1], ['bath_stove', -6.2, -6.4, 0.5, 1.3, 1020]],
      set: [['bath_tub', -3.4, 0, 0.3, 1.1, 1020], ['bath_tub', -4.6, -3, 0.6, 1, 1020], ['firewood', -8.6, -3.8, 0.8, 1, 1020], ['barrel', 8, 1.4, 0, 1, 0], ['barrel', 7, 3, 0, 1, 0], ['table', 7.6, -1.4, -1.1], ['sacks', 6.8, 5.2, 0.6]],
    }),
    // Schublade um Schublade mit Kräutern; ein Rezept liegt noch auf dem Tisch
    K: ort('Die Apotheke', {
      floor: [[G.wood, 0, -1, 6.6, 5.4, 0.1], [G.tile, 0, -4, 5, 1.6, 0.1]],
      tall: [['archive_shelf', -2.4, -5.4, 0.05, 1, 1020], ['archive_shelf', 1.4, -5.4, 0, 1, 1021], ['bookshelf', -5.4, -3, 0.9, 1, 0]],
      set: [['long_table', -0.8, -3.3, 0.05, 0.9], ['urn', 4, -4.6, 0, 1.3], ['urn', 4.8, -3.6, 0, 1.1], ['urn', 5.4, -2.4, 0, 1.3], ['candles', -3.6, -3.4], ['book_pile', -5.6, 0.6, 0.3, 0.8, 1020], ['flower_bed', -4, 4.4, 0.3, 0.8]],
    }),
    // Die Gasse führt zwischen zwei Zeltreihen hindurch
    C: ort('Zeltgasse der Verwundeten', {
      mark: [-7.4, 4],
      floor: [[G.wood, 0, 0, 12, 1.8, 0.1, -0.35], [G.moss, 6, 6, 4, 2, 1, 0, 'rund'], [G.ash, -7, 5, 4, 3, 1, 0, 'rund']],
      riss: [[SOLID.water, 3, 7.4, 3.4, 1.4, 0.35, 0, 'rund']],
      tall: [['tent', 2, -6.6, 0, 1.35, 0], ['tent', 8, -5, -0.3, 1.35, 2], ['tent', -9.6, -1, 1, 1.3, 0]],
      set: [['lantern', 4.6, -4.8, 0, 1.2, 0], ['lantern', 10.4, -2.6, 0, 1.2, 0], ['lantern', -7, -2.4, 0, 1.2, 0], ['bunk', 8.4, 3.6, -1.2, 1, 1], ['bunk', 8, 6, -1.4, 1, 1], ['crate', -4.6, -6.6, 0.3, 1, 3], ['campfire', -2.6, 6.2, 0, 0.9, 1], ['log', -4.4, 8, 0.4, 0.8, 0]],
    }),
    // Wer es nicht schaffte, bekam hier einen Stein. Einer läutete für jeden
    D: ort('Der stille Hof', {
      floor: [[G.moss, -2, -3, 8, 5, 1.4, 0, 'rund'], [G.stone, 0, 1, 4, 2.4, 0.8, 0, 'rund']],
      riss: [[SOLID.void, 0, 7.8, 6, 1.6, 0.35, 0, 'rund']],
      tall: [['tree_dead', 9.4, -5.4, 0.4, 1.4, 0], ['bell_frame', 9, -0.6, -0.8, 1.05, 1020]],
      set: [['gravestone', -8.6, -5.4, 0.4, 1.2], ['gravestone', -5, -6.4, 0.3, 1.2], ['gravestone', -7.4, -7.4, 0.3, 1.2], ['gravestone', 7, 3.4, -0.4, 1.2], ['gravestone', 9.2, 3.8, -0.4, 1.2], ['gravestone', 4.6, 4.6, -0.3, 1.2], ['gravestone', -7, 3.4, 0.5, 1.2], ['gravestone', -4.6, 4, 0.5, 1.2], ['candles', -7, -4.4], ['candles', 6, 2.4], ['flower_bed', -7, 5, 0.5, 0.8], ['garden_bench', 6.8, -4.4, -0.7]],
    }),
    // Unter der größten Plane wurde operiert. Der Feldarzt hat seinen Tisch nie verlassen
    E: ort('Das große Zelt', {
      mark: [4.8, -4],
      floor: [[G.wood, 0, -1, 11, 8.4, 0.1], [G.tile, 0, 0, 4.4, 3.6, 0.1, 0, 'rund']],
      riss: [[SOLID.void, 11, 8, 4, 2.6, 0.35, 0, 'rund'], [SOLID.void, -11.4, 1, 2, 3, 0.35, 0, 'rund']],
      tall: [['sail_tent', -1.6, -7.6, 0, 2, 0], ['pillar', -7.2, -6, 0, 0.9], ['banner', 11, -4.4, -0.6, 1.2], ['bookshelf', 7.6, -6.8, -0.3, 1.1, 1]],
      set: [['table', -1.6, -4.4, 0.05, 1.2, 0], ['candles', -3.4, -4], ['candles', 0.2, -4], ['bunk', -9.6, -3.4, 1, 1, 0], ['bunk', -10, 4.6, 1.8, 1, 0], ['bunk', 10.4, -1.4, -1.2, 1, 0], ['bunk', 10.6, 1.6, -1.5, 1, 0], ['brazier', 7.6, 4.6, 0, 1.2], ['brazier', -7.4, 6.8, 0, 1.2], ['skull_pile', -5.6, -5], ['urn', 4, 8.4, 0, 1.3], ['urn', 5.2, 9, 0, 1.1]],
    }),
  },
  legs(c, p) {
    const at = (a: string, b: string, t: number, ...l: Piece[]) => amWeg(c, p, a, b, t, ...l);
    at('S', 'A', 0.5, ['lantern', 3.8, 0, 0, 1.2, 0], ['bunk', -4.4, 0, Q, 0.9, 1]); at('A', 'B', 0.35, ['cloth_line', 4.8, 0, Q, 1.1, 0], ['barrel', -3.8, 0, 0, 1, 0]); at('A', 'B', 0.75, ['lantern', -3.7, 0, 0, 1.2, 0], ['crate', 3.9, 0, 0.2, 1, 3], ['crate', 4, 1.4, 0.4, 0.9, 1]);
    at('B', 'C', 0.4, ['sacks', 3.9, 0, 0.4], ['crate', 4, 1.6, 0.2, 1, 3], ['lantern', -3.7, 0, 0, 1.2, 0]); at('B', 'C', 0.8, ['cart', -4.6, 0, 0.2, 1, 1], ['skull_pile', 3.8, 0]);
    at('C', 'D', 0.5, ['lantern', 3.7, 0, 0, 1.2, 0], ['gravestone', -3.8, 0, Q], ['gravestone', -3.8, 1.8, Q]); at('D', 'E', 0.35, ['gravestone', 3.8, 0, -Q], ['gravestone', 3.8, 2, -Q], ['lantern', -3.7, 0, 0, 1.2, 0]); at('D', 'E', 0.8, ['brazier', 3.8, 0, 0, 1.2], ['brazier', -3.8, 0, 0, 1.2]);
  },
  rims: [[SOLID.cliff, ['rock', 'fence', 'charred_tree'], 0.3], [SOLID.ruin, ['crate', 'fence', 'rubble'], 0.25], [SOLID.lava, ['obsidian'], 0.2]], crumbs: ['bones', 'rock'], finish: thaw,
};

/** Im Felsentheater. Man kommt durch die Garderobe, geht über leere Ränge und steht am Ende selbst auf der Bühne. Licht: Rampenlicht; je näher an der Bühne, desto heller. */
export const JESTER: Look = {
  base: SOLID.cliff, floor: G.stone, swept: true, way: { half: 3.4, ground: G.tile, rough: 0.2, trail: G.path, track: 1.3 },
  land(c, p, at) { band(c, p, SOLID.ruin, 4, 0.5); lake(c, at(100, 20), 13, SOLID.void, 2); lake(c, at(20, 130), 16, SOLID.void, 3); },
  shape: { _: bowl(SOLID.ruin, 2.4), S: blob(1.2), A: court(0.98, 1.05, 0.3) },
  rooms: {
    // Die Kasse ist besetzt: Der Eintritt ist frei, der Ausgang nicht
    S: ort('Der Vorplatz', {
      floor: [[G.tile, 1, -1, 7, 5.6, 0.2, 0, 'rund'], [G.moss, -6, 4, 4, 3, 1, 0, 'rund']],
      tall: [['arch', -1.4, -6.4, 0, 1.3, 0], ['banner', -5.4, -5.4, 0.3, 1.3], ['banner', -8, -4, 0.5, 1.3]],
      set: [['table', -7.8, -1.4, 0.9, 1.1, 1], ['skull_pile', -8.6, -2.6, 0.6, 0.9], ['lantern', -6.4, -3.4, 0, 1.2, 0], ['easel', 6.4, 1.6, -0.9, 1.4], ['easel', 5.4, 4.6, -1.4, 1.4], ['fence', -1.4, 7, 0.1, 1, 0], ['fence', -4.6, 6.6, 0.4, 1, 0], ['fence', -7.4, 4.6, 0.9, 1, 1], ['brazier', 7, -1.6, 0, 1.1]],
    }),
    // Spiegel und Puppen, die noch seine Kleider tragen. Außen herum bleibt die Runde für den Flüchtenden frei
    A: ort('Die Kostümkammer', {
      core: 4.4,
      mark: [4.8, 0.6],
      floor: [[G.wood, 0, 0, 11, 9, 0.1], [G.tile, 0, 0, 4.4, 3.6, 0.1, 0, 'rund']],
      tall: [['blind_mirror', 0, -2.4, 0, 1.6, 0], ['blind_mirror', -2.2, -1.2, 0.8, 1.6, 0], ['cloth_line', 10.6, -5.6, -0.8, 1.4, 0], ['cloth_line', -11, -5.4, 0.8, 1.4, 1]],
      set: [['crate', -10.8, -3, 0.6, 1, 2], ['crate', -11, -1.4, 0.3, 1, 3], ['blind_mirror', 11.4, -1.4, -1.2, 1.1, 0], ['table', 11, 1.4, -1.4], ['candles', 10.4, 3.4], ['crate', 8, 8.4, 0.3, 1, 3]],
    }),
    // Von hier sah man am besten, und am tiefsten fiel man auch
    B: ort('Der linke Rang', {
      floor: [[G.wood, 0, 0, 5.4, 5, 0.2, 0, 'rund'], [G.tile, 0, 0, 3.2, 3, 0.1, 0, 'rund']],
      riss: [[SOLID.void, -8.8, 3, 2.6, 4.4, 0.35, 0, 'rund']],
      tall: [['statue', -7.4, -4.4, 0.8, 1.5, 2], ['pillar', -3, -7.4, 0, 1.2]],
      set: [...bogen('garden_bench', 3, 5.6, -0.75, 0), ...bogen('garden_bench', 3, 6.4, 1.3, 2.3), ['bones', -5.2, -3.4], ['bridge_rail', -5, 5, 0.8, 0.9], ['lantern', 7.8, 0.6, 0, 1.2, 0], ['banner_torn', 7.4, -3.4, -0.8, 1.2]],
    }),
    // Reihe um Reihe Zuschauer. Keiner ist gegangen, bevor der Vorhang fiel
    C: ort('Die leeren Ränge', {
      mark: [2.4, 5.4],
      floor: [[G.wood, 0, -3, 10, 7, 0.1, 0, 'rund'], [G.tile, 0, 1, 5, 4, 0.1, 0, 'rund'], [G.wood, 2.4, 6, 4, 3, 0.1]],
      riss: [[SOLID.ruin, -8.6, 1.6, 1.6, 2.6, 0.35, 0.2]],
      tall: [['statue_giant', 0, -10.4, 0, 0.8, 0]],
      set: [...bogen('garden_bench', 5, 5.6, -0.85, 0.85), ...bogen('garden_bench', 6, 8, -0.95, 0.95), ['bones', -2, -4.4], ['bones', 1.4, -6.8, 1], ['skull_pile', 4.4, -5.4], ['skull_pile', -5, -4.8], ['bones', 5, -2.6, 2], ['brazier', 7.4, 4.6, 0, 1.2], ['banner_torn', 9, 3, -1, 1.2]],
    }),
    // Aus der Nähe ist der Wald aus Holz, der Mond eine Scheibe und das Meer ein Rad
    D: ort('Hinter der Bühne', {
      floor: [[G.wood, 0, -1, 9, 7, 0.1], [G.moss, -5, -5, 3, 2, 0.4, 0, 'rund']],
      riss: [[SOLID.void, 7.6, 3.6, 2.2, 2.6, 0.2]],
      tall: [['gearwork', 3, -5.6, -0.1, 1.5, 1020], ['tree_twisted', -4, -6.4, 0.3, 0.9, 0], ['mast', 7.4, -3.6, -0.5, 0.75, 0]],
      set: [['easel', -1.2, -5.4, 0.2, 1.4], ['crate', -6.6, -3.4, 0.3, 1, 3], ['boat', 6, -0.6, -0.9, 0.9, 0], ['garden_bench', -4.6, 4.6, 2.4], ['lantern', 0.6, -4.8, 0, 1.2, 0], ['sacks', -7.4, 2.8, 0.5], ['bridge_rail', 4.8, 4, Q, 0.8]],
    }),
    // Links der Wald, rechts das Schloss, vorn das Rampenlicht. Hier will er seinen letzten Applaus
    E: ort('Die große Bühne', {
      floor: [[G.wood, 0, -1, 14, 10.5, 0.1, 0, 'rund'], [G.tile, 0, 0, 5, 4.4, 0.1, 0, 'rund'], [G.stone, 0, 0, 3.6, 3.2, 0.1, 0, 'rund'], [G.moss, -9, -5, 4, 3, 0.4, 0, 'rund']],
      riss: [[SOLID.void, -10.4, 7.4, 4.4, 2.4, 0.35, 0, 'rund'], [SOLID.void, 10.4, 7.4, 4.4, 2.4, 0.35, 0, 'rund']],
      tall: [['tree_twisted', -9, -6.4, 0.4, 1.1, 1], ['tree_dead', -12, -3.4, 0.8, 1.2, 0], ['tower_ruin', 10, -6.6, -0.4, 0.8, 1], ['statue', 6.4, -6.4, -0.3, 1.3, 0], ['banner', -5, -8.4, 0.2, 1.5], ['banner', 4, -9, -0.1, 1.5], ['pillar', -4, -11, 0, 1.4], ['pillar', 5.4, -11, 0, 1.4]],
      set: [...reihe('candles', 6, -4.6, 6.8, 4.6, 6.8), ['brazier', -8, 4, 0, 1.3], ['brazier', 8, 4, 0, 1.3], ['easel', -7, -3.6, 0.6, 1.4], ['rock_large', -13, 0.4, 0.4, 0.8], ['crate', 13, -1.4, -0.6, 1, 3], ['garden_bench', 12.4, 1.8, -1.4]],
    }),
  },
  legs(c, p) {
    const at = (a: string, b: string, t: number, ...l: Piece[]) => amWeg(c, p, a, b, t, ...l);
    at('S', 'A', 0.35, ['easel', 3.5, 0, -Q, 1.2], ['banner', -3.5, 0, Q]); at('S', 'A', 0.8, ['lantern', 3.4, 0, 0, 1.2, 0], ['lantern', -3.4, 0, 0, 1.2, 0]); at('A', 'B', 0.5, ['crate', 3.6, 0, 0.3, 1, 3], ['pillar_broken', -3.7, 0, 0.3], ['banner_torn', -3.5, 2, Q]);
    at('B', 'C', 0.35, ['garden_bench', 4, 0, -Q], ['lantern', -3.4, 0, 0, 1.2, 0]); at('B', 'C', 0.75, ['statue_broken', 4, 0, -Q, 1, 1], ['garden_bench', -4, 0, Q]); at('C', 'D', 0.5, ['easel', -3.5, 0, Q, 1.2], ['crate', 3.6, 0.6, 0.2, 1, 2]); at('D', 'E', 0.5, ['banner', 3.6, 0, 0, 1.3], ['banner', -3.6, 0, 0, 1.3], ['brazier', 3.5, 2, 0, 1.1]);
  },
  rims: [[SOLID.ruin, ['rubble', 'pillar_broken', 'crate'], 0.2], [SOLID.cliff, ['rock', 'rock_large'], 0.35], [SOLID.void, ['rock'], 0.2]], crumbs: ['rubble', 'bones'], finish: thaw,
};

/** In den Kellern unter dem Weinberg. Vom jungen Wein geht es über Presse und Aufzug zum besten Jahrgang; zuletzt stehen Fässer da, so groß wie Häuser. Licht: Kerzen auf jedem Fass. */
export const CELLAR: Look = {
  base: SOLID.wall, floor: G.stone, swept: true, route: 'straight', way: { half: 3.4, ground: G.stone, rough: 0.1, trail: G.dirt, track: 1.2 },
  land(c, _p, at) { lake(c, at(14, 100), 12, SOLID.cliff, 2); lake(c, at(150, 14), 14, SOLID.cliff, 2); },
  shape: { _: court(1, 0.95, 0.35), S: blob(1), B: bowl(SOLID.wall, 2) },
  rooms: {
    // Die Tür steht offen, die Treppe herunter kam zuletzt der Kellermeister
    S: ort('Die Kellertreppe', {
      floor: [[G.moss, -3, -4, 6, 3, 1.2, 0, 'rund'], [G.dirt, 2, 3, 6, 3, 1, 0, 'rund']],
      tall: [['cellar_door', 0.6, -6.4, 0, 1.25, 0]],
      set: [['barrel', -3.4, -5, 0, 1.2, 0], ['barrel', -4.8, -4.2, 0, 1.2, 0], ['barrel', -4, -3, 0, 1.1, 0], ['lantern', 4, -4.8, 0, 1.2, 0], ['bush', -7, -2], ['cart', 6.8, -0.8, -1, 1, 0], ['sacks', 7, 2.4, 0.4], ['crate', 5.6, 4.6, 0.3, 1, 2], ['thorns', -7.4, 1.6, 0, 1.2]],
    }),
    // Vier Fässer im Dienst, zwei undicht. In der Lache wächst etwas
    A: ort('Gewölbe der jungen Weine', {
      mark: [-3.4, 5.2],
      floor: [[G.dirt, -4, -3.6, 8, 3.6, 0.6], [G.tile, 4, 3, 6, 5, 0.3], [G.corrupted, -6, -1, 3.4, 1.6, 0.6, 0.3, 'rund'], [G.corrupted, 6, 5, 3, 2, 0.6, 0, 'rund']],
      tall: [['cask', -9, -3, 1, 1.15, 0], ['cask', -6.2, -6.4, 0.5, 1.15, 0], ['cask', -2.2, -7.6, 0.1, 1.15, 0], ['pillar', 7, -6.8, 0, 1.3]],
      set: [['candles', -7, -3.6], ['candles', -3.8, -5.2], ['barrel', 9, 3.4, 0, 1.1, 0], ['barrel', 9.4, 4.8, 0, 1.1, 0], ['barrel', -9.4, 1.4, 0, 1.1, 0], ['crate', -9.2, 3.2, 0.3, 1, 2], ['candle_wall', 9.6, -4, -0.7, 1]],
    }),
    // Man trat die Trauben mit den Füßen, das Rad besorgte den Rest
    B: ort('Der Presskeller', {
      floor: [[G.tile, 0, -2, 6.4, 5, 0.1, 0, 'rund'], [G.corrupted, 0.6, -4.4, 3, 1.6, 0.6, 0, 'rund']],
      tall: [['gearwork', 0.8, -6.2, 0, 1.4, 1020]],
      set: [['bath_tub', -3.4, -4.6, 0.4, 1.3, 1020], ['bath_tub', 4.8, -4, -0.4, 1.3, 1020], ['barrel', 7, -1.4, 0, 1.2, 0], ['barrel', 7.6, 0, 0, 1.1, 0], ['sacks', 6.8, 2, 0.5], ['table', 4.6, 5, -2.5, 0.9, 1], ['garden_bench', 6.6, 4, -1.8], ['candles', -1.4, -4.8], ['crate', -6, 4.6, 0.5, 1, 2]],
    }),
    // Ein Schacht, ein Haken, und in der Schlange warten drei Fässer auf die Fahrt nach oben
    C: ort('Der Fassaufzug', {
      mark: [5.6, 4.4],
      floor: [[G.wood, -5.4, -1.4, 4.4, 4, 0.1], [G.dirt, 4, 5, 6, 3, 0.8, 0, 'rund']],
      riss: [[SOLID.void, -5.4, -0.6, 2.4, 1.9, 0.1]],
      tall: [['crane', -7.6, -4.8, 0.7, 1.25, 1], ['cask', 7.4, -6.6, -0.5, 1.1, 0], ['pillar', -1.8, -7.6, 0, 1.3]],
      set: [['gearwork', -10, 0.6, 1.5, 0.9, 1020], ['bridge_rail', -5.4, 2.6, 0, 1], ['barrel', -8.4, 4, 0, 1.2, 0], ['barrel', -7, 5, 0, 1.2, 0], ['barrel', -8.6, 5.6, 0, 1.1, 0], ['lantern', -3, -4, 0, 1.2, 0], ['candles', 5.2, -5], ['crate', 10.4, 2.6, 0.3, 1, 3]],
    }),
    // Der gute Jahrgang hinter Regalen, davor ein Tisch für genau einen Gast
    D: ort('Die Schatzkammer des Kellermeisters', {
      mark: [5.6, -3.6],
      floor: [[G.tile, 0, 0, 9, 7.4, 0.1], [G.wood, -2.4, -4.6, 5, 2.4, 0.1], [G.corrupted, 0, 1, 4, 2.4, 0.2]],
      riss: [[SOLID.ruin, 8.4, 6, 2.4, 1.1, 0.35, 0.3]],
      tall: [['archive_shelf', -4.6, -6.8, 0.1, 1.15, 1020], ['archive_shelf', -0.4, -7.2, 0, 1.15, 1021], ['candle_wall', 3.4, -7.6, 0, 1.2], ['cask', 9.4, -5.6, -0.8, 1, 1]],
      set: [['long_table', -5.6, -3.8, 0.1, 0.9], ['candles', -7, -2.4], ['candles', -2, -4.4], ['urn', 9.4, 1.4, 0, 1.4], ['urn', 9, 2.8, 0, 1.2], ['barrel', -8.6, 5, 0, 1.1, 0], ['barrel', -7.4, 6, 0, 1.1, 0], ['fur_rug', -7.4, 0.4, 0.4, 1, 1020]],
    }),
    // Der Gang zwischen den Riesen. Jedes Fass hat einen Namen, und eines ist undicht
    X: ort('Der Saal der Riesenfässer', {
      floor: [[G.dirt, -9, 0, 3.6, 9, 0.4], [G.dirt, 9, 0, 3.6, 9, 0.4], [G.tile, 0, 0, 4.4, 10, 0.1]],
      tall: [['cask', -6.4, -6.8, 0.4, 1.6, 0], ['cask', 7, -6.6, -0.4, 1.6, 0], ['cask', -10.4, -1.6, 0.9, 1.5, 0], ['cask', 10.6, -1.4, -0.9, 1.5, 0]],
      set: [['candles', -4, -4.8], ['candles', 4.6, -4.6], ['candles', -7.8, 0], ['candles', 8, 0], ['barrel', -9.4, 4.4, 0, 1.2, 0], ['barrel', -8.2, 5.6, 0, 1.2, 0], ['barrel', 9.6, 4.6, 0, 1.2, 0], ['lantern', -3.4, 8.6, 0, 1.2, 0], ['crate', 8, 7, 0.4, 1, 2], ['table', -5.4, 8, 2.6, 0.9, 1]],
    }),
  },
  legs(c, p) {
    const at = (a: string, b: string, t: number, ...l: Piece[]) => amWeg(c, p, a, b, t, ...l);
    at('S', 'A', 0.5, ['candles', 3.4, 0], ['barrel', 3.5, 1.4, 0, 1.2, 0], ['barrel', -3.5, 0, 0, 1.2, 0]); at('A', 'B', 0.5, ['pillar', 3.6, 0, 0, 1], ['pillar', -3.6, 0, 0, 1], ['candles', 3.3, 1.4]);
    at('B', 'C', 0.5, ['cask', 5, 0, -Q, 0.8, 1], ['lantern', -3.4, 0, 0, 1.2, 0]); at('C', 'D', 0.4, ['barrel', 3.5, 0, 0, 1.2, 0], ['barrel', 3.5, 1.4, 0, 1.1, 0], ['candles', -3.3, 0]); at('C', 'D', 0.8, ['pillar', -3.6, 0, 0, 1], ['pillar', 3.6, 0, 0, 1]); at('D', 'X', 0.5, ['candle_wall', 3.9, 0, -Q, 1], ['crate', -3.5, 0, 0.2, 1, 2], ['barrel', -3.5, 1.6, 0, 1.2, 0]);
  },
  rims: [[SOLID.wall, ['barrel', 'crate', 'rubble'], 0.1], [SOLID.ruin, ['rubble', 'barrel'], 0.2], [SOLID.cliff, ['rock'], 0.3]], crumbs: ['rubble', 'bones'], finish: thaw,
};
