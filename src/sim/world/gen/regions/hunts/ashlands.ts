/** Jagden in den Aschelanden: Almas gesprengter Berg und Bodos Zugstrecke. Räume handgesetzt, Aufbau: ../orte_kit. */
import { G, SOLID, band, blob, bowl, court, lake, rails, type HuntLook } from './kit';
import { amWeg, bogen, ort, reihe, type Piece } from '../orte_kit';

const Q = Math.PI / 2;
const ash: HuntLook['crumbs'] = [[['rock', 'rock', 'bones'], 0.26, [0.25, 0.5], [G.ash, G.dirt]]];
/** Pulverfässer im Haufen, daneben die Lunte auf der Rolle */
const pulver = (r: number, f: number): Piece[] => [['barrel', r, f, 0, 1.2, 3], ['barrel', r + 1.1, f + 0.2, 0, 1.2, 3], ['barrel', r + 0.4, f + 1.1, 0, 1.1, 0]];

export const ASHLANDS: Record<string, HuntLook> = {
  /** Alma: ein halbierter Berg, dessen Bruchkante man hinabsteigt. Unten schauen Dächer aus dem Schutt. Sie wusste es. Licht: frische Glut in den Kratern, zuletzt eine einzige Laterne im Dorf */
  powder: {
    base: SOLID.cliff, floor: G.ash, way: { half: 3.4, ground: G.dirt, rough: 1.2 }, mottle: [[G.ash, G.dirt, 7, 0.64]],
    land(c, p, at) { band(c, p, SOLID.cliff, 8); lake(c, at(30, 100), 18, SOLID.void, 3); lake(c, at(84, 24), 18, SOLID.lava, 2); lake(c, at(126, 96), 18, SOLID.void, 3); lake(c, at(158, 18), 12, SOLID.ruin, 2); },
    shape: { S: blob(1.4), B: bowl(SOLID.cliff, 3), D: blob(2, 0.95, 1.05), E: court(1, 1, 0.35, 1) },
    rooms: {
      // Bis hier durften die Arbeiter mit. Danach nur noch sie
      S: ort('An der Bruchkante', {
        floor: [[G.dirt, 0, 1, 7, 5, 1.4, 0, 'rund'], [G.stone, 5, -5, 4, 2.4, 1, 0, 'rund']],
        tall: [['rock_large', -9, -4, 0.6, 1.8], ['banner_torn', 3, -7, -0.1, 1.5]],
        set: [...pulver(8, -3), ['cart', 8.6, 2.4, -1, 1, 1], ['fence', -7.6, 3, 1, 1, 0], ['fence', -5.6, 6, 0.7, 1, 1], ['lantern', 5.6, -5.4, 0, 1.2, 0], ['skull_pile', 6.4, 5.4]],
      }),
      // Was oben hängt, hängt nur, weil es noch nicht gemerkt hat, dass unten nichts mehr ist
      A: ort('Unter dem Überhang', {
        floor: [[G.dirt, 1, 1, 8, 5, 1.4, 0, 'rund'], [G.stone, -5, -4, 5, 3, 1, 0, 'rund']],
        riss: [[SOLID.void, -7, 6, 3.6, 2.4, 0.35, 0, 'rund']],
        tall: [['rock_large', -7.6, -5.4, 0.4, 2.4], ['prop_beam', -5.4, -1.8, 0.5, 1.4, 1]],
        set: [...pulver(8.4, -2.4), ['crate', 9.4, 0.4, 0.3, 1.1, 3], ['rubble', -9.6, -1, 0.4], ['rock', -3.4, -4, 0, 1.4], ['weapon_rack', 9.6, 3, -1.3, 1.1, 2], ['bones', 5, 6.4], ['lantern', 6.4, -4, 0, 1.2, 0]],
      }),
      // Ein Übungsschuss. So tief war er nicht geplant
      B: ort('Der erste Krater', {
        core: 3.6,
        floor: [[G.dirt, 0, 0, 8.4, 7.4, 1, 0, 'rund'], [G.ember, 0, 0, 5, 4.2, 1, 0, 'rund']],
        riss: [[SOLID.void, 0, 0, 3.2, 2.5, 0.35, 0, 'rund']],
        tall: [['charred_tree', -7.4, -4.6, 0.6, 1.9, 1]],
        set: [['obsidian', -5, 5.4, 0, 1.5], ['obsidian', 6.4, -4.4, 0, 1.4], ['charred_tree', -8.6, 2, 1.4, 1.4, 2], ['log', 1.4, 7.8, 0.2, 1, 1], ['rubble', -8, 5, 0.4], ['bones', 4.6, 6.4]],
      }),
      // Ordentlich beschriftet: Morgen, Übermorgen, Vorsicht
      C: ort('Almas Pulverlager', {
        floor: [[G.wood, 0, -3, 10, 4.4, 0.2], [G.dirt, 2, 5, 7, 3, 1, 0, 'rund']],
        riss: [[SOLID.ruin, -5, 6.4, 3, 1.2, 0.35, 0.2]],
        tall: [['tent', -4.6, -6.6, 0.2, 1.4, 1], ['prop_beam', 1.4, -6.8, 0, 1.4, 0], ['bookshelf', 4.6, -6.6, -0.1, 1.1, 0]],
        set: [...pulver(-8.8, -4), ...pulver(-1.4, -5.4), ...pulver(8, -5.4), ['table', 5, -4.4, -0.2, 1.1, 0], ['crate', -10.4, 2.4, 0.3, 1.2, 2], ['crate', 10.4, 4, 0.4, 1.2, 3], ['ore_cart', 8.6, 6, -0.8, 1, 1], ['lantern', 3, -5, 0, 1.2, 0], ['banner', 10.4, -3.8, -0.6, 1.4]],
      }),
      // Eine Rinne, in der die Lunte lief. Man riecht sie noch
      D: ort('Die Sprengrinne', {
        floor: [[G.ember, 0, 0, 1.3, 8, 0.8, 0.4], [G.dirt, -4, 3, 4, 4, 1, 0, 'rund']],
        riss: [[SOLID.void, 7, 2.6, 2.4, 3.6, 0.35, 0, 'rund']],
        tall: [['rock_large', 0.6, -6.6, 0.3, 1.9], ['rock_large', -6.4, -4.4, 1.2, 1.5]],
        set: [...pulver(4.6, -6.2), ['rubble', 7.6, -3, 0.3], ['obsidian', -5.4, 5.4, 0, 1.3], ['fence', -7.4, 2, 1.4, 1, 1], ['skull_pile', 4, 6]],
      }),
      // Drei Dächer, ein Glockenturm. An einem Fenster steht noch ein Blumenkasten
      E: ort('Das verschüttete Dorf', {
        floor: [[G.dirt, 0, 1, 11, 8, 1.4, 0, 'rund'], [G.stone, 0, 3, 5, 3.4, 0.8, 0, 'rund']],
        riss: [[SOLID.void, -9.6, 6.4, 4, 2.8, 0.35, 0, 'rund']],
        tall: [['bell_tower', -5.6, -6.6, 0.3, 0.75, 0], ['roof_buried', 7, -5.6, -0.4, 1.05, 0], ['roof_buried', 11.4, -0.6, -1.2, 1.05, 1], ['roof_buried', -11, -1.4, 0.9, 1.05, 1]],
        set: [['flower_bed', 3.6, -5, 0.2, 0.9], ['well', 9.4, 5.6, -0.8, 1.1], ['fence', -2.6, 9, 0.1, 1, 1], ['fence', 1, 9.4, 0, 1, 0], ['gravestone', -7.6, -2.8, 0.5, 1.2], ['gravestone', -6.4, -1.8, 0.4, 1.2], ['cart', 5, 9.4, 2, 1, 1], ['lantern', 3, -7.4, 0, 1.2, 0]],
      }),
    },
    rims: [[SOLID.cliff, ['rock', 'charred_tree', 'rock_large'], 0.3], [SOLID.lava, ['obsidian', 'rock'], 0.3], [SOLID.void, ['rock'], 0.15]], crumbs: ash,
    finish(c, p) {
      const at = (a: string, b: string, t: number, ...l: Piece[]) => amWeg(c, p, a, b, t, ...l);
      at('S', 'A', 0.5, ['barrel', 3.6, 0, 0, 1.1, 3], ['rock', -3.9, 0, 0.3, 1.3]); at('A', 'B', 0.4, ['rubble', 3.7, 0, 0.3], ['fence', -3.7, 0, Q, 1, 1]); at('A', 'B', 0.8, ['charred_tree', -3.8, 0, 0, 1.4, 0]); at('B', 'C', 0.4, ['obsidian', 3.8, 0, 0, 1.2], ['barrel', -3.6, 0, 0, 1.1, 3]); at('B', 'C', 0.8, ['lantern', 3.5, 0, 0, 1.2, 0], ['crate', -3.7, 0, 0.3, 1.1, 2]);
      at('C', 'D', 0.5, ['barrel', 3.6, 0, 0, 1.1, 3], ['barrel', 3.6, 1.2, 0, 1.1, 3], ['rubble', -3.7, 0, 0.3]); at('D', 'E', 0.4, ['fence', 3.7, 0, Q, 1, 1], ['urn', -3.4, 0, 0, 1.2]); at('D', 'E', 0.8, ['gravestone', 3.6, 0, -Q, 1.2], ['lantern', -3.5, 0, 0, 1.2, 0]);
    },
  },
  /** Bodo: ein Gleisgraben, die große Winde und der Damm, auf dem zweitausend Leute zogen. Die Kette wird unterwegs immer größer. Licht: Lava unter dem Damm, Fackeln an der Winde */
  chainer: {
    base: SOLID.cliff, floor: G.ash, way: { half: 3.6, ground: G.ash, rough: 0.5, trail: G.stone }, mottle: [[G.ash, G.dirt, 9, 0.68]],
    land(c, p, at) { band(c, p, SOLID.cliff, 6); lake(c, at(80, 58), 12, SOLID.lava, 2); lake(c, at(130, 86), 22, SOLID.lava, 3); lake(c, at(12, 12), 12, SOLID.ruin, 2); },
    shape: { S: court(1, 0.95, 0.3, 0.4), A: court(1.05, 0.95, 0.15, 0.2), C: court(1, 1, 0.3, 0.3), D: court(1.1, 0.9, 0.2, 0.3), E: court(1.05, 0.95, 0.25, 0.2) },
    rooms: {
      // Hier stiegen sie aus. Jeder bekam eine Nummer und ein Stück Kette
      S: ort('Endstation der Loren', {
        floor: [[G.dirt, 1, 0, 7, 6, 1, 0, 'rund'], [G.wood, 4, -6, 5, 1.6, 0.1]],
        tall: [['crane', 9, -4.4, -0.6, 1.2, 1]],
        set: [['ore_cart', 1.8, -7.2, Q, 1, 1], ['ore_cart', 5, -6.6, Q, 1, 0], ['table', 8.8, 0.4, -1, 1, 0], ['weapon_rack', -8.6, 0, 1.2, 1.1, 2], ['chain_link', -7, 4.6, 0.8, 1, 1021], ['sacks', 7.6, 4, 0.4], ['lantern', 7, -5.4, 0, 1.2, 0]],
      }),
      // Lore an Lore, alle voll, alle für die Schmiede. Keine wurde je ausgeladen
      A: ort('Das volle Gleis', {
        floor: [[G.stone, 1, -3, 10, 2.4, 0.3], [G.dirt, 0, 4, 8, 3.4, 1, 0, 'rund']],
        riss: [[SOLID.lava, -8, 3.4, 2.4, 3.2, 0.35, 0, 'rund']],
        tall: [['chimney', -5.4, -6.4, 0.3, 1.1, 0]],
        set: [...reihe('ore_cart', 3, -2, -5.4, 4.8, -5.4, Q, 1.1, 0), ['ore_cart', 9.4, -2.4, -0.6, 1.1, 2], ['coal_heap', 9.8, 1.6, -0.6, 0.9, 0], ['chain_link', -9.4, -2.6, 0.8, 1.1, 1021], ['crate', 9, 6.6, 0.3, 1.1, 3], ['lantern', 7, -5.4, 0, 1.2, 0]],
      }),
      // Wer nicht mehr konnte, durfte sich hier hinlegen. Es war als Pause gemeint
      B: ort('Graben der Müden', {
        floor: [[G.dirt, 1, 0, 6, 5, 1.2, 0, 'rund'], [G.stone, 4, -4.4, 4, 2.4, 1, 0, 'rund']],
        riss: [[SOLID.void, -6.6, -1, 2.2, 3.4, 0.35, 0, 'rund']],
        tall: [['chain_pillar', 5.4, -5.6, -0.4, 1.5], ['statue', 8.6, -3, -0.7, 1.5, 0]],
        set: [['straw_mat', 4.4, 4.6, 0.4, 0.8], ['straw_mat', 6.8, 3.2, 1, 0.8], ['bones', 4.4, 4.6], ['bones', 6.8, 3.2, 1], ['bones', -4.4, 5, 2], ['gravestone', 3, -6.4, -0.1, 1.2], ['skull_pile', -3.6, -5.8], ['weapon_rack', 1, 7.8, 3, 1.1, 2], ['campfire', -5.4, 6.6, 0, 0.8, 1]],
      }),
      // Das größte Rad des Landes. Vierzig Leute drehten es, und es drehte sich trotzdem nicht schnell genug
      C: ort('Die große Winde', {
        floor: [[G.tile, 0, -1, 9, 6, 0.1], [G.wood, 0, -4.6, 6, 2, 0.1]],
        riss: [[SOLID.lava, -5.4, 7, 4, 1.6, 0.35, 0, 'rund']],
        tall: [['gearwork', 0, -5.6, 0, 2, 1020], ['chain_pillar', -5.4, -5.4, 0.4, 1.5], ['chain_pillar', 5.4, -5.4, -0.4, 1.5]],
        set: [['chain_link', 8.4, -4, -0.5, 1.4, 1021], ['chain_link', 11, 0, -1.1, 1.4, 1021], ['torch', -3.6, -3.4], ['torch', 3.6, -3.4], ['barrel', -10, -3, 0, 1.2, 0], ['crate', -10.4, 3, 0.3, 1.1, 3], ['bath_tub', 10, 4.4, -1, 1, 1020], ['weapon_rack', 6.4, 9, 2.8, 1.1, 1]],
      }),
      // Links und rechts die Pfähle, dazwischen die Kette, dazwischen die Leute
      D: ort('Der Ziehdamm', {
        view: 'weg',
        floor: [[G.stone, 0, 0, 3, 11, 0.3]],
        tall: [['chain_pillar', 5.6, -7, 0, 1.4], ['chain_pillar', 5.8, 0, 0, 1.4], ['chain_pillar', 5.6, 7, 0, 1.4], ['sun_link', 8, -3.6, 0.2, 1, 0]],
        set: [['chain_pillar', -5.6, -7, 0, 1.2], ['chain_pillar', -5.6, 7, 0, 1.2], ['chain_link', 6.4, 3.6, 0.1, 1.2, 1021], ['bones', -4.4, -2], ['bones', -4.8, 2.6, 1], ['skull_pile', -6.4, 0], ['banner_torn', 7.4, 8.4, 0, 1.3]],
      }),
      // Ein Ruck, und sie hob ab, mit der Sonne am anderen Ende. Der Boden trägt den Abdruck noch
      E: ort('Wo die Kette abhob', {
        floor: [[G.stone, 0, 0, 12, 9, 0.6, 0, 'rund'], [G.ember, 1, -3, 6, 4, 0.8, 0, 'rund'], [G.tile, 1, -3, 3.6, 2.4, 0.2, 0, 'rund']],
        riss: [[SOLID.lava, 10, 6.4, 4, 3, 0.35, 0, 'rund'], [SOLID.void, -10.4, 5.6, 3, 2.4, 0.35, 0, 'rund']],
        tall: [['sun_link', 2.6, -6.2, 0, 1.6, 0], ['sun_link', 8.4, -5, -0.5, 1.4, 0], ['chain_pillar', 12.4, -1.6, -1, 1.5]],
        set: [...bogen('brazier', 2, 11, -1.2, 1.35, 1.3), ['chain_link', -7, 8.4, 0.8, 1.4, 1021], ['monolith', -12.4, -0.6, 1, 1.1, 0], ['skull_pile', -1.4, -7.4, 0, 1.2], ['rubble', 11.6, 2, 0.4, 1.1], ['gearwork', 3.4, 11, 2.9, 1, 1020], ['bones', 5.6, 8.4]],
      }),
    },
    rims: [[SOLID.cliff, ['rock', 'rock_large', 'charred_tree'], 0.28], [SOLID.lava, ['obsidian', 'rock'], 0.3], [SOLID.ruin, ['rubble'], 0.3]], crumbs: ash,
    finish(c, p) {
      const at = (a: string, b: string, t: number, ...l: Piece[]) => amWeg(c, p, a, b, t, ...l);
      for (const [a, b] of [['S', 'A'], ['A', 'B'], ['B', 'C'], ['C', 'D'], ['D', 'E']] as const) { at(a, b, 0.3, ['chain_pillar', 4, 0, 0, 1.1], ['bones', -3.4, 0]); at(a, b, 0.72, ['chain_link', 4.4, 0, 0.1, 1.1, 1021], ['torch', -3.6, 0]); }
      for (const l of p.links.slice(0, 2)) rails(c, l.pts.slice(4, -4), 0.25);
    },
  },
};
