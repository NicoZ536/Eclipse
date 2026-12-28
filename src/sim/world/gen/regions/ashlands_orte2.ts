/** Handgesetzte Orte der Aschelande, zweiter Teil: Ende der Kette, Feuerring, Damm zum Krater. Aufbau: orte_kit.ts. */
import { exact } from '../../../../core/exact';
import { G, SOLID, arch, blob, court, hole, lake, posts, sdCircle, type Look } from './ashlands_kit';
import { amWeg, ort, type Piece, type Place } from './orte_kit';

const Q = Math.PI / 2;
/** Raum mit einem Loch in der Mitte: Der Ort bekommt den Abgrund vor allem anderen */
const ring = (name: string, core: number, o: Place) => { const m = ort(name, { ...o, core }), cut = hole(SOLID.void); return { ...m, shape: (x: Parameters<typeof cut>[0]) => { m.shape!(x); cut(x); } }; };
/** Kerzen und Pfähle am Rand des Lochs */
const saum = (r: number, n: number, every: (i: number) => Piece[0] | null): Piece[] => Array.from({ length: n }, (_, i) => i).flatMap((i): Piece[] => { const k = every(i), a = (i / n) * Math.PI * 2; return k ? [[k, Math.round(exact.cos(a) * r * 100) / 100, Math.round(exact.sin(a) * r * 100) / 100, 0, 0.9]] : []; });

/**
 * Am Ende der Sonnenkette. Die Kette hängt über einem Abgrund, und jeder Raum ist um eines ihrer Glieder gebaut: heben, abkühlen, zerreißen.
 * Licht: Die Glieder glühen, der Abgrund darunter ist schwarz.
 */
export const LINKS: Look = {
  base: SOLID.void, floor: G.stone, swept: true, route: 'straight', way: { half: 2.8, ground: G.tile, rough: 0, halves: { CD: 3.6 } },
  land(c, _p, at) { lake(c, at(30, 100), 24, SOLID.cliff, 4); lake(c, at(150, 20), 26, SOLID.cliff, 4); lake(c, at(14, 14), 16, SOLID.cliff, 3); lake(c, at(168, 62), 12, SOLID.cliff, 3); },
  shape: { _: (c, r, x, floor) => { c.tint(sdCircle(r.x, r.z, r.r + 1.6), r, r.r + 4, SOLID.cliff, 0.6); blob(0.35, 1.02, 1.02)(c, r, x, floor); }, S: blob(1.6) },
  rooms: {
    // Von hier aus läuft die Kette in den Abgrund hinunter
    S: ort('Der Kettenhang', {
      floor: [[G.dirt, 0, -5, 8, 3.4, 1.2, 0, 'rund'], [G.tile, 1, 5, 2.4, 5, 0.2, -0.15]],
      tall: [['sun_link', -4.6, -8.8, Q, 0.85, 1], ['sun_link', 1.6, -8.8, Q, 0.85, 0], ['chain_pillar', 7.8, -6, -0.4, 1.3]],
      set: [['chain_pillar', -8.6, -3.4, 0.4, 1], ['crate', -7, 2.4, 0.3, 1, 3], ['barrel', -7.8, 4.2, 0, 1, 3], ['anvil', 7.4, 1.6, 0.3], ['cage', -7.6, -1.4, 0.8], ['brazier', 5, 6.4, 0, 1.2], ['brazier', -2.6, 8, 0, 1.2]],
    }),
    // Das Loch, aus dem sie die Kette heben. Der Kran steht schon daneben
    A: ring('Das erste Glied', 4.2, {
      mark: [2.6, -8.2],
      floor: [[G.tile, 0, 0, 8, 8, 0.3, 0, 'rund'], [G.stone, 0, 0, 6, 6, 0.2, 0, 'rund']],
      tall: [['crane', -7.6, -3.4, 1.2, 1.4, 1]],
      set: [...saum(5.1, 12, (i) => (i % 3 === 1 ? null : 'candles')), ['chain_pillar', 8.6, -5.4, -0.6, 1.1], ['chain_pillar', -5.6, 8, 2.4, 1], ['chain_pillar', 7.2, 6.8, -2.4, 1], ['crate', -9.6, 1.4, 0.4, 1, 3], ['barrel', -8.8, 3.6, 0, 1, 3], ['brazier', 5.6, -8, 0, 1.2], ['brazier', 3, 9.4, 0, 1.1]],
    }),
    // Hier schliefen die, die an der Kette zogen. An der Wand stehen ihre Betten, daneben die Käfige
    B: ort('Lager der Kettenknechte', {
      riss: [[SOLID.void, 9.4, 3.4, 4.4, 4, 0.35, 0, 'rund'], [SOLID.void, -8.4, 7, 4, 3, 0.35, 0, 'rund']],
      floor: [[G.dirt, 1, -3, 9, 5, 1.2, 0, 'rund'], [G.wood, -1, -7.4, 5, 1.6, 0.2]],
      tall: [['bunk', -4.4, -7.4, 0, 1, 0], ['bunk', -1.6, -7.6, 0, 1, 1], ['bunk', 1.2, -7.5, 0, 1, 2]],
      set: [['campfire', 4.6, -4.4, 0, 0.9, 1], ['log', 6.8, -5.4, 0.6, 0.8, 0], ['cage', 8.6, -1.4, -0.7, 1.1], ['cage', 8.4, 1.6, -0.9, 1.1, 1], ['chain_pillar', 7, 5.2, -0.6, 1], ['long_table', -4.6, -3.8, 0.1, 0.9, 1], ['weapon_rack', 5.4, 7, -2.4], ['urn', -7, -6], ['skull_pile', -5.4, 5.8, 0, 0.9], ['crate', -6.8, 4.8, 0.3, 1, 1]],
    }),
    // Der Abgrund darunter leuchtet violett, das Glied ist noch heiß
    C: ring('Das zweite Glied', 3.4, {
      mark: [8.4, 0.4], open: [[G.stone, 8, 1, 7.4, 6.6, 0.5, 0, 'rund']],
      floor: [[G.corrupted, 0, 0, 8, 8, 1, 0, 'rund'], [G.ember, 0, 0, 5.8, 5.8, 0.6, 0, 'rund'], [G.shallow, 6.6, -5.8, 2, 1.4, 0.4, 0.6, 'rund']],
      set: [['bath_tub', 6, -7, 0.7, 0.9, 1021], ['barrel', 9, -4, 0, 1, 1], ['barrel', 4.8, -8, 0, 1, 3], ['chain_pillar', -8, -4.4, 0.6, 1.1], ['chain_pillar', 7, 7.6, -2.4, 1.1], ['rune_stone', -5.4, -7.4, 0.4], ['rune_stone', -9.4, -0.6, 1], ['obsidian', -8.8, 1.6, 0, 1.2], ['brazier', 13.4, 2.4, 0, 1.2]],
    }),
    // Hier riss die Kette zum ersten Mal: zwei halbe Glieder, und ein Stück Boden fehlt
    D: ort('Gerissene Stelle', {
      floor: [[G.dirt, -5, 0, 5, 7, 1.4, 0, 'rund']],
      mass: [[SOLID.void, 9.4, 4.4, 3.6, 3, 1, 0, 'rund'], [SOLID.void, -10.4, -7.6, 3, 2.4, 1, 0, 'rund']],
      tall: [['sun_link', -6.2, -1.6, 0.5, 1.1, 1], ['sun_link', -5.6, 7, 2.2, 0.9, 1]],
      set: [['rubble', -1.4, -6.2, 0.3], ['rubble', 5.4, 5.4, 1, 0.9], ['rubble', -8, 2.4, 0.4], ['chain_pillar', 7, 0.6, -0.9, 1], ['banner_torn', -3.4, -8.2, 0.1], ['obsidian', 0.6, -8.8, 0, 1.1], ['brazier', -3.6, -7, 0, 1.1], ['crate', -8.4, 5, 0.5, 1, 3]],
    }),
    // Schwarze Sonne im Boden, vier Anker, ein Stein mit den Namen der Schmiede
    E: ring('Das letzte Glied', 3.6, {
      mark: [-7, 3], open: [[G.stone, -6, 3.4, 7.4, 6.6, 0.5, 0, 'rund']],
      floor: [[G.tile, 0, 0, 9, 9, 0.3, 0, 'rund'], [G.ember, 0, 0, 5.4, 5.4, 0.5, 0, 'rund']],
      tall: [['monolith', -7.4, -5, 0.5, 1.4, 0]],
      set: [...saum(4.4, 10, (i) => (i % 2 ? 'candles' : null)), ['chain_pillar', 5.6, -8, -0.4, 1.2], ['chain_pillar', 7.6, 6.4, -2.2, 1.2], ['chain_pillar', -4.4, 8.8, 2.6, 1.2], ['brazier', -9.6, -2, 0, 1.2], ['brazier', 1.4, 9.6, 0, 1.2], ['urn', -5.4, -7.6, 0, 1.2], ['urn', -9.4, 5.6, 0, 1.2], ['skull_pile', 4.6, 8.8, 0, 0.9]],
    }),
    // Der erste Fels, der nicht schwankt. Wer es bis hier schaffte, baute eine Sperre
    X: ort('Fester Boden', {
      riss: [[SOLID.void, 6.4, 7, 5, 3, 0.35, 0, 'rund']],
      floor: [[G.dirt, 1, 0, 9, 8, 1.4, 0, 'rund'], [G.stone, -5, 0.6, 5, 2.4, 0.5]],
      tall: [['tower_ruin', 2.4, -8, 0, 0.95, 0], ['charred_tree', 8.6, -5, 0.4, 1.6, 0]],
      set: [['fence', -4.4, -4.6, 1.2, 1, 0], ['fence', -4.8, 5, 1.9, 1, 1], ['weapon_rack', -1.6, -6.2, 0.2], ['brazier', -2.4, -4.6, 0, 1.2], ['tent', 7.6, 1.4, -1, 0.9, 0], ['campfire', 5.2, 4.2, 0, 0.9, 1], ['log', 3.4, 6.4, 0.5, 0.8, 0], ['crate', 5.8, -4.4, 0.3, 1, 3], ['barrel', 7.4, -2.6, 0, 1, 3], ['banner_torn', -3.4, 7.6, 0.4], ['rubble', 0.2, 9, 0.5, 0.9]],
    }),
  },
  legs(c, p) {
    const at = (a: string, b: string, t: number, ...l: Piece[]) => amWeg(c, p, a, b, t, ...l);
    at('S', 'A', 0.4, ['chain_pillar', 3.4, 0, 0, 1], ['chain_pillar', -3.4, 0, 0, 1]); at('A', 'B', 0.5, ['brazier', 3.1, 0, 0, 1.1], ['chain_pillar', -3.4, 0, 0, 1]); at('B', 'C', 0.5, ['chain_pillar', 3.4, 0, 0, 1], ['brazier', -3.1, 0, 0, 1.1]);
    at('C', 'D', 0.5, ['chain_pillar', 3.4, 0, 0, 1], ['rubble', -3.4, 0.6, 0.4, 0.8]); at('D', 'E', 0.5, ['chain_pillar', 3.4, 0, 0, 1], ['chain_pillar', -3.4, 0, 0, 1]); at('E', 'X', 0.35, ['brazier', 3.1, 0, 0, 1.1]); at('E', 'X', 0.75, ['chain_pillar', 3.4, 0, 0, 1], ['chain_pillar', -3.4, 0, 0, 1]);
  },
  rims: [[SOLID.cliff, ['rock', 'obsidian', 'rock_large'], 0.35], [SOLID.void, ['rock', 'obsidian'], 0.1]], crumbs: ['rock', 'rubble'],
};

/**
 * Auf dem Feuerring am Krater. Eine Sichel um den Lavasee: Rechts vom Weg glüht es immer, links stehen die Hochöfen.
 * Licht: Von Ofen zu Ofen sieht man den nächsten Schein.
 */
export const FIRES: Look = {
  base: SOLID.cliff, floor: G.ash, way: { half: 4, ground: G.stone, rough: 0.6, trail: G.path },
  land(c, _p, at) { lake(c, at(86, 98), 46, SOLID.lava, 3); lake(c, at(86, 126), 30, SOLID.lava, 3); lake(c, at(54, 12), 14, SOLID.wall, 1); lake(c, at(8, 40), 10, SOLID.wall, 1); },
  shape: { _: blob(1.4, 1.08, 1) },
  rooms: {
    S: ort('Aufstieg zum Krater', {
      floor: [[G.dirt, -4, 1, 6, 5, 1.4, 0, 'rund'], [G.stone, 4.4, -3.4, 5, 2.2, 0.6, 0.6]],
      tall: [['monolith', -3.4, -7.4, 0.2, 1.4, 1]],
      set: [['brazier', -5.8, -6.4, 0, 1.2], ['brazier', -0.8, -7.4, 0, 1.2], ['cart', -7.8, 0.4, 0.7, 1, 1], ['weapon_rack', -6.4, 4, 1.8], ['banner_torn', 6.4, 1.6, -0.4], ['gravestone', 5.4, 5.4, -0.4], ['gravestone', 7, 4, -0.5], ['skull_pile', -1.4, 7.4], ['obsidian', 8, 0, 0, 1.2]],
    }),
    // Vor dem Ofen liegt der Kohlenplatz, die Loren kamen von rechts
    A: ort('Der westliche Hochofen', {
      core: 2.8,
      riss: [[SOLID.lava, 0.2, 0.4, 3.2, 2, 0.35, 0.2, 'rund']],
      mark: [3.4, -5.6],
      floor: [[G.tile, 0, -5, 8, 4, 0.3], [G.dirt, -5, -1.4, 4, 3, 1, 0, 'rund'], [G.ember, -1.4, -4.4, 2.6, 1.2, 0.6, 0, 'rund']],
      mass: [[SOLID.lava, 7.6, 9.4, 4, 2.2, 0.6, 0.4, 'rund']],
      tall: [['chimney', -1.4, -7.4, 0, 1.35, 0], ['chimney', -5.4, -7.8, 0, 1, 1], ['pillar', 7.4, -6.4, 0, 1]],
      set: [['coal_heap', -8.6, -1.4, 0.4, 0.9, 0], ['ore_cart', -5.2, -3.2, 1.2, 1, 0], ['rail_track', 6.4, -3.4, Q - 0.2], ['ore_cart', 8.6, -2.8, Q - 0.2, 1, 2], ['bellows', 1.6, -8, -0.9, 1, 1020], ['crate', 6.4, 5, 0.3, 1, 3], ['chain_pillar', 3.4, 8, -0.4, 1], ['chain_pillar', 9.4, 5, -0.4, 1], ['barrel', -8.4, 3, 0, 1, 3]],
    }),
    // Hier kippten sie die Schlacke den Hang hinunter; es zischt noch
    B: ort('Schlackenhang', {
      riss: [[SOLID.lava, 0, -6.9, 1.4, 4.4, 0.35, 0, 'rund'], [SOLID.lava, 0.6, 7.4, 1.5, 4.4, 0.35, 0, 'rund']],
      floor: [[G.dirt, 0, -4, 9, 3.4, 1.6, 0, 'rund'], [G.ember, -4, -5, 2.2, 1.2, 0.8, 0, 'rund'], [G.ember, 4.6, 5.6, 2, 1.2, 0.8, 0, 'rund']],
      mass: [[SOLID.lava, 1, -7.8, 1.2, 3, 0.4, 0.4, 'rund'], [SOLID.lava, -1, 9, 3.6, 1.6, 0.6, 0, 'rund']],
      tall: [['coal_heap', -4.6, -8, 0, 1.25, 1], ['coal_heap', 5.4, -7, 0.6, 1.15, 0]],
      set: [['ore_cart', -7.6, -5, 0.8, 1, 1], ['ore_cart', 0.6, -4.4, 2, 1, 1], ['lava_vent', -4, -4.8, 0, 1, 0], ['lava_vent', 4.6, 5.8, 0, 0.9, 1], ['rock_large', 8.8, -3.4, 0.4, 0.8], ['obsidian', -6.6, 4.8, 0, 1.3], ['obsidian', -4.6, 6.6, 0, 1], ['obsidian', 6.8, 4.4, 0, 1.2], ['rubble', -8.4, 2.2, 0.2]],
    }),
    // Der Wasserturm leckt: der einzige kühle Fleck am ganzen Krater
    C: ort('Der Hochofen am Wasserturm', {
      riss: [[SOLID.water, -4.6, 4.4, 3.6, 2.2, 0.35, 0.2, 'rund']],
      mark: [2.4, -5],
      floor: [[G.tile, 1, -4.6, 8, 4, 0.3], [G.shallow, 7.4, 0, 3, 3.4, 0.6, 0, 'rund']],
      tall: [['tower_ruin', 6.6, -6.8, 0, 1.05, 0], ['chimney', 1, -8.6, 0, 1.15, 0], ['pipes', 9.6, -3, -1, 1, 1021]],
      set: [['well', 7.8, 0.4, -0.6, 1, 0], ['bath_tub', 9.2, 3.4, -0.7, 1, 1020], ['barrel', 6, 4, 0, 1, 1], ['barrel', 7.2, 5, 0, 1, 3], ['coal_heap', -6.4, 6, 0.3, 0.8, 0], ['ore_cart', -8, 2.4, 0.6, 1, 0], ['chain_pillar', -4, 8, 0.4, 1], ['brazier', -8.6, -1, 0, 1.1], ['crate', 9.4, -3, 0.2, 1, 3]],
    }),
    // Ein Rastplatz zwischen warmen Schloten: Hier trocknete die Wache ihre Stiefel
    D: ort('Schlotpfad', {
      riss: [[SOLID.lava, 7.6, 0, 2.8, 5, 0.35, 0, 'rund'], [SOLID.cliff, -9.6, 1, 3, 4, 0.35, 0, 'rund']],
      floor: [[G.dirt, 0, 0, 7, 6, 1.4, 0, 'rund'], [G.ember, 7.4, -1.4, 2, 3, 0.9, 0, 'rund']],
      tall: [['tent', -7.4, -3, 0.9, 0.95, 0], ['obsidian', 4, -8.2, 0, 1.6]],
      set: [['lava_vent', 7.6, -3.2, 0, 1.1, 0], ['lava_vent', 8.2, 0.6, 0, 0.9, 1], ['lava_vent', 6.2, 3.6, 0, 0.8, 2], ['rock_large', 9.8, -1.4, 0, 0.8], ['weapon_rack', -8, 1.4, 1.3], ['crate', -6.6, 3.8, 0.4, 1, 3], ['barrel', -5.4, 5.6, 0, 1, 3], ['table', 5.4, -5.8, -0.4, 1, 1], ['obsidian', 5.6, 7, 0, 1.2]],
    }),
    // Drei Öfen im Halbkreis, in der Mitte die schwarze Sonne: der Platz des Heizers
    E: ort('Der letzte Hochofen', {
      riss: [[SOLID.lava, -10.6, 6.4, 5, 4, 0.35, 0, 'rund'], [SOLID.lava, 10.6, 6.4, 5, 4, 0.35, 0, 'rund']],
      mark: [-1.6, 6.8],
      floor: [[G.tile, 0, 0, 10.4, 10.4, 0.4, 0, 'rund'], [G.ash, 0, 0, 7.8, 7.8, 0.4, 0, 'rund'], [G.tile, 0, 0, 4.6, 4.6, 0.2, 0, 'rund'], [G.ember, -7, -3, 2, 1.6, 0.5, 0, 'rund'], [G.ember, 8.4, -2, 1.8, 1.6, 0.5, 0, 'rund']],
      tall: [['chimney', -7.8, -5, 0.5, 1.35, 0], ['chimney', -10.4, 0.4, 0.9, 1.15, 0], ['chimney', 9, -4.2, -0.5, 1.35, 0]],
      set: [['coal_heap', -8.4, 4.4, 0.2, 1, 0], ['coal_heap', 10, 0.6, 0.4, 0.95, 1], ['ore_cart', 7.2, 3.8, -0.8, 1, 0], ['chain_pillar', -4.6, 9.4, 0.3, 1], ['chain_pillar', 4.6, 9.6, -0.3, 1], ['brazier', 8, 7.2, 0, 1.2], ['weapon_rack', -8, 7, 2.2], ['banner_torn', -5, -7.4, 0.3], ['banner_torn', 6.6, -7.6, -0.3], ['anvil', 5.6, 5.4, 0.4]],
    }),
  },
  legs(c, p) {
    const at = (a: string, b: string, t: number, ...l: Piece[]) => amWeg(c, p, a, b, t, ...l);
    at('S', 'A', 0.4, ['obsidian', -4, 0, 0, 1.2], ['chain_pillar', 4, 1, 0, 1]); at('S', 'A', 0.85, ['brazier', -3.8, 0, 0, 1.2], ['banner_torn', 3.8, 0, 0]); at('A', 'B', 0.35, ['ore_cart', -3.8, 0, 0.1, 1, 0], ['chain_pillar', 4, 0, 0, 1]); at('A', 'B', 0.75, ['rubble', -3.9, 0, 0.3], ['lava_vent', 3.8, 0, 0, 0.7, 0]);
    at('B', 'C', 0.4, ['chain_pillar', 4, 0, 0, 1], ['crate', -3.8, 0.4, 0.3, 1, 3]); at('B', 'C', 0.8, ['brazier', -3.8, 0, 0, 1.2], ['barrel', 3.7, 0, 0, 1, 3]); at('C', 'D', 0.4, ['chain_pillar', 4, 0, 0, 1], ['fence', -4.2, 0, Q]); at('D', 'E', 0.3, ['obsidian', 4, 0, 0, 1.2], ['rock_large', -4.6, 0, 0, 0.7]); at('D', 'E', 0.8, ['brazier', 3.8, 0, 0, 1.2], ['brazier', -3.8, 0, 0, 1.2]);
  },
  rims: [[SOLID.cliff, ['rock', 'rock_large', 'obsidian'], 0.4], [SOLID.lava, ['obsidian', 'rock'], 0.25]],
};

/** Erstarrte, alle auf der Flucht vom Krater */
const fliehende = (l: [number, number][]): Piece[] => l.map(([r, f], i) => ['statue', r, f, ((i * 7) % 5) * 0.12 - 0.24, 0.62 + (i % 3) * 0.04, [0, 2, 1][i % 3]!]);
/**
 * Auf dem Damm zum Krater. Eine Prachtstraße geradewegs auf Karhaz zu; an drei Toren erzählt er, wer er war: die Sonne, die Kette, die Asche.
 * Licht: Lava von beiden Seiten, vorn immer das nächste Tor.
 */
export const KARHAZ: Look = {
  base: SOLID.lava, floor: G.tile, swept: true, route: 'straight', way: { half: 4.2, ground: G.tile, rough: 0, trail: G.path, track: 1.8 },
  land(c, p, at) { lake(c, at(158, 158), 34, SOLID.cliff, 4); lake(c, at(22, 142), 34, SOLID.cliff, 5); lake(c, at(150, 26), 34, SOLID.cliff, 5); for (const k of ['A', 'B', 'C']) { const r = p.byKey[k]!; c.tint(sdCircle(r.x, r.z, r.r + 3), r, r.r + 6, SOLID.wall, 0.3); } },
  shape: { _: court(0.96, 0.96, 0.4), S: blob(1.8), K: blob(1) },
  rooms: {
    // Das Heer, das vor den Helden kam, ist nur bis ans Ufer gelangt
    S: ort('Das Ufer', {
      floor: [[G.dirt, 0, 2, 8, 6, 1.4, 0, 'rund'], [G.path, 0, -5, 2.6, 5, 0.3]],
      tall: [['charred_tree', -8.4, -4.4, 0.4, 1.7, 0], ['tent', -9.2, 1.6, 1.1, 0.85, 1]],
      set: [['banner_torn', -5.4, -5.4, 0.1], ['banner_torn', 5.6, -5.6, -0.1], ['weapon_rack', 7.6, -2, -0.9], ['weapon_rack', 7.4, 1.4, -1.2], ['cart', 6.6, 5, 2.4, 1, 1], ['skull_pile', -5.4, 5.8], ['gravestone', -4, 7.6, 0.2], ['gravestone', -2.2, 8.4, 0.1]],
      more(_s, x) { posts(x, 8.2, 3.6, (t) => t.put('brazier', 0, 0, 0, { scale: 1.3 })); arch(x, 9.4, 1.7); },
    }),
    // Zuerst zeigt er sich, wie er war: ein König im Licht
    A: ort('Das Tor der Sonne', {
      riss: [[SOLID.lava, -6.8, 3, 2.4, 1.8, 0.35, 0, 'rund'], [SOLID.lava, 6.8, 3, 2.4, 1.8, 0.35, 0, 'rund']],
      floor: [[G.stone, 0, 0, 10, 10, 0.2, Q / 2], [G.tile, 0, 0, 5.6, 5.6, 0.1, 0, 'rund'], [G.path, 0, 0, 3.4, 3.4, 0.1, 0, 'rund']],
      tall: [['statue_giant', -7.8, -3, 0.5, 0.8, 0], ['pillar', -4.6, -8, 0, 1.1], ['pillar', 4, -8.4, 0, 1.1]],
      set: [['urn', -5.8, -4.6, 0, 1.4], ['candles', -5.4, -1.6], ['candles', -6.4, 0.2], ['urn', -8.2, 1.4, 0, 1.4], ['banner', 6.6, 3, -0.6], ['banner', 5, 5.4, -0.6], ['statue', 7.8, 1.2, -1, 1.3, 0], ['statue_broken', -5.4, 6.4, 0.6, 1.2, 1], ['brazier', 3.2, 8, 0, 1.2], ['brazier', -8.4, 4.4, 0, 1.2]],
      more(_s, x) { posts(x, 10, 5.4, (s, k) => s.put('statue', 0, 0, Math.PI, { scale: 1.6, variant: k > 0 ? 0 : 2 })); arch(x, 11.6, 1.8); },
    }),
    K: ort('Windschatten der Mauer', {
      floor: [[G.dirt, 0, 0, 6, 5, 1, 0, 'rund']],
      tall: [['tent', 3.4, -6.4, -0.3, 0.9, 0]],
      set: [['cart', -4.4, -4.6, 0.8, 1, 0], ['barrel', 6, -1.6, 0, 1, 3], ['crate', 6, 1, 0.3, 1, 3], ['weapon_rack', 0, -7, 0], ['sacks', 5, 3.4, 0.4], ['pillar_broken', -1.4, 6.6, 0.3, 0.9, 1]],
    }),
    // Dann die Kette: Sie liegt quer über den Hof, man steigt über ihren Schatten
    B: ort('Das Tor der Kette', {
      core: 2.8,
      riss: [[SOLID.lava, 0, 0, 2, 2.8, 0.35, 0, 'rund']],
      floor: [[G.stone, 0, 0, 10, 10, 0.2, Q / 2], [G.ember, -7, 0, 3, 1.6, 0.5, 0, 'rund'], [G.ember, 7, 0, 3, 1.6, 0.5, 0, 'rund']],
      tall: [['sun_link', -7, -0.6, Q, 1.15, 0], ['sun_link', 7, 0.4, Q, 1.15, 1], ['chain_pillar', -4.6, -7, 0.4, 1.3], ['chain_pillar', 4.6, -7, -0.4, 1.3]],
      set: [['chain_pillar', -5.4, 6.4, 0.6, 1], ['chain_pillar', 5.4, 6.4, -0.6, 1], ['anvil', -4.8, 3, 0.4], ['anvil', 4.6, -3.4, -0.3], ['brazier', -7.6, -4.4, 0, 1.2], ['brazier', 7.8, -3.6, 0, 1.2], ['weapon_rack', -8, 4, 1.4], ['cage', 7.6, 4.4, -0.8]],
      more(_s, x) { posts(x, 10, 5.4, (s) => s.put('chain_pillar', 0, 0, 0, { scale: 1.5 })); arch(x, 11.6, 1.8); },
    }),
    // Zuletzt die Asche. Diese Leute wollten hinaus, als er die Sonne anband
    C: ort('Das Tor der Asche', {
      riss: [[SOLID.lava, -9.8, 3, 3.4, 4, 0.35, 0, 'rund'], [SOLID.lava, 9.8, -3, 3.4, 4, 0.35, 0, 'rund']],
      floor: [[G.ash, 0, 0, 10, 10, 1, Q / 2], [G.path, 0, 0, 2.2, 11, 0.8]],
      tall: [...fliehende([[-3.6, -5], [-5.2, -3], [-3.8, -1.2], [-6.6, -0.4], [-4.6, 2], [-7.2, 2.8], [-3.6, 4.6], [3.8, -5.4], [5.4, -3.6], [3.8, -1.8], [6.8, -1.2], [4.8, 1.2], [3.6, 3.8], [6.6, 3.2]]), ['pillar', -7.6, -4.6, 0, 1.1]],
      set: [['urn', -5.6, 5.8, 0, 1.2], ['urn', 5.2, 5.8, 0, 1.2], ['crate', -2.9, 7.4, 0.4], ['sacks', 5.8, 7, 0.3], ['candles', -8.2, 0.8], ['candles', 8.2, 1], ['pillar_broken', 8.2, -4, 0.3, 1.1, 1]],
      more(_s, x) { posts(x, 10, 5.4, (s, k) => s.put('statue', 0, 0, Math.PI, { scale: 1.6, variant: k > 0 ? 1 : 0 })); arch(x, 11.6, 1.8, 'arch_broken'); },
    }),
  },
  legs(c, p) {
    const at = (a: string, b: string, t: number, ...l: Piece[]) => amWeg(c, p, a, b, t, ...l);
    for (const [a, b] of [['S', 'A'], ['A', 'B'], ['B', 'C']] as const) { at(a, b, 0.3, ['brazier', 3.7, 0, 0, 1.2], ['brazier', -3.7, 0, 0, 1.2]); at(a, b, 0.75, ['statue', 4.1, 0, -Q, 1, a === 'S' ? 0 : 1], ['statue_broken', -4.2, 0, Q, 1, 0]); }
    for (const [t, k] of [[0.15, 0], [0.4, 1], [0.65, 0], [0.88, 1]] as const) at('C', 'X', t, [k ? 'brazier' : 'statue', 3.9, 0, -Q, k ? 1.2 : 1, 0], [k ? 'brazier' : 'statue', -3.9, 0, Q, k ? 1.2 : 1, 2]);
    at('A', 'K', 0.5, ['pillar_broken', 3, 0, 0.2, 0.9, 0], ['urn', -2.8, 0.6, 0, 1.2]);
  },
  rims: [[SOLID.cliff, ['rock', 'charred_tree', 'rock_large'], 0.4], [SOLID.wall, ['rubble', 'urn'], 0.12], [SOLID.ruin, ['rubble'], 0.2]], crumbs: ['rock', 'bones'],
};
