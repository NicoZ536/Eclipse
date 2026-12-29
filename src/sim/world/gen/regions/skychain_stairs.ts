/**
 * Die Kette hinauf, oberer Teil: die Treppe der Glieder. Jeder Platz ist ein einzelnes, wirklich lesbares Kettenglied mit eigenem Umriss; durch die Mitte sieht man in die Tiefe.
 * Grundrisse: gen/sections/skychain. Zeichnen in Bildachsen (rechts, unten): heights_kit.
 */
import { exact } from '../../../../core/exact';
import { G, SOLID, bare, box, deck, disc, join, minus, ngon, pill, wedge, type Bit } from './heights_kit';
import type { ChainLook } from './skychain_kit';

const DARK = { light: false } as const, TALL = { tall: true } as const;
/** Rastbank, wie die Gesellen sie überall aufgestellt haben */
const bench: Bit[] = [['garden_bench', 0, 0], ['crate', -3, -0.2, 0.3, 0.8], ['lantern', 1.9, -0.8], ['urn', -1.9, 0.2]];

export const STAIRS: Record<string, ChainLook> = {
  // ------------------------------------------------------------ Brannoc steigt selbst hinauf: sieben Glieder, keines wie das andere, und unter jedem das Tal
  chain_home: {
    base: SOLID.void, floor: G.path, way: { half: 3, ground: G.path, rough: 0.1, trail: G.stone },
    shape: { _: bare },
    rooms: {
      // Der Stumpf eines Turms: Hier hört das Mauerwerk auf, und das erste Glied ist noch im Stein verankert
      S: deck('Die unterste Stufe', {
        form: join(ngon(8, 10.8, 0.39), pill(6, 3.6, -0.3, 7, 2.6)), ground: G.stone, rough: 0.5,
        floor(d) { d.on(G.tile, disc(5.4), 0.6); d.on(G.moss, wedge(6.4, 9, -2.2, 0.7), 1.2); d.on(G.path, pill(7, 3, -0.3, 9, 3.2)); },
        dress(d) {
          d.arc(['wall_ruin', 'pillar_broken', 'wall_ruin', 'pillar', 'wall_ruin'], 6, 9.3, -1.5, -3, { scale: 1.05 }); d.put('stairs', -6.4, -2.6, 1.1, { scale: 1.1, collide: 1.3 });
          for (const [x, z] of [[8.2, -1.8], [4.4, 7.4]] as const) d.put('chain_pillar', x, z, 0.4, { ...TALL, scale: 1.35 });
          d.set(3.2, -7.6, -0.2, ...bench); d.set(-6, 5.6, 0.4, ['crate', 0, 0], ['barrel', 1.3, 0.3], ['rubble', -0.6, 1.5, 0, 0.8]);
        },
      }),
      // Ein Glied als Friedhof: Die Steine stehen im Bogen um die Öffnung, jeder blickt hinunter
      A: deck('Das Glied mit den Namen', {
        form: pill(15, 12, 0.08), ground: G.path, core: 3.6, mark: [0.4, -7],
        floor(d) { d.on(G.stone, minus(pill(9.8, 7.2, 0, 0, 1.4), pill(6, 3.4, 0, 0, 1.6)), 0.3); d.on(G.moss, wedge(7.4, 11, -2.7, 0.5), 1); d.on(G.moss, wedge(7.4, 11, 2.95, 0.42), 1); d.gap(pill(5.6, 3.1, 0, 0, 1.6)); },
        dress(d) {
          d.put('obelisk', 0.4, -10.4, 0, { ...TALL, scale: 1.5 }); d.arc('gravestone', 5, 9.8, -2.92, -2.36); d.arc('gravestone', 4, 7.9, -2.86, -2.3); d.arc('gravestone', 4, 9.8, 2.96, 2.6); d.arc(['gravestone', 'gravestone', null], 3, 7.9, 2.9, 2.52);
          d.put('candles', -2.4, -7.4, 0); d.put('candles', 3, -7.8, 0, DARK); d.put('candles', -5.2, -5.4, 0, DARK); d.put('urn', 1.8, -9.4); d.put('lantern', -11.6, 3.4); d.put('lantern', 10.4, 5.2, 0, DARK);
          d.brim(['chain_pillar', null, 'urn', null, 'rubble'], 9, -1.2, 1.3, 1);
        },
      }),
      // Zwei Balken im Wind, dazwischen ein langer Schlitz. Alle Fahnen zeigen in dieselbe Richtung.
      B: deck('Stufe im Gegenwind', {
        form: pill(13.4, 9.4, 1.25), ground: G.path, core: 2.6, rings: 4,
        floor(d) { for (const z of [-7.6, 0.6, 8.4]) d.on(G.wood, box(9, 1.3, 0, z, -0.3)); d.on(G.stone, minus(pill(8.4, 4, 1.25, 0.8, 0.2), pill(6, 1.8, 1.25, 0.8, 0.2)), 0.2); d.gap(pill(6.2, 1.9, 1.25, 0.8, 0.2)); },
        dress(d) {
          d.brim(['banner_torn', null], 9, 0.5, 2.5, 0.8); d.put('mast', 7.2, -5.6, 0.5, { ...TALL, scale: 0.9 }); d.set(-6.4, -4.4, 0.9, ['crate', 0, 0], ['crate', 1.2, 0.5, 0.4, 0.8], ['net_rack', -0.6, -2, 0.3], ['barrel', 1.8, -1.2]);
          d.put('chain_pillar', -7.6, 2.4, 0.4, { scale: 1.2 }); d.put('rubble', 3.4, 9.6, 0, { scale: 0.7 }); d.put('lantern', -4.6, -9.4);
        },
      }),
      // Ein Rad mit Nabe und Speichen, sauberer geschmiedet als alles andere
      C: deck('Das Glied des Urgroßvaters', {
        form: ngon(14, 13.2), mark: [0.6, -3.6], ground: G.path,
        floor(d) { d.on(G.tile, minus(disc(12), disc(10.4))); d.on(G.stone, disc(5.4)); d.on(G.tile, disc(2.6)); d.gap(wedge(6.2, 9.6, 1.62, 0.62)); d.gap(wedge(6.2, 9.6, -1.1, 0.66)); d.gap(wedge(6.4, 9.4, 2.82, 0.3)); d.light(0, -2, '#ffc45a', 16, 11); },
        dress(d) {
          d.put('anvil', 0.4, -11, 0, { ...TALL, scale: 2 }); d.put('banner', -3.4, -11.2, 0.2); d.put('banner', 4, -11, -0.2); for (const a of [0.98, 2.24, -0.28, -1.92]) d.put('chain_pillar', exact.sin(a) * 11.6, exact.cos(a) * 11.6, a, { scale: 1.3 });
          d.set(11.2, -2.6, -1.3, ['weapon_rack', 0, 0], ['barrel', 1.6, 0.3]); d.set(-11, -1.4, 1.4, ['table', 0, 0], ['candles', 1.4, 0]); d.set(-6.8, 10, 2.6, ...bench);
        },
      }),
      // Zwei Ringe ineinander, links hängt ein Balkon daran: Von hier sieht man am weitesten
      D: deck('Stufe über den Wolken', {
        form: join(disc(7.9, 1.6, 5.2), disc(7.9, 1.6, -5.2), disc(5.2, -7.4, 0)), ground: G.path, rings: 4,
        floor(d) { d.on(G.stone, minus(disc(6.4, 1.6, 5.2), disc(4.6, 1.6, 5.4)), 0.2); d.on(G.stone, minus(disc(6.4, 1.6, -5.2), disc(4.6, 1.6, -5.4)), 0.2); d.on(G.wood, disc(4, -8, 0), 0.3); d.gap(disc(3, 1.6, 5.8)); d.gap(disc(3, 1.6, -5.8)); },
        dress(d) { d.put('telescope', -10.2, -1.4, 0.9, { ...TALL, scale: 0.75 }); d.set(-9, 2.8, 1.9, ['garden_bench', 0, 0], ['lantern', 1.8, 0]); d.put('book_pile', -8, -3.6, 0.4); d.put('chain_pillar', 8.6, -6.4, -0.5, { scale: 1.2 }); d.put('chain_link', 7.8, 3.4, 1.1, { scale: 0.8 }); d.put('lantern', 0.4, -12, 0, DARK); },
      }),
      // Das Joch: ein Querträger mit Räderwerk, die Ketten laufen durch zwei Schlitze nach unten
      E: deck('Das verriegelte Joch', {
        form: join(box(14, 7.6, 0, -4, 0, 3), box(9.6, 11.4, 0, 0, 0, 3)), ground: G.wood, mark: [-0.6, -4.6],
        floor(d) { d.on(G.path, minus(join(box(14, 7.6, 0, -4, 0, 3), box(9.6, 11.4, 0, 0, 0, 3)), join(box(12, 5.8, 0, -4, 0, 2), box(7.8, 9.8, 0, 0, 0, 2)))); d.on(G.path, box(1.6, 9, 0, 1)); d.gap(box(1.3, 3.2, -9.4, -4.2)); d.gap(box(1.3, 3.2, 8.4, -4.6)); },
        dress(d) {
          d.put('gearwork', -4.6, -9.8, 0, { ...TALL, scale: 1.6 }); d.put('gearwork', 2.6, -10, 0, { ...TALL, scale: 1.35, variant: 1 }); d.put('chain_pillar', -9.4, -8.8, 0, { scale: 1.4 }); d.put('chain_pillar', 8.4, -9.2, 0, { scale: 1.4 });
          d.put('bell_frame', 11.4, -8, -0.5, { scale: 0.75 }); d.set(-12, -1.6, 1.4, ['weapon_rack', 0, 0], ['crate', 1.7, 0.2, 0.3]); d.put('brazier', -6.4, -6.6); d.put('brazier', 5.4, -7, 0, DARK); d.set(-7, 6.6, 2.4, ['crate', 0, 0], ['barrel', 1.2, 0.2], ['sacks', -1.4, 0.3]);
        },
      }),
      // Balkon rund um den Schaft des Nagels
      X: deck('Unter dem großen Nagel', {
        form: disc(14.6), ground: G.path, rings: 4,
        floor(d) { d.on(G.stone, disc(10.4), 0.3); d.on(G.ember, minus(disc(7), disc(5.8))); d.on(G.tile, disc(3.4)); d.on(G.wood, box(3.4, 5, -11.4, 1.6)); d.gap(disc(4.4, 4.6, -9.6), SOLID.wall); d.gap(wedge(9.8, 12, 2.05, 0.3)); d.gap(wedge(9.8, 12, 0.9, 0.34)); d.light(1, -4, '#ffc45a', 18, 13); },
        dress(d) {
          d.put('great_nail', 4.6, -9.6, 0, { ...TALL, scale: 2.4, inSolid: true, onLane: true }); for (const [x, z] of [[-0.6, -7], [8, -4.6]] as const) d.put('brazier', x, z, 0, x > 0 ? DARK : {}); d.set(-4.4, -10.6, 0.3, ['banner', 0, 0], ['chain_pillar', -2.6, 0.6, 0.3, 1.3]);
          d.put('telescope', 12, -0.6, -1.2, { ...TALL, scale: 0.85 }); d.put('book_pile', 11.6, 2.4, -0.6); d.set(-12, 1.6, 1.5, ...bench); d.brim(['lantern', null, 'urn', null], 9, -0.9, 0.9, 1);
        },
      }),
    },
    wayside(s, _l, i, side, half) { if (i % 3 === 0) s.put('lantern', side * (half - 0.4), 0, 0, i % 6 ? DARK : {}); else if (i % 3 === 1) s.put('bridge_rail', side * (half + 0.1), 0, Math.PI / 2, { inSolid: true }); },
    rims: [], crumbs: [[['rubble'], 0.12, [0.3, 0.5], [G.stone]]],
  },
};
