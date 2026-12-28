/**
 * Räume der Geschichte in der Zitadelle: Torhof, Bibliothek, Kettenbrücken, Nordturm, Ankerplattform und der Weg zum Herzen.
 * Leitidee: ein Palast, dem die Vorderseite weggebrochen ist. Hinten stehen Mauern und Möbel, vorn geht es ins Leere. Alles gibt es zweimal, einmal heil und einmal zerbrochen.
 * Zeichnen in Bildachsen (rechts, unten): heights_kit.
 */
import { exact } from '../../../../core/exact';
import { mass, plant, type Drawn } from './citadel_halls';
import { seal } from './citadel_scenes';
import { G, SOLID, at, box, deck, disc, hang, join, minus, ngon, oval, pill, star, wedge, type Bit, type Deck } from './heights_kit';

const DARK = { light: false } as const, TALL = { tall: true } as const;
const stores: Bit[] = [['crate', 0, 0], ['barrel', 1.4, 0.2], ['crate', -1.3, 0.3, 0.4, 0.8]];
const guard: Bit[] = [['table', 0, 0, 0, 0.85], ['weapon_rack', -2.4, -0.6, 0.2], ['barrel', 2, -0.2], ['candles', 1, 0.8]];
/** Schreibplatz */ const desk: Bit[] = [['table', 0, 0, 0, 0.9], ['candles', 1.5, -0.4], ['book_pile', -1.7, 0.2, 0.4]];
/** Schwebt an festen Dingen über einem Durchbruch */ const OVER = { inSolid: true, onLane: true, tall: true, collide: 0 } as const;

// ------------------------------------------------------------ Das Tor der Splitter: Höfe über dem Burggraben, das Schloss steht je auf einer Brücke
/** Schlossturm: Der Riegel hängt zwischen zwei Gräben. Im Westen ist die Kette heil, im Osten gerissen. */
const lock = (name: string, whole: boolean) => deck(name, {
  form: whole ? box(13, 10.4, 0, 0, 0, 3) : join(box(12.6, 8.6, 0, -1.4, 0, 3), disc(8, 1, 2.6)), ground: G.stone, mark: [0, -4.4],
  floor(d) { d.on(G.tile, box(2.2, 9, 0, -2)); d.on(G.tile, minus(disc(4), disc(3.2))); for (const k of [-1, 1]) d.gap(box(1.9, 1.7, k * 6.2, -3.6)); if (!whole) d.gap(disc(2, 6.6, 5.6), SOLID.void, 0.5); },
  dress(d) {
    d.put('gatehouse', 0, -9.4, 0, { ...TALL, scale: 0.8, inSolid: true }); for (const k of [-1, 1]) { d.put('chain_pillar', k * 3.2, -7, -k * 0.2, { ...TALL, scale: 1.1 }); d.put('banner', k * 6.4, -8.6); }
    d.put('chain_link', -6.2, -3.6, 0.5, { ...OVER, scale: 1.2 }); if (whole) d.put('chain_link', 6.2, -3.6, -0.5, { ...OVER, scale: 1.2 }); else { d.put('rubble', 9.6, -5.4); d.put('chain_link', 9.6, -1.6, 1.2); }
    d.put('statue', whole ? -10.4 : -9.8, -5.6, 0.4, { ...TALL, scale: 1.3 }); d.put(whole ? 'statue' : 'statue_broken', whole ? 10.2 : 4.4, whole ? -5.8 : -5.6, -0.4, { ...TALL, scale: 1.3 });
    d.put('brazier', -9.6, whole ? 1.6 : 2, 0); if (whole) d.set(9.4, 4.6, -2.4, ...stores); else d.put('weapon_rack', 10.6, 1, -1.5);
  },
});
const gate: Drawn = {
  look: {
    land: SOLID.wall, half: 4.2, way: G.stone, trail: G.tile, rail: 0, scape(c, p) { hang(c, p, SOLID.wall); },
    wayside(s, _l, i, side, half) { if (i % 2 === 0) s.put('torch', side * (half - 0.5), 0, 0, i % 4 ? DARK : {}); },
  },
  rooms: {
    S: deck('Vor dem Vorwerk', { form: join(box(10, 7.4, 0, 0, 0, 2), disc(6, 0, 3)), ground: G.stone, floor(d) { d.on(G.tile, box(2.4, 9)); d.gap(box(1.9, 1.8, 6.8, 2.6)); }, dress(d) { for (const k of [-1, 1]) { d.put('statue', k * 4.6, -5.4, -k * 0.2, { ...TALL, scale: 1.4 }); d.put('brazier', k * 7, -3.8, 0, k > 0 ? DARK : {}); } d.put('banner_torn', -8.4, 0, 1.2); d.put('rubble', -6.4, 4.4, 0, { scale: 0.8 }); } }),
    A: lock('Westliches Schlosswerk', true),
    B: deck('Wachhof', { form: box(10, 7), ground: G.dirt, floor(d) { d.on(G.stone, box(10, 2)); d.on(G.wood, box(3.4, 1.8, -4.6, -4.4)); }, dress(d) { d.set(-4.4, -4.6, 0, ...guard); d.put('tent', 3.6, -4.8, -0.3, { ...TALL, scale: 0.9 }); d.put('weapon_rack', 7.6, -4.6, -0.6); d.set(5, 4.8, 3, ...stores); d.put('haystack', -5.6, 4.6, 0.4, { scale: 0.8 }); } }),
    C: lock('Östliches Schlosswerk', false),
    // Das Gitter hängt noch, der Boden dahinter ist ein Rost über der Tiefe
    D: deck('Fallgitterhof', { form: box(12, 8.6, 0, 0, 0, 1.6), ground: G.stone, floor(d) { for (const x of [-7.6, -5, 5, 7.6]) d.gap(box(0.8, 2.6, x, x > 0 ? 2.6 : -1.4)); d.on(G.tile, box(2.6, 8)); }, dress(d) { d.file('pillar', 4, -9.8, -6.2, -1, -6.2, 0, { ...TALL, scale: 1.15 }); d.put('banner', -8.2, -7); d.put('banner', -2.6, -7); d.put('cart', 9.4, -2.6, 0.5); d.put('rubble', -8.4, 5.4); d.put('bones', 1.4, 5.6); d.put('chain_pillar', 3, -6.6, 0, { ...TALL }); } }),
    // Das Tor über dem breiten Graben, davor eine Brücke mit zwei Riesen
    X: deck('Das Tor der Splitter', {
      form: join(box(16, 10.6, 0, -1, 0, 3), disc(10.4, 0, 3)), ground: G.stone, mark: [0, -4.2],
      floor(d) { d.on(G.tile, box(3.4, 12, 0, -1)); d.on(G.tile, minus(disc(8.2, 0, 1), disc(7.4, 0, 1))); for (const k of [-1, 1]) { d.gap(box(4.4, 1.6, k * 9, -5.6)); d.gap(disc(2, k * 9.4, 4.4), SOLID.void, 0.4); } d.light(0, -9, '#ffd58a', 22, 14, 3); },
      dress(d) { d.put('gatehouse', 0, -10.4, 0, { ...TALL, scale: 1.35, inSolid: true, onLane: true }); for (const k of [-1, 1]) { d.put('statue_giant', k * 6.6, -9, -k * 0.2, { ...TALL, scale: 0.85, variant: k > 0 ? 1 : 0 }); d.put('chain_pillar', k * 4.2, -5.6, -k * 0.3, { ...TALL, scale: 1.1 }); d.put('brazier', k * 12, -1.4); d.put('banner', k * 10.6, -9); } d.put('statue_broken', 13, -4, -0.8, { scale: 1.2 }); d.put('skull_pile', -13, -4.4); d.put('chain_link', -8.8, -5.6, 0.3, { ...OVER, scale: 1.5 }); d.put('chain_link', 8.8, -5.6, -0.3, { ...OVER, scale: 1.5 }); },
    }),
  },
};

// ------------------------------------------------------------ Das Dienstbuch der Sonnenhüter: Lesesäle, durch deren Dielen man ins Dunkel sieht
/** Regalreihe quer im Bild */
const shelves = (d: Deck, z: number, from: number, to: number) => { for (let x = from; x <= to + 0.01; x += 2.15) d.put('bookshelf', x, z, 0, { ...TALL, variant: Math.abs(Math.round(x + z)) % 3 }, true); };
const diary: Drawn = {
  look: { land: SOLID.wall, half: 3, way: G.wood, trail: G.tile, scape(c, p) { hang(c, p, SOLID.wall); }, wayside(s, _l, i, side, half) { if (side < 0) s.put(i % 2 ? 'book_pile' : 'candles', -half + 0.5, 0, 0, i % 4 ? DARK : {}); } },
  rooms: {
    S: deck('Pforte der Bibliothek', { form: box(9, 7.6, 0, 0, 0, 1), ground: G.wood, floor(d) { d.on(G.tile, disc(4.4)); }, dress(d) { d.put('arch', -1.4, -6.2, 0, { ...TALL, scale: 0.9, inSolid: true }); shelves(d, -6.2, 2.2, 6.6); d.put('statue', -5, -5.4, 0.3, { ...TALL, scale: 1.2 }); d.put('lectern', -6, 1, 1); d.put('candles', -6.6, -1.4); d.put('book_pile', 6.8, -1.4); } }),
    F: deck('Schreibstube', { form: box(12, 8.6), ground: G.wood, floor(d) { d.on(G.moss, box(8, 2.2, 0, 0.4)); d.gap(box(2, 1.4, 0, 6)); }, dress(d) { shelves(d, -7.4, -9.6, -2); for (const x of [-5.4, 0, 5.4]) d.set(x, -4.4, 0, ...desk); d.put('easel', 3.4, -7, -0.2); d.put('archive_shelf', 7, -6.8, -0.1, TALL); d.set(-7.6, 4.4, 2.6, ...desk); d.put('book_pile', 8.6, 2.6, 0.4); } }),
    // Zwei Regalgassen führen auf das Lesepult zu; eine Reihe ist umgekippt und hat die Dielen durchschlagen
    A: deck('Saal der Hohen Regale', { form: box(13.6, 10.6), ground: G.wood, mark: [0, -5], floor(d) { d.on(G.tile, box(2, 10)); d.on(G.tile, box(12, 1.3, 0, 1.4)); d.gap(box(2.6, 1.2, 8, 5), SOLID.void, 0.4); }, dress(d) { shelves(d, -9.2, -11.8, -3.2); shelves(d, -9.2, 3.2, 11.8); shelves(d, -4.6, -11.4, -4.8); shelves(d, -4.6, 5, 9.4); d.put('statue', 0, -9, 0, { ...TALL, scale: 1.3 }); for (const k of [-1, 1]) d.put('candles', k * 2.6, -6.6, 0, k > 0 ? DARK : {}); d.set(-7, 5.6, 2.9, ...desk); d.put('book_pile', 11, 1.6, 1); d.put('bookshelf', 11.6, 5, 1.4, { scale: 0.9 }); } }),
    B: deck('Saal der Leeren Bücher', { form: box(13, 11, 0, 0, 0, 2), ground: G.tile, mark: [0, -5], floor(d) { d.on(G.wood, box(10, 8)); d.on(G.moss, box(6, 5.4)); d.gap(box(1.9, 1.8, -8.4, -1), SOLID.void, 0.3); d.gap(box(1.9, 1.8, 8.4, -1), SOLID.void, 0.3); d.gap(box(2.4, 1.2, 0, 7.8), SOLID.void, 0.4); }, dress(d) { for (const x of [-9, -5.8, 5.8, 9]) d.put('archive_shelf', x, -8.6, 0, TALL); for (const k of [-1, 1]) { d.put('lectern', k * 4.4, -5.6, -k * 0.4); d.put('candles', k * 3, -7.6, 0, k > 0 ? DARK : {}); d.put('statue', k * 11.2, -4.4, -k * 0.7, { ...TALL, scale: 1.2 }); } d.put('easel', 0.4, -8.8, 0); d.put('book_pile', -9.6, 4.4); d.put('book_pile', 9.4, 4.6, 1); d.set(-6, 8.6, 3.1, ['table', 0, 0]); } }),
    // Sonnenmosaik unter der Kuppel; ein Zwölftel des Bodens fehlt
    D: deck('Der Kuppelsaal', { form: ngon(12, 14), ground: G.tile, mark: [0, -5.4], floor(d) { d.on(G.wood, minus(disc(12.4), disc(9.8))); for (let i = 0; i < 12; i++) d.on(G.path, wedge(3, i % 2 ? 6.4 : 8.6, (i / 12) * 6.2832, 0.11)); d.on(G.path, disc(2.4)); d.gap(wedge(4.8, 9.6, 1.57, 0.26)); d.gap(wedge(6.6, 9.6, -1.57, 0.2)); d.light(0, 0, '#ffd58a', 20, 14, 4); }, dress(d) { d.arc(['pillar', 'bookshelf', 'bookshelf'], 13, 12, 2, 4.28, { ...TALL }); d.put('statue', -9.4, -4.4, 0.7, { ...TALL, scale: 1.3 }); d.put('statue_broken', 9.4, -4.4, -0.7, { scale: 1.2 }); for (const k of [-1, 1]) d.put('candles', k * 2.8, -7.6, 0, k > 0 ? DARK : {}); d.put('lectern', -4.8, -7.6, 0.4); d.put('book_pile', 5.6, -7.4, 0.6); } }),
    E: deck('Turmtreppe der Hüter', { form: disc(9.4), ground: G.stone, floor(d) { d.on(G.tile, minus(disc(5.4), disc(4.6))); d.gap(wedge(4.4, 7.6, 1.57, 0.34)); }, dress(d) { d.put('stairs', -2.6, -6.2, 0.3, { ...TALL, scale: 1.35, collide: 1.5 }); d.put('statue', -6.6, -2.6, 0.9, { ...TALL, scale: 1.2 }); d.put('archive_shelf', -6.8, 2, 1.3); d.put('lantern', 0.8, -7.4); d.put('urn', 0, 6.6); } }),
  },
};

// ------------------------------------------------------------ Der Kettenmeister
const SUN = { x: 89, z: 113 };
/** Achteckige Plattform mit offenen Luken; an vier Ketten aufgehängt */
const raft = (name: string, r: number, dress: (d: Deck) => void, o: { mark?: [number, number]; core?: number; floor?(d: Deck): void } = {}) => deck(name, {
  form: ngon(8, r, 0.3927), ground: G.stone, ...(o.mark ? { mark: o.mark } : {}), ...(o.core ? { core: o.core } : {}), floor(d) { d.on(G.tile, minus(disc(r * 0.78), disc(r * 0.7))); o.floor?.(d); },
  dress(d) { d.arc('chain_pillar', 4, r - 1.4, 2.0, 4.28, { ...TALL, scale: 1.1 }); dress(d); },
});
const master: Drawn = {
  look: {
    land: SOLID.void, half: 2.5, way: G.stone, trail: G.tile, rail: 0.95, hem: G.ash,
    // In der Mitte des Bogens hängt eine gefangene kleine Sonne, von jeder Plattform aus zu sehen
    scape(c, p) { mass(c, oval(13, 13), SUN, 17, SOLID.cliff, 1); for (const r of p.rooms) { const a = exact.atan2(r.x - SUN.x, r.z - SUN.z); for (const d of [21, 28]) { const q = { x: SUN.x + exact.sin(a) * d, z: SUN.z + exact.cos(a) * d }; mass(c, oval(2.6, 2.6), q, 4, SOLID.cliff, 0.6); } } },
    props(c, p) { plant(c, 'eclipse_shard', SUN.x, SUN.z, 0, { scale: 3.4, light: '#ffd58a' }); for (const r of p.rooms) { const a = exact.atan2(r.x - SUN.x, r.z - SUN.z); for (const d of [10.5, 21, 28]) plant(c, 'chain_pillar', SUN.x + exact.sin(a) * d, SUN.z + exact.cos(a) * d, a, { scale: 1.2 }); } c.light(SUN.x, SUN.z, '#ffd58a', 34, 26, 4, 0.08); },
  },
  rooms: {
    S: raft('Der erste Kettensteg', 9.6, (d) => { d.put('mooring', -4.4, -5, 0.6, { scale: 1.3 }); d.put('chain_link', 1, -7, 0.3, { ...TALL, scale: 1.4, variant: 1 }); d.put('lantern', -7, 0.4); d.put('crate', 3.6, 6, 0.3); }, { floor(d) { d.gap(box(1.9, 1.8, -4.6, 3.8)); } }),
    // Unter jedem Hammer klafft eine Luke
    A: raft('Plattform der Hängenden Lasten', 13.4, (d) => { for (const k of [-1, 1]) d.put('drop_hammer', k * 5, -8.6, -k * 0.15, { ...TALL, scale: 1.25, variant: k > 0 ? 1 : 0 }); d.put('blocks', -9.4, -1.4, 1.2); d.put('blocks', -9.8, 2, 0.5, { scale: 0.8 }); d.set(9, 4.6, -1.9, ...stores); d.put('chain_link', -5, -5.2, 0.4, { ...OVER, scale: 1.1 }); d.put('chain_link', 5, -5.2, -0.4, { ...OVER, scale: 1.1 }); d.put('banner_torn', 0, -11); }, { mark: [0, -5], floor(d) { for (const k of [-1, 1]) d.gap(box(1.9, 1.8, k * 5, -5.2)); d.gap(box(1.9, 1.8, 5.4, 6)); } }),
    // Zwinger: Käfige am Rand, einer hängt über dem Loch
    B: raft('Der hängende Zwinger', 12.4, (d) => { for (const [x, z, t] of [[-4.6, -8.6, 0.2], [1.4, -9.4, 0], [-8.2, -4.6, 0.9]] as const) d.put('cage', x, z, t, { ...TALL, scale: 1.15 }); d.put('cage', 6.2, -5, -0.3, { ...OVER, scale: 1.1 }); d.put('skull_pile', -8.6, 1.4); d.put('bones', 1.4, 6.4); d.put('bones', -5, -5, 1); d.put('weapon_rack', 9.6, -1, -1.4); }, { floor(d) { d.on(G.ash, disc(6), 1.2); d.gap(disc(2.2, 6.2, -4.8)); d.gap(box(1.9, 1.8, -6, 5.4)); } }),
    // Das Gegengewicht läuft durch den Schacht zwischen den Rädern
    C: raft('Kettenwerk mit Gegengewicht', 13.8, (d) => { d.put('gearwork', -5.6, -9, 0.1, { ...TALL, scale: 1.4 }); d.put('gearwork', 5.6, -9, -0.1, { ...TALL, scale: 1.4, variant: 1 }); d.put('chain_link', 0, -8.4, 0, { ...OVER, scale: 1.7, variant: 1 }); d.put('bellows', -10, -3, 1.2); d.put('plinth', 9.6, -4, -0.8); d.put('brazier', -9.6, 1.6); d.put('brazier', 10.4, -0.4, 0, DARK); d.put('rubble', -5.6, 7.4); }, { mark: [-4.4, -4], floor(d) { d.gap(box(2.2, 1.8, 0, -8)); d.on(G.tile, box(0.6, 6, -5, 0)); d.on(G.tile, box(0.6, 6, 5, 0)); d.gap(box(1.8, 1.5, 7.4, 5.6)); } }),
    D: raft('Kammer des Aufsehers', 10, (d) => { d.set(-1.6, -6.4, 0.1, ...guard); d.put('archive_shelf', 3.4, -6.8, -0.2, TALL); d.put('bunk', -7, 0.8, 1.3); d.put('chain_pillar', 7, 1.4, -1); }, { floor(d) { d.on(G.wood, box(5.4, 4)); d.gap(box(1.9, 1.8, 5.8, -2.6)); } }),
    // Zwei Riesen halten die Sonne; der Boden vor ihr ist gerissen
    E: raft('Die Gefesselte Sonne', 16, (d) => { for (const k of [-1, 1]) { d.put('statue_giant', k * 6.4, -10.6, -k * 0.2, { ...TALL, scale: 0.95, variant: k > 0 ? 1 : 0 }); d.put('chain_link', k * 3, -9.4, k * 0.5, { ...TALL, scale: 1.3 }); d.put('banner', k * 10.4, -8); d.put('brazier', k * 11, -3.6); } d.put('eclipse_shard', 0, -9.8, 0, { ...TALL, scale: 2.4, light: '#ffd58a', inSolid: true }); d.put('statue_broken', -11.4, 3, 1.2); d.put('chain_link', 9.6, 6.4, 0.6); }, { mark: [0, -5.4], floor(d) { seal(d.x, 4.4, 10, 12); for (const k of [-1, 1]) d.gap(box(1.9, 1.6, k * 7.6, -4.8), SOLID.void, 0.3); d.gap(disc(2, -8, 7.6), SOLID.void, 0.4); } }),
  },
};

// ------------------------------------------------------------ Die Winden im Nordturm: In jedem Stock läuft der Kettenschacht an einer anderen Seite durch den Boden
/** Winde: Räder an der Rückwand, der Schacht daneben. `k` = Seite, auf der die Kette durch den Boden läuft */
const winch = (name: string, k: 1 | -1, form: Parameters<typeof deck>[1]['form'], extra: (d: Deck) => void, floor?: (d: Deck) => void) => deck(name, {
  form, ground: G.stone, mark: [-k * 2.6, -4.2], floor(d) { floor?.(d); d.on(G.tile, minus(disc(3.8, -k * 2.6, -4.2), disc(3, -k * 2.6, -4.2))); d.gap(box(2.4, 2.4, k * 6.6, -4.4)); },
  dress(d) { d.put('gearwork', -k * 3.8, -8.8, 0, { ...TALL, scale: 1.45 }); d.put('gearwork', k * 1.4, -9, 0, { ...TALL, scale: 1.1, variant: 1 }); d.put('chain_link', k * 6.6, -4.4, 0.4, { ...OVER, scale: 1.7, variant: 1 }); d.put('chain_pillar', k * 6.4, -8.4, 0, { ...TALL, scale: 1.2 }); d.put('chain_pillar', -k * 7.4, -6.4, k * 0.4, { ...TALL, scale: 1.1 }); extra(d); },
});
const tower: Drawn = {
  look: { land: SOLID.wall, half: 3.2, way: G.stone, trail: G.ash, scape(c, p) { hang(c, p, SOLID.wall); }, wayside(s, _l, i, side, half) { if (side > 0 ? i % 3 === 0 : i % 3 === 1) s.put(side > 0 ? 'torch' : 'mooring', side * (half - 0.5), 0); } },
  rooms: {
    S: deck('Fuß des Nordturms', { form: box(9, 7.6, 0, 0, 0, 2), ground: G.stone, floor(d) { d.on(G.tile, disc(4)); d.gap(box(1.9, 1.8, 5.8, 1.6)); }, dress(d) { d.put('tower_ruin', -3.4, -5.8, 0.2, { ...TALL, scale: 0.8 }); d.put('statue', 1.8, -5.8, -0.1, { ...TALL, scale: 1.3 }); d.set(-6.6, 1, 1.4, ...stores); d.put('torch', 4.4, -6); } }),
    A: deck('Seilkammer', { form: box(11.6, 7.8), ground: G.wood, floor(d) { d.on(G.stone, box(11, 1.6, 0, 0.6)); d.gap(box(1.4, 2.2, 0.4, -4.8)); }, dress(d) { d.put('net_rack', -7.6, -6, 0.1, TALL); d.put('mooring', -4, -5.8, 0, { scale: 1.3 }); d.put('chain_link', 0.4, -4.8, 0.2, { ...OVER, scale: 1.4 }); d.put('mooring', 4.4, -5.8, 0, { scale: 1.3 }); d.put('net_rack', 8, -5.6, -0.3, TALL); d.put('blocks', 8.8, 1.4, 0.5); d.set(-6.4, 5.4, 3, ...stores); } }),
    B: winch('Die untere Winde', 1, box(13, 10.4, 0, 0, 0, 2), (d) => { d.put('bunk', -10.6, -2, 1.4, { scale: 0.9 }); d.put('pipes', -10, -8, 0.3); d.set(9.6, 4, -2, ...stores); d.put('urn', -9.6, 2); }, (d) => d.on(G.wood, box(11, 2, 0, 4))),
    C: deck('Wendelstiege', { form: ngon(8, 9.6, 0.39), ground: G.stone, floor(d) { d.on(G.tile, minus(disc(5), disc(4.2))); d.gap(box(1.9, 1.8, 0, 5.4)); }, dress(d) { d.put('stairs', 0, -6.4, 0, { ...TALL, scale: 1.4, collide: 1.5 }); d.put('statue', 6.6, -0.6, -1.2, { ...TALL, scale: 1.2 }); d.put('lantern', -6.8, 0.6); d.put('banner', -3.4, -7.2); } }),
    D: winch('Die mittlere Winde', -1, join(box(12.6, 9.6, 0, -0.6), disc(8, 2, 3)), (d) => { d.put('drop_hammer', 10, -4.6, -0.7, { ...TALL }); d.put('weapon_rack', 10.8, -0.4, -1.4); d.put('bones', -5.6, 3.6); d.put('bunk', -10.6, 2, 1.5, { scale: 0.9 }); }, (d) => d.on(G.ash, pill(10, 1.4, 0, 0, 3), 0.8)),
    F: winch('Die obere Winde', 1, ngon(8, 13.6, 0.39), (d) => { d.put('bell_frame', -9.4, -3, 0.7, { ...TALL, scale: 0.9 }); d.put('blocks', -8.4, 4.4, 1); d.put('banner_torn', -1.2, -10.4); d.put('crate', 9.6, 3, 0.4); }, (d) => { d.on(G.wood, box(6.6, 6.6, 0, 1), 0.2); d.gap(box(1.9, 1.8, 0, 8.4)); }),
    G: deck('Kettenfenster', { form: box(12, 7.6), ground: G.stone, floor(d) { for (const x of [-7.6, 0, 7.6]) d.gap(box(1.9, 1.8, x, -4.6)); d.on(G.tile, box(11, 0.7, 0, -2.6)); }, dress(d) { for (const x of [-7.6, 0, 7.6]) d.put('chain_link', x, -4.6, 0.1, { ...OVER, scale: 1.3 }); for (const x of [-3.8, 3.8]) d.put('chain_pillar', x, -5.6, 0, { ...TALL, scale: 1.1 }); d.put('banner', -10.4, -6); d.put('banner', 10.4, -6); d.set(1, 5.6, 3.1, ['table', 0, 0], ['candles', 1.5, 0.2]); } }),
    // Der Schacht: Hier hängt die große Kette durch den ganzen Turm
    E: deck('Der Kettenschacht', { form: ngon(8, 14.6, 0.39), ground: G.stone, core: 3, floor(d) { d.on(G.tile, minus(disc(7), disc(5.8))); d.gap(disc(2.5), SOLID.void, 0.1); d.gap(box(1.9, 1.8, -9.4, 3)); d.gap(box(1.9, 1.8, 9.4, 3)); d.light(0, 0, '#ffd58a', 22, 13, 0.6); }, dress(d) { d.put('chain_link', 0, 0.2, 0.3, { ...OVER, scale: 1.8, variant: 1 }); for (const k of [-1, 1]) { d.put('gearwork', k * 5.6, -9, -k * 0.2, { ...TALL, scale: 1.4, variant: k > 0 ? 1 : 0 }); d.put('statue', k * 9.6, -5.6, -k * 0.7, { ...TALL, scale: 1.3 }); } d.put('chain_pillar', 0, -10, 0, { ...TALL, scale: 1.4 }); d.put('brazier', -11, -0.6); d.put('blocks', 9, 7, 0.4); } }),
  },
};

// ------------------------------------------------------------ Die Anker der Kette: rostige Schollen, die nur noch an Ketten hängen
/** Ein Bolzen: Ankerring hinten, davor die Rinne, in der die Kette läuft */
const bolt = (d: Deck, k: number) => { d.put('anchor', k * 5.4, -7.8, -k * 0.3, { ...TALL, scale: 1.9 }); d.put('mooring', k * 2.4, -7, 0, { scale: 1.3 }); d.put('chain_link', -k * 5.4, -5.2, k * 0.5, { ...OVER, scale: 1.6, variant: 1 }); };
const anchors: Drawn = {
  look: {
    land: SOLID.void, half: 3.6, way: G.wood, trail: G.stone, rail: 0.4, hem: G.ash,
    scape(c) { mass(c, box(3.2, 26, 0, 0, 0.5), { x: 26, z: 60 }, 32, SOLID.cliff, 1.4); mass(c, oval(11, 8), { x: 112, z: 58 }, 14, SOLID.cliff, 1.4); mass(c, oval(6, 6), { x: 128, z: 140 }, 9, SOLID.cliff, 1); },
    props(c) { plant(c, 'anchor', 112, 58, 0.5, { scale: 4.2 }); plant(c, 'chain_link', 27, 62, 0.5, { scale: 3, variant: 1 }); plant(c, 'chain_link', 22, 50, 0.5, { scale: 3, variant: 1 }); plant(c, 'chain_link', 32, 74, 0.5, { scale: 3, variant: 1 }); plant(c, 'anchor', 128, 140, 2, { scale: 2.6, variant: 1 }); c.light(112, 60, '#ffd58a', 24, 20, 3); },
    wayside(s, _l, i, side, half) { if (i % 3 === 1) s.put('mooring', side * (half - 0.4), 0); },
  },
  rooms: {
    S: deck('Oberer Ring', { form: oval(10.4, 9), ground: G.stone, floor(d) { d.on(G.wood, minus(disc(6.4), disc(4.4))); d.gap(disc(1.9, 4.2, -1.4)); }, dress(d) { d.put('chain_link', 0, -6.2, 0, { ...TALL, scale: 1.8, variant: 1 }); d.put('statue', -5, -5.4, 0.4, { ...TALL, scale: 1.2 }); d.put('lantern', 5.4, -4.6); d.put('mooring', 7.6, 0, -1, { scale: 1.2 }); } }),
    A: deck('Der erste Bolzen', { form: box(13, 10, 0, 0, 0, 3), ground: G.stone, rough: 0.5, mark: [0, -3.8], floor(d) { d.on(G.wood, box(6, 5, 0, 1)); d.gap(box(3, 1.3, -6, -5.2), SOLID.void, 0.3); d.gap(disc(2, 7.4, 5), SOLID.void, 0.4); }, dress(d) { bolt(d, 1); d.put('drop_hammer', 9.8, -4, -0.7, { ...TALL }); d.set(-10, 0.4, 1.4, ...stores); d.put('rubble', 10.4, 1.6); } }),
    // Der Schaft ist der Länge nach geschlitzt
    B: deck('Mitte des Schafts', { form: pill(12.4, 8, -0.75), ground: G.stone, rough: 0.4, floor(d) { d.on(G.wood, pill(9, 2, -0.75)); d.gap(pill(2.6, 1, -0.75, 4.4, -3.4)); d.gap(pill(2.6, 1, -0.75, -4.4, 3.4)); }, dress(d) { d.put('net_rack', 0, -7, 0.1, TALL); d.put('blocks', 7.4, 0.6, 0.8); d.put('banner_torn', -7.4, -1.4, 0.8); d.put('crate', -4, -5.4, 0.3); d.put('mooring', 3, -7.4, 0, { scale: 1.2 }); } }),
    C: deck('Die Ankerkrone', { form: join(oval(16, 9.6), box(8, 11)), ground: G.stone, rough: 0.5, mark: [0, -4], floor(d) { d.on(G.wood, box(7, 5.6, 0, 0)); d.gap(box(2.8, 1.3, 6, -5.2), SOLID.void, 0.3); d.gap(disc(2, 0, 7.4), SOLID.void, 0.4); }, dress(d) { bolt(d, -1); d.put('gearwork', -1.6, -9.6, 0, { ...TALL, scale: 1.2 }); d.put('pillar_broken', 11.6, -3, 0.4); d.put('brazier', -11, -3); d.put('rubble', 11, 4); d.put('chain_pillar', 3.4, -8.6, 0, { ...TALL, scale: 1.2 }); } }),
    // Hier reißt sich der Anker los: Spalten laufen quer durch die Platte
    D: deck('Die lose Ankerplatte', { form: box(13.4, 10.4, 0, 0, 0, 4), ground: G.dirt, rough: 1.1, mark: [0, -3.6], floor(d) { d.on(G.stone, box(7, 2, 0, -5), 0.8); d.on(G.stone, disc(4), 1); d.gap(pill(3.6, 0.9, 0.3, -6.4, -5), SOLID.void, 0.7); d.gap(pill(3.8, 0.8, -0.4, 3.4, 6.2), SOLID.void, 0.7); }, dress(d) { bolt(d, 1); for (const [x, z, t] of [[-10.6, -3.4, 0.6], [10.4, -2.4, -0.8]] as const) d.put('chain_pillar', x, z, t, { ...TALL, scale: 1.3 }); d.put('rubble', -4.4, 4.4); d.put('obsidian', 9.4, 4); } }),
    E: deck('Spitze des Ankerarms', { form: join(at(ngon(3, 15), 0, 2, 0), disc(8)), ground: G.stone, rough: 0.5, floor(d) { d.on(G.wood, disc(4.4), 0.4); d.gap(disc(2, 3, 6.4), SOLID.void, 0.4); }, dress(d) { d.put('statue_broken', -5.4, -4.6, 0.6, { scale: 1.2 }); d.put('lantern', 1.6, -6.6); d.put('mooring', 5.4, -4.4, 0, { scale: 1.4 }); d.put('chain_link', -1.6, -7, 0, { ...TALL, scale: 1.3 }); d.put('rock', 7, 2); } }),
    L: deck('Gerissene Halterung', { form: oval(9.4, 8), ground: G.stone, rough: 0.7, floor(d) { d.gap(disc(2, -4, 3.4), SOLID.void, 0.5); }, dress(d) { d.put('anchor', -3.4, -5.4, 0.5, { ...TALL, scale: 1.5, variant: 1 }); d.put('chain_link', 2, -6.2, 0.4, { scale: 1.2 }); d.put('crate', 6.4, -1, 0.4); } }),
  },
};

// ------------------------------------------------------------ Der Weg zum Herzen
/** Zacke des zerbrochenen Sterns; die Risse laufen auf die Mitte zu */
const spike = (name: string, n: number, r: number, off: number, cracks: number[], dress: (d: Deck) => void, ground: number = G.stone) => deck(name, {
  form: join(star(n, r * 1.32, r * 0.74, off), disc(r * 0.82)), ground: G.dirt, rough: 0.6, floor(d) { d.on(ground, disc(r * 0.66), 0.6); d.on(G.tile, minus(disc(r * 0.54), disc(r * 0.46))); for (const a of cracks) d.gap(wedge(4, r * 0.78, a, 0.17), SOLID.void, 0.4); }, dress,
});
const heart: Drawn = {
  look: {
    land: SOLID.void, isles: true, half: 3, way: G.stone, trail: G.tile, rail: 0.5, hem: G.ash,
    // Links und rechts des Wegs stehen die vier Splitterlichter; sie weisen auf das Auge
    wayside(s, _l, i, side, half) { if (i % 2) s.put(side > 0 ? 'candles' : 'lantern', side * (half - 0.4), 0, 0, i % 4 === 1 ? {} : DARK); },
  },
  rooms: {
    S: spike('Rand des zerbrochenen Sterns', 5, 10, 0.4, [-1, 2.4], (d) => { d.put('monolith', -4.4, -6, 0.4, { ...TALL, scale: 1.1 }); d.put('eclipse_shard', 0, -7, 0, { ...TALL, scale: 1.3, light: '#ffd58a' }); d.put('monolith', 7, -2, -0.8, TALL); d.put('rubble', -7, 0.6); }),
    // Versteinert, während sie warteten: einer hat sich umgedreht, einer ist zerbrochen
    A: spike('Hof der Wartenden', 6, 12, 0.2, [2.6, -0.7], (d) => { for (const [x, z, t, v] of [[-7.4, -5, 0.6, 0], [-4, -7.6, 0.2, 1], [0, -8.2, 3, 2]] as const) d.put('statue', x, z, t, { ...TALL, scale: 1.25, variant: v }); d.put('statue_broken', 8, -4.4, -0.7, { scale: 1.2 }); d.put('candles', -5.6, -4.6); d.put('candles', -1.6, -6.4, 0, DARK); d.put('gravestone', 8.6, 3.4, -1); d.put('garden_bench', -8.8, 1.4, 1.4); }),
    B: spike('Feld der letzten Schlacht', 7, 12, 0, [2.6, -0.6], (d) => { d.put('giant_ribs', -4, -7, 0.2, { ...TALL, scale: 1.1 }); d.put('banner_torn', 0.6, -8); d.put('banner_torn', -8.6, -3, 0.6); d.put('weapon_rack', 7.6, -4.4, -0.7); d.put('skull_pile', 8.6, 1.8); d.put('skull_pile', -8, 2.6); d.put('bones', 2, 5.4); }, G.ash),
    C: spike('Letzte Rast vor dem Herzen', 5, 10, 0, [1.6], (d) => { d.put('tent', -5, -5, 0.5, { ...TALL, scale: 1 }); d.put('banner', -1.4, -7.2); d.put('weapon_rack', 6.6, -3.6, -0.7); d.set(-6.4, 2.4, 1.4, ...stores); }, G.moss),
    D: spike('Haus der beiden Sonnenhüter', 4, 13, 0.785, [1.57, -1.57], (d) => { d.put('statue_giant', -5, -8, 0.2, { ...TALL, scale: 0.95 }); d.put('statue_giant', 5, -8, -0.2, { ...TALL, scale: 0.95, variant: 1 }); d.put('altar', 0, -8.4, 0, { ...TALL, scale: 1.1 }); for (const k of [-1, 1]) { d.put('candles', k * 1.8, -7.4, 0, k > 0 ? DARK : {}); d.put('brazier', k * 7.4, -4.4); } d.put('chain_link', 7, 4.4, 0.8); d.put('rubble', -7, 4.6); }),
  },
};
export const STORY: Record<string, Drawn> = { q_cit_gate: gate, q_cit_diary: diary, q_cit_master: master, q_cit_tower: tower, q_cit_anchors: anchors, q_cit_heart: heart };
