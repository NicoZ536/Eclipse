/** Handgesetzte Orte der Wüste, vierter Teil: das Lampental, der Hafen ohne Wasser, die Senke ohne Licht, der bemalte Tempel. Aufbau: orte_kit.ts; was für jeden Raum der Wüste gilt: lightsands_kit.ts. */
import { G, OUT, SOLID, arch, bowl, court, lake, raum, square, type SandLook } from './lightsands_kit';
import { stapel, wege } from './lightsands_orte1';
import type { Piece } from './orte_kit';

const Q = Math.PI / 2;
/** Lampen, die niemand mehr anzündet */
const aus = (...at: [r: number, f: number, rot?: number, scale?: number][]): Piece[] => at.map(([r, f, rot = 0, scale = 1.15]) => ['brass_lamp', r, f, rot, scale, OUT]);

/** Der Lampenfresser. Ein Tal voller Lampenpfähle, und an jedem fehlt das Licht. Licht: ganz vorn eine, ganz hinten seine Beute. */
export const MOTH: SandLook = {
  land(c) { lake(c, { x: 116, z: 104 }, 20, SOLID.cliff, 3); lake(c, { x: 24, z: 72 }, 15, SOLID.cliff, 3); lake(c, { x: 90, z: 14 }, 10, SOLID.cliff, 2); },
  rooms: {
    // Sie ist so hoch aufgehängt, dass keine Motte herankommt. Bis jetzt
    S: raum('Die einzige brennende Lampe', {
      umriss: [[0, -1, 10.4, 7.6, 0, 'rund'], [2, 3, 8, 6, 0, 'rund']],
      floor: [[G.slab, 0, -5, 4.4, 2.6, 0.6, 0, 'rund'], [G.path, 2, 2, 3, 6, 1.2, -0.4]],
      tall: [['brass_lamp', 0.6, -6.6, 0, 1.9, 0]],
      set: [['dune_tent', -8, -4, 0.6, 1.05, 2], ['garden_bench', 4.4, -6.2, -0.3, 1, 0], ['urn', -1.8, -7, 0, 1.4], ['urn', -3, -6.6, 0, 1.2], ['cart', -7.8, 2.4, 1.1, 1, 0], ['crate', 8.4, -1.6, 0.4, 1, 2], ['sand_drift', -4.4, 7, 0, 1.2, 1], ['rock_large', 8.8, 2.6, 0.4, 0.7, 1]],
    }),
    // Der Tisch ist gedeckt, die Lampen sind leer. In der Reihenfolge ist es passiert
    A: raum('Der leer getrunkene Rastplatz', {
      umriss: [[0, 0, 13, 9.6, 0, 'rund'], [3, 0, 10, 9, 0.3, 'rund']],
      riss: [[SOLID.void, 11.6, 6.6, 3.6, 3, 0.35, 0, 'rund']],
      floor: [[G.path, 2, -1, 8, 6, 1.2, 0, 'rund'], [G.wood, 7, -3.4, 3, 2.4, 0.2, -0.3], [G.dirt, -6, 4.6, 3.4, 2.4, 0.8, 0, 'rund']],
      tall: [['dune_tent', 3, -6.6, 0, 1.35, 0]],
      set: [['long_table', 7.8, -3.8, -0.4, 1.1, 1], ['garden_bench', 9.6, -0.8, -1.2, 1, 0], ['campfire', 4.6, 6, 0, 1, 1], ['log', 6.6, 5.6, 0.8, 0.7, 0], ['urn', 0, -7.2, 0, 1.3], ['urn', -8.4, 0.6, 0, 1.2], ['cart', -9.6, 3.4, 1.2, 1, 1], ['bones', -4.8, 7, 0.4, 1.2], ...aus([-6, -1.4], [6.4, -6.4], [10, 2.4], [1.6, 7.8])],
    }, { stones: 2 }),
    // Alle zehn Schritte ein Pfahl. In der Mitte die Schale, aus der man sie anzündete
    B: raum('Allee der Lampenpfähle', {
      umriss: [[1, 0, 10, 8.4, 0, 'rund'], [0, -3, 7, 8, 0, 'rund']],
      floor: [[G.slab, 0, 0, 8, 7, 0.8, 0, 'rund'], [G.stone, 4.4, -3, 2.8, 2.4, 0.2, 0, 'rund'], [G.sand, 2, 6, 5, 2, 1.2, 0, 'rund']],
      tall: [['fire_bowl', 4.6, -3.8, 0, 0.75, 1]],
      set: [['urn', 7.6, -5, 0, 1.3], ['urn', 8.2, -4, 0, 1.1], ['bones', 3.6, 3.4, 0.6, 1.2], ['pillar_broken', -4.6, 6.4, 0.3, 1, 0], ...aus([1.6, -6.2, 0, 1.35], [-5.4, -4.6, 0, 1.35], [8.4, -0.8, 0, 1.35], [7.4, 3, 0, 1.35], [4.6, 6, 0, 1.35], [0.8, 7.6, 0, 1.35])],
    }, { stones: 2 }),
    // Ein einziger Sturm hat sie alle in dieselbe Richtung gelegt
    C: raum('Der staubige Windbruch', {
      umriss: [[0, 0, 13, 9.4, -0.1, 'rund'], [1, 1, 10, 9, 0, 'rund']],
      riss: [[SOLID.forest, -9.6, 7, 4, 2, 0.35, -0.3, 'rund']],
      floor: [[G.dirt, 1, -5, 6, 3, 1, 0, 'rund'], [G.dirt, 2, 5.6, 6, 2.6, 1, 0, 'rund']],
      tall: [['dead_palm', 1.4, -5.8, 0.9, 1.9, 0], ['dead_palm', 7, -6, 0.9, 1.4, 1]],
      set: [['log', -4, 5.4, 0.5, 1.2, 0], ['log', 0.4, 5, 0.5, 1.1, 1], ['log', 4.4, 6.6, 0.5, 1.25, 0], ['log', 7.8, 4, 0.5, 1, 1], ['log', 4.4, -5.6, 0.5, 1.1, 0], ['stump', -1.6, 7.2, 0, 1.3], ['stump', -1.4, -6.8, 0, 1.4], ['bones', -2, -4.6, 0.4, 1.2], ['skull_pile', 6.4, 2.6]],
    }, { stones: 2 }),
    // Ein Fass, ein Leck, und eine Spur, der man mit geschlossenen Augen folgen kann
    D: raum('Die Spur aus Öl', {
      umriss: [[0, 0, 10.6, 8.4, 0, 'rund'], [-2, -2, 9, 7, 0.3]],
      floor: [[G.wood, -4.4, -5, 4, 2.4, 0.2, 0.2], [G.dirt, -2.4, -2.4, 2, 1.6, 0.5, 0, 'rund'], [G.dirt, -0.6, 0, 1.4, 2, 0.5, -0.5, 'rund'], [G.dirt, 0.6, 3, 1.2, 1.8, 0.5, 0, 'rund']],
      tall: [['cask', -4.2, -4.8, 0.3, 1.15, 1], ['prop_beam', -8, -2.6, 0.8, 1.1, 2]],
      set: [['cask', -0.4, -6.8, 0, 0.85, 0], ['barrel', 2, -5.6, 0, 1.1, 0], ['barrel', 3.2, -5.2, 0, 1, 3], ['barrel', -7, 1.4, 0, 1, 0], ['urn', -6.4, 3, 1, 1.2], ['urn', -5, 4.6, 0, 1.3], ['crate', -7.6, 4.6, 0.3, 1, 1], ['rubble', 5.4, -6, 0.3]],
    }, { stones: 2 }),
    // Unter den Rippen liegt alles, was je geleuchtet hat
    E: raum('Das Nest des Lampenfressers', {
      umriss: [[0, 0, 15, 11.4, 0, 'rund'], [4, -3, 11, 9, 0, 'rund']],
      riss: [[SOLID.cliff, -13, 5, 4, 3, 0.35, 0, 'rund'], [SOLID.void, 6, 12, 6, 2.6, 0.35, 0, 'rund']],
      floor: [[G.dirt, 0, 0, 10, 8, 1.2, 0, 'rund'], [G.path, 5.4, -6, 5, 3, 0.8, 0, 'rund'], [G.sand, 0, 1, 5, 4, 1, 0, 'rund']],
      tall: [['giant_ribs', 5.6, -7, -0.3, 1.25, 0], ['giant_ribs', -9.4, -1.4, 1, 0.8, 1]],
      set: [['brass_lamp', 2.4, -4.4, 0, 1.5, 2], ['brass_lamp', 4, -3.2, 1, 1.6, 2], ['brass_lamp', 6, -3, 2, 1.4, 2], ['brass_lamp', 1.4, -5.6, 2, 1.3, 2], ['skull_pile', 10.6, -3.6, 0, 1.2], ['bones', 9.4, 3.4, 0.6, 1.4], ['urn', 1.4, -7.6, 0.5, 1.3], ['skull_pile', 11, 1.4, 0, 1.1], ...aus([-6.4, -5, 0.5], [8.8, 6.4, 0.9])],
    }),
  },
  legs: wege(
    ['S', 'A', 0.3, ['brass_lamp', 3, 0, 0, 1.15, 0]], ['S', 'A', 0.7, ['brass_lamp', -3.1, 0, 0, 1.1, 2], ['bones', 3.1, 0]], ['A', 'B', 0.35, ['brass_lamp', 3.1, 0, 0.4, 1.1, 2], ['rock_large', -4.2, 0, 0, 0.7, 1]], ['A', 'B', 0.75, ['pillar_broken', 3.4, 0, 0.2, 1, 1], ['urn', -3, 0, 0.6, 1.2]],
    ['B', 'C', 0.5, ['dead_palm', 3.6, 0, 0.9, 1.2, 1], ['log', -3.6, 0, 0.5, 1, 0]], ['C', 'D', 0.5, ['brass_lamp', -3.1, 0, 0.6, 1.2, 2], ['barrel', 3.1, 0, 0, 1, 0]], ['D', 'E', 0.35, ['urn', 3, 0, 0.8, 1.3], ['skull_pile', -3.2, 0]], ['D', 'E', 0.75, ['skull_pile', 3.2, 0], ['bones', -3.2, 0, 0.7, 1.4]],
  ),
};

/** Die Händler ohne Lampe. Ein Hafen, dem das Wasser davonlief: Treppe, Steg, Kiele, Heck, Dock, Mole. Licht: die Hafenlampen, die Kasimirs Leute sich genommen haben. */
export const TRADERS: SandLook = {
  base: SOLID.ruin,
  land(c) { lake(c, { x: 44, z: 42 }, 15, SOLID.forest, 3); lake(c, { x: 90, z: 62 }, 9, SOLID.cliff, 2); lake(c, { x: 84, z: 14 }, 12, SOLID.forest, 3); lake(c, { x: 146, z: 90 }, 9, SOLID.cliff, 2); },
  shape: { _: court(1.02, 0.92, 0.35, 0.8), S: court(0.96, 0.98, 0.3, 0.6) },
  rooms: {
    // Hier ging man früher an Bord. Die letzte Stufe hängt in der Luft
    S: raum('Die Hafentreppe', {
      floor: [[G.slab, 0, -4, 7, 4, 0.8], [G.dirt, 2, 4, 6, 5, 1.2, 0, 'rund']],
      tall: [['stairs', -1.6, -7.8, 0.1, 1.5, 1], ['brass_lamp', 2.4, -7, 0, 1.2, 0]],
      set: [['mooring', 5.8, -5.4, 0, 1.2, 1], ['mooring', 8.2, -1.6, 0, 1.2, 0], ['anchor', -7.8, 2.4, 0.8, 1.1, 0], ['crate', -6.6, -4.4, 0.2, 1, 2], ['crate', -7.8, -3.6, 0.5, 1, 3], ['nets', -5.4, 5.6, 0.4], ['driftwood', 8, 2.4, 0.6, 1, 0]],
    }),
    // Käfige am Steg. Verladen wird nur, wer zahlt
    A: raum('Der Käfigsteg', {
      mark: [2.4, 4.8],
      floor: [[G.dirt, 0, 0, 10, 8, 1.2, 0, 'rund'], [G.wood, 3, 5, 6, 2, 0.1, -0.1], [G.slab, 4.4, -5.4, 5, 2.4, 0.6]],
      tall: [['crane', 3.6, -5.4, -0.5, 1.3, 0], ['net_rack', 8.6, -4.4, -0.6, 1.05, 0]],
      set: [['mooring', -1.6, 7, 0, 1.2, 0], ['mooring', 7.4, 6.4, 0, 1.2, 1], ['barrel', 6.2, -5.6, 0, 1, 0], ['sacks', 0.8, -7, 0.3], ['crate', 9.8, 3.4, 0.3, 1, 2], ['boat_wreck', -8.6, 3.6, 0.9, 0.95, 1]],
    }, { stones: 2 }),
    // Man geht durch ein Schiff. Oben war das Deck
    B: raum('Zwischen den Kielen', {
      floor: [[G.dirt, 0, -2, 9, 6, 0.8, 0, 'rund'], [G.wood, 0, -5, 6, 1.4, 0.3], [G.path, -2, 4, 5, 2.4, 1, 0, 'rund']],
      tall: [['ship_stern', 5.6, -5.8, -0.5, 0.8, 0], ...[-6.6, -4, -1.4, 1.2].map((r, i): Piece => ['ship_rib', r, -4.6, Math.PI, 1.15, i % 3]), ...[-5.4, -2.8, -0.2].map((r, i): Piece => ['ship_rib', r, -8, 0, 1.15, (i + 1) % 3])],
      set: [['anchor', 1.8, 5.6, 0.5, 1.1, 1], ['driftwood', -1.6, 6.6, 0.3, 1.1, 1], ['barrel', 8.6, -2.8, 0, 1, 0], ['nets', -7.4, -1.4, 0.4]],
    }, { stones: 2 }),
    // Das Heck steht noch gerade. Der Mast liegt quer über dem Ausgang
    C: raum('Unter dem umgestürzten Mast', {
      mark: [6, 1.6],
      riss: [[SOLID.forest, -9, 7, 3.6, 2, 0.35, 0, 'rund']],
      floor: [[G.dirt, 0, 0, 11, 8, 1, 0, 'rund'], [G.wood, 5.6, -4.6, 5, 2, 0.2, -0.1], [G.sand, 6, 2, 3.4, 2.6, 0.8, 0, 'rund']],
      tall: [['ship_stern', 3.6, -6.8, -0.1, 1, 1], ['mast', 9.4, -4.4, -0.3, 0.95, 1]],
      set: [...stapel(8, -1.6, -0.3), ['mooring', 0, -5, 0, 1.2, 0], ['figurehead', -1.4, -7, 0.3, 1.1, 0], ['driftwood', 3.4, 7, 0.4, 1.2, 2], ['sacks', 9.4, 4, -0.4], ['anchor', -7.4, 3, 1, 1, 0], ['barrel', 6.8, 6.4, 0, 1, 3]],
    }, { stones: 2 }),
    // Ein Boot auf Böcken. Der Rumpf ist fertig geflickt, es fehlt nur das Meer
    E: raum('Das Trockendock der Wachen', {
      mark: [6, 1.4],
      floor: [[G.slab, 0, 0, 12, 9, 1.2], [G.wood, 5.4, -4.6, 5, 2.8, 0.1, -0.1], [G.dirt, -4, 5, 5, 3, 0.8, 0, 'rund']],
      tall: [['boat_wreck', 5, -4.8, Q - 0.1, 1.5, 1], ['prop_beam', 10, -3.8, -0.6, 1.1, 0], ['net_rack', -4.6, 5.6, 2.6, 1, 0]],
      set: [['firewood', 2, -7.4, 0.1, 1, 0], ['barrel', 8.6, -7, 0, 1, 0], ['weapon_rack', 9.8, 1.6, -1.2, 1], ['campfire', 2.4, 6.4, 0, 1, 1], ['fur_rug', 4.6, 5.8, 0.4, 0.95, 1020], ['fur_rug', 0.2, 7.4, 1.2, 0.95, 1020], ['crate', -8.4, 4, 0.3, 1, 2], ['anchor', -6.4, -7.4, 0.3, 1.1, 1]],
    }, { stones: 2 }),
    // Am Ende der Mole wartet ihr Boot. Rudern müssen sie nicht mehr
    X: raum('Die alte Mole', {
      riss: [[SOLID.void, -9, 7, 4.4, 3, 0.35, 0.3, 'rund']],
      floor: [[G.slab, 0, 0, 11, 8, 0.8], [G.stone, -4, -1, 6, 2, 0.2, 0.2], [G.wood, -6, 2, 3, 2, 0.1, 0.3]],
      tall: [['tower_ruin', -2.6, -6.4, 0.1, 0.8, 1], ['brass_lamp', 1.8, -5.6, 0, 1.3, 0]],
      set: [['boat_wreck', -8, -1.4, 0.9, 1.2, 2], ['mooring', -5.4, 4, 0, 1.2, 0], ['mooring', -2.4, 5.8, 0, 1.2, 1], ['jetty', -5.4, 1.4, 0.4, 0.9, 0], ['net_rack', 5.4, -5.4, -0.4, 1, 0], ['barrel', 7.6, -3.4, 0, 1, 0], ['driftwood', 2.6, 7, 0.2, 1, 0], ['crate', -7.6, -4.4, 0.4, 1, 3]],
    }, { stones: 2 }),
  },
  legs: wege(
    ['S', 'A', 0.5, ['mooring', 3.1, 0, 0, 1.2, 0], ['driftwood', -3.4, 0, Q, 1, 0]], ['A', 'B', 0.4, ['anchor', 3.6, 0, 0.2, 0.9, 1], ['mooring', -3, 0, 0, 1.2, 1]], ['A', 'B', 0.8, ['ship_rib', 3.4, 0, -Q, 1, 0], ['ship_rib', -3.4, 0, Q, 1, 1]],
    ['B', 'C', 0.35, ['crate', 3.2, 0, 0.1, 1, 2], ['nets', -3, 0, 0.4]], ['B', 'C', 0.75, ['mooring', -3, 0, 0, 1.2, 0], ['brass_lamp', 3, 0, 0, 1.1, 0]], ['C', 'E', 0.5, ['anchor', 3.5, 0, 0.6, 1, 1], ['barrel', -3, 0, 0, 1, 0], ['barrel', -3.1, 1.1, 0, 0.9, 3]], ['E', 'X', 0.5, ['mooring', 3.1, 0, 0, 1.2, 1], ['brass_lamp', -3, 0, 0, 1.15, 0]],
  ),
};

/** Dunkler als dunkel. Rund um ein Loch, in das kein Licht fällt; alles, was leuchten sollte, ist aus. Licht: nur der Strahl, der hier nie ganz ankommt. */
export const DUNKEL: SandLook = {
  base: SOLID.cliff, bare: true,
  land(c) { lake(c, { x: 74, z: 62 }, 21, SOLID.void, 3); lake(c, { x: 136, z: 104 }, 10, SOLID.forest, 2); lake(c, { x: 12, z: 116 }, 10, SOLID.forest, 2); },
  rooms: {
    // Jemand hat auf den Stein geschrieben: „Letzte Lampe hier abgeben“
    S: raum('Das Tor zur Senke', {
      umriss: [[0, 0, 10, 8, 0, 'rund'], [3, -2, 8, 7, 0, 'rund']],
      floor: [[G.slab, 0, 0, 7, 5.4, 1, 0, 'rund'], [G.corrupted, 5, -5, 3.4, 2.4, 0.8, 0, 'rund']],
      tall: [['monolith', 5, -6.4, -0.3, 1.25, 0], ['pillar', 1.4, -7.4, 0, 1.1, 0], ['pillar', 8.6, -4, 0, 1.1, 1]],
      set: [['brass_lamp', 3.2, -5.6, 0.4, 1.2, 2], ['brass_lamp', 6.8, -5.2, 1.6, 1.1, 2], ['candles', 4.2, -4.6], ['pillar_broken', -7.6, 3.4, 0.4, 1.1, 0], ['sail_tent', -8.6, -1, 1.1, 0.95, 1], ['campfire', -4, 6.8, 0, 0.9, 1], ['rubble', 7.4, 4.8, 0.3, 1.1]],
      more(_s, x) { arch(x, 9, 1.3, 'arch_broken'); },
    }),
    // Was hier umkam, war groß, und es kam trotzdem nicht heraus
    A: raum('Das Knochenfeld', {
      umriss: [[0, 0, 12, 9.4, 0, 'rund'], [-3, -2, 9, 8, 0, 'rund']],
      mark: [-3.4, 1],
      floor: [[G.corrupted, -3, 0, 7, 6, 1.2, 0, 'rund'], [G.dirt, -5, -5, 4, 2.4, 0.8, 0, 'rund']],
      tall: [['giant_skull', -4.4, -5.6, 0.25, 0.78, 0], ['giant_ribs', -8.8, 3.6, 1.1, 0.85, 1]],
      set: [['bones', 1, -4.8, 0.4, 1.5], ['bones', -0.4, 5.6, 1.6, 1.4], ['skull_pile', 1.6, -7, 0, 1.2], ['skull_pile', -4.4, 7.4, 0, 1.1], ['rock_large', 7.4, 1.4, 0.3, 0.75, 3], ['obsidian', -9.4, -1, 0, 1.2]],
    }, { stones: 2 }),
    // Eine Hand ragt aus dem Boden. Sie schlugen ihr Lager in ihrem Windschatten auf
    B: raum('Letztes Lager der Lampenlosen', {
      umriss: [[0, 0, 10.4, 8.4, 0, 'rund'], [0, -2, 9, 7, 0.2]],
      floor: [[G.path, 1, -3, 6, 3.4, 1, 0, 'rund'], [G.corrupted, -5, -2, 3, 2.4, 0.8, 0, 'rund']],
      tall: [['buried_colossus', 0.6, -4.8, 0.2, 1.2, 1]],
      set: [['sail_tent', 5.4, -4.6, -0.5, 1, 0], ['sail_tent', -5.4, -4.4, 0.6, 1, 1], ['campfire', 3, -2.8, 0, 0.8, 1], ['gravestone', 1.2, 6.4, 3, 1.1], ['gravestone', 2.8, 6.8, 3.1, 1.1], ['gravestone', 4.2, 7.4, 3.2, 1.1], ['brass_lamp', 7.6, -2.8, 0.4, 1.1, 2], ['fur_rug', -3.4, -2.4, 0.4, 0.95, 1020], ['bones', -7, 1.4, 0.7, 1.2]],
    }, { stones: 2 }),
    // Die Wand kommt jeden Tag ein Stück näher
    C: raum('Unter der rutschenden Wand', {
      umriss: [[0, 0, 13, 9.4, 0, 'rund'], [2, 2, 10, 8, 0, 'rund']],
      riss: [[SOLID.cliff, 11.4, 6.6, 3.6, 3, 0.35, 0, 'rund']],
      mark: [6, 1.4],
      floor: [[G.dirt, 4, -5, 7, 3, 1.2, 0, 'rund'], [G.corrupted, 6, 1.4, 3.6, 3, 1, 0, 'rund'], [G.slab, -5, 2, 5, 3, 1.4, 0, 'rund']],
      tall: [['monolith', -0.4, -6.4, 0.2, 1.4, 2], ['rock_large', 3.6, -6.4, 0.4, 1.25, 3], ['rock_large', 7.6, -5.4, 1.4, 1.3, 0]],
      set: [['rock_large', 10.4, -2.4, 0.4, 1, 1], ['rock', 5.4, -3.4, 0, 1.4], ['rock', 2, -3.8, 0, 1.2], ['rubble', 9, -0.6, 0.4, 1.1], ['cart', -8, 3.8, 2.2, 1, 0], ['rock_large', -4.6, 7, 0.6, 0.8, 2], ['bones', -2, 5, 0.8, 1.2], ['brass_lamp', -6.4, 5.4, 0.4, 1.1, 2]],
    }, { stones: 2 }),
    // Rechts geht es hinunter. Man hört nie etwas aufschlagen
    D: raum('Der Grat über dem Loch', {
      umriss: [[0, 0, 10.4, 8.4, 0, 'rund'], [2, -4, 8, 5, 0, 'rund']],
      riss: [[SOLID.void, 8.4, 4.6, 5, 4.4, 0.35, 0, 'rund']],
      floor: [[G.slab, 0, -1, 7, 4, 1.4, 0.3], [G.corrupted, 5, 0, 3, 3, 1, 0, 'rund']],
      tall: [['obelisk', 3.8, -5.6, -0.3, 1.25, 1], ['dead_palm', 8, -3.4, 0.5, 1.3, 1]],
      set: [['bridge_rail', 4.4, 1.4, -0.8], ['bridge_rail', 2.4, 4.4, -1], ['brass_lamp', 5.8, -1, 0.9, 1.2, 2], ['rubble', 1, -7, 0.3], ['skull_pile', 6.6, -3.8], ['bones', -4.8, -6.4, 0.5, 1.2], ['rock_large', -7.6, 0, 0.3, 0.75, 1]],
    }, { stones: 2 }),
    // Er schaut seit hundert Jahren hinein. Fragt nicht, wer länger durchhält
    E: raum('Die vier schwarzen Löcher', {
      umriss: [[0, 0, 14, 10.4, 0, 'rund'], [0, 3, 12, 8, 0, 'rund']],
      mark: [-4, 4.6],
      floor: [[G.corrupted, 0, 0, 10, 8, 1.4, 0, 'rund'], [G.slab, 8.6, -1, 4, 3, 0.8, 0, 'rund']],
      tall: [['buried_colossus', 9.4, -1.6, -0.6, 1.15, 0], ['obelisk', -2.8, -7.2, 0.2, 1.1, 1]],
      set: [['skull_pile', 7.4, 3.6, 0, 1.1], ['brass_lamp', 5.6, 2, 0.3, 1.2, 2], ['obsidian', -4.8, -7.6, 0, 1.3], ['bones', 2, 6.8, 0.4, 1.4], ['rock_large', -10.6, 5, 0.4, 0.8, 1], ['skull_pile', -2.6, 8.4]],
    }, { stones: 2 }),
  },
  legs: wege(
    ['S', 'A', 0.5, ['rock_large', 4.2, 0, 0.3, 0.75, 3], ['bones', -3.2, 0, 0.4, 1.3]], ['A', 'B', 0.4, ['brass_lamp', 3.1, 0, 0.6, 1.1, 2], ['obsidian', -3.4, 0, 0, 1.1]], ['A', 'B', 0.8, ['gravestone', 3, 0, -Q, 1.1]],
    ['B', 'C', 0.35, ['rock_large', 4.2, 0, 1, 0.75, 0], ['skull_pile', -3.2, 0]], ['B', 'C', 0.75, ['rock_large', -4.2, 0, 0.4, 0.8, 1], ['rock', 3, 0, 0, 1.3]], ['C', 'D', 0.5, ['rubble', 3.3, 0, 0.3], ['brass_lamp', -3.1, 0, 1, 1.1, 2]], ['D', 'E', 0.5, ['bridge_rail', 3, 0, Q], ['obsidian', -3.4, 0, 0, 1.2]], ['E', 'S', 0.5, ['brass_lamp', 3.1, 0, 0, 1.15, 0], ['rock_large', -4.2, 0, 0.7, 0.75, 1]],
  ),
};

/** Drei Farben für Jorid. Ein Tempel, in dem jede Wand eine Leinwand war: Gelb im Hof der Uhren, Türkis im Säulengang, Rot in der Küche. Licht: fällt durch Dächer, die es nicht mehr gibt. */
export const COLORS: SandLook = {
  base: SOLID.wall, floor: G.sand, route: 'ortho', bare: true,
  land(c) { lake(c, { x: 80, z: 88 }, 11, SOLID.ruin, 1.6); lake(c, { x: 126, z: 76 }, 15, SOLID.forest, 3); lake(c, { x: 16, z: 124 }, 13, SOLID.forest, 3); },
  shape: { _: square(0.98, 0.98, 0.1), S: court(0.98, 0.98, 0.3, 0.5), E: bowl(SOLID.wall, 1.6) },
  rooms: {
    // Links der König, rechts die Königin. Wer wer ist, haben die Maler nie verraten
    S: raum('Der bemalte Torweg', {
      view: 'karte',
      floor: [[G.tile, 0, 0, 9, 8, 0.6], [G.stone, -5, 0, 6, 1.7, 0.1]],
      tall: [['statue', -2, -8.2, 0.2, 1.4, 0], ['statue', 4, -8, -0.2, 1.4, 2], ['pillar', 8, -4, 0, 1.1, 0]],
      set: [['easel', 1, -7.6, 0, 1.15, 0], ['urn', -4, -7.4, 0, 1.3], ['urn', 6.4, -6.4, 0, 1.3], ['pillar_broken', 7.8, 2, 0.3, 1.1, 1], ['cart', 2, 7.8, 2.6, 1, 0], ['sand_drift', -5, 6.4, 0, 1.2, 0]],
      more(_s, x) { arch(x, 8.6, 1.4); },
    }),
    // Der Sonnenkönig sitzt so, dass sein Schatten die Stunde anzeigt. Sie ist lange vorbei
    A: raum('Der Hof der Sonnenuhren', {
      view: 'karte', mark: [-4.8, -4.6],
      floor: [[G.tile, 0, 0, 13, 13, 0.4], [G.stone, 0, 0, 6, 6, 0, 0, 'rund'], [G.slab, 2, -7, 5, 3, 0.4], [G.sand, 6, 7, 4, 3.4, 1.2, 0, 'rund']],
      tall: [['statue_giant', 1.8, -7, 0.3, 0.78, 0], ['pillar', -2.4, -8.8, 0, 1.1, 0], ['pillar', 6.6, -7.4, 0, 1.1, 1]],
      set: [['easel', -7.4, -5.4, 0.9, 1.1, 0], ['table', -8.4, -3.4, 1.2, 1, 0], ['pillar_broken', 9, 5, 0.3, 1.1, 0], ['urn', 5, -5, 0, 1.4], ['pillar_broken', -7.4, 7.4, 0.5, 1.1, 1], ['rubble', 3.4, 8.6, 0.2]],
    }, { stones: 2 }),
    // Zwischen je zwei Säulen stand ein Maler. Der letzte hat nicht aufgeräumt
    B: raum('Der Säulengang der Maler', {
      view: 'karte',
      floor: [[G.slab, 0, 0, 10, 10, 0.4], [G.tile, 0, 0, 10, 2.4, 0], [G.tile, 0, -6.6, 8, 1.4, 0.1]],
      tall: [...[-1.6, 2, 5.6].map((r, i): Piece => ['pillar', r, -4.8, 0, 1.1, i % 3]), ...[-6, -2.4, 1.2].map((r, i): Piece => ['pillar', r, 5, 0, 1.1, (i + 1) % 3])],
      set: [['easel', -0.4, -7, 0, 1.25, 0], ['easel', 3.2, -7, 0, 1.25, 0], ['easel', 7, -5.4, -0.6, 1.25, 0], ['urn', 1.4, -7.4, 0, 1], ['table', -7.4, 2.8, Q, 1, 0], ['easel', -4.2, 7.2, 2.6, 1.2, 0], ['pillar_broken', 4.8, 7, 0.3, 1.1, 0]],
    }, { stones: 2 }),
    // Drei Bottiche, ein Ofen. Wer hier rührte, war danach eine Woche rot
    C: raum('Die Farbküche', {
      view: 'karte', mark: [-4.4, 4.6],
      floor: [[G.slab, 0, 0, 13, 13, 0.5], [G.dirt, 1.6, -6.4, 6.4, 3, 0.6, 0, 'rund'], [G.wood, -6, 5.4, 4.4, 4, 0.1]],
      tall: [['glass_kiln', 4.8, -7, -0.2, 0.95, 0], ['cask', -9.4, 3.4, Q, 0.95, 0]],
      set: [['bath_tub', 0.8, -5.2, 0.2, 1.05, 1020], ['bath_tub', -1.6, -7, 0.4, 1.05, 0], ['bath_tub', 1.6, -8.6, 0, 1.05, 1020], ['firewood', 8.6, -5, -Q, 1, 0], ['table', -7.4, 7.6, 2.4, 1, 1], ['barrel', -4.4, -5.4, 0, 1, 0], ['barrel', -4.6, -6.6, 0, 1, 3], ['bellows', 7.6, -8.6, -0.6, 1], ['urn', 0, 8.4, 0, 1.3]],
    }, { stones: 2 }),
    // Neben dem Bett steht das letzte Bild. Es ist nicht fertig
    K: raum('Die Schlafkammer des Malers', {
      view: 'karte',
      floor: [[G.wood, 0, 0, 8, 8, 0.1], [G.tile, 4, 0, 4, 1.8, 0.1]],
      tall: [['bunk', -6, -2, Q, 1.1, 0], ['archive_shelf', 3.4, -6.4, 0, 0.95, 2]],
      set: [['easel', -4.8, 3.4, 1.9, 1.3, 0], ['fur_rug', -3, -0.6, 0.2, 1, 1020], ['book_pile', -6, 0.8, 0.5, 0.8], ['urn', -4.4, 5.6, 0, 1.2], ['table', 0.8, 5.8, 3, 1, 0], ['candles', 5.6, -5.4]],
    }),
    // Vom Dach ist noch die Farbe übrig: Sie liegt in Brocken auf dem Boden
    E: raum('Der Saal mit dem bemalten Dach', {
      view: 'karte', mark: [4.6, -2.4],
      floor: [[G.tile, 0, 0, 14.4, 14.4, 0.4, 0, 'rund'], [G.stone, 0, 0, 8.4, 8.4, 0, 0, 'rund'], [G.tile, 0, 0, 5, 5, 0, 0, 'rund']],
      tall: [['obelisk', 1, -7.6, 0.2, 1.15, 0], ['statue', -3.6, -6.8, 0.6, 1.4, 1], ['statue', 5.6, -7, 0, 1.4, 1], ['pillar', 9, -5, 0, 1.15, 0], ['pillar', 10.4, -0.4, 0, 1.15, 1], ['pillar', -7.8, 6.4, 0, 1.1, 2]],
      set: [['rubble', 2, 5.6, 0.3], ['rubble', -2.8, 6.6, 1.2, 0.9], ['urn', 7.4, -6.6, 0, 1.4], ['urn', -1.2, -8, 0, 1.4], ['easel', 7.4, 1.6, -1.2, 1.2, 0], ['pillar_broken', 3.4, 9, 0.4, 1.1, 0]],
    }, { stones: 2 }),
  },
  legs: wege(
    ['S', 'A', 0.5, ['pillar', 3.5, 0, 0, 1, 0], ['pillar_broken', -3.4, 0, 0.2, 1, 0]], ['A', 'B', 0.5, ['easel', 3.2, 0, -Q, 1.1, 0], ['urn', -3, 0, 0, 1.3]], ['B', 'C', 0.4, ['pillar', 3.5, 0, 0, 1, 1], ['pillar', -3.5, 0, 0, 1, 0]], ['B', 'C', 0.75, ['urn', 3, 0, 0, 1.3], ['urn', 3.1, 1.1, 0, 1.1]],
    ['C', 'E', 0.4, ['statue', 3.6, 0, -Q, 1, 0], ['pillar_broken', -3.4, 0, 0.2, 1, 1]], ['C', 'E', 0.8, ['brass_lamp', 3, 0, 0, 1.15, 0], ['brass_lamp', -3, 0, 0, 1.15, 0]], ['C', 'K', 0.5, ['urn', 2.9, 0, 0, 1.2]],
  ),
};
