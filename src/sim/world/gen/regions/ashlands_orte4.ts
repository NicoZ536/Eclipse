/** Handgesetzte Orte der Aschelande, vierter Teil: Urnenberg, Schlund, Kaserne, Schlote, Urnenhöhle, Knochenschlucht, Glutinseln, Tagebau. Aufbau: orte_kit.ts.
 * Fertig, aber noch nicht eingehängt: Mit ihnen überschreitet der Requisitenhelfer seine Größe (tests/laden). Einhängen heißt, in ashlands_look2 und ashlands_look3 den alten Eintrag durch den hier zu ersetzen (docs/befunde/karten-feuer.md). */
import { F, G, SOLID, arch, band, blob, bowl, fwd, lake, rails, sample, sdBox, sdCircle, square, type Look } from './ashlands_kit';
import { amWeg, ort, reihe, type Piece } from './orte_kit';

const Q = Math.PI / 2;
/** Urnen dicht an dicht auf einem Absatz */
const urnen = (n: number, r: number, f: number, step: number, rot = 0): Piece[] => Array.from({ length: n }, (_, i) => { const d = (i - (n - 1) / 2) * step; return ['urn', Math.round((r + d * (rot ? 0.8 : 1)) * 100) / 100, Math.round((f - d * (rot ? 0.6 : 0)) * 100) / 100, 0, 1 + ((i * 3) % 4) * 0.12]; });
/** Terrassen liegen quer zum Blick */
const quer = (x: Parameters<typeof fwd>[0]) => (Math.abs(x.plan.byKey.X!.z - x.plan.start.z) > Math.abs(x.plan.byKey.X!.x - x.plan.start.x) ? 0 : Q);

/** Auf dem Urnenberg. Drei lange Terrassen übereinander, jede für andere Tote: die Vielen, die Namenlosen, die Großen. Licht: Kerzen, nach oben immer mehr. */
export const BLESSING: Look = {
  base: SOLID.cliff, floor: G.stone, swept: true, way: { half: 3.2, ground: G.tile, rough: 0.2, trail: G.stone, track: 1.2 },
  land(c, p, at) { lake(c, at(20, 80), 18, SOLID.void, 3); lake(c, at(108, 100), 18, SOLID.void, 3); lake(c, at(20, 40), 14, SOLID.void, 3); band(c, p, SOLID.cliff, 5); },
  shape: { _: (c, r, x, floor) => { const a = quer(x), box = sdBox(r.x, r.z, r.r * 1.3, r.r * 0.72, a, 3); c.tint(sdBox(r.x, r.z, r.r * 1.3 + 2, r.r * 0.72 + 2, a, 3), r, r.r * 2.2, SOLID.ruin); c.carve(box, r, r.r * 2, floor, 0.3, r.id + 1); }, S: blob(1.2), X: blob(0.5, 1, 1) },
  rooms: {
    S: ort('Der Fuß des Berges', {
      floor: [[G.dirt, 0, 3, 7, 5, 1.2, 0, 'rund'], [G.tile, -2, -5, 2.4, 5, 0.2, 0.5]],
      tall: [['tree_dead', 6.6, -5.4, 0.3, 1.3, 0]],
      set: [['cart', 8.4, 1.4, -1.2, 1, 0], ...urnen(4, 6, 5.4, 1, 1), ['garden_bench', -7.6, 1.4, 1.2], ['candles', -6.4, -2.6], ['gravestone', -6.6, 4.4, 0.6], ['gravestone', -5, 6.2, 0.4], ['lantern', 1.4, -7.8, 0, 1.1, 0]],
      more(_s, x) { arch(x, 8.6, 1.4); },
    }),
    // Reihe um Reihe, jede Urne gleich. Dazwischen schlafen die, die sie bewachen
    A: ort('Untere Terrasse', {
      riss: [[SOLID.void, -10, 5, 6, 3, 0.35, 0, 'rund']],
      mark: [-4.6, 2.4],
      floor: [[G.tile, -4.6, 2.4, 3.4, 2.8, 0.3, 0, 'rund'], [G.moss, 7, -4, 4, 3, 1, 0, 'rund']],
      tall: [['pillar', 7, -7.8, 0, 1], ['pillar', 10, -4.4, 0, 1], ['statue', 5.6, -5.4, -0.4, 1.2, 0]],
      set: [...urnen(5, 7.8, -2.6, 1.05, 1), ...urnen(5, 9.6, -0.6, 1.05, 1), ...urnen(4, -8.4, 6.6, 1.05, 1), ['candles', 6.4, -0.8], ['candles', -8, 3.6], ['gravestone', -8.8, 0.8, 0.6], ['pillar_broken', -4.4, 8.6, 0.2, 0.9, 1], ['bones', 3.4, 5.6]],
    }),
    B: ort('Die erste Treppe', {
      riss: [[SOLID.void, -6, 3.4, 4, 4.6, 0.35, 0, 'rund']],
      floor: [[G.tile, 0, 0, 5, 5, 0.4, 0, 'rund']],
      tall: [['statue', -4.4, -4.8, 0.4, 1.7, 0]],
      set: [['candles', -5.8, -3.4], ['candles', -3, -4.8], ['urn', -6.6, -1.8, 0, 1.3], ['urn', -6.8, 0.4, 0, 1.1], ['pillar_broken', -3.4, 5.4, 0.3, 1, 0], ['gravestone', 4.6, -4.6, -0.3], ['rubble', 6, 4.6, 0.3, 0.9], ['lantern', -5.6, 3.4, 0, 1.1, 0]],
    }),
    // Drei Gräber sehen gleich aus. Nur eines hat keinen Namen
    C: ort('Mittlere Terrasse', {
      riss: [[SOLID.water, 0, 0, 3, 1.7, 0.35, 0, 'rund']],
      mark: [0, -6],
      floor: [[G.dirt, 0, -6.2, 7, 2, 0.6, 0, 'rund'], [G.moss, 0, 6, 6, 2.4, 0.8, 0, 'rund']],
      tall: [['obelisk', -5.8, -7.8, 0.2, 1.1, 0], ['tree_dead', 6, -8, 0.3, 1.2, 1]],
      set: [['coffin', 3.8, -7.4, 0.1, 1, 0], ['gravestone', -3.4, -8.2, 0.05], ['gravestone', 2, -8.6, -0.05], ['candles', -2.4, -4.6], ...urnen(5, 0.6, 7.4, 1.05), ['garden_bench', -4.4, 5.8, 2.8], ['pillar_broken', 5.4, 6.2, 0.3, 0.9, 2], ['fence', -1.6, 9.2, 0, 1, 1], ['urn', 4.6, -5, 0, 1.3]],
    }),
    // Hier liegen Könige. Ihre Särge stehen offen auf dem Pflaster
    D: ort('Obere Terrasse', {
      riss: [[SOLID.void, 6, 7, 8, 2.6, 0.35, 0, 'rund']],
      mark: [5.6, -4.4],
      floor: [[G.tile, 0, 0, 10, 6, 0.3], [G.corrupted, 5.6, -5, 3, 2, 0.6, 0, 'rund']],
      tall: [['statue_giant', 9.6, -8.4, -0.4, 0.75, 1], ['pillar', -5, -6.6, 0, 1.1], ['pillar', -8.4, -4, 0, 1.1]],
      set: [['coffin', -4.4, 5.4, 0.3, 1, 0], ['coffin', -0.6, 6.4, 0, 1, 1], ['coffin', 3.4, 5.8, -0.2, 1, 2], ['candles', -2.4, 7], ['candles', 1.6, 7.2], ['candles', 3.6, -6.4], ['urn', -6.8, -4, 0, 1.4], ['urn', 8, -5.6, 0, 1.4], ['brazier', 7.4, 3.6, 0, 1.1], ['brazier', -7.8, 4.4, 0, 1.1]],
    }),
    X: ort('Die Bergkapelle', {
      riss: [[SOLID.void, -10.4, 4, 4.4, 6, 0.35, 0, 'rund'], [SOLID.void, 10.4, 4, 4.4, 6, 0.35, 0, 'rund']],
      floor: [[G.tile, 0, -1, 8, 8, 0.3], [G.stone, 0, -5, 4, 2.6, 0.2]],
      tall: [['gatehouse', 0, -10.6, 0, 0.8, 0], ['pillar', -6.4, -5.4, 0, 1.1], ['pillar', 6.4, -5.4, 0, 1.1], ['pillar', -7.6, 0, 0, 1.1]],
      set: [['altar', 0, -5.6, 0, 1, 0], ['candles', -1.8, -5], ['candles', 1.8, -5], ['urn', -3.2, -6.2, 0, 1.3], ['urn', 3.2, -6.2, 0, 1.3], ['garden_bench', -4.4, -1.6, Math.PI], ['garden_bench', 4.4, -1.6, Math.PI], ['garden_bench', 4.6, 1.6, Math.PI], ['pillar_broken', 7.6, 0.4, 0.2, 1.1, 1], ...urnen(4, -6.6, 6, 1, 1), ['brazier', 7, 5.4, 0, 1.2], ['candles', -5.6, 3.4]],
    }),
  },
  legs(c, p) {
    const at = (a: string, b: string, t: number, ...l: Piece[]) => amWeg(c, p, a, b, t, ...l);
    for (const [a, b] of [['S', 'A'], ['A', 'B'], ['B', 'C'], ['C', 'D'], ['D', 'X']] as const) { at(a, b, 0.3, ['pillar', 3.4, 0, 0, 0.8], ['candles', 2.9, 1.4], ['urn', -3, 0, 0, 1.3]); at(a, b, 0.75, ['candles', 3, 0], ['urn', -3, 0, 0, 1.2], ['urn', -3.1, 1.2, 0, 1]); }
  },
  rims: [[SOLID.cliff, ['rock', 'urn', 'rock_large'], 0.3], [SOLID.ruin, ['urn', 'rubble'], 0.2]], crumbs: ['rock', 'candles'],
};

/** Rund um den Ascheschlund. Ein enger Ring um ein Loch, das alles verschluckt hat: ein Schlachtfeld, einen Steinkreis, eine Straße. Licht: Violett aus der Tiefe, Kerzen nur am sicheren Rand. */
export const DARK: Look = {
  base: SOLID.cliff, floor: G.ash, swept: true, way: { half: 3.4, ground: G.ash, rough: 1, trail: G.corrupted, track: 1.2 },
  land(c, _p, at) { lake(c, at(70, 60), 19, SOLID.void, 2); lake(c, at(96, 58), 20, SOLID.void, 2); for (const [x, z] of [[14, 14], [146, 12], [12, 106], [148, 102]] as const) lake(c, at(x, z), 13, SOLID.void, 3); },
  shape: { _: blob(1.6, 1, 1) },
  rooms: {
    S: ort('Der sichere Rand', {
      floor: [[G.stone, 0, 0, 5, 4, 0.8, 0, 'rund'], [G.dirt, 3, -5, 4, 2.4, 1, 0, 'rund']],
      tall: [['tent', 3.6, -8, -0.3, 0.9, 0]],
      set: [['campfire', 0.4, -7, 0, 0.9, 1], ['log', -2.6, -7.8, 0.6, 0.8, 0], ['lantern', 7.4, -1.8, 0, 1.2, 0], ['lantern', -7.4, 2, 0, 1.2, 0], ['crate', 6.4, -4.4, 0.3, 1, 3], ['fence', -5, 6, 0.6, 1, 0], ['fence', -2, 7.8, 0.3, 1, 0], ['banner', 1.6, 7.4, 0.1]],
    }),
    // Die Rippen eines Tiers, das vor dem Loch nicht mehr weglief
    A: ort('Riss am Knochenfeld', {
      core: 2.8,
      riss: [[SOLID.void, 0, 0, 3.6, 1.5, 0.35, 0.7, 'rund']],
      mark: [-5, 0.4],
      floor: [[G.corrupted, -5, 0.6, 5, 5, 1.6, 0, 'rund'], [G.dirt, 2, 6, 5, 3, 1.2, 0, 'rund']],
      tall: [['giant_ribs', -9.4, -5.4, 0.8, 1.1, 2]],
      set: [['crystal_violet', -9, 3.4, 0.4, 0.9], ['crystal_violet', -8.8, -2.6, 1, 0.8], ['skull_pile', -3.4, 6.4], ['bones', 4.4, 3.6], ['bones', -1.4, -5.6], ['weapon_rack', 3, 7.6, 2.8], ['banner_torn', -6, 6.8, 0.6], ['obsidian', 8, 2, 0, 1.2], ['rock', 5.4, 6]],
    }),
    B: ort('Geneigter Fels', {
      riss: [[SOLID.void, 0, 7.2, 6, 1.9, 0.35, 0, 'rund']],
      floor: [[G.corrupted, -2, -5, 4, 2.4, 1, 0, 'rund'], [G.stone, 0, 0, 5, 4, 1, 0, 'rund']],
      tall: [['monolith', -1.4, -7.6, 0.4, 1.4, 1], ['tent', 6.8, -5.6, -0.8, 0.85, 1]],
      set: [['rune_stone', -4.6, -6.4, 0.4], ['rune_stone', 2, -7, -0.3], ['candles', -2.8, -5.4], ['candles', 0.2, -5.6], ['log', 3.4, 5.4, 0.4, 0.8, 0], ['obsidian', -4.8, 5.8, 0, 1.2], ['skull_pile', 6.4, 4.4]],
    }),
    // Neun Steine standen hier im Kreis. Drei hat der Riss schon geholt
    C: ort('Riss im Steinkreis', {
      riss: [[SOLID.void, -4, 5, 4.6, 1.7, 0.35, -0.5, 'rund']],
      mark: [2.4, -5.4],
      floor: [[G.corrupted, 0, 0, 7.4, 7, 1, 0, 'rund'], [G.stone, 0, 0, 5.4, 5, 0.8, 0, 'rund']],
      tall: [['monolith', 7.2, -5.4, -0.7, 1.2, 0], ['monolith', -2, -8.8, 0.1, 1.2, 1]],
      set: [['rune_stone', 8.6, -1, -1.2, 1.3], ['rune_stone', 8, 3, -1.8, 1.3], ['rune_stone', -6.4, 5, 2.2, 1.3], ['rune_stone', -2.6, 8, 2.8, 1.3], ['crystal_violet', 5, -8, 0.4, 0.9], ['crystal_violet', -8.4, 2, 1, 0.8], ['skull_pile', -4.4, 6.8], ['bones', 6, 5.4]],
    }),
    D: ort('Abgebrochene Straße', {
      floor: [[G.tile, 0, 0, 4.6, 6, 1.2, 0.5], [G.stone, 5, -3, 4, 3, 1, 0, 'rund']],
      mass: [[SOLID.void, 9.8, 5.6, 2.6, 2.2, 0.8, 0, 'rund']],
      tall: [['tower_ruin', 6.6, -7, -0.4, 0.95, 1], ['pillar', 3, -7.4, 0, 1]],
      set: [['cart', -7, -3.6, 0.7, 1, 1], ['pillar_broken', 7.4, 2, 0.3, 1, 0], ['rubble', 2.4, -5, 0.2], ['banner_torn', 7.4, -2, -0.6], ['crystal_violet', 5.6, 6.8, 0, 0.7], ['bones', 2.4, 4.8]],
    }),
    // Ein Splitter der Finsternis steckt im Rand. Zwei Ketten halten ihn
    E: ort('Riss am Abgrund', {
      riss: [[SOLID.void, 0, 6.8, 7, 2, 0.35, 0, 'rund']],
      mark: [0.4, 5.6],
      floor: [[G.corrupted, 0, 3, 7, 6, 1.4, 0, 'rund'], [G.tile, 0, 4.6, 4, 3.4, 0.5, 0, 'rund']],
      tall: [['eclipse_shard', 0, -7, 0.3, 1.9, 0], ['chain_pillar', -3.4, -6.4, 0.6, 1.1], ['chain_pillar', 3.4, -6.4, -0.6, 1.1]],
      set: [['crystal_violet', -7.6, 1.6, 0.4, 1], ['crystal_violet', 7.6, 2, 1.4, 0.9], ['obsidian', -6.6, 5.4, 0, 1.3], ['obsidian', 6.8, 6, 0, 1.2], ['candles', -2.8, 7.4], ['candles', 3.4, 7.4], ['skull_pile', -4.4, 8], ['bones', 4.6, 3.4]],
    }),
  },
  legs(c, p) {
    const at = (a: string, b: string, t: number, ...l: Piece[]) => amWeg(c, p, a, b, t, ...l);
    for (const [a, b] of [['S', 'A'], ['A', 'B'], ['B', 'C'], ['C', 'D'], ['D', 'E']] as const) { at(a, b, 0.3, ['obsidian', -3.4, 0, 0, 1.2], ['crystal_violet', 3.3, 0.6, 0, 0.7]); at(a, b, 0.75, ['rock', 3.4, 0], ['rune_stone', -3.3, 0, Q, 1]); }
    at('E', 'S', 0.5, ['lantern', 3.2, 0, 0, 1.2, 0], ['fence', -3.6, 0, Q]);
  },
  rims: [[SOLID.cliff, ['rock', 'obsidian', 'rock_large'], 0.4], [SOLID.void, ['rock', 'obsidian'], 0.15]], crumbs: ['rock', 'bones'],
};

/** In Karhaz’ Kaserne. Rechte Winkel, gerade Reihen, alles hat seinen Platz, nur die Soldaten sind tot. Licht: Feuerkörbe in den Hofecken. */
export const ARSENAL: Look = {
  base: SOLID.wall, floor: G.stone, swept: true, route: 'ortho', way: { half: 3.2, ground: G.stone, rough: 0, trail: G.tile, track: 1.6 },
  land(c, _p, at) { lake(c, at(76, 30), 26, SOLID.cliff, 3); lake(c, at(146, 20), 12, SOLID.cliff, 3); lake(c, at(104, 26), 12, SOLID.lava, 1); },
  shape: { _: square(1, 0.9), S: blob(1.2), B: square(1, 0.8), X: square(0.9, 0.9, 0.3) },
  rooms: {
    S: ort('Vor dem Kasernentor', {
      floor: [[G.dirt, 2, 0, 7, 6, 1.4, 0, 'rund']],
      tall: [['charred_tree', 3, -8, 0.3, 1.7, 1]],
      set: [['banner_torn', -5.4, -5.6, 0.2], ['weapon_rack', 6.8, -3.4, -0.9], ['bones', 2.6, 5.4], ['bones', 5.6, 3, 1], ['skull_pile', 4, 7], ['crate', 7.4, 1.8, 0.3, 1, 2], ['fence', -7.6, -2, 1.2, 1, 1], ['brazier', -6.6, 3, 0, 1.2], ['brazier', -2.6, 7, 0, 1.2]],
    }),
    // Ständer an allen Wänden, Klingen nach Länge sortiert, in der Mitte der Schleifstein
    A: ort('Die Waffenkammer', {
      riss: [[SOLID.ruin, 3.4, 3.6, 3, 1.1, 0.35, -0.785]],
      view: 'karte', mark: [4.6, -3.4],
      floor: [[G.tile, 0, 0, 12, 10.8, 0.1], [G.wood, -7.6, 0, 2.6, 8, 0.1], [G.wood, 8.6, 3, 2, 5, 0.1]],
      tall: [...[-7, -4, -1, 2, 5].map((f, i): Piece => ['weapon_rack', -10.8, f, Q, 1.1, i % 3]), ['pillar', -7, -8.6, 0, 1], ['pillar', 8.6, -8.6, 0, 1]],
      set: [['weapon_rack', 5.4, -9, 0, 1.1, 1], ['weapon_rack', 10.6, 0.4, -Q, 1.1, 2], ['weapon_rack', 10.6, 3.6, -Q, 1.1, 0], ['weapon_rack', 10.6, 6.6, -Q, 1.1, 1], ['millstone', -6.4, 3.4, 0.4, 0.75, 1020], ['anvil', -6, -4, 0.3], ['crate', -6, -6.4, 0.1, 1, 3], ['crate', -6.4, 7.6, 0.2, 1, 2], ['banner', 2.4, -9.6, 0], ['brazier', 7.6, -5.6, 0, 1.2], ['table', 7.4, 2.4, -Q]],
    }),
    // Auf dem Sand stehen noch die Übungspuppen in zwei Reihen
    B: ort('Der Exerzierplatz', {
      riss: [[SOLID.lava, -7.6, 0, 1.4, 5.4, 0.35, 0, 'rund']],
      view: 'karte',
      floor: [[G.sand, 0, 0, 9.4, 8, 0.4], [G.tile, 0, -10.6, 14, 1.4, 0]],
      tall: [...[-12, -8, 8, 12].map((r): Piece => ['banner', r, -10.6, 0]), ['statue', -13.2, -4, Q, 1.3, 0]],
      set: [...reihe('prop_beam', 3, -9.4, -4.4, -9.4, 4.4, Q, 0.8, 0), ...reihe('weapon_rack', 2, -13, 0.6, -13, 4, Q, 1.1), ['fence', 4.6, -7.6, 0, 1, 0], ['fence', 8, -7.6, 0, 1, 0], ['brazier', -12.6, -8.6, 0, 1.3], ['brazier', 12.6, -8.6, 0, 1.3], ['crate', 12.4, 8.4, 0.2, 1, 3], ['barrel', -12.4, 9, 0, 1, 3], ['bones', 5, -4.4], ['skull_pile', -6.4, 2]],
    }),
    K: ort('Die Arrestzelle', {
      view: 'karte',
      floor: [[G.tile, 0, 0, 8, 7, 0.1], [G.dirt, 4, -3.4, 3, 2.6, 0.6]],
      tall: [['cage', 4.4, -4.6, 0.3, 1.2, 0], ['cage', 0.8, -5.4, -0.2, 1.2, 1], ['chain_pillar', 6.8, -0.8, -Q, 1]],
      set: [['bunk', 6.6, 2.6, -Q, 1, 0], ['table', 1.4, 4.6, 0.2, 1, 1], ['bones', 3.4, -1.6], ['urn', 5, 5.2]],
    }),
    // Zwei Reihen Betten, jedes gemacht. Auf einem liegt noch ein Buch
    C: ort('Die Schlafbaracken', {
      riss: [[SOLID.ruin, -4.4, 4.4, 3.6, 1, 0.35, -0.785], [SOLID.ruin, 4.4, -4.4, 3.6, 1, 0.35, -0.785]],
      view: 'karte', mark: [1, 7.4],
      floor: [[G.wood, 0, 0, 12, 11, 0.1]],
      tall: [...[-1.6, 1.4, 4.4, 7.4].map((r, i): Piece => ['bunk', r, -9.4, 0, 1, i % 3]), ['pillar', -8, -9, 0, 1]],
      set: [...[-6.6, -3.6, -0.6].map((f, i): Piece => ['bunk', 11, f, -Q, 1, (i + 1) % 3]), ...[2, 5, 8].map((f, i): Piece => ['bunk', -11, f, Q, 1, i % 3]), ['book_pile', 7.4, -6.6, 0.4, 0.8, 1020], ['fur_rug', 6.4, -4.4, 0.2, 0.9, 1020], ['table', -7.4, 4.4, 0.2], ['crate', 9.6, 8.4, 0.2, 1, 1], ['brazier', 5.6, 4.8, 0, 1], ['weapon_rack', -6.4, 9.6, Math.PI]],
    }),
    // Die schwarze Sonne im Pflaster, dahinter der Feldherr, dem alle Fahnen gehörten
    D: ort('Der Fahnenhof', {
      riss: [[SOLID.lava, 0, 6.6, 6, 1.5, 0.35, 0, 'rund']],
      view: 'karte', mark: [-2.6, 7.4],
      floor: [[G.tile, 0, 0, 13, 12, 0.1], [G.stone, 0, 0, 7, 7, 0, 0, 'rund']],
      tall: [['statue_giant', -5.4, -7.6, Q / 2, 0.85, 1], ...[-8.4, -5, 5, 8.4].map((d): Piece => ['banner', d < 0 ? 12 : d + 2, d < 0 ? d : -11, d < 0 ? -Q : 0])],
      set: [['brazier', -2, -8.4, 0, 1.3], ['brazier', -8.6, -3.4, 0, 1.3], ['weapon_rack', 2, -11, 0, 1.1], ['weapon_rack', -12, 4.4, Q, 1.1], ['pillar', -11.6, 9.6, 0, 1], ['pillar', 11.4, 9.6, 0, 1], ['crate', 9, 10, 0.2, 1, 3], ['bones', 6.4, 5], ['skull_pile', -8, 6]],
      more(_s, x) { F.blackSun(x, 3.4, 8.4, 10); },
    }),
    X: ort('Das Hintertor', {
      view: 'karte',
      floor: [[G.dirt, 0, 0, 8, 7, 1.2, 0, 'rund'], [G.tile, -3, 4, 4, 3, 0.4]],
      tall: [['tower_ruin', -2.6, -8, 0, 0.95, 0], ['tower_ruin', 6.6, -7.6, 0, 0.85, 1]],
      set: [['fence', 8.8, -2, Q, 1, 0], ['fence', 8.8, 1.6, Q, 1, 1], ['weapon_rack', 2, -8, 0, 1.1], ['brazier', 3.6, -5.6, 0, 1.2], ['cart', 7.4, 6.4, 0.7, 1, 0], ['crate', 4.6, 8, 0.2, 1, 3], ['barrel', 8, 3.8, 0, 1, 3], ['rubble', -8, -5, 0.3], ['bones', 4, 3.4]],
    }),
  },
  legs(c, p) {
    const at = (a: string, b: string, t: number, ...l: Piece[]) => amWeg(c, p, a, b, t, ...l);
    at('S', 'A', 0.6, ['pillar', 3.4, 0, 0, 1], ['pillar', -3.4, 0, 0, 1]); at('A', 'B', 0.5, ['banner', 3.2, 0, 0], ['weapon_rack', -3.3, 0, Q]); at('B', 'C', 0.5, ['brazier', 3.1, 0, 0, 1.2], ['crate', -3.2, 0, 0.1, 1, 3], ['barrel', -3.1, 1.6, 0, 1, 3]); at('C', 'D', 0.5, ['banner', 3.2, 0, 0], ['banner', -3.2, 0, 0]); at('D', 'X', 0.5, ['rubble', 3.2, 0, 0.2], ['brazier', -3.1, 0, 0, 1.2]);
  },
  rims: [[SOLID.wall, ['crate', 'barrel'], 0.06], [SOLID.ruin, ['rubble', 'crate'], 0.2], [SOLID.cliff, ['rock'], 0.3]], crumbs: ['rock', 'bones'],
};

/** Zwischen den Ascheschloten. Runde Krater mit aufgeworfenem Rand, in jedem ein Schlot mit eigener Krankheit: Er hustet, er ist verstopft, er schwankt. */
export const VENTS: Look = {
  base: SOLID.cliff, floor: G.ash, swept: true, route: 'straight', way: { half: 2.9, ground: G.ash, rough: 0.9, trail: G.dirt },
  land(c, _p, at) { for (const [x, z, r] of [[110, 30, 13], [122, 48, 10], [104, 12, 10], [138, 100, 20], [20, 100, 14]] as const) lake(c, at(x, z), r, SOLID.void, 1.6); lake(c, at(22, 24), 14, SOLID.lava, 2); },
  shape: { _: bowl(SOLID.ruin, 2.6), S: blob(1.4) },
  rooms: {
    S: ort('Der Ascheweg', {
      floor: [[G.dirt, 0, 3, 5, 6, 1.4, 0, 'rund']],
      tall: [['charred_tree', -3, -7.6, 0.2, 1.7, 2]],
      set: [['cart', 8.4, -1.6, -1.2, 1, 1], ['sacks', 7, 1.4, 0.4], ['lava_vent', -7, 1.4, 0, 0.8, 0], ['rock_large', 5, -7.2, 0, 0.8], ['fence', -6, 5.6, 1, 1, 0], ['lantern', 5.6, 5.4, 0, 1.1, 0], ['bones', -3.4, 7]],
    }),
    // Er spuckt Brocken, und zwar im Takt
    A: ort('Der hustende Krater', {
      core: 2.9,
      riss: [[SOLID.lava, 0, 0, 3.1, 2.2, 0.35, 0, 'rund']],
      mark: [-5.4, 4],
      floor: [[G.ember, -5.4, -3.8, 3, 2.4, 0.8, 0, 'rund'], [G.dirt, 3, 4, 5, 4, 1.4, 0, 'rund']],
      tall: [['chimney', -7, -5.6, 0.5, 1.3, 0]],
      set: [['rock_large', -9.6, 0, 0.3, 0.9], ['rock_large', 7, 5, 1, 0.8], ['rock', -3.6, -6.4], ['rock', 5.4, 1.6, 0, 1.2], ['rock', 3.8, 7, 0, 1.4], ['lava_vent', 8.6, 0, 0, 1, 1], ['lava_vent', -2.4, 8.4, 0, 0.8, 2], ['barrel', -8.6, 6, 0, 1, 3], ['skull_pile', 5.8, 8]],
    }),
    K: ort('Verstopfter Schlot', {
      floor: [[G.dirt, 1.4, -3, 4, 3, 1, 0, 'rund']],
      tall: [['chimney', 2.6, -5.4, 0, 1, 1]],
      set: [['rubble', 0, -5.6, 0.3], ['rubble', 5, -3.4, 1], ['rubble', 3.4, -2.8, 2, 0.8], ['crate', -4.8, -3, 0.3, 1, 2], ['weapon_rack', 5.6, 1.6, -1.3], ['bones', 3, 5]],
    }),
    B: ort('Kleiner Krater', {
      riss: [[SOLID.lava, -4.6, 4, 3.2, 2.2, 0.35, 0, 'rund']],
      floor: [[G.ember, 2, 4.6, 3, 2, 0.8, 0, 'rund']],
      set: [['lava_vent', 4.4, 4.8, 0, 1, 0], ['lava_vent', 0.8, 6.8, 0, 0.8, 1], ['lava_vent', 4.8, -4.6, 0, 0.9, 2], ['obsidian', 6.4, 2.8, 0, 1.3], ['rock_large', -5.4, 4.4, 0, 0.8], ['obsidian', 2, -6.8, 0, 1.2], ['bones', -5.4, -1.6]],
    }),
    // Zwei Schlote aus einem Fuß; dazwischen stapelte jemand seine Fässer
    C: ort('Der Doppelschlot', {
      riss: [[SOLID.void, -3.8, 5.6, 2.6, 1.7, 0.35, 0, 'rund'], [SOLID.void, 4.4, 4.6, 3, 1.9, 0.35, 0, 'rund']],
      mark: [3.4, 5.4],
      floor: [[G.ember, 6, -3.4, 3.4, 3, 0.8, 0, 'rund'], [G.stone, 0, 4, 6, 4, 1, 0, 'rund']],
      tall: [['chimney', 5, -6.4, -0.3, 1.2, 0], ['chimney', 9, -2.4, -0.8, 1.05, 0]],
      set: [['barrel', 7.4, 1.6, 0, 1, 3], ['barrel', 6.2, 3, 0, 1, 0], ['ore_cart', 8.6, 5.4, -0.6, 1, 1], ['coal_heap', -4.6, 7.8, 0.3, 0.8, 0], ['rock_large', -6.4, -6, 0, 0.9], ['rubble', -3.8, -7.6, 0.3], ['obsidian', 0.4, 9.6, 0, 1.2], ['lantern', -7.6, 4.4, 0, 1.1, 0]],
    }),
    // Vier Ketten halten ihn noch. Man müsste sie nur lösen
    D: ort('Schlot an der Schlucht', {
      riss: [[SOLID.void, 8.4, -3.6, 3.4, 4, 0.35, 0, 'rund']],
      mark: [-5, -3.6],
      floor: [[G.stone, -5.4, -4, 5, 4, 0.8, 0, 'rund'], [G.dirt, -6, 4, 4, 3.4, 1.2, 0, 'rund']],
      tall: [['chimney', -6.8, -7.4, 0.4, 1.4, 0], ['chain_pillar', -9.8, -4, 0.8, 1.2], ['chain_pillar', -2.6, -9, 0.2, 1.2]],
      set: [['chain_pillar', -8.6, 1.4, 1.4, 1], ['rubble', -7.4, 5.4, 0.4], ['rock_large', 7.6, -5, 0.4, 0.8], ['obsidian', 5.4, -8, 0, 1.4], ['crate', -4.4, 7.8, 0.3, 1, 3], ['bridge_rail', 8, 3, -Q / 2], ['bones', 4.8, 4.8], ['lava_vent', 4, 8, 0, 0.8, 1]],
    }),
    X: ort('Jenseits der Schlucht', {
      riss: [[SOLID.void, 8.4, 3, 4, 5, 0.35, 0, 'rund']],
      floor: [[G.dirt, 1, 0, 8, 7, 1.4, 0, 'rund'], [G.moss, 4, 5, 4, 3, 1.2, 0, 'rund']],
      tall: [['tower_ruin', 4, -8.4, -0.2, 0.95, 0], ['charred_tree', 9.4, -3, 1, 1.6, 0]],
      set: [['tent', 7.8, 2, -1.2, 0.9, 0], ['campfire', 5.2, 4, 0, 0.9, 1], ['log', 3, 6.4, 0.5, 0.8, 0], ['banner', 1.2, -6.8, 0], ['weapon_rack', 6.8, -4.6, -0.5], ['fence', -5.8, 5.4, 0.8, 1, 0], ['stump', 8, 7], ['crate', -1.4, -8.4, 0.2, 1, 3]],
    }),
  },
  legs(c, p) {
    const at = (a: string, b: string, t: number, ...l: Piece[]) => amWeg(c, p, a, b, t, ...l);
    at('S', 'A', 0.5, ['rock_large', 3.6, 0, 0.3, 0.7], ['lava_vent', -3.2, 0, 0, 0.7, 0]); at('A', 'B', 0.5, ['rock', 3, 0], ['obsidian', -3.1, 0, 0, 1.1]); at('B', 'C', 0.5, ['lantern', 2.9, 0, 0, 1.1, 0], ['rock_large', -3.6, 0, 0, 0.7]); at('C', 'D', 0.5, ['lava_vent', 3.2, 0, 0, 0.7, 1], ['rock', -3, 0.6]); at('A', 'K', 0.5, ['rubble', 3, 0, 0.2, 0.8]);
    at('D', 'X', 0.2, ['pillar_broken', 3.1, 0, 0.2, 0.9, 0], ['pillar_broken', -3.1, 0, 0.2, 0.9, 1]); at('D', 'X', 0.8, ['lantern', 2.9, 0, 0, 1.1, 0], ['lantern', -2.9, 0, 0, 1.1, 0]);
  },
  rims: [[SOLID.cliff, ['rock', 'rock_large'], 0.4], [SOLID.ruin, ['rock', 'rubble', 'obsidian'], 0.35], [SOLID.void, ['rock'], 0.15]],
};

/** In der Urnenhöhle. Enge Gänge, dann Kammern voller Urnen; je tiefer, desto violetter. Ganz am Ende fällt wieder Tageslicht auf Gräber. */
export const URNS: Look = {
  base: SOLID.cliff, floor: G.dirt, swept: true, way: { half: 2.6, ground: G.dirt, rough: 1.3, trail: G.stone, track: 1 },
  land(c, _p, at) { lake(c, at(20, 66), 9, SOLID.void, 2); lake(c, at(116, 36), 9, SOLID.lava, 1.6); },
  shape: { _: blob(2.2, 1.1, 0.9) },
  rooms: {
    S: ort('Der Höhlenmund', {
      floor: [[G.moss, 3, 3, 5, 4, 1.4, 0, 'rund'], [G.stone, -3, -3, 4, 2.4, 0.8, 0, 'rund']],
      tall: [['rock_large', 2, -8.4, 0.2, 1]],
      set: [['lantern', -5.8, -3, 0, 1.2, 0], ['candles', -1.2, -6.4], ['urn', -6, 1, 0, 1.3], ['urn', -5.6, 2.4, 0, 1.1], ['tent', 6.6, -3, -1, 0.85, 1], ['crate', 6.8, 1, 0.3], ['rock', 4.4, 5.4], ['bush', 6, 3.4]],
    }),
    // Vom Boden bis zur Decke Urnen. Aus einer flüstert es
    A: ort('Kammer der tausend Urnen', {
      riss: [[SOLID.water, -5.2, 3.6, 3, 1.7, 0.35, 0, 'rund']],
      mark: [-5.4, 2.6],
      floor: [[G.corrupted, 0, 0, 6, 5.4, 1.2, 0, 'rund'], [G.stone, 0, 0, 3.4, 3, 0.6, 0, 'rund']],
      tall: [['monolith', 5.4, -5.4, -0.5, 1, 1]],
      set: [...urnen(5, 7.6, -1.6, 1.1, 1), ...urnen(4, 8.6, 0.6, 1.1, 1), ...urnen(4, -7.6, 5.4, 1.05, 1), ...urnen(4, -1, 7.8, 1.1), ['urn', -8.8, 0.4, 0, 1.3], ['urn', -8.6, 1.8, 0, 1.1], ['candles', 4.4, -3.6], ['candles', -6.6, 0], ['candles', 1.6, 6.6], ['skull_pile', -3.4, 6.4]],
    }),
    B: ort('Der Knochengang', {
      floor: [[G.stone, 0, 0, 4, 3, 1, 0, 'rund']],
      tall: [['giant_ribs', -4.6, -0.6, 0.3, 0.9, 2]],
      set: [['skull_pile', -4.4, 4], ['bones', -2.6, 4.8], ['bones', 3.6, -4], ['candles', 2.6, -4.8], ['urn', 4.8, 3.4, 0, 1.2], ['rock', -5.6, -4.4]],
    }),
    // Hier verbrennen sie, was in den Urnen war
    C: ort('Die Heizkammer', {
      core: 2.3,
      riss: [[SOLID.lava, 0, 0, 2.7, 1.5, 0.35, 0, 'rund']],
      mark: [0.6, -5],
      floor: [[G.ember, 0, -5, 4, 2, 0.8, 0, 'rund'], [G.stone, 0, 1, 5, 4, 0.8, 0, 'rund']],
      tall: [['chimney', -4.4, -8, 0.2, 0.85, 0], ['coal_heap', 4.6, -6.4, 0.2, 0.9, 1]],
      set: [['ore_cart', 6, 4.6, -0.7, 0.9, 2], ['brazier', -4.6, -3.8, 0, 1.1], ['brazier', 3.4, -3.6, 0, 1.1], ['urn', -3.6, 6, 0, 1.2], ['urn', -2.2, 6.6, 0, 1.2], ['urn', -0.8, 6.8, 0, 1.2], ['skull_pile', 3.4, 6.4], ['rune_stone', -7, 3.6, 0.6], ['bones', 1.8, 5.2]],
    }),
    D: ort('Tropfengang', {
      riss: [[SOLID.water, 2.4, 4.2, 3, 1.7, 0.35, 0, 'rund']],
      floor: [[G.shallow, 2.4, 3.6, 3.4, 2.6, 0.8, 0, 'rund']],
      tall: [['crystal_blue', 5.4, 1.4, 0.4, 1]],
      set: [['mushroom_glow', 0.4, 5.6, 0, 1.2], ['mushroom_glow', 4.6, 4.8, 0, 1], ['mushroom_glow', -3.8, 3.4, 0, 0.9], ['rock', -4.6, -4], ['urn', 4.4, -3, 0, 1.1], ['candles', -2, -4.8]],
    }),
    // Käfige für die Lebenden, Urnen für die Toten, und in der Mitte der Stein, der beide festhält
    E: ort('Das Seelengefängnis', {
      riss: [[SOLID.void, 6.4, 1, 2.4, 4, 0.35, 0, 'rund']],
      mark: [4.8, 1.4],
      floor: [[G.corrupted, 0, 0, 7, 6, 1.2, 0, 'rund']],
      tall: [['monolith', 3, -6.6, -0.2, 1.4, 0], ['chain_pillar', 6.6, -4.6, -0.6, 1], ['chain_pillar', -0.6, -7.2, 0.3, 1]],
      set: [['cage', 8, -1.6, -0.9, 1.1, 1], ['cage', 7.4, 4.6, -1.2, 1.1, 0], ...urnen(4, -6.8, 4.4, 1.05, 1), ['urn', -3.4, 6.8, 0, 1.3], ['urn', -2, 7.2, 0, 1.1], ['candles', 1.6, -5], ['candles', 4.6, -5.4], ['candles', -6.4, 1.6], ['skull_pile', 3, 6.4], ['bones', 1.4, 5]],
    }),
    // Licht. Und Gräber, vor denen jemand Blumen gepflanzt hatte
    X: ort('Der Ausgang ins Licht', {
      floor: [[G.moss, 0, -1, 9, 6, 1.6, 0, 'rund'], [G.dirt, -4, 4, 4, 3, 1.2, 0, 'rund']],
      tall: [['tree_dead', -1.4, -8.2, 0.2, 1.4, 0]],
      set: [['gravestone', 1.6, -6.4, -0.1], ['gravestone', 4, -5.8, -0.2], ['gravestone', 6.2, -4.6, -0.4], ['gravestone', 3.2, -8, -0.1], ['gravestone', -5.4, -5.4, 0.3], ['flower_bed', 2.8, -4.8, -0.2, 0.8, 0], ['candles', 5, -4.2], ['garden_bench', -7.2, -1.6, 1], ['campfire', -4.4, 4.6, 0, 0.9, 1], ['log', -6.6, 5.4, 1.1, 0.8, 0], ['fence', 0.6, 8.6, 0, 1, 0], ['fence', -3, 8.4, 0.2, 1, 1], ['bush', 7.6, -2.4]],
    }),
  },
  legs(c, p) {
    const at = (a: string, b: string, t: number, ...l: Piece[]) => amWeg(c, p, a, b, t, ...l);
    for (const [a, b] of [['S', 'A'], ['A', 'B'], ['B', 'C'], ['C', 'D'], ['D', 'E'], ['E', 'X']] as const) { at(a, b, 0.35, ['candles', 2.6, 0], ['urn', 2.7, 1, 0, 1.2], ['rock', -2.8, 0.4]); at(a, b, 0.8, ['urn', -2.7, 0, 0, 1.2], ['candles', -2.6, 1]); }
  },
  rims: [[SOLID.cliff, ['rock', 'rock_large', 'rock'], 0.4]], crumbs: ['bones', 'rock', 'bones'],
};

/** In der Knochenschlucht. Weite Arenen für eine Bestie, die alles umrennt; jeder Raum zeigt, was sie zuletzt umgerannt hat. */
export const TUSK: Look = {
  base: SOLID.cliff, floor: G.dirt, swept: true, way: { half: 4.6, ground: G.dirt, rough: 1.6, trail: G.ash },
  land(c, _p, at) { lake(c, at(84, 84), 12, SOLID.ruin, 2); lake(c, at(20, 88), 12, SOLID.void, 2); lake(c, at(116, 20), 14, SOLID.ruin, 2); },
  shape: { _: blob(1.9, 1.12, 0.95) },
  rooms: {
    S: ort('Der letzte Karren', {
      floor: [[G.ash, 0, -3, 6, 4, 1.4, 0, 'rund']],
      tall: [['rock_large', 5, -7.4, 0.3, 1.2]],
      set: [['cart', -3, -9.4, 1.4, 1, 1], ['crate', 0.4, -6.4, 0.6], ['crate', -5.4, -5.8, 1.2, 1, 1], ['barrel', -6.6, -3.4, 0, 1, 2], ['sacks', 2.4, -7.2, 0.3], ['bones', 6, 2.4], ['fence', -7.4, 2.6, 1.3, 1, 1], ['lantern', 7.4, -2.4, 0, 1.1, 0], ['skull_pile', 5.6, 5.4]],
    }),
    // Drei Wagen auf einem Haufen, daneben die Knochen der Zugtiere
    A: ort('Rostzahns Futterplatz', {
      riss: [[SOLID.void, -8.6, 5.6, 4.6, 3.6, 0.35, 0, 'rund']],
      mark: [-4, 5],
      floor: [[G.ash, -2, 2, 8, 7, 1.6, 0, 'rund'], [G.stone, 6, 6, 4, 3, 1.4, 0, 'rund']],
      tall: [['giant_ribs', -8.6, -3.6, 0.6, 1.4, 2], ['rock_large', 6, -8.4, 0.4, 1.3]],
      set: [['cart', 6.4, 5.4, 2.2, 1.1, 1], ['cart', 8.6, 2.4, 0.4, 1, 1], ['crate', 5.4, 8, 0.6, 1, 2], ['barrel', 9.4, 5.6, 0, 1, 2], ['skull_pile', -8.6, 3.4, 0, 1.2], ['skull_pile', -6.6, 8.4], ['bones', -4.4, -4.6], ['bones', 1.6, 7.4], ['bones', -9, 6], ['rock', 3, 10]],
    }),
    // Man geht durch ein Gerippe hindurch wie durch einen Säulengang
    B: ort('Unter den Rippen', {
      riss: [[SOLID.ruin, 8, 4.4, 3, 2.4, 0.35, 0, 'rund']],
      floor: [[G.ash, 0, 0, 10, 4, 1, 0, 'rund']],
      tall: [['giant_ribs', -4.4, -5.4, Q, 1.7, 0], ['giant_ribs', 6, -6.4, Q, 1.2, 0]],
      set: [['skull_pile', 0.6, -6.6, 0, 1.2], ['bones', -7.6, 4, 0.4], ['bones', 2.6, 5.6, 1], ['rock_large', -5.6, 6.4, 0.3, 0.8], ['rock_large', 7.8, 5.4, 1, 0.8], ['obsidian', 1, 7.8, 0, 1.2]],
    }),
    // Säulen, Mauern, Statuen: Nichts davon steht noch gerade
    C: ort('Der Rammplatz', {
      riss: [[SOLID.cliff, -5.4, -1.6, 2, 1.5, 0.35, 0, 'rund'], [SOLID.cliff, 2.4, 6, 2.1, 1.5, 0.35, 0, 'rund'], [SOLID.cliff, 5.4, -6, 2, 1.5, 0.35, 0, 'rund']],
      mark: [-5, 1.6],
      floor: [[G.tile, 0, 0, 9, 8, 1.6, 0, 'rund'], [G.stone, 0, 0, 5, 4.4, 1, 0, 'rund']],
      tall: [['pillar', -8, -6, 0, 1.2], ['pillar', 7.4, -7.4, 0, 1.2], ['tower_ruin', -11.4, -2, 0.8, 0.95, 1]],
      set: [['pillar_broken', -7.6, 4.8, 0.4, 1.2, 0], ['pillar_broken', -3.6, 8.6, 0.2, 1.2, 1], ['pillar_broken', 7.6, 3.4, -0.4, 1.2, 2], ['pillar_broken', 5.4, 7.8, 0.6, 1.2, 0], ['statue_broken', -9.6, 1.6, 0.9, 1.4, 2], ['rubble', -10, 5, 0.3, 1.1], ['rubble', 9.4, 0.6, 1], ['rubble', -5.4, -6.6, 2], ['cart', 9, 6.4, 1.2, 1, 1], ['bones', 2.4, 6]],
    }),
    // Der Eingang ist der Schädel seines Vorgängers
    D: ort('Rostzahns Bau', {
      riss: [[SOLID.void, 10.8, 8.4, 6, 4, 0.35, 0, 'rund']],
      mark: [5, 3.4],
      floor: [[G.ash, 0, 0, 11, 9, 1.4, 0, 'rund'], [G.dirt, 4, 5, 6, 4, 1.4, 0, 'rund']],
      tall: [['giant_skull', 2.4, -7, 0, 1, 0], ['giant_ribs', 11, -5, -0.7, 1.3, 2]],
      set: [['skull_pile', -4.6, -7.4, 0, 1.2], ['skull_pile', 8, -6.6, 0, 1.1], ['barrel', 9.6, 0.6, 0, 1, 3], ['crate', 10.6, 2.6, 0.4, 1, 2], ['cart', 8.4, 7.4, 2.4, 1, 1], ['sacks', 5.6, 9.4, 0.4], ['rock_large', -4, 9.4, 0.4, 0.9], ['rock_large', -6.4, -8, 1, 1], ['bones', 1.6, 6.4], ['bones', -3.4, 6.4], ['bones', -2.4, -5]],
    }),
  },
  legs(c, p) {
    const at = (a: string, b: string, t: number, ...l: Piece[]) => amWeg(c, p, a, b, t, ...l);
    at('S', 'A', 0.5, ['rock_large', 5, 0, 0.3, 0.9], ['bones', -3.4, 0]); at('A', 'B', 0.4, ['cart', 4.6, 0, 0.5, 1, 1], ['rock_large', -5, 0.4, 0, 0.8]); at('A', 'B', 0.8, ['skull_pile', 3.8, 0, 0, 1.1], ['bones', -3.6, 0]); at('B', 'C', 0.5, ['rubble', 4.4, 0, 0.3], ['pillar_broken', -4.4, 0, 0.2, 1, 1]); at('C', 'D', 0.4, ['pillar_broken', 4.4, 0, 0.3, 1, 2], ['rock_large', -5, 0, 0.6, 0.9]); at('C', 'D', 0.8, ['skull_pile', 3.9, 0, 0, 1.2], ['skull_pile', -3.9, 0, 0, 1.1]);
  },
  rims: [[SOLID.cliff, ['rock', 'rock_large', 'bones'], 0.4], [SOLID.ruin, ['rubble'], 0.3], [SOLID.void, ['rock'], 0.15]], crumbs: ['bones', 'rock', 'bones'],
};

/** Auf den Glutinseln. Trittsteine über einem Strom aus Lava, auf jeder Insel ein anderes Zeichen des Rufers. Licht: überall Glut von unten. */
export const CALLER: Look = {
  base: SOLID.lava, floor: G.ash, swept: true, way: { half: 2.6, ground: G.stone, lay(c, l) { for (const q of sample(l.pts, 4.4)) c.carve(sdCircle(q.x, q.z, 3.3), q, 5, G.stone, 0.25); } },
  land(c, _p, at) { lake(c, at(140, 112), 24, SOLID.cliff, 5); lake(c, at(72, 16), 22, SOLID.cliff, 5); lake(c, at(16, 112), 14, SOLID.cliff, 4); },
  shape: { _: blob(2, 1, 1) },
  rooms: {
    S: ort('Das Schlackenufer', {
      floor: [[G.dirt, 1, -1, 6, 5, 1.2, 0, 'rund']],
      tall: [['charred_tree', 2.4, -7.6, 0.4, 1.6, 0]],
      set: [['cart', 8, -1.4, -1, 0.9, 1], ['barrel', 6.6, 1.4, 0, 1, 3], ['lantern', -6.4, -2.6, 0, 1.1, 0], ['obsidian', -5, -5.4, 0, 1.2], ['skull_pile', 5, 5], ['banner_torn', 2.4, 6.8, 0.1], ['bones', -1, -6.4]],
    }),
    // Rauch aus vier Schalen; dahinter könnte jeder stehen
    A: ort('Insel der Rauchsäulen', {
      riss: [[SOLID.lava, -6, 0.4, 2.7, 2.3, 0.35, 0, 'rund']],
      mark: [-4.4, -3.4],
      floor: [[G.ember, 0, 0, 5, 4.4, 1.2, 0, 'rund'], [G.stone, 0, 0, 2.6, 2.4, 0.6, 0, 'rund']],
      tall: [['rune_stone', -7.6, -4.4, 0.6, 1.6]],
      set: [['brazier', -7, 1, 0, 1.4], ['brazier', -1.6, -7, 0, 1.4], ['brazier', 7, 1.4, 0, 1.4], ['brazier', 5, 6, 0, 1.4], ['skull_pile', -5.6, -6.4], ['skull_pile', 7.8, -1.6], ['banner_torn', 3.4, 7.8, 0.2], ['bones', 5.6, 3.6], ['obsidian', -5.6, 5, 0, 1.2]],
    }),
    B: ort('Die Schwarze Klippe', {
      riss: [[SOLID.lava, -5.6, -0.8, 2.4, 3.2, 0.35, 0, 'rund'], [SOLID.lava, 2.4, 6.6, 3.2, 1.4, 0.35, 0, 'rund']],
      floor: [[G.stone, 0, 0, 5, 5, 1, 0, 'rund']],
      tall: [['obsidian', -5.2, -3.4, 0.4, 2.4, 0], ['obsidian', -5.8, 1, 1, 1.9, 1]],
      set: [['obsidian', -4, 5, 0, 1.3], ['obsidian', 4.6, -4.4, 0, 1.2], ['bones', 2, 5.6], ['skull_pile', 5, 4]],
    }),
    // Sechs Runen im Kreis. Tritt man hinein, wird es still
    C: ort('Insel im Rauch', {
      core: 2.7,
      riss: [[SOLID.lava, 0, 0, 2.9, 1.9, 0.35, 0, 'rund']],
      mark: [0.4, -5.8],
      floor: [[G.ember, 0, 0, 7.4, 7, 0.8, 0, 'rund'], [G.ash, 0, 0, 5.6, 5.2, 0.4, 0, 'rund']],
      tall: [['rune_stone', -4, -7, 0.3, 1.6], ['rune_stone', 4.8, -6.4, -0.5, 1.6]],
      set: [['rune_stone', 7.8, 2.4, -1.6, 1.4], ['rune_stone', 4.4, 7, -2.4, 1.4], ['rune_stone', -4.4, 7.2, 2.4, 1.4], ['rune_stone', -8, 1.6, 1.6, 1.4], ['brazier', 1.6, -8.6, 0, 1.3], ['skull_pile', 0.4, 8], ['banner_torn', -6.6, 5, 0.8], ['bones', 5.4, 4.8]],
    }),
    D: ort('Die Knocheninsel', {
      riss: [[SOLID.lava, 4, -4.8, 3.2, 1.6, 0.35, -0.3, 'rund']],
      floor: [[G.dirt, 0, 0, 5, 4.4, 1, 0, 'rund']],
      tall: [['giant_ribs', -0.4, -6.4, Q, 1.1, 0]],
      set: [['skull_pile', 5.8, -3.2, 0, 1.1], ['bones', -4.4, 3.4], ['bones', -5.4, -3.4], ['weapon_rack', 6, 2, -1.2], ['obsidian', -2, 6, 0, 1.2]],
    }),
    // Zwölf Strahlen aus Glut laufen auf den Stein zu, vor dem er tanzt
    E: ort('Der Rufplatz', {
      riss: [[SOLID.lava, -7.8, 6, 3.4, 2.4, 0.35, 0, 'rund'], [SOLID.lava, 7.8, 6, 3.4, 2.4, 0.35, 0, 'rund']],
      mark: [3.6, 5.4],
      floor: [[G.stone, 0, 0, 10, 10, 1, 0, 'rund']],
      tall: [['monolith', 3.6, -8, -0.2, 1.6, 0], ['banner_torn', 0.4, -8.6, 0], ['banner_torn', 7, -7, -0.4]],
      set: [['brazier', 1, -7, 0, 1.3], ['brazier', 6.4, -5.6, 0, 1.3], ['skull_pile', 9, -2.6, 0, 1.1], ['skull_pile', -8.4, 1.6, 0, 1.1], ['rune_stone', 9.6, 2, -1.7, 1.3], ['rune_stone', -5.6, 7.8, 2.4, 1.3], ['cage', 8.4, 5.4, -1.2, 1.1, 1], ['brazier', -1.4, 9.4, 0, 1.3], ['bones', 5.6, 8.4], ['obsidian', -9, 4.6, 0, 1.3]],
      more(_s, x) { F.blackSun(x, 4, 9.6, 12, G.ember); },
    }),
  },
  rims: [[SOLID.lava, ['obsidian', 'rock'], 0.25], [SOLID.cliff, ['rock'], 0.4]], crumbs: ['rock', 'bones'],
};

/** Im alten Erztagebau. Eckige Stufen, die sich in die Grube winden; auf jeder Sohle steht anderes Gerät. Licht: Grubenlampen an den Kanten, unten glüht es. */
export const GIANT: Look = {
  base: SOLID.cliff, floor: G.dirt, swept: true, route: 'ortho', way: { half: 4, ground: G.dirt, rough: 0.3, trail: G.path },
  land(c, _p, at) { const m = at(68, 56); c.tint(sdBox(m.x, m.z, 34, 34, 0, 4), m, 50, SOLID.ruin); const q = at(68, 52); c.tint(sdBox(q.x, q.z, 20, 10), q, 32, SOLID.cliff); lake(c, at(40, 122), 18, SOLID.void, 2); lake(c, at(116, 118), 14, SOLID.lava, 2); },
  shape: { _: square(1, 0.95, 0.35), E: square(1, 0.95, 0.5) },
  rooms: {
    S: ort('Die Grubenkante', {
      floor: [[G.wood, -3, -6.4, 4, 1.6, 0.2, 0.3], [G.ash, 2, 4, 6, 3.4, 1.2, 0, 'rund']],
      tall: [['crane', -4.4, -9.6, 0.2, 1.25, 1]],
      set: [['crate', -0.4, -7, 0.2, 1, 3], ['crate', -6.8, -3.6, 0.4, 1, 2], ['bridge_rail', 4.6, 7.4, -0.5], ['bridge_rail', 1.4, 8.6, -0.2], ['ore_cart', -7.4, 2.4, 0.8, 1, 0], ['lantern', 7.4, 1, 0, 1.2, 0], ['barrel', 6.8, 3.4, 0, 1, 3], ['rock', -4, 6]],
    }),
    A: ort('Erste Sohle', {
      riss: [[SOLID.void, 0, -5.9, 5.8, 1.7, 0.35, 0, 'rund']],
      view: 'karte', mark: [-1, 5],
      floor: [[G.stone, 0, -6, 11, 4, 0.8], [G.ash, 4, 6, 7, 5, 1.2, 0, 'rund'], [G.wood, -9, 2, 2, 5, 0.2]],
      tall: [['crane', -8.4, -7.4, 0.6, 1.5, 0], ['rock_large', 5, -9.6, 0.2, 1.1], ['rock_large', 1.4, -10, 1, 0.9]],
      set: [['ore_cart', 3.4, -6.6, Q, 1, 0], ['rail_track', 7.4, -6.6, Q], ['rail_track', 11, -6.6, Q], ['ore_cart', -4.4, -7.6, Q + 0.2, 1, 1], ['crate', -9.4, 0.4, 0.1, 1, 3], ['crate', -9.4, 2.6, 0.2, 1, 2], ['barrel', -9.4, 4.8, 0, 1, 3], ['lantern', 8.4, -9, 0, 1.2, 0], ['rock_large', 8.6, 7.6, 0.4, 0.9], ['rock', 5.6, 9]],
    }),
    // In der Wand sieht man noch jeden Hieb
    B: ort('Die Schrämwand', {
      riss: [[SOLID.cliff, 5.8, -5, 3.6, 2.2, 0.35, -0.6, 'rund']],
      view: 'karte',
      floor: [[G.stone, 0, -5, 9, 3, 1]],
      tall: [['rock_large', -4.6, -8, 0, 1.3], ['rock_large', 0, -8.6, 0.6, 1.2], ['rock_large', 4.6, -8, 1.2, 1.3]],
      set: [['rubble', -2.4, -6, 0.2], ['rubble', 2.6, -5.8, 1], ['ore_cart', 6, -4.6, 1.3, 1, 0], ['weapon_rack', -7.4, -4.4, 0.6, 1.1], ['lantern', 7.6, -6.6, 0, 1.2, 0], ['lantern', -7.6, 5, 0, 1.2, 0], ['log', 4, 6.4, 0.2, 0.8, 0], ['campfire', 1, 7, 0, 0.8, 1]],
    }),
    C: ort('Zweite Sohle', {
      riss: [[SOLID.void, 7.2, 0, 3, 4.8, 0.35, 0, 'rund']],
      view: 'karte', mark: [-5, 3],
      floor: [[G.ash, -5, 4, 7, 6, 1.2, 0, 'rund'], [G.stone, 7, -5, 5, 5, 1]],
      tall: [['rock_large', 9.6, -8, 0.4, 1.3], ['rock_large', 10.4, -3.4, 1.4, 1.1], ['tower_ruin', -2, -10.4, 0, 0.75, 1]],
      set: [['ore_cart', 7.4, -5.6, -0.6, 1, 0], ['coal_heap', 9.2, 1.4, 0.3, 0.9, 0], ['crate', 1.6, -8.6, 0.2, 1, 3], ['barrel', -10, -2, 0, 1, 3], ['rubble', -10, 2, 0.2], ['rock_large', -9.4, 8.4, 0.4, 0.9], ['ore_cart', -4, 9.4, Q, 1, 1], ['lantern', 5.4, -8.6, 0, 1.2, 0], ['rock', 6, 5.6]],
    }),
    D: ort('Die Förderrampe', {
      riss: [[SOLID.lava, 0, 6.8, 5, 1.8, 0.35, 0, 'rund']],
      view: 'karte',
      floor: [[G.wood, -6, -1, 2.4, 7, 0.2]],
      tall: [['crane', -7.4, -5.4, 0.6, 1.4, 1], ['chain_pillar', -8.6, 1.6, Q, 1.1]],
      set: [['crate', -5.4, -2, 0.1, 1, 3], ['crate', -6, 4.4, 0.2, 1, 2], ['ore_cart', 6.6, 2, 0.1, 1, 0], ['tent', 6.6, -4.4, -Q, 0.85, 0], ['barrel', 7.6, 5.4, 0, 1, 3], ['lantern', -3.4, -7.4, 0, 1.2, 0], ['log', 3.4, 5.4, 0.6, 0.8, 0]],
    }),
    // Der tiefste Punkt. Unter der Kruste ist es noch flüssig
    E: ort('Der Grubengrund', {
      view: 'karte', mark: [-6.4, 4],
      floor: [[G.stone, 0, 0, 13, 12, 1.2], [G.ember, 0, 0, 7, 6.4, 1.4, 0, 'rund'], [G.ash, 0, 0, 4.6, 4, 0.8, 0, 'rund']],
      mass: [[SOLID.lava, -12.6, -9, 3.6, 3, 0.8, 0, 'rund'], [SOLID.lava, 11, 11, 3, 2.6, 0.8, 0, 'rund']],
      tall: [['rock_large', -5, -11, 0.3, 1.4], ['rock_large', 1, -12, 1, 1.2], ['rock_large', -13, -2, 0.4, 1.3], ['crane', 8.4, -10.6, -0.3, 1.5, 0]],
      set: [['ore_cart', 5, -9, 1.2, 1, 1], ['coal_heap', -9.4, -5.8, 0.3, 1, 1], ['lava_vent', -7.4, -8.4, 0, 1, 0], ['lava_vent', 9, 7.4, 0, 1, 1], ['rubble', -11.4, 3, 0.4, 1.1], ['ore_cart', -10, 9.4, 0.7, 1, 1], ['crate', 12, -4.6, 0.2, 1, 3], ['obsidian', 6.4, 10, 0, 1.3], ['lantern', 4.4, -11, 0, 1.2, 0], ['bones', 6.4, 5.4]],
    }),
  },
  legs(c, p) {
    const at = (a: string, b: string, t: number, ...l: Piece[]) => amWeg(c, p, a, b, t, ...l);
    at('S', 'A', 0.5, ['lantern', 3.6, 0, 0, 1.2, 0], ['bridge_rail', -4, 0, Q], ['bridge_rail', -4, 3.6, Q]); at('A', 'B', 0.5, ['rock_large', 4.8, 0, 0.3, 0.9], ['bridge_rail', -4, 0, Q]); at('B', 'C', 0.5, ['lantern', 3.6, 0, 0, 1.2, 0], ['ore_cart', -4, 0, 0.1, 1, 0]); at('C', 'D', 0.5, ['rock_large', 4.8, 0, 0.3, 0.8], ['lantern', -3.6, 0, 0, 1.2, 0]); at('D', 'E', 0.5, ['chain_pillar', 3.8, 0, 0, 1], ['rubble', -3.8, 0, 0.3]);
  },
  rims: [[SOLID.cliff, ['rock', 'rock_large'], 0.4], [SOLID.ruin, ['rock', 'crate'], 0.2], [SOLID.void, ['rock'], 0.15]], crumbs: ['rock', 'rock', 'rubble'],
  finish(c, p) { const k = p.byKey; rails(c, p.links.filter((l) => [k.C, k.D].includes(l.a) && l.kind === 'main').flatMap((l) => l.pts), 0.2); },
};
