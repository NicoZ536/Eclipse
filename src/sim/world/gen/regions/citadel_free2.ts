/**
 * Räume der freien Aufträge, zweiter Teil: Kristallgrotte, Sudhaus, Nachtkapelle, Turnierplatz, Rund der Zuhörer, Dächer, Laternengang.
 * Zeichnen in Bildachsen (rechts, unten): heights_kit.
 */
import { exact } from '../../../../core/exact';
import type { PropKind } from '../../../../contracts/ids';
import { TAU } from '../../../../core/math';
import { crescent, mass, plant, type Drawn } from './citadel_halls';
import { tone } from './citadel_scenes';
import { FACE, G, SOLID, box, deck, disc, hang, join, minus, ngon, oval, pill, star, wedge, type Bit, type Deck, type DeckSpec } from './heights_kit';

const DARK = { light: false } as const, FLAT = { collide: 0 } as const, TALL = { tall: true } as const, OVER = { inSolid: true, onLane: true, tall: true, collide: 0 } as const;
const stores: Bit[] = [['crate', 0, 0], ['barrel', 1.4, 0.2], ['crate', -1.3, 0.3, 0.4, 0.8]];

// ------------------------------------------------------------ Die dunklen Kristalle: Spalten, in denen es nach unten weiter funkelt
/** Kristallwuchs: ein Riese, umringt von kleineren; `blue` für Adern, die noch Licht halten */
const druse = (d: Deck, x: number, z: number, k: number, blue = false) => { const kind: PropKind = blue ? 'crystal_blue' : 'crystal_violet'; if (!d.put(kind, x, z, 0.4, { ...TALL, scale: k })) return; d.put(kind, x + k * 0.95, z + 0.7, 1.2, { scale: k * 0.55, ...DARK }); d.put(kind, x - k * 0.9, z + 0.5, 2.4, { scale: k * 0.45, ...DARK, variant: 1 }); };
/** Spalt, aus dessen Tiefe Licht kommt */
const glow = (d: Deck, f: ReturnType<typeof disc>, x: number, z: number, blue = false) => { d.gap(f, SOLID.void, 0.4); d.light(x, z, blue ? '#8fb8ff' : '#d24bd8', 9, 8, 0.2); };
const cave = (name: string, form: DeckSpec['form'], dress: (d: Deck) => void, o: Partial<DeckSpec> = {}) => deck(name, { form, ground: G.dirt, rough: 0.5, ...o, floor(d) { d.on(G.moss, pill(8, 4, 0.3), 1.8); o.floor?.(d); }, dress });
const crystals: Drawn = {
  look: { land: SOLID.cliff, half: 3, way: G.dirt, trail: G.corrupted, scape(c, p) { hang(c, p, SOLID.cliff); }, wayside(s, _l, i, side, half) { if (i % 2 === (side > 0 ? 0 : 1)) s.put('crystal_violet', side * (half - 0.5), 0, i, { scale: 0.7, ...(i % 3 ? DARK : {}) }); } },
  rooms: {
    // Hinter den Spalten in S und E bleibt begehbarer Boden, sonst bräche der Rest als Sims weg
    S: cave('Felsspalt', oval(11, 10), (d) => { druse(d, -5.4, -4.4, 1.3); d.put('lantern', -1.4, -5.8); d.put('sled', 3, -5.4, 0.4); d.put('crate', 6.4, -2.6, 0.4); }, { floor(d) { glow(d, pill(2.8, 1.7, 0.5, -4, 3.8), -4, 3.8); } }),
    A: cave('Die singende Druse', join(star(5, 17, 12, 3.1), disc(12.4)), (d) => { druse(d, 0, -8.8, 2.4); druse(d, -7, -6, 1.7); druse(d, 7.4, -5.6, 1.5); d.put('rock_large', -10, 0.6, 0, { scale: 0.9 }); d.put('bones', 5.6, 6); }, { mark: [0, -4], floor(d) { glow(d, pill(2.8, 1.7, -0.6, -6, 4.6), -6, 4.6); } }),
    // Stollen: Holzstützen, Karren, ein Schacht nach unten
    B: cave('Schacht der Kristallgräber', box(11, 8.4, 0, 0, 0, 2), (d) => { for (const x of [-6.6, -1.4, 3.8]) d.put('prop_beam', x, -5.6, 0, TALL); druse(d, 6.6, -4.6, 1, true); d.put('cart', -4, -4, 0.3); d.put('dug_earth', -8, -2.4); d.put('lantern', 1.2, -5.4); }, { floor(d) { d.on(G.wood, box(9, 1.2, 0, -3.6), 0.3); glow(d, box(1.5, 1.5, 6, 3.4), 6, 3.4, true); } }),
    C: cave('Der Spiegelgang', join(box(14, 8.6, 0, 0, 0, 2), disc(11)), (d) => { for (const [x, z, t] of [[-6, -6, 0.2], [0, -7, 0], [6, -6, -0.2]] as const) d.put('blind_mirror', x, z, t, { ...TALL, scale: 1.3 }); druse(d, -10, -3.4, 1.7); druse(d, 10, -3.4, 1.7, true); d.put('blind_mirror', -10.4, 2.4, 1.3, { scale: 1.1 }); d.put('rubble', 9, 3); }, { mark: [0, -3.8], ground: G.tile, floor(d) { glow(d, pill(2.8, 1.7, 0, 6, 5), 6, 5, true); } }),
    // Halb Saal, halb Kristall: Das Gestein hat ihn verschluckt
    D: cave('Der verschluckte Saal', join(box(13.4, 10.4, 0, 0, 0, 2), disc(12.4)), (d) => { d.put('pillar', -8.4, -6.4, 0, { ...TALL, scale: 1.2 }); d.put('arch_broken', -4, -8.4, 0, TALL); druse(d, 3, -8, 2.9); druse(d, 9.4, -5, 2); d.put('pillar_broken', -11, -1.4, 0.4, { scale: 1.1 }); d.put('statue_broken', 10.6, 0.4, -1.2, { scale: 1.1 }); druse(d, -8.8, 4.4, 1.1); }, { mark: [-1, -4], floor(d) { d.on(G.tile, box(8, 7, -4, -2), 0.6); glow(d, pill(3, 1.7, 0.7, 6.4, 5), 6.4, 5); } }),
    E: cave('Lichtschacht', oval(13.8, 12), (d) => { druse(d, -5.4, -7, 1.9, true); druse(d, 4, -7.6, 1.6, true); d.put('monolith', 8.6, -4.6, -0.5, TALL); d.put('monolith', -9.6, -3.4, 0.5, TALL); d.put('fern', 5, 5); d.put('fern', -8, 3); d.put('fern', 9, 2); }, { ground: G.moss, floor(d) { d.on(G.stone, disc(4), 1.4); glow(d, disc(2.1, -6, 4.4), -6, 4.4, true); d.light(0, -2, '#ffd58a', 24, 14, 5); } }),
  },
};

// ------------------------------------------------------------ Gift für unseren Brunnen: Waben, unter denen die Rohre in den großen Kessel laufen
/** Wabe mit offenen Bottichen: [rechts, unten, Radius] */
const vat = (name: string, r: number, tubs: [number, number, number][], dress: (d: Deck) => void, o: Partial<DeckSpec> = {}) => deck(name, {
  form: ngon(6, r, Math.PI / 6), ground: G.stone, ...o, floor(d) { o.floor?.(d); for (const [x, z, k] of tubs) { d.on(G.corrupted, disc(k + 1.1, x, z), 0.2); d.gap(disc(k, x, z), SOLID.water, 0.1); d.light(x, z, '#d24bd8', 12, 7, 0.3); } }, dress,
});
const poison: Drawn = {
  look: {
    land: SOLID.wall, half: 4.4, way: G.stone, trail: G.corrupted,
    // Unter der Wabe liegt der große Kessel, in den alle Rohre laufen
    scape(c, p) { hang(c, p, SOLID.wall); mass(c, oval(20, 18), { x: 56, z: 95 }, 22, SOLID.water, 0.6); mass(c, oval(5, 5), { x: 56, z: 96 }, 7, SOLID.ruin, 0.3); },
    props(c) { plant(c, 'bath_stove', 56, 96, Math.PI / 4, { scale: 2.6 }); for (const [x, z, r] of [[48, 88, 0.8], [66, 88, -0.8], [44, 100, 1.4]] as const) plant(c, 'pipes', x, z, r, { scale: 1.8 }); c.light(56, 98, '#d24bd8', 26, 20, 2); },
  },
  rooms: {
    S: vat('Kohlenrampe', 11, [], (d) => { d.put('charcoal_kiln', -3.4, -6, 0.3, { ...TALL, scale: 0.95 }); d.put('blocks', 1.4, -6.8, 0.2); d.set(5.4, -4.6, -0.5, ...stores); d.put('sacks', -7, -1.4, 1); d.put('firewood', -6.4, 3.4, 1); }, { floor(d) { d.on(G.ash, disc(5), 1); d.gap(box(1.9, 1.8, 5, 4), SOLID.void, 0.3); } }),
    A: vat('Kräuterkammer', 14, [[6, 3.4, 2.1]], (d) => { d.put('net_rack', -6, -8, 0.3, TALL); d.put('net_rack', -1.4, -9.4, 0, TALL); d.put('table', 3.4, -8.4, -0.1); d.put('urn', 5.8, -8); d.put('mushroom_glow', -10, -3, 0, { scale: 1.4 }); d.put('mushroom_glow', -10.4, 0, 0, { scale: 1 }); d.put('mushroom_glow', 9.4, -4, 0, { scale: 1.2 }); d.put('sacks', 10, 0, 0.6); }, { mark: [0, -4.4], floor(d) { d.on(G.moss, disc(6), 1); } }),
    B: vat('Der Sudraum', 13, [[-4.6, 4.4, 2.1], [5, 4.6, 2.1]], (d) => { d.put('bath_stove', -4.6, -8, 0.2, { ...TALL, scale: 1.35 }); d.put('bath_stove', 4.6, -8, -0.2, { ...TALL, scale: 1.35, variant: 1 }); d.put('pipes', 0, -9.4, 0, { ...TALL, scale: 1.4 }); d.put('firewood', -8.8, -3.6, 0.8); d.file('barrel', 2, 9, -3.6, 9.8, -2.2); }),
    C: vat('Abfüllstube', 14, [[0, 6, 2.1]], (d) => { for (const [x, z, t] of [[-6.6, -7, 0.3], [0, -8.6, 0], [6.6, -7, -0.3]] as const) { d.put('table', x, z, t); d.put('urn', x + 1.7, z - 0.4); d.put('urn', x - 1.6, z - 0.2, 1, { scale: 0.8 }); } d.put('archive_shelf', 9.8, -3.6, -0.9, TALL); d.file('crate', 3, -10.4, -2.4, -9.4, 2, 1); }, { mark: [0, -4.4], floor(d) { for (const x of [-4, 0, 4]) d.on(G.corrupted, box(0.4, 6, x, -1)); } }),
    D: vat('Das Giftlager', 14, [[-7, 3.4, 2.1]], (d) => { d.file('barrel', 5, -8.4, -6.4, -2.4, -9.4, 0, { scale: 1.2 }); d.file('barrel', 3, -8, -4.4, -4.8, -7, 0, { scale: 1.1 }); d.put('statue', 2.4, -9, 0, { ...TALL, scale: 1.3 }); d.put('cart', 7, -6, -0.4); d.put('skull_pile', 10, -2.6); d.put('barrel', 9.6, 2.4); }, { mark: [0, -4.4], floor(d) { d.on(G.corrupted, pill(7, 2.4, 0.4, -4, -4.6), 1.2); } }),
    // Hier endet das Rohr im Brunnen der Stadt
    E: vat('Brunnenschacht', 12.4, [[4.6, -4, 2.1]], (d) => { d.put('well', -1.4, -7.4, 0, { ...TALL, scale: 1.5 }); d.put('pipes', 4.6, -7.8, -0.1, { ...TALL, scale: 1.2 }); d.put('statue', -6.4, -5.4, 0.4, { ...TALL, scale: 1.2 }); d.put('lantern', -8.4, -1.4); d.put('rubble', 6, 4.4); }),
  },
};

// ------------------------------------------------------------ Gebete um die Nacht
/** Bankreihen in zwei Blöcken links und rechts des Mittelgangs, Blick zum Altar hinten */
const pews = (d: Deck, xs: number[], zs: number[]) => { for (const x of xs) for (const z of zs) d.put('garden_bench', x, z, Math.PI, { variant: Math.abs(Math.round(x + z)) % 3 }); };
const altars: Drawn = {
  look: { land: SOLID.wall, half: 3.8, way: G.tile, trail: G.moss, scape(c, p) { hang(c, p, SOLID.wall); }, wayside(s, _l, i, side, half) { s.put(i % 2 ? 'candles' : 'pillar', side * (half - 0.7), 0, 0, i % 4 === 1 ? DARK : { scale: 0.9 }); } },
  rooms: {
    S: deck('Vorhalle der Kapelle', { form: box(9.4, 7.6, 0, 0, 0, 1.4), ground: G.stone, floor(d) { d.on(G.tile, pill(9, 1.8, 0.75)); d.gap(box(1.9, 1.8, -5.6, 3.4)); }, dress(d) { d.put('statue', -4.4, -5.6, 0.2, { ...TALL, scale: 1.3 }); d.put('candle_wall', -1, -6.4, 0, TALL); d.put('statue', 2.4, -5.8, 0, { ...TALL, scale: 1.3, variant: 1 }); d.put('urn', 6.4, -2.4); d.put('candles', -7, -1.6); } }),
    // Das Schiff liegt schräg im Bild; ein Stück des Bodens ist in die Krypta gebrochen
    A: deck('Das Langhaus', { form: box(13.4, 10), ground: G.tile, mark: [0, -4.4], floor(d) { d.on(G.moss, box(2.2, 10)); d.on(G.wood, box(4.4, 5.4, -7.4, 0)); d.on(G.wood, box(4.4, 5.4, 7.4, 0)); d.gap(box(2, 1.4, 8, 4), SOLID.void, 0.5); }, dress(d) { for (const x of [-10.6, -4.6, 4.6, 10.6]) d.put('pillar', x, -7.6, 0, { ...TALL, scale: 1.2 }); pews(d, [-8.6, -5.4], [-3.4, -0.6]); pews(d, [5.4, 8.6], [-3.4, -0.6]); d.put('candle_wall', -7.6, -8.6, 0, TALL); d.put('candle_wall', 7.6, -8.6, 0, { ...TALL, ...DARK }); d.put('banner', 0, -9); } }),
    B: deck('Die Vierung', { form: join(box(12.4, 7, 0, 0, 0, 1), box(7, 11, 0, 0, 0, 1)), ground: G.tile, floor(d) { d.on(G.corrupted, disc(5.4)); d.on(G.tile, minus(disc(4.4), disc(3.8))); for (const k of [-1, 1]) d.gap(box(1.9, 1.8, k * 9, 0)); d.light(0, 0, '#d24bd8', 18, 14, 6); }, dress(d) { for (const x of [-1, 1]) { d.put('pillar', x * 6, -6, 0, { ...TALL, scale: 1.5 }); d.put(x < 0 ? 'pillar' : 'pillar_broken', x * 6, 6, 0, { scale: 1.3 }); d.put('banner', x * 3, -10, 0, TALL); d.put('candles', x * 4.4, -8.4, 0, x > 0 ? DARK : {}); } } }),
    C: deck('Der Nordflügel', { form: join(box(12.4, 7.6, 0, 1), disc(9, 0, -1.6)), ground: G.stone, mark: [0, -4.4], floor(d) { d.on(G.tile, box(1.8, 9.6)); d.on(G.moss, disc(3.6, 0, -4.4)); d.gap(box(1.9, 1.8, 8.6, 5.4)); }, dress(d) { d.put('bell_frame', 0, -9, 0, { ...TALL, scale: 1.1 }); d.put('bell_rope', 3.6, -7.6, 0); d.put('statue_giant', -7.6, -4.6, 0.4, { ...TALL, scale: 0.8 }); d.put('candle_wall', 7, -5.4, -0.3, TALL); d.put('coffin', -9.6, 1.4, 1.3); d.put('candles', -3.4, -7.4); } }),
    // Der Chor: halbrund, darin der Hochaltar unter dem schwarzen Splitter
    D: deck('Der Hohe Chor', { form: join(disc(12.6, 0, -0.6), box(12.6, 5, 0, 5)), ground: G.tile, mark: [0, -5], floor(d) { d.on(G.moss, box(2.2, 9, 0, 1)); d.on(G.corrupted, disc(6.4, 0, -4)); for (let i = 0; i < 9; i++) d.on(G.path, disc(0.8, exact.sin(Math.PI + (i - 4) * 0.3) * 8, -2 + exact.cos(Math.PI + (i - 4) * 0.3) * 6)); for (const k of [-1, 1]) d.gap(box(1.5, 2, k * 8.6, 1.4), SOLID.void, 0.3); d.light(0, -9, '#d24bd8', 24, 14, 5); }, dress(d) { d.put('eclipse_shard', 0, -10.4, 0, { ...TALL, scale: 2.4, light: '#d24bd8' }); d.put('altar', 0, -8, 0, { ...TALL, scale: 1.4 }); for (const k of [-1, 1]) { d.put('statue', k * 4.6, -9, -k * 0.2, { ...TALL, scale: 1.3 }); d.put('candle_wall', k * 7.6, -7.4, -k * 0.5, { ...TALL, ...(k > 0 ? DARK : {}) }); d.put('candles', k * 2.6, -7, 0, k > 0 ? DARK : {}); } pews(d, [-5, 5], [4.4]); } }),
    E: deck('Kreuzhof der Nonnen', { form: box(11.4, 8, 0, 0, 0, 2), ground: G.moss, floor(d) { d.on(G.stone, box(11, 1.4)); d.on(G.stone, box(1.4, 8)); d.gap(disc(2, 7, 4), SOLID.void, 0.4); }, dress(d) { for (const [x, z] of [[-7.6, -4.6], [-5, -5], [-7, -2.4], [4.4, -5]] as const) d.put('gravestone', x, z, 0, { variant: Math.abs(Math.round(x)) % 4 }); d.put('tree_dead', 7.4, -5, 0, TALL); d.put('well', -6.6, 4); d.put('statue', 0, -6.6, 0, { ...TALL, scale: 1.3 }); d.put('lantern', 2, -4.4); } }),
    F: deck('Der Südflügel', { form: join(box(9.4, 6), disc(7.4)), ground: G.stone, floor(d) { d.on(G.tile, box(1.6, 7.4)); d.gap(box(1.9, 1.8, 5.8, 2)); }, dress(d) { d.put('coffin', -5.4, -3.6, 0.3); d.put('coffin', 5, -3.8, -0.2, { variant: 2 }); d.put('statue_broken', 0, -6, 0, { scale: 1.2 }); d.put('candles', -2.6, -5); d.put('gravestone', -7.4, 1); } }),
  },
};

// ------------------------------------------------------------ Der Schwarze Ritter: Turnierhöfe auf einer Scholle, die am Rand wegbricht
const knight: Drawn = {
  look: { land: SOLID.ruin, half: 3.8, way: G.dirt, trail: G.field, scape(c, p) { hang(c, p, SOLID.ruin); }, wayside(s, _l, i, side, half) { if (i % 2 === 0) s.put('banner', side * (half - 0.3), 0, side * -0.4); } },
  rooms: {
    S: deck('Knappenlager', { form: box(9, 7, 0, 0, 0, 2), ground: G.dirt, rough: 0.5, floor(d) { d.on(G.moss, disc(4), 1); d.gap(disc(2, 5.6, 3.4), SOLID.void, 0.4); }, dress(d) { d.put('tent', -4.6, -4.4, 0.4, { ...TALL, scale: 1 }); d.put('weapon_rack', -0.4, -5.4); d.put('tent', 3.8, -4.6, -0.2, { ...TALL, scale: 0.9 }); d.put('barrel', -7, 0.4); } }),
    A: deck('Der Übungshof', { form: ngon(8, 12.6, 0.39), ground: G.dirt, rough: 0.5, mark: [0, -4], floor(d) { d.on(G.field, disc(6.4), 0.8); d.on(G.dirt, minus(disc(5), disc(4.4)), 0.3); d.gap(disc(2, -7.4, 4.4), SOLID.void, 0.5); }, dress(d) { d.file('weapon_rack', 3, -3.4, -9, 3.4, -9, 0, TALL); for (const [x, z] of [[-8, -5.4], [8, -5.4]] as const) d.put('haystack', x, z, 0.3, { scale: 0.85 }); d.put('stump', 10, -1.6); d.put('stump', 10.6, 1, 0, { scale: 0.8 }); d.put('fence', -10.4, -1.4, 1.4); d.put('banner', -5.6, -8.4); d.put('banner', 5.6, -8.4); } }),
    // Das Grab der Schülerin steht allein unter seinem Banner
    B: deck('Das Feld der Banner', { form: box(13.4, 10, 0, 0, 0, 3), ground: G.field, rough: 0.6, mark: [0, -4], floor(d) { d.on(G.dirt, pill(13, 2.4, 0.75), 0.8); d.gap(disc(1.9, -7.4, 4.6), SOLID.void, 0.5); }, dress(d) { for (const [x, z, k] of [[-10, -6, 0], [-6.4, -7.6, 1], [6.4, -7.6, 0], [10, -6, 1]] as const) d.put(k ? 'banner_torn' : 'banner', x, z, -x * 0.03, { ...TALL, scale: 1.2 }); d.put('gravestone', 0, -8, 0, { ...TALL, scale: 1.6 }); d.put('candles', 1.6, -7.4); d.put('cart', 10.6, -1.4, 0.8); d.put('skull_pile', -10.8, -1.4); d.put('banner_torn', 7.4, 6, 0.4); } }),
    C: deck('Tor der Herausforderer', { form: box(9.4, 7.4, 0, 0, 0, 1), ground: G.stone, floor(d) { d.on(G.dirt, pill(9, 2, 0.75), 0.4); d.gap(box(1.9, 1.8, -5.8, 3.4)); }, dress(d) { d.put('arch', 0, -6, 0, { ...TALL, scale: 1.2, inSolid: true }); for (const k of [-1, 1]) { d.put('statue', k * 4.4, -5.2, -k * 0.2, { ...TALL, scale: 1.4 }); d.put('brazier', k * 6.8, -2.6, 0, k > 0 ? DARK : {}); } } }),
    // Die Schranke läuft längs durch die Bahn; hinten sitzt niemand mehr auf den Rängen
    X: deck('Die Turnierbahn', { form: box(19, 12.6, 0, 0, 0, 5), ground: G.dirt, rough: 0.4, mark: [0, -3.6], floor(d) { d.on(G.field, box(16, 8, 0, 1.4, 0, 4)); d.on(G.dirt, box(14, 0.7, 0, 5)); d.on(G.dirt, box(14, 0.7, 0, -2)); d.on(G.wood, box(10, 1.4, 0, -8.4)); for (const k of [-1, 1]) d.gap(pill(2.6, 1.2, k * 0.5, k * 11, 6), SOLID.void, 0.5); }, dress(d) { d.file('garden_bench', 6, -9, -8.6, 9, -8.6, 0, { scale: 1.2 }); d.put('statue_giant', 0, -10.4, 0, { ...TALL, scale: 0.9 }); for (const x of [-11, -5.4, 5.4, 11]) d.put('banner', x, -10.2, 0, { ...TALL, scale: 1.3, variant: x < 0 ? 0 : 1 }); for (const k of [-1, 1]) { d.file('fence', 2, k * 8.6, 1.6, k * 11.6, 1.6, 0, { scale: 1.1 }); d.put('weapon_rack', k * 13.6, -5, -k * 0.7); d.put('brazier', k * 7.4, -5.4); } } }),
  },
};

// ------------------------------------------------------------ Der Nachtprediger
const PULPIT = { x: 38, z: 38 };
/** Rang des Runds: ein Bogen um die Kanzel, die Bänke folgen ihm. `hole` = Winkel im Bogen, an dem die Reihe eingebrochen ist */
const tier = (name: string, rx: number, rz: number, half: number, span: number, hole: number, extra: (d: Deck) => void) => {
  const fx = PULPIT.x - rx, fz = PULPIT.z - rz, rad = exact.hypot(fx, fz), mid = exact.atan2(-fx, -fz), spot = (a: number, off: number) => ({ x: fx + exact.sin(mid + a) * (rad + off), z: fz + exact.cos(mid + a) * (rad + off) });
  /** Kartenachsen in Bildachsen */ const cam = (q: { x: number; z: number }): [number, number] => { const s = exact.sin(FACE), c = exact.cos(FACE); return [q.x * c - q.z * s, q.x * s + q.z * c]; };
  return deck(name, {
    form: (x, z) => { const s = exact.sin(FACE), c = exact.cos(FACE); return crescent(fx, fz, half, span)(x * c + z * s, -x * s + z * c); }, ground: G.dirt,
    floor(d) { const o = d.x.room; for (const k of [-1, 1]) tone(d.x, (x, z) => Math.abs(exact.hypot(x - o.x - fx, z - o.z - fz) - rad - k * half * 0.72) - 1, G.wood); const [x, z] = cam(spot(hole, half * 0.62)); d.gap(disc(2, x, z), SOLID.void, 0.4); },
    dress(d) { for (const k of [-0.72, 0.72]) for (let a = -span + 2.4 / rad; a < span - 1 / rad; a += 3.4 / rad) if (d.x.rng.chance(0.88)) { const [x, z] = cam(spot(a, k * half)); d.put('garden_bench', x, z, mid + a + Math.PI - FACE, { variant: Math.round(a * 20 + 40) % 3 }, true); } extra(d); },
  });
};
const preacher: Drawn = {
  look: { land: SOLID.cliff, half: 3, way: G.stone, trail: G.corrupted, scape(c, p) { hang(c, p, SOLID.cliff); }, wayside(s, _l, i, side, half) { if (i % 2) s.put('candles', side * (half - 0.4), 0, 0, i % 4 === 1 ? {} : DARK); } },
  rooms: {
    S: deck('Vor dem Rund', { form: disc(9.4), ground: G.stone, floor(d) { d.on(G.corrupted, minus(disc(5.4), disc(4.6))); d.gap(disc(2, -5, 3.4), SOLID.void, 0.4); }, dress(d) { d.put('banner', -3.6, -6.8, 0.2, TALL); d.put('chalk_wall', 0, -7, 0, TALL); d.put('banner', 3.6, -6.8, -0.2, TALL); d.put('lantern', 6.4, -4); d.put('candles', -6.8, -3); } }),
    A: tier('Der oberste Rang', 121, 80, 8, 0.21, 0.1, (d) => { d.put('statue', 0, -8, 0, { ...TALL, scale: 1.3 }); d.put('brazier', -8, 2); d.put('banner_torn', 7, -5.6, -0.3); }),
    B: tier('Der mittlere Rang', 87, 94, 7.6, 0.25, -0.12, (d) => { d.put('monolith', -8, -4, 0.4, TALL); d.put('brazier', 8, -1.6); d.put('candle_wall', 0, -8, 0, TALL); }),
    C: tier('Der Rang der Getreuen', 79, 55, 7.6, 0.42, 0.2, (d) => { d.put('statue_broken', 0, -7.4, 0, { scale: 1.2 }); d.put('banner', -5, -7, 0.2, TALL); d.put('chalk_wall', 5, -7, -0.2, TALL); }),
    // Die Kanzel ragt hinten über die Kluft; der Boden zeigt eine verfinsterte Sonne
    X: deck('Die Kanzel der Nacht', { form: disc(15), ground: G.stone, mark: [0, -5], floor(d) { d.on(G.corrupted, disc(6.4)); d.on(G.path, minus(disc(7.8), disc(6.3))); for (let i = 0; i < 16; i++) d.on(G.path, wedge(8.4, i % 2 ? 9.6 : 11.2, (i / 16) * TAU, 0.09)); for (const k of [-1, 1]) d.gap(wedge(8.4, 12, k * 1.5, 0.2), SOLID.void, 0.3); d.gap(wedge(9, 12, 0, 0.2), SOLID.void, 0.4); }, dress(d) { d.put('eclipse_shard', 0, -11.6, 0, { ...TALL, scale: 2.4 }); d.put('plinth', 0, -8.8, 0, { ...TALL, scale: 1.6 }); d.put('lectern', 2.6, -8, -0.2, { scale: 1.4 }); for (const k of [-1, 1]) { d.put('statue', k * 6, -9, -k * 0.3, { ...TALL, scale: 1.3 }); d.put('candle_wall', k * 9, -6.8, -k * 0.7, { ...TALL, ...(k > 0 ? DARK : {}) }); d.put('brazier', k * 3.8, -9.6, 0, k > 0 ? DARK : {}); } d.put('garden_bench', -7, 6.4, 2.4); d.put('garden_bench', 7, 6.4, -2.4); } }),
  },
};

// ------------------------------------------------------------ Der Schleicher: über die Dächer, unter den Luken nur die Gasse
/** Dachfläche mit First und Ziegelbahnen; `traps` sind offene Luken */
const roof = (name: string, w: number, h: number, traps: [number, number, number, number][], dress: (d: Deck) => void, o: Partial<DeckSpec> = {}) => deck(name, { form: box(w, h), ground: G.slab, ...o, floor(d) { for (let x = -w + 2; x < w; x += 3.2) d.on(G.wood, box(0.28, h, x, 0)); d.on(G.stone, box(w, 0.7, 0, -h * 0.42)); o.floor?.(d); for (const [x, z, a, b] of traps) { d.on(G.wood, box(a + 0.6, b + 0.6, x, z)); d.gap(box(a, b, x, z)); } }, dress });
const chimney = (d: Deck, x: number, z: number, k = 1) => { d.put('chimney', x, z, 0, { ...TALL, scale: k * 0.8 }); };
const prowler: Drawn = {
  look: {
    land: SOLID.void, isles: true, half: 2.1, way: G.wood, hem: G.stone,
    wayside(s, _l, i, side, half) { if (i % 4 === 1 && side > 0) s.put('lantern', side * (half - 0.2), 0, 0, { inSolid: true }); },
  },
  rooms: {
    S: roof('Dachluke', 8.4, 6.6, [[-4.4, 2.4, 1.3, 1.2]], (d) => { d.put('cellar_door', -3.4, -4, 0.1); chimney(d, 0.6, -5, 0.9); d.put('crate', 4.4, -4.4, 0.3); d.put('lantern', 6.4, -4); }),
    A: roof('Dach der Wäscherei', 11.4, 8, [[6.4, 3.6, 1.5, 1.3]], (d) => { d.put('laundry', -6.4, -4.8, 0, { ...TALL }); d.put('laundry', 0, -5.6, 0, { ...TALL, variant: 1 }); d.put('cloth_line', 7, -4.6, -0.2, TALL); chimney(d, 3.4, -6.6); d.put('bath_tub', -9, 1, 1.2); d.put('sacks', -4, 5.6, 0.3); }),
    B: roof('Speicherdach', 12.4, 9.4, [[-7, 3.4, 1.7, 1.5]], (d) => { for (const [x, z, k] of [[-8, -6.8, 1.2], [-5.6, -7.4, 1], [-7, -5, 0.9], [6.4, -6.8, 1.2], [8.6, -6, 1]] as const) d.put('crate', x, z, x * 0.1, { scale: k }); d.put('mast', 0, -7.8, 0, { ...TALL, scale: 0.8 }); chimney(d, 3, -7.4, 1.1); d.put('sacks', 10, -2, -1); d.put('crane', 10.6, 2, -1.2, { scale: 0.8 }); }, { mark: [0, -4] }),
    C: roof('Taubenschlag', 9.4, 7.4, [[0, 4.4, 1.6, 1.1]], (d) => { d.put('beehive', -5, -4.8); d.put('beehive', -3, -5.4); d.put('beehive', -1, -5.4); d.put('fence', 3, -5.6, 0); chimney(d, 6, -4.8, 0.9); }, { ground: G.wood }),
    // Lauter Dachfiguren; eine davon ist es
    D: roof('Dach der tausend Schatten', 12.4, 9.6, [[-7.4, 3, 1.6, 1.4], [7.4, 3, 1.6, 1.4]], (d) => { for (const [x, z, t] of [[-9.4, -5.6, 0.4], [-5.4, -7.4, 0.2], [0, -8, 0], [5.4, -7.4, -0.2], [9.4, -5.6, -0.4]] as const) d.put('statue', x, z, t, { ...TALL, scale: 1.2, variant: Math.abs(Math.round(x)) % 3 }); d.put('lantern', -2.6, -6.4); d.put('statue', -10.4, 0, 1.2, { scale: 1.1 }); }, { ground: G.tile, mark: [0, -4] }),
    E: roof('Dachgarten', 9.4, 7.6, [[5.4, 3.4, 1.4, 1.3]], (d) => { d.put('apple_tree', -5.4, -4.8, 0, { ...TALL }); d.put('flower_bed', 0, -5.4, 0, FLAT); d.put('garden_bench', 3, -5.4, -0.1); d.put('flower_bed', -5, 4, 0, FLAT); chimney(d, 7, -4.4, 0.8); }, { ground: G.moss }),
    X: roof('Hinter Corvins Vorräten', 14.4, 11, [[-8.6, 4, 2, 1.6], [9, 4.6, 1.6, 1.6]], (d) => { d.put('sail_tent', -6, -8, 0.2, { ...TALL, scale: 1.1 }); d.put('cart', 0, -8.4, 0.1, { ...TALL, scale: 1.1 }); d.set(5, -7.6, -0.2, ...stores); chimney(d, 9.4, -8, 1.2); d.file('barrel', 3, -11.6, -4, -10.6, -1, 1); d.put('blind_mirror', 11.4, -4, -0.8, TALL); d.put('skull_pile', 11.6, 0); d.put('lantern', -2.8, -6.6); }, { mark: [1, -4.4], floor(d) { d.on(G.moss, box(5, 3, 0, -4.6)); } }),
  },
};

// ------------------------------------------------------------ Reesas Laternen: eine Galerie über dem See, durch deren Boden man das Wasser sieht
/** Loch zum See mit flachem Saum, damit man es als Wasser liest */
const pool = (d: Deck, f: (x: number, z: number) => number) => { d.on(G.shallow, (x, z) => f(x, z) - 0.9, 0.3); d.gap(f, SOLID.water, 0.1); };
const lanterns: Drawn = {
  look: {
    land: SOLID.water, half: 3.6, way: G.tile, trail: G.stone, rail: 0.3,
    scape(c) { for (const [x, z, r] of [[49, 18, 5], [81, 78, 5], [113, 17, 5]] as const) mass(c, oval(r, r * 0.8), { x, z }, r + 3, SOLID.cliff, 0.8); },
    // Auf Steinen im Wasser stehen Gestalten, die zum Gang hinübersehen
    props(c) { plant(c, 'statue_giant', 49, 18, 0, { scale: 0.9 }); plant(c, 'statue_giant', 113, 17, 0.1, { scale: 0.9, variant: 1 }); plant(c, 'pillar_broken', 81, 78, 0, { scale: 1.4 }); },
    wayside(s, _l, i, side, half) { s.put(i % 2 ? 'lantern' : 'pillar', side * (half - 0.5), 0, side * -Math.PI / 2, i % 2 ? DARK : { scale: 0.85 }); },
  },
  rooms: {
    S: deck('Eingang zum Laternengang', { form: box(8.4, 6.8, 0, 0, 0, 1), ground: G.stone, floor(d) { d.on(G.tile, pill(8, 1.6, 0.75)); pool(d, box(1.9, 1.8, 4.6, 3)); }, dress(d) { d.put('statue', -1.6, -5, 0, { ...TALL, scale: 1.3 }); d.put('lantern', -4, -4.4); d.put('lantern', 1, -5); d.put('brazier', 4.6, -3.6); d.put('urn', -6.4, 1); } }),
    A: deck('Das runde Wasserhaus', { form: disc(12.4), ground: G.tile, mark: [0, -4.8], floor(d) { d.on(G.stone, minus(disc(9.4), disc(8.6))); for (const k of [-1, 1]) pool(d, wedge(5, 8, k * 1.57, 0.36)); pool(d, wedge(5.6, 8, 0, 0.26)); }, dress(d) { d.arc(['pillar', 'lantern'], 9, 10.6, 1.9, 4.38, { ...TALL, scale: 1 }); d.put('reeds', -6.6, 0, 0, OVER); d.put('reeds', 6.6, 0.4, 0, OVER); d.put('garden_bench', -7, -5, 0.8); d.put('garden_bench', 7, -5, -0.8); } }),
    B: deck('Fenster zum See', { form: box(10, 7.4), ground: G.stone, floor(d) { d.on(G.tile, box(10, 1)); for (const x of [-5.4, 5.4]) pool(d, box(1.9, 1.8, x, -5.6)); }, dress(d) { for (const x of [-8.6, -2.4, 2.4, 8.6]) d.put('pillar', x, -5, 0, { ...TALL, scale: 1.05 }); d.put('garden_bench', 0, 5, Math.PI); d.put('lantern', -7.6, -2.6, 0, DARK); d.put('candles', 7.6, -2.6); } }),
    C: deck('Halle der Schlafenden Wächter', { form: box(12.4, 9, 0, 0, 0, 2), ground: G.stone, mark: [0, -4], floor(d) { d.on(G.moss, pill(12, 1.7, 0.75)); for (const k of [-1, 1]) pool(d, box(1.9, 1.8, k * 7.4, 3.4)); }, dress(d) { for (const x of [-9, -4.6, 4.6, 9]) d.put('statue', x, -6.8, 0, { ...TALL, scale: 1.25, variant: Math.abs(Math.round(x)) % 3 }); for (const [x, t] of [[-6.8, 0], [0, 0], [6.8, 0]] as const) d.put('coffin', x, -7, t, { variant: Math.abs(Math.round(x)) % 3 }); d.put('candles', -2.4, -6.4); d.put('candles', 2.4, -6.4, 0, DARK); d.put('coffin', -10.6, -1.4, 1.4); } }),
    // Zwei Rundräume, die ineinander gewachsen sind: für jeden der Geschwister einer
    X: deck('Kammer der Zwei Stimmen', { form: join(disc(9.6, -5, 0), disc(9.6, 5, 0)), ground: G.tile, mark: [0, -4.6], floor(d) { for (const k of [-1, 1]) { d.on(G.stone, minus(disc(6.4, k * 5, 0), disc(5.7, k * 5, 0))); pool(d, disc(1.9, k * 7.4, 3.4)); } d.on(G.corrupted, pill(5, 1, Math.PI / 2, 0, -1), 0.6); }, dress(d) { d.put('statue_giant', -5, -8.2, 0.2, { ...TALL, scale: 0.9 }); d.put('statue_giant', 5, -8.2, -0.2, { ...TALL, scale: 0.9, variant: 1 }); for (const [x, z, o] of [[-9.6, -6, {}], [-1.6, -7.4, DARK], [1.6, -7.4, DARK], [9.6, -6, {}]] as const) d.put('lantern', x, z, 0, { ...TALL, ...o }); for (const k of [-1, 1]) d.put('garden_bench', k * 11.4, -2, -k * 1.2); d.put('candles', 0, -8); } }),
  },
};
export const FREE_2: Record<string, Drawn> = { q_cit_crystals: crystals, q_cit_poison: poison, q_cit_altars: altars, q_cit_knight: knight, q_cit_preacher: preacher, q_cit_prowler: prowler, q_cit_lanterns: lanterns };
