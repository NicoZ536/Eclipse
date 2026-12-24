/** Räume der freien Aufträge, dritter Teil: Schlafsäle, Schlossküche, Schatzkammer, Irrgarten. Nur Böden des Grundspiels (GROUND vor `snow`): Die späteren gibt es erst mit den Etappen. */
import { exact } from '../../../../core/exact';
import type { PropKind } from '../../../../contracts/ids';
import { G, SOLID, box, hall, mass, ngon, oval, plant, type Drawn, type Hall } from './citadel_halls';
import { tone } from './citadel_scenes';

const DARK = { light: false } as const, FLAT = { collide: 0 } as const;

// ------------------------------------------------------------ Decken für alle
/** Schlafsaal: Betten Kopf an Wand, davor Strohmatten, in der Mitte ein Läufer */
const dorm = (name: string, w: number, d: number, side: 'n' | 'w', dress: (h: Hall) => void, mark?: [number, number, number?]) => hall(name, w, d, {
  ground: G.wood, ...(mark ? { mark } : {}), floor(h) { h.stripes(G.dirt, side === 'n' ? 'z' : 'x', 3.6, 0.18); if (side === 'n') h.rug(G.moss, w, 1.7, 0, 1); else h.rug(G.moss, 1.7, d, 1, 0); },
  dress(h) { h.row(side, 'bunk', 3.6, 1.5); dress(h); },
});
const blankets: Drawn = {
  look: { land: SOLID.wall, half: 3.2, way: G.stone, trail: G.wood, wayside(s, _l, i, side, half) { if (i % 2 === 0) s.put(side > 0 ? 'torch' : 'weapon_rack', side * (half - 0.5), 0, side > 0 ? 0 : Math.PI / 2, i % 4 ? DARK : {}); } },
  rooms: {
    S: hall('Wachtor der Kaserne', 9, 9, { ground: G.stone, cut: 2, floor(h) { h.rug(G.dirt, 2.4, 9); }, dress(h) { h.put('banner', -5, -7.4); h.put('banner', 5, -7.4); h.put('table', 5.4, -4.6, -0.4); h.put('weapon_rack', 0, -7.6); h.put('barrel', 7, 2.6); } }),
    A: dorm('Schlafsaal der Frühschicht', 13, 12, 'n', (h) => { h.row('w', 'bunk', 3.8, 1.5, { from: -4 }); h.row('s', 'bunk', 4.2, 1.6, { from: -7, to: 7 }); h.put('straw_mat', 7.8, 3.4, 0.2, FLAT); h.put('crate', 10.6, -4.8, 0.3); h.put('lantern', 9.6, 5.6); h.put('fur_rug', 3, 4.4, 0.5, FLAT); }, [-2, -6.2, 0]),
    // Mitten im Saal bleibt alles frei: Hier wird gerannt
    B: dorm('Schlafsaal der Spätschicht', 13, 12.5, 'w', (h) => { h.row('n', (i) => (i % 3 === 1 ? 'crate' : 'bunk'), 3.8, 1.5, { from: -6 }); h.put('straw_mat', 5, 8.6, 0.4, FLAT); h.put('straw_mat', 9.4, 3.4, 1.2, FLAT); h.put('lantern', 10.8, -6.8); h.put('sacks', -10.4, 9.8, 0.6); }, [2, -6.8, 0]),
    C: hall('Die Wärmestube', 13, 12, { ground: G.stone, mark: [1.4, -6.6, 0], floor(h) { h.disc(G.ash, 7); h.hoop(G.stone, 5, 0.5); h.rug(G.wood, 13, 1.6, 0, -9.8); }, dress(h) { h.put('hearth', -5.4, -9.6, 0, { scale: 1.1 }); h.put('hearth', 6.6, -9.6, 0, { scale: 1.1 }); h.put('firewood', -9.8, -8.6, 0.6); h.put('cloth_line', -10, -1, 1.5); h.put('garden_bench', -9.6, 5.2, 1.3); h.put('garden_bench', 9.8, 5, -1.3); h.put('bath_tub', 10.4, -5.4, -0.6); } }),
    // Wäscheleinen am Rand, in der Mitte hält der Karren
    E: hall('Der Wäschehof', 13.5, 12, { ground: G.stone, cut: 3, floor(h) { h.disc(G.tile, 6.4); h.disc(G.shallow, 2.6, -8, -6, 0.6); }, dress(h) { h.put('laundry', -2, -9.4, 0.1); h.put('laundry', 4.4, -9.2, -0.1); h.put('cloth_line', 10.6, -4.8, 1.3); h.put('cloth_line', -10.8, 1, 1.5); h.put('bath_tub', -8, -7, 0.4); h.put('well', 9, 5.4); h.put('sacks', -8.6, 6.4, 0.8); h.put('lantern', 7.4, -8.6); } }),
    L: hall('Die Stiefelkammer', 8.5, 8, { ground: G.dirt, floor(h) { h.stripes(G.wood, 'x', 4, 0.7); }, dress(h) { h.row('n', 'pelt_rack', 3.4, 1.4); h.put('crate', -5.8, 3.6, 0.3); h.put('barrel', 6, -2); h.put('candles', 5.4, 4.4); } }),
    M: hall('Stube des Hauptmanns', 8.5, 8, { ground: G.wood, floor(h) { h.disc(G.moss, 4.6); }, dress(h) { h.put('child_bed', -5, -5, 0.2, { scale: 1.1 }); h.put('drafting_table', 1.8, -5.4, 0); h.put('banner', 5, -6.6); h.put('fur_rug', 0, 1, 0.2, FLAT); h.put('candles', 5.6, -3.4); } }),
  },
};

// ------------------------------------------------------------ Brot für den Hof
/** Küchenboden: Schachbrett aus hellen und dunklen Platten */
const kitchen = (h: Hall, step = 4) => { const { w, d } = h; for (let x = -w; x < w; x += step) for (let z = -d + ((Math.round((x + w) / step) % 2) * step); z < d; z += step * 2) h.rug(G.tile, step / 2, step / 2, x + step / 2, z + step / 2); };
const bread: Drawn = {
  look: { land: SOLID.ruin, half: 3.6, way: G.stone, trail: G.dirt, wayside(s, _l, i, side, half) { if (i % 2 === (side > 0 ? 1 : 0)) s.put(side > 0 ? 'barrel' : 'torch', side * (half - 0.5), 0, 0, i % 3 ? DARK : {}); } },
  rooms: {
    S: hall('Lieferhof der Küche', 9, 9, { ground: G.dirt, cut: 2, floor(h) { h.rug(G.stone, 9, 2); }, dress(h) { h.put('cart', -4.6, -5, 0.6); h.put('crate', 0.6, -7, 0.2); h.put('sacks', 4.6, -6.2, -0.3); h.put('well', -5.4, 5); h.put('lantern', 6.6, -5); } }),
    A: hall('Die Mehlkammer', 13.5, 12.5, { ground: G.stone, mark: [1, -7, 0], floor(h) { h.disc(G.ash, 7.6, 0, 0, 1.4); h.rug(G.wood, 13.5, 1.4, 0, -10.6); }, dress(h) { h.put('millstone', -8.6, -8, 0.4, { scale: 1.1 }); h.put('gearwork', -11, -3.6, 1.4); h.put('archive_shelf', 6, -11, 0); h.put('archive_shelf', 9.4, -10.8, 0); h.put('crate', 11.2, -5.4, 0.3); h.put('table', -10, 4, 1.4); h.put('candles', -10, 6.2); h.put('lantern', 3.4, -10.8); } }),
    F: hall('Die Anrichte', 9.5, 9, { ground: G.dirt, floor(h) { kitchen(h); }, dress(h) { h.put('long_table', 0, -5.6, 0); h.put('candles', 3.6, -6.4); h.row('w', 'archive_shelf', 3.2, 1.1, { to: -3 }); h.put('barrel', 6.8, 5); } }),
    B: hall('Der Vorratskeller', 12.5, 11.5, { ground: G.dirt, mark: [0.4, -6.4, 0], floor(h) { h.rug(G.stone, 12.5, 1.8, 0, 1); h.disc(G.moss, 4, -6, 4, 1.4); }, dress(h) { h.row('n', (i) => (['fish_rack', 'barrel', 'net_rack', 'barrel', 'pelt_rack'] as PropKind[])[i % 5]!, 4, 1.4); h.put('prop_beam', -9.4, -4, 1.2); h.put('crate', 10, -6, 0.4); h.put('crate', 10.4, -4.4, 1, { scale: 0.8 }); h.put('mushroom_glow', -8.8, 7, 0); h.put('sacks', 9, 6.6, 1); } }),
    // Der große Ofen steht frei vor den kleinen; davor ist Platz für den Kampf
    X: hall('Das große Backhaus', 18, 15, { ground: G.dirt, cut: 4, mark: [0, -4.6, 0], floor(h) { kitchen(h, 5); h.disc(G.ash, 5.4, 0, -4.6); h.disc(G.ember, 2.6, 0, -4.6, 0.5); h.light(0, -4, '#ff9a4a', 24, 15, 2); }, dress(h) { for (const x of [-1, 1]) { h.put('chimney', x * 6.6, -12.4, 0, { scale: 1.05 }); h.put('bath_stove', x * 11, -11.4, -x * 0.3, { scale: 1.2 }); h.put('long_table', x * 14, -2.4, Math.PI / 2, { variant: x > 0 ? 1 : 0 }); } h.put('hearth', -2.2, -12.8, 0); h.put('hearth', 2.4, -12.8, 0, { variant: 1 }); h.put('woodpile', -13.4, 6.4, 1.2); h.put('flour_sacks', 13.4, 6.6, -1); h.put('table', -7.4, 10.6, 0.2); } }),
    L: hall('Die Spülküche', 9, 8.5, { ground: G.tile, floor(h) { h.disc(G.shallow, 3.6, -2, -1, 0.8); }, dress(h) { h.put('bath_tub', -4.6, -5.4, 0.2); h.put('bath_tub', 0, -6, -0.1); h.put('pipes', 5, -6.4, -0.2); h.put('laundry', 5.4, 3.6, -0.8); h.put('urn', -6.6, 3); } }),
    M: hall('Kräutergarten der Köche', 8.5, 8, { ground: G.moss, cut: 2, floor(h) { h.stripes(G.dirt, 'x', 4, 1.1); }, dress(h) { for (const x of [-4.6, 0, 4.6]) h.put('flower_bed', x, -4, 0, FLAT); h.put('beehive', -6, 2.4); h.put('garden_bench', 5, 3.8, -0.8); h.put('greenhouse_wall', 0, -7, 0); } }),
  },
};

// ------------------------------------------------------------ Zweihundert Eheringe
/** Haufen von Münzen am Boden: heller Belag mit unruhigem Rand */
const gold = (h: Hall, ...l: [number, number, number][]) => { for (const [x, z, r] of l) h.disc(G.path, r, x, z, 1.3); };
const treasure: Drawn = {
  look: {
    land: SOLID.cliff, half: 3.2, way: G.tile, trail: G.path,
    // In der Mitte des Rings steht das große Gewölbe, in das niemand hineinkommt
    scape(c) { mass(c, minusRing(17, 12), { x: 61, z: 66 }, 20, SOLID.ruin, 0.4); mass(c, oval(11.6, 11.6), { x: 61, z: 66 }, 14, SOLID.void, 0.3); },
    props(c) { plant(c, 'statue_giant', 61, 66, 0, { scale: 1.1 }); c.light(61, 68, '#ffd58a', 26, 20, 3); },
    wayside(s, _l, i, side, half) { if (i % 2 === 0) s.put(side > 0 ? 'chain_pillar' : 'brazier', side * (half - 0.6), 0, side * -0.4, i % 4 ? DARK : {}); },
  },
  rooms: {
    S: hall('Die Eisenpforte', 9, 9, { ground: G.stone, form: () => ngon(8, 10), floor(h) { h.disc(G.tile, 5); }, dress(h) { h.put('statue', -5, -5.4, 0.3, { scale: 1.1 }); h.put('statue', 5, -5.6, -0.3, { scale: 1.1, variant: 1 }); h.put('brazier', -6.6, 1); h.put('chain_link', 6.6, 1.4, 1.2); } }),
    A: hall('Das Riegelwerk', 13.5, 13.5, { ground: G.stone, form: () => ngon(8, 14.5), mark: [0, -7.6, 0], floor(h) { h.hoop(G.tile, 9, 0.7); h.disc(G.ash, 5.4); h.hoop(G.tile, 4, 0.4); }, dress(h) { h.put('gearwork', -7.8, -8.6, 0.6, { scale: 1.3 }); h.put('gearwork', 7.8, -8.6, -0.6, { scale: 1.3, variant: 1 }); h.put('chain_link', -11.2, -2.6, 1.3, { scale: 1.1 }); h.put('drop_hammer', 11, -3.4, -1.2); h.put('candles', -3.2, -11); h.put('candles', 3.2, -11, 0, DARK); h.put('crate', -10, 6, 0.4); } }),
    B: hall('Die Zählstube', 9, 9.5, { ground: G.wood, floor(h) { h.rug(G.moss, 4.4, 6); gold(h, [4.6, 5, 1.8]); }, dress(h) { h.put('drafting_table', -4.4, -5.6, 0.2); h.put('archive_shelf', 0, -7.8, 0); h.put('archive_shelf', 3.4, -7.8, 0); h.put('book_pile', -6.6, -1); h.put('candles', -1.4, -5.8); h.put('table', 5.8, -3, -1.2); } }),
    C: hall('Kammer der Eheringe', 13.5, 13, { ground: G.tile, cut: 3, mark: [-1, -7.4, 0], floor(h) { h.rug(G.wood, 10, 9.4); gold(h, [-8.6, -7, 3], [8.4, -8, 2.6], [-9, 7.4, 2.4], [8.8, 6.6, 2]); }, dress(h) { for (const [x, z, r] of [[-6.4, -10.4, 0], [4, -10.8, 0], [10.6, -5.4, -1.4], [-11, -3.6, 1.5]] as const) h.put('archive_shelf', x, z, r); h.put('urn', -8.8, -8.4); h.put('urn', 8.2, -9.6); h.put('urn', -9.6, 7); h.put('crate', 9.8, 7.6, 0.6); h.put('brass_lamp', -7, -7.6); h.put('brass_lamp', -10, -7.4, 1, DARK); h.put('brass_lamp', 9.6, -8, 0.4, DARK); h.put('candle_wall', 7, -11, -0.1); h.put('statue', -11, 2.4, 1.4); } }),
    // Freie Mitte und feste Pfeiler: Dort prallt der Kassenwart an
    D: hall('Die große Kasse', 16, 13.5, { ground: G.tile, cut: 3, mark: [0, -9, 0], floor(h) { h.disc(G.stone, 8, 0, 1); h.hoop(G.path, 7, 0.5, 0, 1); gold(h, [-11, -8.4, 3.4], [11.4, -8, 3.6], [-12, 6.4, 2.2]); h.light(0, -9, '#ffd58a', 20, 14, 3); }, dress(h) { for (const x of [-1, 1]) { h.put('pillar', x * 7.4, -9.6, 0, { scale: 1.3 }); h.put('pillar', x * 13, -2, 0, { scale: 1.3 }); h.put('pillar', x * 11, 7.6, 0, { scale: 1.2 }); h.put('urn', x * 10.4, -9.6); h.put('banner', x * 4.4, -12.2); } h.put('statue_giant', -12.6, -9.4, 0.6, { scale: 0.7 }); h.put('crate', 12.8, -10, 0.4); h.put('brass_lamp', 9.2, -7.8, 0, DARK); h.put('brass_lamp', 11.6, -7.4, 1); h.put('sundial', -9, -7.8, 0.4); h.put('urn', -11.6, 6); h.put('urn', -13, 5, 1); h.put('crate', 13.4, -8.4, 1, { scale: 0.8 }); } }),
    E: hall('Hintertreppe der Schatzkammer', 12, 11, { ground: G.stone, cut: 2, floor(h) { h.rug(G.tile, 2.4, 11); }, dress(h) { h.put('stairs', 5, -7.4, 0, { scale: 1.2, collide: 1.4 }); h.put('lantern', 1.6, -8.4); h.put('weapon_rack', -5.6, -9); h.put('barrel', 9.6, -4); h.put('cart', -8.4, 5.6, 1); h.put('rubble', 8.6, 6); } }),
    R: hall('Die Waagenkammer', 8.5, 8.5, { ground: G.tile, form: () => oval(9, 8.6), floor(h) { h.disc(G.wood, 5); gold(h, [4, -3.6, 1.6]); }, dress(h) { h.put('mast', -3.4, -5.4, 0.4, { scale: 0.7 }); h.put('table', 1.4, -6, 0); h.put('urn', 4.8, -5); h.put('crate', -6, 2, 0.4); h.put('candles', 6, 2.4); } }),
  },
};
function minusRing(r: number, inner: number) { return (x: number, z: number) => Math.abs(exact.hypot(x, z) - (r + inner) / 2) - (r - inner) / 2; }

// ------------------------------------------------------------ Hochzeit im Irrgarten
/** Heckenzimmer: Stücke der Hecke ragen als Ecken in den Raum. Im Boden läuft das Muster des Irrgartens weiter, am äußeren Gang stehen noch Büsche. */
const hedge = (name: string, w: number, d: number, /** Durchgänge zwischen den Gängen des Musters: 0 hinten, 1 rechts, 2 vorn, 3 links */ turns: number[], walls: [number, number, number, number][], dress: (h: Hall) => void, o: { mark?: [number, number, number?]; form?: Parameters<typeof hall>[3]['form']; floor?(h: Hall): void } = {}) => hall(name, w, d, {
  ground: G.grass, cut: 1, ...(o.mark ? { mark: o.mark } : {}), ...(o.form ? { form: o.form } : {}), floor(h) { const r = h.x.room; tone(h.x, (x, z) => { const k = Math.max(Math.abs(x - r.x), Math.abs(z - r.z)); return Math.abs(k - (Math.max(0, Math.round((k - 1.2) / 3.6)) * 3.6 + 1.2)) - 0.95; }, G.stone); for (const t of turns) h.rug(G.stone, t % 2 ? 2.2 : 0.9, t % 2 ? 0.9 : 2.2, [0, 6.6, 0, -6.6][t]!, [-6.6, 0, 6.6, 0][t]!); o.floor?.(h); for (const [x, z, a, b] of walls) h.pit(SOLID.forest, box(a, b, x, z), 14); },
  dress(h) { dress(h); const { c, room } = h.x, k = Math.min(w, d) - 2.6; for (let i = 0; i < 28; i++) { const u = ((i % 7) - 3) * (k / 3.5), [x, z] = [[u, -k], [k, u], [u, k], [-k, u]][Math.floor(i / 7)]!; if (c.clear(room.x + x!, room.z + z!, 1) && !c.interactables.some((t) => exact.hypot(t.x - room.x - x!, t.z - room.z - z!) < t.radius + 1.4)) h.put('bush', x!, z!, i, { ...FLAT, variant: i % 3 }, true); } },
});
const bride: Drawn = {
  look: { land: SOLID.forest, half: 2.8, way: G.path, trail: G.stone, wayside(s, _l, i, side, half) { if (i % 3 === 1) s.put('lantern', side * (half - 0.4), 0, 0, side > 0 ? DARK : {}); else s.put('bush', side * (half + 0.2), 0, i, { ...FLAT, inSolid: true, scale: 1.1 }); } },
  rooms: {
    S: hedge('Gartentor des Irrgartens', 9, 8.5, [0, 2], [], (h) => { h.put('arch', 0, -6.6, 0, { onLane: true }); h.put('statue', -5.4, -5, 0.4); h.put('statue', 5.4, -5, -0.4, { variant: 1 }); h.put('flower_bed', -5.4, 3.4, 0, FLAT); h.put('flower_bed', 5.2, 3.6, 0, FLAT); }),
    A: hedge('Platz der ersten Bank', 12.5, 12, [3], [[-10.4, -8.6, 3, 1], [10, 6.4, 3.2, 1]], (h) => { h.put('sundial', -5.6, -8); h.put('flower_bed', 5, -9, 0, FLAT); h.put('flower_bed', 1, -10, 0.2, FLAT); h.put('lantern', 8.4, -8); h.put('urn', -9.8, 3); h.put('bush', 9, -4, 0, FLAT); h.put('bush', -8, 8, 0, FLAT); }, { mark: [1.6, -6, 0] }),
    B: hedge('Die falsche Abzweigung', 9, 9.5, [1], [[6.6, -4.4, 2.4, 0.9]], (h) => { h.put('statue_broken', -5, -6, 0.5); h.put('garden_bench', -6.4, 2, 1.5); h.put('bush', 3, 6.6, 0, FLAT); h.put('bones', 5, 2); }),
    C: hedge('Die Dornenkammer', 13, 12, [0, 1], [[-11.4, 0.4, 1.4, 3.4], [11, -8.6, 2, 1]], (h) => { for (const [x, z] of [[-7.4, -9], [-2.4, -10.4], [6.4, -9.6], [10, 7], [-9.4, 8.4]] as const) h.put('thorns', x, z, x, { scale: 1.2 }); h.put('urn', 3.4, -10); h.put('statue', 9.6, -4.4, -0.8, { variant: 2 }); h.put('roots', -9, -6, 0.5, FLAT); }, { mark: [0.6, -6.6, 0], floor(h) { h.disc(G.corrupted, 5.4, 0, 0, 1.6); } }),
    M: hedge('Brunnen der Verirrten', 11, 9.5, [], [], (h) => { h.put('well', -5.6, -5.4, 0, { scale: 1.2 }); h.put('garden_bench', 5.4, -6.4, -0.3); h.put('flower_bed', 7.6, 4.6, 0.4, FLAT); h.put('lantern', 1, -7.8); h.put('bush', -8, 4, 0, FLAT); }, { form: () => oval(11, 9.5), floor(h) { h.disc(G.shallow, 2.4, -5.4, -4.6, 0.4); } }),
    D: hedge('Die Rosenlaube', 13, 12, [2], [[-10.8, -8.4, 2, 1], [11.4, 1, 1.2, 3]], (h) => { h.put('arch', -5, -9.2, 0.2); h.put('arch', 5.4, -9.2, -0.2); for (const x of [-7.6, -2.4, 2.8, 8]) h.put('flower_bed', x, -10.4, 0, FLAT); h.put('statue', -9.4, 3.4, 1.2, { variant: 1 }); h.put('lantern', 8.8, -6.6); h.put('bush', -7.4, 8.4, 0, FLAT); }, { mark: [0, -6, 0], floor(h) { h.disc(G.moss, 5, 0, -4, 0.8); h.hoop(G.stone, 5, 0.5, 0, -4); } }),
    // Alles steht noch bereit: Bögen, Girlanden, Bänke in zwei Reihen
    E: hedge('Der Hochzeitspavillon', 12, 12, [], [], (h) => { h.ring((i) => (i === 4 ? 'arch' : i % 2 ? 'pillar' : null), 8, 9.4, { off: Math.PI, scale: 0.9 }); h.put('altar', 0, -7, 0, { scale: 0.8 }); h.put('bunting', -5, -8.6, 0.4, FLAT); h.put('bunting', 5, -8.6, -0.4, FLAT); for (const x of [-1, 1]) { h.put('flower_bed', x * 3.4, -8, 0, FLAT); h.put('garden_bench', x * 6.6, 1.4, x * -1.2); h.put('garden_bench', x * 6, 4.6, x * -1.2); } h.put('candles', -2.4, -7.4); h.put('candles', 2.4, -7.4, 0, DARK); }, { form: () => ngon(8, 12.5), floor(h) { h.disc(G.tile, 7.4); h.hoop(G.stone, 6, 0.4); h.rug(G.moss, 1.1, 7, 0, 0); h.light(0, -3, '#ffd58a', 20, 14, 3); } }),
  },
};
export const FREE_3: Record<string, Drawn> = { q_cit_blankets: blankets, q_cit_bread: bread, q_cit_treasure: treasure, q_cit_bride: bride };
