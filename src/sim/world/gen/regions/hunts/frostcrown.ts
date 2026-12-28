/**
 * Ottmars Vorratskeller: verschneit ist nur der Eingang, dahinter stapeln sich Holz, Käse und Pelze bis unter die Decke.
 * Zeichnen in Bildachsen (rechts, unten): regions/heights_kit.
 */
import { SOLID, band, lake, type FrostLook } from '../frostcrown_kit';
import { G, bare, box, deck, disc, join, minus, ngon, type Bit, type Deck } from '../heights_kit';

const TALL = { tall: true } as const;
/** Pfeiler halten die Decke der Gewölbe */ const piers = (d: Deck, ...l: [number, number][]) => { for (const [x, z] of l) d.put('pillar', x, z, 0, { ...TALL, scale: 1.15 }); };
const wood: Bit[] = [['firewood', -2, 0, 0.05, 1.1], ['firewood', 0.4, -0.3, 0, 1.1], ['woodpile', 3, 0.2, -0.2]];
const food: Bit[] = [['barrel', -2, 0], ['barrel', -0.8, -0.4], ['sacks', 1, 0], ['crate', 2.6, 0.2, 0.3]];
const furs: Bit[] = [['pelt_rack', -1.6, 0, 0.1, 1, undefined, TALL], ['pelt_rack', 1.6, 0, -0.1, 1, undefined, TALL], ['crate', 3.8, 0.4, 0.4]];

export const FROSTCROWN: Record<string, FrostLook> = {
  quarter: {
    base: SOLID.wall, floor: G.stone, swept: true, crumbs: ['rock', 'rubble'],
    land(c, p, at) { band(c, p, SOLID.wall, 6, 0.2); lake(c, at(134, 84), 14, SOLID.cliff, 2); lake(c, at(22, 118), 18, SOLID.cliff, 2); lake(c, at(20, 22), 12, SOLID.cliff, 2); }, shape: { _: bare },
    rooms: {
      S: deck('Die Kellertreppe', { form: box(10, 8, 0, 0, 0, 1), ground: G.stone, floor(d) { d.on(G.snow, disc(5.4, 2, -2), 1.2); }, dress(d) { d.put('stairs', 2, -6, 0, { ...TALL, scale: 1.3, collide: 1.4 }); d.put('statue', -2.4, -6, 0.1, { ...TALL, scale: 1.3 }); d.put('snow_drift', 6.4, -4, 0, { scale: 1.4 }); d.put('barrel', -7.4, -2); d.put('torch', 4.6, -6.6, 0, TALL); } }),
      // Auf dem Boden sieht man noch die hellen Abdrücke der Kisten, die Ottmar gerade erst weggeräumt hat
      A: deck('Kammer eins, wirklich leer', { form: box(12.4, 9.4), ground: G.stone, fires: 2, floor(d) { for (const [x, z] of [[-6, -4.4], [-1, -5], [4, -4.4], [-5.4, 3.6], [5.4, 3.6]] as const) d.on(G.tile, box(1.7, 1.3, x, z)); }, dress(d) { piers(d, [-9, -6], [9, -6]); d.put('crate', 0.4, -7.6, 0.3, { scale: 0.9 }); d.put('snow_drift', 10.4, -1.4, 0.5, { scale: 1.3 }); d.put('banner_torn', -4, -8); d.put('banner_torn', 4.4, -8); d.put('rubble', -10, 1, 0, { scale: 0.8 }); } }),
      B: deck('Der Käsekeller', { form: join(box(10.6, 7), box(7, 9.4)), ground: G.stone, floor(d) { d.on(G.wood, box(9.4, 1.6, 0, -4.6)); d.on(G.wood, box(5, 1.4, 0, 6.4)); }, dress(d) { d.put('long_table', 0, -5, 0, TALL); d.put('candles', 0, -6.6); d.set(-6, -5.2, 0.2, ...food); d.set(6.2, -5.2, -0.2, ...food); d.put('cask', 0, -8, 0, { ...TALL, scale: 0.85 }); d.put('barrel', -3.4, 6.8); } }),
      C: deck('Ottmars gute Stube', { form: ngon(8, 13.6, 0.39), ground: G.wood, fires: 2, floor(d) { d.on(G.stone, minus(disc(12.6), disc(10.4))); d.on(G.tile, disc(4)); }, dress(d) { d.put('hearth', 0, -10, 0, { ...TALL, scale: 1.15 }); d.set(-4.4, -8.8, 0.2, ['firewood', 0, 0], ['barrel', -2.4, 0.6]); d.set(5, -8.2, -0.3, ...furs); d.put('long_table', -8.6, -3.6, 1, TALL); d.put('candles', -10, -4.4); d.put('bellows', 10, -3, -1); d.put('fur_rug', 0, 3.4, 0.2); d.set(1, 9, 3.1, ['barrel', -1, 0], ['crate', 1, 0.2, 0.3]); } }),
      K: deck('Das Pelzlager', { form: box(9, 7), ground: G.wood, floor(d) { d.on(G.stone, box(8, 0.9, 0, 0.4)); }, dress(d) { d.file('pelt_rack', 4, -6, -5.4, 4.4, -5.4, 0, TALL); d.put('crate', 7, -3.6, 0.3); d.put('fur_rug', -3, 2.4, 0.4); d.put('candles', -7.6, -3); } }),
      D: deck('Der Holzgang', { form: join(box(11, 6.4), box(6, 8.6)), ground: G.stone, floor(d) { d.on(G.dirt, box(10, 1.6, 0, 0.4), 0.8); }, dress(d) { d.set(-5.4, -4.8, 0, ...wood); d.set(4.6, -4.8, 0, ...wood); d.put('woodpile', 0, -7.4, 0, { ...TALL, scale: 1.2 }); d.set(0, 7, 3.1, ['firewood', -1.4, 0], ['stump', 1.4, 0]); d.put('torch', 9.4, -3.8, 0, TALL); } }),
      // Voll bis unter die Decke; in der Mitte bleibt gerade Platz für den Streit
      E: deck('Kammer drei, angeblich leer', { form: box(14.4, 11.6, 0, 0, 0, 1), ground: G.stone, fires: 2, floor(d) { d.on(G.wood, box(12, 9)); d.on(G.stone, box(1.6, 11)); d.on(G.stone, box(12, 1.4, 0, 1)); }, dress(d) { d.put('arch', 0, -10.4, 0, { ...TALL, scale: 1.4, inSolid: true }); for (const k of [-1, 1]) { d.put('cask', k * 4.4, -8.8, 0, { ...TALL, scale: 0.95 }); piers(d, [k * 7.4, -6.4], [k * 7.4, 6]); } d.set(-10, -7.6, 0.3, ...food); d.set(10, -7.4, -0.3, ...furs); d.set(-11.6, 0.4, 1.4, ...wood); d.set(11.8, 1, -1.4, ...wood); d.file('sacks', 3, -3, -9.6, 1.6, -9.8); d.set(9.4, 9.4, 3, ...food); } }),
    },
    wayside(s, _l, i, side, half) { s.put(i % 3 === 0 ? 'torch' : i % 3 === 1 ? 'barrel' : 'firewood', side * (half - 0.3), 0, -side * 1.57, { scale: 0.9 }); },
  },
};
