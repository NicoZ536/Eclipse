/**
 * Räume der freien Aufträge, vierter Teil: Sternwarte, Eiskeller, Schlosstheater, Spiegelsaal. Nur Böden des Grundspiels, siehe Teil drei.
 * Zeichnen in Bildachsen (rechts, unten): heights_kit.
 */
import { exact } from '../../../../core/exact';
import { mass, plant, type Drawn } from './citadel_halls';
import { G, SOLID, at, box, deck, disc, hang, join, minus, ngon, oval, pill, star, wedge, type Bit, type Deck, type DeckSpec } from './heights_kit';

const DARK = { light: false } as const, FLAT = { collide: 0 } as const, TALL = { tall: true } as const;
const stores: Bit[] = [['crate', 0, 0], ['barrel', 1.4, 0.2], ['crate', -1.3, 0.3, 0.4, 0.8]];

// ------------------------------------------------------------ Ein Fernrohr für Ysolde
/** Turmplattform der Sternwarte: Umlaufbahnen im Boden, darauf kleine Planeten; `night` = Winkel, an dem der Himmel durch den Boden scheint */
const dome = (name: string, r: number, night: number, dress: (d: Deck) => void, o: Partial<DeckSpec> & { line?: number } = {}) => deck(name, {
  form: disc(r), ground: G.stone, ...o,
  floor(d) { [r * 0.42, r * 0.68].forEach((q, i) => { d.on(o.line ?? G.path, minus(disc(q + 0.8), disc(q - 0.8))); const a = 0.6 + i * 2.6; d.on(o.line ?? G.path, disc(1.9 + i * 0.5, exact.sin(a) * q, exact.cos(a) * q)); }); o.floor?.(d); d.gap(wedge(r * 0.52, r * 0.84, night, r > 10 ? 0.24 : 0.36), SOLID.void, 0.2); }, dress,
});
/** Sterne in der Leere rund um die Türme, an festen Stellen */
const STARS = [[30, 60, 1], [14, 78, 0.7], [62, 62, 1.1], [78, 80, 0.8], [40, 94, 0.9], [66, 100, 0.7], [90, 12, 1], [122, 16, 0.8], [140, 20, 0.7], [70, 10, 0.7], [130, 66, 1], [20, 100, 0.7]] as const;
const telescope: Drawn = {
  look: {
    land: SOLID.void, half: 2.8, way: G.tile, trail: G.corrupted, rail: 1,
    scape(c) { for (const [x, z, k] of STARS) mass(c, star(5, 2.6 * k, 1 * k, x), { x, z }, 4, SOLID.cliff, 0.1); },
    props(c) { for (const [x, z, k] of STARS) { plant(c, 'crystal_blue', x, z, x, { scale: 0.7 * k, ...DARK }); if (k >= 0.9) c.light(x, z, '#cfe0ff', 12, 9, 1, 0.3); } },
  },
  rooms: {
    S: dome('Brücke der Sterngucker', 9.4, -0.8, (d) => { d.put('banner', -3.4, -6.8, 0.2); d.put('garden_bench', 0, -6.6, 0); d.put('brass_lamp', 3, -6.4); d.put('crate', -7, -1.4, 0.4); }),
    A: dome('Halle des hängenden Rohrs', 13, 1.57, (d) => { d.put('mast', 0, -9.4, 0, { ...TALL, scale: 1.1 }); for (const k of [-1, 1]) d.put('gearwork', k * 4.6, -8.8, -k * 0.2, { ...TALL, scale: 1.3, variant: k > 0 ? 1 : 0 }); d.put('chain_link', -8.6, -6, 0.6, { ...TALL, scale: 1.2 }); d.put('drafting_table', 8.4, -5.6, -0.6); d.put('mooring', -10.6, -1.4, 0.8); d.put('brass_lamp', 10.4, -2); }, { mark: [0, -4.6], ground: G.wood }),
    F: dome('Die Rechenstube', 9.4, 1.8, (d) => { d.put('chalk_wall', -1.6, -6.8, 0, { ...TALL, scale: 1.1 }); d.put('drafting_table', 3.4, -5.6, -0.3); d.put('book_pile', -5.4, -4.6); d.put('candles', 5.6, -4.2); d.put('book_pile', -6.8, -1.8, 1); }, { ground: G.tile }),
    B: dome('Die Linsenwerkstatt', 13, 0.6, (d) => { d.put('glass_kiln', -6.4, -7.4, 0.4, { ...TALL, scale: 0.95 }); d.put('bellows', -3, -8.8, 0.1); d.put('glass_orbs', 2, -9.2, 0, { ...TALL, scale: 1.1 }); d.put('blind_mirror', 6, -8, -0.3, { ...TALL, scale: 1.2 }); d.put('table', 9.4, -4.6, -0.7); d.put('glass_orbs', 10.6, -0.8, -1.3); d.put('brass_lamp', -9.8, -3); }, { mark: [0, -4.4] }),
    C: dome('Das Kartenzimmer', 9.4, 0, (d) => { d.put('archive_shelf', -5, -5.4, 0.4, TALL); d.put('archive_shelf', -1.6, -6.8, 0, TALL); d.put('table', 3, -5.6, -0.1); d.put('candles', 4.6, -5.2); d.put('book_pile', 6.6, -3); }, { ground: G.wood, line: G.moss }),
    // Das Dach fehlt, ein halber Stern im Boden zeigt noch nach Norden
    D: dome('Turm ohne Dach', 13, 0.4, (d) => { for (const k of [-1, 1]) d.put('pillar_broken', k * 6.6, -8, k, { ...TALL, scale: 1.3 }); d.put('plinth', 0, -8.4, 0, { ...TALL, scale: 1.5 }); d.put('sundial', -3.6, -7.4); d.put('wall_ruin', -10, -4, 0.8, TALL); d.put('rubble', 10, -2.6); d.put('brass_lamp', 3.4, -8.6); d.put('log', -9.4, 3.6, 0.8, { scale: 0.9 }); }, { mark: [0, -4.4], floor(d) { d.on(G.tile, star(8, 5.4, 2, Math.PI)); d.on(G.corrupted, star(4, 4, 1.2, Math.PI)); } }),
    E: dome('Die große Kuppel', 13.4, -0.5, (d) => { d.arc('pillar', 6, 11.6, 1.95, 4.33, { ...TALL, scale: 1.2 }); d.put('plinth', 0, -8.4, 0, { ...TALL, scale: 1.7 }); for (const k of [-1, 1]) { d.put('gearwork', k * 5, -8.4, -k * 0.2, { ...TALL, scale: 1.2, variant: k > 0 ? 1 : 0 }); d.put('brass_lamp', k * 2.4, -8.2, 0, k > 0 ? DARK : {}); } }, { ground: G.tile, line: G.path }),
  },
};

// ------------------------------------------------------------ Drei wollen nicht mehr
/** Eishöhle: unruhiger Rand, Reif am Saum, dazwischen Löcher zum schwarzen Schmelzwasser */
const frost = (name: string, w: number, h: number, holes: [number, number, number][], dress: (d: Deck) => void, o: Partial<DeckSpec> = {}) => deck(name, {
  form: oval(w, h), ground: G.ash, rough: 1.4, ...o, floor(d) { d.on(G.tile, pill(w * 0.66, h * 0.44, 0.3), 1.6); o.floor?.(d); for (const [x, z, r] of holes) { d.on(G.shallow, disc(r + 0.9, x, z), 0.8); d.gap(disc(r, x, z), SOLID.water, 0.6); } }, dress,
});
const spires = (d: Deck, l: readonly (readonly [number, number, number])[]) => { l.forEach(([x, z, k], i) => d.put('ice_spire', x, z, x, { ...TALL, scale: k, ...(i % 2 ? DARK : {}) })); };
const novices: Drawn = {
  look: {
    land: SOLID.water, half: 3, way: G.ash, trail: G.shallow,
    // Schollen im dunklen Schmelzwasser
    scape(c) { for (const [x, z, r] of [[84, 78, 6], [104, 88, 7], [74, 14, 5], [116, 12, 4], [58, 60, 5], [10, 24, 4]] as const) mass(c, join(oval(r, r * 0.7), at(oval(r * 0.6, r * 0.5), r * 0.7, r * 0.3)), { x, z }, r * 2, SOLID.cliff, 1.4); },
    props(c) { for (const [x, z, k] of [[84, 78, 1.8], [104, 88, 2.2], [74, 14, 1.5], [58, 60, 1.4]] as const) { plant(c, 'ice_spire', x, z, x, { scale: k }); c.light(x, z + 1, '#9fd8ff', 12, 11, 1.4); } },
    wayside(s, _l, i, side, half) { if (i % 2 === (side > 0 ? 1 : 0)) s.put(i % 4 < 2 ? 'snow_drift' : 'lantern', side * (half - 0.2), 0, side, i % 4 < 2 ? { ...FLAT, scale: 0.7 } : DARK); },
  },
  rooms: {
    S: frost('Rutsche in den Eiskeller', 10, 8, [[4.6, -1, 1.9]], (d) => { d.put('stairs', -3, -5.4, 0.1, { ...TALL, scale: 1.2, collide: 1.3 }); d.put('sled', 0.6, -5.6, -0.3); d.put('lantern', -6, -3.6); spires(d, [[4.6, -5, 1.5], [6.8, -3.8, 1]]); }),
    A: frost('Halle der Eisblöcke', 14, 10.4, [[-6, 5.4, 2.1]], (d) => { spires(d, [[-9, -5, 1.6], [-5.6, -7.4, 2.1], [-1.6, -8.6, 1.4], [6.4, -7.4, 2], [10.4, -4, 1.6]]); d.put('crane', 2.4, -8, 0, { ...TALL, scale: 0.95 }); d.set(11, 0, -1.3, ...stores); d.put('snow_drift', -11.4, 0, 0, FLAT); }, { mark: [0, -4.2] }),
    F: frost('Der Frostgang', 11, 7.6, [[-3, 4.4, 1.9]], (d) => { d.put('frozen_traveler', -4, -5, 0.2, TALL); d.put('frozen_traveler', 1, -5.8, 0, { ...TALL, variant: 1 }); d.put('lantern', -1.4, -5.6); spires(d, [[6, -4.6, 1.6], [-8, -2.4, 1.3]]); }),
    B: frost('Die Zapfenhöhle', 13.4, 10, [[7, 4.4, 2]], (d) => { spires(d, [[-9.6, -4, 1.3], [-6, -6.8, 2], [-2.6, -8.2, 1.4], [2.8, -8.2, 2.2], [6.8, -6.4, 1.5], [10, -3, 1.2]]); d.put('crystal_blue', 0, -7.8, 0, { ...TALL, scale: 1.6 }); d.put('bones', -5.6, 4.6); }, { mark: [0, -4] }),
    // Mitten im Eis hat jemand einen Brunnen aufgestellt; er ist beim Springen erstarrt
    C: frost('Die kälteste Kammer', 13.4, 10, [[-6.6, 4.6, 2.1], [7.4, 4.8, 1.9]], (d) => { d.put('frozen_fountain', 0, -7.4, 0, { ...TALL, scale: 0.95 }); spires(d, [[-7, -6, 2], [6.6, -6.4, 2.1], [10, -3, 1.4]]); d.put('frozen_traveler', -10, -2, 0.9, TALL); d.put('candles', 3.4, -7); }, { mark: [0, -3.8] }),
    // Der Eisblock rutscht quer durch: Die Mitte bleibt leer
    E: deck('Die Laderampe', { form: box(13, 9.4, 0, 0, 0, 3), ground: G.ash, rough: 0.4, floor(d) { d.on(G.tile, box(13, 2.4), 0.4); d.on(G.shallow, box(10, 0.6), 0.5); d.on(G.wood, box(6, 2, 0, -6.6)); d.gap(box(2, 1.8, 7, 6.4), SOLID.water, 0.3); }, dress(d) { d.put('sledge', -5, -6.4, 0.1, { ...TALL, scale: 1.1 }); d.put('crane', 1, -7.6, 0, { ...TALL, scale: 1.05 }); d.set(5.4, -6.6, -0.1, ...stores); spires(d, [[-9.6, -5, 1.7], [9.6, -5, 1.6]]); d.put('lantern', -1.8, -7); } }),
    L: frost('Das Fischlager', 9.6, 7.8, [[4.4, 3.4, 1.9]], (d) => { d.put('fish_rack', -4, -5, 0.1, TALL); d.put('fish_rack', 0.6, -5.6, 0, TALL); d.put('net_rack', 5, -4.6, -0.3, TALL); d.file('barrel', 2, -7.2, -2.2, -7.6, -0.4); }),
  },
};

// ------------------------------------------------------------ Die falsche Talla
/** Vorhang: dicht an dicht hängende Banner */
const curtain = (d: Deck, z: number, from: number, to: number, step = 2) => { for (let x = from; x <= to + 0.01; x += step) d.put('banner', x, z, 0, { ...TALL, variant: 1, scale: 1.25 }, true); };
/** Falltür: Rahmen aus Dielen um den Schacht der Unterbühne */
const trap = (d: Deck, x: number, z: number, w = 1.9, h = 1.8) => { d.on(G.dirt, box(w + 0.6, h + 0.6, x, z)); d.gap(box(w, h, x, z), SOLID.void, 0.05); };
const puppets: Drawn = {
  look: { land: SOLID.wall, half: 3.2, way: G.wood, trail: G.corrupted, scape(c, p) { hang(c, p, SOLID.wall); }, wayside(s, _l, i, side, half) { if (i % 2 === 0) s.put(side > 0 ? 'banner' : 'candles', side * (half - 0.4), 0, side * -Math.PI / 2, i % 4 ? DARK : {}); } },
  rooms: {
    S: deck('Das Kassenhäuschen', { form: box(9.4, 8, 0, 0, 0, 2), ground: G.tile, floor(d) { d.on(G.moss, pill(8, 1.7, -0.3)); }, dress(d) { d.put('table', -3, -4.8, 0); d.put('candles', -1.4, -5); d.put('chalk_wall', 1.4, -5.4, 0, TALL); d.put('banner', -5.6, -5); d.put('banner', 4.6, -5); } }),
    // Vier Falltüren, eine steht offen
    A: deck('Die Probebühne', { form: box(13.4, 10.8), ground: G.wood, mark: [0, -4], floor(d) { for (let x = -11; x < 13; x += 2.6) d.on(G.dirt, box(0.09, 9.4, x, 0)); for (const [x, z] of [[-6.4, -2.4], [6.4, -2.4], [-6.4, 5]] as const) { d.on(G.dirt, box(1.8, 1.7, x, z)); d.on(G.ash, box(1.4, 1.3, x, z)); } trap(d, 6.8, 5.6); }, dress(d) { curtain(d, -8.6, -11, -3); curtain(d, -8.6, 3, 11); d.put('blind_mirror', 0, -8.4, 0, { ...TALL, scale: 1.3 }); d.put('statue', -10.4, -4.4, 0.7, { ...TALL, scale: 1.1 }); d.put('statue', 10.4, -4.4, -0.7, { ...TALL, scale: 1.1, variant: 1 }); d.put('candles', -2.4, -7.6); } }),
    B: deck('Das Schminkzimmer', { form: box(10, 8.4), ground: G.moss, floor(d) { d.on(G.wood, box(8, 1.6, 0, -4.6)); d.gap(box(1.9, 1.8, -5.8, 3.6), SOLID.void, 0.3); }, dress(d) { for (const x of [-5, -1.4, 2.2]) d.put('blind_mirror', x, -5.8, 0, { ...TALL, scale: 1.05 }); d.put('pelt_rack', 6.4, -5.2, -0.3, TALL); d.put('table', -7.8, -2, 1.3); d.put('candles', -3.2, -5.4); d.put('candles', 0.4, -5.4, 0, DARK); } }),
    // Halbfertige Puppen in einer Reihe, die letzte ist zerbrochen
    C: deck('Die Puppenwerkstatt', { form: box(13.4, 10.8, 0, 0, 0, 2), ground: G.dirt, mark: [0, -4], floor(d) { d.on(G.wood, box(9, 6.4)); d.on(G.corrupted, disc(3.4, 0, -4), 0.8); trap(d, -6.6, 5.6); }, dress(d) { for (const [x, v] of [[-9, 0], [-5.4, 1], [-1.8, 2], [1.8, 0]] as const) d.put('statue', x, -7.6, 0, { ...TALL, scale: 1.1, variant: v }); d.put('statue_broken', 5.6, -7.2, -0.2, { scale: 1.1 }); d.put('table', 9, -5.4, -0.5); d.put('cloth_line', -11, -2, 1.3, { ...TALL, scale: 0.9 }); d.set(10.8, 0.4, -1.4, ...stores); } }),
    // Hinten der Vorhang und zwei Riesen; vorn führt die Versenkung in die Tiefe, dahinter die Bänke
    X: deck('Die große Bühne', { form: join(box(17, 8, 0, -4.4, 0, 2), disc(15.4, 0, -0.6)), ground: G.moss, mark: [0, -4.4], floor(d) { d.on(G.wood, box(14.4, 7, 0, -4.4)); for (let x = -13; x <= 13; x += 2.6) d.on(G.dirt, box(0.09, 7, x, -4.4)); d.on(G.path, minus(disc(5.8, 0, -3), disc(4.3, 0, -3))); trap(d, -8.4, -4.4, 2.2, 1.8); trap(d, 8.4, -4.4, 2.2, 1.8); d.on(G.stone, box(14, 0.45, 0, 2.8)); }, dress(d) { curtain(d, -11, -11, -7.4, 1.8); curtain(d, -11, 7.4, 11, 1.8); d.put('stage_arch', 0, -9.6, 0, { ...TALL, scale: 1.5, variant: 0 }, true); for (const k of [-1, 1]) { d.put('statue_giant', k * 8.6, -9.4, -k * 0.2, { ...TALL, scale: 0.9, variant: k > 0 ? 1 : 0 }); d.put('brazier', k * 12, -7.6, 0, k > 0 ? DARK : {}); for (const x of [6, 9.4]) d.put('garden_bench', k * x, 7, Math.PI, { variant: x > 7 ? 1 : 0 }); } d.put('candles', -3, 2.6); d.put('candles', 3, 2.6, 0, DARK); } }),
    R: deck('Garderobe der Zuschauer', { form: box(9.4, 8), ground: G.wood, floor(d) { d.on(G.moss, disc(4)); }, dress(d) { d.file('pelt_rack', 3, -5.4, -5.2, 2.4, -5.2, 0, TALL); d.put('blind_mirror', 6, -4.6, -0.4, TALL); d.put('table', -7.2, -1.4, 1.4); d.put('candles', 7.4, -1.6); } }),
  },
};
// ------------------------------------------------------------ Der Spiegelsaal: Jeder Raum ist links heil und rechts zerbrochen
/** Prunkzimmer: rechts wiederholt sich die linke Seite, nur kaputt; das Loch rechts liegt dort, wo links ein Spiegel im Boden glänzt */
const salon = (name: string, w: number, h: number, dress: (d: Deck) => void, o: Partial<DeckSpec> & { pane?: [number, number] } = {}) => { const [px, pz] = o.pane ?? [w * 0.58, h * 0.52]; return deck(name, {
  form: box(w, h, 0, 0, 0, 2), ground: G.tile, ...o,
  floor(d) { d.on(G.corrupted, box(w / 2, h, w / 2, 0)); d.on(G.moss, box(1.5, h)); d.on(G.path, box(2.4, 2.2, -px, pz)); d.on(G.shallow, box(1.9, 1.7, -px, pz)); d.gap(box(1.9, 1.8, px, pz), SOLID.void, 0.4); o.floor?.(d); },
  dress(d) { for (let x = 3; x < w - 1.4; x += 3.4) { d.put('blind_mirror', -x, -h + 1.4, 0, { ...TALL, scale: 1.1 }); d.put('blind_mirror', x, -h + 1.4, 0, { ...TALL, scale: 1.1, variant: 1 }); } dress(d); },
}); };
const mirrors: Drawn = {
  look: { land: SOLID.wall, half: 3.4, way: G.tile, trail: G.corrupted, scape(c, p) { hang(c, p, SOLID.wall); }, wayside(s, _l, i, side, half) { if (i % 2 === 0) s.put(side > 0 ? 'blind_mirror' : 'candle_wall', side * (half - 0.4), 0, side * -Math.PI / 2, i % 4 ? DARK : {}); } },
  rooms: {
    S: salon('Vorzimmer der Eitelkeit', 9.4, 7.6, (d) => { d.put('garden_bench', -7, -2, 1.2); d.put('garden_bench', 7, -2, -1.2); d.put('candles', 0, -6); }, { pane: [5.6, 2.6] }),
    A: salon('Kabinett der hundert Bilder', 13, 9.8, (d) => { d.put('statue', -10.6, -4.6, 0.7, { ...TALL, scale: 1.25 }); d.put('statue_broken', 10.6, -4.6, -0.7, { scale: 1.2 }); d.put('urn', -11, -1); d.put('rubble', 11, -1, 0, { scale: 0.8 }); d.put('candles', -1.6, -8); d.put('candles', 1.6, -8, 0, DARK); }, { mark: [0, -4] }),
    B: salon('Das Puderzimmer', 9.6, 7.8, (d) => { d.put('table', -7, -3, 1); d.put('table', 7, -3, -1); d.put('bath_tub', 0, -6, 0); d.put('candles', -7.4, -0.4); }, { pane: [5.4, -0.4], floor(d) { d.on(G.shallow, disc(1.8, 0, -4.6), 0.4); } }),
    C: salon('Galerie der Drehspiegel', 13, 9.8, (d) => { d.put('gearwork', -10.4, -4.4, 0.8, { ...TALL, scale: 1.1 }); d.put('gearwork', 10.4, -4.4, -0.8, { ...TALL, scale: 1.1, variant: 1 }); d.put('candles', 0, -8.4); d.put('chain_link', -11, 0, 1.2); d.put('crate', 11, -0.6, 0.4); }, { mark: [0, -4] }),
    D: salon('Kammer der blinden Spiegel', 9.6, 7.6, (d) => { d.put('cloth_line', -7.4, -2.4, 0.9, { ...TALL, scale: 0.8 }); d.put('rubble', 7.4, -2.4); d.put('candles', 0, -6); }, { pane: [5.4, 3.6] }),
    // Zwei halbe Säle, die nicht mehr zusammenpassen; in der Mitte bleibt Platz für den Tanz des Lichts
    E: deck('Der große Tanzsaal', { form: join(at(ngon(8, 13.6, 0.39), -1.4, -0.6), at(ngon(8, 13.6, 0.39), 1.4, 0.6)), ground: G.tile, mark: [0, -5], floor(d) { const right = (f: ReturnType<typeof disc>) => (x: number, z: number) => Math.max(f(x, z), -x); d.on(G.corrupted, right(disc(30))); d.on(G.corrupted, (x, z) => Math.max(minus(disc(9), disc(7.8))(x, z), x)); d.on(G.tile, right(minus(disc(9, 0, 1), disc(7.8, 0, 1)))); d.on(G.path, minus(disc(5.8), disc(4.3))); d.gap(box(2, 1.8, 8.6, 4), SOLID.void, 0.4); d.light(0, -4, '#ffe2a8', 24, 16, 3); }, dress(d) { for (const [x, z, t] of [[3.4, -10, 0], [7.4, -8, 0.5], [10.4, -4.6, 0.9]] as const) { d.put('blind_mirror', -x, z, t, { ...TALL, scale: 1.3 }); d.put('blind_mirror', x, z, -t, { ...TALL, scale: 1.3, variant: 1 }); } d.put('pillar', -5.4, -9.2, 0, { ...TALL, scale: 1.2 }); d.put('pillar_broken', 5.4, -9.2, 0, { ...TALL, scale: 1.2 }); d.put('candles', -1.4, -9.6); d.put('candles', 1.4, -9.6, 0, DARK); d.put('long_table', -11, 1.4, 1.5); d.put('garden_bench', 11.4, 0.4, -1.4); } }),
    L: salon('Werkstatt des Spiegelmachers', 9, 7.2, (d) => { d.put('glass_kiln', 0, -5.4, 0, { ...TALL, scale: 0.85 }); d.put('drafting_table', -7, -2, 1); d.put('glass_orbs', 7, -2, -1, { scale: 0.9 }); }, { pane: [5, 3.2] }),
  },
};
export const FREE_4: Record<string, Drawn> = { q_cit_telescope: telescope, q_cit_novices: novices, q_cit_puppets: puppets, q_cit_mirrors: mirrors };
