/** Räume der freien Aufträge, erster Teil: Gewächshäuser, gerissene Kette, Uhrwerkhalle, Kerkertreppe, Festsaal, Außenbastionen, Kreuzgang. */
import { exact } from '../../../../core/exact';
import { TAU } from '../../../../core/math';
import { G, SOLID, at, box, hall, join, mass, minus, ngon, oval, plant, roomOf, type Drawn, type Hall } from './citadel_halls';
import { tone } from './citadel_scenes';

const DARK = { light: false } as const, FLAT = { collide: 0 } as const;

// ------------------------------------------------------------ Saatgut für morgen
/** Glaswände hinten und links, vorn offen; dazwischen Beete */
const glass = (name: string, w: number, d: number, beds: (h: Hall) => void, o: { mark?: [number, number, number?]; soil?: number } = {}) => hall(name, w, d, {
  ground: G.moss, ...(o.mark ? { mark: o.mark } : {}), floor(h) { h.stripes(o.soil ?? G.field, 'x', 5, 1.5, 2.5); h.rug(G.stone, 1.6, d); },
  dress(h) { h.row('n', 'greenhouse_wall', 3.4, 0.8); h.row('w', 'greenhouse_wall', 3.4, 0.8); beds(h); },
});
/** Eine Reihe Bewuchs auf einem Beet, links und rechts vom Mittelweg */
const bed = (h: Hall, kind: Parameters<Hall['put']>[0], z: number, step: number, o: { scale?: number; from?: number } = {}) => { for (const k of [-1, 1]) for (let x = o.from ?? 3.4; x < h.w - 2; x += step) if (!h.x.c.interactables.some((i) => exact.hypot(i.x - h.x.room.x - k * x, i.z - h.x.room.z - z) < i.radius + 1.4) /* an Brutstellen und Lasten ist das Beet zertrampelt */) h.put(kind, k * x, z, h.x.rng.range(-0.2, 0.2), { ...FLAT, variant: Math.round(x) % 3, scale: (o.scale ?? 1) * h.x.rng.range(0.85, 1.1) }, true); };
const seeds: Drawn = {
  look: { land: SOLID.forest, half: 2.6, way: G.dirt, trail: G.wood, wayside(s, _l, i, side, half) { s.put(i % 2 ? 'fern' : 'fence', side * (half - 0.2), 0, Math.PI / 2, i % 2 ? {} : { scale: 0.8 }); } },
  rooms: {
    S: hall('Gartenpforte', 9, 9, { ground: G.dirt, floor(h) { h.rug(G.stone, 2.2, 9); }, dress(h) { h.put('arch', 0, -7.4, 0, { onLane: true }); h.put('well', -5.4, -2.6); h.put('fence', -4.8, -7.4); h.put('fence', 4.8, -7.4); h.put('flower_bed', 5.6, -4.4, 0, FLAT); h.put('barrel', 6.8, 2.4); } }),
    A: glass('Das Weizenhaus', 13, 13, (h) => { for (const z of [-7.5, -2.5, 2.5, 7.5]) bed(h, 'wheat', z, 1.7); h.put('sacks', -8.6, -10.6, 0.3); h.put('haystack', 8.8, -10, 0.4, { scale: 0.8 }); h.put('lantern', 2.4, -10.6); }, { mark: [-3.4, -9.4, 0] }),
    B: glass('Das Bohnenhaus', 13, 13, (h) => { for (const z of [-7.5, 2.5, 7.5]) for (const k of [-1, 1]) for (const x of [4.4, 8.4]) { h.put('fence', k * x, z, 0, { scale: 0.9 }); h.put('vines', k * x, z, 0, { ...FLAT, scale: 0.9 }); } h.put('mushroom_glow', -10.4, 5, 0, { scale: 1.2 }); h.put('table', 8.6, -10.8); h.put('sacks', 5.4, -10.6, 0.4); }, { mark: [-6.4, -4.4, Math.PI / 4], soil: G.corrupted }),
    C: hall('Komposthof', 11, 9, { ground: G.dirt, floor(h) { h.disc(G.moss, 5, 4, 2, 1); }, dress(h) { h.put('haystack', -7, -5.6, 0.5); h.put('haystack', 7.6, -6, 1, { variant: 1, scale: 0.9 }); h.put('cart', -8, 3.4, 1.2); h.put('roots', 4.4, -6.4); h.put('mushroom_glow', 8.8, 4.6); h.put('beehive', 2, -7.2); h.put('barrel', -3.6, -7.4); } }),
    D: glass('Das Tomatenhaus', 13, 13, (h) => { for (const z of [-7.5, -2.5, 2.5, 7.5]) bed(h, 'flower_bed', z, 3.4, { from: 4.6 }); h.put('bath_tub', -10, -10.2, 0.4); h.put('garden_bench', 6.4, -11, 0); h.put('urn', 9.6, -10.6); h.put('lantern', -2.6, -10.8); }, { mark: [3.2, -9.2, 0] }),
    E: hall('Der alte Obstgarten', 13, 12, { ground: G.moss, cut: 4, floor(h) { h.disc(G.stone, 5); h.disc(G.tile, 2.4); }, dress(h) { for (const [x, z] of [[-9, -8], [-3.4, -9.6], [3.8, -9.4], [9.2, -7.4], [-10.4, -1.6], [-9.4, 5.4]] as const) h.put('apple_tree', x, z, x, { variant: Math.abs(Math.round(x)) % 3 }); h.put('garden_bench', 6.6, -4.4, -0.7); h.put('swing', -5.4, -5, 0.6); h.put('flower_bed', 8.6, 4.4, 0.4, FLAT); h.put('lantern', -6.6, 2.4); } }),
  },
};

// ------------------------------------------------------------ Eisen aus der Kette
/** Ein Kettenglied von oben: Oval mit Loch, der Länge nach im Zug der Kette */
const ring = (name: string, len: number, wide: number, dress: (h: Hall) => void, mark?: [number, number, number?], gap?: number) => hall(name, len, len, {
  ground: G.ash, core: gap === undefined ? 4.4 : 3.2, ...(mark ? { mark } : {}), form: () => { const f = at(oval(len, wide), 0, 0, -Math.PI / 4); return gap === undefined ? f : minus(f, at(box(3.2, 5), exact.sin(gap) * len * 0.9, exact.cos(gap) * len * 0.9, gap)); },
  floor(h) { tone(h.x, (x, z) => Math.abs(at(oval(len, wide), h.x.room.x, h.x.room.z, -Math.PI / 4)(x, z) + 2.6) - 0.8, G.stone); h.pit(SOLID.void, at(gap === undefined ? oval(4.3, 3.6) : oval(2.9, 2.5), 0, 0, -Math.PI / 4), 8); h.light(0, 0, '#ffd58a', 18, 11, 0.4); }, dress,
});
const iron: Drawn = {
  look: {
    land: SOLID.void, half: 2.4, way: G.ash, trail: G.stone, hem: G.stone,
    // Weiter draußen treiben abgerissene Glieder
    scape(c) { for (const [x, z, r] of [[112, 40, 7], [40, 112, 8], [134, 76, 5], [76, 134, 5]] as const) mass(c, minus(at(oval(r * 1.5, r), 0, 0, Math.PI / 4), at(oval(r * 0.8, r * 0.4), 0, 0, Math.PI / 4)), { x, z }, r * 2, SOLID.cliff, 0.5); },
    wayside(s, _l, i, side, half) { if (i % 2 === 0) s.put('chain_link', side * (half + 0.2), 0, Math.PI / 2, { inSolid: true, collide: 0, variant: 1, scale: 0.8 }); },
  },
  rooms: {
    S: hall('Gerissenes Ende', 10, 10, { ground: G.ash, form: () => at(join(oval(10, 7), box(4, 3, 7, 0)), 0, 0, -Math.PI / 4), floor(h) { h.disc(G.stone, 4); }, dress(h) { h.put('chain_link', -4.6, -4.2, 0.8, { scale: 1.6, variant: 1 }); h.put('brazier', 1, -5.6); h.put('rubble', -5.4, 2); } }),
    A: ring('Das erste Glied', 16, 12, (h) => { h.put('drop_hammer', -8, -8, 0.8, { scale: 1.1 }); h.put('chain_pillar', 3.4, -9, -0.3); h.put('chain_pillar', -9.4, 2.6, 1.3); h.put('obsidian', 8.6, 6); h.put('bones', 6, 9); }, [-3.4, -8, 0.3]),
    B: hall('Glied auf der Kante', 16, 16, { ground: G.stone, form: () => at(box(17, 5.4, 0, 0, 0, 2), 0, 0, -Math.PI / 4), floor(h) { tone(h.x, at(box(16, 1.2), h.x.room.x, h.x.room.z, -Math.PI / 4), G.ash); }, dress(h) { h.put('chain_link', 2.8, -4.2, 0.8, { scale: 1.2 }); h.put('chain_pillar', -4.4, -10.2, 0.4); h.put('chain_pillar', 10.4, 4.6, -1); h.put('weapon_rack', -10.2, -4.6, 1); h.put('brazier', -4.6, 2.2); } }),
    C: ring('Das glühende Glied', 16, 12, (h) => { h.put('cold_forge', -7.6, -7.4, 0.8); h.put('bellows', -10.2, -4.6, 1.2); h.put('lava_vent', 7.4, 7, 0, { scale: 0.9 }); h.put('lava_vent', 9.2, 2.4, 0, { scale: 0.7 }); h.put('chain_pillar', 5, -7.6, -0.6); h.put('charcoal_kiln', 0.6, -10.4, 0, { scale: 0.8 }); }, [-9, 1.4, 1.4]),
    E: ring('Das aufgebogene Glied', 18, 14, (h) => { h.put('chain_link', -9.8, -9.4, 0.8, { scale: 2, variant: 1 }); h.put('chain_link', 4.6, -10, -0.5, { scale: 1.4 }); h.put('statue_broken', -11.4, 2.4, 1.3); h.put('brazier', -4.4, -11); h.put('brazier', 10, -1.6, 0, DARK); h.put('rubble', 2.6, 11); }, [-5, -8.6, 0.5], Math.PI / 4),
  },
};

// ------------------------------------------------------------ Zwölf nach fünf
const DIAL = { x: 74, z: 74 };
/** Uhrenboden: Ring aus Platten, zwölf Marken, zwei Zeiger auf zwölf nach fünf */
const face = (h: Hall, r: number, lx = 0, lz = 0) => {
  h.disc(G.corrupted, r, lx, lz); h.hoop(G.tile, r, 0.7, lx, lz); h.disc(G.tile, 1.2, lx, lz); const o = h.x.room, cx = o.x + lx, cz = o.z + lz;
  for (let i = 0; i < 12; i++) { const a = (i / 12) * TAU, d = r - 2.2; tone(h.x, box(i % 3 ? 0.55 : 0.95, i % 3 ? 0.8 : 1.5, cx + exact.sin(a) * d, cz - exact.cos(a) * d, -a), G.tile); }
  for (const [deg, len, wide] of [[72, 0.74, 0.65], [156, 0.48, 1]] as const) { const a = (deg / 180) * Math.PI, d = (r * len) / 2; tone(h.x, box(wide, d, cx + exact.sin(a) * d, cz - exact.cos(a) * d, -a), G.tile); }
};
const works = (name: string, w: number, dress: (h: Hall) => void, floor: (h: Hall) => void, mark?: [number, number, number?]) => hall(name, w, w, { ground: G.stone, form: () => ngon(12, w), floor, dress, ...(mark ? { mark } : {}) });
const clocks: Drawn = {
  look: {
    land: SOLID.void, half: 2.8, way: G.tile, trail: G.stone, rail: 0.8, hem: G.stone,
    // Der Rest des Zifferblatts: zwölf Stundensteine rund um die Halle
    scape(c) { for (let i = 0; i < 12; i++) { const a = (i / 12) * TAU, q = { x: DIAL.x + exact.sin(a) * 66, z: DIAL.z - exact.cos(a) * 64 }; mass(c, box(2.6, i % 3 ? 3 : 5, 0, 0, -a), q, 7, SOLID.cliff, 0.3); } mass(c, minus(oval(27, 27), oval(24, 24)), DIAL, 30, SOLID.ruin, 0.6); },
    props(c) { for (let i = 0; i < 12; i++) { const a = (i / 12) * TAU; plant(c, i % 3 ? 'monolith' : 'obelisk', DIAL.x + exact.sin(a) * 65, DIAL.z - exact.cos(a) * 63, Math.PI / 4, { scale: i % 3 ? 1.1 : 1.6 }); } },
  },
  rooms: {
    S: works('Zwölf Uhr', 9.5, (h) => { h.put('obelisk', 0, -7, 0, { scale: 1.1 }); h.put('sundial', -5.6, -4); h.put('lantern', 5.4, -5); }, (h) => h.hoop(G.tile, 6, 0.5)),
    A: works('Saal der Wasseruhr', 14, (h) => { h.put('pipes', -7.4, -8.4, 0.6, { scale: 1.2 }); h.put('bath_tub', -3.8, -10.4, 0.1); h.put('pipes', 7.2, -8.8, -0.4, { scale: 1.2 }); h.put('gearwork', -11, -1.4, 1.4, { scale: 1.1 }); h.put('urn', 9.8, -5.4); h.put('candles', 4, -10.8); }, (h) => { h.disc(G.shallow, 5.4, 0, 1); h.hoop(G.tile, 5.8, 0.6, 0, 1); }, [1, -8.4, 0]),
    B: works('Uhrmacherstube', 9.5, (h) => { h.put('drafting_table', -4, -6, 0.3); h.put('archive_shelf', 3.4, -7, -0.2); h.put('gearwork', -7.2, 0.6, 1.5, { scale: 0.8 }); h.put('crate', 6.4, -3.4); }, (h) => h.disc(G.wood, 6)),
    C: works('Saal der Pendel', 14, (h) => { for (const [x, z, r] of [[-9.4, -6.4, 0.9], [-5.2, -10, 0.4], [5.6, -9.8, -0.4]] as const) h.put('drop_hammer', x, z, r, { scale: 1.1 }); h.put('chain_link', 10.6, -4, 0.7); h.put('gearwork', -11.2, 2.6, 1.6, { scale: 1.2, variant: 1 }); h.put('brazier', 8.4, -8); }, (h) => { for (const k of [-1, 0, 1]) h.rug(G.ash, 0.7, 9, k * 5, 2); }, [0.2, -8.6, 0]),
    D: works('Räderwerk', 13, (h) => { h.put('gearwork', -6.4, -8.4, 0.6, { scale: 1.5 }); h.put('gearwork', -1, -10.4, 0, { scale: 1.3, variant: 1 }); h.put('gearwork', -10, -3.4, 1.2, { scale: 1.3 }); h.put('gearwork', 6.4, -8.8, -0.5, { scale: 1.1 }); h.put('millstone', 9, 3.6); h.put('chain_link', -8.6, 5, 0.4); }, (h) => { for (const [x, z, r] of [[-3, 2, 3.4], [4, 4, 2.4], [4.4, -2.6, 2]] as const) h.hoop(G.ash, r, 0.6, x, z); }),
    X: works('Das große Zifferblatt', 16, (h) => { h.put('bell_frame', 0, -13.2, 0, { scale: 1.2 }); h.ring((i) => (i === 0 ? null : i % 3 ? 'pillar_broken' : 'pillar'), 12, 14.2, { off: Math.PI, scale: 0.9 }); h.put('brazier', -6, -11.6); h.put('brazier', 6, -11.6, 0, DARK); }, (h) => face(h, 11.6), [0, -9.2, 0]),
  },
};

// ------------------------------------------------------------ Schon wieder die Boten
/** Eine Stufe des Kerkers: Zellen an der Rückwand, vorn die Kante */
const cells = (name: string, w: number, d: number, dress: (h: Hall) => void, mark?: [number, number, number?], ground: number = G.stone) => hall(name, w, d, { ground, cut: 1.4, ...(mark ? { mark } : {}), floor(h) { h.rug(G.ash, w, 1.8, 0, d - 1.8); h.rug(G.dirt, w, 2, 0, -d + 2); }, dress });
const heralds: Drawn = {
  look: {
    land: SOLID.cliff, half: 3.4, way: G.stone, trail: G.ash,
    wayside(s, l, i, side, half) { if (i === 1 && side > 0) s.put('stairs', 0, 0, Math.PI, { collide: 0, onLane: true, scale: 1.4 }); else if (i % 2 === 0) s.put('torch', side * (half - 0.4), 0, 0, l.b.id % 2 ? DARK : {}); },
  },
  rooms: {
    S: cells('Wachstube', 9, 9, (h) => { h.put('table', -3.4, -5.6); h.put('candles', -1.6, -6.4); h.row('w', (i) => (i % 2 ? 'weapon_rack' : 'barrel'), 3.4, 1.3); h.put('bunk', 5.4, -6.4, 0); }),
    A: cells('Die oberen Zellen', 15, 11, (h) => { h.row('n', (i) => (i === 2 || i === 3 ? null : 'cage'), 5, 2, { scale: 1.15 }); h.put('chain_pillar', -4.6, -8.8); h.put('chain_pillar', 4.6, -8.8); h.put('straw_mat', -11.8, 1.6, 1.3); h.put('skull_pile', 11.6, 6.4); h.put('bones', -7, 6.4); }, [0, -6.4, 0]),
    B: cells('Verhörraum', 11, 10, (h) => { h.put('hearth', -4.4, -8, 0); h.put('table', 3.6, -6.8, 0.2); h.put('chain_pillar', 7.6, -7.4, -0.4); h.put('weapon_rack', -9.2, -1.8, 1.5); h.put('barrel', -8.8, 5.6); }),
    C: cells('Der Käfigaufzug', 14, 13, (h) => { h.put('gearwork', -5, -11.2, 0, { scale: 1.4 }); h.put('gearwork', 5.4, -11.2, 0, { scale: 1.2, variant: 1 }); h.put('chain_link', -9.6, -8.6, 0.7, { scale: 1.2 }); h.put('mooring', 3.6, -6.8, 0, { scale: 1.2 }); h.put('mooring', -3.6, -6.8, 0, { scale: 1.2 }); h.put('blocks', -11.4, 4.4, 0.4); h.put('cage', 10.6, -8, -0.5); }, [0, -7.6, 0], G.wood),
    D: cells('Die tiefste Zelle', 14, 12, (h) => { h.row('w', 'cage', 5, 1.8, { scale: 1.1 }); h.put('statue_giant', 8.4, -8.4, -0.4, { scale: 0.8 }); h.put('brazier', 4, -9.4); h.put('skull_pile', -9.4, -9); h.put('coffin', -4.4, -10, 0.2); h.put('candles', -2.4, -9.6, 0, DARK); }, [0.4, -6.6, 0], G.corrupted),
    E: cells('Ausfallpforte', 11, 10, (h) => { h.put('gatehouse', -6.6, -4.6, Math.PI / 4, { scale: 0.75, inSolid: true }); h.put('brazier', 2.4, -7.4); h.put('crate', 7.6, -6.6, 0.3); h.put('banner_torn', -8.8, 4.6, 1.4); }),
  },
};

// ------------------------------------------------------------ Die Musik ist weg
const band: Drawn = {
  look: { land: SOLID.wall, half: 3.2, way: G.wood, trail: G.moss, wayside(s, _l, i, side, half) { if (i % 2 === 0) s.put(side > 0 ? 'candles' : 'banner', side * (half - 0.4), 0, side * -Math.PI / 2, i % 4 ? DARK : {}); } },
  rooms: {
    S: hall('Kutscheneinfahrt', 9, 9, { ground: G.stone, floor(h) { h.rug(G.moss, 1.8, 6, 0, 3); }, dress(h) { h.put('cart', -5.4, -4.8, 0.7); h.put('sacks', -7, 1.6, 1.2); h.put('lantern', 3.4, -6.4); h.put('crate', 6.4, -4.8, 0.4); } }),
    A: hall('Die Garderobe', 12, 12, { ground: G.wood, mark: [-6.2, -5, Math.PI / 4], floor(h) { h.disc(G.moss, 6.4); }, dress(h) { h.row('n', 'pelt_rack', 3.6, 1.4); h.row('w', (i) => (i % 2 ? 'cloth_line' : 'pelt_rack'), 4.4, 1.4, { from: -1 }); h.put('blind_mirror', 6.4, -5.6, -0.6); h.put('blind_mirror', 9, -2, -1.1); h.put('fur_rug', 4, 5.4, 0.3, FLAT); h.put('candles', 8.6, -7.6); } }),
    // Tanzboden, Tafeln an den Seiten, hinten die leere Bühne
    B: hall('Der große Festsaal', 20, 16, { ground: G.wood, cut: 5, mark: [0, -10.6, 0], floor(h) { h.rug(G.tile, 12, 9, 0, 2, 0, 3); h.disc(G.moss, 5.6, 0, 2); h.hoop(G.stone, 5.8, 0.4, 0, 2); h.rug(G.wood, 9, 4, 0, -12); h.light(0, 2, '#ffd58a', 22, 16, 5); }, dress(h) { for (const x of [-1, 1]) { h.put('long_table', x * 14.6, -2, Math.PI / 2, { variant: x > 0 ? 1 : 0 }); h.put('long_table', x * 14.4, 5, Math.PI / 2); h.put('banner', x * 5.4, -14.6); h.put('pillar', x * 9.6, -11.8, 0, { scale: 1.15 }); h.put('brazier', x * 7.2, -9.8); } h.put('bell_frame', -4.6, -13.4, 0.2, { scale: 0.7 }); h.put('easel', 4, -13.2, -0.2); h.put('garden_bench', -13.6, -9.4, 0.8); h.put('barrel', 13.4, -9.6); h.put('barrel', 14.6, -8.6, 1); } }),
    C: hall('Der Weinkeller', 12, 12, { ground: G.stone, mark: [0.4, -7, 0], floor(h) { h.stripes(G.dirt, 'z', 6, 1.1); }, dress(h) { for (const x of [-9, -6.6, 6.6, 9]) for (const z of [-9.6, -7.4, 3.6, 5.8]) h.put('barrel', x, z, 0, { scale: 1.3, variant: Math.abs(Math.round(x + z)) % 3 }); h.put('archive_shelf', -3.6, -10.8); h.put('archive_shelf', 3.8, -10.8); h.put('table', -8.8, -1.6, 1.5); h.put('candles', -8.6, 0.6); } }),
    E: hall('Der Musikantenhof', 12, 10, { ground: G.stone, cut: 3, floor(h) { h.disc(G.tile, 4.6); }, dress(h) { h.put('well', -6.6, -5.4); h.put('lamp_line', 1.6, -7.6, 0, FLAT); h.put('garden_bench', 6.8, -5.6, -0.5); h.put('cart', 7.6, 2.6, 2.4); h.put('statue', -9, 1.6, 1.4); } }),
  },
};

// ------------------------------------------------------------ Ein Zeichen für das Tal
/** Fünfeckige Bastion; die Spitze zeigt vom Weg weg in den Abgrund */
const bastion = (name: string, r: number, tip: number, dress: (h: Hall) => void, o: { mark?: [number, number, number?]; floor?(h: Hall): void } = {}) => hall(name, r, r, {
  ground: G.stone, form: () => join(ngon(5, r * 1.12, tip), oval(r * 0.8, r * 0.8)), ...(o.mark ? { mark: o.mark } : {}), floor(h) { tone(h.x, (x, z) => ngon(5, r * 0.78, tip)(x - h.x.room.x, z - h.x.room.z), G.wood); o.floor?.(h); },
  dress(h) { for (const k of [-1, 1]) { const a = tip + k * 0.63; h.put('wall_ruin', exact.sin(a) * r * 0.86, exact.cos(a) * r * 0.86, a, { scale: 0.9 }); } h.put('banner', exact.sin(tip) * r * 0.86, exact.cos(tip) * r * 0.86, tip + Math.PI); dress(h); },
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
    S: hall('Treppenturm', 9, 9, { ground: G.stone, form: () => oval(10, 10), floor(h) { h.hoop(G.tile, 6, 0.6); }, dress(h) { h.put('stairs', -5, -5.4, Math.PI / 4, { scale: 1.1, collide: 1.2 }); h.put('torch', 1, -7); h.put('barrel', 5.6, -5); } }),
    A: bastion('Holzbastion', 14, 0, (h) => { h.put('woodpile', -8.6, -6, 0.8); h.put('woodpile', -10.4, -2.4, 1.2); h.put('firewood', 5.8, -8.4, -0.3); h.put('stump', 8.2, 2); h.put('tent', -7.6, 5, 2.2, { scale: 0.8 }); }, { mark: [-0.4, -8, 0] }),
    B: bastion('Schützenbastion', 13, Math.PI, (h) => { h.put('weapon_rack', -8.4, -3.8, 1); h.put('weapon_rack', 8.2, -4, -1); h.put('crate', -4.6, -7.4, 0.3); h.put('barrel', 4.8, -7.4); h.put('blocks', 7, 6.6); }),
    C: bastion('Bastion der alten Schleuder', 14, 0, (h) => { h.put('mast', -5.6, -8, 0.5, { scale: 0.9 }); h.put('blocks', -10, -3, 1.1); h.put('blocks', 9.4, -4.4, 0.4); h.put('firewood', 6.6, -7.8); h.put('chain_link', -8.8, 4.4, 0.9); h.put('rock_large', 6.6, 7, 0, { scale: 0.7 }); }, { mark: [1.4, -8.2, 0] }),
    X: bastion('Der Signalturm', 17, Math.PI, (h) => { h.put('tower_ruin', -10, -7, 0.8, { scale: 0.95 }); h.put('statue_giant', 9.8, -7.6, -0.8, { scale: 0.75 }); h.ring((i) => (i % 2 ? 'pillar_broken' : null), 10, 8.4, { scale: 0.8, lz: -1 }); h.put('firewood', -9.4, 4.6, 1.2); h.put('log', 9.6, 4.4, 0.5); h.put('banner', -4, -13); h.put('banner', 4, -13); }, { mark: [0, -1.6, 0], floor(h) { h.disc(G.stone, 6.4, 0, -1.6); h.hoop(G.ash, 4.2, 0.7, 0, -1.6); } }),
  },
};

// ------------------------------------------------------------ Die dunkelste Stunde
/** Eckraum des Kreuzgangs: Säulen auf den beiden Seiten zum Garten */
const cloister = (name: string, w: number, d: number, dress: (h: Hall) => void, mark?: [number, number, number?]) => hall(name, w, d, { ground: G.tile, ...(mark ? { mark } : {}), floor(h) { h.rug(G.moss, w - 3, d - 3); h.rug(G.tile, w - 3, 1.1); h.rug(G.tile, 1.1, d - 3); if (mark) h.disc(G.corrupted, 5.6, mark[0], mark[1], 1.6); }, dress });
const dark: Drawn = {
  look: {
    land: SOLID.wall, half: 3.4, way: G.tile, trail: G.stone,
    // Der Garten in der Mitte ist in die Tiefe gestürzt; nur ein Baum steht noch auf seinem Fels
    scape(c) { mass(c, box(31, 30), { x: 68, z: 69 }, 34, SOLID.void, 0.8); mass(c, oval(9, 8), { x: 68, z: 70 }, 12, SOLID.cliff, 1.2); },
    props(c) { plant(c, 'tree_giant', 68, 70, 0.4, { scale: 0.9 }); plant(c, 'rift', 74, 62, 0, { scale: 2 }); c.light(68, 74, '#d24bd8', 24, 22, 3); },
    wayside(s, l, i, side, half) { const q = s.w(side * 8, 0), inner = Math.max(Math.abs(q.x - 68), Math.abs(q.z - 69)) < Math.max(Math.abs(s.x - 68), Math.abs(s.z - 69)); if (inner && l.kind) s.put(i % 3 === 1 ? 'pillar_broken' : 'pillar', side * (half - 0.7), 0, 0, { scale: 0.9 }); else if (i % 3 === 0) s.put('candles', side * (half - 0.5), 0, 0, DARK); },
  },
  rooms: {
    S: cloister('Pforte des Kreuzgangs', 9, 8, (h) => { h.put('statue', -5.8, 4.8, 2.6); h.put('candles', -6.4, -5.4); h.put('lantern', 6, 5); h.put('altar', 5.8, -4.8, -0.5, { scale: 0.8 }); }),
    A: cloister('Geborstenes Refektorium', 12, 12, (h) => { h.put('long_table', -8.4, 1, Math.PI / 2); h.put('long_table', 4.4, 8, 0.1, { variant: 1 }); h.put('statue_broken', -8, -8.4, 0.7); h.put('rubble', 8, -8); h.put('candles', -5, 7.8, 0, DARK); }, [-1.4, -6.6, 0]),
    B: cloister('Kreuzgang West', 8, 8.5, (h) => { h.row('w', 'statue', 5, 1.4); h.put('garden_bench', 4.6, 5.6, 3); }),
    C: cloister('Die Gruft der Brüder', 12, 12, (h) => { for (const [x, z] of [[-9, -5], [-9, 0], [-9, 5]] as const) h.put('coffin', x, z, Math.PI / 2, { variant: Math.abs(z) % 3 }); h.put('statue', 5.4, -9.6, -0.2, { scale: 1.1 }); h.put('candle_wall', 9, -9.8, -0.3); h.put('gravestone', 8.6, 5); h.put('gravestone', 6.4, 7.6, 0.4); }, [-1.4, -7.4, 0]),
    D: cloister('Kreuzgang Nord', 10, 8, (h) => { h.row('n', (i) => (i % 2 ? 'candle_wall' : 'statue'), 4, 1.3); h.put('garden_bench', -6.6, 4.8, 3); }),
    // Hier ist es am dunkelsten: keine Kerze brennt
    E: cloister('Das Oratorium ohne Licht', 14, 13, (h) => { h.put('altar', 0, -11, 0, { scale: 1.3 }); for (const x of [-1, 1]) { h.put('statue_giant', x * 8.4, -9, -x * 0.5, { scale: 0.75, variant: x > 0 ? 1 : 0 }); h.put('pillar_broken', x * 11.4, 0.6); } h.put('candles', -2.4, -10.6, 0, DARK); h.put('candles', 2.4, -10.6, 0, DARK); h.put('log', -8.6, 7, 0.2, { scale: 0.8 }); h.put('log', 5.4, 8.4, -0.1, { scale: 0.8 }); }, [0, -5, 0]),
    F: cloister('Kreuzgang Ost', 8, 8.5, (h) => { h.put('statue_broken', 5, -4.6, -0.8); h.put('candle_wall', -5.4, -6.4, 0.2); }),
  },
};
export const FREE_1: Record<string, Drawn> = { q_cit_seeds: seeds, q_cit_iron: iron, q_cit_clocks: clocks, q_cit_heralds: heralds, q_cit_band: band, q_cit_beacon: beacon, q_cit_dark: dark };
