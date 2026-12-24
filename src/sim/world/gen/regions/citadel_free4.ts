/** Räume der freien Aufträge, vierter Teil: Sternwarte, Eiskeller, Schlosstheater, Spiegelsaal. Nur Böden des Grundspiels, siehe Teil drei. */
import { exact } from '../../../../core/exact';
import { TAU } from '../../../../core/math';
import { tone } from './citadel_scenes';
import { G, SOLID, at, box, hall, join, mass, oval, plant, star, type Drawn, type Hall } from './citadel_halls';

const DARK = { light: false } as const, FLAT = { collide: 0 } as const;

// ------------------------------------------------------------ Ein Fernrohr für Ysolde
/** Turmzimmer der Sternwarte: rund, mit Umlaufbahnen im Boden, auf denen kleine Planeten liegen */
const dome = (name: string, r: number, dress: (h: Hall) => void, o: { mark?: [number, number, number?]; rings?: number[]; ground?: number; line?: number; floor?(h: Hall): void } = {}) => hall(name, r, r, {
  ground: o.ground ?? G.stone, form: () => oval(r, r), ...(o.mark ? { mark: o.mark } : {}),
  floor(h) { (o.rings ?? [r * 0.42, r * 0.7]).forEach((q, i) => { h.hoop(o.line ?? G.corrupted, q, 0.6); const a = 0.9 + i * 2.3; h.disc(o.line ?? G.corrupted, 1.5 + i * 0.4, exact.sin(a) * q, exact.cos(a) * q); }); o.floor?.(h); }, dress,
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
    S: dome('Brücke der Sterngucker', 9, (h) => { h.put('brass_lamp', -4.4, -5.4); h.put('garden_bench', 1.4, -6.6, -0.1); h.put('banner', 5.4, -5.4, -0.4); h.put('crate', -6.6, 1, 0.4); }),
    A: dome('Halle des hängenden Rohrs', 13, (h) => { h.put('gearwork', -7, -8.2, 0.7, { scale: 1.3 }); h.put('chain_link', -10.4, -3, 1.2); h.put('mast', 6.6, -8.4, -0.4, { scale: 0.9 }); h.put('drafting_table', 9.8, -3.6, -1.1); h.put('crate', 9.4, 4.4, 0.4); h.put('brass_lamp', 2.6, -10.4); h.put('mooring', -9.4, 3.6, 0); }, { mark: [-0.8, -6.8, 0], ground: G.wood, line: G.stone, rings: [4, 8.6] }),
    F: dome('Die Rechenstube', 9, (h) => { h.put('chalk_wall', -2.4, -6.6, 0.2); h.put('drafting_table', 3.4, -5.8, -0.4); h.put('book_pile', -6.2, -1.6); h.put('candles', 6, -2); }, { ground: G.tile, rings: [2.4, 5] }),
    B: dome('Die Linsenwerkstatt', 13, (h) => { h.put('glass_kiln', -7.4, -7.4, 0.7, { scale: 0.8 }); h.put('glass_orbs', 5.4, -9.2, -0.4); h.put('glass_orbs', 10, -3, -1.2, { scale: 0.9 }); h.put('blind_mirror', -10.8, 0.8, 1.5); h.put('table', 8.4, 6, -2.2); h.put('bellows', -2.4, -10.4, 0.2); h.put('brass_lamp', 2, -10.6); }, { mark: [1, -6.6, 0], ground: G.dirt, line: G.tile, rings: [3.4, 6.4, 9.4] }),
    C: dome('Das Kartenzimmer', 9, (h) => { h.put('archive_shelf', -4.6, -5.6, 0.6); h.put('archive_shelf', -7, -2, 1.2); h.put('table', 3, -5.6, -0.3); h.put('candles', 1, -6.6); h.put('book_pile', 6.4, 1.4); }, { ground: G.wood, line: G.moss, rings: [4.6] }),
    // Ein halber Stern im Boden, das Dach fehlt
    D: dome('Turm ohne Dach', 13, (h) => { h.put('pillar_broken', -8.6, -7, 0.4, { scale: 1.2 }); h.put('pillar_broken', 8.8, -6.6, 1.2, { scale: 1.1 }); h.put('wall_ruin', -10.6, 0, 1.5); h.put('sundial', -4.6, -9.6); h.put('rubble', 9.4, 5, 0); h.put('log', -7.4, 7.4, 0.8, { scale: 0.9 }); h.put('brass_lamp', 5, -9.8); }, { mark: [0.4, -6.4, 0], ground: G.ash, line: G.tile, rings: [9.6], floor(h) { tone(h.x, (x, z) => star(8, 8, 3.4, 0)(x - h.x.room.x, z - h.x.room.z), G.tile); } }),
    E: dome('Die große Kuppel', 14, (h) => { h.ring((i) => (i > 1 && i < 7 ? 'pillar' : null), 12, 12, { off: Math.PI * 0.55, scale: 1.1 }); h.put('plinth', 0, -8.6, 0, { scale: 1.6 }); h.put('gearwork', -7.4, -7.6, 0.8, { scale: 1.2 }); h.put('gearwork', 7.4, -7.6, -0.8, { scale: 1.2, variant: 1 }); h.put('brass_lamp', -3, -10.8); h.put('brass_lamp', 3.4, -10.8, 0, DARK); h.put('banner', 10.6, -2, -1.2); }, { ground: G.tile, rings: [], floor(h) { h.disc(G.corrupted, 10); h.hoop(G.tile, 8.4, 0.35); h.light(0, -3, '#cfe0ff', 20, 15, 5); } }),
  },
};

// ------------------------------------------------------------ Drei wollen nicht mehr
/** Eishöhle: unruhiger Rand, Reif am Saum, in der Mitte Platten und Schmelzwasser */
const frost = (name: string, w: number, d: number, dress: (h: Hall) => void, o: { mark?: [number, number, number?]; form?: Parameters<typeof hall>[3]['form'] } = {}) => hall(name, w, d, { ground: G.ash, rough: 1.4, form: o.form ?? (() => oval(w, d)), ...(o.mark ? { mark: o.mark } : {}), floor(h) { h.disc(G.tile, Math.min(w, d) * 0.6, 0.6, 1, 1.6); const k = Math.min(w, d); h.disc(G.shallow, k * 0.2, -k * 0.4, k * 0.34, 1.6); h.disc(G.shallow, k * 0.15, k * 0.42, -k * 0.16, 1.2); h.disc(G.shallow, k * 0.11, k * 0.1, k * 0.5, 1); }, dress });
const novices: Drawn = {
  look: {
    land: SOLID.water, half: 3, way: G.ash, trail: G.shallow,
    // Schollen im dunklen Schmelzwasser
    scape(c) { for (const [x, z, r] of [[84, 78, 6], [104, 88, 7], [74, 14, 5], [116, 12, 4], [58, 60, 5], [10, 24, 4]] as const) mass(c, join(oval(r, r * 0.7), at(oval(r * 0.6, r * 0.5), r * 0.7, r * 0.3)), { x, z }, r * 2, SOLID.cliff, 1.4); },
    props(c) { for (const [x, z, k] of [[84, 78, 1.8], [104, 88, 2.2], [74, 14, 1.5], [58, 60, 1.4]] as const) { plant(c, 'ice_spire', x, z, x, { scale: k }); c.light(x, z + 1, '#9fd8ff', 12, 11, 1.4); } },
    wayside(s, _l, i, side, half) { if (i % 2 === (side > 0 ? 1 : 0)) s.put(i % 4 < 2 ? 'snow_drift' : 'lantern', side * (half - 0.2), 0, side, i % 4 < 2 ? { ...FLAT, scale: 0.7 } : DARK); },
  },
  rooms: {
    S: frost('Rutsche in den Eiskeller', 10, 9, (h) => { h.put('stairs', -4.4, -5.4, 0.5, { collide: 1.2 }); h.put('sled', 3.6, -6, -0.4); h.put('lantern', 0, -7); h.put('snow_drift', 6.4, 2, 0, FLAT); }),
    A: frost('Halle der Eisblöcke', 15, 13.5, (h) => { for (const [x, z, k] of [[-10, -6, 1.6], [-7, -9.4, 1.9], [6.8, -9.6, 1.7], [11, -4, 1.5]] as const) h.put('ice_spire', x, z, x, { scale: k }); h.put('chain_link', -11.4, 0, 1.3); h.put('crane', 3, -11, -0.2); h.put('sacks', 10.6, 4.4, 0.6); h.put('snow_drift', -8.8, 7, 0, FLAT); }, { mark: [-1.4, -7, 0] }),
    F: frost('Der Frostgang', 10, 8.5, (h) => { h.put('frozen_traveler', -3.6, -5.6, 0.3); h.put('frozen_traveler', 4.4, -5.6, -0.3, { variant: 1 }); h.put('lantern', 0.6, -6.4); h.put('snow_drift', 6.6, 3, 0, FLAT); }),
    B: frost('Die Zapfenhöhle', 14, 13, (h) => { for (const [x, z, k] of [[-10, -5.6, 1.3], [-6, -9.6, 1.8], [-3.6, -11, 1.2], [7.4, -8.6, 1.6], [10.6, -3, 1.1]] as const) h.put('ice_spire', x, z, x, { scale: k }); h.put('crystal_blue', -11, 3.4, 0, { scale: 1.3 }); h.put('crystal_blue', 9.6, 5.6, 0, { scale: 1.1 }); h.put('bones', 5, 6.6); }, { mark: [2, -7, 0], form: () => star(6, 15.5, 11.5, 0.3) }),
    C: frost('Die kälteste Kammer', 13.5, 13, (h) => { h.put('frozen_fountain', -7.8, -7, 0.5, { scale: 0.8 }); h.put('ice_spire', 7.6, -8.6, 0, { scale: 1.9 }); h.put('ice_spire', 10.4, -4.4, 1, { scale: 1.3 }); h.put('frozen_traveler', -10.4, 0.6, 1.3); h.put('snow_drift', 7.4, 6.4, 0, FLAT); h.put('candles', 4.4, -10.4); }, { mark: [0, -7, 0] }),
    // Der Eisblock rutscht quer durch: Die Mitte bleibt leer
    E: hall('Die Laderampe', 14, 12, { ground: G.ash, cut: 3, floor(h) { h.rug(G.tile, 14, 2.6, 0, 0, 0.4); h.rug(G.shallow, 11, 0.7, 0, 0, 0.5); h.rug(G.wood, 5, 3, 0, 9.6); }, dress(h) { h.put('sledge', -8, -8, 0.6); h.put('crane', 1.4, -9.6, 0); h.put('ice_spire', 9.4, -7.4, 0, { scale: 1.4 }); h.put('crate', 5.4, -9.4, 0.3); h.put('lantern', -3.4, -9.8); h.put('barrel', -10.6, 6.6); h.put('sacks', 10.4, 7.4, 0.5); } }),
    L: frost('Das Fischlager', 9.5, 8.5, (h) => { h.put('fish_rack', -4.4, -5.2, 0.2); h.put('fish_rack', 1.4, -6, 0); h.put('barrel', 5.6, -3.6); h.put('barrel', 6, -2, 1); h.put('net_rack', -6, 2.4, 1.3); }),
  },
};

// ------------------------------------------------------------ Die falsche Talla
/** Vorhang: dicht an dicht hängende Banner */
const curtain = (h: Hall, z: number, from: number, to: number, step = 2.2) => { for (let x = from; x <= to + 0.01; x += step) h.put('banner', x, z, 0, { variant: 1, scale: 1.15 }, true); };
const puppets: Drawn = {
  look: { land: SOLID.wall, half: 3.2, way: G.wood, trail: G.corrupted, wayside(s, _l, i, side, half) { if (i % 2 === 0) s.put(side > 0 ? 'banner' : 'candles', side * (half - 0.4), 0, side * -Math.PI / 2, i % 4 ? DARK : {}); } },
  rooms: {
    S: hall('Das Kassenhäuschen', 8, 8, { ground: G.tile, cut: 2, floor(h) { h.rug(G.corrupted, 2, 8); }, dress(h) { h.put('table', -4, -4.8, 0.2); h.put('candles', -2, -5.8); h.put('chalk_wall', 3.6, -6.2, -0.1); h.put('banner', 6.2, -3.4, -0.6); } }),
    // Vier Falltüren im Boden als dunkle Quadrate
    A: hall('Die Probebühne', 13.5, 12.5, { ground: G.wood, mark: [0, -5, 0], floor(h) { h.stripes(G.dirt, 'x', 3, 0.14); for (const [x, z] of [[-6, -3], [6, -3], [-6, 5], [6, 5]] as const) { h.rug(G.stone, 1.9, 1.9, x, z); h.rug(G.ash, 1.4, 1.4, x, z); } }, dress(h) { curtain(h, -11.2, -10, -3.4); curtain(h, -11.2, 3.4, 10); h.put('blind_mirror', -11.6, -3, 1.4); h.put('mast', 11, -7.4, 0, { scale: 0.9 }); h.put('garden_bench', -10.4, 8.4, 2); h.put('crate', 11, 3, 0.4); h.put('candles', 0, -11); } }),
    B: hall('Das Schminkzimmer', 9.5, 9, { ground: G.moss, floor(h) { h.rug(G.wood, 7, 2, 0, -5.4); }, dress(h) { for (const x of [-5.6, -1, 3.6]) h.put('blind_mirror', x, -7, 0, { scale: 0.95 }); h.put('pelt_rack', -7.4, -1, 1.5); h.put('table', 6.6, -3.4, -1.3); h.put('candles', 6.6, -1); } }),
    C: hall('Die Puppenwerkstatt', 13.5, 13, { ground: G.dirt, cut: 2, mark: [0, -6, 0], floor(h) { h.rug(G.wood, 10, 9); h.disc(G.corrupted, 4.4, 0, 0, 0.8); }, dress(h) { for (const x of [-9, -4.6, 4.6, 9]) h.put('statue', x, -11, 0, { scale: 0.85, variant: Math.abs(Math.round(x)) % 3 }); h.put('cloth_line', -11.4, -3, 1.5); h.put('table', 10.8, -4, -1.4); h.put('crate', 10.8, 1, 0.4); h.put('crate', 11, 2.8, 1, { scale: 0.8 }); h.put('chain_pillar', -10.8, 6, 1); h.put('candles', 1.6, -11.2); h.put('statue_broken', 8.6, 8.4, 1); } }),
    // Hinten die Bühne mit Vorhang und zwei Riesen, vorn die Bänke der Zuschauer
    X: hall('Die große Bühne', 21, 18, { ground: G.moss, form: () => join(box(20, 9, 0, -8, 0, 2), at(oval(21, 17), 0, 0)), mark: [0, -5, 0], floor(h) { h.rug(G.wood, 17, 8.4, 0, -7); for (let x = -15; x <= 15; x += 3) h.rug(G.dirt, 0.12, 8.4, x, -7); h.hoop(G.corrupted, 6, 0.45, 0, -4); h.rug(G.stone, 17, 0.5, 0, 1.6); for (let i = 0; i < 7; i++) { const a = (i / 6 - 0.5) * 2.2; h.rug(G.corrupted, 0.6, 0.6, exact.sin(a) * 13, exact.cos(a) * 13); } h.light(0, -5, '#ffd58a', 26, 17, 6); }, dress(h) { curtain(h, -15.4, -15.4, 15.4); for (const x of [-1, 1]) { h.put('statue_giant', x * 16.6, -11, -x * 0.5, { scale: 0.75, variant: x > 0 ? 1 : 0 }); h.put('brazier', x * 11.6, -13); h.put('mast', x * 13.4, -7.4, 0, { scale: 0.9 }); } h.ring((i) => (i % 2 === 0 ? 'garden_bench' : null), 14, 14.4, { off: -TAU / 4 + 0.35 + 0.1 }); h.put('blind_mirror', -8.4, -13, 0.2); h.put('blind_mirror', 8.4, -13, -0.2); } }),
    R: hall('Garderobe der Zuschauer', 8.5, 8.5, { ground: G.wood, floor(h) { h.disc(G.corrupted, 4.6); }, dress(h) { h.row('n', 'pelt_rack', 3.6, 1.4); h.put('table', 5.8, -1, -1.4); h.put('urn', -6, 3.4); h.put('candles', 6, 2); } }),
  },
};
// ------------------------------------------------------------ Der Spiegelsaal
/** Prunkzimmer: Fischgrät aus hellen und dunklen Bahnen, an der Rückwand Spiegel neben Kerzen */
const salon = (name: string, w: number, d: number, dress: (h: Hall) => void, o: { mark?: [number, number, number?]; mirrors?: number; cut?: number } = {}) => hall(name, w, d, {
  ground: G.tile, cut: o.cut ?? 3, ...(o.mark ? { mark: o.mark } : {}), floor(h) { h.stripes(G.corrupted, 'x', 4.4, 0.5); h.rug(G.tile, 2.2, d); },
  dress(h) { const n = o.mirrors ?? 4; for (let i = 0; i < n; i++) { const x = (i - (n - 1) / 2) * ((w * 2 - 6) / n); h.put('blind_mirror', x, -d + 1.6, 0, { variant: i % 2 }); } dress(h); },
});
const mirrors: Drawn = {
  look: { land: SOLID.wall, half: 3.4, way: G.tile, trail: G.corrupted, wayside(s, _l, i, side, half) { if (i % 2 === 0) s.put(side > 0 ? 'blind_mirror' : 'candle_wall', side * (half - 0.4), 0, side * -Math.PI / 2, i % 4 ? DARK : {}); } },
  rooms: {
    S: salon('Vorzimmer der Eitelkeit', 9, 8.6, (h) => { h.put('banner', -6.4, -5, 0.5); h.put('garden_bench', 6, -3.4, -1); h.put('candles', 5.4, 4); }, { mirrors: 2, cut: 2 }),
    A: salon('Kabinett der hundert Bilder', 13.5, 13, (h) => { h.put('statue', -10.6, -4, 0.8, { scale: 1.1 }); h.put('statue', 10.6, -4, -0.8, { scale: 1.1, variant: 1 }); h.put('blind_mirror', -11.4, 3, 1.5); h.put('candles', 9.4, 7.4); h.put('urn', -9.4, 8); }, { mark: [0, -6, 0] }),
    B: salon('Das Puderzimmer', 9.5, 9.5, (h) => { h.put('table', -5.8, -2, 1.2); h.put('garden_bench', 5.6, -2.6, -1.2); h.put('bath_tub', 5, 4.4, -0.6); h.put('candles', -5.6, 3.6); }, { mirrors: 2 }),
    C: salon('Galerie der Drehspiegel', 13, 13, (h) => { h.put('gearwork', -10.2, -4.6, 1.1); h.put('chain_link', 10.4, -4.4, -1.2); h.put('candles', -9, 6.6); h.put('crate', 9.6, 6.4, 0.4); }, { mark: [1, -6, 0], mirrors: 3 }),
    D: salon('Kammer der blinden Spiegel', 9.5, 8.5, (h) => { h.put('rubble', 5.6, 3, 0); h.put('cloth_line', -5.6, 3.4, 1.3, { scale: 0.8 }); h.put('candles', 6.2, -2.4); }, { mirrors: 3 }),
    // Die Mitte bleibt frei: Dort tanzt am Ende das Licht
    E: hall('Der große Tanzsaal', 16.5, 15.5, { ground: G.tile, cut: 5, mark: [0, -8, 0], floor(h) { h.disc(G.corrupted, 11); h.disc(G.tile, 9.4); h.hoop(G.corrupted, 6, 0.5); h.light(0, -4, '#ffe2a8', 24, 16, 3); }, dress(h) { h.ring((i) => (i % 2 ? 'blind_mirror' : 'pillar'), 16, 14, { off: Math.PI }); h.put('long_table', -9.4, 8.4, 0.7); h.put('candles', -7, -10.4); h.put('candles', 7, -10.4, 0, DARK); h.put('banner', -3.6, -13.4); h.put('banner', 3.6, -13.4); } }),
    L: salon('Werkstatt des Spiegelmachers', 8.5, 8.5, (h) => { h.put('glass_kiln', 5, -3.6, -0.6, { scale: 0.75 }); h.put('drafting_table', -5, 1.4, 1.3); h.put('glass_orbs', 4.6, 4, -0.6, { scale: 0.8 }); }, { mirrors: 2, cut: 1 }),
  },
};
export const FREE_4: Record<string, Drawn> = { q_cit_telescope: telescope, q_cit_novices: novices, q_cit_puppets: puppets, q_cit_mirrors: mirrors };
