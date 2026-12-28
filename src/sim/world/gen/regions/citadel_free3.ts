/**
 * Räume der freien Aufträge, dritter Teil: Schlafsäle, Schlossküche, Schatzkammer, Irrgarten. Nur Böden des Grundspiels (GROUND vor `snow`): Die späteren gibt es erst mit den Etappen.
 * Zeichnen in Bildachsen (rechts, unten): heights_kit.
 */
import { exact } from '../../../../core/exact';
import { mass, oval, plant, type Drawn } from './citadel_halls';
import { G, SOLID, box, deck, disc, hang, join, minus, ngon, pill, wedge, type Bit, type Deck, type DeckSpec } from './heights_kit';

const DARK = { light: false } as const, FLAT = { collide: 0 } as const, TALL = { tall: true } as const, OVER = { inSolid: true, onLane: true, tall: true, collide: 0 } as const;
const stores: Bit[] = [['crate', 0, 0], ['barrel', 1.4, 0.2], ['crate', -1.3, 0.3, 0.4, 0.8]];

// ------------------------------------------------------------ Decken für alle
/** Schlafsaal: Betten Kopf an Wand, je mit einem Läufer davor */
const dorm = (name: string, beds: [number, number, number][], dress: (d: Deck) => void, o: Partial<DeckSpec> = {}) => deck(name, {
  form: box(13, 9.6), ground: G.wood, ...o, floor(d) { d.on(G.moss, box(12, 1.4, 0, -1.4)); for (const [x, z] of beds) d.on(G.dirt, box(0.9, 1.5, x, z + 1.4)); o.floor?.(d); },
  dress(d) { for (const [x, z, t] of beds) d.put('bunk', x, z, t, { ...TALL, scale: 0.95 }); dress(d); },
});
const blankets: Drawn = {
  look: { land: SOLID.wall, half: 3.2, way: G.stone, trail: G.wood, scape(c, p) { hang(c, p, SOLID.wall); }, wayside(s, _l, i, side, half) { if (i % 2 === 0) s.put(side > 0 ? 'torch' : 'weapon_rack', side * (half - 0.5), 0, side > 0 ? 0 : Math.PI / 2, i % 4 ? DARK : {}); } },
  rooms: {
    S: deck('Wachtor der Kaserne', { form: box(9.4, 7.6, 0, 0, 0, 2), ground: G.stone, floor(d) { d.on(G.dirt, pill(9, 1.8, -0.75), 0.4); d.gap(box(1.9, 1.8, 5.4, 2.6)); }, dress(d) { d.put('banner', -5.4, -6); d.put('weapon_rack', -2.8, -5.8, 0.1); d.put('table', 3.4, -5, -0.2); d.put('candles', 4.8, -5.4); d.put('banner', 5.8, -5.4); d.put('barrel', -7.2, -2.4); } }),
    A: dorm('Schlafsaal der Frühschicht', [[-9.6, -5.8, 0], [-5.8, -6, 0], [5.8, -6, 0], [9.6, -5.8, 0]], (d) => { d.put('hearth', 0, -7.6, 0, { ...TALL, scale: 0.9 }); d.put('lantern', -7.7, -6.6); d.put('crate', 7.7, -6.4, 0.3); d.put('bunk', -11, -1.6, 1.5, { scale: 0.95 }); d.set(10.4, 0.6, -1.4, ...stores); d.put('cloth_line', -7, 6.6, 0.1, { scale: 0.9 }); }, { mark: [1, -3.8], floor(d) { d.gap(box(1.9, 1.8, 6.4, 6.4), SOLID.void, 0.3); } }),
    // Mitten im Saal bleibt alles frei: Hier wird gerannt. Zwei Betten sind umgefallen
    B: dorm('Schlafsaal der Spätschicht', [[-10, -5.6, 0.1], [-6.2, -5.8, 0], [-2, -6.2, 0], [6, -5.8, -0.2]], (d) => { d.put('crate', 2, -6.6, 0.3); d.put('candles', -4.1, -6.6); d.put('laundry', 10, -4.8, -0.5, TALL); d.put('sacks', -11, -1.6, 1); d.put('bunk', -9.6, 4.6, 0.7, { scale: 0.95 }); d.put('barrel', 11, 0.4); }, { mark: [2, -4], floor(d) { d.gap(box(2.2, 1.8, 6.8, 6.4), SOLID.void, 0.4); } }),
    C: deck('Die Wärmestube', { form: ngon(8, 13, 0.39), ground: G.stone, mark: [0, -3.8], floor(d) { d.on(G.wood, box(9, 2, 0, -7)); d.on(G.ash, disc(5), 1); d.on(G.stone, minus(disc(3.8), disc(3.2))); d.gap(disc(2, -6.4, 6), SOLID.void, 0.3); }, dress(d) { for (const x of [-4.6, 4.6]) d.put('hearth', x, -8.6, 0, { ...TALL, scale: 1.1 }); d.put('firewood', 0, -8.8, 0); d.put('garden_bench', -8.6, -4.4, 0.8); d.put('garden_bench', 8.6, -4.4, -0.8); d.put('cloth_line', -10.6, 0, 1.4, { ...TALL, scale: 0.9 }); d.put('sacks', 10.8, 0.6, -1.2); } }),
    // Wäsche weht über die Kante hinaus
    E: deck('Der Wäschehof', { form: join(box(12.6, 8.4, 0, 0, 0, 3), disc(8, 0, 2.4)), ground: G.stone, floor(d) { d.on(G.tile, minus(disc(6.4), disc(5))); d.on(G.shallow, disc(2.4, -7.6, -4), 0.6); d.gap(disc(2, 8.4, 4), SOLID.void, 0.4); }, dress(d) { d.put('laundry', -2.6, -7, 0, { ...TALL, scale: 1.1 }); d.put('laundry', 3.4, -7, 0, { ...TALL, scale: 1.1, variant: 1 }); d.put('bath_tub', -7.6, -5, 0.3); d.put('cloth_line', 9.4, -4.4, -0.6, TALL); d.put('well', -10, -0.4); d.put('sacks', 10.6, 0, 0.4); } }),
    L: deck('Die Stiefelkammer', { form: box(9, 7), ground: G.dirt, floor(d) { d.on(G.wood, box(8, 1.6, 0, -4.4)); d.on(G.wood, box(8, 0.7, 0, 0.8)); d.gap(box(1.9, 1.8, -5.6, 3.6)); }, dress(d) { d.file('pelt_rack', 3, -5.6, -5.4, 2.4, -5.4, 0, TALL); d.put('table', 6, -4.6, -0.4); d.put('candles', 7.4, -3.6); d.set(5.4, 4.8, 2.8, ...stores); } }),
    M: deck('Stube des Hauptmanns', { form: box(9, 7, 0, 0, 0, 1), ground: G.wood, floor(d) { d.on(G.moss, box(4.4, 3)); d.gap(box(1.9, 1.8, 5.4, 3.4)); }, dress(d) { d.put('child_bed', -5, -4.6, 0.1, { ...TALL, scale: 1.15 }); d.put('banner', -1.4, -6); d.put('drafting_table', 1.8, -4.8, 0); d.put('candles', 4, -5); d.put('weapon_rack', 6.8, -4, -0.5); d.put('book_pile', -7, 0.6); } }),
  },
};

// ------------------------------------------------------------ Brot für den Hof
/** Küchenboden: Schachbrett aus hellen und dunklen Platten */
const kitchen = (d: Deck, w: number, h: number, step = 3.2) => { for (let i = 0; i * step < w * 2; i++) for (let j = i % 2; j * step < h * 2; j += 2) d.on(G.tile, box(step / 2, step / 2, -w + (i + 0.5) * step, -h + (j + 0.5) * step)); };
const bread: Drawn = {
  look: { land: SOLID.ruin, half: 3.6, way: G.stone, trail: G.dirt, scape(c, p) { hang(c, p, SOLID.ruin); }, wayside(s, _l, i, side, half) { if (i % 2 === (side > 0 ? 1 : 0)) s.put(side > 0 ? 'barrel' : 'torch', side * (half - 0.5), 0, 0, i % 3 ? DARK : {}); } },
  rooms: {
    S: deck('Lieferhof der Küche', { form: box(9.4, 7.6, 0, 0, 0, 2), ground: G.dirt, rough: 0.4, floor(d) { d.on(G.stone, pill(9, 1.8, 0.75), 0.4); d.gap(disc(2, 5.4, 3), SOLID.void, 0.4); }, dress(d) { d.put('cart', -4.4, -4.8, 0.3, { ...TALL, scale: 1.1 }); d.put('sacks', -0.6, -5.8, 0.2); d.put('crate', 1.6, -5.6, 0.3); d.put('well', -6.6, 1.4); d.put('lantern', 4, -5); } }),
    A: deck('Die Mehlkammer', { form: box(13, 10, 0, 0, 0, 1), ground: G.stone, mark: [0, -4], floor(d) { d.on(G.ash, disc(6.4), 1.4); d.on(G.wood, box(12, 1.6, 0, -7.8)); d.gap(box(2, 1.8, 7.4, 6), SOLID.void, 0.4); }, dress(d) { d.put('millstone', -7, -6.6, 0.2, { ...TALL, scale: 1.2 }); d.put('gearwork', -3.4, -8.4, 0, { ...TALL, scale: 1.2 }); d.file('archive_shelf', 3, 1.6, -8, 8.4, -8, 0, TALL); d.file('sacks', 2, -10.8, -3, -10.8, -0.6, 1.3); d.set(10.4, -2, -1.3, ...stores); } }),
    F: deck('Die Anrichte', { form: box(10, 7.6), ground: G.dirt, floor(d) { kitchen(d, 9, 6.6); d.gap(box(1.9, 1.8, -5.8, 3.4)); }, dress(d) { d.put('long_table', -1.6, -4.4, 0, TALL); d.put('candles', -1.6, -6); d.put('archive_shelf', 3.6, -6, 0, TALL); d.put('hearth', 7, -5.6, -0.2, { ...TALL, scale: 0.85 }); d.put('barrel', -7.6, -3.6); d.put('urn', -8, 0.2); } }),
    B: deck('Der Vorratskeller', { form: box(12.4, 9.4), ground: G.dirt, mark: [0, -4], floor(d) { d.on(G.stone, box(12, 1.8, 0, -0.6), 0.3); d.gap(box(2, 1.8, -7, 5), SOLID.void, 0.4); }, dress(d) { d.put('fish_rack', -8.4, -7, 0.1, TALL); d.put('cask', -4.2, -7.4, 0, { ...TALL, scale: 0.85 }); d.put('net_rack', 0, -8, 0, TALL); d.put('cask', 4.2, -7.4, 0, { ...TALL, scale: 0.85 }); d.put('pelt_rack', 8.4, -7, -0.1, TALL); d.put('prop_beam', -10.8, -2.8, 0.7, TALL); d.set(10, 1, -1.5, ...stores); } }),
    // Der große Ofen steht frei vor den kleinen; davor ist Platz für den Kampf
    X: deck('Das große Backhaus', { form: box(15, 11.4, 0, 0, 0, 3), ground: G.dirt, mark: [0, -4.4], floor(d) { kitchen(d, 12.8, 8, 3.2); d.on(G.ash, disc(4.6, 0, -4.4), 0.6); d.on(G.ember, disc(2, 0, -4.4), 0.5); for (const k of [-1, 1]) d.gap(box(2, 1.8, k * 9, 6.6), SOLID.void, 0.3); d.light(0, -4, '#ff9a4a', 24, 15, 2); }, dress(d) { for (const k of [-1, 1]) { d.put('bath_stove', k * 5.4, -8, -k * 0.15, { ...TALL, scale: 1.35, variant: k > 0 ? 1 : 0 }); d.put('chimney', k * 8.8, -8.6, 0, { ...TALL, scale: 0.95 }); d.put('table', k * 11.4, -3.6, -k * 1.1); } d.put('firewood', -11, 0.4, 1.3); d.put('sacks', 11.6, 0, -1.2); d.put('long_table', 0, -9.4, 0, TALL); } }),
    L: deck('Die Spülküche', { form: box(9.4, 7.6), ground: G.tile, floor(d) { d.on(G.shallow, disc(3, -4, -2), 0.7); d.gap(box(1.9, 1.8, 5.6, 3.6), SOLID.water); }, dress(d) { d.put('bath_tub', -5.4, -5, 0.1); d.put('bath_tub', -2, -5.6, 0); d.put('pipes', 1.8, -5.8, 0, { ...TALL, scale: 1.1 }); d.put('laundry', 5.8, -4.6, -0.3, TALL); d.put('urn', -7.6, 0.4); } }),
    M: deck('Kräutergarten der Köche', { form: box(9, 7, 0, 0, 0, 2), ground: G.moss, floor(d) { for (const z of [-3, 0]) d.on(G.field, box(5.4, 0.9, 0, z), 0.2); d.gap(disc(2, 5, 4), SOLID.void, 0.4); }, dress(d) { for (const x of [-4.6, 0, 4.6]) d.put('flower_bed', x, -3, 0, FLAT); for (const x of [-3.4, 0, 3.4]) d.put('greenhouse_wall', x, -6, 0, TALL, true); d.put('beehive', -7, -2); d.put('garden_bench', 7.2, -1.8, -1.2); } }),
  },
};

// ------------------------------------------------------------ Zweihundert Eheringe: Goldhaufen, und zwischen den Platten rieselt es in die Tiefe
/** Haufen von Münzen am Boden: goldener Belag mit unruhigem Rand */
const gold = (d: Deck, ...l: [number, number, number][]) => { for (const [x, z, r] of l) d.on(G.path, disc(r, x, z), 1.3); };
const treasure: Drawn = {
  look: {
    land: SOLID.cliff, half: 3.2, way: G.tile, trail: G.path,
    // In der Mitte des Rings steht das große Gewölbe, in das niemand hineinkommt
    scape(c, p) { hang(c, p, SOLID.cliff); mass(c, minusRing(17, 12), { x: 61, z: 66 }, 20, SOLID.ruin, 0.4); mass(c, oval(11.6, 11.6), { x: 61, z: 66 }, 14, SOLID.void, 0.3); },
    props(c) { plant(c, 'statue_giant', 61, 66, 0, { scale: 1.1 }); c.light(61, 68, '#ffd58a', 26, 20, 3); },
    wayside(s, _l, i, side, half) { if (i % 2 === 0) s.put(side > 0 ? 'chain_pillar' : 'brazier', side * (half - 0.6), 0, side * -0.4, i % 4 ? DARK : {}); },
  },
  rooms: {
    S: deck('Die Eisenpforte', { form: ngon(8, 9.8, 0.39), ground: G.stone, floor(d) { d.on(G.tile, disc(4.4)); d.gap(box(1.9, 1.8, -5, 3.4)); }, dress(d) { d.put('statue', -4.4, -5.6, 0.2, { ...TALL, scale: 1.35 }); d.put('chain_link', 0, -7, 0, { ...TALL, scale: 1.3 }); d.put('statue', 4.4, -5.6, -0.2, { ...TALL, scale: 1.35, variant: 1 }); d.put('brazier', -7, -1.6); } }),
    // Riegel aus Kettengliedern laufen in Schächten zur Mitte
    A: deck('Das Riegelwerk', { form: ngon(8, 13.4, 0.39), ground: G.stone, mark: [0, -4.4], floor(d) { d.on(G.tile, minus(disc(8.4), disc(7.6))); d.on(G.ash, disc(4.4)); d.gap(box(2, 1.6, -7.4, -4.4), SOLID.void, 0.1); d.gap(box(2, 1.6, 7.4, -4.4), SOLID.void, 0.1); d.gap(disc(2, 0, 8.4), SOLID.void, 0.3); }, dress(d) { for (const k of [-1, 1]) { d.put('gearwork', k * 4.6, -9, -k * 0.1, { ...TALL, scale: 1.4, variant: k > 0 ? 1 : 0 }); d.put('chain_link', k * 7.4, -4.4, k * 0.4, { ...OVER, scale: 0.95, variant: 1 }); d.put('brazier', k * 10.8, -0.6, 0, k > 0 ? DARK : {}); } d.put('chain_pillar', 0, -10.4, 0, { ...TALL, scale: 1.3 }); } }),
    B: deck('Die Zählstube', { form: box(9.4, 7.6), ground: G.wood, floor(d) { d.on(G.moss, box(5, 3.4)); gold(d, [5.6, -3.4, 1.8]); d.gap(box(1.9, 1.8, -5.6, 3.4)); }, dress(d) { d.put('drafting_table', -5, -4.8, 0.2); d.file('archive_shelf', 2, -1.6, -6.2, 1.8, -6.2, 0, TALL); d.put('book_pile', -7, -1.6); d.put('candles', -3, -5.4); d.put('urn', 5.4, -4.6); d.put('table', 7.4, -1, -1.3); } }),
    C: deck('Kammer der Eheringe', { form: box(13, 10, 0, 0, 0, 3), ground: G.tile, mark: [0, -4], floor(d) { d.on(G.wood, box(8, 6)); gold(d, [-8.4, -5.6, 3], [8.4, -5.6, 2.6], [-9.6, 3.4, 1.8]); d.gap(box(2, 1.8, 6.4, 6.4), SOLID.void, 0.3); }, dress(d) { d.file('archive_shelf', 3, -3.6, -8.4, 3.6, -8.4, 0, TALL); d.put('urn', -8, -6.4, 0, { scale: 1.3 }); d.put('urn', 8.4, -6.4, 1, { scale: 1.3 }); d.put('statue', -11, -3, 0.9, { ...TALL, scale: 1.2 }); d.put('chain_pillar', 11, -3, -0.8, { ...TALL }); d.put('candles', -5.6, -7.6); d.set(11, 1.6, -1.4, ...stores); } }),
    // Freie Mitte und feste Pfeiler: Dort prallt der Kassenwart an
    D: deck('Die große Kasse', { form: box(14.4, 10.8, 0, 0, 0, 3), ground: G.tile, mark: [0, -5], floor(d) { d.on(G.stone, disc(6.4)); d.on(G.path, minus(disc(6.2), disc(4.7))); gold(d, [-9.6, -6.6, 3.2], [9.6, -6.6, 3.2], [-11.4, 3, 2]); d.gap(box(2, 1.8, -6, 7.4), SOLID.void, 0.3); d.light(0, -8, '#ffd58a', 20, 14, 3); }, dress(d) { for (const k of [-1, 1]) { d.put('pillar', k * 6, -6.4, 0, { ...TALL, scale: 1.4 }); d.put('pillar', k * 7.4, 3.4, 0, { ...TALL, scale: 1.2 }); d.put('urn', k * 9.4, -7.4, k, { scale: 1.4 }); d.put('brazier', k * 3, -8.8, 0, k > 0 ? DARK : {}); } d.put('statue_giant', 0, -9.4, 0, { ...TALL, scale: 0.9 }); d.put('chain_link', 12, -1, 1); } }),
    E: deck('Hintertreppe der Schatzkammer', { form: box(12, 8.4, 0, 0, 0, 2), ground: G.stone, floor(d) { d.on(G.tile, box(2, 8, 2)); gold(d, [-7.6, -3.6, 1.8]); d.gap(box(2, 1.8, -7, 4.4), SOLID.void, 0.3); }, dress(d) { d.put('stairs', 6, -6.4, 0, { ...TALL, scale: 1.35, collide: 1.5 }); d.put('lantern', 3, -6.6); d.put('cart', -7, -5, 0.2, TALL); d.put('weapon_rack', -3, -6.8); d.put('barrel', 9.8, -3); d.put('rubble', 9.4, 3); } }),
    R: deck('Die Waagenkammer', { form: disc(9), ground: G.tile, floor(d) { d.on(G.wood, disc(4.4)); gold(d, [3.6, -4.6, 1.6]); d.gap(disc(2, 4.6, 3.4), SOLID.void, 0.3); }, dress(d) { d.put('mast', -2.6, -6, 0, { ...TALL, scale: 0.75 }); d.put('table', 1.6, -6, 0); d.put('urn', 4.6, -5.2); d.put('candles', -5.4, -4); d.put('crate', -6.8, -0.6, 0.4); } }),
  },
};
function minusRing(r: number, inner: number) { return (x: number, z: number) => Math.abs(exact.hypot(x, z) - (r + inner) / 2) - (r - inner) / 2; }

// ------------------------------------------------------------ Hochzeit im Irrgarten: Die Hecke läuft als Muster im Boden weiter und bricht am Rand ins Leere
/** Heckenzimmer: verschachtelte Gänge am Boden, geschnittene Büsche in Reihen. `rows` = [von, bis, unten] */
const hedge = (name: string, w: number, h: number, rows: [number, number, number][], dress: (d: Deck) => void, o: Partial<DeckSpec> = {}) => deck(name, {
  form: box(w, h, 0, 0, 0, 1), ground: G.moss, rough: 0.3, ...o,
  floor(d) { d.on(G.path, (x, z) => { const k = Math.max(Math.abs(x) * (h / w), Math.abs(z)); return Math.abs(k - (Math.max(0, Math.round((k - 1.4) / 4)) * 4 + 1.4)) - 0.95; }); d.on(G.path, box(1, h)); o.floor?.(d); },
  dress(d) { dress(d); for (const [a, b, z] of rows) for (let x = a; x <= b + 0.01; x += 1.15) d.put('bush', x, z, x * 7, { ...FLAT, ...TALL, scale: 1.15, variant: Math.abs(Math.round(x)) % 3 }, true); },
});
const bride: Drawn = {
  look: { land: SOLID.forest, half: 2.8, way: G.path, trail: G.stone, scape(c, p) { hang(c, p, SOLID.forest); }, wayside(s, _l, i, side, half) { if (i % 3 === 1) s.put('lantern', side * (half - 0.4), 0, 0, side > 0 ? DARK : {}); else s.put('bush', side * (half + 0.2), 0, i, { ...FLAT, inSolid: true, scale: 1.1 }); } },
  rooms: {
    S: hedge('Gartentor des Irrgartens', 9.4, 7.4, [[-7.6, -3, -5.8], [3, 7.6, -5.8]], (d) => { d.put('arch', 0, -5.8, 0, { ...TALL, scale: 1, inSolid: true, onLane: true }); for (const k of [-1, 1]) d.put('statue', k * 4.4, -4, -k * 0.2, { ...TALL, scale: 1.2, variant: k > 0 ? 1 : 0 }); d.put('flower_bed', -5.4, 2, 0, FLAT); }, { floor(d) { d.gap(disc(2, 5.4, 2.6), SOLID.void, 0.5); } }),
    A: hedge('Platz der ersten Bank', 12.6, 9.6, [[-11, -5.4, -7.8], [5.4, 11, -7.8], [-11.4, -8.4, 0]], (d) => { d.put('sundial', -7, -4.6); d.put('garden_bench', 0, -7.6, 0, TALL); d.put('flower_bed', -3.4, -7.4, 0, FLAT); d.put('flower_bed', 3.4, -7.4, 0, FLAT); d.put('lantern', 7.4, -5.4); d.put('urn', 10.4, -2.6); }, { mark: [1, -4], floor(d) { d.gap(disc(2.1, -7, 5), SOLID.void, 0.6); } }),
    B: hedge('Die falsche Abzweigung', 9.4, 7.6, [[-7.6, 7.6, -6], [4.6, 7.8, -2.4]], (d) => { d.put('statue_broken', -4.4, -3.8, 0.3, { scale: 1.2 }); d.put('garden_bench', 0.4, -4.2, 0); d.put('bones', 3.6, -1); }, { floor(d) { d.gap(disc(2, -5.6, 2.8), SOLID.void, 0.6); } }),
    C: hedge('Die Dornenkammer', 12.6, 9.6, [[-11, -6, -8], [7, 11, -8]], (d) => { for (const [x, z, k] of [[-8.6, -5.4, 1.3], [-4, -7.4, 1.5], [4.4, -7.2, 1.4], [9, -4.6, 1.3], [-10.4, 1, 1.1]] as const) d.put('thorns', x, z, x, { ...TALL, scale: k }); d.put('statue', 0, -7.8, 0, { ...TALL, scale: 1.3, variant: 2 }); d.put('roots', 7, 3, 0.5, FLAT); }, { mark: [0, -4], floor(d) { d.on(G.corrupted, disc(4, 0, -4), 1.4); d.gap(disc(2.1, 0, 7), SOLID.void, 0.6); } }),
    M: hedge('Brunnen der Verirrten', 10.4, 8, [], (d) => { d.put('well', 0, -5.6, 0, { ...TALL, scale: 1.3 }); for (const k of [-1, 1]) d.put('garden_bench', k * 4.6, -5, -k * 0.5); d.put('lantern', -7.4, -3); d.put('flower_bed', 7.4, -2.6, -0.8, FLAT); d.arc('bush', 9, 8.8, 2, 4.28, { ...FLAT, ...TALL, scale: 1.15 }); }, { form: disc(10), floor(d) { d.on(G.shallow, disc(2.4, 0, -4.8), 0.4); d.gap(disc(2, -5.4, 3.6), SOLID.void, 0.6); } }),
    D: hedge('Die Rosenlaube', 12.6, 9.6, [[-11, -7, -7.8], [7, 11, -7.8], [8.6, 11.4, 0]], (d) => { for (const x of [-4.4, 0, 4.4]) d.put('arch', x, -7.4, 0, { ...TALL, scale: 0.95 }); for (const x of [-2.2, 2.2, -6.6, 6.6]) d.put('flower_bed', x, -6.4, 0, FLAT); d.put('statue', -10, -3.4, 0.9, { ...TALL, scale: 1.2, variant: 1 }); d.put('lantern', 9.4, -4.4); }, { mark: [0, -3.8], floor(d) { d.gap(disc(2.1, -7, 5.4), SOLID.void, 0.6); } }),
    // Alles steht noch bereit: Bogen, Girlanden, Bänke in zwei Reihen
    E: hedge('Der Hochzeitspavillon', 12, 10, [], (d) => { d.put('arch', 0, -9, 0, { ...TALL, scale: 1.3 }); d.put('altar', 0, -7, 0, { ...TALL, scale: 0.9 }); for (const k of [-1, 1]) { d.put('bunting', k * 4.6, -8, -k * 0.2, { ...FLAT, ...TALL }); d.put('flower_bed', k * 2.8, -7, 0, FLAT); d.put('pillar', k * 8, -6, 0, TALL); d.put('garden_bench', k * 5, -4.4, Math.PI); d.put('garden_bench', k * 8.8, -2, Math.PI); } d.arc('bush', 5, 11.4, 1.2, 1.9, { ...FLAT, ...TALL, scale: 1.2 }); }, { form: disc(12.4), floor(d) { d.on(G.stone, disc(5)); d.gap(disc(2, 5.4, 7.4), SOLID.void, 0.6); } }),
  },
};
export const FREE_3: Record<string, Drawn> = { q_cit_blankets: blankets, q_cit_bread: bread, q_cit_treasure: treasure, q_cit_bride: bride };
