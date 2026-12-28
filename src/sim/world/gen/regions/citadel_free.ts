/**
 * Räume der freien Aufträge, erster Teil: Gewächshäuser, gerissene Kette, Uhrwerkhalle, Kerkertreppe, Festsaal, Außenbastionen, Kreuzgang.
 * Zeichnen in Bildachsen (rechts, unten): heights_kit.
 */
import { exact } from '../../../../core/exact';
import type { PropKind } from '../../../../contracts/ids';
import { TAU } from '../../../../core/math';
import { mass, plant, roomOf, type Drawn } from './citadel_halls';
import { G, SOLID, at, box, deck, disc, hang, join, minus, ngon, oval, pill, wedge, type Bit, type Deck, type DeckSpec } from './heights_kit';

const DARK = { light: false } as const, FLAT = { collide: 0 } as const, TALL = { tall: true } as const, OVER = { inSolid: true, onLane: true, tall: true, collide: 0 } as const;
const stores: Bit[] = [['crate', 0, 0], ['barrel', 1.4, 0.2], ['crate', -1.3, 0.3, 0.4, 0.8]];
const guard: Bit[] = [['table', 0, 0, 0, 0.85], ['weapon_rack', -2.4, -0.6, 0.2], ['barrel', 2, -0.2], ['candles', 1, 0.8]];
const desk: Bit[] = [['table', 0, 0, 0, 0.9], ['candles', 1.5, -0.4], ['book_pile', -1.7, 0.2, 0.4]];

// ------------------------------------------------------------ Saatgut für morgen: Terrassen unter Glas, vorn ist die Scheibe samt Boden weg
/** Ein Beet mit seiner Pflanze: [rechts, unten, halbe Breite, halbe Tiefe, Art, Abstand] */
type Bed = [number, number, number, number, PropKind, number];
const glass = (name: string, w: number, d: number, beds: Bed[], dress: (d: Deck) => void, o: Partial<DeckSpec> & { soil?: number } = {}) => deck(name, {
  form: box(w, d, 0, 0, 0, 1), ground: G.stone, ...o,
  floor(k) { for (const [x, z, bw, bd] of beds) { k.on(G.wood, box(bw + 0.45, bd + 0.45, x, z)); k.on(o.soil ?? G.field, box(bw, bd, x, z)); } o.floor?.(k); },
  dress(k) { for (let x = -w + 2; x <= w - 1.6; x += 3.4) k.put('greenhouse_wall', x, -d + 0.9, 0, TALL, true); for (const [x, z, bw, bd, kind, step] of beds) for (let i = -bw + 0.7; i <= bw - 0.5; i += step) for (let j = -bd + 0.6; j <= bd - 0.4; j += 1.5) if (!k.x.c.interactables.some((t) => { const q = k.s.w(x + i, z + j); return exact.hypot(t.x - q.x, t.z - q.z) < t.radius + 1.4; }) /* an Brutstellen und Lasten ist das Beet zertrampelt */) k.put(kind, x + i, z + j, k.x.rng.range(-0.2, 0.2), kind === 'fence' ? {} : FLAT, true); dress(k); },
});
const seeds: Drawn = {
  look: { land: SOLID.forest, half: 2.6, way: G.dirt, trail: G.wood, scape(c, p) { hang(c, p, SOLID.forest); }, wayside(s, _l, i, side, half) { s.put(i % 2 ? 'fern' : 'fence', side * (half - 0.2), 0, Math.PI / 2, i % 2 ? {} : { scale: 0.8 }); } },
  rooms: {
    S: deck('Gartenpforte', { form: join(box(9, 6.6, 0, 0, 0, 2), disc(6, 0, 2)), ground: G.dirt, floor(d) { d.on(G.stone, pill(9, 1.8, 0.75), 0.5); d.on(G.moss, disc(3.4, -5, 2), 1.4); }, dress(d) { d.put('well', -4.6, -4.2); d.put('arch', 1.6, -5.4, 0, { ...TALL, scale: 0.9 }); d.put('fence', -1.4, -5.6); d.put('fence', -7.2, -3); d.put('flower_bed', -5.4, 2.4, 0.2, FLAT); d.put('barrel', 7.2, 1.2); d.put('sacks', 5.8, 4, 0.4); } }),
    A: glass('Das Weizenhaus', 13, 10, [[-7, -4, 3.6, 2.2, 'wheat', 1.6], [7, -4, 3.6, 2.2, 'wheat', 1.6], [-8.4, 3.4, 2.4, 1.4, 'wheat', 1.6]], (d) => { d.put('haystack', 0.2, -8, 0.2, { ...TALL, scale: 0.85 }); d.put('sacks', 3, -7.6, 0.3); d.put('lantern', -2.6, -7.4); d.put('cart', 10.4, 0.6, 0.6); }, { mark: [0, -4], floor(d) { d.gap(box(2, 1.4, 0, 7), SOLID.void, 0.5); } }),
    // Bohnen ranken an Zäunen, am Rand hat die Verderbnis das Beet geholt
    B: glass('Das Bohnenhaus', 13, 10, [[-7.6, -5, 3, 0.7, 'fence', 2], [-7.6, -1.6, 3, 0.7, 'fence', 2], [7.6, -5, 3, 0.7, 'fence', 2], [7.6, -1.6, 3, 0.7, 'fence', 2]], (d) => { for (const [x, z] of [[-9, -5], [-6.4, -5], [6.4, -5], [9, -5], [-8, -1.6], [8, -1.6]] as const) d.put('vines', x, z, 0, FLAT); d.put('mushroom_glow', 0.4, -7.8, 0, { scale: 1.4 }); d.put('mushroom_glow', 9.6, 3.4, 0, { scale: 1.1 }); d.put('table', -3, -8, 0.1); d.put('sacks', 3.4, -7.8, 0.4); }, { mark: [0, -4.2], soil: G.corrupted, floor(d) { d.on(G.corrupted, disc(3, 9, 4), 1.2); d.gap(disc(2, 8.8, 5.4), SOLID.void, 0.6); } }),
    C: deck('Komposthof', { form: join(box(11, 7.4, 0, 0, 0, 2), disc(7, 0, 1)), ground: G.dirt, rough: 0.6, floor(d) { d.on(G.field, disc(3.4, -5.4, -3), 0.8); d.on(G.moss, disc(3.4, 5, 3), 1.2); d.gap(disc(2, -8, 2), SOLID.void, 0.5); }, dress(d) { d.put('haystack', -6, -4.8, 0.5, TALL); d.put('haystack', -2.4, -5.8, 1, { variant: 1, scale: 0.8 }); d.put('beehive', 0.8, -6); d.put('beehive', 2.4, -5.6); d.put('cart', 9, -1, 0.4); d.put('roots', 6, 4.4, 0, FLAT); d.put('mushroom_glow', 8.6, 3, 0, { scale: 1.2 }); } }),
    D: glass('Das Tomatenhaus', 13, 10, [[-8, -4.6, 2.6, 1.1, 'flower_bed', 3], [-8, -0.6, 2.6, 1.1, 'flower_bed', 3], [8, -4.6, 2.6, 1.1, 'flower_bed', 3], [8, -0.6, 2.6, 1.1, 'flower_bed', 3]], (d) => { d.put('bath_tub', -3.6, -8, 0.1); d.put('garden_bench', 3.6, -7.8, 0); d.put('urn', 0.2, -8.2); d.put('lantern', -5, -7.8); d.put('brass_lamp', 11, 3); }, { mark: [0, -4], floor(d) { d.on(G.wood, box(3.6, 6, 0, 0.4)); d.gap(box(1.9, 1.8, -8.4, 5), SOLID.void, 0.5); } }),
    // Der einzige Baum, der noch steht, wurzelt über dem Bruch
    E: deck('Der alte Obstgarten', { form: ngon(8, 13, 0.39), ground: G.moss, rough: 0.5, floor(d) { d.on(G.stone, minus(disc(6), disc(4.6))); d.on(G.stone, disc(2)); d.gap(disc(2, 7.4, 4.4), SOLID.void, 0.6); }, dress(d) { for (const [x, z] of [[-9, -5], [-4.4, -8], [1.4, -9], [6.6, -7.4], [-10, 0.4]] as const) d.put('apple_tree', x, z, x, { ...TALL, variant: Math.abs(Math.round(x)) % 3 }); d.put('swing', -2, -5.6, 0.2, { scale: 0.9 }); d.put('garden_bench', 8.6, -3, -0.9); d.put('flower_bed', 2.4, 6.4, 0, FLAT); } }),
  },
};

// ------------------------------------------------------------ Eisen aus der Kette: über echte Glieder, durch deren Öse man in die Tiefe sieht
/** Kettenglied der Länge nach im Bild; `torn` = Winkel, an dem es aufgebogen ist */
const ring = (name: string, long: number, wide: number, dress: (d: Deck) => void, o: { mark?: [number, number]; torn?: number; glow?: boolean } = {}) => deck(name, {
  form: o.torn === undefined ? oval(wide, long) : minus(oval(wide, long), wedge(5, 30, o.torn, 0.16)), ground: G.ash, core: 3.4, ...(o.mark ? { mark: o.mark } : {}),
  floor(d) { d.on(G.stone, (x, z) => Math.abs(oval(wide, long)(x, z) + 2.4) - 0.7); if (o.glow) d.on(G.ember, wedge(5, 8, -1.57, 0.5), 0.5); d.gap(o.torn === undefined ? oval(2.9, 3.3) : oval(2.3, 2.6)); d.light(0, 0, o.glow ? '#ff9a4a' : '#ffd58a', 18, 11, 0.4); }, dress,
});
const iron: Drawn = {
  look: {
    land: SOLID.void, half: 2.4, way: G.ash, trail: G.stone, hem: G.stone,
    // Weiter draußen treiben abgerissene Glieder
    scape(c) { for (const [x, z, r] of [[112, 40, 7], [40, 112, 8], [134, 76, 5], [76, 134, 5]] as const) mass(c, minus(at(oval(r * 1.5, r), 0, 0, Math.PI / 4), at(oval(r * 0.8, r * 0.4), 0, 0, Math.PI / 4)), { x, z }, r * 2, SOLID.cliff, 0.5); },
    wayside(s, _l, i, side, half) { if (i % 2 === 0) s.put('chain_link', side * (half + 0.2), 0, Math.PI / 2, { inSolid: true, collide: 0, variant: 1, scale: 0.8 }); },
  },
  rooms: {
    S: deck('Gerissenes Ende', { form: join(oval(8.4, 9.6), box(3, 4, 0, 7)), ground: G.ash, floor(d) { d.on(G.stone, disc(4)); d.gap(box(1.9, 1.8, 5.6, 0.6), SOLID.void, 0.3); }, dress(d) { d.put('chain_link', -1.4, -6.8, 0.2, { ...TALL, scale: 1.9, variant: 1 }); d.put('brazier', 3.4, -5.4); d.put('rubble', -5.6, -2.4); d.put('obsidian', -5.8, 2.4); } }),
    A: ring('Das erste Glied', 13.6, 12.6, (d) => { d.put('drop_hammer', 7.6, -6.4, -0.6, { ...TALL, scale: 1.15 }); d.put('chain_pillar', -6.4, -8, 0.4, { ...TALL, scale: 1.1 }); d.put('chain_pillar', 10, -1, -1, { ...TALL }); d.put('obsidian', -9.6, 2.4); d.put('bones', 7, 6.6); d.put('blocks', -9.6, -2, 0.8, { scale: 0.8 }); }, { mark: [-6, -3.6] }),
    // Dieses Glied steht hochkant: Man läuft auf einer schmalen Schiene
    B: deck('Glied auf der Kante', { form: join(box(5.4, 14, 0, 0, 0, 2), box(11, 5.4, 0, -1, 0, 2)), ground: G.stone, floor(d) { d.on(G.ash, box(1.2, 13)); for (const k of [-1, 1]) d.gap(box(1.6, 2, k * 6.4, -0.4)); }, dress(d) { for (const k of [-1, 1]) d.put('chain_pillar', k * 8.4, -4.8, -k * 0.5, { ...TALL, scale: 1.2 }); d.put('chain_link', -6.4, -0.4, 0.5, { ...OVER, scale: 1.4 }); d.put('weapon_rack', -4, -5.2, 0.2); d.put('brazier', 4, -5); d.put('barrel', 9.4, 2.6); } }),
    C: ring('Das glühende Glied', 13.6, 12.6, (d) => { d.put('cold_forge', -7, -6.4, 0.6, { ...TALL }); d.put('bellows', -9.6, -3, 1.1); d.put('charcoal_kiln', 7, -7, -0.4, { ...TALL, scale: 0.85 }); d.put('lava_vent', -8.8, 3.4, 0, { scale: 0.9 }); d.put('lava_vent', 9, 2.4, 0, { scale: 0.7 }); d.put('chain_pillar', 10.2, -2.4, -1, { ...TALL }); }, { mark: [6, -3.4], glow: true }),
    E: ring('Das aufgebogene Glied', 14.6, 14, (d) => { d.put('chain_link', -6, -9, 0.3, { ...TALL, scale: 2.2, variant: 1 }); d.put('chain_link', 6.4, -9, -0.4, { ...TALL, scale: 1.5 }); d.put('statue_broken', -10.6, -2.6, 0.9, { scale: 1.2 }); d.put('brazier', -9, 3.4); d.put('brazier', 9.4, -5, 0, DARK); d.put('rubble', 10.4, 1); }, { mark: [-5.6, -3.4], torn: 0.3 }),
  },
};

// ------------------------------------------------------------ Zwölf nach fünf: Man läuft auf Zahnrädern über dem Laufwerk
const DIAL = { x: 74, z: 74 };
/** Zahnrad als Plattform: Zähne am Rand, Speichenlöcher bei den Winkeln `holes` */
const works = (name: string, r: number, holes: number[], dress: (d: Deck) => void, o: Partial<DeckSpec> = {}) => deck(name, {
  form: (x, z) => { const a = exact.atan2(x, z); return exact.hypot(x, z) - r - (exact.cos(a * 14) > 0 ? 0.7 : -0.5); }, ground: G.stone, ...o,
  floor(d) { d.on(G.tile, minus(disc(r * 0.84), disc(r * 0.76))); d.on(G.tile, minus(disc(2.6), disc(1.7))); for (const a of holes) d.gap(wedge(4.4, r * 0.68, a, 0.24), SOLID.void, 0.1); o.floor?.(d); }, dress,
});
const clocks: Drawn = {
  look: {
    land: SOLID.void, half: 2.8, way: G.tile, trail: G.stone, rail: 0.8, hem: G.stone,
    // Der Rest des Zifferblatts: zwölf Stundensteine rund um die Halle
    scape(c) { for (let i = 0; i < 12; i++) { const a = (i / 12) * TAU, q = { x: DIAL.x + exact.sin(a) * 66, z: DIAL.z - exact.cos(a) * 64 }; mass(c, box(2.6, i % 3 ? 3 : 5, 0, 0, -a), q, 7, SOLID.cliff, 0.3); } mass(c, minus(oval(27, 27), oval(24, 24)), DIAL, 30, SOLID.ruin, 0.6); },
    props(c) { for (let i = 0; i < 12; i++) { const a = (i / 12) * TAU; plant(c, i % 3 ? 'monolith' : 'obelisk', DIAL.x + exact.sin(a) * 65, DIAL.z - exact.cos(a) * 63, Math.PI / 4, { scale: i % 3 ? 1.1 : 1.6 }); } },
  },
  rooms: {
    S: works('Zwölf Uhr', 9.4, [-1, 2.4], (d) => { d.put('obelisk', -1.4, -6.8, 0, { ...TALL, scale: 1.15 }); d.put('sundial', -6, -2.4); d.put('lantern', 7, -0.6); }),
    // Links läuft die Uhr noch, rechts ist das Becken trocken
    A: works('Saal der Wasseruhr', 13, [1.57], (d) => { for (const k of [-1, 1]) d.put('pipes', k * 6.6, -8.6, -k * 0.3, { ...TALL, scale: 1.3 }); d.put('bath_tub', -3, -9.6, 0.1); d.put('gearwork', 1.6, -10.4, 0, { ...TALL, scale: 1.2 }); d.put('urn', 9.8, -4.4); d.put('candles', -9.8, -4.6); d.put('urn', -9.8, 1.6); }, { mark: [0, -4.8], floor(d) { d.on(G.tile, disc(3.2, -6, 2.4)); d.gap(disc(2.2, -6, 2.4), SOLID.water, 0.1); } }),
    B: works('Uhrmacherstube', 9.6, [1.4], (d) => { d.set(-2.6, -6, 0.2, ...desk); d.put('drafting_table', 2.4, -7, -0.1); d.put('gearwork', -7, -2, 1, { ...TALL, scale: 0.9 }); d.put('crate', 5.8, -4.6, 0.4); d.put('gearwork', 6, 4, -2, { scale: 0.6 }); }, { floor(d) { d.on(G.wood, box(4.6, 2.6, -1, -4.6)); } }),
    // Unter jedem Pendel ein Schlitz im Boden
    C: works('Saal der Pendel', 13, [], (d) => { for (const [x, v] of [[-6.4, 0], [0, 1], [6.4, 2]] as const) d.put('drop_hammer', x, -8.2 - (x ? 0 : 1), -x * 0.03, { ...TALL, scale: 1.25, variant: v }); d.put('chain_link', 10, -3, -0.7); d.put('gearwork', -10.4, -2.4, 1.1, { ...TALL, scale: 1.2, variant: 1 }); d.put('brazier', 9.8, 1.4); d.put('rubble', 2, 8.6); }, { mark: [3, -4], floor(d) { for (const x of [-6.4, 0]) d.gap(box(0.75, 2.2, x, -5.2)); d.gap(box(0.75, 2.4, -6.4, 5.4)); d.gap(box(0.75, 2.4, 6.4, 5.4)); } }),
    D: works('Räderwerk', 12.4, [0, -1.57], (d) => { d.put('gearwork', -5, -8.4, 0.3, { ...TALL, scale: 1.6 }); d.put('gearwork', 0.4, -9.4, 0, { ...TALL, scale: 1.3, variant: 1 }); d.put('gearwork', -9, -3.8, 0.9, { ...TALL, scale: 1.2 }); d.put('millstone', 8.6, -3.6); d.put('chain_link', 5, 7, 0.4); }),
    // Das Zifferblatt; ein Zeiger ist durch den Boden gebrochen
    X: works('Das große Zifferblatt', 14, [], (d) => { d.put('bell_frame', 0, -11.4, 0, { ...TALL, scale: 1.25 }); d.arc(['pillar', 'pillar_broken'], 6, 12, 2.1, 4.18, { ...TALL }); for (const k of [-1, 1]) d.put('brazier', k * 4, -10.4, 0, k > 0 ? DARK : {}); d.put('chain_link', 11.4, 2.4, 1.2); }, { mark: [0, -5], floor(d) { d.on(G.corrupted, disc(9)); d.on(G.tile, disc(1.4)); for (let i = 0; i < 12; i++) d.on(G.tile, wedge(i % 3 ? 7.4 : 6, 8.6, (i / 12) * TAU, i % 3 ? 0.05 : 0.09)); d.on(G.tile, pill(3.4, 0.6, 0.9, -2.2, -2.8)); d.gap(pill(2.8, 0.75, -0.28, 6, 2), SOLID.void, 0.2); } }),
  },
};

// ------------------------------------------------------------ Schon wieder die Boten: Absatz um Absatz am Kerkerschacht hinunter
/** Kerkerabsatz: Zellen in der Rückwand, vorn die Kante mit Rosten */
const cells = (name: string, w: number, h: number, grates: [number, number, number, number][], dress: (d: Deck) => void, o: Partial<DeckSpec> = {}) => deck(name, { form: box(w, h, 0, 0, 0, 1.4), ground: G.stone, ...o, floor(d) { d.on(G.dirt, box(w, 1.8, 0, -h + 1.8), 0.3); d.on(G.ash, box(w, 1.2, 0, h - 1.2), 0.4); for (const [x, z, a, b] of grates) d.gap(box(a, b, x, z)); o.floor?.(d); }, dress });
const heralds: Drawn = {
  look: {
    land: SOLID.cliff, half: 3.4, way: G.stone, trail: G.ash, scape(c, p) { hang(c, p, SOLID.cliff); },
    wayside(s, l, i, side, half) { if (i === 1 && side > 0) s.put('stairs', 0, 0, Math.PI, { collide: 0, onLane: true, scale: 1.4 }); else if (i % 2 === 0) s.put('torch', side * (half - 0.4), 0, 0, l.b.id % 2 ? DARK : {}); },
  },
  rooms: {
    S: cells('Wachstube', 9.4, 7.6, [[5.4, 2.4, 1.5, 1.4]], (d) => { d.set(-1, -5.6, 0, ...guard); d.put('bunk', 4, -5.4, 0, { scale: 0.95 }); d.put('banner', 1.8, -6.8); d.put('barrel', -7.6, 1.4); }),
    A: cells('Die oberen Zellen', 13.4, 9.6, [[-7.6, 2.4, 1.8, 1.4], [7.4, -1.4, 1.6, 1.4]], (d) => { d.file(['cage', 'chain_pillar', 'cage'], 7, -8, -7.8, 8, -7.8, 0, { ...TALL, scale: 1.1 }); d.put('skull_pile', -10.8, -2.6); d.put('bones', 3, 6); d.put('straw_mat', 10.8, -4, 0.3, FLAT); d.put('torch', 11.4, -1.6, 0); }, { mark: [0, -4] }),
    B: cells('Verhörraum', 11.6, 8, [[0, 5.2, 2, 1.1]], (d) => { d.put('hearth', 0, -6.8, 0, { ...TALL, scale: 0.95 }); d.put('table', 4.4, -5, -0.2); d.put('candles', 6, -5.4); d.put('chain_pillar', -4.4, -6, 0.2, { ...TALL }); d.put('cage', -8.4, -4.8, 0.5, TALL); d.put('weapon_rack', 8.8, -3.4, -0.8); d.put('barrel', -9.8, 0); }),
    // Der Aufzug: Räder hinten, davor der Schacht, in dem der Käfig hängt
    C: cells('Der Käfigaufzug', 13.4, 10.4, [[-5, -4, 2.6, 2.4], [6.8, 6, 1.6, 1.3]], (d) => { d.put('gearwork', -7, -8.8, 0, { ...TALL, scale: 1.45 }); d.put('gearwork', -2.4, -9, 0, { ...TALL, scale: 1.15, variant: 1 }); d.put('cage', -5, -4, 0.1, { ...OVER, scale: 1.4 }); d.put('mooring', -1.4, -5.6, 0, { scale: 1.3 }); d.put('chain_pillar', 5, -8.6, 0, { ...TALL, scale: 1.1 }); d.put('blocks', 10.8, -3, 0.5); d.put('chain_link', -10, 1.4, 1); }, { mark: [3.4, -4], ground: G.wood }),
    D: cells('Die tiefste Zelle', 13, 10, [[-7.4, 3.6, 1.7, 1.5], [7.4, 3.6, 1.7, 1.5]], (d) => { d.put('statue_giant', 0, -8.8, 0, { ...TALL, scale: 0.95 }); for (const k of [-1, 1]) { d.put('cage', k * 5.6, -7.6, -k * 0.2, { ...TALL, scale: 1.15 }); d.put('chain_pillar', k * 3, -7.6, 0, { ...TALL }); } d.put('coffin', -10, -2, 1.2); d.put('skull_pile', 10.4, -1.4); d.put('candles', 1.8, -6.6); }, { mark: [0, -4.4], ground: G.corrupted }),
    E: cells('Ausfallpforte', 11.6, 8.4, [[-6.4, 4, 1.7, 1.3]], (d) => { d.put('gatehouse', -2, -7.4, 0, { ...TALL, scale: 0.8, inSolid: true }); d.put('brazier', 2.6, -5.6); d.set(7, -5, -0.4, ...stores); d.put('banner_torn', -8.6, -5.6, 0.3); d.put('barrel', 9.8, 1); }),
  },
};

// ------------------------------------------------------------ Die Musik ist weg
const band: Drawn = {
  look: { land: SOLID.wall, half: 3.2, way: G.wood, trail: G.moss, scape(c, p) { hang(c, p, SOLID.wall); }, wayside(s, _l, i, side, half) { if (i % 2 === 0) s.put(side > 0 ? 'candles' : 'banner', side * (half - 0.4), 0, side * -Math.PI / 2, i % 4 ? DARK : {}); } },
  rooms: {
    S: deck('Kutscheneinfahrt', { form: box(9.4, 7.6, 0, 0, 0, 2), ground: G.stone, floor(d) { d.on(G.moss, pill(9, 1.6, 0.75)); d.gap(box(1.9, 1.8, 5.4, 3), SOLID.void, 0.3); }, dress(d) { d.put('cart', -4.6, -4.6, 0.4, { ...TALL, scale: 1.1 }); d.put('sacks', -0.8, -5.8, 0.2); d.put('lantern', 2.4, -5.6); d.set(6, -4, -0.4, ...stores); } }),
    A: deck('Die Garderobe', { form: box(12.4, 9.4), ground: G.wood, mark: [-1, -4], floor(d) { d.on(G.moss, box(7, 4, 0, 1)); d.gap(box(1.9, 1.8, -8.6, 4), SOLID.void, 0.3); d.gap(box(1.9, 1.8, 8.6, 4), SOLID.void, 0.3); }, dress(d) { d.file('pelt_rack', 3, -10, -7.6, -3.4, -7.6, 0, TALL); d.put('blind_mirror', 0, -8, 0, { ...TALL, scale: 1.2 }); d.put('blind_mirror', 9.6, -4, -0.7, { ...TALL, scale: 1.2 }); d.put('cloth_line', -10.4, -2, 1.3, { ...TALL, scale: 0.9 }); d.put('candles', 2.2, -7.4); d.put('garden_bench', 10.4, 0.6, -1.4); } }),
    // Tanzboden vor der leeren Bühne; dazwischen klafft der Orchestergraben
    B: deck('Der große Festsaal', { form: box(17.4, 13, 0, 0, 0, 4), ground: G.wood, mark: [0, -3.6], floor(d) { d.on(G.tile, box(11, 7, 0, 2.6, 0, 3)); d.on(G.moss, disc(5.4, 0, 2)); d.on(G.stone, minus(disc(5.8, 0, 2), disc(5.2, 0, 2))); d.gap(box(3.6, 1.1, -5.4, -7)); d.gap(box(3.6, 1.1, 5.4, -7)); d.gap(box(2.2, 1.3, 0, 10.2), SOLID.void, 0.4); d.light(0, 0, '#ffd58a', 22, 16, 5); }, dress(d) { d.file('banner', 4, -7, -11.4, 7, -11.4, 0, { ...TALL, scale: 1.2 }); for (const [x, z, t] of [[-5.4, -9.4, 0.2], [0.2, -10, 0], [5.4, -9.4, -0.2]] as const) d.put('garden_bench', x, z, t); for (const k of [-1, 1]) { d.put('long_table', k * 12.4, -2.4, k * 0.8, { variant: k > 0 ? 1 : 0 }); d.put('pillar', k * 9.8, -7.6, 0, { ...TALL, scale: 1.3 }); d.put('candles', k * 8, -5, 0, k > 0 ? DARK : {}); d.put('brazier', k * 9.6, 7.4, 0, k > 0 ? DARK : {}); } } }),
    C: deck('Der Weinkeller', { form: box(12.4, 9.4), ground: G.stone, mark: [0, -4], floor(d) { d.on(G.dirt, box(12, 1.6, 0, -7.6), 0.3); d.on(G.wood, box(4, 4, 0, -2)); d.gap(box(1.9, 1.8, -6, 5.4), SOLID.void, 0.3); }, dress(d) { for (const [x, t] of [[-8, 0.2], [-3.6, 0], [2.4, 0]] as const) d.put('cask', x, -7.4, t, { ...TALL, scale: 0.95 }); d.file('barrel', 3, 8.4, -4, 10.8, -2, 0, { scale: 1.2 }); d.put('table', -9.6, -2.4, 1.3); d.put('candles', -9.4, -4.2); d.set(7.4, 5.6, 2.9, ...stores); } }),
    E: deck('Der Musikantenhof', { form: ngon(8, 12, 0.39), ground: G.stone, floor(d) { d.on(G.tile, minus(disc(6), disc(4.6))); d.gap(disc(2, 7, 3), SOLID.void, 0.3); }, dress(d) { d.put('well', -4, -7, 0, { scale: 1.1 }); d.put('lamp_line', 1.4, -8.4, 0, { ...FLAT, ...TALL }); d.put('garden_bench', 6.8, -5, -0.6); d.put('statue', -8.4, -3, 0.8, { ...TALL, scale: 1.25 }); d.put('cart', 2, 8, 2.8); } }),
  },
};

// ------------------------------------------------------------ Ein Zeichen für das Tal
/** Fünfeckige Bastion über dem Tal: Zinnen an der Rückseite, vorn ein Ausguck. `eye` = Lage des Durchbruchs */
const bastion = (name: string, r: number, tip: number, eye: [number, number], dress: (d: Deck) => void, o: Partial<DeckSpec> = {}) => deck(name, {
  form: join(ngon(5, r * 1.12, tip), disc(r * 0.8)), ground: G.stone, ...o, floor(d) { d.on(G.wood, ngon(5, r * 0.7, tip)); d.gap(box(1.9, 1.8, eye[0], eye[1])); o.floor?.(d); },
  dress(d) { for (const x of [-r * 0.34, r * 0.34]) d.put('wall_ruin', x, -r * 0.74, 0, { ...TALL, scale: 0.8, variant: 0 }); d.put('banner', 0, -r * 0.8, 0, TALL); dress(d); },
});
const beacon: Drawn = {
  look: {
    land: SOLID.void, half: 3.2, way: G.stone, trail: G.ash, rail: 1,
    scape(c, p) { for (const k of ['B', 'C']) { const r = roomOf(p, k); mass(c, box(4, 7), { x: r.x, z: r.z + (k === 'B' ? -24 : 24) }, 10, SOLID.ruin, 0.8); } },
    // Tief unten im Tal glimmen ein paar Lichter
    props(c) { for (const [x, z] of [[20, 104], [46, 112], [76, 100], [140, 98], [156, 84], [30, 20], [60, 16], [112, 24]] as const) c.light(x, z, '#ffd58a', 9, 7, 0.3, 0.2); },
    wayside(s, _l, i, side, half) { if (i % 3 === 0) s.put('torch', side * (half - 0.4), 0, 0, side > 0 ? DARK : {}); },
  },
  rooms: {
    S: deck('Treppenturm', { form: disc(9.4), ground: G.stone, floor(d) { d.on(G.tile, minus(disc(6), disc(5))); d.gap(box(1.9, 1.8, 5.6, 1.6)); }, dress(d) { d.put('stairs', 0.4, -6.4, 0, { ...TALL, scale: 1.35, collide: 1.5 }); d.put('torch', -4, -5.6); d.set(-6.4, -0.6, 1.3, ...stores); d.put('weapon_rack', 5.6, -4.4, -0.7); } }),
    A: bastion('Holzbastion', 13, 0, [-6.6, 3], (d) => { d.put('woodpile', -8, -5, 0.6, { scale: 1.1 }); d.put('woodpile', -9.6, -1, 1.2); d.put('firewood', 8, -5, -0.4); d.put('stump', 9.8, -1.6); d.put('log', 2, 8, 0.3); d.put('tent', -3, 7.4, 2.8, { scale: 0.8 }); }, { mark: [2.4, -4.4] }),
    B: bastion('Schützenbastion', 11, Math.PI, [6, -2], (d) => { d.put('weapon_rack', -5.8, -5.4, 0.5); d.put('weapon_rack', 3, -6, -0.1); d.set(6.4, 3.6, -2, ...stores); d.put('blocks', -5, 5.4, 0.6); }),
    C: bastion('Bastion der alten Schleuder', 13, 0, [-7, 2.6], (d) => { d.put('mast', -5.6, -6.6, 0.4, { ...TALL, scale: 0.9 }); d.put('blocks', -9, -3, 1.1); d.put('chain_link', -9.4, 0, 0.9); d.put('blocks', 8.4, -5, 0.4); d.put('firewood', 9.6, -1.6, -0.9); d.put('rock_large', 1, 8.4, 0, { scale: 0.7 }); }, { mark: [2, -4.4] }),
    X: bastion('Der Signalturm', 15, Math.PI, [8, 3], (d) => { d.put('tower_ruin', -7, -7.4, 0.4, { ...TALL, scale: 1.05 }); d.put('statue_giant', 7, -8, -0.4, { ...TALL, scale: 0.85 }); d.put('firewood', -9, 3.6, 1); d.put('log', 3.4, 8.8, 0.4); d.put('pillar_broken', 10.6, -2.4, 0.4); d.put('brazier', -3, -9.4); d.put('brazier', 3, -9.4, 0, DARK); }, { mark: [0, -4], floor(d) { d.on(G.stone, disc(4.6, 0, -2)); d.on(G.path, minus(disc(5, 0, -2), disc(4.5, 0, -2))); d.gap(box(1.9, 1.8, -4, 8), SOLID.void, 0.3); } }),
  },
};

// ------------------------------------------------------------ Die dunkelste Stunde: Von jeder Seite sieht man in den eingestürzten Garten
/** Raum des Kreuzgangs: heller Umgang, dunkle Mitte, Säulen vor den Durchbrüchen */
const cloister = (name: string, w: number, h: number, falls: [number, number, number, number][], dress: (d: Deck) => void, o: Partial<DeckSpec> = {}) => deck(name, { form: box(w, h, 0, 0, 0, 1), ground: G.tile, ...o, floor(d) { d.on(G.moss, box(w - 2.6, h - 2.6)); d.on(G.tile, box(w - 2.6, 0.9)); d.on(G.tile, box(0.9, h - 2.6)); for (const [x, z, a, b] of falls) d.gap(box(a, b, x, z), SOLID.void, 0.3); o.floor?.(d); }, dress });
const dark: Drawn = {
  look: {
    land: SOLID.wall, half: 3.4, way: G.tile, trail: G.stone,
    // Der Garten in der Mitte ist in die Tiefe gestürzt; nur ein Baum steht noch auf seinem Fels
    scape(c, p) { hang(c, p, SOLID.wall); mass(c, box(31, 30), { x: 68, z: 69 }, 34, SOLID.void, 0.8); mass(c, oval(9, 8), { x: 68, z: 70 }, 12, SOLID.cliff, 1.2); },
    props(c) { plant(c, 'tree_giant', 68, 70, 0.4, { scale: 0.9 }); plant(c, 'rift', 74, 62, 0, { scale: 2 }); c.light(68, 74, '#d24bd8', 24, 22, 3); },
    wayside(s, l, i, side, half) { const q = s.w(side * 8, 0), inner = Math.max(Math.abs(q.x - 68), Math.abs(q.z - 69)) < Math.max(Math.abs(s.x - 68), Math.abs(s.z - 69)); if (inner && l.kind) s.put(i % 3 === 1 ? 'pillar_broken' : 'pillar', side * (half - 0.7), 0, 0, { scale: 0.9 }); else if (i % 3 === 0) s.put('candles', side * (half - 0.5), 0, 0, DARK); },
  },
  rooms: {
    S: cloister('Pforte des Kreuzgangs', 9.4, 7.4, [[-5.6, 2.6, 1.5, 1.4]], (d) => { d.put('altar', 1.6, -5.4, 0, { ...TALL, scale: 0.9 }); for (const k of [-1, 1]) d.put('candles', 1.6 + k * 1.8, -5.2, 0, k > 0 ? DARK : {}); d.put('statue', 5.6, -5, -0.3, { ...TALL, scale: 1.25 }); d.put('lantern', 7, 3.6); d.put('banner_torn', -1.6, -6.6); }),
    // Die lange Tafel steht noch gedeckt, ihr anderes Ende ist im Garten gelandet
    A: cloister('Geborstenes Refektorium', 12.4, 9.4, [[-7.4, 2.6, 2.2, 1.6]], (d) => { d.put('long_table', -7, -4.6, 0.1); d.put('candles', -7, -6.2); d.put('statue_broken', -10.4, -6.8, 0.5, { scale: 1.2 }); d.put('statue', 1, -7.8, 0, { ...TALL, scale: 1.25 }); d.put('long_table', 9, -2.4, -0.9, { variant: 1 }); d.put('rubble', -9.6, 6); d.put('pillar_broken', -3.6, 5, 0.4); }, { mark: [0, -4.2] }),
    B: cloister('Kreuzgang West', 9, 7.6, [[5.6, 1.4, 1.5, 1.8]], (d) => { d.file('statue', 3, -6, -5.6, 1, -5.6, 0, { ...TALL, scale: 1.2 }); for (const z of [-2, 4.6]) d.put('pillar', 6.6, z, 0, { ...TALL, scale: 0.9 }); d.put('garden_bench', -7, -0.4, 1.4); d.put('candles', -3.4, -5.4); }),
    C: cloister('Die Gruft der Brüder', 12.4, 9.4, [[0, 6.2, 2, 1.3]], (d) => { for (const x of [-8.4, -5, 5]) d.put('coffin', x, -5.6, 0, { variant: Math.abs(Math.round(x)) % 3 }); d.put('statue', 0, -7.8, 0, { ...TALL, scale: 1.4 }); d.put('candle_wall', -3, -8, 0, TALL); d.put('candle_wall', 3, -8, 0, { ...TALL, ...DARK }); d.put('gravestone', 9.6, -3.4, -0.5); d.put('gravestone', 10.4, 0, -0.9); d.put('coffin', -10.4, -0.6, 1.4, { variant: 2 }); d.put('urn', 8, -7.4); }, { mark: [0, -4] }),
    D: cloister('Kreuzgang Nord', 10.4, 7.6, [[-3, 4.8, 2.6, 1.1]], (d) => { d.file(['statue', 'candle_wall'], 4, -3.6, -6, 5.6, -6, 0, { ...TALL, scale: 1.1 }); for (const x of [-6.4, 0.6]) d.put('pillar', x, 5.2, 0, { ...TALL, scale: 0.9 }); d.put('garden_bench', 8.2, -1.4, -1.3); d.put('banner_torn', 8, -6.4); }),
    // Hier ist es am dunkelsten: keine Kerze brennt
    E: cloister('Das Oratorium ohne Licht', 13.4, 10.4, [[7.4, 4.4, 2, 1.6], [0, 7.6, 1.8, 1.1]], (d) => { d.put('altar', 0, -8.6, 0, { ...TALL, scale: 1.4 }); for (const k of [-1, 1]) { d.put('statue_giant', k * 5.6, -8.4, -k * 0.25, { ...TALL, scale: 0.85, variant: k > 0 ? 1 : 0 }); d.put('candles', k * 2.4, -7.6, 0, DARK); d.put('pillar_broken', k * 11, -2.4, k); } d.put('log', -7, 3.4, 0.2, { scale: 0.8 }); d.put('log', 10, -6, -0.6, { scale: 0.7 }); }, { mark: [0, -4.4], floor(d) { d.on(G.corrupted, disc(5, 0, -4), 1.4); } }),
    F: cloister('Kreuzgang Ost', 9, 7.6, [[-1, 4.8, 2.4, 1.1]], (d) => { d.put('statue_broken', -4.4, -5.2, 0.3, { scale: 1.2 }); d.put('candle_wall', 0, -6.2, 0, TALL); for (const x of [-4.6, 2.6]) d.put('pillar', x, 5.4, 0, { ...TALL, scale: 0.9 }); d.put('garden_bench', 6.8, 0.6, -1.4); }),
  },
};
export const FREE_1: Record<string, Drawn> = { q_cit_seeds: seeds, q_cit_iron: iron, q_cit_clocks: clocks, q_cit_heralds: heralds, q_cit_band: band, q_cit_beacon: beacon, q_cit_dark: dark };
