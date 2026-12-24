/** Räume der Geschichte in der Zitadelle: Torhof, Bibliothek, Kettenbrücken, Nordturm, Ankerplattform und der Weg zum Herzen. */
import { BACK } from '../canvas';
import { G, SOLID, box, hall, join, minus, ngon, oval, plant, type Drawn, type Hall } from './citadel_halls';

const DARK = { light: false } as const, FLAT = { collide: 0 } as const, TALL = { tall: true } as const;

// ------------------------------------------------------------ Das Tor der Splitter
/** Schlossturm: runder Sockel unter dem Schloss, von dem goldene Fugen zum großen Tor laufen */
const lock = (name: string, k: 1 | -1) => hall(name, 12.5, 12, {
  cut: 5, ground: G.stone, mark: [0, -5.6, 0],
  floor(h) { h.disc(G.tile, 4.6, 0, -5.6); h.hoop(G.stone, 3.2, 0.35, 0, -5.6); h.rug(G.tile, 1.1, 12, k * 0.2, 2); },
  dress(h) {
    for (const x of [-1, 1]) { h.put('chain_pillar', x * 3.4, -7.6, x * -0.3); h.put('brazier', x * 5.6, -3.4, 0, x === k ? {} : DARK); }
    h.put('statue', -k * 8.6, -7.4, k * 0.5, { scale: 1.2 }); h.put('banner', -10.8, -2.5, Math.PI / 2); h.put('banner', -10.8, 2.6, Math.PI / 2); h.put(k > 0 ? 'weapon_rack' : 'crate', k * 9, -6.2, -k * 0.6); h.put('rubble', 9.6, 6.6, 1, { scale: 0.8 }); h.put('barrel', -9.4, 6.8);
  },
});
const gate: Drawn = {
  look: {
    land: SOLID.wall, half: 4.2, way: G.stone, trail: G.tile, rail: 0,
    wayside(s, _l, i, side, half) { if (i % 2 === 0) s.put('torch', side * (half - 0.5), 0, 0, i % 4 ? DARK : {}); },
  },
  rooms: {
    S: hall('Vor dem Vorwerk', 10, 9, { cut: 3, ground: G.stone, floor(h) { h.rug(G.tile, 3.2, 9); }, dress(h) { for (const x of [-1, 1]) { h.put('statue', x * 7.2, -5.4, -x * 0.2, { scale: 1.15 }); h.put('brazier', x * 4.6, -6.4); } h.put('banner_torn', -8.6, 1.5, 1.4); h.put('rubble', 7.4, 5.2, 0, { scale: 0.8 }); } }),
    A: lock('Westliches Schlosswerk', -1),
    B: hall('Wachhof', 9, 8, { ground: G.dirt, floor(h) { h.rug(G.stone, 5, 8); }, dress(h) { h.row('w', (i) => (i % 2 ? 'weapon_rack' : 'crate'), 3.2, 1.2); h.put('tent', 5.6, -5.4, -0.5, { scale: 0.85 }); h.put('barrel', 7.4, 1.4); h.put('barrel', 7.2, 2.6, 1, { scale: 0.9 }); } }),
    C: lock('Östliches Schlosswerk', 1),
    D: hall('Fallgitterhof', 11, 9.5, { ground: G.stone, floor(h) { h.stripes(G.tile, 'x', 4, 0.6); }, dress(h) { h.row('n', (i) => (i % 2 ? null : 'pillar'), 3.4, 1.2, { scale: 1.1 }); h.row('w', 'banner', 5, 0.8); h.put('cart', 7, -5, 0.4); h.put('rubble', -7.6, 6.4, 0, { scale: 0.9 }); h.put('bones', 5, 5.4); } }),
    // Breite Freitreppe, ganz hinten das Tor, davor das letzte Schloss
    X: hall('Das Tor der Splitter', 19, 14, {
      cut: 4, ground: G.stone, mark: [0, -5.4, 0],
      floor(h) { h.rug(G.tile, 4.4, 14); h.hoop(G.tile, 8.4, 0.5, 0, -3); h.disc(G.tile, 3.2, 0, -5.4); h.light(0, -11, '#ffd58a', 22, 14, 3); },
      dress(h) {
        h.put('gatehouse', 0, -12.4, 0, { ...TALL, scale: 1.35, inSolid: true, onLane: true }); for (const x of [-1, 1]) { h.put('statue_giant', x * 12.6, -8.6, -x * 0.25, { variant: x > 0 ? 1 : 0, scale: 0.95 }); h.put('chain_pillar', x * 6.6, -8.4, x * -0.4, { scale: 1.1 }); h.put('brazier', x * 4, -8.6); h.put('banner', x * 8.6, -10.8); h.put('pillar_broken', x * 15.6, 4.4, x); }
        h.put('statue_broken', -15.6, -0.6, 1); h.put('rubble', 14, 8.6, 0, { scale: 0.9 }); h.put('skull_pile', -12.6, 8.4);
      },
    }),
  },
};

// ------------------------------------------------------------ Das Dienstbuch der Sonnenhüter
/** Regalreihen mit Gängen, wie man sie in keiner anderen Halle findet */
const stacks = (h: Hall, rows: number[], from: number, to: number) => { for (const z of rows) for (let x = from; x <= to; x += 2.15) if (h.x.rng.chance(0.93)) h.put('bookshelf', x, z, 0, { variant: Math.abs(Math.round(x + z)) % 3 }); };
const diary: Drawn = {
  look: { land: SOLID.wall, half: 3, way: G.wood, trail: G.tile, wayside(s, _l, i, side, half) { if (side < 0) s.put(i % 2 ? 'book_pile' : 'candles', -half + 0.5, 0, 0, i % 4 ? DARK : {}); } },
  rooms: {
    S: hall('Pforte der Bibliothek', 8, 9, { ground: G.wood, floor(h) { h.rug(G.tile, 8, 2); }, dress(h) { h.row('n', 'archive_shelf', 3, 1); h.put('lectern', -5, 4.8, 1.2); h.put('candles', -6, -3.4); h.put('bookshelf', -6.6, 1.8 + 4.4, Math.PI / 2); } }),
    F: hall('Schreibstube', 12, 10, { ground: G.wood, floor(h) { h.rug(G.moss, 8, 2.4); }, dress(h) { for (const x of [-7.5, -2.5, 2.5, 7.5]) { h.put('table', x, -5, 0); h.put('candles', x + 1.4, -5.8, 0, x < 0 ? {} : DARK); h.put('book_pile', x - 1.7, -4.2); } h.row('n', 'bookshelf', 2.15, 0.7); h.put('easel', -9.6, 5.6, 1.2); h.put('table', 6.4, 6.4, Math.PI); h.put('book_pile', 8.8, 5.4); } }),
    A: hall('Saal der Hohen Regale', 15, 13, { ground: G.wood, mark: [0, -9.6, 0], floor(h) { h.rug(G.tile, 15, 2.2); h.rug(G.moss, 1.8, 12, 0, -3); }, dress(h) { stacks(h, [-6.4], -13, -3.6); stacks(h, [-6.4], 3.6, 13.6); stacks(h, [-11.8], -13.4, -3.4); stacks(h, [-11.8], 3.4, 13.6); for (const x of [-9.6, 9.6]) { h.put('book_pile', x, 7); h.put('table', x * 0.7, 9.4, 0.2); } h.put('candles', -3, -10.8); h.put('candles', 3, -10.8, 0, DARK); h.put('statue', -13, 6.6, 1.3); } }),
    B: hall('Saal der Leeren Bücher', 13, 13, { ground: G.tile, mark: [-9, 0.2 - 6, Math.PI / 4], floor(h) { h.rug(G.wood, 11, 11); h.rug(G.moss, 7, 7, 0, 0, 0, 3); }, dress(h) { h.row('n', 'archive_shelf', 3, 1); h.row('e', 'archive_shelf', 3, 1, TALL); h.put('lectern', 5.4, -5.4, -0.7); h.put('easel', 8.8, -7.6, -0.8); h.put('book_pile', -9.6, 6.6); h.put('book_pile', -8.4, 8.4, 1); h.put('book_pile', 7.4, 8.6, 2); h.put('candles', 6.8, -4.4); h.put('table', -7.4, 9.8, 0.4); } }),
    // Rund, mit einem Sonnenmosaik unter der Kuppel; hier liegt das Dienstbuch
    D: hall('Der Kuppelsaal', 15, 15, { ground: G.tile, core: 0, form: () => ngon(12, 15), mark: [-8.6, -6.4, Math.PI / 4], floor(h) { h.hoop(G.wood, 11.6, 1.5); h.disc(G.moss, 6.4); h.hoop(G.stone, 5, 0.4); for (let i = 0; i < 12; i++) h.rug(G.stone, 0.35, 0.35, Math.sin(i * 0.5236) * 3.4, Math.cos(i * 0.5236) * 3.4); h.light(0, 0, '#ffd58a', 20, 14, 4); }, dress(h) { h.ring((i) => (i % 3 === 2 ? 'pillar' : 'bookshelf'), 30, 13.4, { off: 0.1 }); h.put('statue', -11, 2.6, 1.4); h.put('candles', -10.8, -8, 0); h.put('candles', -7.2, -9.4, 0, DARK); } }),
    E: hall('Turmtreppe der Hüter', 9, 9, { ground: G.stone, floor(h) { h.disc(G.tile, 4); }, dress(h) { h.put('stairs', -5.2, -5.6, Math.PI / 4, { scale: 1.2, collide: 1.3 }); h.put('statue', 4.8, -6.2, -0.4); h.put('archive_shelf', -7.8, 2.4, Math.PI / 2); h.put('lantern', -2.2, -7); h.put('urn', 6.6, 4.6); } }),
  },
};
export const STORY: Record<string, Drawn> = { q_cit_gate: gate, q_cit_diary: diary };
void BACK; void join; void minus; void oval; void box; void plant; void FLAT;
