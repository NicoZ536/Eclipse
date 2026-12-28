/** Handgesetzte Orte der Aschelande, erster Teil. Aufbau: orte_kit.ts. In `weg` liegt rechts bei Wegen nach Osten hinten im Bild. */
import { F, G, SOLID, arch, band, blob, court, lake, posts, sdBox, sdCircle, square, type Look } from './ashlands_kit';
import { amWeg, ort, type Patch, type Piece } from './orte_kit';

const Q = Math.PI / 2;
/** Beschlagnahmte Ladung: Kisten und Säcke, ordentlich gestapelt und nie abgeholt */
const stapel = (r: number, f: number): Piece[] => [['crate', r, f, 0.05, 1.15, 0], ['crate', r + 1.3, f + 0.1, -0.08, 1, 1], ['crate', r + 0.1, f + 1.4, 0.1, 1, 2], ['sacks', r + 1.8, f + 1.7, 0.3, 1, 0]];

/**
 * Vor dem alten Zolltor. Eine Straße, auf der alle warten mussten: zuerst der Rastplatz, dann der Schlagbaum, dann die Wagen, die nie durchkamen, und am Ende das Tor.
 * Licht: Feuerkörbe stehen nur an der Straße, immer der nächste ist schon zu sehen.
 */
export const COURIERS: Look = {
  base: SOLID.cliff, floor: G.dirt, swept: true, route: 'straight', way: { half: 4, ground: G.dirt, rough: 0.5, trail: G.stone, track: 2.1, halves: { AB: 5, CD: 3.2 } },
  land(c, p, at) { band(c, p, SOLID.wall, 6.5, 0.3); lake(c, at(116, 78), 15, SOLID.lava); lake(c, at(30, 96), 20, SOLID.ruin); lake(c, at(60, 118), 13, SOLID.ruin); lake(c, at(70, 112), 11, SOLID.lava, 2); lake(c, at(20, 40), 19, SOLID.cliff, 2); lake(c, at(96, 112), 17, SOLID.cliff, 2); lake(c, at(82, 94), 15, SOLID.lava, 2); },
  shape: { _: court(1.05, 0.85, 0.15), S: blob(1.4, 1.1, 1), X: blob(1.6, 1.15, 1) },
  rooms: {
    // Wer am Abend kam, schlief hier unter dem toten Baum und ging am Morgen weiter
    S: ort('Rastplatz vor dem Zoll', {
      floor: [[G.stone, 5, 2, 6, 2.2, 0.5, -0.4], [G.ash, -5, -4, 5, 4, 1.4, 0, 'rund'], [G.ember, -4.8, -4.2, 1, 1, 0.4, 0, 'rund']],
      tall: [['charred_tree', 1, -7, 0.4, 2, 0], ['tent', -9, -5.6, 0.75, 0.9, 0], ['tent', -4.6, -9.4, 0.15, 0.8, 2]],
      set: [['campfire', -4.8, -4.2, 0, 0.9, 1], ['log', -7.4, -3.4, 1.2, 0.9, 0], ['log', -5.2, -1.8, 0.1, 0.8, 0], ['cart', 5, -6, 0.9, 1, 0], ['sacks', 7.4, -4.6, 0.3], ['barrel', 8.4, -3.4], ['crate', 6.6, -6.6, 0.4, 1, 1],
        ['fence', -9.4, 1.8, 0.9], ['fence', -7.4, 4.5, 0.75], ['lantern', 6.4, -2.4, 0, 1.1, 0], ['lantern', 8.6, 6, 0, 1.1, 0], ['skull_pile', -8.6, -0.6, 0, 0.8]],
    }),
    // Der Käfig steht im Lichtkreis der Wache, das Zollhaus dahinter, gegenüber die beschlagnahmte Ladung
    A: ort('Der erste Schlagbaum', {
      view: 'weg', mark: [5.4, -5],
      floor: [[G.stone, 5.4, 1, 5.4, 11, 0.5], [G.tile, 8, 5.4, 3, 4, 0.3], [G.ash, -7, -2, 3, 7, 1.2]],
      tall: [['house_ruin', 8.6, 5.6, -Q, 0.95, 0], ['banner', 3.6, 11.6, 0], ['banner', -3.6, 11.6, 0]],
      set: [['table', 4.6, 3.2, -Q + 0.1], ['brazier', 4.4, 8.8, 0, 1.2], ['weapon_rack', 9, -0.6, -Q], ['weapon_rack', 9, -9, -Q], ['log', 8.6, -4.4, 0.1, 0.8, 0], ['toll_bar', 4.4, 11.4, 0, 0.9, 0], ['toll_bar', -4, 9.4, Math.PI, 1, 1],
        ...stapel(-7.8, -8), ...stapel(-7.4, -2.6), ...stapel(-8, 3), ['barrel', -5.4, 1, 0], ['barrel', -5.6, 2.1, 1], ['brazier', -4.4, -9.6, 0, 1.1], ['urn', 6.4, 2.8]],
    }),
    // Zwei Wagen stehen quer: Man schlängelt sich hindurch und hat überall Deckung
    B: ort('Die wartenden Wagen', {
      riss: [[SOLID.void, 5.4, -5.4, 4.8, 2.1, 0.35, 0.78, 'rund'], [SOLID.void, -5.4, 5.4, 4.8, 2.1, 0.35, 0.78, 'rund']],
      view: 'weg',
      floor: [[G.stone, 0, 0, 3.4, 14, 0.6], [G.ash, 7, -4, 2.6, 5, 1.2, 0, 'rund'], [G.ash, -7, 5, 2.4, 5, 1.2, 0, 'rund']],
      set: [['cart', 4.6, -9, 0.1, 1.1, 1], ['cart', 5.2, -3.6, -0.15, 1.1, 0], ['cart', 5, 2.4, 0.6, 1.1, 1], ['cart', 4.8, 8.6, 0.05, 1.1, 0], ['cart', -4.6, -6, 0.1, 1.1, 0], ['cart', -5.4, 0.6, -0.5, 1.1, 1], ['cart', -4.8, 7, 0.1, 1.1, 0],
        ['crate', 7.6, 2.8, 0.4, 1, 3], ['sacks', 7.4, 0.8, 0.8], ['sacks', -7.2, 2.6, 0.2], ['barrel', -7.6, -1.2, 0, 1, 3], ['crate', -7.2, -7.6, 0.2, 1, 2], ['log', 7.8, -6.2, 0.2, 0.8, 0], ['campfire', 7.6, -8.2, 0, 0.8, 1], ['skull_pile', 8, 5.4], ['lantern', -7.8, 8.4, 0, 1.1, 0], ['lantern', 7.8, 10, 0, 1.1, 0]],
    }),
    // Ein Haus ohne Dach: Fliesen, Zähltische, Regale voller Listen
    K: ort('Das Zählhaus', {
      tall: [['bookshelf', 0.6, -6, 0, 1, 1], ['bookshelf', -1.6, -6, 0, 1, 0], ['bookshelf', -3.8, -6, 0, 1, 1]],
      floor: [[G.tile, 0, -1, 6.6, 5.6, 0.1], [G.wood, 0, -4.4, 5, 1.6, 0.2]],
      set: [['table', -5.6, -1.6, 0.4, 1, 0], ['table', 5.6, -1.8, -0.4, 1, 1], ['candles', -4.2, -4.4], ['candles', 4.4, -5], ['pillar_broken', -7, 3.4, 0.3, 1, 2], ['pillar', 7, -4.4, 0, 0.9], ['crate', 6.8, 0.6, 0.3], ['urn', 5.9, 1.8], ['rubble', -6.6, 1, 0.4]],
      more(s) { F.wallRow(s, -7, 7, -7.6, 0.1, true); },
    }),
    // Der Kran hob die Käfige von den Wagen; einer hängt noch, zwischen den Stapeln führen Gassen hindurch
    C: ort('Der Kranhof', {
      core: 2.8,
      riss: [[SOLID.void, 0, 0, 3, 2.4, 0.35, 0.5, 'rund']],
      view: 'weg', mark: [5.8, 5.4],
      floor: [[G.tile, 5.2, 0, 5, 12, 0.4], [G.stone, -5, 2, 3, 9, 0.8]],
      tall: [['crane', 7.6, 0.2, -Q, 1.5, 0]],
      set: [['cage', 4.4, -3.4, 0.2, 1.1, 1], ['cage', 5.6, -7, -0.3], ['cage', 7.6, -8.4, 0.2], ['brazier', 9, -5.4, 0, 1.2], ['brazier', 3.8, 9.8, 0, 1.2], ['weapon_rack', 9.4, 7.4, -Q],
        ...stapel(-6.8, -7), ...stapel(-8.6, -3.4), ...stapel(-7, 3.2), ['chain_pillar', -4.6, 0.4, 0, 0.9], ['barrel', -5, 7.6, 0, 1, 3], ['crate', -7.8, 8.6, 0.5, 1, 3], ['rubble', 8.8, 9.6, 0.4, 0.9]],
    }),
    // Enge Stelle: Von beiden Mauern konnte man auf die Straße schießen. Zwei Bollwerke stehen versetzt.
    D: ort('Zwischen den Mauern', {
      riss: [[SOLID.lava, 9, 6.5, 5, 4.4, 0.35, 0, 'rund'], [SOLID.lava, -9, -7.4, 4.6, 4, 0.35, 0, 'rund']],
      view: 'weg',
      floor: [[G.stone, 0, 0, 5, 13, 0.4], [G.ash, 5, -5, 3, 4, 1, 0, 'rund']],
      mass: [[SOLID.wall, -7.4, -5.6, 2.8, 1.4], [SOLID.ruin, 7.4, 4.4, 2.8, 1.4]],
      set: [['brazier', -4.4, -3.2, 0, 1.2], ['brazier', 4.4, 6.8, 0, 1.2], ['weapon_rack', -8, 0, Q], ['weapon_rack', -8, 3, Q], ['banner', -4.2, -7.4, Q], ['banner_torn', -8.2, 6.4, Q], ['crate', -7, 9, 0.2, 1, 3], ['barrel', 6.6, -2, 0, 1, 3], ['crate', 7.6, 0.4, 0.4], ['rubble', 6.4, 8, 0.3], ['skull_pile', 6.6, -6], ['log', 7, -8, 0.6, 0.8, 1]],
    }),
    // Der Torplatz: Pflaster bis an die Mauer, links und rechts die Türme, der letzte Käfig im Feuerschein
    E: ort('Das alte Zolltor', {
      riss: [[SOLID.lava, 0, 8.4, 9, 2.5, 0.35, 0, 'rund']],
      view: 'bild', mark: [2.6, -6.6],
      floor: [[G.tile, 0, 0, 9, 8, 0.4], [G.stone, 0, 0, 4.4, 4, 0.5, 0, 'rund']],
      set: [['statue', -1.6, -8.6, 0, 1.4, 0], ['statue', 6.8, -8.2, 0, 1.4, 0], ['brazier', 5, -8.2, 0, 1.2], ['chain_pillar', 8.8, -4.6, 0.3, 1], ['weapon_rack', 9, -1.6, -0.9], ['crate', 9.4, 1.4, 0.3, 1, 3], ['barrel', 7.8, 3.8, 0.4, 1, 3], ['cart', 6.6, 6.4, 2.4, 1, 1], ['rubble', -1, 8.6, 0.2]],
      more(_s, x) { posts(x, 12.4, 6.6, (t) => { t.put('tower_ruin', 0, 0, 0, { scale: 1.15, inSolid: true, tall: true }); }); arch(x, 8.6, 1.9); posts(x, 6.2, 4.8, (t) => { t.put('brazier', 0, 0, 0, { scale: 1.3 }); t.put('banner', 0.2, 2, 0); }); },
    }),
    // Hinter dem Tor liegt das Land offen: ein Rundblick über den Lavasee, davor das Standbild des Herrn, dem der Zoll gehörte
    X: ort('Hinter dem Tor', {
      riss: [[SOLID.lava, -8.4, 7, 5.6, 3.2, 0.35, 0, 'rund'], [SOLID.lava, 8.6, 7.4, 4.6, 2.8, 0.35, 0, 'rund']],
      floor: [[G.stone, 1, 0, 8, 3, 0.8, -0.5], [G.tile, -2.4, -6, 4, 3, 0.4], [G.ash, 5, 5, 4, 3, 1.4, 0, 'rund']],
      tall: [['statue_giant', -2.4, -6.6, 0.1, 0.95, 0]],
      set: [['urn', -5.8, -5.4], ['urn', 1.2, -5.4], ['candles', -5.6, -3.8], ['candles', 1, -3.8], ['fire_bowl', 5, -5.6, 0, 0.7, 0], ['banner_torn', -6.6, -7.6, 0.1], ['gravestone', -8.4, -3.2, 0.5], ['gravestone', -8.9, -1.2, 0.6], ['gravestone', -8.8, 0.8, 0.7], ['bridge_rail', -6, 6.6, 0.7], ['bridge_rail', -3, 8.6, 0.4], ['statue_broken', 7.4, -1.6, -0.7, 1.2, 1], ['pillar_broken', 5.6, 6.6, 0.4, 1, 1], ['banner_torn', -5.6, 4, 0.5], ['skull_pile', -1.6, 6.4], ['rock', 8.6, 3], ['rock_large', 9.4, -2.6, 0, 0.8]],
    }),
  },
  legs(c, p) {
    const at = (a: string, b: string, t: number, ...l: Piece[]) => amWeg(c, p, a, b, t, ...l);
    // Umgestürzter Wagen und Meilenstein kündigen den Zoll an
    at('S', 'A', 0.35, ['obelisk', 3.6, 0, -Q, 0.7, 0], ['cart', -3.6, 1.4, 0.7, 1, 1], ['sacks', -3.4, -1.6, 0.4], ['crate', 3.7, 2.6, 0.3]); at('S', 'A', 0.85, ['brazier', 3.7, 0, 0, 1.1], ['banner_torn', -3.8, 0.4, 0]);
    at('A', 'B', 0.5, ['cart', 4, -2.6, 0.1, 1, 0], ['cart', 4, 3, -0.1, 1, 1], ['log', -4, 0, 0.1, 0.8, 0], ['barrel', -3.6, 2.2, 0, 1, 3], ['bones', -3, -2]);
    at('B', 'C', 0.3, ['brazier', 3.8, 0, 0, 1.1], ['fence', -4.4, 0.6, Q], ['fence', -4.4, 4.2, Q]); at('B', 'C', 0.75, ['chain_pillar', 3.8, 0, 0, 1], ['chain_pillar', -3.8, 0, 0, 1], ['crate', 3.6, 2.4, 0.3, 1, 1]);
    at('C', 'D', 0.5, ['brazier', -2.9, 0, 0, 1.1], ['rubble', 3.1, 0.6, 0.3, 0.8]); at('D', 'E', 0.35, ['banner', -3.6, 0, Q], ['pillar_broken', 3.7, 1.4, 0.2], ['bones', 2.8, -1.6]); at('D', 'E', 0.8, ['brazier', -3.6, 0, 0, 1.1], ['brazier', 3.6, 0, 0, 1.1]);
    at('E', 'X', 0.6, ['pillar_broken', 3.6, 0, 0.3], ['rubble', -3.6, 0.4, 0.2], ['urn', -3.4, 2.2], ['bones', 2.8, 2]);
    at('B', 'K', 0.5, ['fence', -3, 0, Q], ['lantern', 2.9, 0.6, 0, 1, 0]);
  },
  rims: [[SOLID.cliff, ['rock', 'charred_tree', 'rock_large'], 0.4], [SOLID.wall, ['rubble', 'crate', 'barrel'], 0.1], [SOLID.ruin, ['rubble', 'pillar_broken'], 0.2]], crumbs: ['rock', 'bones'],
};

/**
 * Im Garten von Karhaz’ altem Haus. Das Haus füllt die Mitte, der Weg führt darum herum: Tor, Allee, Vorhof, Küche, Wintergarten, Kinderzimmer, Rodelhang.
 * Licht: Lampen wie an einem Winterabend. Im Kinderzimmer brennt am meisten.
 */
export const SLED: Look = {
  base: SOLID.cliff, floor: G.ash, swept: true, way: { half: 3.6, ground: G.ash, rough: 0.6, trail: G.tile, track: 1.8 },
  land(c, p, at) {
    band(c, p, SOLID.ruin, 6); const h = at(68, 84), w = at(98, 100); c.tint(sdBox(h.x, h.z, 19, 19, 0, 4), h, 34, SOLID.wall); c.tint(sdCircle(w.x, w.z, 9), w, 12, SOLID.wall, 0.3); lake(c, at(20, 60), 20, SOLID.void, 3); lake(c, at(26, 24), 22, SOLID.void, 3); lake(c, at(52, 14), 16, SOLID.void, 3);
  },
  shape: { _: court(1, 0.95, 0.3), S: blob(1.2), X: blob(2, 1.2, 0.95) },
  rooms: {
    // Das Tor steht offen, seit alle fort sind
    S: ort('Das Gartentor', {
      floor: [[G.dirt, -3, -4, 6, 4, 1.2, 0, 'rund'], [G.tile, 4.4, 3.2, 5, 2, 0.4, -Q / 2]],
      tall: [['tree_twisted', -4.4, -6.4, 0.3, 1.1, 1]],
      set: [['garden_bench', -7.4, -2.4, 0.9], ['lantern', -7.2, -0.6, 0, 1.1, 0], ['statue', 5.6, -4.4, -0.3, 1, 0], ['statue_broken', -4.6, 5.8, 0.5, 1, 0], ['fence', 1, -7.6, 0, 1, 0], ['fence', 4.4, -7.4, -0.1, 1, 0], ['fence', -8.4, 2, 1.2, 1, 0], ['fence', -7.2, 5.2, 0.9, 1, 1], ['urn', 4, -4.8, 0, 1.4], ['urn', 7.2, -3.6, 0, 1.4], ['bush', 2.4, -6.4], ['bush', -1, -7.4], ['stump', 0.4, 6.8]],
      more(_s, x) { posts(x, 6.6, 3.6, (t) => { t.put('pillar', 0, 0, 0, { tall: true }); t.put('lantern', 0.2, -1.8, 0, { variant: 0 }); }); },
    }),
    // Im Laufen erstarrt: Sie kamen vom Haus, nur bis zum Tor hat es keiner geschafft
    A: ort('Allee der Erstarrten', {
      riss: [[SOLID.water, 0, 0, 4.8, 1.2, 0.35, -0.72, 'rund']],
      view: 'weg',
      floor: [[G.tile, 0, 0, 2.6, 13, 0.4], [G.dirt, 6.4, 0, 2.2, 12, 0.8], [G.dirt, -6.4, 0, 2.2, 12, 0.8]],
      tall: [['tree_dead', 7.6, -7.4, 0.2, 1.2, 0], ['tree_dead', 7.8, 0, 1.4, 1.3, 2], ['tree_dead', 7.6, 7.4, 2.2, 1.2, 1], ...[[4.4, -9, 0.2, 0], [3.6, -5, -0.2, 2], [5, -3, 0.3, 0], [4, 1.8, 0, 2], [5.2, 3.6, -0.3, 0], [3.8, 6.6, 0.2, 1], [-3.6, -7, 0.1, 2], [-4.8, -2, -0.2, 0], [-3.8, 0.6, 0.3, 0], [-5, 4.6, 0, 2], [-3.6, 8.4, 0.2, 0]].map(([r, f, a, v]): Piece => ['statue', r!, f!, Math.PI + a!, 0.66, v!])],
      set: [['stump', -7.6, -7.4, 0, 1.2], ['stump', -7.8, 0, 0, 1.3], ['stump', -7.6, 7.4, 0, 1.2], ['garden_bench', 7.8, -3.8, -Q], ['garden_bench', 7.8, 3.8, -Q], ['lantern', 6.2, -6, 0, 1.1, 0], ['lantern', 6.2, 6, 0, 1.1, 0], ['lantern', -6.2, 3, 0, 1.1, 0], ['urn', -4.4, -4.4], ['crate', 3.3, -1, 0.5], ['sacks', -4.2, 6.4, 0.4], ['bush', -7.4, 3.8], ['bush', -7.2, -4]],
    }),
    // Vor der Freitreppe steht das Gepäck der Abreise, noch gestapelt
    B: ort('Der Vorhof', {
      riss: [[SOLID.water, 0, 0, 3.2, 2.3, 0.35, 0, 'rund']],
      mark: [-3.4, 6.4],
      floor: [[G.tile, 0, 0, 9, 7, 0.4, 0, 'rund'], [G.moss, -8, 2.6, 3, 2.6, 0.8, 0, 'rund'], [G.moss, 6, -1, 2.4, 2, 0.8, 0, 'rund'], [G.stone, 0.4, -6.4, 7, 2.6, 0.3]],
      tall: [['house_ruin', -4.4, -9.8, 0, 0.9, 0], ['house_ruin', 5.4, -9, 0, 0.95, 1]],
      far: [['stairs', 0.8, -6.6, 0, 1.1, 0]],
      set: [['brazier', -1.9, -4.6, 0, 1.1], ['brazier', 3.4, -5, 0, 1.1], ['crate', 5.4, -5, 0.2, 1, 3], ['sacks', 7.4, -4.6, 0.3], ['sled', -4.4, -5.4, 1.1, 1, 0], ['statue', -8, 2.4, 0.2, 1.2, 0], ['garden_bench', -8.4, 5.6, 0.9], ['bush', -9.8, 3.6], ['bush', -6.4, 1.4], ['urn', -5.8, 4, 0, 1.4], ['crate', 1, 7.4, 0.2, 1, 1], ['crate', 2.6, 8.4, 0.5, 1, 2], ['urn', 7.4, 1.4, 0, 1.4], ['bush', 5.4, 1.4]],
    }),
    // Der Herd ist kalt, der Tisch noch gedeckt
    C: ort('Die Küche', {
      floor: [[G.tile, 0, 1, 7, 5.6, 0.1], [G.ember, 5.6, 0.4, 0.8, 1.6, 0.4]],
      tall: [['hearth', 7.2, 0.6, -Q + 0.2, 1.2, 1020], ['archive_shelf', 0, -7, 0, 1, 1020]],
      set: [['long_table', -1.6, 5.4, 0.1, 1, 0], ['barrel', -6.6, 1.4, 0, 1, 3], ['flour_sacks', -6.4, 3.4, 0.8, 1, 1020], ['urn', -5.2, 5, 0, 1.2], ['urn', 1.6, -6.2, 0, 1.2], ['firewood', 6.6, 3.8, -0.9, 0.9, 1020], ['pillar_broken', 3.6, 6.4, 0.4, 0.9, 1]],
    }),
    // Glaswände auf beiden Seiten, in der Mitte Beete, in denen nur noch Asche wächst. Außen bleibt eine Runde frei: Dort rennt der Dieb
    D: ort('Der Wintergarten', {
      riss: [[SOLID.water, 0.4, 0.4, 3, 1.9, 0.35, 0.3, 'rund']],
      mark: [5, 3.4],
      floor: [[G.tile, 0, 0, 10, 8.4, 0.2], [G.dirt, -2.6, -4, 2.8, 1.2, 0.2], [G.dirt, 3.8, -1, 1.2, 1.8, 0.2], [G.dirt, -0.4, 5, 2.8, 1, 0.2]],
      tall: [...[-9.2, -6, -2.8].map((r, i): Piece => ['greenhouse_wall', r, i === 2 ? -10 : -8.6, 0, 1, i]), ['greenhouse_wall', 11, 1.2, -0.9, 1, 1], ['greenhouse_wall', 9.2, 6, -0.9, 1, 0], ['tree_twisted', -2.8, -4.2, 0.4, 0.62, 0]],
      set: [['bush', -4.6, -4], ['roots', -1, -4.2], ['roots', -2, 5], ['bush', 0.2, 5.1], ['bush', 3.8, -2], ['bush', 3.9, 0.2], ['urn', 1.4, -4.4, 0, 1.4], ['urn', 2.6, 5.4, 0, 1.4], ['garden_bench', 10.6, -2.6, -0.9], ['sundial', -10, 5.4, 0.2], ['pillar_broken', -6.4, 9.8, 0, 0.9, 2], ['rubble', 6.4, 9.4, 0.3, 0.9]],
    }),
    // Hier hat niemand etwas angerührt
    E: ort('Linns Zimmer', {
      riss: [[SOLID.void, 10.4, 8.2, 4.6, 3.8, 0.35, 0, 'rund']],
      mark: [2.6, 6.2],
      floor: [[G.wood, 0.6, 0, 10, 9, 0.1]],
      tall: [['bookshelf', 1.2, -8, 0, 1, 0], ['bookshelf', 3.4, -8, 0, 1, 1], ['pillar', -0.8, -8, 0, 0.8], ['pillar', 9.6, -5, 0, 0.8], ['pillar_broken', -9.4, 1.6, 0.3, 0.9, 1]],
      set: [['child_bed', 6.4, -5.6, -0.3, 1.15, 1020], ['fur_rug', 4.6, -2.6, 0.3, 1, 1020], ['candles', 4.8, -6.4], ['table', 8.4, -1.4, -0.9, 0.9, 0], ['book_pile', 7.4, 0.8, 0.4, 0.9, 1020], ['easel', 2, -5.6, 0.2], ['sled', -6.2, -1, 0.9, 0.7, 0], ['swing', -8.2, 0.4, 0.9, 0.9, 0], ['crate', 8.6, 3.4, 0.4, 0.8, 1], ['book_pile', 6.4, 5.4, 1.2, 0.9, 1021], ['fur_rug', -6.6, 2.4, 0.9, 0.8, 1021], ['urn', 0.4, 8.2], ['lantern', 9.6, 1.4, 0, 1, 1]],
    }),
    // Von der alten Eiche ging es hinunter bis zum Zaun
    X: ort('Linns Rodelhang', {
      riss: [[SOLID.water, -4.4, 3.2, 4, 2.1, 0.35, -0.2, 'rund']],
      floor: [[G.dirt, -3, -6.6, 7, 3.4, 1.2, 0, 'rund'], [G.moss, 0, 1, 11, 3, 1.8, Q / 2, 'rund']],
      tall: [['tree_giant', -3.4, -8.2, 0.4, 0.85, 0]],
      set: [['swing', 2.6, -6.4, 0.1, 1, 1], ['garden_bench', -8, -4, 0.8], ['lantern', -6, -4.4, 0, 1.1, 0], ['lantern', 5.6, -5.6, 0, 1.1, 0], ['log', 7, -4, -0.4, 0.9, 0], ['campfire', 7.4, -6.2, 0, 0.8, 1], ['fence', 9.4, -1.6, -Q / 2], ['fence', -8.6, 3.2, Q / 2], ['fence', -6.2, 5.6, Q / 2], ['fence', -3.8, 8, Q / 2], ['stump', 4.8, 6.4], ['bush', 6.6, 6], ['sled', -7.2, 0.2, 2.2, 0.7, 1], ['firewood', 9, -5.6, -0.5, 0.9, 1020]],
    }),
  },
  legs(c, p) {
    const at = (a: string, b: string, t: number, ...l: Piece[]) => amWeg(c, p, a, b, t, ...l);
    at('S', 'A', 0.5, ['lantern', 3.4, 0, 0, 1.1, 0], ['statue', -3.4, 1, Math.PI, 0.66, 0], ['bush', 3.6, 2]);
    at('A', 'B', 0.3, ['statue', 3.3, 0, Math.PI + 0.2, 0.66, 2], ['crate', 3.4, 2, 0.4], ['stump', -3.5, 0]); at('A', 'B', 0.8, ['lantern', 3.4, 0, 0, 1.1, 0], ['lantern', -3.4, 0, 0, 1.1, 0]);
    at('B', 'D', 0.35, ['garden_bench', 3.4, 0, -Q], ['bush', -3.5, 0]); at('B', 'D', 0.8, ['lantern', 3.4, 0, 0, 1.1, 0], ['urn', -3.2, 0, 0, 1.4]);
    at('D', 'E', 0.3, ['pillar', 3.4, 0, 0, 0.9], ['pillar', -3.4, 0, 0, 0.9]); at('D', 'E', 0.75, ['pillar', 3.4, 0, 0, 0.9], ['candles', 3.1, -1.6], ['pillar_broken', -3.4, 0, 0, 0.9, 1]);
    at('E', 'X', 0.3, ['lantern', 3.4, 0, 0, 1.1, 0], ['rubble', -3.5, 0.6, 0.3, 0.9]); at('E', 'X', 0.75, ['fence', 3.7, 0, Q], ['fence', -3.7, 0, Q], ['lantern', -3.3, -2.2, 0, 1.1, 0]);
  },
  rims: [[SOLID.cliff, ['tree_dead', 'charred_tree', 'rock'], 0.4], [SOLID.ruin, ['fence', 'rubble', 'tree_dead'], 0.2], [SOLID.wall, ['rubble', 'urn'], 0.12]], crumbs: ['rock', 'bush', 'bones'],
};

/**
 * In der Schmiede hinter dem Krater. Ein Werk in Reihenfolge der Arbeit: Hämmer, Löschgang, Gießhalle, Lager, Große Esse. Jede Halle hat ihren eigenen Belag.
 * Licht: nur Glut. Je tiefer im Werk, desto mehr davon.
 */
export const SMITH: Look = {
  base: SOLID.wall, floor: G.stone, swept: true, route: 'ortho', way: { half: 3.4, ground: G.stone, rough: 0, trail: G.tile, track: 1.6 },
  land(c, _p, at) { lake(c, at(34, 40), 26, SOLID.lava); lake(c, at(136, 128), 24, SOLID.lava); lake(c, at(82, 68), 7, SOLID.lava, 0.6); lake(c, at(84, 116), 8, SOLID.lava, 0.6); lake(c, at(128, 12), 12, SOLID.lava, 1); },
  shape: { _: square(0.95, 0.95, 0.24), S: blob(1) },
  rooms: {
    // Vor dem Tor liegt, was das Werk ausgespuckt hat
    S: ort('Das Werkstor', {
      floor: [[G.ash, -4, -2, 6, 6, 1.2, 0, 'rund'], [G.tile, 5.4, 4, 4.4, 2, 0.4, -Q / 2]],
      tall: [['chimney', -3.4, -7.6, 0, 1, 0], ['coal_heap', -7.8, -2.6, 0.3, 0.9, 0]],
      set: [['ore_cart', 2, -7, 0.9, 1, 2], ['crate', 5.6, -4.6, 0.3, 1, 3], ['rubble', -7.4, 2.6, 0.2], ['rock', -6.4, 5.2], ['barrel', 6.8, -2.8, 0, 1, 3]],
      more(_s, x) { posts(x, 7, 4, (t) => { t.put('chain_pillar', 0, 0, 0, { scale: 1.2, tall: true }); t.put('brazier', 0.2, -2.4, 0, { scale: 1.2 }); }); },
    }),
    // Drei Hämmer an der Rückwand, vor jedem ein Amboss, dazwischen das Räderwerk
    A: ort('Halle der Schwanzhämmer', {
      riss: [[SOLID.lava, 1, 5.8, 4.6, 1.5, 0.35, 0, 'rund']],
      view: 'karte', mark: [-1, 4.4],
      floor: [[G.dirt, 0, 1, 6, 5, 1, 0, 'rund'], [G.tile, -5.6, -5.6, 4.6, 2.8, 0.1], [G.tile, 8, -2.4, 2.6, 5, 0.1], [G.ember, -7.6, -3.4, 1.4, 0.8, 0.3], [G.ember, -3.6, -3.4, 1.4, 0.8, 0.3], [G.ember, 5.8, -5.4, 0.8, 1.4, 0.3], [G.ember, 5.8, 0.4, 0.8, 1.4, 0.3]],
      tall: [['trip_hammer', -7.6, -6, 0, 1.05, 1], ['trip_hammer', -3.6, -6, 0, 1.05, 0], ['trip_hammer', 8.4, -5.4, -Q, 1.05, 1], ['trip_hammer', 8.4, 0.4, -Q, 1.05, 0], ['gearwork', -5.6, -9.2, 0, 1, 1020], ['pillar', 9, -9, 0, 1]],
      set: [['anvil', -5.6, -2.8, 0.2], ['anvil', 5.4, -2.4, 1.4], ['weapon_rack', -9.8, 1, Q], ['brazier', 9.6, 3.8, 0, 1.2], ['coal_heap', 8.4, 6.6, 0, 0.8, 1], ['ore_cart', 5.8, 8, 0.2, 1, 0], ['barrel', -9.6, 4.6, 0, 1, 3], ['barrel', -8.8, 6.4], ['crate', -5.4, 9, 0.1, 1, 3]],
    }),
    // Eine Wasserrinne quer durch den Gang: Hier zischte jedes Werkstück
    B: ort('Der Löschgang', {
      riss: [[SOLID.water, 0, 0, 4.2, 1.7, 0.35, 0.785]],
      view: 'karte',
      floor: [[G.tile, 0, 0, 9, 9, 0.1], [G.shallow, -5.4, 0, 2, 8.6, 0.2], [G.shallow, 6, -4, 1.6, 4, 0.2]],
      tall: [['pipes', -8.4, -1.4, Q, 1, 1020], ['pipes', -8.4, 2.4, Q, 1, 1021]],
      set: [['bath_tub', -5.2, -0.6, Q, 1, 1021], ['bath_tub', -5.4, 4.8, Q, 1, 1020], ['barrel', 6.2, -7, 0, 1, 3], ['barrel', 6.4, -4.6], ['barrel', 6, -2.6, 0, 1, 1], ['weapon_rack', 8.2, 1.6, -Q], ['weapon_rack', 8.2, 4.8, -Q], ['brazier', 5, 7.4, 0, 1.1], ['crate', 7.4, 7.2, 0.3]],
    }),
    // Nur für die, die nachlegten
    K: ort('Die Ofenkammer', {
      floor: [[G.dirt, 0, 0, 7, 6, 0.8, 0, 'rund'], [G.ember, 3.8, -4, 2, 1, 0.4]],
      tall: [['chimney', 3.8, -5.6, 0, 1, 0]],
      set: [['coal_heap', -5, -3.6, 0.2, 0.95, 0], ['coal_heap', 0, -6.4, 0.8, 0.85, 1], ['ore_cart', -5.4, 1, 0.7, 1, 0], ['firewood', -2.6, -6.2, 0.1, 0.9, 1020], ['bunk', 6.4, 1.8, -0.8, 1, 0], ['bellows', 6.4, -3.2, -0.9, 1, 1020], ['urn', 5, 4.6]],
    }),
    // Zwei Gussrinnen laufen glühend in die Halle, dazwischen liegen die Formen in Reih und Glied
    C: ort('Die Gießhalle', {
      core: 2.8,
      riss: [[SOLID.lava, 0, 0.4, 2.9, 2.2, 0.35, 0, 'rund']],
      view: 'karte', mark: [1, -5.6],
      floor: [[G.tile, 0, 0, 12.4, 12.4, 0.1], ...[1.6, 4.2, 6.8, 9.4].map((f): Patch => [G.ember, -6, f, 2.2, 0.7, 0.1]), ...[4.4, 7, 9.6].map((f): Patch => [G.ember, 6.4, f, 2.2, 0.7, 0.1]), [G.stone, 0, 0, 2.6, 12, 0.2]],
      mass: [[SOLID.lava, -8.4, -3.4, 4.4, 1], [SOLID.lava, 9.4, -4.4, 4, 1]],
      tall: [['crane', -5, -6.8, 0.5, 1.5, 1], ['forge_ruin', 8.6, -8.6, -Q / 2, 1, 0]],
      set: [['crate', -2.9, 5.4, 0.1, 1, 2], ['crate', 9.4, 5.6, 0.1, 1, 1], ['anvil', 3.4, 3, 0.4], ['crate', 6, -10.4, 0.1, 1, 3], ['barrel', 11, -1.6, 0, 1, 3], ['weapon_rack', 11, 1.6, -Q], ['brazier', -10, 0.6, 0, 1.2], ['brazier', 10.6, 9.4, 0, 1.2], ['ore_cart', 2, 10.6, Q, 1, 0]],
    }),
    // Fertige Glieder, nach Größe sortiert. Dazwischen bleibt gerade ein Gang
    D: ort('Das Kettenlager', {
      riss: [[SOLID.void, 0, -4.8, 3.6, 1.6, 0.35, 0, 'rund']],
      view: 'karte',
      floor: [[G.tile, 0, 0, 2.6, 9, 0.1], [G.dirt, -6, 0, 3, 8, 0.6], [G.dirt, 6, 0, 3, 8, 0.6]],
      tall: [['chain_pillar', -8, -8, 0, 1.2], ['chain_pillar', 8, -8, 0, 1.2]],
      set: [['sun_link', -6.4, -4.2, 0, 0.9, 0], ['sun_link', -6.4, 2.4, 0.1, 0.9, 1], ['sun_link', 6.6, -4, 0, 0.9, 1], ['chain_link', 6.2, 5, 0.1, 1, 1021], ['chain_link', -5.8, 6.8, 0.1, 1, 1021], ['brazier', 4, -7.4, 0, 1.1], ['brazier', -3.8, 8.4, 0, 1.1], ['crate', 8, 7.6, 0.3, 1, 3]],
    }),
    // Das Herz des Werks: Alle Ketten der Halle laufen auf die Esse zu
    E: ort('Die Große Esse', {
      riss: [[SOLID.lava, -6.6, 5.6, 4, 1.3, 0.35, -0.7, 'rund'], [SOLID.lava, 6.6, 5.6, 4, 1.3, 0.35, 0.7, 'rund']],
      view: 'karte', core: 3.6,
      floor: [[G.tile, 0, 0, 12.4, 12.4, 0.1], [G.ember, 0, 0, 5.4, 5.4, 0.8, 0, 'rund'], [G.stone, 0, 0, 3.4, 3.4, 0, 0, 'rund']],
      tall: [['forge_ruin', 0, 0, Q / 2, 1.3, 0], ['chimney', -8.2, -3.4, 0, 1.1, 0], ['chimney', -6, -9, 0, 1, 0]],
      set: [['anvil', 5.4, 2, -0.5], ['anvil', -2, 5.6, 0.3], ['chain_pillar', 9.6, 5.6, 0, 1.1], ['chain_pillar', -5.6, 6.4, 0, 1.1], ['chain_pillar', -9, 9, 0, 1.2], ['weapon_rack', 11, -4, -Q], ['weapon_rack', 11, 0, -Q], ['brazier', 10.6, 4, 0, 1.2], ['coal_heap', 2, -9.4, 0.2, 0.9, 0], ['barrel', 9, 8, 0, 1, 3], ['crate', 6.4, 10.4, 0.2, 1, 3], ['ore_cart', 0.6, 10.6, Q, 1, 2]],
    }),
  },
  legs(c, p) {
    const at = (a: string, b: string, t: number, ...l: Piece[]) => amWeg(c, p, a, b, t, ...l);
    at('S', 'A', 0.5, ['chain_pillar', 3.4, 0, 0, 0.9], ['chain_pillar', -3.4, 0, 0, 0.9], ['crate', 3.3, 2, 0.2]); at('A', 'B', 0.3, ['brazier', 3.3, 0, 0, 1.1], ['ore_cart', -3.6, 1, 0.1, 1, 0]); at('A', 'B', 0.75, ['barrel', 3.3, 0, 0, 1, 3], ['barrel', -3.2, 0]);
    at('B', 'C', 0.4, ['chain_pillar', 3.4, 0, 0, 0.9], ['anvil', -3.2, 0.6, 0.3], ['crate', -3.4, 2.4, 0.1, 1, 1]); at('B', 'C', 0.85, ['brazier', 3.3, 0, 0, 1.1], ['brazier', -3.3, 0, 0, 1.1]);
    at('C', 'D', 0.5, ['chain_link', -3.8, 0, Q, 0.9, 1020], ['brazier', 3.2, 0, 0, 1.1]); at('D', 'E', 0.35, ['chain_pillar', 3.4, 0, 0, 1], ['chain_pillar', -3.4, 0, 0, 1]); at('D', 'E', 0.8, ['brazier', 3.3, 0, 0, 1.2], ['brazier', -3.3, 0, 0, 1.2]);
    at('B', 'K', 0.5, ['coal_heap', -3.4, 0, 0.3, 0.6, 1], ['lantern', 2.9, 0.4]);
  },
  rims: [[SOLID.wall, ['crate', 'rubble', 'barrel'], 0.1], [SOLID.ruin, ['rubble', 'pillar_broken'], 0.25], [SOLID.lava, ['obsidian'], 0.2]], crumbs: ['rock'],
};
