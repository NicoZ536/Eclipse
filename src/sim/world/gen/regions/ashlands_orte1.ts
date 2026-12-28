/** Handgesetzte Orte der Aschelande, erster Teil. Aufbau: orte_kit.ts. In `weg` liegt rechts bei Wegen nach Osten hinten im Bild. */
import { F, G, SOLID, arch, band, blob, court, lake, posts, type Look } from './ashlands_kit';
import { amWeg, ort, type Piece } from './orte_kit';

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
        ['fence', -9.4, 1.8, 0.9], ['fence', -7.4, 4.5, 0.75], ['lantern', 6.4, -2.4, 0, 1.1, 0], ['lantern', 8.6, 6, 0, 1.1, 0], ['bones', -2, 5.4, 0.6], ['skull_pile', -8.6, -0.6, 0, 0.8]],
    }),
    // Der Käfig steht im Lichtkreis der Wache, das Zollhaus dahinter, gegenüber die beschlagnahmte Ladung
    A: ort('Der erste Schlagbaum', {
      view: 'weg', mark: [5.4, -5],
      floor: [[G.stone, 5.4, 1, 5.4, 11, 0.5], [G.tile, 8, 5.4, 3, 4, 0.3], [G.ash, -7, -2, 3, 7, 1.2]],
      tall: [['house_ruin', 8.6, 5.6, -Q, 0.95, 0], ['banner', 3.6, 11.6, 0], ['banner', -3.6, 11.6, 0]],
      set: [['table', 4.6, 3.2, -Q + 0.1], ['brazier', 4.4, 8.8, 0, 1.2], ['weapon_rack', 9, -0.6, -Q], ['weapon_rack', 9, -9, -Q], ['log', 8.6, -4.4, 0.1, 0.8, 0], ['toll_bar', 4.4, 11.4, 0, 0.9, 0], ['toll_bar', -4, 9.4, Math.PI, 1, 1],
        ...stapel(-7.8, -8), ...stapel(-7.4, -2.6), ...stapel(-8, 3), ['barrel', -5.4, 1, 0], ['barrel', -5.6, 2.1, 1], ['brazier', -4.4, -9.6, 0, 1.1], ['urn', 6.4, 2.8], ['bones', -3.4, 6.6, 1]],
    }),
    // Zwei Wagen stehen quer: Man schlängelt sich hindurch und hat überall Deckung
    B: ort('Die wartenden Wagen', {
      view: 'weg',
      floor: [[G.stone, 0, 0, 3.4, 14, 0.6], [G.ash, 7, -4, 2.6, 5, 1.2, 0, 'rund'], [G.ash, -7, 5, 2.4, 5, 1.2, 0, 'rund']],
      set: [['cart', 4.6, -9, 0.1, 1.1, 1], ['cart', 5.2, -3.6, -0.15, 1.1, 0], ['cart', 5, 2.4, 0.6, 1.1, 1], ['cart', 4.8, 8.6, 0.05, 1.1, 0], ['cart', -4.6, -6, 0.1, 1.1, 0], ['cart', -5.4, 0.6, -0.5, 1.1, 1], ['cart', -4.8, 7, 0.1, 1.1, 0],
        ['crate', 7.6, 2.8, 0.4, 1, 3], ['sacks', 7.4, 0.8, 0.8], ['sacks', -7.2, 2.6, 0.2], ['barrel', -7.6, -1.2, 0, 1, 3], ['crate', -7.2, -7.6, 0.2, 1, 2], ['log', 7.8, -6.2, 0.2, 0.8, 0], ['campfire', 7.6, -8.2, 0, 0.8, 1], ['bones', 2.9, -0.6, 0.4], ['bones', -3, 3.8, 2], ['skull_pile', 8, 5.4], ['lantern', -7.8, 8.4, 0, 1.1, 0], ['lantern', 7.8, 10, 0, 1.1, 0]],
    }),
    // Ein Haus ohne Dach: Fliesen, Zähltische, Regale voller Listen
    K: ort('Das Zählhaus', {
      tall: [['bookshelf', 0.6, -6, 0, 1, 1], ['bookshelf', 2.8, -6, 0, 1, 0], ['bookshelf', 5, -5.8, 0, 1, 0]],
      floor: [[G.tile, 0, -1, 6.6, 5.6, 0.1], [G.wood, 0, -4.4, 5, 1.6, 0.2]],
      set: [['table', -5.6, -1.6, 0.4, 1, 0], ['table', 5.6, -1.8, -0.4, 1, 1], ['candles', -4.2, -4.4], ['candles', 4.4, -5], ['pillar_broken', -7, 3.4, 0.3, 1, 2], ['pillar', 7, -4.4, 0, 0.9], ['crate', 6.8, 0.6, 0.3], ['urn', 5.9, 1.8], ['rubble', -6.6, 1, 0.4]],
      more(s) { F.wallRow(s, -7, 7, -7.6, 0.1, true); },
    }),
    // Der Kran hob die Käfige von den Wagen; einer hängt noch, zwischen den Stapeln führen Gassen hindurch
    C: ort('Der Kranhof', {
      view: 'weg', mark: [5.8, 5.4],
      floor: [[G.tile, 5.2, 0, 5, 12, 0.4], [G.stone, -5, 2, 3, 9, 0.8]],
      tall: [['crane', 7.6, 0.2, -Q, 1.5, 0]],
      set: [['cage', 4.4, -3.4, 0.2, 1.1, 1], ['cage', 5.6, -7, -0.3], ['cage', 7.6, -8.4, 0.2], ['brazier', 9, -5.4, 0, 1.2], ['brazier', 3.8, 9.8, 0, 1.2], ['weapon_rack', 9.4, 7.4, -Q],
        ...stapel(-6.8, -7), ...stapel(-8.6, -3.4), ...stapel(-7, 3.2), ['chain_pillar', -4.6, 0.4, 0, 0.9], ['barrel', -5, 7.6, 0, 1, 3], ['crate', -7.8, 8.6, 0.5, 1, 3], ['bones', 6.4, -5], ['rubble', 8.8, 9.6, 0.4, 0.9]],
    }),
    // Enge Stelle: Von beiden Mauern konnte man auf die Straße schießen. Zwei Bollwerke stehen versetzt.
    D: ort('Zwischen den Mauern', {
      view: 'weg',
      floor: [[G.stone, 0, 0, 5, 13, 0.4], [G.ash, 5, -5, 3, 4, 1, 0, 'rund']],
      mass: [[SOLID.wall, -7.4, -5.6, 2.8, 1.4], [SOLID.ruin, 7.4, 4.4, 2.8, 1.4]],
      set: [['brazier', -4.4, -3.2, 0, 1.2], ['brazier', 4.4, 6.8, 0, 1.2], ['weapon_rack', -8, 0, Q], ['weapon_rack', -8, 3, Q], ['banner', -4.2, -7.4, Q], ['banner_torn', -8.2, 6.4, Q], ['crate', -7, 9, 0.2, 1, 3], ['barrel', 6.6, -2, 0, 1, 3], ['crate', 7.6, 0.4, 0.4], ['rubble', 6.4, 8, 0.3], ['bones', 3.8, 1], ['skull_pile', 6.6, -6], ['log', 7, -8, 0.6, 0.8, 1]],
    }),
    // Der Torplatz: Pflaster bis an die Mauer, links und rechts die Türme, der letzte Käfig im Feuerschein
    E: ort('Das alte Zolltor', {
      view: 'bild', mark: [2.6, -6.6],
      floor: [[G.tile, 0, 0, 9, 8, 0.4], [G.stone, 0, 0, 4.4, 4, 0.5, 0, 'rund']],
      set: [['statue', -1.6, -8.6, 0, 1.4, 0], ['statue', 6.8, -8.2, 0, 1.4, 0], ['brazier', 5, -8.2, 0, 1.2], ['chain_pillar', 8.8, -4.6, 0.3, 1], ['weapon_rack', 9, -1.6, -0.9], ['crate', 9.4, 1.4, 0.3, 1, 3], ['barrel', 7.8, 3.8, 0.4, 1, 3], ['bones', -4, 4.6], ['cart', 6.6, 6.4, 2.4, 1, 1], ['rubble', -1, 8.6, 0.2]],
      more(_s, x) { posts(x, 12.4, 6.6, (t) => { t.put('tower_ruin', 0, 0, 0, { scale: 1.15, inSolid: true, tall: true }); }); arch(x, 8.6, 1.9); posts(x, 6.2, 4.8, (t) => { t.put('brazier', 0, 0, 0, { scale: 1.3 }); t.put('banner', 0.2, 2, 0); }); },
    }),
    // Hinter dem Tor liegt das Land offen: ein Rundblick über den Lavasee, davor das Standbild des Herrn, dem der Zoll gehörte
    X: ort('Hinter dem Tor', {
      floor: [[G.stone, 1, 0, 8, 3, 0.8, -0.5], [G.tile, -2.4, -6, 4, 3, 0.4], [G.ash, 5, 5, 4, 3, 1.4, 0, 'rund']],
      tall: [['statue_giant', -2.4, -6.6, 0.1, 0.95, 0]],
      set: [['urn', -5.8, -5.4], ['urn', 1.2, -5.4], ['candles', -5.6, -3.8], ['candles', 1, -3.8], ['fire_bowl', 5, -5.6, 0, 0.7, 0], ['banner_torn', -6.6, -7.6, 0.1], ['gravestone', -8.4, -3.2, 0.5], ['gravestone', -8.9, -1.2, 0.6], ['gravestone', -8.8, 0.8, 0.7], ['bridge_rail', -6, 6.6, 0.7], ['bridge_rail', -3, 8.6, 0.4], ['statue_broken', 7.4, -1.6, -0.7, 1.2, 1], ['pillar_broken', 5.6, 6.6, 0.4, 1, 1], ['banner_torn', -5.6, 4, 0.5], ['skull_pile', -1.6, 6.4], ['rock', 8.6, 3], ['rock_large', 9.4, -2.6, 0, 0.8], ['bones', 6, 5.4]],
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
