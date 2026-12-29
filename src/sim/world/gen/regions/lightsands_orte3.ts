/** Handgesetzte Orte der Wüste, dritter Teil: die sieben Dörfer, die Linsenmauer, der tiefe Brunnen, die versandete Stadt. Aufbau: orte_kit.ts; was für jeden Raum der Wüste gilt: lightsands_kit.ts. */
import { G, L, SOLID, arch, bowl, court, lake, raum, square, sunSpot, type SandLook } from './lightsands_kit';
import { stapel, wege } from './lightsands_orte1';

const Q = Math.PI / 2, E = Math.PI / 4;

/** Licht für sieben Dörfer. Weber, Fischer, Bauern: Jeder Platz zeigt, womit man hier lebte. Licht: Kerzen in den Höfen, dann der große Spiegel. */
export const VILLAGE: SandLook = {
  land(c) { lake(c, { x: 76, z: 56 }, 20, SOLID.ruin, 2.4); lake(c, { x: 74, z: 58 }, 11, SOLID.cliff, 2); lake(c, { x: 144, z: 76 }, 9, SOLID.cliff, 2); },
  rooms: {
    // Sieben Namen stehen auf dem Stein, sechs davon hat der Sand gefressen
    S: raum('Der letzte Wegweiser zum Dorf', {
      umriss: [[0, -1, 10.4, 7.6, 0, 'rund'], [-1, 4, 8, 5, 0, 'rund']],
      floor: [[G.path, -1, 1, 3, 8, 1.2, 0.2], [G.slab, 2.4, -5.8, 3.4, 2, 0.6]],
      tall: [['obelisk', 2.4, -6.6, 0, 1.05, 0], ['dead_palm', 8.6, -2.4, 0.4, 1.4, 0], ['brass_lamp', 5.6, 5.6, 0, 1.1, 0]],
      set: [['fence', -6, -5.4, 0.5, 1, 0], ['fence', -8.6, -3, 1, 1, 1], ['cart', 8.4, 2.6, -0.8, 1, 0], ['candles', 0.8, -6.6], ['urn', 4.4, -6.2, 0, 1.2], ['garden_bench', -8, 1.6, 1.3, 1, 0]],
    }),
    // Auf dem Webstuhl hängt noch das halbe Tuch, daneben die Wäsche von vor hundert Jahren
    A: raum('Das Dorf der Weber', {
      umriss: [[0, 0, 13, 9.4, 0, 'rund'], [0, 0, 10, 9.6, 0.5]],
      floor: [[G.path, 0, 0, 7, 5.4, 1.2, 0, 'rund'], [G.wood, 8, 0.4, 3, 3.6, 0.2, 0.1], [G.slab, -6, -5, 4, 2.6, 0.6]],
      tall: [['house_ruin', -6.4, -6.6, 0.3, 0.72, 0], ['cloth_line', -7.4, 4.4, 0.8, 1, 0], ['cloth_line', 8.6, -3.8, -0.4, 1, 2]],
      set: [['loom', 7.4, -0.6, -0.5, 1.15, 0], ['loom', 9.2, 3, -0.9, 1.15, 1], ['urn', 6.2, 2.6, 0, 1.2], ['urn', 6.8, 4.6, 0, 1], ['garden_bench', -8.6, -2.6, 1, 1, 0], ['bath_tub', -5.4, 6.8, 0.3, 0.9, 0], ['sacks', 9.8, 5.6, 0.4]],
    }, { mark: sunSpot, stones: 2 }),
    // Das Gatter ist zu, die Hühner sind weg. Die Schaukel quietscht noch
    K: raum('Der leere Hühnerhof', {
      umriss: [[-1, 0, 8.6, 6.8, 0, 'rund']],
      floor: [[G.dirt, -1.4, 1.4, 5.4, 4, 0.8, 0, 'rund'], [G.path, -4, -3, 3, 2, 0.6, 0, 'rund']],
      tall: [['swing', -5.4, -2.4, 0.5, 1.1, 0]],
      set: [['fence', -6, 3.8, 0.9, 1, 0], ['fence', -3.2, 5.8, 0.2, 1, 1], ['fence', 0.4, 5.8, -0.1, 1, 0], ['fence', 3.8, 4.6, -0.6, 1, 1], ['haystack', 5, 1.6, -0.6, 0.8, 0], ['urn', 1.4, 3.6, 0, 1], ['log', -2.4, 2.6, 0.4, 0.7, 0], ['straw_mat', -0.4, 3.4, 0.4, 0.4]],
    }),
    // Der Steg ragt über Lehm. Nur das Boot wartet noch
    B: raum('Am trockenen Teich', {
      umriss: [[0, 0, 10.6, 8.4, 0.1, 'rund'], [4, -2, 7, 6, 0, 'rund']],
      floor: [[G.dirt, 0.6, 0, 7.4, 5.6, 0.8, 0.1, 'rund'], [G.path, 1.4, 0, 4.4, 3, 0.6, 0.1, 'rund'], [G.dirt, 1.8, 0.2, 2.4, 1.4, 0.4, 0.1, 'rund']],
      tall: [['boat_wreck', 5.4, -3.8, -0.9, 1.35, 0], ['net_rack', -7.6, -0.8, 1.1, 1, 0]],
      set: [['jetty', -6, 4, 1, 0.95, 0], ['mooring', -3.4, 5.4, 0, 1, 0], ['mooring', 2.6, -5.8, 0, 1, 1], ['urn', -7, 2, 0, 1.2], ['driftwood', -2.6, 7.4, 0.3, 1, 0], ['bones', 7.6, 0.6, 0.6, 1.1], ['rock', 8.6, -2]],
    }, { stones: 2 }),
    // Hier wurde gefeiert. Gedeckt ist für sieben Dörfer
    C: raum('Der Dorfplatz', {
      umriss: [[0, 0, 13, 9.6, 0, 'rund'], [0, 2, 11, 8, 0]],
      riss: [[SOLID.void, 11, 9, 4, 2.4, 0.35, 0, 'rund']],
      floor: [[G.slab, 0, 0, 9, 8, 1, 0, 'rund'], [G.tile, 0, 0.4, 5, 4.4, 0.2, 0, 'rund'], [G.wood, -6.4, 5.4, 4, 2, 0.2, 0.2]],
      tall: [['bell_frame', -0.8, -7, 0, 1.05, 1020], ['dune_tent', 9.4, 2.4, -1.1, 1.15, 1]],
      set: [['long_table', -5.4, 5.2, 0.2, 1.1, 1], ['long_table', -9, 3, 1, 1.1, 0], ['brass_lamp', -7.4, 7, 0, 1.15, 0], ['table', 7, 4, -1, 1, 0], ['urn', 6.4, 5.6, 0, 1.2], ['urn', 1.8, -6.8, 0, 1.3], ['garden_bench', -9.6, -1.4, 1.2, 1, 0], ['sundial', 2.6, 6.6, 0, 1.2, 0]],
    }, { mark: sunSpot, stones: 2 }),
    // Drei Brunnen, drei Dörfer, und zwischen ihnen immer derselbe Streit
    E: raum('Platz der drei Brunnen', {
      umriss: [[0, 0, 14, 10, 0, 'rund'], [2, -3, 11, 8, 0, 'rund']],
      floor: [[G.slab, 0, 0, 10, 8.4, 1, 0, 'rund'], [G.tile, 0, 0, 5.4, 4.6, 0.2, 0, 'rund'], [G.path, 6, -6, 4.4, 2.6, 0.6]],
      tall: [['house_ruin', 6.2, -8, -0.2, 0.74, 1], ['roof_buried', -5.8, -7.4, 0.3, 0.85, 0], ['dead_palm', 10.4, -1.8, 0.4, 1.5, 0]],
      set: [['cloth_line', 9.6, 2.6, -1.1, 1, 0], ['garden_bench', 1.4, -7, 0, 1, 0], ['urn', 2.6, -5.8, 0, 1.2], ['fence', 5.4, 8.6, -0.1, 1, 0], ['fence', 8.8, 7, -0.6, 1, 1], ['cart', -10.4, -2.6, 0.9, 1, 1], ['brass_lamp', -2.4, -7, 0, 1.15, 0]],
    }, { mark: sunSpot, stones: 2 }),
  },
  legs: wege(
    ['S', 'A', 0.5, ['fence', 3.4, 0, Q, 1, 0], ['urn', -3, 0, 0, 1.2]], ['A', 'B', 0.35, ['cloth_line', 3.9, 0, Q, 0.9, 1], ['brass_lamp', -3, 0, 0, 1.1, 0]], ['A', 'B', 0.75, ['mooring', 3.1, 0, 0, 1, 0], ['driftwood', -3.4, 0, Q, 1, 0]],
    ['B', 'C', 0.5, ['fence', 3.4, 0, Q, 1, 1], ['fence', -3.4, 0, Q, 1, 0], ['urn', 3, 2, 0, 1.1]], ['C', 'E', 0.35, ['garden_bench', 3.5, 0, -Q, 1, 0], ['brass_lamp', -3, 0, 0, 1.1, 0]], ['C', 'E', 0.75, ['roof_buried', 4.6, 0, 0.4, 0.6, 1], ['urn', -3, 0, 0, 1.2]], ['A', 'K', 0.5, ['fence', 3, 0, Q, 1, 0], ['fence', -3, 0, Q, 1, 1]],
  ),
};

/** Tarik putzt Spiegel. Höfe an einer hohen Mauer, in der früher tausend Linsen hingen. Licht: Was Tarik blank reibt, zeigt den nächsten Hof. */
export const POLISH: SandLook = {
  base: SOLID.ruin, route: 'ortho', bare: true,
  land(c, p) { L.channels(c, p); lake(c, { x: 86, z: 116 }, 14, SOLID.forest, 2); lake(c, { x: 22, z: 74 }, 11, SOLID.forest, 2); },
  shape: { S: court(0.96, 0.98, 0.3, 0.6), A: square(1.02, 0.9, 0.1), B: square(0.95, 1.06, 0.1), C: square(1.02, 0.94, 0.1), E: square(0.96, 1, 0.1), X: square(1, 0.96, 0.35) },
  rooms: {
    // Lappen, Öl, noch mehr Lappen. Tarik reist mit leichtem Gepäck, sagt er
    S: raum('Tariks Werkzeugzelt', {
      view: 'karte',
      floor: [[G.path, 1, -3, 6, 5, 1, 0, 'rund'], [G.slab, -5, 0, 5, 1.8, 0.8]],
      tall: [['dune_tent', 1.4, -9, 0.3, 1.15, 0], ['cloth_line', 7, -4.6, 0.2, 1, 0], ['brass_lamp', -6, -4.2, 0, 1.15, 0]],
      set: [['table', 6.6, -1.8, 0.3, 1, 1], ['blind_mirror', -3, -7, 0.4, 1.1, 0], ['barrel', 8, 0.8, 0, 1, 0], ['urn', 7.4, 2, 0, 1.2], ['crate', 6.4, 4.6, 0.3, 1, 2], ['urn', -5.4, 5.6, 0, 1.3]],
    }),
    // Die größte Linse der Mauer steckt bis zur Nabe im Sand
    A: raum('Der versunkene Linsenhof', {
      view: 'karte', mark: [6.4, -4.4],
      floor: [[G.slab, 0, 0, 13, 11, 1], [G.tile, 5, -4, 4, 3, 0.2], [G.sand, -1, -5.4, 4, 3, 1, 0, 'rund'], [G.stone, 0, 0, 13, 1.7, 0.3]],
      tall: [['gearwork', 1, -6.2, 0.15, 1.4, 1], ['pillar', 9.8, -7.8, 0, 1.1, 0], ['pillar', 10.4, -3, 0, 1.1, 1]],
      set: [['blind_mirror', -8.8, 3.4, Q, 1.2, 1], ['blind_mirror', -7.4, 7, 2, 1.2, 2], ['pillar_broken', -3, 7.6, 0.2, 1.1, 0], ['barrel', 6.4, 7, 0, 1, 0], ['urn', 7.6, 6.2, 0, 1.2], ['sand_drift', -9.4, -4, 0, 1.2, 0], ['rubble', 9.4, 3.8, 0.3]],
    }, { crank: false, stones: 2 }),
    // Die Stufen führen auf eine Mauer, die es nicht mehr gibt
    B: raum('Treppe zwischen den Mauern', {
      view: 'karte',
      riss: [[SOLID.ruin, -2.4, 7.4, 3, 1.1, 0.35]],
      floor: [[G.stone, 0, 0, 9, 10, 0.4], [G.tile, -3.4, -3.4, 3.4, 3.4, 0.1, E], [G.slab, 4, 4, 5, 5, 0.8, 0, 'rund']],
      tall: [['stairs', -4.6, -4.6, E, 1.6, 0], ['statue', 0.8, -7, 0.3, 1.45, 2], ['statue', -7, 0.8, Q, 1.45, 0]],
      set: [['urn', -1.6, -7.8, 0, 1.3], ['urn', -7.4, -2.4, 0, 1.3], ['blind_mirror', 4.6, -7, -0.3, 1.2, 0], ['brass_lamp', 7.4, -5.6, 0, 1.15, 0], ['rubble', -6.4, 5.4, 0.4], ['pillar_broken', 0.8, 8.2, 0.3, 1, 1]],
    }, { stones: 2 }),
    // Vier Spiegel zeigen auf dieselbe Stelle. Die Platten dort sind schwarz
    C: raum('Der glühende Hof', {
      view: 'karte', mark: [2.8, -4.4],
      floor: [[G.tile, 0, 0, 13, 12, 0.2], [G.dirt, 1.6, -1, 4.4, 3.8, 0.8, 0, 'rund'], [G.stone, 6.4, -6, 6, 5, 0.3]],
      tall: [['blind_mirror', 0.4, -8.4, 0.2, 1.6, 0], ['blind_mirror', 4.6, -8.6, -0.3, 1.6, 0], ['blind_mirror', 8, -6, -0.8, 1.6, 0], ['blind_mirror', 9.4, -1.8, -1.3, 1.6, 0], ['obelisk', -5, -7, 0.3, 1.1, 0]],
      set: [['urn', 2.4, -9.4, 0, 1.2], ['pillar_broken', 9, 4, 0.4, 1.1, 0], ['pillar_broken', -6, 6.6, 0.2, 1.1, 1], ['wall_ruin', -10, 3.8, Q, 0.9, 0], ['urn', 5, 7.6, 0, 1.3], ['bones', 2, 1.6, 0.4, 1.1], ['blind_mirror', 0.6, 8, 3, 1.2, 2]],
    }, { stones: 2 }),
    // Drei Leinen voller Lappen. Nesrin war hier jeden Dienstag
    E: raum('Nesrins alte Putzkammer', {
      view: 'karte', mark: [-3.4, -4.4],
      floor: [[G.slab, 0, 0, 12, 13, 0.6], [G.tile, -6, -1, 5, 6, 0.1], [G.wood, 3, 7, 5, 3, 0.2]],
      tall: [['cloth_line', -7.8, -3.4, Q, 1.1, 0], ['cloth_line', -7.8, 1.6, Q, 1.1, 1], ['cloth_line', -4.4, -8, 0, 1.1, 2], ['archive_shelf', -9.8, 5.4, Q, 1, 1]],
      set: [['bath_tub', -5.4, 4, 0.5, 1, 1020], ['barrel', -6.6, 6.8, 0, 1, 0], ['barrel', -5.6, 7.6, 0, 0.9, 3], ['long_table', 2.6, 8, Math.PI, 1, 0], ['urn', 5.6, 7.4, 0, 1.2], ['veiled_mirror', 7.4, 3.4, -1.3, 1.1], ['crate', 8.4, 8, 0.2, 1, 3]],
    }, { stones: 2 }),
    // Vier Lampen, ein großes Zelt, und der Tee ist fertig
    X: raum('Das Zelt der Lampenmacher am Turmweg', {
      view: 'karte',
      floor: [[G.path, 0, 0, 8, 7.4, 1, 0, 'rund'], [G.wood, 0, -5, 4.4, 2.8, 0.2, 0.2], [G.tile, 0, 0, 3.4, 3.4, 0.1, 0, 'rund']],
      tall: [['dune_tent', -0.6, -6.4, 0.35, 1.5, 0], ['dune_tent', -7, -3.4, 0.9, 1.05, 2], ['brass_lamp', 4.2, -6, 0, 1.2, 0], ['brass_lamp', 7, -1.6, 0, 1.2, 1]],
      set: [['brass_lamp', -4, -4.4, 0, 1.2, 0], ['brass_lamp', 6.2, 3.6, 0, 1.2, 0], ['campfire', 3.6, -3.6, 0, 0.9, 0], ['long_table', 6.8, -4.4, -0.7, 1, 1], ['glass_orbs', 8.4, 1.4, -Q, 1, 0], ['urn', -8.4, 0.6, 0, 1.2], ['fur_rug', -2.4, -3.6, 0.4, 0.95, 1020], ['crate', 4.4, 7, 0.2, 1, 2]],
    }, { stones: 2 }),
  },
  legs: wege(
    ['S', 'A', 0.5, ['blind_mirror', 3.5, 0, -Q, 1.15, 0], ['pillar', -3.5, 0, 0, 1, 0]], ['A', 'B', 0.4, ['wall_ruin', 3.9, 0, Q, 0.85, 0], ['urn', -3, 0, 0, 1.2]], ['A', 'B', 0.75, ['pillar', 3.5, 0, 0, 1, 1], ['pillar', -3.5, 0, 0, 1, 0]],
    ['B', 'C', 0.5, ['blind_mirror', 3.5, 0, -Q, 1.15, 1], ['brass_lamp', -3, 0, 0, 1.1, 0]], ['C', 'E', 0.5, ['wall_ruin', 3.9, 0, Q, 0.85, 1], ['blind_mirror', -3.5, 0, Q, 1.15, 0]], ['E', 'X', 0.5, ['brass_lamp', 3, 0, 0, 1.15, 0], ['brass_lamp', -3, 0, 0, 1.15, 0]],
  ),
};

/** Wasser für die Reisenden. Eine Schnecke aus Fels, die sich in den Kessel hinunterdreht; mit jeder Kehre liegt mehr herum, was Durstige wegwarfen. Licht: nur ganz unten. */
export const WELL: SandLook = {
  base: SOLID.cliff,
  land(c) { lake(c, { x: 78, z: 76 }, 11, SOLID.void, 2); lake(c, { x: 30, z: 20 }, 14, SOLID.forest, 3); lake(c, { x: 116, z: 40 }, 13, SOLID.forest, 3); },
  shape: { E: bowl(SOLID.wall, 2) },
  rooms: {
    // Drei Zelte, drei Familien, ein leerer Schlauch
    S: raum('Rast der drei Familien', {
      umriss: [[1, -1, 10.4, 7.8, 0, 'rund'], [0, 3, 8, 6, 0, 'rund']],
      floor: [[G.path, 2, -2, 7, 5.4, 1.2, 0, 'rund'], [G.dirt, 1.4, 6.6, 2.4, 1.6, 0.5, 0, 'rund']],
      tall: [['dune_tent', -1.6, -8, 0.2, 1.05, 0], ['dune_tent', 5.4, -7, -0.3, 1.15, 1], ['dune_tent', 9.4, -1, -1, 1.05, 2]],
      set: [['cart', 2, -8.8, 0.2, 0.9, 1], ['campfire', 1.4, 7, 0, 1, 0], ['log', 3.8, 7.2, -0.5, 0.7, 0], ['log', -0.8, 7.6, 0.6, 0.7, 0], ['urn', 7.8, 2.2, 0, 1.2], ['urn', 7.4, 3.2, 0, 1], ['swing', -7.4, -5, 0.6, 0.85, 0], ['sacks', 7.2, 5, 0.4]],
    }),
    // Der Schädel ist die Haustür. Dahinter beginnt der Bau
    A: raum('Der Schakalbau', {
      umriss: [[0, 0, 12.6, 11, 0, 'rund']],
      mark: [-2.4, 3.6],
      floor: [[G.dirt, 0, -2, 7, 5, 1, 0, 'rund'], [G.sand, -2.4, 4, 4.4, 3, 0.8, 0, 'rund']],
      tall: [['giant_skull', 1.6, -4.9, -0.15, 0.62, 0]],
      set: [['skull_pile', 5, -3.4], ['bones', -1.4, -3.4, 0.5, 1.3], ['bones', 1.4, 3.6, 1.6, 1.3], ['bones', -5.4, 1.4, 2.4, 1.2], ['mooring', -4.6, 4.4, 0.4, 0.9, 1020], ['rock', 4, 2.8, 0, 1.2]],
    }, { stones: 2 }),
    // Hier zogen sie die Eimer hoch, bevor jemand an Stufen dachte
    B: raum('Kehre über dem Abgrund', {
      umriss: [[0, 0, 10.6, 8.6, 0, 'rund'], [-3, 3, 8, 6, 0, 'rund']],
      riss: [[SOLID.void, -5.4, 6.4, 5.4, 3, 0.35, 0.1, 'rund']],
      floor: [[G.stone, -3.4, 1, 6, 2.4, 0.6, 0.1], [G.wood, -6.4, 1.6, 2, 1.8, 0.2]],
      tall: [['crane', -7, 0.4, 0.2, 1.25, 0], ['dead_palm', 7.6, -3, 0.4, 1.5, 0]],
      set: [['urn', -4.4, 1.6, 0, 1.2], ['urn', -8.6, -2.4, 0, 1.3], ['bridge_rail', -2.4, 3, 0.1], ['rock_large', 7.8, -5.6, 0.4, 0.8, 1], ['bones', 6.4, -1, 0.6, 1.1], ['rubble', 2.4, 7.2, 0.3]],
    }, { stones: 2 }),
    // Die Tiere kamen noch lange. Einige blieben
    K: raum('Die leere Tränke', {
      umriss: [[-1, 0, 8.4, 6.6, 0, 'rund']],
      floor: [[G.dirt, -1.6, 0, 5.6, 4, 0.8, 0, 'rund']],
      tall: [['giant_ribs', -5, -1.6, 0.7, 0.72, 2]],
      set: [['log', -2.6, 3.4, 0.1, 1, 0], ['log', 0.6, 4, -0.15, 1, 0], ['bones', 2.6, -2.6, 0.4, 1.3], ['urn', 1.6, 5.4, 0, 1.2], ['urn', -4.6, 4.6, 0, 1], ['dead_palm', 5.8, -2.6, 1, 1.2, 1]],
    }),
    // Sie haben die Krüge so lange ausgekippt, bis einer weinte
    C: raum('Lager der Durstigen', {
      umriss: [[-1, 0, 13, 9.6, 0, 'rund'], [1, 0, 10, 9.6, 0.3, 'rund']],
      riss: [[SOLID.cliff, 9.4, 8, 4, 2.4, 0.35, 0, 'rund']],
      mark: [-3, -4.4],
      floor: [[G.path, -4, -3, 6.4, 5, 1, 0, 'rund'], [G.dirt, -3, -4.4, 2.6, 2, 0.5, 0, 'rund'], [G.dirt, 5, 5, 3.4, 2, 0.8, 0, 'rund']],
      tall: [['sail_tent', -8, -4.6, 0.7, 1.3, 0], ['sail_tent', 0.6, -7, -0.2, 1.3, 1], ['dead_palm', 7.4, -6, 0.4, 1.6, 0]],
      set: [['fur_rug', -6.4, -1.6, 0.3, 0.95, 1020], ['fur_rug', -7.8, 1.4, 0.8, 0.95, 1020], ['fur_rug', -5.4, 3.4, 1.4, 0.95, 1020], ['urn', 3.8, 6, 0.4, 1.4], ['urn', 5, 6.6, 0, 1.2], ['urn', 3.4, 7.2, 1, 1.3], ['urn', 4.6, 7.8, 0, 1], ['bones', -4, 6.4, 0.6, 1.2], ['campfire', -9.6, 3.6, 0, 0.9, 1], ['cart', 9.6, -5, -0.9, 1, 1]],
    }, { stones: 2 }),
    // Säulen im Halbkreis, ein Rad, ein Seil: Mehr ist von der Stadt am Wasser nicht übrig
    E: raum('Der tiefe Brunnenhof', {
      mark: [0.8, -4.2],
      floor: [[G.slab, 0, 0, 14, 14, 0.6, 0, 'rund'], [G.stone, 0, -1, 8, 7, 0.2, 0, 'rund'], [G.tile, 0.8, -3.8, 3.4, 3, 0.1, 0, 'rund']],
      tall: [['pillar', -6.6, -6, 0, 1.15, 0], ['pillar', -3.4, -8, 0, 1.15, 1], ['pillar', 5, -8, 0, 1.15, 0], ['pillar', 8.2, -6, 0, 1.15, 2], ['gearwork', 10.6, -2.4, -1, 1.1, 1020]],
      set: [['cart', 9.6, 3.8, -0.8, 1, 0], ['urn', 7.4, -3.6, 0, 1.3], ['urn', 8.2, -2.8, 0, 1.1], ['barrel', 10.8, 1, 0, 1, 0], ...stapel(6.4, 7.6, 0.3), ['garden_bench', -7.4, 7, 2.4, 1, 0], ['pillar_broken', -10.4, 5, 0.3, 1.1, 0], ['brass_lamp', -4.8, -5.6, 0, 1.2, 0], ['brass_lamp', 5.6, -5.2, 0, 1.2, 0]],
    }, { stones: 2 }),
  },
  legs: wege(
    ['S', 'A', 0.5, ['rock_large', 4.2, 0, 0.3, 0.7, 1], ['urn', -3, 0, 0, 1.2]], ['A', 'B', 0.35, ['bones', 3.2, 0, 0, 1.2], ['rock', -3.2, 0, 0, 1.2]], ['A', 'B', 0.75, ['brass_lamp', 3, 0, 0, 1.1, 0], ['bridge_rail', -3, 0, Q]],
    ['B', 'C', 0.4, ['urn', 3, 0, 0.6, 1.3], ['urn', 3.1, 1.2, 0, 1], ['rock_large', -4.2, 0, 1, 0.7, 0]], ['B', 'C', 0.8, ['bones', -3.2, 0, 1, 1.3]], ['C', 'E', 0.35, ['cart', 3.8, 0, 2.8, 0.9, 1], ['urn', -3, 0, 0, 1.2]], ['C', 'E', 0.75, ['brass_lamp', 3, 0, 0, 1.15, 0], ['brass_lamp', -3, 0, 0, 1.15, 0]],
  ),
};

/** Reste der Kette. Eine Stadt, bis zu den Fenstern im Sand: Tor, Turmhof, Gruft, Marktgasse, Gießerei. Licht: Es fällt nur auf die Plätze, die Gassen bleiben dunkel. */
export const CHAINS: SandLook = {
  base: SOLID.wall, route: 'ortho', bare: true,
  land(c) { lake(c, { x: 50, z: 48 }, 11, SOLID.ruin, 2); lake(c, { x: 112, z: 72 }, 12, SOLID.ruin, 2); lake(c, { x: 120, z: 12 }, 14, SOLID.forest, 3); lake(c, { x: 20, z: 104 }, 10, SOLID.forest, 2); },
  shape: { _: square(1, 0.94, 0.1), S: court(0.96, 0.98, 0.2), X: square(1, 1, 0.3), E: square(1.04, 0.96, 0.1) },
  rooms: {
    // Vom Stadttor steht die rechte Hälfte. Die linke ist jetzt der Weg
    S: raum('Das halbe Stadttor', {
      view: 'karte',
      floor: [[G.slab, 0, 0, 9, 9, 1], [G.stone, 0, 4, 2.4, 6, 0.2]],
      tall: [['house_ruin', -7.8, -4, E, 0.75, 1], ['pillar', 3, -7.6, 0, 1.1, 0]],
      set: [['pillar_broken', 6.4, -5, 0.3, 1.2, 0], ['urn', 5, -7, 0, 1.2], ['cart', 7.8, 0, -0.4, 1, 1], ['sand_drift', -7.4, 2.8, 0, 1.3, 0], ['rubble', -5.6, 6, 0.2, 1.1], ['crate', 7.4, 3.8, 0.3, 1, 2]],
      more(_s, x) { arch(x, 8.6, 1.4); },
    }),
    // Der Turm zeigte einmal die Stunde. Jetzt zeigt er, wie hoch der Sand steht
    A: raum('Platz des ersten Kettenstücks', {
      view: 'karte', mark: [-5, 3.4],
      floor: [[G.slab, 0, 0, 13, 12, 1], [G.stone, -5, 3, 4.4, 4, 0.2, 0, 'rund'], [G.tile, -6, -5, 4, 4, 0.2]],
      tall: [['tower_ruin', -7.4, -3.8, E, 0.82, 0], ['pillar', -3.4, -8.4, 0, 1.1, 0]],
      set: [['chain_link', -8.8, 5.6, 0.9, 0.95, 1], ['urn', -4, -5.6, 0, 1.3], ['pillar_broken', 6.4, 7.6, 0.3, 1.1, 0], ['rubble', 9, 4.6, 0.3], ['sand_drift', 5.4, -6.6, 0, 1.3, 0]],
    }, { stones: 2 }),
    // Drei Särge für drei Schmiede. Der Engel hat die Augen zu
    C: raum('Der Hof der drei Särge', {
      view: 'karte', mark: [-1.6, 5],
      floor: [[G.slab, 0, 0, 13, 12, 0.8], [G.tile, 1, -5, 6, 3.4, 0.1], [G.dirt, -3, 6, 6, 2.6, 0.8, 0, 'rund']],
      tall: [['statue', 1.6, -6.2, 0.4, 1.6, 1], ['pillar', -3.4, -6.8, 0, 1.1, 0], ['pillar', 6.4, -6.8, 0, 1.1, 1]],
      set: [['altar', 1.4, -4, 0.3, 0.9, 1], ['candles', -0.6, -4.4], ['candles', 3.4, -4.4], ['gravestone', -6.4, 5.4, 2.6, 1.1], ['gravestone', -6.4, 7.6, 2.6, 1.1], ['gravestone', -8.6, 6.4, 2.6, 1.1], ['urn', -1, -7, 0, 1.4], ['urn', 4, -7.4, 0, 1.4], ['pillar_broken', 5.6, 8, 0.3, 1.1, 1]],
    }, { stones: 2 }),
    // Zwei Stände und eine Wäscheleine quer darüber. Die Preise stehen noch dran
    D: raum('Die Gasse der Händler', {
      view: 'karte',
      riss: [[SOLID.ruin, -3, 6.8, 3, 1.1, 0.35, -0.2]],
      floor: [[G.slab, 0, 0, 10, 9, 0.8], [G.wood, 0.4, -4.4, 4.4, 1.6, 0.2], [G.path, 5, 4.4, 4, 3, 0.8, 0, 'rund']],
      tall: [['dune_tent', -1.4, -6.8, 0.1, 1.15, 0], ['dune_tent', 5.4, -6.6, -0.2, 1.15, 1]],
      set: [['table', -1.6, -4, 0, 1, 0], ['table', 4.4, -4.2, 0, 1, 1], ['urn', 1.4, -4.6, 0, 1.2], ['urn', 7.4, -4.4, 0, 1.2], ['crate', -4.8, -4.8, 0.2, 1, 3], ['sacks', 4.4, 5.6, 0.6], ['barrel', 5.8, 5.2, 0, 1, 0], ['brass_lamp', 1.8, -7, 0, 1.15, 0]],
    }, { stones: 2 }),
    // Hier gossen sie die Glieder. Das letzte wurde nie abgeholt
    E: raum('Der Platz der glühenden Glieder', {
      view: 'karte', mark: [-3.2, -4.6],
      floor: [[G.stone, 0, 0, 13, 12, 0.6], [G.dirt, -3.2, -4.4, 3.4, 2.8, 0.8, 0, 'rund'], [G.slab, -5, 6, 6, 4, 0.8]],
      tall: [['cold_forge', 1.6, -6.4, 0.2, 1.3, 0], ['chain_link', 6.8, -5.4, -0.4, 1.4, 0], ['chain_pillar', -7, -5.4, 0.8, 1.1, 0]],
      set: [['chain_link', -7, 5, 0.4, 1.05, 1], ['chain_link', -2.4, 7.4, 1.4, 1, 1], ['bellows', 4, -4.8, -0.5, 1], ['anvil', 3, -3.6, -0.3, 1.2], ['barrel', 8.6, -2.4, 0, 1, 0], ['rubble', 9.4, 4.4, 0.3], ['crate', -8.6, 8, 0.2, 1, 3]],
    }, { stones: 2 }),
    // Dieses Tor hat gehalten. Nur wollte irgendwann niemand mehr hinein
    X: raum('Das Südtor der Stadt', {
      view: 'karte',
      floor: [[G.slab, 0, 0, 11, 11, 0.8], [G.tile, 3.6, 0, 2, 9, 0.1], [G.sand, -5, 6, 4, 3.4, 1.2, 0, 'rund']],
      tall: [['gatehouse', 3.6, -5.8, 0, 0.82, 0], ['statue', -8.4, 3.4, 1.2, 1.4, 0]],
      set: [['brass_lamp', 1, -2.8, 0, 1.2, 0], ['brass_lamp', 6.4, -2.8, 0, 1.2, 0], ['sand_drift', -4.4, 6.4, 0, 1.4, 0], ['cart', 7.4, 3, 0.4, 1, 0], ['pillar_broken', 1.6, 8.4, 0.3, 1.1, 0], ['urn', 8.6, -1.2, 0, 1.3], ['rubble', -7, 5, 0.4]],
    }, { stones: 2 }),
  },
  legs: wege(
    ['S', 'A', 0.5, ['wall_ruin', 3.9, 0, Q, 0.85, 0], ['urn', -3, 0, 0, 1.2]], ['A', 'C', 0.4, ['chain_link', 4, 0, Q, 0.9, 1], ['pillar_broken', -3.3, 0, 0.2, 1, 0]], ['A', 'C', 0.75, ['brass_lamp', -3, 0, 0, 1, 2], ['urn', 3, 0, 0, 1.2]],
    ['C', 'D', 0.35, ['gravestone', 3.1, 0, -Q, 1.1], ['wall_ruin', -3.9, 0, Q, 0.85, 1]], ['C', 'D', 0.75, ['crate', 3.2, 0, 0.1, 1, 2], ['crate', 3.3, 1.3, 0.3, 0.9, 3], ['brass_lamp', -3, 0, 0, 1.1, 0]], ['D', 'E', 0.5, ['cloth_line', 3.8, 0, Q, 0.9, 1], ['urn', -3, 0, 0, 1.2]],
    ['E', 'X', 0.4, ['chain_link', -4, 0, Q, 0.9, 1], ['rubble', 3.2, 0, 0.3]], ['E', 'X', 0.75, ['pillar', 3.5, 0, 0, 1, 0], ['pillar', -3.5, 0, 0, 1, 1]],
  ),
};
