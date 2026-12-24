/** Räume der Geschichte in der Zitadelle: Torhof, Bibliothek, Kettenbrücken, Nordturm, Ankerplattform und der Weg zum Herzen. */
import { exact } from '../../../../core/exact';
import { G, SOLID, at, box, hall, join, mass, ngon, oval, plant, star, type Drawn, type Hall } from './citadel_halls';
import { seal } from './citadel_scenes';

const DARK = { light: false } as const, TALL = { tall: true } as const;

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
const stacks = (h: Hall, rows: number[], from: number, to: number) => { for (const z of rows) for (let x = from; x <= to; x += 2.15) if (h.x.rng.chance(0.93)) h.put('bookshelf', x, z, 0, { variant: Math.abs(Math.round(x + z)) % 3 }, true); };
const diary: Drawn = {
  look: { land: SOLID.wall, half: 3, way: G.wood, trail: G.tile, wayside(s, _l, i, side, half) { if (side < 0) s.put(i % 2 ? 'book_pile' : 'candles', -half + 0.5, 0, 0, i % 4 ? DARK : {}); } },
  rooms: {
    S: hall('Pforte der Bibliothek', 8, 9, { ground: G.wood, floor(h) { h.rug(G.tile, 8, 2); }, dress(h) { h.row('n', 'archive_shelf', 3, 1); h.put('lectern', -5, 4.8, 1.2); h.put('candles', -6, -3.4); h.put('bookshelf', -6.6, 1.8 + 4.4, Math.PI / 2); } }),
    F: hall('Schreibstube', 12, 10, { ground: G.wood, floor(h) { h.rug(G.moss, 8, 2.4); }, dress(h) { for (const x of [-7.5, -2.5, 2.5, 7.5]) { h.put('table', x, -5, 0); h.put('candles', x + 1.4, -5.8, 0, x < 0 ? {} : DARK); h.put('book_pile', x - 1.7, -4.2); } h.row('n', 'bookshelf', 2.15, 1); h.put('easel', -9.6, 5.6, 1.2); h.put('table', 6.4, 6.4, Math.PI); h.put('book_pile', 8.8, 5.4); } }),
    A: hall('Saal der Hohen Regale', 15, 13, { ground: G.wood, mark: [0, -9.6, 0], floor(h) { h.rug(G.tile, 15, 2.2); h.rug(G.moss, 1.8, 12, 0, -3); }, dress(h) { stacks(h, [-6.4], -13, -3.6); stacks(h, [-6.4], 3.6, 13.6); stacks(h, [-11.8], -13.4, -3.4); stacks(h, [-11.8], 3.4, 13.6); for (const x of [-9.6, 9.6]) { h.put('book_pile', x, 7); h.put('table', x * 0.7, 9.4, 0.2); } h.put('candles', -3, -10.8); h.put('candles', 3, -10.8, 0, DARK); h.put('statue', -13, 6.6, 1.3); } }),
    B: hall('Saal der Leeren Bücher', 13, 13, { ground: G.tile, mark: [-9, 0.2 - 6, Math.PI / 4], floor(h) { h.rug(G.wood, 11, 11); h.rug(G.moss, 7, 7, 0, 0, 0, 3); }, dress(h) { h.row('n', 'archive_shelf', 3, 1); h.row('e', 'archive_shelf', 3, 1, TALL); h.put('lectern', 5.4, -5.4, -0.7); h.put('easel', 8.8, -7.6, -0.8); h.put('book_pile', -9.6, 6.6); h.put('book_pile', -8.4, 8.4, 1); h.put('book_pile', 7.4, 8.6, 2); h.put('candles', 6.8, -4.4); h.put('table', -7.4, 9.8, 0.4); } }),
    // Rund, mit einem Sonnenmosaik unter der Kuppel; hier liegt das Dienstbuch
    D: hall('Der Kuppelsaal', 15, 15, { ground: G.tile, core: 0, form: () => ngon(12, 15), mark: [-8.6, -6.4, Math.PI / 4], floor(h) { h.hoop(G.wood, 11.6, 1.5); h.disc(G.moss, 6.4); h.hoop(G.stone, 5, 0.4); for (let i = 0; i < 12; i++) h.rug(G.stone, 0.35, 0.35, exact.sin(i * 0.5236) * 3.4, exact.cos(i * 0.5236) * 3.4); h.light(0, 0, '#ffd58a', 20, 14, 4); }, dress(h) { h.ring((i) => (i % 3 === 2 ? 'pillar' : 'bookshelf'), 28, 13.1, { off: 0.1 }); h.put('statue', -11, 2.6, 1.4); h.put('candles', -10.8, -8, 0); h.put('candles', -7.2, -9.4, 0, DARK); } }),
    E: hall('Turmtreppe der Hüter', 9, 9, { ground: G.stone, floor(h) { h.disc(G.tile, 4); }, dress(h) { h.put('stairs', -5.2, -5.6, Math.PI / 4, { scale: 1.2, collide: 1.3 }); h.put('statue', 4.8, -6.2, -0.4); h.put('archive_shelf', -7.8, 2.4, Math.PI / 2); h.put('lantern', -2.2, -7); h.put('urn', 6.6, 4.6); } }),
  },
};

// ------------------------------------------------------------ Der Kettenmeister
const SUN = { x: 89, z: 113 };
/** Achteckige Plattform, an vier Ketten aufgehängt */
const raft = (name: string, r: number, dress: (h: Hall) => void, floor?: (h: Hall) => void) => hall(name, r, r, {
  ground: G.stone, form: () => ngon(8, r, Math.PI / 8), floor(h) { h.hoop(G.tile, r * 0.72, 0.6); floor?.(h); }, dress(h) { h.ring('chain_pillar', 4, r - 1.6, { off: Math.PI / 4, scale: 1.05 }); dress(h); },
});
const master: Drawn = {
  look: {
    land: SOLID.void, half: 2.5, way: G.stone, trail: G.tile, rail: 0.95, hem: G.ash,
    // In der Mitte des Bogens hängt eine gefangene kleine Sonne, von jeder Plattform aus zu sehen
    scape(c, p) { mass(c, oval(13, 13), SUN, 17, SOLID.cliff, 1); for (const r of p.rooms) { const a = exact.atan2(r.x - SUN.x, r.z - SUN.z); for (const d of [21, 28]) { const q = { x: SUN.x + exact.sin(a) * d, z: SUN.z + exact.cos(a) * d }; mass(c, oval(2.6, 2.6), q, 4, SOLID.cliff, 0.6); } } },
    props(c, p) { plant(c, 'eclipse_shard', SUN.x, SUN.z, 0, { scale: 3.4, light: '#ffd58a' }); for (const r of p.rooms) { const a = exact.atan2(r.x - SUN.x, r.z - SUN.z); for (const d of [10.5, 21, 28]) plant(c, 'chain_pillar', SUN.x + exact.sin(a) * d, SUN.z + exact.cos(a) * d, a, { scale: 1.2 }); } c.light(SUN.x, SUN.z, '#ffd58a', 34, 26, 4, 0.08); },
  },
  rooms: {
    S: raft('Der erste Kettensteg', 9, (h) => { h.put('mooring', -4.6, -5.6, 0.6, { scale: 1.3 }); h.put('chain_link', 4, -5.8, 1.2, { scale: 0.9 }); h.put('lantern', -6.6, 0.6); }),
    A: raft('Plattform der Hängenden Lasten', 14, (h) => { h.put('drop_hammer', -4.6, -9.6, 0.25, { scale: 1.2 }); h.put('drop_hammer', 4.8, -9.8, -0.2, { scale: 1.1, variant: 1 }); h.put('blocks', -11, -1, 1.2); h.put('chain_link', -9.4, 4.2, 0.5, { scale: 1.1 }); h.put('crate', 9.6, 2.2, 0.4); h.put('barrel', 10.6, 0.6); h.put('banner_torn', -11.4, -4.2, 1.2); }),
    B: raft('Der hängende Zwinger', 12.5, (h) => { for (const [x, z, r] of [[-6.4, -7.4, 0.4], [-2, -9, 0.1], [2.6, -8.8, -0.2], [-9.4, -2.4, 1.2]] as const) h.put('cage', x, z, r, { scale: 1.15 }); h.put('skull_pile', -7.6, 3.8); h.put('bones', 5, 4.4); h.put('weapon_rack', 7.4, -5.8, -0.8); }, (h) => h.disc(G.ash, 6, 0, 0, 1)),
    C: raft('Kettenwerk mit Gegengewicht', 14, (h) => { h.put('gearwork', -4.2, -9.8, 0.1, { scale: 1.3 }); h.put('gearwork', 1.6, -10.2, -0.05, { scale: 1.1, variant: 1 }); h.put('chain_link', 6.8, -8.4, 0.8, { scale: 1.5, variant: 1 }); h.put('bellows', -10.6, -2.8, 1.4); h.put('plinth', -9.8, 3.4, 1); h.put('brazier', -7.4, -7.4); h.put('brazier', 10.4, -3.2, 0, DARK); }, (h) => h.stripes(G.tile, 'z', 5, 0.5)),
    D: raft('Kammer des Aufsehers', 9.5, (h) => { h.put('table', -3.4, -6.4, 0.1); h.put('candles', -1.2, -6.8); h.put('archive_shelf', 3.6, -6.8, -0.3); h.put('weapon_rack', -6.8, -2.4, 1.1); h.put('straw_mat', 5.4, 3, 0.7); }, (h) => h.disc(G.wood, 5.4)),
    E: raft('Die Gefesselte Sonne', 17, (h) => { h.put('statue_giant', -8.4, -10.8, 0.5, { scale: 0.85 }); h.put('statue_giant', 5.8, -12, -0.3, { scale: 0.85, variant: 1 }); h.put('eclipse_shard', -1.4, -12.8, 0, { scale: 1.9, light: '#ffd58a' }); for (const x of [-4.4, 1.6]) h.put('chain_link', x, -12, x * 0.3, { scale: 1.1 }); h.put('banner', -13.6, -3, 1.3); h.put('banner', -13.4, 2.4, 1.6); h.put('chain_link', 11.6, 5.4, 0.6); h.put('brazier', -11.6, 6.4); h.put('brazier', 12, -3.6); }, (h) => { seal(h.x, 4.4, 10, 12); }),
  },
};

// ------------------------------------------------------------ Die Winden im Nordturm
/** Eine Winde: Räderwerk an der Wand, davor der Käfig des Gefangenen, der sie drehen muss */
const winch = (name: string, side: 'n' | 'w', w: number, d: number, extra: (h: Hall) => void, floor?: (h: Hall) => void) => hall(name, w, d, {
  ground: G.stone, mark: side === 'n' ? [0, -d + 5.4, 0] : [-w + 5.4, 0, Math.PI / 2],
  floor(h) { h.hoop(G.tile, 3.6, 0.45, side === 'n' ? 0 : -w + 5.4, side === 'n' ? -d + 5.4 : 0); floor?.(h); },
  dress(h) { const p = (k: Parameters<Hall['put']>[0], along: number, off: number, o = {}) => (side === 'n' ? h.put(k, along, -d + off, 0, o) : h.put(k, -w + off, along, Math.PI / 2, o)); p('gearwork', 0, 1.4, { scale: 1.4 }); p('gearwork', 5.2, 1.3, { scale: 1.1, variant: 1 }); for (const k of [-1, 1]) p('chain_pillar', k * 3.9, 4.2, { scale: 1.1 }); extra(h); },
});
const tower: Drawn = {
  look: { land: SOLID.wall, half: 3.2, way: G.stone, trail: G.ash, wayside(s, _l, i, side, half) { if (side > 0 ? i % 3 === 0 : i % 3 === 1) s.put(side > 0 ? 'torch' : 'mooring', side * (half - 0.5), 0); } },
  rooms: {
    S: hall('Fuß des Nordturms', 9, 9, { ground: G.stone, floor(h) { h.stripes(G.tile, 'z', 3, 0.5); }, dress(h) { h.put('statue', -5.4, -6.2, 0.3, { scale: 1.2 }); h.put('barrel', -7.4, 4); h.put('crate', -7, 5.8, 0.4); h.put('torch', 2.4, -8); } }),
    A: hall('Seilkammer', 11, 9, { ground: G.wood, floor(h) { h.rug(G.stone, 11, 2.4); }, dress(h) { h.row('n', (i) => (['net_rack', 'mooring', 'chain_link', 'mooring'] as const)[i % 4]!, 3.6, 1.6); h.put('blocks', 7.6, 6, 0.5); h.put('barrel', -9, 6.4); h.put('barrel', -8, 7.4, 1, { scale: 0.9 }); } }),
    B: winch('Die untere Winde', 'n', 14, 12, (h) => { h.put('straw_mat', -10.6, -4, 1.4); h.put('urn', -11.6, -2); h.put('crate', 10.6, -7.6, 0.3); h.put('pipes', -9, -10.6); h.put('barrel', 11.8, 7.4); }, (h) => h.rug(G.wood, 14, 2, 0, 6)),
    C: hall('Wendelstiege', 9, 9, { ground: G.stone, core: 0, form: () => ngon(8, 10, Math.PI / 8), floor(h) { h.disc(G.tile, 5); }, dress(h) { h.put('stairs', -4.4, 5.4, 2.4, { scale: 1.1, collide: 1.2 }); h.put('statue', 6, 4.8, -2.2); h.put('lantern', -6.8, 3); } }),
    D: winch('Die mittlere Winde', 'w', 13, 12, (h) => { h.put('drop_hammer', 7.4, -8.6, -0.3); h.put('weapon_rack', 2, -10.4); h.put('straw_mat', -9.6, 7.6, 0.4); h.put('bones', 7, 6.6); }, (h) => h.stripes(G.ash, 'x', 6, 0.6)),
    F: winch('Die obere Winde', 'n', 13, 13, (h) => { h.put('bell_frame', -8.8, -8.6, 0.5, { scale: 0.9 }); h.put('banner_torn', -12, 1.5, 1.5); h.put('straw_mat', 9.8, -6.2, -0.4); h.put('blocks', 10.4, 7.4, 1); }, (h) => h.rug(G.wood, 9, 9, 0, 1)),
    G: hall('Kettenfenster', 11, 8.5, { ground: G.stone, floor(h) { h.stripes(G.tile, 'z', 4.4, 0.7); }, dress(h) { h.row('n', (i) => (i % 2 ? 'chain_pillar' : 'banner'), 3.6, 1.3); h.put('table', -7.6, 5.6, 0.4); h.put('candles', -6, 6.2); } }),
    // Der Schacht: Hier hängt die große Kette durch den ganzen Turm
    E: hall('Der Kettenschacht', 15, 14, { ground: G.stone, core: 3.2, cut: 5, floor(h) { h.hoop(G.tile, 6.4, 0.6); h.pit(SOLID.void, oval(2.8, 2.8), 5); h.light(0, 0, '#ffd58a', 22, 13, 0.6); }, dress(h) { h.put('chain_link', 0, 0, 0.6, { scale: 1.3, inSolid: true, onLane: true, tall: true, variant: 1, collide: 0 }); h.ring('bridge_rail', 8, 3.3, { face: 0, inSolid: true, onLane: true }); for (const x of [-1, 1]) { h.put('gearwork', x * 6.6, -12.2, 0, { scale: 1.3 }); h.put('statue', x * 12, -8, -x * 0.7, { scale: 1.15 }); } h.put('chain_pillar', 0, -11.6, 0, { scale: 1.3 }); h.put('brazier', -12.6, 4.6); h.put('blocks', 11, 9.4, 0.4); } }),
  },
};

// ------------------------------------------------------------ Die Anker der Kette
const quay = (name: string, w: number, d: number, dress: (h: Hall) => void, o: Parameters<typeof hall>[3] | object = {}) => hall(name, w, d, { ground: G.stone, cut: 3, rough: 0.5, floor(h) { h.rug(G.wood, w * 0.6, d * 0.6); }, ...o, dress });
/** Ein Bolzen im Fels: Kettenring, Rinne, Hammerblock */
const bolt = (h: Hall, k: number) => { h.put('anchor', k * 7.2, -7.6, -k * 0.5, { scale: 1.7 }); h.put('mooring', k * 4.4, -7.8, 0, { scale: 1.2 }); h.put('chain_link', -k * 5, -7.4, k * 0.9, { scale: 1.3 }); };
const anchors: Drawn = {
  look: {
    land: SOLID.void, half: 3.6, way: G.wood, trail: G.stone, rail: 0.4, hem: G.ash,
    scape(c) { mass(c, box(3.2, 26, 0, 0, 0.5), { x: 26, z: 60 }, 32, SOLID.cliff, 1.4); mass(c, oval(11, 8), { x: 112, z: 58 }, 14, SOLID.cliff, 1.4); mass(c, oval(6, 6), { x: 128, z: 140 }, 9, SOLID.cliff, 1); },
    props(c) { plant(c, 'anchor', 112, 58, 0.5, { scale: 4.2 }); plant(c, 'chain_link', 27, 62, 0.5, { scale: 3, variant: 1 }); plant(c, 'chain_link', 22, 50, 0.5, { scale: 3, variant: 1 }); plant(c, 'chain_link', 32, 74, 0.5, { scale: 3, variant: 1 }); plant(c, 'anchor', 128, 140, 2, { scale: 2.6, variant: 1 }); c.light(112, 60, '#ffd58a', 24, 20, 3); },
    wayside(s, _l, i, side, half) { if (i % 3 === 1) s.put('mooring', side * (half - 0.4), 0); },
  },
  rooms: {
    S: quay('Oberer Ring', 10, 9, (h) => { h.put('chain_link', 0, -6, 0, { scale: 1.6, variant: 1 }); h.put('statue', -7, -3.4, 0.9); h.put('lantern', 6.4, -5.2); }, { cut: 0, form: () => oval(11, 10) }),
    A: quay('Der erste Bolzen', 14, 12, (h) => { bolt(h, 1); h.put('crate', -11, -5.6, 0.5); h.put('drop_hammer', -10, 1.6, 1.3); h.put('barrel', 11.4, 2.4); h.put('rubble', 9.6, 7.6); }, { mark: [0, -6.6, 0] }),
    B: quay('Mitte des Schafts', 7.5, 13, (h) => { h.put('net_rack', -5.4, -8.6, 0.7); h.put('blocks', -5.6, 6.6, 1.5); h.put('banner_torn', -6.4, -1, 1.5); h.put('crate', 5.6, 8.2); }),
    C: quay('Die Ankerkrone', 17, 11, (h) => { bolt(h, -1); h.put('pillar_broken', 13.4, -6.4, 0.4); h.put('gearwork', 9.4, -9, 0, { scale: 1.2 }); h.put('rubble', -13.8, 5.6); h.put('brazier', 6.4, -7.4); }, { mark: [0, -6.4, 0], form: () => join(oval(18, 11), box(7, 11, 0, -4)) }),
    // Die Platte ragt frei über den Abgrund; hier reißt sich der Anker los
    D: quay('Die lose Ankerplatte', 14, 12, (h) => { bolt(h, 1); h.put('chain_pillar', -10.6, -7, 0.6, { scale: 1.3 }); h.put('chain_pillar', 11.6, -2.6, -0.8, { scale: 1.2 }); h.put('rubble', -10.6, 6.4); h.put('obsidian', 9.6, 7.8); }, { mark: [0, -6.6, 0], ground: G.dirt, rough: 1.2, floor: (h: Hall) => { h.stripes(G.stone, 'x', 5, 1.1); h.rug(G.corrupted, 13, 0.6, 0, 9.4, 1); } }),
    E: quay('Spitze des Ankerarms', 10, 10, (h) => { h.put('statue_broken', -6.6, -6, 0.6); h.put('lantern', 4.8, -7); h.put('mooring', 6.8, -5.4, 0, { scale: 1.3 }); h.put('rock', 7.2, 5.4); }, { form: () => at(ngon(3, 16), 0, 2, Math.PI * 0.75) }),
    L: quay('Gerissene Halterung', 8.5, 8, (h) => { h.put('anchor', -4.4, -5, 0.8, { scale: 1.3, variant: 1 }); h.put('chain_link', 3.6, -5.6, 0.4); }),
  },
};

// ------------------------------------------------------------ Der Weg zum Herzen
/** Zacke des zerbrochenen Sterns */
const spike = (name: string, n: number, r: number, off: number, dress: (h: Hall) => void, ground: number = G.stone) => hall(name, r, r, { ground: G.dirt, rough: 0.6, form: () => join(star(n, r * 1.32, r * 0.72, off), oval(r * 0.8, r * 0.8)), floor(h) { h.disc(ground, r * 0.62, 0, 0, 0.6); h.hoop(G.tile, r * 0.5, 0.45); }, dress });
const heart: Drawn = {
  look: {
    land: SOLID.void, isles: true, half: 3, way: G.stone, trail: G.tile, rail: 0.5, hem: G.ash,
    // Links und rechts des Wegs stehen die vier Splitterlichter; sie weisen auf das Auge
    wayside(s, _l, i, side, half) { if (i % 2) s.put(side > 0 ? 'candles' : 'lantern', side * (half - 0.4), 0, 0, i % 4 === 1 ? {} : DARK); },
  },
  rooms: {
    S: spike('Rand des zerbrochenen Sterns', 5, 10, 0.4, (h) => { h.put('monolith', -5.6, -5.4, 0.7); h.put('eclipse_shard', 1, -6.6, 0, { light: '#ffd58a' }); h.put('rubble', 6, -4.4); }),
    A: spike('Hof der Wartenden', 6, 12, 0.2, (h) => { for (const [x, z, r] of [[-7.6, -4.6, 0.9], [-4.4, -8, 0.5], [0.6, -9, 0.1], [5.6, -7.2, -0.5]] as const) h.put('statue', x, z, r, { variant: x > 0 ? 2 : 0 }); h.put('statue_broken', -8.6, 2.2, 1.3); h.put('candles', -2, -6.8); h.put('gravestone', 8.4, 2.6, -1); }),
    B: spike('Feld der letzten Schlacht', 7, 12, 0, (h) => { h.put('giant_ribs', -4.4, -7.4, 0.5, { scale: 0.95 }); h.put('banner_torn', -9, -1.6, 1.2); h.put('banner_torn', 5.6, -8.4, -0.3); h.put('weapon_rack', 7.6, -4.8, -0.9); h.put('skull_pile', -8, 4.6); h.put('skull_pile', 6.6, 5.8); h.put('bones', 2, 7.6); }, G.ash),
    C: spike('Letzte Rast vor dem Herzen', 5, 9.5, 0, (h) => { h.put('tent', -5.6, -4.6, 0.8, { scale: 0.9 }); h.put('banner', 1.2, -7.2); h.put('weapon_rack', 5.4, -4.8, -0.6); h.put('crate', -6.6, 2.4, 0.4); }, G.moss),
    D: spike('Haus der beiden Sonnenhüter', 4, 13, Math.PI / 4, (h) => { h.put('statue_giant', -7.4, -5.6, 0.9, { scale: 0.8 }); h.put('statue_giant', 2.8, -9.4, 0, { scale: 0.8, variant: 1 }); h.put('altar', -4, -9, 0.4); h.put('chain_link', 7.4, -5.4, 0.8); h.put('candles', -9.4, 1.4); h.put('candles', 6.8, -8, 0, DARK); h.put('brazier', -1.6, -7.6); }),
  },
};
export const STORY: Record<string, Drawn> = { q_cit_gate: gate, q_cit_diary: diary, q_cit_master: master, q_cit_tower: tower, q_cit_anchors: anchors, q_cit_heart: heart };
